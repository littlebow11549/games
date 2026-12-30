"""Measure shipped binary meshes and embedded texture sizes, independently of render-time overrides."""
import json,struct,io,sys
from pathlib import Path
from PIL import Image
def scan(file):
    data=file.read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    g=json.loads(data[20:20+size])
    meshes=[p for m in g['meshes'] for p in m['primitives']]
    def triangles(p):return g['accessors'][p['indices'] if 'indices' in p else p['attributes']['POSITION']]['count']//3
    def inspect(i):
        t=g['textures'][i]
        item=g['images'][t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source']]
        v=g['bufferViews'][item['bufferView']]
        start=28+size+v.get('byteOffset',0)
        with Image.open(io.BytesIO(data[start:start+v['byteLength']])) as im:
            return [im.width,im.height]
    maps={}
    for m in g.get('materials',[]):
        for k,v in {**m,**m.get('pbrMetallicRoughness',{})}.items():
            if k.endswith('Texture'):
                maps.setdefault(k[:-7],[]).append(inspect(v['index']))
    return dict(tri=sum(map(triangles,meshes)),primitives=len(meshes),vertices=sum(g['accessors'][p['attributes']['POSITION']]['count'] for p in meshes),clips=len(g.get('animations',[])),bones=sum(len(s['joints']) for s in g.get('skins',[])),maps=maps,bytes=len(data))
root=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/runtime/models')
results={str(f.relative_to(root))[:-4]:scan(f) for f in sorted(root.rglob('*.glb'))}
print(json.dumps(results,ensure_ascii=False,indent=2))
