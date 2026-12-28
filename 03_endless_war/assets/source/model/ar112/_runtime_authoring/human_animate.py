import bpy,sys,math,re,json,os,numpy as np
from mathutils import Vector as V,Quaternion,Matrix
src,out,k=sys.argv[sys.argv.index('--')+1:];H={'model10':1.85,'npc_miner01':1.75,'enemy10':2.0}[k]
bpy.ops.wm.open_mainfile(filepath=src);sc=bpy.context.scene;sc.render.fps=24
rig=next(o for o in sc.objects if o.type=='ARMATURE');body=next(o for o in sc.objects if o.type=='MESH');rig.animation_data_clear();B=rig.pose.bones
# Native rig mapping verified against actual skeleton before authoring clips.
def nn(s):return re.sub('[^a-z0-9]','',s.lower().split(':')[-1]).replace('mixamorig','').replace('tripo','')
def resolve(*ns):
 a={nn(n) for n in ns};r=[b for b in B if nn(b.name) in a];assert len(r)==1,(ns,[b.name for b in B]);return r[0]
hip=resolve('Hips','Pelvis','Hip');sp=resolve('Spine','Spine01','Spine_01');head=resolve('Head');D={}
for s,tag in [('Left','L'),('Right','R')]:
 D[s]={}
 for key,aliases in {'arm':['Arm','UpperArm','Upper_Arm'],'fore':['ForeArm','LowerArm','Lower_Arm'],'hand':['Hand','Wrist'],'leg':['UpLeg','UpperLeg','Thigh','Upper_Leg'],'shin':['Leg','LowerLeg','Calf','Shin'],'foot':['Foot','Ankle']}.items():D[s][key]=resolve(*[x for a in aliases for x in (s+a,a+s,a+tag,tag+a)])
print('AR112 bones',hip.name,sp.name,head.name,{s:{k:b.name for k,b in z.items()}for s,z in D.items()},flush=True)
coat=[]
if k=='model10':
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT');eb=rig.data.edit_bones;wi=rig.matrix_world.inverted()
 for sign,tag in [(1,'L'),(-1,'R')]:
  b=eb.new('coat_'+tag);b.head=wi@V((sign*.115*H,.025*H,.58*H));b.tail=wi@V((sign*.16*H,.05*H,.32*H));b.parent=eb[hip.name];b.use_deform=True;coat.append(b.name)
 bpy.ops.object.mode_set(mode='OBJECT');B=rig.pose.bones
 for nm in coat:body.vertex_groups.new(name=nm)
 # Correct coat weights only on coat/hip area; hands must never share cloth bones.
 # Tripo A-pose can leak nearby finger weights into the skirt. Reject these by geometry.
 for v in body.data.vertices:
  x,y,z=(body.matrix_world@v.co)/H;gs=[(int(g.group),float(g.weight))for g in v.groups];armw=sum(w for i,w in gs if any(t in body.vertex_groups[i].name.lower() for t in ('hand','arm','shoulder')))
  legw=sum(w for i,w in gs if any(q in body.vertex_groups[i].name.lower() for q in ('leg','hips','foot','toe')))
  # A-pose close arms can assign stray fingers to the coat and upper leg. Remove only where actual lower-body support is already dominant and geometry clearly belongs to hips/legs.
  if .28<z<.615 and armw>.001 and legw>.27 and (abs(x)<.170 or (abs(x)<.198 and y>.040)):
   clean=[(i,w)for i,w in gs if not any(t in body.vertex_groups[i].name.lower() for t in ('hand','arm','shoulder'))];total=sum(w for i,w in clean)
   if total>1e-6:
    for i in [int(g.group)for g in v.groups]:body.vertex_groups[i].remove([v.index])
    for i,w in clean:body.vertex_groups[i].add([v.index],w/total,'REPLACE')
    gs=[(i,w/total) for i,w in clean];armw=0
  if .31<z<.59 and .10<abs(x)<.180 and (y>.012 or abs(x)>.135) and armw<.45:
   w=min(.92,max(0,(.59-z)/.19))*min(1,max(0,(abs(x)-.10)/.045))*max(0,1-armw/.45);nm='coat_L' if x>0 else 'coat_R'
   good=[(i,t)for i,t in gs if not any(q in body.vertex_groups[i].name.lower() for q in ('hand','arm','shoulder','coat'))];good=sorted(good,key=lambda g:-g[1])[:3];tot=sum(t for _,t in good)
   if tot<1e-6: good=[(body.vertex_groups.get(hip.name).index,1.0)];tot=1
   if tot>0 and w>.005:
    for ix in [int(g.group) for g in v.groups]:body.vertex_groups[ix].remove([v.index])
    for ix,g in good:body.vertex_groups[ix].add([v.index],(1-w)*g/tot,'REPLACE')
    body.vertex_groups[nm].add([v.index],w,'REPLACE')
def attach(obj,bone,world):
 obj.parent=rig;obj.parent_type='BONE';obj.parent_bone=bone.name;obj.matrix_world=world
if k=='npc_miner01':
 lamp=bpy.data.objects.new('miner_headlamp_anchor',None);sc.collection.objects.link(lamp);attach(lamp,head,Matrix.Translation(V((0,-.07*H,.94*H))));lamp.empty_display_size=.025
 # Keep the lamp surface on the helmet, while the beam remains engine-owned.
 base=body.data.materials[0];em=base.copy();em.name='Miner_Headlamp_Emission';bs=next(n for n in em.node_tree.nodes if n.type=='BSDF_PRINCIPLED');bs.inputs['Emission Color'].default_value=(1,.59,.14,1);bs.inputs['Emission Strength'].default_value=.22;body.data.materials.append(em)
 uniform=base.copy();uniform.name='Miner_Uniform_shared_atlas';body.data.materials.append(uniform)
 # identify orange clothing via original albedo at each triangle UV centroid
 img=next(n.image for n in base.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and 'basecolor' in n.image.name.lower());w,h=img.size;px=np.empty(w*h*4,dtype=np.float32);img.pixels.foreach_get(px);px=px.reshape(h,w,4);uv=body.data.uv_layers.active.data
 selected=0;lampfaces=0
 for poly in body.data.polygons:
  c=body.matrix_world@poly.center;x,y,z=c/H
  u=sum(uv[j].uv.x for j in poly.loop_indices)/len(poly.loop_indices);v=sum(uv[j].uv.y for j in poly.loop_indices)/len(poly.loop_indices);r,g,b,_=px[min(h-1,max(0,int(v*h))),min(w-1,max(0,int(u*w)))]
  if abs(x)<.040 and .93<z<.993 and y<-.020 and r>g*1.05 and g>b*1.10:poly.material_index=1;lampfaces+=1
  elif .11<z<.82 and r>max(.10,g*1.18) and g>b*1.15:poly.material_index=2;selected+=1
 print('miner uniform & headlamp surfaces',selected,lampfaces,flush=True)
shield=None;shield_mount=None
if k=='enemy10':
 def mat(name,color,metal=0,rough=.45):
  m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color[:3],1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Alpha'].default_value=color[3];return m
 frame=mat('Shield_SilverFrame',(.51,.57,.60,1),.75,.27);panel=mat('Shield_TransparentCyan',(.22,.74,.93,.38),.05,.17);cyan=mat('Shield_CyanTrim',(.12,.75,.87,1),.4,.24)
 W=.70;Z=1.08;cut=.095;th=.055;vs=[];fs=[];ms=[]
 def ring(w,h,c,y):return [(-w/2+c,y,h/2),(w/2-c,y,h/2),(w/2,y,h/2-c),(w/2,y,-h/2+c),(w/2-c,y,-h/2),(-w/2+c,y,-h/2),(-w/2,y,-h/2+c),(-w/2,y,h/2-c)]
 for y in [-th/2,th/2]:vs+=ring(W,Z,cut,y)+ring(W-.10,Z-.10,.06,y)
 for i in range(8):
  j=(i+1)%8
  for f in [(i,j,8+j,8+i),(16+i,24+i,24+j,16+j),(i,16+i,16+j,j),(8+i,8+j,24+j,24+i)]:fs.append(f);ms.append(0)
 start=len(vs);vs+=ring(W-.09,Z-.09,.061,0);fs.append(tuple(range(start,start+8)));ms.append(1)
 def block(x,z,w,h,d):
  st=len(vs);vs.extend([(x+a*w/2,b*d/2-.025,z+c*h/2)for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]])
  for f in [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:fs.append(tuple(st+i for i in f));ms.append(2)
 for x,z,w,h in [(-.32,0,.045,.13),(.32,0,.045,.13),(0,-.51,.13,.041)]:block(x,z,w,h,.025)
 me=bpy.data.meshes.new('AR112_Guard_ShieldMesh');me.from_pydata(vs,[],fs);me.update();shield=bpy.data.objects.new('guard_shield',me);sc.collection.objects.link(shield)
 for m in [frame,panel,cyan]:me.materials.append(m)
 for p,i in zip(me.polygons,ms):p.material_index=i
 hand=D['Left']['hand'];bpy.context.view_layer.update();pos=rig.matrix_world@hand.head
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT');eb=rig.data.edit_bones;wi=rig.matrix_world.inverted();mount=eb.new('shield_mount');mount.head=wi@(pos+V((0,-.16,-.20)));mount.tail=wi@(pos+V((0,-.16,0.00)));mount.parent=eb[hand.name];mount.use_deform=False;bpy.ops.object.mode_set(mode='OBJECT');B=rig.pose.bones;shield_mount=B['shield_mount'];attach(shield,shield_mount,Matrix.Translation(pos+V((0,-.16,-.20))));me.calc_loop_triangles();assert len(me.loop_triangles)<=400
 # Separate cyan crystalline module on the original harness: no baked effect, attach to spine.
 from mathutils.bvhtree import BVHTree
 verts=[body.matrix_world@v.co for v in body.data.vertices];polys=[tuple(p.vertices) for p in body.data.polygons];T=BVHTree.FromPolygons(verts,polys);p=T.ray_cast(V((0,.7*H,.72*H)),V((0,-1,0)))[0];assert p is not None
 weakmat=mat('Core_Weakpoint_Cyan',(.13,.74,.86,1),.3,.24);bs=next(n for n in weakmat.node_tree.nodes if n.type=='BSDF_PRINCIPLED');bs.inputs['Emission Color'].default_value=(.05,.45,.58,1);bs.inputs['Emission Strength'].default_value=.35
 # layered bevel octagonal housing and an inset cyan plate, width .14m, height .22m
 vv=[];ff=[];mi=[]
 for j,(ww,hh,cut,yy) in enumerate([(.15,.23,.025,0),(.15,.23,.025,.025),(.11,.18,.017,.040)]):vv+=ring(ww,hh,cut,yy)
 for j in (0,1):
  for i in range(8):ii=(i+1)%8;ff.append((j*8+i,j*8+ii,(j+1)*8+ii,(j+1)*8+i));mi.append(0)
 ff.append(tuple(range(16,24)));mi.append(1)
 mm=bpy.data.meshes.new('CoreWeakpoint_Mesh');mm.from_pydata(vv,[],ff);mm.update();core=bpy.data.objects.new('guard_core_weakpoint',mm);sc.collection.objects.link(core);mm.materials.append(frame);mm.materials.append(weakmat)
 for po,i in zip(mm.polygons,mi):po.material_index=i
 spine2=resolve('Spine2','Spine02');attach(core,spine2,Matrix.Translation(p+V((0,.01,0))));mm.calc_loop_triangles();assert len(mm.loop_triangles)+len(body.data.polygons)<=3000
# native pose space, leg IK is floor constrained
B=rig.pose.bones;rig.data.pose_position='POSE';bpy.context.view_layer.update();rest={b.name: b.matrix.copy() for b in B};R=rig.matrix_world.to_3x3();Ri=R.inverted();F=(Ri@V((0,-1,0))).normalized()
def update():bpy.context.view_layer.update()
def reset():
 for b in B:b.rotation_mode='QUATERNION';b.matrix_basis=Matrix.Identity(4)
 update()
def orient(b,child,world):
 d=(Ri@V(world)).normalized();cur=(child.head-b.head).normalized();q=cur.rotation_difference(d)@b.matrix.to_quaternion();b.matrix=Matrix.Translation(b.head)@q.to_matrix().to_4x4();update()
def turn(b,axis,a):
 if abs(a)<1e-7:return
 q=Quaternion((Ri@V(axis)).normalized(),a)@b.matrix.to_quaternion();b.matrix=Matrix.Translation(b.head)@q.to_matrix().to_4x4();update()
def shift(b,d):m=b.matrix.copy();m.translation+=Ri@V(d);b.matrix=m;update()
def leg(s,delta):
 a,b,f=(D[s][x]for x in ['leg','shin','foot']);A=a.head.copy();goal=rest[f.name].translation+Ri@V(delta);v=goal-A;u=v.normalized();l1=(rest[b.name].translation-rest[a.name].translation).length;l2=(rest[f.name].translation-rest[b.name].translation).length;d=max(abs(l1-l2)+.0001,min(v.length,l1+l2-.0001));c=(l1*l1+d*d-l2*l2)/(2*d);h=math.sqrt(max(0,l1*l1-c*c));p=F-u*F.dot(u);p.normalize();K=A+u*c+p*h
 orient(a,b,R@(K-A));orient(b,f,R@(goal-b.head));m=rest[f.name].copy();m.translation=f.head;f.matrix=m;update()
def blend(a,b,q):return tuple((1-q)*x+q*y for x,y in zip(a,b))
def smooth(x):x=max(0,min(1,x));return x*x*(3-2*x)
def pulse(t,a=.22,b=.45,c=.88):return smooth(t/a) if t<a else 1 if t<b else 1-smooth((t-b)/(c-b))
clips={'model10':{'idle':2.4,'move':.92,'command':2.1,'stop':1.8,'take_core':2.4,'kneel':2.4},'npc_miner01':{'idle':2.2,'move':.83,'crouch':1.25,'stand_up':1.25,'hit':.7,'enter_cage':1.9},'enemy10':{'idle':2.4,'move':1.05,'guard':1.2,'attack':1.25,'skill':2.0,'hit':.65,'death':2.3}}[k]
qa={};qa_dir=os.path.dirname(out)
for n,T in clips.items():
 act=bpy.data.actions.new(n);act.use_fake_user=True;rig.animation_data_create();rig.animation_data.action=act;count=round(T*24)+1;sc.frame_start=1;sc.frame_end=count
 for frameidx in range(1,count+1):
  sc.frame_set(frameidx);reset();t=(frameidx-1)/(count-1);a=math.tau*t;q=pulse(t);arm={};fore={};feet={};drop=-.004*H*(1+math.cos(a));lean=0;twist=0;headrot=0
  for s,sign in [('Left',1),('Right',-1)]:
   arm[s]=(sign*.19,-.02,-1);fore[s]=(sign*.13,-.09,-1);feet[s]=(0,0,0)
   if n=='move':
    p=(t+(0 if sign==1 else .5))%1;step=.22*H
    if p<.55:dy=-step/2+step*(p/.55);lz=0
    else:u=(p-.55)/.45;dy=step/2-step*smooth(u);lz=.075*H*math.sin(math.pi*u)
    feet[s]=(0,dy,lz);arm[s]=(sign*.14,sign*.52*math.sin(a),-1);fore[s]=(sign*.1,sign*.54*math.sin(a)-.36,-.85)
  if n=='move':drop=-.018*H*(1+math.cos(2*a));lean=-.10;twist=.1*math.sin(a)
  if n=='idle':lean=.025*math.sin(a);headrot=.025*math.sin(a+.6)
  if n=='command':arm['Right']=blend(arm['Right'],(-.25,-.90,-.30),q);fore['Right']=blend(fore['Right'],(-.19,-.92,-.21),q);arm['Left']=blend(arm['Left'],(.45,0,-.9),.7*q);fore['Left']=blend(fore['Left'],(-.35,-.25,.5),.7*q);twist=.15*q
  if n=='stop':arm['Right']=blend(arm['Right'],(-.29,-.78,-.56),q);fore['Right']=blend(fore['Right'],(-.20,-.82,.51),q);headrot=-.08*q
  if n=='take_core':
   for s,sign in [('Left',1),('Right',-1)]:arm[s]=blend(arm[s],(sign*.06,-.72,-.67),q);fore[s]=blend(fore[s],(-sign*.12,-.68,.42),q)
   lean=-.13*q
  if n in ['kneel','crouch','stand_up','enter_cage','death']:
   e=smooth(t) if n in ['kneel','crouch','death'] else 1-smooth(t) if n=='stand_up' else q
   drop=-H*(.28 if n=='death' else .215 if n=='kneel' else .16)*e;lean=(-.75 if n=='death' else -.33)*e;headrot=-.12*e
   for s,sign in [('Left',1),('Right',-1)]:arm[s]=blend(arm[s],(sign*.13,-.68,-.64),e);fore[s]=blend(fore[s],(sign*.10,-.6,.48),e)
   if n in ['kneel','death']:feet['Right']=(0,.12*H*e,0);feet['Left']=(0,-.09*H*e,0)
   if n=='enter_cage':feet['Left']=(0,-.05*H*q*math.sin(a),max(0,.035*H*q*math.sin(a)));feet['Right']=(0,.05*H*q*math.sin(a),max(0,-.035*H*q*math.sin(a)))
  if n=='hit':lean=.23*q;twist=.18*q;headrot=.2*q
  if k=='enemy10':
   arm['Left']=blend(arm['Left'],(.27,-.32,-.90),.9);fore['Left']=(.10,-.62,-.45)
   if n in ['guard','attack','skill']:
    e=smooth(t) if n=='guard' else q;arm['Left']=blend(arm['Left'],(.32,-.73,-.45),e);fore['Left']=blend(fore['Left'],(.08,-.75,.38),e);lean=-.08*e;twist=-.18*e
    if n=='attack':fore['Left']=blend(fore['Left'],(.08,-.96,-.10),e);lean=-.28*e
    if n=='skill':arm['Right']=blend(arm['Right'],(-.72,-.60,-.25),e);fore['Right']=blend(fore['Right'],(-.76,-.62,-.15),e)
  shift(hip,(0,0,drop));turn(sp,(1,0,0),lean);turn(sp,(0,0,1),twist);turn(head,(1,0,0),headrot)
  for s in D:leg(s,feet[s]);orient(D[s]['arm'],D[s]['fore'],arm[s]);orient(D[s]['fore'],D[s]['hand'],fore[s])
  if k=='model10' and n in ('command','stop'):
   hand=D['Right']['hand'];turn(hand,(1,0,0),.18*q if n=='stop' else -.06*q)
  if shield_mount:
   hand=D['Left']['hand'];p=rig.matrix_world@hand.head;offset=V((.02,-.16,-.20 if n!='death' else -.09));m=rest[shield_mount.name].copy();rot=Quaternion((Ri@V((0,0,1))).normalized(),(.30 if n=='guard' else .17)*q)@m.to_quaternion();rot=(Quaternion((Ri@V((1,0,0))).normalized(),.96*smooth(t))@rot) if n=='death' else rot;m=rot.to_matrix().to_4x4();m.translation=rig.matrix_world.inverted()@(p+offset);shield_mount.matrix=m;update()
  for i,co in enumerate(coat):turn(B[co],(1,0,0),((.12 if n=='move' else .035)*math.sin(a+(i*math.pi)))+(max(0,-drop/H)*.7))
  for b in B:b.keyframe_insert(data_path='location',frame=frameidx,group=b.name);b.keyframe_insert(data_path='rotation_quaternion',frame=frameidx,group=b.name)
 lows=[]
 for f in range(1,count+1):
  sc.frame_set(f);deps=bpy.context.evaluated_depsgraph_get();ob=body.evaluated_get(deps);me=ob.to_mesh();lows.append(min((ob.matrix_world@v.co).z for v in me.vertices));ob.to_mesh_clear()
 qa[n]={'fps':24,'frames':count,'duration':(count-1)/24,'floor_min':min(lows),'floor_max_of_minima':max(lows)};print('CLIP',n,qa[n],flush=True);rig.animation_data.action=None
reset();sc.frame_set(1);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb','.blend'));bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_all_influences=False,export_influence_nb=4)
body.data.calc_loop_triangles();qa['_asset']={'body_triangles':len(body.data.loop_triangles),'bones':len(rig.data.bones),'12_miners_total_tris':12*len(body.data.loop_triangles) if k=='npc_miner01' else None,'shield_triangles':len(shield.data.loop_triangles) if shield else 0,'lamp_anchor':k=='npc_miner01'};open(out+'.qa.json','w').write(json.dumps(qa,indent=2));print('QA',qa,flush=True)
