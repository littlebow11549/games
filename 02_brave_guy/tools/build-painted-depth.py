"""Build per-pixel foreground offsets from the shipped map art and traced silhouettes."""
from hashlib import sha256
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

game = Path(__file__).resolve().parents[1]
runtime = game / 'assets/runtime/stage-art'
routes = runtime / 'routes'


def map_art(stage):
    if stage == '1-1':
        tiles = [(runtime / f'brave_guy_scene02_campus-hd-{k}.webp', x/2, y/2, .5, .5, 16)
                 for k,x,y in [('nw',0,0),('ne',1,0),('sw',0,1),('se',1,1)]]
    else:
        meta = json.loads((routes/stage/'scene.json').read_text())
        tiles = [(routes/stage/t['file'], t['x'], t['y'], t['w'], t['h'], t['g']) for t in meta['tiles']]
    first,x,y,w,h,g = tiles[0]
    with Image.open(first) as im:
        width, height = round((im.width-2*g)/w), round((im.height-2*g)/h)
    # One non-colour channel suffices. Cap its size independently of the HD colour tiles.
    scale = min(1, 2048/max(width,height))
    width, height = round(width*scale), round(height*scale)
    art = Image.new('RGB',(width,height))
    for file,x,y,w,h,g in tiles:
        with Image.open(file) as im:
            left,top,right,bottom = round(x*width),round(y*height),round((x+w)*width),round((y+h)*height)
            patch = im.crop((g,g,im.width-g,im.height-g)).resize((right-left,bottom-top),Image.Resampling.LANCZOS)
            art.paste(patch,(left,top))
    return np.asarray(art)


def outline(shape, size):
    h,w = size
    kind = shape[0]
    pts = np.array([tuple(map(float,p.split(','))) for p in shape.lstrip(':@').split()])
    pts = np.rint(pts*[w/100,h/100]).astype(np.int32)
    mask = np.zeros((h,w),np.uint8)
    if kind == ':':
        cv2.rectangle(mask,pts[0],pts[1],1,-1)
    elif kind == '@':
        cv2.ellipse(mask,(pts[0]+pts[1])//2,(pts[1]-pts[0])//2,0,0,360,1,-1)
    else:
        cv2.fillPoly(mask,[pts],1)
    return mask


def refine(art, mask, organic):
    # Keep the crown's core, use local colours to follow leaves and small gaps near its edge.
    x,y,w,h = cv2.boundingRect(mask)
    short = min(art.shape[:2])
    radius = max(2,round(min(min(w,h)*(.13 if organic else .17),short*(.013 if organic else .009))))
    sl = np.s_[max(0,y-radius-2):y+h+radius+2,max(0,x-radius-2):x+w+radius+2]
    roi = mask[sl]
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*radius+1,2*radius+1))
    labels = np.zeros_like(roi)
    labels[cv2.dilate(roi,kernel)>0]=cv2.GC_PR_BGD
    labels[roi>0]=cv2.GC_PR_FGD
    labels[cv2.erode(roi,kernel)>0]=cv2.GC_FGD
    if np.any(labels==0) and np.any(labels==1):
        cv2.grabCut(art[sl].copy(),labels,None,None,None,3,cv2.GC_INIT_WITH_MASK)
        mask[sl]=labels%2
    return mask


def build(stage, shapes):
    cv2.setRNGSeed(21)
    art = map_art(stage)
    h,w = art.shape[:2]
    result = np.zeros((h,w),np.uint8)
    yy = (np.arange(h)+.5)*100/h
    probes = []
    for line in shapes:
        label,cap,base,paths = line.split('|')
        for shape in paths.split(' / '):
            mask = outline(shape.lstrip('~!'),(h,w))
            if shape.startswith('!'):
                result[mask>0]=0
                continue
            mask = refine(art,mask,shape.startswith('~'))
            if base == 'column':
                # A curved kerb or sloping wall meets the ground at a different row in each column.
                bottom = (h - np.argmax(mask[::-1],axis=0)) * (100/h)
            else:
                bottom = (np.where(mask.any(axis=1))[0][-1]+1)*100/h if base=='*' else float(base)
            value = np.rint(np.clip(bottom-yy[:,None],0,float(cap))*255/20).astype(np.uint8)
            np.maximum(result,mask*value,out=result)
            x,y,bw,bh = cv2.boundingRect(mask)
            roi = mask[y:y+bh,x:x+bw]
            clear = cv2.distanceTransform(np.pad(roi,1),cv2.DIST_L2,3)[1:-1,1:-1]
            depth = value[y:y+bh] if value.shape[1] == 1 else value[y:y+bh,x:x+bw]
            j,i = np.unravel_index((clear*depth).argmax(),roi.shape)
            probes.append((label,int(x+i),int(y+j)))
    dest=routes/stage/'foreground.png'
    dest.parent.mkdir(exist_ok=True)
    Image.fromarray(result).save(dest,optimize=True)
    groups={}
    for label,x,y in probes:
        if result[y,x]>0:
            groups.setdefault(label,[]).append([round((x+.5)*100/w,4),round((y+.5)*100/h,4)])
    print(stage,len(shapes),dest.stat().st_size,flush=True)
    return dict(size=[w,h],bytes=dest.stat().st_size,sha256=sha256(dest.read_bytes()).hexdigest(),groups=groups)


if __name__ == '__main__':
    sections={}
    for line in Path(__file__).with_name('foreground-contours.txt').read_text().splitlines():
        if not line or line.startswith('#'): continue
        if line.startswith('['): shapes=sections.setdefault(line.strip('[]'),[])
        else: shapes.append(line)
    record=game/'assets/records/brave_guy_foreground_masks.json'
    data=json.loads(record.read_text()) if sys.argv[1:] and record.exists() else {}
    for stage in sys.argv[1:] or sections:
        data[stage]=build(stage,sections[stage])
    record.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
