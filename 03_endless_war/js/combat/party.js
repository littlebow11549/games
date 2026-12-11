// 三人小隊：同一時間只有一人在場，其餘在場下回血。數值全部來自 heroes.json。
// 動作：普攻連段、技能（tap／閃避派生／登場技）、閃避、大招、切換。共鳴值規則來自 resonance.json。
import { placeholderMesh } from '../core/assets.js';
import { HERO_ORDER } from '../core/config.js';
import { hitShape, normalize } from './shapes.js';

const hex = (s) => parseInt(s.replace('#', ''), 16);

export class Party {
  constructor(g) {
    this.g = g;
    const H = g.data.heroes;
    this.common = H.common;
    this.heroes = HERO_ORDER.map((id) => {
      const d = H.heroes.find((h) => h.id === id);
      const mesh = placeholderMesh(d.model, { radius: d.stats.radius, height: d.stats.height, color: hex(d.idColor) });
      mesh.visible = false;
      g.scene.add(mesh);
      return { def: d, id, name: d.nameZh, color: hex(d.idColor), css: d.idColor, hp: d.stats.hp, maxHp: d.stats.hp, alive: true, radius: d.stats.radius, height: d.stats.height, mesh, x: 0, z: 0, vx: 0, vz: 0, face: { x: 0, z: 1 }, cds: {}, combo: 0, comboT: 0 };
    });
    this.idx = 0;
    this.zones = [];
    this.reset();
  }

  get active() { return this.heroes[this.idx]; }

  reset(x = 0, z = 0) {
    for (const h of this.heroes) { h.hp = h.maxHp; h.alive = true; h.cds = {}; h.combo = 0; h.comboT = 0; h.x = x; h.z = z; h.dot = null; h.mesh.visible = false; }
    this.idx = 0; this.active.mesh.visible = true;
    Object.assign(this, { atkLock: 0, dodge: null, dodgeCd: 0, dodgeWin: 0, iframe: 0, switchCd: 0, cast: null, dash: null, tagT: 0, hurtFlash: 0, castLock: 0, skillHits: 0, pdUsed: false, bonusT: 0 });
    for (const z of this.zones) z.mesh.remove(); this.zones = [];
  }

  place(x, z) { for (const h of this.heroes) { h.x = x; h.z = z; } }
  get busy() { return this.castLock > 0; }
  mods() { return this.g.mods; }

  // ---------- 每幀 ----------
  update(dt, input) {
    const g = this.g, h = this.active, C = this.common;
    for (const k in h.cds) h.cds[k] -= dt;
    this.atkLock -= dt; this.dodgeCd -= dt; this.iframe -= dt; this.switchCd -= dt; this.dodgeWin -= dt; this.hurtFlash -= dt; this.castLock -= dt;
    h.comboT -= dt;
    if (h.comboT <= 0) h.combo = 0;
    for (const o of this.heroes) if (o !== h && o.alive && o.hp < o.maxHp * C.bench.regenCap) o.hp = Math.min(o.maxHp * C.bench.regenCap, o.hp + o.maxHp * C.bench.regenPerSec * dt);
    if (h.dot && (h.dot.t -= dt) > 0) { h.dot.acc = (h.dot.acc ?? 0) + dt; if (h.dot.acc >= 1) { h.dot.acc = 0; this.applyHurt(h.dot.dps, null); } } else h.dot = null;
    this.updateZones(dt);

    if (this.cast) { this.cast.t -= dt; if (this.cast.t <= 0) { const c = this.cast; this.cast = null; this.finishUlt(c); } }
    if (this.dash) this.updateDash(dt);

    // 輸入
    const m = input.move;
    const mv = g.camRig.screenToWorld(m.x, m.y);
    const ml = Math.hypot(mv.x, mv.z);
    const locked = this.cast || this.dash;
    if (!locked && !this.dodge) {
      let sp = h.def.stats.speed * this.mods().speedMul * (this.atkLock > 0 ? C.attackMoveScale : 1);
      if (ml > 0.05) {
        const d = { x: mv.x / Math.max(1, ml), z: mv.z / Math.max(1, ml) };
        h.vx = d.x * sp; h.vz = d.z * sp;
        if (this.atkLock <= 0) h.face = normalize(mv.x, mv.z);
      } else { h.vx = 0; h.vz = 0; }
      this.move(h, h.vx * dt, h.vz * dt);
    }
    if (this.dodge) {
      this.dodge.t -= dt;
      this.move(h, this.dodge.dir.x * this.dodge.speed * dt, this.dodge.dir.z * this.dodge.speed * dt);
      if (this.dodge.t <= 0) { this.dodge = null; this.dodgeWin = C.dodgeChainWindow; }
    }

    if (!locked) {
      if (input.pressed('switch')) this.switchNext();
      for (let i = 0; i < 3; i++) if (input.pressed(`switch${i}`)) this.switchTo(i);
    }
    if (!this.cast && !this.dash && this.active.alive) {
      const a = this.active;
      if (input.pressed('ult')) this.tryUlt();
      else if (input.pressed('dodge')) this.tryDodge(mv, ml);
      else if (input.pressed('skill')) this.trySkill();
      else if ((input.held('attack') || input.pressed('attack')) && this.atkLock <= 0 && !this.dodge) this.attack();
    }
    this.syncMesh();
  }

  move(h, dx, dz) {
    const g = this.g;
    if (g.canWalk(h.x + dx, h.z, h.radius * 0.8, h)) h.x += dx;
    if (g.canWalk(h.x, h.z + dz, h.radius * 0.8, h)) h.z += dz;
  }

  syncMesh() {
    const h = this.active, m = h.mesh;
    m.position.set(h.x, 0, h.z);
    m.rotation.y = Math.atan2(h.face.x, h.face.z);
    const flash = this.hurtFlash > 0 || (this.iframe > 0 && Math.floor(this.g.time * 20) % 2 === 0);
    m.userData.body.material.emissive.setHex(this.hurtFlash > 0 ? 0xffffff : 0x000000);
    m.userData.body.material.opacity = flash && this.hurtFlash <= 0 ? 0.55 : 1;
    m.userData.body.material.transparent = true;
  }

  // ---------- 傷害 ----------
  /** 我方傷害：暴擊、祝福倍率、共鳴值與演出。 */
  dealDamage(foe, dmg, o = {}) {
    const g = this.g, C = this.common;
    const crit = Math.random() < C.critChance;
    dmg *= this.mods().dmgMul * (crit ? C.critMul : 1);
    const was = foe.hp;
    foe.hurt(dmg, { ...o, crit });
    const meter = g.data.resonance.meter.gain;
    if (o.tagIn) g.addMeter(meter.tagInHit);
    else if (o.skill) { if (this.skillHits < meter.skillHitsCapPerCast) { this.skillHits++; g.addMeter(meter.skillHit); } }
    else g.addMeter(meter.hit);
    const sys = g.data.presentation.systemic;
    if (crit) { g.pres.impact(sys.crit.impactFrame); g.ono(sys.crit.onomatopoeia, foe, 'crit'); }
    else if (o.heavy) { g.pres.impact(o.impactFrame ?? { intensity: 0.5, invert: false, hitstop: 0.08 }); if (o.onomatopoeia) g.ono(o.onomatopoeia, foe, 'heavy'); }
    else g.addHitstop(o.stop ?? 0.03);
    g.shake(o.heavy ? 0.28 : 0.1);
    return was - foe.hp;
  }

  /** 敵方傷害。回傳是否命中。 */
  hurt(dmg, o = {}) {
    const g = this.g, h = this.active;
    if (!h || !h.alive) return false;
    if (g.dev.god) return false;
    if (this.iframe > 0 || this.tagT > 0) {
      if (this.dodge && o.from && !this.pdUsed) { this.pdUsed = true; g.addMeter(g.data.resonance.meter.gain.perfectDodge); g.slowmo(0.4, 0.5); g.fx.number(h.x, 2.2, h.z, '極限閃避', 'dmg-block'); }
      return false;
    }
    this.applyHurt(dmg * h.def.stats.dmgTakenMul, o);
    if (o.knock && o.dir) { const d = normalize(o.dir.x, o.dir.z); this.move(h, d.x * o.knock * 0.12, d.z * o.knock * 0.12); }
    if (o.dot) h.dot = { dps: o.dot.dps, t: o.dot.sec, acc: 0 };
    return true;
  }

  applyHurt(dmg, o) {
    const g = this.g, h = this.active;
    h.hp -= dmg; this.hurtFlash = 0.1;
    if (o) { this.iframe = Math.max(this.iframe, this.common.hurtIframe); g.addMeter(g.data.resonance.meter.gain.hurt); g.lastHit = o.name ? `${o.from?.name ?? '敵人'}「${o.name}」` : (o.from?.name ?? '敵人'); g.shake(0.35); }
    else g.lastHit = '腐蝕持續傷害';
    g.fx.number(h.x, 2.2, h.z, String(Math.round(dmg)), 'dmg-hurt');
    if (h.hp <= 0) { h.hp = 0; h.alive = false; g.stage?.onHeroDown(h); const nx = this.nextAlive(); if (nx >= 0) this.switchTo(nx, true); else g.stage?.onWipe(); }
  }

  heal(h, amount) { if (h.alive) h.hp = Math.min(h.maxHp, h.hp + amount); }
  nextAlive(from = this.idx) { for (let i = 1; i <= 3; i++) { const k = (from + i) % 3; if (this.heroes[k].alive && k !== this.idx) return k; } return -1; }

  // ---------- 普攻 ----------
  nearest(h, range = 7) { return this.g.nearestFoe(h.x, h.z, range); }

  attack() {
    const g = this.g, h = this.active, A = h.def.attack;
    const hit = A.hits[h.combo % A.hits.length];
    const t = this.nearest(h, 6);
    if (t) h.face = normalize(t.x - h.x, t.z - h.z);
    this.atkLock = hit.t; h.comboT = A.comboReset + hit.t; this.skillHits = 0;
    const o = { knock: hit.knock, stop: hit.stop, stun: hit.stun, heavy: hit.heavy, impactFrame: hit.impactFrame, onomatopoeia: hit.onomatopoeia };
    if (hit.projectile) {
      const p = hit.projectile;
      g.projectiles.spawn({ team: 'hero', x: h.x + h.face.x * 0.6, z: h.z + h.face.z * 0.6, dir: h.face, speed: p.speed, range: p.range, r: p.r, dmg: hit.dmg, knock: hit.knock, homing: p.homing, pierce: p.pierce ?? 0, color: h.color, hero: h });
    } else {
      for (const f of g.foes) {
        if (f.dead) continue;
        if (hitShape(hit.hitbox, h, h.face, f, f.radius)) this.dealDamage(f, hit.dmg, { ...o, dir: h.face });
      }
      const hb = hit.hitbox, r = hb.r ?? hb.len;
      g.fx.disc(h.x + h.face.x * r * 0.5, h.z + h.face.z * r * 0.5, Math.min(1.6, r * 0.55), h.color, 0.12);
    }
    h.combo++;
  }

  // ---------- 閃避 ----------
  tryDodge(mv, ml) {
    const h = this.active, d = this.common.dodgeDefault;
    if (this.dodgeCd > 0) return;
    const dir = ml > 0.1 ? normalize(mv.x, mv.z) : h.face;
    const dist = d.dist * this.mods().dodgeMul;
    this.dodge = { t: d.time, dir, speed: dist / d.time };
    this.iframe = Math.max(this.iframe, d.iframe); this.dodgeCd = d.cd; this.pdUsed = false; this.atkLock = 0;
    if (ml > 0.1) h.face = dir;
    this.g.fx.disc(h.x, h.z, 0.9, h.color, 0.2);
  }

  // ---------- 技能 ----------
  skillOf(slot) { return this.active.def.skills.find((s) => s.slot === slot); }

  trySkill() {
    const h = this.active;
    const inWin = this.dodge || this.dodgeWin > 0;
    const s = (inWin && this.skillOf('dodge')) || this.skillOf('tap');
    if (!s || (h.cds[s.id] ?? 0) > 0) return;
    h.cds[s.id] = s.cd; this.skillHits = 0;
    this.runSkill(s, h, {});
    if (s.id.endsWith('flamedash') || s.kind === 'chain') this.g.ono(s.kind === 'chain' ? 'ono_pi' : 'ono_xiu', h, 'normal');
  }

  runSkill(s, h, extra) {
    const g = this.g, p = s.params, o = { skill: true, ...extra };
    const circle = (r, dmg, extraO = {}) => { for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, h, h.face, f, f.radius)) this.dealDamage(f, dmg, { ...o, dir: normalize(f.x - h.x, f.z - h.z), ...extraO }); g.fx.disc(h.x, h.z, r, h.color, 0.25); };
    switch (s.kind) {
      case 'dash_burst': { const t = this.nearest(h, 8); if (t) h.face = normalize(t.x - h.x, t.z - h.z); this.dash = { t: p.time, dir: { ...h.face }, speed: p.dist / p.time, p, hit: new Set(), h }; this.iframe = Math.max(this.iframe, p.iframe); break; }
      case 'spin_aoe': circle(p.r, p.dmg, { burn: p.burnDps ? { dps: p.burnDps, sec: p.burnSec } : null, knock: 4 }); break;
      case 'stomp': circle(p.r, p.dmg, { stun: p.stun, knock: 3 }); g.shake(0.4); break;
      case 'chain': {
        let from = h, dmg = p.dmg; const hit = new Set();
        for (let i = 0; i < p.jumps; i++) {
          const t = g.foes.filter((f) => !f.dead && !hit.has(f) && Math.hypot(f.x - from.x, f.z - from.z) <= (i === 0 ? p.range : p.hop)).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
          if (!t) break;
          hit.add(t); g.fx.bolt(from, t); this.dealDamage(t, dmg, { ...o, stun: p.stun, knock: 2, dir: normalize(t.x - from.x, t.z - from.z) });
          dmg *= p.decay; from = t;
        }
        break;
      }
      case 'heal_zone': {
        const pos = { x: h.x, z: h.z };
        const mesh = g.fx.telegraph({ shape: 'circle', r: p.r }, () => pos, () => ({ x: 0, z: 1 }), p.sec, 0x7fc8ff);
        this.zones.push({ x: h.x, z: h.z, r: p.r, t: p.sec, p, mesh, acc: 0, mesh2: null });
        break;
      }
      case 'homing_orbs': {
        for (let i = 0; i < p.orbs; i++) {
          const a = Math.atan2(h.face.x, h.face.z) + (i - (p.orbs - 1) / 2) * 0.7;
          g.projectiles.spawn({ team: 'hero', x: h.x, z: h.z, dir: { x: Math.sin(a), z: Math.cos(a) }, speed: 11, range: 14, r: 0.25, dmg: p.dmg, homing: true, color: h.color, hero: h, meta: { skill: true } });
        }
        break;
      }
      case 'landing_aoe': circle(p.r, p.dmg, { knock: p.knock, tagIn: true }); break;
      case 'strike_nearest': { const t = this.nearest(h, p.range); if (t) { g.fx.bolt({ x: t.x, z: t.z - 4 }, t, 0xffffff); this.dealDamage(t, p.dmg, { ...o, stun: p.stun, tagIn: true }); } break; }
      case 'self_heal': this.heal(h, h.maxHp * p.healPct); h.dot = null; g.fx.ring(h.x, h.z, 1.8); break;
      default:
    }
  }

  updateDash(dt) {
    const d = this.dash, h = this.active, g = this.g;
    d.t -= dt;
    this.move(h, d.dir.x * d.speed * dt, d.dir.z * d.speed * dt);
    for (const f of g.foes) if (!f.dead && !d.hit.has(f) && Math.hypot(f.x - h.x, f.z - h.z) <= f.radius + d.p.width / 2 + 0.3) { d.hit.add(f); this.dealDamage(f, d.p.dashDmg, { skill: true, knock: d.p.knock, dir: d.dir }); }
    if (d.t <= 0) {
      this.dash = null;
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: d.p.burstR }, h, h.face, f, f.radius)) this.dealDamage(f, d.p.burstDmg, { skill: true, knock: d.p.knock, dir: normalize(f.x - h.x, f.z - h.z), heavy: true, onomatopoeia: 'ono_hong' });
      g.fx.disc(h.x, h.z, d.p.burstR, h.color, 0.3);
    }
  }

  updateZones(dt) {
    const g = this.g;
    this.zones = this.zones.filter((z) => {
      z.t -= dt;
      for (const h of this.heroes) {
        if (!h.alive) continue;
        const onField = h === this.active;
        if (onField && Math.hypot(h.x - z.x, h.z - z.z) > z.r) continue;
        this.heal(h, h.maxHp * z.p.healPctPerSec * dt * (onField ? 1 : z.p.offFieldRatio));
        if (onField && z.p.cleanse) h.dot = null;
      }
      if (z.t <= 0) { z.mesh.remove(); return false; }
      return true;
    });
  }

  // ---------- 大招與切換 ----------
  tryUlt() {
    const g = this.g, h = this.active, u = h.def.ult;
    if (g.meter < u.cost) { g.hud?.toast('共鳴值未滿'); return; }
    g.meter -= u.cost; this.skillHits = 0;
    this.cast = { t: u.params.castSec, ult: u, hero: h }; this.castLock = u.params.castSec + 0.1;
    this.iframe = Math.max(this.iframe, (u.params.invulnSec ?? u.params.castSec) + 0.1);
    g.pres.cutIn({ heroId: h.id, name: u.nameZh, color: h.css, sec: u.cutIn.sec, portrait: u.cutIn.portrait });
    g.pres.impact(u.impactFrame);
    g.ono(u.onomatopoeia, h, 'heroUlt');
  }

  finishUlt({ ult, hero: h }) {
    const g = this.g, p = ult.params;
    g.shake(0.6);
    const circle = (r, dmg, o) => { for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, h, h.face, f, f.radius)) this.dealDamage(f, dmg, { skill: true, dir: normalize(f.x - h.x, f.z - h.z), ...o }); g.fx.disc(h.x, h.z, r, h.color, 0.4); };
    if (ult.kind === 'leap_slam') circle(p.r, p.dmg, { burn: { dps: p.burnDps, sec: p.burnSec }, knock: 8, heavy: true });
    else if (ult.kind === 'multi_bolt') {
      const pool = g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= p.range);
      for (let i = 0; i < p.bolts && pool.length; i++) { const t = pool[i % pool.length]; if (t.dead) continue; g.fx.bolt({ x: t.x, z: t.z - 5 }, t, 0xffffff, 0.3); this.dealDamage(t, p.dmg, { skill: true, stun: p.stun }); }
    } else if (ult.kind === 'heal_storm') {
      for (const o of this.heroes) this.heal(o, o.maxHp * p.healPct);
      h.dot = null; g.fx.ring(h.x, h.z, 6, h.color, 0.5);
      const pool = g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= 10);
      for (let i = 0; i < p.orbs && pool.length; i++) { const t = pool[i % pool.length]; if (!t.dead) this.dealDamage(t, p.orbDmg, { skill: true }); }
    }
  }

  switchNext() { const n = this.nextAlive(); if (n >= 0) this.switchTo(n); }

  switchTo(i, forced = false) {
    if (i === this.idx || !this.heroes[i].alive) return;
    if (!forced && this.switchCd > 0) return;
    const g = this.g, from = this.active, to = this.heroes[i];
    from.mesh.visible = false;
    to.x = from.x; to.z = from.z; to.face = from.face; to.vx = to.vz = 0;
    this.idx = i; to.mesh.visible = true;
    this.switchCd = this.common.switchCd; this.tagT = this.common.tagIn.iframe;
    this.iframe = Math.max(this.iframe, this.common.tagIn.iframe);
    this.dodge = null; this.atkLock = 0; this.skillHits = 0;
    const tag = to.def.skills.find((s) => s.slot === 'tagIn');
    if (tag) this.runSkill(tag, to, { tagIn: true });
    g.fx.disc(to.x, to.z, 1.2, to.color, 0.25);
    setTimeout(() => { this.tagT = 0; }, this.common.tagIn.iframe * 1000);
  }
}
