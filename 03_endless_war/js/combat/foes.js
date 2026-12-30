// 敵人、小首領、首領、巢核：同一套行為機。數值與招式全部來自 enemies.json／bosses.json。
// 招式規格：windup 預警秒數、telegraph 形狀、dmg、knock、recover、opening（破綻）、adds（召喚）、speed（衝撞）。
import { useBattleFoe } from '../world/rig-policy.js';
import { modelRoot } from '../core/assets.js';
import { hitShape, normalize } from './shapes.js';
import * as THREE from 'three';
import { tickCore, enableEnemy, tickEnemy } from '../world/stage11-art.js';
import { t } from '../core/i18n.js';

const barGeo = new THREE.PlaneGeometry(1, 0.125);
// 頭頂血條（AR-051 D段）：框疊在填色上；填色依血量從右側裁掉（各敵人 clone 一份貼圖以各自調 repeat）
const BAR_TEX = {};
const barTex = (n) => {
  if (!BAR_TEX[n]) { const tx = new THREE.TextureLoader().load(`assets/runtime/pic/ui/foe/${n}.png?v=${globalThis.EW?.VERSION ?? '0'}`); tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.LinearFilter; BAR_TEX[n] = tx; }
  return BAR_TEX[n];
};

export function resolveDef(data, id) {
  const E = data.enemies, B = data.bosses;
  let src = E.enemies.find((e) => e.id === id) ?? E.elites.find((e) => e.id === id) ?? E.objectives.find((e) => e.id === id)
    ?? B.bosses.find((e) => e.id === id) ?? B.minibosses.find((e) => e.id === id);
  if (!src) throw new Error(`enemy def not found: ${id}`);
  const isBoss = !!src.phases;
  let attacks = src.attacks ?? src.moves ?? [];
  if (src.inherits) {
    const base = E.enemies.find((e) => e.id === src.inherits);
    attacks = base.attacks.filter((a) => src.baseAttacks.includes(a.id));
    if (src.spiritMove) attacks.push(src.spiritMove);
  }
  const st = src.stats;
  return {
    id, model: src.model ?? id, nameZh: src.nameZh, nameKey: src.nameKey, titleZh: src.titleZh ?? src.nameZh, behavior: src.behavior ?? (isBoss ? 'boss' : 'prop'),
    tier: isBoss ? 'boss' : (src.tier ?? 'prop'), hp: st.hp, takenMul: st.takenMul ?? 1, speed: st.speed ?? 0, radius: src.scale?.radius ?? st.radius ?? 0.5,
    height: src.scale?.dungeonHeight ?? st.height ?? 1.5, attacks: attacks.filter((a) => !a.trigger), deathAttack: attacks.find((a) => a.trigger === 'killed_during_windup'),
    phases: src.phases ?? null, awaken: src.awaken ?? null, summon: src.summon ?? null, isBoss, spawner: src.spawner ?? null, knockScale: st.knockScale ?? 1, isProp: !!st.static,
  };
}

export class Foe {
  constructor(g, def, x, z) {
    this.g = g; this.def = def; this.x = x; this.z = z;
    this.hp = this.maxHp = def.hp * g.diff.enemyHp; this.radius = def.radius; this.dead = false;
    this.team = 'foe'; this.id = def.id; this.name = def.nameZh;
    this.face = { x: 0, z: 1 };
    this.state = 'chase'; this.t = 0; this.atk = null; this.pending = []; this.cds = {};
    this.gap = (0.6 + Math.random() * 0.6) * g.diff.attackGapMul; this.stun = 0; this.vuln = { t: 0, mul: 1 }; this.burn = null; this.kv = { x: 0, z: 0 };
    this.phase = 0; this.queue = []; this.tels = []; this.flash = 0; this.invuln = false; this.spawnT = def.spawner?.every ?? 0;
    this.down = false; this.wet = 0; this.wetSlow = 0; this.poison = null; this.marked = 0; this.pillarHits = 0; this.w = 0;
    this.battleRig = !def.isProp && useBattleFoe();
    this.mesh = modelRoot(def.model);
    this.mesh.position.set(x, 0, z);
    this.bar = new THREE.Group();
    const strong = def.tier === 'elite' || def.isBoss;
    const fillMap = barTex(strong ? 'foe_hpbar_fill_elite' : 'foe_hpbar_fill').clone();
    this.fill = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ map: fillMap, transparent: true, depthTest: false }));
    const frame = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ map: barTex('foe_hpbar_frame'), transparent: true, depthTest: false }));
    this.fill.renderOrder = 10; frame.renderOrder = 11; frame.position.z = 0.001;
    this.bar.add(this.fill, frame);
    this.bar.scale.set(Math.max(1, def.radius * 2.2), 1, 1);
    this.bar.position.y = def.height + 0.3;
    this.mesh.add(this.bar);
    g.scene.add(this.mesh);
    if(def.isBoss && g.flags?.four){
      try{this.sculpt=g.flags.four.mazeModel(this)}
      catch(e){console.warn('EW-FOUR',e)}
    }
    if(!this.sculpt)enableEnemy(this);
  }

  get hpFrac() { return Math.max(0, this.hp / this.maxHp); }
  get hero() { return this.target?.alive ? this.target : this.g.party.active; }

  reachOf(a) {
    const t = a.telegraph;
    if (a.projectile) return Math.min(t.len * 0.9, 9);
    if (t.origin === 'target' || t.origin === 'predict' || t.origin === 'around') return 7;
    switch (t.shape) {
      case 'circle': return t.r * 0.8;
      case 'cone': return t.r * 0.85;
      case 'ring': return 5;
      default: return a.speed ? t.len * 0.85 : t.len * 0.7;
    }
  }

  // A seal blocks travel, never attacks, telegraphs or phase transitions.
  bindLight(seconds, cooldown) {
    if (this.dead || this.down || this.def.isProp || this.bindCooldown>0) return;
    this.bound = seconds * (this.def.isBoss ? .35 : this.def.tier==='elite' ? .65 : 1);
    this.bindCooldown = cooldown;
    this.kv.x = this.kv.z = 0;
  }

  moveBy(dx, dz) {
    if (this.bound>0) return false;
    const g = this.g, r = Math.min(this.radius, 0.9);
    let moved = false;
    if (g.canWalk(this.x + dx, this.z, r, this)) { this.x += dx; moved = true; } else if (dx !== 0) moved = moved || false;
    if (g.canWalk(this.x, this.z + dz, r, this)) { this.z += dz; moved = true; }
    return moved;
  }

  update(dt) {
    if (this.dead) return;
    const g = this.g, h = this.hero;
    if (this.bound>0) this.bound=Math.max(0,this.bound-dt);
    if (this.bindCooldown>0) this.bindCooldown=Math.max(0,this.bindCooldown-dt);
    for (const k in this.cds) this.cds[k] -= dt;
    if (this.taunted > 0) this.taunted -= dt;
    this.gap -= dt; this.stun -= dt; this.vuln.t -= dt; this.flash -= dt; this.wet -= dt; this.marked -= dt;
    if (this.poison && (this.poison.t -= dt) > 0) { this.poison.acc += dt; if (this.poison.acc >= 0.5) { this.poison.acc = 0; this.hurt(this.poison.dps * this.poison.stacks * 0.5, { quiet: true }); } } else this.poison = null;
    if (this.burn && (this.burn.t -= dt) > 0) { this.burn.acc += dt; if (this.burn.acc >= 0.5) { this.burn.acc = 0; this.hurt(this.burn.dps * 0.5, { quiet: true }); } } else this.burn = null;
    if (Math.abs(this.kv.x) + Math.abs(this.kv.z) > 0.05) { this.moveBy(this.kv.x * dt, this.kv.z * dt); const k = Math.exp(-9 * dt); this.kv.x *= k; this.kv.z *= k; }
    if (this.def.spawner) this.updateSpawner(dt);
    if (this.down || this.def.isProp) return this.sync(dt);
    if (this.stun > 0 || !h) return this.sync(dt);

    const dx = h.x - this.x, dz = h.z - this.z, dist = Math.hypot(dx, dz);
    const toHero = normalize(dx, dz);
    if (this.def.isBoss) this.updatePhase();

    switch (this.state) {
      case 'chase': {
        this.face = this.toward(toHero, dt);
        const a = this.pick(dist);
        if (a && this.gap <= 0) { this.begin(a); break; }
        const first = this.def.attacks[0];
        const ranged = first?.projectile;
        const keep = ranged ? Math.min(first.telegraph.len * 0.55, 7) : Math.max(0.9, this.radius + h.radius);
        const sp = this.def.speed * (this.def.isBoss ? (this.def.phases[this.phase].speedMul ?? 1) : 1) * (this.wet > 0 ? 1 - this.wetSlow : 1);
        if (dist > keep) this.moveBy(toHero.x * sp * dt, toHero.z * sp * dt);
        else if (ranged && dist < keep * 0.6) this.moveBy(-toHero.x * sp * dt * 0.6, -toHero.z * sp * dt * 0.6);
        break;
      }
      case 'windup': {
        this.t -= dt;
        this.mesh.scale.y = 1 - 0.15 * Math.sin(Math.min(1, 1 - this.t / this.w) * Math.PI);
        if (this.atk.telegraph.origin === 'self' && !this.atk.speed) this.face = this.toward(toHero, dt);
        if (this.t <= 0) this.fire();
        break;
      }
      case 'multi': {
        this.t -= dt;
        while (this.pending.length && this.t <= -this.pending[0].at) { this.strike(this.pending.shift()); }
        if (!this.pending.length) this.enterRecover();
        break;
      }
      case 'dash': {
        if (this.bound>0) break; // No false wall impact while held.
        const step = this.atk.speed * dt;
        const ok = this.moveBy(this.face.x * step, this.face.z * step);
        this.traveled += step;
        if (!this.dashHit && Math.hypot(h.x - this.x, h.z - this.z) <= this.radius + h.radius + 0.2) {
          this.dashHit = true;
          if (h.civilian) h.hurt(this.atk.dmg);
          else g.damageHero(this.atk.dmg, { from: this, knock: this.atk.knock, dir: this.face, name: this.atk.nameZh });
        }
        if (!ok || this.traveled >= this.atk.telegraph.len) { if (!ok && this.atk.opening?.trigger === 'hit_pillar') { this.setVuln(this.atk.opening); this.onPillar(); } this.enterRecover(); }
        break;
      }
      case 'recover':
        this.t -= dt; this.mesh.scale.y = 1;
        if (this.t <= 0) { if (this.openAfter) { this.setVuln(this.openAfter); this.openAfter = null; } this.state = 'chase'; this.gap = (this.def.isBoss ? this.rand(this.def.phases[this.phase].attackGap) : 0.15) * g.diff.attackGapMul; }
        break;
      default:
    }
    this.sync(dt);
  }

  /** Shield bearers turn at their own pace, so they can be flanked. Everyone else faces the hero at once. */
  toward(to, dt) {
    if (!this.turnRate) return to;
    const now = Math.atan2(this.face.z, this.face.x), turn = Math.atan2(this.face.x * to.z - this.face.z * to.x, this.face.x * to.x + this.face.z * to.z);
    const a = now + Math.max(-this.turnRate * dt, Math.min(this.turnRate * dt, turn));
    return { x: Math.cos(a), z: Math.sin(a) };
  }
  rand([a, b]) { return a + Math.random() * (b - a); }
  setVuln(o) { this.vuln = { t: o.sec, mul: o.dmgMul ?? 1 }; this.g.hud?.toast?.(t('hud.opening')); }

  /** 朱厭撞上石柱：累計達標時短暫露出人性（受傷加倍）。 */
  onPillar() {
    const hu = this.def.awaken?.humanity; if (!hu || hu.trigger !== 'hit_pillar') return;
    if (++this.pillarHits === hu.target) { this.vuln = { t: hu.reward.flashSec, mul: hu.reward.dmgTakenMul }; this.g.hud.banner(t('awaken.humanity'), hu.reward.lineZh); this.g.audio?.play('sfx_pres_impact_invert'); }
  }

  updatePhase() {
    const ph = this.def.phases;
    let i = ph.findIndex((p) => this.hpFrac <= p.hpFrom && this.hpFrac > p.hpTo);
    if (i < 0) i = ph.length - 1;
    const changed = i !== this.phase, stage = this.g.stage;
    if (changed) {
      this.phase = i;
      this.g.pres.impact(this.g.data.presentation.systemic.bossPhase.impactFrame);
      this.g.ono('ono_hong', this, 'bossUlt'); this.g.audio?.play('sfx_boss_hurt'); this.g.audio?.play('sfx_boss_roar_low');
      const em = ph[i].enterMove;
      if (em && this.state === 'chase') this.begin(this.def.attacks.find((a) => a.id === em));
      if (stage?.id === '3-2') {
        if (i === ph.length - 1 && i > 0) stage.beat('boss_fight');
      } else if (i > 0 && stage?.id !== '5-2') stage?.beat?.('boss_mid');
    }
    if (stage?.id === '5-2' && this.def.id === 'beast05') {
      if (changed && i > 0 && i === ph.length - 1) {
        this.returnStoryQueued = true;
        stage.beat(['boss_mid', 'boss_final']);
      } else if (!this.returnStoryQueued) {
        // 沿用燭龍既有劇情事件的門檻，只掛對話，不改隊伍編制。
        const event = ph.flatMap((phase) => phase.events ?? []).find((e) => e.id === 'zhulong_shenting_returns');
        if (Number.isFinite(event?.at) && this.hpFrac <= event.at) {
          this.returnStoryQueued = true;
          stage.beat('boss_mid');
        }
      }
    }
  }

  pick(dist) {
    let list = this.def.attacks;
    if (this.def.isBoss) { const ids = this.def.phases[this.phase].moves; list = list.filter((a) => ids.includes(a.id)); }
    const ok = list.filter((a) => (this.cds[a.id] ?? 0) <= 0 && dist <= this.reachOf(a) && (!a.projectile || dist > 2) && !(a.nightOnly && this.g.stage?.tides?.day));
    if (!ok.length) return null;
    const ult = ok.find((a) => a.isUlt); if (ult && Math.random() < 0.5) return ult;
    const pool = ok.filter((a) => !a.isUlt);
    return (pool.length ? pool : ok)[Math.floor(Math.random() * (pool.length || ok.length))];
  }

  begin(a) {
    if (!a) return;
    const g = this.g, h = this.hero, t = a.telegraph;
    this.w = a.windup * g.diff.windupMul;
    this.atk = a; this.state = 'windup'; this.t = this.w; this.gap = 0;
    g.audio?.play('sfx_tell_warn'); g.audio?.playRef(a.id, 'windup');
    if (t.origin !== 'self' || a.speed) this.face = normalize(h.x - this.x, h.z - this.z);
    const pts = [];
    const n = t.count ?? 1;
    for (let i = 0; i < n; i++) {
      let p = { x: h.x, z: h.z };
      if (t.origin === 'predict') p = { x: h.x + (h.vx ?? 0) * (0.35 + 0.35 * i) * 1.2, z: h.z + (h.vz ?? 0) * (0.35 + 0.35 * i) * 1.2 };
      if (t.origin === 'around') p = { x: h.x + (Math.random() - 0.5) * 6, z: h.z + (Math.random() - 0.5) * 6 };
      pts.push({ ...p, at: i * (t.gap ?? 0) });
    }
    this.targets = pts;
    const selfOrigin = ['self', 'own_path'].includes(t.origin);
    this.tels = pts.map((p) => g.fx.telegraph(t, selfOrigin ? () => ({ x: this.x, z: this.z }) : () => p, selfOrigin ? () => this.face : () => this.face, this.w + p.at));
    if (a.selfDestruct) {
      const charge = g.fx.ink?.fuse?.(this, this.w) || g.fx.enemyArt?.play('charge', this.x, 1, this.z, 2.4, this.w);
      if (charge) this.tels.push(charge);
    }
  }

  fire() {
    const a = this.atk, t = a.telegraph, g = this.g;
    if (a.speed) { this.state = 'dash'; this.traveled = 0; this.dashHit = false; this.tels.forEach((x) => x.remove()); return; }
    if (this.targets.length > 1 || (t.count ?? 1) > 1) { this.state = 'multi'; this.t = 0; this.pending = this.targets.slice(); return; }
    this.strike(this.targets[0]);
    this.enterRecover();
  }

  strike(p) {
    const a = this.atk, t = a.telegraph, g = this.g, h = this.hero;
    const selfOrigin = ['self', 'own_path'].includes(t.origin);
    const origin = selfOrigin ? { x: this.x, z: this.z } : p;
    if (a.projectile) {
      for (let i = 0; i < (a.count ?? 1); i++) setTimeout(() => { if (!this.dead) g.projectiles.spawn({ team: 'foe', attackId: a.id, x: this.x, z: this.z, dir: this.face, speed: a.projectile.speed, range: t.len + 4, r: a.projectile.r ?? 0.2, dmg: a.dmg, knock: a.knock, dot: a.dot, from: this, color: 0xc2402a }); }, i * (a.gap ?? 0) * 1000);
    } else {
      const party = g.party.active, mine = g.stage?.tides?.splash ? g.stage.tides : null;
      if (hitShape(t, origin, this.face, party, party.radius) && !mine?.spared(a)) g.damageHero(a.dmg, { from: this, knock: a.knock, dir: normalize(party.x - origin.x, party.z - origin.z), dot: a.dot, name: a.nameZh });
      if (h !== party && hitShape(t, origin, this.face, h, h.radius)) h.hurt(a.dmg);
      if (a.selfDestruct) mine?.splash(m => hitShape(t, origin, this.face, m, m.radius), a.dmg, h);
      if (a.hitsEnemies) for (const f of g.foes) if (f !== this && !f.dead && hitShape(t, origin, this.face, f, f.radius)) f.hurt(a.dmg, { dir: normalize(f.x - origin.x, f.z - origin.z), knock: a.knock });
      const burst = a.selfDestruct && (g.fx.ink?.blast('foe', origin.x, origin.z, t.r) || g.fx.enemyArt?.play('burst', origin.x, 0.4, origin.z, 2 * t.r, 0.52));
      const slash = !burst && g.fx.team?.enemyStrike(origin, this.face, t, this.def.isBoss);
      if (!burst && !slash) g.fx.disc(origin.x, origin.z, t.r ?? t.rOut ?? 2, 0xffc9a0, 0.2);
      g.shake(a.isUlt || this.def.isBoss ? 0.5 : 0.18);
    }
    g.audio?.playRef(a.id);
    if (a.impactFrame) g.pres.impact(a.impactFrame);
    if (a.onomatopoeia) g.ono(a.onomatopoeia, this, this.def.isBoss ? 'bossUlt' : 'heavy');
    if (a.adds) for (const [id, n] of Object.entries(a.adds)) g.stage?.spawnAround(id, n, this.x, this.z);
    if (a.selfDestruct) { this.hp = 0; this.die(true); }
  }

  enterRecover() {
    const a = this.atk;
    this.tels.forEach((x) => x.remove()); this.tels = [];
    this.state = 'recover'; this.t = a.recover ?? 0.5; this.mesh.scale.y = 1;
    this.cds[a.id] = a.cd ?? 0;
    this.openAfter = a.opening && a.opening.trigger !== 'hit_pillar' ? a.opening : null;
  }

  hurt(dmg, o = {}) {
    if (this.dead || this.down) return;
    const g = this.g;
    if (this.invuln) { g.fx.number(this.x, this.def.height + 0.5, this.z, t('hud.invalid'), 'dmg-block'); return; }
    if (this.parry?.(o)) { g.fx.number(this.x, this.def.height + 0.5, this.z, t('hud.invalid'), 'dmg-block'); g.audio?.play('sfx_foe_hit', { pitch: 7, vol: .6 }); this.clang = .18; return; }
    dmg *= (this.vuln.t > 0 ? this.vuln.mul : 1) * (this.def.takenMul ?? 1);
    this.hp -= dmg; this.flash = 0.08; this.flashInk = this.g.fx.ink ? this.g.party.active.color : null;
    if (!o.quiet) g.fx.number(this.x + (Math.random() - 0.5) * 0.6, this.def.height + 0.4, this.z, String(Math.round(dmg)), o.crit ? 'dmg-crit' : '');
    const ks = (o.knock ?? 0) * (this.def.knockScale ?? 1);
    if (ks && o.dir && !this.def.isProp && this.state !== 'dash') { const d = normalize(o.dir.x, o.dir.z); this.kv.x += d.x * ks * 2.2; this.kv.z += d.z * ks * 2.2; }
    if (o.stun && !this.def.isBoss && !this.def.isProp && this.def.tier !== 'elite') { this.stun = Math.max(this.stun, o.stun); if (this.state === 'windup' && this.def.tier !== 'heavy') this.cancel(); }
    if (o.burn) this.burn = { dps: o.burn.dps, t: o.burn.sec, acc: 0 };
    if (this.hp > 0 && !o.contact && !o.quiet && !this.def.isBoss) g.audio?.play('sfx_foe_hit');
    if (this.hp <= 0) { if (this.def.awaken) this.goDown(); else this.die(); }
  }

  /** 首領 HP 歸零但可喚醒：倒地、獸核外露，不會自己起身，等玩家按住互動鍵。 */
  goDown() {
    this.down = true; this.hp = 0; this.state = 'down'; this.invuln = true;
    this.tels.forEach((x) => x.remove()); this.tels = []; this.mesh.scale.y = 1;
    this.g.audio?.play('sfx_boss_die'); this.g.pres.impact({ intensity: 0.9, invert: true, hitstop: 0.16 });
    this.g.stage?.onBossDown(this);
  }

  cancel() { this.tels.forEach((x) => x.remove()); this.tels = []; this.state = 'chase'; this.mesh.scale.y = 1; this.gap = 0.5; }

  die(selfBurst = false) {
    if (this.dead) return;
    this.dead = true;
    const g = this.g;
    if (this.def.isBoss) {
      if (!this.down) g.audio?.play('sfx_boss_die');
    } else if (this.id === 'prop_nestcore') g.audio?.play('sfx_nestcore_break');
    else if (!this.def.isProp) g.audio?.play('sfx_foe_die', { pitch:this.def.tier === 'elite' ? -3 : 0 });
    if (!selfBurst && this.state === 'windup' && this.def.deathAttack) {
      const a = this.def.deathAttack, h = g.party.active;
      if (hitShape(a.telegraph, this, this.face, h, h.radius)) g.damageHero(a.dmg, { from: this, knock: a.knock, dir: normalize(h.x - this.x, h.z - this.z), name: a.nameZh });
      if (!g.fx.ink?.blast('foe', this.x, this.z, a.telegraph.r) && !g.fx.enemyArt?.play('burst', this.x, 0.4, this.z, 2 * a.telegraph.r, 0.52)) g.fx.disc(this.x, this.z, a.telegraph.r, 0xffc9a0, 0.2);
    }
    this.tels.forEach((x) => x.remove());
    if (!g.fx.ink?.perish(g.party.active?.id, this.x, this.z, this.radius, this.def.height)) g.fx.disc(this.x, this.z, Math.max(1, this.radius * 1.4), 0xffe3b0, 0.25);
    g.scene.remove(this.mesh);
    this.mesh.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    g.onFoeDead(this);
  }

  updateSpawner(dt) {
    const s = this.def.spawner;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = s.every;
      const n = this.g.foes.filter((f) => !f.dead && f.id === s.spawns[0]).length;
      if (n < s.cap) { this.g.stage?.spawnAround(s.spawns[0], 1, this.x, this.z + 2.5, 1.5); this.g.audio?.play('sfx_nestcore_hatch'); }
    }
  }

  sync(dt = 0) {
    const m = this.mesh;
    m.position.set(this.x, 0, this.z);
    const heading = Math.atan2(this.face.x, this.face.z);
    let yaw = heading;
    if (this.battleRig) {
      // Keep the simulation facing instantaneous. The shield already turns
      // at its gameplay rate. All release frames must face the true target.
      if (this.drawYaw !== undefined && !this.turnRate && !this.g.reduceMotion &&
          (this.state === 'chase' || (this.state === 'windup' && this.t > 0))) {
        const error = Math.atan2(Math.sin(heading-this.drawYaw), Math.cos(heading-this.drawYaw));
        const window = this.state === 'windup' ? this.t : Infinity;
        const limit = Math.max(this.def.isBoss ? 10 : 16, Math.abs(error)/window);
        const follow = Math.max(1-Math.exp(-24*dt), Math.min(1, dt/window));
        const delta = Math.min(Math.abs(error)*follow, dt*limit);
        yaw = this.drawYaw + Math.sign(error)*delta;
      }
      this.drawYaw = yaw;
      // Authored crouches are already in the rig. Applying the legacy
      // warning squash too deforms limbs, held gear and the health bar.
      m.scale.y = 1;
      if (this.id === 'enemy08') {
        for (const part of m.children) part.userData.stepMech?.(this,dt);
      }
    }
    m.rotation.y = yaw;
    const hf = Math.max(0.001, this.hpFrac);
    this.fill.scale.x = hf; this.fill.position.x = -(1 - hf) / 2; this.fill.material.map.repeat.x = hf;
    this.bar.quaternion.copy(this.g.camera.quaternion);
    this.bar.quaternion.premultiply(m.quaternion.clone().invert());
    tickCore(this);
    if(this.sculpt)this.sculpt.tick(dt);
    else tickEnemy(this, dt);
  }
}
