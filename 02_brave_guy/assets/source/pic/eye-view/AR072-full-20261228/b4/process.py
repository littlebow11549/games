from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageCms,ImageFilter
import numpy as np, json,hashlib,shutil
from scipy.ndimage import gaussian_filter
ROOT=Path(__file__).resolve().parent
NATIVE=ROOT/'native'; OUT=ROOT/'textures'; QA=ROOT/'qa'; PREF='brave_guy_eyetex_';
ICC=ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
R=Image.Resampling.LANCZOS
SLOTS={
'T42':'floor_1-2','T43':'floor_1-3','T44':'floor_1-4','T45':'floor_2-1','T46':'floor_2-2','T61':'court_surface','T62':'ground_grass_v2','T63':'ground_checker_v2','T64':'sky_1-4','T65':'sky_2-1','T66':'sky_2-2','T67':'foliage_night','T68':'bark_common','T69':'bark_forest','T70':'water_ripple','T77':'mat_bark_dark','T81':'mat_canvas','T82':'mat_rooftile','T新增':'sky_1-2'}
def path(n):
 return OUT/(PREF+n+('_v2' if n in ('floor_1-2','floor_2-2','sky_2-2') else '')+'.png')
def wrap(a, axis, b=18):
 a=np.swapaxes(a,axis,0).astype(np.float32)
 l=a[:b].copy();r=a[-b:][::-1].copy()
 # Pairwise opposite-edge narrow C1 cosine balance, never alter central original
 t=((1+np.cos(np.linspace(0,np.pi,b)))/4).reshape((-1,1,1))
 a[:b]=l*(1-t)+r*t; a[-b:]=(r*(1-t)+l*t)[::-1]
 a[-1]=a[0]
 return np.swapaxes(a,0,axis)
def export(n, im, kind, notes, sources):
 p=path(n); im.save(p,icc_profile=ICC,optimize=True)
 a=np.array(im)
 qa={'slot':next(k for k,v in SLOTS.items() if v==n),'filename':p.name,'size':list(im.size),'mode':im.mode,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'native_sources':[{'path':str(f.relative_to(ROOT)), 'size':list(Image.open(f).size),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in sources], 'processing':notes}
 rgb=a[:,:,:3].astype(float)
 qa['median_rgb']=np.median(rgb,axis=(0,1)).round(1).tolist()
 qa['median_luma']=float(np.median(rgb @ [0.2126,0.7152,0.0722]))
 qa['mean_rgb_saturation']=float(np.mean((rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1)))
 if kind in ['tile','sky']:
  qa['horizontal_wrap_max_rgb']=int(np.abs(rgb[:,0]-rgb[:,-1]).max())
  qa['horizontal_neighbor_mean_rgb']=float(np.abs(np.diff(rgb,axis=1)).mean())
  if kind=='tile':
   qa['vertical_wrap_max_rgb']=int(np.abs(rgb[0]-rgb[-1]).max())
   qa['vertical_neighbor_mean_rgb']=float(np.abs(np.diff(rgb,axis=0)).mean())
   assert qa['vertical_wrap_max_rgb']==0
  assert qa['horizontal_wrap_max_rgb']==0
  w,h=im.size;tile=im.resize((min(512,w),round(h*(min(512,w)/w))),R)
  if kind=='sky': tile=im.resize((512,80),R)
  w,h=tile.size;board=Image.new('RGB',(w*2,h*2 if kind=='tile' else h))
  board.paste(tile,(0,0));board.paste(tile,(w,0))
  if kind=='tile':board.paste(tile,(0,h));board.paste(tile,(w,h))
  board.thumbnail((1024,1024),R);board.save(QA/(p.stem+'_tiled.png'),icc_profile=ICC)
  if kind=='tile':
   q=im.copy();q.thumbnail((300,300),R);w,h=q.size;trip=Image.new('RGB',(w*3,h*3))
   for y in range(3):
    for x in range(3):trip.paste(q,(x*w,y*h))
   trip.save(QA/(p.stem+'_3x3.jpg'),quality=91)
 if kind=='alpha':
  alpha=a[:,:,3];qa['transparent_fraction']=float(np.mean(alpha==0));qa['alpha_bounds']=list(im.getchannel('A').getbbox())
  qa['cell_bounds']=[]
  for j in range(2):
   for i in range(3):
    cell=alpha[j*512:(j+1)*512,i*512:(i+1)*512]; coords=np.argwhere(cell>0)
    box=[int(coords[:,1].min()),int(coords[:,0].min()),int(coords[:,1].max()+1),int(coords[:,0].max()+1)]
    qa['cell_bounds'].append(box)
    assert min(box[0],box[1],512-box[2],512-box[3])>=5
  assert (alpha==0).any() and (alpha==255).any()
 return qa
def to_u8(a):return np.clip(np.rint(a),0,255).astype(np.uint8)
rows=[]
for slot,n in SLOTS.items():
 if n.startswith('sky_') or n=='foliage_night' or n=='ground_checker_v2':continue
 f=NATIVE/(n+'.png')
 if not f.exists(): print('missing',n);continue
 im=Image.open(f).convert('RGB');dims=(512,1024) if n.startswith('bark_') else (1024,1024)
 assert im.width>=dims[0] and im.height>=dims[1]
 if n=='mat_canvas':
  im=im.crop((100,68,1217,1185)) # retain matching cream stripe phase; 3 complete stripe cycles
 im=ImageOps.fit(im,dims,R);a=np.array(im).astype(np.float32)
 notes='原生圖縮至精確尺寸，四邊18px餘弦窄幅接縫；sRGB'
 if n=='mat_canvas':notes+='；裁取1117²、3完整條紋週期，同色條帶中段閉環避免接縫異色'
 if n=='floor_1-3':
  lum=(a*np.array([.2126,.7152,.0722])).sum(2,keepdims=True)
  a=lum+(a-lum)*.58+7
  notes+='；減彩42%以避紅橘警示，輕提亮'
 if n=='water_ripple':
  lum=(a*np.array([.2126,.7152,.0722])).sum(2,keepdims=True);a=np.repeat(lum,3,axis=2);notes+='；灰階RGB一致'
 if n=='court_surface':
  lum=(a*np.array([.2126,.7152,.0722])).sum(2,keepdims=True);a=np.repeat(lum,3,axis=2);notes+='；無彩度中性灰'
 a=wrap(wrap(a,0),1)
 rows.append(export(n,Image.fromarray(to_u8(a)),'tile',notes,[f]))
# checker use authorized original for EXACT geometry and albedo; ImageGen's new detail supplies tightly bounded high-frequency content
n='ground_checker_v2'; original=ROOT/'ground_checker_original.webp'; f=NATIVE/(n+'.png')
if f.exists():
 im=Image.open(original).convert('RGB'); base=np.asarray(im.resize((1024,1024),R)).astype(float)
 high=np.asarray(ImageOps.fit(Image.open(f).convert('RGB'),(1024,1024),R)).astype(float)
 # Restrict imagegen's new detail to tile cores. Preserve rounded tile margins and entire grout geometry.
 # High-pass residual from native master, tuned to +/- 4 RGB levels. Grid/color remain exactly the authorized original.
 lum=(high*np.array([.2126,.7152,.0722])).sum(2); hp=np.clip(lum-gaussian_filter(lum,2.0),-5,5)
 pos=(np.arange(1024)%256); distance=np.minimum(pos,255-pos);mask=np.clip((distance-12)/16,0,1)
 a=base+hp[:,:,None]*mask[:,None,None]*mask[None,:,None]*.8
 a=wrap(wrap(a,0,3),1,3)
 rows.append(export(n,Image.fromarray(to_u8(a)),'tile','以現用512²原始紫白4×4棋格為幾何與色彩基底，其位置、圓角、比例及格數不重畫。原生ImageGen精細材質高通殘差僅在磚芯疊加±4RGB，4邊3px微幅接縫。不是單純放大低解析圖。',[original,f]))
# foliage cell isolation: preserve native alpha, normalize bounding box without upscale
n='foliage_night';f=NATIVE/(n+'.png')
if f.exists():
 im=Image.open(f).convert('RGBA');assert im.size==(1536,1024)
 dst=Image.new('RGBA',im.size)
 for j in range(2):
  for i in range(3):
   cell=im.crop((i*512,j*512,(i+1)*512,(j+1)*512))
   a=np.array(cell);a[:,:,3]=np.minimum(255,np.rint(a[:,:,3].astype(float)*255/252)).astype(np.uint8);a[a[:,:,3]<7,3]=0;cell=Image.fromarray(a);bb=cell.getchannel('A').getbbox();cell=cell.crop(bb)
   if max(cell.size)>480:cell.thumbnail((480,480),R)
   x=i*512+(512-cell.width)//2;y=j*512+(512-cell.height)//2
   dst.alpha_composite(cell,(x,y))
 rows.append(export(n,dst,'alpha','原生1536×1024透明PNG，獨立6格去極微弱alpha噪點（7以下）；原生252級不透明正規化至255、保留半透明葉緣，若超界只縮小，格子置中不重繪。',[f]))
 # QA contrast black/light
 bg=Image.new('RGB',(1536,1024),(38,42,52));bg.paste(dst,(0,0),dst);bg.thumbnail((1024,1024)); bg.save(QA/'foliage-dark-preview.png')
 bg=Image.new('RGB',(1536,1024),(208,208,211));bg.paste(dst,(0,0),dst);bg.thumbnail((1024,1024)); bg.save(QA/'foliage-light-preview.png')
# Sky: three newly generated distinct panorama segments; scale each proportionally down to 640px height then crop to 1536px if wider.
for n in ['sky_1-4','sky_2-1','sky_2-2','sky_1-2']:
 files=[NATIVE/(n+'_'+z+'.png') for z in ['left','middle','right']]
 if not all(f.exists() for f in files):print('missing',n);continue
 segs=[]
 for f in files:
  im=Image.open(f).convert('RGB'); assert im.height>=640
  w=round(im.width*640/im.height); im=im.resize((w,640),R)
  # all native segments have at least 1530 px width after scale; use crop and if not exactly 1536 due native aspect, use original crop before rescale
  # Any small aspect mismatch is treated as variable segment width, never stretching.
  segs.append(np.array(im).astype(np.float32))
 # Blend overlap widths according to actual native widths, produce exactly 4096; reserve modest boundary blend for wrap
 overlap=sum(s.shape[1] for s in segs)-4096
 assert overlap>60
 overlaps=[overlap//2,overlap-overlap//2]
 cat=segs[0]
 for nxt,o in zip(segs[1:],overlaps):
  w=((1-np.cos(np.linspace(0,np.pi,o)))/2)[None,:,None]
  blend=cat[:,-o:]*(1-w)+nxt[:,:o]*w
  cat=np.concatenate([cat[:,:-o],blend,nxt[:,o:]],axis=1)
 assert cat.shape==(640,4096,3)
 cat=wrap(cat,1,64)
 rows.append(export(n,Image.fromarray(to_u8(cat)),'sky',f'3個獨立原生長幅；等比例高縮為640，不拉寬、兩段重疊{overlaps[0]}/{overlaps[1]}px柔接，環形邊64px窄幅合接，原生天空母稿獨立保留。',[*files]))
# final metrics and visual review
rows.sort(key=lambda x:list(SLOTS).index(x['slot']))
(QA/'metrics.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
bw=1200; board=Image.new('RGB',(bw,((len(rows)+3)//4)*265),(32,36,44));d=ImageDraw.Draw(board)
for i,res in enumerate(rows):
 im=Image.open(OUT/res['filename']); im.thumbnail((290,235));x=(i%4)*300+(300-im.width)//2;y=(i//4)*265
 if im.mode=='RGBA':board.paste(im,(x,y),im)
 else:board.paste(im,(x,y))
 d.text(((i%4)*300+5,y+239),res['slot']+' '+res['filename'].replace(PREF,''),fill="white")
 d.text(((i%4)*300+5,y+251),str(res['size'])+" "+res['mode'],fill=(155,172,189))
board.save(QA/'overview.jpg',quality=94)
print('Completed',len(rows),'of',len(SLOTS))
