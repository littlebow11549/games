// Source joint for the ink, secondary joint for the follow-through, and release
// fractions on the actual playing clip. Shared skeletons can perform different roles.
const cue=(joint,secondary,turn,motif,color,extent,beats)=>({joint,secondary,turn,motif,color,extent,beats});
export const performances={
 student:cue('mixamorigRightHand','mixamorigHead',[.12,-.19,.11],'speed','#ffc371',.68,{attack1:.44,attack2:.45}),
 worker:cue('R_Hand','Neck',[.20,.17,-.12],'paper','#95dbef',.68,{attack1:.44,attack2:.45}),
 brave:cue('mixamorigRightHand','mixamorigHead',[-.14,.28,.09],'comet','#e4f75c',.85,{attack1:.47,attack2:.47,skill1:.52}),
 nightmare:cue('mixamorigRightHand','mixamorigScarf',[.32,-.65,.24],'rift','#c995ff',.90,{attack1:.31,attack2:.36,skill1:.42,talk:.32}),
 angel_playable:cue('mixamorigRightHand','mixamorigLeftForeArm',[-.26,.16,.36],'crystal','#aceaff',.88,{attack:.14,skill1:.15,skill2:.18,skill3:.18,ult:.23}),
 angel:cue('mixamorigRightHand','mixamorigRightArm',[-.56,.12,-.26],'halo','#ffc8dc',.81,{idle:.67,rescue:.39}),
 student_spirit:cue('Wing_L','Wing_R',[.34,.16,-.70],'feather','#a3daff',.83,{idle:.43,rescue:.30}),
 brave_spirit:cue('Wing_R','Wing_L',[-.28,.24,.82],'comet','#ddf595',.90,{idle:.56,rescue:.46}),
 ganqiao:cue('R_FrontPaw','TailTip',[-.18,.58,.20],'claw','#ffbd6b',1.1,{attack:2/3}),
 ganqiao_mid:cue('R_FrontPaw','TailMid',[.27,-.64,.22],'claw','#f7844f',1.08,{attack:2/3}),
 ganqiaoFull:cue('Jaw','TailBase',[.27,-.43,.16],'flame','#ff9a52',.8,{skill1:.5/1.9,skill2:.47,skill3:.90}),
 midKing:cue('Jaw','Neck',[-.39,.25,.18],'roar','#f2a15f',.86,{skill1:.32,skill2:.47,skill3:.90}),
 jiasen:cue('R_Hand','L_Forearm',[.31,-.24,.44],'guard','#a8d8b8',.88,{attack:.75}),
 jiamang:cue('R_Hand','Chest',[-.16,.44,-.22],'metal','#9dd1e4',.92,{attack:.76,backstep:.54}),
 jiamangKing:cue('R_Hand','L_Arm',[-.50,-.15,.39],'stamp','#ffb06e',.78,{skill1:.86,skill2:.47,skill3:.37}),
 folaidi:cue('R_Hand','L_Arm',[-.27,.16,.40],'paper','#d4b0ed',.88,{attack:.74,backstep:.42}),
 folaidiKing:cue('R_Hand','Chest',[-.35,-.32,.21],'dream','#c8adff',.89,{skill1:.86,skill2:.47,skill3:.36,spawn:.64}),
 kaban:cue('R_Hand','Head',[.32,-.30,.22],'smoke','#c0aed9',.87,{attack:.69}),
 kabanKing:cue('L_Hand','R_Arm',[.54,-.20,-.22],'clock','#ffc276',.82,{kabanSlam:.90,kabanSummon:.34,chargeRush:.48}),
 qian_school:cue('R_Hand','Skirt',[.21,-.48,.12],'fan','#ffc58e',1.00,{skill1:.60,attack:.62,skill3:.42}),
 qian_manager:cue('R_Hand','Ponytail',[-.18,.61,-.20],'paper','#e3be80',.91,{officeFan:.60,officeSummon:.42,chargeRush:.47}),
 lan_school:cue('R_Hand','Neck',[-.29,.20,.12],'echo','#9edbff',.84,{skill1:.55,attack:.62,skill2:.35}),
 lan_manager:cue('L_Hand','R_Forearm',[.34,.19,-.24],'signal','#9de2c9',.91,{officeMeeting:.21,officeWhistle:.54,officeHeal:.66,spreadCast:.53}),
 hell:cue('R_Hand','Scarf',[.42,.74,-.23],'flame','#ff8658',.99,{attack1:.35,attack2:.38,attack3:.45,hellQuake:.87,hellRush:.52,hellKi:.52,hellFire:.40}),
 xinji:cue('Head','Tail',[.54,-.27,.20],'quill','#f8d37a',.95,{copyCast:.625,chargeRush:.45}),
 guan:cue('R_WingTip','Tail',[-.44,.42,.29],'feather','#d5cbff',1.02,{guanDive:.80,guanPies:.36,spreadCast:.52}),
 baguashe:cue('Head','Spine_3',[.23,.68,-.39],'coil','#bbebb0',.98,{gossipCast:.21,spreadCast:.50}),
 junxiong:cue('Head','Spine',[-.29,.40,.18],'surprise','#ffcc9e',.84,{attack:.22,hit:.18}),
 junxiong_office:cue('L_Hand','Head',[.25,-.35,-.22],'paper','#9bcddd',.88,{attack:.28,hit:.22}),
 incubus:cue('R_Hand','L_Arm',[-.51,.35,.24],'rift','#c68ae9',1.00,{talk:.32,wave:.45,skill2:.50,finalDash:.53,finalQuake:.86,attack1:.38,attack2:.42}),
 incubus_final:cue('R_Hand','Scarf',[-.55,-.72,.31],'eclipse','#e19af4',1.12,{talk:.36,wave:.48,finalQuake:.89,finalDash:.47,attack1:.38,attack2:.43,attack3:.49}),
};

// The driving joint loads first; the second joint in the profile catches up after release.
const drives={
 student:['mixamorigLeftForeArm',[-.44,.17,.25]],worker:['L_Forearm',[-.38,-.17,.30]],
 brave:['mixamorigLeftForeArm',[-.55,.24,.22]],nightmare:['mixamorigLeftForeArm',[-.35,-.34,.26]],
 angel_playable:['mixamorigSpine2',[-.26,.30,.11]],angel:['mixamorigSpine2',[-.32,.24,-.16]],
 student_spirit:['Body',[.29,.08,.22]],brave_spirit:['Body',[-.34,.18,-.22]],
 ganqiao:['Body',[.29,-.28,.14]],ganqiao_mid:['Neck',[.39,.32,-.16]],
 ganqiaoFull:['Jaw',[.43,0,0]],midKing:['Body',[.45,-.28,.10]],
 jiasen:['Chest',[.32,-.23,.19]],jiamang:['R_Forearm',[-.42,.35,.17]],jiamangKing:['Chest',[.42,-.31,.18]],
 folaidi:['R_Forearm',[-.33,.26,-.20]],folaidiKing:['R_Arm',[-.34,-.34,.28]],
 kaban:['Chest',[.34,-.17,.21]],kabanKing:['Chest',[.45,-.27,-.14]],
 qian_school:['R_Forearm',[-.30,.41,-.34]],qian_manager:['R_Forearm',[-.16,-.42,.30]],
 lan_school:['R_Forearm',[-.47,.08,.15]],lan_manager:['L_Arm',[-.33,.31,.23]],
 hell:['Chest',[.38,-.43,.17]],xinji:['Neck',[.44,.18,.07]],guan:['L_Wing',[-.25,.21,-.52]],
 baguashe:['Spine_1',[.32,-.49,.22]],junxiong:['Head',[-.36,.45,.14]],
 junxiong_office:['L_Forearm',[-.47,.25,.24]],incubus:['Chest',[-.26,.45,-.20]],
 incubus_final:['Chest',[.42,-.50,.10]],
};

// Other offensive clips use a short cue during preparation; actual hit and projectile
// effects remain tied to the simulation. Locomotion and ordinary damage stay uncluttered.
export function inkBeat(profile,state){
 if(Object.hasOwn(profile.beats,state))return profile.beats[state];
 if(/^(attack|skill|ult|wave|burst|chargeRush|spreadCast|office|hell|guan|kaban|final|transform)/.test(state))return .27;
 return undefined;
}

export function performanceClip(T,model,clip,role,state){
 const profile=performances[role];
 if(!profile)return clip;
 const explicit=Object.hasOwn(profile.beats,state);
 const cycle=['idle','run','backstep','stun'].includes(state) && !explicit;
 const hit=state==='hit'||state==='die';
 const beat=inkBeat(profile,state)??(hit?.25:.48);
 let [leading,drive]=drives[role];
 // Move the guarding arm only. Preserve the planted foot and IK of the striking hand.
 if(state==='attack1' && ['student','worker','brave','nightmare'].includes(role)){
  leading=leading.replace('Left','Right').replace(/^L_/,'R_');
  drive=[drive[0],-drive[1],-drive[2]];
 }
 const tracks=new Map(clip.tracks.map(track=>[track.name,track]));
 for(const [name,turn,offset] of [[leading,drive,-.08],[profile.secondary,profile.turn,.065]]){
  const bone=model.getObjectByName(name);
  if(!bone)continue;
  const key=name+'.quaternion',source=tracks.get(key);
  const sample=source?.createInterpolant(),axis=new T.Vector3(...turn);
  const strength=state==='idle'?.36:cycle?.42:hit?.62:explicit?1:.66;
  const amplitude=axis.length()*strength;
  axis.normalize();
  const peak=Math.max(.055,Math.min(.92,beat+offset)),wind=peak*.5,settle=peak+(1-peak)*.50;
  const phases=[0,wind,peak,settle,1],weights=[0,-.57,1,-.22,0];
  const times=new Set(source?.times);
  for(const phase of phases)times.add(Math.fround(phase*clip.duration));
  for(let i=1;i<32;i++)times.add(Math.fround(clip.duration*i/32));
  const sorted=Float32Array.from([...times].sort((a,b)=>a-b)),values=new Float32Array(sorted.length*4);
  const q=new T.Quaternion(),delta=new T.Quaternion();
  for(let i=0;i<sorted.length;i++){
   const t=Math.min(1,sorted[i]/clip.duration);
   let j=1;while(j<4&&t>phases[j])j++;
   const u=(t-phases[j-1])/(phases[j]-phases[j-1]),smooth=u*u*(3-2*u);
   let weight=weights[j-1]+(weights[j]-weights[j-1])*smooth;
   if(cycle){
    const wave=Math.sin(2*Math.PI*t);
    weight=offset<0?wave:wave*.5+(1-Math.cos(2*Math.PI*t))*.36;
   }
   if(sample)q.fromArray(sample.evaluate(sorted[i]));else q.copy(bone.quaternion);
   q.multiply(delta.setFromAxisAngle(axis,weight*amplitude)).normalize().toArray(values,i*4);
  }
  tracks.set(key,new T.QuaternionKeyframeTrack(key,sorted,values));
 }
 return new T.AnimationClip(clip.name+'|'+role,clip.duration,[...tracks.values()]);
}
