import {layerActorMotion} from './actor-motion.js?v=20261208roster';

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

// Model-space rotation vectors in radians at contact. During anticipation
// the same joints coil in the opposite direction. Neither pass mirrors held props.
const claw = [
  {Body:[.27,-.20,-.10], R_FrontLeg:[-.98,-.32,-.35], Jaw:[.32,0,0], TailBase:[0,.52,0]},
  {Body:[.12,.57,.25], L_FrontLeg:[-1.18,.62,.42], Neck:[-.48,-.24,0], TailBase:[0,-.74,0]},
];
const deliveries = {
  ganqiao:claw, ganqiao_mid:claw,
  jiasen:[
    {Chest:[.38,-.28,.10], R_Arm:[-.82,-.18,-.12], L_Arm:[-.55,.12,.14]},
    {Chest:[.12,.55,.26], L_Arm:[-.30,.46,.84], R_Arm:[-.25,-.13,-.32]},
  ],
  kaban:[
    {Chest:[.36,-.29,.08], R_Arm:[-.82,-.26,-.14], Neck:[-.19,0,0]},
    {Chest:[.26,.56,-.24], R_Arm:[-.52,.73,-.34], L_Arm:[.33,-.25,.30]},
  ],
  folaidi:[
    {Chest:[.27,-.22,0], R_Arm:[-.66,-.21,-.11], L_Arm:[-.48,.18,.09]},
    {Chest:[-.08,.55,.24], R_Arm:[-.84,.31,-.52], L_Arm:[.22,-.29,.27]},
  ],
  jiamang:[
    {Chest:[.38,-.20,.14], R_Arm:[-.88,-.18,-.26], L_Arm:[.27,.14,.23]},
    {Chest:[.15,.58,-.24], R_Arm:[-.24,.52,-.88], L_Arm:[-.38,-.15,.27]},
  ],
};

export function combatClip(T, model, source, kind, state, alternate = false, facing=0) {
  const reaction = state === 'hit' || state === 'stun';
  const stride = state === 'run' || state === 'backstep';
  if (!reaction && !stride && !combatState.test(state)) return layerActorMotion(T,model,source,kind,state,facing);
  const hit = alternateContacts[kind];
  const delivery = state==='attack' && deliveries[kind]?.[alternate ? 1 : 0];
  const input = new Map(source.tracks.map(track => [track.name,track]));
  for (const name of Object.keys(delivery || {})) {
    const bone=model.getObjectByName(name), key=name+'.quaternion';
    if (!bone || input.has(key)) continue;
    const rest=bone.quaternion.toArray();
    input.set(key,new T.QuaternionKeyframeTrack(key,[0,source.duration],[...rest,...rest]));
  }
  const tracks = [...input.values()].map(track => {
    const [name, property] = track.name.split('.');
    if (property !== 'quaternion' || !movingJoint.test(name)) return track;
    if (stride && /Hips|Thigh|UpLeg|FrontLeg|FrontPaw|HindLeg/i.test(name)) return track;
    const bone = model.getObjectByName(name);
    if (!bone) return track;

    const sweep = delivery && delivery[name];
    let axis;
    const times = new Set(track.times);
    if (sweep) {
      axis = new T.Vector3(...sweep).normalize()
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
      if (sweep) pose.premultiply(extra.setFromAxisAngle(axis, Math.hypot(...sweep) * sweepWeight(phase, hit)));
      pose.normalize().toArray(values, 4 * i);
    }
    return new T.QuaternionKeyframeTrack(track.name, sorted, values, track.getInterpolation());
  });
  const clip=new T.AnimationClip(source.name + (alternate ? '|sweep' : '|accent'),source.duration,tracks);
  return layerActorMotion(T,model,clip,kind,state,facing);
}
