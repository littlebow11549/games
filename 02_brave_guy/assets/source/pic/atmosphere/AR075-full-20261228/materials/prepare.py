from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np, json, hashlib
from scipy.ndimage import gaussian_filter
P=Path(__file__).parent; M=P/'materials'; Q=P/'qa';N=P/'native';prefix='brave_guy_atmo_'
atlases=['decal_forest','decal_office','decal_rift','wall_office','wall_rift','hanging_office']
medals=['medallion_school','medallion_rift']
def rgba(im):
 a=np.array(im.convert('RGBA'));al=a[:,:,3].astype(float);a[:,:,3]=np.clip((al-7)*255/245,0,255).astype('uint8');a[a[:,:,3]==0]=0
 return Image.fromarray(a,'RGBA')
def atlas(name):
 f=N/(name+'.png')
 if not f.exists():return
 im=rgba(Image.open(f))
 # Uniform 4x4 sprite atlas, isolated motifs per authored cell. Avoid cutting margins:
 # inspect source nonzero near boundaries and record each edge occupancy, no fabricated details.
 W,H=im.size; out=Image.new('RGBA',(2048,2048));info=[]
 for j in range(4):
  for i in range(4):
   a=im.crop((round(W*i/4),round(H*j/4),round(W*(i+1)/4),round(H*(j+1)/4)))
   al=a.getchannel('A');bbox=al.point(lambda v:255 if v>40 else 0).getbbox()
   if bbox:
    a=a.crop((max(0,bbox[0]-5),max(0,bbox[1]-5),min(a.width,bbox[2]+5),min(a.height,bbox[3]+5)))
    ratio=min(472/a.width,472/a.height);a=a.resize((round(a.width*ratio),round(a.height*ratio)),Image.Resampling.LANCZOS)
    out.alpha_composite(a,(i*512+(512-a.width)//2,j*512+(512-a.height)//2))
   info.append({'slot':j*4+i,'source_bbox':bbox,'nonzero':int((np.asarray(al)>40).sum())})
 out=np.array(out);out[out[:,:,3]<4]=0;Image.fromarray(out,'RGBA').save(M/(prefix+name+'.png'));(Q/(name+'_cells.json')).write_text(json.dumps(info,indent=2))
def medal(name):
 f=N/(name+'.png')
 if not f.exists():return
 a=rgba(Image.open(f));a=a.crop(a.getbbox());a.thumbnail((1920,1920)) if max(a.size)>1920 else None
 ss=min(1920/a.width,1920/a.height);a=a.resize((round(a.width*ss),round(a.height*ss)),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(2048,2048));out.alpha_composite(a,((2048-a.width)//2,(2048-a.height)//2));arr=np.array(out);arr[arr[:,:,3]<3]=0;Image.fromarray(arr,'RGBA').save(M/(prefix+name+'.png'))
def glow(name):
 f=M/(prefix+name+'.png')
 if not f.exists():return
 a=np.array(Image.open(f).convert('RGBA')).astype(float)/255
 # Material-specific emission is only actual aqua/cyan painted facets, in precisely same pixel coords.
 r,g,b,al=a.transpose(2,0,1)
 k=np.clip((np.minimum(g,b)-r-.055)*5.5,0,1)*np.clip((g-.25)*2.5,0,1)*al
 if k.max()>.01:k=np.clip(k/max(.4,k.max()),0,1)
 col=np.stack([k*.23,k*.92,k*.76],axis=-1)
 Image.fromarray(np.uint8(col*255+.5),'RGB').save(M/(prefix+name+'_glow.png'))
for name in atlases:atlas(name)
for name in medals:medal(name)
for name in ['decal_rift','wall_rift','medallion_rift']:glow(name)
# aligned grayscale gloss maps. Exact 1024 tile orientation identical to albedo; luminance and seam/groove response.
for id in ['2-1','2-2','3-1','3-5','4-1']:
 files=list(P.parent.glob('ar072-b*/textures/brave_guy_eyetex_floor_'+id+('_v2' if id=='2-2' else '')+'.png'))
 if not files:continue
 im=Image.open(files[0]).convert('RGB');assert im.size==(1024,1024)
 rgb=np.asarray(im).astype(float)/255;y=rgb@[.2126,.7152,.0722]
 # Broad polish derived from base, dark mortar and dirty pixels left rough.
 lum=(y-np.percentile(y,7))/max(.04,np.percentile(y,93)-np.percentile(y,7));lum=np.clip(lum,0,1)
 local=gaussian_filter(y,2,mode='wrap')-y
 gloss=np.clip(lum*.60+.17-np.maximum(local,0)*1.9,.035,.9)
 if id in ('2-1','2-2'):gloss*=.77
 elif id=='4-1':gloss*=.90
 gloss[0,:]=gloss[-1,:]=(gloss[0,:]+gloss[-1,:])/2;gloss[:,0]=gloss[:,-1]=(gloss[:,0]+gloss[:,-1])/2
 Image.fromarray(np.uint8(gloss*255+.5),'L').save(M/(prefix+'floor_'+id+'_gloss.png'))
# Generic QA contact sheet and manifest, including gloss source SHA.
files=sorted(M.glob('*.png'));board=Image.new('RGB',(1320,((len(files)+3)//4)*355),(30,33,44));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
report={}
for i,p in enumerate(files):
 im=Image.open(p);a=np.asarray(im);report[p.name]={'size':im.size,'mode':im.mode,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'min':int(a.min()),'max':int(a.max())}
 if im.mode=='RGBA':
  al=a[:,:,3];report[p.name]['alpha_fraction']=float((al==0).mean());report[p.name]['corner_alpha']=[int(al[y,x]) for y,x in [(0,0),(0,-1),(-1,0),(-1,-1)]]
 elif im.mode=='L':report[p.name]['seam_x']=int(np.abs(a[:,0].astype(int)-a[:,-1]).max());report[p.name]['seam_y']=int(np.abs(a[0].astype(int)-a[-1]).max())
 if 'gloss' in p.name:
  id=p.name.split('floor_')[1].split('_')[0];ref=list(P.parent.glob('ar072-b*/textures/brave_guy_eyetex_floor_'+id+('_v2' if id=='2-2' else '')+'.png'))[0];report[p.name]['aligned_to']=ref.name;report[p.name]['albedo_sha256']=hashlib.sha256(ref.read_bytes()).hexdigest()
 im.thumbnail((310,310));x=i%4*330+10;y=i//4*355+5
 if im.mode=='RGBA':board.paste(im,(x,y),im)
 else:board.paste(im.convert('RGB'),(x,y))
 d.text((x,y+317),p.stem[len(prefix):],fill='#e4e5e8',font=font)
board.save(Q/'overview.jpg',quality=92);(Q/'manifest.json').write_text(json.dumps(report,indent=2))
print(len(files), 'outputs, incl glow companions')
