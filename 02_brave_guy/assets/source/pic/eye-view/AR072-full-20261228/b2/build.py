from pathlib import Path
import re,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
p=Path('.')
rows=[]
section=''
for line in Path('../spec/AR072.md').read_text().splitlines():
    if line.startswith('### '): section=line[4:5]
    if not re.match(r'\| T\d\d \| 2 \|',line):continue
    cols=[c.strip() for c in line.strip('|').split('|')]
    id,batch,name,dim,*etc=cols
    w,h=map(int,dim.split('×'))
    rows.append(dict(id=id,name="brave_guy_eyetex_"+name.strip('`'),size=(w,h),description=etc[-1],section=section))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def wrap(a,axis):
    # Symmetric, narrow edge feather to shared boundary pixels.
    if axis==0:a=a.transpose(1,0,2)
    a=a.copy(); n=max(6,min(24,a.shape[1]//40)); edge=(a[:,0,:]+a[:,-1,:])/2
    for i in range(n):
        f=(1+np.cos(np.pi*i/n))/2
        a[:,i,:]=(1-f)*a[:,i,:]+f*edge
        a[:,-i-1,:]=(1-f)*a[:,-i-1,:]+f*edge
    if axis==0:a=a.transpose(1,0,2)
    return a
def cropfit(im,w,h):
    ow,oh=im.size
    # trim only slight aspect differences: maintain relative geometry.
    if ow/oh>w/h:
        nw=round(oh*w/h); l=(ow-nw)//2; im=im.crop((l,0,l+nw,oh))
    else:
        nh=round(ow*h/w); t=(oh-nh)//2; im=im.crop((0,t,ow,t+nh))
    return im.resize((w,h),Image.Resampling.LANCZOS)
def process(r):
    id=r['id']; w,h=r['size']; sec=r['section']
    npth=p/'native'/f'{id}.png'
    if id in ['T31','T32','T34','T35']:
        npth=p/'native'/('T31T32.png' if id in ['T31','T32'] else 'T34T35.png')
    if not npth.exists():return
    im=Image.open(npth).convert('RGB'); native=im.size
    if id in ['T31','T32','T34','T35']:
        # Actual atlas split positions adjusted after visual check.
        split=json.loads((p/'atlas-splits.json').read_text()).get(npth.stem,round(im.height*2/3)) if (p/'atlas-splits.json').exists() else round(im.height*2/3)
        im=im.crop((0,0,im.width,split)) if id in ['T31','T34'] else im.crop((0,split,im.width,im.height))
    im=im.resize((w,h),Image.Resampling.LANCZOS) if id in ["T31","T32","T34","T35"] else cropfit(im,w,h)
    a=np.asarray(im).astype(float)
    if id in ['T56','T60','T74']:
        g=np.dot(a,[.2126,.7152,.0722]);g=(g-g.mean())*.7+191; a=np.repeat(g[:,:,None],3,axis=2)
    # Reduce strong directional grain contrast in arena wood surfaces without blurring grain.
    if id in ['T41','T52','T55']:
        a=.82*a+.18*np.mean(a,axis=(0,1))
    x=(sec in ['A','D','E','F','I'] and id not in ['T30','T33'])
    y=(sec in ['E','F','I'] and id not in ['T60','T80'])
    if x:a=wrap(a,1)
    if y:a=wrap(a,0)
    a=np.rint(np.clip(a,0,255)).astype(np.uint8)
    out=p/'textures'/r['name']; Image.fromarray(a).save(out,optimize=True)
    m={**r,'native':npth.name,'native_size':native,'native_sha256':sha(npth),'sha256':sha(out),'file':'textures/'+out.name,'wrap_x':x,'wrap_y':y,'RGB_mean':np.round(a.mean(axis=(0,1)),2).tolist(),'edge_x_max':int(np.abs(a[:,0,:].astype(int)-a[:,-1,:].astype(int)).max()) if x else None,'edge_y_max':int(np.abs(a[0,:,:].astype(int)-a[-1,:,:].astype(int)).max()) if y else None}
    if x or y:
        tile=np.tile(a,(2,2,1)); tiled=Image.fromarray(tile); tiled.thumbnail((1024,1024)); tiled.save(p/'qa'/(out.stem+'_tiled.png'),optimize=True)
    return m
res=[r2 for r in rows if (r2:=process(r))]
(p/'manifest.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
thumbw,thumbh=280,270
overview=Image.new('RGB',(thumbw*4,thumbh*((len(res)+3)//4)),(24,26,38));d=ImageDraw.Draw(overview)
for i,r in enumerate(res):
    im=Image.open(r['file']);im.thumbnail((thumbw-16,thumbh-35)); x=(i%4)*thumbw;y=i//4*thumbh
    overview.paste(im,(x+(thumbw-im.width)//2,y+5));d.text((x+6,y+thumbh-26),r['id']+' '+r['name'].removeprefix('brave_guy_eyetex_'),fill='white')
overview.save(p/'qa'/'overview.jpg',quality=94)
print('Processed',len(res))
