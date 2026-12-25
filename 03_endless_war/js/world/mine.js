// Wasteland mine rules (4-1): crack walls opened by Shipo's quake, the miner escort, sandstorms,
// the holding cell, the collapsed shaft and the lift. Shares the stage hook set with Tides, Storm and Tower.
import { t } from '../core/i18n.js';
import { Weather, distance, bearing, firstStep } from './storm-hazards.js';
import { installMineArt } from './mine-art.js';
import { MinerGauge } from '../ui/storm-gauge.js';

const SPACING = .58; // Metres of trail between two miners in the line.

export class Mine extends Weather {
  constructor(stage, data) {
    super();
    this.s = stage; this.data = data; this.map = stage.map;
    this.solids = data.solids;
    this.cracks = this.map.links.filter(l => l.lock?.key === 'quake').map(l => ({ l, id: l.b, x: l.lock.at.x, z: l.lock.at.z, side: l.sideA, open: false }));
    for (const c of this.cracks) { const m = stage.box.locks.get(c.l.i); if (m) m.visible = false; }
    this.miners = Array.from({ length: data.miners.count }, (_, i) => {
      const [gx, gz] = data.miners.hides[i % data.miners.hides.length], k = Math.floor(i / data.miners.hides.length);
      const hx = gx + (k % 2) * 1.1 - .55, hz = gz + Math.floor(k / 2) * 1.1 - .55;
      const m = { i, group: i % data.miners.hides.length, x: hx, z: hz, hx, hz, radius: .35, maxHp: data.miners.hp, hp: data.miners.hp, civilian: true, face: Math.PI };
      Object.defineProperty(m, 'alive', { get: () => m.hp > 0 });
      m.hurt = dmg => this.hurtMiner(m, dmg);
      return m;
    });
    this.done = {}; this.restraints = []; this.marked = new Set(); this.trail = [];
    this.following = false; this.ambush = null; this.lookAt = 0; this.flashCracks = 0; this.demoBroken = false;
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.x = data.shardAt[0]; shard.z = data.shardAt[1]; shard.m.position.set(shard.x, .9, shard.z); }
    this.retry();
    if (typeof document !== 'undefined') { this.art = installMineArt(this); this.gauge = new MinerGauge(stage.g.root); }
  }

  // ---------- stage hooks ----------
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = null; }
  stopHazards() {
    for (const k of this.strikes ?? []) k.tel?.remove();
    this.strikes = [];
    Object.assign(this.storm ??= { room: null }, { room: null, warn: 0, blow: 0, t: 0 });
    this.listen?.tel?.remove(); this.listen = null;
  }
  retry() {
    this.hide(); this.stopHazards();
    this.hold = 0; this.nextRock = 2; this.liftT = 0; this.shelter = null; this.marked.clear(); this.still = 0;
    for (const m of this.miners) m.hp = m.maxHp;
    this.regroup = this.following;
    if (this.ambush === 'fight') this.ambush = 'lost';
    this.reblock();
  }
  reblock() { this.blocks = this.solids.map(([x, z, r], i) => ({ x, z, r, i })); }
  solid(x, z, r, who) { return !this.free(x, z, who === this.s.g.party.active ? r * .8 : r * .5); }
  gateway() { return false; }
  blocked(r) { return r.id === 'lift' && this.liftT < this.data.lift.sec; }
  speed() { return 1; }
  inWater() { return false; }
  purify() {}
  chain() {}
  holdsLock(l) { return l.lock.key === 'quake'; }
  granted(key) { if (key === 'miners') this.rescue(); }

  enter(r) {
    this.hide(); this.stopHazards();
    const { s } = this, hud = s.g.hud, st = s.rooms[r.id];
    this.nextRock = 2;
    if (st.active) return;
    if (r.id === 'camp') {
      if (this.following && !this.done.escort) {
        this.firstFight ??= r.fight;
        r.fight = { role: 'escort', tier: 4, waves: [this.data.returnWave] };
        st.cleared = false;
        this.takeShelter();
        hud.toast(t('mine.tip.return'));
      } else if (!st.cleared) s.beat('camp');
      return;
    }
    if (r.id === 'prison' && !st.cleared) { this.buildRestraints(); hud.toast(t('mine.tip.prison')); return; }
    if (r.id === 'shaft' && !st.cleared) { this.marked.clear(); this.listenIn = this.data.listen.first; hud.toast(t('mine.tip.shaft')); return; }
    if (r.id === 'lift' && !st.cleared) { this.liftT = 0; this.takeShelter(this.data.lift.crowd); hud.toast(t('mine.tip.lift')); return; }
    if (r.id === 'start' && !this.done.start) { this.done.start = true; hud.toast(t('mine.tip.start')); return; }
    if (r.id === 'vault' && !this.done.vault) { this.done.vault = true; hud.toast(t('mine.record')); return; }
    if (r.id === 'secret' && !this.done.secret) { this.done.secret = true; hud.toast(t('mine.carving')); return; }
    if (r.id === 'plant' && !st.cleared) hud.toast(t('mine.tip.plant'));
    if (r.id === 'conveyor' && !st.cleared) hud.toast(t('mine.tip.belt'));
  }

  waveReady(r, st) {
    if (r.id === 'prison') return this.restraints.length > 0 && this.restraints.every(f => f.dead);
    if (r.id === 'lift') {
      const at = this.data.lift.waves[st.wave + 1];
      const left = this.s.g.foes.filter(f => !f.dead && f.room === r.id).length;
      return this.liftT >= at || (st.t > 4 && !left && !this.s.queues[r.id]?.length);
    }
  }
  finale(r) {
    if (r.id !== 'lift') return false;
    this.standAll(); this.stopHazards(); this.hide();
    this.done.lift = true;
    this.s.beat('lift', () => this.s.complete());
    return true;
  }

  spawn(room, id) {
    const jitter = (x, z, k = 1.2) => ({ x: x + (Math.random() - .5) * k * 2, z: z + (Math.random() - .5) * k * 2 });
    if (room.id === 'prison') {
      if (id === 'enemy07') { this.guard = ((this.guard ?? -1) + 1) % 6; const [x, z] = this.data.restraints[this.guard >> 1]; return { x: x + (this.guard % 2 ? 1.7 : -1.7), z: z + .9 }; }
      return jitter(room.x0 + 4, room.cz, 1.6);
    }
    if (room.id === 'pit' && id === 'enemy03' && this.ambush === 'fight') return jitter(room.cx, room.z0 + 3.2, 1.8);
    if (room.id === 'shaft' && id === 'elite04') return { x: room.cx, z: room.z0 + 8 };
  }

  // ---------- holding cell ----------
  buildRestraints() {
    const { s } = this;
    for (const f of this.restraints) if (!f.dead) { f.dead = true; s.g.scene.remove(f.mesh); }
    this.restraints = this.data.restraints.map(([x, z]) => { const f = s.spawnNow('prop_restraint', x, z); f.room = 'prison'; return f; });
    this.guard = -1;
  }
  /** Shipo joins and shows what the shield does on the wall of the cell. */
  demo() {
    if (this.demoBroken) return;
    this.demoBroken = true; this.flashCracks = 2.4;
    const { g } = this.s, [x, z] = this.data.demo;
    this.quakeAt(x, z); this.peek(x, z, 2, 6);
    g.hud.banner(t('mine.shipo'), t('mine.shipoSub'));
  }
  peek(x, z, sec, reach) { if (!this.s.g.reduceMotion) this.s.g.camRig.peek?.(x, z, sec, reach); }
  quakeAt(x, z) {
    const { g } = this.s;
    g.shake?.(.8); g.audio?.play('sfx_nestcore_break'); g.audio?.play('sfx_env_vent_burst', { vol: .8 });
    g.fx.ring(x, z, 4.5, 0xffd9a0, .6); g.fx.disc(x, z, 2, 0xffd9a0, .3);
    this.art?.burst(x, z);
  }

  // ---------- crack walls ----------
  wall(dt, h) {
    const { s } = this, { g } = s;
    if (s.sealed || !h.alive) return false;
    const [kx, kz] = this.data.knock;
    if (!this.done.knock && Math.hypot(h.x - kx, h.z - kz) < 3.4) { this.done.knock = true; g.hud.toast(t('mine.knock')); g.audio?.play('sfx_foe_hit', { pitch: -9, vol: .7 }); }
    const c = this.cracks.find(k => !k.open && distance(k, h) < this.data.quake.reach);
    if (!c) return false;
    if (!s.keys.has('quake')) { if (this.tipped !== c.id) { this.tipped = c.id; g.hud.toast(t('mine.crack')); g.audio?.play('sfx_foe_hit', { pitch: -9, vol: .7 }); } return false; }
    const near = !g.party.dodge && !g.party.dash;
    if (near) this.prompt = c;
    this.hold = near && g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * 2);
    if (this.hold + 1e-6 >= this.data.quake.hold) { this.breakWall(c); return false; }
    g.hud.holdPrompt(near, this.hold / this.data.quake.hold, 'mine.quake'); return true;
  }
  breakWall(c) {
    const { s } = this;
    c.open = true; this.hold = 0; this.hide();
    s.openLocks.add(c.l.i);
    this.quakeAt(c.x, c.z);
    if (c.id !== 'shaft' || this.done.shaftOpen) return;
    this.done.shaftOpen = true; this.lookAt = .001; this.ambush = 'pending'; this.ambushT = this.data.ambush.delay;
    // A toast, not a banner: nothing may cover the headlamps.
    const [x, z] = this.data.miners.hides[1];
    this.peek(x, z, 3.2);
    s.g.hud.toast(t('mine.openedSub'));
  }
  /** Small beasts pour out of the opened shaft behind the party. */
  pour(dt, h) {
    const { s } = this, pit = this.map.byId.pit, st = s.rooms.pit;
    if (this.ambush === 'lost') { st.cleared = true; this.ambush = 'pending'; this.ambushT = this.data.ambush.delay; return; }
    if (this.ambush === 'fight' && st.cleared) { this.ambush = 'done'; return; }
    if (this.ambush !== 'pending' || s.sealed || s.current !== pit || (this.ambushT -= dt) > 0) return;
    if (h.x < pit.x0 + 1 || h.x > pit.x1 - 1 || h.z < pit.z0 + 1 || h.z > pit.z1 - 1) return;
    this.ambush = 'fight';
    Object.assign(st, { active: true, cleared: false, wave: pit.fight.waves.length - 1, t: 0, waveSize: this.data.ambush.n });
    s.sealed = 'pit'; s.queues.pit = Array(this.data.ambush.n).fill('enemy03');
    s.g.hud.toast(t('mine.pour')); s.g.audio?.play('sfx_env_vent_burst');
  }

  // ---------- miners ----------
  standing() { return this.miners.filter(m => m.alive).length; }
  standAll() { for (const m of this.miners) if (!m.alive) m.hp = m.maxHp * this.data.miners.back; }
  hurtMiner(m, dmg) {
    if (!m.alive) return;
    m.hp = Math.max(0, m.hp - dmg); m.flash = .2;
    const { g } = this.s;
    g.fx.number?.(m.x, 1.9, m.z, String(Math.round(dmg)), 'dmg-hurt');
    if (!m.alive) { g.hud.toast(t('mine.down')); g.audio?.play('sfx_hero_hurt', { pitch: 3, vol: .5 }); }
  }
  rescue() {
    this.following = true; this.marked.clear();
    this.standAll(); this.resetTrail(this.s.g.party.active, false);
    this.s.g.audio?.play('sfx_pickup_key');
  }
  resetTrail(h, move = true) {
    this.trail = [{ x: h.x, z: h.z }];
    if (move) for (const m of this.miners) if (m.alive) { m.x = h.x; m.z = h.z; }
  }
  /** Miners hold near the way in (or at the cage) while the room is being fought. */
  takeShelter(at) {
    const h = this.s.g.party.active, r = this.s.current ?? this.map.byId.camp;
    let x = at?.[0], z = at?.[1];
    if (!at) { x = h.x + (r.cx - h.x) * .1; z = h.z + (r.cz - h.z) * .1; }
    this.shelter = { x, z };
    this.spots = this.miners.map((_, i) => {
      const p = { x: x + (i % 4 - 1.5) * .85, z: z + (Math.floor(i / 4) - 1) * .95 };
      return this.s.canWalk(p.x, p.z, .35) ? p : { x, z };
    });
  }
  /** Point on the walked path `back` metres behind the party. */
  along(h, back) {
    let p = h;
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const q = this.trail[i], d = distance(p, q);
      if (d >= back && d > 0) { const k = back / d; return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k }; }
      back -= d; p = q;
    }
    return p;
  }
  march(dt, h) {
    if (!this.following) return;
    if (this.regroup) { this.regroup = false; this.resetTrail(h); this.shelter = null; }
    const last = this.trail.at(-1), gap = last ? distance(last, h) : 99;
    if (gap > 6) this.resetTrail(h);
    else if (gap > .35) { this.trail.push({ x: h.x, z: h.z }); if (this.trail.length > 70) this.trail.shift(); }
    for (const m of this.miners) {
      m.flash = Math.max(0, (m.flash ?? 0) - dt);
      if (!m.alive) continue;
      // Three abreast, so a short trail never stacks the line into one figure.
      let to = this.spots?.[m.i];
      if (!this.shelter) {
        const p = this.along(h, 1.3 + Math.floor(m.i / 3) * 1.05), q = { x: p.x + (m.i % 3 - 1) * .62, z: p.z + (distance(p, h) < 1 ? 1 + Math.floor(m.i / 3) * .55 : 0) };
        to = this.s.canWalk(q.x, q.z, .3) ? q : p;
      }
      const dx = to.x - m.x, dz = to.z - m.z, d = Math.hypot(dx, dz);
      if (d < .05) continue;
      // A miner left far behind rejoins the line instead of cutting through rock.
      if (d > 12) { m.x = to.x; m.z = to.z; continue; }
      const step = Math.min(d, this.data.miners.speed * dt);
      m.x += dx / d * step; m.z += dz / d * step; m.face = Math.atan2(dx, dz);
    }
  }
  /** A crowd attacks in turns, so the safe ground between the warnings can still be read. */
  takeTurns(room) {
    const crowd = this.s.g.foes.filter(f => !f.dead && !f.def.isProp && f.room === room);
    const busy = crowd.filter(f => ['windup', 'multi', 'dash'].includes(f.state)).length;
    let free = this.data.turns - busy;
    for (const f of crowd) if (f.state === 'chase' && f.gap <= .1 && --free < 0) f.gap = .12;
  }
  /** Escort fights turn hunters on the miners until the party gets close. */
  aim() {
    const id = this.s.sealed, h = this.s.g.party.active;
    const escort = id === 'lift' || (id === 'camp' && this.following) || (id === 'shaft' && this.marked.size);
    if (escort) this.takeTurns(id);
    for (const f of this.s.g.foes) {
      if (f.dead || f.def.isProp) continue;
      let target = null;
      if (escort && f.room === id && distance(f, h) > this.data.miners.pull && (id !== 'lift' || (f.seq ??= this.seq = (this.seq ?? 0) + 1) % 2)
        && (id !== 'shaft' || f.id === 'enemy07')) {
        let best = Infinity;
        for (const m of this.miners) if (m.alive && (id !== 'shaft' || this.marked.has(m.group))) { const d = distance(f, m); if (d < best) { best = d; target = m; } }
      }
      f.target = target;
    }
  }
  /** Blasts and sweeps reach any miner caught inside them. */
  splash(inside, dmg, except) { for (const m of this.miners) if (m !== except && m.alive && inside(m)) m.hurt(dmg); }
  revive(dt, h) {
    const { g } = this.s;
    let who = null, best = this.data.miners.reach;
    if (this.following) for (const m of this.miners) { const d = distance(m, h); if (!m.alive && d <= best) { best = d; who = m; } }
    if (!who || !h.alive) return false;
    const near = !g.party.dodge && !g.party.dash;
    if (near) this.prompt = who;
    this.lifting = near && g.input.held('interact') ? (this.lifting ?? 0) + dt : Math.max(0, (this.lifting ?? 0) - dt * 2);
    if (this.lifting + 1e-6 >= this.data.miners.hold) { who.hp = who.maxHp * this.data.miners.back; this.lifting = 0; this.hide(); g.fx.ring(who.x, who.z, 1.2, 0x9fe8b0, .4); g.audio?.play('sfx_pickup_key', { vol: .6 }); return false; }
    g.hud.holdPrompt(near, this.lifting / this.data.miners.hold, 'mine.revive'); return true;
  }

  // ---------- the listening hunter ----------
  listening(dt, r) {
    const { s } = this;
    if (r?.id !== 'shaft' || s.sealed !== 'shaft' || this.following) { this.listen?.tel?.remove(); this.listen = null; return; }
    const ear = s.g.foes.find(f => !f.dead && f.id === 'elite04');
    if (!ear) { this.listen?.tel?.remove(); this.listen = null; return; }
    const cfg = this.data.listen;
    if (this.listen) {
      if ((this.listen.t -= dt) > 0) return;
      this.listen.tel?.remove(); this.marked.add(this.listen.group); this.listen = null;
      s.g.hud.toast(t('mine.marked')); s.g.audio?.play('sfx_tell_warn', { pitch: 6 });
      return;
    }
    if ((this.listenIn -= dt) > 0) return;
    const open = this.data.miners.hides.map((_, i) => i).filter(i => !this.marked.has(i));
    if (!open.length) return;
    this.listenIn = cfg.every;
    const group = open[0], [x, z] = this.data.miners.hides[group], p = { x, z };
    this.listen = { group, t: cfg.warn, tel: s.g.fx.telegraph({ shape: 'circle', r: 1.8 }, () => p, () => ({ x: 0, z: 1 }), cfg.warn, 0xc6a6ff) };
    s.g.hud.toast(t('mine.listening'));
  }
  /** The four-ear sweep only finds a hero who is still moving. */
  spared(a) { return a.condition === 'hits_moving_heroes_only' && this.still >= .4; }

  // ---------- sandstorm, belt and crusher ----------
  sandstorm(dt, r) {
    const cfg = this.data.storm, w = this.storm, spec = cfg.rooms[r?.id];
    const id = r?.id, live = spec && (id === 'lift' ? this.s.sealed === id && this.s.rooms.lift.wave >= 1 : id === 'start' || this.s.sealed === id);
    if (!live) { w.room = null; w.warn = w.blow = w.t = 0; return; }
    if (!w.room) { w.room = r; w.t = -(spec.first ?? 0); }
    w.t += dt;
    const every = spec.every ?? cfg.every, k = w.t < 0 ? -1 : w.t % every;
    const was = w.warn > 0 || w.blow > 0;
    w.warn = k >= 0 && k < cfg.warn ? Math.min(1, k / .4) : 0;
    w.blow = k >= cfg.warn && k < cfg.warn + cfg.sec ? Math.min(1, (k - cfg.warn) / .8, (cfg.warn + cfg.sec - k) / .8) : 0;
    if (!was && w.warn > 0) { this.s.g.audio?.play('sfx_tell_warn', { pitch: -5, vol: .6 }); this.s.g.hud.toast(t('mine.storm')); }
  }
  belt(dt, r, h) {
    if (r?.id !== 'conveyor') return;
    const [x0, z0, x1, z1, speed] = this.data.belt, on = a => a.x >= x0 && a.x <= x1 && a.z >= z0 && a.z <= z1;
    const { g } = this.s;
    if (h.alive && !g.party.dash && !g.party.dodge && on(h)) g.party.move(h, -speed * dt, 0);
    for (const f of g.foes) if (!f.dead && !f.def.isProp && on(f)) f.moveBy?.(-speed * dt, 0);
  }
  crusher(dt, r, h) {
    this.strikeName = 'mine.rock';
    this.resolveStrikes(r, h, dt);
    if (r?.id !== 'plant' || this.s.sealed !== 'plant' || (this.nextRock -= dt) > 0) return;
    this.nextRock = this.data.rocks.every;
    this.strikeAt(h.x, h.z, this.data.rocks);
  }

  // ---------- guidance ----------
  goalRoom() {
    if (!this.s.keys.has('quake')) return 'prison';
    if (!this.following) return this.done.shaftOpen ? 'shaft' : 'pit';
    if (!this.done.escort) return 'camp';
    return this.s.rested ? 'lift' : 'rest';
  }
  waypoint(from, to) { return firstStep(this.map, l => !l.lock || this.s.openLocks.has(l.i), from, to); }
  objective() {
    const s = this.s, id = s.activeRoom?.id, h = s.g.party.active, n = this.standing(), total = this.miners.length;
    const down = this.following && n < total ? ' ' + t('mine.obj.down', { n: total - n }) : '';
    if (s.sealed === 'lift') { const left = Math.ceil(this.data.lift.sec - this.liftT); return (left > 0 ? t('mine.obj.lift', { s: left }) : t('mine.obj.last')) + down; }
    if (s.sealed === 'camp' && this.following) return t('mine.obj.defend') + down;
    if (s.sealed === 'prison') { const left = this.restraints.filter(f => !f.dead).length; return left ? t('mine.obj.restraint', { n: 3 - left }) : t('mine.obj.fight'); }
    if (s.sealed === 'shaft') return s.g.foes.some(f => !f.dead && f.id === 'elite04') ? t('mine.obj.ear') : t('mine.obj.fight');
    if (s.sealed) return t('mine.obj.fight');
    if (this.done.lift) return t('mine.obj.leave');
    const from = s.current?.id ?? this.lastRoom ?? this.map.start;
    const to = this.goalRoom();
    if (to === 'pit' && from === 'pit') { const c = this.cracks.find(k => k.id === 'shaft'); return t('mine.obj.break') + ' ' + bearing(h, c); }
    const where = from === to ? '' : ' ' + bearing(h, this.waypoint(from, to));
    return t('mine.obj.' + (to === 'lift' ? 'go' : to)) + where + (id === 'camp' ? '' : down);
  }

  // ---------- each frame ----------
  update(dt) {
    const s = this.s, { g } = s, h = g.party.active, r = s.activeRoom;
    if (s.current) this.lastRoom = s.current.id;
    this.still = this.was && distance(this.was, h) < .02 ? this.still + dt : 0; this.was = { x: h.x, z: h.z };
    if (this.shelter && !s.sealed) { if (s.rooms.camp.cleared && this.following && !this.done.escort) this.escorted(); this.shelter = null; }
    if (s.sealed === 'lift') this.liftT += dt;
    this.sandstorm(dt, r); this.belt(dt, r, h); this.crusher(dt, r, h); this.listening(dt, r); this.pour(dt, h);
    this.march(dt, h); this.aim(); this.slide(dt, h);
    const busy = this.wall(dt, h) || this.revive(dt, h);
    if (!busy) this.hide();
    if (this.lookAt) this.lookAt += dt;
    this.flashCracks = Math.max(0, this.flashCracks - dt);
    this.gauge?.miners(this.following && !this.done.lift ? this.standing() : null, this.miners.length);
    this.art?.update(dt);
  }
  escorted() {
    this.done.escort = true; this.standAll();
    if (this.firstFight) this.map.byId.camp.fight = this.firstFight;
    this.s.g.hud.banner(t('mine.escorted'), t('mine.escortedSub'));
  }
  dispose() { this.stopHazards(); this.hide(); this.gauge?.dispose(); this.art?.dispose(); }
}
