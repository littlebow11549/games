#!/usr/bin/env python3
"""Turn a multi-part Sculta scene into one game prop: one mesh, one painted atlas.

  npx -y sculta-3d@0.6.0 eval --strict --scene --out scene.glb < tools/props/gold-counter.sculta
  python3 tools/bake-prop.py scene.glb assets/runtime/stage-art/eye-props/gold-counter.glb gold-counter

What faces the room is painted once from the front, so the relief gets its own light, shade and worn edges.
Everything else uses a plain patch of the same material. The front is +z, y is up, one unit is one metre.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

SRC, OUT, NAME = sys.argv[1:4]
SIZE, PAD = 1024, 8
RAMP = {
    'gold': ['#3a2009', '#7a4a12', '#b87a1e', '#e2a93a', '#ffe08a'],
    'stone': ['#3d3538', '#6f6463', '#978a84', '#b9aca2', '#e2d7c8'],
    'ink': ['#0c0b12', '#12101a', '#191622', '#211d2c', '#37314a'],
    'lamp': ['#b98f4c', '#efd296', '#fff0c8', '#fffae6', '#ffffff'],
    'glow': ['#ffffff'] * 5,
}
MATS = list(RAMP)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; doc = json.loads(b[20:20 + n]); raw = b[28 + n:]
    def read(i):
        a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
        t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; k = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        assert v.get('byteStride') in (None, np.dtype(t).itemsize * k)
        return np.frombuffer(raw, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    parts = []
    for node in doc['nodes']:
        if 'mesh' not in node: continue
        # Sculta shares one mesh between equal parts and places them with rigid transforms.
        assert 'matrix' not in node and 'children' not in node
        x, y, z, w = node.get('rotation', [0, 0, 0, 1]); k = np.array(node.get('scale', [1, 1, 1]), float)
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        for p in doc['meshes'][node['mesh']]['primitives']:
            name = doc['materials'][p['material']]['name'].split('.')[0]
            parts.append((node.get('name', ''), MATS.index(name), (read(p['attributes']['POSITION']) * k) @ R.T + node.get('translation', [0, 0, 0]), (read(p['attributes']['NORMAL']) / k) @ R.T, read(p['indices']).reshape(-1, 3).astype(int)[:, ::1 if k.prod() > 0 else -1]))
    return parts


def blur(a, r):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1):
        pad = [(0, 0), (0, 0)]; pad[ax] = (3 * r, 3 * r); q = np.pad(a, pad, 'edge')
        a = np.apply_along_axis(np.convolve, ax, q, k, 'valid')
    return a


def noise(h, w, cx, cy, seed):
    g = np.random.default_rng(seed).random((max(2, h // cy + 2), max(2, w // cx + 2))) * 255
    return np.asarray(Image.fromarray(g.astype('u1')).resize((w, h), Image.BICUBIC), float) / 255 - .5


def paint(mat, tone):
    out = np.zeros(tone.shape + (3,)); t = np.clip(tone, 0, 1) * 4; i = np.minimum(t.astype(int), 3); f = (t - i)[..., None]
    for m, name in enumerate(MATS):
        ramp = np.stack([rgb(c) for c in RAMP[name]]); k = mat == m
        out[k] = (ramp[i] * (1 - f) + ramp[i + 1] * f)[k]
    return out


parts = load(SRC)
lo = np.min([p[2].min(0) for p in parts], 0); hi = np.max([p[2].max(0) for p in parts], 0)
S = (SIZE - 2 * PAD) / (hi[0] - lo[0]); FH = int(np.ceil((hi[1] - lo[1]) * S)) + 2 * PAD
assert FH < SIZE - 250, 'front view leaves no room for the plain patches'
to_px = lambda p: np.stack([(p[..., 0] - lo[0]) * S + PAD, (hi[1] - p[..., 1]) * S + PAD], -1)

# --- the front view: depth, normal and material per pixel
depth = np.full((FH, SIZE), lo[2] - .3); normal = np.zeros((FH, SIZE, 3)); normal[..., 2] = 1; mat = np.full((FH, SIZE), -1)
for _, m, pos, nor, idx in parts:
    px = to_px(pos)
    for t in idx:
        a, b, c = px[t]; area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if area >= -1e-9: continue
        x0, y0 = np.maximum(np.floor(px[t].min(0)).astype(int), 0); x1, y1 = np.ceil(px[t].max(0)).astype(int) + 1
        X, Y = np.meshgrid(np.arange(x0, min(x1, SIZE)) + .5, np.arange(y0, min(y1, FH)) + .5)
        u = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / area; v = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / area; w = 1 - u - v
        z = w * pos[t[0], 2] + u * pos[t[1], 2] + v * pos[t[2], 2]; win = (slice(y0, y0 + X.shape[0]), slice(x0, x0 + X.shape[1]))
        k = (u >= -1e-4) & (v >= -1e-4) & (w >= -1e-4) & (z > depth[win])
        depth[win][k] = z[k]; mat[win][k] = m; normal[win][k] = (w[..., None] * nor[t[0]] + u[..., None] * nor[t[1]] + v[..., None] * nor[t[2]])[k]
normal /= np.linalg.norm(normal, axis=-1, keepdims=True) + 1e-9
key = np.array([-.55, .62, .56]); key /= np.linalg.norm(key)
near = np.clip(depth, depth.max() - 1.1, None); seen = (mat >= 0).astype(float)
# Only what is there counts, or the outline against the empty ground would read as one long worn edge.
soft = lambda r: np.where(seen > 0, blur(near * seen, r) / np.maximum(blur(seen, r), 1e-6), near)
crease = np.clip((soft(5) - near) * 9, -.5, 1) * .5 + np.clip((soft(16) - near) * 4, -.3, 1) * .35
worn = np.clip((near - soft(2)) * 26, 0, 1)
H, W = depth.shape; rise = np.linspace(.07, -.07, H)[:, None]
stroke = noise(H, W, 46, 12, 3) * .13 + noise(H, W, 14, 5, 4) * .10 + noise(H, W, 90, 60, 5) * .12
tone = .53 + (normal @ key - key[2]) * .62 - crease * .85 + worn * .30 + rise + stroke
# Beaten metal behind the relief, so the flat door leaves are not one tone.
flat = (normal[..., 2] > .985) & (mat == MATS.index('gold'))
beaten = noise(H, W, 9, 9, 8) + noise(H, W, 5, 5, 9) * .6
swirl = noise(H, W, 74, 62, 21) + noise(H, W, 34, 30, 22) * .45; line = np.abs((swirl * 7) % 1 - .5)
cut = np.clip(1 - line * 9, 0, 1); lip = np.clip(1 - np.abs(np.roll(line, (2, 2), (0, 1)) - .02) * 9, 0, 1) * (1 - cut)
bins, edges = np.histogram(depth[flat], 200); leaf = flat & (np.abs(depth - edges[bins.argmax()]) < .012)  # the largest flat face: the door leaves
tone += flat * (beaten * .08 - .06) + leaf * (lip * .13 - cut * .15)
shine = np.clip(normal @ (key + [0, 0, 1]) / np.linalg.norm(key + [0, 0, 1]), 0, 1) ** 26
tone += shine * (mat == MATS.index('gold')) * ~flat * .42
front = paint(mat, tone)
# Grow the picture past its silhouette so filtering never picks up the empty ground.
known = mat >= 0
for _ in range(PAD):
    for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
        k = np.roll(known, d, ax) & ~known; front[k] = np.roll(front, d, ax)[k]; known |= k
front[~known] = rgb('#7a4a12')

# --- plain patches under it: gold, stone, ink, lamp
atlas = np.zeros((SIZE, SIZE, 3)); atlas[:FH] = front
rest = SIZE - FH; P = {'gold': (0, FH, 560, rest), 'stone': (560, FH, 464, 150), 'ink': (560, FH + 150, 200, rest - 150), 'lamp': (760, FH + 150, 264, rest - 150)}
for name, (x, y, w, h) in P.items():
    t = .52 + noise(h, w, 60, 9, 11) * .16 + noise(h, w, 16, 5, 12) * .10 + noise(h, w, 120, 70, 13) * .14
    atlas[y:y + h, x:x + w] = paint(np.full((h, w), MATS.index(name)), t)
P['glow'] = P['lamp']

# --- one mesh
pos_, nor_, uv_, col_, idx_, base = [], [], [], [], [], 0
for name, m, pos, nor, idx in parts:
    fn = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]]); size = np.linalg.norm(fn, axis=1); fn /= size[:, None] + 1e-12
    x, y, w, h = P[MATS[m]]; low = pos.min(0); span = pos.max(0) - low
    group = np.where(fn[:, 2] > .3, 0, np.where(np.abs(fn[:, 1]) > .6, 1, np.where(np.abs(fn[:, 0]) >= np.abs(fn[:, 2]), 2, 3)))
    # Never seen: undersides on the floor, and the backs of whatever is applied to the doors.
    keep = (size > 1e-12) & ~((fn[:, 1] < -.6) & (pos[idx][:, :, 1].max(1) < .02)) & ~((fn[:, 2] < -.3) & (pos[idx][:, :, 2].min(1) > -.12))
    for g in range(4):
        tri = idx[(group == g) & keep]
        if not len(tri): continue
        used, inv = np.unique(tri, return_inverse=True); q = pos[used]
        if g == 0: uv = to_px(q)
        else:
            a, b = {1: (0, 2), 2: (1, 2), 3: (0, 1)}[g]; k = min(110, (w - 12) / max(span[a], .01), (h - 12) / max(span[b], .01))
            uv = np.stack([(q[:, a] - low[a]) * k + x + 6, (q[:, b] - low[b]) * k + y + 6], -1)
        shade = np.full(len(used), 1.) if g in (0, 1) else np.full(len(used), .86)
        pos_.append(q); nor_.append(nor[used]); uv_.append(uv / SIZE); col_.append(shade); idx_.append(inv.reshape(-1) + base); base += len(used)
pos, nor, uv, col, idx = (np.concatenate(v) for v in (pos_, nor_, uv_, col_, idx_))
nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-9
pic = io.BytesIO(); Image.fromarray(np.clip(atlas, 0, 255).astype('u1')).save(pic, 'JPEG', quality=86, optimize=True)
# Lamps and indicator lights shine by themselves.
lit = np.zeros((SIZE, SIZE, 3)); on = np.isin(mat, [MATS.index('lamp'), MATS.index('glow')]); lit[:FH][on] = front[on] * [1, .93, .74]; x, y, w, h = P['lamp']; lit[y:y + h, x:x + w] = atlas[y:y + h, x:x + w] * [1, .93, .74]
glow = io.BytesIO(); Image.fromarray(np.clip(lit, 0, 255).astype('u1')).resize((512, 512), Image.BILINEAR).save(glow, 'JPEG', quality=80, optimize=True)
c = np.repeat((col * 255).astype('u1')[:, None], 4, 1); c[:, 3] = 255; assert base < 65536
chunks = [pos.astype('<f4').tobytes(), np.pad((nor * 127).round().astype('i1'), ((0, 0), (0, 1))).tobytes(), (np.clip(uv, 0, 1) * 65535).round().astype('<u2').tobytes(), c.tobytes(), idx.astype('<u2').tobytes(), pic.getvalue(), glow.getvalue()]
views, blob = [], b''
for i, ch in enumerate(chunks):
    v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(ch)}
    if i < 4: v |= {'target': 34962, 'byteStride': [12, 4, 4, 4][i]}
    elif i == 4: v['target'] = 34963
    views.append(v); blob += ch + b'\0' * (-len(ch) % 4)
acc = lambda i, t, n, ty, **k: {'bufferView': i, 'componentType': t, 'count': n, 'type': ty, **k}
f32 = pos.astype('<f4')
doc = {'asset': {'version': '2.0', 'generator': 'tools/bake-prop.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': NAME}],
       'meshes': [{'name': NAME, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'COLOR_0': 3}, 'indices': 4, 'material': 0}]}],
       'materials': [{'name': NAME, 'extras': {'gain': 1.85}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .86}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}],
       'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'bufferView': i, 'mimeType': 'image/jpeg'} for i in (5, 6)],
       'accessors': [acc(0, 5126, base, 'VEC3', min=f32.min(0).tolist(), max=f32.max(0).tolist()), acc(1, 5120, base, 'VEC3', normalized=True), acc(2, 5123, base, 'VEC2', normalized=True), acc(3, 5121, base, 'VEC4', normalized=True), acc(4, 5123, len(idx), 'SCALAR')],
       'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
if len(sys.argv) > 4: Image.fromarray(np.clip(atlas, 0, 255).astype('u1')).save(sys.argv[4])
print(NAME, 'size', (hi - lo).round(3).tolist(), 'triangles', len(idx) // 3, 'vertices', base, 'bytes', 28 + len(j) + len(blob))
