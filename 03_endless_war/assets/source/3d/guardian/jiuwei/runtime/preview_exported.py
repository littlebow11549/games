import bpy,math,os,json,numpy as np
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.render.fps=24
bpy.ops.import_scene.gltf(filepath=D+'/guardian_jiuwei.glb')
m=next(o for o in sc.objects if o.type=='MESH' and len(o.data.vertices)>1000)
rig=next(o for o in sc.objects if o.type=='ARMATURE')
print('objects',[(o.name,o.type, o.hide_render) for o in sc.objects],flush=True)
print('actions',[(a.name,list(a.frame_range)) for a in bpy.data.actions],flush=True)
ad=rig.animation_data
for track in ad.nla_tracks: track.mute=True
ad.action=None
for p in rig.pose.bones:p.matrix_basis.identity()
bpy.context.view_layer.update()
p=np.array([(m.matrix_world @ v.co)[:] for v in m.data.vertices]);m.data.calc_loop_triangles()
tri=np.array([t.vertices[:] for t in m.data.loop_triangles])
# merge duplicate positions for geometry test, no modification of exported model
r=np.round(p,6);_,ix,inv=np.unique(r,axis=0,return_index=True,return_inverse=True)
S=3.9/.5897156000137329
np.savez(D+'/exported_mesh.npz',v=p[ix]/S,f=inv[tri],vertices=p,faces=tri)
low=p.min(axis=0);high=p.max(axis=0);ctr=Vector((low+high)/2);d=max(high-low)
def gltf(v):return [float(v[0]),float(v[2]),float(-v[1])]
jaw=rig.matrix_world @ rig.data.bones['jaw'].head_local
jawtip=rig.matrix_world @ rig.data.bones['jaw'].tail_local
meta={'rest_world_blender_min':low.tolist(),'rest_world_blender_max':high.tolist(),'rest_world_gltf_min':[float(low[0]),float(low[2]),float(-high[1])],'rest_world_gltf_max':[float(high[0]),float(high[2]),float(-low[1])],'jaw_pivot_xyz_gltf':gltf(jaw),'jaw_tip_xyz_gltf':gltf(jawtip),'rendered_glb':True,'action_ranges':[(a.name,list(a.frame_range)) for a in bpy.data.actions]}
json.dump(meta,open(D+'/exported_metadata.json','w'),indent=2);print(meta,flush=True)
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.cycles.max_bounces=2
sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=3
sc.render.resolution_x=sc.render.resolution_y=400;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.15
sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.22,.22,.22,1);bg.inputs[1].default_value=.55
def light(name,pos,energy,col,size):
 dat=bpy.data.lights.new(name,'AREA');dat.energy=energy*d*d;dat.color=col;dat.shape='DISK';dat.size=size*d
 ob=bpy.data.objects.new(name,dat);sc.collection.objects.link(ob);ob.location=ctr+Vector(pos)*d;ob.rotation_euler=(ctr-ob.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-2,-3,3),280,(1,.94,.86),3.4);light('Fill',(3,-1,1.7),150,(.78,.88,1),3.2);light('Rim',(1,3,2.6),240,(1,.95,.91),3)
dat=bpy.data.cameras.new('QA');cam=bpy.data.objects.new('QA',dat);sc.collection.objects.link(cam);sc.camera=cam;dat.type='ORTHO';dat.clip_end=d*150;dat.ortho_scale=d*1.5
def camera(vec):
 cam.location=ctr+Vector(vec).normalized()*d*5;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler()
def render(path):
 sc.render.filepath=path;bpy.ops.render.render(write_still=True)
# clean stills excluding hidden bone-shape helpers when setting camera bounds
os.makedirs(D+'/stills_final',exist_ok=True);sc.render.resolution_x=sc.render.resolution_y=704;sc.cycles.samples=16;dat.ortho_scale=d*1.21
for name,vec in [('front',(0,-1,0)),('back',(0,1,0)),('right',(1,0,0)),('top',(0,-.0001,1)),('game',(.4,-.7,1.15))]:
 camera(vec);render(D+'/stills_final/'+name+'.png')
sc.render.resolution_x=sc.render.resolution_y=400;sc.cycles.samples=8;dat.ortho_scale=d*1.48
dur={'idle':2,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
for name in dur:
 a=next((a for a in bpy.data.actions if a.name.split('.')[0]==name or a.name.startswith(name+'_')),None)
 if not a: print('MISSING',name,flush=True);continue
 ad.action=a
 start,end=map(float,a.frame_range)
 print('render action',name,start,end,flush=True)
 camera((.67,-.85,1.53) if name!='run' else (.95,-.4,1.25))
 n=round(dur[name]*12);os.makedirs(D+'/frames/'+name,exist_ok=True)
 for i in range(n):
  f=start+(end-start)*i/(n-1) if n>1 else start
  sc.frame_set(math.floor(f),subframe=f-math.floor(f))
  render(D+'/frames/'+name+'/%03d.png'%i)
 print('DONE ACTION',name,n,flush=True)
