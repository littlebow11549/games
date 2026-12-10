// 共用戰鬥規則：命中判定、傷害、命中停頓、擊退、共鳴值（合力技量表）。由灰模 proto/js/combat.js 搬入。
import { METER, COMMON } from './tuning.js';

/** 角度慣例：mesh.rotation.y = face，前方向量 = (cos face, -sin face) */
export const faceOf = (dx, dz) => Math.atan2(-dz, dx);
export const dirOf = (face) => ({ x: Math.cos(face), z: -Math.sin(face) });

export function targets(game) {
  const out = [];
  for (const e of game.enemies.list) if (e.alive && e.spawnT <= 0) out.push(e);
  const b = game.boss;
  if (b && b.hittable()) out.push(b);
  return out;
}

export function nearestTarget(game, x, z, maxDist, face, coneDeg) {
  let best = null, bd = maxDist * maxDist;
  const cosLimit = coneDeg ? Math.cos((coneDeg * Math.PI) / 360) : -2;
  const f = face !== undefined ? dirOf(face) : null;
  for (const t of targets(game)) {
    if (t.type === 'dummy' && game.phase !== 'start') continue;
    const dx = t.pos.x - x, dz = t.pos.z - z;
    const d2 = dx * dx + dz * dz - t.radius * t.radius;
    if (d2 > bd) continue;
    if (f) {
      const d = Math.sqrt(dx * dx + dz * dz) || 1;
      if ((dx * f.x + dz * f.z) / d < cosLimit) continue;
    }
    bd = d2; best = t;
  }
  return best;
}

export function inArc(game, x, z, face, range, arcDeg) {
  const f = dirOf(face);
  const cosLimit = Math.cos((arcDeg * Math.PI) / 360);
  return targets(game).filter((t) => {
    const dx = t.pos.x - x, dz = t.pos.z - z;
    const d = Math.hypot(dx, dz);
    if (d - t.radius > range) return false;
    if (d < t.radius + 0.3) return true;
    return (dx * f.x + dz * f.z) / d >= cosLimit;
  });
}

export function inRect(game, x, z, face, length, width) {
  const f = dirOf(face);
  return targets(game).filter((t) => {
    const dx = t.pos.x - x, dz = t.pos.z - z;
    const along = dx * f.x + dz * f.z;
    const side = Math.abs(-dx * f.z + dz * f.x);
    return along > -t.radius && along < length + t.radius && side < width / 2 + t.radius;
  });
}

export function inRadius(game, x, z, r) {
  return targets(game).filter((t) => Math.hypot(t.pos.x - x, t.pos.z - z) - t.radius <= r);
}

/** 對敵人造成傷害，並給出命中停頓、擊退、震動、粒子與數字 */
export function hitTarget(game, t, dmg, o = {}) {
  if (!t.alive) return 0;
  let kx = t.pos.x - (o.fromX ?? t.pos.x), kz = t.pos.z - (o.fromZ ?? t.pos.z);
  const kl = Math.hypot(kx, kz);
  if (kl > 1e-4) { kx /= kl; kz /= kl; } else { kx = 0; kz = 0; }
  const dealt = t.hurt(dmg, { kx, kz, knock: o.knock ?? 3, stun: o.stun });
  if (dealt <= 0) return 0;
  if (t.type !== 'dummy') {
    game.meter = Math.min(METER.max, game.meter + dealt * METER.perDamage);
    game.stats.dealt += dealt;
  }
  game.hitstop = Math.max(game.hitstop, o.stop ?? 0.04);
  if (o.shake) game.fx.shake(o.shake);
  const y = (t.height ?? 1.2) * 0.7;
  game.fx.burst(t.pos.x, y, t.pos.z, o.color ?? 0xffffff, o.particles ?? 6, 5);
  game.fx.number(t.pos.x, y + 0.6, t.pos.z, String(Math.round(dealt)), o.numCls || '');
  return dealt;
}

/** 對目前操控中的隊員造成傷害 */
export function hurtHero(game, dmg, o = {}) {
  const h = game.party.active;
  if (!h || !h.alive || game.god) return false;
  if (h.iframe > 0) return false;
  dmg *= game.diff?.enemyDmg ?? 1;
  h.hp -= dmg;
  h.iframe = COMMON.hurtIframe;
  h.flashT = 0.12;
  game.stats.hits++;
  game.meter = Math.min(METER.max, game.meter + METER.perHurt);
  if (o.dot) { h.dot = o.dot; h.dotT = o.dotTime ?? 3; }
  if (o.fromX !== undefined) {
    let kx = h.pos.x - o.fromX, kz = h.pos.z - o.fromZ;
    const l = Math.hypot(kx, kz) || 1;
    h.vel.x += (kx / l) * (o.knock ?? 5); h.vel.z += (kz / l) * (o.knock ?? 5);
  }
  game.hitstop = Math.max(game.hitstop, 0.05);
  game.fx.shake(o.shake ?? 0.35);
  game.fx.flash('#ff2a2a', 0.18);
  game.fx.number(h.pos.x, 2.1, h.pos.z, '-' + Math.round(dmg), 'hurt');
  if (h.hp <= 0) game.party.onDown(h);
  return true;
}
