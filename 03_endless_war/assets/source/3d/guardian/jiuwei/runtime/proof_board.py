import numpy as np,matplotlib.pyplot as plt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image
import os
D=os.path.dirname(os.path.abspath(__file__))
def section(path,y=.275):
 a=np.load(path);v=a['v'];f=a['f'];t=v[f];mn=t[:,:,1].min(1);mx=t[:,:,1].max(1);t=t[(mn<y)&(mx>y)]
 seg=[]
 for i,j in [(0,1),(1,2),(2,0)]:
  a=t[:,i];b=t[:,j];hit=(a[:,1]-y)*(b[:,1]-y)<0
  d=(y-a[hit,1])/(b[hit,1]-a[hit,1]);p=a[hit]+d[:,None]*(b[hit]-a[hit]);seg.extend(zip(np.flatnonzero(hit),p))
 by={}
 for i,p in seg:by.setdefault(i,[]).append(p)
 pairs=np.array([p for p in by.values() if len(p)==2]);u,idx=np.unique(np.round(pairs.reshape(-1,3),6),axis=0,return_inverse=True);e=idx.reshape(-1,2)
 g=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(u),len(u))).tocsr()
 n,l=connected_components(g,directed=False);out=[]
 for i in range(n):
  if np.sum(l==i)>5:out.append((u[l==i],pairs[l[e[:,0]]==i]))
 return sorted(out,key=lambda p:p[0].mean(0)[2])
fig,axs=plt.subplots(2,2,figsize=(11,10),facecolor='#161b24',layout='constrained')
for ax,source,title in [(axs[0,0],D+'/original40k.npz','Before repair • 10 tail branches'),(axs[0,1],D+'/exported_mesh.npz','Exported GLB • 9 tail branches')]:
 ax.set_facecolor('#222a36');ax.set_aspect('equal');ax.set_xlim(-.33,.33);ax.set_ylim(.03,.60);ax.tick_params(colors='white');ax.set_title(title,color='white',fontsize=15);ax.set_xlabel('X (source units)',color='white');ax.set_ylabel('Z (source units)',color='white')
 for i,(c,pairs) in enumerate(section(source)):
  is_extra=c.mean(0)[2]<.12
  color='#ff6767' if is_extra else '#72f1bb'
  for p in pairs:ax.plot(p[:,0],p[:,2],color=color,lw=1.6)
  label='EXTRA' if is_extra else str(i if 'Before' in title else i+1);x,z=c.mean(0)[[0,2]]
  ax.text(x,z,label,color=color,ha='center',va='center',fontsize=10)
 ax.text(-.315,.057,'Y = 0.275 cross-section',color='#c4cbd4',fontsize=9)
for ax,path,title in [(axs[1,0],D+'/stills_final/back.png','Exported rear orthographic'),(axs[1,1],D+'/stills_final/game.png','Exported 55° gameplay view')]:
 ax.imshow(Image.open(path));ax.axis('off');ax.set_title(title,color='white',fontsize=15)
fig.suptitle('AR-114 JIUWEI • exact nine-tail repair',fontsize=22,color='white')
fig.savefig(D+'/nine_tail_proof.png',dpi=140,facecolor=fig.get_facecolor())
