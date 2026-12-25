// Wind, falls, lightning and cover rules shared by the storm-city and thunder-tower mazes.
// The owner provides: s (stage), map, data {wind, fall}, solids, blocks, gust, strikes, gustT and flip.
import { t } from '../core/i18n.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const flies = f => f.id === 'enemy05';
export const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
export const bearing = (h, p) => arrows[(8 + Math.round(Math.atan2(p.z - h.z, p.x - h.x) * 4 / Math.PI)) % 8] + ' ' + Math.ceil(distance(h, p)) + ' m';

/** Where to head for room `to`: the first doorway (or what `step` returns) on the open route. */
export function firstStep(map, open, from, to, step = (l, forward) => forward ? l.pa : l.pb) {
  const seen = new Set([from]), queue = [[from, null]];
  while (queue.length) {
    const [id, first] = queue.shift();
    for (const l of map.links) {
      const other = l.a === id ? l.b : l.b === id ? l.a : null;
      if (!other || seen.has(other) || !open(l)) continue;
      seen.add(other);
      const next = first ?? step(l, l.a === id);
      if (other === to) return next;
      queue.push([other, next]);
    }
  }
  const r = map.byId[to]; return { x: r.cx, z: r.cz };
}

export class Weather {
  free(x, z, r) { return !this.blocks.some(b => Math.hypot(x - b.x, z - b.z) < b.r + r); }
  /** A crowd attacks in turns, so the safe ground between the warnings can still be read. */
  takeTurns(room, limit = this.data.turns) {
    const crowd = this.s.g.foes.filter(f => !f.dead && !f.def.isProp && f.room === room);
    const busy = crowd.filter(f => ['windup', 'multi', 'dash'].includes(f.state)).length;
    let free = limit - busy;
    for (const f of crowd) if (f.state === 'chase' && f.gap <= .1 && --free < 0) f.gap = .12;
  }
  // ---------- wind ----------
  push(h, dx, dz, foe = false) {
    const { s } = this, x = h.x, z = h.z;
    if (foe) h.moveBy?.(dx, dz); else s.g.party.move(h, dx, dz);
    if (Math.hypot(h.x - x, h.z - z) > Math.hypot(dx, dz) * .4) return;
    const edge = this.edgeBeside(h, dx, dz);
    if (!edge) return;
    if (!foe) this.fall(edge);
    else if (h.def?.tier !== 'elite' && !h.def?.isProp && !h.dead) { s.g.fx.ring(h.x, h.z, 1.4, 0xd7f1ff); h.hp = 0; h.die(true); }
  }
  edgeBeside(h, dx, dz) {
    const reach = (h.radius ?? .4) + .75;
    return this.map.edges.find(e => {
      const across = e.side === 'N' || e.side === 'S', out = e.side === 'N' || e.side === 'W' ? -1 : 1;
      if ((across ? dz : dx) * out <= 0) return false;
      const u = across ? h.x : h.z, v = across ? h.z : h.x;
      return u >= e.from && u <= e.to && Math.abs(v - e.at) < reach;
    });
  }
  fall(edge) {
    const { g } = this.s, h = g.party.active;
    // Protected and scripted moments never drop the party.
    if (g.party.iframe > 0 || !h.alive) return;
    const p = this.landing(edge, h);
    g.party.dash = g.party.dodge = null; this.gustT = 0;
    this.drain(h, this.data.fall.hp);
    g.party.place(p.x, p.z); g.party.iframe = Math.max(g.party.iframe, this.data.fall.iframe);
    g.fx.ring(p.x, p.z, 1.7, 0x9fe6ff, .5); g.camRig.snap?.(p.x, p.z); g.hud.toast(t('storm.fell'));
  }
  /** Share of max HP that always leaves the hero standing. */
  drain(h, share) {
    const { g } = this.s, was = h.hp;
    if (g.dev?.god || !(was > 1)) return;
    h.hp = Math.max(1, was - h.maxHp * share); h.artCue = { name: 'hurt', sec: .24 };
    g.fx.number?.(h.x, 2.2, h.z, String(Math.round(was - h.hp)), 'dmg-hurt'); g.shake?.(.35); g.audio?.play('sfx_hero_hurt', { voice: h.id });
  }
  landing(edge, h) {
    const back = this.data.fall.back, across = edge.side === 'N' || edge.side === 'S', out = edge.side === 'N' || edge.side === 'W' ? -1 : 1;
    for (const slide of [0, 1.6, -1.6, 3.2, -3.2]) {
      const p = across ? { x: h.x + slide, z: edge.at - out * back } : { x: edge.at - out * back, z: h.z + slide };
      if (this.s.canWalk(p.x, p.z, h.radius ?? .4, h)) return p;
    }
    const r = this.map.byId[edge.room]; return { x: r.cx, z: r.cz };
  }
  leeward(p, dir, lee) {
    return lee.some(([x, z]) => { const a = (p.x - x) * dir[0] + (p.z - z) * dir[1], b = Math.abs((p.z - z) * dir[0] - (p.x - x) * dir[1]); return a > -.4 && a < 3.9 && b < 1.35; });
  }
  blowing(dt, r, h) {
    const cfg = this.data.wind[r?.id], w = this.gust;
    const live = cfg && (!r.fight || this.s.sealed === r.id);
    if (!live) { w.room = null; w.warn = w.blow = 0; return; }
    const before = this.gustT; this.gustT = (this.gustT + dt) % cfg.every;
    if (this.gustT < before && !cfg.outward) this.flip *= -1;
    const calm = cfg.every - cfg.warn - cfg.blow, k = this.gustT - calm;
    w.room = r; w.dir = [this.flip * cfg.dir[0], this.flip * cfg.dir[1]];
    w.lee = this.solids.filter(([x, z]) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
    w.warn = k > 0 && k <= cfg.warn ? Math.min(1, k / .35) : 0;
    w.blow = k > cfg.warn ? Math.min(1, (k - cfg.warn) / .15, (cfg.every - this.gustT) / .2) : 0;
    if (before <= calm && this.gustT > calm) this.s.g.audio?.play('sfx_tell_warn', { pitch: 5, vol: .5 });
    if (before <= calm + cfg.warn && this.gustT > calm + cfg.warn) this.s.g.audio?.play('sfx_env_vent_burst', { vol: .8 });
    if (!w.blow) return;
    const dx = w.dir[0] * cfg.push * w.blow * dt, dz = w.dir[1] * cfg.push * w.blow * dt, { party } = this.s.g;
    if (h.alive && !party.dodge && !party.dash && !this.leeward(h, w.dir, w.lee)) this.push(h, dx, dz);
    for (const f of this.s.g.foes) if (!f.dead && !f.def?.isProp && f.room === r.id && !flies(f) && !this.leeward(f, w.dir, w.lee)) this.push(f, dx * .7, dz * .7, true);
    this.windDrift?.(r, dx, dz);
  }
  // ---------- lightning and cover ----------
  strikeAt(x, z, cfg) {
    const p = { x, z }, { g } = this.s;
    this.strikes.push({ p, cfg, t: cfg.warn, tel: g.fx.telegraph({ shape: 'circle', r: cfg.r }, () => p, () => ({ x: 0, z: 1 }), cfg.warn, 0xff7544) });
  }
  /** Marked circles land after their warning. */
  resolveStrikes(r, h, dt) {
    const { g } = this.s;
    this.strikes = this.strikes.filter(k => {
      if ((k.t -= dt) > 0) return true;
      k.tel?.remove(); this.art?.strike(k.p.x, k.p.z); g.fx.ring(k.p.x, k.p.z, k.cfg.r, 0xc6a6ff, .4); g.audio?.play('sfx_st_ult', { vol: .55 });
      if (h.alive && distance(h, k.p) <= k.cfg.r) g.party.hurt(k.cfg.dmg, { name: t(this.strikeName ?? 'storm.bolt') });
      for (const f of g.foes) if (!f.dead && !f.def?.isProp && f.room === r?.id && distance(f, k.p) <= k.cfg.r) f.hurt?.(k.cfg.foe, { quiet: true });
      return false;
    });
  }
  /** Bodies slide around cover instead of pressing into it. */
  slide(dt, h) {
    const { g } = this.s;
    for (const f of g.foes) if (!f.dead && !f.def?.isProp && !flies(f)) for (const b of this.blocks) {
      const dx = f.x - b.x, dz = f.z - b.z, d = Math.hypot(dx, dz), gap = b.r + f.radius * .5 + .3;
      if (d > .01 && d < gap) { const turn = (h.x - f.x) * -dz + (h.z - f.z) * dx > 0 ? 1 : -1; f.moveBy?.(-dz / d * turn * 2.4 * dt + dx / d * dt, dx / d * turn * 2.4 * dt + dz / d * dt); }
    }
  }
}
