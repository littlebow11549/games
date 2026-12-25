// Between sky and earth (5-2): the turning rings and their winch, the gaze that sweeps the candle gallery,
// the resonator that calls Shenting back, a street where gravity flips, and the torch dragon itself.
// Shares the stage hook set with Tides, Storm, Tower, Mine, Forge and Eye.
import { t } from '../core/i18n.js';
import { distance, bearing, firstStep, flies } from './storm-hazards.js';
import { Sky } from './sky.js';
import { installRingArt } from './rings-art.js';
import { SkyGauge } from '../ui/storm-gauge.js';

const FIGHTS = ['outerW', 'outerE', 'outerN', 'midW', 'midE', 'midS', 'boss'];
const PULLS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export class Rings extends Sky {
  constructor(stage, data) {
    super(stage, data);
    this.strikeName = 'ring.claw'; this.strikes = []; this.clock = 0; this.joined = false;
    // Two voices at the resonator. The party stays free to fight; these only have to keep singing.
    this.singers = data.singers.at.map(([x, z], i) => {
      const m = { i, who: data.singers.who[i], x, z, radius: .4, maxHp: data.singers.hp, hp: data.singers.hp, civilian: true, p: 0 };
      Object.defineProperty(m, 'alive', { get: () => m.hp > 0 });
      m.hurt = dmg => this.hush(m, dmg);
      return m;
    });
    this.retry();
    if (typeof document !== 'undefined') { this.art = installRingArt(this); this.gauge = new SkyGauge(stage.g.root); }
  }

  // ---------- stage hooks ----------
  stopHazards() {
    for (const k of this.strikes) k.tel?.remove();
    this.strikes = [];
    this.beam?.tel?.remove(); this.beam = { state: 'idle', t: this.data.gaze.first, dir: 1, z: 0, hit: false };
    this.flip = { state: 'idle', t: this.data.flip.first, n: 0, hit: false };
    if (this.car?.state === 'warn') { this.car.tel?.remove(); this.car.state = 'ready'; }
  }
  retry() {
    this.hide(); this.stopHazards();
    const { rooms } = this.s, cleared = id => !!rooms?.[id]?.cleared;
    this.hold = 0; this.rootT = 0; this.flow = null; this.guards = false; this.headT = this.data.heads.first; this.purified = 0; this.fallen = 0;
    this.winch = cleared('outerN') ? this.data.winch.sec : 0; this.heart = cleared('midE') ? this.data.heart.sec : 0;
    for (const m of this.singers) { m.hp = m.maxHp; m.p = 0; }
    this.glyphs = this.data.steles.at.map(() => 0);
    const [x0, z0] = this.data.car.from;
    if (!cleared('outerE') || !this.car) this.car = { state: 'ready', x: x0, z: z0, t: 0, struck: new Set() };
    if (!this.day) { this.day = true; this.night = 0; }
    this.left = this.period(); this.reblock();
  }
  reblock() {
    this.blocks = this.solids.filter(q => !(this.fallen && q[3] === 'conduit')).map(([x, z, r], i) => ({ x, z, r, i }));
    if (this.car && this.car.state !== 'slide') this.blocks.push({ x: this.car.x, z: this.car.z, r: this.data.car.r, i: -1 });
    this.flow = null;
  }
  gateway() { return false; }
  waveReady() {}
  inWater() { return false; }
  chain() {}
  granted() {}
  spared() { return false; }
  splash(inside, dmg, except) { for (const m of this.singers) if (m !== except && m.alive && this.s.sealed === 'midE' && inside(m)) m.hurt(dmg); }
  speed() {
    if (this.rootT > 0) return .03;
    return 1;
  }
  /** Lightning has to carry the last bridge, and he is not on his feet until the steles are quiet. */
  holdsLock(l) { return l.lock.key === 'shenting' && !this.s.rooms.midS.cleared; }
  span() {
    const { s } = this;
    for (const l of s.activeLocks) if (l.lock.key === 'shenting') { s.openLocks.add(l.i); const m = s.box.locks.get(l.i); if (m) m.visible = false; }
    s.g.audio?.play('sfx_st_ult', { vol: .7 }); s.g.hud.toast(t('ring.bridge'));
  }
  blocked(r) { return (r.id === 'outerN' && this.winch < this.data.winch.sec) || (r.id === 'midE' && this.heart < this.data.heart.sec); }
  story(r, offer) {
    if (r.id === 'outerN') this.s.beat('rings', offer);
    else if (r.id === 'midE') this.s.beat('seat', () => { this.welcome(); offer(); });
    else if (r.id === 'midS') this.s.beat('bridge', () => { this.span(); offer(); });
    else offer();
  }
  /** Shenting wakes and takes a place in the party. */
  welcome() {
    if (this.joined) return;
    this.joined = true;
    const { g } = this.s;
    g.hud.banner(t('ring.back'), t('ring.backSub'));
    const seat = g.recruit?.('shenting');
    if (seat) g.hud.toast(t('ring.seat', { name: seat.name }));
  }
  enter(r) {
    this.hide(); this.flow = null;
    const { s } = this, st = s.rooms[r.id];
    if (r.id !== 'secret') this.guards = false;
    if (r.id === 'start') this.once('start', 'ring.tip.start');
    else if (r.id === 'vault') this.once('vault', 'ring.tip.vault');
    else if (r.id === 'secret' && !this.hasShard()) { this.once('secret', 'ring.tip.secret'); this.posted(); }
    else if (r.id === 'rest') s.beat('oath');
    if (st.cleared || st.active) return;
    if (r.id === 'outerE') this.once('car', 'ring.tip.car');
    else if (r.id === 'outerN') s.g.hud.toast(t('ring.tip.winch'));
    else if (r.id === 'midW') this.once('gaze', 'ring.tip.gaze');
    else if (r.id === 'midE') s.beat('resonator', () => s.g.hud.toast(t('ring.tip.sing')));
    else if (r.id === 'midS') this.once('stele', 'ring.tip.stele');
    else if (r.id === 'boss') this.once('boss', 'ring.tip.boss');
  }

  // ---------- day and night ----------
  get dragon() { const b = this.s.boss; return this.s.sealed === 'boss' && b && !b.dead ? b : null; }
  get stance() { const b = this.dragon; return b && !b.down ? b.phase : 0; }
  get words() { return 'ring'; }
  period() { return this.dragon ? this.data.sky.boss : this.data.sky.every; }
  get soon() { return this.stance === 2 ? this.left <= this.warning() : this.day !== (this.stance !== 1); }
  /** The sky is the dragon's: open eyes, shut eyes, and at the end one after the other. */
  pass(dt) {
    if (this.stance === 2) return super.pass(dt);
    if (this.day === (this.stance !== 1)) { this.left = this.period(); return; }
    this.left = Math.min(this.left, this.warning());
    if ((this.left -= dt) <= 0) { this.turn(); this.left = this.period(); }
  }
  /** The first bridge swings away and back, to show what the three lamps mean. */
  get aligned() { const { every, open } = this.data.swing; return this.clock % every < open; }
  lamps() { const { every, open } = this.data.swing, k = this.clock % every; return k < open ? 3 : Math.floor((k - open) / (every - open) * 3); }
  shut() { return !this.aligned; }

  // ---------- outer ring ----------
  /** Stand in the circle and the ring turns; step out and it slips back. */
  wind(dt, h) {
    if (this.s.sealed !== 'outerN') return;
    const cfg = this.data.winch, was = this.winch; if (was >= cfg.sec) return;
    this.inside = h.alive && distance(h, { x: cfg.at[0], z: cfg.at[1] }) <= cfg.reach;
    const quiet = !this.s.g.foes.some(f => !f.dead && f.room === 'outerN') && this.s.rooms.outerN.wave >= 2;
    this.winch = Math.max(0, Math.min(cfg.sec, was + (this.inside ? dt * (quiet ? 2 : 1) : -dt * cfg.slip)));
    if (this.inside && Math.floor(this.winch / 5) > Math.floor(was / 5)) this.s.g.audio?.play('sfx_env_vent_burst', { vol: .45, pitch: -8 });
    if (this.winch >= cfg.sec) { this.s.g.hud.toast(t('ring.turned')); this.s.g.shake?.(.7); this.s.g.audio?.play('sfx_door_open'); }
  }
  /** One shove sends the broken carriage down its track, once. */
  haul(dt, h) {
    const cfg = this.data.car, c = this.car, { g } = this.s, [x1, z1] = cfg.to, dir = Math.sign(x1 - cfg.from[0]);
    if (c.state === 'warn' && (c.t -= dt) <= 0) { c.tel?.remove(); c.tel = null; c.state = 'slide'; this.reblock(); g.audio?.play('sfx_nestcore_break'); }
    if (c.state === 'slide') {
      c.x += dir * cfg.speed * dt;
      for (const f of g.foes) {
        if (f.dead || f.def.isProp || flies(f) || c.struck.has(f) || Math.abs(f.z - c.z) > cfg.w / 2 + f.radius * .5 || Math.abs(f.x - c.x) > 1.6) continue;
        c.struck.add(f); f.cancel?.(); f.hurt(f.maxHp * cfg.foe, { stun: 1.4, knock: 6, dir: { x: dir, z: 0 } });
      }
      if ((x1 - c.x) * dir <= 0) { c.x = x1; c.z = z1; c.state = 'spent'; this.reblock(); this.settleBodies(); g.shake?.(.9); g.audio?.play('sfx_nestcore_break', { pitch: -5 }); }
      return false;
    }
    if (c.state !== 'ready' || this.s.sealed !== 'outerE' || !h.alive || distance(h, c) > cfg.reach || g.party.dodge || g.party.dash) return false;
    this.prompt = c;
    this.hold = g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * 2);
    if (this.hold + 1e-6 >= cfg.hold) {
      this.hold = 0; this.hide(); c.state = 'warn'; c.t = cfg.warn;
      const len = Math.abs(x1 - c.x) + 1.5;
      c.tel = g.fx.telegraph({ shape: 'rect', len, w: cfg.w }, () => c, () => ({ x: dir, z: 0 }), cfg.warn, 0x7fe9ff);
      return false;
    }
    g.hud.holdPrompt(true, this.hold / cfg.hold, 'ring.push');
    return true;
  }
  settleBodies() {
    const { g } = this.s;
    for (const f of [g.party.active, ...g.foes]) if (f && !f.dead && !f.def?.isProp && this.solid(f.x, f.z, f.radius, f)) { const p = this.clearSpot(f); if (f === g.party.active) g.party.place(p.x, p.z); else { f.x = p.x; f.z = p.z; } }
  }

  // ---------- candle gallery ----------
  shaded(h) { return this.solids.some(([x, z, r, kind]) => kind === 'column' && x > h.x && x - h.x < this.data.gaze.shade && Math.abs(h.z - z) < r + .2); }
  sweep(dt, r, h) {
    const cfg = this.data.gaze, k = this.beam, { g } = this.s;
    if (this.rootT > 0) this.rootT -= dt;
    if (this.s.sealed !== 'midW' || r?.id !== 'midW') { if (k.state !== 'idle') { k.tel?.remove(); this.beam = { state: 'idle', t: cfg.first, dir: 1, z: 0, hit: false }; } return; }
    k.t -= dt;
    if (k.state === 'idle' && k.t <= 0) {
      k.state = 'warn'; k.t = cfg.warn; k.z = k.dir > 0 ? r.z0 + 1.2 : r.z1 - 1.2; k.hit = false;
      k.tel = g.fx.telegraph({ shape: 'rect', len: r.w, w: cfg.w }, () => ({ x: r.x1, z: k.z }), () => ({ x: -1, z: 0 }), cfg.warn, 0xffd25a);
      g.audio?.play('sfx_tell_warn', { pitch: 3, vol: .5 });
    } else if (k.state === 'warn' && k.t <= 0) { k.tel?.remove(); k.tel = null; k.state = 'move'; }
    else if (k.state === 'move') {
      k.z += k.dir * cfg.speed * dt;
      if (!k.hit && h.alive && Math.abs(h.z - k.z) < cfg.w / 2 + h.radius * .5 && !this.shaded(h) && !g.party.dodge && g.party.hurt(cfg.dmg, { name: t('ring.gaze') })) {
        k.hit = true; this.rootT = cfg.root; g.party.dash = null; g.hud.toast(t('ring.rooted'));
      }
      if (k.z < r.z0 + .6 || k.z > r.z1 - .6) { k.state = 'idle'; k.t = cfg.every; k.dir *= -1; }
    }
  }

  // ---------- resonator ----------
  hush(m, dmg) {
    if (!m.alive || this.s.sealed !== 'midE') return;
    m.hp = Math.max(0, m.hp - dmg); this.s.g.fx.number?.(m.x, 2.2, m.z, String(Math.round(dmg)), 'dmg-hurt');
    if (!m.alive) { m.p = 0; this.s.g.hud.toast(t('ring.hushed.' + m.who)); }
  }
  sing(dt, h) {
    if (this.s.sealed !== 'midE') return;
    const cfg = this.data.heart, { g } = this.s, was = this.heart; if (was >= cfg.sec) return;
    for (const m of this.singers) {
      if (m.alive) continue;
      m.p = h.alive && distance(m, h) <= this.data.singers.reach ? m.p + dt : Math.max(0, m.p - dt);
      if (m.p >= this.data.singers.wake) { m.hp = m.maxHp * .6; m.p = 0; g.fx.ring(m.x, m.z, 1.8, 0xc9a6ff, .5); g.audio?.play('sfx_pickup_shard', { vol: .6 }); }
    }
    const voices = this.singers.filter(m => m.alive).length / this.singers.length;
    const quiet = this.s.rooms.midE.wave >= 2 && !g.foes.some(f => !f.dead && f.room === 'midE');
    this.heart = Math.min(cfg.sec, was + dt * voices * (quiet ? cfg.quiet : 1));
    if (this.heart >= cfg.sec) { for (const k of this.strikes) k.tel?.remove(); this.strikes = []; g.hud.toast(t('ring.awake')); g.shake?.(.6); }
  }
  /** Half the hunters go for the voices until someone steps in. */
  aim() {
    const h = this.s.g.party.active, on = this.s.sealed === 'midE' && this.heart < this.data.heart.sec;
    for (const f of this.s.g.foes) {
      if (f.dead || f.def.isProp) continue;
      let target = null;
      if (on && !(f.taunted > 0) && distance(f, h) > this.data.singers.pull && (f.seq ??= this.seq = (this.seq ?? 0) + 1) % 2) {
        let best = Infinity; for (const m of this.singers) if (m.alive) { const d = distance(f, m); if (d < best) { best = d; target = m; } }
      }
      f.target = target;
    }
  }
  /** Shadows of the dragon rise out of the cloud and bring their heads down on the deck. */
  heads(dt, h) {
    if (this.s.sealed !== 'midE' || this.heart >= this.data.heart.sec) return;
    const cfg = this.data.heads;
    if ((this.headT -= dt) > 0) return;
    this.headT = cfg.every; this.headN = (this.headN ?? 0) + 1;
    const m = this.headN % 3 === 0 && this.singers.find(q => q.alive), p = m || h;
    this.strikeAt(p.x, p.z, cfg.hit); this.strikes.at(-1).head = true;
    this.s.g.audio?.play('sfx_boss_roar_low', { vol: .5 });
  }

  // ---------- the hanging city ----------
  posted() {
    if (this.guards) return;
    this.guards = true;
    if (this.s.g.foes.some(f => !f.dead && f.room === 'secret')) return;
    for (const [x, z] of this.data.flip.guards) { const f = this.s.spawnNow('enemy05', x, z); f.room = 'secret'; }
  }
  gravity(dt, r, h) {
    const cfg = this.data.flip, k = this.flip, { g } = this.s;
    if (r?.id !== 'secret' || this.hasShard()) { if (k.state !== 'idle') this.flip = { state: 'idle', t: cfg.first, n: k.n, hit: false }; return; }
    k.t -= dt; k.dir = PULLS[k.n % 4];
    if (k.t <= 0) {
      if (k.state === 'idle') { k.state = 'warn'; k.t = cfg.warn; g.audio?.play('sfx_tell_warn', { pitch: -2, vol: .5 }); }
      else if (k.state === 'warn') { k.state = 'pull'; k.t = cfg.pull; k.hit = false; g.audio?.play('sfx_env_vent_burst', { vol: .6, pitch: -4 }); }
      else { k.state = 'idle'; k.t = cfg.every; k.n++; }
    }
    if (k.state !== 'pull' || !h.alive || g.party.dodge) return;
    const x = h.x, z = h.z, step = cfg.speed * dt;
    g.party.move(h, k.dir[0] * step, k.dir[1] * step);
    if (!k.hit && Math.hypot(h.x - x, h.z - z) < step * .3) { k.hit = true; this.drain(h, cfg.hurt); g.hud.toast(t('ring.slammed')); }
  }

  // ---------- steles ----------
  remember(dt, h) {
    const cfg = this.data.steles;
    this.glyphs.forEach((cd, i) => {
      if (cd > 0) { this.glyphs[i] = cd - dt; return; }
      if (i >= cfg.lit || this.s.activeRoom?.id !== 'midS' || !h.alive || Math.hypot(h.x - cfg.at[i][0], h.z - cfg.at[i][1]) > cfg.reach) return;
      this.glyphs[i] = cfg.rest; this.s.g.addMeter?.(cfg.meter); this.s.g.fx.ring(cfg.at[i][0], cfg.at[i][1], 2.2, 0xffd98a, .5); this.s.g.audio?.play('sfx_pickup_shard', { vol: .6 });
    });
  }

  // ---------- the torch dragon ----------
  /** Three times his daughter's healing reaches him, and the man behind the eyes looks out. */
  purify(h, radius) {
    const b = this.dragon;
    if (!b || b.down || h?.id !== 'baizhi' || this.purified >= 3 || distance(h, b) > radius + b.radius) return;
    const { reward } = b.def.awaken.humanity, { g } = this.s;
    g.fx.ring(b.x, b.z, 4, 0xffe6a0, .6); this.purified++;
    if (this.purified < 3) { g.hud.toast(t('ring.reach', { n: this.purified })); return; }
    b.vuln = { t: reward.flashSec, mul: reward.dmgTakenMul }; g.hud.banner(t('awaken.humanity'), reward.lineZh);
  }
  arena(dt, h) {
    const cfg = this.data.arena;
    if (this.stance !== 2) return;
    if (!this.fallen) {
      this.fallen = 1;
      for (const [x, z, , kind] of this.solids) if (kind === 'conduit') {
        const [cx, cz] = this.data.ring.center, d = Math.hypot(x - cx, z - cz);
        this.strikeAt(x + (x - cx) / d * 1.6, z + (z - cz) / d * 1.6, cfg.fall);
      }
      this.reblock(); this.s.g.shake?.(.9); this.s.g.hud.toast(t('ring.turning'));
    }
    // The rim turns under the feet, the other way with each blink.
    const [cx, cz] = this.data.ring.center, dx = h.x - cx, dz = h.z - cz, d = Math.hypot(dx, dz);
    if (h.alive && d > cfg.rim && !this.s.g.party.dodge) { const s = (this.day ? 1 : -1) * cfg.drift * dt / d; this.s.g.party.move(h, -dz * s, dx * s); }
  }
  resolveStrikes(r, h, dt) {
    for (const k of this.strikes) if (k.head && k.t - dt <= 0) for (const m of this.singers) if (distance(m, k.p) <= k.cfg.r) m.hurt(k.cfg.voice);
    super.resolveStrikes(r, h, dt);
  }

  // ---------- guidance ----------
  spawn(room, id) {
    if (room.id !== 'boss' && id === 'enemy10' && room.id === 'midW') { this.post = ((this.post ?? 0) + 1) % 2; return { x: room.cx, z: this.post ? room.z0 + 5 : room.z1 - 5 }; }
  }
  goalRoom() {
    const { keys, rooms, rested } = this.s;
    return !keys.has('ring1') ? 'outerN' : !keys.has('shenting') ? 'midE' : !rooms.midS.cleared ? 'midS' : rested ? 'boss' : 'rest';
  }
  waypoint(from, to) { return firstStep(this.map, l => !l.lock || this.s.openLocks.has(l.i), from, to); }
  objective() {
    const s = this.s, id = s.sealed, h = s.g.party.active;
    if (s.awakenFoe) return t('ring.obj.wake');
    if (id === 'boss') return (this.stance === 2 ? t(this.day ? 'eye.day' : 'eye.night', { n: Math.max(1, Math.ceil(this.left)) }) + '\u3000' : '') + t('ring.obj.dragon.' + this.stance);
    if (id === 'outerN' && this.winch < this.data.winch.sec) return t(this.inside ? 'ring.obj.winding' : 'ring.obj.winch');
    if (id === 'midE' && this.heart < this.data.heart.sec) { const m = this.singers.find(q => !q.alive); return m ? t('ring.obj.revive.' + m.who) : t('ring.obj.sing'); }
    if (id === 'midW') return t('ring.obj.gaze');
    if (id === 'outerE' && this.car.state === 'ready') return t('ring.obj.car');
    if (id) return t(s.g.foes.some(f => !f.dead && f.id === 'enemy10' && f.room === id) ? 'eye.obj.flank' : 'eye.obj.fight');
    const from = s.current?.id ?? this.lastRoom ?? this.map.start;
    if (from === 'secret' && !this.hasShard()) return t('eye.obj.shard');
    const to = this.goalRoom();
    return t('ring.obj.' + to) + (from === to ? '' : ' ' + bearing(h, this.waypoint(from, to)));
  }
  meter() {
    const { s, data: d, gauge } = this, id = s.sealed;
    if (id === 'outerN') gauge.note(t('ring.gauge.winch', { n: Math.floor(this.winch), total: d.winch.sec }), this.winch / d.winch.sec, !this.inside);
    else if (id === 'midE') gauge.note(t('ring.gauge.heart', { n: Math.floor(this.heart / d.heart.sec * 100) }), this.heart / d.heart.sec, this.singers.some(m => !m.alive));
    else gauge.note(null);
  }

  // ---------- each frame ----------
  update(dt) {
    const s = this.s, h = s.g.party.active, r = s.activeRoom;
    if (s.current) this.lastRoom = s.current.id;
    this.clock += dt;
    this.sky(dt); this.wind(dt, h); this.sweep(dt, r, h); this.sing(dt, h); this.heads(dt, h); this.gravity(dt, r, h); this.remember(dt, h); this.arena(dt, h);
    this.resolveStrikes(r, h, dt); this.aim();
    if (s.sealed) { this.takeTurns(s.sealed); this.steer(dt, h, FIGHTS); this.slide(dt, h); }
    if (!this.haul(dt, h)) { this.hide(); this.hold = Math.max(0, this.hold - dt); }
    if (this.gauge) this.meter();
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.car.tel?.remove(); this.hide(); this.gauge?.dispose(); this.art?.dispose(); }
}
