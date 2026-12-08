"""Pack AR-028 illustrated strips at native resolution. Requires Pillow and NumPy."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

import numpy as np
from PIL import Image

game = Path(__file__).resolve().parents[1]
source = game / 'assets/source/pic/cinematics'
runtime = game / 'assets/runtime/lossless/pic/cinematics'


def bands(rgb):
    # A hard, full-width cut scores higher than a patch of character linework.
    sample = np.asarray(rgb.resize((160, rgb.height)), dtype=np.float32)
    diff = np.abs(np.diff(sample, axis=0)).mean(axis=2)
    scores = np.quantile(diff, .25, axis=1) + diff.mean(axis=1) * .5
    cuts = [0]
    for fraction in (1/3, 2/3):
        mid = round(rgb.height*fraction)
        margin = round(rgb.height*.075)
        lo, hi = mid-margin, mid+margin
        peak = lo+int(scores[lo:hi].argmax())
        cuts.append(peak+1 if scores[peak] > np.median(scores[lo:hi])*2.6 else mid)
    return list(zip(cuts, cuts[1:]+[rgb.height]))


def pack(name):
    master = source/(name+'.png')
    with Image.open(master) as im:
        reaction = 'transform_reactions' in name
        rgb = im.convert('RGBA' if reaction else 'RGB')
    if reaction:
        half_w, half_h = rgb.width//2, rgb.height//2
        boxes = [(x,y,x+half_w,y+half_h) for y in (0,half_h) for x in (0,half_w)]
    else:
        boxes = [(0,top,rgb.width,bottom) for top,bottom in bands(rgb)]
    frames = []
    for n,box in enumerate(boxes,1):
        panel = rgb.crop(box)
        file = runtime/(name+'-'+str(n)+'.webp')
        panel.save(file,lossless=True,method=4,exact=True)
        with Image.open(file) as out:
            if out.convert(panel.mode).tobytes()!=panel.tobytes():
                raise ValueError(file)
        frames.append(dict(file=file.name, bounds=list(box), sha256=sha256(file.read_bytes()).hexdigest()))
    return dict(master=master.name,size=list(rgb.size),sha256=sha256(master.read_bytes()).hexdigest(),frames=frames)


if __name__=='__main__':
    names=re.findall(r'"(brave_guy_cinematic[^"]+_route)"',(game/'js/route-cinema-art.js').read_text())
    if sys.argv[1:]:
        for name in sys.argv[1:]:
            if name not in names: raise ValueError(name)
            pack(name)
    else:
        index=[pack(name) for name in names]
        (game/'assets/records/brave_guy_ar028_cinema_frames.json').write_text(json.dumps(index,indent=2)+'\n')
