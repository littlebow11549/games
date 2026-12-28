import bpy,numpy as np,json,os,sys
from mathutils import Vector
sc=bpy.context.scene;r=next(o for o in sc.objects if o.type=='ARMATURE');hip=r.pose.bones['mixamorig:Hips'];fb=[r.pose.bones['mixamorig:'+k+'Foot'] for k in ('Left','Right')];rests=np.array([r.matrix_world@b.bone.head_local for b in fb]);qa={}
for a in bpy.data.actions:
 r.animation_data.action=a;lo,hi=map(int,a.frame_range);hps=[];fs=[]
 for f in range(lo,hi+1):
  sc.frame_set(f);hps.append(r.matrix_world@hip.head);fs.append([r.matrix_world@b.head for b in fb])
 hps=np.array(hps);fs=np.array(fs);contacts=[]
 for i in range(2):
  ff=fs[:,i];c=ff[np.abs(ff[:,2]-rests[i,2])<.015];contacts.append({'contact_samples':len(c),'sideways_x_range_m':round(float(np.ptp(c[:,0])),5)if len(c)>0 else None,'support_y_travel_m':round(float(np.ptp(c[:,1])),5)if len(c)>0 else None,'ankle_z_range_m':round(float(np.ptp(ff[:,2])),5)})
 qa[a.name]={'hip_horizontal_drift_xz_m':round(float(max(np.ptp(hps[:,0]),np.ptp(hps[:,1]))),7),'feet':contacts}
print('FOOT_QA',json.dumps(qa,indent=None))
