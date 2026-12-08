// Pose the two arms on the sampled torso. Work in model space so the different
// local bone axes of the four shipped skeletons produce the same hand targets.
export function posePunchArms(T, model, clip, times, kind, leftJab, hit) {
  const mixer = new T.AnimationMixer(model);
  const contact = hit + .16;
  const arms = ['Left', 'Right'].map(side => {
    const bone = name => model.getObjectByName(kind === 'worker'
      ? side[0] + '_' + (name === 'ForeArm' ? 'Forearm' : name)
      : 'mixamorig' + side + name);
    return {upper:bone('Arm'), lower:bone('ForeArm'), hand:bone('Hand'),
      lead:(side === 'Left') === leftJab, sign:side === 'Left' ? 1 : -1};
  });
  if (arms.some(a => !a.upper || !a.lower || !a.hand)) return clip;
  const rotations = new Map();
  for (const {upper, lower} of arms) for (const joint of [upper, lower]) {
    rotations.set(joint, new Float32Array(times.length * 4));
  }
  const at = node => node.getWorldPosition(new T.Vector3());
  function aim(joint, child, point) {
    const origin = at(joint);
    const turn = new T.Quaternion().setFromUnitVectors(at(child).sub(origin).normalize(), point.clone().sub(origin).normalize());
    const parent = joint.parent.getWorldQuaternion(new T.Quaternion());
    joint.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent)).normalize();
    joint.updateWorldMatrix(false, true);
  }
  const smooth = k => {const t = Math.max(0, Math.min(1, k)); return t*t*(3-2*t);};
  const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  try {
    for (let i=0; i<times.length; i++) {
      const t = times[i];
      mixer.setTime(t);
      for (const {upper, lower, hand, lead, sign} of arms) {
        const saveUpper = upper.quaternion.clone(), saveLower = lower.quaternion.clone();
        const shoulder=at(upper), elbow=at(lower), wrist=at(hand);
        const a=shoulder.distanceTo(elbow), b=elbow.distanceTo(wrist), length=a+b;
        // Jab folds the elbow beside the ribs. The rear hand loads wide, then
        // crosses the centre line with a high elbow. The other hand guards the face.
        const drive=smooth((t-hit*.42)/(hit*.58))*(1-smooth((t-contact)/(.88-contact)));
        const load=smooth(t/(hit*.42))*(1-drive);
        const offset=new T.Vector3(sign*.18, .10, .34);
        if(lead && leftJab) offset.set(sign*(.16+.12*load-.30*drive),.02+.10*drive,.28-.24*load+.68*drive);
        if(lead && !leftJab) offset.set(sign*(.18+.49*load-.48*drive),.10+.23*load+.13*drive,.29-.25*load+.59*drive);
        const blend=smooth(t/(hit*.40))*(1-smooth((t-.76)/.24));
        const goal=wrist.clone().lerp(shoulder.clone().addScaledVector(offset,length),blend);
        const direction=goal.clone().sub(shoulder).normalize();
        const reach=Math.max(Math.abs(a-b)+1e-6,Math.min(length*.985,goal.distanceTo(shoulder)));
        const along=(a*a-b*b+reach*reach)/(2*reach);
        const highElbow = lead && !leftJab;
        const pole=elbow.clone().sub(shoulder).multiplyScalar(1/length)
          .lerp(new T.Vector3(sign * (highElbow ? 1 : .68), highElbow ? .12 : -.85, -.20),blend);
        pole.addScaledVector(direction,-pole.dot(direction)).normalize();
        if(i>0 && i<times.length-1) {
          aim(upper,lower,shoulder.clone().addScaledVector(direction,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along))));
          aim(lower,hand,shoulder.clone().addScaledVector(direction,reach));
        }
        upper.quaternion.toArray(rotations.get(upper),i*4);
        lower.quaternion.toArray(rotations.get(lower),i*4);
        upper.quaternion.copy(saveUpper); lower.quaternion.copy(saveLower);
      }
    }
  } finally {mixer.stopAllAction(); mixer.uncacheRoot(model);}
  const tracks=new Map(clip.tracks.map(track=>[track.name,track]));
  for(const [bone,values] of rotations) {
    const name=bone.name+'.quaternion';
    tracks.set(name,new T.QuaternionKeyframeTrack(name,times,values));
  }
  return new T.AnimationClip(clip.name,clip.duration,[...tracks.values()]);
}
