// Contact fractions of the shipped enemy clips. Props stay in their original hand.
const alternateContacts = {
  ganqiao: 2 / 3, ganqiao_mid: 2 / 3, folaidi: .7 / .95,
  jiasen: .75, jiamang: .8 / 1.05, kaban: .55 / .8,
};
export const hasAttackVariant = kind => Object.hasOwn(alternateContacts, kind);

const movingJoint = /Arm|Hand|Shoulder|Spine|Chest|Hips|Thigh|UpLeg|Neck|Body|Wing|Tail|Jaw|FrontLeg|FrontPaw|HindLeg|Coil|Head/i;
const upperLimb = /Arm|Shoulder|Wing|FrontLeg|FrontPaw|Jaw/i;
const combatState = /^(attack|skill|ult|wave|burst|copyCast|chargeRush|spreadCast|gossipCast|office|hell|guan|kaban|final)/;

function sweepWeight(time, hit) {
  const prep = hit * .62, follow = hit + (1 - hit) * .22;
  let keys;
  if (time < prep) keys = [0, prep, 0, -.85];
  else if (time < hit) keys = [prep, hit, -.85, 1];
  else if (time < follow) keys = [hit, follow, 1, .78];
  else keys = [follow, 1, .78, 0];
  const t = (time - keys[0]) / (keys[1] - keys[0]);
  return keys[2] + (keys[3] - keys[2]) * t * t * (3 - 2 * t);
}

// Additional sweep axis in model space, followed by its maximum angle in radians.
const sweepJoints = {
  Chest: [.24, 1, .28, .54], Body: [.24, 1, .28, .54],
  Neck: [0, 1, .3, -.30], TailBase: [0, 1, .3, -.30],
  R_Arm: [.2, .25, 1, -.50], R_FrontLeg: [.2, .25, 1, -.50],
  L_Arm: [.4, .25, 1, .34], L_FrontLeg: [.4, .25, 1, .34],
};

export function combatClip(T, model, source, kind, state, alternate = false) {
  const reaction = state === 'hit' || state === 'stun';
  const stride = state === 'run' || state === 'backstep';
  if (!reaction && !stride && !combatState.test(state)) return source;
  const hit = alternateContacts[kind];
  const tracks = source.tracks.map(track => {
    const [name, property] = track.name.split('.');
    if (property !== 'quaternion' || !movingJoint.test(name)) return track;
    if (stride && /Hips|Thigh|UpLeg|FrontLeg|FrontPaw|HindLeg/i.test(name)) return track;
    const bone = model.getObjectByName(name);
    if (!bone) return track;

    const sweep = alternate && sweepJoints[name];
    let axis;
    const times = new Set(track.times);
    if (sweep) {
      axis = new T.Vector3(...sweep.slice(0, 3)).normalize()
        .applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
      for (const t of [0, hit * .35, hit * .62, hit * .84, hit, hit + (1 - hit) * .22, .92, 1]) {
        times.add(Math.fround(t * source.duration));
      }
    }
    const sorted = Float32Array.from([...times].sort((a, b) => a - b));
    const interpolant = track.createInterpolant();
    const start = new T.Quaternion().fromArray(interpolant.evaluate(0));
    const pose = new T.Quaternion(), delta = new T.Quaternion(), extra = new T.Quaternion();
    const identity = new T.Quaternion(), values = new Float32Array(sorted.length * 4);
    const gain = stride ? .18 : (upperLimb.test(name) ? .44 : .32) * (reaction ? 1.2 : 1);
    for (let i = 0; i < sorted.length; i++) {
      const time = sorted[i], phase = Math.min(1, time / source.duration);
      pose.fromArray(interpolant.evaluate(time));
      // Exaggerate the authored rotation. Cap the extra turn to protect elbows and full spins.
      delta.copy(start).invert().multiply(pose);
      const distance = identity.angleTo(delta);
      const amount = Math.min(gain, .38 / Math.max(.001, distance)) * Math.sin(Math.PI * phase);
      pose.multiply(extra.slerpQuaternions(identity, delta, amount));
      if (sweep) pose.premultiply(extra.setFromAxisAngle(axis, sweep[3] * sweepWeight(phase, hit)));
      pose.normalize().toArray(values, 4 * i);
    }
    return new T.QuaternionKeyframeTrack(track.name, sorted, values, track.getInterpolation());
  });
  return new T.AnimationClip(source.name + (alternate ? '|sweep' : '|accent'), source.duration, tracks);
}
