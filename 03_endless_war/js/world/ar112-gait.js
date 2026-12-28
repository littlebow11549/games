// AR-112 | Run cycles and the fallen pose, solved on the delivered skeletons when a model loads.
// The delivered walk covers .8 m/s; guards move at 3 and miners at up to 6.6. Here the ball of each foot
// travels back at exactly ground speed while it bears weight, so a planted foot cannot slide.
import * as THREE from 'three';

const { sin, cos, PI, min, max } = Math, TAU = PI * 2, DEG = PI / 180;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ease = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
/** Share of the cycle each foot is down. Common to every gait, so blended gaits stay planted too. */
const DUTY = .34, FRAMES = 32;

/** Work on a posed skeleton in model space. */
function puppet(model, bones) {
  const b = n => bones['mixamorig' + n], q = Q(), p = Q();
  const at = (n, out = V()) => b(n).getWorldPosition(out), facing = n => b(n).getWorldQuaternion(Q());
  const face = (n, want) => { const o = b(n); o.parent.getWorldQuaternion(p).invert(); o.quaternion.copy(p.multiply(want)); o.updateMatrixWorld(true); };
  const turn = (n, axis, deg) => face(n, q.setFromAxisAngle(axis, deg * DEG).multiply(facing(n)).clone());
  const aim = (n, from, to) => face(n, Q().setFromUnitVectors(from.normalize(), to.normalize()).multiply(facing(n)));
  const move = (n, to) => { const o = b(n); o.position.copy(o.parent.worldToLocal(to)); o.updateMatrixWorld(true); };
  /** Two-bone reach with the knee kept to the front. */
  const leg = (side, ankle) => {
    const hip = at(side + 'UpLeg'), knee = at(side + 'Leg'), end = at(side + 'Foot'), a = hip.distanceTo(knee), c = knee.distanceTo(end);
    const way = ankle.clone().sub(hip), d = min(way.length(), (a + c) * .998); way.normalize();
    const along = (a * a - c * c + d * d) / (2 * d), out = Math.sqrt(max(0, a * a - along * along));
    const front = Z.clone().addScaledVector(X, side === 'Left' ? .12 : -.12).addScaledVector(way, -Z.dot(way)).normalize();
    const bent = hip.clone().addScaledVector(way, along).addScaledVector(front, out);
    aim(side + 'UpLeg', knee.sub(hip), bent.clone().sub(hip));
    aim(side + 'Leg', at(side + 'Foot').sub(at(side + 'Leg')), hip.clone().addScaledVector(way, d).sub(at(side + 'Leg')));
  };
  return { at, facing, face, turn, move, leg };
}
function record(name, duration, model, frames, draw) {
  const bones = []; model.traverse(o => { if (o.isBone) bones.push(o); });
  const times = [], rows = bones.map(() => [[], []]);
  for (let i = 0; i <= frames; i++) {
    times.push(duration * i / frames); draw(i / frames);
    bones.forEach((o, k) => { rows[k][0].push(...o.quaternion.toArray()); rows[k][1].push(...o.position.toArray()); });
  }
  return new THREE.AnimationClip(name, duration, bones.flatMap((o, k) => [
    new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', times, rows[k][0]), new THREE.VectorKeyframeTrack(o.name + '.position', times, rows[k][1])]));
}
const find = model => { const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; }); return bones; };
function poser(model, clips) {
  const mixer = new THREE.AnimationMixer(model);
  return {
    set(name, share) {
      mixer.stopAllAction(); const clip = clips.find(c => c.name === name); mixer.clipAction(clip).play(); mixer.setTime(clip.duration * share); model.updateMatrixWorld(true);
    },
    done() { mixer.stopAllAction(); mixer.uncacheRoot(model); model.updateMatrixWorld(true); },
  };
}

/** reach: metres one full cycle covers. shield: keep the left arm exactly as the guard pose has it. */
export function runClip(name, model, clips, { reach, lift, lean, bounce, sink, swing, shield = false }) {
  const pose = poser(model, clips), p = puppet(model, find(model)), base = shield ? ['guard', .5] : ['idle', 0];
  const step = reach * DUTY, air = 1 - DUTY;
  const clip = record(name, 1, model, FRAMES, t => {
    pose.set(...base);
    const rest = {};
    for (const s of ['Left', 'Right']) rest[s] = { ball: p.at(s + 'ToeBase'), ankle: p.at(s + 'Foot'), foot: p.facing(s + 'Foot'), toe: p.facing(s + 'ToeBase') };
    const floor = min(rest.Left.ball.y, rest.Right.ball.y), hips = p.at('Hips');
    // Lowest in the middle of each step, highest while both feet are off the ground.
    p.move('Hips', V().set(0, hips.y - sink - bounce * cos(2 * TAU * (t - DUTY / 2)), hips.z));
    const twist = cos(TAU * (t - .02));
    p.turn('Hips', Y, -9 * twist); p.turn('Hips', X, lean * .35);
    p.turn('Spine', X, lean * .4); p.turn('Spine1', X, lean * .25); p.turn('Spine1', Y, (shield ? 11 : 20) * twist);
    p.turn('Neck', X, -lean * .35); p.turn('Head', X, -lean * .4); p.turn('Head', Y, (shield ? -2 : -11) * twist);
    ['Left', 'Right'].forEach((s, k) => {
      const u = (t + k * .5) % 1, r = rest[s], ball = V().set(r.ball.x * .55, floor, 0);
      let pitch;
      if (u < DUTY) { const g = u / DUTY; ball.z = step * (.5 - g); pitch = 38 * ease(g, .45, 1) - 6 * (1 - ease(g, 0, .2)); }
      else {
        const g = (u - DUTY) / air, g2 = g * g, g3 = g2 * g, m = -reach * air;
        ball.z = (2 * g3 - 3 * g2 + 1) * -step / 2 + (g3 - 2 * g2 + g) * m + (3 * g2 - 2 * g3) * step / 2 + (g3 - g2) * m;
        ball.y += lift * sin(PI * Math.pow(g, .8)); pitch = 38 + 34 * sin(PI * min(1, g * 1.5)) - 44 * ease(g, .3, 1);
      }
      const roll = Q().setFromAxisAngle(X, pitch * DEG);
      p.leg(s, r.ankle.clone().sub(r.ball).applyQuaternion(roll).add(ball));
      p.face(s + 'Foot', roll.clone().multiply(r.foot));
      p.face(s + 'ToeBase', u < DUTY ? r.toe : roll.multiply(r.toe));
      if (shield && s === 'Left') return;
      const arm = -cos(TAU * (t + k * .5 - .02));
      p.turn(s + 'Arm', X, 12 - swing * arm); p.turn(s + 'ForeArm', X, -72 - 16 * arm);
    });
  });
  pose.done(); clip.reach = reach;
  return clip;
}
/** On his back: one knee up, one hand on the ribs, the other arm thrown wide. The caller lays the body down. */
export function fallenClip(model, clips) {
  const pose = poser(model, clips), p = puppet(model, find(model));
  const clip = record('fallen', 1, model, 1, () => {
    pose.set('idle', 0);
    p.turn('Hips', Y, 8); p.turn('Spine', Z, -6); p.turn('Neck', Y, 24); p.turn('Head', Y, 22);
    p.turn('RightUpLeg', X, -46); p.turn('RightLeg', X, 84); p.turn('RightFoot', X, -30); p.turn('LeftUpLeg', Z, 9); p.turn('LeftUpLeg', X, -4);
    for (const s of ['Left', 'Right']) p.turn(s + 'Foot', X, 24);
    p.turn('LeftArm', Z, 48); p.turn('LeftForeArm', Z, 26);
    p.turn('RightArm', X, -24); p.turn('RightForeArm', X, -58); p.turn('RightForeArm', Y, 52);
  });
  pose.done();
  return clip;
}
export const GAITS = {
  guard: { run: { reach: 2, lift: .2, lean: 10, bounce: .022, sink: .07, swing: 30, shield: true } },
  miner: { jog: { reach: 2, lift: .22, lean: 11, bounce: .024, sink: .06, swing: 32 }, run: { reach: 2.7, lift: .32, lean: 19, bounce: .032, sink: .1, swing: 44 } },
};
