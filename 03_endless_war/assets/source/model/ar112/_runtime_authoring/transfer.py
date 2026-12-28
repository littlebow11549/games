import bpy,sys,math,json,os,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
low,rsrc,out,kind=sys.argv[sys.argv.index('--')+1:];H={'model10':1.85,'npc_miner01':1.75,'enemy10':2.0}[kind];cap={'model10':7900,'npc_miner01':2900,'enemy10':2900}[kind]
bpy.ops.wm.open_mainfile(filepath=low);sc=bpy.context.scene;old=set(sc.objects);tar=[o for o in old if o.type=='MESH'];assert len(tar)==1;tar=tar[0]
# Welded medium -> final game budget; UV and PBR retain the approved original.
bpy.context.view_layer.objects.active=tar;tar.select_set(True);md=tar.modifiers.new('Final budget','DECIMATE');md.ratio=cap/len(tar.data.polygons);md.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=md.name)
def bounds(o):
 p=[o.matrix_world@Vector(c) for c in o.bound_box];lo=Vector([min(v[i] for v in p) for i in range(3)]);hi=Vector([max(v[i] for v in p) for i in range(3)]);return lo,hi
lo,hi=bounds(tar);c=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z));tar.matrix_world=Matrix.Scale(H/(hi.z-lo.z),4)@Matrix.Translation(-c)@tar.matrix_world;bpy.context.view_layer.update()
a=set(bpy.data.actions);bpy.ops.import_scene.gltf(filepath=rsrc,merge_vertices=True);new=set(sc.objects)-old;rigs=[o for o in new if o.type=='ARMATURE'];assert len(rigs)==1;rig=rigs[0];srcs=[o for o in new if o.type=='MESH' and len(o.vertex_groups)>0];assert len(srcs)==1,[(o.name,o.type,len(o.vertex_groups) if o.type=='MESH' else 0) for o in new];src=srcs[0]
rig.animation_data_clear();rig.data.pose_position='REST';bpy.context.view_layer.update();lo,hi=bounds(src);c=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z));m=Matrix.Scale(H/(hi.z-lo.z),4)@Matrix.Translation(-c)
# Tripo orientation dialog rotated the upload 90deg wrt viewer; find exact matching yaw with measured distances.
verts=[m@src.matrix_world@v.co for v in src.data.vertices];verts2=[tar.matrix_world@v.co for v in tar.data.vertices];polys=[tuple(p.vertices) for p in tar.data.polygons];target_tree=BVHTree.FromPolygons(verts2,polys);candidates=[]
for deg in (0,90,180,270):
 rot=Matrix.Rotation(math.radians(deg),4,'Z');d=np.array([target_tree.find_nearest(rot@v)[3] for v in verts[::max(1,len(verts)//3000)]]);candidates.append((float(np.quantile(d,.90)),deg))
score,deg=min(candidates);M=Matrix.Rotation(math.radians(deg),4,'Z')@m;print('yaw align',candidates,flush=True)
for o in new:
 if o.parent not in new:o.matrix_world=M@o.matrix_world
bpy.context.view_layer.update()
verts=[src.matrix_world@v.co for v in src.data.vertices];polys=[tuple(p.vertices) for p in src.data.polygons];tree=BVHTree.FromPolygons(verts,polys);dist=np.array([tree.find_nearest(tar.matrix_world@v.co)[3] for v in tar.data.vertices]);stats={k:float(v) for k,v in zip(['median','p95','max'],np.quantile(dist,[.5,.95,1]))};print('ARMATURE',rig.name,'BONES',list(rig.data.bones.keys()),'ALIGNMENT meters',stats,flush=True);assert stats['p95']<H*.025 and stats['max']<H*.10,stats
valid={b.name for b in rig.data.bones if b.use_deform};sg={g.name for g in src.vertex_groups};assert len(valid&sg)>=12
for name in sorted(valid&sg):tar.vertex_groups.new(name=name)
bpy.ops.object.select_all(action='DESELECT');tar.select_set(True);bpy.context.view_layer.objects.active=tar
md=tar.modifiers.new('Tripo barycentric weight transfer','DATA_TRANSFER');md.object=src;md.use_vert_data=True;md.data_types_verts={'VGROUP_WEIGHTS'};md.vert_mapping='POLYINTERP_NEAREST';md.layers_vgroup_select_src='ALL';md.layers_vgroup_select_dst='NAME';md.use_object_transform=True;md.mix_mode='REPLACE';md.mix_factor=1.0;bpy.ops.object.modifier_apply(modifier=md.name)
empty=[];max_influences=0
for v in tar.data.vertices:
 gs=[(g.group,g.weight) for g in v.groups if tar.vertex_groups[g.group].name in valid and g.weight>1e-5];gs.sort(key=lambda g:-g[1]);take=gs[:4];tot=sum(w for _,w in take)
 if tot<=1e-8:empty.append(v.index);continue
 for ix in [int(g.group) for g in v.groups]:tar.vertex_groups[ix].remove([v.index])
 for idx,w in take:tar.vertex_groups[idx].add([v.index],w/tot,'REPLACE')
 max_influences=max(max_influences,len(take))
assert not empty,('unweighted',len(empty),empty[:30]);W=tar.matrix_world.copy();tar.parent=rig;tar.matrix_world=W;md=tar.modifiers.new('AR112 Tripo human skin','ARMATURE');md.object=rig;md.use_deform_preserve_volume=True
for o in list(new):
 if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
for a0 in set(bpy.data.actions)-a:
 if not a0.users:bpy.data.actions.remove(a0)
rig.data.pose_position='POSE';rig.name=kind+'_Rig';tar.name=kind+'_Body';bpy.context.view_layer.update();bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=out);print('QA',json.dumps({'alignment_m':stats,'yaw':deg,'vertices':len(tar.data.vertices),'triangles':len(tar.data.polygons),'bones':len(rig.data.bones),'max_influences':max_influences,'unweighted':len(empty),'miner12_triangle_budget':len(tar.data.polygons)*12 if kind=='npc_miner01' else None}),flush=True)
