// Kunlun core rules (5-1): the eye that turns day into night, floors that only exist by one of them,
// core guards that must be flanked, research terminals, the mirror altar, Menghuai's spikes and the reactor.
// Shares the stage hook set with Tides, Storm, Tower, Mine and Forge.
import { t } from '../core/i18n.js';
import { Weather, distance, bearing, firstStep, flies } from './storm-hazards.js';
import { installEyeArt } from './eye-art.js';
import { SkyGauge } from '../ui/storm-gauge.js';

const inRect = ([x0, z0, x1, z1], x, z, pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const segment = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k);
};
const OUT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

export class Eye extends Weather {
  constructor(stage, data) {
    super();
    this.s = stage; this.data = data; this.map = stage.map; this.solids = data.solids;
    this.day = true; this.left = data.sky.first; this.night = 0; this.locked = null; this.done = {}; this.turns = 0;
    this.beams = Object.entries(data.beams.rooms).flatMap(([room, list]) => list.map(([x0, z0, x1, z1], i) => ({ room, i, a: { x: x0, z: z0 }, b: { x: x1, z: z1 } })));
    // Passages that only open under one sky. They stop the way in, never the way out.
    this.gates = data.gates.map(([from, to, sky]) => {
      const l = this.map.links.find(k => (k.a === from && k.b === to) || (k.b === from && k.a === to)), first = l.a === from;
      const p = first ? l.pa : l.pb, out = OUT[first ? l.sideA : l.sideB];
      return { link: l.i, from, to, sky, out, at: { x: p.x + out[0] * 1.5, z: p.z + out[1] * 1.5 } };
    });
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.x = data.shardAt[0]; shard.z = data.shardAt[1]; shard.m.position.set(shard.x, .9, shard.z); }
    this.retry();
    if (typeof document !== 'undefined') { this.art = installEyeArt(this); this.gauge = new SkyGauge(stage.g.root); }
  }

  // ---------- stage hooks ----------
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = null; }
  stopHazards() {
    for (const b of this.beams) { b.tel?.remove(); b.tel = null; b.state = 'idle'; }
    for (const k of this.spikes ?? []) this.pull(k);
    this.spikes = [];
  }
  retry() {
    this.hide(); this.stopHazards();
    this.hold = 0; this.clock = 0; this.slowT = 0; this.burnT = 0; this.spikeT = 0; this.flow = null; this.guards = false;
    if (!this.terminals || !this.s.rooms?.office?.cleared) this.terminals = this.data.office.terminals.map(([x, z]) => ({ x, z, p: 0, read: false }));
    this.left = Math.max(this.left, this.data.sky.first);
    this.blocks = this.solids.map(([x, z, r], i) => ({ x, z, r, i }));
  }
  gateway() { return false; }
  waveReady() {}
  inWater() { return false; }
  purify() {}
  chain() {}
  speed() { return this.slowT > 0 ? 1 - this.data.spikes.slow : 1; }
  holdsLock() { return false; }
  granted(key) {
    if (key !== 'mirror') return;
    this.locked = 'day';
    if (!this.day) this.turn();
    this.s.g.hud.toast(t('eye.locked.day'));
  }
  blocked(r) { return r.id === 'office' && !this.terminals.every(k => k.read); }
  story(r, offer) {
    const beat = { office: 'archive', elite: 'truce' }[r.id];
    if (beat) this.s.beat(beat, offer); else offer();
  }
  /** The last guards fall and the door opens on the father; there is no beast here. */
  finale(r) {
    if (r.id !== 'core') return false;
    this.stopHazards();
    this.s.beat('father', () => this.s.complete());
    return true;
  }
  enter(r) {
    this.hide(); this.flow = null;
    const { s } = this, hud = s.g.hud, st = s.rooms[r.id];
    for (const b of this.beams) { b.tel?.remove(); b.tel = null; b.state = 'idle'; }
    const once = (key, text) => { if (!this.done[key]) { this.done[key] = true; hud.toast(t(text)); } };
    if (r.id !== 'secret') { this.guards = false; this.burnT = 0; }
    if (r.id === 'start') once('start', 'eye.tip.start');
    else if (r.id === 'vault') once('vault', 'eye.photo');
    else if (r.id === 'secret' && !this.hasShard()) { once('secret', 'eye.tip.reactor'); this.posted(r); }
    else if (r.id === 'rest') s.beat('doorway');
    if (st.cleared || st.active) return;
    if (r.id === 'observatory') once('guard', 'eye.tip.guard');
    else if (r.id === 'lightbridge') once('bridge', 'eye.tip.bridge');
    else if (r.id === 'shadowpath') once('shadow', 'eye.tip.shadow');
    else if (r.id === 'crystal') once('crystal', 'eye.tip.crystal');
    else if (r.id === 'office') s.beat('shadowway', () => once('office', 'eye.tip.office'));
    else if (r.id === 'eyealtar') { hud.toast(t('eye.tip.altar')); this.left = Math.min(this.left, this.data.sky.altar); }
    else if (r.id === 'elite') s.beat('spikes', () => once('elite', 'eye.tip.spikes'));
    else if (r.id === 'core') { hud.toast(t('eye.tip.core')); this.left = Math.min(this.left, this.data.sky.core); }
  }

  // ---------- day and night ----------
  period() { return this.data.sky[{ eyealtar: 'altar', core: 'core' }[this.s.sealed]] ?? this.data.sky.every; }
  warning() { return Math.min(this.data.sky.warn, this.period() * .3); }
  /** The mirror holds the sky everywhere but at the core, where the eye answers to someone else. */
  held() { return !!this.locked && this.s.sealed !== 'core'; }
  get soon() { return !this.held() && this.left <= this.warning(); }
  sky(dt) {
    if (this.held()) {
      if (this.day !== (this.locked === 'day')) this.turn();
      this.left = this.data.sky.every;
    } else if ((this.left -= dt) <= 0) { this.turn(); this.left = this.period(); }
    this.night = Math.max(0, Math.min(1, this.night + (this.day ? -dt : dt) / .7));
  }
  turn() {
    this.day = !this.day; this.turns++; this.flow = null;
    const { g } = this.s;
    g.audio?.play(this.day ? 'sfx_nestcore_hatch' : 'sfx_env_vent_burst', { vol: .5, pitch: this.day ? 3 : -5 });
    this.art?.turned();
    if (this.turns < 3) g.hud.toast(t(this.day ? 'eye.dawn' : 'eye.dusk'));
    this.settle();
  }
  /** Floors in `shift` are light: they carry a body by day and are gone at night. */
  inShift(x, z, pad = 0) {
    for (const list of Object.values(this.data.shift)) for (const r of list) if (inRect(r, x, z, pad)) return true;
    const { center: [cx, cz], r0, r1, cross } = this.data.ring, dx = Math.abs(x - cx), dz = Math.abs(z - cz), d = Math.hypot(dx, dz);
    return d > r0 - pad && d < r1 + pad && Math.min(dx, dz) > cross - pad;
  }
  inPane(x, z, pad = 0) { return this.data.panes.some(r => inRect(r, x, z, pad)); }
  free(x, z, r) { return super.free(x, z, r) && !this.inShift(x, z, r) && !this.inPane(x, z, r); }
  solid(x, z, r, who) {
    const hero = who === this.s.g.party.active, rr = hero ? r * .8 : r * .5;
    if (!super.free(x, z, rr)) return true;
    // Glass stands by day and stops shots as well as bodies.
    if (this.day && !(who && flies(who)) && this.inPane(x, z, rr)) return true;
    if (!who) return false;
    if (!this.day && !flies(who) && this.inShift(x, z, rr)) return true;
    return hero && this.gates.some(k => this.shut(k) && this.crossing(k, who, x, z));
  }
  shut(k) { return (this.day ? 'day' : 'night') !== k.sky; }
  crossing(k, who, x, z) {
    if (Math.abs(x - k.at.x) > 1.9 || Math.abs(z - k.at.z) > 1.9) return false;
    const along = (px, pz) => (px - k.at.x) * k.out[0] + (pz - k.at.z) * k.out[1];
    return along(x, z) > -.4 && along(x, z) < .8 && along(x, z) > along(who.x, who.z);
  }
  /** Whoever stood on the light when it went out falls; whoever stood beside it is nudged clear. */
  settle() {
    const { g } = this.s, h = g.party.active, cfg = this.data.fall;
    if (h?.alive && this.inShift(h.x, h.z) && !this.day) {
      const back = cfg.back[this.s.activeRoom?.id], p = back ? { x: back[0], z: back[1] } : this.clearSpot(h);
      g.party.place(p.x, p.z); g.fx.ring(p.x, p.z, 1.6, 0x8fd8ff, .5); g.hud.toast(t('eye.fell'));
      g.party.hurt(cfg.dmg, { name: t('eye.fall') });
    } else if (h?.alive && this.solid(h.x, h.z, h.radius, h)) { const p = this.clearSpot(h); g.party.place(p.x, p.z); }
    for (const f of g.foes) {
      if (f.dead || f.def.isProp || flies(f) || !this.solid(f.x, f.z, f.radius, f)) continue;
      const fell = !this.day && this.inShift(f.x, f.z), p = this.clearSpot(f);
      f.x = p.x; f.z = p.z;
      if (fell) { f.cancel?.(); f.stun = Math.max(f.stun ?? 0, 1.2); f.hurt(f.maxHp * cfg.foe, { quiet: false }); }
    }
  }
  clearSpot(who) {
    const { s } = this, room = s.activeRoom;
    for (let d = .4; d < 9; d += .4) for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, x = who.x + Math.cos(a) * d, z = who.z + Math.sin(a) * d;
      if (room && !inRect([room.x0 + .6, room.z0 + .6, room.x1 - .6, room.z1 - .6], x, z)) continue;
      if (!this.solid(x, z, who.radius, who) && s.canWalk(x, z, who.radius, who)) return { x, z };
    }
    return { x: who.x, z: who.z };
  }

  // ---------- foes ----------
  /** Called for every spawn. A core guard's shield covers its front until it swings. */
  arrive(f) {
    if (f.id === 'enemy10') {
      const cos = Math.cos(this.data.guard.arc / 360 * Math.PI);
      f.turnRate = this.data.guard.turn * Math.PI / 180;
      f.open = () => f.state === 'recover' || f.stun > 0 || f.bound > 0;
      f.parry = o => {
        if (!o.dir || o.ult || f.open()) return false;
        const l = Math.hypot(o.dir.x, o.dir.z);
        return l > 0 && -(o.dir.x * f.face.x + o.dir.z * f.face.z) / l > cos;
      };
    }
    // Spikes are planted by the rules below, where each one can be seen and broken.
    if (f.id === 'elite05') f.def.attacks = f.def.attacks.filter(a => a.id !== 'elite05_spikes');
  }
  spawn(room, id) {
    if (room.id === 'lightbridge' && id === 'enemy02') { this.side = ((this.side ?? 0) + 1) % 2; const [x, z] = this.data.floats[this.side]; return { x, z }; }
    if (room.id === 'observatory' && id === 'enemy05' && !this.day) {
      this.pit = ((this.pit ?? 0) + 1) % this.data.shift.observatory.length;
      const [x0, z0, x1, z1] = this.data.shift.observatory[this.pit]; return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
    }
  }
  /** Walk round whatever the sky put in the way: one flood from the hero serves the whole room. */
  steer(dt, h) {
    const room = this.map.byId[this.s.sealed];
    if (!room || !['observatory', 'lightbridge', 'eyealtar', 'core', 'crystal', 'office'].includes(room.id)) return;
    const w = Math.floor(room.w), n = Math.floor(room.h), at = (x, z) => Math.max(0, Math.min(w - 1, Math.floor(x - room.x0))) + w * Math.max(0, Math.min(n - 1, Math.floor(z - room.z0)));
    if (!this.flow || (this.flow.t -= dt) <= 0) {
      const steps = new Int16Array(w * n).fill(-1), start = at(h.x, h.z), queue = [start], probe = { id: 'probe', x: 0, z: 0 };
      steps[start] = 0;
      for (let q = 0; q < queue.length; q++) {
        const c = queue[q], i = c % w, j = (c - i) / w;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = i + a, z = j + b, k = x + w * z;
          if (x < 0 || z < 0 || x >= w || z >= n || steps[k] >= 0 || this.solid(room.x0 + x + .5, room.z0 + z + .5, .8, probe)) continue;
          steps[k] = steps[c] + 1; queue.push(k);
        }
      }
      this.flow = { t: .35, steps };
    }
    const { steps } = this.flow;
    for (const f of this.s.g.foes) {
      if (f.dead || f.def.isProp || flies(f) || f.state !== 'chase' || f.stun > 0 || f.room !== room.id) continue;
      const d = distance(f, h); let barred = false;
      for (let k = 1; k < d && !barred; k++) barred = this.solid(f.x + (h.x - f.x) * k / d, f.z + (h.z - f.z) * k / d, f.radius, f);
      if (!barred) continue;
      const c = at(f.x, f.z), i = c % w, j = (c - i) / w; let best = steps[c] < 0 ? 1e6 : steps[c], to = null;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= w || z >= n) continue;
        const v = steps[x + w * z];
        if (v >= 0 && v < best && !(a && b && (steps[i + a + w * j] < 0 || steps[i + w * (j + b)] < 0))) { best = v; to = { x: room.x0 + x + .5, z: room.z0 + z + .5 }; }
      }
      if (!to) continue;
      const l = distance(f, to) || 1, step = f.def.speed * 1.5 * dt;
      f.moveBy?.((to.x - f.x) / l * step, (to.z - f.z) / l * step);
    }
  }

  // ---------- light ----------
  /** By day the crystals throw a beam to their neighbour: a marked line, then the flash. */
  shine(dt, r, h) {
    const cfg = this.data.beams, { g } = this.s;
    for (const b of this.beams) {
      const live = this.s.sealed === b.room && r?.id === b.room && this.day && !this.soon;
      if (!live) { b.tel?.remove(); b.tel = null; b.state = 'idle'; b.t = cfg.first + b.i * cfg.gap; continue; }
      b.t -= dt;
      if (b.state === 'idle' && b.t <= cfg.warn) {
        b.state = 'warn';
        const len = distance(b.a, b.b), dir = { x: (b.b.x - b.a.x) / len, z: (b.b.z - b.a.z) / len };
        b.tel = g.fx.telegraph({ shape: 'rect', len, w: cfg.w }, () => b.a, () => dir, b.t, 0xffd25a); g.audio?.play('sfx_tell_warn', { pitch: 5, vol: .4 });
      }
      if (b.state === 'warn' && b.t <= 0) {
        b.tel?.remove(); b.tel = null; b.state = 'flash';
        if (h.alive && !g.party.dodge && segment(h, b.a, b.b) < cfg.w / 2 + h.radius * .5) g.party.hurt(cfg.dmg, { name: t('eye.beam') });
        for (const f of g.foes) if (!f.dead && !f.def.isProp && f.room === b.room && segment(f, b.a, b.b) < cfg.w / 2) f.hurt(cfg.dmg * 2, { quiet: true });
      }
      if (b.state === 'flash' && b.t <= -cfg.burn) { b.state = 'idle'; b.t = cfg.every; }
    }
  }

  // ---------- terminals, altar and the old reactor ----------
  hasShard() { return this.s.pickups?.some(p => p.kind === 'shard' && p.got) ?? false; }
  read(dt, h) {
    if (this.s.sealed !== 'office') return false;
    const cfg = this.data.office, k = this.terminals.find(q => !q.read && distance(q, h) <= cfg.reach);
    if (!k || !h.alive) return false;
    this.prompt = k; k.p += dt;
    this.s.g.hud.holdPrompt(true, k.p / cfg.sec, 'eye.read');
    if (k.p + 1e-6 >= cfg.sec) {
      k.read = true; this.hide();
      const n = this.terminals.filter(q => q.read).length;
      this.s.g.hud.toast(t('eye.log.' + n)); this.s.g.audio?.play('sfx_pickup_key', { vol: .7 });
      return false;
    }
    return true;
  }
  altar(dt, h) {
    if (!this.s.keys.has('mirror') || this.s.sealed || this.s.current?.id !== 'eyealtar') return false;
    const cfg = this.data.altar, p = { x: cfg.at[0], z: cfg.at[1] }, { g } = this.s;
    if (distance(h, p) > cfg.reach || !h.alive) return false;
    const near = !g.party.dodge && !g.party.dash;
    if (near) this.prompt = p;
    this.hold = near && g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * 2);
    if (this.hold + 1e-6 >= cfg.hold) {
      this.hold = -.6; this.hide(); this.locked = this.locked === 'day' ? 'night' : 'day';
      g.hud.toast(t('eye.locked.' + this.locked)); g.audio?.play('sfx_ui_confirm');
      return false;
    }
    g.hud.holdPrompt(near, Math.max(0, this.hold) / cfg.hold, this.locked === 'day' ? 'eye.tonight' : 'eye.today');
    return true;
  }
  posted(r) {
    if (this.guards) return;
    this.guards = true;
    if (this.s.g.foes.some(f => !f.dead && f.room === r.id)) return;
    for (const [x, z] of this.data.reactor.guards) { const f = this.s.spawnNow('enemy10', x, z); f.room = 'secret'; }
  }
  radiate(dt, r, h) {
    if (r?.id !== 'secret' || this.hasShard() || !h.alive || this.s.g.dev?.god) { this.burnT = 0; return; }
    const cfg = this.data.reactor;
    if ((this.burnT += dt) < cfg.tick) return;
    this.burnT -= cfg.tick; this.s.g.party.applyHurt(cfg.dmg, null);
  }

  // ---------- Menghuai's spikes ----------
  plant(x, z) {
    const f = this.s.spawnNow('prop_spike', x, z);
    f.room = 'spikes'; this.spikes.push({ f, x, z, life: this.data.spikes.life, t: 0 });
  }
  pull(k) { k.tel?.remove(); if (!k.f.dead) { k.f.dead = true; this.s.g.scene.remove(k.f.mesh); } }
  thorns(dt, h) {
    this.slowT -= dt;
    const cfg = this.data.spikes, { g } = this.s, owner = this.s.sealed === 'elite' && g.foes.find(f => !f.dead && f.id === 'elite05');
    if (!owner) { if (this.spikes.length) { for (const k of this.spikes) this.pull(k); this.spikes = []; } return; }
    this.spikeT -= dt;
    if (this.spikeT <= 0 && owner.state === 'chase' && this.spikes.length < cfg.max) {
      this.spikeT = cfg.every;
      const x = owner.x - owner.face.x * 1.3, z = owner.z - owner.face.z * 1.3;
      if (super.free(x, z, .5) && this.s.canWalk(x, z, .5, owner)) this.plant(x, z);
    }
    this.spikes = this.spikes.filter(k => {
      k.life -= dt;
      if (k.f.dead || k.life <= 0) { this.pull(k); return false; }
      if (!k.tel) {
        if (!h.alive || distance(h, k) > cfg.trigger) return true;
        k.t = cfg.warn; k.tel = g.fx.telegraph({ shape: 'circle', r: cfg.r }, () => k, () => ({ x: 0, z: 1 }), cfg.warn, 0xff3b4e);
        g.audio?.play('sfx_tell_warn', { pitch: 6, vol: .5 });
      } else if ((k.t -= dt) <= 0) {
        if (h.alive && distance(h, k) <= cfg.r + h.radius && !g.party.dodge && g.party.hurt(cfg.dmg, { from: owner, name: t('eye.spike') })) this.slowT = cfg.slowSec;
        // The rattle tells its owner exactly where to look.
        owner.gap = 0; owner.cds = {}; this.pull(k); return false;
      }
      return true;
    });
  }

  // ---------- guidance ----------
  goalRoom() {
    const { keys, rooms, rested } = this.s;
    return !keys.has('trace') ? 'office' : !keys.has('mirror') ? 'eyealtar' : !rooms.elite.cleared ? 'elite' : rested ? 'core' : 'rest';
  }
  waypoint(from, to) {
    return firstStep(this.map, l => (!l.lock || this.s.openLocks.has(l.i)) && !this.gates.some(k => k.link === l.i && this.shut(k) && from !== k.to), from, to);
  }
  objective() {
    const s = this.s, id = s.sealed, h = s.g.party.active;
    if (id === 'office') { const n = this.terminals.filter(k => k.read).length; return n < 3 ? t('eye.obj.read', { n }) : t('eye.obj.fight'); }
    if (id === 'lightbridge') return t(this.day ? 'eye.obj.bridge' : 'eye.obj.ribs');
    if (id === 'elite') return t(this.spikes.length ? 'eye.obj.spikes' : 'eye.obj.elite');
    if (id === 'core') return t('eye.obj.guard');
    if (id === 'eyealtar') return t('eye.obj.hold');
    if (id) return t(s.g.foes.some(f => !f.dead && f.id === 'enemy10' && f.room === id) ? 'eye.obj.flank' : 'eye.obj.fight');
    const from = s.current?.id ?? this.lastRoom ?? this.map.start;
    if (from === 'secret' && !this.hasShard()) return t('eye.obj.shard');
    const to = this.goalRoom();
    if (to === 'elite' && this.locked === 'night' && from !== 'elite') {
      const [x, z] = this.data.altar.at;
      return t('eye.obj.lock') + ' ' + bearing(h, from === 'eyealtar' ? { x, z } : this.waypoint(from, 'eyealtar'));
    }
    return t('eye.obj.' + to) + (from === to ? '' : ' ' + bearing(h, this.waypoint(from, to)));
  }

  // ---------- each frame ----------
  update(dt) {
    const s = this.s, h = s.g.party.active, r = s.activeRoom;
    if (s.current) this.lastRoom = s.current.id;
    this.clock += dt;
    this.sky(dt); this.shine(dt, r, h); this.thorns(dt, h); this.radiate(dt, r, h);
    if (s.sealed) { this.takeTurns(s.sealed); this.steer(dt, h); this.slide(dt, h); }
    if (!this.read(dt, h) && !this.altar(dt, h)) { this.hide(); this.hold = Math.min(0, this.hold + dt); }
    this.gauge?.sky(this.day, this.held() ? null : this.left, this.period(), this.soon);
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.hide(); this.gauge?.dispose(); this.art?.dispose(); }
}
