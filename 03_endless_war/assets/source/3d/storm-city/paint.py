from PIL import Image,ImageDraw,ImageFilter
import math,random
# roof relief: x[-1.4,1.4] y[-5,3.6]  (512 x 1572)
W,H=512,1572;sx=W/2.8;sy=H/8.6
def P(x,y):return((x+1.4)*sx,(3.6-y)*sy)
r=Image.new('L',(W,H),150);d=ImageDraw.Draw(r)
def ln(a,w,v):d.line([P(*p) for p in a],fill=v,width=max(1,int(w*sx)),joint='curve')
for y in(3.15,1.65,.0,-1.65,-3.0):ln([(-1.4,y),(1.4,y)],.02,55)
for s in(-1,1):
    ln([(s*.62,3.6),(s*.62,-3.2)],.018,55);ln([(s*1.0,3.6),(s*1.0,-3.2)],.018,60)
    y=3.05
    while y>-3.1:
        q=[(0,0),(0,.26),(.2,.26),(.2,.07),(.09,.07),(.09,.17)];ln([(s*(.71+a),y-b) for a,b in q],.026,20);y-=.33
    y=3.3
    while y>-3.2:
        for x in(.56,1.06):
            c=P(s*x,y);d.ellipse([c[0]-3,c[1]-3,c[0]+3,c[1]+3],fill=215)
        y-=.21
r.filter(ImageFilter.GaussianBlur(1)).save('roof.png')
# scales, tileable
S=256;m=Image.new('L',(S,S),70);d=ImageDraw.Draw(m);n=4;c=S/n
for row in range(n*2+2,-3,-1):
    for k in range(-1,n+1):
        x=(k+(.5 if row%2 else 0))*c;y=row*c/2
        for i in range(12):
            f=i/12;d.ellipse([x+c*.04+f*c*.3,y-c*.55+f*c*.35,x+c*.96-f*c*.3,y+c*.62-f*c*.35],fill=int(60+165*f**.55)) if i else d.ellipse([x,y-c*.6,x+c,y+c*.68],fill=10)
m.filter(ImageFilter.GaussianBlur(1)).save('scales.png')
# plinth relief x[-1.4,1.4] z[0,1.2]: clouds + key
W,H=1024,440;b=Image.new('L',(W,H),150);d=ImageDraw.Draw(b);sx=W/2.8
def spiral(cx,cz,R,sg):
    pts=[(cx+sg*math.cos(a*.35)*R*(1-a/22),cz+math.sin(a*.35)*R*(1-a/22)) for a in range(20)];d.line([((x+1.4)*sx,(1.2-z)*sx) for x,z in pts],fill=25,width=11,joint='curve')
for i in range(-4,5):spiral(i*.36,.72,.13,1 if i%2 else -1)
b.filter(ImageFilter.GaussianBlur(1.3)).save('cloud.png')
