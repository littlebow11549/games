"""Paoxiao: four planted hoof chains and a separate human torso/arm rig.
Coordinates in the original Y-up, +Z forward EW_TRIPO4_Paoxiao body.
"""
import numpy as np
from scipy.sparse import coo_matrix, csgraph
from math import sin, cos, pi, atan2, hypot, acos, degrees

SIDES = ((1, 'L'), (-1, 'R'))
# Upper, carpus / hock, fetlock. Hind feet are staggered in the source.
LEGS = {
    'FL': (( .063,.376,.280), ( .056,.184,.273), ( .063,.081,.307)),
    'FR': ((-.063,.376,.280), (-.056,.184,.273), (-.063,.081,.307)),
    'HL': (( .083,.392,-.047), ( .121,.202,-.102), ( .165,.081,-.077)),
    'HR': ((-.091,.392,-.066), (-.132,.202,-.130), (-.173,.081,-.125))
}
TAIL = np.array([(-.009,.444,-.179), (-.015,.351,-.232),
                 (.009,.231,-.260), (.100,.154,-.293),
                 (.218,.147,-.331), (.314,.195,-.378),
                 (.300,.291,-.378), (.219,.291,-.356)])

def ramp(x,a,b):
    v = np.clip((x-a)/(b-a),0.,1.)
    return v*v*(3.-2.*v)

def tail_weights(p):
    # Smoothed nearest distances around the hook keep the tip on its own bone.
    dist = []
    for a,b in zip(TAIL,TAIL[1:]):
        ab = b-a
        t = np.clip(((p-a)*ab).sum(1)/np.dot(ab,ab),0,1)
        dist.append(np.square(p-a-t[:,None]*ab).sum(1))
    delta = np.array(dist)
    w = np.exp(-(delta-delta.min(0))/.0027)
    return w/w.sum(0)

def rig(r):
    p = r.p
    x,y,z = p.T
    a = np.abs(x)
    r.bone('root',None,(0,0,0))
    r.bone('barrel','root',(0,.366,.097))
    r.bone('lumbar','barrel',(0,.433,.278))
    r.bone('thorax','lumbar',(0,.544,.28))
    r.bone('neck','thorax',(0,.683,.281))
    r.bone('skull','neck',(0,.772,.295))
    r.bone('mandible','skull',(0,.807,.348))
    r.bone('mane','neck',(0,.717,.180))
    r.bone('flask','barrel',(.127,.458,.304))
    r.prop('vial','flask',center=(.157,.405,.324),scale=.126,rot=(-11,19,24))

    tail = ramp(-z,.158,.235)*ramp(y,.460,.300)
    tail = np.maximum(tail, ramp(-z,.153,.230)*ramp(a,.125,.061)*ramp(y,.49,.35))
    for j,w in enumerate(tail_weights(p)):
        name='curl%d'%j
        r.bone(name,'barrel' if j==0 else 'curl%d'%(j-1),TAIL[j])
        r.weight(name, w*tail)

    rear = (1.-tail)*ramp(y,.411,.244)*ramp(z,.063,.014)
    # Soften over the leg roots, keep the long skirt on the torso.
    front = ramp(y,.399,.233)*ramp(z,.171,.24)*ramp(a,.155,.111)
    for leg,(hip,knee,foot) in LEGS.items():
        for key,parent,pivot in [('thigh','barrel',hip), ('shin','thigh'+leg,knee), ('hoof','shin'+leg,foot)]:
            r.bone(key+leg,parent,pivot)
        sign = 1 if leg[1]=='L' else -1
        w = (front if leg[0]=='F' else rear)*ramp(sign*x,-.031,.031)
        below = ramp(y,knee[1]+.052,knee[1]-.043)
        ank = ramp(y,.116,.063)
        r.weight('thigh'+leg, w*(1-below))
        r.weight('shin'+leg, w*(below-ank))
        r.weight('hoof'+leg, w*ank)
    torso = (1.-front-rear-tail)*ramp(y,.397,.528)*ramp(z,.092,.206)
    # The lower mane overlaps the rump in side projection. Trace only shells
    # connected to the upper neck to avoid pulling the saddle up with the hair.
    region=(y>.50)&(z<.188)
    edges=np.vstack([r.f[:,(k,(k+1)%3)] for k in range(3)])
    edges=edges[region[edges].all(1)]
    net=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(p),len(p)))
    _,part=csgraph.connected_components(net,directed=False)
    fringe=region & np.isin(part,part[region&(y>.59)])
    torso = np.maximum(torso, np.maximum(fringe, ramp(y,.502,.574)*ramp(z,.162,.193)))
    r.weight('barrel', np.maximum(0,1.-front-rear-tail-torso))
    mid = ramp(y,.496,.591)
    neck = ramp(y,.656,.757)
    skull = ramp(y,.729,.796)
    # Ram horns are part of the rigid head, not secondary shoulder motion.
    horns = ramp(a,.092,.145)*ramp(y,.739,.763)
    skull = np.maximum(skull,horns)
    neck = np.maximum(neck,horns)
    mane = ramp(z,.225,.146)*np.maximum(fringe,ramp(y,.532,.625))*ramp(y,.808,.723)*(1.-horns)
    neck = np.maximum(neck,mane)
    jaw = (ramp(z,.350,.378)*ramp(a,.039,.019)*ramp(y,.757,.786)*
           ramp(y-.8295+17.2*np.minimum(a,.017)**2,.00010,-.00020))
    arm = ramp(a,.109,.234)*ramp(y,.547,.63)*ramp(y,.751,.701)*ramp(z,.192,.264)
    arm = np.maximum(arm, ramp(a,.211,.246)*ramp(y,.755,.731)*ramp(y,.549,.619))
    for s,side in SIDES:
        r.bone('upper'+side,'thorax',(s*.152,.653,.276))
        r.bone('fore'+side,'upper'+side,(s*.289,.656,.292))
        r.bone('palm'+side,'fore'+side,(s*.379,.659,.302))
        r.bone('grasp'+side,'palm'+side,(s*.433,.657,.307))
        m = arm*(x*s>0)
        elbow = ramp(a,.255,.317)
        wrist = ramp(a,.352,.4)
        curl = ramp(a,.417,.451)*ramp(y,.715,.688)
        r.weight('upper'+side, m*(1.-elbow))
        r.weight('fore'+side, m*(elbow-wrist))
        r.weight('palm'+side, m*(wrist-curl))
        r.weight('grasp'+side, m*curl)
    trunk = torso*(1.-arm)
    r.weight('lumbar', trunk*(1-mid))
    r.weight('thorax', trunk*mid*(1-neck))
    r.weight('neck', trunk*mid*neck*(1-skull)*(1.-mane))
    r.weight('mane', trunk*mid*neck*(1-skull)*mane)
    r.weight('skull', trunk*mid*neck*skull*(1-jaw))
    r.weight('mandible', trunk*mid*neck*skull*jaw)
    mouth(r)

def blend(u,a,b):
    t = min(1.,max(0.,(u-a)/(b-a)))
    return t*t*(3.-2.*t)

def pulse(u,a,b,c,d):
    return blend(u,a,b)*(1.-blend(u,c,d))

def hoof_chain(rotation,leg,dy,dz,lift,step,curl):
    hip,knee,foot = LEGS[leg]
    # Exactly solve the two rotating leg segments in each sagittal plane.
    # X offsets between bind pivots stay constant. Counterrotate at fetlock.
    def segment(a,b):
        l,m = a[1]-b[1],a[2]-b[2]
        return hypot(l,m),atan2(m,l)
    u,theta = segment(hip,knee)
    v,phi = segment(knee,foot)
    h = hip[1]+dy-foot[1]-lift
    z = hip[2]+dz-foot[2]-step
    reach = min(hypot(h,z),u+v-1e-6)
    ray = atan2(z,h)
    upper = ray + acos(max(-1,min(1,(u*u+reach*reach-v*v)/(2*u*reach))))
    lower = ray - acos(max(-1,min(1,(v*v+reach*reach-u*u)/(2*v*reach))))
    q1 = degrees(upper-theta)
    q2 = degrees(lower-phi)
    rotation['thigh'+leg] = (q1,0,0)
    rotation['shin'+leg] = (q2-q1,0,0)
    rotation['hoof'+leg] = (curl-q2,0,0)

def gait(t):
    duty=.56
    stride=.104
    if t<=duty:
        return 0.,(.5-t/duty)*stride,0.
    w=(t-duty)/(1.-duty)
    lift=sin(pi*w)**2
    # Hermite swing with touchdown/toeoff velocities matching the planted phase.
    s=w*w*(3-2*w)
    return .058*lift, stride*((s-(1.-duty)*w)/duty-.5), 16*sin(2*pi*w)*lift

def pose(clip,u):
    rot={}
    timer=2*pi*u
    breath=sin(timer) if clip=='idle' else 0.
    nod=sin(2*timer) if clip=='idle' else 0.
    stride=sin(timer) if clip=='move' else 0.
    bob=sin(2*timer) if clip=='move' else 0.
    # The left arm signs the spell. The right arm leads the claw strike.
    a = u if clip=='attack' else 0.
    wind=pulse(a,0,.32,.363,.506)
    strike=pulse(a,.352,.491,.535,.831)
    drag=pulse(a,.475,.683,.722,1.)
    g=u if clip=='skill' else 0.
    gather=pulse(g,0,.345,.365,.496)
    cast=pulse(g,.363,.498,.584,.891)
    settle=pulse(g,.59,.80,.82,1.)
    h=u if clip=='hit' else 0.
    recoil=pulse(h,0,.218,.252,.795)
    rebound=pulse(h,.28,.607,.651,1.)
    d=u if clip=='death' else 0.
    spasm=pulse(d,0,.125,.14,.40)
    kneel=blend(d,.129,.60)
    fall=blend(d,.34,.745)
    impact=pulse(d,.62,.738,.752,.923)
    dy=(-.013+.0035*breath-.005*bob-.004*(clip=='move')-.012*wind-.018*strike
        -.010*drag-.029*gather+.006*cast-.009*settle-.014*recoil-.016*rebound
        -.005*spasm-.103*kneel-.018*impact)
    dz=(-.012*wind+.031*strike+.014*drag+.008*gather-.009*cast-.025*recoil+
        .006*rebound-.010*spasm+.037*kneel)
    for leg in LEGS:
        lift=step=curl=0.
        if clip=='move':
            shift={'FL':0., 'FR':.50,'HL':.438, 'HR':.938}[leg]
            lift,step,curl=gait((u+shift)%1.)
        if clip=='death':
            step=(.059 if leg[0]=='F' else -.053)*kneel
        hoof_chain(rot,leg,dy,dz,lift,step,curl)
    pitch=(10-2.9*breath+3*bob+5*int(clip=='move')-17*wind+30*strike+12*drag+
           19*gather-28*cast+9*settle-23*recoil+11*rebound-17*spasm+20*kneel+40*fall+6*impact)
    twist=2*nod+7*stride-24*wind+24*strike+15*drag-6*gather+7*cast+13*recoil-4*rebound+13*fall
    lean=1.3*breath-3*stride+8*wind-10*strike+4*gather-2*cast-9*recoil-8*spasm-18*fall
    rot['lumbar']=(.63*pitch,.63*twist,.55*lean)
    rot['thorax']=(.37*pitch,.37*twist,.45*lean)
    look=14+1.8*nod-3*bob+8*wind-11*strike-7*drag+4*gather-4*cast-8*recoil+14*fall
    rot['neck']=(look*.44,-.24*twist,-.18*lean)
    rot['skull']=(look*.56,-.34*twist+4*breath,-.33*lean)
    rot['mandible']=(2.5+1.4*breath+1.7*bob+12*wind+15*strike+16*gather+19*cast+13*recoil+17*spasm+6*fall,0,0)
    rot['mane']=(-2*nod-3*stride-6*wind+12*strike-9*cast-8*recoil+7*fall,-.17*twist,0.)
    rot['flask']=(1+2*nod+10*bob+6*wind-9*strike-4*drag+4*gather-9*cast+6*recoil-7*kneel,0,
                  3*breath+4*stride+5*strike+7*cast+5*recoil+12*fall)
    for s,side in SIDES:
        lead=float(s<0)
        rot['upper'+side]=(
            s*(-5+3*breath-17*wind+14*strike+12*gather-28*cast+13*fall),
            -s*(23+s*stride*17-29*wind+(58*lead-27*(1-lead))*strike+17*drag+19*gather-28*cast-31*recoil-18*spasm+10*kneel+31*fall),
            s*(-37+3*breath-s*5*bob+(56*lead+12*(1-lead))*wind+(28*lead-6*(1-lead))*strike-21*drag-14*gather+66*cast-8*settle+31*recoil-12*rebound+42*spasm-18*kneel+14*fall))
        rot['fore'+side]=(s*(6-13*wind+12*strike-10*cast),
            -s*(43+2*nod-s*stride*12-17*wind-(26*lead+5)*strike-9*drag+17*gather-29*cast-17*recoil+9*rebound-25*fall),
            s*(55+3*breath+s*7*stride+13*gather-31*cast-34*strike-31*drag-14*recoil-15*spasm-23*kneel-23*fall))
        rot['palm'+side]=(s*(7-12*cast),-s*(4+4*breath+18*wind+15*strike+8*gather-15*cast-8*recoil),s*(12+4*nod+17*gather+15*cast-23*drag-16*recoil-17*fall))
        rot['grasp'+side]=(0,-s*(22+5*breath+12*wind-15*strike+20*gather-21*cast+16*recoil-12*fall),0)
    for i in range(7):
        lag=.023*i
        wave=lambda t:sin(2*pi*t-.55*i)-sin(-.55*i)
        oscillate=(wave(u) if clip in ('idle','move') else 0.)
        flick=pulse(a,.065+lag,.315+lag,.335+lag,.5+lag)-pulse(a,.345+lag,.525+lag,.6+lag,.85+lag)
        flare=pulse(g,.12+lag,.47+lag,.59+lag,.85+lag)
        droop=blend(d,.34+lag,.77+lag)
        rot['curl%d'%i]=(
            (3 if i<2 else 1.7)*oscillate+1.8*flick+4*flare+4*recoil+8*kneel-3*droop,
            (4 if i<3 else 2.4)*oscillate+7*flick+4*flare-6*recoil,
            1.8*oscillate+1.7*flick+5*flare+3*wind+5*kneel-4*droop)
    return rot,{'barrel':(0.,dy,dz)}

def mouth(r):
    """Split the original lip seam. The recessed oral cavity is skinned from
    palate to mandible. No mask, texture swap, or open hole behind the teeth.
    Work on indexed geometry and duplicate only UVs at texture island seams.
    """
    from PIL import Image
    I,F,U = map(np.load(r.path/'pao_uv.npz').get,('I','F','U'))
    P = r.p
    x,y,z = P.T
    signed = y-.8295+17.2*x*x
    raw = I[F]
    inside = ((signed[raw].min(1)<0)&(signed[raw].max(1)>0)&
              (np.abs(x[raw]).min(1)<.018)&(z[raw].max(1)>.37))
    # Sample a shaded, red-brown texel from the native atlas for the throat.
    rgb = np.asarray(Image.open(r.path/'pao_color.jpg').convert('RGB'))
    h,w = rgb.shape[:2]
    s = rgb[1::3,1::3].astype(float)
    b,a = np.unravel_index(np.square(s-[53,25,34]).sum(2).argmin(),s.shape[:2])
    dark = ((3*a+1.5)/w,(3*b+1.5)/h)
    pos=[]; uv=[]; index=[]; faces=[]
    jaw=[]
    def tex(i,texel):
        index.append(i)
        uv.append(texel)
        return len(I)+len(uv)-1
    def split(a,b):
        j,k=I[a],I[b]
        t=signed[j]/(signed[j]-signed[k])
        q=P[j]*(1-t)+P[k]*t
        tc=U[a]*(1-t)+U[b]*t
        active=ramp(abs(q[0]),.0165,.009)*ramp(q[2],.373,.381)
        mixed=r.weights['mandible'][j]*(1-t)+r.weights['mandible'][k]*t
        def row(lower,depth):
            i=len(P)+len(pos)
            delta=np.array([0.,(-1 if lower else 1)*(.00018+.00028*depth),-.006*depth])
            pos.append(q+active*delta)
            jaw.append(mixed*(1-active)+lower*active)
            return tex(i,dark if depth else tc)
        cols=[row(0,0),row(0,1),row(1,1),row(1,0)]
        return cols if signed[j]>0 else cols[::-1]
    for tri in F[inside]:
        signs=signed[I[tri]]>0
        i=np.where(signs!=(sum(signs)>1))[0][0]
        a,b,c=np.roll(tri,-i)
        l=split(a,b); rt=split(a,c)
        faces.extend([(a,l[0],rt[0]),(l[-1],b,c),(l[-1],c,rt[-1])])
        for edge in (l,rt):
            edge[0]=tex(index[edge[0]-len(I)],dark)
            edge[-1]=tex(index[edge[-1]-len(I)],dark)
        for j in range(3):
            faces.extend([(l[j],l[j+1],rt[j+1]),(l[j],rt[j+1],rt[j])])
    r.p = np.vstack([P,pos])
    I=np.r_[I,index]
    F=np.vstack([F[~inside],faces])
    q=r.p[I[F]]
    area=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)
    F=F[(area>1e-14)]
    r.f=I[F]
    r.uvmesh=(I,F,np.vstack([U,uv]))
    for name,weights in r.weights.items():
        extra=jaw if name=='mandible' else 1.-np.array(jaw) if name=='skull' else np.zeros(len(pos))
        r.weights[name]=np.r_[weights,extra]
