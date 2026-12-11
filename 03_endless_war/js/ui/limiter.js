// 少年漫畫演出的上限（data/combat/presentation.json global）。純邏輯，不碰 DOM，可在 node 測試。
export class FlashLimiter {
  constructor({ maxPerSecond = 3, minIntervalSec = 0.34 } = {}) { this.max = maxPerSecond; this.gap = minIntervalSec; this.times = []; }
  /** 允許黑白反轉一幀嗎？超過上限直接略過，不排隊補閃。 */
  tryFlash(now) {
    this.times = this.times.filter((t) => now - t < 1);
    const last = this.times[this.times.length - 1];
    if (this.times.length >= this.max || (last !== undefined && now - last < this.gap)) return false;
    this.times.push(now);
    return true;
  }
}

const PRIORITY = { bossUlt: 5, heroUlt: 4, guardBreak: 3, crit: 2, heavy: 1, normal: 0 };
export class OnoQueue {
  constructor({ maxOnScreen = 2, lifetimeSec = 0.6 } = {}) { this.max = maxOnScreen; this.life = lifetimeSec; this.items = []; }
  prune(now) { this.items = this.items.filter((i) => now - i.t < this.life); }
  /** 回傳 {accepted, replaced}；已滿時只在優先度較高時取代最舊的一個。 */
  push(now, item) {
    this.prune(now);
    const pr = PRIORITY[item.priority ?? 'normal'] ?? 0;
    if (this.items.length < this.max) { this.items.push({ ...item, t: now, pr }); return { accepted: true, replaced: null }; }
    const oldest = this.items.reduce((a, b) => (a.t <= b.t ? a : b));
    if (pr > oldest.pr) { this.items.splice(this.items.indexOf(oldest), 1); this.items.push({ ...item, t: now, pr }); return { accepted: true, replaced: oldest }; }
    return { accepted: false, replaced: null };
  }
}

export class CutInQueue {
  constructor({ minSec = 0.6, maxSec = 1.6 } = {}) { this.min = minSec; this.max = maxSec; this.queue = []; this.current = null; }
  clamp(sec) { return Math.min(this.max, Math.max(this.min, sec)); }
  push(c) { this.queue.push({ ...c, sec: this.clamp(c.sec ?? 1), left: this.clamp(c.sec ?? 1) }); }
  /** 回傳目前顯示的字卡；同一時間只有一張，其餘排隊。 */
  tick(dtReal, onStart) {
    if (this.current) { this.current.left -= dtReal; if (this.current.left <= 0) this.current = null; }
    if (!this.current && this.queue.length) { this.current = this.queue.shift(); onStart?.(this.current); }
    return this.current;
  }
  skip() { this.current = null; }
}
