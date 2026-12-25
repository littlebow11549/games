import sys
from lib import *
W=sys.argv[-1];NAME='prop_stormguardian';reset();random.seed(5)
material('stone',[(.32,(.020,.024,.062)),(.5,(.055,.066,.15)),(.72,(.14,.155,.28))],edge=(.38,.42,.64),top=(.19,.22,.42),rough=.6,bevel=.022,grain=.16,relief=('cloud.png','X',-1.4,1.4,'Z',0,1.2,'Y',.6,(.010,.010,.03),.95,None,None))
material('scale',[(.3,(.05,.12,.27)),(.5,(.09,.21,.42)),(.72,(.17,.34,.58))],edge=(.50,.78,.95),top=(.24,.44,.72),rough=.36,metal=.1,bevel=.012,grain=.03,uvrelief=('scales.png',2,1.55,(.012,.03,.10)),edgef=.5)
material('skin',[(.3,(.06,.14,.30)),(.5,(.10,.23,.45)),(.72,(.19,.37,.62))],edge=(.55,.82,.98),top=(.26,.47,.74),rough=.36,metal=.1,bevel=.018,grain=.06)
material('brass',**BRASS);material('violet',[(0,(0,0,0)),(1,(0,0,0))],glow=VIOLET,grain=0,rough=.15);material('amber',[(0,(0,0,0)),(1,(0,0,0))],glow=AMBER,grain=0)
material('ivory',[(.3,(.42,.33,.24)),(.7,(.72,.62,.48))],edge=(1,.94,.8),top=(.86,.78,.64),rough=.4,bevel=.01,grain=.05)
T=lambda *a:Matrix.Translation(a);oct8=T(0,0,0)@Matrix.Rotation(math.pi/8,4,'Z')
lathe([(0,0),(1.3,0),(1.3,.07),(1.24,.11),(1.0,.12),(1.0,.18),(.93,.21)],'stone',8,oct8);lathe([(.93,.18),(.95,.20),(.95,.27),(.90,.29)],'brass',8,oct8)
lathe([(.90,.27),(.80,.42),(.76,.55),(.76,.92),(.80,.98)],'stone',8,oct8);lathe([(.80,.96),(.90,1.0),(.90,1.10),(.82,1.13)],'brass',8,oct8);lathe([(.83,1.11),(.70,1.16),(0,1.18)],'stone',8,oct8)
for i in range(8):
    a=i*math.pi/4;c,s=math.cos(a),math.sin(a);box(c*.80,s*.80,.72,.07,.13,.46,'brass',0,.8,Matrix.Rotation(a,3,'Z'))
# storm pillar the dragon climbs
lathe([(.34,1.12),(.26,1.35),(.20,1.9),(.17,2.3)],'stone',8)
pts=[]
for i in range(9*2+1):
    t=i/18;a=-math.pi*.15-t*math.pi*3.35;r=.66-.24*t;pts.append((math.cos(a)*r,math.sin(a)*r,1.30+t*1.12))
e=pts[-1];pts+=[(-.10,-.05,2.86),(.0,-.34,3.02)]
sweep(curve([(.95,.42,1.15),(.80,.20,1.17)]+pts,46),lambda t:((.05+.15*min(1,t*3.2))*(1-.22*max(0,t-.8)/.2),)*2,'scale',9)
# dorsal fins
q=curve([(.95,.42,1.15),(.80,.20,1.17)]+pts,46)
for i in range(4,44,2):
    p=q[i];o=Vector((p.x,p.y,0));o=o.normalized() if o.length>.05 else Vector((0,1,0));u=(o*.75+Vector((0,0,1))).normalized();tg=(q[i+1]-q[i-1]).normalized();r=(.05+.15*min(1,i/45*3.2));b=p+u*r*.82;bm=bmesh.new();n=tg.cross(u)*.022;h=.15 if i>8 else .1
    v=[bm.verts.new(x) for x in(b-tg*.075+n,b+tg*.075+n,b+tg*.075-n,b-tg*.075-n,b+u*h-tg*.09)]
    for f in((0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)):bm.faces.new([v[k] for k in f])
    put('fin',bm,'brass')
# head, built from stacked sections along the snout (local -Y forward), tilted to face the player
H=T(0,-.36,3.04)@Matrix.Rotation(math.radians(24),4,'X')
def loft(sec,mat):
    bm=bmesh.new();prev=None
    for y,w,t,b in sec:
        ring=[(-w*.55,t),(w*.55,t),(w,t*.45+b*.55),(w*.72,b),(-w*.72,b),(-w,t*.45+b*.55)];vs=[bm.verts.new(H@Vector((x,y,z))) for x,z in ring]
        if prev:
            for k in range(6):bm.faces.new((prev[k],prev[(k+1)%6],vs[(k+1)%6],vs[k]))
        else:bm.faces.new(vs)
        prev=vs
    bm.faces.new(prev[::-1]);put('loft',bm,mat)
loft([(.22,.17,.16,-.12),(.06,.26,.24,-.10),(-.10,.27,.25,-.06),(-.22,.20,.15,-.03),(-.38,.165,.11,-.02),(-.50,.18,.14,-.03),(-.58,.12,.09,-.02)],'skin')
loft([(.06,.18,-.09,-.20),(-.16,.17,-.13,-.24),(-.36,.13,-.15,-.24),(-.50,.09,-.14,-.21)],'skin')
def hp(*a):return H@Vector(a)
for s in(-1,1):
    sweep([hp(s*.10,-.24,.17),hp(s*.20,-.13,.27),hp(s*.30,.02,.27),hp(s*.36,.14,.31)],lambda t:(.052*(1-t*.7),.045*(1-t*.6)),'brass',6)     # brow
    lathe([(0,.045),(.05,.02),(.06,-.03)],'amber',8,H@T(s*.225,-.155,.125)@Matrix.Rotation(s*1.0,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'))
    sweep(curve([hp(s*.13,.05,.22),hp(s*.24,.22,.42),hp(s*.26,.36,.62),hp(s*.40,.40,.80)],8),lambda t:(.058*(1-t*.85),)*2,'ivory',6);sweep(curve([hp(s*.25,.28,.50),hp(s*.38,.26,.58),hp(s*.44,.18,.68)],4),lambda t:(.034*(1-t*.8),)*2,'ivory',5)
    sweep(curve([hp(s*.12,-.52,.05),hp(s*.36,-.60,.10),hp(s*.52,-.40,.02),hp(s*.66,-.42,.18)],8),lambda t:(.024*(1-t*.75),)*2,'brass',5)       # whiskers
    lathe([(0,.05),(.045,.03),(.05,-.03)],'skin',6,H@T(s*.08,-.545,.14))                                                           # nostrils
    for y,z,l in((-.50,-.02,.11),(-.34,-.02,.07),(-.22,-.03,.06)):sweep([hp(s*.115,y,z),hp(s*.12,y-.01,z-l)],lambda t:(.022*(1-t*.9),)*2,'ivory',5)
    for k,(a,l) in enumerate(((.1,.42),(.55,.46),(1.05,.40),(1.6,.34))):                                                            # mane
        b=hp(s*.20,.10,.10-.08*k);d=H.to_3x3()@Vector((s*math.sin(a+.5)*.8,.75,.55-.42*k));sweep(curve([b,b+d*l*.5+Vector((0,0,.03)),b+d*l+Vector((0,0,.12))],4),lambda t:(.075*(1-t*.92),.04*(1-t*.9)),'violet' if k==1 else 'brass',5)
# foreclaw raising the thunder pearl
c=Vector((.46,-.62,2.34));sweep(curve([(.30,-.10,2.34),(.52,-.30,2.16),(c.x,c.y+.06,c.z-.2)],6),lambda t:(.10*(1-t*.45),)*2,'skin',7)
for k in range(4):
    a=k*math.pi/2+.4;o=Vector((math.cos(a),math.sin(a),0));sweep(curve([c-Vector((0,0,.2)),c+o*.21-Vector((0,0,.10)),c+o*.20+Vector((0,0,.08))],4),lambda t:(.04*(1-t*.75),)*2,'ivory',5)
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.17,matrix=T(*c));put('pearl',bm,'violet')
for k in range(3):
    a=k*2.1+.6;o=[(math.cos(a)*.74,math.sin(a)*.74,1.16)]
    for j in range(7):b=a+.2+j*.05;t=j*.62;o.append((math.cos(b)*(.74-.02*j),math.sin(b)*(.74-.02*j),1.28+math.sin(t)*.13*(1-j/9)))
    sweep([Vector(x) for x in o],lambda t:(.05*(1-t*.6),.06*(1-t*.5)),'brass',5)
ob=join(NAME,48)
if W=='look':look((1.7,-5.2,5.2),(0,0,1.95),NAME+'.png',(620,760),16,58)
elif W!='x':bake(ob,W,NAME)
