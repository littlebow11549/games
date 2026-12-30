// Random items: defeated enemies drop them, the player carries one and uses it with one button.
// Drops, throws and traps live here; damage goes through the callbacks supplied by main.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { itemModel, tossedModel, puddleTexture, fuseSpark, glides, pours } from './item-models.js?v=20261230pour1';

export const ITEMS = Object.freeze({
  toss: { count: 6, spread: 1.15, range: 7, speed: 17, mult: .8, kb: 5, width: .55 },
  bomb: { fuse: 1.2, ahead: 4, radius: 5, mult: 3, kb: 10, launch: 9 },
  roll: { speed: 14, life: 3.6, bounces: 2, mult: 1.5, kb: 8, launch: 4, width: .75 },
  slip: { life: 6, ahead: 2.6, radius: 2.8, stun: 1.5, mult: .3, rest: 2.4 },
  decoy: { life: 4, ahead: 3, lure: 12, radius: 3.6, mult: 2, kb: 9, launch: 6 },
  heal: { gain: .25, low: .7 }, // gives back a quarter of full health; only turns up below 70%
});
// Whose hands it is in: her magic holds enemies longer, his resentment hits harder.
export const TOUCH = Object.freeze({ brave: { mult: 1, linger: 1 }, angel: { mult: 1, linger: 1.4 }, nightmare: { mult: 1.3, linger: 1 } });
export const DROP = Object.freeze({ first: 6, kills: 25, gap: 8, field: 2, life: 10, boss: 25, bossFirst: 6, reach: 1.35 });
// Names per place; the behaviour is the same everywhere.
export const ITEM_SETS = Object.freeze({
  campus: { toss: '亂丟文具', bomb: '期限鬧鐘', roll: '籃球', slip: '打翻的水桶', decoy: '假裝在上課的紙板人' },
  night: { toss: '松果石頭', bomb: '南瓜燈', roll: '木桶', slip: '黏樹液', decoy: '稻草人' },
  office: { toss: '亂丟文件', bomb: '過熱印表機', roll: '辦公椅', slip: '打翻的咖啡', decoy: '假裝在加班的紙板人' },
  angel: { toss: '情勒賓果卡', bomb: '小丑驚喜盒', roll: '馬戲團大彩球', slip: '打翻的泡泡水', decoy: '「請稍候」立牌' },
  nightmare: { toss: '「我很失望」便條', bomb: '翻舊帳帳本', roll: '情緒包袱行李箱', slip: '打翻的心靈雞湯', decoy: '「都是為你好」禮物' },
});
// Healing food is the same for everyone and turns up in random order.
export const FOODS = Object.freeze({ riceball: '超商鮭魚飯糰', chicken: '得來速炸雞桶', bento: '雞腿便當', bun: '福利社麵包', cocoa: '熱可可' });
// 1-0 teaches the basics and 4-1 is his fight alone: neither has items or a companion's help.
export const ITEM_STAGES = Object.freeze({
  '1-1': 'campus', '1-2': 'campus', '1-3': 'campus', '1-4': 'campus', '2-1': 'night', '2-2': 'night',
  '3-0': 'office', '3-1': 'office', '3-2': 'office', '3-3': 'office', '3-4': 'office', '3-5': 'office', '3-6': 'office', '3-7': 'office',
});
const FIRST = Object.freeze({ '3-0': 2 }); // a five-enemy stage still gets one item

/** Every kind turns up once before any repeats, and never twice in a row. */
export function createBag(random = Math.random, kinds = Object.keys(ITEMS)) {
  let bag = [], last = null;
  return () => {
    if (!bag.length) { bag = [...kinds]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag.at(-1) === last) bag.unshift(bag.pop()); }
    return (last = bag.pop());
  };
}
/** Kill counter for drops. */
export function createDropClock(first = DROP.first) {
  let left = first, wait = 0, boss = DROP.bossFirst;
  return {
    tick(dt) { wait = Math.max(0, wait - dt); },
    kill(onField) { left--; if (left > 0 || wait > 0 || onField >= DROP.field) return false; left = DROP.kills; wait = DROP.gap; return true; },
    boss(dt, onField) { boss -= dt; if (boss > 0) return false; if (onField >= DROP.field) { boss = 2; return false; } boss = DROP.boss; return true; },
  };
}

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FOOD = 0x9dff7a, SAFE = 0x5ff2e0; // player-side cyan; red and orange stay reserved for attack warnings

export function createFieldItems({ scene, hero, fx, sfx, targets, strike, constrain, open, aim, notice, full = () => {}, tag = null, ready = () => true, mend = () => {}, whole = () => {}, random = Math.random }) {
  let puddle = null, theme = 'campus', who = 'brave', owed = false, set = null, held = null, spare = null, slots = 1, clock = null, bag = null, menu = null, food = null, spareFood = null;
  const drops = [], live = [];
  const free = (root) => { scene.remove(root); root.traverse((o) => { if (o.userData.shared) return; o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (m.map !== puddle) m.map?.dispose(); m.dispose(); } }); };
  const place = (root, p, y) => { root.position.set(p.x, y, p.z); scene.add(root); return root; };
  const around = (p, r) => targets().filter((e) => flat(e.pos, p) <= r + e.def.radius);
  const disc = (r, color, opacity) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; };
  // Walks a point forward in short steps so nothing lands behind a wall.
  const reach = (from, yaw, distance, margin = .5) => { const p = new THREE.Vector3(from.x, 0, from.z), n = Math.ceil(distance / .3), was = new THREE.Vector3(); for (let i = 0; i < n; i++) { was.copy(p); p.x += Math.sin(yaw) * distance / n; p.z += Math.cos(yaw) * distance / n; constrain(p, margin, was); if (flat(p, was) < .05) break; } return p; };

  const hit = (list, mult, o) => strike(list, mult * TOUCH[who].mult, { ...o, linger: TOUCH[who].linger });
  const well = () => hero.hp >= hero.maxHp;
  // Food waits until it is needed: while health is fine its turn is kept, and it is the next drop once health runs low.
  function pick() {
    const low = hero.hp < hero.maxHp * ITEMS.heal.low; if (owed && low) { owed = false; return 'heal'; }
    let kind = bag(); if (kind === 'heal' && !low) { owed = true; kind = bag(); } return kind;
  }
  const label = (kind, dish) => kind === 'heal' ? FOODS[dish] : set[kind];
  function drop(at, kind = pick(), dish = kind === 'heal' ? menu() : null) {
    const p = new THREE.Vector3(at.x, 0, at.z), tint = kind === 'heal' ? FOOD : SAFE; constrain(p, .6, hero.pos);
    const root = new THREE.Group(), model = itemModel(dish || kind, theme); model.position.y = .85; root.add(model);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.62, .78, 36), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: .95, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05;
    const pad = disc(.62, tint, .22); pad.position.y = .045; root.add(ring, pad); if (tag) root.add(tag(kind));
    drops.push({ kind, dish, pos: p, t: 0, root: place(root, p, 0), model }); fx.ring(p, .2, 1.8, tint, .5); sfx('pickup_drop');
  }

  const USE = {
    toss(yaw) { const d = ITEMS.toss; for (let i = 0; i < d.count; i++) { const a = yaw + (i / (d.count - 1) - .5) * d.spread; live.push({ kind: 'toss', pos: hero.pos.clone(), yaw: a, left: d.range, t: -i * .025, root: place(tossedModel(i, theme), hero.pos, 1.2) }); } },
    bomb(yaw) { const to = reach(hero.pos, yaw, ITEMS.bomb.ahead), root = place(new THREE.Group().add(itemModel('bomb', theme), fuseSpark()), hero.pos, 1.2), mark = disc(ITEMS.bomb.radius, SAFE, .16); place(mark, to, .05); live.push({ kind: 'bomb', from: hero.pos.clone(), pos: to, t: 0, beep: 0, root, mark }); },
    roll(yaw) { live.push({ kind: 'roll', pos: reach(hero.pos, yaw, .8), vx: Math.sin(yaw), vz: Math.cos(yaw), t: 0, bounces: 0, hit: new Set(), root: place(new THREE.Group().add(itemModel('roll', theme)), hero.pos, .5) }); },
    slip(yaw) { const p = reach(hero.pos, yaw, ITEMS.slip.ahead), root = new THREE.Group(), pool = new THREE.Mesh(new THREE.PlaneGeometry(ITEMS.slip.radius * 2.3, ITEMS.slip.radius * 2.3), new THREE.MeshBasicMaterial({ map: puddle, transparent: true, depthWrite: false, toneMapped: false })), rim = new THREE.Mesh(new THREE.RingGeometry(.86, .92, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false })), pail = itemModel('slip', theme); pool.rotation.x = rim.rotation.x = -Math.PI / 2; pool.rotation.z = random() * 6; pool.position.y = .04; rim.position.y = .05; pail.rotation.set(0, pours(theme) ? (random() - .5) * 1.2 : random() * 6, pours(theme) ? 0 : 1.45); pail.position.y = pours(theme) ? .47 : .36; root.add(pool, rim, pail); live.push({ kind: 'slip', pos: p, t: 0, slid: new Map(), root: place(root, p, 0), pool, rim }); },
    decoy(yaw) { const p = reach(hero.pos, yaw, ITEMS.decoy.ahead), root = place(itemModel('decoy', theme), p, .8); root.scale.setScalar(1.2); root.rotation.y = yaw + Math.PI; live.push({ kind: 'decoy', pos: p, t: 0, root, yaw: yaw + Math.PI }); fx.ring(p, .3, 3, SAFE, .5); },
  };

  USE.heal = () => mend(ITEMS.heal.gain);

  const TICK = {
    toss(c, dt) {
      const d = ITEMS.toss; if (c.t < 0) return false;
      const was = c.pos.clone(), move = Math.min(c.left, d.speed * dt); c.left -= move; c.pos.x += Math.sin(c.yaw) * move; c.pos.z += Math.cos(c.yaw) * move;
      const k = 1 - c.left / d.range; c.root.position.set(c.pos.x, 1.2 + Math.sin(k * Math.PI) * .5 - k * .9, c.pos.z); c.root.rotation.set(c.t * 14, c.yaw, c.t * 9);
      const e = around(c.pos, d.width)[0]; if (e) { hit([e], d.mult, { from: was, kb: d.kb, ail: 'slow' }); fx.burst(e.pos, SAFE, 4, 5, 1, .16); return true; }
      return c.left <= 0 || !open(was, c.pos);
    },
    bomb(c, dt) {
      const d = ITEMS.bomb, k = Math.min(1, c.t / .4); c.root.position.set(c.from.x + (c.pos.x - c.from.x) * k, .55 + Math.sin(k * Math.PI) * 2 + (1 - k) * .6, c.from.z + (c.pos.z - c.from.z) * k);
      c.root.rotation.z = k < 1 ? c.t * 10 : Math.sin(c.t * 60) * .16; c.root.children[1].scale.setScalar(1 + .45 * Math.sin(c.t * 47)); c.root.children[1].rotation.z = c.t * 9; c.root.scale.setScalar(1 + Math.max(0, c.t - .7) * .45); c.mark.material.opacity = .14 + .12 * (Math.sin(c.t * 26) > 0);
      c.beep -= dt; if (c.beep <= 0) { c.beep = .3; sfx('bomb_tick'); }
      if (c.t < d.fuse) return false;
      hit(around(c.pos, d.radius), d.mult, { from: c.pos, kb: d.kb, launch: d.launch, heavy: true, ail: 'worry' });
      fx.dome(c.pos, d.radius, 0xffe08a, .45); fx.ring(c.pos, .5, d.radius, SAFE, .5); fx.burst(c.pos, 0xffe08a, 26, 12, .8, .3); sfx('boom'); return true;
    },
    roll(c, dt) {
      const d = ITEMS.roll, steps = Math.max(1, Math.ceil(d.speed * dt / .3)), s = d.speed * dt / steps, was = new THREE.Vector3();
      for (let i = 0; i < steps; i++) {
        was.copy(c.pos); c.pos.x += c.vx * s; c.pos.z += c.vz * s; const wx = c.pos.x, wz = c.pos.z; constrain(c.pos, .5, was);
        if (Math.hypot(c.pos.x - wx, c.pos.z - wz) > s * .3) { // bounced: turn the axis that was stopped
          const nx = c.pos.x - wx, nz = c.pos.z - wz, l = Math.hypot(nx, nz), dot = (c.vx * nx + c.vz * nz) / l; c.pos.copy(was);
          if (dot < 0) { c.vx -= 2 * dot * nx / l; c.vz -= 2 * dot * nz / l; } else { c.vx = -c.vx; c.vz = -c.vz; }
          if (++c.bounces > d.bounces) return true; c.hit.clear(); fx.ring(c.pos, .2, 1.5, SAFE, .25); sfx('ball_bounce');
        }
      }
      const glide = glides(theme); c.root.position.set(c.pos.x, .5 + (glide ? 0 : Math.abs(Math.sin(c.t * 9)) * .28), c.pos.z); c.root.rotation.y = Math.atan2(c.vx, c.vz);
      if (glide) c.root.children[0].rotation.y += dt * 11; else c.root.children[0].rotation.x += d.speed * dt / .5;
      const fresh = around(c.pos, d.width).filter((e) => !c.hit.has(e)); if (fresh.length) { fresh.forEach((e) => c.hit.add(e)); hit(fresh, d.mult, { from: was, kb: d.kb, launch: d.launch, ail: 'dizzy' }); }
      return c.t >= d.life;
    },
    slip(c, dt) {
      const d = ITEMS.slip, k = Math.min(1, c.t / .25), fade = Math.min(1, (d.life - c.t) / .8); c.pool.scale.setScalar(k); const wave = (c.t * .7) % 1; c.rim.scale.setScalar(.3 + wave * d.radius * .8); c.pool.material.opacity = fade; c.rim.material.opacity = (1 - wave) * .5 * fade;
      const slid = around(c.pos, d.radius * k * .85).filter((e) => c.t >= (c.slid.get(e) ?? 0)); for (const e of slid) c.slid.set(e, c.t + d.rest);
      if (slid.length) hit(slid, d.mult, { from: c.pos, stun: d.stun, quiet: true, ail: 'slip' }); return c.t >= d.life;
    },
    decoy(c, dt) {
      const d = ITEMS.decoy, mobbed = around(c.pos, 2).length; c.root.rotation.set(0, c.yaw + Math.sin(c.t * 22) * Math.min(.2, mobbed * .05), Math.sin(c.t * 17) * Math.min(.16, mobbed * .04)); c.root.position.y = .8 + Math.max(0, .25 - c.t) * 3 + .06;
      if (c.t < d.life) return false;
      hit(around(c.pos, d.radius), d.mult, { from: c.pos, kb: d.kb, launch: d.launch, heavy: true, ail: 'open' }); fx.dome(c.pos, d.radius, SAFE, .4); fx.burst(c.pos, 0xd8ab74, 18, 9, .9, .28); sfx('boom'); return true;
    },
  };
  const drain = (list, end) => { for (const c of list.splice(0)) end(c); };
  const finish = (c) => { free(c.root); if (c.mark) free(c.mark); };

  return {
    get active() { return !!set; }, get theme() { return set ? theme : null; }, get held() { return held; }, get who() { return who; }, get spare() { return spare; }, set slots(n) { slots = n; if (n < 2) spare = null; }, get name() { return held && label(held, food); }, /** Which picture stands for the carried item. */ get art() { return held === 'heal' ? food : held; }, get drops() { return drops.map((d) => ({ kind: d.kind, x: d.pos.x, z: d.pos.z })); }, get live() { return live.map((c) => c.kind); },
    start(stage, by = 'brave') { this.clear(); who = by; owed = false; theme = ITEM_SETS[by] ? by : ITEM_STAGES[stage] || 'campus'; set = ITEM_STAGES[stage] ? ITEM_SETS[theme] : null; if (set) puddle = puddleTexture(theme); held = spare = null; clock = createDropClock(FIRST[stage]); bag = createBag(random); menu = createBag(random, Object.keys(FOODS)); food = spareFood = null; },
    clear() { drain(drops, (d) => free(d.root)); drain(live, finish); },
    give(kind, dish = 'riceball') { if (set) { held = kind; food = kind === 'heal' ? dish : null; } }, drop,
    /** Where the carried item would go if used now: the same walk the item itself takes. */
    spot(ahead) { if (!set || !held || held === 'heal') return null; const yaw = aim(); return { yaw, at: reach(hero.pos, yaw, ahead) }; },
    onKill(e) { if (set && ready() && !e.def.boss && clock.kill(drops.length)) drop(e.pos); },
    use() { if (!set || !held) return false; if (held === 'heal' && well()) { whole(); return false; } const kind = held; held = spare; food = spareFood; spare = spareFood = null; USE[kind](aim()); sfx('item_throw'); return kind; },
    /** Where this enemy should go instead of the hero. */
    lure(e) { if (!live.length || e.def.boss) return null; for (const c of live) if (c.kind === 'decoy' && flat(e.pos, c.pos) <= ITEMS.decoy.lure && open(e.pos, c.pos)) return c.pos; return null; },
    update(dt, bossFight) {
      if (!set || !ready()) return;
      clock.tick(dt);
      if (bossFight && clock.boss(dt, drops.length)) drop(reach(hero.pos, random() * Math.PI * 2, 4, .8));
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.t += dt; d.model.rotation.y = d.t * 2.2; d.model.position.y = .85 + Math.sin(d.t * 4) * .12; d.root.visible = d.t < DROP.life - 3 || Math.floor(d.t * 7) % 2 === 0;
        const near = flat(d.pos, hero.pos) <= DROP.reach, meal = d.kind === 'heal', spoilt = held === 'heal' && well(), taken = near && !(meal && well()) && (!held || spoilt || (slots > 1 && !spare)); if (near && !taken) { if (meal && well()) whole(); else full(); } if (taken) { if (spoilt) { held = spare; food = spareFood; spare = spareFood = null; } const extra = !!held; if (extra) { spare = d.kind; spareFood = d.dish; } else { held = d.kind; food = d.dish; } fx.ring(hero.pos, .3, 2.2, SAFE, .4); sfx('pickup'); notice(label(d.kind, d.dish), extra); }
        if (taken || d.t >= DROP.life) { free(d.root); drops.splice(i, 1); }
      }
      for (let i = live.length - 1; i >= 0; i--) { const c = live[i]; if (!c) continue; c.t += dt; if (TICK[c.kind](c, dt)) { const at = live.indexOf(c); if (at >= 0) live.splice(at, 1); finish(c); } }
    },
  };
}
