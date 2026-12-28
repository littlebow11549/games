from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter, zoom
from hashlib import sha256
import json
root=Path(__file__).parent
M=root/'materials'; QA=root/'qa'
P='brave_guy_atmo_'
def gray(n,a):
    Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5),'L').save(M/(P+n+'.png'))
def field(shape,seed,octaves=(8,16,32,64),periodic=False):
    rng=np.random.default_rng(seed); f=np.zeros(shape)
    for j,n in enumerate(octaves):
        r=rng.random((n,n)); r=gaussian_filter(r,.6,mode='wrap')
        z=zoom(r,(shape[0]/n,shape[1]/n),order=3,mode='grid-wrap',grid_mode=True)
        f+=z[:shape[0],:shape[1]]*(.58**j)
    f=(f-f.min())/(f.max()-f.min())
    return f
# Lantern ground falloff, subtle shadow frame breaks but central maximum.
n=1024
y,x=np.mgrid[-1:1:complex(n),-1:1:complex(n)]
r=np.sqrt((x/.94)**2+(y/.77)**2)
pool=(np.maximum(0,1-r)**2.2)*.78+np.exp(-((x/.33)**2+(y/.25)**2))* .24
# four feathered lantern mullion shadows only beyond center
a=np.arctan2(y/.77,x/.94)
shadow=np.exp(-((np.sin(2*a+.55))/.105)**2)*np.clip((r-.18)/.30,0,1)
pool*=1-.22*shadow
pool*=.98+.025*field((n,n),12)
pool[r>=1]=0
gray('light_lamp_pool',pool/pool.max())
# Horizontally periodic fog field: sample seamless Fourier components at x endpoints.
t=np.linspace(0,2*np.pi,n); h=np.linspace(-1,1,n)[:,None]
rng=np.random.default_rng(70)
v=np.zeros((n,n))
for k in range(1,17):
    v+=np.sin(k*t[None,:]+rng.uniform(0,6.283)+h*rng.uniform(-8,8))* (k**-.86)
v=v/(np.max(np.abs(v)))
center=.1+.15*np.sin(t*2+.3)+.07*np.sin(t*5+.8)
g=np.exp(-((h-center[None,:])/(.24+.06*np.cos(t)[None,:]))**2)
g*=np.clip(.45+.42*v,0,1)
g+=.18*np.exp(-((h+.2-.12*np.cos(t)[None,:])/.12)**2)*np.clip(.7+v,0,1)
g*=np.maximum(0,1-np.abs(h))**.8
g[:,0]=g[:,-1]=(g[:,0]+g[:,-1])/2
gray('mist_ground',g/g.max()*.68)
# 2x2 independently isolated cooking plume and dark mist patches
canvas=np.zeros((1024,1024))
for j in range(4):
    s=512; Y,X=np.mgrid[-1:1:complex(s),-1:1:complex(s)]
    noise=field((s,s),101+j,(6,12,24,48,96))
    if j<2:
        ctr=.21*np.sin(4.5*Y+2*j)+.08*Y
        width=.12+.25*(Y+1)/2
        env=np.exp(-((X-ctr)/width)**2)*np.sin(np.pi*np.clip((Y+1)/2,0,1))**.85
    else:
        env=np.exp(-((X/(.52 if j==2 else .62))**2+(Y/(.31 if j==2 else .40))**2))
    tile=env*np.maximum(0,(noise-.13))**1.3
    edge=np.clip((.93-np.maximum(abs(X),abs(Y)))/.19,0,1)
    tile*=edge
    tile=tile/max(tile.max(),1e-9)*(.83 if j<2 else .56)
    canvas[(j//2)*s:(j//2+1)*s,(j%2)*s:(j%2+1)*s]=tile
gray('haze_smoke',canvas)
# Asset preparation: preserve ImageGen originals; remove unwanted low-alpha matte from atlas,
# normalize explicit delivery size, enforce atlas cell gutter (not redrawing the motifs).
for name in ('decal_village','medallion_forest'):
    im=Image.open(root/'originals'/f'{name}_native.png').convert('RGBA')
    a=np.array(im); alpha=a[:,:,3].astype(float)
    if name=='decal_village':
        # Source atlas has diffuse 4–80 alpha haze in blank space. Remap only alpha.
        alpha=np.clip((alpha-90)/(250-90),0,1)*255
    else:
        alpha=np.where(alpha<9,0,np.clip((alpha-9)/(252-9),0,1)*255)
    a[:,:,3]=alpha.round().astype('uint8')
    a[a[:,:,3]==0,:3]=0
    result=Image.fromarray(a,'RGBA').resize((2048,2048),Image.Resampling.LANCZOS)
    out=np.array(result)
    if name=='decal_village':
        # 8 px gutter on either side of exact cell boundary (no motif intersects it).
        for k in range(5):
            i=k*512; out[max(0,i-8):min(2048,i+8),:]=0;out[:,max(0,i-8):min(2048,i+8)]=0
    out[out[:,:,3]<3]=0
    Image.fromarray(out,'RGBA').save(M/(P+name+'.png'))
# QA report and display
from PIL import ImageDraw,ImageFont
imgs=sorted(M.glob('*.png'));report={}
board=Image.new('RGB',(1500,1200),(27,29,46));d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
for i,p in enumerate(imgs):
    im=Image.open(p); arr=np.array(im)
    item={'size':list(im.size),'mode':im.mode,'sha256':sha256(p.read_bytes()).hexdigest()}
    if im.mode=='RGBA':
        al=arr[:,:,3];item.update(alpha_min=int(al.min()),transparent_fraction=float((al==0).mean()),corners=[int(al[y,x]) for y,x in [(0,0),(0,-1),(-1,0),(-1,-1)]])
        if 'decal' in p.name: item['cell_nonzero']=[int((al[y:y+512,x:x+512]>0).sum()) for y in range(0,2048,512) for x in range(0,2048,512)]
    else:
        item.update(min=int(arr.min()),max=int(arr.max()),boundary_max=int(max(arr[0].max(),arr[-1].max(),arr[:,0].max(),arr[:,-1].max())),horizontal_seam_max=int(np.abs(arr[:,0].astype(int)-arr[:,-1]).max()))
    report[p.name]=item
    im.thumbnail((440,440))
    xpos=(i%3)*500+30;ypos=(i//3)*600+45
    if im.mode=='RGBA':board.paste(im,(xpos,ypos),im)
    else:board.paste(im.convert('RGB'),(xpos,ypos))
    d.text((xpos,ypos+455),p.stem[len(P):],fill='#eee6d3',font=font)
board.save(QA/'g1_overview.png')
mist=Image.open(M/(P+'mist_ground.png'))
proof=Image.new('L',(2048,1024));proof.paste(mist,(0,0));proof.paste(mist,(1024,0));proof.resize((1024,512)).save(QA/'mist_horizontal_tile.png')
(QA/'dimensions.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
