from pathlib import Path
import math,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=Path(__file__).parent; S=256; SS=3; W=S*SS
TAU=2*math.pi
yy,xx=np.mgrid[:W,:W].astype(np.float32); x=(xx+.5)/SS;y=(yy+.5)/SS
def gauss(cx,cy,sx,sy):
    return np.exp(-.5*((x-cx)/sx)**2-.5*((y-cy)/sy)**2)
def smoothstep(a,b,t):
    v=np.clip((t-a)/(b-a),0,1); return v*v*(3-2*v)
def stroke_field(points,width):
    d=np.full((W,W),1e6,dtype=np.float32)
    for (ax,ay),(bx,by) in zip(points,points[1:]):
        vx=bx-ax;vy=by-ay;u=np.clip(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy),0,1)
        d=np.minimum(d,(x-(ax+u*vx))**2+(y-(ay+u*vy))**2)
    return np.exp(-.5*d/(width*width))
def star(layer, cx,cy,r,rot,op):
    # Warm faceted five-point star. No horizontal/vertical spike, no white light.
    glow=gauss(cx,cy,r*.68,r*.68)
    layer((255,166,33),glow*.24*op)
    pts=[]
    for k in range(10):
        a=rot-math.pi/2+k*math.pi/5
        rr=r if k%2==0 else r*.46
        pts.append(((cx+rr*math.cos(a))*SS,(cy+rr*math.sin(a))*SS))
    center=((cx+.18*r)*SS,(cy-.10*r)*SS)
    im=Image.new('RGBA',(W,W),(0,0,0,0));dr=ImageDraw.Draw(im)
    dr.polygon(pts,fill=(226,137,24,round(240*op)))
    # angular gemstone planes one color per edge, no white. Rim adds very fine gold outline.
    colors=[(255,234,143),(255,200,68),(209,114,15),(246,179,42),(255,225,113),
            (223,129,15),(254,194,55),(255,237,159),(248,181,50),(255,216,88)]
    for k,col in enumerate(colors):
        dr.polygon([center,pts[k],pts[(k+1)%10]],fill=(*col,round(245*op)))
    dr.line(pts+[pts[0]],fill=(255,216,91,round(240*op)),width=max(1,SS),joint='curve')
    ar=np.array(im).astype(np.float32)/255.
    layer(ar[:,:,:3]*255,ar[:,:,3])
def frame(t):
    phase=TAU*t
    # smoothly periodic breathing: steady identifying ground source with warm gold rise, never flashing to white.
    pulse=.84+.16*math.sin(phase-math.pi/5)
    rgb=np.zeros((W,W,3),np.float32); alpha=np.zeros((W,W),np.float32)
    def layer(col,aa):
        nonlocal rgb,alpha
        aa=np.clip(aa,0,1).astype(np.float32)
        c=np.array(col,np.float32)/255
        rgb=rgb*(1-aa[:,:,None])+c*aa[:,:,None]
        alpha=alpha*(1-aa)+aa
    # Contact glow spreads just at the ground, no opaque floor stamp. Amber outer/ochre interface.
    base=gauss(128,174,40+3*math.sin(phase),13+1.5*math.sin(phase))
    layer((241,119,22),base*.36*pulse)
    rim=gauss(128,174,29,5.8)
    layer((249,160,34),rim*.53*pulse)
    contact=gauss(128,173.8,21+2*math.sin(phase),2.6)
    layer((255,210,82),contact*.82*pulse)
    # A handful of organic seams inside ground source: not hard dirt, not a circle or cross.
    for pts,gain in [
        ([(87,177),(101,174),(113,174.6),(126,170.9),(138,172.7),(151,170.9),(162,175),(174,175.8)],.78),
        ([(100,177),(111,178.5),(117,177.6),(124,181)],.46),
        ([(132,171.8),(139,167.5),(148,166.7),(151,164.5)],.30),
        ([(148,172),(154,177.8),(165,180)],.39)]:
        soft=stroke_field(pts,2.9);layer((255,145,25),soft*.28*gain*pulse)
        crisp=stroke_field(pts,.86);layer((255,218,100),crisp*gain*pulse)
    # Upward haze. Three curved disjoint lobes deliberately narrower above the slit.
    # Motion loops via trigonometric paths, not an animated full-screen flash.
    cap=smoothstep(189,174,y)*smoothstep(44,78,y)
    # Warm internal column fades toward its tall narrow tip, irregular width and curvature.
    v=np.clip((174-y)/130.,0,1)
    cx=128+8*np.sin(v*2.6+phase)*v+5*v*v
    width=11*(1-.67*v)+2.2*np.sin(v*7+phase)**2
    plume=np.exp(-.5*((x-cx)/width)**2-.5*((y-149)/(27+3*math.sin(phase)))**2)*cap
    layer((242,135,26),plume*.23*pulse)
    # two hand-shaped thinner light ribbons, taper away upward; no pillar outline.
    for j,(sg,off) in enumerate([(-1,0),(1,1.7)]):
        c2=128+sg*(5+18*v)+9*np.sin(v*3.1+phase+off)*v
        width2=4.9*(1-.72*v)+1.1
        shape=np.exp(-.5*((x-c2)/width2)**2-.5*((y-(145+5*j))/(22-2*j))**2)*cap
        layer((255,177,51),shape*(.31+.06*math.sin(phase+off))*pulse)
    core=gauss(128,164,7.5,14.5)*smoothstep(182,173,y)
    layer((255,211,93),core*.34*pulse)
    # Three small gold stars with staggered continuous bob and soft breathing; no pop or extra glitter.
    # The position is a closed elliptical trajectory, fades on return without teleporting.
    stars=[
       (128,94,16.5,0.1,0.0),
       (91,125,12.0,-.16,TAU/3),
       (166,114,10.7,.24,2*TAU/3)]
    for sx,sy,r,rotation,offset in stars:
        q=phase+offset
        cx=sx+(5 if sx==128 else 4)*math.sin(q)
        cy=sy-9*math.sin(q-.45)-2*math.cos(2*q)
        op=.72+.28*math.sin(q+.6)
        # ensure each is always a legible small star at the actual 40-48px sprite scale.
        star(layer,cx,cy,r*(.93+.07*math.cos(q)),rotation+.13*math.sin(q),op)
    # Straight alpha storage: clean RGB under zero alpha, preserve soft silhouette.
    straight=np.divide(rgb,np.maximum(alpha[:,:,None],1.e-8))
    # Suppress extremely faint tails, making sampling margins completely transparent.
    alpha=np.clip(alpha,0,1)
    rgba=np.concatenate([np.clip(straight,0,1),(alpha[:,:,None])],2)
    rgba=(rgba*255.+.5).astype('uint8')
    rgba[rgba[:,:,3]<2]=0
    out=Image.fromarray(rgba,'RGBA').resize((S,S),Image.Resampling.LANCZOS)
    ar=np.array(out);ar[ar[:,:,3]<2]=0
    return Image.fromarray(ar,'RGBA')
frames=[frame(k/12) for k in range(12)]
atlas=Image.new('RGBA',(1024,768),(0,0,0,0))
for k,im in enumerate(frames):
    atlas.paste(im,((k%4)*S,(k//4)*S))
atlas.save(D/'porters_surprise_dig_glint.png',optimize=True)
# actual frame 12 equals frame 0, not duplicated on the sheet.
endpoint=frame(1.0)
assert np.array_equal(np.array(endpoint),np.array(frames[0]))
# prove extraction matches individual frames, no overlap or cell bleed.
actual=Image.open(D/'porters_surprise_dig_glint.png').convert('RGBA')
def diff(a,b):
    a=np.array(a).astype(float)/255;b=np.array(b).astype(float)/255
    a[:,:,:3]*=a[:,:,3,None];b[:,:,:3]*=b[:,:,3,None]
    return float(np.abs(a-b).mean()),float(np.abs(a-b).max())
data=[]
for k,im in enumerate(frames):
    ar=np.array(im);a=ar[:,:,3];bbox=Image.fromarray(a).getbbox()
    assert np.array_equal(ar,np.array(actual.crop(((k%4)*S,(k//4)*S,(k%4+1)*S,(k//4+1)*S))))
    data.append({'frame':k+1,'sha256_rgba':hashlib.sha256(ar.tobytes()).hexdigest(),
        'alpha_bbox':bbox,'alpha0_pct':float((a==0).mean()*100),
        'alpha_max':int(a.max()),'edge_alpha_max':int(max(a[0].max(),a[-1].max(),a[:,0].max(),a[:,-1].max())),
        'whiteish_rgb_pixels_alpha64':int(np.count_nonzero((ar[:,:,0]>=245)&(ar[:,:,1]>=245)&(ar[:,:,2]>=245)&(a>=64))),
        'adjacent_premul_mean_abs_0_1':diff(im,frames[(k+1)%12])[0]})
stats={'atlas_size':list(actual.size),'mode':actual.mode,'frames':12,'cell_size':[256,256],
       'columns':4,'rows':3,'order':'row-major L-R T-B','anchor_top_left_px':[128,174],
       'suggested_duration_ms':1200,'actual_size_qa_sprite_px':56,
       'distinct_sha256':len({a['sha256_rgba'] for a in data}),
       'periodic_endpoint_equals_first':bool(np.array_equal(np.array(endpoint),np.array(frames[0]))),
       'seam_mean_abs_0_1':data[-1]['adjacent_premul_mean_abs_0_1'],
       'mean_adjacent_transition':float(np.mean([f['adjacent_premul_mean_abs_0_1'] for f in data])),
       'atlas_sha256':hashlib.sha256((D/'porters_surprise_dig_glint.png').read_bytes()).hexdigest(),
       'per_frame':data}
(D/'metrics.json').write_text(json.dumps(stats,indent=2))
# Preview contact sheet against stage tone; source atlas untouched, no checker baked.
board=Image.new('RGBA',(1024,768),(26,31,45,255));board.alpha_composite(atlas);board.convert('RGB').save(D/'contact_sheet.jpg',quality=95)
# Neutral + actual Garden screenshot (AR087 reference; static composite mock, NOT game integration).
reference=D/'refs'/'03.webp'
if not reference.exists():
    for ancestor in D.parents:
        candidate=ancestor/'docs/art-requests/gui-2026/refs/porters-surprise/03.webp'
        if candidate.exists():reference=candidate;break
if reference.exists():
    ref=Image.open(reference).convert('RGBA').resize((390,844),Image.Resampling.LANCZOS)
else:
    ref=Image.new('RGBA',(390,844),(25,31,45,255))
# centered actual marker near floor tiles to right of rosette; no change to game.
anchor=(274,480)
mock_frames=[]
for im in frames:
    small=im.resize((56,56),Image.Resampling.LANCZOS)
    # align annotated ground coordinate to texture anchor
    off=(round(anchor[0]-128*56/256),round(anchor[1]-174*56/256))
    mock=ref.copy();mock.alpha_composite(small,off)
    mock_frames.append(mock.convert('RGB'))
mock_frames[3].save(D/'garden_mock_390.png')
# Loop preview front actual 56px sprite at right, larger hero debug view left. Enlarge only for motion scrutiny.
# keep the actual game screenshot as separate QA image; GIF motion board contains scene crop plus enlarged source.
qa=[]
for k,im in enumerate(frames):
    panel=Image.new('RGBA',(656,336),(25,31,45,255))
    panel.alpha_composite(im,(22,20))
    tile=mock_frames[k].crop((150,360,390,600)).resize((240,240),Image.Resampling.LANCZOS)
    panel.paste(tile,(392,20))
    dr=ImageDraw.Draw(panel);dr.text((22,291),'Native 256 px / warm gold only',fill=(232,232,231))
    dr.text((392,278),'56 px stage mock / 390 px reference',fill=(232,232,231))
    dr.text((392,295),'Not live integration',fill=(168,173,185))
    qa.append(panel.convert('RGB'))
qa[0].save(D/'porters_surprise_dig_glint_preview.gif',save_all=True,append_images=qa[1:],duration=100,loop=0,disposal=2,optimize=True)
for k,im in enumerate(qa):
    out=D/'video_frames';out.mkdir(exist_ok=True);im.save(out/f'{k:02d}.png')
print(json.dumps({k:v for k,v in stats.items() if k!='per_frame'},indent=2))
