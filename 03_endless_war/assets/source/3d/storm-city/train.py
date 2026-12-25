import sys
from lib import *
HEAD='head' in sys.argv;W=sys.argv[-1];NAME='prop_stormtrain_head' if HEAD else 'prop_stormtrain_car'
reset();random.seed(3)
material('hull',[(.3,(.30,.36,.55)),(.5,(.42,.49,.70)),(.72,(.55,.63,.84))],edge=(.92,.95,1),top=(.62,.70,.92),rough=.34,metal=.15,bevel=.03,grain=.02,noise_=1.1,relief=('roof.png','X',-1.4,1.4,'Y',-5,3.6,'Z',.55,(.42,.21,.05),.9,None,None),ground=1.0)
material('dark',[(.3,(.016,.020,.05)),(.7,(.05,.06,.13))],edge=(.24,.28,.46),top=(.10,.12,.24),rough=.5,metal=.3,bevel=.015)
material('brass',**BRASS)
material('glass',None or [(0,(0,0,0)),(1,(0,0,0))],glow=[(.1,(.008,.05,.17)),(.45,(.014,.15,.36)),(.8,(.06,.38,.68))],rough=.15,bevel=.012,grain=0)
material('amber',[(0,(0,0,0)),(1,(0,0,0))],glow=AMBER,grain=0,rough=.3);material('violet',[(0,(0,0,0)),(1,(0,0,0))],glow=VIOLET,grain=0,rough=.2)
# half section: x, z, zone
SEC=[(1.02,.42),(1.24,.52),(1.33,.80),(1.35,1.22),(1.34,1.30),(1.31,1.78),(1.27,1.86),(1.12,2.12),(.90,2.27),(.62,2.34),(0,2.37)]
sec=[(x,z) for x,z in SEC]+[(-x,z) for x,z in SEC[-2::-1]]
mats=['hull','glass','brass','dark','amber']
def zone(i):
    k=min(i,len(sec)-2-i);return {0:3,3:2,4:1,5:2}.get(k,0)
# rows: y, width scale, z-squash towards sill, lift, kind
rows=[(3.40,.86,.90,0),(3.32,.985,.985,0),(3.22,1,1,0)]
wins=[2.5,1.36,.22,-.92,-2.06]
for c in wins:rows+=[(c+.45,1,1,1),(c-.45,1,1,0)]
rows+=[(-3.10,1,1,0)] if HEAD else [(-3.22,1,1,0),(-3.32,.985,.985,0),(-3.40,.86,.90,0)]
if HEAD:rows+=[(-3.35,.985,.985,2),(-3.72,.93,.93,2),(-4.08,.82,.80,2),(-4.38,.66,.62,0),(-4.60,.46,.44,0),(-4.72,.24,.30,0)]
bm=bmesh.new();prev=None;kinds=None
for y,wx,wz,k in rows:
    vs=[bm.verts.new((x*wx,y,.42+(z-.42)*wz)) for x,z in sec]
    if prev:
        for i in range(len(sec)-1):
            f=bm.faces.new((prev[i],prev[i+1],vs[i+1],vs[i]));z=zone(i)
            if z==1 and kinds==0:z=3
            if kinds==2:z=1 if 5<=min(i,len(sec)-2-i)<=8 or z==1 else z   # windscreen wraps up and over
            f.material_index=z
        bm.faces.new((prev[-1],prev[0],vs[0],vs[-1])).material_index=3
    else:bm.faces.new(vs).material_index=3
    prev=vs;kinds=k
bm.faces.new(prev[::-1]).material_index=0;put('shell',bm,mats)
F=-4.4 if HEAD else -3.2
box(0,(3.1+F*.93)/2,.27,2.0,3.1-F*.93,.36,'dark',.1)
for s in(-1,1):
    box(s*1.30,(3.3-3.2)/2,.70,.10,6.3,.07,'amber');box(s*1.345,.05,1.02,.05,6.4,.09,'brass')
    box(s*.62,0,2.40,.07,6.3,.08,'brass',0,.7)
    for y in(2.35,-2.2):
        box(s*.95,y,.30,.22,1.5,.34,'dark',.04)
        for q in(-.42,.42):lathe([(0,-.07),(.27,-.07),(.29,0),(.27,.07),(.12,.09),(0,.09)],'dark',10,Matrix.Translation((s*1.08,y+q,.29))@Matrix.Rotation(s*math.pi/2,4,'Y'))
# roof: spine, louvred units, storm collectors
box(0,.05,2.42,.74,6.0,.13,'dark',.12,.9)
for y in(2.35,-.05,-2.25):
    box(0,y,2.53,.98,1.0,.16,'brass',.14,.9)
    lathe([(.36,0),(.36,.07),(.27,.10),(.24,.05)],'brass',14,Matrix.Translation((0,y,2.60)));lathe([(.25,.03),(.17,.16),(.08,.24),(0,.26)],'violet',10,Matrix.Translation((0,y,2.60)))
    for a in range(4):
        t=a*math.pi/2+math.pi/4;box(math.cos(t)*.39,y+math.sin(t)*.39,2.66,.07,.07,.26,'brass',0,.4)
for y in(1.15,-1.15):
    box(0,y,2.50,.80,.86,.10,'hull',.08,.92)
    for q in range(5):box(0,y-.30+q*.15,2.565,.60,.055,.05,'dark',0,.8)
if HEAD:
    for s in(-1,1):
        lathe([(0,.05),(.12,.04),(.15,-.05)],'amber',8,Matrix.Translation((s*.60,-4.37,.98))@Matrix.Rotation(math.pi/2+.25,4,'X')@Matrix.Rotation(-s*.45,4,'Y'))
        pts=curve([(s*.92,-3.1,1.98),(s*.74,-3.9,1.72),(s*.40,-4.5,1.18),(s*.16,-4.78,.92)],9);sweep(pts,lambda t:(.055*(1-t*.3),.045),'brass',6)
        pts=curve([(s*1.12,-3.6,.72),(s*.86,-4.3,.62),(s*.34,-4.75,.56)],7);sweep(pts,lambda t:(.07,.06),'brass',6)
    lathe([(0,.07),(.10,.05),(.17,.05),(.19,-.05)],'brass',10,Matrix.Translation((0,-4.74,.86))@Matrix.Rotation(math.pi/2+.15,4,'X'));lathe([(0,.14),(.07,.10),(.1,.03)],'violet',8,Matrix.Translation((0,-4.74,.86))@Matrix.Rotation(math.pi/2+.15,4,'X'))
    sweep(curve([(0,-3.0,2.42),(0,-3.6,2.30),(0,-4.15,1.86),(0,-4.6,1.24)],8),lambda t:(.09*(1-t*.5),.07),'brass',6)
ob=join(NAME,42)
if W=='look':look((6.2,-11.5,7.6),(0,-.9,1.0),NAME+'.png',(760,620),14,58)
elif W!='x':bake(ob,W,NAME)
