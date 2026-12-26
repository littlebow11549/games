"""Build assets/runtime/models/pug-toon.glb from pug-mouth-v2.glb.

The painted-toon base colour replaces the photo-like fur, normal and roughness textures.
Geometry, skeleton, morph targets and clips are copied byte for byte.
"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np

root = Path(__file__).resolve().parents[1] / 'assets/runtime/models'
raw = (root / 'pug-mouth-v2.glb').read_bytes()
size = struct.unpack('<I', raw[12:16])[0]
doc, blob = json.loads(raw[20:20 + size]), raw[28 + size:]

def view(i):
    v = doc['bufferViews'][i]; o = v.get('byteOffset', 0)
    return blob[o:o + v['byteLength']]

base = next(i for i, m in enumerate(doc['images']) if 'basecolor' in m['name'])
img = cv2.imdecode(np.frombuffer(view(doc['images'][base]['bufferView']), np.uint8), cv2.IMREAD_COLOR)
img = cv2.resize(img, (1024, 1024), interpolation=cv2.INTER_AREA)
for _ in range(6):
    img = cv2.bilateralFilter(img, 9, 34, 9)
img = cv2.medianBlur(img, 5)
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
fur = (hsv[..., 0] < 14) & (hsv[..., 1] < 175) & (hsv[..., 2] > 120)  # cream fur stays cream; cloth and gold get richer
hsv[..., 0] = np.where(fur, hsv[..., 0] + 3, hsv[..., 0])
hsv[..., 1] = np.clip(hsv[..., 1] * np.where(fur, .82, 1.28), 0, 255)
hsv[..., 2] = np.clip(255 * (hsv[..., 2] / 255) ** .82, 0, 255)
img = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
if len(sys.argv) > 1:
    cv2.imwrite(sys.argv[1], img)
paint = cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tobytes()

keep = doc['images'][base]['bufferView']
drop = {m['bufferView'] for i, m in enumerate(doc['images']) if i != base}
out, views, remap = bytearray(), [], {}
def put(data):
    out.extend(b'\0' * (-len(out) % 16)); at = len(out); out.extend(data); return at
for i, v in enumerate(doc['bufferViews']):
    if i in drop:
        continue
    remap[i] = len(views); v = json.loads(json.dumps(v)); packed = v.get('extensions', {}).get('EXT_meshopt_compression')
    if i == keep:
        v['byteOffset'] = put(paint); v['byteLength'] = len(paint)
    elif packed:
        o = packed.get('byteOffset', 0); packed['byteOffset'] = put(blob[o:o + packed['byteLength']])
    else:
        v['byteOffset'] = put(view(i))
    views.append(v)
doc['bufferViews'] = views
for a in doc['accessors']:
    if 'bufferView' in a: a['bufferView'] = remap[a['bufferView']]
source = [t['source'] for t in doc['textures']]
tex = source.index(base)
doc['images'] = [{'name': 'Pug_Captain_Toon_basecolor', 'mimeType': 'image/jpeg', 'bufferView': remap[keep]}]
doc['textures'] = [{**doc['textures'][tex], 'source': 0}]
m = doc['materials'][0]; m.pop('normalTexture', None)
m['pbrMetallicRoughness'] = {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}
out.extend(b'\0' * (-len(out) % 4)); doc['buffers'][0]['byteLength'] = len(out)
head = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode(); head += b' ' * (-len(head) % 4)
glb = struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(out)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(out), 0x004E4942) + out
(root / 'pug-toon.glb').write_bytes(glb)
print('pug-toon.glb', len(glb), 'bytes; was', len(raw))
