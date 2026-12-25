exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/kit.py').read())
# Walkway kit: cloister bay, garden wall, pillar, lockers, notice board, bell frame, lamp, bench, planter, alarm clock, paper stack.
AO_D[0]=.8
def blob(c,r,mat='leaf',sub=1,sq=.85):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    for v in bm.verts:v.co*=1+noise.noise(v.co*5+Vector(c))*.35
    bm.transform(Matrix.Translation(c)@Matrix.Diagonal((1,1,sq,1)));return obj('blob',bm,mat)
def cloister():
    # one 3.8 m bay running along y; columns stand on its near end
    B=1.9;X=3.0
    for s in(-1,1):
        for y in(-B,):
            box((s*X,y,.35),(.86,.86,.7),'stone',bevel=.06);lathe((s*X,y,.7),[(.40,0),(.40,.1),(.32,.2),(.27,.3),(.25,1.9),(.29,2.0),(.29,2.08),(.42,2.3),(.42,2.42)],'trim',10)
            box((s*X,y,3.28),(.72,.72,.34),'trim',bevel=.05)
        n=len(parts);plate([(-B,2.95),(-B,4.35),(B,4.35),(B,2.95)],[],0,.5,'plaster')if False else None
        # arch spandrel between columns
        r=1.56;pts=[(-B,3.2)]+[(-math.cos(math.pi*i/10)*r,3.2+math.sin(math.pi*i/10)*.95) for i in range(11)]+[(B,3.2),(B,4.55),(-B,4.55)]
        plate(pts,[],s*-X,.46,'plaster',M4=Matrix.Rotation(math.pi/2,4,'Z'))
        for i in range(9):
            a=math.pi*(i+.5)/9;box((s*(X+.0),-math.cos(a)*(r+.02),3.2+math.sin(a)*.98),(.58,.48,.2),'trim',rot=('X',-(math.pi/2-a)*-1),bevel=.03)
        box((s*X,0,4.55),(.72,3.8,.2),'trim',bevel=.05)
        poly([(s*3.65,-B,4.35),(s*3.65,B,4.35),(0,B,6.05),(0,-B,6.05)],[(0,1,2,3) if s>0 else (3,2,1,0)],'roof')
        poly([(s*3.6,-B,4.30),(s*3.6,B,4.30),(0,B,5.98),(0,-B,5.98)],[(3,2,1,0) if s>0 else (0,1,2,3)],'wood')
        box((s*3.68,0,4.33),(.14,3.8,.2),'wood')
        box((s*1.75,-B+.12,5.05),(3.9,.2,.26),'wood',rot=('Y',s*math.atan2(1.7,3.65)),bevel=.02)
        box((s*1.75,0,5.05),(3.9,.16,.2),'wood',rot=('Y',s*math.atan2(1.7,3.65)))
    box((0,-B+.12,4.42),(6.2,.24,.3),'wood',bevel=.03);box((0,0,5.98),(.2,3.8,.24),'wood');box((0,0,6.1),(.42,3.8,.24),'trim',bevel=.08)
    box((0,-B+.12,4.0),(.05,.05,.6),'iron');box((0,-B+.12,3.5),(.36,.36,.5),'glow',taper=1.15);box((0,-B+.12,3.8),(.56,.56,.12),'iron',taper=.5);box((0,-B+.12,3.22),(.4,.4,.07),'iron')
def cloister_end():
    # gable that closes either end of the cloister
    p=[(-3.65,4.35),(3.65,4.35),(0,6.05)];plate([(-3.35,4.3),(3.35,4.3),(0,5.9)],[],0,.4,'plaster')
    for s in(-1,1):box((s*1.85,-.05,5.28),(4.15,.62,.3),'trim',rot=('Y',s*math.atan2(1.7,3.65)),bevel=.06);box((s*3.0,0,.35),(.95,.95,.7),'stone',bevel=.06);box((s*3.0,0,2.35),(.66,.66,3.4),'trim',bevel=.06);box((s*3.0,0,4.15),(.9,.9,.3),'trim',bevel=.07)
    r=2.5;pts=[(-3,3.7)]+[(-math.cos(math.pi*i/12)*r,3.45+math.sin(math.pi*i/12)*.75) for i in range(13)]+[(3,3.7),(3,4.4),(-3,4.4)];plate(pts,[],0,.42,'trim')
    lathe((0,0,0),[(.46,-.05),(.46,.1),(.36,.16),(.36,.06)],'red',18).data.transform(Matrix.Translation((0,-.26,5.05))@Matrix.Rotation(math.pi/2,4,'X'));lathe((0,0,0),[(.37,.08),(0,.08)],'face',18).data.transform(Matrix.Translation((0,-.26,5.05))@Matrix.Rotation(math.pi/2,4,'X'))
    box((0,-.36,5.13),(.05,.03,.24),'dark');box((.08,-.36,5.0),(.05,.03,.2),'dark',rot=('Y',2.2))
def wall():
    box((0,0,.2),(4,.62,.4),'stone',bevel=.04);box((0,0,.85),(4,.42,1.0),'plaster');box((0,0,1.4),(4,.6,.16),'trim',bevel=.04)
    for s in(-1,1):poly([(-2,s*.46,1.47),(2,s*.46,1.47),(2,0,1.80),(-2,0,1.80)],[(0,1,2,3) if s<0 else (3,2,1,0)],'roof')
    box((0,0,1.83),(4,.2,.14),'trim',bevel=.04)
def pillar():
    box((0,0,.3),(.95,.95,.6),'stone',bevel=.05);box((0,0,1.25),(.7,.7,1.5),'plaster',bevel=.05);box((0,0,2.05),(1.0,1.0,.2),'trim',bevel=.06);lathe((0,0,2.12),[(.42,0),(.42,.1),(.22,.22),(.36,.5),(.24,.8),(0,.92)],'trim',10)
def gatepost():
    box((0,0,.45),(1.5,1.5,.9),'stone',bevel=.07);box((0,0,2.3),(1.15,1.15,2.8),'plaster',bevel=.06)
    for s in(-1,1):box((s*.5,-.5,2.3),(.3,.3,2.8),'stone',bevel=.03)
    box((0,0,3.8),(1.6,1.6,.3),'trim',bevel=.09);box((0,0,4.35),(.55,.55,.7),'glow',taper=1.15);box((0,0,4.0),(.8,.8,.12),'iron');box((0,0,4.8),(.95,.95,.3),'iron',taper=.35);lathe((0,0,4.9),[(.1,0),(.13,.15),(0,.4)],'brass',6)
def lockers():
    box((0,0,.06),(2.0,.55,.12),'dark')
    for i in range(4):
        x=-.75+i*.5;box((x,0,1.0),(.485,.55,1.78),'sage',bevel=.025);box((x,-.29,1.0),(.42,.04,1.68),'sage',bevel=.02)
        for z in(1.52,1.6,1.68):box((x,-.32,z),(.26,.02,.03),'dark')
        box((x+.15,-.33,1.02),(.045,.05,.18),'brass')
    box((0,0,1.93),(2.06,.6,.1),'sage',bevel=.03)
    for x,z,r,m in((-.78,1.2,.12,'paper'),(-.68,.72,-.2,'paper'),(-.22,1.28,-.1,'red'),(.30,.95,.16,'paper'),(.72,1.25,-.14,'paper'),(.80,.62,.1,'red'),(.24,.5,-.08,'paper')):box((x,-.335,z),(.24,.012,.28),m,rot=('Y',r))
    for k,(x,h) in enumerate(((-.6,.12),(-.6,.22),(.55,.1))):box((x,0,1.98+h-.06),(.5,.36,.1),['red','purple','sage'][k],rot=('Z',.2*k))
def board():
    for s in(-1,1):box((s*1.75,0,1.35),(.22,.22,2.7),'wood',bevel=.03);box((s*1.75,0,.15),(.4,.4,.3),'stone',bevel=.04)
    box((0,0,1.55),(3.4,.14,1.6),'wood');box((0,-.09,1.55),(3.2,.06,1.4),'sage')
    for s in(-1,1):poly([(-2.2,s*.62,2.62),(2.2,s*.62,2.62),(2.2,0,3.05),(-2.2,0,3.05)],[(0,1,2,3) if s<0 else (3,2,1,0)],'roof')
    box((0,0,3.08),(4.5,.2,.16),'trim',bevel=.04);box((0,0,2.62),(4.2,.3,.14),'wood')
    random.seed(5)
    for i in range(13):box((random.uniform(-1.4,1.4),-.13-i*.004,random.uniform(1.05,2.05)),(random.choice((.34,.42,.28)),.01,random.choice((.44,.34))),random.choice(('paper','paper','paper','red','purple')),rot=('Y',random.uniform(-.2,.2)))
def bell():
    for s in(-1,1):box((s*.62,0,1.25),(.2,.24,2.5),'wood',rot=('Y',-s*.07),bevel=.03);box((s*.70,0,.16),(.46,.6,.32),'stone',bevel=.05)
    box((0,0,2.5),(1.9,.28,.24),'wood',bevel=.04)
    for s in(-1,1):poly([(-1.15,s*.55,2.62),(1.15,s*.55,2.62),(1.15,0,3.0),(-1.15,0,3.0)],[(0,1,2,3) if s<0 else (3,2,1,0)],'roof')
    box((0,0,3.02),(2.4,.18,.14),'trim',bevel=.03);lathe((0,0,1.42),[(.42,0),(.40,.08),(.31,.3),(.27,.62),(.16,.8),(0,.86)],'brass',14);box((0,0,2.32),(.08,.08,.2),'iron');lathe((0,0,1.32),[(0,0),(.08,.05),(.08,.14),(0,.18)],'iron',8)
def lamp():
    lathe((0,0,0),[(.34,0),(.34,.12),(.22,.2),(.16,.5),(.075,.62),(.065,2.6),(.11,2.66),(.11,2.74),(.05,2.8),(.05,2.95)],'iron',8);box((0,0,3.25),(.34,.34,.55),'glow',taper=1.3);box((0,0,2.96),(.4,.4,.07),'iron');box((0,0,3.62),(.62,.62,.2),'iron',taper=.35);lathe((0,0,3.7),[(.06,0),(.09,.1),(0,.24)],'brass',6)
    for sx in(-1,1):
        for sy in(-1,1):box((sx*.2,sy*.2,3.25),(.03,.03,.55),'iron')
def bench():
    for s in(-1,1):box((s*.8,0,.24),(.22,.5,.48),'stone',bevel=.04)
    for i in range(3):box((0,-.19+i*.19,.53),(2.1,.16,.09),'wood',bevel=.02)
def planter():
    box((0,0,.32),(1.5,.8,.64),'stone',bevel=.05);box((0,0,.64),(1.66,.94,.14),'trim',bevel=.05);box((0,0,.69),(1.4,.7,.06),'soil')
    random.seed(3)
    for i in range(9):blob((random.uniform(-.55,.55),random.uniform(-.2,.2),.85+random.uniform(0,.22)),.27)
def alarm():
    n=len(parts)
    lathe((0,0,0),[(.98,-.32),(1.06,-.2),(1.08,.2),(.98,.36),(.86,.36),(.84,.24)],'red',24);lathe((0,0,0),[(.86,.25),(0,.25)],'face',24);lathe((0,0,0),[(0,-.42),(.7,-.4),(.98,-.32)],'red',24)
    for i in range(12):a=i*math.pi/6;L=.2 if i%3==0 else .11;box((math.sin(a)*(.76-L/2),-math.cos(a)*(.76-L/2),.27),(.075 if i%3==0 else .045,L,.03),'dark',rot=('Z',a))
    box((-.13,-.2,.30),(.07,.5,.03),'dark',rot=('Z',.6));box((.02,.27,.31),(.05,.62,.03),'dark',rot=('Z',-.05));lathe((0,0,.27),[(.08,0),(.08,.07),(0,.09)],'red',10)
    xform(since(n),Matrix.Translation((0,0,1.32))@Matrix.Rotation(math.pi/2,4,'X'))
    for s in(-1,1):
        m=len(parts);lathe((0,0,0),[(.46,0),(.42,.18),(.26,.33),(0,.38)],'brass',14);xform(since(m),Matrix.Translation((s*.62,0,2.14))@Matrix.Rotation(s*.6,4,'Y'));box((s*.62,-.02,.28),(.16,.2,.62),'brass',rot=('Y',-s*.5),bevel=.03)
    box((0,0,2.62),(.08,.08,.5),'brass');box((0,0,2.86),(.34,.16,.16),'brass',bevel=.04)
def papers():
    random.seed(9);z=0
    for i in range(9):
        h=random.uniform(.07,.16);box((random.uniform(-.06,.06),random.uniform(-.05,.05),z+h/2),(.95,.72,h),random.choice(('paper','paper','paper','purple','red')),rot=('Z',random.uniform(-.22,.22)));z+=h
    box((.05,0,z+.05),(1.05,.09,.09),'brass',rot=('Z',.6));box((-.52,-.35,z+.05),(.14,.09,.09),'red',rot=('Z',.6))
G=[('cloister',cloister),('cloister_end',cloister_end),('wall',wall),('pillar',pillar),('gatepost',gatepost),('lockers',lockers),('board',board),('bell',bell),('lamp',lamp),('bench',bench),('planter',planter),('alarm',alarm),('papers',papers)]
for i,(n,f) in enumerate(G):group(n,((i%5)*11.0,(i//5)*11.0,0),f)
if os.environ.get('LOOK'):finish('campus_kit');look('look_kit.png',(20,-26,17),(21,8,1),res=(1300,800),lens=32)
else:finish('campus_kit',1536,cull=lambda n,c:n.z<-.98 and (c.z%50)<.02,separate=True)
