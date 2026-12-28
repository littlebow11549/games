from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
P=Path(__file__).parent; O=P/'materials'; O.mkdir(exist_ok=True)
n=1024
Y,X=np.mgrid[-1:1:complex(n),-1:1:complex(n)]
def norm(a):return np.clip(a/max(1e-9,a.max()),0,1)
def edge(x=X,y=Y):return np.maximum(0,1-(x/.96)**2)**1.4*np.maximum(0,1-(y/.96)**2)**1.4
def save(name,a):
    a=np.uint8(np.clip(a,0,1)*255+.5)
    Image.fromarray(a,'L').save(O/('brave_guy_atmo_'+name+'.png'))
# L02 angled lines through venetian blinds, taper from window to floor.
u=Y-.38*X
bands=np.exp(-((np.sin((u+.10)*np.pi*6))/.40)**2)
save('light_blinds',norm(bands*edge()*np.exp(-((X+.10)/.87)**2)))
# L03 elongated window projection with mullions and shelf silhouette at lower edge.
u=X-.35*Y
p=(1-np.clip(abs(u)/(.78+.10*Y),0,1)**6)*(1-np.clip(abs(Y)/.95,0,1)**3)
p*=1-.80*np.exp(-(u/.023)**2);p*=1-.73*np.exp(-((u-.41)/.024)**2);p*=1-.73*np.exp(-((u+.41)/.024)**2)
p*=1-.72*np.exp(-((Y+.41)/.025)**2)
shelf=(np.exp(-((Y-.61)/.17)**8)*np.exp(-((u+.48)/.18)**8))
p*=1-.90*shelf
save('light_sunset_window',norm(gaussian_filter(p*edge(),4)))
# L05 periodic isolated moonlight pools, sparse canopy holes. Exact opposite pixel edges.
a=np.zeros((n,n));rng=np.random.default_rng(1029)
for i in range(34):
    xx,yy=rng.uniform(-1,1,2);wx,wy=rng.uniform(.045,.15,2);dx=np.minimum(abs(X-xx),2-abs(X-xx));dy=np.minimum(abs(Y-yy),2-abs(Y-yy))
    d=(dx/wx)**2+(dy/wy)**2;a+=rng.uniform(.25,1)*np.exp(-1.8*d)
a=np.maximum(0,norm(a)-.035);a[0,:]=a[-1,:]=(a[0,:]+a[-1,:])/2;a[:,0]=a[:,-1]=(a[:,0]+a[:,-1])/2
save('light_moon_canopy',a)
# L08 convergent slender rays from outer rift to center, falloff at edge.
r=np.hypot(X,Y);theta=np.arctan2(Y,X);a=np.zeros((n,n))
for angle,amp,width in [(0.18,.85,.035),(1.28,.52,.046),(2.15,1,.029),(3.08,.55,.04),(-2.34,.72,.033),(-1.18,.9,.045),(-.55,.5,.025)]:
    d=np.abs(np.arctan2(np.sin(theta-angle),np.cos(theta-angle)))
    a+=amp*np.exp(-(d/(width+.055*(1-r)))**2)*np.maximum(0,1-r)**.8*np.clip(r/.12,0,1)
a+=.33*np.exp(-(r/.16)**2);save('light_rift',norm(a*edge()))
# L10 three narrow forest shafts with distinct axis and naturally feathered terminals.
a=np.zeros((n,n))
for origin,slope,width,strength in [(-.60,.21,.055,.85),(-.12,.34,.085,1),(.42,-.22,.045,.61),(.68,-.34,.04,.40)]:
    dx=X-origin-slope*Y;w=width*(1.0+.45*(Y+1))
    a+=strength*np.exp(-(dx/w)**2)*np.exp(-((Y+.06)/.76)**4)
save('beam_forest',norm(a*edge()))
