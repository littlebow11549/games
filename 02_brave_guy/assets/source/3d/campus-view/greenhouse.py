exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/kit.py').read())
# Barrel-vault greenhouse, 7 x 15 m, long axis along y. Panes are painted, plants inside are baked into them.
AO_D[0]=1.4
m=MAT['glow'].copy();m.name='glass';nt=m.node_tree
geo=node(nt,'ShaderNodeNewGeometry');p=node(nt,'ShaderNodeSeparateXYZ');nt.links.new(geo.outputs['Position'],p.inputs[0]);pos=geo.outputs['Position']
z=M(nt,'DIVIDE',p.outputs[2],6.2);g=ramp(nt,z,[(0,lin('#3f7257')),(.28,lin('#6fae86')),(.5,lin('#9fd6c4')),(.8,lin('#cfeee6')),(1,lin('#f2fbef'))])
pl=noisen(nt,pos,1.7,6);line=M(nt,'SUBTRACT',.52,M(nt,'MULTIPLY',z,.75));mask=M(nt,'MULTIPLY',M(nt,'SUBTRACT',M(nt,'ADD',line,M(nt,'MULTIPLY',M(nt,'SUBTRACT',pl,.5),1.1)),.18),9,True)
lf=ramp(nt,noisen(nt,pos,6,4),[(.35,lin('#2f5f3a')),(.5,lin('#5c9a4c')),(.62,lin('#a3c860')),(.7,lin('#ee9fbf'))]);g=mix(nt,M(nt,'MULTIPLY',mask,.82),g,lf)
diag=M(nt,'FRACT',M(nt,'MULTIPLY',M(nt,'ADD',M(nt,'ADD',p.outputs[1],p.outputs[2]),p.outputs[0]),.31));gl=M(nt,'MULTIPLY',M(nt,'LESS_THAN',M(nt,'ABSOLUTE',M(nt,'SUBTRACT',diag,.5)),.11),.42);g=mix(nt,gl,g,(1,1,.95))
nt.links.new(g,[n for n in nt.nodes if n.type=='EMISSION'][0].inputs[0]);m['emit']=.35;MAT['glass']=m
L=15;R=3.4;H=2.5;S=10
def prof(r,k=0):return [(-r,0.75)]+[(-math.cos(math.pi*i/S)*r,H+math.sin(math.pi*i/S)*r*.98) for i in range(S+1)]+[(r,.75)]
pr=prof(R-.06)
poly([(x,y,z) for y in(-L/2,L/2) for x,z in pr],[(i,i+1,i+1+len(pr),i+len(pr)) for i in range(len(pr)-1)],'glass')
for s in(-1,1):poly([(x,s*(L/2-.05),z) for x,z in pr],[tuple(range(len(pr)))[::-s]],'glass')
box((0,0,.38),(7.3,L+.5,.76),'stone',bevel=.05);box((0,0,.78),(7.1,L+.3,.14),'trim',bevel=.04)
def rib(y,w,d):
    a=prof(R+d);b=prof(R-.1);n=len(a);v=[(x,y+q*w/2,z) for q in(-1,1) for pp in(a,b) for x,z in pp];f=[]
    for i in range(n-1):f+=[(i,i+1,n+i+1,n+i),(2*n+i,3*n+i,3*n+i+1,2*n+i+1),(i,2*n+i,2*n+i+1,i+1)]
    bm=bmesh.new();vv=[bm.verts.new(q) for q in v]
    for q in f:bm.faces.new([vv[i] for i in q])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);obj('rib',bm,'sage')
for i in range(11):rib(-L/2+i*L/10,.22 if i in(0,5,10) else .11,.12 if i in(0,5,10) else .05)
for i in range(1,S):
    if i%2==0 or i==5:a=math.pi*i/S;box((-math.cos(a)*(R+.02),0,H+math.sin(a)*R*.98),(.1,L,.1),'sage',rot=('Y',a))
for s in(-1,1):box((s*(R+.02),0,H),(.16,L,.16),'sage');box((s*(R+.02),0,1.6),(.09,L,.09),'sage')
box((0,0,H+R+.12),(.34,L+.4,.22),'brass',bevel=.05)
for i in range(6):lathe((0,-L/2+i*L/5,H+R+.2),[(.1,0),(.14,.12),(0,.5)],'brass',6)
for s in(-1,1):
    y=s*(L/2+.02)
    for x in(-1.7,-.85,.85,1.7):box((x,y,2.2+(.6 if abs(x)<1 else 0)),(.09,.1,3.0+(1.2 if abs(x)<1 else 0)),'sage')
    box((0,y,2.95),(6.7,.12,.14),'sage');plate(arc(0,2.2,1.9,.8,8),[arc(0,2.2,1.6,.75,8)],y,.2,'sage');box((0,y,1.8),(.08,.14,2),'sage')
    for a in(35,65,115,145):q=math.radians(a);box((math.cos(q)*1.7,y,2.95+math.sin(q)*1.45),(.08,.1,2.7),'sage',rot=('Y',math.pi/2-q))
random.seed(4)
for s in(-1,1):
    for i in range(9):
        y=-6.8+i*1.7;box((s*4.05,y,.3),(.62,1.3,.6),'wood',bevel=.03)
        for k in range(4):
            bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.32);bm.transform(Matrix.Translation((s*4.05+random.uniform(-.1,.1),y-.45+k*.3,.72+random.uniform(0,.18))));obj('b',bm,random.choice(('leaf','leaf','purple')))
if os.environ.get('LOOK'):finish('campus_greenhouse');look('look_gh.png',(-15,-19,4),(0,0,2.6),res=(1000,700),lens=36)
else:finish('campus_greenhouse',1024,cull=lambda n,c:n.z<-.9 and c.z<.5)
