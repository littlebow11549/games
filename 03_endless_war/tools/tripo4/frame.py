from build import *
for k,yaw in [('kui',-1.02),('pao',-.85),('di',-.26)]:
 all=[]
 for far in (False,True):
  r=Rig(k,far);mod=importlib.import_module(k);mod.rig(r);r.setup()
  for clip in duration:
   xy=[]
   for t in np.linspace(0,1,26):
    p=r.frame(mod,clip,t)[-1]
    xy.append(np.stack([np.cos(yaw)*p[:,0]+np.sin(yaw)*p[:,2],p[:,1]],-1))
   xy=np.concatenate(xy);all.append(xy)
   if not far:print(k,clip,xy.min(0).round(3),xy.max(0).round(3),flush=True)
 all=np.concatenate(all);l=all.min(0);h=all.max(0);print('CAMERA',k,(l+h)/2,max((h-l)/[1.29,1])*.55,flush=True)
