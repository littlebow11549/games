# front relief: height (white = proud) and glow mask, mapped to x[-.6,.6] z[.2,2.6]
from PIL import Image,ImageDraw,ImageFilter
import random,math
S=1024;PX=S/2.4;W=S//2
def P(x,z):return ((x+.6)*PX,(2.6-z)*PX)
h=Image.new('L',(W,S),150);d=ImageDraw.Draw(h);g=Image.new('L',(W,S),0);e=ImageDraw.Draw(g)
def line(pts,w,v,dd=d):dd.line([P(*p) for p in pts],fill=v,width=max(1,int(w*PX)),joint='curve')
# thunder key running up both edges
def key(x,z,s,m):
    q=[(0,0),(1,0),(1,1),(.2,1),(.2,.35),(.62,.35),(.62,.65)]
    return [(x+m*(a-.5)*s,z+b*s) for a,b in q]
z=.86
while z<2.0:
    for m in(-1,1):
        line(key(m*.37,z,.1,m),.016,40)
    z+=.135
for m in(-1,1):
    line([(m*.3,.84),(m*.3,2.02)],.012,45);line([(m*.44,.84),(m*.44,2.02)],.012,45)
line([(-.44,.82),(.44,.82)],.014,45)
# rays between the disc and the frame
for k in range(24):
    a=k*math.pi/12;r0=.44
    if abs(math.sin(a))>.8:line([(math.cos(a)*r0,1.4+math.sin(a)*r0),(math.cos(a)*(r0+.09),1.4+math.sin(a)*(r0+.09))],.01,60)
random.seed(4)
def crack(x,z,dx,dz,n,w):
    pts=[(x,z)]
    for i in range(n):
        x+=dx+random.uniform(-.045,.045);z+=dz+random.uniform(-.02,.02);pts.append((x,z))
        if n>4 and i in(1,3):crack(x,z,random.choice([-1,1])*.045,dz*.6,3,w*.55)
    line(pts,w,8);line(pts,w*.55,255,e)
crack(.03,2.24,.0,-.07,5,.026);crack(-.2,.98,-.02,-.055,5,.018);crack(.24,1.0,.03,-.05,4,.016)
h=h.filter(ImageFilter.GaussianBlur(1.1));h.save('relief.png');g.filter(ImageFilter.GaussianBlur(1)).save('glow.png')
# brass band key, tileable
b=Image.new('L',(256,64),150);bd=ImageDraw.Draw(b)
for i in range(4):
    o=i*64;pts=[(o+6,52),(o+6,12),(o+52,12),(o+52,44),(o+22,44),(o+22,27),(o+36,27)]
    bd.line(pts,fill=30,width=6,joint='curve');bd.line([(o,58),(o+64,58)],fill=70,width=3);bd.line([(o,5),(o+64,5)],fill=70,width=3)
b.filter(ImageFilter.GaussianBlur(.8)).save('band.png')
