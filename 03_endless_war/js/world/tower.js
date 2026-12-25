// Thunder tower rules (3-2): thunder drums, lifts between floors, the outer wind gallery, the workshop
// ambush, the bell chamber and the walk onto the summit. Shares the stage hook set with Tides and Storm.
import { t } from '../core/i18n.js';
import { Weather, distance, flies, bearing } from './storm-hazards.js';
import { installTowerArt } from './tower-art.js';
import { FloorGauge } from '../ui/storm-gauge.js';

const PAD = 1.5; // Lift platform trigger radius.
const OUT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

/** Replace the wall under a gap with an open edge the wind can push through. */
function cutGap(map, gap) {
  const r = map.byId[gap.room], x = gap.side === 'E' ? r.x1 : r.x0;
  map.walls = map.walls.flatMap(w => {
    if (Math.abs((w.x0 + w.x1) / 2 - x) > .1 || w.z1 <= gap.from || w.z0 >= gap.to) return [w];
    return [{ ...w, z1: gap.from }, { ...w, z0: gap.to }].filter(p => p.z1 - p.z0 > .1);
  });
  map.edges.push({ room: gap.room, side: gap.side, at: x, from: gap.from, to: gap.to });
}

export class Tower extends Weather {
  constructor(stage, data) {
    super();
    this.s = stage; this.data = { controls: {}, ...data }; this.map = stage.map;
    const source = stage.g.levels[stage.id];
    this.floors = source.layout.floors.length;
    this.floorOf = Object.fromEntries(source.rooms.map(r => [r.id, r.floor]));
    for (const gap of data.gaps) cutGap(this.map, gap);
    this.lifts = this.map.links.filter(l => this.floorOf[l.a] !== this.floorOf[l.b]).map(l => {
      const end = (room, door, side) => ({ room, door, side, x: door.x + OUT[side][0] * 2.4, z: door.z + OUT[side][1] * 2.4,
        land: { x: door.x - OUT[side][0] * 2.2, z: door.z - OUT[side][1] * 2.2 } });
      return { link: l, ends: [end(l.a, l.pa, l.sideA), end(l.b, l.pb, l.sideB)] };
    });
    this.drums = Object.entries(data.drums).flatMap(([room, list]) => list.map(([x, z]) => ({ room, x, z, lit: 0 })));
    this.done = {};
    this.solids = data.solids;
    this.gust = { room: null, dir: [1, 0], warn: 0, blow: 0, lee: [] };
    this.guests = []; this.bellDone = false; this.floor = 1;
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.locked = true; shard.m.visible = false; this.shard = shard; }
    this.retry();
    if (typeof document !== 'undefined') { this.art = installTowerArt(this); this.gauge = new FloorGauge(stage.g.root); this.gauge.floor(1, this.floors); }
  }

  // ---------- stage hooks ----------
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = false; this.station = null; }
  stopHazards() {
    for (const k of this.strikes ?? []) k.tel?.remove();
    this.strikes = [];
    Object.assign(this.gust, { room: null, warn: 0, blow: 0 });
  }
  retry() {
    this.hide(); this.stopHazards(); this.clearGuests();
    this.hold = 0; this.nextStrike = 2.5; this.gustT = 0; this.flip = 1; this.ride = null; this.rideCool = 0; this.arrived = false;
    for (const d of this.drums) if (!this.done[d.room]) d.lit = 0;
    if (!this.s.rooms.armory.cleared) this.broken = new Set();
    this.reblock();
  }
  /** Colliders follow the drawn pieces; forges the elite has smashed drop out. */
  reblock() {
    this.blocks = [...this.solids.map(([x, z, r], i) => ({ x, z, r, i })).filter(b => !this.broken?.has(b.i)),
      ...this.drums.map(d => ({ x: d.x, z: d.z, r: this.data.drum.r }))];
  }
  enter(r) {
    this.hide(); this.stopHazards(); this.gustT = 0; this.nextStrike = 2.5; this.hold = 0;
    const hud = this.s.g.hud;
    if (r.id === 'secret' && !this.bellDone && !this.guests.length) {
      for (let i = 0; i < this.data.bell.guests; i++) {
        const f = this.s.spawnNow('enemy05', r.x0 + 4 + i % 2 * 4, r.z0 + 2 + i * 2); f.room = 'secret'; this.guests.push(f);
      }
    }
    if (r.id === 'vault' && !this.read) { this.read = true; hud.toast(t('tower.record')); return; }
    if (r.id === 'armory' && !this.s.rooms.armory.cleared) { hud.toast(t('tower.tip.armory')); this.s.g.shake?.(.6); this.s.g.audio?.play('sfx_env_vent_burst'); return; }
    if (['start', 'drumhall', 'balcony', 'secret'].includes(r.id) && !this.done[r.id] && !this.s.rooms[r.id].cleared) hud.toast(t('tower.tip.' + r.id));
  }
  /** The summit has no maze boss: reaching the altar hands over to the duel. */
  gateway(r) { return r.id === this.map.goal; }
  waveReady() {}
  blocked(r) { return r.id === 'drumhall' && !this.done.drumhall; }
  finale() { return false; }
  speed() { return 1; }
  inWater() { return false; }
  purify() {}
  /** The vanguard closes from both sides of the workshop. */
  spawn(room, id) {
    if (room.id !== 'armory' || id === 'enemy08') return;
    if (id.startsWith('elite')) return { x: room.cx, z: room.z0 + 4.5 };
    this.side = -(this.side ?? -1);
    const h = this.s.g.party.active, p = { x: room.cx + this.side * (room.w / 2 - 2.4), z: room.cz - 4 + Math.random() * 8 };
    return distance(h, p) > 5 && this.free(p.x, p.z, 1) ? p : undefined;
  }
  solid(x, z, r, who) { return !this.free(x, z, who === this.s.g.party.active ? r * .8 : r * .5); }

  // ---------- thunder drums ----------
  shenting() { return this.s.g.party.heroes.find(h => h.id === 'shenting' && h.alive); }
  roomDrums(id) { return this.drums.filter(d => d.room === id); }
  light(d) {
    d.lit = this.data.drum.sec;
    this.s.g.fx.ring(d.x, d.z, 2.2, 0x9fe6ff, .5); this.s.g.audio?.play('sfx_st_stomp', { vol: .7, pitch: 4 });
  }
  /** Chain lightning splits into every drum in reach. */
  chain(h) {
    const id = this.s.activeRoom?.id, drums = this.roomDrums(id);
    if (!drums.length || this.done[id]) return;
    const near = drums.filter(d => distance(h, d) <= this.data.drum.chain);
    for (const d of near) { this.s.g.fx.bolt(h, d, 0xbfe8ff, .35); this.art?.strike(d.x, d.z, .45); this.light(d); }
    if (near.length < drums.length) this.s.g.hud.toast(t('tower.drum.far'));
    this.solve(id);
  }
  solve(id) {
    const drums = this.roomDrums(id);
    if (this.done[id] || !drums.length || drums.some(d => d.lit <= 0)) return;
    this.done[id] = true; this.hide();
    const { g } = this.s;
    g.audio?.play('sfx_st_chain'); g.shake?.(.5);
    if (id === 'start') { g.addMeter?.(20); g.hud.toast(t('tower.drum.learned')); }
    else g.hud.banner(t('tower.drum.done'), t('tower.drum.doneSub'));
  }
  beat(dt, r, h) {
    const cfg = this.data.drum, { g } = this.s;
    let out = false;
    for (const d of this.drums) if (d.lit > 0 && !this.done[d.room] && (d.lit -= dt) <= 0) { d.lit = 0; out = true; }
    if (out) g.audio?.play('sfx_tell_warn', { pitch: -6, vol: .5 });
    const id = r?.id;
    if (this.done[id] || (this.s.rooms[id]?.cleared && id !== 'start')) return false;
    let drum = null, best = cfg.reach;
    for (const d of this.roomDrums(id)) { const k = distance(d, h); if (d.lit <= 0 && k <= best) { best = k; drum = d; } }
    if (!drum) return false;
    this.station = drum;
    const near = h.alive && !g.party.dodge && !g.party.dash;
    this.prompt = near;
    this.hold = near && g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * 2);
    if (this.hold + 1e-6 >= cfg.hold) { this.hold = 0; this.light(drum); this.hide(); this.solve(id); return false; }
    g.hud.holdPrompt(near, this.hold / cfg.hold, 'tower.strike'); return true;
  }

  // ---------- lifts ----------
  liftOpen(lift) { return !lift.link.lock || this.s.openLocks.has(lift.link.i); }
  board(dt, h) {
    const cfg = this.data.lift, { g } = this.s;
    if (this.ride) {
      const k = this.ride;
      k.t += dt; g.party.iframe = Math.max(g.party.iframe, .3); g.party.dash = g.party.dodge = null;
      if (k.t < cfg.ride * .6) g.party.place(k.from.x, k.from.z);
      else if (!k.moved) {
        k.moved = true; this.floor = this.floorOf[k.to.room];
        g.party.place(k.to.land.x, k.to.land.z); g.camRig.snap(k.to.land.x, k.to.land.z);
        this.gauge?.floor(this.floor, this.floors);
        g.hud.banner(t(k.up ? 'tower.up' : 'tower.down', { n: this.floor }), t('tower.floor.' + this.floor));
      }
      if (k.t >= cfg.ride) { this.ride = null; this.rideCool = .6; }
      return;
    }
    this.rideCool = Math.max(0, this.rideCool - dt);
    if (this.rideCool || this.s.sealed || !h.alive || g.storyOn) return;
    for (const lift of this.lifts) for (const [i, end] of lift.ends.entries()) {
      if (distance(end, h) > PAD || !this.liftOpen(lift)) continue;
      const to = lift.ends[1 - i];
      this.hide();
      this.ride = { t: 0, from: end, to, up: this.floorOf[to.room] > this.floorOf[end.room], lift };
      g.audio?.play('sfx_st_chain', { pitch: this.ride.up ? 3 : -3 }); g.audio?.play('sfx_door_open');
      return;
    }
  }

  // ---------- bell chamber ----------
  clearGuests() {
    for (const f of this.guests ?? []) if (!f.dead) { f.dead = true; f.tels?.forEach(x => x.remove()); this.s.g.scene.remove(f.mesh); }
    this.guests = [];
  }
  bell(h) {
    if (this.bellDone || !this.guests.length) return;
    const r = this.map.byId.secret;
    if (this.guests.every(f => f.dead)) {
      this.bellDone = true; this.guests = [];
      if (this.shard) { this.shard.locked = false; this.shard.m.visible = true; }
      this.s.g.audio?.play('sfx_door_open'); this.s.g.hud.toast(t('tower.bell.open'));
    } else if (h.x < r.x0 - 5) this.clearGuests();
  }

  // ---------- storm ----------
  lightning(dt, r, h) {
    const cfg = this.data.strikes[r?.id];
    this.resolveStrikes(r, h, dt);
    const live = cfg && !this.ride && !this.arrived && (r.id === this.map.goal || (r.id === 'secret' ? !this.bellDone : this.s.sealed === r.id));
    if (!live || (this.nextStrike -= dt) > 0) return;
    const spec = { ...this.data.strike, ...cfg };
    this.nextStrike = spec.every;
    const rods = this.blocks.filter(b => this.solids[b.i]?.[3] === 'rod' && b.x > r.x0 && b.x < r.x1 && b.z > r.z0 && b.z < r.z1);
    // Every other bolt is drawn to a rod, so cover from the wind costs distance from the charge.
    if (rods.length && (this.volley = !this.volley)) {
      const rod = rods.reduce((a, b) => distance(a, h) < distance(b, h) ? a : b);
      this.strikeAt(rod.x, rod.z, { ...spec, r: spec.r + .4 });
    } else this.strikeAt(h.x, h.z, spec);
  }
  /** The elite's charge breaks the forges it runs through. */
  smash() {
    if (this.s.sealed !== 'armory') return;
    const { g } = this.s;
    for (const f of g.foes) if (!f.dead && f.id === 'elite01' && f.state === 'dash') for (const b of this.blocks) {
      if (this.solids[b.i]?.[3] !== 'forge' || Math.hypot(f.x - b.x, f.z - b.z) > b.r + f.radius + .5) continue;
      this.broken.add(b.i); g.fx.ring(b.x, b.z, 2, 0xffc07a, .45); g.fx.disc(b.x, b.z, 1.4, 0xffc07a, .25); g.shake?.(.5); g.audio?.play('sfx_nestcore_break');
      this.reblock(); return;
    }
  }

  // ---------- guidance ----------
  goalRoom() {
    const { keys, rooms } = this.s;
    if (!keys.has('lift1')) return 'drumhall';
    if (!keys.has('lift2')) return 'armory';
    return rooms.lookout.cleared ? 'summit' : 'lookout';
  }
  /** First door or platform on the open route from the current room. */
  waypoint(from, to) {
    const seen = new Set([from]), queue = [[from, null]];
    while (queue.length) {
      const [id, first] = queue.shift();
      for (const l of this.map.links) {
        const other = l.a === id ? l.b : l.b === id ? l.a : null;
        if (!other || seen.has(other) || (l.lock && !this.s.openLocks.has(l.i))) continue;
        seen.add(other);
        const lift = this.lifts.find(x => x.link === l);
        const step = first ?? (lift ? lift.ends[l.a === id ? 0 : 1] : l.a === id ? l.pa : l.pb);
        if (other === to) return step;
        queue.push([other, step]);
      }
    }
    const r = this.map.byId[to]; return { x: r.cx, z: r.cz };
  }
  objective() {
    const s = this.s, r = s.activeRoom, id = r?.id, h = s.g.party.active;
    if (this.ride) return t('tower.riding');
    if (this.arrived) return t('tower.summit');
    if (s.sealed === 'drumhall' && !this.done.drumhall) {
      const drums = this.roomDrums(id), n = drums.filter(d => d.lit > 0).length;
      const how = this.prompt ? 'tower.drum.hold' : h.id === 'shenting' ? 'tower.drum.chain' : this.shenting() ? 'tower.drum.swap' : 'tower.drum.hand';
      const near = drums.filter(d => !d.lit).sort((a, b) => distance(h, a) - distance(h, b))[0];
      const where = near && how !== 'tower.drum.hold' && distance(h, near) > this.data.drum.reach ? ' ' + bearing(h, near) : '';
      return t('tower.drum.obj', { n, total: drums.length, text: t(how) + where });
    }
    if (s.sealed === 'balcony') return t('tower.gallery');
    if (s.sealed === 'armory') return t('tower.ambush');
    if (s.sealed) return t('tower.fight');
    if (id === 'secret' && this.guests.length) return t('tower.bell', { n: this.guests.filter(f => !f.dead).length });
    const to = this.goalRoom();
    if (id === this.map.goal) return t('tower.altar');
    const text = bearing(h, this.waypoint(s.current?.id ?? this.lastRoom ?? this.map.start, to));
    if (to === 'armory' && this.floor === 1) return t('tower.choose');
    return t('tower.go.' + to, { text });
  }

  // ---------- each frame ----------
  update(dt) {
    const s = this.s, { g } = s, h = g.party.active, r = s.activeRoom;
    if (s.current) { this.lastRoom = s.current.id; if (!this.ride) { const floor = this.floorOf[s.current.id]; if (floor !== this.floor) { this.floor = floor; this.gauge?.floor(floor, this.floors); } } }
    if (s.rooms.drumhall.cleared && s.checkpoint === this.map.start) s.checkpoint = 'drumhall';
    this.blowing(dt, r, h); this.lightning(dt, r, h); this.smash(); this.bell(h); this.slide(dt, h);
    const busy = this.beat(dt, r, h);
    if (!busy) this.hide();
    this.board(dt, h);
    const goal = this.map.byId[this.map.goal];
    if (!this.arrived && s.current === goal && h.alive && h.z < goal.z0 + 19 && !g.storyOn) {
      this.arrived = true; this.stopHazards(); this.hide();
      g.audio?.play('sfx_st_ult');
      s.beat('summit', () => s.complete());
    }
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.hide(); this.clearGuests(); this.gauge?.dispose(); this.art?.dispose(); }
}
