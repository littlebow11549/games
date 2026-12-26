"""Stone sentinel. Region skinning in the original wide arm bind pose."""
from math import sin,cos,pi
import numpy as np
def smooth(x):return x*x*(3-2*x)
def zone(a,b,x):return smooth(np.clip((x-a)/(b-a),0,1))

def rig(r):
 x,y,z=r.p.T; ax=abs(x)
 r.bone('root',None,(0,0,0))
 r.bone('Basin','root',(0,.26,-.127))
 r.bone('Plate','Basin',(0,.312,-.034))
 r.bone('Skull','Plate',(0,.338,.232))
 r.bone('Jaw','Skull',(0,.298,.332))
 # The lower ledge of the actual stone beak hinges under the upper jaw.
 lip=y-.294+.15*ax
 mouth=zone(.295,.372,z)*zone(.082,.046,ax)
 r.p[:,2]-=.012*np.exp(-(lip/.0045)**2)*mouth
 arm=zone(.125,.224,ax)*zone(-.067,-.002,z)*np.maximum(zone(.49,.394,y),zone(.235,.32,ax))
 leg=(1-arm)*zone(.005,.095,ax)*zone(-.084,-.155,z)*zone(.34,.19,y)
 head=(1-arm-leg)*zone(.194,.302,z)*zone(.193,.103,ax)*zone(.52,.367,y)
 jaw=zone(.007,-.007,lip)*zone(.316,.369,z)*zone(.08,.05,ax)
 r.weight('Skull',head*(1-jaw));r.weight('Jaw',head*jaw)
 trunk=1-arm-leg-head;front=zone(-.19,.028,z)
 r.weight('Plate',trunk*front);r.weight('Basin',trunk*(1-front))
 for s in [1,-1]:
  side='L' if s==1 else 'R'
  for name,parent,a,b,c in [
   ('Humerus','Plate',.17,.327,.098),('Cuff','Humerus',.269,.31,.107),('Wrist','Cuff',.353,.31,.126),
   ('Digits','Wrist',.414,.31,.15),('Thumb','Wrist',.365,.351,.141),
   ('Thigh','Basin',.15,.258,-.206),('Shank','Thigh',.16,.145,-.25),('Paw','Shank',.166,.067,-.271),
   ('Flag','Basin',.20,.326,-.215)]:
   r.bone(name+side,parent if parent in ('Plate','Basin') else parent+side,(s*a,b,c))
  e=zone(.233,.304,ax);w=zone(.315,.381,ax)
  thumb=zone(.339,.39,y)*zone(.448,.395,ax)
  digits=zone(.389,.444,ax)*(1-thumb)
  knee=zone(.201,.105,y);ankle=zone(.094,.034,y)
  for n,a in [('Humerus',1-e),('Cuff',e-w),('Wrist',w*(1-digits-thumb)),('Digits',w*digits),('Thumb',w*thumb)]:
   r.weight(n+side,arm*(x*s>0)*a)
  for n,a in [('Thigh',1-knee),('Shank',knee-ankle),('Paw',ankle)]:
   r.weight(n+side,leg*(s*x>0)*a)
  r.prop('banner','Flag'+side,(.224*s,.217,-.213),.258,rot=(0,84*s,6*s))

def wave(u,a,b,c):
 return float(zone(a,b,u)*zone(c,b,u))
def pose(clip,u):
 t=2*pi*u
 idle=sin(t) if clip=='idle' else 0
 move=clip=='move';w=sin(t)*move
 prep=wave(u,.01,.34,.51)*(clip in ('attack','skill'))
 strike=wave(u,.31,.52,.87)*(clip=='attack')
 slam=wave(u,.32,.52,.96)*(clip=='skill')
 recoil=wave(u,0,.22,.92)*(clip=='hit')
 fall=float(zone(.07,.76,u))*(clip=='death')
 bounce=wave(u,.58,.77,.99)*(clip=='death')
 leap=wave(u,.13,.32,.51)*(clip=='skill')
 rise=wave(u,.03,.28,.7)*(clip=='death')
 bow=-3*idle-11*prep+11*strike+18*slam-10*recoil+16*fall-5*bounce-14*rise
 yoff=-.025*slam-.12*fall-.014*recoil+.026*rise+.019*bounce
 rot={'Basin':(0,0,0),'Plate':(bow,3*w+6*recoil,-4*w-6*fall),
      'Skull':(1.5*idle-10*prep-8*strike-6*slam+14*recoil+15*fall,-4*w-12*recoil,2*w),
      'Jaw':(2+idle+21*prep+16*strike+12*slam+20*recoil+28*rise+7*fall,0,0)}
 trans={'Plate':(0,yoff,.059*strike-.027*recoil),'Basin':(0,-.049*fall,0)}
 for s in [1,-1]:
  side='L' if s==1 else 'R'
  lift=move*max(0,s*sin(t))**2
  step=move*s*cos(t)
  rot['Thigh'+side]=(-18*step+23*fall,0,6*s*fall)
  rot['Shank'+side]=(23*lift-51*fall,0,0)
  rot['Paw'+side]=(18*step-23*lift+28*fall,0,0)
  trans['Thigh'+side]=(0,.065*lift,0)
  rot['Humerus'+side]=(0,(-17-18*strike+12*prep+10*step+9*fall)*s,(-69+prep*75+strike*32+leap*19-10*slam+20*recoil+41*fall+rise*46+10*lift)*s)
  rot['Cuff'+side]=(0,s*(-7-21*strike-8*prep+7*fall),s*(-10+8*recoil+8*fall))
  rot['Wrist'+side]=(s*6,s*(4+13*prep),s*(3+17*slam-10*recoil))
  rot['Digits'+side]=(0,s*(52+18*prep-22*strike+12*fall),0)
  rot['Thumb'+side]=(0,28*s,-31*s)
  rot['Flag'+side]=(8+6*idle+14*step-18*prep+24*slam+26*strike+61*fall,0,(8+6*recoil+16*fall)*s)
  trans['Humerus'+side]=(s*.023,0,-.013*step)
 return rot,trans

def air(clip,u):return wave(u,.20,.356,.515)*.107 if clip=='skill' else 0

def contacts(r,clip,u,v,m):
 # Solve on the exported topology. The large rigid gauntlets follow shoulder
 # offsets, and the rear paws follow the opposite phase of the weight transfer.
 delta=np.zeros_like(r.piv)
 x,y,z=r.p.T
 release={'attack':wave(u,0,.36,.98),'skill':wave(u,0,.27,.51),'hit':wave(u,0,.25,.97),'death':float(zone(0,.26,u))}.get(clip,0.)
 for sign,suffix in [(1,'L'),(-1,'R')]:
  phase=sign*sin(u*pi*2) if clip=='move' else 0
  foot=(x*sign>0)&(y<.04)
  finger=x*sign>.39
  for part,mask,h,w in [('Thigh',foot,.058*max(phase,0)**2,1. if clip!='death' else 1-release),
                        ('Humerus',finger,.062*max(-phase,0)**2,1-release)]:
   i=r.names.index(part+suffix)
   delta[i]=m[r.parent[i]].T@np.array([0.,w*(h-v[mask,1].min()),0.])
 return delta
