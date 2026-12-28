import bpy,os,math,sys,json
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__));k,mode=sys.argv[sys.argv.index('--')+1:];H={'model10':1.85,'npc_miner01':1.75,'enemy10':2.0}[k];bpy.ops.wm.open_mainfile(filepath=D+f'/AR112_{k}_game.blend');rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=10 if mode=='stills' else 5;sc.cycles.use_denoising=False;sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=2;sc.render.resolution_x=480 if mode=='stills' else 400;sc.render.resolution_y=480 if mode=='stills' else 400;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.2
sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.3,.3,.3,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
target=Vector((0,-.02,.52))*H
for n,pos,e,c,sz in [('key',(-2,-3,3),280,(1,.93,.84),3.4),('fill',(3,-1.3,1.7),150,(.78,.88,1),3.2),('rim',(1,3,2.6),240,(1,.95,.9),3)]:
 d=bpy.data.lights.new(n,'AREA');d.energy=e*H*H;d.color=c;d.shape='DISK';d.size=sz*H;ob=bpy.data.objects.new(n,d);sc.collection.objects.link(ob);ob.location=Vector(pos)*H;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam;cd.ortho_scale=1.28*H
folder=D+'/'+k+'_'+mode;os.makedirs(folder,exist_ok=True)
def render(path,angle=22,az=0):
 ctr=Vector((0,0,.49))*H;d=Vector((math.sin(math.radians(az))*math.cos(math.radians(angle)),-math.cos(math.radians(az))*math.cos(math.radians(angle)),math.sin(math.radians(angle))));cam.location=ctr+d*H*3;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=path;bpy.ops.render.render(write_still=True)
for a in bpy.data.actions:
 if os.environ.get('AR112_ONLY_CLIP') and a.name!=os.environ['AR112_ONLY_CLIP']:continue
 if a.name not in ('idle','move','command','stop','take_core','kneel','crouch','stand_up','hit','enter_cage','guard','attack','skill','death'):continue
 rig.animation_data.action=a;lo,hi=map(int,a.frame_range)
 if mode=='stills':
  f=hi if a.name in ('death','kneel','crouch','guard') else lo+int((hi-lo)*.34);sc.frame_set(f);render(folder+'/'+a.name+'.png',22,10)
  if a.name in ('idle','move','guard','command','crouch'):render(folder+'/'+a.name+'-game.png',52,15)
 else:
  p=folder+'/'+a.name;os.makedirs(p,exist_ok=True)
  for i,f in enumerate(range(lo,hi+1,2)):
   sc.frame_set(f);render(p+f'/{i:04}.png',32,15)
 print('DONE',k,a.name,flush=True)
