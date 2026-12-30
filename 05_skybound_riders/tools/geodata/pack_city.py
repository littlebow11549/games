"""Build ODbL city and detail databases in the existing SR-06.4 layout."""
from collections import Counter, defaultdict
import math
import struct
import sys

import numpy as np
import orjson
from PIL import Image, ImageDraw
from shapely.geometry import LineString, box
from shapely.ops import polygonize, unary_union
from shapely import STRtree, points

from grid import frame
from relief import write

N = 4096
CENTRES = {
    # Density falloffs affect only estimates where both tags are absent.
    'shanghai': [(1150, 130, 2850), (-1740, 240, 4000), (-5130, -30, 2200)],
    'tokyo': [(70, -700, 2400), (-6120, -2040, 1800), (-5750, 1580, 1450),
              (-1620, 2000, 2000), (-5000, -6210, 1200)],
    'hollywood': [(10500, -510, 1700), (-4200, -1200, 950), (-6860, -1040, 980)]
}


def sea(ways, extent):
    """Close directed coastlines at the raster border and classify all faces.

    OSM land is to the left of coastline ways. In X east, Z south, a unit
    normal (-dz,dx) points to the water. Vote independently at every segment;
    do not connect endpoints of different islands or fill an island's bounds.
    """
    frame_box = box(-extent, -extent, extent, extent)
    edges = [LineString(p).intersection(frame_box) for p in ways]
    regions = list(polygonize(unary_union([frame_box.boundary, *edges])))
    if not ways:
        return []
    index = STRtree(regions)
    votes = np.zeros(len(regions))
    for way in ways:
        line = np.asarray(way)
        start, end = line[:-1], line[1:]
        delta = end - start
        length = np.maximum(.01, np.linalg.norm(delta, axis=1))
        normal = delta[:, ::-1] * [-.19, .19] / length[:, None]
        for side in (-1, 1):
            samples = (start + end) / 2 + side * normal
            a, b = index.query(points(samples), predicate='within')
            np.add.at(votes, b, side * length[a])
    print('coastline', len(ways), 'ways,', len(regions), 'regions,',
          sum(votes > 0), 'sea faces', flush=True)
    return [r for r, v in zip(regions, votes) if v > 0]


def volume(key, desc, ring, name, extent):
    typ, family, height, levels, _, _ = desc
    if typ == 'p' and max(height, levels * 3.3) < 40:
        return
    # Longest mapped wall. Scale the oriented rectangle to the real
    # footprint area when the building is concave.
    twice_area = longest = 0
    for (x, z), (x2, z2) in zip(ring, ring[1:]):
        twice_area += x * z2 - x2 * z
        diff = (x2 - x) ** 2 + (z2 - z) ** 2
        if diff > longest:
            longest = diff
            angle = math.atan2(z2 - z, x2 - x) % math.pi
    area = abs(twice_area) / 2
    if area < 19 or longest < 4:
        return
    c, s = math.cos(angle), math.sin(angle)
    u = [x*c + z*s for x,z in ring]
    v = [z*c - x*s for x,z in ring]
    a, b, e, f = min(u), max(u), min(v), max(v)
    w, d = b-a, f-e
    if min(w, d) < 2.5 or max(w, d) > 284:
        return
    x, z = ((a+b)*c - (e+f)*s) / 2, ((a+b)*s + (e+f)*c) / 2
    if max(abs(x), abs(z)) > extent - 26 or math.hypot(x,z) > extent + 720:
        return
    k = .97 * max(.53, min(1, math.sqrt(area/(w*d)) * 1.04))
    source = 2 if height > 2 else 1 if levels > 0 else 0
    if source == 1:
        height = levels * (3.71 if family == 1 else 3.26) + 1.35
    if not source:
        r = (key * 2654435761 & 0xffffffff) / 4294967296
        core = max(0, *(1 - math.hypot(x-i, z-j) / radius for i,j,radius in CENTRES[name]))
        size = min(1, max(0, (area-130)/520))
        if name == 'shanghai':
            storeys = 2 + 3.1*r + size * (1.4 + r * (6 + 14*core))
        elif name == 'tokyo':
            storeys = 1.6 + 1.24*r + size * (1.4 + r * (5 + 13*core))
        else:
            storeys = 1.15 + r + size * (1.2 + r * (2 + 9*core))
        if family in (3, 4, 5, 6):
            storeys = 1.2 + 1.9*r
        height = 3.32 * round(storeys) + .77
    return x, z, w*k, d*k, angle, min(720, max(3.2, height)), family, source + 4*(typ=='p')


def select(buildings, limit=156000):
    if len(buildings) <= limit:
        return buildings
    # The first pass favours the most significant building in each 52 m
    # cell. The rest go to taller, larger and more central volumes.
    values = np.asarray(buildings)
    x,z,w,d,_,h,_,flags = values.T
    key = (x//52)*1024 + z//52
    distance = np.hypot(x,z)
    score = np.sqrt(w*d) * np.sqrt(h) * (1 + (flags > 0)*.17) * (1.25 - .61*np.minimum(1, distance/13000))
    score += (h > 42)*100000 + (distance < 1450)*10000
    order = np.argsort(-score, kind='stable')
    _, first = np.unique(key[order], return_index=True)
    score[order[first]] += 4000
    keep = np.sort(np.argsort(-score, kind='stable')[:limit])
    return [buildings[i] for i in keep]


def shade(draw, x, z, w, d, angle, height, family, flags, unit):
    # Convex sweep of each selected footprint towards the southeast.
    c, s = math.cos(angle), math.sin(angle)
    x, z = x/unit + 2048, z/unit + 2048
    w, d = .56*w/unit, .56*d/unit
    dz = min(145, height*1.6)/unit
    dx = .66*dz
    poly = [(x+i*c-j*s, z+i*s+j*c) for i,j in ((-w,-d),(w,-d),(w,d),(-w,d))]
    points = []
    for p,q in zip(poly,poly[1:]+poly[:1]):
        if (q[0]-p[0])*dz < (q[1]-p[1])*dx:
            points.extend([(p[0]+dx,p[1]+dz), (q[0]+dx,q[1]+dz)])
        else:
            points.extend([p,q])
    draw.polygon(points, int(min(230, 101 + height*1.35)))


def bundle(name):
    _, _, _, extent, _, _ = frame(name)
    unit = extent/2048
    def pixels(ring, scale=unit):
        return [(x/scale+2048, z/scale+2048) for x,z in ring]

    land = Image.new('L', (N,N), 149)
    ground = ImageDraw.Draw(land)
    detail = Image.new('L', (N,N))
    atlas = ImageDraw.Draw(detail)
    water = Image.new('L', (N,N))
    wet = ImageDraw.Draw(water)
    lines, coast, streams, buildings = bytearray(), [], [], []
    small, roads = defaultdict(list), defaultdict(list)
    with open(name + '.jsonl','rb') as src:
        for line in src:
            key, desc, pts, holes = orjson.loads(line)
            kind = desc[0]
            if kind == 'c':
                coast.append(pts)
            elif kind == 'w':
                streams.append((pts,holes))
            elif kind == 'g':
                ground.polygon(pixels(pts), [0,87,68,115][desc[1]])
                for h in holes:
                    ground.polygon(pixels(h),149)
            elif kind == 'm':
                small[desc[1]].append((pts,desc[2]))
            elif kind in ('b','p'):
                b = volume(key, desc, pts, name, extent)
                if b:
                    buildings.append(b)
                if kind == 'b' and max(map(abs,pts[0])) < 6350:
                    small[120].append((pts,0))
            elif kind in ('r','t'):
                _, rank, bridge, lanes, width, layer = desc
                if width < 1:
                    width = max(5.2,lanes*3.33+1) if lanes else (0,6,8,10,14,16,14,18,56)[rank]
                if kind == 't':
                    rank, width = 9, 7.5
                width = min(width, 60)
                if not bridge:
                    roads[rank].append((pts,width))
                    if rank == 1 and max(map(abs,pts[0])) < 6300:
                        small[200].append((pts,3.2))
                        continue
                if rank == 1 and not bridge:
                    continue
                # Preserve curved ramps and stepped bridges, simplify only
                # below the scale resolved by the road mesh.
                if len(pts) > 2:
                    pts = list(LineString(pts).simplify(1.75, preserve_topology=False).coords)
                flags = rank | bridge << 4 | int(min(3,layer)) << 5
                for p,q in zip(pts,pts[1:]):
                    if max(map(abs,p+q)) <= extent and math.dist(p,q) >= 2:
                        lines.extend(struct.pack('<4hBB', *[round(2*a) for a in p+q], round(width*4), flags))
    print(name,'eligible buildings',len(buildings),'roads',len(lines)//10,flush=True)
    for rank, items in sorted(roads.items()):
        for pts,width in items:
            ground.line(pixels(pts),185+7*rank,width=max(1,round(width/unit)))
    roads.clear()
    for rank, items in sorted(small.items()):
        for pts,radius in items:
            if radius:
                atlas.line(pixels(pts,3),rank,width=max(1,round(radius*2/3)))
            else:
                atlas.polygon(pixels(pts,3),rank)
    small.clear()
    for region in sea(coast,extent):
        wet.polygon(pixels(region.exterior.coords),1)
        for h in region.interiors:
            wet.polygon(pixels(h.coords),0)
    for pts,holes in streams:
        wet.polygon(pixels(pts),1)
        for h in holes:
            wet.polygon(pixels(h),0)
    mask = np.asarray(water) != 0
    cover = np.array(land)
    cover[mask] = 0
    buildings = select([b for b in buildings if not mask[int(b[1]/unit+2048), int(b[0]/unit+2048)]])
    print('packed',len(buildings),'height sources',Counter(b[7]%4 for b in buildings),
          'water pixels',int(mask.sum()),flush=True)
    solids = bytearray()
    shadows = Image.new('L', (N,N))
    sun = ImageDraw.Draw(shadows)
    for b in sorted(buildings, key=lambda b:b[5]):
        shade(sun, *b, unit)
    for x,z,w,d,angle,h,family,flags in buildings:
        solids.extend(struct.pack('<2h4HBB',round(x*2),round(z*2),round(w*4),round(d*4),
                                  round(angle*65535/math.pi),round(h*4),family,flags))
    header = struct.pack('<4sHHII',b'SRC1',N,extent,len(solids)//14,len(lines)//10)
    write(name,name,header+cover.tobytes()+shadows.tobytes()+solids+lines)
    write(name,'paths',detail.tobytes())


if __name__ == '__main__':
    bundle(sys.argv[1])
