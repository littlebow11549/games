"""AR-071 P09 time clock and reception desk. Usage: python3 lobby_props.py <clock.glb> <desk.glb>
Front +Z, base at y=0. Clock 1.1 x 1 x 3.2 m, desk 3.2 x 1.4 x 1.1 m."""
import sys
import numpy as np
from viewkit import Sheet, Mesh, beam, chamfer_box, lathe, light, save_glb
REF = 'brave_guy_eyeprop_P09_timeclock_reception.png'
A = np.array

# ================= clock
s = Sheet(REF); s.view('F', (128, 33, 326, 551), 1.7); s.view('S', (478, 37, 623, 551), 1.7); s.view('B', (775, 33, 969, 551), 1.7)
s.erase('F', (260, 316, 292, 362), (260, 366, 292, 389)); s.scale('F', 227, 172.7, 549, 160.6); s.scale('S', 550.5, 137, 549, 160.6); s.scale('B', 872, -172.7, 549, 160.6); m = Mesh()
Y = lambda py: (549 - py) / 160.6; X = lambda px: (px - 227) / 172.7; Z = lambda px: (px - 550.5) / 137
face = s.planar('F', 'S', 'B', ('F', (190, 415, 264, 480))); gold = s.patch('F', (150, 241, 167, 258)); wood = s.patch('F', (190, 415, 264, 480))
def bx(x, y0, y1, z0, z1, b=.02, skip='', uv=None): chamfer_box(m, (-x, Y(y1), Z(z0)), (x, Y(y0), Z(z1)), uv or face, b, skip)
bx(X(313), 517, 549, 483, 602, .02, '-y'); bx(X(306), 500, 519, 487, 598, .025)
bx(X(297), 158, 502, 501, 577, .012, '-y+y'); bx(X(311), 141, 160, 493, 586, .015); bx(X(321), 117, 142, 491, 588, .02)
for x in (-1, 1): chamfer_box(m, (x * X(286), Y(262), Z(498)), (x * X(307), Y(239), Z(583)), gold, .012); chamfer_box(m, (x * X(284), Y(500), Z(499)), (x * X(300), Y(489), Z(580)), gold, .008)
# arched hood
n = 10; rx, ry, base = X(296), Y(64) - Y(118), Y(118); z0, z1 = Z(504), Z(584); ang = np.linspace(0, np.pi, n + 1); P = [A([np.cos(t) * rx, base + np.sin(t) * ry]) for t in ang]
for z, sg, v in ((z1, 1, 'F'), (z0, -1, 'B')): q = [A([*p, z]) for p in P]; m.poly(q, s.project(v, [p[0] for p in P], [p[1] for p in P]), 1.0, (0, 0, sg))
for i in range(n):
    a, b = P[i], P[i + 1]; nn = A([*(a + b) / 2 - [0, base], 0]); nn = nn / np.linalg.norm(nn); m.poly([A([*a, z0]), A([*b, z0]), A([*b, z1]), A([*a, z1])], s.tex('S', [508, 508, 578, 578], [112, 90, 90, 112]), light(nn), nn)
ri = .74                                                                                      # raised moulding along the arch
for i in range(n):
    a, b = P[i], P[i + 1]; ia, ib = [A([p[0] * ri, base + (p[1] - base) * ri]) for p in (a, b)]; zz = z1 + .045; nn = A([*(a + b) / 2 - [0, base], 0]); nn = nn / np.linalg.norm(nn)
    m.poly([A([*q, zz]) for q in (a, b, ib, ia)], s.project('F', [q[0] for q in (a, b, ib, ia)], [q[1] for q in (a, b, ib, ia)]), 1.05, (0, 0, 1)); w = s.tex('F', [160, 180, 180, 160], [121, 121, 127, 127])
    m.poly([A([*a, z1]), A([*b, z1]), A([*b, zz]), A([*a, zz])], w, light(nn), nn); m.poly([A([*ia, z1]), A([*ib, z1]), A([*ib, zz]), A([*ia, zz])], w, light(-nn) * .75, -nn)
chamfer_box(m, (-.085, Y(96), Z(520)), (.085, Y(60), z1 + .075), lambda p, nr: s.project('F', p[:, 0], p[:, 1]) if nr[2] > .5 else s.patch('F', (218, 68, 238, 88))(p, nr), .015)
chamfer_box(m, (-.16, Y(68), Z(524)), (.16, Y(56), Z(572)), s.patch('F', (214, 58, 242, 66)), .015)
ball = lambda p: s.tex('F', 228.5 + p[0] * 172, 549 - p[1] * 160.6)
lathe(m, (0, 0, Z(547)), [(.05, Y(58)), (.082, Y(53)), (.082, Y(48)), (.045, Y(44)), (.05, Y(42)), (.035, Y(38)), (0, Y(34.5))], ball, 10, cap=(False, False))
# dial
c = (0, Y(200), Z(577)); dial = lambda p: s.tex('F', 227 + p[0] * 172.7, 549 - p[1] * 160.6)
lathe(m, c, [(.368, 0), (.368, .055), (.345, .078), (.305, .078), (.300, .055), (0, .056)], dial, 24, axis=2, cap=(False, False))
for (px, py) in ((201, 184), (263, 176)):
    e = A([X(px), Y(py), c[2] + .068]); beam(m, A([0, c[1], c[2] + .068]), e, .026, .012, s.tex('F', [224, 230, 230, 224], [303, 303, 303, 303]) * 0 + s.tex('F', [200] * 4, [340] * 4), (0, 0, 1), .55)
lathe(m, (0, c[1], c[2] + .055), [(.03, 0), (.03, .03), (0, .035)], lambda p: s.tex('F', [158], [250])[0], 8, axis=2, cap=(False, False))
# punch machine, card and lever
steel = lambda p, nr: s.project('F', p[:, 0], p[:, 1]) if abs(nr[2]) > .5 else s.patch('F', (197, 338, 256, 350))(p, nr)
chamfer_box(m, (X(194), Y(387), Z(577)), (X(259), Y(333), Z(598)), steel, .02, '-z'); chamfer_box(m, (X(199), Y(333), Z(577)), (X(254), Y(322), Z(591)), s.patch('F', (198, 325, 208, 331)), .012, '-z-y')
beam(m, (X(226), Y(326), Z(584)), (X(226), Y(306), Z(581)), .20, .012, s.tex('F', [209, 209, 243, 243], [331, 307, 307, 331]), (0, 0, 1), 1.1)
beam(m, (X(260), Y(352), Z(589)), (X(278), Y(332), Z(607)), .03, .03, s.tex('F', [152, 164, 164, 152], [244, 244, 254, 254])); k = A([X(279), Y(328), Z(610)])
lathe(m, k, [(0, -.055), (.042, -.035), (.055, 0), (.042, .035), (0, .055)], lambda p: s.tex('F', 158 + (p[0] - k[0]) * 110, 249 - (p[1] - k[1]) * 110), 8, cap=(False, False))
save_glb(sys.argv[1], 'lobby-clock', m, s.atlas)

# ================= reception desk: one outline swept through the painted bands
s = Sheet(REF); s.view('F', (32, 742, 428, 888), 2.2); s.view('B', (686, 750, 1062, 884), 2.2)
s.scale('F', 230, 121.5, 884, 105); s.scale('B', 873.5, -116, 879, 105); m = Mesh()
def path(d, r=.62, k=7):
    """Outline inset by d: back left, round the two front corners, back right."""
    w, f = 1.6 - d, .70 - d; rr = max(r - d, .05); q = [(-w, -.70)]
    q += [(-w + rr - rr * np.cos(t), f - rr + rr * np.sin(t)) for t in np.linspace(0, np.pi / 2, k)]; q += [(w - rr + rr * np.sin(t), f - rr + rr * np.cos(t)) for t in np.linspace(0, np.pi / 2, k)]; return [A(v) for v in q + [(w, -.70)]]
def skin(d0, y0, d1, y1, uv=None, out=1, shade=1.0, inner=False):
    a, b = path(d0), path(d1)
    for i in range(len(a) - 1):
        q = [A([a[i][0], y0, a[i][1]]), A([a[i + 1][0], y0, a[i + 1][1]]), A([b[i + 1][0], y1, b[i + 1][1]]), A([b[i][0], y1, b[i][1]])]; e = a[i + 1] - a[i]; h = A([-e[1], 0, e[0]]); h = h / np.linalg.norm(h); h = h if h @ A([*(a[i] + a[i + 1]) / 2, 0])[[0, 2, 1]] > 0 else -h
        slope = A([0, 1, 0]) * (d1 - d0); nr = h * abs(y1 - y0) * (-1 if inner else 1) + slope; nr = nr / max(np.linalg.norm(nr), 1e-9) * out
        t = uv(q) if uv else s.tex('F', [230 + A(along(v)) * 121.5 for v in q], [884 - v[1] * 105 for v in q])
        m.poly(q, t, light(nr) * shade, nr)
def along(v, flat=.98):
    """The straight front keeps its painting; past it the plain end of the panel runs on round the corner."""
    x, z = abs(v[0]), v[2]; over = 0 if x <= flat else np.hypot(x - flat, .70 - z); return np.sign(v[0]) * (min(x, flat) - .28 * over)
top = lambda q: s.tex('F', 230 + A([v[0] for v in q]) * 95, 778 + A([v[2] for v in q]) * 3); wood = lambda q: s.tex('B', [820, 865, 865, 820], [855, 855, 815, 815])
skin(.05, 0, .05, .13); skin(.05, .13, .12, .155); skin(.12, .155, .12, .86); skin(.12, .86, .07, .885); skin(.07, .885, .07, .925)
skin(.07, .925, .0, .93); skin(.0, .93, .0, 1.07); skin(.0, 1.07, .03, 1.1, top); skin(.03, 1.1, .39, 1.1, top, shade=.98); skin(.39, 1.1, .42, 1.07, top, inner=True); skin(.42, 1.07, .42, .93, top, -1, .9); skin(.42, .93, .36, .93, wood, 1, .5); skin(.36, .93, .36, .0, wood, -1, .85)
for x in (-1, 1):                                                                              # end faces of the two wings
    for w0, w1, y0, y1, (r0, r1) in ((1.18, 1.60, .93, 1.1, (757, 784)), (1.24, 1.50, .13, .93, (790, 862)), (1.24, 1.55, 0, .13, (864, 878))):
        px = [873.5 - x * w * 116 for w in (w0, w1)]; m.poly([A([x * w0, y0, -.70]), A([x * w1, y0, -.70]), A([x * w1, y1, -.70]), A([x * w0, y1, -.70])], s.tex('B', [px[0], px[1], px[1], px[0]], [r1, r1, r0, r0]), 1.0, (0, 0, -1))
chamfer_box(m, (-1.16, 0, -.10), (1.16, .82, .34), s.planar('F', 'F', 'B', ('B', (740, 790, 1005, 797))), .015, '-y+z')
save_glb(sys.argv[2], 'lobby-desk', m, s.atlas)
