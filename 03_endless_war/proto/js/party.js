// 三人小隊：衛焰（火焰近戰）、沈霆（雷電中距離）、白芷（九尾狐火・治療）。場上只有一人，隨時切換。
import * as THREE from 'three';
import { HEROES, COMMON, ULT, METER } from './config.js';
import { faceOf, dirOf, inArc, inRect, inRadius, nearestTarget, hitTarget, targets } from './combat.js';

function std(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra }); }

/** 每位隊員用不同的形體＋顏色區分：衛焰＝膠囊＋雙拳、沈霆＝高瘦膠囊＋長槍、白芷＝矮膠囊＋尾巴＋狐火 */
function buildHeroMesh(def) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const mats = [];
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); mats.push(mat); return m; };
  const r = def.radius * 0.85;
  const len = def.height - r * 2;
  add(new THREE.CapsuleGeometry(r, len, 6, 14), std(def.color), 0, def.height / 2, 0);
  // 朝向標記（臉）：前方的白色小方塊
  add(new THREE.BoxGeometry(0.16, 0.12, 0.34), std(0xf4f4f4), r * 0.9, def.height - 0.35, 0);
  if (def.id === 'weiyan') {
    add(new THREE.SphereGeometry(0.2, 12, 10), std(0xffa040, { emissive: 0xff5010, emissiveIntensity: 0.6 }), 0.32, 0.95, 0.38);
    add(new THREE.SphereGeometry(0.2, 12, 10), std(0xffa040, { emissive: 0xff5010, emissiveIntensity: 0.6 }), 0.32, 0.95, -0.38);
  } else if (def.id === 'shenting') {
    const lance = add(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), std(0xd8dcff, { emissive: 0x5a50ff, emissiveIntensity: 0.7 }), 0.25, 1.05, 0.42);
    lance.rotation.z = -Math.PI / 2 + 0.35;
    add(new THREE.ConeGeometry(0.11, 0.35, 8), std(0xffffff, { emissive: 0x8080ff, emissiveIntensity: 1 }), 1.25, 1.42, 0.42).rotation.z = -Math.PI / 2 + 0.35;
  } else {
    for (let i = 0; i < 3; i++) {
      const tail = add(new THREE.ConeGeometry(0.14, 0.9, 8), std(0xf6f2ea), -0.45, 0.65 + i * 0.05, (i - 1) * 0.28);
      tail.rotation.z = Math.PI / 2 + 0.5;
      tail.rotation.x = (i - 1) * 0.35;
    }
    for (let i = 0; i < 2; i++) {
      const orb = add(new THREE.SphereGeometry(0.13, 10, 8), std(0x9ff5ff, { emissive: 0x40e0ff, emissiveIntensity: 1.2 }), 0, 1.45, 0, g);
      orb.name = 'orb' + i;
    }
  }
  // 腳下的角色色環（操控中）
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  g.add(ring);
  for (const m of mats) { m.userData.baseEmissive = m.emissive.getHex(); m.userData.baseIntensity = m.emissiveIntensity; }
  return { g, body, mats };
}

class Hero {
  constructor(def, scene) {
    this.def = def;
    const { g, body, mats } = buildHeroMesh(def);
    this.mesh = g; this.body = body; this.mats = mats;
    this.mesh.visible = false;
    scene.add(g);
    this.pos = g.position;
    this.vel = new THREE.Vector3();
    this.radius = def.radius;
    this.reset();
  }

  reset() {
    this.hp = this.def.hp; this.max = this.def.hp; this.alive = true;
    this.face = 0; this.state = 'idle'; this.t = 0;
    this.combo = 0; this.comboT = 0; this.atkCd = 0;
    this.skillCd = 0; this.dodgeCd = 0; this.iframe = 0; this.flashT = 0;
    this.dot = 0; this.dotT = 0; this.dash = null; this.vel.set(0, 0, 0);
  }

  get name() { return this.def.name; }
}

export class Party {
  constructor(game) {
    this.game = game;
    this.members = HEROES.map((d) => new Hero(d, game.scene));
    this.index = 0;
    this.switchCd = 0;
    this.zones = [];
    this.ultCast = null;
  }

  get active() { return this.members[this.index]; }

  reset(x, z) {
    for (const m of this.members) { m.reset(); m.mesh.visible = false; }
    for (const zn of this.zones) this.game.scene.remove(zn.mesh);
    this.zones.length = 0;
    this.ultCast = null;
    this.index = 0; this.switchCd = 0;
    const h = this.active;
    h.pos.set(x, 0, z); h.mesh.visible = true;
  }

  /** 切換：新隊員在原位登場，附帶短暫無敵與登場衝擊波 */
  switchTo(i, force = false) {
    if (i === this.index || !this.members[i].alive) return false;
    if (!force && this.switchCd > 0) return false;
    const old = this.active, nu = this.members[i];
    nu.pos.copy(old.pos); nu.face = old.face; nu.vel.set(0, 0, 0);
    nu.state = 'idle'; nu.dash = null;
    old.mesh.visible = false; old.state = 'idle'; old.dash = null;
    nu.mesh.visible = true;
    this.index = i;
    this.switchCd = COMMON.switchCd;
    nu.iframe = Math.max(nu.iframe, 0.35);
    const g = this.game;
    g.fx.ring(nu.pos.x, nu.pos.z, 0.4, COMMON.tagInRadius, nu.def.color, 0.3);
    for (const t of inRadius(g, nu.pos.x, nu.pos.z, COMMON.tagInRadius)) hitTarget(g, t, COMMON.tagInDmg, { fromX: nu.pos.x, fromZ: nu.pos.z, knock: 6, stop: 0.03, color: nu.def.color });
    nu.mesh.scale.set(0.7, 1.35, 0.7);
    g.hud.toast(`切換：${nu.def.name}（${nu.def.role}）`, 0.9);
    g.stats.switches++;
    return true;
  }

  switchNext() {
    for (let k = 1; k <= 2; k++) { const i = (this.index + k) % 3; if (this.members[i].alive) return this.switchTo(i); }
    return false;
  }

  onDown(h) {
    h.hp = 0; h.alive = false;
    this.game.fx.burst(h.pos.x, 1, h.pos.z, h.def.color, 16, 6);
    this.game.hud.toast(`${h.def.name} 倒下`, 1.2);
    const next = this.members.findIndex((m) => m.alive);
    if (next < 0) { this.game.onWipe(); return; }
    this.switchTo(next, true);
  }

  update(dt) {
    const g = this.game, inp = g.input, h = this.active;
    this.switchCd -= dt;
    for (const m of this.members) m.skillCd = Math.max(0, m.skillCd - dt);
    this._zones(dt);
    if (!h.alive) return;
    h.atkCd -= dt; h.dodgeCd -= dt; h.iframe -= dt; h.comboT -= dt;
    if (h.comboT <= 0) h.combo = 0;
    if (h.dotT > 0) {
      h.dotT -= dt;
      h.hp -= h.dot * dt;
      if (h.hp <= 0) this.onDown(h);
    }
    if (this.ultCast) { this._ultUpdate(dt); this._pose(h, dt); return; }

    if (!g.frozen) {
      if (inp.consume('switch0')) this.switchTo(0);
      if (inp.consume('switch1')) this.switchTo(1);
      if (inp.consume('switch2')) this.switchTo(2);
      if (inp.consume('switch')) this.switchNext();
      if (inp.peek('ult') && g.meter >= METER.max) { inp.consume('ult'); this._ultStart(); this._pose(this.active, dt); return; }
    }
    const a = this.active;
    const mv = g.frozen ? { x: 0, z: 0 } : g.moveVector();

    if (a.state === 'dash') this._dashUpdate(a, dt);
    else {
      if (!g.frozen && inp.peek('dodge') && a.dodgeCd <= 0) { inp.consume('dodge'); this._dodge(a, mv); }
      else if (!g.frozen && inp.peek('skill') && a.skillCd <= 0 && a.state !== 'dash') { inp.consume('skill'); this._skill(a); }
      else if (!g.frozen && (inp.isHeld('attack') || inp.peek('attack')) && a.atkCd <= 0) { inp.consume('attack'); this._attack(a); }
      const moving = Math.hypot(mv.x, mv.z) > 0.05;
      const spd = COMMON.speed * (a.atkCd > 0 ? COMMON.attackMoveScale : 1);
      if (a.state !== 'dash') {
        g.world.moveCircle(a.pos, mv.x * spd * dt, mv.z * spd * dt, a.radius);
        if (moving && a.atkCd <= 0) a.face = lerpAngle(a.face, faceOf(mv.x, mv.z), Math.min(1, dt * 18));
      }
    }
    g.world.moveCircle(a.pos, a.vel.x * dt, a.vel.z * dt, a.radius);
    const decay = Math.exp(-10 * dt);
    a.vel.x *= decay; a.vel.z *= decay;
    g.world.resolveCircle(a.pos, a.radius);
    this._pose(a, dt);
  }

  _pose(a, dt) {
    a.mesh.rotation.y = a.face;
    a.mesh.scale.x += (1 - a.mesh.scale.x) * Math.min(1, dt * 12);
    a.mesh.scale.y += (1 - a.mesh.scale.y) * Math.min(1, dt * 12);
    a.mesh.scale.z = a.mesh.scale.x;
    if (a.flashT > 0) a.flashT -= dt;
    const blink = a.iframe > 0 && a.state !== 'dash' && Math.floor(this.game.time * 20) % 2 === 0;
    for (const m of a.mats) {
      if (a.flashT > 0) { m.emissive.setHex(0xff2020); m.emissiveIntensity = 0.8; }
      else if (blink) { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.25; }
      else { m.emissive.setHex(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseIntensity; }
    }
    if (a.def.id === 'baizhi') {
      for (let i = 0; i < 2; i++) {
        const o = a.mesh.getObjectByName('orb' + i);
        const ang = this.game.time * 3 + i * Math.PI;
        o.position.set(Math.cos(ang) * 0.6, 1.45 + Math.sin(this.game.time * 5 + i) * 0.08, Math.sin(ang) * 0.6);
      }
    }
  }

  _aim(a, range, cone) {
    const t = nearestTarget(this.game, a.pos.x, a.pos.z, range, cone ? a.face : undefined, cone);
    if (t) a.face = faceOf(t.pos.x - a.pos.x, t.pos.z - a.pos.z);
    return t;
  }

  _attack(a) {
    const g = this.game, at = a.def.attack;
    a.comboT = at.comboReset ?? 0.5;
    g.stats.attacks++;
    if (at.kind === 'combo') {
      this._aim(a, 3.6);
      const hit = at.hits[a.combo];
      const f = dirOf(a.face);
      a.vel.x += f.x * 2.5; a.vel.z += f.z * 2.5;                 // 出拳前踏
      g.fx.arc(a.pos.x, a.pos.z, a.face, hit.range, hit.arc, a.combo === 2 ? 0xffc040 : 0xff7a30);
      for (const t of inArc(g, a.pos.x, a.pos.z, a.face, hit.range, hit.arc)) hitTarget(g, t, hit.dmg, { fromX: a.pos.x, fromZ: a.pos.z, knock: hit.knock, stop: hit.stop, shake: hit.shake, color: 0xff8a3a });
      a.atkCd = a.combo === 2 ? at.interval * 1.7 : at.interval;
      a.combo = (a.combo + 1) % 3;
      a.mesh.scale.set(1.15, 0.9, 1.15);
    } else if (at.kind === 'thrust') {
      this._aim(a, 5.5, 140);
      const hit = at.hits[a.combo];
      const f = dirOf(a.face);
      a.vel.x += f.x * 3; a.vel.z += f.z * 3;
      g.fx.beam(a.pos.x + f.x * 0.4, 1.0, a.pos.z + f.z * 0.4, a.pos.x + f.x * hit.length, 1.0, a.pos.z + f.z * hit.length, a.combo === 2 ? 0xffffff : 0x9a9cff, a.combo === 2 ? 0.3 : 0.18, 0.14);
      for (const t of inRect(g, a.pos.x, a.pos.z, a.face, hit.length, hit.width)) hitTarget(g, t, hit.dmg, { fromX: a.pos.x, fromZ: a.pos.z, knock: hit.knock, stop: hit.stop, shake: hit.shake, color: 0xa0a8ff, stun: 0.25 });
      a.atkCd = a.combo === 2 ? at.interval * 1.6 : at.interval;
      a.combo = (a.combo + 1) % 3;
      a.mesh.scale.set(0.9, 1.1, 0.9);
    } else {
      const t = this._aim(a, at.range, 150);
      const f = dirOf(a.face);
      g.enemies.fire('hero', a.pos.x + f.x * 0.5, a.pos.z + f.z * 0.5, f.x, f.z, { speed: at.speed, dmg: at.dmg, color: 0x7ff0ff, radius: 0.2, life: at.range / at.speed, homing: t, knock: at.knock });
      a.atkCd = at.interval;
    }
  }

  _dodge(a, mv) {
    let dx = mv.x, dz = mv.z;
    if (Math.hypot(dx, dz) < 0.1) { const f = dirOf(a.face); dx = f.x; dz = f.z; }
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    a.face = faceOf(dx, dz);
    a.state = 'dash';
    a.dash = { dx, dz, speed: COMMON.dodgeDist / COMMON.dodgeTime, t: COMMON.dodgeTime, kind: 'dodge', hit: new Set() };
    a.iframe = Math.max(a.iframe, COMMON.dodgeIframe);
    a.dodgeCd = COMMON.dodgeCd;
    a.atkCd = 0;
    a.mesh.scale.set(1.25, 0.7, 1.25);
    this.game.stats.dodges++;
    this._afterimage(a);
  }

  _afterimage(a) {
    const ghost = new THREE.Mesh(new THREE.CapsuleGeometry(a.def.radius * 0.85, a.def.height - a.def.radius * 1.7, 4, 8), new THREE.MeshBasicMaterial({ color: a.def.color, transparent: true, opacity: 0.4, depthWrite: false }));
    ghost.position.set(a.pos.x, a.def.height / 2, a.pos.z);
    this.game.fx.temp(ghost, 0.25, (k) => { ghost.material.opacity = 0.4 * k; });
  }

  _dashUpdate(a, dt) {
    const d = a.dash, g = this.game;
    const step = Math.min(dt, d.t);
    g.world.moveCircle(a.pos, d.dx * d.speed * step, d.dz * d.speed * step, a.radius);
    d.t -= dt;
    if (d.kind === 'flame') {
      const s = a.def.skill;
      for (const t of inRadius(g, a.pos.x, a.pos.z, s.width)) {
        if (d.hit.has(t)) continue;
        d.hit.add(t);
        hitTarget(g, t, s.dmg, { fromX: a.pos.x - d.dz, fromZ: a.pos.z + d.dx, knock: s.knock, stop: 0.04, shake: 0.15, color: 0xff6a20 });
      }
      if (Math.random() < 0.7) g.fx.burst(a.pos.x, 0.4, a.pos.z, 0xff7a20, 2, 2);
    }
    if (d.t <= 0) {
      a.state = 'idle';
      if (d.kind === 'flame') {
        const s = a.def.skill;
        g.fx.ring(a.pos.x, a.pos.z, 0.5, s.burstRadius, 0xff6a20, 0.35);
        g.fx.burst(a.pos.x, 0.8, a.pos.z, 0xffa040, 14, 7);
        for (const t of inRadius(g, a.pos.x, a.pos.z, s.burstRadius)) hitTarget(g, t, s.burstDmg, { fromX: a.pos.x, fromZ: a.pos.z, knock: 9, stop: 0.08, shake: 0.35, color: 0xffa040 });
      }
      a.dash = null;
    }
  }

  _skill(a) {
    const g = this.game, s = a.def.skill;
    a.skillCd = s.cd;
    g.stats.skills++;
    if (s.kind === 'flameDash') {
      this._aim(a, s.dist + 1, 120);
      const f = dirOf(a.face);
      a.state = 'dash';
      a.dash = { dx: f.x, dz: f.z, speed: s.dist / s.time, t: s.time, kind: 'flame', hit: new Set() };
      a.iframe = Math.max(a.iframe, s.time + 0.1);
      g.fx.shake(0.15);
      this._afterimage(a);
      g.hud.toast(s.name, 0.6);
    } else if (s.kind === 'chain') {
      let cur = this._aim(a, s.range, 160) || nearestTarget(g, a.pos.x, a.pos.z, s.range);
      let fromX = a.pos.x, fromZ = a.pos.z, fromY = 1.6, dmg = s.dmg;
      const hit = new Set();
      g.hud.toast(s.name, 0.6);
      if (!cur) { g.fx.ring(a.pos.x, a.pos.z, 0.3, 2, 0x9a9cff, 0.25); return; }
      for (let i = 0; i < s.jumps && cur; i++) {
        hit.add(cur);
        g.fx.beam(fromX, fromY, fromZ, cur.pos.x, 1.0, cur.pos.z, 0xf4f6ff, 0.22, 0.26);
        g.fx.beam(fromX, fromY + 0.2, fromZ, cur.pos.x, 1.25, cur.pos.z, 0x6f6cff, 0.14, 0.34);
        g.fx.ring(cur.pos.x, cur.pos.z, 0.2, 1.3, 0xc8ccff, 0.25);
        hitTarget(g, cur, dmg, { fromX, fromZ, knock: 3, stop: 0.035, shake: 0.12, stun: s.stun, color: 0xc8ccff, numCls: 'elec' });
        fromX = cur.pos.x; fromZ = cur.pos.z; fromY = 1.0;
        dmg *= s.decay;
        let next = null, bd = s.hop;
        for (const t of targets(g)) {
          if (hit.has(t)) continue;
          const d = Math.hypot(t.pos.x - fromX, t.pos.z - fromZ) - t.radius;
          if (d < bd) { bd = d; next = t; }
        }
        cur = next;
      }
    } else {
      // 治療區＋淨化：清除隊伍的腐蝕狀態與範圍內的敵方投射物
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(s.radius, s.radius, 0.08, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x3fd0a8, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      const disc = new THREE.Mesh(new THREE.CircleGeometry(s.radius, 40), new THREE.MeshBasicMaterial({ color: 0x3fd0a8, transparent: true, opacity: 0.18, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = -0.02;
      mesh.add(disc);
      mesh.position.set(a.pos.x, 0.06, a.pos.z);
      g.scene.add(mesh);
      this.zones.push({ mesh, x: a.pos.x, z: a.pos.z, r: s.radius, t: s.time, max: s.time, hps: s.hps, off: s.offFieldRatio });
      let cleansed = 0;
      for (const m of this.members) if (m.dotT > 0) { m.dotT = 0; cleansed++; }
      const purged = g.enemies.purge(a.pos.x, a.pos.z, s.radius + 1);
      g.fx.ring(a.pos.x, a.pos.z, 0.5, s.radius + 1, 0x9ff5df, 0.45);
      g.hud.toast(`${s.name}${cleansed || purged ? `：淨化 ${cleansed + purged}` : ''}`, 0.9);
    }
  }

  _zones(dt) {
    const g = this.game, a = this.active;
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      z.mesh.scale.y = 1 + Math.sin(g.time * 6) * 0.3;
      z.mesh.material.opacity = 0.5 * Math.min(1, z.t);
      const inside = a.alive && Math.hypot(a.pos.x - z.x, a.pos.z - z.z) < z.r;
      for (const m of this.members) {
        if (!m.alive) continue;
        const rate = m === a ? (inside ? z.hps : 0) : z.hps * z.off;
        m.hp = Math.min(m.max, m.hp + rate * dt);
        if (m === a && inside && m.dotT > 0) m.dotT = 0;
      }
      if (z.t <= 0) { g.scene.remove(z.mesh); this.zones.splice(i, 1); }
    }
  }

  /** 合力技：三人同時現身，火、雷、狐火依序爆發 */
  _ultStart() {
    const g = this.game, a = this.active;
    g.meter = 0;
    g.stats.ults++;
    a.iframe = ULT.castTime + 0.5;
    a.state = 'idle'; a.dash = null;
    const ghosts = [];
    this.members.forEach((m, i) => {
      if (m === a) return;
      const ang = a.face + (i % 2 ? 2.3 : -2.3);
      const ghost = m.mesh.clone(true);
      ghost.visible = true;
      ghost.position.set(a.pos.x + Math.cos(ang) * 1.6, 0, a.pos.z - Math.sin(ang) * 1.6);
      ghost.rotation.y = a.face;
      g.scene.add(ghost);
      ghosts.push(ghost);
    });
    this.ultCast = { t: ULT.castTime, ghosts, stage: 0 };
    g.frozenEnemies = true;
    g.hud.banner(ULT.name, '衛焰・沈霆・白芷');
    g.fx.flash('#ffffff', 0.35);
  }

  _ultUpdate(dt) {
    const g = this.game, a = this.active, u = this.ultCast;
    u.t -= dt;
    const k = 1 - u.t / ULT.castTime;
    const colors = [0xff6a20, 0x8a8cff, 0x3fd0a8];
    while (u.stage < 3 && k >= u.stage * 0.3) {
      g.fx.ring(a.pos.x, a.pos.z, 1, ULT.radius * (0.5 + u.stage * 0.25), colors[u.stage], 0.45);
      g.fx.shake(0.25);
      u.stage++;
    }
    if (u.t > 0) return;
    for (const gh of u.ghosts) g.scene.remove(gh);
    this.ultCast = null;
    g.frozenEnemies = false;
    g.fx.flash('#fff6d0', 0.6);
    g.fx.shake(0.7);
    g.hitstop = Math.max(g.hitstop, 0.12);
    g.fx.ring(a.pos.x, a.pos.z, 1, ULT.radius, 0xffffff, 0.6, 1);
    for (const t of inRadius(g, a.pos.x, a.pos.z, ULT.radius)) {
      hitTarget(g, t, ULT.dmg, { fromX: a.pos.x, fromZ: a.pos.z, knock: 12, stop: 0.1, stun: t.isBoss ? ULT.bossStun : ULT.stun, color: 0xfff0a0, particles: 12, numCls: 'big' });
    }
    for (const m of this.members) {
      if (!m.alive) { m.alive = true; m.hp = m.max * ULT.revive; }
      else m.hp = Math.min(m.max, m.hp + m.max * ULT.healRatio);
      m.dotT = 0;
    }
  }
}

function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
