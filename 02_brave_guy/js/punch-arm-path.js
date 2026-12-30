// Bake planted feet and fist paths onto the sampled torso. Work in model space so the different
// local bone axes of the four shipped skeletons produce the same hand targets.
export function posePunchLimbs(T, model, clip, times, kind, leftJab, hit, styled=false) {
  const mixer = new T.AnimationMixer(model);
  const contact = hit + (styled ? (kind==='nightmare' ? .075 : .115) : .16);
  const chamber=styled ? {student:.32,worker:.40,brave:.44,nightmare:.19}[kind] : .42;
  const arms = ['Left', 'Right'].map(side => {
    const bone = name => model.getObjectByName(kind === 'worker'
      ? side[0] + '_' + (name === 'ForeArm' ? 'Forearm' : name)
      : 'mixamorig' + side + name);
    return {upper:bone('Arm'), lower:bone('ForeArm'), hand:bone('Hand'),
      lead:(side === 'Left') === leftJab, sign:side === 'Left' ? 1 : -1};
  });
  if (arms.some(a => !a.upper || !a.lower || !a.hand)) return clip;
  const power = kind === 'brave';
  const legs = ['Left','Right'].map(side => {
    const names = kind === 'worker' ? ['Thigh','Shin','Foot'].map(n=>side[0]+'_'+n)
      : ['UpLeg','Leg','Foot'].map(n=>'mixamorig'+side+n);
    const [thigh,shin,foot] = names.map(n=>model.getObjectByName(n));
    return {thigh,shin,foot,sign:side==='Left'?1:-1,front:side==='Left'};
  }).filter(({thigh,shin,foot})=>thigh && shin && foot);
  const rotations = new Map();
  for (const {upper, lower} of arms) for (const joint of [upper, lower]) {
    rotations.set(joint, new Float32Array(times.length * 4));
  }
  for (const {thigh,shin,foot} of legs) for (const joint of [thigh,shin,foot]) {
    rotations.set(joint, new Float32Array(times.length * 4));
  }
  const hips = model.getObjectByName(kind==='worker' ? 'Hips' : 'mixamorigHips');
  const hipPositions = new Float32Array(times.length*3);
  const at = node => node.getWorldPosition(new T.Vector3());
  function aim(joint, child, point) {
    const origin = at(joint);
    const turn = new T.Quaternion().setFromUnitVectors(at(child).sub(origin).normalize(), point.clone().sub(origin).normalize());
    const parent = joint.parent.getWorldQuaternion(new T.Quaternion());
    joint.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent)).normalize();
    joint.updateWorldMatrix(false, true);
  }
  function bend(upper, lower, end, goal, pole) {
    const origin = at(upper), elbow = at(lower);
    const a = origin.distanceTo(elbow), b = elbow.distanceTo(at(end));
    const direction = goal.clone().sub(origin).normalize();
    const reach = Math.max(Math.abs(a-b)+1e-6, Math.min((a+b)*.995, goal.distanceTo(origin)));
    const along = (a*a-b*b+reach*reach)/(2*reach);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    aim(upper,lower,origin.clone().addScaledVector(direction,along)
      .addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along))));
    aim(lower,end,origin.clone().addScaledVector(direction,reach));
  }
  const smooth = k => {const t = Math.max(0, Math.min(1, k)); return t*t*(3-2*t);};
  const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  try {
    for (let i=0; i<times.length; i++) {
      const t = times[i];
      mixer.setTime(t);
      const initialHip = hips.position.clone();
      const plant = Math.min(1,t/(hit*.56));
      const stance = smooth(plant)*(1-smooth((t-.68)/.32));
      const weight = smooth(t/(hit*.20))*(1-smooth((t-.72)/.28));
      let lowerBy = 0;
      for (const leg of legs) {
        const {thigh,shin,foot,front,sign} = leg;
        if (i===0) {
          leg.anchor = at(foot);
          leg.sole = foot.getWorldQuaternion(new T.Quaternion());
          leg.length = at(thigh).distanceTo(at(shin)) + at(shin).distanceTo(at(foot));
        }
        const lift = front ? Math.sin(Math.PI*plant)**2 : 0;
        const reach = front ? (power ? .54 : .36) : -(power ? .26 : .17);
        const planted = leg.anchor.clone().addScaledVector(
          new T.Vector3(sign*(power ? .24 : .11)*stance, (power ? .24 : .16)*lift, reach*stance),leg.length);
        leg.target = at(foot).lerp(planted,weight);
        // Sink enough to keep both soles reachable, including the wider super stance.
        const delta = at(thigh).sub(leg.target);
        const verticalReach = Math.sqrt(Math.max(0,(leg.length*.99)**2-delta.x**2-delta.z**2));
        lowerBy = Math.max(lowerBy,delta.y-verticalReach);
      }
      if (lowerBy>0 && weight>0) {
        const lowered = at(hips);
        lowered.y -= lowerBy*weight;
        hips.position.copy(hips.parent.worldToLocal(lowered));
      }
      hips.position.toArray(hipPositions,i*3);
      for (const {thigh,shin,foot,sole,target,sign} of legs) {
        const saved = [thigh,shin,foot].map(b=>b.quaternion.clone());
        if (i>0 && i<times.length-1) {
          bend(thigh,shin,foot,target,new T.Vector3(sign*.18,0,1));
          const flat = shin.getWorldQuaternion(new T.Quaternion()).invert().multiply(sole);
          foot.quaternion.slerp(flat,weight);
        }
        for (const [j,bone] of [thigh,shin,foot].entries()) {
          bone.quaternion.toArray(rotations.get(bone),i*4);
          bone.quaternion.copy(saved[j]);
        }
      }
      for (const {upper, lower, hand, lead, sign} of arms) {
        const saveUpper = upper.quaternion.clone(), saveLower = lower.quaternion.clone();
        const shoulder=at(upper), elbow=at(lower), wrist=at(hand);
        const a=shoulder.distanceTo(elbow), b=elbow.distanceTo(wrist), length=a+b;
        // Jab folds the elbow beside the ribs. The rear hand loads wide, then
        // crosses the centre line with a high elbow. The other hand guards the face.
        const drive=smooth((t-hit*chamber)/(hit*(1-chamber)))*(1-smooth((t-contact)/(.88-contact)));
        const load=smooth(t/(hit*chamber))*(1-drive)*(styled ? 1-smooth((t-hit)/.24) : 1);
        const offset=new T.Vector3(sign*.18, .10, .34);
        if(lead && leftJab) offset.set(sign*(.16+.12*load-.30*drive),.02+.10*drive,.28-.24*load+.68*drive);
        if(lead && !leftJab) offset.set(sign*(.18+.49*load-.48*drive),.10+.23*load+.13*drive,.29-.25*load+.59*drive);
        if(power && lead) {
          // A long body-level driving punch, followed by a rising rear uppercut.
          if(leftJab) offset.set(sign*(.23+.23*load-.34*drive),-.11-.20*load+.15*drive,.25-.30*load+.72*drive);
          else offset.set(sign*(.24+.30*load-.38*drive),-.31-.23*load+.92*drive,.22-.21*load+.52*drive);
        }
        if(styled){
          // The off hand stays in guard. Each style loads and retracts along
          // its own path rather than swinging back to a second wind-up.
          if(!lead)offset.set(sign*.13,kind==='nightmare'?.18:.08,.36-.11*drive);
          else if(kind==='student')offset.set(sign*(.13+.11*load-.20*drive),.03+.075*drive,.32-.13*load+.64*drive);
          else if(kind==='worker'){
            const arc=4*drive*(1-drive);
            offset.set(sign*(.21+.17*load+.25*arc-.42*drive),.02+.15*drive,.29-.18*load+.59*drive);
          }else if(kind==='nightmare'){
            offset.set(sign*(.14+.09*load-.30*drive),.13+(leftJab?-.13:.10)*drive,.41-.12*load+.54*drive);
          }else if(power)offset.y+=.12*(1-drive);
        }
        const blend=smooth(t/(hit*(styled ? chamber : .40)))*(1-smooth((t-.76)/.24));
        const goal=wrist.clone().lerp(shoulder.clone().addScaledVector(offset,length),blend);
        const highElbow = lead && (styled ? kind==='worker' : !leftJab && !power);
        const pole=elbow.clone().sub(shoulder).multiplyScalar(1/length)
          .lerp(new T.Vector3(sign * (highElbow ? 1 : .68), highElbow ? .12 : -.85, -.20),blend);
        if(i>0 && i<times.length-1) {
          bend(upper,lower,hand,goal,pole);
        }
        upper.quaternion.toArray(rotations.get(upper),i*4);
        lower.quaternion.toArray(rotations.get(lower),i*4);
        upper.quaternion.copy(saveUpper); lower.quaternion.copy(saveLower);
      }
      hips.position.copy(initialHip);
    }
  } finally {mixer.stopAllAction(); mixer.uncacheRoot(model);}
  const tracks=new Map(clip.tracks.map(track=>[track.name,track]));
  const positionTrack = hips.name+'.position';
  tracks.set(positionTrack,new T.VectorKeyframeTrack(positionTrack,times,hipPositions));
  for(const [bone,values] of rotations) {
    const name=bone.name+'.quaternion';
    tracks.set(name,new T.QuaternionKeyframeTrack(name,times,values));
  }
  return new T.AnimationClip(clip.name,clip.duration,[...tracks.values()]);
}
