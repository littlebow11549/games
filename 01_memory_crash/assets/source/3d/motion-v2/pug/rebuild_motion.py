import bpy, math, json
from pathlib import Path
from mathutils import Vector as V, Quaternion as Q, Matrix
from math import sin,cos,pi,radians,sqrt
D=Path(__file__).parent
src=D.parent.parent/'full_rig/mouth-v2/near/Pug_Captain_Mouth_v2.blend'
bpy.ops.wm.open_mainfile(filepath=str(src))
s=bpy.context.scene;rig=bpy.data.objects['Pug_Captain_Rig'];body=bpy.data.objects['Pug_Captain_Body_Skinned']
sk=body.data.shape_keys
lidobjs=[bpy.data.objects[n] for n in ('Pug_Eyelids_Skin','Pug_Eyelids_Fold')]
targets=[rig,sk]+[o.data.shape_keys for o in lidobjs]
for target in targets:
 target.animation_data_clear()
# retain original body/material/skeleton, repair the transparent visor; preserve detachable hierarchy
g=bpy.data.materials['Clear helmet optical polycarbonate'];p=g.node_tree.nodes.get('Principled BSDF')
p.inputs['Transmission Weight'].default_value=0;p.inputs['Alpha'].default_value=.09;p.inputs['Roughness'].default_value=.13;p.inputs['Base Color'].default_value=(.67,.85,.97,1)
g.diffuse_color=(.67,.85,.97,.09)
try:g.surface_render_method='DITHERED'
except:pass
for rootname in ('Helmet_Detachable','Backpack_Detachable'):
 root=bpy.data.objects[rootname];obs=[o for o in root.children if o.type=='MESH' and 'Glass' not in o.name]
 if len(obs)>1:
  bpy.ops.object.select_all(action='DESELECT')
  for o in obs:o.select_set(True)
  bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();obs[0].name=rootname+'_Opaque'
# Closed lid skin spans curved surface rather than a flat disc. Project closed vertices to face.
for ob in lidobjs:
 key=ob.data.shape_keys.key_blocks['blink']
 for v in key.data:
  x,y,z=v.co
  ok,loc,n,idx=body.ray_cast(V((x,-1,z)),V((0,1,0)))
  if ok:
   # Closed lid follows actual convex face contour; slightly forward to avoid z-fighting.
   v.co.y=loc.y-(.0035 if 'Fold' in ob.name else .0025)
# stronger asymmetric smile shape, no detached mouth mask
def smooth(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
for kname,scale in [('smile',1.30),('surprise',1.20)]:
 k=sk.key_blocks[kname];b=sk.key_blocks['Basis']
 for i,v in enumerate(k.data):v.co=b.data[i].co+(v.co-b.data[i].co)*scale
R={b.name:(b.matrix_local.to_quaternion(),(b.tail_local-b.head_local).normalized(),b.length) for b in rig.data.bones}
def quat(axis,a):return Q(axis,radians(a))
def setbone(n,h,t,extra=None):
 pb=rig.pose.bones[n];q0,d0,_=R[n];d=(V(t)-V(h)).normalized();q=d0.rotation_difference(d)@q0
 if extra:q=extra@q
 m=q.to_matrix().to_4x4();m.translation=V(h);pb.matrix=m;bpy.context.view_layer.update()
def interp(keys,t):
 if t<=keys[0][0]:return keys[0][1]
 for (a,v),(b,w) in zip(keys,keys[1:]):
  if a<=t<=b:
   u=smooth(a,b,t);return v+(w-v)*u
 return keys[-1][1]
def knee(h,a,l1,l2):
 v=a-h;n=v.normalized();d=min(v.length,l1+l2-.00005);along=(l1*l1-l2*l2+d*d)/(2*d);p=V((0,-1,0))-n*n.dot(V((0,-1,0)));p.normalize();return h+n*along+p*sqrt(max(0,l1*l1-along*along))
# Units in meters, X character-left, Y back, Z up. Front -Y.
def pose(kind,t):
 hipx=hipy=hipz=jump=py=cy=cp=sp=roll=hy=hp=hr=ear=0
 a=-37;b=-54;ay=by=0;smile=.25;mouth=.05;blink=surp=0;arm={};toe=0
 I=lambda k:interp(k,t)
 if kind=='idle':
  u=t/4;hipx=.021*sin(2*pi*u);hipz=-.010*sin(pi*u)**2;sp=3*sin(2*pi*u);cp=-3.5*sin(2*pi*u);roll=3*sin(2*pi*u);py=-3*sin(2*pi*u);cy=5*sin(2*pi*u)
  hy=-4*sin(2*pi*(u-.05))*sin(pi*u)**2;hr=4*sin(2*pi*u)
  a+=3*sin(2*pi*u);b+=4*sin(2*pi*u);ear=5*sin(2*pi*u-.3)*sin(pi*u)**2
  smile=.3+.15*sin(pi*u)**2;mouth=.05+.18*max(0,1-abs(t-2.3)/.35);blink=max(0,1-abs(t-1.35)/.12,1-abs(t-3.33)/.10)
 elif kind=='joy_big':
  hipz=I([(0,0),(.28,-.035),(.50,-.077),(.63,0),(1.29,0),(1.47,-.075),(1.70,-.015),(1.86,0),(2.18,-.025),(2.5,0),(3,0)])
  if .63<t<1.29:jump=.32*max(0,1-((t-.96)/.33)**2)
  hipx=I([(0,0),(.3,-.027),(.52,.026),(.96,.055),(1.44,.025),(1.77,-.03),(2.15,.02),(3,0)])
  sp=I([(0,0),(.5,21),(.7,-9),(.96,-16),(1.29,8),(1.47,23),(1.77,-8),(3,0)])
  cp=I([(0,0),(.5,16),(.7,-12),(.96,-11),(1.29,9),(1.47,18),(1.8,-6),(3,0)])
  py=I([(0,0),(.5,12),(.96,-12),(1.47,10),(2.0,-8),(3,0)])
  cy=I([(0,0),(.5,-14),(.96,20),(1.47,-15),(2,15),(3,0)])
  roll=I([(0,0),(.5,-12),(.96,12),(1.47,-9),(2,8),(3,0)])
  # head and ears intentionally delay two and three frames
  h=lambda k:interp(k,max(0,t-2/24))
  hp=h([(0,0),(.5,17),(.75,-19),(1.25,9),(1.47,17),(1.8,-9),(2.8,0)])
  hy=h([(0,0),(.5,12),(.96,-20),(1.47,16),(2.0,-12),(2.8,0)])
  ear=interp([(0,0),(.5,-18),(.72,33),(1.06,-29),(1.42,32),(1.63,-17),(1.9,7),(2.8,0)],max(0,t-3/24))
  a=I([(0,-37),(.5,-51),(.63,8),(.79,39),(1.1,48),(1.29,14),(1.47,-25),(1.65,39),(2.12,16),(2.6,-8),(3,-37)])
  b=I([(0,-54),(.5,-63),(.63,20),(.79,56),(1.1,66),(1.29,30),(1.47,-48),(1.65,47),(2.12,37),(2.6,-27),(3,-54)])
  smile=I([(0,.25),(.5,.45),(.75,1),(2.25,1),(3,.25)]);mouth=I([(0,.05),(.5,.15),(.8,1),(1.15,.92),(1.47,.4),(1.8,.85),(2.2,.50),(3,.05)]);surp=.6*mouth;blink=max(0,1-abs(t-1.47)/.105)
 elif kind=='slash':
  # release frame six at 30 fps = 0.20 s; 4-frame contact hold.
  f=t*25 if t<=.20 else 5+(t-.20)*23.75;J=lambda k:interp(k,f)
  hipx=J([(0,0),(2,.035),(5,-.052),(8,-.052),(14,-.02),(24,0)])
  hipy=J([(0,0),(2,.012),(5,-.025),(8,-.025),(15,0),(24,0)])
  hipz=J([(0,0),(2,-.04),(5,-.02),(8,-.02),(14,-.014),(24,0)])
  py=J([(0,0),(2,-18),(5,21),(8,21),(14,7),(24,0)])
  cy=J([(0,0),(2,48),(5,-48),(8,-48),(13,-30),(24,0)])
  sp=J([(0,0),(2,-14),(5,18),(8,18),(15,9),(24,0)])
  cp=J([(0,0),(2,-10),(5,20),(8,20),(15,3),(24,0)])
  roll=J([(0,0),(2,-11),(5,15),(8,15),(14,6),(24,0)])
  hy=interp([(0,0),(2,19),(5,-20),(8,-20),(14,-6),(22,0)],max(0,f-2));hp=interp([(0,0),(2,-9),(5,19),(8,19),(13,5),(22,0)],max(0,f-2))
  ear=interp([(0,0),(2,-15),(5,25),(8,-18),(13,7),(21,0)],max(0,f-3))
  # right wrist draws across upper chest on wind-up, sweeps outward/down at contact
  arm['R']=(J([(0,-37),(2,10),(4,3),(5,-25),(8,-25),(14,-19),(24,-37)]),J([(0,-54),(2,19),(4,14),(5,-38),(8,-38),(14,-35),(24,-54)]),J([(0,0),(2,113),(4,49),(5,-20),(8,-20),(14,0),(24,0)]),J([(0,0),(2,105),(4,48),(5,-12),(8,-12),(14,0),(24,0)]))
  arm['L']=(a+J([(0,0),(2,12),(5,40),(8,40),(14,12),(24,0)]),b+J([(0,0),(2,20),(5,42),(8,42),(14,10),(24,0)]),0,0)
  smile=.25+.45*J([(0,0),(2,.7),(5,1),(8,1),(24,0)]);mouth=.05+.64*J([(0,0),(2,.35),(5,1),(8,1),(24,0)])
 for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
 hip=V((hipx,hipy,.235+hipz+jump))
 qy=quat((0,0,1),py);qs=quat((1,0,0),sp);qc=quat((0,0,1),cy)@quat((0,1,0),roll)@quat((1,0,0),cp)
 sp0=hip+qy@V((0,0,.085));ch=sp0+qs@V((0,0,.11));neck=ch+qc@V((0,0,.125))
 setbone('hips',hip,sp0,qy);setbone('spine',sp0,ch,quat((0,0,1),(py+cy)*.5));setbone('chest',ch,neck,quat((0,0,1),cy))
 hq=quat((0,0,1),hy)@quat((0,1,0),hr)@quat((1,0,0),hp)
 setbone('head',neck,neck+hq@V((0,0,.325)),quat((0,0,1),hy))
 for sd,sgn in [('L',1),('R',-1)]:
  rig.pose.bones['ear.'+sd].rotation_quaternion=quat((0,0,1),ear*sgn)
 rig.pose.bones['jaw'].rotation_quaternion=quat((1,0,0),-5*mouth)
 rig.pose.bones['tail'].rotation_quaternion=quat((0,0,1),24*sin(2*pi*t/1.1)*sin(pi*t/({'idle':4,'joy_big':3,'slash':1}[kind]))**2)
 rig.pose.bones['tail_tip'].rotation_quaternion=quat((0,0,1),14*sin(2*pi*(t-.1)/1.1)*sin(pi*t/({'idle':4,'joy_big':3,'slash':1}[kind]))**2)
 bpy.context.view_layer.update()
 for sd,sgn in [('L',1),('R',-1)]:
  shoulder=ch+qc@V((sgn*.177,0,.031));a1,b1,y1,y2=arm.get(sd,(a,b,ay,by));a1,b1,y1,y2=map(radians,(a1,b1,y1,y2))
  d1=qc@V((sgn*cos(a1)*cos(y1),-.09-cos(a1)*sin(y1),sin(a1))).normalized()
  d2=qc@V((sgn*cos(b1)*cos(y2),-.22-cos(b1)*sin(y2),sin(b1))).normalized()
  el=shoulder+d1*R['upper_arm.'+sd][2];wr=el+d2*R['forearm.'+sd][2]
  hd=(d2+qc@V((sgn*.07,-.09,0))).normalized();pa=wr+hd*R['paw.'+sd][2]
  setbone('upper_arm.'+sd,shoulder,el);setbone('forearm.'+sd,el,wr);setbone('paw.'+sd,wr,pa)
  if sd=='R' and kind=='slash':
   # sword direction points across forward plane at anticipation and diagonal down/right at contact
   a0=I([(0,20),(.08,147),(.16,67),(.20,12),(.333333,12),(.625,30),(1,20)])
   bd=V((-cos(radians(a0)),-sin(radians(a0)),I([(0,.10),(.08,.28),(.16,.10),(.20,-.57),(.333333,-.57),(.625,-.16),(1,.10)]))).normalized()
   grip=wr+hd*.052;setbone('Sword_Socket.R',grip,grip+bd*.10)
  h=hip+qy@V((sgn*.105,0,0));ank=V((sgn*.105,0,.065+jump))
  # airborne tucked knees, but stationary contact anchor, no foot sliding on floor.
  if jump>0:ank+=V((0,.035*sin(pi*(t-.63)/.66),.018*sin(pi*(t-.63)/.66)))
  k=knee(h,ank,R['thigh.'+sd][2],R['shin.'+sd][2])
  setbone('thigh.'+sd,h,k);setbone('shin.'+sd,k,ank);setbone('foot.'+sd,ank,ank+V((0,-.093,-.031)))
 bpy.context.view_layer.update()
 for name,val in [('blink',blink),('smile',smile),('mouthOpen',mouth),('surprise',surp),('sad',0)]:sk.key_blocks[name].value=max(0,min(1,val))
 for o in lidobjs:o.data.shape_keys.key_blocks['blink'].value=blink
 return dict(hip=list(hip),chest_yaw=cy,waist_yaw=py,head_yaw=hy,head_pitch=hp,ear=ear,jump=jump,spine_pitch=sp)
s.render.fps=30;stats={};durations={'idle':4,'joy_big':3,'slash':1}
for n,d in durations.items():
 acts=[]
 for i,obj in enumerate(targets):
  obj.animation_data_create();act=bpy.data.actions.new(n+('' if i==0 else '_'+str(i)));obj.animation_data.action=act;acts.append(act)
 frames=round(d*30);stats[n]=[]
 for f in range(frames+1):
  t=f/30
  stats[n].append(pose(n,0 if f==frames else t))
  for pb in rig.pose.bones:
   for prop in ('location','rotation_quaternion','scale'):pb.keyframe_insert(prop,frame=f,group=pb.name)
  for obj in targets[1:]:
   for k in obj.key_blocks:
    if k.name!='Basis':k.keyframe_insert('value',frame=f,group=k.name)
 for obj,act in zip(targets,acts):
  for fc in act.fcurves:
   for k in fc.keyframe_points:k.interpolation='LINEAR'
  obj.animation_data.action=None;tr=obj.animation_data.nla_tracks.new();tr.name=n;tr.strips.new(n,0,act);tr.mute=True
for obj in targets:
 for tr in obj.animation_data.nla_tracks:tr.mute=False
s.frame_start=0;s.frame_end=120;s.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Pug_Captain_Motion_v2.blend'))
bpy.ops.export_scene.gltf(filepath=str(D/'Pug_Captain_Motion_v2.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False)
(D/'authored_pose_values.json').write_text(json.dumps(stats,indent=2))
print('DONE',len(rig.data.bones))
