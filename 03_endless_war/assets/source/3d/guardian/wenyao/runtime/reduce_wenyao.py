import bpy,sys,os,hashlib
src,out=sys.argv[sys.argv.index('--')+1:]
assert hashlib.sha256(open(src,'rb').read()).hexdigest()=='b6712f76b0ad3b44f1c00df51bb5de5f206e0a95f87bb9d26149f4d3c3aab4ad'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=src,merge_vertices=True)
m=next(o for o in bpy.context.scene.objects if o.type=='MESH');bpy.context.view_layer.objects.active=m;m.select_set(True)
print('welded import',len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('Weld_original_UV_seams','WELD');mod.merge_threshold=.000003;mod.mode='ALL';bpy.ops.object.modifier_apply(modifier=mod.name)
print('weld',len(m.data.vertices),len(m.data.polygons),flush=True)
mod=m.modifiers.new('Reduce_approved_highpoly','DECIMATE'); mod.ratio=11200/len(m.data.polygons);mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
print('reduced',len(m.data.vertices),len(m.data.polygons),flush=True)
# very thin fins, ensure normals consistent; preserve UV mapping and source color.
for p in m.data.polygons:p.use_smooth=True
for mat in m.data.materials:
 b=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 base_node=b.inputs['Base Color'].links[0].from_node
 img=base_node.image
 for n in list(mat.node_tree.nodes):
  if n not in (b,base_node) and n.type!='OUTPUT_MATERIAL': mat.node_tree.nodes.remove(n)
 b.inputs['Roughness'].default_value=.44;b.inputs['Metallic'].default_value=.02
 img.scale(1024,1024);img.pack()
 mat.name='Wenyao_original_color_atlas'
 for n in mat.node_tree.nodes:
  if n.type=='TEX_IMAGE':n.interpolation='Linear'
for im in list(bpy.data.images):
 if im.users==0:bpy.data.images.remove(im)
m.name='Wenyao_mesh'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out)
