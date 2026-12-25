# 衛焰・畢方法陣 V2：三層（外圈／中圈／獸紋），黑底灰階，原創向量
import math,sys
from math import sin,cos,pi,hypot,atan2
W1,W2,W3='#f4f4f4','#a8a8a8','#666'
def P(r,a):return (r*sin(a),-r*cos(a))           # a=0 朝上，順時針
def f(p):return f'{p[0]:.2f} {p[1]:.2f}'
def path(d,s=W1,w=4,fill='none',o=1):return f'<path d="{d}" stroke="{s}" stroke-width="{w}" fill="{fill}" opacity="{o}" stroke-linejoin="round" stroke-linecap="round"/>'
def circ(r,s=W1,w=4,c=(0,0),fill='none',dash=''):return f'<circle cx="{c[0]:.2f}" cy="{c[1]:.2f}" r="{r}" stroke="{s}" stroke-width="{w}" fill="{fill}" {f"stroke-dasharray={chr(34)}{dash}{chr(34)}" if dash else ""}/>'
def poly(ps,close=True,**k):return path('M'+'L'.join(f(p) for p in ps)+('Z' if close else ''),**k)
def at(a,r,body,rot=0):x,y=P(r,a);return f'<g transform="translate({x:.2f} {y:.2f}) rotate({math.degrees(a)+rot:.3f})">{body}</g>'
def flame(h,w,s=W1,sw=4,fill='#000'):               # 朝上的火焰滴形，附內焰
    b=lambda k:f'M0 {-h*k:.1f}C{w*.15*k:.1f} {-h*.62*k:.1f} {w*.62*k:.1f} {-h*.4*k:.1f} {w*.5*k:.1f} {-h*.05*k:.1f}C{w*.42*k:.1f} {h*.22*k:.1f} {-w*.42*k:.1f} {h*.22*k:.1f} {-w*.5*k:.1f} {-h*.05*k:.1f}C{-w*.56*k:.1f} {-h*.34*k:.1f} {-w*.1*k:.1f} {-h*.46*k:.1f} 0 {-h*k:.1f}Z'
    return path(b(1),s,sw,fill)+path(b(.52),W2,sw*.6,'#3a3a3a')
def curl(k=1,s=W1,w=4):                             # 對稱火焰捲草
    o=''
    for m in(1,-1):o+=path(f'M0 0C{m*26*k} {-6*k} {m*50*k} {-22*k} {m*46*k} {-44*k}C{m*42*k} {-60*k} {m*20*k} {-58*k} {m*22*k} {-42*k}C{m*23*k} {-34*k} {m*34*k} {-34*k} {m*34*k} {-42*k}',s,w)
    return o
N=10
def outer():
    o=circ(972,W1,7)+circ(954,W2,3)+circ(842,W1,4)+circ(828,W3,2)
    # 刻度
    for i in range(360//2):
        a=i*2*pi/180;L=16 if i%9==0 else 8
        o+=poly([P(954,a),P(954-L,a)],False,s=W2 if i%9==0 else W3,w=2.4)
    # 火紋文飾帶：每 36 度一組，左右對稱
    for i in range(N):
        c=(i+.5)*2*pi/N
        o+=at(c,868,flame(62,40,W1,3.6))
        for m in(1,-1):
            for j,(d,h) in enumerate(((.075,40),(.128,30),(.172,22))):
                o+=at(c+m*d,878,f'<g transform="skewX({-m*16})">'+flame(h,h*.62,W1 if j==0 else W2,2.8)+'</g>')
            o+=path('M'+f(P(862,c+m*.03))+f'A862 862 0 0 {1 if m>0 else 0} '+f(P(862,c+m*.2)),W3,2.4)
            o+=circ(4.5,W2,2,P(912,c+m*.105),W2)
    # 五大五小衛星圓，壓在帶上
    for i in range(N):
        a=i*2*pi/N;big=i%2==0;R=74 if big else 44;c=P(898,a)
        o+=circ(R,W1,5,c,'#000')+circ(R-9,W2,2.4,c)
        if big:
            g=''
            for j in range(12):g+=f'<g transform="rotate({j*30})">'+path('M0 -62L4 -48L-4 -48Z',W2,1.6,W2)+'</g>'
            g+=circ(45,W2,2.4)+f'<g transform="translate(0 12)">{flame(48,40,W1,3.6)}</g>'
            o+=at(a,898,g)
        else:
            g=circ(24,W2,2.2)
            for j in range(8):g+=f'<g transform="rotate({j*45})">'+path('M0 -24C5 -15 5 -8 0 0C-5 -8 -5 -15 0 -24Z',W2,1.8)+'</g>'
            o+=at(a,898,g+circ(5,W1,2,fill=W1))
    return o
def middle():
    o=''
    # 雙線星形多角（10/3），線在交會處上下交織
    R=812
    for off,s,w in((0,W1,4.6),(-15,W2,2.2)):
        for i in range(N):o+=poly([P(R+off*1.7,i*2*pi/N),P(R+off*1.7,(i+3)*2*pi/N)],False,s=s,w=w)
    for i in range(N):
        a=i*2*pi/N;o+=circ(11,W1,4,P(R,a),'#000')
        b=a+pi/N
        # 星角之間：相扣圓環、花瓣與焰珠
        c=P(726,b)
        o+=circ(74,W1,3.6,c)+circ(64,W3,2,c)
        g=''
        for j in range(8):g+=f'<g transform="rotate({j*45})">'+path('M0 -60C13 -42 13 -26 0 -14C-13 -26 -13 -42 0 -60Z',W2 if j%2 else W1,2.2,'#000' if j%2 else '#333')+'</g>'
        o+=at(b,726,g+circ(11,W1,3,fill='#000')+circ(4,W1,2,fill=W1))
        for m in(1,-1):
            # 由圓環向兩側星角流出的火焰捲草
            q=lambda r,d:f(P(r,b+m*d))
            o+=path('M'+q(792,.045)+'C'+q(806,.12)+' '+q(796,.2)+' '+q(772,.215)+'C'+q(752,.22)+' '+q(748,.17)+' '+q(766,.165),W2,3)
            o+=path('M'+q(664,.05)+'C'+q(656,.1)+' '+q(668,.16)+' '+q(690,.155)+'C'+q(704,.148)+' '+q(700,.118)+' '+q(688,.124),W2,3)
            o+=circ(4,W1,2,P(757,b+m*.19),W1)
    o+=circ(812,W3,2)
    # 內側雙環與珠帶
    o+=circ(640,W1,6,fill='#000')+circ(626,W2,2.4)+circ(588,W1,3.4)
    for i in range(60):
        a=i*2*pi/60
        o+= circ(6.5,W1,2.4,P(607,a)) if i%6==0 else at(a,607,path('M0 -9L4 0L0 9L-4 0Z',W2,1.8,W3))
    return o
def feather(root,tip,bend,w,s=W1,sw=4,barbs=9,fill='#000',eye=False):
    # 以二次曲線為羽軸，寬度中段最大、尖端收細
    cx,cy=(root[0]+tip[0])/2+bend[0],(root[1]+tip[1])/2+bend[1]
    q=lambda t:((1-t)**2*root[0]+2*t*(1-t)*cx+t*t*tip[0],(1-t)**2*root[1]+2*t*(1-t)*cy+t*t*tip[1])
    def nrm(t):
        dx=2*(1-t)*(cx-root[0])+2*t*(tip[0]-cx);dy=2*(1-t)*(cy-root[1])+2*t*(tip[1]-cy);l=hypot(dx,dy) or 1;return -dy/l,dx/l,dx/l,dy/l
    wd=lambda t:w*(sin(pi*min(1,t**.8))**.75)*(1-.25*t) if 0<t<1 else 0
    A=[];B=[]
    for k in range(25):
        t=k/24;x,y=q(t);n=nrm(t);v=wd(t);A.append((x+n[0]*v,y+n[1]*v));B.append((x-n[0]*v,y-n[1]*v))
    o=poly(A+B[::-1],s=s,w=sw,fill=fill)
    o+=poly([q(k/20) for k in range(20)],False,s=W2,w=sw*.6)
    for k in range(barbs):
        t=.2+.68*k/barbs;x,y=q(t);n=nrm(t);t2=min(.97,t+.1);x2,y2=q(t2);n2=nrm(t2);v=wd(t2)*.82
        for m in(1,-1):o+=poly([(x,y),(x2+m*n2[0]*v,y2+m*n2[1]*v)],False,s=W3,w=sw*.45)
    if eye:
        x,y=q(.8);o+=circ(w*.62,W1,sw*.7,(x,y),'#000')+circ(w*.3,W1,sw*.5,(x,y),W2)
    return o
def beast():
    o=circ(566,W3,2)
    # 背後日輪
    for i in range(40):
        a=i*2*pi/40;L=300 if i%2 else 338
        o+=path('M'+f(P(236,a-.05))+'Q'+f(P((236+L)/2,a+.06))+' '+f(P(L,a+.02))+'Q'+f(P((236+L)/2,a+.09))+' '+f(P(236,a+.05)),W3,2)
    o+=circ(236,W2,3.4)+circ(224,W3,2)
    for m in(-1,1):
        M=lambda p:(m*p[0],p[1])
        g=''
        arm=lambda t:((1-t)**2*46+2*t*(1-t)*96+t*t*276,(1-t)**2*(-40)+2*t*(1-t)*(-214)+t*t*(-330))
        # 初級、次級飛羽：從身側往翼尖疊
        n=13
        for i in range(n):
            t=i/(n-1);r=arm(.08+.92*t);th=math.radians(126-104*t**.95);tip=P(556-16*sin(t*pi),th)
            g+=feather(M(r),M(tip),(m*(34*(1-t)-30*t),30*(1-t)-46*t),15+7*sin(t*pi),W1,3.8,9)
        for i in range(10):
            t=i/9;r=arm(.04+.94*t);th=math.radians(120-92*t);e=P(400-20*sin(t*pi),th)
            g+=feather(M(r),M(e),(m*(20*(1-t)-18*t),18*(1-t)-26*t),13,W2,3,5)
        for i in range(8):
            t=i/7;r=arm(t*.96);th=math.radians(116-80*t);e=(r[0]+92*sin(th),r[1]-92*cos(th))
            g+=feather(M(r),M(e),(0,0),13,W1,3,3)
        g+=poly([M(arm(k/24)) for k in range(25)],False,s=W1,w=8)
        # 翼腕火焰
        x,y=M(arm(1));g+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({m*32})">{flame(64,40,W1,3.6)}</g>'
        o+=g
    # 尾羽：左右各三束外撇、中央一束，附翎眼
    for m in(-1,1):
        for (tx,ty),b,w in(((330,452),(-90,70),19),((222,512),(-76,46),19),((112,548),(-46,20),18)):
            o+=feather((m*10,96),(m*tx,ty),(m*b[0],b[1]),w,W1,3.8,14,eye=True)
    o+=feather((0,96),(0,562),(0,0),22,W1,4,16,eye=True)
    # 頂上日珠
    g=''
    for j in range(16):g+=f'<g transform="rotate({j*22.5})">'+path('M-7 -44Q-10 -60 4 -78Q0 -60 7 -44Z' if j%2 else 'M-6 -44Q-8 -54 3 -64Q0 -54 6 -44Z',W1 if j%2 else W2,2.4,'#000')+'</g>'
    o+=f'<g transform="translate(0 -462)">{g}{circ(38,W1,3.6,fill="#000")}{circ(28,W2,2)}{flame(26,20,W1,2.6)}</g>'
    # 冠羽
    for (tx,ty),b in(((118,-404),(6,-34)),((150,-352),(8,-34)),((156,-296),(4,-30))):
        o+=feather((10,-318),(tx,ty),b,8,W1,3,6,eye=True)
    # 身體連頸：修長 S 形
    o+=path('M-14 -330C14 -346 34 -326 26 -300C16 -266 16 -236 32 -196C64 -120 60 20 0 132C-60 20 -62 -110 -34 -180C-16 -226 -26 -262 -26 -300C-26 -314 -24 -324 -14 -330Z',W1,4.8,'#000')
    # 長喙：上下兩片，微微上揚
    o+=path('M-22 -320C-56 -330 -100 -330 -150 -344C-112 -318 -64 -302 -25 -300Z',W1,3.8,'#000')+path('M-24 -311C-62 -314 -100 -322 -150 -344',W2,2)
    o+=path('M-16 -316Q-4 -326 8 -314Q-4 -308 -16 -316Z',W1,2.4,'#000')+circ(3.4,W1,2,(-3,-316),W1)
    for j in range(9):
        y=-150+j*27;k=[1,2,3,4,4,3,3,2,1][j]
        for i in range(k):
            x=(i-(k-1)/2)*23;o+=path(f'M{x-11.5} {y}Q{x} {y+25} {x+11.5} {y}',W2,2.2)
    for j in range(4):o+=path(f'M-17 {-286+j*22}Q0 {-272+j*22} 18 {-288+j*22}',W3,2)
    # 胸口焰珠
    o+=f'<g transform="translate(0 -176)">{circ(17,W1,3,fill="#000")}{circ(8,W1,2,fill=W1)}</g>'
    return o
for n,g in(('outer',outer),('middle',middle),('beast',beast)):
    open(n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-1024 -1024 2048 2048"><rect x="-1024" y="-1024" width="2048" height="2048" fill="#000"/>{g()}</svg>')
