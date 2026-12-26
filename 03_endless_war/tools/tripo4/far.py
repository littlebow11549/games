import numpy as np,os
from simplify import ids,targets
import simplify, unwrap, bake
from pathlib import Path
import ctypes as C
os.makedirs('far/data',exist_ok=True)
for file in ('project.so','simp.so'):
 Path('far/'+file).symlink_to('../'+file) if not Path('far/'+file).exists() else None
os.chdir('far')
def lod(k):
 a=np.load('../data/'+k+'.npz')
 return a['p'],None,None,a['f']
simplify.read=lod
for k in ids:
 targets[k]=int(targets[k]*.43)
 simplify.simplify(k)
 unwrap.uv(k)
 bake.bake(k)
