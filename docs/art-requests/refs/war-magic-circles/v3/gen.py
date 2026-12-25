# 衛焰・畢方法陣 V3：外圈、中圈、守護獸三層，黑底灰階，原創向量
import math
from math import sin,cos,pi,hypot,atan2,radians as rad
A,B,C='#fff','#b4b4b4','#707070'      # 主線、副線、細紋
H,M,F=12,4.6,2.1                      # 粗、中、細
defs=[];uid=[0]
def P(r,a):return (r*sin(a),-r*cos(a))
def f(p):return f'{p[0]:.1f} {p[1]:.1f}'
def path(d,s=A,w=M,fill='none',x=''):return f'<path d="{d}" stroke="{s}" stroke-width="{w}" fill="{fill}" stroke-linejoin="round" stroke-linecap="round" {x}/>'
def line(ps,close=False,**k):return path('M'+'L'.join(map(f,ps))+('Z' if close else ''),**k)
def circ(r,s=A,w=M,c=(0,0),fill='none'):return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" stroke="{s}" stroke-width="{w}" fill="{fill}"/>'
def dot(r,c,s=A):return f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{r}" fill="{s}"/>'
def at(a,r,body,rot=0,k=1):x,y=P(r,a);return f'<g transform="translate({x:.2f} {y:.2f}) rotate({math.degrees(a)+rot:.3f}) scale({k})">{body}</g>'
def grad(p,q,c0,c1):
    uid[0]+=1;i=f'g{uid[0]}'
    defs.append(f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{p[0]:.0f}" y1="{p[1]:.0f}" x2="{q[0]:.0f}" y2="{q[1]:.0f}"><stop offset="0" stop-color="{c0}"/><stop offset="1" stop-color="{c1}"/></linearGradient>');return f'url(#{i})'
def walk(p,h,L,kap,n=60):
    """由起點沿 h 方向前進，曲率 kap(t) 決定彎度；回傳中心線與方向。"""
    x,y=p;o=[(x,y,h)];d=L/n
    for i in range(n):
        h+=kap((i+.5)/n)*d;x+=cos(h)*d;y+=sin(h)*d;o.append((x,y,h))
    return o
def ribbon(c,wd,s=A,w=M,fill='#000'):
    n=len(c)-1;l=[(x-sin(h)*wd(i/n),y+cos(h)*wd(i/n)) for i,(x,y,h) in enumerate(c)];r=[(x+sin(h)*wd(i/n),y-cos(h)*wd(i/n)) for i,(x,y,h) in enumerate(c)]
    return line(l+r[::-1],True,s=s,w=w,fill=fill)
def curl(p,h,L,m,s=B,w0=5,turn=5.2):
    """尖端捲起、由粗到細的捲草。"""
    c=walk(p,h,L,lambda t:m*turn/L*(.25+1.5*t*t))
    return ribbon(c,lambda t:w0*(1-t)**.8*.5+.7,s,1,s)+dot(w0*.75,c[-1][:2],s)
def flame(h,w,s=A,sw=M,core=True):
    d=lambda k:f'M{w*.10*k:.1f} {-h*k:.1f}C{w*.02*k:.1f} {-h*.70*k:.1f} {w*.66*k:.1f} {-h*.46*k:.1f} {w*.5*k:.1f} {-h*.04*k:.1f}C{w*.40*k:.1f} {h*.2*k:.1f} {-w*.40*k:.1f} {h*.2*k:.1f} {-w*.5*k:.1f} {-h*.05*k:.1f}C{-w*.58*k:.1f} {-h*.30*k:.1f} {-w*.2*k:.1f} {-h*.36*k:.1f} {-w*.26*k:.1f} {-h*.62*k:.1f}C{-w*.02*k:.1f} {-h*.52*k:.1f} {w*.14*k:.1f} {-h*.72*k:.1f} {w*.10*k:.1f} {-h*k:.1f}Z'
    return path(d(1),s,sw,'#1c1c1c')+(path(d(.5),'none',0,A) if core else '')
N=10
def outer():
    o=circ(970,A,H)+circ(952,C,F)+circ(836,A,M+1)+circ(822,C,F)
    # 織帶：兩股波紋交織，環眼裡放火葉，外側細珠
    R0,am,K=894,30,80
    for s in(0,1):
        ps=[P(R0+am*cos(K/2*a+s*pi),a) for a in [i*2*pi/1440 for i in range(1440)]]
        o+=line(ps,True,s='#000',w=12)+line(ps,True,s=B if s else A,w=4)
        ps=[P(R0+(am-8)*cos(K/2*a+s*pi),a) for a in [i*2*pi/1440 for i in range(1440)]]
        o+=line(ps,True,s=C,w=1.6)
    for i in range(K):
        a=(i)*2*pi/K
        o+=at(a,R0,path('M0 -20C8 -8 8 8 0 20C-8 8 -8 -8 0 -20Z',B,1.8,'#666')+dot(3,(0,0)))
        b=a+pi/K
        for q,rot in((932,0),(856,180)):o+=at(b,q,flame(17,11,B,1.8,False),rot)
        for d in(-.022,.022):o+=dot(2.2,P(943,b+d),B)+dot(2.2,P(845,b+d),B)
    for i in range(N):
        a=i*2*pi/N;big=i%2==0;R=80 if big else 54;c=P(896,a)
        o+=circ(R+13,'none',0,c,'#000')+circ(R,A,9 if big else 6.5,c,'#000')+circ(R-11,C,F,c)
        g=''
        if big:
            for j in range(24):g+=f'<g transform="rotate({j*15})">'+(path('M0 -66C4 -58 4 -54 0 -46C-4 -54 -4 -58 0 -66Z',B,1.4,'#666') if j%2==0 else path('M0 -64V-53',C,1.6))+'</g>'
            g+=circ(42,A,3)+f'<g transform="translate(0 13)">{flame(50,38,A,3.4)}</g>'
            for m in(1,-1):g+=curl((m*4,24),0 if m>0 else pi,34,-m,B,3.4,4)
        else:
            for j in range(8):g+=f'<g transform="rotate({j*45})">'+path('M0 -40C11 -28 9 -16 0 -9C-9 -16 -11 -28 0 -40Z',A if j%2==0 else B,1.9,'#2c2c2c')+path('M0 -33V-15',C,1.4)+'</g>'
            g+=dot(6,(0,0))
        o+=at(a,896,g)
        # 衛星圓往外的小火冠
        for d in(-.62,0,.62):x,y=P(R+2,d);
    return o
def middle():
    o='';R=808
    # 底層細星，增加縱深
    for i in range(N):o+=line([P(R,(i+.5)*2*pi/N),P(R,(i+4.5)*2*pi/N)],s=C,w=1.8)
    o+=circ(R-2,C,F)
    # 花窗：圓、花瓣、尖拱
    for i in range(N):
        b=(i+.5)*2*pi/N;c=P(724,b)
        o+=circ(78,'none',0,c,'#000')+circ(72,A,M,c)+circ(63,C,F,c)
        g=''
        for j in range(12):g+=f'<g transform="rotate({j*30})">'+(path('M0 -58C12 -42 11 -26 0 -15C-11 -26 -12 -42 0 -58Z',B,2,'#222')+path('M0 -48V-24',C,1.4) if j%2==0 else path('M0 -56C5 -46 5 -38 0 -30C-5 -38 -5 -46 0 -56Z',C,1.6))+'</g>'
        o+=at(b,724,g+circ(13,A,2.4,fill='#000')+dot(5.5,(0,0)))
        for m in(1,-1):
            v=path('M198 78C218 26 214 -28 178 -48C138 -68 96 -38 104 0C111 32 152 34 160 4C164 -14 144 -26 134 -10',A,4.2)+path('M190 76C208 28 204 -20 174 -37C142 -54 107 -32 114 -2',C,1.7)
            v+=path('M203 44C184 34 160 44 158 62C157 78 176 82 180 68',B,3)+path('M206 -14C226 -18 232 -36 220 -40',B,3)+path('M150 -56C140 -66 122 -66 112 -56',B,2.4)
            v+=path('M150 88C132 70 112 66 92 76C110 82 130 88 150 88Z',B,2,'#2c2c2c')+dot(5,(134,-10))+dot(4,(180,68))+dot(3.4,(222,-41))+dot(3,(88,-50),B)+dot(2.4,(78,-60),B)
            o+=at(b,724,f'<g transform="scale({m} 1)">{v}</g>')
    for i in range(N):
        a=i*2*pi/N;p=P(808,a);u=(cos(a),sin(a));o+=line([p]+[(P(636,a)[0]+g*126*u[0],P(636,a)[1]+g*126*u[1]) for g in(1,-1)],True,s='none',w=0,fill='#000')
    # 主星：粗線壓細線，線下留黑邊形成交織
    for i in range(N):
        p,q=P(R,i*2*pi/N),P(R,(i+3)*2*pi/N)
        o+=line([p,q],s='#000',w=26)+line([p,q],s=A,w=9)
        h=atan2(q[1]-p[1],q[0]-p[0]);n=(-sin(h),cos(h));k=1 if (n[0]*p[0]+n[1]*p[1])<0 else -1
        o+=line([(p[0]+n[0]*11*k+cos(h)*46,p[1]+n[1]*11*k+sin(h)*46),(q[0]+n[0]*11*k-cos(h)*46,q[1]+n[1]*11*k-sin(h)*46)],s=C,w=F)
    for i in range(N):
        a=i*2*pi/N;o+=circ(17,A,4.4,P(R-6,a),'#000')+dot(7,P(R-6,a))
        o+=at(a,722,flame(52,34,A,3.2)+circ(33,C,F,(0,-12)))
        for m in(1,-1):
            x,y=P(672,a+m*.012);o+=curl((x,y),a+(0 if m>0 else pi)-m*.2,60,-m,B,4,4.6)
    # 內環：粗圈、珠帶、細圈
    o+=circ(640,A,H-1,fill='#000')+circ(622,C,F)+circ(576,A,3.6)
    for i in range(80):
        a=i*2*pi/80
        if i%8==0:o+=circ(10.5,A,3,P(599,a),'#000')+dot(4.4,P(599,a))
        else:o+=at(a,599,path('M0 -12C7 -5 7 5 0 12C-7 5 -7 -5 0 -12Z',B,1.6,'#444' if i%2 else 'none'))
    return o
def feather(p,q,wd,s=A,sw=3.4,lift=.5,barbs=10,lo='#050505',hi='#3a3a3a',rachis=B):
    """p 根、q 尖；尖端順著圓弧往上收。"""
    L=hypot(q[0]-p[0],q[1]-p[1]);r=hypot(*q);sg=1 if q[0]>0 else -1
    out=(q[0]/r,q[1]/r);up=(out[1]*sg,-out[0]*sg)
    c=(q[0]-L*.55*((1-lift)*out[0]+lift*up[0]),q[1]-L*.55*((1-lift)*out[1]+lift*up[1]))
    cc=[]
    for i in range(41):
        t=i/40;x=(1-t)**2*p[0]+2*t*(1-t)*c[0]+t*t*q[0];y=(1-t)**2*p[1]+2*t*(1-t)*c[1]+t*t*q[1]
        dx=(1-t)*(c[0]-p[0])+t*(q[0]-c[0]);dy=(1-t)*(c[1]-p[1])+t*(q[1]-c[1]);cc.append((x,y,atan2(dy,dx)))
    w=lambda t:wd*(min(1,t*3.2+.25)*(1-t**5.5)**.8)*(.8+.2*sin(pi*t))+.2
    o=ribbon(cc,w,s,sw,grad(p,q,lo,hi))
    o+=line([k[:2] for k in cc[:37]],s=rachis,w=2)
    for k in range(barbs):
        i=int(8+27*k/barbs);x,y,h=cc[i];j=min(40,i+4);x2,y2,h2=cc[j];v=w(j/40)*.8
        for m in(1,-1):o+=line([(x,y),(x2-m*sin(h2)*v,y2+m*cos(h2)*v)],s=C,w=1.5)
    return o
def plume(p,c1,c2,q,rad0,m,wd,sw=3.4):
    """長尾羽：貝茲羽身接向上收捲的螺旋，捲起處帶翎眼。"""
    c=[];K=70
    for i in range(K):
        t=i/K;u=1-t;x=u**3*p[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t**3*q[0];y=u**3*p[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t**3*q[1]
        dx=u*u*(c1[0]-p[0])+2*u*t*(c2[0]-c1[0])+t*t*(q[0]-c2[0]);dy=u*u*(c1[1]-p[1])+2*u*t*(c2[1]-c1[1])+t*t*(q[1]-c2[1]);c.append((x,y,atan2(dy,dx)))
    x,y=q;h=atan2(q[1]-c2[1],q[0]-c2[0]);T=1.45*2*pi;S=60
    for i in range(S):
        k=i/S;c.append((x,y,h));d=rad0*(1-.80*k)*T/S;h-=m*T/S;x+=cos(h)*d;y+=sin(h)*d
    n=len(c)-1;w=lambda t:wd*(min(1,t*3+.3))*(1-t)**.6*(.7+.6*t)+1.2
    o=line([k[:2] for k in c],s='#000',w=wd*2.6)+ribbon(c,w,A,sw,grad(p,q,'#0a0a0a','#3c3c3c'))+line([k[:2] for k in c[:-14]],s=B,w=1.8)
    for i in range(10,K+14,4):
        x,y,_=c[i];x2,y2,h2=c[i+4];v=w((i+4)/n)*.8
        for g in(1,-1):o+=line([(x,y),(x2-g*sin(h2)*v,y2+g*cos(h2)*v)],s=C,w=1.5)
    x,y,_=c[-1];R=rad0*.24;return o+circ(R+3,A,2.8,(x,y),'#000')+dot(R*.55,(x,y))
def beast():
    o=''
    # 背後日輪：細線，襯托主體
    for i in range(72):
        a=i*2*pi/72;o+=line([P(272,a),P(300 if i%2 else 326,a)],s=C,w=1.7)
    o+=circ(262,B,3)+circ(250,C,1.7)
    for i in range(36):o+=dot(2.6,P(340,(i+.5)*2*pi/36),C)
    # 尾羽：外長內短，末端往外捲
    o+=ribbon(walk((0,90),pi/2,452,lambda t:0),lambda t:16*min(1,t*3+.3)*(1-t)**.5+.8,A,3.4,'#2a2a2a')+line([(0,100),(0,520)],s=B,w=2)
    for k in range(20):
        for g in(1,-1):o+=line([(0,150+k*16),(g*(11-k*.35),162+k*16)],s=C,w=1.5)
    for y,rr in((470,15),(505,9)):o+=circ(rr,A,3,(0,y),'#000')+dot(rr*.4,(0,y))
    for m in(-1,1):
        for c1,c2,q,rr,wd in(((8,330),(18,500),(66,524),24,13),((22,300),(56,462),(158,470),36,16),((46,240),(120,404),(276,398),52,19)):
            o+=plume((m*6,92),(m*c1[0],c1[1]),(m*c2[0],c2[1]),(m*q[0],q[1]),rr,m,wd)
    # 羽翼：由下往上疊，三層，尖端順弧線往上收
    for m in(-1,1):
        X=lambda p:(m*p[0],p[1])
        bone=lambda t:((1-t)**3*30+3*t*(1-t)**2*110+3*t*t*(1-t)*150+t**3*262,(1-t)**3*(-70)+3*t*(1-t)**2*(-90)+3*t*t*(1-t)*(-260)+t**3*(-352))
        g='';n=15
        for i in range(n):
            t=i/(n-1);g+=feather(X(bone(.02+.98*t)),X(P(553-60*(1-t)**3,rad(118-92*t**.92))),25-5*t,A,3.6,.42+.22*t,10)
        n=12
        for i in range(n):
            t=i/(n-1);b=bone(.02+.95*t);th=rad(114-84*t);d=205-40*abs(t-.4);g+=feather(X(b),X((b[0]+d*sin(th),b[1]-d*cos(th))),20,B,2.6,.4,5,hi='#262626',rachis=C)
        n=11
        for i in range(n):
            t=i/(n-1);b=bone(.02+.95*t);th=rad(112-80*t);d=104-22*t;g+=feather(X(b),X((b[0]+d*sin(th),b[1]-d*cos(th))),16,A,2.6,.3,3,hi='#4a4a4a')
        c=[X(bone(k/40)) for k in range(41)];cc=[(x,y,atan2(c[min(40,k+1)][1]-c[max(0,k-1)][1],c[min(40,k+1)][0]-c[max(0,k-1)][0])) for k,(x,y) in enumerate(c)]
        g+=ribbon(cc,lambda t:15*(1-t)**.6+4,A,5,'#3c3c3c')
        for k in range(3,38,3):x,y=c[k];g+=dot(3.6-k*.05,(x,y))
        x,y=X(bone(1));g+=curl((x,y),-pi/2+m*.2,150,-m,A,10,5.4)
        o+=g
    # 冠羽：三束往後捲
    for h,L,k in((-1.15,190,4.4),(-.72,176,4.6),(-.28,150,4.8)):
        c=walk((14,-318),h,L,lambda t:k/L*(.1+1.9*t*t));o+=ribbon(c,lambda t:6*(1-t)**.7+.8,A,2.6,'#333')+circ(8.5,A,2.6,c[-1][:2],'#000')+dot(3.4,c[-1][:2])
    # 單足：抓著焰珠
    o+=path('M0 118V196',A,7)+path('M0 118V196',B,2)
    for d in(-1,0,1):o+=path(f'M0 192C{d*22} 198 {d*30} 214 {d*24} 236',A,5)
    o+=circ(17,A,3.4,(0,222),'#000')+dot(8,(0,222))
    # 身與長頸
    o+=path('M-12 -338C14 -350 34 -330 26 -300C14 -262 20 -226 38 -186C68 -112 54 40 0 138C-54 40 -66 -104 -36 -176C-18 -220 -28 -262 -30 -298C-31 -318 -26 -332 -12 -338Z',A,7,grad((0,-330),(0,130),'#2a2a2a','#0a0a0a'))
    o+=path('M-26 -322C-62 -334 -112 -334 -172 -356C-122 -318 -72 -300 -29 -298Z',A,4.4,'#333')+path('M-28 -311C-70 -315 -116 -330 -172 -356',B,2)
    o+=path('M-19 -319Q-6 -331 9 -318Q-5 -310 -19 -319Z',A,2.6,'#000')+dot(4.2,(-5,-319))
    for j in range(10):
        y=-150+j*25;k=[2,3,4,4,4,4,3,3,2,1][j]
        for i in range(k):
            x=(i-(k-1)/2)*22;o+=path(f'M{x-11} {y}C{x-10} {y+14} {x-3} {y+22} {x} {y+26}C{x+3} {y+22} {x+10} {y+14} {x+11} {y}',B,1.9,'#1e1e1e')
    for j in range(5):o+=path(f'M-22 {-282+j*20}Q0 {-268+j*20} 20 {-284+j*20}',C,2)
    o+=circ(19,A,3.6,(0,-178),'#000')+f'<g transform="translate(0 -171)">{flame(24,17,A,1.6)}</g>'
    return o
for n,g in(('outer',outer),('middle',middle),('beast',beast)):
    defs.clear();b=g()
    open(n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-1024 -1024 2048 2048"><defs>{"".join(defs)}</defs><rect x="-1024" y="-1024" width="2048" height="2048" fill="#000"/>{b}</svg>')
