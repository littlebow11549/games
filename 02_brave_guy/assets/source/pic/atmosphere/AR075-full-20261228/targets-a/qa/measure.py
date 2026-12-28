from pathlib import Path
from PIL import Image
from scipy.ndimage import sobel
import json,numpy as np
p=Path(__file__).resolve().parents[1]
def edges(f):
 a=np.asarray(Image.open(f).convert('L')).astype(float)
 return np.hypot(sobel(a,axis=0),sobel(a,axis=1))
def corr(a,b):
 a=a-a.mean();b=b-b.mean()
 return np.sum(a*b)/(np.sqrt(np.sum(a*a)*np.sum(b*b))+1e-7)
r=[]
for f in sorted((p/'targets').glob('*.png')):
 ref=p/'refs'/f.name.replace('brave_guy_atmo','plate').replace('.png','.webp')
 a=edges(ref);b=edges(f)
 d={}
 for label,(x,y,w,h) in {'head':(424,855,94,82),'body':(431,930,80,130),'feet':(412,1025,115,105)}.items():
  template=a[y:y+h,x:x+w];scores=[]
  for dy in range(-14,15):
   for dx in range(-14,15):
    score=corr(template,b[y+dy:y+dy+h,x+dx:x+dx+w]);scores.append((score,dx,dy))
  score,dx,dy=max(scores)
  d[label]={'offset_px':[dx,dy],'edge_NCC':round(score,3),'window':[x,y,w,h],'note':'approximate patch alignment; lighting and redrawing can lower confidence'}
 r.append({'file':f.name,'patches':d})
(p/'qa'/'patch-alignment.json').write_text(json.dumps(r,indent=2))
for t in r:print(t['file'],{k:(v['offset_px'],v['edge_NCC']) for k,v in t['patches'].items()})
