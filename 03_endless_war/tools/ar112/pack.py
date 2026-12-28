#!/usr/bin/env python3
"""Pack the AR-112 candidates for the game: same meshes, rigs and clips, PNG maps re-encoded as WebP.
The delivered GLB files under assets/source/model/ar112 are read only."""
import io, json, struct
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC, OUT = ROOT / 'assets/source/model/ar112', ROOT / 'assets/runtime/models/ar112'
FILES = {
    'zhulong': 'beast05/runtime/AR112_beast05_near.glb', 'zhulong-far': 'beast05/runtime/AR112_beast05_far.glb',
    'yanlie': 'model10/runtime/AR112_model10_game.glb', 'guard': 'enemy10/runtime/AR112_enemy10_game.glb',
    'miner': 'npc_miner01/runtime/AR112_npc_miner01_game_variants.glb',
}

def pack(raw):
    size = struct.unpack('<I', raw[12:16])[0]
    doc, blob = json.loads(raw[20:20 + size]), raw[28 + size:]
    images = {i['bufferView']: i for i in doc['images']}
    linear = {doc['textures'][m[k]['index']]['source'] for m in doc['materials'] for k in ('normalTexture',) if k in m}
    data = bytearray()
    for n, view in enumerate(doc['bufferViews']):
        start = view.get('byteOffset', 0)
        part = blob[start:start + view['byteLength']]
        if n in images:
            out = io.BytesIO()
            normal = doc['images'].index(images[n]) in linear
            Image.open(io.BytesIO(part)).convert('RGB').save(out, 'WEBP', quality=94 if normal else 90, method=6)
            part = out.getvalue()
            images[n]['mimeType'] = 'image/webp'
        data += b'\0' * (-len(data) % 4)
        view['byteOffset'], view['byteLength'] = len(data), len(part)
        data += part
    for tex in doc['textures']:
        tex.setdefault('extensions', {})['EXT_texture_webp'] = {'source': tex.pop('source')}
    for key in ('extensionsUsed', 'extensionsRequired'):
        doc[key] = sorted({*doc.get(key, []), 'EXT_texture_webp'})
    data += b'\0' * (-len(data) % 4)
    doc['buffers'] = [{'byteLength': len(data)}]
    head = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
    head += b' ' * (-len(head) % 4)
    return (struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(data)) + struct.pack('<I4s', len(head), b'JSON') + head
            + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data))

OUT.mkdir(parents=True, exist_ok=True)
for name, path in FILES.items():
    raw = (SRC / path).read_bytes()
    out = pack(raw)
    (OUT / f'{name}.glb').write_bytes(out)
    print(name, len(raw), '->', len(out))
