import sys
from lib import *
import lib
def bez(p,a,b,q,n=70):
    o=[]
    for i in range(n+1):
        t=i/n;u=1-t;o.append((u**3*p[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t**3*q[0],u**3*p[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*q[1],
          atan2(u*u*(a[1]-p[1])+2*u*t*(b[1]-a[1])+t*t*(q[1]-b[1]),u*u*(a[0]-p[0])+2*u*t*(b[0]-a[0])+t*t*(q[0]-b[0]))))
    return o
def both(g):return g+f'<g transform="scale(-1 1)">{g}</g>'
def half(d,s=A,w=6,fill='#111'):
    """d 為右半輪廓（起訖都在 x=0），鏡射成左右對稱。"""
    return both(path(d,s,w,fill))
def rep(n,fn,off=0):return ''.join(fn(i,(i+off)*2*pi/n) for i in range(n))
def star(N,k,R,w=9,gap=11,ph=0):
    o=''
    for i in range(N):
        p,q=P(R,(i+ph)*2*pi/N),P(R,(i+ph+k)*2*pi/N);o+=line([p,q],s='#000',w=w+17)+line([p,q],s=A,w=w)
        h=atan2(q[1]-p[1],q[0]-p[0]);n=(-sin(h),cos(h));g=1 if n[0]*p[0]+n[1]*p[1]<0 else -1;c=gap*3.6
        o+=line([(p[0]+n[0]*gap*g+cos(h)*c,p[1]+n[1]*gap*g+sin(h)*c),(q[0]+n[0]*gap*g-cos(h)*c,q[1]+n[1]*gap*g-sin(h)*c)],s=C,w=F)
    return o
def seal(a,r,R,body,w=8):c=P(r,a);return circ(R+12,'none',0,c,'#000')+circ(R,A,w,c,'#000')+circ(R-10,C,F,c)+at(a,r,body)
def frame():return circ(970,A,H)+circ(952,C,F)+circ(836,A,M+1)+circ(822,C,F)
def hub():return circ(640,A,H-1,fill='#000')+circ(622,C,F)+circ(576,A,3.6)
def bolt(L,w,s=A,sw=3.4,fill='#2a2a2a'):   # 往上的雷電，兩端收尖
    return path(f'M{w*.1:.1f} {-L}L{-w*.62:.1f} {-L*.38:.1f}L{-w*.06:.1f} {-L*.46:.1f}L{-w*.2:.1f} 0L{w*.62:.1f} {-L*.62:.1f}L{w*.08:.1f} {-L*.54:.1f}Z',s,sw,fill)
def poly(n,r,s=A,w=M,fill='none',ph=0):return line([P(r,(i+ph)*2*pi/n) for i in range(n)],True,s=s,w=w,fill=fill)
def rays(n,r0,r1,r2):return ''.join(line([P(r0,i*2*pi/n),P(r1 if i%2 else r2,i*2*pi/n)],s=C,w=1.7) for i in range(n))

# ---------- 沈霆・夔：雷鼓 ----------
def shenting():
    # 外圈：雷紋（回字）帶、鼓釘、八面雷鼓
    o=frame();K=48
    def key(i,a):
        d='M-46 26V-26H40V18H-24V-8H18V4H-6'
        return at(a,894,path(d,A if i%2 else B,3.6)+path('M46 -30V30',C,1.8))
    o+=rep(K,key)+rep(96,lambda i,a:dot(5 if i%2 else 3,P(961,a),A if i%2 else B),.5)+rep(96,lambda i,a:dot(2.4,P(846,a),B))
    N=8
    def drum(i,a):
        g=rep(16,lambda j,b:dot(3.4,P(54,b),B))+circ(44,A,2.8)+f'<g transform="translate(0 36)">{bolt(72,40)}</g>'
        return seal(a,896,80,g,9) if i%2==0 else seal(a,896,56,circ(34,B,2.2)+rep(4,lambda j,b:path(f'M{f(P(10,b))}L{f(P(30,b-.35))}L{f(P(24,b))}L{f(P(32,b+.35))}Z',A,1.8,'#333'))+dot(6,(0,0)),6.5)
    out=o+rep(N,drum)
    # 中圈：雙方交疊的八角、放射雷電、雲雷渦紋
    o=circ(806,C,F)+rep(8,lambda i,a:line([P(806,a),P(806,a+pi/2)],s=C,w=1.8),.5)
    def cloud(i,a):
        g=''
        for m in(1,-1):
            v=path('M0 -40C40 -44 74 -20 70 14C66 44 24 48 18 18C14 -4 40 -12 46 6',A,4)+path('M8 -30C38 -32 60 -14 58 12',C,1.7)+path('M70 14C96 10 116 -10 112 -34C108 -54 82 -52 84 -34',B,3)+dot(4.6,(46,6))+dot(3.6,(84,-34))
            g+=f'<g transform="scale({m} 1)">{v}</g>'
        return at(a,722,g+f'<g transform="translate(0 62)">{bolt(46,24,A,2.4)}</g>'+dot(4,(0,-58)))
    o+=rep(8,cloud,.5)
    def wedge(i,a):
        p=P(806,a);u=(cos(a),sin(a));b=P(640,a);return line([p]+[(b[0]+g*166*u[0],b[1]+g*166*u[1]) for g in(1,-1)],True,s='none',w=0,fill='#000')
    o+=rep(8,wedge)+star(8,2,806,9)
    o+=rep(8,lambda i,a:circ(17,A,4.4,P(800,a),'#000')+dot(7,P(800,a))+at(a,668,bolt(104,56,A,3.6))+''.join(at(a+m*.115,664,bolt(56,26,B,2.4)) for m in(1,-1)))
    o+=hub()+rep(64,lambda i,a:(circ(11,A,3.2,P(599,a),'#000')+dot(4.6,P(599,a))) if i%8==0 else at(a,599,path('M-9 9V-9H9V5H-2',B,1.8)))
    mid=o
    # 夔：雙角、鬃毛、單足如鼓
    o=rays(64,268,300,322)+circ(258,B,3)+circ(246,C,1.7)
    g=''
    def lock(q,a,b,w,s=A,p=(56,-10)):
        c=bez(p,a,b,q);W=lambda t:w*min(1,t*2.4+.3)*(1-t)**.7*(.7+.6*sin(pi*t))+.6
        g=line([k[:2] for k in c],s='#000',w=14)+ribbon(c,W,s,4,grad(p,q,'#080808','#424242'))
        for k in(-.45,0,.45):g+=line([(x-sin(h)*W(j/70)*k,y+cos(h)*W(j/70)*k) for j,(x,y,h) in enumerate(c)][10:58],s=C,w=1.7)
        return g
    for q,a,b,w,s in(((210,512),(60,190),(110,430),32,B),((352,424),(110,200),(230,440),36,A),((462,286),(170,190),(340,360),38,B),((528,120),(200,150),(430,230),38,A),((540,-60),(210,80),(440,90),34,B)):g+=lock(q,a,b,w,s)
    for q,a,b,w in(((196,300),(70,130),(110,270),26),((300,196),(120,130),(210,220),28),((352,62),(150,70),(270,110),26)):g+=lock(q,a,b,w)
    c=bez((92,-250),(270,-176),(452,-300),(300,-474),90);W=lambda t:46*(1-t)**.72*(1+.12*sin(t*40))+1
    g+=ribbon(c,W,A,6,grad((92,-250),(300,-474),'#0c0c0c','#4a4a4a'))
    for k in range(8,80,6):
        x,y,h=c[k];v=W(k/90)*.92;g+=path(f'M{x-sin(h)*v:.1f} {y+cos(h)*v:.1f}Q{x+cos(h)*12:.1f} {y+sin(h)*12:.1f} {x+sin(h)*v:.1f} {y-cos(h)*v:.1f}',B,2.2)
    g+=path('M128 -196C170 -214 222 -204 268 -168C226 -150 172 -152 126 -170Z',A,4,'#222')+path('M146 -184C180 -192 216 -186 244 -170',C,1.8)
    o+=both(g)
    # 單足
    o+=half('M0 40C34 40 52 90 50 150L44 400C44 424 66 440 78 470C72 498 36 506 0 506',A,5.4,'#0c0c0c')
    for y,wv in((372,45),(396,45),(424,51)):o+=path(f'M{-wv} {y}Q0 {y+14} {wv} {y}',A,3.2)
    o+=path('M0 452V506',A,3.6)+both(path('M30 446C36 464 38 484 34 500',C,1.8))
    g=circ(118,'none',0,fill='#000')+circ(106,A,8,fill='#0a0a0a')+circ(90,B,2.6)+circ(66,A,3.6)+rep(20,lambda i,a:dot(4.6,P(98,a)))+rep(20,lambda i,a:line([P(70,a),P(86,a)],s=C,w=2))+f'<g transform="translate(0 56)">{bolt(112,66,A,3.8,"#777")}</g>'
    o+=f'<g transform="translate(0 246)">{g}</g>'
    # 臉
    o+=half('M0 -306C30 -330 60 -318 92 -282C126 -262 140 -226 132 -190C132 -140 116 -104 88 -66C100 -30 96 10 70 32C48 50 22 54 0 54',A,6.4,grad((0,-300),(0,60),'#2c2c2c','#0c0c0c'))
    g=path('M28 -156C46 -190 82 -206 114 -202C102 -170 66 -146 28 -156Z',A,3,'#fff')+path('M16 -184C40 -224 84 -240 124 -228',A,7)+path('M22 -204C46 -240 78 -256 108 -254',B,2.4)
    g+=path('M18 4C28 -20 56 -20 58 0C48 14 28 16 18 4Z',A,3,'#000')+path('M0 26C22 38 48 30 66 8',B,3)+path('M14 -140C24 -100 26 -64 14 -34',B,2.6)+path('M88 -66C70 -56 48 -50 30 -52',C,2)+path('M104 -140C96 -112 84 -92 68 -78',C,2)+path('M8 -300C24 -286 40 -262 44 -240',C,2)
    o+=both(g)+path('M0 -276L18 -232L0 -188L-18 -232Z',A,3.2,'#444')+dot(7,(0,-232))+circ(28,A,5.4,(0,70))
    return out,mid,o

# ---------- 白芷・九尾狐 ----------
def baizhi():
    o=frame()
    # 外圈：連續如意雲帶、九朵狐火
    def ruyi(i,a):
        g=''
        for m in(1,-1):g+=f'<g transform="scale({m} 1)">'+path('M0 -34C22 -46 46 -30 40 -10C35 6 14 4 16 -10C17 -18 27 -18 27 -11',A,3.4)+path('M0 -4C16 22 40 26 66 18',B,2.8)+path('M0 10C18 36 44 38 68 30',C,1.8)+'</g>'
        return at(a,898,g+dot(3.4,(0,-20))+dot(2.6,(0,22),B))
    o+=rep(45,ruyi,.5)
    def fire(i,a):
        g=circ(48,B,2.2)+f'<g transform="translate(0 20)">{flame(78,50,A,3.8)}</g>'+both(curl((10,34),.1,46,-1,A,4,4.4))
        return seal(a,896,78,g,9)
    out=o+rep(9,fire)
    # 中圈：九瓣相疊的蓮
    o=circ(806,C,F)
    def petal(R0,R1,w,s,sw,fill):
        return f'M0 {-R0}C{w} {-(R0+(R1-R0)*.28):.0f} {w} {-(R0+(R1-R0)*.66):.0f} 0 {-R1}C{-w} {-(R0+(R1-R0)*.66):.0f} {-w} {-(R0+(R1-R0)*.28):.0f} 0 {-R0}Z'
    rot=lambda a,b:f'<g transform="rotate({math.degrees(a):.2f})">{b}</g>'
    o+=rep(9,lambda i,a:rot(a,path(petal(560,804,196,A,5,''),B,3.4,'#0a0a0a')+path(petal(580,784,160,A,5,''),C,1.8)),.5)
    def big(i,a):
        g=path(petal(560,806,190,A,8,''),'#000',20)+path(petal(560,806,190,A,8,''),A,8,'#050505')+path(petal(586,782,150,A,2,''),C,2)
        v=''
        for m in(1,-1):v+=f'<g transform="scale({m} 1)">'+path('M0 -660C34 -672 60 -696 56 -724C52 -748 22 -744 26 -722C28 -710 42 -712 42 -722',A,3.6)+path('M0 -652C44 -654 84 -672 96 -700',B,2.4)+path('M10 -744C18 -752 22 -762 20 -774',B,2.2)+'</g>'
        return rot(a,g+v+f'<g transform="translate(0 -742)">{flame(36,22,A,2.6)}</g>'+dot(5,(0,-684)))
    o+=rep(9,big)+rep(9,lambda i,a:circ(20,A,4,P(770,a),'#000')+at(a,770,path('M0 -11L7 0L0 11L-7 0Z',A,1.6,A)),.5)
    o+=hub()+rep(72,lambda i,a:(circ(10.5,A,3,P(599,a),'#000')+dot(4.4,P(599,a))) if i%8==0 else at(a,599,path('M-10 5C-6 -9 6 -9 10 5C4 0 -4 0 -10 5Z',B,1.7,'#444')))
    mid=o
    # 狐：九尾環抱
    o=rays(72,300,326,346)+circ(290,B,2.6)
    def tail(q,a,b,w,m=1,s=A):
        c=bez((m*14,120),(m*a[0],a[1]),(m*b[0],b[1]),(m*q[0],q[1]),80);W=lambda t:w*(t**.8*3.2*(1-t)**.72)*.92+4*(1-t)
        g=line([k[:2] for k in c],s='#000',w=20)+ribbon(c,W,s,4.4,grad((0,100),(m*q[0],q[1]),'#060606','#343434'))
        for k in(-.62,-.32,0,.32,.62):g+=line([(x-sin(h)*W(j/80)*k,y+cos(h)*W(j/80)*k) for j,(x,y,h) in enumerate(c)][16+int(abs(k)*16):54-int(abs(k)*8)],s=C,w=1.7)
        # 白色尾尖：鋸齒分界
        i0=58;z=[]
        for n in range(9):
            k=-1+n/4;j=i0+(7 if n%2 else 0)-int(5*(1-abs(k)));x,y,h=c[j];z.append((x-sin(h)*W(j/80)*k,y+cos(h)*W(j/80)*k))
        tip=[(x-sin(h)*W(j/80),y+cos(h)*W(j/80)) for j,(x,y,h) in enumerate(c) if j>i0]+[(x+sin(h)*W(j/80),y-cos(h)*W(j/80)) for j,(x,y,h) in reversed(list(enumerate(c))) if j>i0]
        return g+line(z+tip,True,s=s,w=2.6,fill='#8a8a8a')
    o+=tail((0,548),(-120,300),(130,400),44)
    for q,a,b,w in(((470,300),(80,300),(300,520),54),((552,20),(170,250),(480,330),56),((492,-250),(230,170),(560,60),56),((236,-496),(270,90),(470,-330),54)):
        o+=tail(q,a,b,w)+tail(q,a,b,w,-1)
    # 身
    o+=half('M0 -70C60 -60 96 -10 92 60C120 100 118 160 92 196C70 214 30 216 0 214',A,5.6,'#0a0a0a')
    g=''
    for y,w,h in((60,58,70),(26,74,66),(-10,80,60),(-44,70,52)):
        for k in(.96,.5,0):g+=path(f'M{w*k-22:.0f} {y-10}C{w*k-20:.0f} {y+h*.4:.0f} {w*k-6:.0f} {y+h*.7:.0f} {w*k*1.1:.0f} {y+h}C{w*k+8:.0f} {y+h*.6:.0f} {w*k+20:.0f} {y+h*.3:.0f} {w*k+18:.0f} {y-12}',B,2.4,'#1c1c1c')
    g+=path('M22 120C26 150 26 180 20 206',B,2.6)+path('M34 208C34 196 44 192 54 200',B,2.4)+path('M92 60C76 84 66 120 70 160',C,2)
    o+=both(g)
    # 臉
    o+=half('M0 -262C22 -264 40 -272 54 -294C74 -340 100 -388 134 -436C158 -372 162 -306 146 -246C156 -214 176 -190 196 -172C166 -164 140 -146 120 -128C126 -112 126 -104 122 -94C92 -92 66 -70 44 -50C28 -36 14 -32 0 -32',A,6.4,grad((0,-430),(0,-30),'#303030','#0c0c0c'))
    g=path('M76 -290C92 -328 108 -360 126 -386C138 -344 138 -300 126 -262C110 -258 92 -268 76 -290Z',B,2.6,'#3a3a3a')+path('M32 -176C50 -206 84 -218 114 -214C100 -184 66 -164 32 -176Z',A,3,'#fff')+path('M22 -206C50 -238 84 -246 118 -240',A,4.6)
    g+=path('M12 -160C20 -120 20 -90 12 -68',B,2.2)+path('M0 -52C14 -50 30 -58 42 -72',B,2.6)+path('M140 -196C120 -176 100 -164 84 -160',C,2)+path('M112 -136C96 -124 82 -112 74 -100',C,2)
    o+=both(g)+path('M-14 -72Q0 -80 14 -72Q8 -56 0 -54Q-8 -56 -14 -72Z',A,2.4,A)+f'<g transform="translate(0 -206)">{flame(46,24,A,2.8)}</g>'
    return out,mid,o
# ---------- 月璃・燭龍 ----------
def sun(R,s=A):return rep(12,lambda i,a:at(a,R,path('M-7 0Q-3 -10 0 -24Q3 -10 7 0Z' if i%2==0 else 'M-4 0L0 -13L4 0Z',s,1.8,'#444')))+circ(R-3,s,3.2,fill='#000')+circ(R*.55,B,2)+dot(R*.26,(0,0))
def moon(R,s=A):return path(f'M{R*.2} {-R}A{R} {R} 0 1 0 {R*.2} {R}A{R*.78} {R*.78} 0 1 1 {R*.2} {-R}Z',s,3.4,'#555')
def yueli():
    o=frame()
    # 外圈：日芒與月相，尖拱花格相連
    def arch(i,a):
        g=both(path('M-1 34C-1 0 14 -22 0 -40',B,2.4))+path('M-29 36V6C-29 -14 -14 -32 0 -46C14 -32 29 -14 29 6V36',A,3.4)+path('M-20 36V8C-20 -6 -10 -18 0 -30C10 -18 20 -6 20 8V36',C,1.8)+dot(4,(0,6))+dot(2.8,(-29,-34),B)
        return at(a,894,g)
    o+=rep(84,arch)
    def orb(i,a):
        return seal(a,896,80,sun(38)+rep(24,lambda j,b:dot(2.2,P(64,b),B)),9) if i%2==0 else seal(a,896,62,moon(36)+dot(5,(22,0))+rep(16,lambda j,b:dot(2,P(48,b),C)),7)
    out=o+rep(12,orb)
    # 中圈：玫瑰花窗
    o=circ(806,C,F)
    rot=lambda a,b:f'<g transform="rotate({math.degrees(a):.2f})">{b}</g>'
    def lancet(i,a):
        g=path('M-172 -640C-168 -716 -96 -776 0 -808C96 -776 168 -716 172 -640','#000',20,'#050505')+path('M-172 -640C-168 -716 -96 -776 0 -808C96 -776 168 -716 172 -640',A,7)+path('M-152 -640C-148 -706 -86 -756 0 -786C86 -756 148 -706 152 -640',C,2)
        return rot(a,g)
    o+=rep(12,lancet,.5)
    def rose(i,a):
        g=rep(6,lambda j,b:rot(b,path('M0 -10C18 -20 20 -38 0 -50C-20 -38 -18 -20 0 -10Z',A if j%2==0 else B,2.4,'#262626')))+circ(56,A,4)+circ(48,C,1.8)+dot(6,(0,0))
        v=both(path('M66 58C76 24 74 -6 60 -30',A,3.4)+path('M84 62C96 26 94 0 82 -18C74 -30 62 -24 68 -14',B,2.6))
        return at(a,716,v+circ(62,'none',0,fill='#000')+g+path('M0 -62L8 -74L0 -86L-8 -74Z',A,2,'#888'))
    o+=rep(12,rose,.5)+rep(12,lambda i,a:circ(18,A,4,P(792,a),'#000')+at(a,792,path('M0 -12L4 -4L12 0L4 4L0 12L-4 4L-12 0L-4 -4Z',A,1.4,A)))
    o+=hub()+rep(72,lambda i,a:(circ(11,A,3,P(599,a),'#000')+dot(4.6,P(599,a))) if i%6==0 else at(a,599,path('M-9 10V0C-9 -6 -4 -9 0 -12C4 -9 9 -6 9 0V10',B,1.8)))
    mid=o
    # 燭龍：蛇身盤繞，中央豎瞳
    o=rep(24,lambda i,a:rot(a,path('M-9 -178Q-4 -196 0 -228Q4 -196 9 -178Z' if i%2==0 else 'M-6 -178L0 -204L6 -178Z',B,2.2,'#333')))+circ(172,A,5,fill='#050505')+circ(160,C,2)
    o+=half('M0 -150C70 -108 118 -52 128 0C118 52 70 108 0 150',A,5,'#0c0c0c')+circ(82,A,4,fill='#1c1c1c')+circ(70,C,2)+rep(36,lambda i,a:line([P(38,a),P(68 if i%2 else 78,a)],s=C,w=1.7))
    o+=path('M0 -76C22 -40 22 40 0 76C-22 40 -22 -40 0 -76Z',A,3.6,'#fff')
    T=1.3;c=[];n=260
    for i in range(n+1):
        t=i/n;a=rad(-38)-T*2*pi*(1-t);r=512-178*t;c.append((r*sin(a),-r*cos(a)))
    c=[(x,y,atan2(c[min(n,i+1)][1]-c[max(0,i-1)][1],c[min(n,i+1)][0]-c[max(0,i-1)][0])) for i,(x,y) in enumerate(c)]
    W=lambda t:52*min(1,t*2.6)**.8+1
    # 背鰭火焰
    for i in range(26,n-14,9):
        x,y,h=c[i];v=W(i/n);px,py=x+sin(h)*v*.9,y-cos(h)*v*.9
        o+=f'<g transform="translate({px:.1f} {py:.1f}) rotate({math.degrees(h):.1f})">'+path('M-16 6C-20 -10 -30 -18 -44 -24C-22 -30 4 -20 14 6Z',B,2.4,'#2a2a2a')+'</g>'
    o+=line([k[:2] for k in c],s='#000',w=112)+ribbon(c,W,A,6,'#0e0e0e')
    for i in range(10,n-4,3):
        x,y,h=c[i];v=W(i/n);odd=(i//3)%2;L=9.5
        for k in((-.78,-.39,0,.39,.78) if odd else (-.585,-.195,.195,.585)):
            px,py=x-sin(h)*v*k,y+cos(h)*v*k;u=v*.195;q=lambda al,ac:f'{px+cos(h)*al-sin(h)*ac:.1f} {py+sin(h)*al+cos(h)*ac:.1f}'
            o+=path(f'M{q(0,u)}C{q(-L,u*.9)} {q(-L*1.7,u*.4)} {q(-L*1.9,0)}C{q(-L*1.7,-u*.4)} {q(-L,-u*.9)} {q(0,-u)}',B,1.9,'#2a2a2a' if odd else '#111')
    o+=line([(x+sin(h)*W(i/n),y-cos(h)*W(i/n)) for i,(x,y,h) in enumerate(c)],s=A,w=6)+line([(x-sin(h)*W(i/n),y+cos(h)*W(i/n)) for i,(x,y,h) in enumerate(c)],s=A,w=6)
    # 龍首：側面，鬃毛後揚
    x,y,h=c[-1];g=''
    for q,a,b,w in(((-190,-96),(-60,-40),(-120,-104),16),((-214,-40),(-70,-20),(-140,-60),17),((-206,34),(-70,16),(-140,20),16),((-160,92),(-50,40),(-100,90),14)):
        k=bez((0,0),a,b,q);g+=ribbon(k,lambda t,w=w:w*min(1,t*2+.4)*(1-t)**.7+.6,A,3,grad((0,0),q,'#111','#4a4a4a'))
    for q,a,b in(((-150,-150),(-20,-70),(-60,-150)),((-96,-168),(10,-80),(-20,-150))):
        g+=ribbon(bez((14,-30),a,b,q),lambda t:11*(1-t)**.7+.8,A,3.4,'#333')
    g+=path('M-40 -46C0 -66 40 -58 64 -40C96 -40 128 -30 150 -12C160 -2 158 10 146 14C120 16 96 20 78 30C98 40 118 42 134 38C120 60 84 68 54 58C20 60 -20 58 -40 44C-52 16 -52 -18 -40 -46Z',A,5.4,'#161616')
    g+=path('M30 -22C48 -36 66 -34 78 -22C64 -12 44 -10 30 -22Z',A,2.6,'#fff')+path('M22 -34C44 -50 66 -48 84 -34',A,3.6)+path('M146 14C116 14 92 18 70 28',B,2.4)+circ(4,A,2,(136,-6))+path('M100 26L104 12L110 24M118 24L122 12L128 20',A,2.2)
    g+=ribbon(bez((140,-8),(184,-24),(180,-58),(214,-58)),lambda t:4*(1-t)+.7,A,2,A)+ribbon(bez((136,20),(190,30),(196,84),(240,70)),lambda t:4*(1-t)+.7,A,2,A)
    o+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({math.degrees(h):.1f}) scale(1.42)">{g}</g>'
    return out,mid,o

# ---------- 海瀾・文鰩 ----------
def hailan():
    o=frame()
    # 外圈：連續捲浪
    def wave(i,a):
        g=path('M-60 34C-46 0 -20 -30 12 -32C36 -33 46 -12 32 0C22 8 10 0 16 -9',A,4)+path('M-46 36C-34 10 -14 -12 8 -16',B,2.4)+path('M-28 38C-14 18 6 10 24 14C40 18 50 28 58 36',B,2.4)+path('M-8 40C6 28 22 26 38 38',C,1.8)
        return at(a,894,g+dot(3.4,(44,-28))+dot(2.4,(56,-14),B)+dot(2,(38,-40),B))
    o+=rep(42,wave)
    drop=lambda k:path(f'M0 {-34*k:.0f}C{10*k:.0f} {-14*k:.0f} {22*k:.0f} {-2*k:.0f} {20*k:.0f} {12*k:.0f}C{18*k:.0f} {30*k:.0f} {-18*k:.0f} {30*k:.0f} {-20*k:.0f} {12*k:.0f}C{-22*k:.0f} {-2*k:.0f} {-10*k:.0f} {-14*k:.0f} 0 {-34*k:.0f}Z',A,3.4,'#262626')
    def pearl(i,a):
        if i%2:return seal(a,896,48,circ(26,B,2.4)+circ(12,A,2.4)+path('M-16 -10Q-10 -20 0 -20',A,3),6.5)
        return seal(a,896,80,drop(1.3)+path('M-12 18Q-6 28 6 26',A,3)+rep(18,lambda j,b:circ(4,B,1.8,P(58,b))),9)
    out=o+rep(12,pearl)
    # 中圈：相扣的漣漪圓，內為青海波
    o=circ(806,C,F)
    rot=lambda a,b:f'<g transform="rotate({math.degrees(a):.2f})">{b}</g>'
    for ph,s,w in((.5,B,4),(0,A,8)):
        for i in range(6):
            a=(i+ph)*2*pi/6;p=P(470,a);o+=circ(336,'#000',w+16,p)+circ(336,s,w,p)+circ(318 if ph==0 else 322,C,1.9,p)
    def fan(i,a):
        g=''
        for yy,xs in((0,(-46,46)),(34,(-92,0,92))):
            for x in xs:
                for r,s,w in((44,A,3),(31,B,2.2),(18,C,1.8)):g+=path(f'M{x-r} {yy}A{r} {r} 0 0 1 {x+r} {yy}',s,w,'#0a0a0a')
        return at(a,690,g+f'<g transform="translate(0 -64)">{drop(.6)}</g>')
    o+=rep(12,fan,.5)+rep(12,lambda i,a:circ(19,A,4.2,P(794,a),'#000')+dot(7,P(794,a)))
    o+=hub()+rep(60,lambda i,a:(circ(12,A,3,P(599,a),'#000')+dot(5,P(599,a))) if i%5==0 else at(a,599,path('M-14 6C-6 6 -6 -8 2 -8C10 -8 10 2 4 2',B,1.9)))
    mid=o
    # 文鰩：俯視，扇狀胸鰭如翼
    o=''.join(circ(r,C,1.8) for r in(300,340,380))
    def fin(p0,p1,tips,rr,s=A,sc=.18,wd=3.6):
        """鰭：根部 p0→p1 之間發出鰭條，尖端之間以內凹弧相連。"""
        n=len(tips);roots=[(p0[0]+(p1[0]-p0[0])*i/(n-1),p0[1]+(p1[1]-p0[1])*i/(n-1)) for i in range(n)]
        cs=[bez(r,(r[0]+(t[0]-r[0])*.4,r[1]+(t[1]-r[1])*.1-rr),(r[0]+(t[0]-r[0])*.75,r[1]+(t[1]-r[1])*.55-rr*.7),t,40) for r,t in zip(roots,tips)]
        d='M'+'L'.join(f(k[:2]) for k in cs[0])
        for i in range(1,n):
            a,b=tips[i-1],tips[i];m=((a[0]+b[0])/2,(a[1]+b[1])/2);q=(m[0]+(roots[i][0]-m[0])*sc,m[1]+(roots[i][1]-m[1])*sc);d+=f'Q{f(q)} {f(b)}'
        d+='L'+'L'.join(f(k[:2]) for k in reversed(cs[-1]))+'Z'
        g=path(d,'#000',18)+path(d,s,5,grad(p0,tips[n//2],'#070707','#3c3c3c'))
        for i in range(n-1):
            for u in(.33,.67):g+=line([(cs[i][k][0]*(1-u)+cs[i+1][k][0]*u,cs[i][k][1]*(1-u)+cs[i+1][k][1]*u) for k in range(6,36)],s=C,w=1.6)
        for c in cs[1:-1]:g+=ribbon(c,lambda t:4*(1-t)+.8,s,1.6,s)
        for u,w in((.55,2.2),(.76,2.2)):
            k=int(40*u);g+=line([c[k][:2] for c in cs],s=B,w=w)
        return g+ribbon(cs[0],lambda t:9*(1-t)+1.4,A,3,'#888')
    g=fin((6,290),(8,372),[(352,424),(282,470),(206,484),(134,466),(70,428)],-40,A,.34)
    g+=fin((44,90),(30,180),[(262,250),(226,276),(180,286),(130,276)],14,B,.2)
    g+=fin((58,-262),(58,20),[P(556,rad(70)),P(520,rad(79)),P(462,rad(88)),P(396,rad(97)),P(326,rad(107)),P(254,rad(119)),P(186,rad(134))],96,A,.15)
    o+=both(g)
    o+=half('M0 -500C20 -468 52 -420 68 -350C86 -270 84 -150 66 -30C52 80 32 210 18 320C14 350 8 376 0 386',A,6.6,grad((0,-480),(0,380),'#383838','#0c0c0c'))
    g=''
    for j in range(17):
        y=-262+j*34;w=[70,72,73,72,70,66,62,57,52,47,42,37,32,28,24,20,17][j]
        for k in range(3 if w>30 else 2):
            u=w/(3 if w>30 else 2)*.92;x=u*k+(0 if j%2 else -u/2)
            if x+u<=w+2 and x>=-1:g+=path(f'M{x:.0f} {y}C{x:.0f} {y+18} {x+u*.3:.0f} {y+28} {x+u/2:.0f} {y+32}C{x+u*.7:.0f} {y+28} {x+u:.0f} {y+18} {x+u:.0f} {y}',B,2,'#222')
    g+=path('M30 -372C42 -396 58 -386 58 -364C50 -348 34 -352 30 -372Z',A,3,'#fff')+path('M0 -292C28 -290 56 -300 74 -322',A,4)+path('M0 -276C28 -274 58 -284 76 -302',B,2.2)+path('M10 -462C22 -440 34 -424 46 -414',B,2.6)+path('M0 -480V-452',B,2.4)
    o+=both(g)+path('M0 -404L12 -372L0 -330L-12 -372Z',A,3,'#666')
    return out,mid,o

# ---------- 石破・旋龜 ----------
def shipo():
    o=frame()
    # 外圈：六角甲片相嵌，間以碎岩
    def tile(i,a):
        g=poly(6,40,A if i%2==0 else B,3.6,'#080808')+poly(6,27,C,1.9)+poly(6,14,B,2.2,'#333')
        return at(a,894,g)
    o+=rep(72,tile)
    o+=rep(72,lambda i,a:at(a,938,path('M-12 0L-4 -11L9 -7L13 4L2 9Z',B,1.9,'#2c2c2c'))+at(a,851,path('M-10 0L-2 -8L10 -4L8 6L-4 7Z',B,1.9,'#2c2c2c')),.5)
    def boss(i,a):
        c=P(896,a);R=86 if i%2==0 else 58;ph=.5
        g=poly(6,R+14,'none',0,'#000',ph)+poly(6,R,A,9 if i%2==0 else 6.5,'#000',ph)+poly(6,R-13,C,2.2,'none',ph)
        g+=(rep(6,lambda j,b:line([P(24,b+pi/6),P(R-15,b+pi/6)],s=B,w=2.4))+poly(6,44,B,2.4,'none',ph)+poly(6,25,A,4,'#555',ph)) if i%2==0 else poly(6,26,A,3,'#555',ph)
        return at(a,896,g)
    out=o+rep(12,boss)
    # 中圈：巨石齒輪與六方巨環
    o=circ(806,C,F)
    def slab(i,a):
        d='M-128 -640L-150 -716L-104 -786L-30 -800L30 -800L104 -786L150 -716L128 -640'
        g=path(d,'#000',18,'#050505')+path(d,A if i%2==0 else B,7 if i%2==0 else 5)+path('M-108 -640L-128 -712L-92 -768L-26 -782L26 -782L92 -768L128 -712L108 -640',C,2)
        g+=path('M0 -782V-748L-34 -724L-20 -690L-46 -664M-34 -724L-74 -734L-96 -768M0 -748L40 -730L62 -748L92 -742M40 -730L34 -694L62 -668',B,2.6)+f'<g transform="translate(0 -706)">{poly(6,17,A,3.2,"#444")}</g>'+dot(3.4,(-74,-734))+dot(3.4,(62,-748))
        return f'<g transform="rotate({math.degrees(a):.2f})">{g}</g>'
    o+=rep(6,slab,.5)+rep(6,slab)
    for i in range(12):
        a=(i+.5)*2*pi/12;o+=at(a,770,poly(4,24,A,4,'#000')+poly(4,11,A,2,'#ccc'))
    o+=hub()+rep(60,lambda i,a:at(a,599,poly(6,13,A,3,'#000')+poly(6,5,A,1.6,A)) if i%5==0 else at(a,599,path('M-13 -8H13V8H-13Z',B,1.9,'#1c1c1c')))
    mid=o
    o=rays(60,440,462,480)
    # 四足與蛇尾
    g=''
    for th,L in((50,1),(128,1)):
        d=P(1,rad(th));c=bez((d[0]*230,d[1]*230),(d[0]*320+ (0),d[1]*330),(d[0]*400,d[1]*410+(-26 if th<90 else 26)),(d[0]*478,d[1]*478),40)
        W=lambda t:58+10*sin(pi*t)-6*t;g+=line([k[:2] for k in c],s='#000',w=136)
        x,y,h=c[-1]
        for k in(-.78,-.27,.27,.78):
            px,py=x-sin(h)*54*k,y+cos(h)*54*k;hh=h+k*.42;g+=ribbon(bez((px,py),(px+cos(hh)*34,py+sin(hh)*34),(px+cos(hh)*54,py+sin(hh)*54),(px+cos(hh+.25*(1 if k>0 else -1))*82,py+sin(hh)*82),20),lambda t:15*(1-t)**.75+.8,A,3.4,'#7a7a7a')
        g+=ribbon(c,W,A,6,'#101010')+circ(0,A,1)
        for i in range(8,40,7):
            x,y,h=c[i]
            for k in(-.6,-.2,.2,.6):
                px,py=x-sin(h)*60*k,y+cos(h)*60*k;g+=f'<g transform="translate({px:.0f} {py:.0f}) rotate({math.degrees(h):.0f})">{poly(6,13,B,2,"#262626")}</g>'
    o+=both(g)
    c=bez((0,290),(-30,470),(110,540),(250,452),90);W=lambda t:30*(1-.55*t);o+=line([k[:2] for k in c],s='#000',w=78)+ribbon(c,W,A,5,'#141414')
    for i in range(8,84,4):x,y,h=c[i];v=W(i/90);o+=path(f'M{x-sin(h)*v:.1f} {y+cos(h)*v:.1f}Q{x-cos(h)*11:.1f} {y-sin(h)*11:.1f} {x+sin(h)*v:.1f} {y-cos(h)*v:.1f}',B,2.2)
    x,y,h=c[-1];o+=f'<g transform="translate({x:.0f} {y:.0f}) rotate({math.degrees(h):.0f})">'+path('M-12 -15C4 -26 30 -24 50 -8C58 -2 58 4 50 10C30 25 4 26 -12 15Z',A,4.4,'#2a2a2a')+dot(4,(22,-9))+dot(4,(22,9))+path('M54 0H74L84 -8M74 0L84 8',A,2.4)+'</g>'
    # 鳥首
    hd=half('M0 -556C12 -528 24 -506 44 -486C70 -462 74 -426 64 -392C62 -364 66 -330 78 -290L0 -280',A,6.2,grad((0,-550),(0,-300),'#3a3a3a','#101010'))
    hd+=both(path('M22 -440C34 -460 54 -458 58 -440C50 -426 32 -426 22 -440Z',A,3,'#fff')+path('M14 -462C30 -484 50 -482 64 -462',A,4)+path('M0 -480C16 -478 30 -482 42 -490',B,2.6)+''.join(path(f'M4 {y}Q18 {y+16} 32 {y}Q46 {y+16} 60 {y}',B,2.1) for y in(-396,-370,-344)))+path('M0 -548V-484',B,2.6)
    o+=f'<g transform="translate(0 118) scale(1.22)">{hd}</g>'
    # 龜甲
    sh=[(300*sin(t)*(1-.05*cos(2*t)),-322*cos(t)) for t in [i*2*pi/120 for i in range(120)]];big=lambda k:[(x*k,y*k) for x,y in sh]
    o+=line(sh,True,s='#000',w=22,fill='#000')+line(sh,True,s=A,w=10,fill='#080808')+line(big(.955),True,s=C,w=2.2)+line(big(.84),True,s=A,w=4.6)
    for i in range(24):p,q=big(.955)[i*5],big(.84)[i*5];o+=line([p,q],s=B,w=3)
    inner=big(.84);hexv=lambda cy,w=66,hh=58:[(0-w*.55,cy-hh),(w*.55,cy-hh),(w,cy),(w*.55,cy+hh),(-w*.55,cy+hh),(-w,cy)]
    ys=(-212,-106,0,106,212)
    def scute(ps):
        cx=sum(p[0] for p in ps)/len(ps);cy=sum(p[1] for p in ps)/len(ps);k=lambda u:[(cx+(x-cx)*u,cy+(y-cy)*u) for x,y in ps]
        return line(ps,True,s=A,w=5,fill='#141414')+line(k(.76),True,s=B,w=2.4)+line(k(.54),True,s=C,w=2)+line(k(.3),True,s=A,w=2.6,fill='#666')+''.join(line([p,q],s=C,w=1.7) for p,q in zip(k(.76),k(.3)))
    hs=[hexv(y,70,53) for y in ys]
    def rim(y,m):
        t=math.acos(max(-1,min(1,-y/(322*.84))));return (m*300*.84*sin(t)*(1-.05*cos(2*t)),y)
    for m in(1,-1):
        e=[-256,-140,0,140,256]
        for i in range(4):
            a,b=hs[i],hs[i+1];R=lambda p:(m*abs(p[0]),p[1])
            o+=scute([R(a[2]),R(a[3]),R(b[2]),rim(e[i+1]*1.0,m),rim((e[i]+e[i+1])/2,m),rim(e[i],m)])
    for hx in hs:o+=scute(hx)
    return out,mid,o
HERO={'shenting':shenting,'baizhi':baizhi,'yueli':yueli,'hailan':hailan,'shipo':shipo}
def write(n):
    lib.defs.clear();parts=HERO[n]()
    for k,b in zip(('outer','middle','beast'),parts):
        open(f'{n}_{k}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-1024 -1024 2048 2048"><defs>{"".join(lib.defs)}</defs><rect x="-1024" y="-1024" width="2048" height="2048" fill="#000"/>{b}</svg>')
