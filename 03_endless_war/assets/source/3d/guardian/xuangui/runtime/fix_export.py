import bpy,os
D=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/AR114_xuangui_guardian.blend')
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
mat=m.data.materials[0];bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
node=bs.inputs['Base Color'].links[0].from_node
im=bpy.data.images.load(D+'/xuangui_atlas_1024.jpg',check_existing=False);im.pack();node.image=im
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
bpy.ops.wm.save_as_mainfile(filepath=D+'/AR114_xuangui_guardian.blend')
rig.animation_data.action=None
for p in rig.pose.bones:p.matrix_basis.identity()
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=D+'/guardian_xuangui.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_all_influences=False,export_apply=False,export_image_format='JPEG',export_jpeg_quality=93)
