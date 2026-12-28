import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import sys,json
from pathlib import Path
a=np.load(sys.argv[1]);v=a['v'];f=a['f']
def section(y):
 t=v[f];mn=t[:,:,1].min(1);mx=t[:,:,1].max(1);t=t[(mn<y)&(mx>y)]
 seg=[]
 for i,j in [(0,1),(1,2),(2,0)]:
  a=t[:,i];b=t[:,j];hit=(a[:,1]-y)*(b[:,1]-y)<0
  d=(y-a[hit,1])/(b[hit,1]-a[hit,1]);p=a[hit]+d[:,None]*(b[hit]-a[hit])
  seg.extend(zip(np.flatnonzero(hit),p))
 by={}
 for i,p in seg:by.setdefault(i,[]).append(p)
 pairs=np.array([p for p in by.values() if len(p)==2]);p=pairs.reshape(-1,3)
 u,idx=np.unique(np.round(p,6),axis=0,return_inverse=True)
 e=idx.reshape(-1,2);g=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(u),len(u))).tocsr()
 n,l=connected_components(g,directed=False)
 comps=[u[l==i] for i in range(n) if np.sum(l==i)>5]
 return sorted(comps,key=lambda q: q.mean(0)[2])
for y in [.08,.10,.12,.15,.16,.18,.2,.225,.25,.275,.3,.325,.35,.4,.45]:
 cs=section(y);print(y,len(cs),[(len(c),[round(float(i),3) for i in c.mean(0)[[0,2]]],np.ptp(c,axis=0)[[0,2]].round(3).tolist()) for c in cs])
