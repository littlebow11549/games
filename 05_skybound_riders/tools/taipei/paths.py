"""Bake a separate ODbL street-detail raster from the same Taiwan PBF.
Reproduction and pixel codes in DATA.md. No POI, name or address fields.
"""
from pathlib import Path
from collections import Counter
import gzip, sys
import osmium as osm
from shapely.geometry import Polygon, LineString
from rasterio.features import rasterize
from affine import Affine
from extract import xy, coords

# A 12.288 km square centred on the urban core, at 3 m per sample.
SIZE=4096
def tag(t):
    if t.get('tunnel','no')!='no' or t.get('location')=='underground' or t.get('bridge','no')!='no':
        return None
    road=t.get('highway')
    if road in ('footway','pedestrian','path','cycleway','steps','track'):
        return (160,2.5 if road=='pedestrian' else 1.3)
    if road=='service': return (180,2.1)
    if road in ('living_street','residential','unclassified'): return (200,3.2)
    if t.get('leisure') in ('pitch','track','playground'):return (80,0)
    if t.get('amenity')=='parking' and t.get('parking','surface')=='surface':return (100,0)
    if t.get('landuse') in ('forest','grass','meadow','village_green','recreation_ground') or t.get('natural') in ('scrub','wood','grassland') or t.get('leisure') in ('park','garden'):return (40,0)
    if t.get('landuse') in ('residential','retail','industrial','commercial') or t.get('amenity') in ('school','university'):return (20,0)
    if t.get('building'):return (120,0)
    return None

def bake(source,target):
    processor=(osm.FileProcessor(source).with_locations('flex_mem')
        .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
        .with_filter(osm.filter.KeyFilter('highway','amenity','leisure','landuse','natural','building')))
    items=[]
    for w in processor:
        if len(w.nodes)<2 or not w.nodes[0].location.valid():continue
        x,z=xy(w.nodes[0].lon,w.nodes[0].lat)
        if max(abs(x),abs(z))>6500: continue
        tags=tag(w.tags)
        if not tags:continue
        kind,r=tags
        try: pts=coords(w.nodes)
        except osm.InvalidLocationError:continue
        if r:
            geom=LineString(pts).simplify(.9).buffer(r,quad_segs=1,cap_style=3,join_style=3)
        elif len(pts)>=4 and pts[0]==pts[-1]:
            geom=Polygon(pts)
        else:continue
        if not geom.is_empty:items.append((geom,kind))
    print(Counter(k for g,k in items),flush=True)
    items.sort(key=lambda x:x[1])
    pixels=rasterize(items,out_shape=(SIZE,SIZE),transform=Affine(3,0,-6144,0,3,-6144),fill=0,dtype='uint8')
    out=Path(target)/'skybound_riders_map01_paths.bin'
    out.write_bytes(gzip.compress(pixels.tobytes(),compresslevel=7,mtime=0))
    print(out.stat().st_size)
if __name__=='__main__':bake(sys.argv[1],sys.argv[2])
