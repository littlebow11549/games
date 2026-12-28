import bpy,bmesh,math,os,sys,json,struct
from mathutils import Vector,Matrix,Quaternion
from math import sin,cos,pi,radians
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))
TEST=bool(os.environ.get('AR114_TEST'))
bpy.ops.wm.open_mainfile(filepath=D+('/reduced.blend' if TEST else '/reduced_direct.blend'))
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
m.name='Xuanguí_guardian_single_mesh'
bpy.context.view_layer.objects.active=m
m.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
print('raw after reduction',len(m.data.vertices),len(m.data.polygons),m.dimensions[:],flush=True)
# One diffuse atlas; preserve original UV layout precisely.
mat=m.data.materials[0];mat.name='Xuangui_original_1024'
bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
bc=bs.inputs['Base Color'];base_node=bc.links[0].from_node
base=base_node.image
for key in ('Normal','Metallic','Roughness','Alpha'):
    for link in list(bs.inputs[key].links): mat.node_tree.links.remove(link)
bs.inputs['Metallic'].default_value=.02
bs.inputs['Roughness'].default_value=.78
bs.inputs['Alpha'].default_value=1.0
for node in list(mat.node_tree.nodes):
    if node.type not in ('BSDF_PRINCIPLED','OUTPUT_MATERIAL') and node!=base_node:
        mat.node_tree.nodes.remove(node)
if max(base.size)>1024: base.scale(1024,1024)
base.name='Xuangui_BaseColor_1024'
base.pack()
# A dark sample from existing atlas for the actual new cavity triangles.
px=np.empty(len(base.pixels),dtype=np.float32);base.pixels.foreach_get(px)
px=px.reshape((base.size[1],base.size[0],4))
rgb=px[:,:,:3]
# prefer naturally dark pixels with a dark neighbourhood, avoiding alpha.
lum=rgb.mean(axis=2);blur=sum(np.roll(np.roll(lum,i,axis=0),j,axis=1) for i in [-2,0,2] for j in [-2,0,2])/9
blur+=np.where(px[:,:,3]<.95,1,0)
blur[:4,:]+=1;blur[-4:,:]+=1;blur[:,:4]+=1;blur[:,-4:]+=1
dark=np.unravel_index(np.argmin(blur),blur.shape)
darkuv=((dark[1]+.5)/base.size[0],(dark[0]+.5)/base.size[1])
print('texture',base.size[:], 'cavity dark uv',darkuv,'value',px[dark].tolist(),flush=True)
# Mouth line = diagonal beak seam; local subdivision/cut and true lower jaw.
bm=bmesh.new();bm.from_mesh(m.data)
plane_co=Vector((0,-.465,.125))
plane_no=Vector((0,-.50,1)).normalized()
def plane(v):return (v.co-plane_co).dot(plane_no)
# Detailed facial local cut, not an indiscriminate whole-head slice.
facial=[e for e in bm.edges if all(abs(v.co.x-.008)<.057 and v.co.y<-.402 and .082<v.co.z<.184 for v in e.verts)]
if facial:
    bmesh.ops.subdivide_edges(bm,edges=facial,cuts=1,use_grid_fill=True,smooth=0)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
region=[f for f in bm.faces if all(abs(v.co.x-.008)<.057 and v.co.y<-.400 and .081 < v.co.z<.185 for v in f.verts)]
geom=set(region)
for f in region:geom.update(f.edges);geom.update(f.verts)
seam=[]
if geom:
    res=bmesh.ops.bisect_plane(bm,geom=list(geom),dist=1e-7,plane_co=plane_co,plane_no=plane_no,clear_inner=False,clear_outer=False)
    seam=[e for e in res['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and all(v.co.y<-.425 and abs(v.co.x-.008)<.054 for v in e.verts)]
    print('MOUTH seam edges',len(seam),flush=True)
    if seam:bmesh.ops.split_edges(bm,edges=seam)
uvlayer=bm.loops.layers.uv.active
# Categorize the two split edge rows and create genuine dark oral surfaces.
row_edges=[[],[]]
for e in bm.edges:
    if e.is_boundary and all(abs(plane(v))<2e-6 and v.co.y<-.422 and abs(v.co.x-.008)<.055 for v in e.verts):
        side=int(sum(plane(v) for v in e.link_faces[0].verts)>0) if e.link_faces else 1
        row_edges[side].append(e)
forced={}; added=0
for i,edges in enumerate(row_edges):
    verts={v for e in edges for v in e.verts}
    if not verts:continue
    ctr=sum((v.co for v in verts),Vector())/len(verts)
    # anchor interior near the rear of the beak hinge, tiny offset to keep surfaces distinct.
    ctr.y=min(-.428,ctr.y+.018)
    ctr.z=.125+.5*(ctr.y+.465)+(1 if i else -1)*.00005
    cv=bm.verts.new(ctr);forced[cv]='head' if i else 'jaw'
    for e in edges:
        for v in e.verts:forced[v]='head' if i else 'jaw'
        try:
            f=bm.faces.new((e.verts[1],e.verts[0],cv));f.material_index=0
            for l in f.loops:l[uvlayer].uv=darkuv
            added+=1
        except ValueError: pass
bmesh.ops.triangulate(bm,faces=list(bm.faces))
bm.verts.index_update();forced_idx={v.index:s for v,s in forced.items() if v.is_valid}
# additional duplicated cut-row vertices not joined in the fan
for v in bm.verts:
    if v.index not in forced_idx and abs(plane(v))<2e-6 and v.co.y<-.422 and abs(v.co.x-.008)<.055 and v.link_faces:
        z=sum(sum(plane(q) for q in f.verts)/len(f.verts) for f in v.link_faces)/len(v.link_faces)
        forced_idx[v.index]='head' if z>0 else 'jaw'
bm.to_mesh(m.data);bm.free();m.data.update()
print('mouth rows',len(row_edges[0]),len(row_edges[1]),'cavity faces',added,'forced verts',len(forced_idx),'tris',len(m.data.polygons),flush=True)
# Equal-proportion scaling prioritizes approved silhouette; 6.99m length limits shell height to about 2.25m.
# Reaching 2.8m shell height would require stretching vertical scale 25%, expressly avoided.
S=Vector((6.99,6.99,6.99))
def scale3(v):return Vector((v[0]*S.x,v[1]*S.y,v[2]*S.z))
def smooth(a,b,x):
    t=max(0.,min(1.,(x-a)/(b-a)));return t*t*(3-2*t)
def segment_t(p,a,b):
    ab=b-a;return max(0.,min(1.,(p-a).dot(ab)/ab.length_squared))
def along_chain(p,pts,names):
    # Select closest actual section; smooth between nearest two adjacent bone centroids.
    pts=[Vector(q) for q in pts]
    lens=[(b-a).length for a,b in zip(pts[:-1],pts[1:])]
    cum=[0.]
    for q in lens:cum.append(cum[-1]+q)
    scores=[]
    for i,(a,b) in enumerate(zip(pts[:-1],pts[1:])):
        t=segment_t(p,a,b);dist=(p-(a+(b-a)*t)).length_squared
        scores.append((dist,cum[i]+lens[i]*t))
    _,u=min(scores,key=lambda q:q[0])
    ctr=[(cum[i]+cum[i+1])/2 for i in range(len(lens))]
    if u<=ctr[0]:return {names[0]:1.}
    if u>=ctr[-1]:return {names[-1]:1.}
    for i in range(len(ctr)-1):
        if ctr[i]<=u<=ctr[i+1]:
            t=smooth(ctr[i],ctr[i+1],u);return {names[i]:1-t,names[i+1]:t}
    return {names[-1]:1.}
bones={}
def add(n,h,t,p=None):
    bones[n]=(Vector(h),Vector(t),p)
add('root',(0,0,0),(0,0,.08))
add('shell',(0,-.02,.135),(0,-.02,.29),'root')
add('neck',(0,-.218,.121),(.005,-.333,.126),'shell')
add('head',(.005,-.333,.126),(.008,-.442,.15),'neck')
add('jaw',(.009,-.403,.131),(.01,-.491,.105),'head')
tailpts=[(0,.186,.125),(.002,.29,.107),(.006,.416,.121),(.008,.465,.183),(-.01,.380,.240),(-.029,.259,.296),(-.016,.307,.338),(.051,.425,.375),(.096,.484,.410),(.012,.434,.443)]
tailnames=[f'tail{i:02d}' for i in range(1,len(tailpts))]
p='shell'
for i,n in enumerate(tailnames):
    add(n,tailpts[i],tailpts[i+1],p);p=n
legchains={}
for side,sign in [('L',1),('R',-1)]:
    # Limb centers measured from original mesh surface slices.
    for part,pts in [('fore',[(sign*.121,-.171,.133),(sign*.171,-.213,.096),(sign*.18,-.275,.032),(sign*.20,-.349,.008)]),
                     ('hind',[(sign*.126,.104,.136),(sign*.18,.149,.087),(sign*.210,.184,.032),(sign*.238,.229,.011)])]:
        ns=[f'{part}_{side}_{n}' for n in ('upper','lower','foot')];p='shell'
        for i,n in enumerate(ns):
            add(n,pts[i],pts[i+1],p);p=n
        legchains[part+'_'+side]=(pts,ns)
adata=bpy.data.armatures.new('AR114_Xuangui_skeleton')
rig=bpy.data.objects.new('AR114_Xuangui_rig',adata);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);m.select_set(False)
bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
    e=adata.edit_bones.new(n);e.head=scale3(a);e.tail=scale3(b)
    if p:e.parent=adata.edit_bones[p]
    # Keep x as orthogonal enough to derive deliberate global-axis twists.
    e.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=True
for b in adata.bones:b.inherit_scale='NONE'
# Skin region masks grounded in source coordinates. Shell is rigid except at limb/neck/tail roots.
def weights(v,idx):
    x,y,z=v;w={}
    # genuine lower beak and cavity; upper seam fixed to head
    if idx in forced_idx:return {forced_idx[idx]:1.}
    if y<-.425 and abs(x-.008)<.054 and z<(.125+.50*(y+.465))-1e-6 and z>.079:
        jaw_amt=smooth(.420,.457,-y)
        if jaw_amt>.001:return {'head':1-jaw_amt,'jaw':jaw_amt}
    # Neck and crest. A front-surface-only blend stops the shell rim from following the head.
    neck_amt=smooth(.235,.322,-y)*(1-smooth(.070,.132,abs(x)))
    neck_amt*=1-smooth(.205,.249,z)*(1-smooth(.303,.339,-y))
    if y<-.344 and abs(x)<.1:neck_amt=1.
    if neck_amt>1e-5:
        h=smooth(.281,.362,-y)
        w['neck']=neck_amt*(1-h);w['head']=neck_amt*h
    # Tail S-curved profile (separate nearest section of centerline, not one global axis).
    tail_amt=smooth(.182,.258,y)*(1-smooth(.065,.143,abs(x)))
    if y>.244 and abs(x)<.13:tail_amt=1.
    if y>.217 and z>.261:tail_amt=max(tail_amt,smooth(.20,.24,y))
    if tail_amt>1e-5:
        for n,g in along_chain(v,tailpts,tailnames).items():w[n]=g*tail_amt
    # Four legs with a gradual attachment at the underside of rock shell.
    leg_amt=smooth(.093,.147,abs(x))*(1-smooth(.106,.151,z))
    if z<.037 and abs(x)>.12:leg_amt=max(leg_amt,.95)
    ps='fore' if y<0 else 'hind'; ss='L' if x>=0 else 'R'
    leg_amt*=smooth(.085,.169,-y) if ps=='fore' else smooth(.059,.125,y)
    if leg_amt>1e-5:
        pts,ns=legchains[ps+'_'+ss]
        # Rock foot pads mostly fully bound to foot bone. Soft at ankle; toe tips are rigid.
        q=along_chain(v,pts,ns)
        for n,g in q.items():w[n]=w.get(n,0)+g*leg_amt
    w['shell']=max(0,1-sum(w.values()))
    pairs=sorted([(k,g) for k,g in w.items() if g>1e-5],key=lambda x:x[1],reverse=True)[:4]
    den=sum(g for _,g in pairs)
    return {k:g/den for k,g in pairs} if den>0 else {'shell':1.}
groups={n:m.vertex_groups.new(name=n) for n in bones}
leg_masks={k:[] for k in legchains}
body_mask=[]
for v in m.data.vertices:
    ww=weights(v.co,v.index)
    for n,g in ww.items():groups[n].add([v.index],float(g),'REPLACE')
    scores={k:sum(ww.get(n,0) for n in ns) for k,(_,ns) in legchains.items()}
    k=max(scores,key=scores.get)
    if scores[k]>.45:leg_masks[k].append(v.index)
    else:body_mask.append(v.index)
    v.co=scale3(v.co)
for p in m.data.polygons:p.use_smooth=True
m.data.update()
m.parent=rig;mod=m.modifiers.new('Guardian skeleton','ARMATURE');mod.object=rig
mod.use_deform_preserve_volume=False # match linear skinning in game
# Pose authoring: shell can bob vertically only; feet use analytic two-section IK to preserve stance.
scene=bpy.context.scene;scene.render.fps=24;scene.render.fps_base=1.
for pb in rig.pose.bones:pb.rotation_mode='QUATERNION'
def reset():
    for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
def Raxis(axis,a):return Quaternion(axis,radians(a)).to_matrix()
def rot_worldpb(n,axis,a):
    p=rig.pose.bones[n];ar=p.bone.matrix_local.to_3x3().inverted()@Vector(axis)
    p.rotation_quaternion=Quaternion(ar.normalized(),radians(a))
def local_rot(n,ax_deg):
    p=rig.pose.bones[n];q=Quaternion()
    for axis,a in ax_deg:
        ar=p.bone.matrix_local.to_3x3().inverted()@Vector(axis)
        q=q@Quaternion(ar.normalized(),radians(a))
    p.rotation_quaternion=q
def location_local(n,v):
    p=rig.pose.bones[n];p.location=p.bone.matrix_local.to_3x3().inverted()@scale3(v)
def move_shell(z,pitch,roll):
    pb=rig.pose.bones['shell'];rest=pb.bone.matrix_local
    R=Raxis((1,0,0),pitch)@Raxis((0,1,0),roll)
    pb.matrix=Matrix.Translation(rest.translation+scale3((0,0,z)))@R.to_4x4()@rest.to_3x3().to_4x4()
def align_bone(n,h,t,base_transform=None):
    p=rig.pose.bones[n];rest=p.bone.matrix_local.to_3x3()
    if base_transform is not None: rest=base_transform.to_3x3().normalized()@rest
    direction=rest@Vector((0,1,0));desired=(t-h).normalized()
    rr=direction.rotation_difference(desired).to_matrix()@rest
    p.matrix=Matrix.Translation(h)@rr.to_4x4()
def leg_pose(name,offset):
    pts,ns=legchains[name];pts=[scale3(p) for p in pts]
    shell=rig.pose.bones['shell'].matrix @ rig.pose.bones['shell'].bone.matrix_local.inverted()
    hip=shell@pts[0];kneeref=shell@pts[1];ankle=pts[2]+scale3(offset)
    # solve for knee using rest bend vector
    L1=(pts[1]-pts[0]).length;L2=(pts[2]-pts[1]).length
    va=ankle-hip;d=va.length;axis=va.normalized()
    if d>=L1+L2-.0005:
        ankle=hip+axis*(L1+L2-.0005);d=(ankle-hip).length
    bend=kneeref-hip-axis*(kneeref-hip).dot(axis)
    if bend.length<.001: bend=Vector((1,0,0)) if name.endswith('L') else Vector((-1,0,0))
    bend.normalize()
    proj=(L1*L1-L2*L2+d*d)/(2*d);height=math.sqrt(max(0,L1*L1-proj*proj))
    knee=hip+axis*proj+bend*height
    align_bone(ns[0],hip,knee,shell)
    bpy.context.view_layer.update()
    align_bone(ns[1],knee,ankle,shell)
    bpy.context.view_layer.update()
    # foot pad stays flat in world, yawing with source foot orientation, regardless of shoulder pitch.
    foot=rig.pose.bones[ns[2]]
    foot.matrix=Matrix.Translation(ankle)@foot.bone.matrix_local.to_3x3().to_4x4()
    bpy.context.view_layer.update()
def pulse(t,start,peak,end):
    if t<=start or t>=end:return 0.
    if t<peak:return smooth(start,peak,t)
    return 1-smooth(peak,end,t)
def comp_pose(name,t):
    # All actions start and end on exact rest posture.
    bz=pitch=roll=jaw=tuck=0.;sw=0.;curl=0.;neckpitch=0.;foot={k:Vector((0,0,0)) for k in legchains}
    if name=='idle':
        breath=sin(pi*t)**2;bz=.004*breath;sw=sin(2*pi*t)*1.8;neckpitch=1.2*breath;jaw=1.5*breath
    elif name=='run':
        # Diagonal alternate heavy gait. Phase at endpoints forced to rest by a short progressive amplitude envelope?
        # This action loops continuously; use phase-based gait, exact same starting and ending phase.
        sw=3.5*sin(2*pi*t);bz=.0015*(1-cos(4*pi*t));roll=.45*sin(2*pi*t)
        for k in foot:
            phase=0.0 if k in ('fore_L','hind_R') else .5
            q=(t+phase)%1.;stride=.043
            if q<.63:
                yy=-stride/2+stride*q/.63;zz=0.
            else:
                f=(q-.63)/.37;yy=stride/2-stride*smooth(0,1,f);zz=.045*sin(pi*f)
            # At t=0 stance offsets differ, loop is seamless; no root movement.
            yy+=.0135 if k.startswith('fore') else -.0255
            foot[k]=Vector((0,yy,max(0,zz)))
        neckpitch=1.8*sin(4*pi*t);jaw=2.0*sin(pi*t)**2
    elif name=='wave':
        k=pulse(t,0,.38,.67);land=pulse(t,.58,.68,.93)
        foot['fore_L']=Vector((-.008*k,-.038*k,.069*k));bz=.008*k-.013*land;roll=-2.7*k+1.2*land;pitch=-2*k+2.4*land;neckpitch=4*k-3*land;jaw=8*k;sw=3*k-1.5*land
    elif name=='heavy':
        k=pulse(t,0,.38,.64);land=pulse(t,.55,.68,.90)
        for s in ('L','R'):foot['fore_'+s]=Vector((0,-.029*k,.105*k))
        bz=.035*k-.018*land;pitch=-6*k+3.0*land;neckpitch=8*k-4*land;jaw=14*k;sw=4*k;curl=2.5*k
    elif name=='sweep':
        # Withdraw head under the shell, tuck limbs inwards, lift/slam shell, then recover.
        tuck=smooth(0,.26,t)*(1-smooth(.63,1,t))
        lift=pulse(t,.08,.37,.53);impact=pulse(t,.48,.59,.83)
        bz=.078*lift-.021*impact;pitch=-1.6*lift+1.6*impact;curl=5*tuck;sw=1.5*tuck
        for k in foot:
            side=1 if k.endswith('L') else -1
            s=-1 if k.startswith('fore') else 1
            foot[k]=Vector((-side*.026*tuck,-s*.025*tuck,.052*tuck+.025*lift-.023*impact))
        jaw=7*pulse(t,.62,.73,.97)
    return bz,pitch,roll,jaw,tuck,sw,curl,neckpitch,foot
def set_pose(name,t):
    reset();bpy.context.view_layer.update()
    bz,pitch,roll,jaw,tuck,sw,curl,neckpitch,foot=comp_pose(name,t)
    move_shell(bz,pitch,roll);bpy.context.view_layer.update()
    for k,off in foot.items():leg_pose(k,off)
    # Retract the neck and head together along shell's longitudinal axis. Head tucks beneath front shell rim.
    location_local('neck',(0,.089*tuck,-.012*tuck));local_rot('neck',[((1,0,0),neckpitch+6*tuck)])
    location_local('head',(0,.113*tuck,-.020*tuck));local_rot('head',[((1,0,0),6*tuck)])
    rot_worldpb('jaw',(1,0,0),jaw)
    for i,n in enumerate(tailnames):
        local_rot(n,[((0,0,1),sw*(.34+.16*i)*sin(i*.29+.6)),((1,0,0),curl*(.30+.05*i)*(-1 if i<3 else 1))])
    bpy.context.view_layer.update()
    # Hard floor protection using actual evaluated mesh, not only bones. Correct shell Z + solve legs again if needed.
    # Solve the observed foot contact after deformation instead of trusting nominal ankle locations.
    def eval_xyz():
        dg=bpy.context.evaluated_depsgraph_get()
        ev=m.evaluated_get(dg);me=ev.to_mesh()
        a=np.empty(len(me.vertices)*3,dtype=np.float32);me.vertices.foreach_get('co',a)
        ev.to_mesh_clear();return a.reshape(-1,3)
    for iteration in range(3):
        a=eval_xyz();adjusted=False
        g=float(a[body_mask,2].min()) if body_mask else 0.
        if g<-.001:
            bz+=(-g+.0002)/6.99
            move_shell(bz,pitch,roll);bpy.context.view_layer.update()
            for k,off in foot.items():leg_pose(k,off)
            adjusted=True
        for k,ids in leg_masks.items():
            if not ids:continue
            g=float(a[ids,2].min())
            if g<-.001:
                foot[k].z+=(-g+.0002)/6.99
                leg_pose(k,foot[k]);adjusted=True
        if not adjusted:break
    a=eval_xyz();g=float(a[:,2].min())
    if g<-.001:
        # Residual clamp is a vertical-only global pose correction; root stays at identity.
        bz+=(-g+.0002)/6.99
        pb=rig.pose.bones['shell'];mat=pb.matrix.copy();mat.translation.z+=-g+.0002;pb.matrix=mat
        bpy.context.view_layer.update()
def make_action(name,duration):
    n=round(duration*24);a=bpy.data.actions.new(name);a.use_fake_user=True
    rig.animation_data_create();rig.animation_data.action=a
    for k in range(n+1):
        t=k/n
        set_pose(name,t)
        for p in rig.pose.bones:
            p.keyframe_insert('location',frame=1+k,group=p.name)
            p.keyframe_insert('rotation_quaternion',frame=1+k,group=p.name)
            p.keyframe_insert('scale',frame=1+k,group=p.name)
    a.use_frame_range=True;a.frame_start=1;a.frame_end=n+1;a['requested_duration_seconds']=duration
    # Dense 24fps samples, no overshoot on floor contacts.
    try:
        for fc in a.fcurves:
            for k in fc.keyframe_points:k.interpolation='LINEAR'
    except Exception:pass
    return a
durations={'idle':2,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}
for n,d in durations.items():
    a=make_action(n,d);print('action',n,a.frame_range[:],flush=True)
# Save original editable rig first.
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);m.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=D+('/test_xuangui.blend' if TEST else '/AR114_xuangui_guardian.blend'))
rig.animation_data.action=None;reset();bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=D+('/test_xuangui.glb' if TEST else '/guardian_xuangui.glb'),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_all_influences=False,export_apply=False,export_image_format='JPEG',export_jpeg_quality=93)
print('exported',len(m.data.polygons),len(adata.bones),len(bpy.data.actions),flush=True)
