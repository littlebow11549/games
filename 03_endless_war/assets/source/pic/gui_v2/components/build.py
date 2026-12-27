from pathlib import Path
import json, subprocess, concurrent.futures, math
from PIL import Image, ImageDraw, ImageFont
import numpy as np
root=Path(__file__).parent
out=root if root.name=='components' else root/'components'; masters=root/'masters'; out.mkdir(exist_ok=True); masters.mkdir(exist_ok=True)
meta={}; jobs=[]
P={
'gold':{'rim':['#482a15','#b58c54','#fae4ac','#946530','#3e2d1d','#d8ad68'],'face':['#fceab5','#d1a350','#936128'],'edge':'#fddc8c','detail':'#9b6532','shadow':'#402a13'},
'dark':{'rim':['#242124','#68533b','#eed4a2','#8a6b46','#303c3b','#ae8c55'],'face':['#222f36','#101c29','#0a1520'],'edge':'#c3a275','detail':'#876c4e','shadow':'#10161d'},
'jade':{'rim':['#13272d','#3c7978','#bbf9e9','#458a88','#213937','#83c3bc'],'face':['#223f43','#112a33','#081d27'],'edge':'#93e4d5','detail':'#549e98','shadow':'#10262d'},
'red':{'rim':['#3d2323','#795746','#deb59a','#96584a','#3f252b','#a95946'],'face':['#342b2e','#191b28','#101820'],'edge':'#e18e76','detail':'#9e514a','shadow':'#301819'},
'disabled':{'rim':['#262d31','#4b555b','#8b9191','#5c6061','#3f4245','#777e7d'],'face':['#3e454a','#2c343b','#202932'],'edge':'#686e6c','detail':'#5c6366','shadow':'#232a31'},
'pressed':{'rim':['#442e1e','#a17942','#e2bc73','#77502b','#3a2a1d','#b28043'],'face':['#a67531','#d4a04c','#8a5524'],'edge':'#dfb466','detail':'#764c2c','shadow':'#433017'},
}
def path(d,fill='none',stroke=None,sw=1,opacity=1,extra=''):
 return f'<path d="{d}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '')+f' opacity="{opacity}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def poly(points,fill='none',stroke=None,sw=1,opacity=1):
 return path('M'+' L'.join(f'{x:.2f},{y:.2f}' for x,y in points)+' Z',fill,stroke,sw,opacity)
def circle(x,y,r,fill,stroke=None,sw=1,opacity=1):
 return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '')+f' opacity="{opacity}"/>'
def rect(x,y,w,h,fill,stroke=None,sw=1,opacity=1,rx=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}"' if stroke else '')+f' opacity="{opacity}"/>'
def cham(x,y,x2,y2,a=20,b=24):
 c=min(a,(x2-x)/3,(y2-y)/3);d=min(b,(x2-x)/3,(y2-y)/3)
 return f'M{x+c},{y} H{x2-4} L{x2},{y+4} V{y2-d} L{x2-d},{y2} H{x+4} L{x},{y2-4} V{y+c} Z'
def hole_d(hole):
 x,y,X,Y=hole;return cham(x,y,X,Y,min(11,(Y-y)/4),min(13,(Y-y)/4))
def defs(w,h,t,outer,holes=None):
 c=P[t];holes=holes or []; stop=lambda p,col: f'<stop offset="{p}" stop-color="{col}"/>'
 rim=''.join(stop(a,b) for a,b in zip(['0%','16%','27%','54%','75%','100%'],c['rim']))
 face=''.join(stop(a,b) for a,b in zip(['0%','52%','100%'],c['face']))
 return f'''<defs>
 <linearGradient id="metal" x1="0" y1="0" x2="0.82" y2="1">{rim}</linearGradient>
 <linearGradient id="face" x1="0" y1="0" x2="0.16" y2="1">{face}</linearGradient>
 <linearGradient id="bevel" x1="0" y1="0" x2="1" y2="1">{stop('0%',c['edge'])}{stop('45%',c['shadow'])}{stop('78%',c['detail'])}{stop('100%',c['edge'])}</linearGradient>
 <linearGradient id="engrave" x1="0" y1="0" x2="0.7" y2="1">{stop('0%',c['edge'])}{stop('60%',c['detail'])}{stop('100%',c['shadow'])}</linearGradient>
 <pattern id="mesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H7 M0 4H7" stroke="#ffffff" stroke-opacity="0.035" stroke-width=".7"/><path d="M0 0L7 7" stroke="#000000" stroke-opacity=".05" stroke-width=".6"/></pattern>
 <clipPath id="silhouette"><path d="{outer}" clip-rule="evenodd"/></clipPath>
 <clipPath id="cutouts"><path d="{outer} {' '.join(hole_d(q) for q in holes)}" clip-rule="evenodd"/></clipPath>
 </defs>'''
def cloud_motif(x,y,s,t='dark',flip=False):
 # Eastern angular thunder motif cut into solid engraved corner, not in central stretch.
 d='M0 13 H13 L18 8 H32 L37 3 H51 L58 10 V18 L52 24 H38 L32 18 H42 L46 14 L42 10 H30 L23 17 H15 L6 26 H-4'
 tr=f'translate({x},{y}) scale({-s if flip else s},{s})'
 return f'<g transform="{tr}">{path(d,stroke=P[t]["shadow"],sw=3,opacity=.9)}{path(d,stroke="url(#engrave)",sw=1.6,opacity=.88)}{path("M2 31H14 L23 22H37",stroke=P[t]["edge"],sw=.6,opacity=.45)}</g>'
def edge_detail(w,h,t,kind,cut=26,compact=False):
 c=P[t]; d=''; z=min(18,h*.18)
 # Restrict all 9-slice ornaments to fixed ends; avoid centered ornaments entirely.
 if h>=72:
  f=max(.35,min(1.2,(h-20)/90))
  d+=cloud_motif(21,17,f,t)
  d+=cloud_motif(w-21,h-43*f,f,t,True)
  d+=path(f'M17,{12+z} v{min(h*.26,23)} l7,7',stroke=c['edge'],sw=1.3,opacity=.7)
  d+=path(f'M{w-18},{h-cut-12} v{min(cut*.35,10)} l-{min(cut*.6,15)}, {min(cut*.6,15)}',stroke=c['edge'],sw=1.6,opacity=.7)
 # short inset brass seam lines and cool tech inlay
 if w>130 and h>54:
  need=kind in ['panel','dialogue','banner','hud','card','label']
  d+=path(f'M{w-48},{h-13} l4,-5 h7 l4,-5 h7',stroke='#77dac8' if t in ['dark','jade'] else c['edge'],sw=1.4,opacity=.66)
  if need:d+=path(f'M21,{h-16} h27 l8,-7 h15',stroke=c['detail'],sw=1.8,opacity=.6)
 return d
def frame(w,h,t='dark',kind='panel',holes=None,cut=26,orn=True,extra=''):
 holes=holes or []; p=P[t]
 a=min(22,max(5,int(h*.19))); b=min(cut,max(5,int(h*.25)))
 outer=cham(9,9,w-9,h-9,a,b)
 i1=cham(12,12,w-12,h-12,max(2,a-2),max(2,b-2))
 inn=cham(16,16,w-16,h-16,max(1,a-4),max(1,b-4)) if h>33 else cham(12,12,w-12,h-12,2,2)
 # transparent holes implemented in single clip, including all decorative layers
 content=path(outer,'url(#metal)','#0b1115',1.5)
 content+=path(i1,'none',p['edge'],1,.8)
 content+=path(inn,'url(#face)',p['shadow'],2)
 content+=path(inn,'url(#mesh)',None,0,.33)
 if h>=42:
  c=cham(19,19,w-19,h-19,max(1,a-5),max(1,b-5))
  content+=path(c,stroke='url(#bevel)',sw=1.4,opacity=.9)
  content+=path(f'M{max(24,a+12)},{13} H{w-16}',stroke='#f8e6c3',sw=.7,opacity=.42)
  content+=path(f'M{16},{h-13} H{w-max(20,b+12)}',stroke=p['shadow'],sw=1.15,opacity=.85)
 if orn and h>=78 and w>=180:
  # Sculpted corner rail follows the frame silhouette. The wide decorated endcaps
  # stay inside the nine-slice insets; center retains a continuous quiet plate.
  m=min(80,w*.21,h*.72);c=min(19,h*.20)
  topcap=f'M10,{a+11} L{a+10},10 H{m} L{m-10},17 H{a+23} L17,{a+22} V{min(h-23,a+34)} H10 Z'
  brcap=f'M{w-10},{h-b-11} L{w-b-10},{h-10} H{w-m} L{w-m+10},{h-17} H{w-b-23} L{w-17},{h-b-22} V{max(23,h-b-34)} H{w-10} Z'
  content+=path(topcap,'url(#metal)',p['shadow'],1.2,.93)+path(brcap,'url(#metal)',p['shadow'],1.2,.93)
  content+=path(f'M13,{a+11} L{a+11},13 H{m-5}',stroke=p['edge'],sw=1.1,opacity=.9)
  content+=path(f'M{w-13},{h-b-11} L{w-b-11},{h-13} H{w-m+5}',stroke=p['edge'],sw=1.1,opacity=.82)
 if orn: content+=edge_detail(w,h,t,kind,b)
 if kind=='banner' and t=='gold': content+=path(f'M18,{h-28} H64 l14,-12 H82',stroke='#ffe8a5',sw=1.4,opacity=.65)
 if kind=='banner' and t=='red': content+=path(f'M22,{h-27} H64 l14,-12 H82',stroke='#ca5846',sw=2,opacity=.75)
 for q in holes:
  d=hole_d(q);content+=path(d,'none',p['shadow'],12,.9)+path(d,'none','url(#metal)',7)+path(d,'none',p['edge'],2,.8)
 # For broad panels, no ornament in center: content area is usable.
 content+=extra
 return defs(w,h,t,outer,holes)+f'<g clip-path="url(#cutouts)">{content}</g>'
def write(name,w,h,content,insets=None,holes=None,group=''):
 base='ew_gui_'+name; svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{content}</svg>'
 (masters/(base+'.svg')).write_text(svg,encoding='utf-8')
 jobs.append((masters/(base+'.svg'),out/(base+'.png')))
 meta[base+'.png']={'dimensions':[w,h],'nine_slice_px':insets,'hole_rects_px':holes or [],'group':group,'generator':'SVG vector master / Inkscape raster'}
def standard(name,w,h,t='dark',kind='panel',stretch=None,holes=None,orn=True,extra='',group=''):
 write(name,w,h,frame(w,h,t,kind,holes,orn=orn,extra=extra),stretch,holes,group)
def inset(w,h):
 return [min(64,max(12,h*2//5)),min(100,w//3),min(64,max(12,h*2//5)),min(100,w//3)] if h>=72 else [min(11,h//3),min(w//3,40),min(11,h//3),min(w//3,40)]
# buttons: same silhouette, meaningful pressed material and disabled hatch corner sign.
for name,w,h,main in [('button_primary',736,132,True),('button_secondary',368,112,False),('button_tool',104,104,False)]:
 for st in ['normal','pressed','disabled']:
  t=('gold' if main else 'dark') if st=='normal' else ('pressed' if main else 'jade') if st=='pressed' else 'disabled'
  extra=''
  if st=='disabled': extra=path(f'M{w-29},21 l-12,12 M{w-23},26 l-12,12',stroke='#aab3af',sw=2,opacity=.7)
  standard(name+'_'+st,w,h,t,'button',inset(w,h) if name!='button_tool' else None,orn=name!='button_tool',extra=extra,group=name)
# tool icons: no lettering, crisp silhouette and neutral color; consistent visual envelope.
def icon(name):
 w=h=192;t='dark';outer='M9,9 H183 V183 H9 Z';f=defs(w,h,t,outer); gold='#f4dca3';shadow='#0b1520'; light='#fdf0ce'
 def stroke(d,sw=16):return path(d,stroke=shadow,sw=sw+8,opacity=.85)+path(d,stroke='url(#metal)',sw=sw)+path(d,stroke=light,sw=sw*.30,opacity=.78)
 def shape(d):return path(d,'url(#metal)',shadow,4)+path(d,'none',light,1.5,.72)
 if name=='back': f+=stroke('M110 42 L53 96 L110 150',19)+stroke('M56 96 H151',15)
 elif name=='close':f+=stroke('M48 48 L144 144 M144 48 L48 144',19)
 elif name=='pause':f+=shape('M57 39 H78 V153 H57 Z')+shape('M114 39 H135 V153 H114 Z')
 elif name=='replay':f+=stroke('M145 75 A55 55 0 1 1 96 41',15)+shape('M96 19 L96 64 L136 41 Z')
 elif name=='music':f+=shape('M83 49 L148 34 V114 C148 132 128 142 113 136 C95 128 103 108 121 105 L130 104 V62 L96 71 V134 C95 153 73 162 57 153 C41 144 49 124 66 121 H79 Z')
 elif name=='settings':
  pts=[]
  for i in range(48):
   a=i*math.pi/24; k=i%6;rad=63 if k in (0,1,5) else 48
   pts.append((96+math.cos(a)*rad,96+math.sin(a)*rad))
  d='M'+' L'.join(f'{x:.2f},{y:.2f}' for x,y in pts)+' Z M96 68 A28 28 0 1 0 96 124 A28 28 0 1 0 96 68 Z'
  f+=path(d,'url(#metal)',shadow,3,1,'fill-rule="evenodd"')+path(d,'none',light,1.1,.8)
 write('icon_'+name,w,h,f,group='tool_icon')
for n in ['back','settings','music','replay','pause','close']:icon(n)
for st,t in [('selected','jade'),('normal','dark'),('disabled','disabled')]:
 extra=''
 if st=='selected':extra=poly([(28,48),(38,58),(56,36),(60,40),(38,67),(24,52)],'#bafbeb','#142b30',1.1)
 if st=='disabled':extra=path('M211 20 l-13 13 M217 25 l-13 13',stroke='#8d9594',sw=2)
 standard('option_'+st,240,104,t,'button',inset(240,104),orn=False,extra=extra,group='option')
# toggle keeps track and slider thumb identical scale, on/off are visibly distinct without color
for st,t,pos in [('on','jade',99),('off','dark',45)]:
 w,h=144,80; outer=cham(9,9,w-9,h-9,13,14);f=defs(w,h,t,outer)
 f+=path(outer,'url(#metal)','#0b1014',1.5)+path(cham(14,14,w-14,h-14,10,10),'url(#face)','#19363a',2)
 f+=path(cham(pos-23,20,pos+23,60,7,8),'url(#metal)','#10181d',1.7)+path(cham(pos-19,24,pos+19,56,5,5),'url(#face)',P[t]['edge'],1.3)
 f+=path(f'M{pos-7},40 l5,5 l10,-12' if st=='on' else f'M{pos-8},40 H{pos+8}',stroke='#e6f9ec' if st=='on' else '#9aaca7',sw=3)
 write('toggle_'+st,w,h,f,group='toggle')
w,h=316,28;outp=cham(9,9,307,19,3,3);f=defs(w,h,'jade',outp)+path(outp,'url(#metal)','#0a1519',1)+path('M14 12H302 V16 H14 Z','#11262b')+path('M14 12H301',stroke='#79beb3',sw=.7,opacity=.75)
write('slider_track',316,28,f,[9,24,9,24],group='slider')
w,h=44,68;outer=cham(9,9,35,59,7,7);f=defs(w,h,'dark',outer)+path(outer,'url(#metal)','#131a21',1.2)+path(cham(13,14,31,54,5,5),'url(#face)','#dbc288',1)+path('M21 21 V47 M24 21 V47',stroke='#93e1d0',sw=1.1)
write('slider_knob',44,68,f,group='slider')
for n,t in [('panel_window','dark'),('panel_defeat','red')]:standard(n,784,784,t,'panel',[82,94,82,94],group='panel')
standard('panel_dialogue',784,256,'dark','dialogue',[74,94,74,94],group='panel')
for n,t in [('banner_victory','gold'),('banner_defeat','red')]:
 # dark inset banner face (gold victory edge, gold accent only; long text field)
 p=P[t];w,h=784,256
 body=frame(w,h,t,'banner',orn=True,extra=path(cham(28,27,756,228,16,16),'#151e28' if t=='gold' else '#201c27',p['edge'],1.3,.94)+path('M32 215 H65 L79 201 H90',stroke=p['edge'],sw=2.7,opacity=.85)+cloud_motif(30,28,1.3,t))
 write(n,w,h,body,[77,96,77,96],group='banner')
# Map markers: equal canvas, locked octagon+padlock, available diamond, current ring/crosshair, cleared shield+check.
for st in ['locked','available','current','cleared']:
 w=h=160;t={'locked':'disabled','available':'dark','current':'jade','cleared':'gold'}[st]
 o={'locked':[(48,16),(112,16),(144,48),(144,112),(112,144),(48,144),(16,112),(16,48)],'available':[(80,12),(143,80),(80,148),(17,80)],'current':[(80,10),(100,27),(122,26),(133,50),(150,80),(133,108),(122,133),(100,132),(80,150),(60,132),(38,133),(27,108),(10,80),(27,50),(38,26),(60,27)],'cleared':[(80,11),(139,31),(133,102),(116,125),(80,149),(44,125),(27,102),(21,31)]}[st]
 outer='M'+' L'.join(f'{x},{y}' for x,y in o)+' Z';f=defs(w,h,t,outer)+poly(o,'url(#metal)','#10161c',2)
 ins=[(80+(x-80)*.77,80+(y-80)*.77) for x,y in o];f+=poly(ins,'url(#face)',P[t]['edge'],1.7)
 c='#e2d2a7' if st!='current' else '#b4f8eb'
 if st=='locked':f+=path('M61 70 V59 A19 19 0 0 1 99 59 V70',stroke=c,sw=8)+rect(54,70,52,43,c,'#17232b',1,rx=4)+circle(80,85,5,'#15212c')+rect(77,87,6,13,'#15212c')
 elif st=='available':f+=poly([(80,43),(114,80),(80,117),(46,80)],'url(#metal)','#d9c595',1.5)+poly([(80,59),(98,80),(80,101),(62,80)],'#233940',c,2)
 elif st=='current':f+=circle(80,80,35,'none',c,5)+circle(80,80,12,c)+path('M80 36 V53 M80 107 V124 M36 80 H53 M107 80 H124',stroke=c,sw=5)
 else: f+=path('M50 81 L71 104 L112 55',stroke='#fdf0c4',sw=12)+path('M50 81 L71 104 L112 55',stroke='#e8c681',sw=4)
 write('map_marker_'+st,w,h,f,group='map_marker')
standard('map_label',256,80,'dark','label',inset(256,80),group='map')
# Card hole geometry explicitly known; alpha verifies aperture. States same placement.
for n in ['stage_normal','stage_boss','hero']:
 w,h=(224,304) if n=='hero' else (368,184)
 q=(29,28,w-28,223) if n=='hero' else (25,61,w-25,h-28)
 for st,t in [('selected','gold'),('available','jade' if n=='stage_boss' else 'dark'),('locked','disabled')]:
  # Edge markings outside image aperture distinguish state even grayscale.
  extra=''
  if st=='selected':extra=poly([(w-58,9),(w-10,9),(w-10,57),(w-34,33)],'url(#metal)',P[t]['edge'],1.2)+path(f'M{w-41} 22 l7 7 l13 -14',stroke='#fff2bd',sw=3)
  if st=='available':extra=poly([(w-25,14),(w-15,24),(w-25,34),(w-35,24)],P[t]['edge'],'#0f2027',1)
  if st=='locked':extra=path(f'M{w-42} 24 v-6 a8 8 0 0 1 16 0 v6',stroke='#b4b9b8',sw=3)+rect(w-46,24,24,18,'#798489','#161e21',1,rx=2)
  if n=='stage_boss':extra+=poly([(14,33),(27,19),(40,33),(27,47)],'#8e5044' if st!='locked' else '#596267',P[t]['edge'],1.5)+path('M27 25 V41 M20 33 H34',stroke='#e8d7b8',sw=1.8)
  standard(n+'_'+st,w,h,t,'card',holes=[q],extra=extra,group=n)
for n,t in [('common','dark'),('rare','jade'),('legendary','gold')]:
 w,h=736,336;q=(27,27,260,309)
 extra=''
 if n=='rare':extra=poly([(w-48,14),(w-16,14),(w-16,46)],'#88dfd0','#d7f5e9',1.1)
 if n=='legendary':extra=cloud_motif(w-21,55,1.05,t,True)+poly([(w-60,14),(w-16,14),(w-16,58)],'url(#metal)','#ffe1a4',1.3)+poly([(w-35,22),(w-26,31),(w-35,40),(w-44,31)],'#fff2c2','#755125',1.5)
 # preserve dark interior and clean right half even gold legendary
 body=frame(w,h,t,'card',[q],extra=path(cham(278,26,714,309,14,18),'#142329' if n!='legendary' else '#2d251d',P[t]['edge'],1.2,.94)+extra)
 write('blessing_'+n,w,h,body,holes=[q],group='blessing')
# HUD refined narrow strip, transparent outside; minimal decoration and no baked health fill.
for n,w,h in [('ally',224,88),('objective',528,72),('room',184,64),('boss',528,96),('minimap',232,160)]:
 t='red' if n=='boss' else 'jade' if n=='minimap' else 'dark'
 extra=''
 if n=='minimap':
  extra=path('M25 26 h18 M25 26 v18 M207 26 h-18 M207 26 v18 M25 134 h18 M25 134 v-18 M207 134 h-18 M207 134 v-18',stroke='#8ae2d4',sw=2,opacity=.85)
 body=frame(w,h,t,'hud',orn=False,extra=extra)
 write('hud_'+n,w,h,body,insets=inset(w,h) if n!='minimap' else None,group='hud')
for n,w,h,t in [('status',672,104,'dark'),('hint',672,56,'jade')]:
 standard('duel_'+n,w,h,t,'hud',inset(w,h),orn=False,group='duel')
def render(j):
 src,dst=j
 p=subprocess.run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst)],capture_output=True)
 if p.returncode:raise RuntimeError((src,p.stderr.decode()))
 return dst
if __name__=='__main__':
 print('vectors',len(jobs),flush=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
  for i,d in enumerate(ex.map(render,jobs)): 
   if i%10==0: print(i,d.name,flush=True)
 (root/'meta-vectors.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
