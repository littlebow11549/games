import bpy,sys,math,json,os
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/zhulong_rig_near.blend');rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE'); body=bpy.data.objects['Zhulong_body'];sc=bpy.context.scene
# QA on evaluated geometry per clip, y-up export uses Blender z up.
qa={}
for a in bpy.data.actions:
 rig.animation_data.action=a;lo,hi=map(int,a.frame_range);mn=100;mx=-100;pts=[]
 for f in list(range(lo,hi,3))+[hi]:
  sc.frame_set(f);ev=body.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=ev.to_mesh();zs=[(ev.matrix_world@v.co).z for v in mesh.vertices];mn=min(mn,min(zs));mx=max(mx,max(zs));ev.to_mesh_clear();root=rig.pose.bones['root'].location;pts.append(float(root.length))
 qa[a.name]={'start':lo,'end':hi,'duration_s':(hi-lo)/24,'lowest_z':round(mn,4),'highest_z':round(mx,4),'root_translation_max':max(pts)}
print(json.dumps(qa,indent=2),flush=True);open(D+'/motion_qa.json','w').write(json.dumps(qa,indent=2))
# visual QC render at shoulders and 52-degree camera
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=480;sc.render.resolution_y=480;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.2
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.3,.3,.3,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
target=Vector((0,-.08,.5))*9
for n,pos,e,c,sz in [('key',(-2,-3,3),280,(1,.93,.84),3.4),('fill',(3,-1.3,1.7),150,(.78,.88,1),3.2),('rim',(1,3,2.6),240,(1,.95,.9),3)]:
 d=bpy.data.lights.new(n,'AREA');d.energy=e*81;d.color=c;d.shape='DISK';d.size=sz*9;ob=bpy.data.objects.new(n,d);sc.collection.objects.link(ob);ob.location=Vector(pos)*9;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam
for name,clip,frame,face,angle in [('idle-front','idle',1,False,0),('idle-game','idle',20,False,52),('attack-game','attack',18,False,52),('attack-face','attack',18,True,0),('eye-open','idle',1,True,0),('eye-closed','close_eyes',11,True,0),('death','death',61,False,52)]:
 rig.animation_data.action=bpy.data.actions[clip];sc.frame_set(frame)
 if face:
  ctr=rig.matrix_world@rig.pose.bones['head'].head;ctr.z+=.045*9;ctr.y-=.065*9;cd.ortho_scale=.19*9
 else:ctr=Vector((0,0,.47))*9;cd.ortho_scale=1.28*9
 d=Vector((0,-math.cos(math.radians(angle)),math.sin(math.radians(angle))));cam.location=ctr+d*27;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=D+'/'+name+'.png';bpy.ops.render.render(write_still=True)
