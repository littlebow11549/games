"""EW-TRIPO-4: Kui. Bind in the source metre-high +Z-facing neutral stance."""
from math import sin, cos, pi
import numpy as np


def ramp(a, b, x):
    t = np.clip((x-a)/(b-a), 0., 1.)
    return t*t*(3-2*t)


def sash(r):
    # Back clasp follows the rump down from both pre-existing brass buckles.
    # Each sample is x, y, depth in mm. Turn the trim inward at its two notches.
    right = [
        (0,463,345), (15,478,339), (35,487,320), (32,496,321),
        (48,502,304), (65,508,278), (80,516,250), (95,525,226),
        (111,537,219), (122,554,213), (130,568,190), (136,579,154),
        (138,591,93), (141,600,55), (142,605,30),
    ]
    line = [(-x,y,z) for x,y,z in right[:0:-1]] + right
    verts, gold, inset, side = [], [], [], []
    for i,(x,y,z) in enumerate(line):
        # The backing tucks inside the coat. Gold and the enamel stripe share edges.
        for dh,dd in [(12,0),(4,1),(-4,1),(-12,0),(-12,-22),(12,-22)]:
            verts.append((x*.001, (y+dh)*.001, -(z+dd)*.001))
        if not i:
            continue
        for j,faces in enumerate((gold,inset,gold,side,side,side)):
            a = 6*(i-1)+j
            b = 6*(i-1)+(j+1)%6
            faces.extend(((a,a+6,b),(b,a+6,b+6)))
    for name,faces,col in [('Rim',gold,(1.,.803,.437)),('Enamel',inset,(.255,.147,.293)),
                           ('Edge',side,(.56,.302,.125))]:
        r.mesh('Sash'+name,'Chest',np.array(verts),np.array(faces),col)


def rig(r):
    # The limb runs from hoof to pelvis. Its sole is the only standing contact.
    for name,parent,pivot in [
        ('root',None,(0,0,0)), ('Hoof','root',(0,0,.18)),
        ('Cannon','Hoof',(0,.098,.176)), ('Knee','Cannon',(0,.220,.159)),
        ('Hip','Knee',(0,.333,.17)), ('Chest','Hip',(0,.435,.134)),
        ('Neck','Chest',(0,.685,.213)), ('Skull','Neck',(0,.803,.253)),
        ('Jaw','Skull',(0,.85,.326)),
        ('Mane','Neck',(0,.854,.138)), ('Crest','Mane',(0,.815,.002)),
        ('Tufts','Crest',(0,.721,-.123)), ('Withers','Chest',(0,.664,-.106)),
        ('Dock','Chest',(-.018,.432,-.289)), ('Brush','Dock',(-.109,.302,-.327)),
        ('Curl','Brush',(-.202,.205,-.245)), ('Tassel','Curl',(-.154,.189,-.052)),
    ]:
        r.bone(name,parent,pivot)
    p = r.p
    x,y,z = p.T
    ax = np.abs(x)
    w = {}
    # Initial values are regional masks. Split fractionally from each parent
    # so neck/belly relaxation never drags a hoof or the end of the tail.
    def split(child,parent,mask):
        w[child] = w[parent]*mask
        w[parent] = w[parent] - w[child]

    w['Chest'] = np.ones(len(x))
    split('Hip','Chest',ramp(.475,.366,y)*ramp(.056,.096,z)*ramp(.145,.069,ax))
    split('Knee','Hip',ramp(.40,.275,y))
    split('Cannon','Knee',ramp(.283,.167,y))
    split('Hoof','Cannon',ramp(.147,.078,y))

    # The S-shaped terminal plume folds back towards +Z. Its Z changes direction
    # a second time near the tip, so use height alone for the low tufts.
    tail = ramp(.439,.340,y)*ramp(.087,.052,z)*np.maximum(ramp(.35,.287,y),ramp(-.145,-.245,z))
    split('Dock','Chest',tail)
    split('Brush','Dock',ramp(.414,.232,y))
    split('Curl','Brush',np.maximum(ramp(-.33,-.135,z),ramp(.27,.147,y)))
    split('Tassel','Curl',np.maximum(ramp(-.151,-.03,z),ramp(.15,.047,y)))

    # Keep the fixed harness beneath moving layers. Each side has a separate
    # pauldron and pendant, the two crests trail the skull with increasing lag.
    for sign,s in ((1,'L'),(-1,'R')):
        r.bone('Plate'+s,'Chest',(sign*.175,.657,.07))
        r.bone('Pendant'+s,'Chest',(sign*.144,.611,.174))
        r.prop('pendant','Pendant'+s,center=(sign*.155,.556,.18),scale=.239,
               rot=(-9,sign*35,sign*11))
        plate = ramp(.18,.25,x*sign)*ramp(.691,.521,y)*ramp(.32,.418,y)
        split('Plate'+s,'Chest',plate)
    split('Neck','Chest',ramp(.627,.794,y))
    split('Withers','Chest',ramp(.56,.713,y)*ramp(.045,-.123,z))
    split('Mane','Neck',ramp(.202,.056,z))
    split('Crest','Mane',ramp(.115,-.078,z))
    split('Tufts','Crest',ramp(-.045,-.202,z))
    split('Skull','Neck',ramp(.734,.838,y))
    # Lower muzzle, including the chin, pivots below the actual lip line.
    # z gate spares the furry throat and upper lip, X tapers into the cheeks.
    lip = .857 - .282*ax
    mandible = ramp(.314,.362,z)*ramp(.049,.03,ax)*ramp(.001,-.004,y-lip)
    split('Jaw','Skull',mandible)
    # Fold the original lip seam into the mouth, keeping jaw topology and UVs.
    furrow = ramp(.008,.0008,np.abs(y-lip))*ramp(.353,.378,z)*ramp(.037,.023,ax)
    p[:,2] -= .010*furrow
    for name,weights in w.items():
        r.weight(name,weights)
    sash(r)


def pulse(t,start,peak,end):
    # Cosine shoulders keep velocity continuous through the settle.
    if t <= start or t >= end:
        return 0.
    f = (t-start)/(peak-start) if t <= peak else (end-t)/(end-peak)
    return .5-.5*cos(pi*f)


def air(clip,u):
    # One planted hoof stores impulse, assisted by a short aerial phase.
    if clip == 'move' and .22 < u < .67:
        a = (u-.22)/.45
        return .122*4*a*(1-a)
    if clip == 'skill' and .33 < u < .695:
        a = (u-.33)/.365
        return .115*4*a*(1-a)
    return 0.


def pose(clip,u):
    # Coordinates: x pitch toward the field, y heading and z bank. Loading and
    # extension are split across three leg sections, with the cannon planted.
    t = 2*pi*u
    stride = clip=='move'
    flight = pulse(u,.21,.41,.69) if stride else 0.
    charge = pulse(u,0,.31,.475) if clip=='attack' else 0.
    jab = pulse(u,.347,.49,.749) if clip=='attack' else 0.
    recoil = pulse(u,.605,.74,1) if clip=='attack' else 0.
    gather = pulse(u,0,.235,.43) if clip=='skill' else 0.
    call = pulse(u,.217,.475,.69) if clip=='skill' else 0.
    strike = pulse(u,.505,.69,.897) if clip=='skill' else 0.
    hurt = pulse(u,0,.222,.7) if clip=='hit' else 0.
    check = pulse(u,.26,.64,1) if clip=='hit' else 0.
    fall = clip=='death'
    shock = pulse(u,0,.14,.42) if fall else 0.
    roll = ramp(.17,.59,u) if fall else 0.
    bounce = pulse(u,.585,.663,.77) if fall else 0.
    rest = ramp(.59,.92,u) if fall else 0.
    damper = 1.-.935*roll
    rock = sin(t)*damper
    puff = (.5-.5*cos(t))*damper
    preparatory = pulse(u,0,.152,.285) if stride else 0.
    landing = pulse(u,.57,.737,1) if stride else 0.
    hover = flight+call
    load = .65*charge+.94*gather+.80*preparatory+.88*landing+.68*strike+.20*check
    assertive = jab+.80*strike
    stun = hurt+shock
    # Walk cycle starts slightly nose-down and opens during the hop.
    trot = float(stride)
    shin = -26*load+12*hover+11*assertive-12*stun+13*roll
    knee = 48*load-24*hover-10*assertive+4*stun-22*roll
    pitch = (1.15*rock+8*trot-8*charge+20*jab-3.5*recoil+6*gather-11*call+14*strike
             -8*stun+4*check+4*flight+12*roll-6*rest)
    yaw = 1.8*rock+6*charge-4*assertive-12*stun+4*check-8*gather+6*call
    tilt = -1.15*rock-4*charge+3*jab+8*stun-2*check-3*gather+3*call+87*roll-10*bounce+4*rest
    neck = -2*puff-9*charge+8*jab-6*recoil+10*gather-11*call+10*strike-11*stun+7*check+5*rock*trot+5*roll
    toss = -1*rock+9*charge-5*jab+4*recoil+8*gather-11*call+9*strike-9*stun+2*check-3*trot*rock+9*rest
    jaw = (1.4*puff+3*flight+5*charge+18*jab+17*stun+27*call+9*strike+5*roll)
    follow = 6*charge-10*assertive+8*stun-7*check+12*call-7*landing+5*flight
    fan = 1.5*puff+11*jab+9*flight+19*call+5*gather+6*stun+8*shock
    flick = (6*sin(t)+3*(1-cos(t))+10*charge-12*jab+6*recoil+11*flight+
             12*gather-22*call+12*strike+13*stun-8*check)*damper
    lift = 12*load+10*stun+8*charge+14*call+4*flight
    rot = {
        'Hoof':(-11*hover,0.,72*roll-8*bounce),
        'Cannon':(shin+11*hover,0.,0.),
        'Knee':(knee,0.,0.),
        'Hip':(.40*pitch-shin-knee,0.,.27*tilt-19*roll),
        'Chest':(.60*pitch,yaw,.73*tilt-27*roll),
        'Neck':(neck,2*rock+3.5*charge-6*jab+7*stun+13*rest,-.26*tilt*damper),
        'Skull':(toss,2*rock+8*stun+7*rest,2*rock-4*stun),
        'Jaw':(jaw,0.,0.),
        'Mane':(-.33*neck-1.8*rock,.5*flick,0.),
        'Crest':(.52*follow+2*puff,.3*flick,2.0*rock),
        'Tufts':(.65*follow+1.3*rock,-.45*flick,-.24*flick),
        'Withers':(.30*follow+2*puff,.18*flick,0.),
        'Dock':(-lift-.28*flick,.43*flick,-.55*lift-.40*rock+8*roll),
        'Brush':(-.45*lift,.3*flick,-.41*lift-.34*flick),
        'Curl':(4*rock-2*puff-.45*lift,.18*flick,-.15*flick+6*roll),
        'Tassel':(5*rock-.25*flick,.34*flick,-5*puff-.26*flick+6*roll),
    }
    for sign,s in ((1,'L'),(-1,'R')):
        rot['Plate'+s] = (.20*follow,-sign*fan*.48,sign*fan*.74)
        rot['Pendant'+s] = (-4.5-2.*puff-4*rock-7*charge-9*call-5*stun-6*flight,
                            0.,sign*(2.+fan*.24)+1.2*rock)
    return rot, {'Hoof':(.439*roll,0.,0.), 'Hip':(0.,.007*puff-.013*load+.005*hover-.009*stun-.022*roll,0.)}
