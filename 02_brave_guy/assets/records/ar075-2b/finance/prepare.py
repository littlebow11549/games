from pathlib import Path
from hashlib import sha256
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter
import json
r=Path(__file__).parent; m=r/'materials'; qa=r/'qa'; p='brave_guy_atmo_'
n=1024
Y,X=np.mgrid[0:1:complex(n),0:1:complex(n)]
def gray(name,a): Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5),'L').save(m/(p+name+'.png'))
# Window gobo: five panes along height, three across. Projected parallelogram, with directional soft edge.
v=(Y-.1)/.76; u=(X-.16-.30*v)/.45
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
edge=smooth(u/.012)*smooth((1-u)/.042)*smooth(v/.014)*smooth((1-v)/.035)
fu=(u*3)%1; fv=(v*5)%1
bars=smooth((fu-.045)/.028)*smooth((.955-fu)/.03)*smooth((fv-.06)/.035)*smooth((.94-fv)/.054)
window=edge*bars*(.94-.28*v)
window=gaussian_filter(np.clip(window,0,1),1.3)
gray('light_window_tall',window)
# Long volumetric wedge with varied density; dust physically isolated, subtle.
t=(Y-.09)/.83; left=.13+.17*t; right=.27+.53*t; q=(X-left)/(right-left)
envelope=smooth(t/.05)*smooth((1-t)/.19)*smooth(q/.13)*smooth((1-q)/.26)
narrow=.7+.18*np.sin(22*q+1.5*t)+.08*np.sin(61*q-2*t)
beam=envelope*np.clip(narrow,0,1)*np.clip((1-.62*t),0,1)
rng=np.random.default_rng(195); dust=np.zeros_like(beam)
for i in range(112):
 y=int(rng.uniform(.16,.86)*1024); x=int(rng.uniform(.12,.87)*1024)
 if beam[y,x]>.15: dust[y,x]=rng.uniform(.35,1)
dust=gaussian_filter(dust,1.0)*2.1+gaussian_filter(dust,2.2)*2
gray('beam_window',beam+dust)
files={'decal_lobby':4,'medallion_office':0,'plants_office':3}
for name,grid in files.items():
 source=r/'originals'/f'{name}_native.png'
 if name=='decal_lobby' and (r/'originals/decal_lobby_revised_native.png').exists():source=r/'originals/decal_lobby_revised_native.png'
 im=Image.open(source).convert('RGBA'); a=np.array(im); alpha=a[:,:,3].astype(float)
 # Low-alpha generated matte: stop if no evidence of background residual.
 low=90 if np.percentile(alpha,5)>15 else 10
 if name=='decal_lobby':
    cut=np.full_like(alpha,low); cut[:round(a.shape[0]/4),:]=40
 else: cut=low
 alpha=np.clip((alpha-cut)/(251-cut),0,1)*255
 a[:,:,3]=np.uint8(alpha+.5);a[a[:,:,3]==0,:3]=0
 if grid:
    # isolate each in original cell, center within a clear 8px border, maintain aspect.
    final=Image.new('RGBA',(2048,2048))
    for j in range(grid):
      for k in range(grid):
        x0=round(k*a.shape[1]/grid);x1=round((k+1)*a.shape[1]/grid)
        y0=round(j*a.shape[0]/grid);y1=round((j+1)*a.shape[0]/grid)
        tile=Image.fromarray(a[y0:y1,x0:x1],'RGBA'); bbox=tile.getchannel('A').getbbox()
        if bbox is None:raise ValueError(f'{name} empty {j},{k}')
        tile=tile.crop(bbox)
        X0=round(k*2048/grid); X1=round((k+1)*2048/grid)
        Y0=round(j*2048/grid); Y1=round((j+1)*2048/grid)
        scale=min((X1-X0-18)/tile.width,(Y1-Y0-18)/tile.height)
        tile=tile.resize((round(tile.width*scale),round(tile.height*scale)),Image.Resampling.LANCZOS)
        final.paste(tile,(X0+(X1-X0-tile.width)//2,Y0+(Y1-Y0-tile.height)//2))
 else: final=Image.fromarray(a,'RGBA').resize((2048,2048),Image.Resampling.LANCZOS)
 out=np.array(final);out[out[:,:,3]<3]=0
 Image.fromarray(out).save(m/(p+name+'.png'))
report={};board=Image.new('RGB',(1500,1200),(27,29,46));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
for i,path in enumerate(sorted(m.glob('*.png'))):
 im=Image.open(path); a=np.array(im);q={'size':list(im.size),'mode':im.mode,'sha256':sha256(path.read_bytes()).hexdigest()}
 if im.mode=='RGBA':
    al=a[:,:,3];q['transparent_fraction']=float((al==0).mean());q['corners']=[int(al[y,x]) for y,x in [(0,0),(0,-1),(-1,0),(-1,-1)]]
    key=path.stem[len(p):];g=files[key]
    if g:
      q['cells_nonzero']=[]
      q['cell_boundary_max']=0
      for j in range(g):
       for k in range(g):
        s=al[round(j*2048/g):round((j+1)*2048/g),round(k*2048/g):round((k+1)*2048/g)]
        q['cells_nonzero'].append(int((s>0).sum()))
        q['cell_boundary_max']=max(q['cell_boundary_max'],int(max(s[0,:].max(),s[-1,:].max(),s[:,0].max(),s[:,-1].max())))
 else:q.update(min=int(a.min()),max=int(a.max()),boundary_max=int(max(a[0,:].max(),a[-1,:].max(),a[:,0].max(),a[:,-1].max())))
 report[path.name]=q;im.thumbnail((440,440));x=(i%3)*500+30;y=(i//3)*600+45
 if im.mode=='RGBA':board.paste(im,(x,y),im)
 else:board.paste(im.convert('RGB'),(x,y))
 d.text((x,y+455),path.stem[len(p):],fill='#eee6d3',font=font)
board.save(qa/'g2_overview.png');(qa/'dimensions.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
