// Speech uses a bottom-center anchor. Reserve the boss name + HP strip,
// rather than raising bubbles over it or hiding either piece of information.
let controlRects = [], measuredAt = -Infinity;
// Buttons only move when the form, skills or window change, so measuring twice a second is enough.
function controls() {
  const now = performance.now();
  if (now - measuredAt > 500) {
    measuredAt = now;
    controlRects = [...document.querySelectorAll('#stick-base, .actions .act:not([hidden])')]
      .map(e => e.getBoundingClientRect()).filter(r => r.width);
  }
  return controlRects;
}
export function placeSpeech(el, anchor, boss = document.getElementById('boss-bar')) {
  const margin = 12, gap = 14;
  const width = el.offsetWidth, height = el.offsetHeight;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));
  let x = clamp(anchor.x, width / 2 + margin, innerWidth - width / 2 - margin);
  let y = clamp(anchor.y, height + margin, innerHeight - margin);
  if (boss && !boss.hidden && boss.getClientRects().length) {
    const r = boss.getBoundingClientRect();
    if (x + width / 2 > r.left - gap && x - width / 2 < r.right + gap &&
        y > r.top - gap && y - height < r.bottom + gap) {
      if (r.bottom + gap + height <= innerHeight - margin) y = r.bottom + gap + height;
      else if (r.top - gap - height >= margin) y = r.top - gap;
      // Short landscapes: use a free side if there isn't enough vertical room.
      else if (r.left - gap - width >= margin) x = r.left - gap - width / 2;
      else if (r.right + gap + width <= innerWidth - margin) x = r.right + gap + width / 2;
    }
  }
  // Lift the bubble above any control it would cover; one pass per control handles stacked buttons.
  const rects = controls();
  for (let pass = 0; pass < rects.length; pass++) {
    const hit = rects.find(r => x + width / 2 > r.left && x - width / 2 < r.right && y > r.top - 6 && y - height < r.bottom);
    if (!hit || hit.top - 6 - height < margin) break;
    y = hit.top - 6;
  }
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
}
