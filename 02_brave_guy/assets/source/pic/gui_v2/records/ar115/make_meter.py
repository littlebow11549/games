from pathlib import Path
import math, subprocess
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageChops
import numpy as np

root=Path(__file__).parent
out=root/'delivery/components/ar115-bond'
rec=root/'delivery/records/ar115'
W,H=240,62
ink='#101018'
# Direct 240 px-wide drawing, keeping the 42 px high comic silhouette.
outer='M 11.0,46 L 23,34 L 18,35 L 37,18 L 73,11 L 63,17 L 88,13 L 76,19 L 224,19 L 229.0,24 L 211,46 L 207,48 L 179,49 L 163,51 L 169,47 L 25,48 L 15,49 Z'
track='M 38,22 L 220,22 L 195,42 L 36,42 L 32,39 Z'
fillpath='M 16.5,37 L 38,17 L 223.5,17 L 203,44.5 L 27,44.5 L 16.5,39 Z'
def svg(body,defs=''):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{defs}</defs>{body}</svg>'
def dots(x0,x1,y0,y1,fade_left=True):
 a=[]
 for y in range(y0,y1,4):
  for x in range(x0+(2 if (y-y0)//4%2 else 0),x1,4):
   t=(x-x0)/(x1-x0)
   r=1.35*(1-t if fade_left else t)+.25
   a.append(f'<circle cx="{x}" cy="{y}" r="{r:.2f}" fill="#15101c" opacity=".86"/>')
 return ''.join(a)
frame_defs=f'''
<linearGradient id="rim" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#d9438f"/><stop offset=".45" stop-color="#ff6fb5"/><stop offset="1" stop-color="#ffa6d6"/></linearGradient>
<linearGradient id="slot" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c291f"/><stop offset="1" stop-color="#101d1d"/></linearGradient>
<clipPath id="outer"><path d="{outer}"/></clipPath>'''
frame=f'''
<path d="{outer}" fill="url(#rim)" stroke="{ink}" stroke-width="1.6" stroke-linejoin="round"/>
<g clip-path="url(#outer)">
 <path d="M19 45L42 25L29 28L44 21L77 13L49 24L62 21L39 40L35 44Z" fill="#ff94c9"/>
 <path d="M166 50L193 44L220 22L227 24L208 46Z" fill="#ff96cc"/>
 {dots(17,42,36,48)}{dots(201,229,25,46,False)}
 <path d="M25 46H201 M47 20H223" stroke="#ffa6d6" stroke-width="1.1" opacity=".9"/>
</g>
<path d="{track}" fill="url(#slot)" stroke="{ink}" stroke-width="1.7" stroke-linejoin="miter"/>
<path d="M18 33L39 19L59 15L48 21L72 18L37 29L48 22Z" fill="#ff8bc6" stroke="{ink}" stroke-width="1.1"/>
<path d="M166 49L188 43L206 43L196 46L216 44L209 48Z" fill="#ff83c1" stroke="{ink}" stroke-width="1"/>
'''
# Drawn with the same shape, fill anchor and asymmetric halftone on both states.
def fill(full):
 colors=('#fa8fc9','#fff1fa','#f7b4d9') if full else ('#D9438F','#FFA6D6','#f168b1')
 defs=f'''<linearGradient id="f" x1="0" y1="1" x2="1" y2="0"><stop stop-color="{colors[0]}"/><stop offset=".55" stop-color="{colors[2]}"/><stop offset="1" stop-color="{colors[1]}"/></linearGradient><clipPath id="clip"><path d="{fillpath}"/></clipPath>'''
 edge='#FFE07A' if full else '#FFAFDA'
 body=f'''<path d="{fillpath}" fill="url(#f)" stroke="{ink}" stroke-width="1.7" stroke-linejoin="round"/>
 <g clip-path="url(#clip)">
 <path d="M24 34L45 19L81 19L48 24L56 20L39 26L58 22L29 34Z M94 19H117L89 23Z M157 19H185L149 22Z" fill="#fff1fa" opacity="{'.95' if full else '.56'}"/>
 <path d="M42 44L87 40L74 43L120 42L108 45H42Z M154 44L187 39L177 43L200 40L191 44Z" fill="#241022" opacity=".72"/>
 {dots(27,70,21,44)}{dots(179,218,20,44,False)}
 <path d="M38 18H223L203 43.7H27" fill="none" stroke="{edge}" stroke-width="{2.7 if full else 1.3}"/>
 </g>'''
 # Full gold inner edge visible within the clipping shape (the outline stays fixed).
 if full:
  body+=f'<path d="M38,22.8 L218.2,22.8 L195,41.1 L36.2,41.1" fill="none" stroke="#FFE07A" stroke-width="1.25" opacity=".95"/>'
 return svg(body,defs)
masters={
 'meter_bond_frame':svg(frame,frame_defs),
 'meter_bond_fill':fill(False),
 'meter_bond_fill_full':fill(True),
 'meter_bond_track_mask':svg(f'<path d="{track}" fill="#fff"/>')
}
for name,source in masters.items():
 p=rec/(name+'.svg');p.write_text(source)
 subprocess.run(['inkscape',str(p),'--export-type=png','--export-filename='+str(out/(name+'.png')),'--export-width=240','--export-height=62'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
# Native anti-aliased alpha, RGB black in fully transparent padding.
for p in out.glob('*.png'):
 im=Image.open(p).convert('RGBA'); a=np.array(im); a[a[:,:,3]==0,:3]=0; Image.fromarray(a).save(p)
# Enforce exact matching alpha for B02 and B03, even subpixel edge coverage.
normal=Image.open(out/'meter_bond_fill.png').convert('RGBA')
full=Image.open(out/'meter_bond_fill_full.png').convert('RGBA')
full.putalpha(normal.getchannel('A'))
a=np.array(full); a[a[:,:,3]==0,:3]=0; Image.fromarray(a).save(out/'meter_bond_fill_full.png')
# Exact clip composite; do not introduce any new gameplay/program.
def layer(name): return Image.open(out/(name+'.png')).convert('RGBA')
def compose(frame,fill,mask,fraction):
 a=np.asarray(mask.getchannel('A')).copy()
 cut=round(frame.width*fraction)
 # Crop based on actual track span, not on padding; full layer retains identical anchor.
 if fraction<1:
  x0,_,x1,_=mask.getbbox(); cut=round(x0+(x1-x0)*fraction); a[:,cut:]=0
 if fraction==0:a[:]=0
 fa=np.asarray(fill.getchannel('A')).astype(np.uint16)
 clipped=fill.copy();clipped.putalpha(Image.fromarray(((fa*a.astype(np.uint16)+127)//255).astype('uint8')))
 return Image.alpha_composite(frame,clipped)
def old(name,fraction):
 f=Image.open(root/'reference'/f'meter_{name}_frame.png').convert('RGBA')
 r=Image.open(root/'reference'/f'meter_{name}_fill.png').convert('RGBA')
 m=Image.open(root/'reference'/f'meter_{name}_track_mask.png').convert('RGBA')
 return compose(f,r,m,fraction)
def new(fraction):
 return compose(layer('meter_bond_frame'),layer('meter_bond_fill_full' if fraction==1 else 'meter_bond_fill'),layer('meter_bond_track_mask'),fraction)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def ft(s,b=False):return ImageFont.truetype(bold if b else font,s,index=3)
# Actual dimensions on a 390x844 phone. All three stacks displayed against reference scene.
for n,bg in [('campus','plate_1-1_entry'),('night','plate_2-2_entry')]:
 plate=ImageOps.fit(Image.open(root/'reference'/(bg+'.webp')).convert('RGBA'),(390,844),method=Image.Resampling.LANCZOS)
 d=ImageDraw.Draw(plate);d.rounded_rectangle((8,8,382,49),radius=10,fill=(15,18,30,223))
 d.text((19,14),'默契量表 AR-115｜靜態示意',font=ft(17,True),fill='white')
 for i,frac in enumerate([0,.5,1]):
  y=62+i*106

  d.text((11,y+3),['空槽','半滿','全滿'][i],font=ft(12,True),fill='#ffffff',stroke_width=1,stroke_fill='#191224')
  for j,(bar,w,label) in enumerate([(old('hp',1),142,'1200/1200'),(old('courage',.62),117,'勇氣'),(old('guilt',.42),94,'罪惡感'),(new(frac),72,'默契')]):
   x=65; yy=y+8+j*22
   bar=bar.resize((w,20),Image.Resampling.LANCZOS)
   plate.alpha_composite(bar,(x,yy))
   dd=ImageDraw.Draw(plate)
   dd.text((x+w/2,yy+10),label,font=ft(10 if j==3 else 11,True),anchor='mm',fill='white',stroke_width=1,stroke_fill='#16111d')
 d=ImageDraw.Draw(plate); d.rounded_rectangle((8,771,382,835),radius=9,fill=(14,17,29,230))
 d.text((20,781),'72 × 20 px 實際尺寸',font=ft(13,True),fill='white')
 for i,frac in enumerate([0,.5,1]):
  x=20+i*118
  plate.alpha_composite(new(frac).resize((72,20),Image.Resampling.LANCZOS),(x,805))
  ImageDraw.Draw(plate).text((x+36,815),'默契',font=ft(10,True),anchor='mm',fill='white',stroke_width=1,stroke_fill='#15111d')
 plate.convert('RGB').save(rec/(f'AR115_{n}_390x844.png'))
# Enlarged assets and the state evidence: 420x62 originals not resized to 240.
board=Image.new('RGB',(1100,615),'#1c2130'); d=ImageDraw.Draw(board)
d.text((30,18),'AR-115｜粉紅默契量表 · 四件原稿',font=ft(27,True),fill='#ffffff')
for i,(name,lab) in enumerate([('meter_bond_frame','B01 外框＋空槽'),('meter_bond_fill','B02 填色'),('meter_bond_fill_full','B03 全滿填色'),('meter_bond_track_mask','B04 遮罩')]):
 x=30+(i%2)*535;y=73+(i//2)*140
 d.rounded_rectangle((x,y,x+505,y+120),radius=7,fill='#303848')
 d.text((x+14,y+2),lab,font=ft(16),fill='white')
 bar=layer(name).resize((480,124),Image.Resampling.LANCZOS)
 board.paste(bar,(x+12,y+19),bar)
d.text((30,360),'原比例四條量表及默契三狀態',font=ft(20,True),fill='white')
for i,frac in enumerate([0,.5,1]):
 x=35+i*352; y=410
 d.text((x,y-25),['空','半滿','全滿'][i],font=ft(17),fill='white')
 for j,(bar,w,label) in enumerate([(old('hp',1),142,'血量'),(old('courage',.62),117,'勇氣'),(old('guilt',.42),94,'罪惡感'),(new(frac),72,'默契')]):
  im=bar.resize((w*2,40),Image.Resampling.LANCZOS)
  board.paste(im,(x,y+j*43),im)
  d.text((x+w*2+4,y+j*43+10),label,font=ft(13),fill='white')
board.save(rec/'AR115_overview.png')
for p in out.glob('*.png'):
 im=Image.open(p).convert('RGBA'); print(p.name, im.size, im.getbbox())
