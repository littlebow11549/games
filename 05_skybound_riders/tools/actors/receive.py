"""AR-122. Stage the five untouched GLBs in a local build directory after hash checks."""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

repo = Path(__file__).resolve().parents[3]
manifest = repo / 'docs/art-requests/deliveries/AR-122/manifest-v1.json'
out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
sha = lambda data: hashlib.sha256(data).hexdigest()
for item in json.loads(manifest.read_text())['jobs']:
    source = repo/item['file']
    data = source.read_bytes()
    if source.suffix == '.zip':
        if sha(data) != item['archive_sha256']:
            raise ValueError(source)
        with zipfile.ZipFile(source) as z:
            glb, = [f for f in z.namelist() if f.endswith('.glb')]
            data = z.read(glb)
    if sha(data) != item['sha256']:
        raise ValueError(item['id'])
    target = out/(item['id']+'.glb')
    if not target.exists() or sha(target.read_bytes()) != item['sha256']:
        target.write_bytes(data)
    print(item['id'], len(data), item['sha256'][:12])
