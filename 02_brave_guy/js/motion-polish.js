import {performances} from './actor-performance.js?v=20261226items';
// Upper-body weight shifts leave authored leg/foot tracks and the exact release
// pose untouched. Shared rigs retain separate role profiles and casting beats.
const anatomy={
 student:['mixamorigChest','mixamorigHead'],worker:['Chest','Neck'],brave:['mixamorigSpine2','mixamorigHead'],nightmare:['mixamorigChest','mixamorigScarf'],
 angel_playable:['mixamorigSpine2','mixamorigHead'],angel:['mixamorigSpine2','mixamorigHead'],
 student_spirit:['Body','Wing_R'],brave_spirit:['Body','Wing_L'],
 ganqiao:['Neck','TailTip'],ganqiao_mid:['Neck','TailMid'],ganqiaoFull:['Neck','Jaw'],midKing:['Neck','TailBase'],
 jiasen:['Chest','Neck'],jiamang:['Chest','Neck'],jiamangKing:['Chest','Neck'],folaidi:['Chest','Neck'],folaidiKing:['Chest','Neck'],
 kaban:['Chest','Head'],kabanKing:['Chest','Head'],qian_school:['Chest','Ponytail'],qian_manager:['Chest','Ponytail'],
 lan_school:['Chest','Neck'],lan_manager:['Chest','Neck'],hell:['Chest','Scarf'],
 xinji:['Neck','Tail'],guan:['Neck','Tail'],baguashe:['Spine_2','Spine_4'],
 junxiong:['Spine','Head'],junxiong_office:['Spine','Head'],incubus:['Chest','Neck'],incubus_final:['Chest','Scarf'],
};
const loops=new Set(['idle','run','backstep','stun']);
const offensive=/^(attack|skill|ult|wave|burst|copyCast|chargeRush|spreadCast|gossipCast|office|hell|guan|kaban|final|talk)/;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
function curve(keys,t){
 for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [a,x]=keys[i-1],[b,y]=keys[i];return x+(y-x)*smooth(clamp((t-a)/(b-a),0,1));}
 return keys.at(-1)[1];
}
export const motionRoles=Object.freeze(Object.keys(anatomy));
export function motionTransitionSeconds(role,state,duration=.4){
 const heavy=/King|Full|^guan$|^incubus_final$/.test(role);
 const target=state==='hit'?.028:state==='spawn'?.025:offensive.test(state)?.038:state==='die'?.07:heavy?.14:.11;
 return Math.min(target,Math.max(.012,duration*.20));
}

export function polishActorClip(T,model,source,role,state){
 const bones=anatomy[role],profile=performances[role];
 if(!bones||!profile||!source.duration)return source;
 const cycle=loops.has(state),attack=offensive.test(state),beat=profile.beats[state]??.48;
 // Do not approximate an unknown gameplay event: all original samples and the
 // contact pose stay at their authored times. Only the preparatory accents vary.
 const strength=(/King|Full|^guan$|^incubus_final$/.test(role)?1.18:/^angel|spirit/.test(role)?.74:1)*profile.extent;
 const tracks=new Map(source.tracks.map(t=>[t.name,t]));
 bones.forEach((name,index)=>{
  const bone=model.getObjectByName(name);if(!bone)return;
  const key=name+'.quaternion',original=tracks.get(key),sample=original?.createInterpolant();
  const times=new Set(original?.times);
  for(let i=0;i<=48;i++)times.add(Math.fround(source.duration*i/48));
  for(const t of [beat*.52,beat,Math.min(.98,beat+.065)])times.add(Math.fround(source.duration*t));
  const sorted=Float32Array.from([...times].sort((a,b)=>a-b)),values=new Float32Array(sorted.length*4);
  const sign=Math.sign(profile.turn[1])||1;
  const axis=new T.Vector3(index?-.58:1,index?sign*.20:sign*.32,index?-.18:Math.sign(profile.turn[2])*.14).normalize();
  const q=new T.Quaternion(),delta=new T.Quaternion();
  for(let i=0;i<sorted.length;i++){
   const t=clamp(sorted[i]/source.duration,0,1);let w=0;
   if(t>1e-6&&t<1-1e-6){
    if(cycle){
     w=state==='idle'?(1-Math.cos(t*Math.PI*2))*.5:Math.sin(t*Math.PI*2);
     w*=state==='idle'?.024:state==='stun'?.055:.028;
     if(index)w*=-.46;
    }else if(attack){
     const release=clamp(beat,.04,.93),tail=Math.min(.97,release+.065);
     // Both joints are exactly the source pose at release. The delayed settle
     // follows the actual strike instead of adding another peak at contact.
     const prep=release*(index?.70:.48),settle=tail+(1-tail)*(index?.62:.35);
     w=curve([[0,0],[prep,index?.055:-.13],[release,0],[tail,0],[settle,index?-.055:.072],[1,0]],t);
    }else if(state==='hit')w=curve([[0,0],[index?.28:.16,index?-.07:.16],[.65,-.025],[1,0]],t);
    else if(state==='die')w=(index?-.035:.075)*Math.sin(Math.PI*t)**2;
    else w=(index?-.045:-.09)*Math.sin(Math.PI*t)**2;
   }
   if(sample)q.fromArray(sample.evaluate(sorted[i]));else q.copy(bone.quaternion);
   q.multiply(delta.setFromAxisAngle(axis,w*strength)).normalize().toArray(values,i*4);
  }
  tracks.set(key,new T.QuaternionKeyframeTrack(key,sorted,values));
 });
 return new T.AnimationClip(source.name+'|motion-v2',source.duration,[...tracks.values()]);
}
