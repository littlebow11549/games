"""Paints the skies of the open-air stages after their approved AR-075 pictures.
python3 tools/paint-yard-skies.py OUTDIR 1-1|1-3|1-4|2-1|2-2
Night skies are painted from noise; the day skies regrade the first stage's own horizon strip."""
import sys, numpy as np
from PIL import Image, ImageFilter
out, name = sys.argv[1], sys.argv[2]
W, H = 4096, 640
R = __file__.rsplit('/tools/', 1)[0] + '/assets/runtime/stage-art/campus-view/horizon.webp'
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ramp(x, st):
    xs = [a for a, _ in st]; cs = np.array([C(b) for _, b in st]); return np.stack([np.interp(x, xs, cs[:, k]) for k in range(3)], -1)
L = np.repeat(51.25 - (np.arange(H) + .5)[:, None] / H * 56.25, W, 1).astype(np.float32); lat = np.radians(L)
lon = np.repeat((((np.arange(W) + .5) / W - .5) * 2 * np.pi)[None], H, 0).astype(np.float32)
def save(img):
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(f'{out}/sky_{name}_yard.webp', quality=88, method=6)

if name in ('1-1', '1-3'):
    s = np.asarray(Image.open(R).convert('RGB'), np.float32) / 255
    lum = s @ np.array([.3, .59, .11], np.float32); blue = s[..., 2] - s[..., 0]
    soft = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(26)), np.float32) / 255
    land = ss(6.4, 4.6, L)
    # Two gaps between the clouds give the plain sky of every row; whatever stays close to them is open sky.
    near = np.full((H, W), 9., np.float32)
    for a, b in ((196, 250), (3300, 3370)): near = np.minimum(near, np.abs(s - np.median(s[:, a:b], 1)[:, None]).max(-1))
    # Scanning down from the open blue, the first cloud met in a column owns everything below its outline.
    plain = np.asarray(Image.fromarray(((near < .10) | (blue > .24)).astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(9))) > 127
    plain |= L > 25.5; sky = np.logical_and.accumulate(plain, 0).astype(np.float32)
    sky = np.asarray(Image.fromarray((sky * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.3)), np.float32) / 255 * (1 - land)
    if name == '1-3':
        open_ = ramp(L, [(4, '#a9d8fb'), (9, '#74b8f4'), (16, '#4a98ea'), (28, '#2f7fdd'), (51, '#1f66c8')])
        dark_, mid, high = C('#a9c2ea'), C('#e4ecfb'), C('#ffffff')
    else:
        open_ = ramp(L, [(4, '#ffe2d2'), (8, '#cfdcf4'), (14, '#93bdf0'), (24, '#6ba4e8'), (51, '#4c88d8')])
        dark_, mid, high = C('#b4a9da'), C('#fbe6e4'), C('#fffaf2')
    wide = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(70)), np.float32) / 255
    t = np.clip(.66 + (lum - soft) * 3.4 + (soft - wide) * 2.6 + ss(8, 26, L) * .18 - .10, 0, 1)[..., None]
    cloud = np.where(t < .55, dark_ + (mid - dark_) * t / .55, mid + (high - mid) * (t - .55) / .45)
    img = cloud * (1 - sky[..., None]) + open_ * sky[..., None]
    g = lum[..., None]; ground = np.clip(g + (s - g) * (1.35 if name == '1-3' else 1.12), 0, 1) * (np.array([.90, 1.0, .92]) if name == '1-3' else np.array([1.0, .98, .95]))
    img = img * (1 - land[..., None]) + ground * land[..., None]
    if name == '1-3': img = np.roll(img, -856, 1)
    save(img); sys.exit()

rs = np.random.RandomState({'1-4': 5, '2-1': 9, '2-2': 21}[name]); perm = rs.rand(64, 64, 64).astype(np.float32)
def noise(p):
    i = np.floor(p).astype(np.int32); f = (p - i).astype(np.float32); f = f * f * f * (f * (f * 6 - 15) + 10); i &= 63; j = (i + 1) & 63
    x0, y0, z0 = i[..., 0], i[..., 1], i[..., 2]; x1, y1, z1 = j[..., 0], j[..., 1], j[..., 2]; u, v, w = f[..., 0], f[..., 1], f[..., 2]
    a = perm[x0, y0, z0] * (1 - u) + perm[x1, y0, z0] * u; b = perm[x0, y1, z0] * (1 - u) + perm[x1, y1, z0] * u
    c = perm[x0, y0, z1] * (1 - u) + perm[x1, y0, z1] * u; d = perm[x0, y1, z1] * (1 - u) + perm[x1, y1, z1] * u
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
def fbm(p, n):
    s = 0; a = .5; t = 0
    for k in range(n): s = s + a * noise(p + k * 7.3); t += a; a *= .52; p = p * 2.07
    return s / t
N = {'1-4': dict(moon=[-.30, .36, -1.], sky=[(-5, '#3a3580'), (4, '#2c2a70'), (12, '#1b1a55'), (24, '#100f40'), (51, '#0a0a30')], dark='#1d1b52', mid='#46427e', high='#7a74b4', cover=(.555, .68), wood=('#15153c', '#0e1030')),
     '2-1': dict(moon=[-.28, .30, -1.], sky=[(-5, '#1f6080'), (5, '#185274'), (13, '#103764'), (24, '#0a2558'), (51, '#06163a')], dark='#0f3258', mid='#1f5a84', high='#4f93b8', cover=(.57, .70), wood=('#0c3350', '#08243c')),
     '2-2': dict(moon=[-.36, .32, -1.], sky=[(-5, '#22336e'), (4, '#1a2a66'), (12, '#111f56'), (24, '#0a1444'), (51, '#060d34')], dark='#101c50', mid='#2c3f80', high='#6d80bd', cover=(.56, .68), wood=('#0d1640', '#081030'))}[name]
d = np.stack([np.sin(lon) * np.cos(lat), np.sin(lat), -np.cos(lon) * np.cos(lat)], -1).astype(np.float32)
moon = np.array(N['moon'], np.float32); moon /= np.linalg.norm(moon); ang = np.degrees(np.arccos(np.clip(d @ moon, -1, 1)))
img = ramp(L, N['sky'])
for n, size, bright in ((1500, .55, .55), (260, 1.0, .95)):
    lay = np.zeros((H, W), np.float32); y = (rs.rand(n) ** 1.2 * 440).astype(int); x = rs.randint(2, W - 2, n); b = rs.rand(n) * .7 + .3; lay[y, x] = b
    if size > .9:
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): lay[np.clip(y + dy, 0, H - 1), x + dx] = b * .45
    img = img + (lay * bright)[..., None] * C('#dfe6ff')
def field(dd, oct=6):
    k = 1 / (np.maximum(dd[..., 1], -.02) + .26); x = dd[..., 0] * k; z = dd[..., 2] * k
    q = np.stack([x * .95 + .22 * z, np.full_like(x, 3.1), z * 1.7 - .25 * x], -1); w = fbm(q * 2.0 + 5, 3)[..., None] - .5
    return fbm(q * 3.0 + w * .9, oct)
f = field(d); t = moon - (d @ moon)[..., None] * d; t /= np.linalg.norm(t, axis=-1, keepdims=True) + 1e-5; g = field(d + t.astype(np.float32) * .014, 5)
cover = ss(*N['cover'], f) * ss(3, 8, L); near = np.exp(-(ang / 26) ** 1.2)
light = np.clip(.34 + (f - g) * 7 + near * .55, 0, 1)[..., None]; dark_, mid, high = C(N['dark']), C(N['mid']), C(N['high'])
cloud = np.where(light < .5, dark_ + (mid - dark_) * light * 2, mid + (high - mid) * (light * 2 - 1))
img = img + (cloud - img) * (cover * .92)[..., None]
a = np.arange(W) / W * 2 * np.pi; far = 4.4 + 1.0 * np.sin(a * 3 + 1) + .7 * np.sin(a * 8 + 2) + .4 * np.sin(a * 19); r = noise(np.stack([np.cos(lon) * 60, L * 1.6 + 9, np.sin(lon) * 60], -1))
for base, col, k in ((0, N['wood'][0], .92), (-1.9, N['wood'][1], 1.0)):
    e = ss(.15, -.25, L - (far[None] + base) - r * 1.8); img = img + (C(col) * (.90 + .2 * r[..., None]) - img) * (e * k)[..., None]
save(img)
