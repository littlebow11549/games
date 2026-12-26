import sys, numpy as np,xatlas as xa,time
from simplify import targets
def uv(k):
 a=np.load('data/'+k+'.npz');p=a['p'];f=a['f']
 t=time.time();atlas=xa.Atlas();atlas.add_mesh(p,f)
 c=xa.ChartOptions();c.max_iterations=1
 pack=xa.PackOptions();pack.padding=5 if k in ['mini','kui','pao','di'] else 3;pack.resolution=2048 if pack.padding==5 else 512
 atlas.generate(chart_options=c,pack_options=pack)
 I,F,U=atlas[0];print(k,len(I),atlas.chart_count,atlas.width,atlas.height,time.time()-t,flush=True)
 np.savez('data/'+k+'_uv.npz',I=I,F=F,U=U)
if __name__=="__main__":
 for k in sys.argv[1:]:uv(k)
