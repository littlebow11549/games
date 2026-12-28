"""AR-071 P08 village well and market stall. Usage: python3 village_props.py <well.glb> <stall.glb>
Front +Z, base at y=0. Well 1.1 x 1.1 x 2.6 m, stall 3.1 x 1.9 x 2.8 m."""
import sys
import numpy as np
from viewkit import Sheet, Mesh, beam, chamfer_box, lathe, light, save_glb
REF = 'brave_guy_eyeprop_P08_well_market_stall.png'
A = np.array

# ================= well
s = Sheet(REF); s.view('F', (112, 28, 282, 470), 1.9); s.view('S', (476, 28, 648, 470), 1.9)
s.scale('F', 199, 149, 467, 167); s.scale('S', 562, 151, 467, 167); m = Mesh()
Y = lambda py: (467 - py) / 167
wood = s.patch('S', (555, 182, 573, 300)); woodH = s.patch('F', (160, 40, 232, 54)); block = s.patch('F', (130, 309, 158, 328)); slat = s.tex('S', [558, 558, 570, 570], [184, 290, 290, 184])
stone = lambda p: s.tex('F', 199 + np.clip(p[0] / .455, -1, 1) * 53, max(337, 465 - p[1] * 167))
R = .455
lathe(m, (0, 0, 0), [(R, 0), (R, Y(333)), (R - .025, Y(326)), (R - .12, Y(326)), (R - .13, Y(334)), (R - .13, .55)], stone, 18, cap=(False, False))
lathe(m, (0, .56, 0), [(R - .13, 0), (0, .001)], lambda p: s.tex('S', [540], [300])[0], 12, shade=.35, cap=(False, False))
for x in (-1, 1):
    chamfer_box(m, (x * .30, 0, -.08), (x * .485, Y(165), .08), wood, .015, '-y')
    chamfer_box(m, (x * .275, Y(333), -.13), (x * .52, Y(304), .13), block, .02)
    chamfer_box(m, (x * .32, 0, -.12), (x * .515, Y(436), .12), block, .02, '-y')
    # gable timbers sit just outside the posts
    for z in (-1, 1): beam(m, (x * .455, Y(72), z * .02), (x * .455, Y(176), z * .50), .085, .09, slat, (1, 0, 0)); beam(m, (x * .39, Y(222), z * .06), (x * .39, Y(176), z * .30), .07, .07, slat, (1, 0, 0))
    chamfer_box(m, (x * .33, Y(168), -.065), (x * .455, Y(74), .065), wood, .012, '-y')
    chamfer_box(m, (x * .41, Y(173), -.40), (x * .50, Y(152), .40), s.patch('S', (506, 154, 618, 170)), .012)
    beam(m, (x * .32, Y(214), 0), (x * .14, Y(178), 0), .07, .07, slat, (0, 0, 1))
rope = lambda p: s.tex('F', 199 + p[0] * 149, 229 + p[2] * 100)
lathe(m, (0, Y(229), 0), [(.065, -.31), (.065, .31)], lambda p: s.tex('F', 162 + (p[0] + .31) * 20, 228 + p[2] * 90), 8, axis=0, cap=(False, False))
lathe(m, (0, Y(229), 0), [(.07, -.145), (.115, -.125), (.115, .125), (.07, .145)], rope, 10, axis=0, cap=(False, False))
lathe(m, (0, Y(272), 0), [(.022, 0), (.022, .24)], lambda p: s.tex('F', 199 + p[0] * 120, 467 - p[1] * 167), 6, cap=(False, False))
bucket = lambda p: s.tex('F', 199 + p[0] * 149, 467 - p[1] * 167)
lathe(m, (0, Y(330), 0), [(.145, 0), (.172, Y(281) - Y(330)), (.145, Y(281) - Y(330)), (.13, .2)], bucket, 12, cap=(False, False))
lathe(m, (0, Y(330) + .2, 0), [(.13, 0), (0, .001)], lambda p: s.tex('F', [199], [286])[0], 8, shade=.45, cap=(False, False))
arc = [A([np.cos(t) * .16, Y(284) + np.sin(t) * .12, 0]) for t in np.linspace(0, np.pi, 6)]
for a, b in zip(arc, arc[1:]): beam(m, a, b, .022, .022, s.tex('F', [184, 186, 186, 184], [272, 272, 275, 275]), ends=False)
# roof: three overlapping courses of tiles on each slope
rows = [(60, 98), (94, 134), (130, 173)]; top, eave = A([Y(58), .02]), A([Y(166), .545]); d = (eave - top) / np.linalg.norm(eave - top); nrm = A([d[1], -d[0]]); L = np.linalg.norm(eave - top)
half = lambda t: .415 + .125 * t; hp = lambda t: 56 + 20 * t
for z in (-1, 1):
    for k, (r0, r1) in enumerate(rows):
        t0, t1 = max(0, k / 3 - .02), (k + 1) / 3 + .015; a, b = top + d * L * t0, top + d * L * t1; a0, a1, b0, b1 = a, a + nrm * .03, b + nrm * .015, b + nrm * .075
        P = lambda q, x: A([x, q[0], z * q[1]]); h0, h1 = half(t0), half(t1); n = A([0, nrm[0], z * nrm[1]])
        m.poly([P(a1, -h0), P(a1, h0), P(b1, h1), P(b1, -h1)], s.tex('F', [199 - hp(t0), 199 + hp(t0), 199 + hp(t1), 199 - hp(t1)], [r0 + 2, r0 + 2, r1, r1]), 1.05, n)
        m.poly([P(b1, -h1), P(b1, h1), P(b0, h1), P(b0, -h1)], s.tex('F', [130, 268, 268, 130], [r1 - 6, r1 - 6, r1 - 1, r1 - 1]), .82, (0, -.3, z))
        m.poly([P(a0, -h0), P(a0, h0), P(b0, h1), P(b0, -h1)], s.tex('F', [150, 250, 250, 150], [60, 60, 66, 66]), .42, -n)
        for x in (-1, 1): m.poly([P(a0, x * h0), P(a1, x * h0), P(b1, x * h1), P(b0, x * h1)], s.tex('S', [566, 572, 584, 578], [62, 62, 92, 92]), .9, (x, 0, 0))
chamfer_box(m, (-.40, Y(59), -.075), (.40, Y(36), .075), woodH, .02)
for x in (-1, 1): chamfer_box(m, (x * .34, Y(62), -.10), (x * .54, Y(32), .10), s.patch('S', (551, 38, 574, 58)), .025)
save_glb(sys.argv[1], 'village-well', m, s.atlas, lift=1.2)          # lift: the night village is lit low

# ================= market stall
s = Sheet(REF); s.view('F', (42, 564, 394, 914), 1.7); s.view('S', (462, 560, 674, 914), 1.7)
s.scale('F', 218.5, 112.3, 911, 122.5); s.scale('S', 568, 109.5, 911, 122.5); m = Mesh()
Y = lambda py: (911 - py) / 122.5; X = lambda px: (px - 218.5) / 112.3; Z = lambda px: (px - 568) / 109.5
wood = s.patch('S', (482, 620, 506, 860)); short = s.patch('S', (633, 716, 655, 868)); foot = s.patch('F', (60, 877, 98, 906)); cap = s.patch('S', (470, 569, 508, 599)); slat = s.tex('S', [485, 485, 503, 503], [640, 760, 760, 640]); lath = s.patch('F', (110, 888, 330, 900)); board = s.patch('F', (110, 808, 330, 824))
for x in (-1, 1):
    chamfer_box(m, (x * 1.11, 0, Z(479)), (x * 1.40, Y(590), Z(509)), wood, .025, '-y'); chamfer_box(m, (x * 1.07, Y(606), Z(464)), (x * 1.47, Y(568), Z(513)), cap, .035); chamfer_box(m, (x * 1.06, 0, Z(476)), (x * 1.45, Y(875), Z(520)), foot, .03, '-y')
    chamfer_box(m, (x * 1.11, 0, Z(630)), (x * 1.38, Y(668), Z(657)), short, .025, '-y'); chamfer_box(m, (x * 1.06, 0, Z(622)), (x * 1.46, Y(873), Z(666)), foot, .03, '-y')
    beam(m, (x * 1.24, Y(728), Z(508)), (x * 1.24, Y(668), Z(560)), .13, .12, slat, (1, 0, 0)); beam(m, (x * 1.12, Y(742), Z(643)), (x * .72, Y(690), Z(643)), .13, .11, slat, (0, 0, 1))
chamfer_box(m, (-1.13, Y(827), Z(506)), (1.13, Y(806), Z(668)), board, .02); chamfer_box(m, (-1.12, Y(903), Z(512)), (1.12, Y(885), Z(652)), lath, .015)
chamfer_box(m, (-1.12, Y(886), Z(514)), (1.12, Y(826), Z(646)), s.planar('F', 'S', top=('F', (110, 830, 330, 880))), 0, '-y+y')
def crate(x0, x1, y0, z0, z1, r):
    chamfer_box(m, (X(x0), Y(807), Z(z0)), (X(x1), Y(y0), Z(z1)), lambda p, n: (s.patch('F', r) if abs(n[1]) < .5 else s.patch('F', (110, 756, 176, 762)))(p, n), .015, '-y')
crate(105, 180, 752, 560, 614, (107, 755, 178, 804)); crate(184, 236, 769, 572, 612, (186, 772, 234, 804))
def bottle(cx, base, z, r, h, px):
    f = h / 38
    lathe(m, (X(cx), base, Z(z)), [(r * .55, 0), (r, .10 * f), (r * .98, .17 * f), (r * .45, .235 * f), (r * .40, .27 * f), (r * .5, .275 * f), (r * .42, .31 * f)], lambda p: s.tex('F', cx + (p[0] - X(cx)) / r * px, 805 - (p[1] - base) / (.31 * f) * h if base < Y(780) else 753 - (p[1] - base) / (.31 * f) * h), 9, shade=1.05)
bottle(278, Y(807), 622, .135, 38, 15); bottle(313, Y(807), 604, .145, 44, 17); bottle(128, Y(753), 586, .085, 26, 10); bottle(154, Y(753), 598, .085, 26, 10)
# awning: sagging striped cloth with a scalloped hem all round
prof = [(511, 588), (548, 616), (590, 637), (632, 652), (671, 660)]; Hb, Hf = 1.40, 1.46
line = [(A([Y(y), Z(z)]), y) for z, y in prof]; wid = lambda i: Hb + (Hf - Hb) * i / (len(line) - 1); rows = [581, 598, 616, 634, 654]; edge = lambda i: (130 + (161 - 130) * i / (len(line) - 1))
for i in range(len(line) - 1):
    (a, _), (b, _) = line[i], line[i + 1]; q = [(-wid(i), a), (wid(i), a), (wid(i + 1), b), (-wid(i + 1), b)]; pts = [A([x, c[0], c[1]]) for x, c in q]; n = A([0, b[1] - a[1], a[0] - b[0]]); n = n / np.linalg.norm(n)
    uv = s.tex('F', [218.5 - edge(i), 218.5 + edge(i), 218.5 + edge(i + 1), 218.5 - edge(i + 1)], [rows[i], rows[i], rows[i + 1], rows[i + 1]])
    m.poly(pts, uv, 1.06, n); m.poly([p - n * .025 for p in pts], uv, .55, -n)
def hem(p0, p1, r, out, n=5):
    """One scallop hanging between two points, painted on both sides."""
    t = np.linspace(0, 1, 9); topline = [p0 + (p1 - p0) * v for v in (0, 1)]; low = [p0 + (p1 - p0) * v - A([0, r['h'] + r['d'] * np.sqrt(max(0, 1 - (2 * v - 1) ** 2)), 0]) for v in t]
    ring = [topline[0], *low, topline[1]]; uv = s.tex(r['view'], [r['x'][0] + (r['x'][1] - r['x'][0]) * v for v in (0, *t, 1)], [r['y'](0, 0), *[r['y'](v, 1) for v in t], r['y'](1, 0)])
    m.poly(ring, uv, 1.0, out); m.poly([q - A(out) * .02 for q in ring], uv, .6, -A(out))
xs = [58, 127, 187, 248, 309, 379]
for a, b in zip(xs, xs[1:]):
    w = lambda px: (px - 218.5) / 161 * Hf
    hem(A([w(a), line[-1][0][0], line[-1][0][1]]), A([w(b), line[-1][0][0], line[-1][0][1]]), {'view': 'F', 'x': (a + 1, b - 1), 'h': .16, 'd': .17, 'y': lambda v, lo: 655 if not lo else 672 + 28 * np.sqrt(max(0, 1 - (2 * v - 1) ** 2))}, (0, 0, 1))
for x in (-1, 1):
    marks = [(511, 588, 632), (560, 621, 648), (617, 648, 676), (671, 660, 690)]
    for i in range(3):
        (z0, y0, h0), (z1, y1, h1) = marks[i], marks[i + 1]; wx = lambda z: x * (Hb + (Hf - Hb) * (z - 511) / 160)
        hem(A([wx(z0), Y(y0), Z(z0)]), A([wx(z1), Y(y1), Z(z1)]), {'view': 'S', 'x': (z0 + 2, z1 - 2), 'h': .15, 'd': .18, 'y': lambda v, lo, y0=y0, y1=y1: (y0 + (y1 - y0) * v) + 5 + (0 if not lo else 18 + 20 * np.sqrt(max(0, 1 - (2 * v - 1) ** 2)))}, (x, 0, 0))
chamfer_box(m, (-1.12, Y(603), Z(486)), (1.12, Y(584), Z(506)), lath, .015)
save_glb(sys.argv[2], 'village-stall', m, s.atlas, lift=1.6)
