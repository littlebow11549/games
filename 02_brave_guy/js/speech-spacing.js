// Taunt bubbles sit above a bottom-center anchor (see placeSpeech). Before a new
// enemy starts talking, make sure its bubble would not cover another bubble or
// the hero, so crowded fights keep the player character readable.
export const TAUNT_BOX = { w: 170, h: 46 };

export const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export function bubbleRect(anchor, box = TAUNT_BOX, pad = 6) {
  return { left: anchor.x - box.w / 2 - pad, right: anchor.x + box.w / 2 + pad, top: anchor.y - box.h - pad, bottom: anchor.y + pad };
}

// feet/head are screen points of the hero; halfWidth covers the body silhouette.
export function heroRect(feet, head, halfWidth = 30) {
  return { left: Math.min(feet.x, head.x) - halfWidth, right: Math.max(feet.x, head.x) + halfWidth, top: Math.min(feet.y, head.y), bottom: Math.max(feet.y, head.y) };
}

export function speechSlotFree(anchor, occupied = [], hero = null, box = TAUNT_BOX) {
  const r = bubbleRect(anchor, box);
  if (hero && overlaps(r, hero)) return false;
  return !occupied.some((o) => overlaps(r, o));
}
