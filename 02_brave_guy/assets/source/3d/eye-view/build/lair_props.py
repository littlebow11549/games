"""AR-071 P15 crystal ribs and obsidian throne. Usage: python3 lair_props.py <out folder>   Front +Z, base at y=0.
The green seams are lifted off the painting into a glow map."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from viewkit import bleed, Sheet, Mesh, light, prism, rbox, save_glb
A = np.array; out = lambda f: os.path.join(sys.argv[1], f); SHEET = 'brave_guy_eyeprop_P15_crystal_ribs_obsidian_throne.png'


def glow(atlas):
    a = np.asarray(atlas).astype(float); g = np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2]) - 14) / 60, 0, 1); im = Image.fromarray((np.stack([g * 60, g * 235, g * 95], -1)).astype('u1'))
    return Image.blend(im, im.filter(ImageFilter.GaussianBlur(5)), .35)


def ribs():
    s = Sheet(SHEET, 1024); s.view('F', (108, 82, 324, 430), 1.6); s.view('S', (380, 86, 726, 430), 1.5); [bleed(s, k, (150, 140)) for k in 'FS']; m = Mesh(); X = lambda x: (x - 216) / 94.5; Z = lambda z: (z - 553) / 88.2
    # rows: (front y, x left, x right, side y, z back, z front), foot to tip
    big = ((405, 187, 254, 402, 393, 490), (345, 189, 257, 340, 399, 474), (300, 190, 259, 300, 401, 478), (255, 191, 259, 262, 415, 495), (205, 191, 259, 212, 447, 526), (160, 187, 236, 160, 495, 572), (120, 178, 209, 118, 560, 613), (87, 169, 173, 91, 637, 640))
    mid = ((402, 122, 171, 392, 511, 578), (352, 123, 178, 350, 513, 584), (320, 126, 180, 320, 525, 600), (290, 134, 180, 288, 547, 613), (250, 133, 164, 245, 592, 643), (215, 130, 133, 206, 658, 662))
    tiny = ((402, 264, 313, 379, 615, 672), (350, 270, 315, 345, 622, 684), (310, 281, 316, 314, 641, 697), (270, 283, 305, 288, 673, 712), (237, 285, 288, 266, 718, 721))
    for rows, foot, fx, sz in ((big, 425, (174, 258), (385, 495)), (mid, 420, (112, 173), (503, 592)), (tiny, 419, (258, 320), (608, 684))):
        k = 106.5; Y = lambda y: (foot - y) / k; d = .10
        rbox(m, s, (X(fx[0]), 0, Z(sz[0])), (X(fx[1]), Y(rows[0][0]) + .02, Z(sz[1])), {'z': ('F', fx[0] + 3, foot - 15, fx[1] - 3, foot - 3), 'x': ('S', sz[0] + 4, rows[0][3] + 8, sz[1] - 4, rows[0][3] + 18), '*': ('F', fx[0] + 6, foot - 16, fx[1] - 6, foot - 12)}, .035, '-y')
        ring = lambda r: [(x, y, z) for x, z in ((r[1] + (r[2] - r[1]) * .22, r[5]), (r[1] + (r[2] - r[1]) * .74, r[5] - (r[5] - r[4]) * .04), (r[2], r[5] - (r[5] - r[4]) * .34), (r[2], r[4] + (r[5] - r[4]) * .26), (r[1] + (r[2] - r[1]) * .66, r[4]), (r[1] + (r[2] - r[1]) * .24, r[4] + (r[5] - r[4]) * .04), (r[1], r[4] + (r[5] - r[4]) * .34), (r[1], r[5] - (r[5] - r[4]) * .30)) for y in [r]]
        for a, b in zip(rows, rows[1:]):
            P, Q = ring(a), ring(b); w = lambda v: A([X(v[0]), Y(v[1][0]), Z(v[2])]); mid_ = (sum(map(w, P)) / 8 + sum(map(w, Q)) / 8) / 2
            for i in range(8):
                j = (i + 1) % 8; quad = [P[i], P[j], Q[j], Q[i]]; W = [w(v) for v in quad]; n = np.cross(W[1] - W[0], W[2] - W[0]) + np.cross(W[2] - W[0], W[3] - W[0]); n = n / max(np.linalg.norm(n), 1e-9); n = n if n @ (sum(W) / 4 - mid_) > 0 else -n
                uv = s.tex('F', [np.clip(v[0], v[1][1] + 3, v[1][2] - 3) for v in quad], [v[1][0] for v in quad]) if abs(n[2]) > abs(n[0]) * .9 else s.tex('S', [np.clip(v[2], v[1][4] + 4, v[1][5] - 4) for v in quad], [v[1][3] for v in quad]); m.poly(W, uv, 1 + .28 * max(0, n[1]) - .2 * max(0, -n[1]), n)
    save_glb(out('crystal-ribs.glb'), 'crystal-ribs', m, s.atlas, glow(s.atlas), lift=3.0)


def throne():
    s = Sheet(SHEET, 1024); s.view('F', (30, 592, 442, 877), 1.7); s.view('B', (690, 590, 1092, 872), 1.2); s.view('S', (474, 588, 624, 875), 1.2); [bleed(s, k, (150, 140)) for k in 'FBS']; m = Mesh()
    s.scale('F', 235.5, 73, 875, 100.7); s.scale('B', 890.5, -73, 870, 100.7); X = lambda x: (x - 235.5) / 73; Y = lambda y: (875 - y) / 100.7; stone = ('F', 60, 770, 72, 800); lit = ('F', 60, 719, 130, 725); e = s.tex('F', [95, 145, 145, 95], [845, 845, 822, 822])
    def box(r, z0, z1, bevel=.03, skip='', back=None, side=stone, top=lit): rbox(m, s, (X(r[0]), Y(r[3]), z0), (X(r[2]), Y(r[1]), z1), {'+z': ('F', *r), '+y': top, 'x': side, '-z': back or stone, '*': stone}, bevel, skip)
    for f in (0, 1):
        g = lambda a, b: (a, b) if not f else (471 - b, 471 - a)
        a, b = g(35, 172); box((a, 716, b, 852), -.62, -.02, .05, '-y', ('B', 1126 - b, 714, 1126 - a, 848), ('S', 582, 722, 618, 845)); a, b = g(31, 160); box((a, 848, b, 875), -.68, .06, .03, '-y', ('B', 1126 - b, 850, 1126 - a, 868), ('F', 40, 852, 130, 866))
        a, b = g(155, 197); box((a, 754, b, 852), -.20, .34, .045, '-y', None, ('S', 526, 760, 600, 846))
        fl = lambda pts: pts if not f else [(471 - x, y) for x, y in pts]
        prism(m, s, fl([(136, 700), (149, 674), (182, 712), (190, 852), (152, 852)]), -.60, -.06, e, bevel=.05); prism(m, s, fl([(163, 642), (192, 654), (214, 700), (214, 852), (182, 852), (174, 700)]), -.65, -.12, e, bevel=.05)
    prism(m, s, [(186, 642), (236, 594), (285, 642), (276, 852), (196, 852)], -.70, -.20, e, bevel=.05)
    box((193, 788, 287, 852), -.25, .20, .03, '-y'); box((181, 827, 300, 852), .15, .44, .025, '-y-z'); box((139, 848, 341, 875), -.70, .70, .03, '-y', ('B', 797, 850, 984, 868), ('F', 145, 853, 335, 868))
    save_glb(out('obsidian-throne.glb'), 'obsidian-throne', m, s.atlas, glow(s.atlas), lift=3.0)


ribs(); throne()
