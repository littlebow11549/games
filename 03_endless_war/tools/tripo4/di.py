"""Dijiang. Anatomical branches in Tripo rest space, angles in degrees.
The faceless mirror is anchored to the trunk. Accessory sockets have no
influence on body weights. Their local translations never move the game root.
"""
from math import sin, cos, radians, pi
import numpy as np
from scipy.sparse import coo_matrix, diags

# Three hip -> hock -> talon chains on each side, from center outward.
LEGS = (((.058,.333,.037),(.087,.203,.070),(.112,.103,.147)),
        ((.121,.344,.036),(.171,.240,.065),(.244,.149,.114)),
        ((.175,.366,.021),(.259,.296,.038),(.333,.216,.056)))
WINGS = (((.164,.662,.038),(.281,.736,-.030),(.382,.825,-.112)),
         ((.165,.526,.040),(.289,.490,-.054),(.394,.423,-.147)))
# Azimuth in clock-face plane from twelve o'clock, radius, height.
SHARDS = ((-36,.394,.116),(31,.404,.126),(-79,.420,.089),
          (73,.418,.088),(-112,.417,.116),(117,.414,.119))
CLOCK_Y = .606

def ramp(a,b,x):
    v=np.clip((x-a)/(b-a),0,1)
    return v*v*(3-2*v)

def mount(p):
    """Wrap the outer ends away from camera around the guardian's flank."""
    q=p.copy()
    q[:,2]-=.43*p[:,0]**2
    return q

def rig(r):
    r.float=True
    p=r.p
    x,y,z=p.copy().T
    ax=abs(x)
    # Deepen the core and talons, minimizing changes to the feather profile.
    trunk=ramp(.33,.10,ax)*ramp(.24,.46,y)
    p[:,2]=z*(1.11+.19*trunk)
    r.bone('root',None,(0,0,0))
    r.bone('Heart','root',(0,.55,.042))
    r.bone('Corona','Heart',(0,.731,.029))
    # Taper weights between contiguous pivots. Segmentation uses voids
    # between the silhouettes; Z separates overlapping tail and primaries.
    arm=ramp(.134,.220,ax)*np.maximum(ramp(.386,.414,y),ramp(-.017,-.036,z))
    top=ramp(.579,.601,y)
    n=len(p)
    masks={}
    for side,s in [('L',1),('R',-1)]:
        half=(x*s>0)
        for i,line in enumerate(WINGS):
            name=side+('Upper' if not i else 'Lower')
            base=arm*half*(top if i==0 else 1-top)
            dist=ax+(.47 if not i else -.43)*(y-line[0][1])
            joint=ramp(.210,.386,dist)
            tip=ramp(.398,.529,dist)
            parent='Heart'
            for suf,loc,w in zip(('Fan','Elbow','Primary'),line,(1-joint,joint-tip,tip)):
                r.bone(name+suf,parent,(s*loc[0],loc[1],loc[2]))
                masks[name+suf]=w*base
                parent=name+suf

        # The inner and middle legs nearly touch at Y=.23. Sample the
        # valley between them, not a Voronoi plane through their toes.
        b1=np.interp(y,[.06,.14,.175,.21,.237,.26,.28,.30,.334],
                       [.21,.172,.131,.132,.133,.133,.116,.083,.071])
        b2=np.interp(y,[.10,.14,.18,.21,.24,.26,.28,.31,.34],
                       [.340,.323,.292,.277,.236,.226,.222,.202,.159])
        for i,line in enumerate(LEGS):
            name=side+('Inner','Mid','Outer')[i]
            lo=(ax<b1,(ax>=b1)&(ax<b2),ax>=b2)[i]
            base=half*lo*(1-arm)*ramp(line[0][1]+.034,line[0][1]-.061,y)
            knee=ramp(line[1][1]+.062,line[1][1]-.051,y)
            tip=ramp(line[2][1]+.037,line[2][1]-.020,y)
            parent='Heart'
            for suf,loc,w in zip(('Hip','Hock','Claw'),line,(1-knee,knee*(1-tip),knee*tip)):
                r.bone(name+suf,parent,(s*loc[0],loc[1],loc[2]))
                masks[name+suf]=w*base
                parent=name+suf
    core=np.clip(1-sum(masks.values()),0,1)
    masks['Corona']=core*ramp(.715,.808,y)
    masks['Heart']=core-masks['Corona']
    # Smooth against topology, not 3D neighbors that may be on another foot.
    i=r.f.ravel()
    j=r.f[:,[1,2,0]].ravel()
    w=1/np.maximum(.007,np.linalg.norm(p[i]-p[j],axis=1))
    a=coo_matrix((w,(i,j)),shape=(n,n)).tocsr()
    a=a+a.T
    a=diags(1/np.maximum(1,np.asarray(a.sum(axis=1)).ravel()))@a
    weights=np.column_stack(list(masks.values()))
    for _ in range(3):
        weights=.52*weights+.48*(a@weights)
    for name,wt in zip(masks,weights.T):
        r.weight(name,wt)
    belt=(0,.390,.184)
    r.bone('Chimes','Heart',(0,.425,.177))
    r.prop('bells','Chimes',center=belt,scale=(.396,.353,.372),transform=mount)
    dial=(0,CLOCK_Y,-.402)
    r.bone('Orrery','root',dial)
    r.bone('Dial','Orrery',dial)
    r.prop('clock','Dial',center=dial,scale=.866)
    r.bone('Orbit','Orrery',dial)
    for i,(angle,radius,h) in enumerate(SHARDS):
        key='Crystal'+str(i)
        a=radians(angle)
        pt=(radius*sin(a),CLOCK_Y+radius*cos(a),dial[2]+.050)
        r.bone(key,'Orbit',pt)
        r.prop('shard',key,center=pt,scale=h,rot=(0,0,-angle))

def pose(clip,u):
    walk=clip=='move'
    loop=clip in ('idle','move')
    special=clip=='skill'
    attack=clip in ('skill','attack')
    die=clip=='death'
    # Bespoke attack envelopes: draw back, freeze, then break into the hit.
    def burst(a,b,c,d):
        return ramp(a,b,u)*ramp(d,c,u)
    charge=burst(0,.326,.365,.495) if attack else 0
    strike=burst(.351,.50,.535,.867) if attack else 0
    follow=burst(.48,.612,.658,1) if attack else 0
    clash=burst(0,.223,.25,.805) if clip=='hit' else 0
    shake=sin(pi*4*u)*burst(.08,.24,.35,1) if clip=='hit' else 0
    shock=burst(0,.207,.214,.62) if die else 0
    fall=ramp(.23,.809,u) if die else 0
    settle=ramp(.66,1,u) if die else 0
    cast=strike if special else 0
    rake=strike-cast
    # Transition clips share the exact neutral phase at both endpoints.
    phase=2*pi*u
    beat=sin(phase)
    sway=cos(phase)-1
    wave=sin(phase-.75)+sin(.75)
    swing=1+.95*walk
    flare=charge if special else 0
    tuck=charge-flare
    turn=360*ramp(.04,.934,u) if special else 0
    R,T={},{}
    T['Heart']=(.014*beat+.018*clash,
                .097+.020*wave+.051*charge-.024*rake+.029*cast+.024*shock-.09*fall-.055*settle,
                -.037*charge+.098*rake+.058*cast-.046*clash-.027*shock)
    R['Heart']=(2*wave+9*walk+10*tuck-10*charge-11*rake+9*cast-14*clash+7*follow+35*fall,
                3*beat+14*charge-12*rake+5*cast-7*clash+3*shake,
                1.9*wave-11*tuck+8*rake+8*clash+4*shake-4*shock+6*fall)
    R['Corona']=(5*wave-10*charge+16*strike-12*follow+15*fall,3*sway,-5*clash)
    T["Chimes"]=(0,.009*fall,.024*fall)
    R['Chimes']=(4*beat+3*strike-15*follow-17*rake+6*shake-12*fall,4*wave+2*charge-2*strike,
                 3*beat+4*clash-5*settle)
    for side,s in [('L',1),('R',-1)]:
        for k,name in enumerate(('Upper','Lower')):
            a=side+name
            d=1-2*k
            p=phase-.67*k+.12*s
            f=sin(p)
            # Recoil travels to the primaries over several frames.
            attack_sweep=(-23*tuck+31*flare-16*cast-28*rake+13*follow)
            R[a+'Fan']=(-d*(2*f+9*charge-6*strike+7*clash),
                        s*(swing*(6*f-2)+attack_sweep+12*clash-26*fall),
                        s*(d*(4.5*f*swing-6*tuck+9*flare+6*rake-5*cast)
                           -3*walk+5*clash-(36 if not k else 14)*fall))
            R[a+'Elbow']=(d*4*sin(p-.67),
                          s*(8*swing*sin(p-.662)+9*charge-17*strike+7*clash-24*fall),
                          s*(d*(4*sin(p-.7)-6*charge+6*follow)-11*fall))
            R[a+'Primary']=(6*d*sin(p-1.18),
                            s*(6*sin(p-1.19)-11*follow+4*clash-12*settle),
                            s*d*(5*sin(p-1.1)-6*follow-10*settle))
        for i,name in enumerate(('Inner','Mid','Outer')):
            a=side+name
            p=phase-.63*i+.31*s+(pi if walk and s<0 else 0)
            f=sin(p)
            R[a+'Hip']=((6+8*walk)*f+12*walk+21*tuck-(42-i*7)*rake-12*cast
                         +11*follow-13*clash-22*fall,
                         s*(4*f+6*tuck-7*rake+5*cast),
                         s*(2+3.5*f+6*charge-6*rake+9*cast+8*fall))
            R[a+'Hock']=(7*sin(p-.73)+9*walk+12*charge-18*rake+15*follow-18*fall,
                          2*s*sin(p-.85),s*(3*sin(p-.95)+3*strike-3*follow))
            R[a+'Claw']=(9*sin(p-1.2)+18*charge-22*strike+24*follow+10*clash+23*settle,
                          s*(5*sin(p-1.3)+9*strike),s*(4*wave-5*strike))
    T['Orrery']=(-.032-.026*flare,.091+.011*beat+.018*charge-.286*fall,
                 -.182*charge-.064*cast-.135*clash-.251*fall-.073*walk)
    R['Orrery']=(-4*beat-74*fall,5*wave-6*charge,2*wave+4*clash-16*fall)
    R['Dial']=(0,0,11*beat+16*tuck-27*rake+turn+8*shake+53*shock-57*fall)
    R['Orbit']=(0,0,-9*wave+21*rake-14*charge-turn)
    for i,(a,_,_) in enumerate(SHARDS):
        k='Crystal'+str(i)
        b=radians(a)
        push=.014*sin(phase+i)-.055*charge+.043*cast+.024*rake-.15*fall
        T[k]=(push*sin(b),push*cos(b),.013*cos(phase+i)+.016*strike)
        R[k]=(9*sin(phase+.4*i),22*cos(phase+.4*i),9*sin(phase+i)+21*strike)
    return R,T
