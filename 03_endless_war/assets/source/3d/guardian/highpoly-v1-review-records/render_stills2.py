import bpy, math, os, sys, json, time
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
path,out,*opt=argv
engine=opt[0] if opt else 'CYCLES'
mode=opt[1] if len(opt)>1 else 'all'
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=path)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
if not objs: raise RuntimeError('No meshes')
points=[o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
low=Vector(tuple(min(p[i] for p in points) for i in range(3))); high=Vector(tuple(max(p[i] for p in points) for i in range(3)))
ctr=(low+high)/2; size=high-low; d=max(size)
print('BOUNDS',tuple(low),tuple(high),'meshes',len(objs),flush=True)
scene=bpy.context.scene
scene.render.engine=engine
scene.render.use_persistent_data=True
scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
scene.view_settings.view_transform='Standard';scene.view_settings.look='None' if 'None' in [x.name for x in scene.view_settings.bl_rna.properties['look'].enum_items] else scene.view_settings.look
scene.view_settings.exposure=-.2
scene.world.use_nodes=True; bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(0.30,0.30,0.30,1);bg.inputs[1].default_value=.45
if engine=='CYCLES':
    scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.cycles.max_bounces=2
    scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=1;scene.cycles.transparent_max_bounces=2
    scene.render.threads_mode='FIXED';scene.render.threads=min(8,os.cpu_count() or 8)
def light(name,position,energy,color,sz):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy*d*d;data.color=color;data.shape='DISK';data.size=sz*d
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=ctr+Vector(position)*d
    ob.rotation_euler=(ctr-ob.location).to_track_quat('-Z','Y').to_euler()
light('Key',(-2.2,-3,3.2),280,(1,.93,.84),3.4)
light('Fill',(3,-1.3,1.7),150,(.78,.88,1),3.2)
light('Rim',(1,3,2.6),240,(1,.95,.9),3)
camdata=bpy.data.cameras.new('QA orthographic');cam=bpy.data.objects.new('QA orthographic',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.type='ORTHO';camdata.ortho_scale=d*1.23;camdata.clip_end=d*150
def render(name,vec,res=704,samples=None):
    v=Vector(vec).normalized();cam.location=ctr+v*(d*5.5)
    cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=scene.render.resolution_y=res
    if samples is not None and engine=='CYCLES': scene.cycles.samples=samples
    scene.render.filepath=os.path.join(out,name+'.png')
    bpy.ops.render.render(write_still=True)
    print('QA_RENDER',name,flush=True)
views=[('front',(0,-1,0)),('back',(0,1,0)),('right',(1,0,0)),('top',(0,-.0001,1)),('game',(.4,-.7,1.15))]
render(*views[0])
if mode=='first': sys.exit(0)
for name,v in views[1:]: render(name,v)
if mode=='all':
    for i in range(24):
        a=math.tau*i/24
        render('turn_%03d'%i,(math.sin(a),-math.cos(a),.55),384,4)
open(os.path.join(out,'metadata.json'),'w').write(json.dumps({'source':os.path.basename(path),'bounds':[list(low),list(high)],'mesh_count':len(objs),'render_engine':engine,'mode':mode,'views':[x[0] for x in views],'turn_frames':24 if mode=='all' else 0},indent=2))
