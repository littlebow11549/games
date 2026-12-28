from pathlib import Path
from hashlib import sha256
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter,zoom
import json
r=Path(__file__).parent;m=r/'materials';qa=r/'qa';p='brave_guy_atmo_'
n=1024; Y,X=np.mgrid[0:1:complex(n),0:1:complex(n)]
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def gray(name,a):Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5),'L').save(m/(p+name+'.png'))
# Toroidal leaf-dapple gobo. Multi-frequency, irregular silhouettes, crossed tapered elliptical leaf occluders.
rng=np.random.default_rng(104)
base=np.zeros((n,n))
for j,k in enumerate([4,8,16,32]):
 z=zoom(gaussian_filter(rng.random((k,k)),.42,mode='wrap'),(n/k,n/k),order=3,mode='grid-wrap',grid_mode=True)
 base+=z[:n,:n]*.62**j
base=(base-base.min())/(base.max()-base.min())
# Sparse scattered apertures of sun through clustered canopy.
canvas=Image.new('L',(n*3,n*3),0);draw=ImageDraw.Draw(canvas)
for j in range(155):
 x,y=rng.uniform(0,n,2);radius=rng.uniform(13,63);cx=int(x)%n;cy=int(y)%n
 if base[cy,cx]<.39 and rng.random()>.2:continue
 a=radius*rng.uniform(.55,1.3);b=radius*rng.uniform(.25,.68);rot=rng.uniform(0,2*np.pi)
 pts=[]
 for t in np.linspace(0,2*np.pi,18,endpoint=False):
  taper=.76+.24*np.sin(t)**2
  px=a*np.cos(t)*taper;py=b*np.sin(t)
  pts.append((px*np.cos(rot)-py*np.sin(rot),px*np.sin(rot)+py*np.cos(rot)))
 intensity=int(rng.uniform(95,250))
 for xx in range(3):
  for yy in range(3):draw.polygon([(x+xx*n+dx,y+yy*n+dy) for dx,dy in pts],fill=intensity)
mask=np.asarray(canvas.crop((n,n,2*n,2*n)),dtype=float)/255
from scipy.ndimage import map_coordinates
# Natural irregular canopy fringes: slowly varying warp plus overlapping smaller dark leaf gaps.
warps=[]
for seed in [33,47]:
 rr=np.random.default_rng(seed); z=zoom(gaussian_filter(rr.random((48,48)),.45,mode='wrap'),(n/48,n/48),order=3,mode='grid-wrap',grid_mode=True);warps.append((z[:n,:n]-.5)*28)
coords=np.mgrid[0:n,0:n].astype(float);mask=map_coordinates(mask,[coords[0]+warps[0],coords[1]+warps[1]],order=1,mode='grid-wrap')
mask=gaussian_filter(mask,3.0,mode='wrap')*.70+gaussian_filter(mask,10,mode='wrap')*.30
mask*=.35+.65*base
mask=np.clip(mask/(max(mask.max(),1e-9))*.88,0,1)
# Make duplicate endpoint pixel rows identical while preserving periodic derivatives.
mask[:,0]=mask[:,-1]=(mask[:,0]+mask[:,-1])/2
mask[0,:]=mask[-1,:]=(mask[0,:]+mask[-1,:])/2
gray('light_leaves',mask)
# Projected diamond chain-link mesh on ground, elongated stand posts and top rail.
u=(X-.1-.30*Y);v=(Y-.12)
env=smooth((u+.03)/.1)*smooth((.73-u)/.12)*smooth(v/.075)*smooth((.75-v)/.12)
d1=np.abs(np.sin(np.pi*(u*14+v*7.8)));d2=np.abs(np.sin(np.pi*(u*14-v*7.8)))
mesh=smooth(d1/.20)*smooth(d2/.20)
posts=np.ones_like(env)
for offset in [.045,.28,.52,.70]:
 posts*=smooth(np.abs(u-offset)/.019)
rail=smooth(np.abs(v-.07)/.013)*smooth(np.abs(v-.64)/.018)
# fading amber tint supplied by runtime; alpha-intensity pure grayscale.
fence=env*(.92-.38*v)*(.20+.80*mesh*posts*rail)
fence*=smooth(X/.05)*smooth((1-X)/.12)*smooth(Y/.04)*smooth((1-Y)/.04)
fence=gaussian_filter(fence,1.4);fence[:,0]=fence[:,-1]=0;fence[0,:]=fence[-1,:]=0
gray('light_fence',fence)
# Atlas prep: preserve native ImageGen; remove low-alpha blank matte, clean transparent gutters.
source=r/'originals/decal_school_native.png'
if source.exists():
 im=Image.open(source).convert('RGBA');a=np.asarray(im).copy();alpha=a[:,:,3].astype(float)
 low=90 if np.percentile(alpha,5)>15 else 12
 alpha=np.clip((alpha-low)/(251-low),0,1)*255;a[:,:,3]=np.uint8(alpha+.5);a[a[:,:,3]==0,:3]=0
 final=Image.new('RGBA',(2048,2048))
 for j in range(4):
  for k in range(4):
   x0=round(k*a.shape[1]/4);x1=round((k+1)*a.shape[1]/4);y0=round(j*a.shape[0]/4);y1=round((j+1)*a.shape[0]/4)
   tile=Image.fromarray(a[y0:y1,x0:x1],'RGBA');bbox=tile.getchannel('A').getbbox()
   if bbox is None:raise ValueError(f'empty {j},{k}')
   tile=tile.crop(bbox);scale=min(494/tile.width,494/tile.height);tile=tile.resize((round(tile.width*scale),round(tile.height*scale)),Image.Resampling.LANCZOS)
   final.paste(tile,(k*512+(512-tile.width)//2,j*512+(512-tile.height)//2))
 out=np.array(final);out[out[:,:,3]<3]=0;Image.fromarray(out).save(m/(p+'decal_school.png'))
# QA
report={};board=Image.new('RGB',(1500,600),(27,29,46));dr=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
for i,path in enumerate(sorted(m.glob('*.png'))):
 im=Image.open(path);a=np.array(im);q={'size':list(im.size),'mode':im.mode,'sha256':sha256(path.read_bytes()).hexdigest()}
 if im.mode=='RGBA':
  al=a[:,:,3];q['transparent_fraction']=float((al==0).mean());q['cell_nonzero']=[];q['cell_boundary_max']=0
  for y in range(0,2048,512):
   for x in range(0,2048,512):
    s=al[y:y+512,x:x+512];q['cell_nonzero'].append(int((s>0).sum()));q['cell_boundary_max']=max(q['cell_boundary_max'],int(max(s[0].max(),s[-1].max(),s[:,0].max(),s[:,-1].max())))
 else:
  q.update(min=int(a.min()),max=int(a.max()),boundary_max=int(max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())),seam_lr=int(np.abs(a[:,0].astype(int)-a[:,-1]).max()),seam_tb=int(np.abs(a[0].astype(int)-a[-1]).max()))
 report[path.name]=q;im.thumbnail((440,440));x=i*500+30
 if im.mode=='RGBA':board.paste(im,(x,45),im)
 else:board.paste(im.convert('RGB'),(x,45))
 dr.text((x,500),path.stem[len(p):],fill='#eee6d3',font=font)
board.save(qa/'g3_overview.png')
leaf=Image.open(m/(p+'light_leaves.png'));proof=Image.new('L',(2048,2048))
for x in (0,1024):
 for y in (0,1024):proof.paste(leaf,(x,y))
proof.resize((1024,1024)).save(qa/'leaves_2x2.png')
(qa/'dimensions.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
