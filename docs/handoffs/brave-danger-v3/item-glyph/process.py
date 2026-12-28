from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageCms
import numpy as np,json,hashlib,zipfile
p=Path(__file__).resolve().parent
R=Image.Resampling.LANCZOS
native=p/'native/item-pouch-native.png'
img=Image.open(native).convert('RGBA')
a=np.array(img); alpha=a[:,:,3];alpha[alpha<7]=0
a[alpha==0]=0
img=Image.fromarray(a); box=img.getchannel('A').getbbox()
img=img.crop(box);img.thumbnail((158,158),R)
out=Image.new('RGBA',(192,192));out.alpha_composite(img,((192-img.width)//2,92-img.height//2))
f=p/'components/brave_guy_gui_item_glyph_empty_v3.png'
icc=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
out.save(f,icc_profile=icc,optimize=True)
bbox=out.getchannel('A').getbbox();a=np.array(out)
assert out.size==(192,192) and out.mode=='RGBA' and min(bbox[0],bbox[1],192-bbox[2],192-bbox[3])>=12
assert np.min(a[:,:,3])==0 and np.max(a[:,:,3])==255
# alpha bounds, occupancy and source/native sha
sh=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
q={'file':f.name,'dimensions':[192,192],'format':'RGBA PNG sRGB','bbox':list(bbox),'margin_ltrb':[bbox[0],bbox[1],192-bbox[2],192-bbox[3]],'center':[(bbox[0]+bbox[2])/2,(bbox[1]+bbox[3])/2], 'alpha_min':int(a[:,:,3].min()),'alpha_max':int(a[:,:,3].max()),'total_transparent_fraction':float((a[:,:,3]==0).mean()),'native_dimensions':[1254,1254],'native_alpha_threshold':7,'native_bbox':list(box),'sha256':sh(f),'native_sha256':sh(native),'no_content_outside_glyph':True,'runtime_test':False,'small_size_preview':'34x34 CSS canvas (simulated)'}
(p/'qa/metrics.json').write_text(json.dumps(q,ensure_ascii=False,indent=2))
# Draw review-only board. Full size, actual 34px and existing 70px frame.
root=p.parent/'items-final/components'
button=Image.open(root/'brave_guy_gui_item_button_empty_v1.png').convert('RGBA')
old=Image.open(root/'brave_guy_gui_item_glyph_empty_v1.png').convert('RGBA')
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
try:
 ft=lambda s:ImageFont.truetype(font,s)
 ft(24)
except:
 ft=lambda s:ImageFont.truetype('DejaVuSans.ttf',s)
board=Image.new('RGBA',(850,400),(23,39,46,255));d=ImageDraw.Draw(board)
d.text((28,18),'AR-116 | 空道具槽 icon V3',font=ft(26),fill='#ecf5f3')
d.text((28,55),'灰青立體道具袋｜獨立透明 PNG 192×192',font=ft(17),fill='#b9d1d0')
d.rounded_rectangle((25,95,245,350),radius=10,fill='#243d45',outline='#455e65',width=2)
d.rounded_rectangle((265,95,510,350),radius=10,fill='#243d45',outline='#455e65',width=2)
d.rounded_rectangle((530,95,825,350),radius=10,fill='#243d45',outline='#455e65',width=2)
# 192 pixel canvas and 34 px printed actual
board.alpha_composite(out,(39,116))
d.text((135,312),'192 px 原圖',font=ft(16),fill='#e5f4f3',anchor='mm')
icon34=out.resize((34,34),R)
board.alpha_composite(icon34,(371,150))
d.text((388,208),'34 px 實際尺寸',font=ft(16),fill='#e5f4f3',anchor='mm')
# 34×34 enlarged pixel view to aid examining silhouette
board.alpha_composite(icon34.resize((102,102),Image.Resampling.NEAREST),(337,225))
# actual frame composition and comparison 70 x 70
for x,ico,label in [(573,old,'舊版'),(695,out,'V3')]:
 b=button.resize((70,70),R);glyph=ico.resize((34,34),R)
 b.alpha_composite(glyph,(18,9))
 board.alpha_composite(b,(x,137))
 d.text((x+35,226),label,font=ft(15),fill='#e5f4f3',anchor='mm')
 # zoomed reproducible sample
 board.alpha_composite(b.resize((98,98),R),(x-14,244))
d.text((28,374),'合成比例檢查，未接入正式遊戲。',font=ft(15),fill='#afc8c8')
board.convert('RGB').save(p/'qa/AR116_glyph_v3_overview.png',icc_profile=icc,optimize=True)
icon34.save(p/'qa/glyph_34px.png',icc_profile=icc)
zipf=p.parent/'AR116_item_glyph_v3_delivery.zip'
with zipfile.ZipFile(zipf,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for path in sorted(p.rglob('*')):
  if path.is_file():z.write(path,path.relative_to(p))
print(json.dumps(q,ensure_ascii=False));print(zipf,zipf.stat().st_size)
