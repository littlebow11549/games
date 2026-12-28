import bpy,sys,os
src,out,cap,tex=sys.argv[sys.argv.index('--')+1:];cap=int(cap);tex=int(tex)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=src,merge_vertices=True)
m=[o for o in bpy.context.scene.objects if o.type=='MESH'][0];bpy.context.view_layer.objects.active=m;m.select_set(True)
print('merged import',len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('Weld_original_seams','WELD');mod.merge_threshold=.000004;mod.mode='ALL';bpy.ops.object.modifier_apply(modifier=mod.name)
print('welded',len(m.data.vertices),len(m.data.polygons),flush=True)
# prevent normals from staying authored at high-poly resolution after topology simplification
mod=m.modifiers.new('AR112_GameMesh','DECIMATE');mod.ratio=cap/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
print('reduced',len(m.data.vertices),len(m.data.polygons),flush=True)
for im in bpy.data.images:
 if max(im.size)>tex: im.scale(tex,tex);im.pack()
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=out)
