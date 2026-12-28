import bpy,os,sys,math,numpy as np,json
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=D+'/guardian_jiuwei.blend')
m=next(o for o in bpy.context.scene.objects if o.type=='MESH');rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');sc=bpy.context.scene
p=np.array([v.co[:] for v in m.data.vertices]);e=np.array([e.vertices[:] for e in m.data.edges]);L=np.linalg.norm(p[e[:,1]]-p[e[:,0]],axis=1);valid=L>.02;ev=e[valid];L=L[valid]
root=rig.pose.bones['root'];groups={n:{v.index for v in m.data.vertices if any(x.group==m.vertex_groups[n].index and x.weight>.50 for x in v.groups)} for n in ('fore_L_toe','fore_R_toe','hind_L_toe','hind_R_toe')}
# hind/fore toe footprint vertices from actual lowermost geometric points (within 6cm of original ground).
groups={n:np.array(sorted(i for i in ids if p[i,2]<.06),dtype=int) for n,ids in groups.items()}
footLogs={n:[] for n in groups};results={}
for a in bpy.data.actions:
 if a.name not in ['idle','run','wave','heavy','sweep']:continue
 rig.animation_data.action=a;lo,hi=map(int,a.frame_range);rr=[];ratio_max=[];min_z=[];root_xy=[];worst=(0,None,None)
 for f in range(lo,hi+1):
  sc.frame_set(f);dp=bpy.context.evaluated_depsgraph_get();obj=m.evaluated_get(dp);mesh=obj.to_mesh();q=np.array([v.co[:] for v in mesh.vertices]);obj.to_mesh_clear()
  r=np.linalg.norm(q[ev[:,1]]-q[ev[:,0]],axis=1)/L
  rr.append(r);mx=float(r.max());ratio_max.append(mx);min_z.append(float(q[:,2].min()));root_xy.append(list(root.head[:2]))
  if mx>worst[0]:worst=(mx,int(f),[p[i].tolist() for i in ev[int(np.argmax(r))]])
  if a.name=='run':
   for name,idx in groups.items():
    if len(idx):footLogs[name].append({'t':(f-lo)/(hi-lo)*.7,'min_z':float(q[idx,2].min()),'median_y':float(np.median(q[idx,1])),'median_x':float(np.median(q[idx,0]))})
 r=np.concatenate(rr);results[a.name]={'frames':hi-lo+1,'duration_raw_frames':(hi-lo)/24,'edge_ratio_percentile':{str(q):float(np.percentile(r,q)) for q in [1,5,50,95,99,99.9]},'max_edge_ratio':float(max(ratio_max)),'worst_edge':worst,'min_ground_z':float(min(min_z)),'root_horizontal_max':float(np.max(np.linalg.norm(np.array(root_xy),axis=1)))}
print(json.dumps(results,indent=2));json.dump({'metrics':results,'foot_run_logs':footLogs,'ground_foot_vertices':{k:len(v) for k,v in groups.items()}},open(D+'/pose_qa.json','w'),indent=2)
