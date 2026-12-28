from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import subprocess,numpy as np, hashlib,json,math
R=Path(__file__).parent;C=R/'components';D=R/'records';ink='#0b0f12';prefix='brave_guy_gui_item_'
def svg(w,h,body,defs=''):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>'
def path(d,fill,stroke=None,sw=0):
 return f'<path d="{d}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="miter"' if stroke else '')+'/>'
def gradient(n,c1,c2):
 return f'<linearGradient id="{n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
def dots(x,y,w,h,c,flip=False):
 a=[]
 for yy in range(y,y+h,10):
  for xx in range(x+(5 if (yy-y)//10%2 else 0),x+w,10):
   t=(xx-x)/w+(yy-y)/h*.55
   if flip:t=(x+w-xx)/w+(yy-y)/h*.55
   rr=3.2*max(0,1-t)+.1
   if rr>.6:a.append(f'<circle cx="{xx}" cy="{yy}" r="{rr:.2f}" fill="{c}" opacity=".7"/>')
 return ''.join(a)
M={}
def save(n,w,h,g,defs,info):
 name=prefix+n+'_v1';src=D/(name+'.svg');src.write_text(svg(w,h,g,defs));f=C/(name+'.png')
 subprocess.run(['inkscape',str(src),'--export-type=png','--export-filename='+str(f),'--export-width='+str(w),'--export-height='+str(h)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 im=Image.open(f).convert('RGBA');a=np.array(im);a[a[:,:,3]==0,:3]=0;im=Image.fromarray(a);im.save(f)
 M[name]={'size':list(im.size),'alpha_bbox':list(im.getbbox()),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'purpose':info}
 assert not a[:12,:,3].any() and not a[-12:,:,3].any() and not a[:,:12,3].any() and not a[:,-12:,3].any()
 return im
# All states share exactly the external octagonal shape & caption anchor.
outer='M16 85 L85 16 H299 L368 85 V299 L299 368 H85 L16 299Z'
outer2='M22 88 L88 22 H296 L362 88 V296 L296 362 H88 L22 296Z'
states={
 'ready':('#35e0cd','#a9f8e7','#218d87','#144c54','#102c33','#35e0cd'),
 'pressed':('#259f99','#adf8e8','#16706d','#25777b','#1e4e56','#62ead9'),
 'empty':('#607b80','#a3b8b9','#344f54','#24343a','#15242b','#263a40')
}
for key,(rim,hi,shadow,d1,d2,caption) in states.items():
 inset=key=='pressed'
 inner='M48 98 L98 48 H286 L336 98 V281 L281 336 H103 L48 281Z' if inset else 'M42 95 L95 42 H289 L342 95 V289 L289 342 H95 L42 289Z'
 defs=gradient('rim',hi,rim)+gradient('d',d1,d2)+gradient('cap',caption,caption)
 b=path(outer,shadow,ink,6)+path(outer2,'url(#rim)',ink,4)+path(inner,'url(#d)',ink,5)
 # sharp top-right lightning, left corner subtle halftone; never put noise over icon or text
 b+=path('M245 27 H292 L351 87 V122 L326 99 L315 102 L295 81 L287 84 L267 55 L250 54Z',hi)
 b+=path('M27 99 L90 30 H143 L122 42 H96 L42 101 L42 132Z',shadow)+dots(48,99,35,95,ink)
 # caption stays constant 90px tall y 278..368; blue-green not orange-red
 b+=path('M40 278 H344 L325 337 L297 365 H87 L60 339Z',ink,ink,3)
 b+=path('M50 284 H334 L316 333 L293 355 H91 L67 333Z','url(#cap)',ink,3)
 b+=path('M63 288 H322 L316 292 H64Z',hi)
 # slender line is outside text safe area.
 b+=path('M88 350 H291 L285 354 H94Z',shadow)
 save('button_'+key,384,384,b,defs,f'{key}；圖示區 [89,61,295,269]、底部 y278–368 文字區，外形同尺寸')
# The line illustration is a single color, readable at 34px: two loops, a lid, square box and vertical ribbon.
g='<g fill="none" stroke="#C9DAD8" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M40 78H152V164H40Z"/><path d="M27 57H165V88H27Z"/><path d="M96 58C64 58 43 40 53 25C64 9 89 31 96 58C103 31 128 9 139 25C149 40 128 58 96 58ZM96 58V164"/></g>'
# ensure source transparent margin (thick stroke around top loops contained y>=12)
save('glyph_empty',192,192,g,'','I04 空道具禮物盒；單色線條')
# item drop tag parallelogram + short, visible downward pointer.
b=path('M38 20H366L338 129H225L193 174L160 129H17Z','#143d43',ink,7)
b+=path('M43 26H357L332 123H220L193 163L166 123H26Z','#35e0cd',ink,3)
b+=path('M54 39H340L320 111H212L193 141L174 111H43Z','#15373c',ink,3)
b+=path('M46 31H125L108 41H55L43 61Z','#a9f8e7')+path('M321 105L330 80L322 110H271Z','#35e0cd')+dots(49,78,34,25,'#35e0cd')
save('drop_tag',384,192,b,'','I06 地面名牌（中央無字、下箭頭一體）')
# Enforce pixel-identical state alpha and no extra hidden RGB.
names=[prefix+'button_'+x+'_v1' for x in states]
alpha=np.array(Image.open(C/(names[0]+'.png')))[:,:,3]
for name in names[1:]:
 f=C/(name+'.png');im=Image.open(f).convert('RGBA');im.putalpha(Image.fromarray(alpha));a=np.array(im);a[a[:,:,3]==0,:3]=0;im=Image.fromarray(a);im.save(f);M[name]['alpha_bbox']=list(im.getbbox());M[name]['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
assert all(np.array_equal(np.array(Image.open(C/(n+'.png')))[:,:,3],alpha) for n in names)
# QA 5 new files + I05 prior completed source.
M['brave_guy_gui_item_card_v1']=json.loads((R.parent/'item-card/I05_QA.json').read_text())
(D/'AR116_components_QA.json').write_text(json.dumps({'new_png':5,'previous_I05':1,'all_state_alpha_identical':True,'transparent_margin_min_px':12,'components':M},indent=2,ensure_ascii=False))
print(json.dumps(M,ensure_ascii=False,indent=2))
