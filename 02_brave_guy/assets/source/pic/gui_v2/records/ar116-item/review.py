from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
R=Path(__file__).parent; C=R/'components';D=R/'records';P='brave_guy_gui_item_'
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';B='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def ft(s,b=False): return ImageFont.truetype(B if b else F,s,index=3)
def tx(im,xy,s,size,fill,b=False,anchor=None,stroke=0):ImageDraw.Draw(im).text(xy,s,font=ft(size,b),fill=fill,anchor=anchor,stroke_width=stroke,stroke_fill='#0b0f12')
def get(n):return Image.open(C/(P+n+'_v1.png')).convert('RGBA')
I05=Image.open(R.parent/'item-card/brave_guy_gui_item_card_v1.png').convert('RGBA')
# This is an isolated crop of the existing reference 3D-model snapshot, for design review only.
# Runtime continues to use the game's existing dynamic prepareItems() model captures.
src=Image.open(R.parent/'item-card/item-guide-reference.jpg').convert('RGBA').crop((1442,950,1500,1014)).resize((232,256),Image.Resampling.LANCZOS)
mask=Image.new('L',src.size);d=ImageDraw.Draw(mask)
d.polygon([(24,245),(24,205),(39,194),(38,178),(51,161),(84,148),(79,140),(61,129),(48,113),(40,106),(45,93),(53,76),(58,55),(75,31),(101,18),(127,10),(150,15),(170,29),(181,47),(190,76),(205,96),(205,114),(190,124),(167,134),(147,145),(157,152),(180,160),(196,173),(206,192),(205,207),(212,213),(210,245)],fill=255)
src.putalpha(mask);src=src.crop(src.getbbox())
def button(im,x,y,size,state,verb):
 a=get('button_'+state).resize((size,size),Image.Resampling.LANCZOS);im.alpha_composite(a,(x,y))
 ico=get('glyph_empty') if state=='empty' else src
 w=int(size*.48);h=int(size*.52)
 ico=ImageOps.contain(ico,(w,h),method=Image.Resampling.LANCZOS);im.alpha_composite(ico,(x+(size-ico.width)//2,y+round(size*.13)+(h-ico.height)//2))
 tx(im,(x+size/2,y+size*.835),verb,max(11,round(size*.148)),'#d5e1e0' if state=='empty' else '#06211f',True,'mm')
def card(im,x,y,w,h,title,body,foot=None):
 # nine-slice 64px source, 18px rendered corner. Text examples are separate preview layers.
 xs=[0,64,576,640];ys=[0,64,416,480];dx=[0,18,w-18,w];dy=[0,18,h-18,h];a=Image.new('RGBA',(w,h))
 for j in range(3):
  for i in range(3):
   cell=I05.crop((xs[i],ys[j],xs[i+1],ys[j+1])).resize((dx[i+1]-dx[i],dy[j+1]-dy[j]),Image.Resampling.LANCZOS);a.paste(cell,(dx[i],dy[j]))
 im.alpha_composite(a,(x,y))
 yy=y+15
 for ln in title.split('\n'):tx(im,(x+15,yy),ln,15,'#7ff5e6',True);yy+=20
 for ln in body.split('\n'):tx(im,(x+15,yy+3),ln,13,'#f2fffd');yy+=19
 if foot:
  dr=ImageDraw.Draw(im);dr.rounded_rectangle((x+14,y+h-33,x+w-14,y+h-11),radius=3,fill='#35e0cd');tx(im,(x+w/2,y+h-22),foot,12,'#06211f',True,'mm')
for scene,ref in [('day','plate_1-1_entry'),('night','plate_2-2_entry')]:
 im=ImageOps.fit(Image.open(R.parent.parent/'ar115/reference'/f'{ref}.webp'),(390,844),method=Image.Resampling.LANCZOS).convert('RGBA')
 d=ImageDraw.Draw(im);d.rounded_rectangle((8,8,382,50),radius=9,fill='#10262c');tx(im,(19,16),'AR-116 道具介面｜'+('日景' if scene=='day' else '夜景'),17,'#e5fff9',True)
 tag=get('drop_tag').resize((94,47),Image.Resampling.LANCZOS);im.alpha_composite(tag,(148,360));tx(im,(195,375),'道具',15,'#e5fff9',True,'mm')
 # Review-only composition: placement follows the existing item guide near skill button; actual positions stay program-controlled.
 if scene=='day':
  card(im,10,512,165,160,'假裝在上課\n的紙板人','放在前面引開\n敵人，四秒後爆開。','點這顆使用');ImageDraw.Draw(im).polygon([(171,594),(184,604),(171,614)],fill='#35e0cd');button(im,184,571,72,'ready','當誘餌')
 else:
  card(im,10,530,165,143,'還沒有道具','打倒敵人有時會掉，\n走過去就會撿起來。');ImageDraw.Draw(im).polygon([(171,594),(184,604),(171,614)],fill='#35e0cd');button(im,184,571,72,'empty','道具')
 # Bottom three states are review thumbnails, not simultaneous controls.
 d=ImageDraw.Draw(im);d.rounded_rectangle((8,711,382,837),radius=9,fill='#0d2026');tx(im,(20,721),'72 × 72 實際尺寸示意 · 三態',14,'#e7fff9',True)
 for i,(st,ver,lab) in enumerate([('ready','當誘餌','可使用'),('pressed','當誘餌','按下'),('empty','道具','空道具')]):
  x=40+i*119;button(im,x,746,72,st,ver);tx(im,(x+36,822),lab,12,'#eaf6f4',False,'mm')
 im.convert('RGB').save(D/f'AR116_{scene}_390x844.png')
# Source sheet: all 6 components with clean rows, thumbnail scale, no additional asset letters.
a=Image.new('RGBA',(1100,700),'#13262b');tx(a,(25,15),'AR-116｜六件透明元件 · 青綠漫畫系統',24,'#e9fff8',True)
for i,n in enumerate(['button_ready','button_pressed','button_empty','glyph_empty','drop_tag','card']):
 x=25+(i%3)*360;y=70+(i//3)*305; im=I05.copy() if n=='card' else get(n);im.thumbnail((295,245),Image.Resampling.LANCZOS)
 tx(a,(x,y),['I01 持有','I02 按下','I03 空道具','I04 空道具禮物盒','I06 地面名牌','I05 說明卡（已交）'][i],17,'#e9fff8',True)
 a.alpha_composite(im,(x+(320-im.width)//2,y+30))
a.convert('RGB').save(D/'AR116_all6_overview.png')
