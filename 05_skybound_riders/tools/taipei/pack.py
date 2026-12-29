"""Compile numerical terrain samples, land classes, road lines and city solids.

Run from the directory containing taipei.jsonl and the two SRTM .hgt.gz tiles.
The derived OpenStreetMap data are a separate, ODbL-licensed binary database.
The elevation stream has separate USGS / Mapzen credit. See DATA.md.
"""
import collections
import gzip
import hashlib
import json
import math
from pathlib import Path
import struct
import sys

import numpy as np
from rasterio.features import rasterize
from affine import Affine
from shapely.geometry import Polygon, LineString
from extract import LON, LAT, DX, DZ

OUT = Path(sys.argv[1])
OUT.mkdir(exist_ok=True, parents=True)
EXTENT, SIZE = 12288, 4096
STEP, GRID = 32, 1025
SCALE = 2 * EXTENT / SIZE
WORLD = Affine(SCALE, 0, -EXTENT, 0, SCALE, -EXTENT)
TOWER = (4017, 1144)
DOME = (3400, 175)


def write(suffix, data):
    target = OUT / ('skybound_riders_map01_' + suffix + '.bin')
    packed = gzip.compress(data, compresslevel=6, mtime=0)
    target.write_bytes(packed)
    print(suffix, len(data), '->', len(packed), hashlib.sha256(packed).hexdigest(), flush=True)


def elevation():
    # Clip the one-arcsecond lattice before resampling. z increases south.
    z = np.arange(GRID) * STEP - (GRID - 1) * STEP / 2
    u = np.round(3600 * (LON - 121 + z / DX)).astype(int)
    v = np.round(3600 * (26 - LAT + z / DZ)).astype(int)
    raw = np.zeros((GRID, GRID), dtype='float32')
    for degree in (25, 24):
        with gzip.open('N%dE121.hgt.gz' % degree) as src:
            t = np.frombuffer(src.read(), '>i2').reshape(3601, 3601)
        here = (v < 3600) if degree == 25 else (v >= 3600)
        raw[here, :] = t[(v[here] % 3600)[:, None], u[None, :]]
    raw = np.clip(raw, 0, 3960)
    # An opening suppresses roof spikes without flattening the surrounding ridges.
    def filter2d(a, fn, radius):
        b = np.pad(a, radius, mode='edge')
        out = a.copy()
        for i in range(2 * radius + 1):
            for j in range(2 * radius + 1):
                fn(out, b[i:i + GRID, j:j + GRID], out=out)
        return out
    low = filter2d(filter2d(raw, np.minimum, 2), np.maximum, 2)
    h = low + (raw - low) * .37 * np.clip((low - 58) / 90, 0, 1)
    h = h * .66 + .085 * (np.roll(h, 1, 0) + np.roll(h, -1, 0) +
                            np.roll(h, 1, 1) + np.roll(h, -1, 1))
    # MSL is not the play datum. Make the floodplain continuous at 5 m.
    amount = np.clip((h - 24) / 57, 0, 1)
    h = 5 + (h - 8) * amount * amount * (3 - 2 * amount)
    print('DEM minimum, maximum', float(h.min()), float(h.max()), flush=True)
    write('relief', struct.pack('<4sHH', b'SRH1', GRID, STEP) + np.rint(4 * h).astype('<u2').tobytes())


def building(idx, desc, pts):
    # Use the dominant wall as a stable orientation for mobile collision solids.
    # Scale concave envelopes inward so courts are not entirely built over.
    typ, family, height, levels, _, _ = desc
    if typ == 'p' and max(height, levels * 3.3) < 51:
        return None
    a = max(range(len(pts) - 1), key=lambda i: math.dist(pts[i], pts[i + 1]))
    x0, z0 = pts[a]
    x1, z1 = pts[a + 1]
    angle = math.atan2(z1 - z0, x1 - x0) % math.pi
    c, s = math.cos(angle), math.sin(angle)
    u = [x * c + z * s for x, z in pts]
    v = [-x * s + z * c for x, z in pts]
    w, d = max(u) - min(u), max(v) - min(v)
    if min(w, d) < 2.5 or max(w, d) > 248 or w * d < 21:
        return None
    i, j = .5 * (min(u) + max(u)), .5 * (min(v) + max(v))
    x, z = i * c - j * s, j * c + i * s
    if max(abs(x), abs(z)) > EXTENT - 34 or math.hypot(x, z) > 12950:
        return None
    if math.hypot(x - TOWER[0], z - TOWER[1]) < 73 or math.hypot(x - DOME[0], z - DOME[1]) < 122:
        return None
    area = .5 * abs(sum(p[0] * q[1] - p[1] * q[0] for p, q in zip(pts, pts[1:])))
    if area < 19:
        return None
    k = .97 * max(.55, min(1, math.sqrt(area / (w * d)) * 1.04))
    w *= k
    d *= k
    source = 2 if height > 2 else 1 if levels > 0 else 0
    if source == 1:
        height = levels * (3.71 if family == 1 else 3.26) + 1.35
    if not source:
        r = (idx * 2654435761 & 0xffffffff) / 4294967296
        core = max(0, 1 - math.hypot(x - 2620, z - 310) / 5200)
        floor_count = (1.7 + 2.9 * r + core * 2.3)
        if family in (3, 4, 5):
            floor_count = 1.1 + 2.2 * r
        elif area > 455:
            floor_count += min(12, 4.2 * r + 9 * r * core)
        height = 3.37 * round(floor_count) + .65
    height = min(295, max(3.2, height))
    return (x, z, w, d, angle, height, family, source, int(typ == 'p'))


def roads(idx, desc, pts, lines, paths):
    typ, kind, bridge, lanes, width, layer = desc
    if width < 1:
        width = max(5.2, lanes * 3.33 + 1) if lanes else (0, 6, 8, 10, 14, 16, 14, 18, 56)[kind]
    if typ == 't':
        kind, width = 9, 7.5
    width = min(width, 60)
    geom = LineString(pts).simplify(1.75, preserve_topology=False)
    if geom.length < 5:
        return
    points = list(geom.coords)
    if not bridge:
        paths.append((geom.buffer(width / 2, quad_segs=1, cap_style=3, join_style=3), 185 + 7 * kind))
    # Pack x0,z0,x1,z1 at 0.5 m, road width at 0.25 m and category.
    for p, q in zip(points, points[1:]):
        if max(map(abs, p + q)) > EXTENT or math.dist(p, q) < 2:
            continue
        if kind == 1 and not bridge:
            continue
        flags = kind | bridge << 4 | int(min(3, layer)) << 5
        lines.extend(struct.pack('<4hBB', *[round(2 * a) for a in p + q], round(4 * width), flags))


def feature(pts):
    return {'type': 'Polygon', 'coordinates': [pts + [pts[0]]]}


def shade(x, z, w, d, angle, height, *_):
    c, s = math.cos(angle), math.sin(angle)
    poly = [(x + i * w * c - j * d * s, z + i * w * s + j * d * c)
            for i, j in ((-.56, -.56), (.56, -.56), (.56, .56), (-.56, .56))]
    # Project in the same direction as the setting sun. Keep the soft
    # footprint shorter than the full geometric shadow at dusk.
    h = min(145, height * 1.6)
    sx, sz = h * .66, h
    # A convex hull without importing a geometry per building.
    pts = poly + [(i + sx, j + sz) for i, j in poly]
    pts.sort()
    def half(values):
        q = []
        for p in values:
            while len(q) >= 2:
                a, b = q[-2], q[-1]
                if (b[0]-a[0])*(p[1]-a[1]) > (b[1]-a[1])*(p[0]-a[0]):
                    break
                q.pop()
            q.append(p)
        return q
    return feature(half(pts)[:-1] + half(pts[::-1])[:-1]), int(min(230, 101 + height * 1.35))


def bundle():
    buildings, roads_out, streams, parks, paths = [], bytearray(), [], [], []
    for row in Path('taipei.jsonl').open():
        idx, desc, pts, holes = json.loads(row)
        kind = desc[0]
        if kind in ('b', 'p'):
            obj = building(idx, desc, pts)
            if obj:
                buildings.append(obj)
        elif kind in ('r', 't'):
            roads(idx, desc, pts, roads_out, paths)
        elif kind in ('w', 'g'):
            obj = Polygon(pts, holes)
            if obj.area < 102:
                continue
            if not obj.is_valid:
                obj = obj.buffer(0)
            if kind == 'w':
                streams.append((obj, 1))
            else:
                parks.append((obj, [0, 87, 68, 115][desc[1]]))
    print('Solids, routes, water, greens, shadows', len(buildings), len(roads_out)//10, len(streams), len(parks), flush=True)
    print('height sources', collections.Counter(v[7] for v in buildings), flush=True)
    def burn(records, background=0):
        return rasterize(records, out_shape=(SIZE, SIZE), transform=WORLD, fill=background, dtype='uint8')
    land = burn(parks + sorted(paths, key=lambda r:r[1]), 149)
    water = burn(streams)
    land[water != 0] = 0
    shadows = burn([shade(*b) for b in buildings])
    solids = bytearray()
    for x, z, w, d, angle, height, family, src, part in buildings:
        solids.extend(struct.pack('<2h4HBB', round(x*2), round(z*2), round(w*4), round(d*4),
                                  round(angle*65535/math.pi), round(height*4), family, src + 4*part))
    block = struct.pack('<4sHHII', b'SRC1', SIZE, EXTENT, len(solids)//14, len(roads_out)//10)
    block += land.tobytes() + shadows.tobytes() + bytes(solids) + bytes(roads_out)
    write('taipei', block)


if __name__ == '__main__':
    elevation()
    if '--relief' not in sys.argv:
        bundle()
