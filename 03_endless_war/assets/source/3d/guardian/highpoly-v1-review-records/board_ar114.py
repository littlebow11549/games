from PIL import Image,ImageDraw,ImageFont,ImageOps
from pathlib import Path
R=Path('ar114-review')
S=Path('ar111/outC')
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def F(n,b=False):return ImageFont.truetype(bold if b else font,n,index=3)
assets=[
 ('jiuwei','九尾狐・白芷','4,988,296 三角面','需修正／尾數待核對','背面疑似多出中央下垂尾，需修成九條；不重送、不增加點數。','#eeab5d'),
 ('wenyao','文鰩・海瀾','4,979,372 三角面','可提請外形認可','紅尖吻、雙側胸鰭、藍鱗與分叉尾鰭保留；鰭厚度須在減面後複驗。','#76d2d6'),
 ('xuangui','旋龜・石破','4,943,680 三角面','可提請外形認可','鳥喙、四足、金裂六角岩甲與連續尾巴保留；縮殼動作尚未製作。','#76d2d6')
]
def paste_contain(canvas,im,box,pad=6,color='#e9edf0'):
 x,y,w,h=box
 if color:ImageDraw.Draw(canvas).rectangle((x,y,x+w-1,y+h-1),fill=color)
 im=ImageOps.contain(im.convert('RGB'),(w-2*pad,h-2*pad),Image.Resampling.LANCZOS)
 canvas.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2))
for id,title,faces,status,note,accent in assets:
 p=R/'clean'/id
 if not (p/'metadata.json').exists():p=R/id
 canvas=Image.new('RGB',(1800,1270),'#181b23');d=ImageDraw.Draw(canvas)
 d.text((52,34),'無盡之戰  /  AR-114 守護獸高模 V1',font=F(26),fill='#b4bece')
 d.text((52,83),title,font=F(56,True),fill='#ffffff')
 d.text((1045,50),'原始 GLB 實際渲染  ·  4K PBR',font=F(26,True),fill='#e2e7ee')
 d.text((1045,90),faces+'  ·  70 點',font=F(26),fill='#b4bece')
 d.line((52,152,1748,152),fill='#414654',width=2)
 d.text((52,171),'核准設定圖',font=F(26,True),fill='#eff3fa')
 d.text((1014,171),'55° 俯視角／實際高模',font=F(26,True),fill='#eff3fa')
 concept=Image.open(S/id/f'endless_war_guardian_{id}_turnaround_v1.png')
 paste_contain(canvas,concept,(52,213,925,520),color='#cfd0d4')
 paste_contain(canvas,Image.open(p/'game.png'),(1014,213,734,520),color='#636363')
 # Four exact same scale camera shots, use camera whose image faces left to match original.
 views=[('正面','front'),('側面（朝左）','right'),('背面','back'),('俯視','top')]
 for i,(lab,n) in enumerate(views):
  x=52+i*428
  d.text((x,750),lab,font=F(24,True),fill='#e1e6ee')
  paste_contain(canvas,Image.open(p/f'{n}.png'),(x,788,412,360),color='#636363')
  if id=='jiuwei' and n=='back':
   # Original image is centered; the green protrusion below the fan is review focus, not a modified model.
   d.ellipse((x+155,1015,x+256,1070),outline='#ffb14b',width=5)
 d.rounded_rectangle((52,1171,1748,1238),radius=14,fill='#242b36')
 d.text((73,1185),status,font=F(23,True),fill=accent)
 d.text((430,1185),note,font=F(23),fill='#e6ebf1')
 out=R/f'AR114_{id}_highpoly_review.png';canvas.save(out,optimize=True)
 print(out)
