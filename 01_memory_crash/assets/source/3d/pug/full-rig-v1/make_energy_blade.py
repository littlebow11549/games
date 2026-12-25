import bpy,math
from mathutils import Vector
from pathlib import Path
D=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,c,metal=0,rough=.35,em=None):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if em:p.inputs['Emission Color'].default_value=(*em,1);p.inputs['Emission Strength'].default_value=2
 return m
gold=mat('Captain gold',(.75,.37,.05),.72,.24);navy=mat('Captain navy',(.025,.04,.12),.1,.45);light=mat('Crystal energy',(.07,.78,.99),.22,.21,(.04,.55,.9));core=mat('Crystal heart',(0.75,.99,1),0,.18,(.35,.9,1))
root=bpy.data.objects.new('Pug_EnergyBlade_Independent',None);bpy.context.collection.objects.link(root)
def cyl(n,z,r,d,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=d,location=(0,0,z));o=bpy.context.object;o.name=n;o.data.materials.append(m);o.parent=root
cyl('Grip',0,.016,.085,navy);cyl('Guard',.047,.04,.012,gold);cyl('Pommel',-.045,.022,.015,gold)
def blade(n,w,d,m,z0,z1):
 verts=[(-w,0,z0),(0,-d,z0),(w,0,z0),(0,d,z0),(-w*.85,0,z1-.065),(0,-d*.75,z1-.065),(w*.85,0,z1-.065),(0,d*.75,z1-.065),(0,0,z1)]
 faces=[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4+i,4+(i+1)%4,8) for i in range(4)]+[(3,2,1,0)]
 me=bpy.data.meshes.new(n);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);o.parent=root
blade('CrystalBlade',.032,.013,light,.055,.34);blade('LuminousCore',.010,.0145,core,.065,.31)
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Pug_EnergyBlade.blend'))
bpy.ops.export_scene.gltf(filepath=str(D/'Pug_EnergyBlade.glb'),export_format='GLB',export_yup=True)
