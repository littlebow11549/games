import bpy, os, math
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=D+'/zhulong_rig_near.blend');rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=3;sc.render.resolution_x=400;sc.render.resolution_y=400;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.2
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.3,.3,.3,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
target=Vector((0,-.08,.5))*9
for n,pos,e,c,sz in [('key',(-2,-3,3),280,(1,.93,.84),3.4),('fill',(3,-1.3,1.7),150,(.78,.88,1),3.2),('rim',(1,3,2.6),240,(1,.95,.9),3)]:
 d=bpy.data.lights.new(n,'AREA');d.energy=e*81;d.color=c;d.shape='DISK';d.size=sz*9;ob=bpy.data.objects.new(n,d);sc.collection.objects.link(ob);ob.location=Vector(pos)*9;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam
for a in bpy.data.actions:
 rig.animation_data.action=a;lo,hi=map(int,a.frame_range);folder=D+'/motion_frames/'+a.name;os.makedirs(folder,exist_ok=True)
 for i,f in enumerate(range(lo,hi+1,2)):
  sc.frame_set(f);face=a.name in ('close_eyes','open_eyes')
  if face:ctr=rig.matrix_world@rig.pose.bones['head'].head;ctr.z+=.045*9;ctr.y-=.065*9;cd.ortho_scale=.19*9;ang=0
  else:ctr=Vector((0,0,.45))*9;cd.ortho_scale=1.28*9;ang=36
  d=Vector((0,-math.cos(math.radians(ang)),math.sin(math.radians(ang))));cam.location=ctr+d*27;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=folder+f'/{i:04}.png';bpy.ops.render.render(write_still=True)
 print('DONE',a.name,flush=True)
