"""AR-071 P04 basketball hoop. Shape follows the approved front, side and back views; the board art is the approved front view with the ring and net lifted off.
Usage: python3 hoop.py <out.glb>   Front +Z, base at y=0, 3.4 x 5.8 x 1.6 m."""
import os, sys
import numpy as np
from PIL import Image
from glbkit import Mesh, chamfer_box, light, save_glb

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = Image.open(os.path.join(HERE, '../ref/brave_guy_eyeprop_P04_basketball_hoop.png')).convert('RGB')
K = SHEET.width / 1500                       # the notes below were measured on a 1500 px wide copy
cut = lambda x0, y0, x1, y1: SHEET.crop([round(v * K) for v in (x0, y0, x1, y1)])
W, H = 1024, 640
atlas = Image.new('RGB', (W, H), (52, 66, 124)); spot = {}

def lay(name, im, at, size):
    atlas.paste(im.resize(size, Image.LANCZOS), at); spot[name] = (*at, *size)
# ---- the board, with everything that hangs in front of it painted out
B = (243, 9, 516, 159)
board = np.asarray(cut(*B)).copy(); px = lambda x: round((x - B[0]) * K); py = lambda y: round((y - B[1]) * K)
x0, x1 = px(327), px(434)
board[py(112):py(128), px(333.5):px(428)] = board[py(94):py(94) + py(128) - py(112), px(333.5):px(428)][::-1]     # glass inside the square
board[py(127):py(137), px(324):px(437)] = board[py(57):py(57) + py(137) - py(127), px(324):px(437)]                                       # lower bar = upper bar
src = board[py(137):board.shape[0], px(276):px(318)]
for x in range(px(318), px(442)):                                                                                                          # glass and frame below the square
    k = (x - px(318)) % (2 * src.shape[1]); board[py(137):, x] = src[:, k if k < src.shape[1] else 2 * src.shape[1] - 1 - k]
lay('board', Image.fromarray(board), (0, 0), (1024, 440))
lay('pole', cut(361, 214, 399, 455).rotate(90, expand=True), (0, 446), (760, 90))
lay('side', cut(1038, 180, 1069, 455).rotate(90, expand=True), (0, 542), (760, 90))
lay('plate', cut(326, 601, 350, 657), (770, 446), (80, 186))
lay('base', cut(346, 474, 415, 485), (856, 446), (160, 30))
lay('red', cut(262, 12, 500, 18), (856, 482), (160, 24))
lay('steel', cut(355, 459, 367, 466), (856, 512), (40, 40))
atlas.paste((238, 230, 220), (902, 512, 942, 552)); spot['cord'] = (902, 512, 40, 40)
lay('navy', cut(364, 230, 380, 290), (948, 512), (68, 120))

def tex(name, u, v):
    a, b, w, h = spot[name]; u, v = np.clip(u, .02, .98), np.clip(v, .02, .98)
    return np.stack([(a + np.asarray(u) * w) / W, (b + np.asarray(v) * h) / H], -1)
def wrap(front, side=None, up='navy', turn=False):
    """Stretch painted strips over a box; a turned strip lies on its side in the atlas."""
    def uv(p, n):
        lo, hi = p.min(0), p.max(0); k = (p - lo) / np.maximum(hi - lo, 1e-6)
        if abs(n[1]) > .5: return tex(up, k[:, 0], k[:, 2])
        a = k[:, 0] if abs(n[2]) > .5 else k[:, 2]; name = front if abs(n[2]) > .5 else side or front
        return tex(name, 1 - k[:, 1] if not turn else k[:, 1], a) if turn else tex(name, a, 1 - k[:, 1])
    return uv
m = Mesh(); NAVY = 1.45                       # the evening court swallows dark blue, so the metal is painted lighter
X = lambda x: (x - 379.5) * 3.4 / 272
Y = lambda y: (486 - y) * 5.8 / 477
Z = lambda x: (x - 1082.5) * 1.6 / 129

# ---- foot, pole, bolts
chamfer_box(m, (-.45, -.035, Z(1018)), (.45, .17, Z(1088)), wrap('base'), .035, '-y', NAVY)
chamfer_box(m, (X(360), .17, Z(1037)), (X(400), Y(120), Z(1070)), wrap('pole', 'side', turn=True), .035, '-y', NAVY)
zc = (Z(1037) + Z(1070)) / 2
def nut(c, r, h, axis=1, sides=8):
    a = np.linspace(0, 2 * np.pi, sides + 1)[:-1] + .4; u, v = [i for i in range(3) if i != axis]; ring = []
    for t in a:
        q = np.zeros(3); q[u] = np.cos(t); q[v] = np.sin(t); ring.append(q)
    up = np.zeros(3); up[axis] = np.sign(h); lo = [c + q * r for q in ring]; hi = [c + q * r * .86 + up * abs(h) for q in ring]
    for i in range(sides):
        j = (i + 1) % sides; n = ring[i] + ring[j]; m.poly([lo[i], lo[j], hi[j], hi[i]], tex('steel', [0, 1, 1, 0], [1, 1, 0, 0]), light(n / np.linalg.norm(n)) * .82, n)
    m.poly(hi, tex('steel', [.5 + .5 * np.cos(t) for t in a], [.5 + .5 * np.sin(t) for t in a]), light(up) * 1.05, up)
for sx in (-1, 1):
    for sz in (-1, 1):
        nut(np.array([sx * .345, .17, zc + sz * .32]), .115, .05); nut(np.array([sx * .345, .22, zc + sz * .32]), .085, .12, sides=6)

# ---- arms: two plates behind the board, a cross bar, and the slanted braces of the front view
for s in (-1, 1):
    chamfer_box(m, (s * .37, 3.84, Z(1037)), (s * .69, 4.60, Z(1068)), wrap('navy'), .03, '', NAVY)
    for y in (4.04, 4.40):
        nut(np.array([s * .53, y, Z(1037)]), .085, -.06, axis=2); nut(np.array([s * .69, y, (Z(1037) + Z(1068)) / 2]), .085, s * .06, axis=0)
    a, b = np.array([s * .69, Y(158) - .16]), np.array([s * .24, Y(196)]); d = (b - a) / np.linalg.norm(b - a); w = np.array([-d[1], d[0]]) * .085
    q = [a + w, b + w, b - w, a - w]; z0, z1 = Z(1041), Z(1066)
    for z, n in ((z0, -1), (z1, 1)): m.poly([[*c, z] for c in q], tex('navy', [0, 1, 1, 0], [0, 0, 1, 1]), NAVY, (0, 0, n))
    for i, j, out in ((0, 1, w), (2, 3, -w)): m.poly([[*q[i], z0], [*q[j], z0], [*q[j], z1], [*q[i], z1]], tex('navy', [0, 1, 1, 0], [0, 0, 1, 1]), light(np.array([*out, 0]) / np.linalg.norm(out)) * NAVY, (*out, 0))
chamfer_box(m, (-.40, 3.92, Z(1046)), (.40, 4.14, Z(1066)), wrap('navy'), .02, '-x+x', NAVY)

# ---- board: rounded red frame around a sunken pane, painted on both sides
bx, y0, y1, zb, zf = 1.7, Y(158), 5.8, Z(1067), Z(1088)
def outline(inset, r, n=4):
    pts = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        ox = cx * (bx - inset - r); oy = (y1 - inset - r) if cy > 0 else (y0 + inset + r)
        for a in np.radians(a0 + np.linspace(0, 90, n)): pts.append([ox + r * np.cos(a), oy + r * np.sin(a)])
    return np.array(pts)
on = lambda p: tex('board', (np.asarray(p)[:, 0] + bx) / (2 * bx), (y1 - np.asarray(p)[:, 1]) / (y1 - y0))
O, S, I = outline(0, .15), outline(.035, .13), outline(.135, .07); N = len(O); lip = .03; sink = .05
for i in range(N):
    j = (i + 1) % N; out = np.array([*(O[i] + O[j] - 2 * np.array([0, (y0 + y1) / 2])), 0]); e = O[j] - O[i]; nrm = np.array([e[1], -e[0], 0]); nrm = nrm / max(np.linalg.norm(nrm), 1e-9); nrm = nrm if nrm @ out > 0 else -nrm
    m.poly([[*O[i], zb + lip], [*O[j], zb + lip], [*O[j], zf - lip], [*O[i], zf - lip]], tex('red', [0, 1, 1, 0], [0, 0, 1, 1]), light(nrm), nrm)
    for z, n, dz in ((zf, 1, -1), (zb, -1, 1)):
        m.poly([[*O[i], z + dz * lip], [*O[j], z + dz * lip], [*S[j], z], [*S[i], z]], on([O[i], O[j], S[j], S[i]]), light(nrm) * 1.12, nrm + np.array([0, 0, n]))
        m.poly([[*S[i], z], [*S[j], z], [*I[j], z], [*I[i], z]], on([S[i], S[j], I[j], I[i]]), 1.0, (0, 0, n))
        m.poly([[*I[i], z], [*I[j], z], [*I[j], z + dz * sink], [*I[i], z + dz * sink]], tex('red', [0, 1, 1, 0], [0, 0, 1, 1]), light(-nrm) * .74, -nrm)
for z, n in ((zf - sink, 1), (zb + sink, -1)): m.poly([[*p, z] for p in I], on(I), 1.0 if n > 0 else .9, (0, 0, n))

# ---- ring, its bracket, and the woven net as thin three-sided cords
ry, rx, rz, tube = Y(134), .50, .36, .05; rc = np.array([0, ry, .8 - rz - tube])
chamfer_box(m, (-.17, ry - .17, zf - .05), (.17, ry + .07, zf + .04), wrap('red', up='red'), .02, '-z')
chamfer_box(m, (-.10, ry - .05, zf + .02), (.10, ry + .04, rc[2] - rz + .05), wrap('red', up='red'), .015, '-z+z')
R, T = 24, 6
def ring(i, k):
    a, b = 2 * np.pi * i / R, 2 * np.pi * k / T; o = np.array([np.cos(a), 0, np.sin(a)]); n = o * np.cos(b) + np.array([0, np.sin(b), 0])
    return rc + o * [rx, 0, rz] + n * tube, n
for i in range(R):
    for k in range(T):
        q = [ring(i, k), ring(i + 1, k), ring(i + 1, k + 1), ring(i, k + 1)]; n = sum(v[1] for v in q); m.poly([v[0] for v in q], tex('red', [0, 1, 1, 0], [.3, .3, .8, .8]), [light(v[1]) * 1.04 for v in q], n)
drop, cords, rows = Y(134) - Y(194), 10, 6
def knot(i, r, way):
    t = r / rows; a = 2 * np.pi * (i + way * r * .5) / cords; s = 1 - .46 * t ** .7
    return rc + np.array([np.cos(a) * (rx - .01) * s, -.03 - (drop - .03) * t, np.sin(a) * (rz - .01) * s])
def cord(a, b, r=.017):
    d = (b - a) / np.linalg.norm(b - a); o = np.array([a[0], 0, a[2] - rc[2]]); o /= np.linalg.norm(o); u = np.cross(d, o); u /= np.linalg.norm(u); o = np.cross(u, d)
    c = [o * np.cos(t) + u * np.sin(t) for t in (0, 2 * np.pi / 3, 4 * np.pi / 3)]
    for i in range(3):
        j = (i + 1) % 3; n = c[i] + c[j]; m.poly([a + c[i] * r, b + c[i] * r, b + c[j] * r, a + c[j] * r], tex('cord', [0, 1, 1, 0], [.3, .3, .7, .7]), 1.08 if n @ o > 0 else .8, n)
for i in range(cords):
    for way in (-1, 1):
        for r in range(rows): cord(knot(i, r, way), knot(i, r + 1, way))
    cord(knot(i, rows, 1), knot(i + 1, rows, 1))
save_glb(sys.argv[1], 'court-hoop', m, atlas)
if len(sys.argv) > 2: atlas.save(sys.argv[2])
