"""Small helpers shared by the AR-071 prop builders: chamfered solids, planar UVs, GLB writer. Needs numpy and Pillow."""
import io, json, struct
import numpy as np
from PIL import Image


class Mesh:
    def __init__(self):
        self.p, self.n, self.t, self.c = [], [], [], []

    def poly(self, pts, uvs, shade=1.0, out=None):
        """Convex polygon as a fan. `out` fixes the winding; `shade` is a number, one colour, or a colour per vertex."""
        pts = np.asarray(pts, float); uvs = np.asarray(uvs, float)
        sh = np.broadcast_to(np.asarray(shade, float), (len(pts), 3))
        n = np.zeros(3)
        for i in range(1, len(pts) - 1):
            n += np.cross(pts[i] - pts[0], pts[i + 1] - pts[0])
        l = np.linalg.norm(n)
        if l < 1e-9:
            return
        n /= l
        if out is not None and n @ np.asarray(out, float) < 0:
            pts, uvs, sh, n = pts[::-1], uvs[::-1], sh[::-1], -n
        for i in range(1, len(pts) - 1):
            for k in (0, i, i + 1):
                self.p.append(pts[k]); self.n.append(n); self.t.append(uvs[k]); self.c.append(sh[k])

    @property
    def triangles(self):
        return len(self.p) // 3


def light(n):
    """Painted light on small faces: tops catch it, undersides fall into violet shade."""
    k = 1 + .30 * max(0, n[1]) - .42 * max(0, -n[1])
    return np.array([k, k, k + .05 * max(0, -n[1])])


def chamfer_box(mesh, lo, hi, uv, bevel=.02, skip='', shade=1.0):
    """Box with chamfered edges. uv(points, normal) -> texture coordinates. skip: faces left out, e.g. '-y-z'."""
    lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float)
    b = min(bevel, *(.45 * (hi - lo)))
    axes = 'xyz'; inner = {}
    for a in range(3):
        for s in (-1, 1):
            if ('-' if s < 0 else '+') + axes[a] in skip:
                continue
            u, v = [i for i in range(3) if i != a]; pts = []
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                q = np.zeros(3); q[a] = hi[a] if s > 0 else lo[a]
                q[u] = hi[u] - b if su > 0 else lo[u] + b; q[v] = hi[v] - b if sv > 0 else lo[v] + b
                pts.append(q)
            n = np.zeros(3); n[a] = s; inner[(a, s)] = pts
            mesh.poly(pts, uv(np.array(pts), n), light(n) * shade, n)
    if b < 1e-4:
        return
    for a in range(3):
        u, v = [i for i in range(3) if i != a]
        for su in (-1, 1):
            for sv in (-1, 1):
                if ('-' if su < 0 else '+') + axes[u] in skip or ('-' if sv < 0 else '+') + axes[v] in skip:
                    continue
                def corner(end, on_u):
                    q = np.zeros(3); q[a] = hi[a] - b if end else lo[a] + b
                    q[u] = (hi[u] if su > 0 else lo[u]) - (0 if on_u else su * b); q[v] = (hi[v] if sv > 0 else lo[v]) - (su * 0 + sv * b if on_u else 0)
                    return q
                pts = np.array([corner(0, 1), corner(1, 1), corner(1, 0), corner(0, 0)])
                n = np.zeros(3); n[u] = su; n[v] = sv; n /= np.linalg.norm(n)
                main = np.zeros(3); k = u if u != 1 else v; main[k] = n[k] / abs(n[k])
                rim = 1.22 if n[1] > .3 else .72 if n[1] < -.3 else 1.06
                mesh.poly(pts, uv(pts, main), rim * np.asarray(shade), n)


def save_glb(path, name, mesh, atlas, glow=None, quality=87, lift=1.0, extra=()):
    """extra: more solids sharing the atlas, each (mesh, material name, roughness, metalness)."""
    blob, views, acc, prims, mats, boxes = b'', [], [], [], [], []; count = [0, 0]
    pad = lambda a: np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1)
    for mesh, label, rough, metal in [(mesh, name, .86, 0), *extra]:
        p = np.asarray(mesh.p, '<f4'); low = p[:, 1].min()
        if 0 < low < .08: p[p[:, 1] < low + 1e-3, 1] = 0          # bottoms left open by a chamfer still reach the floor
        n = np.asarray(mesh.n, '<f4'); t = np.asarray(mesh.t, '<f4'); c = np.clip(np.asarray(mesh.c), 0, 1.6).astype('<f4')
        row = np.concatenate([p.round(4), n.round(3), t.round(5), c.round(3)], 1)
        # Eight-bit normals and colours, sixteen-bit UVs: 24 bytes a vertex. Colour is stored against a 1.6 ceiling; the game multiplies it back (extras.gain), with `lift` for the light of its stage.
        uniq, inv = np.unique(row, axis=0, return_inverse=True); inv = inv.reshape(-1)
        parts = [uniq[:, 0:3].astype('<f4'), pad((uniq[:, 3:6] * 127).round().astype('i1')), (uniq[:, 6:8].clip(0, 1) * 65535).round().astype('<u2'), pad((uniq[:, 8:11] / 1.6 * 255).round().clip(0, 255).astype('u1')), inv.astype('<u2' if len(uniq) < 65536 else '<u4')]
        first = len(acc)
        for i, a in enumerate(parts):
            raw = a.tobytes(); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), 'target': 34963 if i == 4 else 34962, **({'byteStride': 4} if i in (1, 2, 3) else {})})
            blob += raw + b'\0' * (-len(raw) % 4)
            d = {'bufferView': len(views) - 1, 'componentType': [5126, 5120, 5123, 5121, 5123 if a.dtype == np.dtype('<u2') else 5125][i], 'normalized': i in (1, 2, 3), 'count': len(a), 'type': ['VEC3', 'VEC3', 'VEC2', 'VEC3', 'SCALAR'][i]}
            if i == 0:
                d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
            acc.append(d)
        prims.append({'attributes': {'POSITION': first, 'NORMAL': first + 1, 'TEXCOORD_0': first + 2, 'COLOR_0': first + 3}, 'indices': first + 4, 'material': len(mats)})
        mat = {'name': label, 'extras': {'gain': round(1.6 * lift, 3)}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': metal, 'roughnessFactor': rough}}
        if glow:
            mat.update(emissiveTexture={'index': 1}, emissiveFactor=[1, 1, 1])
        mats.append(mat); boxes.append(p); count[0] += mesh.triangles; count[1] += len(uniq)
    images = []
    for im, q in [(atlas, quality)] + ([(glow, 82)] if glow else []):
        f = io.BytesIO(); im.convert('RGB').save(f, 'JPEG', quality=q, subsampling=0 if im is atlas else 2); raw = f.getvalue()
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)}); blob += raw + b'\0' * (-len(raw) % 4); images.append({'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'})
    doc = {'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'asset': {'version': '2.0', 'generator': 'AR-071 eye-view prop builder'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': name, 'mesh': 0}],
           'meshes': [{'name': name, 'primitives': prims}],
           'materials': mats, 'textures': [{'source': i, 'sampler': 0} for i in range(len(images))], 'images': images,
           'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    p = np.concatenate(boxes); print(name, count[0], 'triangles', count[1], 'vertices', 28 + len(j) + len(blob), 'bytes', 'box', p.min(0).round(2), p.max(0).round(2))
