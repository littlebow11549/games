import bpy,bmesh,sys,math,json
from mathutils import Vector
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=src)
m=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
bpy.context.view_layer.objects.active=m
# Bisect candidate surfaces in a rear-axis cross-section. Search threshold yielding full, extra low-center branch only.
def part(bm,cut):
 bmesh.ops.bisect_plane(bm,geom=list(bm.faces)+list(bm.edges)+list(bm.verts),dist=1e-7,plane_co=(0,cut,0),plane_no=(0,1,0),clear_inner=False,clear_outer=False)
 rem=set(v for v in bm.verts if v.co.y>cut+1e-6)
 comps=[]
 while rem:
  start=rem.pop();front=[start];comp=[start]
  while front:
   v=front.pop()
   for e in v.link_edges:
    w=e.other_vert(v)
    if w in rem: rem.remove(w);front.append(w);comp.append(w)
  comps.append(comp)
 # central bottom tip seed
 candidates=[c for c in comps if len(c)>10 and any(v.co.y>.31 and v.co.z<.06 and abs(v.co.x-.03)<.055 for v in c)]
 if not candidates: return None,None,[len(c) for c in comps]
 comp=max(candidates,key=len)
 # No cross-contamination (bottom-center x and z); one extra branch only.
 if any(abs(v.co.x-.028)>.095 or v.co.z>.25 for v in comp): return None,None,[len(c) for c in comps]
 bd=set()
 for v in comp:
  for e in v.link_edges:
   w=e.other_vert(v)
   if abs(w.co.y-cut)<1e-5:bd.add(w)
 return comp,bd,[len(c) for c in comps]
for cut in [.09,.10,.105,.11,.115,.12,.125,.13,.14,.15]:
 bm=bmesh.new();bm.from_mesh(m.data)
 comp,bd,sizes=part(bm,cut)
 print('cut',cut,'sizes',sorted(sizes,reverse=True)[:15],'target',len(comp) if comp else None, 'border',len(bd) if bd else None,flush=True)
 if comp and bd and len(bd)>4:
  break
 bm.free()
else: raise RuntimeError('Could not safely isolate low center tenth tail')
bm.verts.index_update();bm.edges.index_update()
uv=bm.loops.layers.uv.active
# sample median ring UVs avoiding discontinuous UV seams; use neighboring white fur from ring
uvs=[loop[uv].uv.copy() for v in bd for loop in v.link_loops if loop.face and not any(w in comp for w in loop.face.verts)]
# choose one ring point on original white fur surface as cap texture; no invented color
samp=uvs[len(uvs)//2] if uvs else Vector((.5,.5))
bmesh.ops.delete(bm,geom=comp,context='VERTS')
edges=[e for e in bm.edges if e.is_boundary and all(v in bd for v in e.verts)]
print('cap boundary',len(edges),flush=True)
if not edges:raise RuntimeError('No cap border found')
# offset center slightly to make a rounded natural fur tuft close to root, no flat artificial patch
center=sum((v.co for v in bd),Vector())/len(bd)
cen=bm.verts.new(center+Vector((0,.012,-.003)))
newfaces=[]
for e in edges:
 try:
  f=bm.faces.new([e.verts[0],e.verts[1],cen]);newfaces.append(f)
  # assign per-border UV from neighboring extant face loop, center average where possible
  for l in f.loops:
   if l.vert==cen:l[uv].uv=samp
   else:
    neigh=[ll for ll in l.vert.link_loops if ll.face not in newfaces]
    l[uv].uv=neigh[0][uv].uv if neigh else samp
 except ValueError:pass
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bmesh.ops.triangulate(bm,faces=list(bm.faces))
bm.to_mesh(m.data);bm.free();m.data.update()
for p in m.data.polygons:p.use_smooth=True
# Save derivative then reduce runtime mesh, retaining source UVs.
bpy.ops.wm.save_as_mainfile(filepath=out)
print('REPAIR',cut,'removed',len(comp),'cap_faces',len(newfaces),'polys',len(m.data.polygons),flush=True)
