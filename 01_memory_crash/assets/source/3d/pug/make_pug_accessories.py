import bpy,math,os,sys
from mathutils import Vector
from math import sin,cos,pi,sqrt
from pathlib import Path
OUT=Path(__file__).parent/'model_sample';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name, color, metal=0, rough=.35, **kw):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 for k,v in kw.items():
  if k in p.inputs:p.inputs[k].default_value=v
 m.diffuse_color=(*color,1);return m
gold=mat('Brushed Captain Gold',(.79,.38,.055),.78,.25)
navy=mat('Navy Textile Shell',(.023,.041,.125),.05,.52)
cyan=mat('Turquoise Indicator',(.018,.65,.82),.28,.24,**{'Emission Color':(.005,.18,.235,1),'Emission Strength':.35})
rubber=mat('Dark mount gasket',(.025,.027,.045),0,.51)
glass=mat('Clear helmet optical polycarbonate',(.76,.92,1.0),0,.12,**{'Transmission Weight':.88,'IOR':1.45,'Alpha':.18,'Coat Weight':.65,'Coat Roughness':.095})
glass.diffuse_color=(.76,.92,1,.18)
try:glass.surface_render_method='DITHERED'
except:pass
# Add fabric detail using physically rough material nodes; export plain material for GLB
nt=navy.node_tree
noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=210;noise.inputs['Detail'].default_value=2
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.0014
nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],nt.nodes.get('Principled BSDF').inputs['Normal'])
def smooth(obj):
 for p in obj.data.polygons:p.use_smooth=True
 return obj
def mesh_obj(name, verts, faces, m):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);smooth(o);return o
def lathe_profile(name,profile,m,n=96):
 # radii x and y, z height
 v=[(rx*cos(2*pi*i/n),ry*sin(2*pi*i/n),z) for z,rx,ry in profile for i in range(n)]
 f=[]
 for k in range(len(profile)-1):
  for i in range(n):f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
 return mesh_obj(name,v,f,m)
def rounded_box(name, loc, dims, radius, m, rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler=rot
 mod=o.modifiers.new('Machined roundover','BEVEL');mod.width=radius;mod.segments=6
 mod2=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 o.data.materials.append(m);return o
def cylinder(name, loc, radius, depth, m, rotation=(0,0,0), r2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=radius,radius2=radius if r2 is None else r2,depth=depth,location=loc,rotation=rotation)
 o=bpy.context.object;o.name=name;o.data.materials.append(m);smooth(o)
 bevel=o.modifiers.new('Beveled edge','BEVEL');bevel.width=min(.006,depth*.15);bevel.segments=3
 o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def sphere(name,loc,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);smooth(o);return o
# Height and width based on measured Tripo raw body: 1m high, head ±.343m width, ±.268m depth.
# Open-bottom ellipsoidal dome with hand-shaped profile rising from existing collar, explicitly a separate mesh.
# Body head occupies z=.575..1; dome radii keep clearance; use very light tinted glass.
profile=[(.553,.224,.201),(.58,.278,.242),(.62,.318,.283),(.68,.367,.324),(.74,.384,.344),(.82,.391,.349),(.90,.374,.333),(.98,.331,.297),(1.05,.267,.244),(1.105,.181,.168),(1.137,.095,.088),(1.148,.002,.002)]
dome=lathe_profile('Helmet_Glass_Detachable',profile,glass)
solid=dome.modifiers.new('Thin shell 2mm','SOLIDIFY');solid.thickness=.002;solid.offset=-1
# Collar already exists on body; add slim independent mating rim, not a second broad collar.
ring=lathe_profile('Helmet_Mating_Rim',[(.548,.222,.197),(.553,.231,.206),(.561,.236,.210),(.569,.232,.206),(.571,.222,.196),(.561,.219,.194),(.548,.222,.197)],gold)
gasket=lathe_profile('Helmet_Seal',[(.549,.222,.198),(.551,.224,.200),(.555,.224,.200),(.557,.222,.198),(.549,.222,.198)],rubber)
# Backpack centered on back, z=.36-.51, tail starts around z=.15-.30. Back is +Y in Blender.
pack=[]
pack.append(rounded_box('Pack_Gold_Casing',(0,.191,.410),(.269,.151,.220),.046,gold))
pack.append(rounded_box('Pack_Navy_Outer_Face',(0,.265,.409),(.220,.035,.176),.017,navy))
pack.append(rounded_box('Pack_Navy_Inner_Mount',(0,.118,.409),(.222,.038,.177),.015,navy))
pack.append(rounded_box('Pack_Gold_Bottom_Cap',(0,.266,.321),(.148,.046,.042),.016,gold))
pack.append(rounded_box('Pack_Indicator_Gold_Rim',(0,.288,.444),(.076,.018,.031),.008,gold))
pack.append(rounded_box('Pack_Indicator_Cyan',(0,.299,.444),(.059,.011,.019),.005,cyan))
for side in (-1,1):
 x=side*.113
 pack.append(cylinder('Pack_Shoulder_Coupler_'+str(side),(x,.165,.491),.036,.060,gold,rotation=(0,pi/2+side*.20,0)))
 pack.append(cylinder('Pack_Coupler_Dark_Insert_'+str(side),(x+side*.031,.165,.491),.025,.006,rubber,rotation=(0,pi/2,0)))
 pack.append(rounded_box('Pack_Mount_Pad_'+str(side),(side*.068,.105,.452),(.052,.022,.067),.008,rubber))
def group(name,objs):
 root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root)
 for o in objs:o.parent=root
 return root
helm=group('Helmet_Detachable',[dome,ring,gasket]); backpack=group('Backpack_Detachable',pack)
# Apply all mesh modifiers for clean original accessory export, including glass shell and bevel.
for o in list(bpy.context.scene.objects):
 if o.type=='MESH':
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for mod in list(o.modifiers):
   try:bpy.ops.object.modifier_apply(modifier=mod.name)
   except:pass
  o.select_set(False)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Pug_Captain_Accessories.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'Pug_Captain_Accessories.glb'),export_format='GLB',export_yup=True)
# Import original body (no modification) for visual sample. Original GLB retained separately.
bpy.ops.import_scene.gltf(filepath=str(Path(__file__).parent/'Pug_Captain_Body_H35_4K.glb'))
body=[o for o in bpy.context.scene.objects if o.type=='MESH' and 'tripo_node' in o.name]
print('BODY',[(o.name,list(o.dimensions),list(o.location),len(o.data.polygons)) for o in body],flush=True)
# Bring camera around the model instead of rotating assets.
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=600;scene.render.resolution_y=720;scene.render.resolution_percentage=100
try:scene.eevee.taa_render_samples=16
except:pass
scene.render.image_settings.file_format='PNG';scene.world.color=(.1,.1,.1)
scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.15,.19,.26,1);bg.inputs['Strength'].default_value=.4
scene.view_settings.view_transform='AgX'
scene.render.film_transparent=False
def area(name,pos,energy,color,size):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;look(o,(0,0,.60))
area('Key',(-2,-3,3),270,(1,.86,.68),2.5);area('Fill',(2,-2,1.3),130,(.60,.78,1),2);area('Rim',(0,2,2.8),260,(.65,.8,1),2)
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.42
def frame(angle,name,wear=True):
 for root in (helm,backpack):
  for o in root.children:o.hide_render=not wear
 rad=math.radians(angle);cam.location=(2.7*sin(rad),-2.7*cos(rad),.85);look(cam,(0,0,.57))
 scene.render.filepath=str(OUT/name);bpy.ops.render.render(write_still=True)
# Render first check only before full movie.
frame(0,'front_assembled.png');frame(135,'rear_assembled.png');frame(0,'front_body.png')
print('RENDER DONE',flush=True)
