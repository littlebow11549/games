import re, pathlib, json, shutil, hashlib, csv
import numpy as np
from PIL import Image, ImageCms, ImageDraw, ImageFont
root=pathlib.Path(__file__).parent
spec=(root.parent/'spec/AR072.md').read_text()
rows={}
for l in spec.splitlines():
    if re.match(r'^\| T\d+ \| 3 \|',l):
        a=[s.strip() for s in l.strip('|').split('|')]
        i,b,f,dim=a[:4]
        rows[i]=(f.strip(' `'),tuple(map(int,dim.split('×'))),a[4:])
source=json.loads((root/'paths.json').read_text())
ICC=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
native=root/'native'; tex=root/'textures'; qa=root/'qa'
for p in(native,tex,qa):p.mkdir(exist_ok=True)
def seam(a,axis,width):
    a=np.moveaxis(a,axis,0)
    b=a.copy()
    # Pair opposite edges gradually, maintaining the average at the wrap.
    for j in range(width):
        w=.5*(.5+.5*np.cos(np.pi*j/width))
        b[j]=a[j]*(1-w)+a[-1-j]*w
        b[-1-j]=a[-1-j]*(1-w)+a[j]*w
    b[-1]=b[0]
    return np.moveaxis(b,0,axis)
def stat(a):
    return [float(np.mean(a)),float(np.percentile(a,95)),float(np.max(a))]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
items=[]
old={it["id"]:it for it in json.loads((root/"manifest.json").read_text())} if (root/"manifest.json").exists() else {}
for i,(f,dim,details) in rows.items():
    key="T28" if i=="T29" else i
    if key not in source:continue
    p=pathlib.Path(source[key]); im=Image.open(p).convert("RGB")
    npath=native/(key+'_'+p.name)
    if i in old and old[i]["native"]==npath.name:items.append(old[i]);continue
    if not npath.exists():shutil.copy2(p,npath)
    orig=im.size
    if key=="T28":
        w,h=im.size
        if i=="T28":im=im.crop((0,0,w,round(h*.659)))
        else:im=im.crop((0,round(h*.659),w,h))
    w,h=im.size; tw,th=dim
    # Exact physical aspect: trim maps can be non-isotropic as they wrap three-dimensional moulding.
    if i not in ("T27","T28","T29"):
        rat=tw/th
        if w/h>rat+.06:
            wanted=round(h*rat);im=im.crop(((w-wanted)//2,0,(w-wanted)//2+wanted,h))
        elif w/h<rat-.06:
            wanted=round(w/rat);im=im.crop((0,(h-wanted)//2,w,(h-wanted)//2+wanted))
    cropped=im.size
    im=im.resize(dim,Image.Resampling.LANCZOS)
    a=np.asarray(im).astype(float)
    if i in ('T27','T28','T29','T38','T58','T76'):
        g=a.mean(axis=2,keepdims=True)
        a=a*.2+g*.8
        m=a.mean(); a=np.clip(a+max(-18,min(28,187-m)),0,255)
    if i in ('T47','T48','T49','T50','T51','T54','T58'):
        # Reduce only extremes to keep warning indicator contrast; material forms remain.
        m=a.mean(axis=(0,1),keepdims=True)
        a=m+(a-m)*.78
    mode="horizontal" if i in ('T02','T03','T04','T05','T06','T09','T28','T29') else "both" if i in ('T38','T47','T48','T49','T50','T51','T54','T58','T76','T78') else "none"
    if mode!='none': a=seam(a,1, max(12,round(tw*.035)))
    if mode=='both': a=seam(a,0,max(12,round(th*.035)))
    a=np.uint8(np.clip(np.round(a),0,255))
    output=tex/('brave_guy_eyetex_'+f)
    Image.fromarray(a).save(output,icc_profile=ICC,optimize=True)
    p2=None
    if mode!='none':
        tile=np.tile(a,(2,2,1)) if mode=='both' else np.tile(a,(1,2,1))
        if mode=='horizontal':tile=np.tile(tile,(2,1,1))
        pr=Image.fromarray(tile);pr.thumbnail((1024,1024),Image.Resampling.LANCZOS)
        p2=qa/(output.stem+'_tiled.png');pr.save(p2,icc_profile=ICC)
    item=dict(id=i,filename=output.name,dimensions=dim,native=npath.name,native_dimensions=orig,cropped_dimensions=cropped,upscale=max(tw/cropped[0],th/cropped[1]),sha256=sha(output),sha_native=sha(npath),wrap=mode,mean_rgb=a.mean(axis=(0,1)).round(2).tolist(),mean_luma=round(float(a.mean()),2),mean_rgb_range=round(float((a.max(axis=2).astype(float)-a.min(axis=2)).mean()),2),wrap_x=stat(np.abs(a[:,0].astype(float)-a[:,-1].astype(float))) if mode!='none' else None,wrap_y=stat(np.abs(a[0].astype(float)-a[-1].astype(float))) if mode=='both' else None,content=' | '.join(details),preview=p2.name if p2 else None)
    items.append(item)
(root/'manifest.json').write_text(json.dumps(items,ensure_ascii=False,indent=2))
# contact sheet at 4 x 7; no claim of runtime verification
cols=4; cellw,cellh=300,260
board=Image.new('RGB',(cols*cellw,((len(items)+cols-1)//cols)*cellh),'#152032')
draw=ImageDraw.Draw(board)
try: font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
except: font=None
for idx,it in enumerate(items):
    x,y=idx%cols*cellw,idx//cols*cellh
    p=Image.open(tex/it['filename']);p.thumbnail((cellw-16,cellh-35))
    board.paste(p,(x+(cellw-p.width)//2,y+4))
    draw.text((x+9,y+cellh-28),it['id']+' '+it['filename'].replace('brave_guy_eyetex_',''),fill='#ebf0ff',font=font)
board.save(qa/'overview.jpg',quality=94)
print(len(items),'textures built',[(q['id'],q['native_dimensions'],q['cropped_dimensions'],round(q['upscale'],2)) for q in items])
