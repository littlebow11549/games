// 存檔：正式與 ?dev=all 各用獨立鍵（data/combat/save-schema.json）。評測模式不寫紀錄。
const KEYS = { normal: 'endless_war.save.v1', dev: 'endless_war.dev.v1' };
const defaults = () => ({
  version: 1, seen: { cutscenes: [] }, cleared: [], team: [], shards: [], duels: {}, summons: { unlocked: [], equipped: [] }, bonds: { unlocked: ['bond_weiyan_shenting'] },
  settings: { difficulty: 'normal', reduceMotion: false, muted: false, bgmVolume: 0.8, sfxVolume: 0.9, lang: 'zh-Hant', storyAuto: false, storySpeed: 1 },
});

export class Save {
  constructor(dev, storage = globalThis.localStorage) {
    this.dev = dev; this.storage = storage; this.key = dev ? KEYS.dev : KEYS.normal;
    this.data = defaults();
    try {
      const raw = storage?.getItem(this.key);
      if (raw) { const d = JSON.parse(raw), base = this.data; this.data = { ...base, ...d, seen: { ...d.seen, cutscenes: Array.isArray(d.seen?.cutscenes) ? d.seen.cutscenes : [] }, settings: { ...base.settings, ...d.settings }, summons: { ...base.summons, ...d.summons }, bonds: { ...base.bonds, ...d.bonds }, duels: { ...d.duels } }; }
    } catch { /* 壞檔重來 */ }
  }
  get settings() { return this.data.settings; }
  isUnlocked(stage, order) { return this.dev || stage === order[0] || this.data.cleared.includes(order[order.indexOf(stage) - 1]); }
  canEnter(id, progression) {
    if (!progression.stageOrder.includes(id)) return false;
    if (this.dev) return true;
    if (!this.isUnlocked(id, progression.stageOrder)) return false;
    const gate = progression.unlocks.find(u => u.id === 'u_hidden' && u.target === id);
    return !gate || (this.data.cleared.includes(gate.requires.stageClear) &&
      new Set(this.data.shards).size >= gate.requires.fragments);
  }
  // 未實裝迷宮的章節在故事結束時交付該關的碎片。與日後密室拾取共用同一個 ID。
  completeStory(id, progression) {
    if (this.dev || !this.canEnter(id, progression)) return;
    const fragment = progression.stages.find(s => s.id === id)?.fragment;
    if (fragment) this.addShard(fragment.replace(/^frag/, 'shard'));
    this.markClear(id);
  }
  /** 合力技依 progression.unlocks（type 'bond'）在過關時解鎖。舊存檔讀取時也走這裡補發；沒有戰鬥模型的角色組不成隊，不發。 */
  syncBonds(progression, playable = () => true) {
    const { cleared, bonds } = this.data;
    const added = progression.unlocks.filter(u => u.type === 'bond' && u.event !== 'start' && cleared.includes(u.stage) &&
      !bonds.unlocked.includes(u.target) && playable(u.target)).map(u => u.target);
    if (added.length) { bonds.unlocked.push(...added); this.flush(); }
    return added;
  }
  /** 地圖與撿取提示共用：已收集幾片、總數、已過關但缺片的關卡。 */
  shardProgress(progression) {
    const all = progression.fragments.map(f => ({ id: f.id.replace(/^frag/, 'shard'), stage: f.stage }));
    const missing = all.filter(f => !this.data.shards.includes(f.id));
    return { have: all.length - missing.length, total: all.length, ids: all.map(f => f.id), missing: missing.map(f => f.stage).filter(s => this.data.cleared.includes(s)) };
  }
  // ---------- 決戰進度：到過決戰的關卡下次可直接從決戰開始；losses 是同一場的連敗次數。 ----------
  duel(id) { return this.data.duels[id] ?? {}; }
  reachDuel(id, stats) {
    if (this.dev || this.data.cleared.includes(id)) return;
    this.data.duels[id] = { ...this.duel(id), ready: true, stats: stats ?? null }; this.flush();
  }
  countDuel(key, won) {
    if (won) delete this.duel(key).losses;
    else this.data.duels[key] = { ...this.duel(key), losses: (this.duel(key).losses ?? 0) + 1 };
    this.flush();
  }
  bondUnlocked(id) { return this.dev || this.data.bonds.unlocked.includes(id); }
  unlockSummon(id) { if (!this.data.summons.unlocked.includes(id)) this.data.summons.unlocked.push(id); this.flush(); }
  markClear(stage) {
    if (!this.data.cleared.includes(stage)) this.data.cleared.push(stage);
    delete this.duel(stage).ready; delete this.duel(stage).stats;
    this.onClear?.(stage); this.flush();
  }
  addShard(id) { if (!this.data.shards.includes(id)) this.data.shards.push(id); this.flush(); }
  flush() { try { this.storage?.setItem(this.key, JSON.stringify(this.data)); } catch { /* 無痕模式 */ } }
}
