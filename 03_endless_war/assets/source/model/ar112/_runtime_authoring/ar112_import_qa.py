import bpy,sys,json,os,math
from mathutils import Vector
p,out,H=sys.argv[sys.argv.index('--')+1:];H=float(H);bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=p,merge_vertices=True);sc=bpy.context.scene;rig=next(o for o in sc.objects if o.type=='ARMATURE');meshes=[o for o in sc.objects if o.type=='MESH' and not o.name.startswith('Icosphere')];
for o in sc.objects:
 if o.name.startswith('Icosphere'):o.hide_render=True
rig.data.pose_position='REST';bpy.context.view_layer.update();pts=[o.matrix_world@v.co for o in meshes for v in o.data.vertices];bb={'min':[min(v[i]for v in pts)for i in range(3)],'max':[max(v[i]for v in pts)for i in range(3)],'bones':len(rig.data.bones),'actions':list(bpy.data.actions.keys())};print('GLB_REIMPORT',json.dumps(bb),flush=True);rig.data.pose_position='POSE';rig.animation_data_create();a=next((a for a in bpy.data.actions if a.name=='idle' or a.name.startswith('idle')),None);assert a is not None;rig.animation_data.action=a
# Keep animation clip's actual imported action and evaluated position, disable NLA overlay.
for track in rig.animation_data.nla_tracks:track.mute=True
sc.frame_set(int(a.frame_range[0])+2);bpy.context.view_layer.update();sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.resolution_x=540;sc.render.resolution_y=540;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.2
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.3,.3,.3,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
target=Vector((0,0,.48))*H
for n,pos,e,c,sz in [('key',(-2,-3,3),280,(1,.93,.84),3.4),('fill',(3,-1.3,1.7),150,(.78,.88,1),3.2),('rim',(1,3,2.6),240,(1,.95,.9),3)]:
 d=bpy.data.lights.new(n,'AREA');d.energy=e*H*H;d.color=c;d.shape='DISK';d.size=sz*H;o=bpy.data.objects.new(n,d);sc.collection.objects.link(o);o.location=Vector(pos)*H;o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cd.ortho_scale=1.20*H;cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam
for name,ang,az in [('front',12,0),('game',52,15),('side',22,90),('back',24,180)]:
 d=Vector((math.sin(math.radians(az))*math.cos(math.radians(ang)),-math.cos(math.radians(az))*math.cos(math.radians(ang)),math.sin(math.radians(ang))));cam.location=target+d*H*3;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();os.makedirs(out,exist_ok=True);sc.render.filepath=out+'/'+name+'.png';bpy.ops.render.render(write_still=True)
