// Day and night over Kunlun (5-1 and 5-2): floors of light that only carry a body by day, passages that open
// under one sky, and the core guards whose shields must be flanked. Eye and Rings add their own rooms on top.
import { t } from '../core/i18n.js';
import { Weather, distance, flies } from './storm-hazards.js';

export const inRect = ([x0, z0, x1, z1], x, z, pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const OUT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };


export class Sky extends Weather {
  constructor(stage, data) {
    super();
    this.s = stage; this.data = data; this.map = stage.map; this.solids = data.solids;
    this.day = true; this.left = data.sky.first; this.night = 0; this.locked = null; this.done = {}; this.turns = 0;
    // Passages that only open under one sky. They stop the way in, never the way out.
    this.gates = data.gates.map(([from, to, sky]) => {
      const l = this.map.links.find(k => (k.a === from && k.b === to) || (k.b === from && k.a === to)), first = l.a === from;
      const p = first ? l.pa : l.pb, out = OUT[first ? l.sideA : l.sideB];
      return { link: l.i, from, to, sky, out, at: { x: p.x + out[0] * 1.5, z: p.z + out[1] * 1.5 } };
    });
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.x = data.shardAt[0]; shard.z = data.shardAt[1]; shard.m.position.set(shard.x, .9, shard.z); }
  }
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = null; }
  once(key, text) { if (!this.done[key]) { this.done[key] = true; this.s.g.hud.toast(t(text)); } }
  hasShard() { return this.s.pickups?.some(p => p.kind === 'shard' && p.got) ?? false; }

  // ---------- day and night ----------
  period() { return this.data.sky.every; }
  warning() { return Math.min(this.data.sky.warn, this.period() * .3); }
  held() { return false; }
  get words() { return 'eye'; }
  get soon() { return !this.held() && this.left <= this.warning(); }
  sky(dt) {
    this.pass(dt);
    this.night = Math.max(0, Math.min(1, this.night + (this.day ? -dt : dt) / .7));
  }
  pass(dt) {
    if (this.held()) {
      if (this.day !== (this.locked === 'day')) this.turn();
      this.left = this.data.sky.every;
    } else if ((this.left -= dt) <= 0) { this.turn(); this.left = this.period(); }
  }
  turn() {
    this.day = !this.day; this.turns++; this.flow = null;
    const { g } = this.s;
    g.audio?.play(this.day ? 'sfx_nestcore_hatch' : 'sfx_env_vent_burst', { vol: .5, pitch: this.day ? 3 : -5 });
    this.art?.turned();
    if (this.turns < 3) g.hud.toast(t(this.words + (this.day ? '.dawn' : '.dusk')));
    this.settle();
  }
  /** Wings and the dragon itself do not need a floor. */
  soars(who) { return flies(who) || !!who.def?.isBoss; }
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
    if (this.day && !(who && this.soars(who)) && this.inPane(x, z, rr)) return true;
    if (!who) return false;
    if (!this.day && !this.soars(who) && this.inShift(x, z, rr)) return true;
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
      if (f.dead || f.def.isProp || this.soars(f) || !this.solid(f.x, f.z, f.radius, f)) continue;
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
  }
  /** Walk round whatever the sky put in the way: one flood from the hero serves the whole room. */
  steer(dt, h, rooms) {
    const room = this.map.byId[this.s.sealed];
    if (!room || !rooms.includes(room.id)) return;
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
      if (f.dead || f.def.isProp || this.soars(f) || f.state !== 'chase' || f.stun > 0 || f.room !== room.id) continue;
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
}
