import {posePunchLimbs} from './punch-arm-path.js?v=20261230attack3';
// Duration, contact time and contact pose within the original GLB clip.
export const punchTiming = {
  student: {attack1: [.33, .145, .42], attack2: [.39, .175, .47]},
  worker:  {attack1: [.33, .145, .37], attack2: [.39, .175, .38]},
  nightmare: {attack1: [.24, .075, .42], attack2: [.28, .10, .47]},
  brave:   {attack1: [.395, .185, .25], attack2: [.46, .215, .25]},
};

function sampleCurve(keys, time, ease = true) {
  for (let i = 1; i < keys.length; i++) {
    const [end, to] = keys[i];
    if (time > end) continue;
    const [start, from] = keys[i - 1];
    let t = Math.max(0, Math.min(1, (time - start) / (end - start)));
    if (ease) t = t * t * (3 - 2 * t);
    return from + (to - from) * t;
  }
  return keys.at(-1)[1];
}

export function polishPunchClip(THREE, model, source, kind, state, styled=false) {
  const timing = punchTiming[kind]?.[state];
  if (!timing) return source;
  const [duration, hitAt, contactPose] = timing;
  const hit = hitAt / duration, direction = state === 'attack2' ? 1 : -1;
  const prefix = kind === 'worker' ? '' : 'mixamorig';
  const left = state === 'attack1';
  const limb = (side, mixamo, worker) => kind === 'worker' ? side[0] + '_' + worker : prefix + side + mixamo;
  const lead = left ? 'Left' : 'Right', guard = left ? 'Right' : 'Left';
  const style=styled && {
    student:{turn:.78,load:.42,sink:.16,drive:.26},
    worker:{turn:.94,load:.48,sink:.20,drive:.28},
    brave:{turn:.92,load:.60,sink:.29,drive:.46},
    nightmare:{turn:.69,load:.25,sink:.13,drive:.22},
  }[kind];
  const power = kind === 'brave';
  const pelvis = prefix + 'Hips', lowerSpine = prefix + (power ? 'Spine1' : 'Spine');
  const layers = new Map([
    [pelvis, [power ? .55 : .38, .12, .075]],
    [lowerSpine, [power ? .34 : .24, .14, .06]],
    [prefix + (kind === 'brave' ? 'Spine2' : 'Chest'), [power ? .45 : .33, .16, .09]],
    [limb(lead, 'Arm', 'Arm'), [-.34, -.12, -.09]],
    [limb(guard, 'Arm', 'Arm'), [.12, .17, .12]],
    [limb(lead, 'UpLeg', 'Thigh'), [-.09, -.16, -.035]],
    [limb(guard, 'UpLeg', 'Thigh'), [-.07, .12, .035]],
    [prefix + 'Neck', [-.20, -.09, -.045]],
  ]);

  // Include contact between the regular samples so the wrist reaches the target on the hit frame.
  const samples = new Set(Array.from({length: 49}, (_, i) => Math.fround(i / 48)));
  for (const t of [hit * .53, hit, hit + .09]) samples.add(Math.fround(t));
  const times = Float32Array.from([...samples].sort((a, b) => a - b));
  const remap = [[0, 0], [hit * .52, .078], [hit, contactPose], [hit + .09, contactPose + .08], [.78, .88], [1, 1]];
  // The pelvis starts to unwind as the foot lands. Chest and then fist follow.
  const turnCurve = (load, peak) => [[0, 0], [hit*load, style ? -style.load : -.82], [hit*peak, 1], [hit+.12, .88], [.86, -.05], [1, 0]];
  const hipTurn = turnCurve(.24, .68), waistTurn = turnCurve(.38, .84), shoulderTurn = turnCurve(.54, 1);
  const sink = [[0,0],[hit*.40,1],[hit*.76,.87],[hit,power && !left ? .08 : .58],[.78,.40],[1,0]];
  const lean = [[0, 0], [hit * .48, style ? -style.load*.55 : -.64], [hit, .90], [hit + .15, .80], [1, 0]];

  model.updateMatrixWorld(true);
  const sourceTracks = new Map(source.tracks.map(track => [track.name, track]));
  for (const name of layers.keys()) {
    const bone = model.getObjectByName(name), key = name + '.quaternion';
    if (bone && !sourceTracks.has(key)) {
      const rest = bone.quaternion.toArray();
      sourceTracks.set(key, new THREE.QuaternionKeyframeTrack(key, [0, source.duration], [...rest, ...rest]));
    }
  }

  const hip = model.getObjectByName(prefix + 'Hips'), neck = model.getObjectByName(prefix + 'Neck');
  const hipPosition = prefix + 'Hips.position';
  let drive, drop;
  if (hip && neck) {
    const origin = hip.getWorldPosition(new THREE.Vector3());
    const height = origin.distanceTo(neck.getWorldPosition(new THREE.Vector3()));
    drive = new THREE.Vector3(-direction * (power ? .20 : .13), 0, style ? style.drive : power ? .54 : .37).multiplyScalar(height).add(origin);
    drop = origin.clone().add(new THREE.Vector3(0, -(style ? style.sink : power ? .35 : .22)*height, 0));
    const localOrigin = hip.parent.worldToLocal(origin);
    hip.parent.worldToLocal(drive).sub(localOrigin);
    hip.parent.worldToLocal(drop).sub(localOrigin);
    if (!sourceTracks.has(hipPosition)) {
      const rest = hip.position.toArray();
      sourceTracks.set(hipPosition, new THREE.VectorKeyframeTrack(hipPosition, [0, source.duration], [...rest, ...rest]));
    }
  }

  const tracks = [], turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), pose = new THREE.Quaternion();
  for (const [key, track] of sourceTracks) {
    const [boneName, property] = key.split('.');
    const layer = property === 'quaternion' && layers.get(boneName);
    const bone = layer && model.getObjectByName(boneName);
    const basis = bone?.parent?.getWorldQuaternion(new THREE.Quaternion()).invert();
    const x = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(0, 0, 1);
    if (basis) { x.applyQuaternion(basis); y.applyQuaternion(basis); z.applyQuaternion(basis); }
    const twist = boneName === pelvis ? hipTurn : boneName === lowerSpine ? waistTurn : shoulderTurn;
    const stride = track.getValueSize(), values = new Float32Array(times.length * stride);
    const interpolant = track.createInterpolant();
    for (let i = 0; i < times.length; i++) {
      const t = times[i], base = interpolant.evaluate(sampleCurve(remap, t, false) * source.duration);
      if (!bone) {
        values.set(base, i * stride);
        if (drive && key === hipPosition) {
          const weight = sampleCurve(lean, t), at = i * stride;
          const crouch = sampleCurve(sink,t);
          values[at] += drive.x * weight + drop.x*crouch;
          values[at + 1] += drive.y * weight + drop.y*crouch;
          values[at + 2] += drive.z * weight + drop.z*crouch;
        }
        continue;
      }
      const swing = direction * sampleCurve(twist, t) * (style ? style.turn : 1);
      turn.setFromAxisAngle(y, layer[0] * swing);
      turn.multiply(tilt.setFromAxisAngle(x, layer[1] * sampleCurve(lean, t)));
      turn.multiply(tilt.setFromAxisAngle(z, layer[2] * swing));
      pose.fromArray(base).premultiply(turn).normalize().toArray(values, i * stride);
    }
    tracks.push(new track.constructor(key, times, values));
  }
  const clip = new THREE.AnimationClip(source.name + '|player-polish', 1, tracks);
  return posePunchLimbs(THREE, model, clip, times, kind, left, hit, styled);
}
