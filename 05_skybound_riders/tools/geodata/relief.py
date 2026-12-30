"""Resample Skadi tiles into an independent WGS84 terrain heightfield."""
import gzip
import hashlib
from pathlib import Path
import struct
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, grey_opening, map_coordinates

from grid import frame


def write(name, suffix, raw):
    target = Path(__file__).resolve().parents[2] / 'assets/runtime/models'
    output = target / ('skybound_riders_map' + frame(name)[0] + '_' + suffix + '.bin')
    data = gzip.compress(raw, compresslevel=6, mtime=0)
    output.write_bytes(data)
    print(output.name, len(data), hashlib.sha256(data).hexdigest(), flush=True)


def relief(name):
    _, lon, lat, _, dx, dz = frame(name)
    n, pitch = 1025, 32
    axis = np.arange(-512, 513) * pitch
    x = lon + axis / dx
    y = lat - axis / dz
    # Sample the angular lattice at metric grid vertices, interpolating
    # between samples. Tiles share the boundary row/column.
    raw = np.zeros((n, n), dtype='f')
    for u in range(int(np.floor(x.min())), int(np.floor(x.max())) + 1):
        for v in range(int(y.min()), int(y.max()) + 1):
            tile = 'N%02d%s%03d.hgt.gz' % (v, 'E' if u >= 0 else 'W', abs(u))
            with gzip.open(tile) as f:
                src = np.frombuffer(f.read(), '>i2').reshape(3601, 3601)
            rows, cols = np.floor(y) == v, np.floor(x) == u
            uv = np.meshgrid((1 + v - y[rows]) * 3600, (x[cols] - u) * 3600, indexing='ij')
            raw[np.ix_(rows, cols)] = map_coordinates(src, uv, order=1, output='f', mode='nearest')
    # Low relief: suppress urban roof peaks. Rocky terrain: restore a
    # portion of the local height difference so the ridge line survives.
    raw = np.maximum(raw, 0)
    opened = grey_opening(raw, size=5)
    h = opened + np.clip((opened - 75) / 130, 0, 1) * .51 * (raw - opened)
    h = gaussian_filter(h, .68)
    # Set the in-game lowland datum to 5 m; hydrology is applied only at
    # runtime, keeping OpenStreetMap data separate from this source.
    blend = np.clip((h - 7) / 33, 0, 1)
    h = 5 + (h - 5) * blend ** 2 * (3 - 2 * blend)
    print(name, 'height range', float(h.min()), float(h.max()), flush=True)
    write(name, 'relief', struct.pack('<4sHH', b'SRH1', n, pitch) + np.rint(h * 4).astype('<u2').tobytes())


if __name__ == '__main__':
    for city in sys.argv[1:]:
        relief(city)
