// 減少動態與閃爍上限：閃爍每秒不超過 3 次（WCAG 2.3.1），預警邊框的脈動頻率也不超過 3 Hz。
export const MAX_FLASH_PER_SEC = 3;

export function prefersReducedMotion(win = globalThis, force = null) {
  if (force === true || force === false) return force;
  return Boolean(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/** 滑動一秒視窗內最多 max 次；超過就回傳 false，呼叫端略過這次閃爍 */
export function createFlashLimiter(max = MAX_FLASH_PER_SEC, now = () => performance.now()) {
  const stamps = [];
  return {
    allow() {
      const t = now();
      while (stamps.length && t - stamps[0] >= 1000) stamps.shift();
      if (stamps.length >= max) return false;
      stamps.push(t);
      return true;
    },
    get recent() { return stamps.length; },
  };
}

/** 0..1 的脈動；頻率上限 3 Hz（亮暗一次算一次） */
export function pulse(seconds, hz = 2.5) {
  const f = Math.min(hz, MAX_FLASH_PER_SEC);
  return Math.abs(Math.sin(Math.PI * f * seconds));
}
