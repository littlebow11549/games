// 祝福效果：把 BlessingState（g.bless）的數值套到戰鬥。Party／Stage／Projectiles 只呼叫這裡的掛鉤。
// 數值全部來自 blessings.json；資料沒寫的細節（蹄波傷害比例、長躍倍率等）集中在 TUNE，回報時列給中央。
import { hitShape, normalize } from './shapes.js';
import { COLORS } from '../core/config.js';
import { t } from '../core/i18n.js';

export const FOE_STATUS_SECONDS = Object.freeze({ wet: 4, poison: 3, mark: 6 });

const TUNE = { hoofWaveR: 2, hoofWaveFrac: 0.5, leapMul: 1.5, rockR: 1.5, rockDelay: 0.6, ridgeLen: 6, ridgeSec: 4, ridgeW: 0.8, groundR: 2.5, diveR: 2, diveDmg: 20, poisonStacks: 3, stoneRadius: 1.2, boostMul: 1.3, supplyHeal: 0.05, tagDashDist: 3, tagMemory: 3, beatGap: 1.0 };

const segDist = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2));
  return Math.hypot(p.x - (a.x + dx * k), p.z - (a.z + dz * k));
};

export class BlessFx {
  constructor(g) { this.g = g; this.reset(); }
  get b() { return this.g.bless; }
  get party() { return this.g.party; }
  get ink() { return this.g.reduceMotion ? null : this.g.fx?.ink ?? null; }

  reset() {
    for (const r of this.ridges ?? []) r.tel?.remove();
    Object.assign(this, { songT: 0, hitCount: 0, dodgeAt: -99, dodgePos: null, dodgeDir: null, chain: 0, chainAt: -99, afterDodgeT: 0, feathers: new Set(), featherBonus: 0, teamT: 0, teamV: 0, ridges: [], lethalUsed: false, reviveUsed: false, timers: [], speedT: 0 });
  }

  update(dt) {
    this.songT -= dt; this.afterDodgeT -= dt; this.teamT -= dt; this.speedT -= dt;
    this.timers = this.timers.filter((x) => { x.t -= dt; if (x.t <= 0) { x.fn(); return false; } return true; });
    this.ridges = this.ridges.filter((r) => { r.t -= dt; if (r.t <= 0) { r.tel?.remove(); return false; } return true; });
  }
  later(sec, fn) { this.timers.push({ t: sec, fn }); }
  dodgeAgo() { return this.g.time - this.dodgeAt; }
  refresh() { // 全隊最大 HP
    const m = this.b.maxHpMul();
    for (const h of this.party.heroes) { const nm = Math.round(h.def.stats.hp * m), d = nm - h.maxHp; h.maxHp = nm; if (d > 0 && h.alive) h.hp += d; }
  }

  // ---------- 傷害修正 ----------
  /** 回傳 { mul, add }：套在這次我方傷害上。 */
  dealMod(foe, o) {
    const b = this.b; let mul = 1, add = 0;
    if (o.lastHit && b.has('bless01_a')) mul *= 1 + b.v('bless01_a') / 100;
    if (b.has('bless01_c') && this.songT <= 0) { add += b.v('bless01_c'); this.songT = this.g.evaluating ? 0 : 8; this.ink?.star?.('light', foe.x, 1.1, foe.z, 1.3, { n: 13 }); this.ink?.ring?.('light', foe.x, foe.z, 1.2); if (b.has('duo01')) this.feather('song'); }
    if (o.tagIn) {
      if (b.has('bless01_d') && this.dodgeAgo() <= 1) mul *= 1 + b.v('bless01_d') / 100;
      if (b.has('bless05_a') && this.dodgeAgo() <= 1.5) mul *= 1 + b.v('bless05_a') / 100;
      if (b.has('bless03_d') && foe.marked > 0) mul *= 1 + b.v('bless03_d') / 100;
    }
    if (this.afterDodgeT > 0 && b.has('bless04_b')) { mul *= TUNE.boostMul; this.afterDodgeT = 0; }
    if (this.featherBonus > 0) { add += this.featherBonus; this.featherBonus = 0; }
    if (this.teamT > 0) mul *= 1 + this.teamV / 100;
    if (o.ult && b.has('bless08_b')) mul *= 1 + b.v('bless08_b') / 100;
    if (b.has('bless02_c') && this.inWater(this.party.active)) mul *= 1 + b.v('bless02_c') / 100;
    if (o.skillId === 'shenting_chain' && foe.wet > 0 && b.has('bless02_b')) mul *= 1.35;
    return { mul, add };
  }

  /** 命中之後：濕潤、中毒、標記、落石計數。 */
  afterHit(foe, o, h) {
    const b = this.b, g = this.g;
    const atk = !o.skill && !o.tagIn && !o.ult;
    if (atk && b.has('bless02_b')) { foe.wet = FOE_STATUS_SECONDS.wet; foe.wetSlow = b.v('bless02_b') / 100; if (h.id === 'shenting' && o.attackId === 'shenting_atk') foe.stun = Math.max(foe.stun, 0.2); }
    if (atk && b.has('bless07_c')) foe.poison = { dps: b.v('bless07_c'), stacks: Math.min(TUNE.poisonStacks, (foe.poison?.stacks ?? 0) + 1), t: FOE_STATUS_SECONDS.poison, acc: foe.poison?.acc ?? 0 };
    if (o.skill && b.has('bless03_d')) foe.marked = FOE_STATUS_SECONDS.mark;
    if (b.has('bless03_b') && ++this.hitCount % 5 === 0) {
      const p = { x: foe.x, z: foe.z }, dmg = b.v('bless03_b');
      const tel = g.fx.telegraph({ shape: 'circle', r: TUNE.rockR }, () => p, () => ({ x: 0, z: 1 }), TUNE.rockDelay, COLORS.ally);
      this.ink?.meteor?.(p.x, p.z, TUNE.rockR, TUNE.rockDelay);
      this.later(TUNE.rockDelay, () => { tel.remove(); for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: TUNE.rockR }, p, { x: 0, z: 1 }, f, f.radius)) f.hurt(dmg * g.mods.dmgMul, { quiet: false }); });
    }
  }

  // ---------- 普攻、閃避、技能、切換 ----------
  /** 連段最後一擊的蹄波。 */
  attackWave(h, hit, last) {
    const b = this.b, g = this.g;
    if (!last || !b.has('bless01_a')) return;
    const c = { x: h.x + h.face.x * 1.5, z: h.z + h.face.z * 1.5 }, dmg = hit.dmg * TUNE.hoofWaveFrac * (1 + b.v('bless01_a') / 100);
    const burn = h.id === 'weiyan', r = TUNE.hoofWaveR + (h.id === 'shipo' ? 1 : 0);
    for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, c, h.face, f, f.radius)) { f.hurt(dmg * g.mods.dmgMul); if (burn) f.burn = { dps: 6, t: 3, acc: 0 }; }
    if (this.ink?.hoof) this.ink.hoof(h.id, c.x, c.z, r); else g.fx.disc(c.x, c.z, r, h.color, 0.25);
  }

  dodgeStart(h, base) {
    const b = this.b, g = this.g;
    this.chain = g.time - this.chainAt <= TUNE.beatGap ? this.chain + 1 : 1;
    const leap = b.has('bless01_b') && this.chain >= 3; if (leap) { this.chain = 0; this.ink?.hoof?.('light', h.x, h.z, 1.5); }
    this.dodgeAt = g.time; this.feather('dodge');
    return { distMul: (1 + b.v('bless01_b') / 100) * (leap ? TUNE.leapMul : 1), iframeAdd: (leap ? 0.2 : 0) + (b.has('bless07_a') ? b.v('bless07_a') : 0), cdMul: 1 - b.cdr('dodge') };
  }
  /** 閃避途中可轉向一次（耳鼠）。 */
  redirect(dodge, mv, ml) {
    if (!this.b.has('bless04_a') || dodge.turned || ml < 0.3) return;
    const n = normalize(mv.x, mv.z);
    if (n.x * dodge.dir.x + n.z * dodge.dir.z < 0.7) { dodge.dir = n; dodge.turned = true; }
  }
  dodgeEnd(h) {
    const b = this.b, g = this.g;
    this.dodgeAt = g.time; this.chainAt = g.time; this.dodgePos = { x: h.x, z: h.z }; this.afterDodgeT = 1;
    if (b.has('bless07_a')) {
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: TUNE.diveR }, h, h.face, f, f.radius)) f.hurt(TUNE.diveDmg * g.mods.dmgMul);
      if (this.ink?.hoof) this.ink.hoof(h.id, h.x, h.z, TUNE.diveR); else g.fx.ring(h.x, h.z, TUNE.diveR, h.color);
      if (b.has('duo02')) this.addRidge(h, h.face);
    }
  }
  /** 技能鍵技能施放後：水脊、翻地、五羽。 */
  skillCast(s, h) {
    const b = this.b, g = this.g;
    this.feather(s.slot === 'dodge' ? 'dodgeSkill' : 'skill');
    if (b.has('bless02_a')) this.addRidge({ x: h.x + h.face.x * 2, z: h.z + h.face.z * 2 }, h.face, 1 + b.v('bless02_a') / 100 * (h.id === 'hailan' ? 1.5 : 1));
    if (b.has('bless06_c')) {
      const dmg = b.v('bless06_c');
      for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: TUNE.groundR }, h, h.face, f, f.radius)) { f.hurt(dmg * g.mods.dmgMul); f.stun = Math.max(f.stun, 0.5); }
      if (this.ink?.quake) this.ink.quake(h.x, h.z, TUNE.groundR, false); else g.fx.disc(h.x, h.z, TUNE.groundR, 0xc9a56b, 0.3);
    }
  }
  onSwitch(from, to) {
    const b = this.b, g = this.g, p = this.party;
    this.feather('tagin');
    const recent = this.dodgeAgo() <= TUNE.tagMemory;
    if (b.has('bless03_a') && this.dodgePos && recent) {
      const a = { x: from.x, z: from.z }, c = this.dodgePos, dmg = b.v('bless03_a') * (b.has('duo03') ? 2 : 1);
      if (g.canWalk(c.x, c.z, to.radius * 0.8, to)) { to.x = c.x; to.z = c.z; }
      for (const f of g.foes) if (!f.dead && segDist(f, a, c) <= TUNE.stoneRadius + f.radius) f.hurt(dmg * g.mods.dmgMul);
      if (this.ink?.stones) this.ink.stones(a, c); else g.fx.bolt(a, c, 0xc9a56b);
    }
    if (b.has('bless05_a') && this.dodgeAgo() <= 1.5 && this.dodgeDir) { this.ink?.launch?.(to.id, to.x, to.z, this.dodgeDir); p.move(to, this.dodgeDir.x * TUNE.tagDashDist, this.dodgeDir.z * TUNE.tagDashDist); }
    if (b.has('bless05_d')) g.addMeter(b.v('bless05_d'));
    if (b.has('bless08_d')) { this.teamT = 3; this.teamV = b.v('bless08_d'); }
  }
  /** 五種不同行動點亮五羽：淨化全隊並讓下一擊追加傷害。 */
  feather(kind) {
    const b = this.b;
    if (!b.has('bless08_a')) return;
    this.feathers.add(kind);
    if (this.feathers.size >= 5) { this.feathers.clear(); this.featherBonus = b.v('bless08_a'); for (const h of this.party.heroes) h.dot = null; this.g.hud.toast(t('bless.feathers')); this.ink?.plumes?.(this.party.active); }
  }

  // ---------- 生存 ----------
  /** 致命傷時：精衛留 1 HP、鯥復活。回傳 true 表示擋下。 */
  rescue(h) {
    const b = this.b;
    if (b.has('bless03_c') && !this.lethalUsed) { this.lethalUsed = true; h.hp = 1 + h.maxHp * b.v('bless03_c') / 100; this.party.iframe = Math.max(this.party.iframe, 1); this.g.hud.toast(t('bless.lethal')); this.ink?.rebirth?.('water', h); return true; }
    if (b.has('bless07_b') && !this.reviveUsed) { this.reviveUsed = true; h.hp = h.maxHp * b.v('bless07_b') / 100; this.party.iframe = Math.max(this.party.iframe, 1); this.g.hud.toast(t('bless.revive')); this.ink?.rebirth?.('jade', h); return true; }
    return false;
  }
  roomEnter() { this.lethalUsed = false; }
  roomClear() { const v = this.b.v('bless06_b'); if (v) for (const h of this.party.heroes) this.party.heal(h, h.maxHp * v / 100, true); }
  foeDead(f) {
    const v = this.b.v('bless06_a');
    if (v && Math.random() * 100 < v) this.g.stage?.dropSupply(f.x, f.z);
  }
  /** 補給碎片被撿起。 */
  supplyPicked() {
    for (const h of this.party.heroes) this.party.heal(h, h.maxHp * TUNE.supplyHeal, true);
    if (this.b.has('duo04')) { for (const h of this.party.heroes) h.dot = null; this.speedT = 2; }
  }
  speedMul(h) { return 1 + this.b.moveBonus(this.inWater(h)) + (this.speedT > 0 ? 0.15 : 0); }

  // ---------- 水脊 ----------
  addRidge(c, dir, lenMul = 1) {
    const L = TUNE.ridgeLen * lenMul, perp = { x: -dir.z, z: dir.x };
    const a = { x: c.x - perp.x * L / 2, z: c.z - perp.z * L / 2 }, e = { x: c.x + perp.x * L / 2, z: c.z + perp.z * L / 2 };
    const tel = this.ink?.ridge?.(a, e, TUNE.ridgeSec) ?? this.g.fx.telegraph({ shape: 'rect', len: L, w: TUNE.ridgeW }, () => a, () => perp, 0.1, COLORS.ally);
    this.ridges.push({ a, b: e, t: TUNE.ridgeSec, tel });
  }
  inWater(h) { return this.ridges.some((r) => segDist(h, r.a, r.b) <= 1.2) || !!this.g.stage?.tides?.inWater(h); }
  /** 敵方投射物：被水脊擋下，或被閃避穿過時抵銷並回血。回傳 true＝移除。 */
  absorbs(p) {
    if (this.ridges.some((r) => segDist(p, r.a, r.b) <= TUNE.ridgeW)) { this.ink?.star?.('water', p.x, 1, p.z, .9); this.ink?.ring?.('water', p.x, p.z, .9, { life: .3 }); return true; }
    const h = this.party.active, v = this.b.v('bless02_d');
    if (v && this.party.dodge && Math.hypot(h.x - p.x, h.z - p.z) <= h.radius + p.r + 0.6) { this.party.heal(h, v, true); return true; }
    return false;
  }
}
