import bpy, math, json, os, sys
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix
from math import sin,cos,pi,sqrt,radians
D=Path(__file__).parent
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
bpy.ops.import_scene.gltf(filepath=str(D/'pug_near_base.glb'))
body=next(o for o in scene.objects if o.type=='MESH' and 'tripo_node' in o.name)
body.name='Pug_Captain_Body_Skinned'
bpy.context.view_layer.objects.active=body;body.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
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
   q.z+=-(z-.765)*.92*blinkmask
  if name=='smile':q.z+=.016*corner;q.x+=math.copysign(.008,x)*corner
  if name=='mouthOpen':q.z-=.020*mouth*(1-smooth(.625,.66,z));q.y-=.008*mouth
  if name=='surprise':q.z+=.014*brow+(z-.765)*.22*eye;q.z-=.014*mouth
  if name=='sad':q.z-=.013*corner;q.z+=.010*brow*(1-smooth(.07,.15,ax))
  key.data[v.index].co=q
# Attach separate root object to rig bone preserving world matrix; children remain independent.
for name,bn in [('Helmet_Detachable','helmet_socket'),('Backpack_Detachable','backpack_socket')]:
 root=bpy.data.objects[name];world=root.matrix_world.copy()
 root.parent=rig;root.parent_type='BONE';root.parent_bone=bn;bpy.context.view_layer.update();root.matrix_world=world
# Save rig landmarks and audit.
json.dump({'source_sha256':'a167c77e58750ec302269f3197257ef78ddd49cad4e54e58caa02bb5ba5a46b9','bone_spec':spec,'verts':len(body.data.vertices),'tris':len(body.data.polygons),'max_influences':max_influences,'weight_error':weight_err,'note':'x horizontal, Blender Y back, Z up; glTF face +Z'},open(D/'rig_landmarks.json','w'),indent=2)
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
def pose(t,kind):
 if kind=='idle':
  u=t/4; sway=.007*sin(2*pi*u);hipz=-.004+.004*cos(4*pi*u);jump=0
  a=-37+2*sin(2*pi*u); b=-54+2.5*(sin(2*pi*u+.4)-sin(.4));lean=.006*sin(2*pi*u); headtilt=1.2*sin(2*pi*u)
  smile=.25+.10*sin(2*pi*u);mouth=.0;surp=.0
  blink=max(0,1-abs(t-1.75)/.10,1-abs(t-3.35)/.10)
 else:
  sway=0;hipz=interpolate([(0,0),(.34,-.015),(.55,-.022),(.72,0),(1.28,0),(1.50,-.016),(1.8,0),(3,0)],t)
  # jump parabola from .72 to 1.36 (peak 14cm)
  jump=.14*max(0,1-((t-1.04)/.32)**2) if .72<t<1.36 else 0
  a=interpolate([(0,-37),(.32,-45),(.55,-48),(.72,14),(1.04,21),(1.36,19),(1.64,17),(2.05,18),(2.55,-18),(3,-37)],t)
  b=interpolate([(0,-54),(.35,-59),(.55,-61),(.72,18),(1.04,26),(1.36,24),(1.75,22),(2.05,21),(2.55,-35),(3,-54)],t)
  lean=interpolate([(0,0),(.5,-.018),(.8,.008),(1.3,0),(1.55,-.012),(3,0)],t)
  headtilt=interpolate([(0,0),(.4,-1.2),(1.05,1.7),(1.7,-.8),(2.1,1),(3,0)],t)
  smile=interpolate([(0,.25),(.55,.4),(.82,1),(1.8,1),(2.6,.5),(3,.25)],t);mouth=interpolate([(0,0),(.5,.16),(.85,.78),(1.5,.55),(2.2,.3),(3,0)],t);surp=mouth*.35;blink=max(0,1-abs(t-1.48)/.10)
 # Root fixed; body is lifted via hips, feet independently planted except during jump
 for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
 hip=V((sway,0,.235+hipz+jump));sp=hip+V((0,0,.085));ch=sp+V((0,lean*.40,.11));neck=ch+V((0,lean*.60,.125))
 setbone('hips',hip,sp);setbone('spine',sp,ch);setbone('chest',ch,neck)
 # keep rotation small inside helmet; pivot at collar
 qh=Quaternion((0,1,0),radians(headtilt));headtail=neck+qh@V((0,0,.325))
 setbone('head',neck,headtail)
 # ears and jaw follow inherited head action, secondary movement only
 for sd,sgn in [('L',1),('R',-1)]:
  rig.pose.bones['ear.'+sd].rotation_quaternion=Quaternion((0,0,1),radians(sgn*(3*sin(2*pi*t/1.2) if kind=='joy_big' else 1.1*sin(2*pi*t/4))))
 # jaw rotates around its own local X, shape handles most mouth
 rig.pose.bones['jaw'].rotation_quaternion=Quaternion((1,0,0),radians(-3*mouth))
 rig.pose.bones['tail'].rotation_quaternion=Quaternion((0,0,1),radians((7 if kind=='idle' else 12)*sin(2*pi*t/1.4)))
 rig.pose.bones['tail_tip'].rotation_quaternion=Quaternion((0,0,1),radians(3*sin(2*pi*t/1.4+.5)))
 bpy.context.view_layer.update()
 for sd,sgn in [('L',1),('R',-1)]:
  # shoulder actual marker relative chest; raise outwards in V without forcing past dome.
  h=ch+V((sgn*.177,0,.031))
  ar=radians(a+(1.5 if sd=='L' else -1.5)*sin(pi*t/3));br=radians(b)
  d1=V((sgn*cos(ar),-.09,sin(ar))).normalized();d2=V((sgn*cos(br),-.22,sin(br))).normalized()
  el=h+d1*.105;wr=el+d2*.0832;handdir=(d2+V((sgn*.07,-.09,0))).normalized();pa=wr+handdir*.081
  setbone('upper_arm.'+sd,h,el);setbone('forearm.'+sd,el,wr);setbone('paw.'+sd,wr,pa)
  hp=hip+V((sgn*.105,0,0));ank=V((sgn*.105,0,.065+jump));k=solve_knee(hp,ank,L1,L2)
  setbone('thigh.'+sd,hp,k);setbone('shin.'+sd,k,ank);setbone('foot.'+sd,ank,ank+V((0,-.093,-.031)))
 bpy.context.view_layer.update()
 for name,val in [('blink',blink),('smile',smile),('mouthOpen',mouth),('surprise',surp),('sad',0)]:
  body.data.shape_keys.key_blocks[name].value=max(0,min(1,val))
# generate animations and matching morph actions, keying first/last exact.
scene.render.fps=24
def clip(kind,duration):
 frames=int(duration*24)
 rig.animation_data_create();rig.animation_data.action=None
 body.data.shape_keys.animation_data_create();body.data.shape_keys.animation_data.action=None
 action=bpy.data.actions.new(kind);rig.animation_data.action=action
 morph=bpy.data.actions.new(kind);body.data.shape_keys.animation_data.action=morph
 for i in range(frames+1):
  t=i/24
  pose(t if i<frames else 0,kind)
  for pb in rig.pose.bones:
   pb.keyframe_insert('location',frame=i,group=pb.name);pb.keyframe_insert('rotation_quaternion',frame=i,group=pb.name);pb.keyframe_insert('scale',frame=i,group=pb.name)
  for kb in body.data.shape_keys.key_blocks:
   if kb.name!='Basis':kb.keyframe_insert('value',frame=i,group=kb.name)
 action.name=kind;morph.name=kind+'_face'
 for obj,ac in [(rig,action),(body.data.shape_keys,morph)]:
  ad=obj.animation_data;ad.action=None;tr=ad.nla_tracks.new();tr.name=kind;strip=tr.strips.new(kind,0,ac);tr.mute=True
 return frames
clip('idle',4);clip('joy_big',3)
# Set idle active for initial preview; all tracks export by name.
for o in (rig,body.data.shape_keys):
 for tr in o.animation_data.nla_tracks:tr.mute=False
# GLTF export with NLA_TRACKS combines matching tracks into clips.
scene.frame_start=0;scene.frame_end=96;scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True)
# Keep all child accessories in export; no lighting/camera objects in this source project.
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Pug_Captain_Rig_TwoClips.blend'))
bpy.ops.export_scene.gltf(filepath=str(D/'Pug_Captain_Rig_TwoClips.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False)
print('RIG DONE',len(armdata.bones),max_influences,flush=True)
