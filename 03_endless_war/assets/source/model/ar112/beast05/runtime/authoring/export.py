import bpy,os,json,struct
D=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=D+'/zhulong_rig_near.blend');rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');m=bpy.data.objects['Zhulong_body'];sc=bpy.context.scene
rig.animation_data.action=None
for p in rig.pose.bones:p.rotation_euler=(0,0,0);p.location=(0,0,0);p.scale=(1,1,1);p.scale.y=.025 if p.name.startswith('eyelid_') else 1
sc.frame_set(1)
def go(lod):
 bpy.ops.export_scene.gltf(filepath=D+f'/AR112_beast05_{lod}.glb',export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_all_influences=False,export_apply=False)
 with open(D+f'/AR112_beast05_{lod}.glb','rb') as f:
  f.read(12);l,t=struct.unpack('<II',f.read(8));g=json.loads(f.read(l))
 tri=sum(g['accessors'][p['indices']]['count']//3 for me in g['meshes'] for p in me['primitives']);names=[a['name'] for a in g['animations']];print(lod,'triangles',tri,'animations',names,'bones',len(g['skins'][0]['joints']),flush=True); assert tri<=(20000 if lod=='near' else 8500);assert set(names)=={'idle','move','attack','skill','hit','death','close_eyes','open_eyes','recover'}
go('near')
bpy.context.view_layer.objects.active=m;bpy.ops.object.select_all(action='DESELECT');m.select_set(True)
# keep small lid, interior, all weighted pieces and preserve original body UVs
mod=m.modifiers.new('Far_lod','DECIMATE');mod.ratio=8050/len(m.data.polygons);mod.use_collapse_triangulate=True
# Move modifier before ARMATURE so all vertex groups interpolate during reduction.
while m.modifiers.find(mod.name)>0:bpy.ops.object.modifier_move_up(modifier=mod.name)
bpy.ops.object.modifier_apply(modifier=mod.name)
for im in bpy.data.images:
 if max(im.size)>1024:im.scale(1024,1024);im.pack()
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=D+'/zhulong_rig_far.blend');go('far')
