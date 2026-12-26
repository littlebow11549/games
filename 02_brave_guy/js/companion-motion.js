// Companion joint gestures, authored against each rig's own idle.
// Fairy arms/torso and spirit Body/Wings animate independently of the root.
export function companionClip(T,model,idle,kind,state){
 const spirit=kind==='student_spirit'||kind==='brave_spirit';
 if(state==='assistTransform'&&!spirit)return null;
 if(!(spirit||kind==='angel')||!['skill1','skill2','skill3','ult','assistTransform'].includes(state))return null;
 const chest=kind==='student'?'mixamorigChest':'mixamorigSpine2';
 const poses={
  skill1:[[chest,[.20,0,0]],['mixamorigRightArm',[-1.1,0,-.5]],['mixamorigRightForeArm',[-.25,0,0]],['mixamorigLeftArm',[-.3,0,.65]]],
  skill2:[[chest,[-.12,0,0]],['mixamorigRightArm',[-1.15,0,-.7]],['mixamorigLeftArm',[-1.15,0,.7]],['mixamorigRightForeArm',[-.65,0,0]],['mixamorigLeftForeArm',[-.65,0,0]]],
  skill3:[[chest,[.38,0,0]],['mixamorigRightArm',[-.5,0,-.95]],['mixamorigLeftArm',[-.5,0,.95]],['mixamorigRightForeArm',[-.6,0,0]],['mixamorigLeftForeArm',[-.6,0,0]]],
  ult:[[chest,[-.16,0,0]],['mixamorigRightArm',[-1.05,0,-1.05]],['mixamorigLeftArm',[-1.05,0,1.05]],['mixamorigRightForeArm',[-.45,0,0]],['mixamorigLeftForeArm',[-.45,0,0]]],
 };
 const gestures=spirit?{
  skill1:[['Body',[.6,0,0]],['Wing_L',[0,.3,-.8]],['Wing_R',[0,-.3,.8]]],
  skill2:[['Body',[-.25,0,0]],['Wing_L',[-.6,0,-.4]],['Wing_R',[-.6,0,.4]]],
  skill3:[['Body',[.7,0,0]],['Wing_L',[.6,0,-1.0]],['Wing_R',[.6,0,1.0]]],
  ult:[['Body',[-.2,0,0]],['Wing_L',[-.4,0,-1.2]],['Wing_R',[-.4,0,1.2]]],
  assistTransform:[['Body',[0,Math.PI,0]],['Wing_L',[0,0,-.8]],['Wing_R',[0,0,.8]]],
 }:poses;
 const tracks=new Map(idle.tracks.map(t=>[t.name,t.clone()]));
 const beat=state==='assistTransform'?.5:state==='ult'?(kind==='angel'?.04:.08):kind==='angel'?.04:state==='skill1'?.24:state==='skill2'?.18/.55:.36/.8;
 const keys=[[0,0],[Math.max(.01,beat*.5),-.18],[beat,1],[state==='ult'?.86:Math.min(.88,beat+.16),1],[1,0]];
 for(const [name,angles] of gestures[state]){
  const bone=model.getObjectByName(name);if(!bone)continue;
  const key=name+'.quaternion',base=tracks.get(key),sample=base?.createInterpolant(),times=[],values=[];
  for(const [t,w] of keys){const q=sample?new T.Quaternion().fromArray(sample.evaluate(t*idle.duration)):bone.quaternion.clone();q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...angles.map(a=>a*w)))).normalize();times.push(t*idle.duration);q.toArray(values,values.length);}
  tracks.set(key,new T.QuaternionKeyframeTrack(key,times,values));
 }
 return new T.AnimationClip(`${kind}_${state}|companion`,idle.duration,[...tracks.values()]);
}
export const COMPANION_SECONDS=Object.freeze({skill1:.55,skill2:.65,skill3:1.1,ult:3});
