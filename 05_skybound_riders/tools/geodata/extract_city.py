"""SR-17.1. Keep only geometry, class and height. © OpenStreetMap contributors, ODbL 1.0."""
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

import orjson
import osmium as osm

from grid import frame

# Share Taipei's OSM highway, feature type, height source and path codes.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'taipei'))
from extract import TAGS, classify
from paths import tag


def measure(tags, key, fallback):
    value = tags.get(key, '').strip()
    if value.endswith(('ft', "'")) or "'" in value:
        return fallback * .3048
    return fallback


def features(name):
    if name == 'shanghai':
        reader = (osm.FileProcessor(name + '.osm.pbf').with_locations('flex_mem')
                  .with_areas(osm.filter.KeyFilter(*TAGS, 'amenity'))
                  .with_filter(osm.filter.EntityFilter(osm.osm.AREA | osm.osm.WAY))
                  .with_filter(osm.filter.KeyFilter(*TAGS, 'amenity')))
        for obj in reader:
            area = obj.is_area()
            if not area and not any(k in obj.tags for k in ('natural', 'highway', 'railway', 'aeroway')):
                continue
            for loop in (obj.outer_rings() if area else (obj.nodes,)):
                try:
                    rings = [loop] + (list(obj.inner_rings(loop)) if area else [])
                    yield obj.orig_id() if area else obj.id, obj.tags, area, [
                        [(p.lon,p.lat) for p in ring] for ring in rings]
                except osm.InvalidLocationError:
                    continue
        return

    # Large extracts: let the native assembler stream just the requested
    # tags and geometry. Discard anonymous non-geometric attributes.
    keys = (*TAGS, 'amenity', 'lanes', 'width', 'tunnel', 'bridge', 'location',
            'layer', 'height', 'building:levels', 'min_height', 'building:min_level', 'parking')
    config = Path(name + '.tags.json')
    config.write_text(json.dumps({'include_tags': keys,
                                  'linear_tags': ['highway','railway','aeroway','natural=coastline']}))
    args = ['osmium','export','-c',str(config),'-a','id','--geometry-types','linestring,polygon',
            '-f','geojsonseq',name+'.osm.pbf']
    with subprocess.Popen(args, stdout=subprocess.PIPE) as proc:
        for line in proc.stdout:
            f = orjson.loads(line[1:])
            t, g = f['properties'], f['geometry']
            coords = g['coordinates']
            if g['type'] == 'LineString':
                yield t['@id'], t, False, [coords]
            elif g['type'] == 'MultiPolygon':
                for poly in coords:
                    yield t['@id'], t, True, poly
            elif g['type'] == 'Polygon':
                yield t['@id'], t, True, coords
        if proc.wait():
            raise RuntimeError('osmium export failed')


def extract(name):
    _, lon, lat, extent, dx, dz = frame(name)
    def project(nodes):
        return [[round((x - lon) * dx, 1), round((lat - y) * dz, 1)] for x,y in nodes]

    def emit(stream, key, info, points, holes=()):
        stream.write(orjson.dumps([key, info, points, holes], option=orjson.OPT_APPEND_NEWLINE))
        counts[info[0]] += 1

    counts = Counter()
    with Path(name + '.jsonl').open('wb') as out:
        for key, t, area, rings in features(name):
            if not area and t.get('natural') == 'coastline':
                desc = ('c',)
            else:
                if not area and not ('highway' in t or 'railway' in t or 'aeroway' in t):
                    continue
                desc = classify(t, area)
                if desc and desc[0] in ('b', 'p'):
                    if t.get('location') == 'underground' or t.get('building') == 'underground':
                        continue
                    if desc[2]:
                        desc = (*desc[:2], measure(t, 'height', desc[2]), *desc[3:])
                elif desc and desc[0] == 'r' and desc[4]:
                    desc = (*desc[:4], measure(t, 'width', desc[4]), desc[5])
                elif area and not desc and (t.get('natural') in ('heath', 'grassland')
                        or t.get('landuse') in ('cemetery', 'orchard', 'allotments')):
                    desc = ('g', 2)
            # Reuse a building footprint for both the shadow and the paths
            # layer. Minor roads which are already classified are reused too.
            micro = None
            if not desc or desc[0] == 'g':
                micro = tag(t)
                if micro and ((micro[1] == 0) != area):
                    micro = None
            if not desc and not micro:
                continue
            if len(rings[0]) < (4 if area else 2):
                continue
            points = project(rings[0])
            holes = [project(ring) for ring in rings[1:]]
            x, z = points[0]
            if max(abs(x), abs(z)) > extent + 80:
                if any(min(p[i] * s for p in points) > extent + 80 for i in (0,1) for s in (-1,1)):
                    continue
            if desc:
                emit(out, key, desc, points, holes)
            if micro and max(abs(x), abs(z)) < 7000:
                emit(out, key, ('m', *micro), points, holes)
    print(name, frame(name), counts, flush=True)


if __name__ == '__main__':
    extract(sys.argv[1])
