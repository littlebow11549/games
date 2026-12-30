import { carveBeast, farModel } from '../world/beast-detail.js';
import { finishCast } from '../world/cinematic.js';
import { softenBeastSkin } from '../world/tripo4.js';
import { refineSkin, rig4 } from '../world/rig4-weights.js';
import { startPose } from '../world/pose-transition.js';
import { auditMotion, advancePose, discardPose } from '../world/hero-pose.js';
// 共鳴技變身：大招放完後化為山海守護獸。普攻與技能依角色定位更換（resonance.json beastForm.kits），共鳴值條倒數剩餘時間。
// 六位守護獸都用模型換身；`?guardian=old` 時除畢方外退回守護靈原畫附身。
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { hitShape, normalize } from './shapes.js';
import { inkPal } from './ink-fx.js';
import { t } from '../core/i18n.js';

const TAU = Math.PI * 2;
const FIVE = { idle: 'idle', run: 'run', wave: 'wave', heavy: 'heavy', sweep: 'sweep' };
/** height 為場上高度；mouth 為光波出口高度與前伸距離；yaw 修正模型朝向；clips 對應動作。 */
export const MODELS = Object.freeze({
  weiyan: { file: 'model08.glb', height: 3.9, mouth: [2.3, 1.2], yaw: 0, clips: { idle: 'idle', run: 'run', wave: 'peck', heavy: 'shoot', sweep: 'slash' } },
  // 夔與燭龍沿用首領的輕量模型（AR-076，2026-12-28 換正式版）。`?guardian=old` 退回原畫附身。
  shenting: { file: 'tripo4/kui-far.glb', height: 4.2, mouth: [3.7, .7], yaw: 0, glow: .05, clips: { idle: 'idle', run: 'move', wave: 'attack', heavy: 'attack', sweep: 'skill' } },
  yueli: { file: 'ar112/zhulong-far.glb', height: 4.4, mouth: [3.6, 1], yaw: 0, glow: .26, clips: { idle: 'idle', run: 'move', wave: 'attack', heavy: 'attack', sweep: 'skill' } },
  // 九尾狐、文鰩、旋龜（AR-114，2026-12-28 換正式版）。模型已是公尺比例，asIs 直接採用原尺寸與原點（文鰩離地飛行，不可貼地）。
  // pace 為跑步動作本身的前進速度與最高播放倍率；角色跑得更快時加快步伐，但不超過 max，避免腳步糊成一片。
  baizhi: { file: 'ar114/jiuwei.glb', height: 3.903, asIs: true, mouth: [2.4, 3.2], yaw: 0, glow: .3, pace: { speed: 1.239, max: 2.3 }, clips: FIVE },
  hailan: { file: 'ar114/wenyao.glb', height: 2.871, asIs: true, mouth: [1.842, 3.527], yaw: 0, glow: .3, pace: { speed: 5, max: 1.6 }, clips: FIVE },
  shipo: { file: 'ar114/xuangui.glb', height: 3.162, asIs: true, mouth: [.776, 3.288], yaw: 0, glow: .3, pace: { speed: .6696, max: 2 }, clips: FIVE },
});
const painted = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('guardian') === 'old';
export const guardianModel = id => id !== 'weiyan' && painted() ? undefined : MODELS[id];
const SPIRIT_VERTEX = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SPIRIT_FRAGMENT = /* glsl */`
  varying vec2 vUv; uniform sampler2D map; uniform vec3 tint; uniform float k, time;
  void main() {
    vec2 q = vUv*2.-1., w = vec2(sin(vUv.y*9.+time*2.1), cos(vUv.x*8.-time*1.7))*.006;
    vec3 c = texture2D(map, vUv + w).rgb;
    float l = dot(c, vec3(.3, .55, .15)), mask = 1.-smoothstep(.45, 1., length(q*vec2(.96, 1.04)));
    float rise = smoothstep(-.1, .25, k*1.3 - vUv.y);
    gl_FragColor = vec4((c*c*1.25 + tint*l*.3)*smoothstep(.1, .4, l)*mask*rise*min(1., k*1.6)*.68, 0.);
  }`;

// EW-AUDIT.3. The AR-114 rear knees flip through the opposite IK solution
// during swing. Keep ankle position and world orientation at every authored
// key. Interpolate the bend pole between known good samples, then solve the
// two original segment lengths. Only the two audited timelines are eligible.
export function turtleMotion(model, source) {
  const run=source.name==='run';
  if (!run && source.name!=='sweep') return source;
  const clip=source.clone(), mixer=new THREE.AnimationMixer(model);
  const action=mixer.clipAction(source).reset().setLoop(THREE.LoopOnce,1).play();
  action.clampWhenFinished=true;
  const V=()=>new THREE.Vector3(), Q=()=>new THREE.Quaternion();
  const position=b=>b.getWorldPosition(V()), rotation=b=>b.getWorldQuaternion(Q()).normalize();
  const align=(q,bone,direction)=>{
    const from=bone.position.clone().normalize().applyQuaternion(q);
    return q.premultiply(Q().setFromUnitVectors(from,direction.normalize())).normalize();
  };
  try {
    for (const side of ['L','R']) {
      const prefix='hind_'+side+'_';
      const nodes=['upper','lower','foot'].map(n=>model.getObjectByName(prefix+n));
      const [hip,knee,foot]=nodes;
      if (!hip || knee?.parent!==hip || foot?.parent!==knee) return source;
      const tracks=nodes.map(o=>clip.tracks.find(t=>t.name===o.name+'.quaternion'));
      if (!tracks.every(t=>t?.times.length===(run?18:20))) return source;
      const [first,last]=run?(side==='L'?[2,9]:[10,17]):[7,14];
      const times=tracks[0].times;
      const sample=i=>{
        action.paused=false; mixer.setTime(times[i]); model.updateMatrixWorld(true);
        const a=position(hip), b=position(knee), c=position(foot);
        const axis=c.clone().sub(a).normalize(), link=b.clone().sub(a);
        const pole=link.clone().addScaledVector(axis,-link.dot(axis));
        return {a,b,c,axis,pole,parent:rotation(hip.parent),top:rotation(hip),bottom:rotation(knee),ankle:rotation(foot)};
      };
      const start=sample(first),end=sample(last);
      for (let i=first+1;i<last;i++) {
        const pose=sample(i),{a,b,c,axis,pole}=pose;
        const u=(times[i]-times[first])/(times[last]-times[first]);
        const bend=start.pole.clone().normalize().lerp(end.pole.clone().normalize(),u);
        bend.addScaledVector(axis,-bend.dot(axis));
        if (bend.lengthSq()<1e-8) continue;
        const goal=b.sub(pole).addScaledVector(bend.normalize(),pole.length());
        const top=align(start.top.clone().slerp(end.top,u),knee,goal.clone().sub(a));
        const bottom=align(start.bottom.clone().slerp(end.bottom,u),foot,c.sub(goal));
        pose.parent.invert().multiply(top).toArray(tracks[0].values,i*4);
        top.invert().multiply(bottom).toArray(tracks[1].values,i*4);
        bottom.invert().multiply(pose.ankle).toArray(tracks[2].values,i*4);
      }
    }
  } finally {mixer.stopAllAction();mixer.uncacheRoot(model);}
  return clip;
}

export class BeastForm {
  constructor(g, deps = {}) {
    this.g = g; this.hero = null; this.left = 0; this.jobs = []; this.bank = 0; this.combo = 0;
    this.candidate=deps.candidate ?? (auditMotion||rig4);
    this.loadModel = deps.loadModel ?? (url => new GLTFLoader().loadAsync(url));
    this.loadArt = deps.loadArt ?? (url => new THREE.TextureLoader().loadAsync(url));
    this.bodies = new Map();
  }
  get cfg() { return this.g.data.resonance.beastForm; }
  get on() { return !!this.hero; }

  /** 共鳴值過半就先載入，避免變身當下才抓檔。 */
  warm(id) {
    if (this.bodies.has(id) || typeof document === 'undefined') return;
    const v = '?v=' + (globalThis.EW?.VERSION ?? '0'), m = guardianModel(id), body = { root: new THREE.Group(), kind: m ? 'model' : 'spirit', ready: false };
    this.bodies.set(id, body); body.root.visible = false; this.g.scene.add(body.root);
    const fail = (e) => { console.warn('Beast form art fallback: ' + id, e); };
    if (m) farModel(this.loadModel('assets/runtime/models/' + m.file + v),m.file).then((data) => {
      refineSkin(data.scene,m.file);
      if (rig4 && m.file === MODELS.shenting.file) softenBeastSkin(data.scene,'kui');
      const model = data.scene; model.updateMatrixWorld(true); model.rotation.y = m.yaw;
      if (!m.asIs) {
        const box = new THREE.Box3().setFromObject(model, true), size = box.getSize(new THREE.Vector3()), s = m.height / Math.max(.01, size.y);
        model.scale.multiplyScalar(s); model.position.y -= box.min.y * s;
      }
      model.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; for (const x of [o.material].flat()) if (x.map && x.emissive && !/Emissive/.test(x.name)) { x.emissive.set(0xffffff); x.emissiveMap = x.map; x.emissiveIntensity = m.glow ?? .42; } });
      carveBeast(model, {weiyan:'bifang',baizhi:'jiuwei',shipo:'xuangui',hailan:'wenyao',shenting:'kui',yueli:'zhulong'}[id]);
      finishCast(model,m.file);
      body.root.add(model); body.mixer = new THREE.AnimationMixer(model);
      const fixKnees=id==='shipo' && this.candidate;
      body.actions = Object.fromEntries(Object.entries(m.clips).map(([k, name]) => {
        const c = data.animations.find((a) => a.name === name);
        return [k, c && body.mixer.clipAction(fixKnees?turtleMotion(model,c):c)];
      }));
      if (this.candidate) {
        body.model=model;
        body.clips=new Map(Object.values(body.actions).filter(Boolean).map(a=>[a.getClip().name,a.getClip()]));
      }
      body.pace = m.pace; body.ready = true;
    }).catch(fail);
    else this.loadArt('assets/runtime/pic/ui/ult-gallery/spirit_' + id + '.webp' + v).then((map) => {
      map.colorSpace = THREE.SRGBColorSpace;
      const color = new THREE.Color(this.g.party.pool.get(id)?.color ?? 0xffffff);
      body.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, tint: { value: color }, k: { value: 0 }, time: { value: 0 } }, vertexShader: SPIRIT_VERTEX, fragmentShader: SPIRIT_FRAGMENT,
        transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6 * 414 / 623), body.mat); plane.renderOrder = 9; body.root.add(plane); body.ready = true;
    }).catch(fail);
  }

  start(h) {
    this.stop(); this.warm(h.id);
    this.hero = h; this.left = this.cfg.sec; this.age = 0; this.bank = this.g.evaluating ? 0 : this.g.meter; this.combo = 0; this.busy = 0; this.act = null;
    const tap = h.def.skills.find((s) => s.slot === 'tap'); if (tap) h.cds[tap.id] = 0;
    this.spin = null; this.jobs.length = 0;
    this.g.hud?.toast(t(`hud.beastForm.${h.id}`));
  }
  stop() {
    const h = this.hero; if (!h) return;
    const body = this.bodies.get(h.id); if (body) { body.root.visible = false; body.mixer?.stopAllAction(); if(this.candidate){discardPose(body);body.current=body.last=null;} body.now = null; }
    this.hero = null; this.jobs.length = 0;
    if (!this.g.evaluating) this.g.meter = Math.min(100, this.bank);
    h.mesh.visible = h === this.g.party.active;
  }
  end() {
    const h = this.hero; this.stop(); if (!h) return;
    const ink = this.g.fx?.ink, pal = inkPal(h.id);
    if (ink && !this.g.reduceMotion) { ink.star(pal, h.x, 1.4, h.z, 2.2); ink.ring(pal, h.x, h.z, 3); ink.motes(pal, h.x, h.z, 2.4, 14, { rise: 2 }); }
  }

  mouth() { const h = this.hero, m = guardianModel(h.id)?.mouth ?? [2.5, .6]; return { x: h.x + h.face.x * m[1], y: m[0], z: h.z + h.face.z * m[1] }; }
  strike(f, dmg, dir, heavy, o = {}) {
    const p = this.g.party, dealt = p.dealDamage(f, dmg, { skill: true, ult: true, beast: true, dir, knock: heavy ? 5 : 2, heavy, ...o });
    if (dealt > 0) this.g.fx?.ink?.hit?.(this.hero.id, f, dir, heavy);
  }

  // ---------- 普攻：依角色定位 ----------
  attack() {
    const p = this.g.party, h = this.hero, a = this.kit.attack, heavy = ++this.combo % 3 === 0;
    const foe = p.nearest(h, a.len ?? a.range ?? a.r + 2); if (foe) h.face = normalize(foe.x - h.x, foe.z - h.z);
    if (!Math.hypot(h.face.x, h.face.z)) h.face = { x: 0, z: 1 };
    p.atkLock = heavy ? a.heavySec : a.sec; this.pose(heavy ? 'heavy' : 'wave', p.atkLock);
    this[a.kind](a, heavy, foe);
    this.g.shake(heavy ? .4 : .16); this.g.audio?.play('sfx_hero_atk_heavy', { vol: heavy ? .95 : .6, pitch: heavy ? -2 : 3 });
  }
  /** 貫穿光波：一條或數條扇形，同一次攻擊每個敵人只中一下。bind 會定住敵人。 */
  wave(a, heavy) {
    const h = this.hero, ink = this.ink, m = this.mouth(), yaw = Math.atan2(h.face.x, h.face.z), n = a.count ?? 1, width = heavy ? a.heavyWidth : a.width, seen = new Set();
    for (let i = 0; i < n; i++) {
      const t = yaw + (n > 1 ? (i / (n - 1) - .5) * a.arc * Math.PI / 180 : 0), dir = { x: Math.sin(t), z: Math.cos(t) };
      for (const f of [...this.g.foes]) if (!f.dead && !seen.has(f) && hitShape({ shape: 'rect', len: a.len, w: width }, h, dir, f, f.radius)) {
        seen.add(f); this.strike(f, heavy ? a.heavyDmg : a.dmg, dir, heavy, a.knock ? { knock: a.knock } : {}); if (a.bind && !f.dead) f.bindLight?.(a.bind, a.bindGap);
      }
      if (ink) ink.lightWave(this.pal, m, dir, a.len, heavy, n > 1 ? .62 : 1); else this.g.fx?.disc(h.x + dir.x * a.len / 2, h.z + dir.z * a.len / 2, width, h.color, .2);
    }
  }
  /** 連鎖雷：由最近的敵人一路跳到下一個，傷害遞減並短暫暈眩。 */
  chain(a, heavy, first) {
    const m = this.mouth(), ink = this.ink, seen = new Set(); let from = { x: m.x, y: m.y, z: m.z }, f = first, dmg = a.dmg;
    if (!f) { ink?.bolt('volt', [m.x, m.y, m.z], [m.x + this.hero.face.x * 6, .3, m.z + this.hero.face.z * 6], { w: 1, thick: .06, life: .26 }); return; }
    for (let i = 0; f && i < (heavy ? a.heavyJumps : a.jumps); i++) {
      seen.add(f); const to = { x: f.x, y: 1, z: f.z };
      ink?.bolt('volt', [from.x, from.y, from.z], [to.x, to.y, to.z], { w: 1.1, thick: .08, at: i * .03, life: .34, n: 9 }); ink?.star('volt', to.x, 1, to.z, .9, { at: i * .03 });
      this.strike(f, dmg, normalize(to.x - from.x, to.z - from.z), heavy && !i, { stun: a.stun }); dmg *= a.decay; from = to; f = null; let best = a.hop;
      for (const o of this.g.foes) { const d = Math.hypot(o.x - to.x, o.z - to.z); if (!o.dead && !seen.has(o) && d < best) { best = d; f = o; } }
    }
  }
  /** 狐火追蹤：飛向最近的數名敵人，命中時替全隊補血。 */
  foxfire(a, heavy) {
    const h = this.hero, m = this.mouth(), ink = this.ink, n = heavy ? a.heavyOrbs : a.orbs;
    const list = this.g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= a.range).sort((x, y) => Math.hypot(x.x - h.x, x.z - h.z) - Math.hypot(y.x - h.x, y.z - h.z));
    if (heavy) ink?.tails(h.x, h.z, 9, 3.4, { life: .6 });
    for (let i = 0; i < Math.min(n, list.length); i++) {
      const f = list[i], at = i * .04;
      ink?.wisp(this.pal, m, f, .2, at);
      this.later(at + .2, () => { if (f.dead) return; this.strike(f, heavy ? a.heavyDmg : a.dmg, normalize(f.x - h.x, f.z - h.z), heavy); this.mend(a.healPct); });
    }
    if (!list.length) ink?.wisp(this.pal, m, { x: h.x + h.face.x * 7, z: h.z + h.face.z * 7 }, .3, 0);
  }
  /** 震地：以自己為中心的近身範圍。 */
  quake(a, heavy) {
    const h = this.hero, r = heavy ? a.heavyR : a.r;
    this.area(r, heavy ? a.heavyDmg : a.dmg, heavy, { stun: a.stun }); if (this.ink) this.ink.quake(h.x, h.z, r, heavy); else this.g.fx?.ring(h.x, h.z, r, h.color);
  }

  // ---------- 技能：依角色定位 ----------
  skill() {
    const p = this.g.party, h = this.hero, s = this.kit.skill, tap = h.def.skills.find((x) => x.slot === 'tap');
    if ((h.cds[tap?.id] ?? 0) > 0 || this.busy > 0) return false;
    if (tap) h.cds[tap.id] = s.cd;
    this.busy = p.atkLock = s.sec; p.iframe = Math.max(p.iframe, s.sec); this.pose('sweep', s.sec);
    this[s.kind](s, h);
    if (!this.ink) this.g.fx?.ring(h.x, h.z, Math.min(6, s.r ?? 6), h.color);
    this.g.shake(.5); this.g.audio?.play('sfx_hero_atk_heavy', { vol: 1, pitch: -5 });
    return true;
  }
  /** 畢方：光束轉一整圈，掃到誰就打到誰。 */
  sweep(s, h) {
    const from = Math.atan2(h.face.x, h.face.z) - .5;
    for (const f of this.inside(s.r)) this.later(((Math.atan2(f.x - h.x, f.z - h.z) - from) % TAU + TAU) % TAU / TAU * s.sec, () => { if (!f.dead) this.strike(f, s.dmg, normalize(f.x - h.x, f.z - h.z), true); });
    this.spin = { from, t: 0, sec: s.sec, r: s.r }; this.ink?.sweepStart(this.pal, h.x, h.z, s.sec);
  }
  /** 夔：一足踏地，數輪落雷打遍全場並暈眩。 */
  storm(s, h) {
    this.ink?.stomp(h.x, h.z, s.sec);
    for (let k = 0; k < s.rounds; k++) this.later(.12 + k * (s.sec - .15) / s.rounds, () => {
      const list = this.inside(s.r); this.ink?.stormRound(h.x, h.z, list, k);
      for (const f of list) this.strike(f, s.dmg, normalize(f.x - h.x, f.z - h.z), k === s.rounds - 1, { stun: s.stun });
    });
  }
  /** 九尾：全隊回血、解除負面狀態並壓低失控度，狐火逼退身邊的敵人。 */
  sanctuary(s, h) {
    this.ink?.sanctuary(h.x, h.z, s.r);
    this.mend(s.healPct, true); for (const o of this.g.party.heroes) o.dot = null; this.g.overdrive?.purify(s.purify);
    this.later(.2, () => this.area(s.r, s.dmg, false, { knock: 8 }));
  }
  /** 燭龍：閉眼成夜，全場敵人停頓後變慢；睜眼時護盾罩住全隊。 */
  night(s, h) {
    this.ink?.nightfall(h.x, h.z, s.sec);
    for (const f of this.inside(s.r)) { this.strike(f, s.dmg, normalize(f.x - h.x, f.z - h.z), false, { stun: s.stun }); f.wet = Math.max(f.wet ?? 0, s.slowSec); f.wetSlow = s.slow; }
    this.later(s.sec * .7, () => this.guard(s));
  }
  /** 文鰩：寬幅海嘯往前推，把整排敵人沖走。 */
  tsunami(s, h) {
    const dir = { ...h.face }; this.ink?.tide(h.x, h.z, dir, s.len, s.width);
    for (const f of [...this.g.foes]) if (!f.dead && hitShape({ shape: 'rect', len: s.len, w: s.width }, h, dir, f, f.radius)) {
      const d = Math.max(0, (f.x - h.x) * dir.x + (f.z - h.z) * dir.z); this.later(d / s.len * s.sec, () => { if (!f.dead) this.strike(f, s.dmg, dir, true, { knock: s.knock }); });
    }
  }
  /** 旋龜：厚護盾加大範圍震暈。 */
  bulwark(s, h) { this.guard(s); this.ink?.quake(h.x, h.z, s.r, true); this.area(s.r, s.dmg, true, { stun: s.stun }); }

  // ---------- 共用 ----------
  get kit() { return this.cfg.kits[this.hero.id]; }
  get pal() { return inkPal(this.hero.id); }
  get ink() { return this.g.reduceMotion ? null : this.g.fx?.ink ?? null; }
  later(at, run) { this.jobs.push({ at: this.age + at, run }); }
  inside(r) { const h = this.hero; return this.g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= r + f.radius); }
  area(r, dmg, heavy, o) { const h = this.hero; for (const f of this.inside(r)) this.strike(f, dmg, normalize(f.x - h.x, f.z - h.z), heavy, o); }
  mend(pct, show = false) { const p = this.g.party; for (const o of p.heroes) if (o.alive) { p.heal(o, o.maxHp * pct); if (show && o === this.hero) this.ink?.mended(o); } }
  guard(s) { const h = this.hero; this.g.party.barrier = { hp: h.maxHp * s.absorb * (this.g.bless?.healMul() ?? 1), sec: s.shieldSec }; this.g.fx?.ring(h.x, h.z, 2, h.color, .5); }

  pose(name, sec) { this.act = { name, sec, t: sec }; const b = this.bodies.get(this.hero.id); if (b) b.now = null; }
  animate(body, dt) {
    const h = this.hero, moving = Math.hypot(h.vx ?? 0, h.vz ?? 0) > .3;
    if (this.act && (this.act.t -= dt) <= 0) this.act = null;
    const want = this.act?.name ?? (moving ? 'run' : 'idle');
    if (body.now !== want && body.actions[want]) {
      const next = body.actions[want];
      if(this.candidate)startPose(body,next,.08);
      else next.reset().setEffectiveWeight(1).fadeIn(.08).play();
      next.timeScale = this.act ? next.getClip().duration / Math.max(.2, this.act.sec) : 1;
      if (!this.candidate && body.last && body.last !== next) body.last.fadeOut(.08);
      body.last = next; body.now = want;
    }
    if (body.pace && body.now === 'run') body.last.timeScale = Math.min(body.pace.max, Math.max(.8, Math.hypot(h.vx, h.vz) / body.pace.speed));
    if(this.candidate)advancePose(body,dt);
    body.mixer.update(dt);
  }

  update(dt) {
    const g = this.g, h = this.hero, a = g.party.active;
    if (!h) { if (g.meter >= 50) this.warm(a.id); return; }
    if (h !== a || !h.alive) { this.stop(); return; }
    this.age += dt; this.left -= dt; this.busy -= dt;
    if (!g.evaluating) g.meter = Math.max(0, this.left / this.cfg.sec * 100);
    if (this.spin) {
      const s = this.spin, angle = (t) => s.from + Math.min(1, t / s.sec) * TAU, before = angle(s.t), now = angle(s.t += dt);
      h.face = { x: Math.sin(now), z: Math.cos(now) }; this.ink?.sweepRays(this.pal, h.x, this.mouth().y, h.z, before, now, s.r);
      if (s.t >= s.sec) this.spin = null;
    }
    for (const j of this.jobs.filter((x) => x.at <= this.age)) { this.jobs.splice(this.jobs.indexOf(j), 1); j.run(); if (this.hero !== h) return; }
    const body = this.bodies.get(h.id), swap = body?.ready && body.kind === 'model';
    h.mesh.visible = !swap;
    if (body?.ready) {
      const grow = Math.min(1, this.age / .28), fade = Math.min(1, this.left / .4);
      body.root.visible = true;
      if (swap) { body.root.position.set(h.x, 0, h.z); body.root.rotation.y = Math.atan2(h.face.x, h.face.z); body.root.scale.setScalar(.4 + .6 * grow * (2 - grow)); this.animate(body, dt); }
      else {
        body.root.position.set(h.x, 3.5 + Math.sin(this.age * 2.4) * .08, h.z - .6); body.root.quaternion.copy(g.camera.quaternion);
        body.root.scale.setScalar(this.act ? 1.06 : 1); body.mat.uniforms.k.value = grow * fade; body.mat.uniforms.time.value = this.age;
      }
    }
    const ink = this.ink;
    if (ink && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = .22; ink.motes(inkPal(h.id), h.x, h.z, 1.6, 3, { rise: 2.2 }); }
    if (this.left <= 0) this.end();
  }
}
