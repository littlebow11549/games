// The hero as a companion: when the player controls the angel or the nightmare hero, he steps in with his
// own four moves. Timing, aim and damage only; the effects are the ones his moves already use.
import * as THREE from '../vendor/three/three.module.min.js';

/** Which of his moves answers each situation picked by chooseAssist (named after the angel's moves). */
export const HERO_MOVES = Object.freeze({ skill1: 'skill2', skill2: 'skill3', skill3: 'skill1', ult: 'ult' });
export const PARTNERS = Object.freeze({
  angel: { visual: 'student', label: '主角助陣：{0}', change: .45, lines: { skill2: '妳歇一下，換我。', skill3: '圍她幹嘛？排隊來找我！', skill1: '別逞強，我來開路！', ult: '借我三秒……變身！' } },
  nightmare: { visual: 'brave', label: '勇氣超人助陣：{0}', change: 0, lines: { skill2: '這一發，我替你打。', skill3: '你不用一個人扛。', skill1: '跟緊我，一起衝出去！', ult: '這一次，我站你這邊。' } },
});
export const RUSH = Object.freeze({ wait: .16, dur: .3, reach: 11 });
export const SLAM = Object.freeze({ hit: .36, echo: .56, end: .8 });
export const WAVE = Object.freeze({ wait: .2, dur: 1.8, turn: 1.4 });

/** place(name): shows that companion model and returns nothing. aim(from): heading that covers the most enemies, or null. */
export function createPartnerAssist({ scene, hero, pos, skills, line, area, shoot, constrain, aim, place, dispose, makeBeam, animate = () => {}, glow = null, fx, sfx, jolt = () => {}, reduce = () => false }) {
  let run = null, beam = null;
  const ahead = (p, f, d) => new THREE.Vector3(p.x + f.x * d, 0, p.z + f.z * d);
  const endBeam = () => { if (beam) { dispose(beam); beam = null; } };
  function clear() { if (!run) return; endBeam(); const { home } = run; run = null; place(home); animate('idle'); }

  function begin(who, move, { power = 1, yaw = hero.yaw } = {}) {
    clear();
    const p = PARTNERS[who], f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    run = { move, home: p.visual, change: move === 'ult' ? p.change : 0, power, yaw, f, t: 0, step: 0, tick: 0, hum: 0, hit: new Set(), from: pos.clone(), at: pos.clone(), pose: { x: pos.x, y: 2.05, z: pos.z, yaw, lean: 0, size: 1 } };
    place(p.visual);
    animate(move==='ult'&&p.change?'assistTransform':move, move==='ult'&&p.change?p.change*.5:move==='skill1'?RUSH.wait+RUSH.dur+.2:move==='skill2'?.55:move==='skill3'?SLAM.end:p.change+WAVE.wait+WAVE.dur+.25);
    if (move === 'ult') sfx('beam_start'); else if (move === 'skill1') sfx('dash');
  }

  const MOVES = {
    // Rush: he flies out from the hero's side and knocks the way open.
    skill1(r, dt) {
      const s = skills.skill1, start = RUSH.wait, o = r.pose;
      o.y = 1.25; o.lean = .75; o.size = 1.45;
      if (r.t < start) { r.at.set(hero.pos.x - r.f.x * .8, 0, hero.pos.z - r.f.z * .8); r.from.copy(r.at); return false; }
      if (r.step === 0) { r.step = 1; glow?.punchStart({ pos: r.at }, r.f, RUSH.dur); }
      if (r.step === 1) {
        const move = Math.min(dt, start + RUSH.dur - (r.t - dt)) * RUSH.reach / RUSH.dur, before = r.at.clone(), was = new THREE.Vector3(), n = Math.max(1, Math.ceil(move / .3));
        for (let i = 0; i < n; i++) { was.copy(r.at); r.at.addScaledVector(r.f, move / n); constrain(r.at, .5, was); }
        line(before, r.at, s.width, s.mult * r.power, { kb: s.kb, launch: s.launch, heavy: true, src: 'skill1' }, r.hit);
        if (r.t >= start + RUSH.dur) {
          r.step = 2;
          if (glow) glow.punchEnd(r.from, r.at, r.f, s.endRadius, s.width); else { fx.trail(r.from, r.at, s.width, 0xffaf44, .35); fx.releaseWave(r.at, s.endRadius, 0xffa648, .35); }
          area(r.at, s.endRadius, 1.8 * r.power, { kb: 10, launch: 7, heavy: true, power: 'skill' }); jolt('skill1');
        }
      }
      return r.t >= start + RUSH.dur + .2;
    },
    // Qi blast: one big shot down the thickest line.
    skill2(r) {
      const o = r.pose; o.size = 1.3; o.lean = r.t < .18 ? -.3 : .35;
      if (r.step === 0 && r.t >= .18) { r.step = 1; shoot(r.at, r.f, r.power); }
      return r.t >= .55;
    },
    // Quake: he drops onto the ground beside the player and throws the ring of enemies back.
    skill3(r) {
      const s = skills.skill3, o = r.pose, k = Math.min(1, r.t / SLAM.hit);
      r.at.set(hero.pos.x + r.f.x * 1.1, 0, hero.pos.z + r.f.z * 1.1); constrain(r.at, .5, hero.pos);
      o.size = 1.45; o.lean = k < 1 ? -.35 : .5; o.y = k < .6 ? 2.05 + Math.sin(k / .6 * Math.PI / 2) * 1.6 : 3.65 - (k - .6) / .4 * 2.75;
      const ring = (radius, stage, color) => { if (fx.braveQuake) fx.braveQuake(r.at, radius, stage, reduce()); else fx.releaseWave(r.at, radius, color, .5); };
      if (r.step === 0 && r.t >= SLAM.hit) { r.step = 1; ring(s.radius, 'contact', 0xffad45); jolt('skill3'); sfx('boom'); area(r.at, s.radius, s.mult * r.power, { kb: s.kb, launch: s.launch, stun: s.stun, heavy: true, src: 'skill3' }); }
      if (r.step === 1 && r.t >= SLAM.echo) { r.step = 2; ring(s.ripple, 'echo', 0xffd67d); area(r.at, s.ripple, s.rippleMult * r.power, { kb: 5, launch: 5, power: 'skill' }); }
      return r.t >= SLAM.end;
    },
    // Super Brave Wave. The student changes for this one shot; the full-arena finish stays the player's own.
    ult(r, dt) {
      const s = skills.ult, o = r.pose, start = r.change + WAVE.wait, t = r.t - start;
      o.size = 1.45; o.lean = t < 0 ? -.2 : .3; o.y = 1.45;
      if (r.change && r.step === 0 && r.t >= r.change * .5) { r.step = 1; place('brave'); animate('ult',r.change*.5+WAVE.wait+WAVE.dur+.25); fx.ring(r.at, .3, 3.4, 0xc8ff75, .4); fx.pillar(r.at, .9, 8, 0xe1ff9c, .45); sfx('courage_full'); }
      if (t < 0) return false;
      const width = s.width * .7;
      if (!r.shot) { r.shot = true; beam = makeBeam(width, s.length); scene.add(beam); if (glow) glow.beamStart(r.at, r.f, WAVE.dur); }
      if (beam) {
        const want = aim(r.at); if (want !== null) { const d = Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)); r.yaw += Math.max(-WAVE.turn * dt, Math.min(WAVE.turn * dt, d)); r.f.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)); }
        beam.position.set(r.at.x, 1.3, r.at.z); beam.rotation.y = r.yaw;
        if (glow) { beam.update(t, WAVE.dur, reduce()); glow.beamHold(r.at, r.f, t, WAVE.dur); }
        else { const k = t / WAVE.dur, w = Math.max(.01, k < .08 ? k / .08 : k > .9 ? (1 - k) / .1 : 1); beam.userData.mat.uniforms.phase.value = k; beam.scale.set(w, w, 1); }
        r.tick -= dt; r.hum -= dt;
        if (r.tick <= 0 && t < WAVE.dur * .92) {
          r.tick += s.tick; const n = line(ahead(r.at, r.f, .5), ahead(r.at, r.f, s.length), width, s.mult * r.power, { kb: 9, launch: 4, from: r.at, quiet: true, power: 'ult' });
          if (n > 0 && r.hum <= 0) { r.hum = .18; sfx('beam_hit'); }
        }
        if (t >= WAVE.dur) {
          endBeam(); const end = ahead(r.at, r.f, s.length * .5);
          if (glow) glow.beamEnd(r.at, end, s.endRadius); else fx.releaseWave(end, s.endRadius, 0xc8ff75, .5);
          area(end, s.endRadius, s.endMult * r.power, { kb: 12, launch: 10, heavy: true, power: 'ult' }); jolt('skill3'); sfx('boom');
        }
      }
      return t >= WAVE.dur + .25;
    },
  };

  return {
    get busy() { return !!run; }, get move() { return run?.move ?? null; }, get beam() { return !!beam; },
    /** Where the companion model belongs while he acts, or null when he just follows. */
    get pose() { return run?.pose ?? null; },
    begin, clear,
    update(dt) {
      if (!run) return;
      const r = run; r.t += dt; const done = MOVES[r.move](r, dt);
      r.pose.x = r.at.x; r.pose.z = r.at.z; r.pose.yaw = r.yaw; pos.copy(r.at);
      if (done) clear();
    },
  };
}
