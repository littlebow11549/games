"""把無盡之戰巨靈戰的橘紅爆擊與兩款相近特效整理成 6 格 × 5 列的疊加貼圖。"""
from PIL import Image
import numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2]; S = R / '03_endless_war/assets/runtime/pic/fx'; N = 192
def cells(f, c, r):
    im = Image.open(S / f).convert('RGBA'); bg = Image.new('RGBA', im.size, (0, 0, 0, 255)); bg.alpha_composite(im); bg = bg.convert('RGB')
    w, h = im.size[0] // c, im.size[1] // r
    return [bg.crop((i % c * w, i // c * h, i % c * w + w, i // c * h + h)) for i in range(c * r)]
out = Image.new('RGB', (N * 6, N * 5)); yy, xx = np.mgrid[0:N, 0:N]
rad = np.hypot(xx - N / 2 + .5, yy - N / 2 + .5) / (N / 2); mask = 1 - np.clip((rad - .5) / .46, 0, 1); mask = (mask * mask * (3 - 2 * mask))[..., None]
def put(row, frames, cx, cy, side, tint=(1, 1, 1), fade=True):
    for i, f in enumerate(frames):
        x, y = int(cx * f.size[0] - side / 2), int(cy * f.size[1] - side / 2)
        a = np.asarray(f.crop((x, y, x + side, y + side)).resize((N, N), Image.LANCZOS)).astype(float) * np.array(tint) * (mask if fade else 1)
        out.paste(Image.fromarray(np.clip(a - 3, 0, 255).astype('uint8')), (i * N, row * N))
h = cells('huaban_5879123091_full.webp', 5, 5)
put(0, [h[i] for i in (0, 2, 3, 4, 5, 6)], .475, .46, 372); put(1, [h[i] for i in range(8, 14)], .285, .64, 300); put(2, [h[i] for i in range(14, 20)], .765, .42, 338)
j = cells('jade-hit-6685380890-compact.webp', 4, 4); put(3, j[3:9], .5, .5, 326, (1.08, .72, .42), False)
z = cells('attack-pairs/zhulong-small.webp', 5, 2); put(4, z[1:7], .5, .5, 274, (1.1, .8, .6), False)
out.save(R / '02_brave_guy/assets/runtime/pic/fx/brave_guy_fx02_glow_hits_6x5.webp', quality=86, method=6)
