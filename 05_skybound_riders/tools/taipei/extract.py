"""Clip public geometry for the optional street-scale Taipei scene.

Usage: python3 extract.py taiwan-261228.osm.pbf taipei.jsonl
Input © OpenStreetMap contributors, ODbL 1.0. No attribution, personal
details or street addresses are taken from feature tags. The public OSM
credit and the resulting data licence are kept in the game and the pack.
Only the source feature IDs for debugging, geometry and class fields survive.
"""
import collections
import json
import math
import re
import sys
from pathlib import Path

import osmium as osm

LON, LAT = 121.525, 25.044
# Local WGS84 tangent frame. X east, minus Z north, in metres.
S = math.sin(math.radians(LAT))
D = 1 - .00669437999014 * S * S
DX = math.pi / 180 * 6378137 * math.cos(math.radians(LAT)) / math.sqrt(D)
DZ = math.pi / 180 * 6378137 * (1 - .00669437999014) / (D ** 1.5)
RADIUS = 13800
ROADS = {'motorway': 6, 'trunk': 5, 'primary': 4, 'secondary': 3, 'tertiary': 2,
         'residential': 1, 'unclassified': 1, 'living_street': 1}
BUILDING = {'office': 1, 'commercial': 1, 'retail': 1, 'hotel': 1, 'apartments': 2,
            'residential': 2, 'house': 2, 'school': 3, 'university': 3, 'hospital': 3,
            'industrial': 4, 'warehouse': 4, 'factory': 4, 'garage': 4, 'hangar': 4,
            'temple': 5, 'church': 5, 'shrine': 5, 'cathedral': 5, 'stadium': 6}
TAGS = ('building', 'building:part', 'highway', 'railway', 'natural', 'water',
        'waterway', 'landuse', 'leisure', 'aeroway', 'man_made')
NUM = re.compile(r'^(\d+(?:\.\d+)?)')


def num(source, default=0):
    if source:
        g = NUM.match(source.strip())
        if g:
            return min(1023, float(g[1]))
    return default


def xy(lon, lat):
    return ((lon - LON) * DX, (LAT - lat) * DZ)


def coords(nodes):
    return [[round((i.lon - LON) * DX, 1), round((LAT - i.lat) * DZ, 1)] for i in nodes]


def near(nodes):
    if len(nodes) < 2:
        return False
    n = nodes[0]
    if not n.location.valid():
        return False
    x, z = xy(n.lon, n.lat)
    if abs(x) < RADIUS and abs(z) < RADIUS:
        return True
    if len(nodes) < 22 and max(abs(x), abs(z)) > RADIUS + 390:
        return False
    return any(n.location.valid() and max(map(abs, xy(n.lon, n.lat))) < RADIUS for n in nodes)


def classify(tags, is_area):
    get = tags.get
    if not is_area:
        if get('tunnel') not in (None, 'no') or get('location') == 'underground':
            return None
        bridge = int(get('bridge') not in (None, 'no'))
        highway = get('highway', '')
        if highway.endswith('_link'):
            kind = max(1, ROADS.get(highway[:-5], 1) - 2)
        else:
            kind = ROADS.get(highway, 0)
        if kind:
            return 'r', kind, bridge, num(get('lanes')), num(get('width')), num(get('layer'))
        if get('railway') in ('rail', 'light_rail', 'monorail', 'subway') and get('layer', '')[:1] != '-':
            return 't', 1, bridge, 0, 0, 0
        if get('aeroway') in ('taxiway', 'runway'):
            return 'r', 8 if get('aeroway') == 'runway' else 7, 0, 0, num(get('width')), 0
        return None
    part = get('building:part')
    building = get('building') or part
    if building and building not in ('no', 'roof', 'construction', 'ruins'):
        return ('p' if part else 'b', BUILDING.get(building, 0),
                num(get('height')), num(get('building:levels')), num(get('min_height')), num(get('building:min_level')))
    if get('natural') == 'water' or get('waterway') == 'riverbank' or get('water') in ('river', 'canal', 'lake', 'reservoir'):
        return 'w', int(get('water') in ('river', 'canal') or get('waterway') == 'riverbank')
    if get('leisure') in ('park', 'garden', 'pitch', 'golf_course', 'recreation_ground'):
        return 'g', 1
    if get('landuse') in ('forest', 'grass', 'recreation_ground', 'meadow', 'farmland', 'village_green') or get('natural') in ('grassland', 'wood', 'scrub'):
        return 'g', 2
    if get('aeroway') == 'aerodrome':
        return 'g', 3
    return None


def main(source, target):
    processor = (osm.FileProcessor(source)
                 .with_locations('flex_mem')
                 .with_areas(osm.filter.KeyFilter(*TAGS))
                 .with_filter(osm.filter.EntityFilter(osm.osm.AREA | osm.osm.WAY))
                 .with_filter(osm.filter.KeyFilter(*TAGS)))
    counts = collections.Counter()
    with Path(target).open('w') as fp:
        for feat in processor:
            is_area = feat.is_area()
            spec = classify(feat.tags, is_area)
            if not spec:
                continue
            loops = feat.outer_rings() if is_area else [feat.nodes]
            for nodes in loops:
                if not near(nodes):
                    continue
                try:
                    points = coords(nodes)
                    inner = [coords(h) for h in feat.inner_rings(nodes)] if is_area else []
                except osm.InvalidLocationError:
                    counts['invalid'] += 1
                    continue
                idx = feat.orig_id() if is_area else feat.id
                fp.write(json.dumps([idx, spec, points, inner], separators=(',', ':')) + '\n')
                counts[spec[0]] += 1
    print('Taipei origin and scale', LON, LAT, DX, DZ, flush=True)
    print(dict(counts), flush=True)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
