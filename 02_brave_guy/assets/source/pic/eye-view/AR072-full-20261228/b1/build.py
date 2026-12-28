from PIL import Image, ImageDraw, ImageCms
import numpy as np
from pathlib import Path
import hashlib, json, shutil
ROOT=Path(__file__).parent; GEN=ROOT.parent.parent/'generated_images'
N={'day':'7c89ba8f','vault':'25a5b00a','banner':'c3e355ed','trim':'125a2509','coffer':'e36007f5','metal':'cb80911f','cornice':'0452064e','panel':'1a1e896a','wood':'e83ecd0e','pillar':'4818610f','surround':'80e756c4'}
for k,v in N.items():
 p=next(GEN.glob('exec-'+v+'*.png'))
 shutil.copy2(p,ROOT/'native'/f'{k}.png')
def load(k):return Image.open(ROOT/'native'/f'{k}.png').convert('RGB')
def fit(im,s):return im.resize(s,Image.Resampling.LANCZOS)
def neutral(im):
 a=np.asarray(im,dtype=float); g=a@np.array([.2126,.7152,.0722]); g=190+(g-g.mean())*.83
 a=np.repeat(g[:,:,None],3,axis=2)
 return Image.fromarray(np.uint8(np.clip(a,0,255)))
def seam(a,axis,band=24):
 a=a.copy()
 if axis==0:a=a.transpose(1,0,2)
 l=a[:,:band].copy(); r=a[:,-band:][:,::-1].copy()
 for i in range(band):
  w=.5*(1+np.cos(np.pi*i/(band-1)))/2
  a[:,i]=l[:,i]*(1-w)+r[:,i]*w
  a[:,-1-i]=r[:,i]*(1-w)+l[:,i]*w
 if axis==0:a=a.transpose(1,0,2)
 return a
def pillar():
 a=np.asarray(load('pillar')).copy()
 for j,row in enumerate(a):
  mask=(row.max(axis=1)-row.min(axis=1)<8)&(row.min(axis=1)>232)
  c=len(row)//2
  # near-white background is contiguous from outer edges; extend the adjacent limestone
  idx=np.where(~mask[:c])[0]; o=np.where(~mask[c:])[0]
  if len(idx):
   x=idx[0]
   if x>0:
    tile=row[x+4:min(c,x+32)].copy()
    if len(tile):a[j,:x]=np.resize(tile[::-1],(x,3))
  if len(o):
   x=c+o[-1]+1
   if x<len(row):
    tile=row[max(c,x-32):x-4].copy()
    if len(tile):a[j,x:]=np.resize(tile[::-1],(len(row)-x,3))
 return Image.fromarray(a)
def banner():
 a=np.asarray(load('banner'))
 # native-resolution center and seam-preserving cloth extensions only. No image enlargement.
 # reflected strips are limited to exterior cloth, away from gold edges
 h,w=a.shape[:2]; A=np.zeros((2048,1024,3),np.uint8)
 l=(1024-w)//2;t=(2048-h)//2
 A[t:t+h,l:l+w]=a
 # preserve fabric structure using periodic reflected exterior strips without any motifs
 def mir(i,n):
  j=i%(2*n)
  return j if j<n else 2*n-1-j
 A[t:t+h,:l]=a[:,[mir(l-1-i,16) for i in range(l)]]
 A[t:t+h,l+w:]=a[:,[w-1-mir(i,16) for i in range(1024-l-w)]]
 A[:t]=A[t+np.array([mir(t-1-i,80) for i in range(t)])]
 A[t+h:]=A[t+h-1-np.array([mir(i,70) for i in range(2048-t-h)])]
 return Image.fromarray(A)
spec=[
 ('T11','view_day','day',(1536,1024),False,[],load('day'),'3-1、3-7 白天城市；3-6 無窗，不用此圖'),
 ('T23','banner_treasury','banner',(1024,2048),False,[],banner(),'887×1774 原圖局部布邊原像素延展，保留內部紋理與徽記；上下反射布褶，未放大'),
 ('T24','trim_stone_pillar','pillar',(512,1536),True,[],pillar(),'石柱背景外白區以各列鄰近石材延伸，原生比例縮小'),
 ('T25','trim_stone_wainscot','trim',(1536,512),True,[1],load('trim').crop((0,0,1536,538)),'雙層母圖選上部腰板，縮高至規格'),
 ('T26','trim_stone_cornice','cornice',(1536,256),True,[1],load('cornice').crop((70,0,1466,337)),'母圖選第一條，保留全寬 1536 版本內緣，橫向需修正'),
 ('T36','ceiling_coffer','coffer',(1024,1024),True,[0,1],load('coffer'),'3-1 通用石膏藻井'),
 ('T36-3-6','ceiling_beam_3-6','vault',(1024,1024),False,[0,1],load('vault'),'3-6 墨綠格梁黃銅窄邊，四牆無窗、不含燈光'),
 ('T40','light_panel','panel',(1024,1024),False,[],load('panel'),'母圖依 2.0×2.9 公尺比例繪製後映射方形 UV'),
 ('T57','surround_stone','surround',(1024,1024),True,[0,1],load('surround'),'中性石材、低反差'),
 ('T59','kerb_stone','trim',(1536,512),True,[1],load('trim').crop((0,540,1536,1024)),'雙層母圖選下部路緣，上半頂面下半立面'),
 ('T72','mat_metal','metal',(1024,1024),False,[0,1],load('metal'),'深灰藍金屬，控制亮度不低於 35%'),
 ('T73','mat_wood','wood',(1024,1024),False,[0,1],load('wood'),'暖棕縱向木紋')
]
# ensure cornice stays at true native 1536 width; preserve all material details
spec[4]=(*spec[4][:6],load('cornice').crop((0,0,1536,337)),'母圖選第一條，保留原生寬 1536，縮高至 256')
# kerb 484 source height, don't upscale: preserve native, mirror small edges for requested 512
k=spec[9][6]; ar=np.asarray(k); extra=512-k.height
spec[9]=(*spec[9][:6],Image.fromarray(np.pad(ar,((extra//2,extra-extra//2),(0,0),(0,0)),mode='reflect')),'雙層母圖下部路緣 1536×484；上下邊反射延展 14px，未放大')
out=[]; thumbs=[]
icc=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
for id,name,native,size,isneutral,axes,im,note in spec:
 if im.size!=size:im=fit(im,size)
 if isneutral: im=neutral(im)
 a=np.array(im,dtype=float)
 if id=='T72':
  y=a@np.array([.2126,.7152,.0722])
  add=np.maximum(90-y,0)
  a+=add[...,None]
 for axis in axes: a=seam(a,axis)
 a=np.clip(np.rint(a),0,255).astype('uint8');im=Image.fromarray(a)
 name='brave_guy_eyetex_'+name+'.png';p=ROOT/'textures'/name
 im.save(p,icc_profile=icc)
 tile=None;qa={}
 if axes:
  tx=Image.new('RGB',(im.width*2,im.height*2))
  for x in range(2):
   for y in range(2):tx.paste(im,(x*im.width,y*im.height))
  tx.thumbnail((1024,1024),Image.Resampling.LANCZOS)
  tile=name[:-4]+'_tiled.png';tx.save(ROOT/'qa'/tile,icc_profile=icc)
  for axis in axes:
   diff=np.abs(a.astype(float).take(0,axis=axis)-a.astype(float).take(-1,axis=axis)).mean()
   normal=np.abs(np.diff(a.astype(float),axis=axis)).mean()
   qa['axis_'+str(axis)]={'seam_mean_abs':round(float(diff),4),'adjacent_mean_abs':round(float(normal),4),'pass':bool(diff<=normal+.01)}
 luma=a@np.array([.2126,.7152,.0722])
 out.append(dict(id=id,file=name,dims=list(im.size),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),mode='RGB',native='native/'+native+'.png',native_dims=list(load(native).size),tile=tile,qa=qa,mean_brightness=round(float(luma.mean()/255),4),min_brightness=round(float(luma.min()/255),4),mean_chroma=round(float((a.max(2)-a.min(2)).mean()/255),4),postprocess=note))
 thumbs.append((id,name,im))
canvas=Image.new('RGB',(1280,1100),'#202936');d=ImageDraw.Draw(canvas)
for n,(id,name,im) in enumerate(thumbs):
 im=im.copy();im.thumbnail((298,330));x=n%4*320;y=n//4*365;canvas.paste(im,(x+(320-im.width)//2,y+27));d.text((x+8,y+7),id+' '+name[17:-4],fill='white')
canvas.save(ROOT/'qa'/'overview.jpg',quality=94)
(ROOT/'manifest.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print([(x['id'],x['mean_brightness'],x['min_brightness'],x['mean_chroma'],x['qa']) for x in out])
