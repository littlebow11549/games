// 存檔：正式與 ?dev=all 各用獨立鍵（data/combat/save-schema.json）。評測模式不寫紀錄。
const KEYS = { normal: 'endless_war.save.v1', dev: 'endless_war.dev.v1' };

export class Save {
  constructor(dev, storage = globalThis.localStorage) {
    this.dev = dev; this.storage = storage; this.key = dev ? KEYS.dev : KEYS.normal;
    this.data = { version: 1, settings: { difficulty: 'normal', reduceMotion: false, muted: false }, cleared: [], shards: [] };
    try { const raw = storage?.getItem(this.key); if (raw) this.data = { ...this.data, ...JSON.parse(raw) }; } catch { /* 壞檔重來 */ }
  }
  isUnlocked(stage, order) { return this.dev || stage === order[0] || this.data.cleared.includes(order[order.indexOf(stage) - 1]); }
  markClear(stage) { if (!this.data.cleared.includes(stage)) this.data.cleared.push(stage); this.flush(); }
  addShard(id) { if (!this.data.shards.includes(id)) this.data.shards.push(id); this.flush(); }
  flush() { try { this.storage?.setItem(this.key, JSON.stringify(this.data)); } catch { /* 無痕模式 */ } }
}
