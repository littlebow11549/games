"""Fetch only the pinned open data inputs to a user-selected scratch folder."""
import hashlib
from pathlib import Path
import shutil
import urllib.request

ROOT = 'https://download.geofabrik.de/'
SNAPSHOT = '261229.osm.pbf'
SKADI = 'https://s3.amazonaws.com/elevation-tiles-prod/skadi/'
PBF = {
    'asia/china/shanghai': 'e4198e8651b58a190035596c168f3966914cc3918e438d164849002607377cb3',
    'asia/japan/kanto': 'abb8a301ce2e4ea68762a1f4ad61afb52058f4ce675a3f988c62c1626c8831de',
    'north-america/us/california/socal': '4bb5d61c9504c8023848f2d6bacf3c180527927765f7e02313b333cc56a5fce1',
}
HGT = {
    'N31E121': 'd2bb8786c5412677214268bb20afabf9e4229628e9caeb551b5081b3caa2aba6',
    'N35E139': '86b6ceed267a6ae6f23cedaf8a9ce07de049df07880464c7d897eaf297002f1b',
    'N34W119': 'e78bc17e42039111c5de01f73265b3b9997e7ec9501d1c845ceb592c4397d115',
    'N33W119': 'ab3ece8e172559771180a82e9f0ffbbbe4a1a6fd89ae86e9c135862356dd2011',
}


def inputs():
    for region, checksum in PBF.items():
        url = ROOT + region + '/' + region.split('/')[-1] + '-' + SNAPSHOT
        yield {'url': url, 'sha256': checksum}
    for tile, checksum in HGT.items():
        url = SKADI + tile[:3] + '/' + tile + '.hgt.gz'
        yield {'url': url, 'sha256': checksum}


def fetch():
    for item in inputs():
        url = item['url']
        destination = Path(url.split('/')[-1])
        p = destination
        if not p.exists():
            p = Path(destination.name + '.part')
            with urllib.request.urlopen(url, timeout=120) as response, p.open('wb') as out:
                shutil.copyfileobj(response, out, length=1 << 20)
        with p.open('rb') as stream:
            checksum = hashlib.file_digest(stream, 'sha256').hexdigest()
        if checksum != item['sha256']:
            raise RuntimeError('Source changed: ' + url)
        if p != destination:
            p.replace(destination)
        print(destination, checksum)


if __name__ == '__main__':
    fetch()
