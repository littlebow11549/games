from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage
import numpy as np, shutil,json,hashlib
r=Path(__file__).parent; out=r if r.name=='components' else r/'components';masters=r/'masters'
meta=json.loads((r/'meta-vectors.json').read_text());shared=r.parent
natives=r/'imagegen-native';natives.mkdir(exist_ok=True)
for s in ['ar079-seals-native.png','ar079-orbs-native.png','ar079-imagegen-prompts.json']:
 if not (natives/s).exists(): shutil.copy2(shared/s,natives/s)
def extract(src,cell,name,dim,idx):
 im=Image.open(natives/src).convert('RGBA').crop(cell);a=np.array(im)
 alpha=a[:,:,3];lab,num=ndimage.label(alpha>128)
 counts=np.bincount(lab.ravel());counts[0]=0; obj=lab==counts.argmax()
 # Keep source RGB and authentic partial edge alpha; remove background haze disconnected from main component.
 distance=ndimage.distance_transform_edt(~obj)
 rem=(distance>3.5)|(alpha<3)
 a[rem,3]=0;a[a[:,:,3]==0,:3]=0
 im=Image.fromarray(a,'RGBA');bbox=im.getbbox(); cropped=im.crop(bbox)
 size=dim-16
 # Orbs have effectively circular common bounds; exact aligned target rectangle and center.
 if name.startswith('orb_'):
  crop=cropped.resize((size,size),Image.Resampling.LANCZOS)
 else:
  w,h=cropped.size; scale=size/max(w,h); crop=cropped.resize((round(w*scale),round(h*scale)),Image.Resampling.LANCZOS)
 res=Image.new('RGBA',(dim,dim));res.alpha_composite(crop,((dim-crop.width)//2,(dim-crop.height)//2))
 f='ew_gui_'+name+'.png';res.save(out/f)
 meta[f]={'dimensions':[dim,dim],'nine_slice_px':None,'hole_rects_px':[],'group':'orb' if name.startswith('orb_') else 'seal',
  'generator':'GPT ImageGen, original alpha component extraction / PNG export','native':src,'native_cell':list(cell),'native_object_bbox':list(bbox),'state_center':[dim/2,dim/2]}
for i,n in enumerate(['mission','pause','blessing','victory','defeat']):
 x=i%3*512;y=i//3*512;extract('ar079-seals-native.png',(x,y,x+512,y+512),'seal_'+n,320,i)
for i,n in enumerate(['normal','hit','miss']):
 x=i*724;extract('ar079-orbs-native.png',(x,0,x+724,724),'orb_'+n,168,i)
# QA exact delivery list, no extra components. Verify RGBA, per-state anchors, 8 px safety + hole sample.
assert len(meta)==len(list(out.glob('*.png')))==59
for fn,e in meta.items():
 im=Image.open(out/fn); a=np.array(im.convert('RGBA'))[:,:,3];w,h=im.size
 assert im.mode=='RGBA' and [w,h]==e['dimensions'],(fn,im.mode,im.size)
 assert a[:8,:].max()==0 and a[-8:,:].max()==0 and a[:,:8].max()==0 and a[:,-8:].max()==0,(fn,im.getbbox())
 assert a.max()>200 and a.min()==0,(fn,'alpha')
 e.update({'alpha_bbox':list(im.getbbox()),'rgba':True,'transparent_margin_px':[im.getbbox()[0],im.getbbox()[1],w-im.getbbox()[2],h-im.getbbox()[3]],
  'opaque_px':int((a>=250).sum()),'fully_transparent_px':int((a==0).sum()),'sha256':hashlib.sha256((out/fn).read_bytes()).hexdigest()})
 for q in e['hole_rects_px']:
  x,y,X,Y=q;hole=a[y+12:Y-12,x+12:X-12];assert np.max(hole)==0,(fn,'hole',hole.max())
 if e['nine_slice_px']:
  t,rr,b,l=e['nine_slice_px'];assert t+b<h and l+rr<w,(fn,e['nine_slice_px'])
# All vector state groups retain exact bounds; marker state outlines differ intentionally.
for g in ['button_primary','button_secondary','button_tool','option','toggle','stage_normal','stage_boss','hero']:
 es=[e for e in meta.values() if e['group']==g]; assert len({tuple(e['alpha_bbox']) for e in es})==1,(g,[e['alpha_bbox'] for e in es])
qa={'request':'AR-079 / AR-110 §2.1','count':59,'vector_masters':51,'imagegen_raster_assets':8,'margin_8px_pass':59,'holes_pass':sum(len(e['hole_rects_px']) for e in meta.values()),'aligned_vector_state_groups':8,'manual_visual': 'overview and 24px icon board inspected','runtime':'not integrated; Claude preview and actual mobile QA pending','files':meta}
((r.parent if r.name=='components' else r)/'AR079_components_qa.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2))
# Review board, proportional component thumbnails arranged in semantic rows. Text belongs board only.
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda sz:ImageFont.truetype(font,sz);B=lambda sz:ImageFont.truetype(bold,sz)
W=1920; margin=52; H=2400
rows=[
 ('01 COMMAND BUTTONS / primary & secondary', ['button_primary_normal','button_primary_pressed','button_primary_disabled','button_secondary_normal','button_secondary_pressed','button_secondary_disabled'],200),
 ('02 TOOL / OPTIONS / TOGGLES / SLIDER',['button_tool_normal','button_tool_pressed','button_tool_disabled','option_selected','option_normal','option_disabled','toggle_on','toggle_off','slider_track','slider_knob'],135),
 ('03 TOOL ICONS / 192 px masters + 24px reading size',['icon_back','icon_settings','icon_music','icon_replay','icon_pause','icon_close'],138),
 ('04 WINDOW / DEFEAT / DIALOGUE',['panel_window','panel_defeat','panel_dialogue'],300),
 ('05 MEDALLIONS / FIVE DISTINCT PURPOSES',['seal_mission','seal_pause','seal_blessing','seal_victory','seal_defeat'],230),
 ('06 RESULT BANNERS / NO BAKED SEAL',['banner_victory','banner_defeat'],220),
 ('07 MAP / 4 MARKER SHAPES / LABEL',['map_marker_locked','map_marker_available','map_marker_current','map_marker_cleared','map_label'],136),
 ('08 STAGE / NORMAL, BOSS / IMAGE APERTURE',['stage_normal_selected','stage_normal_available','stage_normal_locked','stage_boss_selected','stage_boss_available','stage_boss_locked'],145),
 ('09 HERO FRAME / PORTRAIT APERTURE',['hero_selected','hero_available','hero_locked'],240),
 ('10 BLESSINGS / COMMON, RARE, LEGENDARY',['blessing_common','blessing_rare','blessing_legendary'],215),
 ('11 COMBAT HUD / SLIM / DUEL',['hud_ally','hud_objective','hud_room','hud_boss','hud_minimap','duel_status','duel_hint'],150),
 ('12 JADE ORB / NORMAL, HIT, MISS',['orb_normal','orb_hit','orb_miss'],146),
]
H=206+sum(h+61 for _,_,h in rows)
board=Image.new('RGB',(W,H),'#101a24');d=ImageDraw.Draw(board)
d.rectangle((0,0,W,146),fill='#0a111a');d.text((margin,27),'ENDLESS WAR   /   AR-079',font=B(55),fill='#F0D9A1');d.text((margin,100),'V1 bronze x ice-jade  |  59 transparent production candidates  |  2x master scale',font=F(23),fill='#8DE7D9')
y=165
for title,files,height in rows:
 d.text((margin,y),title,font=B(23),fill='#d8b57c');y+=41
 tilew=(W-2*margin)//len(files)
 for i,name in enumerate(files):
  fn='ew_gui_'+name+'.png';im=Image.open(out/fn).convert('RGBA');e=meta[fn];x=margin+i*tilew
  panel=(x+3,y,x+tilew-6,y+height-1)
  d.rounded_rectangle(panel,radius=5,fill='#142330',outline='#27404a',width=1)
  aw=tilew-18; ah=height-33
  # Show clear apertures against subtle blue gray backdrop, not white.
  im.thumbnail((aw,ah),Image.Resampling.LANCZOS);xp=x+(tilew-im.width)//2;yp=y+6+(ah-im.height)//2
  board.paste(im,(xp,yp),im)
  text=name.replace('_',' ');words=text.split(); label=F(15 if tilew<220 else 17)
  d.text((x+10,y+height-25),text,font=label,fill='#dfebe9')
  if name.startswith('icon_'):
   tiny=Image.open(out/fn).convert('RGBA').resize((24,24),Image.Resampling.LANCZOS);board.paste(tiny,(x+tilew-31,y+6),tiny)
 # fine group row line
 y+=height+20
board.save((r.parent if r.name=='components' else r)/'AR079_components_board_v1.png')
# 390 width visual card/hud test composed harmlessly from independent assets, labels use multilingual sample.
sample=Image.new('RGB',(390,730),'#162737');bd=ImageDraw.Draw(sample)
def place(name,x,y,w=None,h=None):
 im=Image.open(out/('ew_gui_'+name+'.png')).convert('RGBA')
 if w and h:im=im.resize((w,h),Image.Resampling.LANCZOS)
 else:im.thumbnail((w or 390,h or 730),Image.Resampling.LANCZOS)
 sample.paste(im,(x,y),im)
place('hud_objective',7,7,260,36);place('hud_minimap',267,7,116,80);place('hud_boss',7,51,260,44)
bd.text((25,16),'MISSION / Reach the core',font=F(13),fill='#e2edf2');bd.text((25,62),'BOSS / Guardian',font=F(13),fill='#efd9bc')
place('panel_window',4,109,382,382);place('seal_mission',136,115,118,118)
bd.text((30,211),'DEPLOY PARTY',font=B(16),fill='#eed6a5')
for i,n in enumerate(['hero_selected','hero_available','hero_locked']):place(n,16+i*122,237,108,146)
place('button_primary_normal',11,403,368,66);bd.text((135,423),'START MISSION',font=B(14),fill='#211910')
for i,n in enumerate(['stage_normal_selected','stage_boss_available']): place(n,10+185*i,498,178,89)
for i,n in enumerate(['orb_normal','orb_hit','orb_miss']):place(n,36+110*i,610,84,84)
sample.save((r.parent if r.name=='components' else r)/'AR079_390px_readability.png')
print('QA',qa['count'],'holes',qa['holes_pass'],'vectors',qa['vector_masters'],'alpha bounds',set(e['rgba'] for e in meta.values()),'board',board.size,flush=True)
