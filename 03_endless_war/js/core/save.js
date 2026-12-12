// 存檔：正式與 ?dev=all 各用獨立鍵（data/combat/save-schema.json）。評測模式不寫紀錄。
const KEYS = { normal: 'endless_war.save.v1', dev: 'endless_war.dev.v1' };
const defaults = () => ({
  version: 1, seen: { cutscenes: [] }, cleared: [], shards: [], summons: { unlocked: [], equipped: [] }, bonds: { unlocked: ['bond_weiyan_shenting'] },
  settings: { difficulty: 'normal', reduceMotion: false, muted: false, bgmVolume: 0.8, sfxVolume: 0.9, lang: 'zh-Hant', storyAuto: false },
});

export class Save {
  constructor(dev, storage = globalThis.localStorage) {
    this.dev = dev; this.storage = storage; this.key = dev ? KEYS.dev : KEYS.normal;
    this.data = defaults();
    try {
      const raw = storage?.getItem(this.key);
      if (raw) { const d = JSON.parse(raw), base = this.data; this.data = { ...base, ...d, seen: { ...d.seen, cutscenes: Array.isArray(d.seen?.cutscenes) ? d.seen.cutscenes : [] }, settings: { ...base.settings, ...d.settings }, summons: { ...base.summons, ...d.summons }, bonds: { ...base.bonds, ...d.bonds } }; }
    } catch { /* 壞檔重來 */ }
  }
  get settings() { return this.data.settings; }
  isUnlocked(stage, order) { return this.dev || stage === order[0] || this.data.cleared.includes(order[order.indexOf(stage) - 1]); }
  bondUnlocked(id) { return this.dev || this.data.bonds.unlocked.includes(id); }
  unlockSummon(id) { if (!this.data.summons.unlocked.includes(id)) this.data.summons.unlocked.push(id); this.flush(); }
  markClear(stage) { if (!this.data.cleared.includes(stage)) this.data.cleared.push(stage); this.flush(); }
  addShard(id) { if (!this.data.shards.includes(id)) this.data.shards.push(id); this.flush(); }
  flush() { try { this.storage?.setItem(this.key, JSON.stringify(this.data)); } catch { /* 無痕模式 */ } }
}
