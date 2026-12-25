// Core furnace rules (4-2): lava vents, the arena whose lava halves drain as each pipe is cut, pump
// valves, cooling towers, the rising crevice, the serpent chase and Paoxiao's appetite.
// Shares the stage hook set with Tides, Storm, Tower and Mine.
import { t } from '../core/i18n.js';
import { hitShape } from '../combat/shapes.js';
import { Weather, distance, bearing, firstStep, flies } from './storm-hazards.js';
import { installForgeArt } from './forge-art.js';
import { ChaseGauge } from '../ui/storm-gauge.js';

const PIPES = ['pipeA', 'pipeB'];
const inRect = ([x0, z0, x1, z1], x, z, pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;

export class Forge extends Weather {
  constructor(stage, data) {
    super();
    this.s = stage; this.data = data; this.map = stage.map;
    this.solids = data.solids;
    this.done = {}; this.drain = { pipeA: 0, pipeB: 0 }; this.fought = new Set(); this.deliveries = 0;
    this.vents = Object.entries(data.vents).flatMap(([room, list]) => list.map(v => ({ ...v, room })));
    const shard = stage.pickups?.find(p => p.kind === 'shard');
    if (shard) { shard.x = data.shardAt[0]; shard.z = data.shardAt[1]; shard.m.position.set(shard.x, .9, shard.z); }
    this.retry();
    if (typeof document !== 'undefined') { this.art = installForgeArt(this); this.gauge = new ChaseGauge(stage.g.root); }
  }

  // ---------- stage hooks ----------
  hide() { if (this.prompt) this.s.g.hud.holdPrompt(false, 0); this.prompt = null; }
  stopHazards() {
    for (const v of this.vents) { v.tel?.remove(); v.tel = null; v.state = 'idle'; }
    // Whatever the boss left behind goes quiet with it.
    for (const f of [...(this.cores ?? []), ...(this.brood ?? [])]) if (!f.dead) { f.dead = true; this.s.g.scene.remove(f.mesh); }
    this.cores = []; this.brood = [];
  }
  retry() {
    this.hide(); this.stopHazards();
    const { s } = this, open = id => !s.rooms?.[id]?.cleared;
    this.clock = 0; this.hold = 0; this.standing = 0;
    for (const v of this.vents) v.seen = -1;
    if (!this.pump || open('satW')) this.pump = { closed: [false, false, false], level: 0, warn: 0 };
    else Object.assign(this.pump, { level: 0, warn: 0 });
    if (!this.cool || open('satE')) this.cool = { open: [false, false], t: 0, warn: 0, blow: 0 };
    this.climb = { level: 0, t: 0, guards: false };
    if (open('courier')) this.deliveries = 0;
    this.chase = { angle: -Math.PI / 2, run: 0, lap: 0, spat: 0, carts: this.data.chase.carts.map(() => ({ state: 'ready', t: 0 })) };
    this.morph = null; this.morphed = false; this.addsSpent = 0; this.coresOut = false; this.was = null;
    this.blocks = this.solids.map(([x, z, r], i) => ({ x, z, r, i }));
  }
  gateway() { return false; }
  waveReady() {}
  speed() { return 1; }
  inWater() { return false; }
  purify() {}
  chain() {}
  holdsLock(l) { return !!l.needs && !l.needs.every(k => this.s.keys.has(k)); }
  granted(key) {
    if (!PIPES.includes(key)) return;
    for (const l of this.s.activeLocks) if (l.needs?.includes(key) && !this.holdsLock(l)) {
      this.s.openLocks.add(l.i); const m = this.s.box.locks.get(l.i); if (m) m.visible = false;
    }
    this.s.g.hud.toast(t('forge.pipeCut'));
  }
  blocked(r) {
    if (r.id === 'satW') return !this.pump.closed.every(Boolean);
    if (r.id === 'satE') return !this.cool.open.every(Boolean);
    return false;
  }
  finale() { return false; }
  /** Story that follows a cleared room, then the usual blessing offer. */
  story(r, offer) {
    if (r.id === 'arena' && PIPES.every(k => this.s.keys.has(k))) this.s.beat('pumps', offer);
    else if (r.id === 'courier') this.s.beat('courier', offer);
    else offer();
  }

  enter(r) {
    this.hide();
    const { s } = this, hud = s.g.hud, st = s.rooms[r.id];
    for (const v of this.vents) { v.tel?.remove(); v.tel = null; v.state = 'idle'; }
    if (r.id !== 'secret') this.climb = { level: 0, t: 0, guards: this.climb.guards };
    if (st.active) return;
    const once = (key, text) => { if (!this.done[key]) { this.done[key] = true; hud.toast(t(text)); } };
    if (r.id === 'arena') this.reshape(r, st);
    else if (r.id === 'satW' && !st.cleared) hud.toast(t('forge.tip.pump'));
    else if (r.id === 'satE' && !st.cleared) hud.toast(t('forge.tip.cool'));
    else if (r.id === 'courier' && !st.cleared) hud.toast(t('forge.tip.chase'));
    else if (r.id === 'start') once('start', 'forge.tip.start');
    else if (r.id === 'vault') once('vault', 'forge.record');
    else if (r.id === 'secret' && !this.hasShard()) { once('secret', 'forge.tip.climb'); this.climbGuards(); }
    else if (r.id === 'forge' && !st.cleared) once('forge', 'forge.tip.nozzle');
    else if (r.id === 'rest') { once('window', 'forge.window'); s.beat('order'); }
  }
  /** Each cut pipe drains its half of the arena and brings a new set of enemies with it. */
  reshape(r, st) {
    const fresh = PIPES.filter(k => this.s.keys.has(k) && !this.fought.has(k));
    if (!fresh.length || !st.cleared) return;
    this.first ??= r.fight;
    r.fight = { role: 'wave', tier: 4, waves: fresh.flatMap(k => this.data.arena.waves[k]) };
    this.fresh = fresh; st.cleared = false;
    this.s.g.hud.toast(t('forge.drained'));
  }

  // ---------- ground ----------
  poolSolid(x, z, r) {
    return PIPES.some(k => this.drain[k] < 1 && inRect(this.data.arena.pools[k], x, z, r));
  }
  free(x, z, r) { return super.free(x, z, r) && !this.poolSolid(x, z, r); }
  solid(x, z, r, who) {
    const rr = who === this.s.g.party.active ? r * .8 : r * .5;
    // Shots cross the molten pools; bodies do not.
    return !super.free(x, z, rr) || (!!who && this.poolSolid(x, z, rr));
  }
  /** 0 safe ground, 1 molten, 2 about to flood. */
  lava(x, z) {
    for (const k of PIPES) if (this.drain[k] < 1 && inRect(this.data.arena.pools[k], x, z)) return 1;
    if (this.data.boss.edge.some(e => inRect(e, x, z))) return 1;
    const p = this.pump;
    if (p.level > 0 || p.warn > 0) {
      const r = this.map.byId.satW;
      if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && !this.data.pump.safe.some(s => inRect(s, x, z))) {
        const inset = Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z), m = this.data.pump.margins;
        if (inset < m[p.level]) return 1;
        if (p.warn > 0 && inset < m[p.level + 1]) return 2;
      }
    }
    const c = this.climb;
    if (c.level > 0 || c.t > this.data.climb.every - 1.4) {
      const r = this.map.byId.secret;
      if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && !this.data.climb.safe.some(s => inRect(s, x, z))) {
        const inset = Math.min(z - r.z0, r.z1 - z), reach = level => level * r.h / 2 / this.data.climb.levels;
        if (inset < reach(c.level)) return 1;
        if (c.level < this.data.climb.levels && inset < reach(c.level + 1)) return 2;
      }
    }
    return 0;
  }
  /** Standing in lava hurts in steps; walking out is always possible. */
  scald(dt, r, h) {
    const cfg = r?.id === 'satW' ? this.data.pump : r?.id === 'secret' ? this.data.climb : r?.id === 'boss' ? this.data.boss : null;
    if (!cfg || !h.alive || this.lava(h.x, h.z) !== 1) { this.standing = 0; return; }
    this.standing += dt;
    // A short grace so a step across the edge is not punished.
    if (this.standing < .25) return;
    this.standing -= cfg.tick;
    this.s.g.party.hurt(cfg.dmg, { name: t('forge.lava') });
  }

  // ---------- vents ----------
  venting(dt, r, h) {
    const { s } = this, { g } = s;
    for (const v of this.vents) {
      const live = r?.id === v.room && (!v.fight || s.sealed === v.room);
      if (!live) { v.tel?.remove(); v.tel = null; v.state = 'idle'; continue; }
      const k = this.clock - v.at, cycle = Math.floor(k / v.every), p = k - cycle * v.every;
      const next = k < 0 ? 'idle' : p < v.warn ? 'smoke' : p < v.warn + v.burn ? 'jet' : 'idle';
      if (next === 'smoke' && v.state !== 'smoke') {
        v.cycle = cycle;
        const zm = (v.z0 + v.z1) / 2;
        v.tel = g.fx.telegraph({ shape: 'rect', len: v.x1 - v.x0, w: v.z1 - v.z0 }, () => ({ x: v.x0, z: zm }), () => ({ x: 1, z: 0 }), v.warn - p, 0xff8a3c);
        g.audio?.play('sfx_tell_warn', { pitch: 3, vol: .45 });
      }
      if (next !== 'smoke') { v.tel?.remove(); v.tel = null; }
      // Only a jet that was announced can hit.
      if (next === 'jet' && v.cycle === cycle && v.seen !== cycle) {
        v.seen = cycle; g.audio?.play('sfx_env_vent_burst', { vol: .7 });
        const inside = a => a.x >= v.x0 && a.x <= v.x1 && a.z >= v.z0 && a.z <= v.z1;
        if (h.alive && inside(h) && !g.party.dodge) g.party.hurt(v.dmg, { name: t(v.sweep ? 'forge.sweep' : 'forge.jet') });
        for (const f of g.foes) if (!f.dead && !f.def.isProp && f.room === v.room && !flies(f) && inside(f)) f.hurt(v.dmg * 2, { quiet: true });
      }
      v.state = next; v.p = p;
    }
  }

  // ---------- hold-to-work points ----------
  work(dt, h, point, need, label, reach) {
    const { g } = this.s;
    if (distance(h, point) > reach || !h.alive) return false;
    const near = !g.party.dodge && !g.party.dash;
    if (near) this.prompt = point;
    this.hold = near && g.input.held('interact') ? this.hold + dt : Math.max(0, this.hold - dt * 2);
    if (this.hold + 1e-6 >= need) { this.hold = 0; this.hide(); return true; }
    g.hud.holdPrompt(near, this.hold / need, label);
    return false;
  }
  /** Valves, towers and ore carts share one prompt; returns true while one is offered. */
  chores(dt, h) {
    const { s } = this, { g } = s, id = s.sealed;
    const at = (list, i) => ({ x: list[i][0], z: list[i][1] });
    if (id === 'satW') {
      const cfg = this.data.pump, i = cfg.valves.findIndex((v, k) => !this.pump.closed[k] && distance(h, at(cfg.valves, k)) <= cfg.reach);
      if (i < 0) return false;
      if (this.work(dt, h, at(cfg.valves, i), cfg.hold, 'forge.valve', cfg.reach)) {
        this.pump.closed[i] = true; if (!this.pump.warn) this.pump.warn = cfg.warn;
        const n = this.pump.closed.filter(Boolean).length;
        g.hud.toast(t(n < cfg.valves.length ? 'forge.rise' : 'forge.shut', { n })); g.audio?.play('sfx_nestcore_break', { vol: .7 });
        return false;
      }
      return true;
    }
    if (id === 'satE') {
      const cfg = this.data.cool, i = cfg.valves.findIndex((v, k) => !this.cool.open[k] && distance(h, at(cfg.valves, k)) <= cfg.reach);
      if (i < 0) return false;
      if (this.work(dt, h, at(cfg.valves, i), cfg.hold, 'forge.cool', cfg.reach)) {
        this.cool.open[i] = true; this.art?.pour(i);
        g.hud.toast(t(this.cool.open.every(Boolean) ? 'forge.solid' : 'forge.pour')); g.audio?.play('sfx_env_vent_burst');
        return false;
      }
      return true;
    }
    if (id === 'courier') {
      const cfg = this.data.chase, i = cfg.carts.findIndex((c, k) => this.chase.carts[k].state === 'ready' && distance(h, at([c.at], 0)) <= cfg.reach);
      if (i < 0) return false;
      if (this.work(dt, h, at([cfg.carts[i].at], 0), cfg.hold, 'forge.cart', cfg.reach)) {
        Object.assign(this.chase.carts[i], { state: 'set', t: cfg.wait }); g.audio?.play('sfx_door_open', { vol: .6 });
        return false;
      }
      return true;
    }
    return false;
  }
  flood(dt) {
    const p = this.pump, cfg = this.data.pump, shut = p.closed.filter(Boolean).length;
    if (this.s.sealed !== 'satW') { if (this.s.rooms.satW.cleared) p.level = p.warn = 0; return; }
    if (p.warn > 0 && (p.warn -= dt) <= 0) { p.warn = 0; p.level++; if (p.level < shut) p.warn = cfg.warn; }
    else if (!p.warn && p.level < shut) p.warn = cfg.warn;
  }
  steam(dt) {
    const c = this.cool, cfg = this.data.cool.steam;
    if (this.s.sealed !== 'satE') { c.t = c.warn = c.blow = 0; return; }
    c.t += dt;
    const k = c.t - cfg.first, p = k < 0 ? -1 : k % cfg.every;
    c.warn = p >= 0 && p < cfg.warn ? Math.min(1, p / .4) : 0;
    c.blow = p >= cfg.warn && p < cfg.warn + cfg.sec ? Math.min(1, (p - cfg.warn) / .5, (cfg.warn + cfg.sec - p) / .6) : 0;
  }

  // ---------- the crevice ----------
  hasShard() { return this.s.pickups?.some(p => p.kind === 'shard' && p.got) ?? false; }
  climbGuards() {
    if (this.climb.guards) return;
    this.climb.guards = true;
    const r = this.map.byId.secret;
    for (let i = 0; i < this.data.climb.guards; i++) { const f = this.s.spawnNow('enemy05', r.x0 + 5 + i * 1.6, r.z0 + 2 + i * 2); f.room = 'secret'; }
  }
  rising(dt, r) {
    const c = this.climb, cfg = this.data.climb;
    if (r?.id !== 'secret' || this.hasShard()) { c.level = c.t = 0; return; }
    if (c.level >= cfg.levels) { c.t = 0; return; }
    c.t += dt;
    if (c.t >= cfg.every) { c.t = 0; c.level++; this.s.g.audio?.play('sfx_env_vent_burst', { vol: .5 }); }
  }

  // ---------- the serpent ----------
  trackPoint(a) { const c = this.data.chase; return { x: c.center[0] + Math.cos(a) * c.rx, z: c.center[1] + Math.sin(a) * c.rz }; }
  get serpent() { return this.s.g.foes.find(f => !f.dead && f.id === 'elite07'); }
  pursue(dt, h) {
    const { s } = this, { g } = s, cfg = this.data.chase, c = this.chase;
    if (s.sealed !== 'courier') return;
    for (const [i, cart] of c.carts.entries()) if (cart.state !== 'ready' && (cart.t -= dt) <= 0) {
      Object.assign(cart, cart.state === 'set' ? { state: 'gone', t: cfg.back } : { state: 'ready', t: 0 });
    }
    const f = this.serpent;
    if (!f) return;
    // The ring is its road: it never leaves the rails, it only stops to strike.
    f.def.speed = 0;
    if ((f.state === 'chase' || f.state === 'recover') && !(f.stun > 0) && !(f.bound > 0)) {
      // Arc length of an ellipse varies with the angle, so step by the local radius.
      const ds = cfg.speed * dt, da = ds / Math.hypot(cfg.rx * Math.sin(c.angle), cfg.rz * Math.cos(c.angle));
      c.angle += da; c.run += da;
    }
    const p = this.trackPoint(c.angle);
    f.x = p.x; f.z = p.z; f.kv.x = f.kv.z = 0;
    if (f.state === 'chase' && distance(f, h) > 4) f.face = { x: -Math.sin(c.angle) * cfg.rx / cfg.rz, z: Math.cos(c.angle) };
    f.loaded = 1 - c.lap / cfg.laps * .5;
    const lap = Math.floor(c.run / (Math.PI * 2));
    if (lap > c.lap) {
      c.lap = lap;
      if (lap >= cfg.laps) this.deliver();
      else g.hud.toast(t('forge.lap'));
    }
    if (c.spat < cfg.spit.length && f.hpFrac <= cfg.spit[c.spat]) {
      c.spat++; s.dropSupply(f.x, f.z); g.hud.toast(t('forge.spit')); g.audio?.play('sfx_pickup_shard', { vol: .7 });
    }
    for (const [i, cart] of c.carts.entries()) {
      if (cart.state !== 'set') continue;
      const [x, z] = cfg.carts[i].to;
      if (Math.hypot(f.x - x, f.z - z) > 1.5) continue;
      Object.assign(cart, { state: 'gone', t: cfg.back });
      f.hurt(f.maxHp * cfg.ram, { crit: true });
      if (!f.dead) { f.cancel(); f.stun = cfg.stun; }
      g.shake?.(.6); g.fx.ring(x, z, 2.4, 0xffd9a0, .5); g.hud.toast(t('forge.rammed'));
    }
  }
  /** A full round trip feeds the crucible: the boss grows, the chase starts over. */
  deliver() {
    const c = this.chase;
    c.run = 0; c.lap = 0;
    this.deliveries = Math.min(this.data.chase.maxDeliveries, this.deliveries + 1);
    this.s.g.hud.banner(t('forge.delivered'), t('forge.deliveredSub', { n: Math.round(this.deliveries * this.data.chase.bossHp * 100) }));
    this.s.g.audio?.play('sfx_boss_roar_low');
  }

  spawn(room, id) {
    if (room.id === 'courier' && id === 'elite07') return this.trackPoint(this.chase.angle);
    if (room.id === 'forge' && id === 'enemy08') { this.north = ((this.north ?? 0) + 1) % 2; return { x: 83.5 + this.north * 5, z: 91.6 }; }
  }

  // ---------- Paoxiao ----------
  appetite(dt, h) {
    const { s } = this, { g } = s, b = s.boss, cfg = this.data.boss;
    if (s.sealed !== 'boss' || !b || b.dead || b.down) { this.morph = null; return; }
    if (!this.morphed) {
      this.morphed = true;
      const sec = this.done.morph ? cfg.again : cfg.morph; this.done.morph = true;
      this.morph = { t: 0, sec };
      b.stun = sec; b.invuln = true;
      // Hold the camera on the man at the crucible while he changes.
      if (!g.reduceMotion) g.camRig.peek?.(b.x, b.z, sec, 9);
      // Cores delivered to the crucible during the chase make it that much harder to bring down.
      if (this.deliveries) { b.maxHp *= 1 + this.deliveries * this.data.chase.bossHp; b.hp = b.maxHp; }
      b.def.attacks = b.def.attacks.map(a => ({ ...a, telegraph: { ...a.telegraph } }));
      g.audio?.play('sfx_boss_roar_low');
    }
    if (this.morph) {
      if ((this.morph.t += dt) >= this.morph.sec) { this.morph = null; b.invuln = false; g.shake?.(.8); g.audio?.play('sfx_boss_hurt'); }
      return;
    }
    const phase = b.phase, attack = b.atk?.id;
    const cannon = b.def.attacks.find(a => a.id === 'paoxiao_cannon');
    if (cannon && phase === 2) cannon.telegraph.count = 3;
    // Inhaling drags the party toward the maw.
    if (attack === 'paoxiao_devour' && b.state === 'windup') {
      const d = distance(h, b), pull = b.atk.pull / b.atk.pullSec;
      if (h.alive && d > b.radius + h.radius && d < 14 && !g.party.dash && !g.party.dodge) g.party.move(h, (b.x - h.x) / d * pull * dt, (b.z - h.z) / d * pull * dt);
    }
    if (this.was === 'windup' && b.state === 'recover') this.swallowed(b, h);
    this.was = b.state;
    const adds = b.def.adds ?? s.g.data.bosses.bosses.find(x => x.id === b.id)?.adds ?? [];
    if (this.addsSpent < adds.length && b.hpFrac <= adds[this.addsSpent].at) {
      for (const [id, n] of Object.entries(adds[this.addsSpent].spawn)) {
        const before = g.foes.length;
        s.spawnAround(id, n, b.x, b.z, 4);
        this.brood.push(...g.foes.slice(before));
      }
      this.addsSpent++; g.hud.toast(t('forge.adds'));
    }
    this.backCores(b);
  }
  /** What happens on the frame a windup lands. */
  swallowed(b, h) {
    const a = b.atk, { g } = this.s;
    if (a.id === 'paoxiao_devour') {
      const d = distance(h, b);
      if (h.alive && d <= a.finisher.telegraph.r + h.radius) g.damageHero(a.finisher.dmg, { from: b, knock: a.knock, dir: { x: h.x - b.x, z: h.z - b.z }, name: a.nameZh });
      // Choking only happens when it swallowed nothing.
      if (d <= a.telegraph.r + h.radius) b.openAfter = null;
      else g.hud.toast(t('forge.choke'));
    }
    if (a.id === 'paoxiao_feast') {
      let eaten = 0;
      for (const f of g.foes) if (f !== b && !f.dead && !f.def.isProp && hitShape(a.telegraph, b, b.face, f, f.radius)) { f.hp = 0; f.die(true); eaten++; }
      if (eaten) { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * a.eatsAdds.healPctEach * eaten); g.hud.toast(t('forge.eaten')); g.fx.ring(b.x, b.z, 3, 0xff6ad5, .6); }
    }
  }
  /** Three swallowed cores surface on its back from the second stage; breaking all of them reaches the man inside. */
  backCores(b) {
    const { s } = this, { g } = s, def = g.data.bosses.bosses.find(x => x.id === b.id);
    if (!def?.cores) return;
    if (!this.coresOut && b.phase >= 1) {
      this.coresOut = true;
      this.cores = Array.from({ length: def.cores.count }, () => {
        const f = s.spawnNow('prop_beastcore', b.x, b.z); f.room = 'boss';
        f.hp = f.maxHp = b.maxHp * def.cores.hpPctEach;
        return f;
      });
      g.hud.toast(t('forge.cores'));
    }
    if (!this.cores.length) return;
    // Ride the flanks and tail so there is always one in reach behind the jaws.
    const back = Math.atan2(-b.face.z, -b.face.x), reach = b.radius + .5;
    this.cores.forEach((f, i) => { if (!f.dead) { const a = back + (i - 1) * 1.15; f.x = b.x + Math.cos(a) * reach; f.z = b.z + Math.sin(a) * reach; f.mesh.position.set(f.x, 0, f.z); } });
    if (this.cores.every(f => f.dead)) {
      const reward = def.awaken.humanity.reward;
      this.cores = [];
      b.vuln = { t: reward.flashSec, mul: reward.dmgTakenMul };
      g.hud.banner(t('awaken.humanity'), t(reward.lineKey)); g.audio?.play('sfx_pres_impact_invert');
    }
  }

  // ---------- guidance ----------
  goalRoom(h) {
    const need = PIPES.filter(k => !this.s.keys.has(k));
    if (need.length === 2) return ['satW', 'satE'].reduce((a, b) => distance(h, { x: this.map.byId[a].cx, z: this.map.byId[a].cz }) <= distance(h, { x: this.map.byId[b].cx, z: this.map.byId[b].cz }) ? a : b);
    if (need.length) return need[0] === 'pipeA' ? 'satW' : 'satE';
    if (PIPES.some(k => !this.fought.has(k))) return 'arena';
    if (!this.s.rooms.courier.cleared) return 'courier';
    return this.s.rested ? 'boss' : 'rest';
  }
  waypoint(from, to) { return firstStep(this.map, l => !l.lock || this.s.openLocks.has(l.i), from, to); }
  objective() {
    const s = this.s, id = s.sealed, h = s.g.party.active;
    if (id === 'satW') return t('forge.obj.pump', { n: this.pump.closed.filter(Boolean).length });
    if (id === 'satE') return t('forge.obj.cool', { n: this.cool.open.filter(Boolean).length });
    if (id === 'courier') return this.serpent ? t('forge.obj.chase', { n: Math.min(this.chase.lap + 1, this.data.chase.laps) }) : t('forge.obj.fight');
    if (id === 'boss') return t(this.cores?.some(f => !f.dead) ? 'forge.obj.cores' : 'forge.obj.boss');
    if (id) return t('forge.obj.fight');
    const from = s.current?.id ?? this.lastRoom ?? this.map.start;
    if (from === 'secret' && !this.hasShard()) return t('forge.obj.climb');
    const to = this.goalRoom(h);
    const where = from === to ? '' : ' ' + bearing(h, this.waypoint(from, to));
    return t('forge.obj.' + to) + where;
  }

  // ---------- each frame ----------
  steer(dt, h) {
    if (this.s.sealed !== 'arena') return;
    for (const f of this.s.g.foes) {
      if (f.dead || f.state !== 'chase' || f.room !== 'arena') continue;
      for (const k of PIPES) {
        const [x0, z0, x1, z1] = this.data.arena.pools[k];
        if (this.drain[k] >= 1 || f.z < z0 - 1 || f.z > z1 + 1 || !((f.x <= x0 && h.x > x1 - 1) || (f.x >= x1 && h.x < x0 + 1))) continue;
        // Walk round the near end of the pool instead of pressing against it.
        const end = Math.abs(f.z - z0) + Math.abs(h.z - z0) < Math.abs(f.z - z1) + Math.abs(h.z - z1) ? -1 : 1;
        f.moveBy?.(0, end * f.def.speed * dt);
      }
    }
  }
  update(dt) {
    const s = this.s, h = s.g.party.active, r = s.activeRoom;
    if (s.current) this.lastRoom = s.current.id;
    this.clock += dt;
    const here = r?.id === 'arena';
    for (const k of PIPES) if (s.keys.has(k) && here) this.drain[k] = Math.min(1, this.drain[k] + dt / this.data.arena.drain);
    if (this.fresh && s.rooms.arena.cleared) { for (const k of this.fresh) this.fought.add(k); this.fresh = null; }
    if (s.sealed && ['arena', 'satW', 'satE'].includes(s.sealed)) this.takeTurns(s.sealed);
    this.strikes ??= [];
    this.flood(dt); this.steam(dt); this.rising(dt, r); this.venting(dt, r, h); this.pursue(dt, h);
    this.appetite(dt, h); this.scald(dt, r, h); this.steer(dt, h); this.slide(dt, h);
    if (!this.chores(dt, h)) { this.hide(); this.hold = 0; }
    this.gauge?.lap(s.sealed === 'courier' && this.serpent ? this.chase.lap + 1 : null, this.data.chase.laps, this.chase.run / (Math.PI * 2 * this.data.chase.laps));
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.hide(); this.gauge?.dispose(); this.art?.dispose(); }
}
