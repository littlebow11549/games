// 精靈祝福的狀態與規則（data/combat/blessings.json）：三選一、稀有度、疊加、欄位互斥與上限。
// 純邏輯，不碰 DOM／three；效果由 bless-fx.js 套到戰鬥上。
export const RARITY = ['common', 'rare', 'legendary'];
export const SLOT_BOUND = ['attack', 'skill', 'dodge', 'tagIn', 'ult'];

export class BlessingState {
  constructor(data, rng = Math.random) {
    this.d = data; this.rng = rng; this.owned = new Map();
    this.byId = new Map();
    for (const sp of data.spirits) for (const b of sp.blessings) this.byId.set(b.id, { ...b, spirit: sp });
    this.duos = new Map(data.duos.map((x) => [x.id, x]));
  }
  clear() { this.owned.clear(); }
  get ids() { return [...this.owned.keys()]; }
  has(id) { return this.owned.has(id); }
  level(id) { return this.owned.get(id)?.level ?? 0; }
  valueOf(b, rarity, level) { return b.values[rarity] + (b.perLevel ?? 0) * (level - 1); }
  /** 目前數值；沒有就是 0；雙精靈和鳴回傳 1。 */
  v(id) { const o = this.owned.get(id); if (!o) return 0; const b = this.byId.get(id); return b ? this.valueOf(b, o.rarity, o.level) : 1; }
  ownedSpirits() { const s = new Set(); for (const id of this.owned.keys()) { const b = this.byId.get(id); if (b) s.add(b.spirit.id); } return s; }

  // ---------- 疊加後的數值類別（同類相加並套上限，不同類相乘由呼叫端處理） ----------
  get caps() { return this.d.stacking.caps; }
  dmgTakenMul() { return 1 - Math.min(this.caps.dmgTakenReduction, this.v('bless08_c') / 100); }
  moveBonus(inWater = false) { return Math.min(this.caps.moveSpeedBonus, this.v('bless04_b') / 100 + (inWater && this.has('bless02_c') ? 0.1 : 0)); }
  cdr(kind) { const id = { dodge: 'bless04_a', switch: 'bless05_b' }[kind]; return Math.min(this.caps.cooldownReduction, this.v(id) / 100); }
  dotMul() { return 1 - Math.min(this.caps.dotReduction, this.v('bless04_c') / 100); }
  healMul() { return 1 + this.v('bless06_d') / 100; }
  maxHpMul() { return 1 + this.v('bless05_c') / 100; }

  // ---------- 三選一 ----------
  /** 依權重抽稀有度；值為 0 的稀有度不出現；每超過 3 的房間強度讓傳說權重加 legendaryBonusPerIntensityAbove3。 */
  rollRarity(b, { intensity = 3, minRarity = 'common' } = {}) {
    const r = this.d.rarity, floor = RARITY.indexOf(minRarity);
    let tiers = r.tiers.filter((t) => b.values[t.id] > 0 && RARITY.indexOf(t.id) >= floor);
    if (!tiers.length) tiers = r.tiers.filter((t) => b.values[t.id] > 0);
    const w = (t) => t.weight + (t.id === 'legendary' ? Math.max(0, intensity - 3) * r.legendaryBonusPerIntensityAbove3 : 0);
    let x = this.rng() * tiers.reduce((a, t) => a + w(t), 0);
    for (const t of tiers) { x -= w(t); if (x < 0) return t.id; }
    return tiers[tiers.length - 1].id;
  }

  /** 這張卡被選走後的等級與稀有度（同一個祝福：等級 +1 至上限；更高稀有度保留等級、換基礎值）。 */
  project(b, rarity) {
    const o = this.owned.get(b.id);
    if (!o) return { level: 1, rarity };
    if (RARITY.indexOf(rarity) > RARITY.indexOf(o.rarity)) return { level: o.level, rarity };
    return { level: Math.min(this.d.stacking.maxLevel, o.level + 1), rarity: o.rarity };
  }

  makeCard(b, rarity) {
    const p = this.project(b, rarity), value = this.valueOf(b, p.rarity, p.level);
    const clash = SLOT_BOUND.includes(b.slot) ? this.ids.map((i) => this.byId.get(i)).find((x) => x && x.slot === b.slot && x.id !== b.id) : null;
    return { id: b.id, spiritId: b.spirit.id, spirit: b.spirit.nameZh, ability: b.spirit.abilityZh, slot: b.slot, name: b.nameZh, desc: b.descZh.replace('{v}', String(value)), rarity: p.rarity, level: p.level, value,
      replaces: clash ? { id: clash.id, name: clash.nameZh } : null, interactions: (b.interactions ?? []).map((x) => ({ hero: x.hero, skill: x.skill, desc: x.descZh })), duo: false };
  }

  /** 還有升級空間或沒拿過的祝福才會出現。 */
  offerable(b) {
    const o = this.owned.get(b.id);
    if (o && o.level >= this.d.stacking.maxLevel) { const top = RARITY.filter((r) => b.values[r] > 0).pop(); if (RARITY.indexOf(o.rarity) >= RARITY.indexOf(top)) return false; }
    return RARITY.some((r) => b.values[r] > 0);
  }

  /** 房間 bless.pool 的精靈優先，不足 3 張從其他精靈補；三張來自不同精靈；符合條件時換一張成雙精靈和鳴（傳說）。 */
  offer(pool = [], opt = {}) {
    const n = this.d.offer.cards;
    const order = [...new Set(pool)].filter((id) => this.d.spirits.some((s) => s.id === id));
    const rest = this.d.spirits.map((s) => s.id).filter((id) => !order.includes(id));
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const cards = [];
    for (const sid of [...order, ...rest]) {
      if (cards.length >= n) break;
      const sp = this.d.spirits.find((s) => s.id === sid);
      const list = sp.blessings.map((b) => this.byId.get(b.id)).filter((b) => this.offerable(b));
      if (!list.length) continue;
      const b = list[Math.floor(this.rng() * list.length)];
      cards.push(this.makeCard(b, this.rollRarity(b, opt)));
    }
    const have = this.ownedSpirits();
    const duo = this.d.duos.find((x) => !this.owned.has(x.id) && x.requires.every((s) => have.has(s)));
    if (duo && cards.length) cards[cards.length - 1] = { id: duo.id, spiritId: null, spirit: duo.nameZh, ability: '', slot: 'duo', name: duo.nameZh, desc: duo.descZh, rarity: 'legendary', level: 1, value: 1, replaces: null, interactions: [], duo: true };
    return cards;
  }

  /** 選定。欄位互斥的舊祝福被取代（回傳 replaced）。 */
  pick(card) {
    if (card.duo) { this.owned.set(card.id, { rarity: 'legendary', level: 1 }); return { replaced: null }; }
    let replaced = null;
    if (SLOT_BOUND.includes(card.slot) && !this.owned.has(card.id)) {
      for (const id of this.ids) { const x = this.byId.get(id); if (x && x.slot === card.slot) { this.owned.delete(id); replaced = id; } }
    }
    this.owned.set(card.id, { rarity: card.rarity, level: card.level });
    return { replaced };
  }
}
