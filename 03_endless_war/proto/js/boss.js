// 巨獸首領（朱厭灰模）與喚醒後的召喚技。所有攻擊都先有地面預警。
import * as THREE from 'three';
import { BOSS, SUMMON } from './config.js';
import { faceOf, dirOf, hurtHero, hitTarget, inRadius, nearestTarget } from './combat.js';

function std(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }); }

/** 大型猿形灰模：身體、頭、長手臂。ally=true 時是喚醒後的召喚體（帶藍光）。 */
export function buildApe(ally = false) {
  const g = new THREE.Group();
  const mats = [];
  const grey = ally ? 0x8e96a8 : 0x7d7f86;
  const eye = ally ? 0x60c0ff : 0xff3030;
  const add = (geo, mat, x, y, z, name) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (name) m.name = name; g.add(m); mats.push(mat); return m; };
  add(new THREE.BoxGeometry(2.0, 2.3, 2.6), std(grey, ally ? { emissive: 0x2050ff, emissiveIntensity: 0.25 } : {}), 0, 2.0, 0, 'torso');
  add(new THREE.SphereGeometry(0.85, 16, 12), std(grey), 0.7, 3.5, 0, 'head');
  add(new THREE.BoxGeometry(0.3, 0.16, 0.3), std(0x222222, { emissive: eye, emissiveIntensity: 1.5 }), 1.45, 3.65, 0.32);
  add(new THREE.BoxGeometry(0.3, 0.16, 0.3), std(0x222222, { emissive: eye, emissiveIntensity: 1.5 }), 1.45, 3.65, -0.32);
  const armL = add(new THREE.BoxGeometry(0.6, 2.8, 0.6), std(grey), 0.5, 1.6, 1.6, 'armL');
  const armR = add(new THREE.BoxGeometry(0.6, 2.8, 0.6), std(grey), 0.5, 1.6, -1.6, 'armR');
  armL.geometry.translate(0, -1.0, 0); armR.geometry.translate(0, -1.0, 0);
  armL.position.y = 2.9; armR.position.y = 2.9;
  add(new THREE.BoxGeometry(0.7, 0.9, 0.7), std(grey), -0.3, 0.45, 0.7);
  add(new THREE.BoxGeometry(0.7, 0.9, 0.7), std(grey), -0.3, 0.45, -0.7);
  // 背上的紋樣環：之後換成青銅器紋樣的位置
  add(new THREE.TorusGeometry(0.8, 0.09, 8, 24), std(0x9a8a5a, { emissive: ally ? 0x3070ff : 0x803020, emissiveIntensity: 0.6 }), -1.05, 2.6, 0, 'sigil').rotation.y = Math.PI / 2;
  for (const m of mats) { m.userData.baseEmissive = m.emissive.getHex(); m.userData.baseIntensity = m.emissiveIntensity; }
  return { g, mats };
}

export class Boss {
  constructor(game) {
    this.game = game;
    const { g, mats } = buildApe(false);
    this.mesh = g; this.mats = mats;
    this.pos = g.position;
    this.vel = new THREE.Vector3();
    this.radius = BOSS.radius; this.height = 4;
    this.isBoss = true; this.type = 'boss';
    game.scene.add(g);
    this.tele = [];
    this.reset();
  }

  reset() {
    for (const t of this.tele) t.tg.remove();
    this.tele = [];
    this.hp = BOSS.hp; this.max = BOSS.hp; this.alive = true;
    this.state = 'dormant'; this.t = 0; this.cd = 1.2; this.face = Math.PI;
    this.flashT = 0; this.stunT = 0; this.summoned = 0; this.attack = null; this.spawnT = 0;
    this.pos.set(66, 0, 0); this.vel.set(0, 0, 0);
    this.mesh.visible = true; this.mesh.rotation.set(0, this.face, 0); this.mesh.scale.set(1, 1, 1);
    this.mesh.position.y = 0;
    if (this.human) { this.game.scene.remove(this.human); this.human = null; }
  }

  hittable() { return this.alive && this.state !== 'dormant' && this.state !== 'intro'; }

  activate() { if (this.state === 'dormant') { this.state = 'intro'; this.t = 1.6; } }

  hurt(dmg, o) {
    if (!this.hittable()) return 0;
    if (this.state === 'stagger') dmg *= BOSS.staggerMult;
    this.hp -= dmg;
    this.flashT = 0.08;
    this.vel.x += o.kx * o.knock * BOSS.knockScale; this.vel.z += o.kz * o.knock * BOSS.knockScale;
    if (o.stun && o.stun >= 0.9 && this.state !== 'stagger') this._stagger(o.stun, false);
    const ratio = this.hp / this.max;
    const g = this.game;
    while (this.summoned < BOSS.summonAt.length && ratio <= BOSS.summonAt[this.summoned]) {
      this.summoned++;
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * Math.PI * 2;
        g.enemies.spawn('grunt', Math.max(47, Math.min(73, this.pos.x + Math.cos(a) * 4)), Math.max(-9, Math.min(9, this.pos.z + Math.sin(a) * 4)));
      }
      g.hud.toast('朱厭召來異化兵', 1.2);
    }
    if (this.hp <= 0) this._down();
    return dmg;
  }

  _stagger(time, crash) {
    this._clearTele();
    this.attack = null;
    this.state = 'stagger'; this.t = time;
    if (crash) {
      this.game.hud.toast('撞上石柱！破綻（傷害 ×1.5）', 1.4);
      this.game.fx.shake(0.6);
      this.game.fx.burst(this.pos.x, 2, this.pos.z, 0xc8c8c8, 20, 8);
    }
  }

  _clearTele() { for (const t of this.tele) t.tg.remove(); this.tele = []; }

  _down() {
    this.hp = 0; this.alive = false;
    this._clearTele();
    this.attack = null;
    this.state = 'down'; this.t = 0;
    const g = this.game;
    g.fx.shake(0.9); g.fx.flash('#ffffff', 0.5);
    g.hitstop = Math.max(g.hitstop, 0.2);
    g.fx.burst(this.pos.x, 2.5, this.pos.z, 0xd8d8d8, 30, 9);
    g.onBossDefeated();
  }

  /** 喚醒：巨獸縮回人形（喚回人性），再化成光球飛進隊伍 */
  awaken() {
    if (this.state !== 'down') return false;
    this.state = 'awaken'; this.t = 0;
    return true;
  }

  update(dt) {
    const g = this.game, hero = g.party.active;
    if (this.flashT > 0) this.flashT -= dt;
    for (const m of this.mats) {
      if (this.flashT > 0) { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.7; }
      else { m.emissive.setHex(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseIntensity; }
    }
    if (this.state === 'dormant') { this.mesh.rotation.y = this.face; return; }
    if (this.state === 'down') { this._downAnim(dt); return; }
    if (this.state === 'awaken') { this._awakenAnim(dt); return; }
    if (this.state === 'gone') return;

    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.vel.multiplyScalar(Math.exp(-6 * dt));
    if (this.state !== 'charge') g.world.resolveCircle(this.pos, this.radius);
    for (const t of this.tele) if (t.follow) t.tg.move(this.pos.x, this.pos.z, this.face);

    if (this.state === 'intro') {
      this.t -= dt;
      const k = 1 - this.t / 1.6;
      this.mesh.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.12);
      if (this.t <= 0) { this.state = 'chase'; this.mesh.scale.setScalar(1); }
      this._animArms(dt, 0);
      this.mesh.rotation.y = this.face;
      return;
    }
    if (g.frozenEnemies || g.frozen || !hero || !hero.alive) { this.mesh.rotation.y = this.face; return; }
    if (this.stunT > 0) this.stunT -= dt;

    const dx = hero.pos.x - this.pos.x, dz = hero.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    const p2 = this.hp / this.max <= BOSS.phase2;
    const speedMul = p2 ? 0.8 : 1;

    if (this.state === 'chase') {
      this.face = lerpAngle(this.face, faceOf(dx, dz), Math.min(1, dt * 4));
      if (d > this.radius + 1.5) { const f = dirOf(this.face); this.pos.x += f.x * BOSS.speed * dt; this.pos.z += f.z * BOSS.speed * dt; }
      this.cd -= dt;
      if (this.cd <= 0) this._chooseAttack(d, dx, dz, p2, speedMul);
      this._animArms(dt, Math.sin(g.time * 5) * 0.2);
    } else if (this.state === 'tele') {
      this._teleUpdate(dt, hero);
    } else if (this.state === 'charge') {
      this._chargeUpdate(dt, hero);
    } else if (this.state === 'recover' || this.state === 'stagger') {
      this.t -= dt;
      if (this.state === 'stagger') this.mesh.rotation.z = Math.sin(g.time * 30) * 0.05;
      if (this.t <= 0) { this.state = 'chase'; this.mesh.rotation.z = 0; this.cd = rand(BOSS.attackGap[0], BOSS.attackGap[1]) * speedMul; }
    }
    this.mesh.rotation.y = this.face;
  }

  _animArms(dt, swingL, swingR = -swingL) {
    const L = this.mesh.getObjectByName('armL'), R = this.mesh.getObjectByName('armR');
    L.rotation.z += (swingL - L.rotation.z) * Math.min(1, dt * 8);
    R.rotation.z += (swingR - R.rotation.z) * Math.min(1, dt * 8);
  }

  _chooseAttack(d, dx, dz, p2, mul) {
    const g = this.game, hero = g.party.active;
    this.face = faceOf(dx, dz);
    let kind;
    if (p2 && Math.random() < 0.4) kind = 'triple';
    else if (d < 5.5) kind = Math.random() < 0.55 ? 'sweep' : 'slam';
    else kind = Math.random() < 0.5 ? 'charge' : 'slam';
    const cfg = BOSS[kind];
    const windup = cfg.windup * mul;
    this.state = 'tele';
    this.attack = { kind, t: windup, max: windup, cfg, done: 0 };
    if (kind === 'slam') {
      this.tele.push({ tg: g.fx.telegraph('circle', { x: hero.pos.x, z: hero.pos.z, radius: cfg.radius }), x: hero.pos.x, z: hero.pos.z, start: 0, len: windup });
    } else if (kind === 'sweep') {
      this.tele.push({ tg: g.fx.telegraph('cone', { x: this.pos.x, z: this.pos.z, radius: cfg.radius, arc: cfg.arc, angle: this.face }), follow: true, start: 0, len: windup });
    } else if (kind === 'charge') {
      this.tele.push({ tg: g.fx.telegraph('rect', { x: this.pos.x, z: this.pos.z, width: cfg.width, length: cfg.length, angle: this.face }), start: 0, len: windup });
    } else {
      // 三連砸：預判玩家移動方向依序落下
      const v = g.party.active.vel;
      const mv = g.moveVector();
      for (let i = 0; i < 3; i++) {
        const lead = i * 1.6;
        const x = hero.pos.x + (mv.x * 2 + v.x * 0.1) * lead, z = hero.pos.z + (mv.z * 2 + v.z * 0.1) * lead;
        const start = i * cfg.gap;
        this.tele.push({ tg: g.fx.telegraph('circle', { x, z, radius: cfg.radius }), x, z, start, len: windup });
      }
      this.attack.t = windup + cfg.gap * 2;
      this.attack.max = this.attack.t;
    }
    g.hud.toast({ slam: '重砸', sweep: '橫掃', charge: '衝撞', triple: '三連砸' }[kind], 0.7, 'warn');
  }

  _teleUpdate(dt, hero) {
    const g = this.game, a = this.attack;
    a.t -= dt;
    const elapsed = a.max - a.t;
    const lift = Math.min(1, elapsed / (a.cfg.windup || 1));
    const lv = a.kind === 'sweep' ? -1.2 * lift : 2.2 * lift;
    this._animArms(dt, lv, lv);
    for (let i = this.tele.length - 1; i >= 0; i--) {
      const t = this.tele[i];
      const k = (elapsed - t.start) / t.len;
      t.tg.set(k);
      if (k >= 1 && a.kind !== 'charge') {
        this._resolve(a, t, hero);
        t.tg.remove();
        this.tele.splice(i, 1);
      }
    }
    if (a.kind === 'charge' && a.t <= 0) {
      this._clearTele();
      const f = dirOf(this.face);
      this.state = 'charge';
      a.dir = f; a.left = a.cfg.length; a.hit = false;
      return;
    }
    if (this.tele.length === 0 && a.kind !== 'charge') { this.state = 'recover'; this.t = 0.75; this.attack = null; }
  }

  _resolve(a, t, hero) {
    const g = this.game, c = a.cfg;
    if (a.kind === 'slam' || a.kind === 'triple') {
      g.fx.ring(t.x, t.z, 0.5, c.radius + 0.4, 0xffffff, 0.3);
      g.fx.burst(t.x, 0.3, t.z, 0xb8b8b8, 12, 6);
      g.fx.shake(0.4);
      if (Math.hypot(hero.pos.x - t.x, hero.pos.z - t.z) < c.radius + hero.radius * 0.5) hurtHero(g, c.dmg, { fromX: t.x, fromZ: t.z, knock: c.knock, shake: 0.5 });
    } else if (a.kind === 'sweep') {
      g.fx.arc(this.pos.x, this.pos.z, this.face, c.radius, c.arc, 0xffffff, 0.2);
      g.fx.shake(0.35);
      const dx = hero.pos.x - this.pos.x, dz = hero.pos.z - this.pos.z, d = Math.hypot(dx, dz);
      const f = dirOf(this.face);
      if (d < c.radius + hero.radius && (dx * f.x + dz * f.z) / (d || 1) >= Math.cos((c.arc * Math.PI) / 360)) hurtHero(g, c.dmg, { fromX: this.pos.x, fromZ: this.pos.z, knock: c.knock, shake: 0.45 });
    }
  }

  _chargeUpdate(dt, hero) {
    const g = this.game, a = this.attack, c = a.cfg;
    const step = Math.min(c.speed * dt, a.left);
    this.pos.x += a.dir.x * step; this.pos.z += a.dir.z * step;
    a.left -= step;
    if (Math.random() < 0.6) g.fx.burst(this.pos.x, 0.3, this.pos.z, 0x9a9a9a, 2, 3);
    if (!a.hit && Math.hypot(hero.pos.x - this.pos.x, hero.pos.z - this.pos.z) < this.radius + hero.radius) {
      a.hit = true;
      hurtHero(g, c.dmg, { fromX: this.pos.x - a.dir.z * 2, fromZ: this.pos.z + a.dir.x * 2, knock: c.knock, shake: 0.6 });
    }
    const hits = [];
    g.world.resolveCircle(this.pos, this.radius, hits);
    if (hits.some((h) => h.tag === 'pillar')) { this._stagger(c.stagger, true); return; }
    if (hits.length) { this.state = 'recover'; this.t = 0.9; this.attack = null; g.fx.shake(0.35); return; }
    if (a.left <= 0) { this.state = 'recover'; this.t = 0.8; this.attack = null; }
  }

  _downAnim(dt) {
    this.t += dt;
    const k = Math.min(1, this.t / 0.9);
    this.mesh.rotation.z = -k * 0.5;
    this.mesh.position.y = -k * 0.6;
    const sig = this.mesh.getObjectByName('sigil');
    sig.rotation.x += dt * 3;
  }

  _awakenAnim(dt) {
    const g = this.game;
    this.t += dt;
    if (this.t < 1.0) {
      const s = 1 - this.t * 0.75;
      this.mesh.scale.setScalar(Math.max(0.25, s));
      if (Math.random() < 0.5) g.fx.burst(this.pos.x, 2, this.pos.z, 0x80c8ff, 2, 3);
    } else if (!this.human) {
      // 喚回人性：巨獸變回一個人形灰模
      this.mesh.visible = false;
      const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.0, 6, 12), new THREE.MeshStandardMaterial({ color: 0xc9ccd2, emissive: 0x4090ff, emissiveIntensity: 0.4 }));
      h.position.set(this.pos.x, 0.86, this.pos.z);
      g.scene.add(h);
      this.human = h;
      g.fx.flash('#bfe0ff', 0.45);
      g.fx.ring(this.pos.x, this.pos.z, 0.5, 5, 0x80c8ff, 0.6);
      g.hud.toast('朱厭喚回了人性', 1.4);
    } else if (this.t < 2.4) {
      const k = (this.t - 1.0) / 1.4;
      this.human.material.opacity = 1;
      this.human.position.y = 0.86 + k * 0.6;
      this.human.material.emissiveIntensity = 0.4 + k * 2;
    } else {
      g.scene.remove(this.human); this.human = null;
      const hero = g.party.active;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
      const sx = this.pos.x, sz = this.pos.z;
      orb.position.set(sx, 1.8, sz);
      g.fx.temp(orb, 0.6, (k) => { const p = 1 - k; orb.position.set(sx + (hero.pos.x - sx) * p, 1.8 + Math.sin(p * Math.PI) * 2, sz + (hero.pos.z - sz) * p); });
      this.state = 'gone';
      g.onAwakened();
    }
  }
}

/** 召喚體：喚醒後的朱厭，連續三次重砸最近的敵人 */
export class Summon {
  constructor(game, x, z) {
    this.game = game;
    const { g } = buildApe(true);
    this.mesh = g; g.scale.setScalar(0.85);
    g.position.set(x, 0, z);
    game.scene.add(g);
    this.pos = g.position;
    this.t = SUMMON.time; this.slams = 0; this.state = 'appear'; this.st = 0.4; this.tg = null; this.done = false;
    game.fx.ring(x, z, 0.5, 4, 0x60c0ff, 0.5);
    game.fx.flash('#a8d8ff', 0.3);
  }

  update(dt) {
    const g = this.game;
    this.t -= dt; this.st -= dt;
    if (this.state === 'appear') {
      this.mesh.position.y = Math.max(0, this.st * 6);
      if (this.st <= 0) { this.state = 'seek'; this.mesh.position.y = 0; }
    } else if (this.state === 'seek') {
      const t = nearestTarget(g, this.pos.x, this.pos.z, 18);
      if (!t || this.slams >= SUMMON.slams || this.t <= 0) { this._leave(); return; }
      const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      const stop = Math.max(0, d - 1.6);
      this.from = { x: this.pos.x, z: this.pos.z };
      this.to = { x: this.pos.x + (dx / d) * stop, z: this.pos.z + (dz / d) * stop };
      this.target = { x: t.pos.x, z: t.pos.z };
      this.mesh.rotation.y = faceOf(dx, dz);
      this.state = 'leap'; this.st = 0.35;
    } else if (this.state === 'leap') {
      const k = 1 - Math.max(0, this.st) / 0.35;
      this.pos.x = this.from.x + (this.to.x - this.from.x) * k;
      this.pos.z = this.from.z + (this.to.z - this.from.z) * k;
      this.mesh.position.y = Math.sin(k * Math.PI) * 2.5;
      if (this.st <= 0) {
        this.mesh.position.y = 0;
        this.tg = g.fx.telegraph('circle', { x: this.target.x, z: this.target.z, radius: SUMMON.radius, color: 0x50b0ff });
        this.state = 'wind'; this.st = SUMMON.windup;
      }
    } else if (this.state === 'wind') {
      this.tg.set(1 - this.st / SUMMON.windup);
      if (this.st <= 0) {
        this.tg.remove(); this.tg = null;
        g.fx.ring(this.target.x, this.target.z, 0.5, SUMMON.radius + 0.6, 0x9fd8ff, 0.35);
        g.fx.burst(this.target.x, 0.4, this.target.z, 0x9fd8ff, 16, 7);
        g.fx.shake(0.55);
        for (const t of inRadius(g, this.target.x, this.target.z, SUMMON.radius)) hitTarget(g, t, SUMMON.dmg, { fromX: this.target.x, fromZ: this.target.z, knock: 11, stop: 0.08, stun: 0.6, color: 0x9fd8ff, particles: 8, numCls: 'big' });
        this.slams++;
        this.state = 'seek'; this.st = 0.3;
      }
    } else if (this.state === 'leave') {
      const k = Math.max(0, this.st / 0.5);
      this.mesh.scale.setScalar(0.85 * k);
      if (this.st <= 0) { g.scene.remove(this.mesh); this.done = true; }
    }
  }

  _leave() {
    if (this.tg) { this.tg.remove(); this.tg = null; }
    this.state = 'leave'; this.st = 0.5;
    this.game.fx.ring(this.pos.x, this.pos.z, 3, 0.5, 0x60c0ff, 0.5);
  }

  dispose() { if (this.tg) this.tg.remove(); this.game.scene.remove(this.mesh); this.done = true; }
}

function rand(a, b) { return a + Math.random() * (b - a); }
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
