// The baked clips run from phase 0 to 1. Their stride is the distance travelled
// during one complete left/right cycle, in unscaled model space.
export function buildPlayerGait(T, model, source, kind, yaw = 0, idle) {
  const worker = kind === 'worker';
  const hips = model.getObjectByName(worker ? 'Hips' : 'mixamorigHips');
  const at = bone => bone.getWorldPosition(new T.Vector3());
  const orientation = bone => bone.getWorldQuaternion(new T.Quaternion());
  const legs = ['Left', 'Right'].map((side, i) => {
    const names = worker ? ['Thigh','Shin','Foot'].map(n => side[0] + '_' + n)
      : ['UpLeg','Leg','Foot'].map(n => 'mixamorig' + side + n);
    const [thigh, shin, foot] = names.map(n => model.getObjectByName(n));
    return {thigh, shin, foot, sign:i ? -1 : 1};
  });
  if (!hips || legs.some(l => !l.thigh || !l.shin || !l.foot)) return null;
  const up = new T.Vector3(0,1,0);
  const forward = new T.Vector3(0,0,1).applyAxisAngle(up,-yaw);
  const lateral = new T.Vector3(1,0,0).applyAxisAngle(up,-yaw);
  const center = at(hips);
  for (const leg of legs) {
    leg.anchor = at(leg.foot);
    leg.sole = orientation(leg.foot);
    leg.upper = at(leg.thigh).distanceTo(at(leg.shin));
    leg.lower = at(leg.shin).distanceTo(leg.anchor);
    leg.length = leg.upper + leg.lower;
  }
  const length = (legs[0].length + legs[1].length) / 2;
  const mixer = new T.AnimationMixer(model);
  // Keep each actor's relaxed standing posture in a walk, with a smaller
  // contribution from its own sprint arms. Feed the resulting hip orientation
  // into the leg solve as well, so standing upright cannot shift the planted sole.
  const idleTracks = new Map(idle.tracks.map(track => [track.name,track]));
  const upper = /(Hips|Spine\d*|Chest|Head|Neck|Shoulder|Arm|Forearm|Hand)\.quaternion$/i;
  const walkSource = new T.AnimationClip(source.name+'_upright',source.duration,source.tracks.map(track => {
    const rest = idleTracks.get(track.name);
    if (!rest || !upper.test(track.name)) return track;
    const output = track.clone(), neutral = new T.Quaternion().fromArray(rest.values);
    const weight = /(Shoulder|Arm|Hand)\.quaternion$/i.test(track.name) ? .55 : .24;
    const q = new T.Quaternion();
    for (let i=0; i<output.values.length; i+=4) {
      q.fromArray(track.values,i).slerp(neutral,1-weight).normalize().toArray(output.values,i);
    }
    return output;
  }));
  const times = Float32Array.from({length:49}, (_, i) => i / 48);
  function aim(bone, child, goal) {
    const pivot = at(bone), parent = orientation(bone.parent);
    const turn = new T.Quaternion().setFromUnitVectors(at(child).sub(pivot).normalize(),goal.clone().sub(pivot).normalize());
    bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent)).normalize();
  }
  function bake(running) {
    const authored = running ? source : walkSource;
    mixer.stopAllAction();
    mixer.clipAction(authored).play();
    const stance = running ? .30 : .55;
    // Align heel strike to the opposite arm of each authored upper-body loop.
    const offset = kind==='brave' ? (running ? .34 : .44) : running && kind!=='angel_playable' ? .15 : .34;
    const stride = length * (running ? (kind === 'brave' ? 4.45 : 4.05) : 2.15);
    const arms = [worker ? 'L_Arm' : 'mixamorigLeftArm',worker ? 'R_Arm' : 'mixamorigRightArm']
      .map(n => model.getObjectByName(n));
    const armSwing = running && ['student','worker','nightmare'].includes(kind);
    const joints = legs.flatMap(l => [l.thigh,l.shin,l.foot]);
    if (armSwing) joints.push(...arms);
    const rotations = joints.map(() => new Float32Array(times.length*4));
    const positions = new Float32Array(times.length*3);
    for (const [i, phase] of times.entries()) {
      mixer.setTime((phase % 1) * source.duration);
      const previousHip = hips.position.clone();
      const previous = joints.map(b => b.quaternion.clone());
      const left = (phase + offset) % 1;
      const body = center.clone().addScaledVector(lateral, length*(running ? .033 : .052)*Math.cos((left-stance/2)*Math.PI*2));
      body.y += length*((running ? -.13 : -.045) - (running ? .055 : .024)*Math.cos((left-stance/2)*Math.PI*4));
      const targets = legs.map((leg, j) => {
        const p = (left + j*.5) % 1, swing = Math.max(0, (p-stance)/(1-stance));
        const ease = swing*swing*(3-2*swing);
        const advance = p <= stance ? stance/2-p : stance*(ease-.5);
        const lift = Math.sin(Math.PI*swing)**2;
        return {point:leg.anchor.clone().addScaledVector(forward, stride*advance)
          .addScaledVector(up,length*(running ? .43 : .16)*lift), swing};
      });
      hips.position.copy(hips.parent.worldToLocal(body.clone()));
      // Keep each endpoint physically reachable even for the wider, heavier rigs.
      let lowerBy = 0;
      legs.forEach((leg, j) => {
        const delta = at(leg.thigh).sub(targets[j].point);
        const reachY = Math.sqrt(Math.max(0,(leg.length*.992)**2-delta.x**2-delta.z**2));
        lowerBy = Math.max(lowerBy, delta.y-reachY);
      });
      body.y -= lowerBy;
      hips.position.copy(hips.parent.worldToLocal(body));
      hips.position.toArray(positions,i*3);
      legs.forEach((leg, j) => {
        const {point, swing} = targets[j];
        const origin = at(leg.thigh), delta = point.clone().sub(origin);
        const reach = Math.max(Math.abs(leg.upper-leg.lower)+1e-7, Math.min(leg.length*.9999,delta.length()));
        const direction = delta.normalize(), pole = forward.clone().addScaledVector(lateral,leg.sign*.10);
        pole.addScaledVector(direction,-pole.dot(direction)).normalize();
        const along = (leg.upper**2-leg.lower**2+reach**2)/(2*reach);
        aim(leg.thigh,leg.shin,origin.clone().addScaledVector(direction,along)
          .addScaledVector(pole,Math.sqrt(Math.max(0,leg.upper**2-along**2))));
        aim(leg.shin,leg.foot,point);
        const pitch = (running ? .50 : .23)*Math.sin(Math.PI*2*swing)*Math.sin(Math.PI*swing);
        const sole = new T.Quaternion().setFromAxisAngle(lateral,pitch).multiply(leg.sole);
        leg.foot.quaternion.copy(orientation(leg.foot.parent).invert().multiply(sole)).normalize();
      });
      if (armSwing) arms.forEach((arm,j) => {
        const parent = orientation(arm.parent);
        const angle = (j ? -1 : 1)*(kind==='nightmare' ? .27 : .19)*Math.cos(2*Math.PI*left);
        const swing = new T.Quaternion().setFromAxisAngle(lateral,angle);
        arm.quaternion.premultiply(parent.clone().invert().multiply(swing).multiply(parent)).normalize();
      });
      joints.forEach((b,j) => {
        b.quaternion.toArray(rotations[j],i*4);
        b.quaternion.copy(previous[j]);
      });
      hips.position.copy(previousHip);
    }
    const replacements = [new T.VectorKeyframeTrack(hips.name+'.position',times,positions),
      ...joints.map((b,j) => new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,rotations[j]))];
    const names = new Set(replacements.map(t => t.name));
    const tracks = authored.tracks.filter(t => !names.has(t.name)).map(t => t.clone().scale(1/source.duration));
    return {clip:new T.AnimationClip(kind+(running ? '_strideRun' : '_strideWalk'),1,[...tracks,...replacements]),stride,offset};
  }
  try {
    return {walk:bake(false),run:bake(true)};
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    model.updateMatrixWorld(true);
  }
}
