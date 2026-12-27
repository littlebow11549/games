// 三人小隊：同一時間只有一人在場，其餘在場下回血。數值全部來自 heroes.json。
// 動作：普攻連段、技能（tap／閃避派生／登場技）、閃避、大招、切換。共鳴值規則來自 resonance.json。
import { Contact } from './contact.js';
import { modelRoot } from '../core/assets.js';
import { tickHero } from '../world/stage11-art.js';
import { TargetLock } from './target-lock.js';
import { ReviewFx } from './review-fx.js';
import { HERO_ORDER } from '../core/config.js';
import { teamFor } from '../core/team.js';
import { hitShape, normalize } from './shapes.js';
import { BlessFx } from './bless-fx.js';
import { BeastForm } from './beast-form.js';
import { RockGuard } from './rock-guard.js';
import { hasKey, t } from '../core/i18n.js';
import { heroUltArtKey } from '../ui/presentation.js';

const hex = (s) => parseInt(s.replace('#', ''), 16);

export class Party {
  constructor(g) {
    this.g = g;
    this.contact = new Contact();
    const H = g.data.heroes;
    this.common = H.common;
    this.pool = new Map();
    this.createHero = id => {
      const d = H.heroes.find((h) => h.id === id);
      const mesh = modelRoot(d.model);
      mesh.visible = false;
      g.scene.add(mesh);
      return { def: d, id, name: d.nameZh, color: hex(d.idColor), css: d.idColor, hp: d.stats.hp, maxHp: d.stats.hp, alive: true, radius: d.stats.radius, height: d.stats.height, mesh, x: 0, z: 0, vx: 0, vz: 0, face: { x: 0, z: 1 }, cds: {}, combo: 0, comboT: 0 };
    };
    this.selectTeam();
    this.idx = 0;
    this.zones = []; this.bf = new BlessFx(g); this.lastSwitch = null;
    g.reviewFx = new ReviewFx(g);
    this.form = new BeastForm(g);
    this.rock = new RockGuard(this);
    this.targetLock = new TargetLock(g);
    this.reset();
  }

  /** A story ally takes over a seat mid-stage, at full health and in front. */
  join(id, seat) {
    const i = this.heroes.findIndex(h => h.id === seat);
    if (i < 0 || this.heroes.some(h => h.id === id)) return null;
    this.form?.stop();
    const { x, z } = this.active, out = this.heroes[i];
    if (i === this.idx) { this.idx = (i + 1) % this.heroes.length; Object.assign(this.active, { x, z, face: out.face }); }
    out.mesh.visible = false;
    if (!this.pool.has(id)) this.pool.set(id, this.createHero(id));
    const h = this.pool.get(id);
    this.heroes = this.heroes.map((o, k) => k === i ? h : o);
    this.freshen(h, x, z);
    this.bf.refresh(); h.hp = h.maxHp;
    this.switchTo(i, true);
    // A rescue can pause for dialogue before the next combat tick.
    this.syncMesh();
    return h;
  }

  selectTeam(stage) {
    const ids = stage ? teamFor(this.g.save, this.g.data.heroes.heroes, this.g.levels, stage) : HERO_ORDER;
    if (this.heroes?.every((h,i) => h.id === ids[i])) return false;
    for (const h of this.heroes ?? []) h.mesh.visible = false;
    this.heroes = ids.map(id => {
      if (!this.pool.has(id)) this.pool.set(id, this.createHero(id));
      return this.pool.get(id);
    });
    this.idx = 0;
    return true;
  }

  get active() { return this.heroes[this.idx]; }

  reset(x = 0, z = 0) {
    this.barrier = this.dome = null;
    this.form?.stop(); this.rock?.stop();
    this.g.reviewFx?.clear();
    this.targetLock?.reset();
    this.contact.reset();
    for (const h of this.heroes) this.freshen(h, x, z);
    this.idx = 0; this.active.mesh.visible = true;
    Object.assign(this, { atkLock: 0, dodge: null, dodgeCd: 0, dodgeWin: 0, iframe: 0, switchCd: 0, cast: null, dash: null, tagT: 0, hurtFlash: 0, castLock: 0, skillHits: 0, pdUsed: false, bonusT: 0 }); this.lastSwitch = null; this.bf.reset();
    for (const z of this.zones) z.mesh.remove(); this.zones = [];
  }

  freshen(h, x, z) { Object.assign(h, { maxHp: h.def.stats.hp, hp: h.def.stats.hp, alive: true, cds: {}, combo: 0, comboT: 0, x, z, dot: null, artCue: null, artSpeed: 0, artFacing: null }); h.mesh.visible = false; }
  place(x, z) { for (const h of this.heroes) { h.x = x; h.z = z; } }
  get busy() { return this.castLock > 0; }
  mods() { return this.g.mods; }

  // ---------- 每幀 ----------
  update(dt, input) {
    const g = this.g, h = this.active, C = this.common;
    g.reviewFx?.update(dt, h);
    const startX = h.x, startZ = h.z;
    for (const k in h.cds) h.cds[k] = Math.max(0, h.cds[k] - dt);
    if (this.barrier && (this.barrier.sec -= dt) <= 0) this.barrier = null;
    if (this.dome) {
      const z = this.dome;
      z.next -= dt;
      for (const f of g.foes) {
        if (f.dead || Math.hypot(z.x-f.x,z.z-f.z) > z.r + f.radius) continue;
        f.wet = .12; f.wetSlow = z.slow;
        if (z.next <= 0) this.dealDamage(f,z.pulseDmg,{skill:true});
      }
      if (z.next <= 0) { z.next += z.sec/z.pulses; g.fx.ring(z.x,z.z,z.r,0xffeea9); }
      if ((z.left -= dt) <= 0) this.dome = null;
    }
    this.atkLock -= dt; this.dodgeCd = Math.max(0, this.dodgeCd - dt); this.iframe -= dt; this.switchCd = Math.max(0, this.switchCd - dt); this.dodgeWin -= dt; this.hurtFlash -= dt; this.castLock -= dt;
    h.comboT -= dt; this.bf.update(dt);
    if (h.comboT <= 0) h.combo = 0;
    for (const o of this.heroes) if (o !== h && o.alive && o.hp < o.maxHp * C.bench.regenCap) o.hp = Math.min(o.maxHp * C.bench.regenCap, o.hp + o.maxHp * C.bench.regenPerSec * dt);
    if (h.dot && (h.dot.t -= dt) > 0) { h.dot.acc = (h.dot.acc ?? 0) + dt; if (h.dot.acc >= 1) { h.dot.acc = 0; this.applyHurt(h.dot.dps, null); } } else h.dot = null;
    this.updateZones(dt); this.rock.update(dt);

    const displaced = !!(this.dodge || this.dash || this.cast);
    if (this.cast) { this.cast.t -= dt; if (this.cast.t <= 0) { const c = this.cast; this.cast = null; this.finishUlt(c); } }
    if (this.dash) this.updateDash(dt);

    // 輸入
    const od = g.overdrive, m = input.move;
    const mv = g.camRig.screenToWorld(m.x, m.y);
    const ml = Math.hypot(mv.x, mv.z);
    const locked = this.cast || this.dash;
    if (!locked && !this.dodge) {
      let sp = h.def.stats.speed * (g.stage?.tides?.speed(h) ?? 1) * this.mods().speedMul * this.bf.speedMul(h) * od.moveMul * (this.atkLock > 0 ? C.attackMoveScale : 1);
      if (ml > 0.05) {
        const d = { x: mv.x / Math.max(1, ml), z: mv.z / Math.max(1, ml) };
        h.vx = d.x * sp; h.vz = d.z * sp;
        if (this.atkLock <= 0) h.face = normalize(mv.x, mv.z);
        this.walk(h, h.vx * dt, h.vz * dt);
      } else { h.vx = 0; h.vz = 0; }
    }
    if (this.dodge) {
      this.bf.redirect(this.dodge, mv, ml);
      this.dodge.t -= dt;
      this.move(h, this.dodge.dir.x * this.dodge.speed * dt, this.dodge.dir.z * this.dodge.speed * dt);
      if (this.dodge.t <= 0) { this.dodge = null; this.dodgeWin = C.dodgeChainWindow; this.bf.dodgeEnd(h); }
    }

    if (!locked && !od.switchLocked) {
      if (input.pressed('switch')) this.switchNext();
      for (let i = 0; i < 3; i++) if (input.pressed(`switch${i}`)) this.switchTo(i);
    }
    this.targetLock.update(this.active, input.pressed('cycleTarget'), dt);
    if (!this.cast && !this.dash && this.active.alive) {
      const a = this.active;
      if (od.locked) { if (this.atkLock <= 0 && !this.dodge && this.nearest(a, 6)) this.attack(); }
      else if (input.pressed('ult')) this.tryUlt();
      else if (input.pressed('bond')) this.tryUlt(true);
      else if (input.pressed('dodge')) this.tryDodge(mv, ml);
      else if (input.pressed('skill')) this.trySkill();
      else if ((input.held('attack') || input.pressed('attack')) && this.atkLock <= 0 && !this.dodge) this.attack();
    }
    this.active.artSpeed = this.active === h && dt > 0 ? Math.hypot(h.x - startX, h.z - startZ) / dt : 0;
    if (g.footfalls) {
      const walking = !displaced && ml > .05 && this.active === h && h.alive && !this.cast &&
        !this.dash && !this.dodge && this.atkLock <= 0 && this.hurtFlash <= 0 && !g.storyOn && !g.pres.cutActive;
      g.footfalls.update(dt, this.active.id, walking ? this.active.artSpeed * dt : 0,
        !g.stage?.sealed && !g.stage?.done && !this.tagT && !this.busy &&
        !g.foes.some(f => !f.dead && !f.def?.isProp && Math.hypot(f.x-h.x,f.z-h.z)<8));
    }
    this.syncMesh(dt);
    tickHero(this.active, this, dt);
    this.form.update(dt);
  }

  walk(h, dx, dz) {
    const x = h.x, z = h.z;
    this.move(h, dx, dz);
    const blocked = Math.abs(dx) > Math.abs(dz) ? h.x === x : h.z === z;
    if (blocked) this.g.stage.followBridge(h, dx, dz);
  }

  move(h, dx, dz) {
    const g = this.g;
    if (g.canWalk(h.x + dx, h.z, h.radius * 0.8, h)) h.x += dx;
    if (g.canWalk(h.x, h.z + dz, h.radius * 0.8, h)) h.z += dz;
  }

  syncMesh(dt = 0) {
    const h = this.active, m = h.mesh;
    m.position.set(h.x, 0, h.z);
    const targetYaw = Math.atan2(h.face.x, h.face.z);
    if (h.artFacing == null || !m.userData.artHero?.on || !dt) h.artFacing = targetYaw;
    else {
      const delta = Math.atan2(Math.sin(targetYaw - h.artFacing), Math.cos(targetYaw - h.artFacing));
      h.artFacing += delta * (1 - Math.exp(-24 * dt));
    }
    m.rotation.y = h.artFacing;
  }

  // ---------- 傷害 ----------
  /** 我方傷害：暴擊、祝福倍率、共鳴值與演出。 */
  dealDamage(foe, dmg, o = {}) {
    const g = this.g, C = this.common;
    const crit = Math.random() < C.critChance;
    const bm = this.bf.dealMod(foe, o);
    dmg = (dmg * bm.mul + bm.add) * this.mods().dmgMul * g.overdrive.mods(this.active).dmgMul * (crit ? C.critMul : 1);
    const z = this.dome;
    if (z && Math.hypot(foe.x-z.x,foe.z-z.z) <= z.r + foe.radius) dmg *= z.enemyDmgTakenMul;
    const was = foe.hp;
    foe.hurt(dmg, { ...o, crit, contact: g.cityReview });
    if (g.cityReview && !(was > foe.hp)) return 0;
    this.bf.afterHit(foe, o, this.active);
    const meter = g.data.resonance.meter.gain;
    if (o.tagIn) g.addMeter(meter.tagInHit);
    else if (o.skill) { if (this.skillHits < meter.skillHitsCapPerCast) { this.skillHits++; g.addMeter(meter.skillHit); } }
    else g.addMeter(meter.hit);
    if (g.cityReview) {
      this.contact.add(foe, o.hero ?? this.active, o, crit, was - foe.hp);
      return was - foe.hp;
    }
    const sys = g.data.presentation.systemic;
    if (crit) { g.audio?.play('sfx_pres_crit'); g.pres.impact(sys.crit.impactFrame); g.ono(sys.crit.onomatopoeia, foe, 'crit'); }
    else if (o.heavy) { g.pres.impact(o.impactFrame ?? { intensity: 0.5, invert: false, hitstop: 0.08 }); if (o.onomatopoeia) g.ono(o.onomatopoeia, foe, 'heavy'); }
    else g.addHitstop(o.stop ?? 0.03);
    g.spark(foe, crit ? 'crit' : o.heavy ? 'heavy' : 'normal', o.hero ?? this.active);
    g.shake(o.heavy ? 0.28 : 0.1);
    return was - foe.hp;
  }

  /** 敵方傷害。回傳是否命中。 */
  hurt(dmg, o = {}) {
    const g = this.g, h = this.active;
    if (!h || !h.alive) return false;
    if (g.dev.god) return false;
    if (this.iframe > 0 || this.tagT > 0) {
      if (this.dodge && o.from && !this.pdUsed) { this.pdUsed = true; g.addMeter(g.data.resonance.meter.gain.perfectDodge); g.slowmo(0.4, 0.5); g.fx.number(h.x, 2.2, h.z, t('hud.perfectDodge'), 'dmg-block'); }
      return false;
    }
    const taken = this.rock?.takes(o) ?? 1;
    if (!taken) return false;
    if (taken < 1) o = { ...o, knock: 0, guarded: true };
    this.applyHurt(dmg * taken * (o.from?.dmgMul ?? 1) * h.def.stats.dmgTakenMul * g.bless.dmgTakenMul() * g.diff.enemyDmg * g.overdrive.mods(h).takenMul * (this.form?.on ? this.form.cfg.dmgTakenMul : 1), o);
    if (o.knock && o.dir) { const d = normalize(o.dir.x, o.dir.z); this.move(h, d.x * o.knock * 0.12, d.z * o.knock * 0.12); }
    if (o.dot) h.dot = { dps: o.dot.dps * g.bless.dotMul(), t: o.dot.sec, acc: 0 };
    return true;
  }

  applyHurt(dmg, o) {
    const g = this.g, h = this.active;
    if (this.barrier) {
      const absorbed = Math.min(this.barrier.hp,dmg);
      this.barrier.hp -= absorbed; dmg -= absorbed;
      if (this.barrier.hp <= 0) this.barrier = null;
      if (dmg <= 0) { this.g.fx.ring(h.x,h.z,1.5,0xffefaf); return; }
    }
    h.hp -= dmg; this.hurtFlash = 0.1;
    if (o && !o.guarded) h.artCue = { name: 'hurt', sec: .24 };
    if (o) { this.iframe = Math.max(this.iframe, this.common.hurtIframe); g.addMeter(g.data.resonance.meter.gain.hurt); g.lastHit = o.name ? t('death.moveOf', { who: o.from?.name ?? t('death.enemy'), move: o.name }) : (o.from?.name ?? t('death.enemy')); g.shake(0.35); }
    else g.lastHit = t('death.dot');
    g.fx.number(h.x, 2.2, h.z, String(Math.round(dmg)), 'dmg-hurt');
    if (o && dmg > 0) {
      const voice = { yueli:'baizhi', hailan:'baizhi', shipo:'shenting' }[h.id] ?? h.id;
      const pitch = { yueli:-1.5, hailan:1, shipo:-2 }[h.id] ?? 0;
      g.audio?.play('sfx_hero_hurt', { voice, pitch });
    }
    if (h.hp <= 0 && this.bf.rescue(h)) return;
    if (h.hp <= 0) { h.hp = 0; h.alive = false; g.stage?.onHeroDown(h); const nx = this.nextAlive(); if (nx >= 0) this.switchTo(nx, true); else g.stage?.onWipe(); }
  }

  /** raw＝不吃難度與祝福的治療倍率（補給、復活等固定量）。 */
  heal(h, amount, raw = false) {
    if (!h.alive) return;
    const before = h.hp;
    h.hp = Math.min(h.maxHp, before + (raw ? amount : amount * this.g.diff.healMul * this.g.bless.healMul()));
    if (h === this.active) this.g.fx?.numberArt?.recordHealing(h, before, h.hp);
  }
  healBaizhi(h, amount) {
    const before=h.hp;
    this.heal(h,amount);
    if (h === this.active && h.hp > before) this.g.fx?.healedSpark?.(h);
  }
  nextAlive(from = this.idx) { for (let i = 1; i <= 3; i++) { const k = (from + i) % 3; if (this.heroes[k].alive && k !== this.idx) return k; } return -1; }

  // ---------- 普攻 ----------
  nearest(h, range = 7) { return this.targetLock?.nearest(h, range) ?? this.g.nearestFoe(h.x, h.z, range); }

  attack() {
    if (this.form?.on) return this.form.attack();
    if (this.rock?.holds(this.active)) return; // Both hands are on the shell.
    const g = this.g, h = this.active, A = h.def.attack;
    const hit = A.hits[h.combo % A.hits.length];
    const beam = A.kind === 'seal_beam';
    const t = this.nearest(h, beam ? hit.hitbox.len + .5 : 6);
    if (t && Math.hypot(t.x-h.x,t.z-h.z)>.0001) h.face = normalize(t.x - h.x, t.z - h.z);
    if (beam && !Math.hypot(h.face.x,h.face.z)) h.face = {x:0,z:1};
    this.atkLock = hit.t; h.comboT = A.comboReset + hit.t; this.skillHits = 0;
    const last = h.combo % A.hits.length === A.hits.length - 1;
    h.artCue = { name: 'attack', sec: hit.t, heavy: !!hit.heavy, step: h.combo % A.hits.length };
    const o = { knock: hit.knock, stop: hit.stop, stun: hit.stun, heavy: hit.heavy, impactFrame: hit.impactFrame, onomatopoeia: hit.onomatopoeia, lastHit: last, attackId: A.id };
    this.bf.feather('atk');
    if (beam) g.audio?.playRef(A.id);
    else if (h.id === 'shipo' && !hit.heavy) this.rock.sound(A.id);
    else if (g.cityReview && !hit.projectile) g.audio?.play('sfx_brave_swing', { vol:.65 });
    else if (hit.heavy) g.audio?.play('sfx_hero_atk_heavy'); else g.audio?.playRef(A.id);
    if (beam) {
      // Hitscan. The same length feeds collision and the tip of the light ray.
      const shape = { ...hit.hitbox };
      for (let d=.1; d<=shape.len; d+=.1) {
        if (!g.canWalk(h.x+h.face.x*d,h.z+h.face.z*d,.04)) {
          shape.len = Math.max(0,d-.1);
          break;
        }
      }
      for (const f of g.foes) {
        if (f.dead || !hitShape(shape,h,h.face,f,f.radius)) continue;
        const along=(f.x-h.x)*h.face.x+(f.z-h.z)*h.face.z;
        if (along<0 || (shape.len<hit.hitbox.len && along>shape.len)) continue;
        if (this.dealDamage(f,hit.dmg,{...o,dir:h.face})>0) f.bindLight(A.bindSec,A.bindGap);
      }
      const fx=g.fx.ultimates?.signature ?? g.fx.team?.signature;
      if (fx) fx.daylight(h,hit,shape.len);
      else g.fx.bolt(h,{x:h.x+h.face.x*shape.len,z:h.z+h.face.z*shape.len},0xffe6a0);
      this.bf.attackWave(h,hit,last);
    } else if (hit.projectile) {
      const p = hit.projectile, shots = hit.count ?? 1, step = shots > 1 ? (p.fanArc ?? 0) * Math.PI / 180 / (shots - 1) : 0;
      const yaw = Math.atan2(h.face.x, h.face.z) - step * (shots - 1) / 2;
      for (let i = 0; i < shots; i++) g.projectiles.spawn({ team: 'hero', x: h.x + h.face.x * 0.6, z: h.z + h.face.z * 0.6, dir: shots > 1 ? { x: Math.sin(yaw + step * i), z: Math.cos(yaw + step * i) } : h.face, speed: p.speed, range: p.range, r: p.r, dmg: hit.dmg, knock: hit.knock, homing: p.homing, pierce: (p.pierce ?? 0) + (g.bless.has('bless07_c') && h.id === 'baizhi' ? 1 : 0), color: h.color, hero: h, meta: g.cityReview ? o : { attackId: A.id } });
    } else {
      for (const f of g.foes) {
        if (f.dead) continue;
        if (hitShape(hit.hitbox, h, h.face, f, f.radius)) {
          const dealt = this.dealDamage(f, hit.dmg, { ...o, dir: h.face });
          if (dealt > 0) {
            if (g.fx.ink) g.fx.ink.hit(h.id, f, h.face, !!hit.heavy);
            else if (A.id === 'weiyan_atk') g.reviewFx?.play('weiyan_hit', f);
            else if (A.id === 'shenting_atk') g.reviewFx?.play('shenting_spear', f, {dir:h.face});
          }
          if (g.cityReview && dealt > 0) {
            h.artCue.contact = true;
            h.artFacing = Math.atan2(h.face.x,h.face.z);
          }
        }
      }
      const hb = hit.hitbox, r = hb.r ?? hb.len;
      if (g.flags?.cityReview !== '0' && g.fx.sweep) g.fx.sweep(h, hit);
      else g.fx.disc(h.x + h.face.x * r * 0.5, h.z + h.face.z * r * 0.5, Math.min(1.6, r * 0.55), h.color, 0.12);
      this.bf.attackWave(h, hit, last);
    }
    h.combo++;
  }

  // ---------- 閃避 ----------
  tryDodge(mv, ml) {
    const h = this.active, d = this.common.dodgeDefault;
    if (this.dodge || this.dodgeCd > 0) return;
    const dir = ml > 0.1 ? normalize(mv.x, mv.z) : h.face;
    const bm = this.bf.dodgeStart(h, d);
    const dist = d.dist * this.mods().dodgeMul * bm.distMul;
    h.artCue = { name: 'dodge', sec: d.time };
    this.dodge = { t: d.time, dir, speed: dist / d.time }; this.bf.dodgeDir = dir;
    this.iframe = Math.max(this.iframe, d.iframe + bm.iframeAdd); this.dodgeCd = this.g.evaluating ? 0 : d.cd * bm.cdMul; this.pdUsed = false; this.atkLock = 0;
    this.g.audio?.play('sfx_hero_dodge', { pitch: this.idx * 2 - 2 });
    if (ml > 0.1) h.face = dir;
    this.g.fx.disc(h.x, h.z, 0.9, h.color, 0.2);
  }

  // ---------- 技能 ----------
  skillOf(slot) { return this.active.def.skills.find((s) => s.slot === slot); }

  trySkill() {
    if (this.form?.on) return this.form.skill();
    const h = this.active;
    const inWin = this.dodge || this.dodgeWin > 0;
    const s = (inWin && this.skillOf('dodge')) || this.skillOf('tap');
    if (!s || (h.cds[s.id] ?? 0) > 0) return;
    h.cds[s.id] = this.g.evaluating ? 0 : s.cd * (1 - this.g.bless.cdr('skill')); this.skillHits = 0;
    this.runSkill(s, h, {});
    this.bf.skillCast(s, h);
    if (s.id.endsWith('flamedash') || s.kind === 'chain') this.g.ono(s.kind === 'chain' ? 'ono_pi' : 'ono_xiu', h, 'normal');
  }

  runSkill(s, h, extra) {
    const g = this.g, p = s.params, o = { skill: true, skillId: s.id, ...extra };
    const handoff = extra.tagIn && g.fx.team?.handoff;
    h.artCue = { name: extra.tagIn ? 'tag' : 'skill', sec: p.time ?? .40, skill: s.kind };
    g.audio?.playRef(s.id);
    const circle = (r, dmg, extraO = {}, groundKind) => {
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, h, h.face, f, f.radius)) this.dealDamage(f, dmg, { ...o, dir: normalize(f.x - h.x, f.z - h.z), ...extraO });
      const wave = (s.kind === 'stomp' || s.kind === 'spin_aoe') && g.fx.team?.shock(h, r, s.kind);
      const decal = groundKind && !g.fx.ink && g.fx.groundArt?.show(groundKind, h, r, 0.25);
      if (!wave && !decal && !handoff) g.fx.disc(h.x, h.z, r, h.color, 0.25);
    };
    switch (s.kind) {
      case 'party_barrier':
        this.barrier = {hp:h.maxHp*p.absorbPctMaxHp*g.bless.healMul(),sec:p.sec};
        g.fx.ring(h.x,h.z,2,h.color,.55); break;
      case 'debuff_dome':
        this.dome = {...p,x:h.x,z:h.z,left:p.sec,next:0};
        if (!g.fx.ink) g.fx.disc(h.x,h.z,p.r,h.color,p.sec); break;
      case 'blind_burst':
        circle(p.r,p.dmg,{stun:p.stun}); g.overdrive.purify(p.overdrivePurify);
        g.stage?.tides?.purify(h,p.r); break;
      case 'push_wave':
        circle(p.r,p.dmg,{knock:p.knock});
        if (s.id === 'hailan_tagin' && extra.tagIn && !g.fx.ink) g.reviewFx?.play('hailan_landing', h);
        break;
      case 'dash_wave': case 'glide_volley': {
        const target = this.nearest(h,8);
        if (target) h.face = normalize(target.x-h.x,target.z-h.z);
        const glide = s.kind === 'glide_volley', time = p.iframe ?? .24;
        const trail = {dashDmg:p.dashDmg ?? p.bladeDmg, width:1.65, burstR:2.6,
          burstDmg:p.waveDmg ?? p.bladeDmg,knock:p.waveKnock ?? 2};
        this.dash = {t:time,dir:h.face,speed:(p.dist ?? p.glideDist + (g.bless.has('bless04_a') ? 2 : 0))/time,p:trail,hit:new Set(),h};
        this.iframe = Math.max(this.iframe,time);
        if (glide) for (let i=0;i<p.blades;i++) {
          const a = Math.atan2(h.face.x,h.face.z)+(i-(p.blades-1)/2)*.19;
          g.projectiles.spawn({team:'hero',x:h.x,z:h.z,dir:{x:Math.sin(a),z:Math.cos(a)},
            speed:15,range:9,r:.28,dmg:p.bladeDmg,color:h.color,hero:h,meta:o});
        }
        break;
      }
      case 'dash_burst': { const t = this.nearest(h, 8); if (t) h.face = normalize(t.x - h.x, t.z - h.z); this.dash = { t: p.time, dir: { ...h.face }, speed: p.dist / p.time, p, hit: new Set(), h }; this.iframe = Math.max(this.iframe, p.iframe); break; }
      case 'spin_aoe': circle(p.r, p.dmg, { burn: p.burnDps ? { dps: p.burnDps, sec: p.burnSec } : null, knock: 4 }); break;
      case 'stomp': circle(p.r, p.dmg, { stun: p.stun, knock: 3 }, 'quake'); g.shake(0.4); break;
      case 'chain': {
        g.stage?.tides?.chain?.(h);
        let from = h, dmg = p.dmg; const hit = new Set();
        for (let i = 0; i < p.jumps + (g.bless.has('bless02_b') ? 1 : 0); i++) {
          const t = g.foes.filter((f) => !f.dead && !hit.has(f) && Math.hypot(f.x - from.x, f.z - from.z) <= (i === 0 ? p.range : p.hop)).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
          if (!t) break;
          hit.add(t);
          if (!g.fx.team?.lightning(from, t, i)) g.fx.bolt(from, t);
          this.dealDamage(t, dmg, { ...o, stun: p.stun, knock: 2, dir: normalize(t.x - from.x, t.z - from.z) });
          dmg *= p.decay; from = t;
        }
        break;
      }
      case 'heal_zone': {
        const pos = { x: h.x, z: h.z };
        const zr = p.r + (g.bless.has('bless06_d') ? 0.6 : 0);
        const mesh = g.fx.healMagic(pos, zr, p.sec, 'zone');
        if (s.id === 'baizhi_healzone' && !g.fx.ink) g.reviewFx?.play('baizhi_zone', pos, {size:Math.min(zr, 2.65)});
        g.stage?.tides?.purify(h, zr);
        this.zones.push({ x: h.x, z: h.z, r: zr, t: p.sec, p, mesh, acc: 0, mesh2: null });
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
      case 'self_heal': this.heal(h, h.maxHp * p.healPct); h.dot = null; if (!handoff) g.fx.healMagic(h, 1.8, .82, 'mend'); break;
      default: this.rock.cast(s, h);
    }
    if (!g.reduceMotion && !handoff) g.fx.team?.signature?.trigger(h,s);
  }

  updateDash(dt) {
    const d = this.dash, h = this.active, g = this.g;
    d.t -= dt;
    this.move(h, d.dir.x * d.speed * dt, d.dir.z * d.speed * dt);
    for (const f of g.foes) if (!f.dead && !d.hit.has(f) && Math.hypot(f.x - h.x, f.z - h.z) <= f.radius + d.p.width / 2 + 0.3) { d.hit.add(f); this.dealDamage(f, d.p.dashDmg, { skill: true, knock: d.p.knock, dir: d.dir }); }
    if (d.t <= 0) {
      this.dash = null;
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: d.p.burstR }, h, h.face, f, f.radius)) this.dealDamage(f, d.p.burstDmg, { skill: true, knock: d.p.knock, dir: normalize(f.x - h.x, f.z - h.z), heavy: true, onomatopoeia: 'ono_hong' });
      if (!g.fx.team?.shock(h, d.p.burstR, 'dash_burst')) g.fx.disc(h.x, h.z, d.p.burstR, h.color, 0.3);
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
        this.healBaizhi(h, h.maxHp * z.p.healPctPerSec * dt * (onField ? 1 : z.p.offFieldRatio));
        if (onField && z.p.cleanse) h.dot = null;
      }
      if (z.t <= 0) { z.mesh.remove(); return false; }
      return true;
    });
  }

  // ---------- 大招、合力技與切換 ----------
  /** 換人兩秒內可另按合力，永遠不替換個人共鳴。 */
  bondFor() {
    const g = this.g, B = g.data.resonance.bonds, ls = this.lastSwitch;
    if (!ls || g.time - ls.at > B.trigger.windowAfterTagInSec) return null;
    const pair = [ls.from, this.active.id];
    const b = B.list.find((x) => x.heroes.length === 2 && x.heroes.every((id) => pair.includes(id)));
    return b && g.save.bondUnlocked(b.id) ? b : null;
  }

  tryUlt(useBond = false) {
    if (this.form?.on) return;
    const g = this.g, h = this.active, bond = useBond && this.bondFor();
    if (useBond && !bond) return;
    const u = bond || h.def.ult, cost = bond ? g.data.resonance.bonds.trigger.meterCost : u.cost;
    if (g.meter < cost) { g.hud?.toast(t('hud.meterNotFull')); return; }
    if (!g.evaluating) g.meter -= cost;
    this.skillHits = 0; this.bf.feather('ult'); this.rock?.stop();
    if (!bond && !g.evaluating) g.overdrive.gain(h.id, g.data.resonance.overdrive.gain.ultCast);
    const sec = bond ? 0.8 : u.params.castSec;
    h.artCue = { name: 'ult', sec, miracle: !bond && u.kind === 'miracle' };
    this.cast = { t: sec, ult: u, hero: h, bond: !!bond }; this.castLock = sec + 0.1;
    this.iframe = Math.max(this.iframe, (bond ? sec : (u.params.invulnSec ?? sec)) + 0.1);
    g.fx?.ultimates?.begin(this.cast);
    if (!bond && h.id === 'shenting' && u.id === 'shenting_ult') g.fx?.warmShentingResonance?.();
    g.pres.cutIn({ heroId: h.id, name: u.nameKey && hasKey(u.nameKey) ? t(u.nameKey) : u.nameZh,
      resonance: bond ? { heroes: bond.heroes, key: bond.id } : null,
      color: h.css, sec: u.cutIn.sec, impactSound: true, portrait: u.cutIn.portrait, artKey: bond ? null : heroUltArtKey(h.id) });
    g.pres.impact({ ...u.impactFrame, local:true, invert:false });
    g.ono(u.onomatopoeia, h, 'heroUlt');
  }

  finishUlt(cast) {
    const { ult, hero: h, bond } = cast;
    const g = this.g, p = ult.params;
    const animated = g.fx.ultimates?.release(cast);
    g.shake(0.6);
    g.audio?.playRef(bond ? 'sfx_hero_atk_heavy' : ult.id);
    if (!bond && h.id === 'shenting' && ult.id === 'shenting_ult') g.fx?.shentingResonance?.(h.x, h.z);
    const circle = (r, dmg, o) => { for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, h, h.face, f, f.radius)) this.dealDamage(f, dmg, { skill: true, ult: true, dir: normalize(f.x - h.x, f.z - h.z), ...o }); if (!animated) g.fx.disc(h.x, h.z, r, h.color, 0.4); };
    if (bond) this.finishBond(ult, h, circle, animated);
    else if (ult.kind === 'miracle') {
      for (const ally of this.heroes) {
        if (ally.alive) this.heal(ally,ally.maxHp*p.healPct);
        else { ally.alive=true; ally.hp=ally.maxHp*p.reviveAllPct; }
        ally.dot=null;
      }
      this.iframe=Math.max(this.iframe,p.invulnSec);
      g.stage?.tides?.purify(h,6);
    } else if (ult.kind === 'tidal_wave') {
      for (const f of g.foes) if (!f.dead && hitShape({shape:'rect',len:p.len,w:p.w},h,h.face,f,f.radius))
        this.dealDamage(f,p.dmg,{skill:true,ult:true,knock:p.knock,dir:h.face,heavy:true});
      if (!animated || !g.fx.ultimates?.signature) for (let i=1;i<=p.len;i+=2) g.fx.disc(h.x+i*h.face.x,h.z+i*h.face.z,p.w/2,h.color,.4);
    }
    else if (ult.kind === 'fortress') this.rock.fortress(h, p);
    else if (ult.kind === 'leap_slam') circle(p.r, p.dmg, { burn: { dps: p.burnDps, sec: p.burnSec }, knock: 8, heavy: true });
    else if (ult.kind === 'multi_bolt') {
      g.stage?.tides?.chain?.(h);
      const pool = g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= p.range);
      for (let i = 0; i < p.bolts && pool.length; i++) { const t = pool[i % pool.length]; if (t.dead) continue; if (!g.fx.ink) g.fx.bolt({ x: t.x, z: t.z - 5 }, t, 0xffffff, 0.3); this.dealDamage(t, p.dmg, { skill: true, ult: true, stun: p.stun }); }
    } else if (ult.kind === 'heal_storm') {
      for (const o of this.heroes) this.healBaizhi(o, o.maxHp * p.healPct);
      h.dot = null; g.overdrive.purify(p.overdriveMinus); g.stage?.tides?.purify(h, 6); g.fx.healMagic(h, 6, 1.28, 'storm');
      const pool = g.foes.filter((f) => !f.dead && Math.hypot(f.x - h.x, f.z - h.z) <= 10);
      for (let i = 0; i < p.orbs && pool.length; i++) { const t = pool[i % pool.length]; if (!t.dead) this.dealDamage(t, p.orbDmg, { skill: true, ult: true }); }
    }
    if (!bond && h.alive && g.data.resonance.beastForm?.kits[h.id]) this.form?.start(h);
    if (g.bless?.has('bless08_b')) g.addMeter(!bond && h.id === 'yueli' ? 25 : 15, true);
  }

  /** 合力技：圓形（r）或長條（len、w）傷害，外加淨化、全隊治療、失控度淨化。 */
  finishBond(b, h, circle, animated) {
    const g = this.g, p = b.params, o = { burn: p.burnDps ? { dps: p.burnDps, sec: p.burnSec } : null, stun: p.stun, knock: p.knock ?? 6, heavy: true, onomatopoeia: b.onomatopoeia };
    if (p.len) {
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'rect', len: p.len, w: p.w }, h, h.face, f, f.radius)) this.dealDamage(f, p.dmg, { skill: true, ult: true, dir: h.face, ...o });
      if (!animated) g.fx.disc(h.x + h.face.x * p.len / 2, h.z + h.face.z * p.len / 2, p.w, h.color, 0.4);
    } else circle(p.r, p.dmg, o);
    if (p.cleanse) for (const x of this.heroes) x.dot = null;
    if (p.partyHealPct) for (const x of this.heroes) this.heal(x, x.maxHp * p.partyHealPct);
    if (p.overdrivePurify) g.overdrive.purify(p.overdrivePurify);
    g.hud.toast(b.nameZh);
  }

  switchNext() { const n = this.nextAlive(); if (n >= 0) this.switchTo(n); }

  switchTo(i, forced = false) {
    if (i === this.idx || !this.heroes[i].alive) return;
    if (!forced && (this.switchCd > 0 || this.form?.on)) return;
    this.form?.stop();
    const g = this.g, from = this.active, to = this.heroes[i];
    const seals = g.fx.ultimates?.signature ?? g.fx.team?.signature;
    if (from.id==='yueli' && seals) seals.beam = null;
    from.mesh.visible = false;
    to.x = from.x; to.z = from.z; to.face = from.face; to.vx = to.vz = 0;
    from.artCue = null; to.artCue = null; to.artSpeed = 0; to.artFacing = null;
    this.idx = i; to.mesh.visible = true;
    this.switchCd = g.evaluating ? 0 : this.common.switchCd * (1 - g.bless.cdr('switch')); this.tagT = this.common.tagIn.iframe;
    this.iframe = Math.max(this.iframe, this.common.tagIn.iframe);
    this.dodge = null; this.atkLock = 0; this.skillHits = 0;
    this.lastSwitch = { at: g.time, from: from.id };
    this.bf.onSwitch(from, to);
    const tag = to.def.skills.find((s) => s.slot === 'tagIn');
    if (tag) this.runSkill(tag, to, { tagIn: true });
    if (g.fx.team?.handoff) g.fx.team.handoff(from, to, tag);
    else g.fx.disc(to.x, to.z, 1.2, to.color, 0.25);
    setTimeout(() => { this.tagT = 0; }, this.common.tagIn.iframe * 1000);
  }
}
