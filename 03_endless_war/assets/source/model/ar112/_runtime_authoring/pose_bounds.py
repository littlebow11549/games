import bpy,json,sys,os
sc=bpy.context.scene;r=next(o for o in sc.objects if o.type=='ARMATURE');qa={}
for a in bpy.data.actions:
 r.animation_data.action=a;lo,hi=map(int,a.frame_range);q={o.name:[100,-100] for o in sc.objects if o.type=='MESH'}
 for f in range(lo,hi+1):
  sc.frame_set(f);dep=bpy.context.evaluated_depsgraph_get()
  for o in [o for o in sc.objects if o.type=='MESH']:
   ev=o.evaluated_get(dep);me=ev.to_mesh();zs=[(ev.matrix_world@v.co).z for v in me.vertices];q[o.name][0]=min(q[o.name][0],min(zs));q[o.name][1]=max(q[o.name][1],max(zs));ev.to_mesh_clear()
 qa[a.name]=q
print('BND',json.dumps(qa))
