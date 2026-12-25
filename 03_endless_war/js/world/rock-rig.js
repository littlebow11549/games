// Shi Po's rig. His rock shell is a separate prop: it rides on the back harness and
// moves to the left forearm only while a shield move is playing.
import * as T from 'three';

const ARM = { guard_up:[.07,9], guard_hold:[0,9], guard_run:[0,9], guard_bash:[0,.40], arrival:[0,9], invoke:[.10,9] };
const SWING = .13; // seconds between the two sockets
const ONE = new T.Vector3(1,1,1);
/** Ground speed of the authored run at the maze scale of 1.32. */
export const RUN_PACE = 4.5 * 1.32;

// clip, from, to, blend, seconds on screen, time after which walking may cut the recovery
const SKILL = { guard:['guard_up',0,.32,.05,.32,.30], guard_end:['guard_bash',0,.5,.04,.5,.30], ground_line:['quake',0,.7,.04,.7,.34] };
export function rockCue(cue) {
  switch (cue?.name) {
    case 'attack': return [cue.heavy ? 'punch_finish' : cue.step % 2 ? 'punch_left' : 'punch_right',0,1,.035];
    case 'skill': return SKILL[cue.skill] ?? null;
    case 'tag': return ['arrival',0,.55,.03,.55,.32];
    case 'dodge': return ['roll',0,.34,.03,.32,.30];
    case 'hurt': return ['hurt',.03,.60,.045,.42,.20];
    case 'ult': return ['invoke',0,1.35,.06,1.35,1];
    default: return null;
  }
}
/** Legs keep running while the upper body stays behind the shell. */
export function guardRun(clips) {
  const run = clips.get('run'), hold = clips.get('guard_hold');
  if (!run || !hold) return;
  const leg = /(Hips|UpLeg|Leg|Foot|ToeBase|Toe_End)\./;
  const pose = hold.tracks.filter(t => !leg.test(t.name)).map(t => new t.constructor(t.name, [0], t.values.slice(0, t.getValueSize())));
  clips.set('guard_run', new T.AnimationClip('guard_run', run.duration, [...run.tracks.filter(t => leg.test(t.name)), ...pose]));
}

export function mountShield(model, source) {
  const back = model.getObjectByName('Shield_Back'), arm = model.getObjectByName('Shield_Arm');
  if (!back || !arm || !source) return null;
  const prop = source.clone(true);
  prop.name = 'Shipo_RockShield';
  model.add(prop);
  return { model, prop, back, arm, blend:0,
    a:{p:new T.Vector3(),q:new T.Quaternion()}, b:{p:new T.Vector3(),q:new T.Quaternion()} };
}
const m = new T.Matrix4(), inv = new T.Matrix4(), scale = new T.Vector3();
function local(s, socket, out) {
  m.multiplyMatrices(inv, socket.matrixWorld).decompose(out.p, out.q, scale);
}
/** Call after the mixer. clip/time are the visible action; dt drives the swing. */
export function updateShield(s, clip, time, dt, snap = false) {
  if (!s) return;
  s.model.updateWorldMatrix(true, true);
  inv.copy(s.model.matrixWorld).invert();
  local(s, s.back, s.a);
  const span = ARM[clip], goal = span && time >= span[0] && time <= span[1] ? 1 : 0;
  s.blend = snap ? goal : T.MathUtils.clamp(s.blend + Math.sign(goal - s.blend) * dt / SWING, 0, 1);
  const k = s.blend*s.blend*(3-2*s.blend);
  if (k <= 0) { s.prop.position.copy(s.a.p); s.prop.quaternion.copy(s.a.q); }
  else {
    local(s, s.arm, s.b);
    s.prop.position.lerpVectors(s.a.p, s.b.p, k);
    // Sweep around the left side, never through the chest.
    s.prop.position.x += Math.sin(Math.PI*k)*.75;
    s.prop.quaternion.copy(s.a.q).slerp(s.b.q, k);
  }
  s.prop.scale.copy(ONE);
}
