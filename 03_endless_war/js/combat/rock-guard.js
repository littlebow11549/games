// Shi Po's kit: shell guard, ground line, landing taunt and the fortress.
// Every number comes from heroes.json. Effects reuse the shared earth ink until his own set arrives.
import { hitShape, normalize } from './shapes.js';

// He has no recordings of his own yet; borrow the shared cues, pitched down.
const SOUND = { shipo_atk:['sfx_brave_swing',{pitch:-4,vol:.7}], shipo_shell:['sfx_foe_hit',{pitch:-9,vol:.7}], block:['sfx_foe_hit',{pitch:-6,vol:.6}],
  shipo_quake:['sfx_nestcore_break',{vol:.7}], slam:['sfx_hero_atk_heavy',{pitch:-3}], shipo_tagin:['sfx_hero_atk_heavy',{pitch:-5,vol:.7}], shipo_ult:['sfx_nestcore_break',{pitch:-3}] };
const KINDS = new Set(['guard', 'ground_line', 'taunt']);

export class RockGuard {
  constructor(party) { this.p = party; this.on = null; }
  get g() { return this.p.g; }
  get ink() { return this.g.reduceMotion ? null : this.g.fx?.ink ?? null; }
  stop() { this.on = null; }
  holds(h) { return !!this.on && this.on.hero === h; }
  sound(id) { const s = SOUND[id]; if (s) this.g.audio?.play(...s); }

  update(dt) {
    const s = this.on;
    if (!s) return;
    if (!s.hero.alive || s.hero !== this.p.active || this.p.form?.on) { this.on = null; return; }
    if ((s.t -= dt) <= 0) this.slam();
  }

  /** Returns true when the skill belongs to this kit. */
  cast(s, h) {
    if (!KINDS.has(s.kind)) return false;
    const p = s.params;
    this.sound(s.id);
    if (s.kind === 'taunt') { this.shelter(h.maxHp * p.absorbPctMaxHp, p.tauntSec); this.taunt(h, p.r, p.tauntSec); return true; }
    const near = this.p.nearest(h, s.kind === 'guard' ? 7 : p.len + 1);
    if (near && Math.hypot(near.x - h.x, near.z - h.z) > .001) h.face = normalize(near.x - h.x, near.z - h.z);
    if (s.kind === 'guard') {
      this.on = { hero: h, t: p.sec, p };
      this.g.fx.ring(h.x, h.z, 1.6, h.color, .35);
    } else this.line(s, h);
    return true;
  }

  line(s, h) {
    const { g, ink } = this, p = s.params, f = h.face;
    for (const foe of g.foes) if (!foe.dead && hitShape({ shape: 'rect', len: p.len, w: p.w }, h, f, foe, foe.radius))
      this.p.dealDamage(foe, p.dmg, { skill: true, skillId: s.id, stun: p.stun, dir: f });
    for (let i = 0; i < 3; i++) {
      const d = p.len * (i + .5) / 3, x = h.x + f.x * d, z = h.z + f.z * d;
      if (ink) ink.quake(x, z, p.w / 2 + .3, false); else g.fx.disc(x, z, p.w / 2, h.color, .3);
    }
    g.shake(.4);
  }

  /** The guard runs out: the shell is driven into the ground. */
  slam() {
    const { hero: h, p } = this.on, { g, ink } = this;
    this.on = null;
    const r = p.endSlamR + (g.bless.has('bless06_d') ? 1 : 0);
    h.artCue = { name: 'skill', sec: .5, skill: 'guard_end' };
    this.p.skillHits = 0;
    this.sound('slam');
    for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r }, h, h.face, f, f.radius))
      this.p.dealDamage(f, p.endSlamDmg, { skill: true, skillId: 'shipo_shell', dir: normalize(f.x - h.x, f.z - h.z) });
    if (ink) ink.quake(h.x, h.z, r, false); else g.fx.disc(h.x, h.z, r, h.color, .3);
    g.shake(.3);
  }

  /** Foes in reach leave whoever they were chasing and come for the party. */
  taunt(h, r, sec) {
    for (const f of this.g.foes) if (!f.dead && !f.def.isProp && Math.hypot(f.x - h.x, f.z - h.z) <= r + f.radius) { f.taunted = Math.max(f.taunted ?? 0, sec); f.target = null; }
    this.g.fx.ring(h.x, h.z, r, h.color, .5);
  }
  /** A weaker barrier never replaces a stronger one. */
  shelter(hp, sec) {
    hp *= this.g.bless.healMul();
    const now = this.p.barrier;
    if (!now || now.hp < hp) this.p.barrier = { hp, sec };
  }

  fortress(h, p) {
    const { g, ink } = this;
    this.sound('shipo_ult');
    this.shelter(h.maxHp * p.absorbPctMaxHpParty, p.sec);
    this.taunt(h, p.tauntR, p.sec);
    for (const f of g.foes) if (!f.dead && hitShape({ shape: 'circle', r: p.quakeR }, h, h.face, f, f.radius))
      this.p.dealDamage(f, p.quakeDmg, { skill: true, ult: true, heavy: true, dir: normalize(f.x - h.x, f.z - h.z) });
    if (ink) ink.quake(h.x, h.z, p.quakeR, true); else g.fx.disc(h.x, h.z, p.quakeR, h.color, .4);
  }

  /** What the raised shell does to a hit: 0 stops it, 1 lets it through. Only the front arc counts. */
  takes(o) {
    const s = this.on, h = this.p.active;
    if (!s || s.hero !== h) return 1;
    const d = o.shot || !o.from ? o.dir : { x: h.x - o.from.x, z: h.z - o.from.z };
    if (!d || Math.hypot(d.x, d.z) < .001) return 1;
    const n = normalize(d.x, d.z);
    if (-(n.x * h.face.x + n.z * h.face.z) < Math.cos(s.p.arc * Math.PI / 360)) return 1;
    this.sound('block');
    this.ink?.star('earth', h.x + h.face.x * .8, 1.1, h.z + h.face.z * .8, .9, { life: .16, n: 9 });
    return o.shot ? (s.p.blockProjectiles ? 0 : 1) : 1 - s.p.meleeReduce;
  }
}
