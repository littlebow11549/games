from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
base=Path('ar114-runtime')
out=Path('ar114-runtime-delivery')
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def F(n,b=False):return ImageFont.truetype(bold if b else font,n,index=3)
W,H=1800,1150
im=Image.new('RGB',(W,H),'#111722');d=ImageDraw.Draw(im)
d.text((52,32),'無盡之戰  /  AR-114 守護獸遊戲候選 V1',font=F(38,True),fill='#fff')
d.text((53,87),'實際 GLB 重新匯入渲染｜55° 俯視 · 正面 · 背面｜五段動作各自獨立',font=F(23),fill='#b3c2d4')
d.line((52,134,1748,134),fill='#394557',width=2)
rows=[
 ('九尾狐 · 白芷','jiuwei','stills_final','game.png','front.png','back.png','11,716 tris · 48 bones · 1.04 MB','10 → 9 尾支實際截面驗證','#6ee0ac'),
 ('文鰩 · 海瀾','wenyao','stills','game55.png','front.png','back.png','10,988 tris · 20 bones · 0.79 MB','翼展 6m，尾鰭修正可見角度','#76d2e2'),
 ('旋龜 · 石破','xuangui','review','game55.png','front.png','back.png','11,932 tris · 26 bones · 1.23 MB','等比 6.995m 長度，保留原畫比例','#eeb66e')]
def paste(p,box):
 x,y,w,h=box;d.rectangle((x,y,x+w-1,y+h-1),fill='#606060')
 a=Image.open(p).convert('RGB');a=ImageOps.contain(a,(w-6,h-6),Image.Resampling.LANCZOS);im.paste(a,(x+(w-a.width)//2,y+(h-a.height)//2))
for i,(title,id,folder,g,f,b,stats,note,color) in enumerate(rows):
 x=52+i*567; y=160
 d.rounded_rectangle((x,y,x+546,y+898),radius=18,fill='#1e2837')
 d.text((x+18,y+16),title,font=F(34,True),fill=color)
 d.text((x+18,y+66),stats,font=F(20),fill='#dbe5ef')
 paths=base/id/folder
 if not (paths/g).exists():
   candidates=list(paths.glob('*game*.png'));assert candidates,g;g=candidates[0].name
 paste(paths/g,(x+16,y+104,514,504))
 d.text((x+18,y+620),'正面',font=F(20),fill='#b7c7d8');d.text((x+278,y+620),'背面',font=F(20),fill='#b7c7d8')
 paste(paths/f,(x+16,y+654,250,190));paste(paths/b,(x+278,y+654,250,190))
 d.text((x+18,y+857),note,font=F(19),fill=color)
d.text((52,1093),'原始高模點數 210 / 210 已扣；此階段 0 點｜單一蒙皮網格 · 1024 貼圖 · 5 段 clip｜尚未接入正式遊戲',font=F(22),fill='#c5d0de')
im.save(out/'AR114_guardian_runtime_overview.png',optimize=True)
