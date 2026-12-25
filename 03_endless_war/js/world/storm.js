// Storm city rules (3-1): gusts, falls, the ring train, lightning, the front and the last ride.
// Coordinates use the dungeon's X / south-positive Z plane. Shares the stage hook set with Tides.
import { t } from '../core/i18n.js';
import { installStormArt } from './storm-city.js';
import { StormGauge } from '../ui/storm-gauge.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
const bearing = (h, p) => arrows[(8 + Math.round(Math.atan2(p.z - h.z, p.x - h.x) * 4 / Math.PI)) % 8] + ' ' + Math.ceil(distance(h, p)) + ' m';
const flies = f => f.id === 'enemy05';
const HIDE = 9999;

export class Storm {
  constructor(stage, data) {
    this.s = stage; this.data = { controls: {}, ...data }; this.map = stage.map;
    this.steps = {}; this.steles = []; this.guests = []; this.echoes = [];
    this.frontZ = data.front.start; this.train = { t: 4, warn: 0, on: true, struck: new Set() };
    this.crate = { x: this.map.byId.start.cx - 3, z: this.map.byId.start.z0 + 2.4 };
    this.gust = { room: null, dir: [1, 0], warn: 0, blow: 0, lee: [] };
    this.solids = data.solids;
    const sw = data.switch;
    // Colliders keep the drawn footprint, including the lever housing.
    this.blocks = [...data.solids.map(([x, z, r]) => ({ x, z, r })), { x: sw.x - .6, z: sw.z - .55, r: .6 }, { x: sw.x + .6, z: sw.z - .55, r: .6 }];
    this.caseOpen = this.cabinDown = this.bridgeOpen = this.rode = false; this.ride = 0;
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.locked = true; shard.m.visible = false; this.shard = shard; }
    this.retry();
    if (typeof document !== 'undefined') { this.art = installStormArt(this); this.gauge = new StormGauge(stage.g.root); }
  }

  // ---------- stage hooks ----------
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = false; this.station = null; }
  stopHazards() {
    for (const k of this.strikes ?? []) k.tel?.remove();
    for (const e of this.echoes) e.tel?.remove();
    this.strikes = []; this.echoes = [];
    this.lane?.remove(); this.lane = null; this.sweepMark?.remove(); this.sweepMark = null; this.sweep = null;
    Object.assign(this.gust, { room: null, warn: 0, blow: 0 });
  }
  retry() {
    this.hide(); this.stopHazards();
    this.hold = 0; this.nextStrike = 2.5; this.nextEcho = 4; this.gustT = 0; this.bladeT = 0; this.blade = 0; this.flip = 1;
    this.steles = []; this.guests = []; this.guard = this.data.guard.sec; this.shelter = null; this.cabin = null;
    this.ride = 0;
    for (const id of Object.keys(this.steps)) if (!this.s.rooms[id].cleared) delete this.steps[id];
    this.regroup = true;
  }
  enter(r) {
    this.hide(); this.stopHazards(); this.gustT = 0; this.bladeT = 0; this.nextStrike = 2.5; this.hold = 0;
    const hud = this.s.g.hud;
    if (r.id === 'echo' && !this.s.rooms.echo.cleared && !this.steles.length) this.raise();
    if (r.id === 'secret' && !this.caseOpen && !this.cabin) {
      this.cabin = this.data.cabin.sec;
      for (let i = 0; i < this.data.cabin.guests; i++) this.guests.push(this.visitor(r, i));
    }
    if (r.id === 'train' && !this.rode) this.boarding = true;
    if (['start', 'bridge', 'mill', 'track'].includes(r.id) && !this.s.rooms[r.id].cleared) hud.toast(t('storm.tip.' + r.id));
  }
  visitor(r, i) {
    const f = this.s.spawnNow('enemy05', r.x0 + 1.6 + i % 2 * 5, r.z0 + 1.8 + (i >> 1) * 4); f.room = 'secret'; return f;
  }
  raise() {
    this.steles = this.data.steles.map(([x, z]) => { const f = this.s.spawnNow('prop_echostele', x, z); f.room = 'stele'; return f; });
  }
  waveReady(r, st) {
    if (r.id === 'weather') return (this.steps.weather ?? 0) >= 2 || undefined;
    if (r.id === 'platform') return this.guard < this.data.guard.sec - 19 * (st.wave + 1) || undefined;
  }
  blocked(r) {
    if (r.id === 'weather') return (this.steps.weather ?? 0) < this.data.switch.steps;
    return r.id === 'platform' && this.guard > 0;
  }
  speed() { return 1; }
  inWater() { return false; }
  purify() {}
  /** Late waves arrive from the tower side; the south half belongs to the storm. */
  spawn(room) {
    if (room.id !== 'platform') return;
    const h = this.s.g.party.active, p = { x: room.x0 + 3 + Math.random() * (room.w - 6), z: room.z0 + 3 + Math.random() * 9 };
    return distance(h, p) > 5 && this.free(p.x, p.z, 1) ? p : undefined;
  }
  free(x, z, r) { return !this.blocks.some(b => Math.hypot(x - b.x, z - b.z) < b.r + r); }
  /** Extra collision used by stage.canWalk. */
  solid(x, z, r, who) {
    if (!this.free(x, z, who === this.s.g.party.active ? r * .8 : r * .5)) return true;
    const { secret, train } = this.map.byId;
    if (this.cabinDown && x < secret.x1 + 1.2 && x > secret.x0 && z > secret.z0 && z < secret.z1) return true;
    return this.ride > 0 && (z < train.z0 + r || z > train.z1 - r);
  }
  target() {
    const { weather, train, platform } = this.map.byId, z = this.s.g.party.active.z;
    if (!this.s.keys.has('switch')) return this.data.switch ?? weather;
    return z < train.z1 ? { x: platform.cx, z: platform.z0 } : { x: train.cx, z: train.z1 };
  }
  objective() {
    const s = this.s, id = s.activeRoom?.id, h = s.g.party.active, live = this.steles.filter(f => !f.dead).length;
    if (this.ride > 0) return t('storm.ride');
    if (s.sealed === 'weather' && this.blocked(s.activeRoom)) return t('storm.switch.obj', { n: this.steps.weather ?? 0, text: this.prompt ? t('storm.hold') : bearing(h, this.data.switch) });
    if (s.sealed === 'platform') return this.guard > 0 ? t('storm.guard', { n: Math.ceil(this.guard) }) : t('storm.fight');
    if (s.sealed === 'echo' && live && this.elite()) return t('storm.echo', { n: live });
    if (s.sealed === 'track') return t(this.train.warn > 0 ? 'storm.train.now' : 'storm.train', { n: Math.ceil(this.data.train.every - this.train.t) });
    if (s.sealed === 'bridge') return t('storm.bridge');
    if (s.sealed) return t('storm.fight');
    if (id === 'secret' && this.cabin != null) return t(this.caseOpen ? 'storm.cabin.out' : 'storm.cabin', { n: Math.ceil(this.cabin) });
    if (this.bridgeOpen) return t('storm.tower');
    const text = bearing(h, this.target());
    if (!s.keys.has('switch')) return t('storm.first', { text });
    return t(h.z < this.map.byId.train.z1 ? 'storm.board' : 'storm.last', { text });
  }
  /** The final stand resolves through the drawbridge, not the last kill. */
  finale(r) {
    if (r.id !== 'platform') return false;
    const { s } = this; this.stopHazards(); this.bridgeOpen = true;
    s.g.hud.banner(t('storm.open'), t('storm.openSub')); s.g.audio?.play('sfx_st_chain');
    s.pending.push({ t: 2.2, room: null, fn: () => s.beat('platform', () => s.complete()) });
    return true;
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
    if (this.gustT < before) this.flip *= -1;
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
    if (r.id === 'start') this.crate.x = Math.max(r.x0 + 1.6, Math.min(r.x1 - 1.6, this.crate.x + dx * 2.6));
  }
  /** Mill sails: the shadow marks a band, then the sail clears it toward the open edge. */
  sails(dt, r, h) {
    const cfg = this.data.blade, { g } = this.s;
    if (this.s.sealed !== 'mill') { this.blade = 0; this.sweep = null; return; }
    this.bladeT += dt;
    if (!this.sweep) {
      this.blade = Math.max(0, this.blade - dt);
      if (this.bladeT < cfg.every) return;
      this.bladeT = 0; this.sweep = { z: Math.max(r.z0 + 3, Math.min(r.z1 - 3, h.z)), x: r.x1, t: -cfg.warn, hit: new Set() };
      this.sweepMark = g.fx.telegraph({ shape: 'rect', w: cfg.width, len: r.w - .6 }, () => ({ x: r.x1 - .3, z: this.sweep?.z ?? r.cz }), () => ({ x: -1, z: 0 }), cfg.warn, 0xff7544);
      g.audio?.play('sfx_tell_warn'); return;
    }
    const w = this.sweep, was = w.t; w.t += dt; this.blade = Math.min(1, this.blade + dt);
    if (w.t < 0) return;
    if (was < 0) { this.sweepMark?.remove(); this.sweepMark = null; g.audio?.play('sfx_boss_sweep'); }
    w.x = r.x1 - w.t * cfg.speed;
    const reach = o => Math.abs(o.z - w.z) < cfg.width / 2 && Math.abs(o.x - w.x) < 1.2;
    for (const f of g.foes) if (!f.dead && f.room === 'mill' && !flies(f) && reach(f)) { if (!w.hit.has(f)) { w.hit.add(f); f.hurt?.(cfg.foe, { quiet: true }); } if (!f.dead) this.push(f, -cfg.speed * dt * .8, 0, true); }
    if (reach(h) && !g.party.dodge && !g.party.dash) { if (!w.hit.has(h)) { w.hit.add(h); g.party.hurt(cfg.dmg, { name: t('storm.sail') }); } if (!(g.party.iframe > .6)) this.push(h, -cfg.speed * dt * .55, 0); }
    if (w.x < r.x0) this.sweep = null;
  }

  // ---------- ring train ----------
  rails(dt, r, h) {
    const cfg = this.data.train, tr = this.train, { g } = this.s, room = this.map.byId.track, was = tr.t;
    tr.t += dt; if (tr.t >= cfg.every) { tr.t -= cfg.every; tr.struck.clear(); this.lane?.remove(); this.lane = null; if (r?.id === 'track') { g.audio?.play('sfx_boss_charge'); g.shake?.(.4); } }
    tr.warn = Math.max(0, tr.t - (cfg.every - cfg.warn));
    if (r?.id !== 'track') { this.lane?.remove(); this.lane = null; return; }
    if (tr.warn > 0 && !this.lane) {
      this.lane = g.fx.telegraph({ shape: 'rect', w: cfg.half * 2, len: room.h }, () => ({ x: cfg.x, z: room.z0 }), () => ({ x: 0, z: 1 }), cfg.every - tr.t, 0xff7544);
      if (was <= cfg.every - cfg.warn) g.hud.toast(t('storm.train.now'));
    }
    if (tr.warn > 0 && Math.floor(tr.t * 2) !== Math.floor(was * 2)) g.audio?.play('sfx_tell_warn', { pitch: -4 });
    const head = room.z0 + tr.t * cfg.speed, tail = head - cfg.length;
    if (tail > room.z1) return;
    const under = o => Math.abs(o.x - cfg.x) < cfg.half + (o.radius ?? .4) * .6 && o.z < head && o.z > tail;
    const side = o => o.x < cfg.x ? -1 : 1;
    if (under(h) && !tr.struck.has(h)) { tr.struck.add(h); if (g.party.hurt(cfg.dmg, { name: t('storm.trainHit') })) g.shake?.(.8); }
    if (under(h)) g.party.move(h, side(h) * 11 * dt, 0);
    for (const f of g.foes) if (!f.dead && f.room === 'track' && !flies(f) && under(f)) {
      if (!tr.struck.has(f)) { tr.struck.add(f); g.fx.disc(f.x, f.z, 1.6, 0xffd7a0, .25); g.audio?.play('sfx_pres_impact_heavy'); f.hurt?.(f.maxHp * (f.def?.tier === 'heavy' ? .45 : .85), { knock: 2, dir: { x: side(f), z: 0 } }); }
      if (!f.dead) f.moveBy?.(side(f) * 9 * dt, 0);
    }
  }

  // ---------- lightning and the front ----------
  strikeAt(x, z, cfg) {
    const p = { x, z }, { g } = this.s;
    this.strikes.push({ p, cfg, t: cfg.warn, tel: g.fx.telegraph({ shape: 'circle', r: cfg.r }, () => p, () => ({ x: 0, z: 1 }), cfg.warn, 0xff7544) });
  }
  lightning(dt, r, h) {
    const { g } = this.s, base = this.data.strike;
    this.strikes = this.strikes.filter(k => {
      if ((k.t -= dt) > 0) return true;
      k.tel?.remove(); this.art?.strike(k.p.x, k.p.z); g.fx.ring(k.p.x, k.p.z, k.cfg.r, 0xc6a6ff, .4); g.audio?.play('sfx_st_ult', { vol: .55 });
      if (h.alive && distance(h, k.p) <= k.cfg.r) g.party.hurt(k.cfg.dmg, { name: t('storm.bolt') });
      for (const f of g.foes) if (!f.dead && !f.def?.isProp && f.room === r?.id && distance(f, k.p) <= k.cfg.r) f.hurt?.(k.cfg.foe, { quiet: true });
      return false;
    });
    const caught = h.z > this.frontZ + 1 && this.ride <= 0 && !this.bridgeOpen && r?.type !== 'rest' && r?.id !== 'secret';
    const cfg = this.s.sealed ? this.data.strikes[this.s.sealed] : null;
    if (caught !== !!this.caught) { this.caught = caught; if (caught) g.hud.toast(t('storm.caught')); }
    if (!cfg && !caught) return;
    if ((this.nextStrike -= dt) > 0) return;
    const spec = { ...base, ...cfg };
    this.nextStrike = Math.max(1.5, spec.every - (this.steps.weather ?? 0) * (r?.id === 'weather' ? .6 : 0));
    if (r?.id === 'bridge') {
      // Rods pull the bolts to the sides, so the centre line stays the quiet route.
      const side = this.flip * (this.strikes.length % 2 ? -1 : 1);
      for (const s of [side, -side]) this.strikeAt(r.cx + s * 4.1, Math.max(r.z0 + 2, Math.min(r.z1 - 2, h.z + (s === side ? -1.2 : 2.6))), spec);
    } else if (r?.id === 'platform') {
      const line = this.frontZ, z = h.z > line ? h.z : line + 1.4 + Math.random() * Math.max(0, r.z1 - line - 2.6);
      this.strikeAt(h.z > line ? h.x : r.x0 + 3 + Math.random() * (r.w - 6), z, spec);
      this.strikeAt(r.x0 + 3 + Math.random() * (r.w - 6), Math.min(r.z1 - 1.4, line + 2 + Math.random() * 6), spec);
    } else if (r?.id === 'weather' && (this.volley = !this.volley)) {
      // Every other bolt lands beside the lever, so holding still pays off in turns.
      const a = Math.random() * Math.PI * 2; this.strikeAt(Math.max(r.x0 + 2, Math.min(r.x1 - 2, h.x + Math.cos(a) * 4)), Math.max(r.z0 + 2, Math.min(r.z1 - 2, h.z + Math.sin(a) * 4)), spec);
    } else this.strikeAt(h.x, h.z, spec);
  }
  advance(dt, r, h) {
    const cfg = this.data.front, { s } = this, pf = this.map.byId.platform, tr = this.map.byId.train;
    if (r?.id === 'platform' && s.sealed === 'platform') { const k = 1 - this.guard / this.data.guard.sec; this.frontZ = pf.z1 + 3 - k * cfg.yard; }
    // The last carriage waits: nothing crosses the station until the party is past it.
    else if (h.z < tr.z1 + 2) this.frontZ = Math.max(this.frontZ, tr.z1 + (this.rode ? 4 : 12));
    else this.frontZ = Math.max(tr.z1 + 12, this.frontZ - dt * cfg.speed * (s.sealed || r?.id === 'secret' ? cfg.sealed : 1));
    this.gauge?.show(this.ride > 0 || this.bridgeOpen ? null : this.frontZ - h.z, cfg.near);
  }

  // ---------- controls ----------
  operate(dt, r, h) {
    const c = this.data.switch, { g } = this.s;
    if (this.s.sealed !== 'weather' || !this.blocked(r)) return false;
    this.station = c;
    const near = distance(c, h) <= 2.45 && h.alive && !g.party.dodge && !g.party.dash;
    this.prompt = near;
    if (near && g.input.held('interact')) this.hold += dt; else this.hold = Math.max(0, this.hold - dt * .08);
    if (this.hold + 1e-6 >= c.sec) {
      this.hold = 0; const n = this.steps.weather = (this.steps.weather ?? 0) + 1;
      g.fx.ring(c.x, c.z, 3.2, 0x78fff3, .55); g.audio?.play('sfx_st_chain', { pitch: n * 2 });
      if (n >= c.steps) { this.station = null; g.hud.toast(t('storm.switched')); return false; }
      g.hud.toast(t('storm.step', { n, total: c.steps }));
    }
    g.hud.holdPrompt(near, this.hold / c.sec, 'storm.switch'); return true;
  }
  observatory(dt, r, h) {
    const cfg = this.data.cabin, { g } = this.s, room = this.map.byId.secret, inside = r?.id === 'secret';
    this.cabinShake = inside && this.cabin != null ? 1 + 3 * (1 - this.cabin / cfg.sec) : 0;
    if (this.cabinDown) {
      if ((this.reset -= dt) <= 0 && !this.caseOpen) this.cabinDown = false;
      return false;
    }
    if (this.cabin == null) return false;
    if (!inside) { // Leaving on foot ends the run. An opened cabin lets go for good.
      if (h.x > room.x1 + 1.5) { this.clearGuests(); this.cabin = null; if (this.shard?.got) { this.cabinDown = true; this.reset = Infinity; } }
      return false;
    }
    const was = this.cabin; this.cabin -= dt;
    if (this.cabin <= 5 && Math.ceil(this.cabin) !== Math.ceil(was)) g.audio?.play('sfx_tell_warn', { pitch: 3 });
    if (this.cabin <= 0) {
      const back = this.map.links.find(l => l.b === 'secret' || l.a === 'secret'), door = back.a === 'secret' ? back.pb : back.pa;
      this.hide(); this.clearGuests(); this.cabin = null; this.cabinDown = true; this.hold = 0;
      this.reset = this.shard?.got ? Infinity : 4;
      if (!this.shard?.got) { this.caseOpen = false; if (this.shard) { this.shard.locked = true; this.shard.m.visible = false; } }
      this.drain(h, this.data.fall.hp * 1.5); g.party.dash = g.party.dodge = null;
      g.party.place(door.x + 1.6, door.z); g.party.iframe = Math.max(g.party.iframe ?? 0, this.data.fall.iframe);
      g.camRig.snap(door.x + 1.6, door.z); g.hud.toast(t(this.shard?.got ? 'storm.cabin.gone' : 'storm.cabin.fell')); return false;
    }
    if (this.caseOpen) return false;
    const c = { x: room.cx, z: room.cz }; this.station = c;
    const near = distance(c, h) <= 2.2 && h.alive && !g.party.dodge && !g.party.dash;
    this.prompt = near;
    this.hold = near && g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * .5);
    if (this.hold >= cfg.open) {
      this.hold = 0; this.caseOpen = true; this.hide(); g.audio?.play('sfx_door_open');
      if (this.shard) { this.shard.locked = false; this.shard.m.visible = true; } return false;
    }
    g.hud.holdPrompt(near, this.hold / cfg.open, 'storm.case'); return true;
  }
  clearGuests() {
    for (const f of this.guests) if (!f.dead) { f.dead = true; f.tels?.forEach(x => x.remove()); this.s.g.scene.remove(f.mesh); }
    this.guests = [];
  }

  // ---------- echo plaza ----------
  elite() { return this.s.g.foes.find(f => f.id === 'elite06' && !f.dead); }
  phantoms(dt, h) {
    const { g } = this.s, cfg = this.data.echo;
    for (const f of this.steles) if (f.dead && !f.counted) {
      f.counted = true; g.audio?.play('sfx_nestcore_break');
      const left = this.steles.filter(q => !q.dead).length, e = this.elite();
      if (left) g.hud.toast(t('storm.stele', { n: left }));
      else if (e) { e.vuln = { t: cfg.open, mul: cfg.mul }; e.stun = Math.max(e.stun ?? 0, 1.2); g.fx.ring(e.x, e.z, 3, 0xffe6a0, .6); g.hud.banner(t('storm.silent'), t('storm.silentSub')); }
    }
    this.echoes = this.echoes.filter(e => {
      e.t -= dt; const n = Math.floor(e.t / .22);
      if (n !== e.n && e.t > 0) { e.n = n; const k = 1 - e.t / cfg.warn; g.fx.ring(e.from.x + (e.p.x - e.from.x) * k, e.from.z + (e.p.z - e.from.z) * k, .55, 0xb58cff, .3); g.audio?.play('sfx_st_stomp', { vol: .3, pitch: 6 }); }
      if (e.t > 0) return true; e.tel?.remove(); return false;
    });
    if (this.s.sealed !== 'echo') {
      if (this.s.rooms.echo.cleared) for (const f of this.steles) if (!f.dead) { f.dead = true; g.scene.remove(f.mesh); }
      return;
    }
    const live = this.steles.filter(f => !f.dead);
    if (!live.length || !this.elite() || (this.nextEcho -= dt) > 0) return;
    this.nextEcho = cfg.every / live.length;
    // Footsteps run from a stele to a spot behind the party. The violet mark never hurts.
    const from = live[Math.floor(Math.random() * live.length)], p = { x: h.x - (h.face?.x ?? 0) * 2.4, z: h.z - (h.face?.z ?? 1) * 2.4 };
    this.echoes.push({ from: { x: from.x, z: from.z }, p, t: cfg.warn, n: HIDE, tel: g.fx.telegraph({ shape: 'circle', r: 1.7 }, () => p, () => ({ x: 0, z: 1 }), cfg.warn, 0xa877ff) });
    for (const f of g.foes) if (!f.dead && f.id === 'enemy07' && f.room === 'echo' && distance(f, h) > 5 && f.state === 'chase') { const d = distance(f, p) || 1; f.face = { x: (p.x - f.x) / d, z: (p.z - f.z) / d }; f.stun = Math.max(f.stun ?? 0, .5); }
  }

  // ---------- each frame ----------
  update(dt) {
    const s = this.s, { g } = s, h = g.party.active, r = s.activeRoom;
    // The party is placed after retry(), so the front gives ground on the next frame.
    if (this.regroup) { this.regroup = false; this.frontZ = Math.max(this.frontZ, h.z + this.data.front.mercy); }
    if (s.rooms.weather.cleared && s.checkpoint === this.map.start) s.checkpoint = 'weather';
    if (this.boarding && !g.storyOn) { this.boarding = false; this.rode = true; this.ride = this.data.ride; g.hud.toast(t('storm.depart')); g.audio?.play('sfx_boss_charge', { vol: .6 }); }
    if (this.ride > 0) { this.ride = Math.max(0, this.ride - dt); if (!this.ride) { g.hud.banner(t('storm.arrive'), t('storm.arriveSub')); g.audio?.play('sfx_door_open'); } }
    this.blowing(dt, r, h); this.sails(dt, r, h); this.rails(dt, r, h);
    if (s.sealed === 'platform' && this.guard > 0) {
      const quiet = s.rooms.platform.wave >= r.fight.waves.length - 1 && !g.foes.some(f => !f.dead && f.room === 'platform') && !s.queues.platform?.length;
      this.guard = Math.max(0, this.guard - dt * (quiet ? this.data.guard.rush : 1));
    }
    this.advance(dt, r, h); this.lightning(dt, r, h); this.phantoms(dt, h);
    // Bodies slide around cover instead of pressing into it.
    for (const f of g.foes) if (!f.dead && !f.def?.isProp && !flies(f)) for (const b of this.blocks) {
      const dx = f.x - b.x, dz = f.z - b.z, d = Math.hypot(dx, dz), gap = b.r + f.radius * .5 + .3;
      if (d > .01 && d < gap) { const turn = (h.x - f.x) * -dz + (h.z - f.z) * dx > 0 ? 1 : -1; f.moveBy?.(-dz / d * turn * 2.4 * dt + dx / d * dt, dx / d * turn * 2.4 * dt + dz / d * dt); }
    }
    const busy = this.operate(dt, r, h) || this.observatory(dt, r, h);
    if (!busy) this.hide();
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.hide(); this.clearGuests(); this.gauge?.dispose(); this.art?.dispose(); }
}
