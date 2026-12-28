import bpy,math,os,sys,json
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene;sc.render.fps=24;sc.render.fps_base=1
bpy.ops.import_scene.gltf(filepath=D+'/guardian_wenyao.glb')
rig=next(o for o in sc.objects if o.type=='ARMATURE');m=next(o for o in sc.objects if o.type=='MESH')
for tr in list(rig.animation_data.nla_tracks):rig.animation_data.nla_tracks.remove(tr)
print('imported clips',[(a.name,a.frame_range[:]) for a in bpy.data.actions],flush=True)
acts={}
for name in ('idle','run','wave','heavy','sweep'):
 a=next(a for a in bpy.data.actions if a.name==name or a.name.startswith(name+'_') or a.name.startswith(name+'.'))
 acts[name]=a
def at(name,t):
 a=acts[name];rig.animation_data.action=a
 start=float(a.frame_range[0]);F=start+t*24;sc.frame_set(math.floor(F),subframe=F%1)
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.cycles.max_bounces=2;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=1
sc.render.use_persistent_data=True;sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.resolution_x=sc.render.resolution_y=640;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.view_settings.view_transform='Standard';sc.view_settings.exposure=-.2;sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.24,.24,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
target=Vector((0,0,1.86));S=7.07
for n,pos,e,c,sz in [('key',(-2.2,-3,3.2),280,(1,.93,.84),3.4),('fill',(3,-1.3,1.7),150,(.78,.88,1),3.2),('rim',(1,3,2.6),240,(1,.95,.9),3)]:
 d=bpy.data.lights.new(n,'AREA');d.energy=e*S*S;d.color=c;d.shape='DISK';d.size=sz*S;ob=bpy.data.objects.new(n,d);sc.collection.objects.link(ob);ob.location=target+Vector(pos)*S;ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
cd=bpy.data.cameras.new('cam');cd.type='ORTHO';cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam
def render(path,ang,az,ctr=target,scale=8.5,res=640,samp=32):
 a=math.radians(ang);z=math.radians(az);d=Vector((math.sin(z)*math.cos(a),-math.cos(z)*math.cos(a),math.sin(a)))
 cam.location=ctr+d*18;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler();cd.ortho_scale=scale
 sc.render.resolution_x=sc.render.resolution_y=res;sc.cycles.samples=samp;sc.render.filepath=path
 bpy.ops.render.render(write_still=True);print('render',os.path.basename(path),flush=True)
mode=sys.argv[-1]
if mode=='stills':
 p=D+'/stills';os.makedirs(p,exist_ok=True)
 at('idle',0)
 for n,ang,az in [('front',0,0),('left',0,-90),('back',0,180),('top',89.99,0),('game55',55,22)]:
  render(p+'/'+n+'.png',ang,az)
 # side close-ups, head subtly tilts in the attack; center accommodates motion.
 ctr=Vector((0,-2.83,1.78))
 render(p+'/jaw_idle.png',0,-90,ctr,2.5,640,40)
 at('heavy',.312)
 render(p+'/jaw_heavy.png',0,-90,ctr,2.5,640,40)
 for n,d in [('wave',.4),('heavy',.6),('sweep',.8),('run',.7)]:at(n,d*.50);render(p+'/'+n+'_game.png',55,22)
else:
 dur={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
 for n,d in dur.items():
  p=D+'/motion_frames/'+n;os.makedirs(p,exist_ok=True)
  times=[i/12 for i in range(math.ceil(d*12))]+[d]
  for i,t in enumerate(times):at(n,t);render(p+f'/{i:03}.png',55,22,res=384,samp=10)
  print('MOTION COMPLETE',n,len(times),flush=True)
