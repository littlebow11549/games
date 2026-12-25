// 共鳴技變身：大招放完後化為山海守護獸。普攻改為貫穿光波，技能改為環場掃射，共鳴值條倒數剩餘時間。
// 有模型的守護獸直接換身；其餘以守護靈原畫附身，模型到位後在 MODELS 補一行即可。
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { hitShape, normalize } from './shapes.js';
import { inkPal } from './ink-fx.js';
import { t } from '../core/i18n.js';

const TAU = Math.PI * 2;
/** height 為場上高度；mouth 為光波出口高度與前伸距離；yaw 修正模型朝向；clips 對應動作。 */
export const MODELS = Object.freeze({
  weiyan: { file: 'model08.glb', height: 3.9, mouth: [2.3, 1.2], yaw: 0, clips: { idle: 'idle', run: 'run', wave: 'peck', heavy: 'shoot', sweep: 'slash' } },
});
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

export class BeastForm {
  constructor(g, deps = {}) {
    this.g = g; this.hero = null; this.left = 0; this.jobs = []; this.bank = 0; this.combo = 0;
    this.loadModel = deps.loadModel ?? (url => new GLTFLoader().loadAsync(url));
    this.loadArt = deps.loadArt ?? (url => new THREE.TextureLoader().loadAsync(url));
    this.bodies = new Map();
  }
  get cfg() { return this.g.data.resonance.beastForm; }
  get on() { return !!this.hero; }

  /** 共鳴值過半就先載入，避免變身當下才抓檔。 */
  warm(id) {
    if (this.bodies.has(id) || typeof document === 'undefined') return;
    const v = '?v=' + (globalThis.EW?.VERSION ?? '0'), m = MODELS[id], body = { root: new THREE.Group(), kind: m ? 'model' : 'spirit', ready: false };
    this.bodies.set(id, body); body.root.visible = false; this.g.scene.add(body.root);
    const fail = (e) => { console.warn('Beast form art fallback: ' + id, e); };
    if (m) this.loadModel('assets/runtime/models/' + m.file + v).then((data) => {
      const model = data.scene; model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model, true), size = box.getSize(new THREE.Vector3()), s = m.height / Math.max(.01, size.y);
      model.scale.multiplyScalar(s); model.position.y -= box.min.y * s; model.rotation.y = m.yaw;
      model.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; for (const x of [o.material].flat()) if (x.map && x.emissive) { x.emissive.set(0xffffff); x.emissiveMap = x.map; x.emissiveIntensity = .42; } });
      body.root.add(model); body.mixer = new THREE.AnimationMixer(model);
      body.actions = Object.fromEntries(Object.entries(m.clips).map(([k, name]) => { const c = data.animations.find((a) => a.name === name); return [k, c && body.mixer.clipAction(c)]; }));
      body.ready = true;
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
    this.g.hud?.toast(t('hud.beastForm'));
  }
  stop() {
    const h = this.hero; if (!h) return;
    const body = this.bodies.get(h.id); if (body) { body.root.visible = false; body.mixer?.stopAllAction(); body.now = null; }
    this.hero = null; this.jobs.length = 0;
    if (!this.g.evaluating) this.g.meter = Math.min(100, this.bank);
    h.mesh.visible = h === this.g.party.active;
  }
  end() {
    const h = this.hero; this.stop(); if (!h) return;
    const ink = this.g.fx?.ink, pal = inkPal(h.id);
    if (ink && !this.g.reduceMotion) { ink.star(pal, h.x, 1.4, h.z, 2.2); ink.ring(pal, h.x, h.z, 3); ink.motes(pal, h.x, h.z, 2.4, 14, { rise: 2 }); }
  }

  mouth() { const h = this.hero, m = MODELS[h.id]?.mouth ?? [2.5, .6]; return { x: h.x + h.face.x * m[1], y: m[0], z: h.z + h.face.z * m[1] }; }
  strike(f, dmg, dir, heavy) {
    const p = this.g.party, dealt = p.dealDamage(f, dmg, { skill: true, ult: true, beast: true, dir, knock: heavy ? 5 : 2, heavy });
    if (dealt > 0) this.g.fx?.ink?.hit?.(this.hero.id, f, dir, heavy);
  }

  /** 貫穿光波：沿面向一整條，路上的敵人都命中；第三下加粗。 */
  attack() {
    const p = this.g.party, h = this.hero, w = this.cfg.wave, heavy = ++this.combo % 3 === 0;
    const foe = p.nearest(h, w.len); if (foe) h.face = normalize(foe.x - h.x, foe.z - h.z);
    if (!Math.hypot(h.face.x, h.face.z)) h.face = { x: 0, z: 1 };
    p.atkLock = heavy ? w.heavySec : w.sec; this.pose(heavy ? 'heavy' : 'wave', p.atkLock);
    const shape = { shape: 'rect', len: w.len, w: heavy ? w.heavyWidth : w.width }, dir = { ...h.face };
    for (const f of [...this.g.foes]) if (!f.dead && hitShape(shape, h, dir, f, f.radius)) this.strike(f, heavy ? w.heavyDmg : w.dmg, dir, heavy);
    const ink = this.g.fx?.ink, a = this.mouth();
    if (ink && !this.g.reduceMotion) ink.lightWave(inkPal(h.id), a, dir, w.len, heavy);
    else this.g.fx?.disc(h.x + dir.x * w.len / 2, h.z + dir.z * w.len / 2, shape.w, h.color, .2);
    this.g.shake(heavy ? .4 : .16); this.g.audio?.play('sfx_hero_atk_heavy', { vol: heavy ? .95 : .6, pitch: heavy ? -2 : 3 });
  }

  /** 環場掃射：光束轉一整圈，掃到誰就打到誰。 */
  sweep() {
    const p = this.g.party, h = this.hero, s = this.cfg.sweep, tap = h.def.skills.find((x) => x.slot === 'tap');
    if ((h.cds[tap?.id] ?? 0) > 0 || this.busy > 0) return false;
    if (tap) h.cds[tap.id] = s.cd;
    this.busy = s.sec; p.atkLock = s.sec; p.iframe = Math.max(p.iframe, s.sec); this.pose('sweep', s.sec);
    const from = Math.atan2(h.face.x, h.face.z) - .5;
    for (const f of this.g.foes) {
      if (f.dead || Math.hypot(f.x - h.x, f.z - h.z) > s.r + f.radius) continue;
      const turn = ((Math.atan2(f.x - h.x, f.z - h.z) - from) % TAU + TAU) % TAU;
      this.jobs.push({ at: turn / TAU * s.sec, f });
    }
    this.spin = { from, t: 0 };
    const ink = this.g.fx?.ink;
    if (ink && !this.g.reduceMotion) ink.sweepStart(inkPal(h.id), h.x, h.z, s.sec); else this.g.fx?.ring(h.x, h.z, s.r * .6, h.color);
    this.g.shake(.5); this.g.audio?.play('sfx_hero_atk_heavy', { vol: 1, pitch: -5 });
    return true;
  }

  pose(name, sec) { this.act = { name, sec, t: sec }; const b = this.bodies.get(this.hero.id); if (b) b.now = null; }
  animate(body, dt) {
    const h = this.hero, moving = Math.hypot(h.vx ?? 0, h.vz ?? 0) > .3;
    if (this.act && (this.act.t -= dt) <= 0) this.act = null;
    const want = this.act?.name ?? (moving ? 'run' : 'idle');
    if (body.now !== want && body.actions[want]) {
      const next = body.actions[want]; next.reset().setEffectiveWeight(1).fadeIn(.08).play();
      next.timeScale = this.act ? next.getClip().duration / Math.max(.2, this.act.sec) : 1;
      if (body.last && body.last !== next) body.last.fadeOut(.08);
      body.last = next; body.now = want;
    }
    body.mixer.update(dt);
  }

  update(dt) {
    const g = this.g, h = this.hero, a = g.party.active;
    if (!h) { if (g.meter >= 50) this.warm(a.id); return; }
    if (h !== a || !h.alive) { this.stop(); return; }
    this.age += dt; this.left -= dt; this.busy -= dt;
    if (!g.evaluating) g.meter = Math.max(0, this.left / this.cfg.sec * 100);
    if (this.spin) {
      const s = this.cfg.sweep, before = this.spin.t; this.spin.t += dt;
      const angle = (t) => this.spin.from + Math.min(1, t / s.sec) * TAU, now = angle(this.spin.t);
      h.face = { x: Math.sin(now), z: Math.cos(now) };
      if (g.fx?.ink && !g.reduceMotion) g.fx.ink.sweepRays(inkPal(h.id), h.x, this.mouth().y, h.z, angle(before), now, s.r);
      for (const j of this.jobs) if (!j.done && this.spin.t >= j.at) { j.done = true; if (!j.f.dead) this.strike(j.f, s.dmg, normalize(j.f.x - h.x, j.f.z - h.z), true); if (!this.hero) return; }
      if (this.spin.t >= s.sec) { this.spin = null; this.jobs.length = 0; }
    }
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
    const ink = g.fx?.ink;
    if (ink && !g.reduceMotion && (this.puff = (this.puff ?? 0) - dt) <= 0) { this.puff = .22; ink.motes(inkPal(h.id), h.x, h.z, 1.6, 3, { rise: 2.2 }); }
    if (this.left <= 0) this.end();
  }
}
