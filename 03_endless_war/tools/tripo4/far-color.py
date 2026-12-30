"""Run in the working far/ of tools/tripo4/far.py (data/*.npz, project.so).
Use EW_SRC for the verified original bodies. No replacement of existing maps.
"""
from pathlib import Path
import json, struct
import numpy as np
from bake import bake

models = Path(__file__).resolve().parents[2] / 'assets/runtime/models'
def gltf(path):
    raw = path.read_bytes()
    size, = struct.unpack_from('<I', raw,12)
    doc = json.loads(raw[20:20+size])
    def buf(i):
        v = doc['bufferViews'][i]
        start = 28+size+v.get('byteOffset',0)
        return raw[start:start+v['byteLength']]
    a = doc['accessors'][doc['meshes'][0]['primitives'][0]['attributes']['TEXCOORD_0']]
    assert a['componentType']==5126
    uv = np.frombuffer(buf(a['bufferView']),'<f4',count=a['count']*2,offset=a.get('byteOffset',0)).reshape(-1,2)
    return doc,buf,uv

# Both dragon LODs share the original layout. Reuse the actual 2K base map
# byte for byte, without downloading the near mesh during gameplay.
doc,buf,_ = gltf(models/'ar112/zhulong.glb')
color, = (i for i in doc['images'] if 'basecolor' in i['name'])
assert color['mimeType']=='image/webp'
(models/'ar112/zhulong-far-color.webp').write_bytes(buf(color['bufferView']))
for key in ('mini','pao','kui','di'):
    _,_,uv = gltf(models/'tripo4'/f'{key}-far.glb')
    atlas = np.load(f'data/{key}_uv.npz')['U']
    # The pao rig appended independent mouth vertices after unwrapping.
    assert np.array_equal(uv[:len(atlas)],atlas),key
    bake(key,models/'tripo4'/f'{key}-far-color.webp')
