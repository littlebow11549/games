import bpy,sys,os,math,json
from mathutils import Vector
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src,merge_vertices=True)
m=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
bpy.ops.object.select_all(action='DESELECT');m.select_set(True);bpy.context.view_layer.objects.active=m
print("ORIGINAL",len(m.data.vertices),len(m.data.polygons),m.matrix_world,flush=True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mod=m.modifiers.new('weld seams','WELD');mod.merge_threshold=1e-6;mod.mode='ALL';bpy.ops.object.modifier_apply(modifier=mod.name)
print("WELDED",len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('derivative repair mesh','DECIMATE');mod.ratio=40000/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
print("REDUCED",len(m.data.vertices),len(m.data.polygons),flush=True)
for im in bpy.data.images:
 if max(im.size)>1024:im.scale(1024,1024);im.pack()
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out)
