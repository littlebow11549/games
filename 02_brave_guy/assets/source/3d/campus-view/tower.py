exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/kit.py').read())
# Clock tower gate, 24 m: the deadline that is visible from the first step. Front = -y.
W=3.4 # half width of the shaft
# gateway mass with a real arch through it
def side_pair(fn):
    for s in(-1,1):fn(s)
plate([(-5.6,0),(-5.6,7.2),(5.6,7.2),(5.6,0)],[arc(0,3.1,4.6,-.01,12)],0,5.0,'plaster')
for s in(-1,1):
    box((s*4.6,-2.75,.55),(2.5,.9,1.1),'stone');box((s*4.6,-2.72,3.4),(1.55,.62,4.7),'trim',bevel=.07);box((s*4.6,-2.75,5.95),(1.95,.85,.45),'trim',bevel=.08);box((s*4.6,-2.78,1.25),(1.85,.8,.35),'trim',bevel=.07)
    box((s*5.75,0,3.6),(.5,5.3,7.2),'stone')
# voussoirs round the arch
for i in range(13):
    a=math.pi*(i+.5)/13;r=2.3+.38;box((math.cos(a)*r,-2.62,3.1+math.sin(a)*r),(.62,.42,.78 if i!=6 else 1.05),'trim',rot=('Y',math.pi/2-a),bevel=.05)
for s in(-1,1):box((s*2.68,-2.6,1.55),(.72,.4,3.1),'stone')
box((0,-2.66,6.55),(12.2,.75,.42),'trim',bevel=.09);box((0,0,7.35),(12.4,6.1,.5),'trim',bevel=.1);box((0,0,6.95),(11.9,5.5,.35),'trim')
# aprons of roof either side of the shaft
for s in(-1,1):
    x0,x1=s*3.2,s*6.7
    poly([(x0,-3.4,10.0),(x0,3.4,10.0),(x1,-3.6,7.55),(x1,3.6,7.55)],[(0,2,3,1) if s>0 else (0,1,3,2)],'roof')
    poly([(x0,-3.4,10.0),(x1,-3.6,7.55),(x0,-3.6,7.55)],[(0,2,1) if s>0 else (0,1,2)],'plaster')
    box((s*6.72,0,7.55),(.22,7.4,.22),'trim')
# shaft
box((0,0,12.2),(W*2,W*2,10.0),'plaster')
for sx in(-1,1):
    for sy in(-1,1):
        for i in range(9):box((sx*(W-.12),sy*(W-.12),7.9+i*1.05),(.9 if i%2 else .62,.9 if i%2 else .62,.98),'stone',bevel=.04)
box((0,0,9.9),(W*2+.35,W*2+.35,.32),'trim',bevel=.07)
def on_faces(fn):
    for k in(0,1,3):
        n=len(parts);fn();xform(since(n),Matrix.Rotation(k*math.pi/2,4,'Z'))
def clock():
    y=-W
    bm=bmesh.new();parts_=len(parts);bm.free()
    def ring(prof,mat,seg):
        o=lathe((0,0,0),prof,mat,seg);o.data.transform(Matrix.Translation((0,y,13.6))@Matrix.Rotation(math.pi/2,4,'X'));return o
    ring([(2.55,-.1),(2.55,.28),(2.38,.42),(2.12,.42),(2.0,.22),(2.0,.1)],'trim',28);ring([(2.02,.12),(2.02,.30),(1.86,.30),(1.84,.14)],'brass',28);ring([(1.86,.13),(0,.13)],'face',28)
    for i in range(12):
        a=i*math.pi/6;L=.42 if i%3==0 else .26;box((math.sin(a)*(1.72-L/2),y-.15,13.6+math.cos(a)*(1.72-L/2)),(.14 if i%3==0 else .08,.05,L),'dark',rot=('Y',a))
    # stone hood and small lit slit windows below
    for sx in(-1,1):box((sx*2.45,y-.1,11.35),(.5,.5,.55),'trim',bevel=.06)
    plate(arc(0,10.95,.72,10.35,8),[],y-.03,.1,'glow');plate(arc(0,10.95,1.0,10.2,8),[arc(0,10.95,.68,10.36,8)],y-.08,.22,'trim')
on_faces(clock)
box((0,0,17.1),(W*2+.5,W*2+.5,.35),'trim',bevel=.08);box((0,0,17.5),(W*2+1.1,W*2+1.1,.45),'trim',bevel=.1)
for s in(-1,1):
    for t in(-1,1):box((s*(W+.15),t*(W+.15),18.25),(.72,.72,1.1),'stone',bevel=.07);lathe((s*(W+.15),t*(W+.15),18.8),[(.42,0),(.42,.14),(.2,.3),(.34,.62),(.2,.92),(0,1.05)],'trim',8)
# belfry: four arched sides, bell inside
def bel():plate([(-2.5,17.7),(-2.5,21.5),(2.5,21.5),(2.5,17.7)],[arc(0,19.6,2.7,18.3,10)],-2.35,.42,'plaster');plate(arc(0,19.6,3.1,18.2,10),[arc(0,19.6,2.66,18.31,10)],-2.6,.2,'trim')
for k in range(4):n=len(parts);bel();xform(since(n),Matrix.Rotation(k*math.pi/2,4,'Z'))
lathe((0,0,18.35),[(1.02,0),(.92,.25),(.70,.75),(.62,1.35),(.40,1.72),(0,1.85)],'brass',14);box((0,0,20.5),(.3,4.4,.3),'wood')
box((0,0,18.0),(4.6,4.6,.2),'dark')
box((0,0,21.6),(5.6,5.6,.35),'trim',bevel=.08)
# flared pyramid roof
def pyr(r0,z0,r1,z1):poly([(-r0,-r0,z0),(r0,-r0,z0),(r0,r0,z0),(-r0,r0,z0),(-r1,-r1,z1),(r1,-r1,z1),(r1,r1,z1),(-r1,r1,z1)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'roof')
pyr(3.35,21.7,2.35,22.7);pyr(2.35,22.7,.12,26.4)
lathe((0,0,26.3),[(.26,0),(.3,.2),(.12,.42),(.30,.75),(.12,1.05),(.05,1.9),(0,2.0)],'brass',8)
# ivy sill and lanterns by the arch
for s in(-1,1):box((s*3.2,-3.0,4.1),(.12,.5,.1),'iron');box((s*3.2,-3.2,3.55),(.42,.42,.62),'glow',taper=.8);box((s*3.2,-3.2,3.95),(.6,.6,.12),'iron',taper=.6);box((s*3.2,-3.2,3.2),(.5,.5,.08),'iron')
if os.environ.get('LOOK'):finish('campus_clock_tower');look('look_tower.png',(9,-34,6),(0,0,12.5),lens=36)
else:finish('campus_clock_tower',1024,cull=lambda n,c:(n.y>.5 and c.y>2) or n.z<-.95)
