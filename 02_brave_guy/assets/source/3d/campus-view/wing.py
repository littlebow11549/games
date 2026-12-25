exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/kit.py').read())
# School wing, 16 x 6 m, two floors: arcade below, shuttered windows above, tiled gable roof. Front = -y.
D=6;N=5;P=16/N
cx=[-8+P*(i+.5) for i in range(N)]
box((0,0,.3),(16.5,D+.5,.6),'stone',bevel=.06)
plate([(-8,.5),(-8,7.2),(8,7.2),(8,.5)],[arc(x,2.55,2.2,.62,10) for x in cx],-D/2+.25,.5,'plaster')
box((0,.35,3.9),(16,D-.7,6.6),'dark') if False else None
# recessed back wall of the arcade with doors and lit windows
poly([(-8,-1.2,.55),(8,-1.2,.55),(8,-1.2,3.9),(-8,-1.2,3.9)],[(0,1,2,3)],'plaster');poly([(-8,-2.9,.61),(8,-2.9,.61),(8,-1.2,.61),(-8,-1.2,.61)],[(0,1,2,3)],'stone')
poly([(-8,-2.9,3.85),(8,-2.9,3.85),(8,-1.2,3.85),(-8,-1.2,3.85)],[(3,2,1,0)],'wood')
for i,x in enumerate(cx):
    if i==2:
        plate(arc(x,2.2,1.7,.6,8),[],-1.28,.12,'wood');
        for s in(-1,1):box((x+s*.4,-1.36,1.95),(.5,.06,.9),'glow')
        box((x,-1.38,1.4),(.06,.06,1.6),'iron');plate(arc(x,2.2,2.0,.6,8),[arc(x,2.2,1.66,.55,8)],-1.32,.22,'trim')
    else:
        box((x,-1.24,2.05),(1.35,.06,1.5),'glow')
        for q in(-.34,.34):box((x+q,-1.3,2.05),(.06,.06,1.5),'wood')
        for q in(1.28,2.05,2.82):box((x,-1.3,q),(1.5,.09,.09),'wood')
        for q in(-.72,.72):box((x+q,-1.3,2.05),(.12,.1,1.6),'wood')
    # arch surround with keystone
    plate(arc(x,2.55,2.56,.62,10),[arc(x,2.55,2.16,.55,10)],-D/2-.04,.18,'trim',bev=.03);box((x,-D/2-.12,3.86),(.36,.3,.5),'trim',taper=1.25,bevel=.04)
for i in range(N+1):
    x=-8+P*i;box((x,-D/2-.12,1.0),(.86,.42,.85),'stone',bevel=.04);box((x,-D/2-.1,2.55),(.42,.3,2.3),'trim',bevel=.05);box((x,-D/2-.12,3.05-.45),(.66,.4,.22),'trim',bevel=.05)
box((0,-D/2-.12,4.15),(16.4,.42,.3),'trim',bevel=.08);box((0,-D/2-.05,4.4),(16.2,.25,.2),'trim')
# upper windows
for i,x in enumerate(cx):
    if i==2:continue
    box((x,-D/2-.02,5.75),(1.5,.06,1.55),'glow')
    for q in(-.38,.38):box((x+q,-D/2-.07,5.75),(.055,.07,1.5),'wood')
    box((x,-D/2-.07,5.95),(1.4,.07,.055),'wood');plate([(x-.88,4.9),(x-.88,6.65),(x+.88,6.65),(x+.88,4.9)],[[(x-.7,5.02),(x-.7,6.5),(x+.7,6.5),(x+.7,5.02)]],-D/2-.06,.16,'trim',bev=.02)
    for s in(-1,1):
        box((x+s*1.18,-D/2-.08,5.75),(.52,.1,1.6),'sage',bevel=.03)
        for z in range(5):box((x+s*1.18,-D/2-.15,5.2+z*.27),(.38,.05,.13),'sage')
    box((x,-D/2-.3,4.82),(1.7,.45,.3),'wood',bevel=.03)
    for k in range(5):
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.26);bm.transform(Matrix.Translation((x-.66+k*.33,-D/2-.32+random.uniform(-.05,.05),5.03+random.uniform(-.03,.08)))@Matrix.Diagonal((1,.8,.8,1)));obj('b',bm,'leaf')
box((0,-D/2-.15,7.2),(16.6,.55,.28),'trim',bevel=.07)
# central gable
gy=-D/2-.5
poly([(-2.1,gy,4.3),(2.1,gy,4.3),(2.1,gy,8.0),(0,gy,9.9),(-2.1,gy,8.0),(-2.1,-D/2,4.3),(2.1,-D/2,4.3),(2.1,-D/2+1.2,8.0),(0,2.0,9.9),(-2.1,-D/2+1.2,8.0)],[(0,1,2,3,4),(1,6,7,2),(5,0,4,9)],'plaster')
plate(arc(0,6.0,1.7,4.9,10),[],gy-.03,.08,'glow');plate(arc(0,6.0,2.1,4.75,10),[arc(0,6.0,1.66,4.95,10)],gy-.1,.24,'trim',bev=.03)
for q in(-.42,0,.42):box((q,gy-.09,5.85),(.06,.07,1.9),'wood')
for q in(5.4,6.1):box((0,gy-.09,q),(1.66,.07,.06),'wood')
for k in range(4):lathe((0,0,0),[(.24,0),(.24,.1),(0,.1)],'trim',8).data.transform(Matrix.Translation((math.cos(k*math.pi/2+math.pi/4)*.27,gy-.02,8.25+math.sin(k*math.pi/2+math.pi/4)*.27))@Matrix.Rotation(math.pi/2,4,'X'))
for s in(-1,1):
    a=math.atan2(1.9,2.1);box((s*1.2,gy-.12,9.06),(3.15,.34,.26),'trim',rot=('Y',s*a),bevel=.05)
    poly([(s*2.55,gy-.32,7.62),(0,gy-.32,9.98),(0,1.6,9.98),(s*2.55,1.6,7.62)],[(0,3,2,1) if s<0 else (0,1,2,3)],'roof')
# main roof
e=.75;zr=10.6;ze=7.15
poly([(-8.5,-D/2-e,ze),(8.5,-D/2-e,ze),(8.5,0,zr),(-8.5,0,zr),(-8.5,D/2+e,ze),(8.5,D/2+e,ze)],[(0,1,2,3),(3,2,5,4)],'roof')
poly([(-8.5,-D/2-e,ze-.18),(8.5,-D/2-e,ze-.18),(8.5,-D/2-e,ze),(-8.5,-D/2-e,ze),(8.5,-2.9,ze-.18),(-8.5,-2.9,ze-.18)],[(0,1,2,3),(5,4,1,0)],'wood')
box((0,0,zr+.06),(17.1,.42,.3),'trim',bevel=.1)
for s in(-1,1):
    poly([(s*8.03,-D/2,.5),(s*8.03,D/2,.5),(s*8.03,D/2,7.2),(s*8.03,0,10.4),(s*8.03,-D/2,7.2)],[(0,1,2,3,4) if s>0 else (4,3,2,1,0)],'plaster')
    a=math.atan2(zr-ze,D/2+e)
    for t in(-1,1):box((s*8.52,t*(D/2+e)/2,(zr+ze)/2),(.2,math.hypot(zr-ze,D/2+e),.3),'trim',rot=('X',-t*a),bevel=.04)
    plate(arc(0,5.6,1.2,4.9,8),[],s*8.05,.06,'glow',M4=Matrix.Rotation(math.pi/2,4,'Z'));plate(arc(0,5.6,1.5,4.75,8),[arc(0,5.6,1.16,4.95,8)],s*8.08,.16,'trim',M4=Matrix.Rotation(math.pi/2,4,'Z'))
    box((s*5.4,.6,10.6),(.8,.8,2.0),'stone',bevel=.05);box((s*5.4,.6,11.65),(1.05,1.05,.2),'trim',bevel=.04)
if os.environ.get('LOOK'):finish('campus_wing');look('look_wing.png',(-13,-24,5),(0,0,4.8),res=(1000,700),lens=36)
else:finish('campus_wing',1024,cull=lambda n,c:(n.y>.6 and c.y>1.5) or n.z<-.95 and c.z<1)
