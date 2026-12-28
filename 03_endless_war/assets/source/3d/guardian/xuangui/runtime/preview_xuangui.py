import bpy,os,math,sys,json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=os.path.dirname(os.path.abspath(__file__))
args=sys.argv[sys.argv.index('--')+1:]
mode=args[0] if args else 'final'
if mode=='test':
    bpy.ops.wm.open_mainfile(filepath=D+'/test_xuangui.blend')
    out=D+'/test_preview'
else:
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=D+'/guardian_xuangui.glb')
    out=D+'/review'
os.makedirs(out,exist_ok=True)
rig=next(x for x in bpy.context.scene.objects if x.type=='ARMATURE')
m=next(x for x in bpy.context.scene.objects if x.type=='MESH' and any(md.type=='ARMATURE' for md in x.modifiers))
sc=bpy.context.scene;sc.render.fps=24;sc.render.fps_base=1.
acts={}
for a in bpy.data.actions:
    for n in ('idle','run','wave','heavy','sweep'):
        if a.name==n or a.name.startswith(n+'.') or a.name.startswith(n+' ') or a.name.startswith(n+'_'):acts[n]=a
print('actions',[(k,a.name,a.frame_range[:]) for k,a in acts.items()],flush=True)
assert len(acts)==5
dur={'idle':2.0,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
rig.animation_data_create()
for tr in rig.animation_data.nla_tracks:tr.mute=True
def assign(n,t):
    a=acts[n];rig.animation_data.action=a
    lo,hi=a.frame_range;fr=lo+(hi-lo)*t
    f=int(math.floor(fr));sc.frame_set(f,subframe=fr-f);bpy.context.view_layer.update()
def coords():
    deps=bpy.context.evaluated_depsgraph_get()
    ev=m.evaluated_get(deps);me=ev.to_mesh()
    x=np.empty(len(me.vertices)*3,dtype=np.float32);me.vertices.foreach_get('co',x);x=x.reshape((-1,3)).copy();ev.to_mesh_clear()
    # rig mesh object is identity except glTF importer may apply object transforms.
    M=np.array(m.matrix_world);x=x@M[:3,:3].T+M[:3,3]
    return x
rig.animation_data.action=None
for p in rig.pose.bones:p.matrix_basis.identity()
bpy.context.view_layer.update()
rest=coords()
edges=np.array([list(e.vertices) for e in m.data.edges],dtype=np.int32)
er=np.linalg.norm(rest[edges[:,0]]-rest[edges[:,1]],axis=1);good=er>.003
groupidx={g.name:g.index for g in m.vertex_groups}
headids=[];tailroot=[];shellids=[]
for v in m.data.vertices:
    w={g.group:g.weight for g in v.groups}
    if sum(w.get(groupidx.get(k,-1),0) for k in ('head','neck','jaw'))>=.8:headids.append(v.index)
    if sum(w.get(groupidx.get(k,-1),0) for k in ('tail01','tail02'))>=.65:tailroot.append(v.index)
    if w.get(groupidx.get('shell',-1),0)>=.96:shellids.append(v.index)
shellids=set(shellids)
shellfaces=[list(p.vertices) for p in m.data.polygons if all(v in shellids for v in p.vertices)]
def clearance(x,indices):
    if not shellfaces:return {}
    tree=BVHTree.FromPolygons([Vector(row) for row in x],shellfaces,all_triangles=True)
    vals=[]
    for i in indices:
        p=x[i];hit=tree.ray_cast(Vector((p[0],p[1],12)),Vector((0,0,-1)),20)[0]
        if hit is not None:vals.append(float(hit.z-p[2]))
    return {'overlap_projection_count':len(vals),'shell_surface_clearance_min_m':min(vals) if vals else None,'shell_surface_clearance_p10_m':float(np.percentile(vals,10)) if vals else None,'over_shell_by_2cm':sum(v<-.02 for v in vals)}
shell_arr=np.array(sorted(shellids))
# Body shell crown excludes tall tail geometry and moving neck.
shell_crown=rest[shell_arr]
shell_crown=shell_crown[(shell_crown[:,1]>-2.05)&(shell_crown[:,1]<1.8)]
jaw=rig.pose.bones.get('jaw')
mouth_world=rig.matrix_world@jaw.tail if jaw else None
report={'rest_bounds_blender_z_up':[rest.min(0).tolist(),rest.max(0).tolist()],
 'dimensions_glTF_x_y_z_m':(rest.max(0)-rest.min(0))[[0,2,1]].tolist(),
 'shell_top_height_m':float(shell_crown[:,2].max()) if len(shell_crown) else None,
 'mouth_local_y_plus_z_m':[float(mouth_world.z),float(-mouth_world.y)] if mouth_world else None,
 'actions':{}}
assign('idle',0);idle0=coords()
for n,d in dur.items():
    series=[];st=[];foottrace=[];clear=[]
    kmax=max(1,round(d*24))
    # evaluate actual exported animation across source and mid-sample frames.
    for i,t in enumerate(np.linspace(0,1,kmax*2+1)):
        assign(n,float(t));x=coords();el=np.linalg.norm(x[edges[:,0]]-x[edges[:,1]],axis=1)/np.maximum(er,1e-9)
        series.append([float(t),float(x[:,2].min()),float(np.percentile(el[good],95)),float(np.max(el[good])),int(sum((el>2.0)&good))])
        p=rig.pose.bones.get('fore_L_foot')
        if p:foottrace.append([float(t),*(rig.matrix_world@p.head)[:]])
        if n=='sweep' and abs(t-.35)<.06 or n=='sweep' and abs(t-.5)<.05 or n=='sweep' and abs(t-.6)<.05:
            clear.append({'t':float(t),'head':clearance(x,headids),'tailroot':clearance(x,tailroot),'head_front_y':float(x[headids,1].min()) if headids else None})
    assign(n,0);start=coords();assign(n,1);end=coords()
    report['actions'][n]={'duration_seconds':d,'floor_lowest_m':min(q[1] for q in series),'edge_stretch_p95_peak':max(q[2] for q in series),'edge_stretch_max':max(q[3] for q in series),'over2_long_edges_peak_count':max(q[4] for q in series),'frame_data':series,'loop_or_attack_endpoint_max_m':float(np.linalg.norm(end-start,axis=1).max()),'start_vs_idle_max_m':float(np.linalg.norm(start-idle0,axis=1).max()),'end_vs_idle_max_m':float(np.linalg.norm(end-idle0,axis=1).max())}
    if n=='run':
        f=np.array(foottrace);stance=f[f[:,0]<.62]
        if len(stance):
            report['actions'][n]['fore_L_stance_ankle_trace_world_m']=stance.tolist();report['actions'][n]['stance_observed_travel_m']=float(stance[-1,2]-stance[0,2])
            l=(stance[:,0]-stance[0,0])*(stance[-1,2]-stance[0,2])/(stance[-1,0]-stance[0,0])+stance[0,2]
            report['actions'][n]['stance_linearity_rmse_m']=float(np.sqrt(((stance[:,2]-l)**2).mean()))
            report['actions'][n]['observed_cycle_stride_m']=float((stance[-1,2]-stance[0,2])/(stance[-1,0]-stance[0,0]))
            report['actions'][n]['observed_in_place_playback_speed_mps']=float((stance[-1,2]-stance[0,2])/(stance[-1,0]-stance[0,0])/d)
    if n=='sweep':report['actions'][n]['tuck_clearance_samples']=clear
    print('QA',n,{k:v for k,v in report['actions'][n].items() if k not in ('frame_data','fore_L_stance_ankle_trace_world_m','tuck_clearance_samples')},flush=True)
with open(out+'/motion_qa.json','w') as f:json.dump(report,f,indent=2)
if '--qa-only' in args:sys.exit()
# Actual reimported GLB render. Neutral gray studio with no fake FX.
sc.render.engine='CYCLES';sc.cycles.samples=16 if mode=='final' else 8;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=3
sc.render.resolution_x=620;sc.render.resolution_y=620;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='Standard'
sc.view_settings.exposure=-.15;sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.26,.27,.29,1);bg.inputs[1].default_value=.5
Dmax=6.99
ctr=Vector((0,0,1.45))
def add_light(name,loc,energy,col,size):
    ld=bpy.data.lights.new(name,'AREA');ld.energy=energy;ld.color=col;ld.size=size;ob=bpy.data.objects.new(name,ld);sc.collection.objects.link(ob);ob.location=Vector(loc);ob.rotation_euler=(ctr-ob.location).to_track_quat('-Z','Y').to_euler()
add_light('key',(-6,-9,10),6000,(1,.93,.85),8);add_light('fill',(8,-5,5),3400,(.79,.88,1),7);add_light('rim',(1,8,8),4200,(1,.95,.87),7)
cd=bpy.data.cameras.new('review_cam');cd.type='ORTHO';cam=bpy.data.objects.new('review_cam',cd);sc.collection.objects.link(cam);sc.camera=cam
def render(path,el,az,scale=7.8,res=620,samples=16):
    cd.ortho_scale=scale;d=Vector((math.sin(math.radians(az))*math.cos(math.radians(el)),-math.cos(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el))))
    cam.location=ctr+d*22.;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x=sc.render.resolution_y=res;sc.cycles.samples=samples;sc.render.filepath=path;bpy.ops.render.render(write_still=True)
if mode=='test':
    for n,t in [('idle',0),('run',.25),('wave',.38),('heavy',.38),('sweep',.38),('sweep',.60)]:
        assign(n,t);render(f'{out}/{n}_{t:.2f}_side.png',10,90,res=420,samples=7);render(f'{out}/{n}_{t:.2f}_game.png',55,20,res=420,samples=7)
else:
    assign('idle',0)
    for n,el,az in [('front',0,0),('side',0,90),('back',0,180),('top',89.9,0),('game55',55,20)]:
        render(out+'/'+n+'.png',el,az,7.8,704,24)
    # Close-up of opening actual lower beak at heavy peak.
    assign('heavy',.38)
    old=ctr.copy();ctr=rig.matrix_world@rig.pose.bones['head'].head;ctr.y-=.48;ctr.z+=.1
    render(out+'/jaw_open.png',10,72,1.65,560,24);ctr=old
    # 12 sampled visual frames per second shown at 24fps encoding; two views to inspect stance and tucked neck.
    for n,d in dur.items():
        folder=out+'/frames/'+n;os.makedirs(folder,exist_ok=True);nf=max(2,round(d*12))
        for i in range(nf):
            t=i/(nf-1)
            assign(n,t)
            render(folder+f'/{i:03d}_game.png',55,24,7.8,390,9)
            render(folder+f'/{i:03d}_side.png',14,90,7.8,390,9)
        print('RENDERED',n,flush=True)
