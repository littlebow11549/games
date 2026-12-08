// Model-space rotations, in radians. Pair the leading body part with a counter-motion
// or a trailing joint. The rig's authored legs, root travel and prop bindings stay intact.
const poses = {
  student: {mixamorigChest:[.26,-.24,.09], mixamorigLeftForeArm:[-.35,.05,.08]},
  worker: {Chest:[.31,.10,.18], R_Forearm:[-.34,-.16,.08]},
  brave: {mixamorigSpine2:[.38,-.28,.10], mixamorigLeftShoulder:[-.24,.25,.12]},
  nightmare: {mixamorigChest:[-.22,.42,-.15], mixamorigScarf:[.27,-.45,.16]},
  angel_playable: {mixamorigSpine2:[-.23,-.28,.18], mixamorigRightForeArm:[-.37,.20,-.18]},
  angel: {mixamorigSpine2:[-.21,.22,.15], mixamorigLeftArm:[-.20,.13,.40], mixamorigRightArm:[-.20,-.13,-.40]},
  student_spirit: {Body:[.20,.12,.16], Wing_L:[.12,0,.60], Wing_R:[.12,0,-.60]},
  brave_spirit: {Body:[-.26,.13,-.12], Wing_L:[.28,0,.74], Wing_R:[.28,0,-.74]},
  ganqiao: {Neck:[.36,-.32,.09], TailBase:[0,.52,.13]},
  ganqiao_mid: {Neck:[.41,.22,-.20], TailBase:[.22,-.64,0]},
  ganqiaoFull: {Neck:[-.43,.29,.12], Jaw:[.35,0,0], TailMid:[.17,-.60,.10]},
  jiasen: {Chest:[.38,-.12,-.12], L_Forearm:[-.40,.16,.15]},
  jiamang: {Chest:[.24,.50,.10], L_Arm:[-.24,-.25,.36]},
  kaban: {Chest:[.44,.13,.16], Head:[-.22,-.26,0]},
  kabanKing: {Chest:[.55,-.25,.10], R_Arm:[-.49,-.22,-.14]},
  folaidi: {Chest:[-.21,-.35,.22], R_Forearm:[-.44,.15,.32]},
  qian_school: {Chest:[-.16,.42,.20], R_Forearm:[-.28,.35,-.28], Ponytail:[.28,-.42,0]},
  qian_manager: {Chest:[-.18,-.34,-.09], R_Forearm:[-.26,-.36,.28], Ponytail:[.14,.38,0]},
  lan_school: {Chest:[.34,-.23,0], L_Arm:[-.52,.09,.30]},
  lan_manager: {Chest:[-.18,.25,-.14], L_Forearm:[-.42,.20,.26]},
  hell: {Chest:[.44,-.32,-.12], Scarf:[.36,.52,-.12]},
  xinji: {Neck:[.52,.20,0], L_Wing:[-.16,.26,.47], R_Wing:[-.16,-.26,-.47]},
  guan: {Body:[-.28,.24,.14], L_WingTip:[.22,.20,.65], R_WingTip:[.22,-.20,-.65]},
  baguashe: {Spine_2:[.14,.52,.36], Spine_4:[-.20,-.58,-.42], Head:[.20,.26,.13]},
  junxiong: {Spine:[-.30,-.31,-.24], Head:[.26,.53,.12]},
  junxiong_office: {Spine:[.34,.26,.18], R_Forearm:[-.45,-.24,.10]},
  incubus: {Chest:[.24,-.42,.11], L_Forearm:[-.41,-.16,.22]},
  incubus_final: {Chest:[.40,-.47,.14], Scarf:[.48,.58,.12], R_Arm:[-.46,.18,-.15]},
};

// These spells release on button press. Open the casting hand immediately and
// give the expanding ice and the enclosing shield opposite arm silhouettes.
const angelCast = {
  attack: {mixamorigSpine2:[.14,-.32,0], mixamorigRightArm:[-.55,-.22,-.13]},
  skill1: {mixamorigSpine2:[.24,-.28,0], mixamorigRightArm:[-.67,-.17,-.10]},
  skill2: {mixamorigLeftArm:[-.28,.19,.86], mixamorigRightArm:[-.28,-.19,-.86]},
  skill3: {mixamorigLeftArm:[-1.04,.32,-.22], mixamorigRightArm:[-1.04,-.32,.22]},
  ult: {mixamorigSpine2:[-.38,.22,0], mixamorigLeftArm:[-1.0,0,.47], mixamorigRightArm:[-1.0,0,-.47]},
};

// The silhouette at the move's release. Fractions follow the corresponding move in main.js.
const releases = {
  kabanKing: {kabanSlam:[.95,{Chest:[.54,0,0], R_Arm:[.67,-.2,0]}]},
  qian_school: {skill1:[.60,{Chest:[.10,.46,0], R_Forearm:[-.20,.64,.24]}]},
  qian_manager: {officeFan:[.60,{Chest:[-.14,.40,0], R_Forearm:[-.16,.61,-.21]}]},
  lan_school: {skill1:[.56,{Chest:[-.20,0,0], R_Forearm:[-.54,.18,0]}]},
  lan_manager: {officeMeeting:[.20,{Chest:[.24,-.19,0], L_Forearm:[-.60,0,.28]}]},
  xinji: {copyCast:[.625,{Neck:[.55,0,0], L_Wing:[-.22,0,.73], R_Wing:[-.22,0,-.73]}]},
  guan: {guanDive:[.96,{Neck:[.42,0,0], L_WingTip:[.41,0,-.71], R_WingTip:[.41,0,.71]}]},
  baguashe: {gossipCast:[.21,{Spine_2:[0,.60,.12], Spine_4:[0,-.70,-.24], Head:[-.21,.40,0]}]},
  hell: {
    attack1:[.35,{Chest:[.28,-.67,0],L_Arm:[-1.35,.18,.21],L_Forearm:[.36,0,0]}],
    attack2:[.38,{Chest:[.24,.79,.16],R_Arm:[-1.15,.72,-.58],R_Forearm:[-.57,.35,0]}],
    attack3:[.45,{Chest:[.42,-.92,.22],L_Arm:[-1.23,-.69,.50],Scarf:[.38,.69,0]}],
    hellQuake:[.8/.9,{Chest:[.64,0,0], R_Arm:[.56,0,-.17], L_Arm:[.56,0,.17]}]},
  incubus: {wave:[.45,{Chest:[-.22,0,0], R_Arm:[-.52,0,-.26], L_Arm:[-.52,0,.26]}]},
  incubus_final: {finalQuake:[.8/.85,{Chest:[.57,.11,0], R_Arm:[.62,0,-.16], Scarf:[-.55,.20,0]}]},
  ganqiaoFull: {skill1:[.5/1.9,{Neck:[.46,0,0], Jaw:[.52,0,0], TailBase:[-.29,0,0]}]},
  nightmare: {talk:[.30,{mixamorigChest:[-.28,.34,0], mixamorigRightForeArm:[-.70,.28,-.20]}]},
};

function weight(state, phase, secondary, instant) {
  // Exactly zero at both ends also preserves clamped death and arrival poses.
  if (state==='attackWindup') return -Math.sin(Math.min(1,phase)*Math.PI/2)*.85;
  if (phase<=0 || phase>=1) return 0;
  const wave = Math.sin(phase*Math.PI*2);
  if (state==='idle') return .37*(secondary ? wave : (1-Math.cos(phase*Math.PI*2))*.5);
  if (state==='run' || state==='backstep') return (state==='run'?1:-1)*(secondary ? -.72 : .82)*wave;
  if (state==='stun') return (secondary ? -.8 : .68)*wave;
  if (instant || state==='hit') {
    const peak=instant ? .13 : .19;
    return phase<peak ? Math.sin(phase/peak*Math.PI/2) : ((1-phase)/(1-peak))**1.4;
  }
  if (state==='die') return (secondary ? -.70 : .85)*Math.sin(phase*Math.PI)**2;
  if (state==='dodge') return -Math.sin(phase*Math.PI*1.5)*Math.sin(phase*Math.PI);
  // Lead the original movement with the body, then let scarf, wings or arms settle after it.
  const peak=secondary ? .58 : .41;
  return .74*Math.sin(Math.PI*(phase<peak ? phase/(2*peak) : .5+(phase-peak)/(2*(1-peak))))**2;
}

export function layerActorMotion(T, model, clip, kind, state, facing=0) {
  const cast = kind==='angel_playable' && angelCast[state];
  const release = releases[kind]?.[state];
  const collapse = kind==='angel_playable' && state==='die';
  const pose = collapse ? {mixamorigSpine2:[.85,0,.18], mixamorigHead:[.40,0,0], mixamorigLeftLeg:[-.75,0,0], mixamorigRightLeg:[-.75,0,0]} : cast || release?.[1] || poses[kind];
  if (!pose) return clip;
  const tracks=new Map(clip.tracks.map(track=>[track.name,track]));
  for (const [index,[name,vector]] of Object.entries(pose).entries()) {
    const bone=model.getObjectByName(name);
    if (!bone) continue;
    const key=name+'.quaternion', original=tracks.get(key);
    const samples=new Set(original?.times);
    for(let i=0;i<=24;i++) samples.add(Math.fround(clip.duration*i/24));
    if (release) samples.add(Math.fround(clip.duration*release[0]));
    const times=Float32Array.from([...samples].sort((a,b)=>a-b));
    const interpolant=original?.createInterpolant();
    const axis=new T.Vector3(...vector).normalize()
      .applyAxisAngle(new T.Vector3(0,1,0),-facing)
      .applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
    const magnitude=Math.hypot(...vector), values=new Float32Array(times.length*4);
    const turn=new T.Quaternion(), q=new T.Quaternion();
    for(let i=0;i<times.length;i++) {
      if(interpolant) q.fromArray(interpolant.evaluate(times[i])); else q.copy(bone.quaternion);
      const phase=Math.min(1,times[i]/clip.duration);
      let amount=weight(state,phase,index>0,Boolean(cast));
      if (collapse) amount=phase*phase*(3-2*phase);
      if (release) {
        const peak=release[0];
        const u=phase<=peak ? phase/peak : (1-phase)/(1-peak);
        amount=u*u*(3-2*u);
      }
      q.premultiply(turn.setFromAxisAngle(axis,magnitude*amount)).normalize().toArray(values,i*4);
    }
    tracks.set(key,new T.QuaternionKeyframeTrack(key,times,values));
  }
  return new T.AnimationClip(clip.name+'|'+state,clip.duration,[...tracks.values()]);
}
