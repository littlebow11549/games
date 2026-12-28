import bpy,sys,os
src,out,cap=sys.argv[sys.argv.index('--')+1:];cap=int(cap)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=src,merge_vertices=True)
m=next(o for o in bpy.context.scene.objects if o.type=='MESH');bpy.context.view_layer.objects.active=m;m.select_set(True)
print('welded import',len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('Weld_original_seams','WELD');mod.merge_threshold=.0000001;mod.mode='ALL';bpy.ops.object.modifier_apply(modifier=mod.name)
print('weld',len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('AR112_RigInput','DECIMATE');mod.ratio=cap/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
print('reduced',len(m.data.vertices),len(m.data.polygons),flush=True)
for im in bpy.data.images:
 if max(im.size)>1024:im.scale(1024,1024);im.pack()
for p in m.data.polygons:p.use_smooth=True
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
bpy.ops.export_scene.gltf(filepath=out+'.glb',export_format='GLB',export_animations=False,export_apply=True)
print('exported',out,flush=True)
