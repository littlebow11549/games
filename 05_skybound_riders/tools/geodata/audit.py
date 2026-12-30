"""Verify SR-17.1 deliverables from disk. No rendering, network or input PBF required."""
import gzip
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from scipy.ndimage import label

from download import inputs
from grid import CITIES, frame

GAME = Path(__file__).resolve().parents[2]
FILES = GAME / 'assets/runtime/models'
MANIFEST = GAME / 'assets/records/geodata.json'

# WGS84. From separate landmark review and spot checks of mapped terrain.
# These anchors are never used by the map converter.
CHECKS = {
    'shanghai': [
        ('Oriental Pearl site', 121.4952608,31.2418925,'land'),
        ('Shanghai Tower',121.5012706,31.2355547,'volume',632),
        ('Jin Mao',121.5014016,31.2372498,'volume',420.5),
        ('SWFC',121.5030405,31.2365768,'volume',492),
        ('Waibaidu Bridge',121.4857363,31.2453136,'bridge'),
        ('Bund Customs House',121.4856441,31.2386397,'land'),
        ('Huangpu north extent',121.53943,31.34224,'water'),
        ('Huangpu north',121.4889,31.242,'water'),
        ('Huangpu centre',121.491,31.235,'water'),
        ('Huangpu bend',121.503,31.2239,'water'),
        ('Nanpu Bridge channel',121.5009255,31.2075287,'water'),
        ('Huangpu south extent',121.46323,31.13083,'water'),
    ],
    'tokyo': [
        ('Tokyo Tower',139.7454465,35.6585907,'land'),
        ('Tokyo Skytree',139.8107138,35.7100453,'land'),
        ('Tokyo Station',139.7659174,35.6812188,'land'),
        ('Odaiba island',139.775,35.625,'land'),
        ('Sumida by Asakusa',139.79907,35.710304,'water'),
        ('Arakawa',139.848344,35.713332,'water'),
        ('Tokyo Bay',139.771,35.604,'water'),
        ('Rainbow Bridge channel',139.7631599,35.6365728,'water'),
        ('Rainbow Bridge south',139.7631599,35.63342,'water'),
        ('Rainbow Bridge',139.7631599,35.6365728,'bridge'),
    ],
    'hollywood': [
        ('Mount Lee',-118.321652,34.1340991,'ridge'),
        ('Griffith Observatory',-118.3003722,34.1182134,'ridge'),
        ('Downtown',-118.2544207,34.0510655,'volume',309.9),
        ('Hollywood Freeway',-118.3286874,34.1065781,'freeway'),
        ('Santa Monica dry beach',-118.495,34.012,'land'),
        ('Santa Monica Pier approach',-118.49775,34.008735,'land'),
        ('Santa Monica Pier seaward',-118.4987,34.008735,'water'),
        ('Santa Monica offshore',-118.504,34.005,'water'),
        ('Venice offshore',-118.485,33.985,'water'),
    ]
}


def audit(name):
    code,lon,lat,extent,dx,dz = frame(name)
    item = {'id':name,'index':code,'origin_lon_lat':[lon,lat],'metres_per_degree':[dx,dz],
            'extent_m':extent,'files':{}}

    def read(suffix):
        path = FILES / ('skybound_riders_map' + code + '_' + suffix + '.bin')
        raw = path.read_bytes()
        item['files'][suffix] = {'path': str(path.relative_to(GAME)), 'bytes':len(raw),
                                 'sha256':hashlib.sha256(raw).hexdigest()}
        return gzip.decompress(raw)

    data = read(name)
    relief = read('relief')
    paths = read('paths')
    magic, n, edge, buildings, routes = struct.unpack_from('<4sHHII',data)
    assert (magic,n,edge) == (b'SRC1',4096,extent)
    assert 50000 <= buildings <= 156000 and routes > 5000
    assert len(data) == 16+n*n*2+14*buildings+10*routes
    assert struct.unpack_from('<4sHH',relief) == (b'SRH1',1025,32)
    assert len(relief) == 8+1025*1025*2
    assert len(paths) == n*n
    values = np.flatnonzero(np.bincount(np.frombuffer(paths,'u1')))
    assert set(values) <= {0,20,40,80,100,120,160,180,200} and {120,160,200} <= set(values)
    heights = np.frombuffer(relief,'<u2',offset=8).reshape(1025,1025)*.25
    cover = np.frombuffer(data,'u1',n*n,16).reshape(n,n)
    shadow = np.frombuffer(data,'u1',n*n,16+n*n)
    assert shadow.max() <= 230 and shadow.max() > 170
    blocks = np.frombuffer(data,'<i2,<i2,<u2,<u2,<u2,<u2,u1,u1',buildings,16+2*n*n)
    roads = np.frombuffer(data,'<i2,<i2,<i2,<i2,u1,u1',routes,16+2*n*n+14*buildings)
    x,z,h = blocks['f0']*.5,blocks['f1']*.5,blocks['f5']*.25
    flags = blocks['f7']
    assert (blocks['f2']>0).all() and (blocks['f3']>0).all() and (h>=3).all()
    assert min(x.min(),z.min()) > -extent and max(x.max(),z.max()) < extent
    assert (roads['f4']>0).all()
    assert all(np.max(np.abs(roads['f'+str(i)])) <= 2*extent for i in range(4))
    rank = roads['f5']&15
    assert np.all((rank>0)&(rank<10))
    item.update({
        'building_records':buildings,'height_tags':int((flags%4==2).sum()),
        'levels_tags':int((flags%4==1).sum()),'estimates':int((flags%4==0).sum()),
        'building_parts':int((flags>=4).sum()), 'road_segments':routes,
        'bridge_segments':int(((roads['f5']&16)!=0).sum()),
        'dem_range_m':[float(heights.min()),float(heights.max())],
        'water_cells':int((cover==0).sum()),'path_codes':values.tolist()
    })
    # Four-connected components catch a dry seam across a river or port.
    components,_ = label(cover==0)
    channels = set()
    unit = 2*extent/n
    checks = []
    for title, lng, latitude, role, *expected in CHECKS[name]:
        u,v = (lng-lon)*dx,(lat-latitude)*dz
        i,j = int((u+extent)/unit),int((v+extent)/unit)
        row = {'label':title,'lon_lat':[lng,latitude],'xz_m':[round(u,2),round(v,2)],
               'category':role,'class':int(cover[j,i]),
               'dem_m':float(heights[round(v/32)+512,round(u/32)+512])}
        if role == 'water':
            assert components[j,i] and row['dem_m'] < 36, row
            channels.add(components[j,i])
            left = np.flatnonzero(cover[j,:i])
            right = np.flatnonzero(cover[j,i:])
            row['open_cross_section_x_m'] = [int((left[-1]+1)*unit-extent) if len(left) else None,
                                             int((right[0]+i)*unit-extent) if len(right) else None]
        elif role in ('bridge','freeway'):
            ids = (roads['f5']&16 != 0) if role=='bridge' else (rank==6)
            a,b,c,d = [roads['f'+str(k)][ids]*.5 for k in range(4)]
            s,t = c-a,d-b
            scale = np.clip(((u-a)*s+(v-b)*t)/np.maximum(s*s+t*t,.01),0,1)
            row['offset_m'] = round(float(np.hypot(u-a-s*scale,v-b-t*scale).min()),2)
            assert row['offset_m'] < 24, row
        else:
            assert cover[j,i],row
            if role == 'volume':
                row['height_m'] = expected[0]
                row['offset_m'] = round(float(np.hypot(u-x,v-z)[abs(h-expected[0])<=.25].min()),2)
                assert row['offset_m'] < 38, row
            elif role == 'ridge':
                assert row['dem_m'] > 240,row
        checks.append(row)
    assert len(channels)==1, ('disconnected water',name,checks)
    item['linked_water_cells'] = int((components==next(iter(channels))).sum())
    item['checks'] = checks
    return item


def main():
    result = {
        'task':'SR-17.1',
        'osm_replication_timestamp':'2026-12-29T21:22:51Z',
        'street_data':'© OpenStreetMap contributors via Geofabrik, 2026-12-29, ODbL 1.0',
        'street_license':'https://opendatacommons.org/licenses/odbl/1-0/',
        'elevation':'Mapzen Terrain Tiles, Skadi. See assets/runtime/models/CREDITS.txt.',
        'documentation':'tools/geodata/README.md',
        'inputs':list(inputs()),
        'cities':[audit(name) for name in CITIES]
    }
    MANIFEST.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(MANIFEST)


if __name__ == '__main__':
    main()
