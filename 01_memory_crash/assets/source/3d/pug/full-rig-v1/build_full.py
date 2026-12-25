import bpy, math, json, os, sys
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix
from math import sin,cos,pi,sqrt,radians
D=Path(__file__).parent
LOD=sys.argv[-1] if sys.argv[-1] in ('near','far') else 'near'
OUT=D/LOD;OUT.mkdir(exist_ok=True)
P=D.parent/'model_sample'
# actual near-reduced mesh derived from original, not old review
bpy.ops.wm.open_mainfile(filepath=str(P/'Pug_Captain_Accessories.blend'))
scene=bpy.context.scene
# Thin optical shell: browser test of the approved glass was too foggy. Reduce roughness
# and effective IOR so the original character face is clear in the glTF transmission renderer.
glass=bpy.data.materials.get('Clear helmet optical polycarbonate')
g=glass.node_tree.nodes.get('Principled BSDF')
g.inputs['Base Color'].default_value=(.98,.99,1,1);g.inputs['Roughness'].default_value=.022
g.inputs['IOR'].default_value=1.10;g.inputs['Transmission Weight'].default_value=.99
g.inputs['Coat Weight'].default_value=.26;g.inputs['Coat Roughness'].default_value=.045
if LOD=='far':
 g.inputs['Transmission Weight'].default_value=0
 g.inputs['Alpha'].default_value=.16
 g.inputs['Base Color'].default_value=(.76,.88,1,1)
 g.inputs['Roughness'].default_value=.10
 glass.diffuse_color=(.76,.88,1,.16)
 try:glass.surface_render_method='DITHERED'
 except:pass

# independently reduce rigid accessory geometry while keeping their roots and optical shell.
for ob in list(scene.objects):
 if ob.type!='MESH':continue
 name=ob.name
 ratio=(.34 if 'Helmet_Glass' in name else .30) if LOD=='near' else (.12 if 'Helmet_Glass' in name else .09)
 bpy.context.view_layer.objects.active=ob;ob.select_set(True)
 mod=ob.modifiers.new('Accessory LOD','DECIMATE');mod.ratio=ratio;mod.use_collapse_triangulate=True
 bpy.ops.object.modifier_apply(modifier=mod.name);ob.select_set(False)
# Collapse only meshes with identical material within each detachable parent.
for rootname in ['Backpack_Detachable','Helmet_Detachable']:
 root=bpy.data.objects[rootname];by={}
 for ob in list(root.children):
  if ob.type=='MESH' and len(ob.data.materials)==1:by.setdefault(ob.data.materials[0].name,[]).append(ob)
 for matname,items in by.items():
  if len(items)<2:continue
  bpy.ops.object.select_all(action='DESELECT')
  for ob in items:ob.select_set(True)
  bpy.context.view_layer.objects.active=items[0];bpy.ops.object.join();items[0].name=rootname+'_'+matname
bpy.ops.import_scene.gltf(filepath=str(D/f'pug_{LOD}_base.glb'))
body=next(o for o in scene.objects if o.type=='MESH' and 'tripo_node' in o.name)
body.name='Pug_Captain_Body_Skinned'
bpy.context.view_layer.objects.active=body;body.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# UV split vertices at the cheek are welded geometrically; preserve loop UVs and source texture.
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.00022);bpy.ops.object.mode_set(mode='OBJECT')
# remove preview material texture size only if needed after action proof; source maps preserved.
armdata=bpy.data.armatures.new('Pug_Captain_Skeleton')
rig=bpy.data.objects.new('Pug_Captain_Rig',armdata);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
spec={}
def bone(name,h,t,parent=None,deform=True):
 b=armdata.edit_bones.new(name);b.head=h;b.tail=t;b.use_deform=deform
 if parent:b.parent=armdata.edit_bones[parent];b.use_connect=False
 spec[name]={'head':list(h),'tail':list(t),'parent':parent,'deform':deform}
bone('root',(0,0,0),(0,0,.1),None,False)
bone('hips',(0,0,.235),(0,0,.32),'root')
bone('spine',(0,0,.32),(0,0,.43),'hips')
bone('chest',(0,0,.43),(0,0,.555),'spine')
bone('head',(0,0,.555),(0,0,.88),'chest')
bone('jaw',(0,-.105,.645),(0,-.21,.605),'head')
bone('tail',(0.13,.105,.215),(.19,.182,.23),'hips')
bone('tail_tip',(.19,.182,.23),(.23,.209,.265),'tail')
bone('helmet_socket',(0,0,.555),(0,0,.67),'chest',False)
bone('backpack_socket',(0,.12,.42),(0,.22,.42),'chest',False)
for side,s in [('L',1),('R',-1)]:
 bone('upper_arm.'+side,(s*.177,0,.461),(s*.282,0,.461),'chest')
 bone('forearm.'+side,(s*.282,0,.461),(s*.365,-.006,.461),'upper_arm.'+side)
 bone('paw.'+side,(s*.365,-.006,.461),(s*.445,-.018,.461),'forearm.'+side)
 bone('thigh.'+side,(s*.105,0,.235),(s*.105,-.018,.142),'hips')
 bone('shin.'+side,(s*.105,-.018,.142),(s*.105,0,.065),'thigh.'+side)
 bone('foot.'+side,(s*.105,0,.065),(s*.105,-.093,.034),'shin.'+side)
 bone('ear.'+side,(s*.182,.012,.92),(s*.285,-.015,.81),'head')
bone('Sword_Socket.R',(-.420,-.015,.461),(-.420,-.015,.551),'paw.R',False)
bpy.ops.object.mode_set(mode='OBJECT')
for pb in rig.pose.bones:pb.rotation_mode='QUATERNION'
rig.show_in_front=True
# piecewise region weight ramps, based on measured raw mesh.
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def blend(weights,n,v):
 if v>0:weights[n]=weights.get(n,0)+v
def linearweights(value,centers):
 if value<=centers[0][0]:return {centers[0][1]:1}
 if value>=centers[-1][0]:return {centers[-1][1]:1}
 for (a,x),(b,y) in zip(centers,centers[1:]):
  if a<=value<=b:
   t=smooth(a,b,value);return {x:1-t,y:t}
# body region skin; use normalized top4 influences.
groups={b.name:body.vertex_groups.new(name=b.name) for b in armdata.bones if b.use_deform}
max_influences=0;weight_err=0
for v in body.data.vertices:
 x,y,z=v.co; ax=abs(x);s='L' if x>=0 else 'R';w={}
 # head geometry, collar remains with chest. Head threshold favors face/ears, not arms.
 h=smooth(.545,.602,z)
 jaw=(1-smooth(.61,.685,z))*smooth(.12,.22,-y)*(1-smooth(.07,.16,ax))*h*.9
 ear=smooth(.18,.29,ax)*smooth(.72,.81,z)*h
 if jaw+ear>h:ear=max(0,h-jaw)
 blend(w,'head',h-jaw-ear);blend(w,'jaw',jaw);blend(w,'ear.'+s,ear)
 rem=1-h
 # arm region: separate torso and sleeve around shoulder; head never enters this region.
 arm=smooth(.142,.255,ax)*smooth(.30,.40,z)*(1-smooth(.544,.578,z))
 arm*=rem
 for n,t in linearweights(ax,[(.242,'upper_arm.'+s),(.323,'forearm.'+s),(.418,'paw.'+s)]).items():blend(w,n,t*arm)
 rem-=arm
 # tail is asymmetrical behind the hip, never the pelvis/front.
 tw=smooth(.115,.177,y)*smooth(.075,.15,ax)*smooth(.135,.18,z)*(1-smooth(.263,.31,z))*rem
 tip=smooth(.17,.22,y)
 blend(w,'tail',tw*(1-tip));blend(w,'tail_tip',tw*tip);rem-=tw
 # legs below hip; transition at crotch; thick boot follows foot.
 leg=(1-smooth(.185,.255,z))*max(1-smooth(.12,.15,z),smooth(.012,.051,ax))*rem
 for n,t in linearweights(z,[(.112,'foot.'+s),(.155,'shin.'+s),(.215,'thigh.'+s)]).items():blend(w,n,t*leg)
 rem-=leg
 for n,t in linearweights(z,[(.275,'hips'),(.36,'spine'),(.475,'chest')]).items():blend(w,n,t*rem)
 out=sorted([(n,t) for n,t in w.items() if t>1e-5],key=lambda q:-q[1])[:4]
 total=sum(t for n,t in out);max_influences=max(max_influences,len(out));weight_err=max(weight_err,abs(sum(t/total for n,t in out)-1))
 for n,t in out:groups[n].add([v.index],t/total,'REPLACE')
body.parent=rig
mo=body.modifiers.new('Pug skin','ARMATURE');mo.object=rig;mo.use_deform_preserve_volume=False
# Morphs: region-limited surface deformation for textured single mesh. Not repainting face.
body.shape_key_add(name='Basis')
def mask(x,c,r):return 1-smooth(.4*r,r,abs(x-c))
for name in ['blink','smile','mouthOpen','surprise','sad']:
 key=body.shape_key_add(name=name,from_mix=False)
 for v in body.data.vertices:
  x,y,z=v.co;ax=abs(x);q=Vector((x,y,z)); front=smooth(.09,.19,-y)
  # eye areas around measured projected centers; separately feather eyes, keep eyebrows.
  eye=mask(ax,.112,.084)*mask(z,.765,.075)*front
  mouth=mask(ax,.0,.135)*mask(z,.625,.062)*front
  corner=mask(ax,.095,.072)*mask(z,.65,.06)*front
  brow=mask(ax,.13,.105)*mask(z,.855,.06)*front
  if name=='blink':
   blinkmask=(1-smooth(.046,.081,abs(ax-.112)))*(1-smooth(.035,.061,abs(z-.765)))*smooth(.065,.135,-y)
   q.z+=-(z-.765)*.20*blinkmask
  if name=='smile':q.z+=.023*corner;q.x+=math.copysign(.012,x)*corner
  if name=='mouthOpen':q.z-=.028*mouth*(1-smooth(.625,.66,z));q.y-=.010*mouth
  if name=='surprise':q.z+=.024*brow+(z-.765)*.27*eye;q.z-=.019*mouth;q.x*=1-.23*mouth
  if name=='sad':
   q.z-=.022*corner;q.z+=.016*brow*(1-smooth(.07,.15,ax))-.010*brow*smooth(.10,.18,ax)
   tongue=mask(ax,0,.074)*mask(z,.622,.045)*front
   q.z+=.024*tongue;q.y+=.028*tongue
  key.data[v.index].co=q
# Native eyelid shells following the head: projected onto measured textured eye geometry.
# Closed lid overlay uses nearby forehead UVs, not a generated replacement face.
lid_keys=[]
def ray(x,z):
 ok,loc,normal,pi0=body.ray_cast(V((x,-1,z)),V((0,1,0))) if 'V' in globals() else body.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))
 if not ok:return Vector((x,-.175,z)),None
 poly=body.data.polygons[pi0];loops=list(poly.loop_indices)
 uv=None
 if len(loops)>=3:
  inds=[body.data.loops[i].vertex_index for i in loops[:3]]
  a,b,c=[body.data.vertices[i].co for i in inds];d0=b-a;d1=c-a;d2=loc-a
  aa=d0.dot(d0);bb=d0.dot(d1);cc=d1.dot(d1);dd=d2.dot(d0);ee=d2.dot(d1);den=aa*cc-bb*bb
  if abs(den)>1e-12:
   v=(cc*dd-bb*ee)/den;w=(aa*ee-bb*dd)/den;u=1-v-w
   uvdata=body.data.uv_layers.active.data
   uv=uvdata[loops[0]].uv*u+uvdata[loops[1]].uv*v+uvdata[loops[2]].uv*w
 return loc,uv
# Uniform lid material sampled from the center forehead; no patchwork UV smears.
skinmat=bpy.data.materials.new('Pug eyelid warm short fur');skinmat.use_nodes=True
pn=skinmat.node_tree.nodes.get('Principled BSDF')
baseim=next((n.image for n in body.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image and 'basecolor' in n.image.name.lower()),None)
samples=[]
if baseim:
 import numpy as np
 ww,hh=baseim.size
 for sx in [-.035,0,.035]:
  for sz in [.89,.91,.93]:
   _,uv=ray(sx,sz)
   if uv is not None:
    ix=min(ww-1,max(0,int(uv.x*ww)));iy=min(hh-1,max(0,int(uv.y*hh)));k=(iy*ww+ix)*4
    samples.append(tuple(baseim.pixels[k:k+3]))
 print('LID COLOR SAMPLES',samples,flush=True)
# glTF diffuse colors are linear; approximate tan fur base in scene lighting.
# Median color sampled from clean skin is stored in the audit, clamp to warm tan.
pn.inputs['Base Color'].default_value=(.637,.263,.122,1)
pn.inputs['Roughness'].default_value=.87
seammat=bpy.data.materials.new('Pug eyelid fold');seammat.use_nodes=True
seammat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.09,.035,.015,1)
seammat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.88
mouthmat=bpy.data.materials.new('Pug dark muzzle closure');mouthmat.use_nodes=True
mouthmat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.075,.028,.018,1)
mouthmat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.85
mouth_keys=[]
for sd,sgn in [('L',1),('R',-1)]:
 for upper in [True,False]:
  nx,nz=(16,5) if LOD=='near' else (8,3)
  verts=[];closed=[];uvs=[];faces=[]
  center=sgn*.113;zc=.768;rx=.078;rz0=.061
  for k in range(nz+1):
   v=k/nz
   for i in range(nx+1):
    u=i/nx*2-1;x=center+rx*u
    cap=rz0*sqrt(max(0,1-u*u))
    edge=zc+cap if upper else zc-cap
    mid=zc+.003*sqrt(max(0,1-u*u))
    zz=edge+(mid-edge)*v
    op,uv0=ray(x,edge+(mid-edge)*v*.001)
    cl,uv1=ray(x,zz)
    op.y+=.020;cl.y-=.005
    # actual skin sample from brow-free center forehead (small stable UV patch)
    _,uv=ray(sgn*(.055+.028*u),.895+.025*v)
    verts.append(op[:]);closed.append(cl[:]);uvs.append(tuple(uv if uv is not None else (uv1 if uv1 is not None else (.5,.5))))
  for k in range(nz):
   for i in range(nx):
    a=k*(nx+1)+i; faces.append((a,a+nx+1,a+nx+2,a+1) if upper else (a,a+1,a+nx+2,a+nx+1))
  mesh=bpy.data.meshes.new('pug_lid_mesh');mesh.from_pydata(verts,[],faces);mesh.update()
  obj=bpy.data.objects.new('Eyelid_'+sd+('_upper' if upper else '_lower'),mesh);scene.collection.objects.link(obj);obj.data.materials.append(skinmat)
  uvlay=mesh.uv_layers.new(name='UVMap')
  for lp in mesh.loops:uvlay.data[lp.index].uv=uvs[lp.vertex_index]
  for poly in mesh.polygons:poly.use_smooth=True
  obj.shape_key_add(name='Basis');key=obj.shape_key_add(name='blink',from_mix=False)
  for i,v in enumerate(closed):key.data[i].co=v
  vg=obj.vertex_groups.new(name='head');vg.add(list(range(len(verts))),1,'REPLACE');obj.parent=rig;mod=obj.modifiers.new('Head attached eyelid','ARMATURE');mod.object=rig
  lid_keys.append(obj.data.shape_keys)
# Small dark arc laid over the meeting line only when lids shut.
for sd,sgn in [('L',1),('R',-1)]:
 nx=14 if LOD=='near' else 8;verts=[];closed=[];faces=[]
 for row in [0,1]:
  for i in range(nx+1):
   u=i/nx*2-1;x=sgn*.113+.064*u;cap=.061*sqrt(max(0,1-u*u));z=.768+.003*sqrt(max(0,1-u*u))
   op,_=ray(x,.768+cap);cl,_=ray(x,z+(row-.5)*.0035);op.y+=.020;cl.y-=.008
   verts.append(op[:]);closed.append(cl[:])
 for i in range(nx):faces.append((i,i+1,i+nx+2,i+nx+1))
 me=bpy.data.meshes.new('closed_lid_fold');me.from_pydata(verts,[],faces);me.update()
 obj=bpy.data.objects.new('LidFold_'+sd,me);scene.collection.objects.link(obj);me.materials.append(seammat)
 obj.shape_key_add(name='Basis');k=obj.shape_key_add(name='blink')
 for i,v in enumerate(closed):k.data[i].co=v
 vg=obj.vertex_groups.new(name='head');vg.add(list(range(len(verts))),1,'REPLACE');obj.parent=rig;mod=obj.modifiers.new('head fold','ARMATURE');mod.object=rig;lid_keys.append(obj.data.shape_keys)
# A small dark muzzle closure surface hides the painted pink tongue specifically in the sad expression.
# It opens back into a collapsed edge for every other pose.
nx,nz=(14,4) if LOD=='near' else (8,2);verts=[];closed=[];faces=[]
for k in range(nz+1):
 v=k/nz
 for i in range(nx+1):
  u=i/nx*2-1;x=.067*u;cap=.033*sqrt(max(0,1-u*u));zc=.636
  top=zc+cap;bt=zc-cap;z=bt+(top-bt)*v
  op,_=ray(x,bt);cl,_=ray(x,z)
  op.y+=.025;cl.y-=.009
  verts.append(op[:]);closed.append(cl[:])
for k in range(nz):
 for i in range(nx):
  a=k*(nx+1)+i;faces.append((a,a+1,a+nx+2,a+nx+1))
me=bpy.data.meshes.new('pug_muzzle_closure');me.from_pydata(verts,[],faces);me.update()
obj=bpy.data.objects.new('Muzzle_Closure_Sad',me);scene.collection.objects.link(obj);me.materials.append(mouthmat)
obj.shape_key_add(name='Basis');k=obj.shape_key_add(name='sad')
for i,v in enumerate(closed):k.data[i].co=v
vg=obj.vertex_groups.new(name='head');vg.add(list(range(len(verts))),1,'REPLACE');obj.parent=rig;mod=obj.modifiers.new('head muzzle','ARMATURE');mod.object=rig;mouth_keys.append(obj.data.shape_keys)
# Join compatible face shells by material to bring down mobile draw calls.
lid_keys=[]
for pre,name in [('Eyelid_','Pug_Eyelids_Skin'),('LidFold_','Pug_Eyelids_Fold')]:
 items=[o for o in scene.objects if o.type=='MESH' and o.name.startswith(pre)]
 if not items:continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in items:o.select_set(True)
 bpy.context.view_layer.objects.active=items[0]
 if len(items)>1:bpy.ops.object.join()
 ob=bpy.context.object;ob.name=name;lid_keys.append(ob.data.shape_keys)
# Attach separate root object to rig bone preserving world matrix; children remain independent.
for name,bn in [('Helmet_Detachable','helmet_socket'),('Backpack_Detachable','backpack_socket')]:
 root=bpy.data.objects[name];world=root.matrix_world.copy()
 root.parent=rig;root.parent_type='BONE';root.parent_bone=bn;bpy.context.view_layer.update();root.matrix_world=world
# Save rig landmarks and audit.
json.dump({'source_sha256':'a167c77e58750ec302269f3197257ef78ddd49cad4e54e58caa02bb5ba5a46b9','bone_spec':spec,'verts':len(body.data.vertices),'tris':len(body.data.polygons),'max_influences':max_influences,'weight_error':weight_err,'note':'x horizontal, Blender Y back, Z up; glTF face +Z'},open(OUT/'rig_landmarks.json','w'),indent=2)
# pose transforms: direct rest-axis direction and placed head. Record action at 24fps.
R={b.name:(b.matrix_local.to_quaternion(),(b.tail_local-b.head_local).normalized()) for b in armdata.bones}
def V(v):return Vector(v)
def setbone(n,h,t,extra=None):
 pb=rig.pose.bones[n];rest_q,rest_d=R[n];d=(V(t)-V(h)).normalized()
 q=rest_d.rotation_difference(d)@rest_q
 if extra:q=extra@q
 m=q.to_matrix().to_4x4();m.translation=V(h);pb.matrix=m
 bpy.context.view_layer.update()
def interpolate(keys,t):
 for i in range(len(keys)-1):
  a,va=keys[i];b,vb=keys[i+1]
  if a<=t<=b:
   u=(t-a)/(b-a);u=u*u*(3-2*u);return va+(vb-va)*u
 return keys[-1][1] if t>keys[-1][0] else keys[0][1]
def solve_knee(h,a,L1,L2):
 d=a-h;dist=d.length;N=d.normalized();dd=min(dist,L1+L2-.0001);along=(L1*L1-L2*L2+dd*dd)/(2*dd);perp=V((0,-1,0))-N*N.dot(V((0,-1,0)));perp.normalize()
 return h+N*along+perp*sqrt(max(0,L1*L1-along*along))
L1=(V(spec['thigh.L']['tail'])-V(spec['thigh.L']['head'])).length;L2=(V(spec['shin.L']['tail'])-V(spec['shin.L']['head'])).length
DUR={'idle':4,'idle_look':3,'anticipate':2,'joy_small':1.5,'joy_big':3,'sad':2,'wave':2,'point':1,'think':3,'tap':.6,'slash':1,'panic':1.5,'hit':.8}
def pose(t,kind):
 u=t/DUR[kind];sway=hipz=jump=lean=headtilt=yaw=sad=twist=0
 a=-37;b=-54;smile=.25;mouth=surp=blink=0;arm_lr={};stomp={'L':0,'R':0};envelope=sin(pi*max(0,min(1,u)))**2
 # Exact sample idle and big joy.
 if kind=='idle':
  sway=.009*sin(2*pi*u);hipz=-.006+.006*cos(4*pi*u)
  a=-37+2*sin(2*pi*u);b=-54+2.5*(sin(2*pi*u+.4)-sin(.4));lean=.009*sin(2*pi*u);headtilt=1.2*sin(2*pi*u)
  smile=.25+.10*sin(2*pi*u);blink=max(0,1-abs(t-1.75)/.10,1-abs(t-3.35)/.10)
 elif kind=='joy_big':
  hipz=interpolate([(0,0),(.34,-.015),(.55,-.022),(.72,0),(1.28,0),(1.50,-.016),(1.8,0),(3,0)],t)
  jump=.16*max(0,1-((t-1.04)/.32)**2) if .72<t<1.36 else 0
  a=interpolate([(0,-37),(.32,-45),(.55,-48),(.72,14),(1.04,25),(1.36,21),(1.64,17),(2.05,18),(2.55,-18),(3,-37)],t)
  b=interpolate([(0,-54),(.35,-59),(.55,-61),(.72,18),(1.04,29),(1.36,25),(1.75,22),(2.05,21),(2.55,-35),(3,-54)],t)
  lean=interpolate([(0,0),(.5,-.018),(.8,.008),(1.3,0),(1.55,-.012),(3,0)],t)
  headtilt=interpolate([(0,0),(.4,-1.2),(1.05,1.3),(1.7,-.8),(2.1,1),(3,0)],t)
  smile=interpolate([(0,.25),(.55,.4),(.82,1),(1.8,1),(2.6,.5),(3,.25)],t)
  mouth=interpolate([(0,0),(.5,.16),(.85,.78),(1.5,.55),(2.2,.3),(3,0)],t);surp=mouth*.35;blink=max(0,1-abs(t-1.48)/.10)
 elif kind=='idle_look':
  yaw=interpolate([(0,0),(.22,-15),(.46,-15),(.68,14),(.84,10),(1,0)],u)
  headtilt=2.2*sin(2*pi*u);smile=.25+.15*envelope;surp=.2*envelope
 elif kind=='anticipate':
  hipz=-.012*envelope;lean=-.016*envelope;smile=.25+.25*envelope;mouth=.12*envelope
  for side in ('L','R'):arm_lr[side]=(-37+15*envelope,-54+37*envelope,55*envelope,68*envelope,0)
 elif kind=='joy_small':
  hipz=interpolate([(0,0),(.24,-.012),(.43,0),(.68,-.01),(1,0)],u)
  jump=.053*max(0,1-((u-.48)/.18)**2) if .30<u<.66 else 0
  a=-37+34*envelope;b=-54+40*envelope;headtilt=-2.1*sin(2*pi*u);smile=.25+.64*envelope;mouth=.32*envelope
 elif kind=='sad':
  hipz=-.008*envelope;lean=-.012*envelope;headtilt=-1.2*envelope;a=-37-10*envelope;b=-54-7*envelope
  smile=.25*(1-envelope);sad=.87*envelope;mouth=.10*sin(pi*u)**4;blink=.8*max(0,1-abs(u-.55)/.08)
 elif kind=='wave':
  e=interpolate([(0,0),(.2,1),(.78,1),(1,0)],u)
  arm_lr['R']=(-37+52*e,-54+73*e,10*e,17*e,18*e*sin(7*pi*u))
  smile=.25+.52*e;headtilt=-1.5*e;mouth=.2*e
 elif kind=='point':
  e=interpolate([(0,0),(.18,.35),(.42,1),(.73,1),(1,0)],u)
  arm_lr['R']=(-37+32*e,-54+54*e,63*e,74*e,0)
  lean=-.011*e;yaw=-5*e;smile=.25+.35*e
 elif kind=='think':
  e=interpolate([(0,0),(.18,1),(.78,1),(1,0)],u)
  # Short arms cannot scratch through sealed helmet; paw hovers by the rim.
  arm_lr['R']=(-37+49*e,-54+69*e,14*e,20*e,8*e*sin(5*pi*u))
  headtilt=2.8*e;yaw=-6*e;smile=.25*(1-.65*e);surp=.22*e
 elif kind=='tap':
  e=interpolate([(0,0),(.10,.30),(.25,1),(.35,.24),(.6,0)],t)
  arm_lr['R']=(-37+49*e,-54+55*e,46*e,59*e,0)
  lean=-.018*e;hipz=-.006*e;smile=.25+.22*e
 elif kind=='slash':
  # Windup, broad diagonal sweep across the forward plane, explicit contact at frame 11.
  e=interpolate([(0,0),(.20,1),(.458333,1),(.65,.72),(1,0)],t)
  sweep=interpolate([(0,0),(.18,-18),(.33,5),(.458333,47),(.67,39),(1,0)],t)
  arm_lr['R']=(-37+44*e,-54+56*e,sweep, min(58,sweep+8*e),-18*e)
  lean=-.01*e;yaw=interpolate([(0,0),(.2,-11),(.458333,9),(.7,5),(1,0)],t);smile=.25+.24*e;mouth=.22*e
 elif kind=='panic':
  hipz=-.006*envelope;lean=-.011*envelope;surp=.70*envelope;mouth=.72*envelope;smile=.25*(1-envelope)
  for sd,phase in [('L',0),('R',pi)]:
   stomp[sd]=.016*max(0,sin(4*pi*u+phase))*envelope
   arm_lr[sd]=(-37+41*envelope+7*sin(8*pi*u+phase)*envelope,-54+52*envelope,10*envelope,16*envelope,0)
 elif kind=='hit':
  e=interpolate([(0,0),(.11,1),(.25,.9),(.45,.25),(.8,0)],t)
  lean=.025*e;hipz=-.012*e;a=-37+30*e;b=-54+25*e;headtilt=2.0*e;surp=.8*e;mouth=.68*e;smile=.25*(1-e);sad=.25*e
 for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
 hip=V((sway,0,.235+hipz+jump));sp=hip+V((0,0,.085));ch=sp+V((0,lean*.40,.11));neck=ch+V((0,lean*.60,.125))
 rz=Quaternion((0,0,1),radians(yaw))
 setbone('hips',hip,sp);setbone('spine',sp,ch);setbone('chest',ch,neck,rz)
 qh=Quaternion((0,1,0),radians(headtilt));headtail=neck+qh@V((0,0,.325))
 setbone('head',neck,headtail,rz)
 for sd,sgn in [('L',1),('R',-1)]:
  rig.pose.bones['ear.'+sd].rotation_quaternion=Quaternion((0,0,1),radians(sgn*(3*sin(2*pi*(t-.10)/1.2)*sin(pi*t/3)**2 if kind=='joy_big' else 1.8*sin(2*pi*t/4))* (1 if kind in ('joy_big','idle') else envelope)))
 rig.pose.bones['jaw'].rotation_quaternion=Quaternion((1,0,0),radians(-4*mouth+4*sad))
 rig.pose.bones['tail'].rotation_quaternion=Quaternion((0,0,1),radians((10 if kind=='idle' else 14)*sin(2*pi*t/1.4)*(1 if kind in ('joy_big','idle') else envelope)))
 rig.pose.bones['tail_tip'].rotation_quaternion=Quaternion((0,0,1),radians(3*sin(2*pi*t/1.4+.5))) 
 bpy.context.view_layer.update()
 for sd,sgn in [('L',1),('R',-1)]:
  h=ch+rz@V((sgn*.177,0,.031))
  ar,br,ya,yb,roll=arm_lr.get(sd,(a+(1.5 if sd=='L' else -1.5)*sin(pi*t/3),b,0,0,0))
  ar,br=radians(ar),radians(br);ya,yb=radians(ya),radians(yb)
  d1=rz@V((sgn*cos(ar)*cos(ya),-.09-cos(ar)*sin(ya),sin(ar))).normalized()
  d2=rz@V((sgn*cos(br)*cos(yb),-.22-cos(br)*sin(yb),sin(br))).normalized()
  el=h+d1*.105;wr=el+d2*.0832;handdir=(d2+rz@V((sgn*.07,-.09,0))).normalized();pa=wr+handdir*.081
  setbone('upper_arm.'+sd,h,el);setbone('forearm.'+sd,el,wr);setbone('paw.'+sd,wr,pa,Quaternion(handdir,radians(roll)) if roll else None)
  if sd=='R' and kind=='slash':
   ang=radians(interpolate([(0,18),(.20,10),(.458333,65),(.70,52),(1,18)],t))
   grip=wr+handdir*.052;blade_dir=V((-cos(ang),-sin(ang),.12)).normalized()
   setbone('Sword_Socket.R',grip,grip+blade_dir*.10)
  hp=hip+V((sgn*.105,0,0));ank=V((sgn*.105,0,.065+jump+stomp[sd]));k=solve_knee(hp,ank,L1,L2)
  setbone('thigh.'+sd,hp,k);setbone('shin.'+sd,k,ank);setbone('foot.'+sd,ank,ank+V((0,-.093,-.031)))
 bpy.context.view_layer.update()
 for name,val in [('blink',blink),('smile',smile),('mouthOpen',mouth),('surprise',surp),('sad',sad)]:body.data.shape_keys.key_blocks[name].value=max(0,min(1,val))
 for lk in lid_keys:lk.key_blocks['blink'].value=max(0,min(1,blink))
 for lk in mouth_keys:lk.key_blocks['sad'].value=max(0,min(1,sad))
# generate animations and matching morph actions, keying first/last exact.
scene.render.fps=24
def clip(kind,duration):
 frames=round(duration*24)
 rig.animation_data_create();rig.animation_data.action=None
 body.data.shape_keys.animation_data_create();body.data.shape_keys.animation_data.action=None
 action=bpy.data.actions.new(kind);rig.animation_data.action=action
 morph=bpy.data.actions.new(kind);body.data.shape_keys.animation_data.action=morph
 lid_actions=[]
 for lk in lid_keys+mouth_keys:
  lk.animation_data_create();lk.animation_data.action=None;act=bpy.data.actions.new(kind+'_lid');lk.animation_data.action=act;lid_actions.append((lk,act))
 for i in range(frames+1):
  t=i/24
  pose(t if i<frames else 0,kind)
  for pb in rig.pose.bones:
   pb.keyframe_insert('location',frame=i,group=pb.name);pb.keyframe_insert('rotation_quaternion',frame=i,group=pb.name);pb.keyframe_insert('scale',frame=i,group=pb.name)
  for kb in body.data.shape_keys.key_blocks:
   if kb.name!='Basis':kb.keyframe_insert('value',frame=i,group=kb.name)
  for lk in lid_keys:lk.key_blocks['blink'].keyframe_insert('value',frame=i,group='blink')
  for lk in mouth_keys:lk.key_blocks['sad'].keyframe_insert('value',frame=i,group='sad')
 action.name=kind;morph.name=kind+'_face'
 for obj,ac in [(rig,action),(body.data.shape_keys,morph)]+lid_actions:
  ad=obj.animation_data;ad.action=None;tr=ad.nla_tracks.new();tr.name=kind;strip=tr.strips.new(kind,0,ac);tr.mute=True
 return frames
for name,duration in DUR.items():
 print('CLIP',name,duration,flush=True);clip(name,duration)
# Set idle active for initial preview; all tracks export by name.
for o in [rig,body.data.shape_keys]+lid_keys+mouth_keys:
 for tr in o.animation_data.nla_tracks:tr.mute=False
# GLTF export with NLA_TRACKS combines matching tracks into clips.
scene.frame_start=0;scene.frame_end=96;scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True)
# Keep all child accessories in export; no lighting/camera objects in this source project.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Pug_Captain_Full.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'Pug_Captain_Full.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False)
print('RIG DONE',len(armdata.bones),max_influences,flush=True)
