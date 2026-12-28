"""AR-071 P06 cracked gate mirror. Usage: python3 gate_mirror.py <out.glb>   Front +Z, base at y=0, 2.6 x 4.4 x 0.7 m.
The glass is its own material, so the stage can dim or light it."""
import sys
import numpy as np
from viewkit import Sheet, Mesh, chamfer_box, light, prism, save_glb
A = np.array
s = Sheet('brave_guy_eyeprop_P06_cracked_gate_mirror.png', 1280)
s.view('F', (37, 123, 434, 843), 1.5); s.view('B', (675, 123, 1072, 843), 1.05); s.view('S', (487, 123, 623, 843), 1.05)
s.scale('F', 235.5, 151.2, 841, 162.7); s.scale('B', 873.5, -151.2, 841, 162.7); s.scale('S', 555, -188.6, 841, 162.7)
X = lambda px: (px - 235.5) / 151.2; Y = lambda py: (841 - py) / 162.7; Z = lambda px: (555 - px) / 188.6
m = Mesh(); stone = ('F', (82, 330, 118, 395)); face = s.planar('F', 'S', 'B', stone); edge = s.tex('S', [530, 530, 582, 582], [232, 175, 175, 232]); gold = s.patch('F', (68, 404, 124, 424)); gilt = s.tex('F', [140, 332, 332, 140], [710, 710, 704, 704])
def pier(a, b, y0, y1, z0, z1, bevel=.03, skip='', uv=None):
    for f in (0, 1): p, q = (X(a), X(b)) if not f else (-X(a), -X(b)); chamfer_box(m, (min(p, q), Y(y1), Z(z1)), (max(p, q), Y(y0), Z(z0)), uv or face, bevel, skip)
pier(39, 135, 797, 841, 489, 621, .04, '-y'); pier(59, 129, 754, 798, 503, 608, .02, '-y+y'); pier(52, 129, 724, 755, 499, 610, .04); pier(64, 128, 697, 726, 514, 596, .03)
pier(76, 125, 300, 700, 524, 587, .02, '-y+y'); pier(65, 129, 625, 651, 515, 594, .025, '', gold); pier(64, 129, 401, 428, 514, 594, .025, '', gold); pier(75, 128, 428, 487, 520, 590, .02); pier(69, 129, 299, 327, 518, 591, .025)
chamfer_box(m, (X(128), 0, Z(600)), (X(343), Y(815), Z(508)), face, .03, '-y-x+x'); chamfer_box(m, (X(128), Y(816), Z(594)), (X(343), Y(748), Z(516)), face, .01, '-y+y-x+x'); chamfer_box(m, (X(128), Y(749), Z(602)), (X(343), Y(725), Z(505)), face, .035, '-x+x')
# one loop per outline: up the left side, over the arch, down the right side
def loop(w, spring, rise, bottom, n=16, wa=None):
    t = np.linspace(np.pi, 0, n + 1); return [A([-w, Y(bottom)])] + [A([np.cos(a) * (wa or w), Y(spring) + np.sin(a) * rise]) for a in t] + [A([w, Y(bottom)])]
wall = loop(.74, 243, (243 - 160) / 162.7, 726, wa=.945); f0 = loop(106.5 / 151.2, 322, 104 / 162.7, 715); f1 = loop(91.5 / 151.2, 322, 90 / 162.7, 700)
uvf = lambda q: s.project('F', [v[0] for v in q], [v[1] for v in q]); zw, zf, zg, zb = Z(527), Z(517), Z(526), Z(586)
def band(a, b, za, zb_, uv=None, nz=1, shade=1.0, close=True):
    k = len(a)
    for i in range(k if close else k - 1):
        j = (i + 1) % k; m.poly([[*a[i], za], [*a[j], za], [*b[j], zb_], [*b[i], zb_]], uv if uv is not None else uvf([a[i], a[j], b[j], b[i]]), shade, (0, 0, nz))
def rim(a, z0, z1, uv, sign=1, shade=1.0, close=True):
    k = len(a); c = A(a).mean(0)
    for i in range(k if close else k - 1):
        j = (i + 1) % k; e = a[j] - a[i]; n = A([e[1], -e[0], 0]) / max(np.linalg.norm(e), 1e-9); n = n if n[:2] @ ((a[i] + a[j]) / 2 - c) * sign > 0 else -n
        m.poly([[*a[i], z0], [*a[j], z0], [*a[j], z1], [*a[i], z1]], uv, light(n) * shade, n)
band(wall, f0, zw, zw); rim(wall, zb, zw, edge, close=False)
band(f0, [f0[i] + (f1[i] - f0[i]) * .3 for i in range(len(f0))], zf - .02, zf); band([f0[i] + (f1[i] - f0[i]) * .3 for i in range(len(f0))], f1, zf, zf - .01); rim(f0, zw - .01, zf - .02, gilt, 1); rim(f1, zg - .01, zf - .01, gilt, -1, .8)
ub = lambda q: s.project('B', [v[0] for v in q], [v[1] for v in q]); c = A([0, Y(500)])
for i in range(len(wall) - 1): m.poly([[*wall[i], zb], [*wall[i + 1], zb], [*c, zb]], ub([wall[i], wall[i + 1], c]), 1.0, (0, 0, -1))
m.poly([[*wall[0], zb], [*wall[-1], zb], [*c, zb]], ub([wall[0], wall[-1], c]), 1.0, (0, 0, -1))
# springers and the keystone
for f in (0, 1):
    o = [(63, 243), (69, 238), (126, 252), (133, 258), (124, 296), (118, 303), (66, 295), (62, 288)]; o = o if not f else [(471 - x, y) for x, y in o]; prism(m, s, o, Z(590), Z(519), edge, bevel=.05)
prism(m, s, [(181, 141), (207, 131), (237, 126), (268, 131), (294, 141), (278, 187), (262, 200), (212, 200), (197, 187)], Z(598), Z(514), edge, bevel=.05)
prism(m, s, [(212, 143), (237, 139), (263, 143), (254, 205), (221, 205)], Z(530), Z(505), s.tex('F', [222, 252, 252, 222], [180, 180, 150, 150]), back=None, bevel=.08)
glass = Mesh(); c = A([0, Y(480)])
for i in range(len(f1)):
    j = (i + 1) % len(f1); q = [f1[i], f1[j], c]; glass.poly([[*v, zg] for v in q], uvf(q), 1.05, (0, 0, 1))
save_glb(sys.argv[1], 'gate-mirror', m, s.atlas, extra=[(glass, 'mirror-glass', .22, 0)])
