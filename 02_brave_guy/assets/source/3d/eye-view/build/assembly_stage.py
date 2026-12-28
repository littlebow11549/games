"""AR-071 P05 assembly stage. Usage: python3 assembly_stage.py <out.glb>   Front +Z, base at y=0, 10 x 1.5 x 3.1 m."""
import sys
import numpy as np
from PIL import ImageDraw
from viewkit import Sheet, Mesh, beam, chamfer_box, lathe, light, save_glb
A = np.array
s = Sheet('brave_guy_eyeprop_P05_assembly_stage.png', 1600)
s.view('F', (73, 300, 940, 429), 1.75); s.view('B', (71, 644, 822, 775), 1.4); s.view('S', (1090, 300, 1382, 429), 1.6)
s.scale('F', 506.5, 86.3, 427.5, 82.6); s.scale('B', 446.5, -74.7, 773.5, 84); s.scale('S', 1236, 92.9, 427.5, 82.6)
# paving for the deck, painted to match the slabs of the approved three-quarter view
tw, th, ty = 1200, 360, s.y + s.row + 8; pen = ImageDraw.Draw(s.atlas); rnd = np.random.default_rng(5); nx, nz = 10, 3
for i in range(nx):
    for k in range(nz):
        x0, y0, x1, y1 = i * tw // nx, ty + k * th // nz, (i + 1) * tw // nx, ty + (k + 1) * th // nz; d = int(rnd.integers(-7, 8)); c = (166 + d, 160 + d, 178 + d)
        pen.rectangle((x0, y0, x1, y1), (112, 106, 130)); pen.rectangle((x0 + 2, y0 + 2, x1 - 3, y1 - 3), tuple(v + 20 for v in c)); pen.rectangle((x0 + 5, y0 + 5, x1 - 4, y1 - 4), c)
        for _ in range(26): px, py, r = rnd.integers(x0 + 10, x1 - 14), rnd.integers(y0 + 10, y1 - 14), rnd.integers(1, 4); e = int(rnd.integers(-8, 9)); pen.ellipse((px, py, px + r * 3, py + r), tuple(v + e for v in c))
assert ty + th <= s.size
X = lambda px: (px - 506.5) / 86.3; Y = lambda py: (427.5 - py) / 82.6; Z = lambda px: (px - 1236) / 92.9
m = Mesh(); cream = s.patch('F', (205, 404.5, 340, 410)); stone = s.patch('F', (150, 418, 350, 425))
deck = lambda p, n: np.stack([np.clip((p[:, 0] + 5) / 10, .002, .998) * tw / s.size, (ty + np.clip((Z(1300) - p[:, 2]) / (Z(1300) - Z(1094)), .005, .995) * th) / s.size], -1)
def body(p, n):
    if n[1] > .5: return deck(p, n)
    if n[2] < -.5: return s.project('B', p[:, 0], p[:, 1])
    if abs(n[0]) > .5: return s.project('S', p[:, 2], p[:, 1])
    return cream(p, n)
top = Y(376)
chamfer_box(m, (-4.93, 0, Z(1096)), (4.93, top, Z(1300)), body, .02, '-y')
for x in (-1, 1): chamfer_box(m, (x * 4.62, top - .10, Z(1093)), (x * 4.97, Y(373.5), Z(1262)), cream, .02)         # coping along the flanks and the back
chamfer_box(m, (-4.62, top - .10, Z(1093)), (4.62, Y(373.5), Z(1108)), cream, .02, '-x+x')
for a, b in ((75, 133), (880, 938)):                                                                              # corner piers
    shaft = s.planar('F', 'S', 'F', ('F', (205, 404.5, 340, 410)))
    chamfer_box(m, (X(a + 2), 0, Z(1258)), (X(b - 2), Y(415), Z(1311)), shaft, .025, '-y'); chamfer_box(m, (X(a + 5), Y(416), Z(1262)), (X(b - 5), Y(384), Z(1306)), shaft, .01, '-y+y'); chamfer_box(m, (X(a), Y(385), Z(1257)), (X(b), Y(370), Z(1311)), shaft, .035)
# navy drape hangs just clear of the stone, with a scalloped lower edge between the rosettes
z = Z(1306); n = 40; lo = lambda px: 400 + 6 * abs(np.sin(np.pi * (px - 241) / 265))
px = np.linspace(132, 881, n + 1)
for a, b in zip(px, px[1:]):
    q = [A([X(a), Y(lo(a)), z]), A([X(b), Y(lo(b)), z]), A([X(b), Y(377), z]), A([X(a), Y(377), z])]; m.poly(q, s.tex('F', [a, b, b, a], [lo(a), lo(b), 377.5, 377.5]), 1.12, (0, 0, 1))
chamfer_box(m, (X(131), Y(378), Z(1290)), (X(882), Y(373), Z(1309)), s.patch('F', (290, 373, 480, 376)), .015, '-x+x')
for c in (241, 507, 771):
    lathe(m, (X(c), Y(383), z), [(.118, 0), (.118, .05), (.09, .085), (.055, .085), (.045, .11), (0, .12)], lambda p, c=c: s.tex('F', c + (p[0] - X(c)) * 84, 383 - (p[1] - Y(383)) * 82), 14, axis=2, cap=(False, False), shade=1.1)
# steps
step = lambda p, nr: s.project('F', p[:, 0], p[:, 1]) if nr[2] > .5 else stone(p, nr)
chamfer_box(m, (X(142), 0, Z(1298)), (X(874), Y(413), Z(1380)), step, .025, '-y-z'); chamfer_box(m, (X(191), Y(414), Z(1298)), (X(823), Y(402), Z(1350)), step, .025, '-y-z')
# lectern with its microphone
wood = s.patch('F', (478, 335, 535, 341)); box = s.planar('F', 'S', 'F', ('F', (478, 335, 535, 341)))
chamfer_box(m, (X(479), top, Z(1201)), (X(534), Y(341), Z(1244)), box, .02, '-y'); chamfer_box(m, (X(475), Y(343), Z(1196)), (X(538), Y(332), Z(1248)), wood, .02)
steel = s.tex('F', [499, 503, 503, 499], [331, 331, 332, 332]); neck = [(501, 333), (501.5, 322), (505, 315), (513, 310)]
lathe(m, (X(501), Y(333), Z(1222)), [(.06, 0), (.05, .03), (0, .035)], lambda p: s.tex('F', [501], [331])[0], 8, cap=(False, False))
for a, b in zip(neck, neck[1:]): beam(m, (X(a[0]), Y(a[1]), Z(1222)), (X(b[0]), Y(b[1]), Z(1222)), .028, .028, steel, ends=False)
k = A([X(515), Y(308.5), Z(1222)]); lathe(m, k, [(0, -.06), (.042, -.04), (.06, 0), (.042, .04), (0, .06)], lambda p: s.tex('F', 515.5 + (p[0] - k[0]) * 60, 308.5 - (p[1] - k[1]) * 60), 8, cap=(False, False))
save_glb(sys.argv[1], 'assembly-stage', m, s.atlas)
