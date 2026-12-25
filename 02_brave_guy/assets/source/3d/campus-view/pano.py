import bpy,bmesh,math,random,os,sys
from mathutils import Vector,noise,Matrix
_k=open(os.path.dirname(os.path.abspath(__file__))+'/kit.py').read();exec(_k.split('# ---- palette')[0]+'\ndef obj('+_k.split('\ndef obj(',1)[1])
# Horizon panorama around the campus: cumulus, tree-covered hills, the town below. North (+y) is the image centre.
rn=random.Random(8);sun=Vector((-.62,-.62,.52)).normalized()
def shader(name,stops,w=.9,n=.25,s=.02,haze=0):
    """painted form: a ramp over how much each surface looks at the sun, broken up by noise, then distance haze"""
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;geo=node(nt,'ShaderNodeNewGeometry');d=node(nt,'ShaderNodeVectorMath',operation='DOT_PRODUCT');nt.links.new(geo.outputs['Normal'],d.inputs[0]);d.inputs[1].default_value=sun
    ns=noisen(nt,geo.outputs['Position'],s,6);f=M(nt,'ADD',M(nt,'MULTIPLY',M(nt,'ADD',d.outputs['Value'],1),.5*w),M(nt,'MULTIPLY',M(nt,'SUBTRACT',ns,.5),n));ao=node(nt,'ShaderNodeAmbientOcclusion',samples=6,inp={'Distance':1/s*.35}).outputs['AO'];f=M(nt,'MULTIPLY',f,M(nt,'ADD',.55,M(nt,'MULTIPLY',ao,.45)))
    c=ramp(nt,f,stops)
    if haze:c=mix(nt,haze,c,lin('#f3d6c6'))
    e=node(nt,'ShaderNodeEmission');nt.links.new(c,e.inputs[0]);nt.links.new(e.outputs[0],[q for q in nt.nodes if q.type=='OUTPUT_MATERIAL'][0].inputs[0]);MAT[name]=m
shader('cloud',[(.12,lin('#a9a3cf')),(.32,lin('#cdbfe0')),(.50,lin('#f3d9dd')),(.66,lin('#fff0dc')),(.85,lin('#fffaf0'))],1,.22,.03)
shader('cloudfar',[(.12,lin('#c6bbdc')),(.4,lin('#ead3df')),(.7,lin('#ffeedd'))],1,.2,.02)
shader('hill1',[(.2,lin('#3f6b45')),(.45,lin('#5f9150')),(.7,lin('#9dbb5c')),(.9,lin('#c9d277'))],1,.3,.08,.10)
shader('hill2',[(.2,lin('#55806b')),(.5,lin('#7ba47a')),(.85,lin('#b9c98b'))],1,.25,.03,.30)
shader('hill3',[(.2,lin('#8197b8')),(.6,lin('#a5b4c6')),(.9,lin('#c9cbd0'))],1,.2,.01,.42)
shader('pink',[(.2,lin('#c97a9f')),(.5,lin('#eda3bf')),(.85,lin('#ffdbe5'))],1,.3,.1,.06)
shader('house',[(.2,lin('#b98f86')),(.55,lin('#ecc9a5')),(.8,lin('#fdeccb'))],1,.05,.1,.16);shader('hroof',[(.2,lin('#8e4238')),(.55,lin('#cb6446')),(.85,lin('#ec9468'))],1,.1,.2,.14)
def puff(bm,c,r,sub=2,sq=1):bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r,matrix=Matrix.Translation(c)@Matrix.Diagonal((1,1,sq,1)))
def cloud(az,dist,base,w,h,mat,vox):
    bm=bmesh.new();c=Vector((math.sin(az)*dist,math.cos(az)*dist,0));t=Vector((math.cos(az),-math.sin(az),0));out=c.normalized()
    for i in range(46):
        u=rn.uniform(-1,1);top=(1-abs(u)**1.7)*(.55+.45*noise.noise(Vector((u*2.3+az*9,dist,0)))+.25);v=rn.random()**.8*max(.08,top);r=(w*.17)*(1-.42*v)*(1-.45*abs(u))*rn.uniform(.7,1.15)
        puff(bm,c+t*u*w*.5+out*rn.uniform(-.1,.1)*w+Vector((0,0,base+v*h)),r,2)
    o=obj('cl',bm,mat);m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;m.use_smooth_shade=True
    tx=bpy.data.textures.new('t','CLOUDS');tx.noise_scale=w*.075;tx.noise_depth=4;d=o.modifiers.new('d','DISPLACE');d.texture=tx;d.strength=w*.07;d.mid_level=.45;d.texture_coords='GLOBAL'
    # flat base
    return o
R=math.radians
for az,dist,b,w,h,k in((R(-17),900,95,620,430,1),(R(17),1050,150,520,250,1),(R(47),900,90,600,370,1),(R(-55),950,110,560,280,1),(R(-36),1300,130,520,190,1),(R(70),1300,130,560,230,1),(R(92),900,130,420,330,1),(R(-95),950,140,460,330,1),(R(135),950,120,420,300,1),(R(178),900,120,480,380,1),(R(-138),950,130,430,330,1)):cloud(az,dist,b,w,h,'cloud',6.5)
for i in range(14):cloud(R(i*25.7+rn.uniform(-6,6)),1900,rn.uniform(90,170),rn.uniform(620,1100),rn.uniform(90,200),'cloudfar',14)
def ring(dist,h0,amp,mat,seed,seg=360,depth=.55):
    bm=bmesh.new();prev=None
    for j in range(7):
        row=[]
        for i in range(seg):
            a=2*math.pi*i/seg;v=Vector((math.sin(a),math.cos(a),0));f=noise.fractal(Vector((v.x*2.1+seed,v.y*2.1,0)),1,2,5);k=j/6
            hh=(h0+amp*f)*math.sin(k*math.pi/2);row.append(bm.verts.new(v*dist*(1-depth*(1-k))+Vector((0,0,hh-6))))
        if prev:
            for i in range(seg):bm.faces.new((prev[i],prev[(i+1)%seg],row[(i+1)%seg],row[i]))
        prev=row
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces:f.smooth=True
    o=obj('ring',bm,mat)
    if sum((p.normal.z for p in o.data.polygons))<0:o.data.flip_normals()
    return o
ring(1500,150,110,'hill3',3);ring(800,62,46,'hill2',7)
def height(d,h0,amp,seed,a,k):
    v=Vector((math.sin(a),math.cos(a),0));return (h0+amp*noise.fractal(Vector((v.x*2.1+seed,v.y*2.1,0)),1,2,5))*math.sin(k*math.pi/2)-6
ring(420,26,20,'hill1',12)
def scatter(cnt,dist,h0,amp,seed,mat,rr,depth=.55,kmin=.15):
    bm=bmesh.new()
    for _ in range(cnt):
        a=rn.uniform(0,2*math.pi);k=rn.uniform(kmin,1);d=dist*(1-depth*(1-k));z=height(dist,h0,amp,seed,a,k);r=rn.uniform(*rr);puff(bm,Vector((math.sin(a)*d,math.cos(a)*d,z+r*.45)),r,1,1.05)
    o=obj('tr',bm,mat)
    for p in o.data.polygons:p.use_smooth=True
    tx=bpy.data.textures.new('t','CLOUDS');tx.noise_scale=rr[0]*.5;d=o.modifiers.new('s','SUBSURF');d.levels=d.render_levels=1;d=o.modifiers.new('d','DISPLACE');d.texture=tx;d.strength=rr[0]*.7;d.texture_coords='GLOBAL'
scatter(1500,800,62,46,7,'hill2',(7,13),kmin=.3);scatter(1500,420,26,20,12,'hill1',(3.6,7));scatter(230,420,26,20,12,'pink',(3,5))
# town on the slopes
for _ in range(150):
    a=rn.gauss(0,.8) if rn.random()<.7 else rn.uniform(0,6.28);k=rn.uniform(.25,.95);dist=420 if rn.random()<.55 else 800;p=(420,26,20,12) if dist==420 else (800,62,46,7);d=dist*(1-.55*(1-k));z=height(*p,a,k);s=rn.uniform(5,8)*(1 if dist==420 else 1.6);n=len(parts)
    box((0,0,s*.5),(s*1.3,s,s*1.1),'house');poly([(-s*.8,-s*.65,s),(s*.8,-s*.65,s),(s*.8,s*.65,s),(-s*.8,s*.65,s),(-s*.8,0,s*1.7),(s*.8,0,s*1.7)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)],'hroof');xform(since(n),Matrix.Translation((math.sin(a)*d,math.cos(a)*d,z))@Matrix.Rotation(rn.uniform(0,3.1),4,'Z'))
# sky
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;tc=node(nt,'ShaderNodeTexCoord');s=node(nt,'ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Generated'],s.inputs[0])
c=ramp(nt,s.outputs[2],[(0,lin('#86ad57')),(.0001,lin('#ffdcb0')),(.10,lin('#fccfc0')),(.25,lin('#cfd6ec')),(.42,lin('#86bfea')),(.75,lin('#4f97dc'))]);b=[q for q in nt.nodes if q.type=='BACKGROUND'][0]
n=node(nt,'ShaderNodeTexNoise',inp={'Scale':2.4,'Detail':7,'Roughness':.6});mp=node(nt,'ShaderNodeMapping',inp={'Scale':(1.2,1.2,7)});nt.links.new(tc.outputs['Generated'],mp.inputs[0]);nt.links.new(mp.outputs[0],n.inputs['Vector']);cir=M(nt,'MULTIPLY',M(nt,'MULTIPLY',M(nt,'SUBTRACT',n.outputs[0],.54),4,True),.45);c=mix(nt,cir,c,lin('#fff3ea'))
nt.links.new(c,b.inputs[0]);b.inputs[1].default_value=1
q=float(os.environ.get('SCALE','1'));sc.render.engine='CYCLES';sc.cycles.samples=int(os.environ.get('SPP','20'));sc.cycles.use_denoising=True;sc.cycles.max_bounces=0;sc.render.resolution_x=int(4096*q);sc.render.resolution_y=int(640*q);sc.view_settings.view_transform='Standard'
cam=bpy.data.cameras.new('c');cam.type='PANO';t=cam if hasattr(cam,'panorama_type') else cam.cycles
t.panorama_type='EQUIRECTANGULAR';t.latitude_min=R(-5);t.latitude_max=R(51.25);t.longitude_min=-math.pi;t.longitude_max=math.pi
cam.clip_end=9000;o=bpy.data.objects.new('c',cam);o.location=(0,0,3);o.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(o);sc.camera=o;sc.render.filepath=OUT+'pano.png';bpy.ops.render.render(write_still=True)
