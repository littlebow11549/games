import bpy,numpy as np,sys
from mathutils import Vector
from pathlib import Path
from PIL import Image
body=bpy.data.objects['Pug_Captain_Body_Skinned']
print('verts',len(body.data.vertices))
print('images',[(n.image.name,n.image.size[:]) for n in body.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE'])
img=next(n.image for n in body.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and 'basecolor' in n.image.name.lower())
w,h=img.size
a=np.zeros(w*h*4,np.float32);img.pixels.foreach_get(a);a=a.reshape(h,w,4)
# color sampled from front ray of original geometry in rest coords
nx,nz=400,300;xs=np.linspace(-.175,.175,nx);zs=np.linspace(.72,.55,nz)
px=np.zeros((nz,nx,3),np.uint8);depth=np.zeros((nz,nx))
uvs=body.data.uv_layers.active.data
for iz,z in enumerate(zs):
 for ix,x in enumerate(xs):
  hit,p,n,fi=body.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))
  if not hit:continue
  depth[iz,ix]=p.y
  poly=body.data.polygons[fi];l=list(poly.loop_indices)
  if len(l)!=3:continue
  v=[body.data.vertices[body.data.loops[j].vertex_index].co for j in l]
  A,B,C=v;v0=B-A;v1=C-A;v2=p-A;d00=v0.dot(v0);d01=v0.dot(v1);d11=v1.dot(v1);d20=v2.dot(v0);d21=v2.dot(v1);den=d00*d11-d01*d01
  if abs(den)<1e-12:continue
  b=(d11*d20-d01*d21)/den;c=(d00*d21-d01*d20)/den
  uv=uvs[l[0]].uv*(1-b-c)+uvs[l[1]].uv*b+uvs[l[2]].uv*c
  pix=a[min(h-1,max(0,int(uv.y*h))),min(w-1,max(0,int(uv.x*w))),:3]
  px[iz,ix]=np.clip((pix**(1/2.2))*255,0,255)
Image.fromarray(px).save('/tmp/mouthmap.png')
np.savez('/tmp/mouthmap.npz',xs=xs,zs=zs,px=px,depth=depth)
