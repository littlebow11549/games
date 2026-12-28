from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
import numpy as np,hashlib,json,zipfile
p=Path(__file__).parent;out=p/'delivery';out.mkdir(exist_ok=True)
manifest={}
for l in ['zh','en','ja']:
 im=Image.open(p/f'{l}_native.png').convert('RGBA');assert im.size==(1881,836)
 a=np.asarray(im);assert max(a[0,:,3].max(),a[-1,:,3].max(),a[:,0,3].max(),a[:,-1,3].max())<=2
 # Exact output canvas by proportional resize. Remove only visually imperceptible alpha <= 2 background noise.
 resized=ImageOps.contain(im,(768,341),Image.Resampling.LANCZOS)
 f=Image.new('RGBA',(768,341));f.alpha_composite(resized,((768-resized.width)//2,(341-resized.height)//2))
 arr=np.array(f);arr[arr[:,:,3]<=2]=0;f=Image.fromarray(arr,'RGBA')
 n=f'brave_guy_danger_incoming_{l}_v3'
 f.save(out/(n+'.png'));f.save(out/(n+'.webp'),lossless=True,method=6,exact=True)
 decoded=Image.open(out/(n+'.webp'));assert np.array_equal(np.asarray(decoded)[:,:,3],np.asarray(f)[:,:,3])
 manifest[l]={'native_size':im.size,'output_size':f.size,'alpha_bbox':f.getchannel('A').getbbox(),'alpha_corners':[f.getchannel('A').getpixel((x,y)) for x,y in [(0,0),(767,0),(0,340),(767,340)]],'png_sha256':hashlib.sha256((out/(n+'.png')).read_bytes()).hexdigest(),'webp_sha256':hashlib.sha256((out/(n+'.webp')).read_bytes()).hexdigest(),'native_sha256':hashlib.sha256((p/f'{l}_native.png').read_bytes()).hexdigest()}
 assert manifest[l]['alpha_corners']==[0]*4;print(l,manifest[l]['alpha_bbox'])
board=Image.new('RGB',(768,730),(29,35,46));d=ImageDraw.Draw(board);d.text((12,8),'ORIGINAL COMBAT ART',fill='#f5d49e')
for i,n in enumerate([p/'ref_zh.png',out/'brave_guy_danger_incoming_zh_v3.png']):
 im=Image.open(n).convert('RGBA');board.paste(im,(0,26+i*363),im)
d.text((12,367),'V3: REWORK FROM ORIGINAL ART',fill='#f5d49e');board.save(out/'danger-v3-comparison.jpg',quality=94)
(out/'dimensions.json').write_text(json.dumps(manifest,indent=2))
(out/'README.md').write_text('''# 危機襲來 V3 原版漫畫字效重繪
使用者退件 V2 平面字體，指定照既有漫畫風格重做。ImageGen 以原始 system_combat_zh/en/ja 首格分別做圖像編輯，**只換文字**，保留立體斜角字形、金黃高光、紅橘熱色、黑粗框、暗紅紫厚側面、細綠色電光與爆裂角。不使用平面字體、三角紙星。繁中精確 危機襲來，英文 DANGER INCOMING，日文 危機襲来。各原生 1881×836 RGBA，等比例縮至 768×341、真透明，PNG 原稿及 lossless WebP；無拉伸、沒有重繪舊圖集，保留 V2 及既有其他五格。無外部付費點。
''')
with zipfile.ZipFile(p/'danger-v3-delivery.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for f in sorted(out.glob('*.png')): z.write(f,'02_brave_guy/assets/source/pic/titles/'+f.name)
 for f in sorted(out.glob('*.webp')): z.write(f,'02_brave_guy/assets/runtime/pic/titles/'+f.name)
 for l in ['zh','en','ja']:
  z.write(p/f'{l}_native.png',f'docs/handoffs/brave-danger-v3/native/{l}_native.png')
  z.write(p/f'ref_{l}.png',f'docs/handoffs/brave-danger-v3/reference/{l}_original_crop.png')
 for n in ['dimensions.json','README.md','danger-v3-comparison.jpg']:z.write(out/n,'docs/handoffs/brave-danger-v3/'+n)
 z.write(p/'prepare.py','docs/handoffs/brave-danger-v3/prepare.py')
print('zip MB',round((p/'danger-v3-delivery.zip').stat().st_size/1e6,2))
