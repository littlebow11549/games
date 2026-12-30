import { carveBeast, farModel } from './beast-detail.js';
import { finishCast } from './cinematic.js';
import { refineSkin, rig4 } from './rig4-weights.js';
import { finishTrim } from './scene-trim.js';
import { stateBridge } from './pose-transition.js';
import { auditMotion, releasedMotion } from './hero-pose.js';
// AR-112 | Zhulong, Yanlie, the miners and the core guard as skinned models. ?ar112=old shows the stand-ins.
// Visual layer only: position, timing, hit tests and health stay with Foe and the stage systems.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';
import { runClip, fallenClip, GAITS } from './ar112-gait.js';
import { ar112Mode, ar112Cast as cast } from '../core/config.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils, sat = x => clamp(x, 0, 1);
const assets = new Map();

function unload(scene) {
  scene.traverse(o => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material ?? [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
  });
}
// The mazes have no environment map, so metal in the delivered maps would read as black. Bring it down and
// let a little of the painted colour through on its own; FLASH is the same channel when a blow lands.
const GLOW = 0x4a4a4a, FLASH = 0xff9a78;
function relight(scene) {
  scene.traverse(o => {
    const m = o.material;
    if (!m?.map || /Emissi/.test(m.name)) return;
    m.metalness = Math.min(m.metalness, .25); m.emissiveMap = m.map; m.emissive.setHex(/Miner/i.test(scene.userData.role ?? '') ? 0x787878 : GLOW);
  });
}
/** Clips worked out once from the skeleton, then used like the delivered ones. */
function teach(key, { scene, animations }) {
  const made = Object.entries(GAITS[key] ?? {}).map(([name, gait]) => runClip(name, scene, animations, gait));
  if (key === 'miner') made.push(fallenClip(scene, animations));
  animations.push(...made);
}
/** Load what the stage needs and drop the rest. A failed file leaves the old stand-in in place. */
export async function prepare(id) {
  const mode = ar112Mode(), want = mode ? cast[id] ?? [] : [];
  for (const [key, asset] of assets) if (!want.includes(key)) { assets.delete(key); unload(asset.scene); }
  await Promise.all(want.filter(key => !assets.has(key)).map(async key => {
    const url = new URL(`../../assets/runtime/models/ar112/${key}${mode === 'far' && key === 'zhulong' ? '-far' : ''}.glb`, import.meta.url);
    url.searchParams.set('v', globalThis.EW.VERSION);
    try { const asset = await farModel(new GLTFLoader().loadAsync(url.href), 'ar112/'+url.pathname.split('/').pop()); refineSkin(asset.scene,'ar112/'+key); asset.scene.userData.role = key; relight(asset.scene); if(key==='guard') await finishTrim(asset.scene); teach(key, asset); assets.set(key, asset); } catch (e) { console.warn('AR-112', key, e); }
  }));
}

/** One posed copy. Clips are sampled by hand, so animation can never drift from the simulation. */
function rig(key) {
  const asset = assets.get(key);
  if (!asset) return null;
  const root = new THREE.Group(), model = clone(asset.scene), mixer = new THREE.AnimationMixer(model), bones = {}, owned = [];
  root.name = 'AR112_' + key; root.add(model);
  carveBeast(model,key);
  finishCast(model,key);
  model.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; }
  });
  const acts = Object.fromEntries(asset.animations.map(clip => {
    const a = mixer.clipAction(clip);
    a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); a.paused = true; a.setEffectiveWeight(0);
    return [clip.name, a];
  }));
  return {
    root, model, bones, acts,
    /** pose({ clip: [phase 0-1, weight] }): weights are shares of one whole. */
    pose(mix) {
      let sum = 0; for (const k in mix) sum += mix[k][1];
      for (const k in acts) {
        const m = mix[k], w = m ? m[1] / (sum || 1) : 0;
        acts[k].enabled = w > .001;
        if (w > .001) { acts[k].time = sat(m[0]) * acts[k].getClip().duration; acts[k].setEffectiveWeight(w); }
      }
      mixer.update(0);
    },
    /** Give this copy its own version of a material; everything else stays shared. */
    own(match, edit) {
      const made = new Map();
      model.traverse(o => {
        if (!o.isMesh || !match(o.material)) return;
        if (!made.has(o.material)) { const m = o.material.clone(); edit?.(m); made.set(o.material, m); owned.push(m); }
        o.material = made.get(o.material);
      });
      carveBeast(model,key);
      finishCast(model,key);
      return [...made.values()];
    },
    free() {
      root.removeFromParent(); mixer.stopAllAction(); mixer.uncacheRoot(model);
      const skins = new Set(); model.traverse(o => { if (o.isSkinnedMesh) skins.add(o.skeleton); });
      skins.forEach(s => s.dispose()); owned.forEach(m => m.dispose());
    },
  };
}

const HIT = .42; // Every delivered attack lands on this part of its clip.
/** Clip phase for the current blow: the wind-up ends on the hit, recovery plays the rest. */
function blow(f) {
  if (f.state === 'windup') return HIT * sat(1 - f.t / (f.w || 1));
  if (f.state === 'recover') return lerp(HIT, 1, sat(1 - f.t / Math.max(.01, f.atk?.recover ?? .5)));
  if (f.state === 'multi') {
    // Between queued strikes the neck lifts and comes down again on the next one.
    const gap = f.atk?.telegraph?.gap ?? .6, left = f.pending?.length ? f.pending[0].at + f.t : gap;
    return HIT - .14 * Math.sin(Math.PI * sat(left / gap));
  }
  return 0;
}
/** Metres covered per second by the drawn body, smoothed so a single blocked frame does not freeze the legs. */
function pace() {
  let x = null, z = 0, v = 0;
  return (at, dt) => {
    if (dt > 0 && x !== null) v += (Math.min(9, Math.hypot(at.x - x, at.z - z) / dt) - v) * Math.min(1, dt * 12);
    x = at.x; z = at.z; return v;
  };
}

const NIGHT = new THREE.Color(0x8f86c0);
/** The torch dragon. `night` 0-1 closes his eyes, as the old tale has it. */
export function zhulong(candidate=releasedMotion) {
  const r = rig('zhulong');
  if (!r) return null;
  const bridge=candidate?stateBridge(r.model):null;
  const { bones, acts } = r, lids = [bones.eyelid_L, bones.eyelid_R], speed = pace();
  const [skin] = r.own(m => !/Zhulong_/.test(m.name));
  const [day] = r.own(m => m.name === 'Zhulong_Day_Emissive', m => m.emissive.setHex(0xffc24a));
  const [moon] = r.own(m => m.name === 'Zhulong_Night_Emissive', m => m.emissive.setHex(0x7d8cff));
  const keep = () => lids.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  r.pose({ close_eyes: [1, 1] }); const shut = keep();
  r.pose({ open_eyes: [1, 1] });
  // The mixer skips writes on constant channels. Keep the unmodified lid
  // transforms so last frame's night overlay cannot feed back into this one.
  const rawLids = candidate ? keep() : null;
  let drop = 0, heat = 0, step = 0, clock = 0, hurt = 0;
  return {
    root: r.root, head: bones.head, eyes: lids, rig: r,
    animate(f, dt, time, night, still) {
      f.mesh.scale.y = 1;
      bridge?.enter(f.down?'down':/^(windup|multi|recover)$/.test(f.state)?f.atk?.id:'free');
      rawLids?.forEach(([p,q,s],i) => {
        const b=lids[i]; b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s);
      });
      drop = f.down ? Math.min(1, drop + dt / acts.death.getClip().duration) : 0;
      const p = blow(f), busy = Math.min(1, p * 9, (1 - p) * 6), v = speed(f, dt), id = f.atk?.id ?? '';
      const big = /gaze|coil|daynight/.test(id), fall = Math.min(1, drop * 8);
      clock += still ? 0 : dt;
      const stride = f.battleRig ? clamp(v/Math.max(.1,f.def.speed),0,1.5) : 1;
      step = (step + dt*stride / acts.move.getClip().duration) % 1;
      // Flinch now and then; a hero lands several hits a second and he must not shiver.
      if (f.flash > 0 && hurt <= -1.4 && !f.down) hurt = 1;
      hurt -= dt / .7;
      const ache = hurt > 0 ? .55 * Math.sin(Math.PI * hurt) * (1 - busy) : 0, rest = 1 - fall, walk = sat(v / 1.2);
      r.pose({
        idle: [(clock / acts.idle.getClip().duration) % 1, rest * (1 - busy) * (1 - walk) * (1 - ache)], move: [step, rest * (1 - busy) * walk * (1 - ache)],
        [big ? 'skill' : 'attack']: [p, rest * busy], hit: [1 - Math.max(0, hurt), rest * ache], death: [drop, fall],
      });
      rawLids?.forEach(([p,q,s],i) => {
        const b=lids[i]; p.copy(b.position); q.copy(b.quaternion); s.copy(b.scale);
      });
      const close = f.down ? 1 : night * (1 - .85 * busy);
      lids.forEach((b, i) => { b.position.lerp(shut[i][0], close); b.quaternion.slerp(shut[i][1], close); b.scale.lerp(shut[i][2], close); });
      bridge?.finish(dt,Math.abs(p-HIT)<.025);
      heat += ((f.state === 'windup' ? 1 : 0) - heat) * Math.min(1, dt * 6);
      const live = f.down ? .12 : 1, pulse = still ? 0 : .12 * Math.sin(time * 2.2);
      day.emissiveIntensity = live * (1 - night) * (.35 + pulse + heat * 1.1);
      moon.emissiveIntensity = live * night * (.45 + pulse + heat * 1.1);
      skin.emissive.setHex(f.flash > 0 ? FLASH : GLOW).lerp(NIGHT, f.flash > 0 ? 0 : night);
    },
  };
}

/** Core guard: the shield covers the front until he has struck, then swings wide and bares the core. */
export function guard(f, stage, candidate=auditMotion||rig4) {
  const r = rig('guard');
  if (!r) return null;
  const bridge=candidate?stateBridge(r.model):null;
  const { acts, model } = r, speed = pace(), shield = model.getObjectByName('guard_shield'), core = model.getObjectByName('guard_core_weakpoint');
  const [skin] = r.own(m => !/^(Shield|Core)_/.test(m.name));
  const [gem] = r.own(m => m.name === 'Core_Weakpoint_Cyan', m => { m.color.setHex(0x5a0a18); m.emissive.setHex(0xff2a3c); });
  const at = shield.position.clone(), turn = shield.quaternion.clone(), swingBy = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = core.scale.clone();
  const shift = new THREE.Vector3(), hold = new THREE.Quaternion(), base = new THREE.Quaternion();
  let clock = Math.random() * 2, step = 0, swing = 0, hurt = 0, dying = -1;
  f.mesh.add(r.root);
  const api = {
    tick(dt, still) {
      if (dying >= 0) {
        bridge?.enter('down');
        // Fall where he stood, then sink out of the way.
        dying += dt; r.pose({ death: [dying / 1.5, 1] });
        bridge?.finish(dt);
        r.root.position.y = -Math.max(0, dying - 2.1) * 1.6;
        if (dying > 2.9) r.free();
        return dying <= 2.9;
      }
      f.mesh.scale.y = 1;
      const open = f.open?.(), p = blow(f), busy = Math.min(1, p * 9, (1 - p) * 6), v = speed(f, dt), walk = sat(v / .5), run = smoothstep(v, .9, 1.8);
      bridge?.enter(f.stun>0?'stun':f.flash>0?'hit':f.state==='windup'||f.state==='recover'?'strike':walk>.2?'walk':'free',.12);
      clock += still ? 0 : dt; step = (step + dt * lerp(clamp(v / WALK.guard, .6, 1.6) / acts.move.getClip().duration, v / GAITS.guard.run.reach, run)) % 1;
      if (f.flash > 0) hurt = 1; hurt = Math.max(0, hurt - dt / .45);
      const stun = f.stun > 0 ? 1 : 0, ache = Math.max(stun, .7 * hurt) * (stun ? 1 : 1 - busy), skill = f.atk?.id === 'enemy10_pulse';
      const calm = (1 - busy) * (1 - ache), brace = .5 + .5 * Math.sin(clock * 1.6);
      r.pose({
        guard: [.35 + .3 * brace, calm * (1 - walk)], move: [step, calm * walk * (1 - run)], run: [step, calm * walk * run],
        [skill ? 'skill' : 'attack']: [p, busy * (1 - ache)], hit: [stun ? .5 : 1 - hurt, ache],
      });
      bridge?.finish(dt,Math.abs(p-HIT)<.025);
      swing += ((open ? 1 : 0) - swing) * Math.min(1, dt * 11); f.clang = Math.max(0, (f.clang ?? 0) - dt);
      // Delivered on the left arm; while it blocks, bring it across so the picture matches what the front refuses.
      r.model.updateWorldMatrix(true, true); r.model.getWorldQuaternion(base); shield.parent.getWorldQuaternion(hold).invert().multiply(base);
      shield.position.copy(at).add(shift.set(-.26 * (1 - swing), 0, .05).applyQuaternion(hold)); shield.quaternion.copy(turn).premultiply(swingBy.setFromAxisAngle(shift.copy(up).applyQuaternion(hold), 1.25 * swing));
      // The lunge and the recoil are drawn offsets; the body the game tests against stays put.
      const braceIn = f.battleRig && !still;
      const release = braceIn ? smoothstep(p,HIT-.09,HIT) : 0;
      const wind = f.state === 'windup' ? smoothstep(p,0,HIT)*(1-release) : 0;
      const lunge = skill ? 0 : f.state === 'recover' ? Math.max(0,1-(p-HIT)*5)
        : f.state === 'windup' ? release : 0;
      r.root.position.z = -.16 * wind + .34 * lunge - f.clang * .8;
      core.scale.copy(size).multiplyScalar(1 + .7 * swing); gem.emissiveIntensity = .5 + 2 * swing;
      skin.emissive.setHex(f.flash > 0 ? FLASH : GLOW);
      return true;
    },
    free: () => r.free(),
  };
  const gone = () => {
    f.mesh.removeEventListener('removed', gone);
    // Foe disposes everything still attached to it, so the model has to leave first.
    r.root.removeFromParent();
    if (!f.dead || f.g.stage !== stage) { r.free(); dying = 99; return; }
    r.root.position.set(f.x, 0, f.z); r.root.rotation.y = Math.atan2(f.face.x, f.face.z); f.g.scene.add(r.root); dying = 0;
  };
  f.mesh.addEventListener('removed', gone);
  return api;
}

// Ground speed (m/s) at which each delivered walk plants its feet without sliding.
const WALK = { guard: .77, miner: .84 };
const LOOK = [1.75, 1.82, 1.67]; // Heights in metres, one per uniform.
/** Twelve miners from one mesh and one atlas. */
export function miners(list, parent, keep, candidate=auditMotion||rig4) {
  if (!assets.has('miner')) return null;
  const tint = [null, [.92, .66, .62], [.76, .94, .72]], cloth = [], lampAt = new THREE.Vector3();
  let frame = 0;
  const crew = list.map((m, i) => {
    const r = rig('miner'), k = (i * 2 + Math.floor(i / 3)) % 3;
    r.model.traverse(o => {
      if (o.isMesh && o.material.name === 'Miner_Uniform_shared_atlas' && tint[k]) o.material = cloth[k] ??= Object.assign(keep(o.material.clone()), { color: new THREE.Color(...tint[k]) });
      if (o.isMesh && o.material.name === 'Miner_Headlamp_Emission') o.material = cloth[3] ??= keep(o.material.clone());
    });
    carveBeast(r.model,'miner');
    finishCast(r.model,'miner');
    r.root.scale.setScalar(LOOK[k] / 1.75); parent.add(r.root);
    return { r, m, bridge:candidate?stateBridge(r.model):null, lamp: r.model.getObjectByName('miner_headlamp_anchor'), speed: pace(), low: 1, fall: 0, clock: i * .37, step: i * .29 % 1, hurt: 0, cage: 0, owed: 0 };
  });
  return {
    crew,
    lamps(power) { if (cloth[3]) { cloth[3].emissive.setHex(0xffd27a); cloth[3].emissiveIntensity = power; } },
    /** state: { following, looking, home } read from the mine system. */
    draw(dt, faces, state, visible) {
      frame++;
      crew.forEach((c, i) => {
        const { r, m } = c; r.root.visible = visible; c.owed += dt;
        // Half the crew is posed each frame; the eye cannot tell and the phone can.
        if (!visible || ((!candidate || dt<.026) && (frame + i) % 2)) return;
        const t = c.owed; c.owed = 0;
        const v = c.speed(m, t), down = !m.alive, walk = sat(v / .5), run = smoothstep(v, .9, 1.8), fast = smoothstep(v, 2.6, 5);
        c.clock += t; c.step = (c.step + t * lerp(clamp(v / WALK.miner, .6, 1.6) / r.acts.move.getClip().duration, v / lerp(GAITS.miner.jog.reach, GAITS.miner.run.reach, fast), run)) % 1;
        const low = !down && !state.following && !state.looking ? 1 : 0;
        c.low = clamp(c.low + Math.sign(low - c.low) * t / .55, 0, 1); c.fall = clamp(c.fall + (down ? 1 : -1) * t / .4, 0, 1);
        if (m.flash > 0) c.hurt = 1; c.hurt = Math.max(0, c.hurt - t / .5);
        c.cage = state.home ? Math.min(1, c.cage + t / r.acts.enter_cage.getClip().duration) : 0;
        const cage = c.cage > 0 && c.cage < 1 ? 1 : 0, flat = smoothstep(c.fall, 0, 1), up = (1 - c.low) * (1 - cage) * (1 - flat), sore = .8 * c.hurt * (1 - c.low);
        c.bridge?.enter(down?'down':low?'low':state.home?'home':walk>.2?'walk':'idle',.12);
        r.pose({
          idle: [(c.clock / r.acts.idle.getClip().duration) % 1, up * (1 - walk) * (1 - sore)], move: [c.step, up * walk * (1 - sore) * (1 - run)],
          jog: [c.step, up * walk * (1 - sore) * run * (1 - fast)], run: [c.step, up * walk * (1 - sore) * run * fast], fallen: [0, flat],
          hit: [1 - c.hurt, up * sore], [low ? 'crouch' : 'stand_up']: [low ? c.low : 1 - c.low, c.low * (1 - cage) * (1 - flat)], enter_cage: [c.cage, cage],
        });
        c.bridge?.finish(t);
        r.root.position.set(m.x, .15 * flat, m.z); r.root.rotation.set(-Math.PI / 2 * flat, faces[i], 0, 'YXZ');
      });
    },
    /** World position of a headlamp. */
    lampOf(i) { return crew[i].lamp.getWorldPosition(lampAt); },
    free() { crew.forEach(c => c.r.free()); },
  };
}

/** Yanlie takes the core, swallows it and goes down on one knee as the lava climbs him. */
export function yanlie(parent) {
  const r = rig('yanlie');
  if (!r) return null;
  r.root.scale.setScalar(3.45); r.root.visible = false; parent.add(r.root);
  return {
    root: r.root,
    /** k is the share of the transformation that has passed; he is hidden from .68 on. */
    draw(k) {
      const take = sat(k / .3), kneel = smoothstep(k, .3, .62);
      r.pose({ take_core: [take * .62, 1 - smoothstep(k, .28, .36)], kneel: [kneel, smoothstep(k, .28, .36)] });
      return kneel;
    },
    free: () => r.free(),
  };
}
