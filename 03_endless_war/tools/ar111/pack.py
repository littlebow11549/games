"""AR-111 | Cut the approved drawings and masters into the three small sheets the game loads.
Run from 03_endless_war:  python3 tools/ar111/pack.py
props.webp holds the reliefs, carriage panels and friezes; the rectangles are repeated in js/world/relic-art.js."""
from PIL import Image, ImageFilter
import numpy as np
SRC, OUT = 'assets/source/pic/level5/', 'assets/runtime/pic/ar111/'
def art(name): return Image.open(SRC + 'ew5_prop_' + name + '.png').convert('RGB')
def cut(im, quad, size):  # quad: top-left, bottom-left, bottom-right, top-right
    return im.transform(size, Image.QUAD, [v for p in quad for v in p], Image.BICUBIC)
def rect(im, x0, y0, x1, y1, size): return cut(im, [(x0, y0), (x0, y1), (x1, y1), (x1, y0)], size)
sheet = Image.new('RGB', (1024, 512), (150, 140, 120))
def put(im, x, y):  # two pixels of bleed so mip levels stay clean
    w, h = im.size
    sheet.paste(im.resize((w + 8, h + 8)), (x - 4, y - 4)); sheet.paste(im, (x, y))
stele = art('beast-stele')
for i, (a, b) in enumerate([(143.6, 218), (438, 514), (731.6, 806.8), (1024.4, 1101.2), (1318.8, 1395.6)]):
    put(rect(stele, a, 575.4, b, 861.4, (80, 300)), 8 + i * 92, 8)
car = art('monorail-car')
put(rect(car, 421, 437, 950, 640, (536, 204)), 476, 8)
put(rect(car, 61, 437, 313.5, 640, (256, 204)), 476, 224)
put(cut(art('armillary'), [(205.5, 660.5), (200.5, 726), (356.5, 726), (350.5, 660.5)], (240, 104)), 744, 224)
put(rect(art('winch'), 204, 619, 332, 647, (240, 64)), 744, 340)
put(rect(art('resonance-dais'), 194.6, 668, 341.6, 730, (240, 104)), 8, 324)
sheet.save(OUT + 'props.webp', quality=90, method=6)
# A quiet, mirrored marble from the end wall of the carriage.
m = car.crop((120, 478, 258, 562)).resize((256, 256), Image.LANCZOS)
q = Image.new('RGB', (512, 512)); q.paste(m, (0, 0)); q.paste(m.transpose(0), (256, 0)); q.paste(m.transpose(1), (0, 256)); q.paste(m.transpose(0).transpose(1), (256, 256))
q.save(OUT + 'marble.webp', quality=84, method=6)
# Floor: keep the veins of the approved jade plates and drop their colour, so each room can tint them.
a = np.asarray(Image.open(SRC + 'ew5_tex_jade-floor.png').convert('L').resize((1024, 1024), Image.LANCZOS), dtype=np.float32)
b = np.asarray(Image.open(SRC + 'ew5_tex_worn-floor.png').convert('L').resize((1024, 1024), Image.LANCZOS), dtype=np.float32)
def flat(x):
    wide = np.asarray(Image.fromarray(x.astype('uint8')).filter(ImageFilter.GaussianBlur(60)), dtype=np.float32)
    return x - wide
v = np.clip(226 + flat(a) * 1.15 + flat(b) * .5, 90, 255)
Image.fromarray(v.astype('uint8')).convert('RGB').save(OUT + 'floor.webp', quality=82, method=6)
