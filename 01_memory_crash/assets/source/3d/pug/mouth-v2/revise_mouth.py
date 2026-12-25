# AR-066: measured rest-space lower muzzle deformation, inspired by Porter
# (lower lip/tongue only, upper muzzle and eyes unchanged). Existing mesh/UV retained.
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector,Quaternion
D=Path(__file__).parent
lod=sys.argv[-1];out=D/lod;out.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(D.parent/lod/'Pug_Captain_Full.blend'))
body=bpy.data.objects['Pug_Captain_Body_Skinned'];sk=body.data.shape_keys;rig=bpy.data.objects['Pug_Captain_Rig']
def sm(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def lerp(points,x):
 for (a,y),(b,w) in zip(points,points[1:]):
  if a<=x<=b:return y+(w-y)*(x-a)/(b-a)
 return points[-1][1]
# Upper lip height measured via the textured frontal raycast. Lower-jaw weights taper at corners.
# Mouth opening morph 0=closed, 1=open, original high-poly smile near 0.72.
counts=0;maxdelta=0
for v in body.data.vertices:
 i=v.index;p=sk.key_blocks['Basis'].data[i].co.copy();x,y,z=p;ax=abs(x)
 seam=lerp([(0,.682),(.027,.665),(.05,.662),(.072,.664),(.10,.677),(.13,.695),(.3,.7)],ax)
 front=sm(.12,.20,-y);width=1-sm(.087,.14,ax)
 # Lower lip rises, mouth interior and tongue retract behind upper lip, not a patch above surface.
 lower=sm(.555,.606,z)*(1-sm(seam-.020,seam+.003,z))*width*front
 # Additional tongue retraction restricted to original inner cavity, not to the nose.
 tongue=(1-sm(.045,.068,ax))*sm(.599,.618,z)*(1-sm(seam-.010,seam+.002,z))*sm(.185,.225,-y)
 dz=.049*lower+.010*tongue
 dy=.023*lower+.064*tongue
 delta=Vector((0,dy,dz))
 # mouth-open endpoint preserves original tongue contours, lower jaw extends a small additional amount.
 extra=Vector((0,-.003*lower,-.012*lower))
 if delta.length>1e-5:counts+=1;maxdelta=max(maxdelta,delta.length)
 old={k.name:k.data[i].co.copy()-p for k in sk.key_blocks if k.name!='Basis'}
 q=p+delta
 sk.key_blocks['Basis'].data[i].co=q
 body.data.vertices[i].co=q
 for k in sk.key_blocks:
  if k.name=='Basis':continue
  if k.name=='mouthOpen':k.data[i].co=p+extra
  elif k.name=='sad':
   # Keep brow and mouth corners from original, don't double-raise tongue.
   k.data[i].co=q+old[k.name]*(1-.92*tongue)
  elif k.name=='surprise':
   k.data[i].co=q+old[k.name]*(1-.85*lower)
  else:k.data[i].co=q+old[k.name]
# Remove old sad masking layer; real muzzle now closes.
ob=bpy.data.objects.get('Muzzle_Closure_Sad')
if ob:bpy.data.objects.remove(ob,do_unlink=True)
# Rework existing mouthOpen curve in each clip to follow expressive open/close pulses.
# Preserve neutral face at the beginning/end of each pre-existing animation.
def pulse(t,center,width):
 return max(0,1-abs(t-center)/width)**1.3
base=.05
curve_stats={}
for track in sk.animation_data.nla_tracks:
 for strip in track.strips:
  act=strip.action
  name=track.name
  for fc in act.fcurves:
   if fc.data_path!='key_blocks["mouthOpen"].value':continue
   keys=fc.keyframe_points;N=len(keys);vals=[]
   for j,k in enumerate(keys):
    t=float(k.co.x)/24;u=j/max(1,N-1);prior=float(k.co.y);env=math.sin(math.pi*u)**2
    if name=='idle':
     val=base+.40*pulse(t,1.00,.48)+.26*pulse(t,2.75,.44)
    elif name=='joy_big':
     val=base+.87*pulse(t,1.00,.50)+.65*pulse(t,1.90,.44)+.48*pulse(t,2.35,.26)
    elif name=='sad':
     val=base+.28*pulse(t,.88,.42)
    elif name=='panic':
     val=base+env*(.50+.35*abs(math.sin(t*17)))
    elif name=='anticipate':val=base+.37*env
    elif name=='wave':val=base+.55*pulse(t,.62,.37)+.52*pulse(t,1.26,.32)
    else:val=base+.70*prior+.22*env
    if j==0 or j==N-1:val=base
    val=min(1,max(0,val));k.co.y=val;k.handle_left.y=val;k.handle_right.y=val;k.interpolation='LINEAR';vals.append(val)
   fc.update();curve_stats[name]=[min(vals),max(vals),N]
# Rest with mouth nearly closed. NLA clips explicitly animate it.
sk.key_blocks['mouthOpen'].value=base
bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Pug_Captain_Mouth_v2.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'Pug_Captain_Mouth_v2.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False)
json.dump(dict(lod=lod,affected_vertices=counts,max_delta_m=maxdelta,curves=curve_stats),open(out/'mouth_manifest.json','w'),indent=2)
print('DONE',lod,counts,maxdelta,curve_stats)
