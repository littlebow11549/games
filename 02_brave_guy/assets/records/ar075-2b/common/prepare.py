from pathlib import Path
from hashlib import sha256
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import json
p='brave_guy_atmo_';r=Path(__file__).parent;m=r/'materials';qa=r/'qa'
N=2048;files={'wall_outdoor':4,'hanging_school':4,'flowers_day':3,'air_particles':4}
def cleared_a(a,lo):
 a=a.copy();alpha=np.clip((a[:,:,3].astype(float)-lo)/(251-lo),0,1)*255;a[:,:,3]=np.uint8(alpha+.5);a[a[:,:,3]<3]=0;return a
for name,g in files.items():
 src=r/'originals'/f'{name}_native.png'
 if not src.exists():continue
 a=np.array(Image.open(src).convert('RGBA'));q=np.percentile(a[:,:,3],5);lo=90 if q>15 else 12
 a=cleared_a(a,lo)
 final=Image.new('RGBA',(N,N))
 for j in range(g):
  for k in range(g):
   x0,x1=round(k*a.shape[1]/g),round((k+1)*a.shape[1]/g);y0,y1=round(j*a.shape[0]/g),round((j+1)*a.shape[0]/g)
   tile=Image.fromarray(a[y0:y1,x0:x1],'RGBA');bbox=tile.getchannel('A').getbbox()
   if not bbox:raise ValueError(f'empty {name} {j},{k}')
   tile=tile.crop(bbox)
   X0,X1=round(k*N/g),round((k+1)*N/g);Y0,Y1=round(j*N/g),round((j+1)*N/g)
   # keep individual particles at a consistent nominal size instead of enlarging every tiny dust mote.
   margin=9 if name!='air_particles' else 80
   scale=min((X1-X0-2*margin)/tile.width,(Y1-Y0-2*margin)/tile.height)
   tile=tile.resize((round(tile.width*scale),round(tile.height*scale)),Image.Resampling.LANCZOS)
   final.paste(tile,(X0+(X1-X0-tile.width)//2,Y0+(Y1-Y0-tile.height)//2))
 a=np.array(final);a[a[:,:,3]<3]=0;Image.fromarray(a).save(m/(p+name+'.png'))
# 8 horizontal repeatable strips. Endpoint blend is performed in premultiplied RGBA to prevent fringes.
src=r/'originals/edge_grime_native.png'
if src.exists():
 a=np.array(Image.open(src).convert('RGBA'));lo=90 if np.percentile(a[:,:,3],5)>15 else 12;a=cleared_a(a,lo)
 final=np.zeros((N,N,4),dtype=np.uint8)
 rowdensity=(a[:,:,3]>35).mean(1); rows=np.flatnonzero(rowdensity>.015); runs=[]
 for yy in rows:
  if not runs or yy-runs[-1][-1]>8:runs.append([yy])
  else:runs[-1].append(yy)
 if len(runs)!=8:raise ValueError(f'Expected 8 distinct strips, got {len(runs)}')
 cuts=[0]+[round((runs[j][-1]+runs[j+1][0])/2) for j in range(7)]+[a.shape[0]]
 for j in range(8):
  y0,y1=cuts[j],cuts[j+1]
  tile=Image.fromarray(a[y0:y1],'RGBA')
  bbox=tile.getchannel('A').getbbox()
  if not bbox:raise ValueError(f'empty strip {j}')
  # Trim fully transparent horizontal dead margin, preserve strip aspect width and normalize independently.
  x0,yy0,x1,yy1=bbox
  # Crop an inner span where content reaches horizontal ends; if artist left outer blanks this removes them.
  crop=tile.crop((x0+max(1,(x1-x0)//25),yy0,x1-max(1,(x1-x0)//25),yy1))
  hh=min(220,round(crop.height*N/crop.width)); crop=crop.resize((N,hh),Image.Resampling.LANCZOS)
  strip=np.zeros((256,N,4),dtype=float);strip[(256-hh)//2:(256-hh)//2+hh]=np.array(crop)/255
  prem=strip.copy();prem[:,:,:3]*=prem[:,:,3,None]
  # Crossfade left and right with shared endpoints over 128 px; match alpha and RGB exactly.
  b=128
  left=prem[:,:b].copy();right=prem[:,-b:].copy()
  for x in range(b):
   w=.25*(1+np.cos(np.pi*x/(b-1)))
   prem[:,x]=(1-w)*left[:,x]+w*right[:,-1-x]
   prem[:,-1-x]=(1-w)*right[:,-1-x]+w*left[:,x]
  prem[:,:,0:3]=np.divide(prem[:,:,0:3],prem[:,:,3,None],out=np.zeros_like(prem[:,:,0:3]),where=prem[:,:,3,None]>1e-6)
  out=np.uint8(np.clip(prem,0,1)*255+.5);out[out[:,:,3]<3]=0;out[:,0]=out[:,-1]=(out[:,0].astype(np.uint16)+out[:,-1].astype(np.uint16))//2
  final[j*256:(j+1)*256]=out
 Image.fromarray(final).save(m/(p+'edge_grime.png'))
# QA
report={};board=Image.new('RGB',(1500,1200),(27,29,46));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
for i,path in enumerate(sorted(m.glob('*.png'))):
 im=Image.open(path);a=np.array(im);al=a[:,:,3];q={'size':list(im.size),'mode':im.mode,'sha256':sha256(path.read_bytes()).hexdigest(),'transparent_fraction':float((al==0).mean())}
 name=path.stem[len(p):]
 if name=='edge_grime':
  q['seam_lr_rgba_max']=int(np.abs(a[:,0].astype(int)-a[:,-1]).max());q['strip_nonzero']=[int((al[j*256:(j+1)*256]>0).sum()) for j in range(8)]
  q['strip_boundary_topbottom_max']=max(int(max(al[j*256].max(),al[(j+1)*256-1].max())) for j in range(8))
  proof=Image.new('RGBA',(4096,2048));proof.paste(im,(0,0));proof.paste(im,(2048,0));b=Image.new('RGBA',proof.size,(67,65,62,255));b.alpha_composite(proof);b.resize((1536,768),Image.Resampling.LANCZOS).convert('RGB').save(qa/'edge_grime_horizontal_tile.png')
 else:
  g=files[name];q['cell_nonzero']=[];q['cell_boundary_max']=0
  for j in range(g):
   for k in range(g):
    s=al[round(j*N/g):round((j+1)*N/g),round(k*N/g):round((k+1)*N/g)];q['cell_nonzero'].append(int((s>0).sum()));q['cell_boundary_max']=max(q['cell_boundary_max'],int(max(s[0].max(),s[-1].max(),s[:,0].max(),s[:,-1].max())))
 report[path.name]=q;im.thumbnail((440,440));x=(i%3)*500+30;y=(i//3)*600+45;board.paste(im,(x,y),im);d.text((x,y+455),name,fill='#eee6d3',font=font)
board.save(qa/'g4_overview.png');(qa/'dimensions.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
