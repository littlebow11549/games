// 小怪、目標核心、訓練假人與所有投射物。全部是灰色方塊／圓柱灰模。
import * as THREE from 'three';
import { ENEMIES } from './config.js';
import { faceOf, dirOf, hitTarget, hurtHero, targets } from './combat.js';

const GREY = { grunt: 0x6b6f76, shooter: 0x8a8f96, core: 0x7a7d84, dummy: 0x9c9fa5 };

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
}

export class Enemies {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.shots = [];
    this.shotGeo = new THREE.SphereGeometry(1, 10, 8);
  }

  _mesh(type) {
    const g = new THREE.Group();
    const mats = [];
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); mats.push(mat); return m; };
    if (type === 'grunt') {
      add(new THREE.BoxGeometry(0.8, 1.0, 0.8), std(GREY.grunt), 0, 0.6, 0);
      add(new THREE.BoxGeometry(0.5, 0.36, 0.5), std(0x5b5f66), 0, 1.28, 0);
      add(new THREE.BoxGeometry(0.12, 0.08, 0.34), std(0x222222, { emissive: 0xff3030, emissiveIntensity: 1.2 }), 0.26, 1.3, 0);
    } else if (type === 'shooter') {
      add(new THREE.CylinderGeometry(0.34, 0.4, 1.3, 10), std(GREY.shooter), 0, 0.65, 0);
      add(new THREE.BoxGeometry(0.7, 0.16, 0.16), std(0x55595f), 0.4, 1.0, 0);
      add(new THREE.SphereGeometry(0.1, 8, 6), std(0x222222, { emissive: 0xc0ff40, emissiveIntensity: 1.2 }), 0.3, 1.25, 0);
    } else if (type === 'core') {
      add(new THREE.CylinderGeometry(0.9, 1.1, 0.4, 8), std(0x5d6067), 0, 0.2, 0);
      const c = add(new THREE.OctahedronGeometry(0.75), std(GREY.core, { emissive: 0xb040ff, emissiveIntensity: 0.6 }), 0, 1.5, 0);
      c.name = 'crystal';
    } else {
      add(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 10), std(GREY.dummy), 0, 0.7, 0);
      add(new THREE.BoxGeometry(1.0, 0.14, 0.14), std(0x7d8086), 0, 1.15, 0);
    }
    for (const m of mats) m.userData.baseEmissive = m.emissive.getHex(), m.userData.baseIntensity = m.emissiveIntensity;
    return { g, mats };
  }

  spawn(type, x, z, opts = {}) {
    const cfg = ENEMIES[type];
    const { g, mats } = this._mesh(type);
    g.position.set(x, 0, z);
    this.game.scene.add(g);
    const e = {
      type, cfg, mesh: g, mats,
      pos: g.position, vel: new THREE.Vector3(), anchor: new THREE.Vector3(x, 0, z),
      face: Math.PI, hp: cfg.hp, max: cfg.hp, radius: cfg.radius, height: type === 'core' ? 2 : 1.4,
      alive: true, dying: 0, state: 'chase', t: 0, cd: 0.5 + Math.random(), flashT: 0, stunT: 0,
      spawnT: opts.instant ? 0 : 0.45, tele: null, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 0, spawnTimer: 2.5,
      hurt: (dmg, o) => this._hurt(e, dmg, o),
    };
    if (e.spawnT > 0) { g.scale.set(1, 0.05, 1); this.game.fx.ring(x, z, 0.3, 1.4, type === 'core' ? 0xb040ff : 0x9a5cff, 0.45); }
    this.list.push(e);
    return e;
  }

  count(fn) { let n = 0; for (const e of this.list) if (e.alive && (!fn || fn(e))) n++; return n; }

  mobileCount() { return this.count((e) => e.type === 'grunt' || e.type === 'shooter'); }

  clear() {
    for (const e of this.list) { if (e.tele) e.tele.remove(); this.game.scene.remove(e.mesh); }
    for (const s of this.shots) this.game.scene.remove(s.mesh);
    this.list.length = 0; this.shots.length = 0;
  }

  _hurt(e, dmg, o) {
    if (!e.alive || e.spawnT > 0) return 0;
    if (e.type === 'dummy') { e.flashT = 0.1; e.vel.x += o.kx * o.knock * 0.6; e.vel.z += o.kz * o.knock * 0.6; return dmg; }
    e.hp -= dmg;
    e.flashT = 0.1;
    if (e.type !== 'core') {
      e.vel.x += o.kx * o.knock; e.vel.z += o.kz * o.knock;
      e.stunT = Math.max(e.stunT, o.stun ?? 0.2);
      if (e.state === 'windup' || e.state === 'aim') {   // 打斷預備動作
        if (e.tele) { e.tele.remove(); e.tele = null; }
        e.state = 'recover'; e.t = 0.35;
      }
      e.mesh.scale.set(1.25, 0.75, 1.25);              // 受擊壓扁
    }
    if (e.hp <= 0) this._die(e);
    return dmg;
  }

  _die(e) {
    e.alive = false; e.dying = 0.28;
    if (e.tele) { e.tele.remove(); e.tele = null; }
    const g = this.game;
    g.fx.burst(e.pos.x, 0.8, e.pos.z, e.type === 'core' ? 0xd080ff : 0xbfc3c9, e.type === 'core' ? 24 : 12, 7);
    g.stats.kills++;
    if (e.type === 'core') { g.fx.ring(e.pos.x, e.pos.z, 0.5, 4.5, 0xd080ff, 0.5); g.fx.shake(0.45); g.onCoreDestroyed(); }
  }

  fire(faction, x, z, dx, dz, o) {
    const mesh = new THREE.Mesh(this.shotGeo, new THREE.MeshBasicMaterial({ color: o.color }));
    const r = o.radius ?? 0.22;
    mesh.scale.setScalar(r);
    mesh.position.set(x, 1.0, z);
    this.game.scene.add(mesh);
    this.shots.push({ faction, mesh, pos: mesh.position, dx, dz, speed: o.speed, dmg: o.dmg, r, life: o.life ?? 1.6, o });
  }

  update(dt) {
    const game = this.game, hero = game.party.active;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      if (!e.alive) {
        e.dying -= dt;
        const k = Math.max(0, e.dying / 0.28);
        e.mesh.scale.set(k * 1.2, k, k * 1.2);
        if (e.dying <= 0) { game.scene.remove(e.mesh); this.list.splice(i, 1); }
        continue;
      }
      if (e.spawnT > 0) {
        e.spawnT -= dt;
        e.mesh.scale.set(1, Math.min(1, 1 - e.spawnT / 0.45) + 0.05, 1);
        continue;
      }
      // 擊退速度衰減
      if (e.type !== 'core') game.world.moveCircle(e.pos, e.vel.x * dt, e.vel.z * dt, e.radius);
      const decay = Math.exp(-9 * dt);
      e.vel.x *= decay; e.vel.z *= decay;
      // 受擊壓扁回彈與閃白
      e.mesh.scale.x += (1 - e.mesh.scale.x) * Math.min(1, dt * 14);
      e.mesh.scale.y += (1 - e.mesh.scale.y) * Math.min(1, dt * 14);
      e.mesh.scale.z = e.mesh.scale.x;
      if (e.flashT > 0) e.flashT -= dt;
      for (const m of e.mats) {
        if (e.flashT > 0) { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.9; }
        else { m.emissive.setHex(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseIntensity; }
      }
      if (e.stunT > 0) { e.stunT -= dt; continue; }
      if (game.frozen || game.frozenEnemies || !hero || !hero.alive) { e.mesh.rotation.y = e.face; continue; }
      if (e.type === 'grunt') this._grunt(e, hero, dt);
      else if (e.type === 'shooter') this._shooter(e, hero, dt);
      else if (e.type === 'core') this._core(e, dt);
      else this._dummy(e, dt);
      e.mesh.rotation.y = e.face;
    }
    this._separate();
    this._shots(dt);
  }

  /** 朝目標移動，前方被擋就左右試探繞開 */
  _steer(e, tx, tz, speed, dt, sign = 1) {
    let dx = (tx - e.pos.x) * sign, dz = (tz - e.pos.z) * sign;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    const w = this.game.world;
    const tryDirs = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9];
    for (const a of tryDirs) {
      const c = Math.cos(a), s = Math.sin(a);
      const rx = dx * c - dz * s, rz = dx * s + dz * c;
      if (!w.pointBlocked(e.pos.x + rx * 1.1, e.pos.z + rz * 1.1, e.radius * 0.9)) { dx = rx; dz = rz; break; }
    }
    e.pos.x += dx * speed * dt; e.pos.z += dz * speed * dt;
    e.face = faceOf(dx, dz);
  }

  _grunt(e, hero, dt) {
    const c = e.cfg, fx = this.game.fx;
    const dx = hero.pos.x - e.pos.x, dz = hero.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    if (e.state === 'chase') {
      if (d < c.range + hero.radius) {
        e.state = 'windup'; e.t = c.windup; e.face = faceOf(dx, dz);
        e.tele = fx.telegraph('cone', { x: e.pos.x, z: e.pos.z, radius: 2.1, arc: 90, angle: e.face, lift: 0.01 });
      } else this._steer(e, hero.pos.x, hero.pos.z, c.speed, dt);
    } else if (e.state === 'windup') {
      e.t -= dt;
      e.tele.move(e.pos.x, e.pos.z, e.face);
      e.tele.set(1 - e.t / c.windup);
      if (e.t <= 0) {
        e.tele.remove(); e.tele = null;
        const f = dirOf(e.face);
        e.vel.x += f.x * c.lunge; e.vel.z += f.z * c.lunge;
        e.state = 'lunge'; e.t = 0.18; e.hit = false;
      }
    } else if (e.state === 'lunge') {
      e.t -= dt;
      if (!e.hit) {
        const f = dirOf(e.face);
        const along = dx * f.x + dz * f.z;
        if (d < 2.0 + hero.radius && along > -0.3) {
          e.hit = true;
          hurtHero(this.game, c.dmg, { fromX: e.pos.x, fromZ: e.pos.z, knock: 6 });
        }
      }
      if (e.t <= 0) { e.state = 'recover'; e.t = c.recover; }
    } else if (e.state === 'recover') {
      e.t -= dt;
      if (e.t <= 0) e.state = 'chase';
    }
  }

  _shooter(e, hero, dt) {
    const c = e.cfg, g = this.game;
    const dx = hero.pos.x - e.pos.x, dz = hero.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    const los = g.world.segmentHit(e.pos.x, e.pos.z, hero.pos.x, hero.pos.z, 0.9) < 0;
    e.cd -= dt;
    if (e.state === 'aim') {
      e.t -= dt;
      e.tele.set(1 - e.t / c.aim);
      if (e.t <= 0) {
        e.tele.remove(); e.tele = null;
        const f = dirOf(e.face);
        this.fire('enemy', e.pos.x + f.x * 0.6, e.pos.z + f.z * 0.6, f.x, f.z, { speed: c.shotSpeed, dmg: c.dmg, color: 0xc0ff40, radius: 0.24, life: 2, dot: c.dot, dotTime: c.dotTime });
        e.state = 'recover'; e.t = 0.4; e.cd = c.cd;
      }
      return;
    }
    if (e.state === 'recover') { e.t -= dt; if (e.t <= 0) e.state = 'chase'; return; }
    e.face = faceOf(dx, dz);
    if (e.cd <= 0 && los && d < 12) {
      e.state = 'aim'; e.t = c.aim;
      e.tele = g.fx.telegraph('rect', { x: e.pos.x, z: e.pos.z, width: 0.4, length: Math.min(d + 3, 14), angle: e.face, color: 0xc0ff40, lift: 0.01 });
      return;
    }
    if (!los || d > c.keep + 1.5) this._steer(e, hero.pos.x, hero.pos.z, c.speed, dt);
    else if (d < c.keep - 2) this._steer(e, hero.pos.x, hero.pos.z, c.speed, dt, -1);
    else {
      e.strafeT -= dt;
      if (e.strafeT <= 0) { e.strafe *= -1; e.strafeT = 1.2 + Math.random(); }
      const px = -dz / d * e.strafe, pz = dx / d * e.strafe;
      this._steer(e, e.pos.x + px * 3, e.pos.z + pz * 3, c.speed * 0.6, dt);
      e.face = faceOf(dx, dz);
    }
  }

  _core(e, dt) {
    const g = this.game;
    const crystal = e.mesh.getObjectByName('crystal');
    crystal.rotation.y += dt * 1.5;
    crystal.position.y = 1.5 + Math.sin(g.time * 3) * 0.12;
    if (g.phase !== 'combat') return;
    e.spawnTimer -= dt;
    if (e.spawnTimer <= 0) {
      e.spawnTimer = e.cfg.spawnEvery;
      if (this.mobileCount() >= e.cfg.cap) return;
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * Math.PI * 2;
        const x = e.pos.x + Math.cos(a) * 2.2, z = e.pos.z + Math.sin(a) * 2.2;
        if (g.world.roomAt(x, z) === 1 && !g.world.pointBlocked(x, z, 0.5)) {
          this.spawn(Math.random() < 0.7 ? 'grunt' : 'shooter', x, z);
          break;
        }
      }
    }
  }

  _dummy(e, dt) {
    e.pos.x += (e.anchor.x - e.pos.x) * Math.min(1, dt * 4);
    e.pos.z += (e.anchor.z - e.pos.z) * Math.min(1, dt * 4);
  }

  _separate() {
    const all = this.list.filter((e) => e.alive && e.type !== 'core' && e.type !== 'dummy');
    const hero = this.game.party.active;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
        const min = a.radius + b.radius, d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (min - d) / 2;
          a.pos.x -= (dx / d) * push; a.pos.z -= (dz / d) * push;
          b.pos.x += (dx / d) * push; b.pos.z += (dz / d) * push;
        }
      }
      if (hero && hero.alive && hero.state !== 'dash') {
        const dx = a.pos.x - hero.pos.x, dz = a.pos.z - hero.pos.z;
        const min = a.radius + hero.radius, d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          a.pos.x += (dx / d) * (min - d); a.pos.z += (dz / d) * (min - d);
        }
      }
    }
  }

  _shots(dt) {
    const g = this.game, hero = g.party.active;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      // 狐火：輕微追蹤
      if (s.o.homing && s.o.homing.alive) {
        const tx = s.o.homing.pos.x - s.pos.x, tz = s.o.homing.pos.z - s.pos.z, tl = Math.hypot(tx, tz) || 1;
        const k = Math.min(1, dt * 6);
        s.dx += (tx / tl - s.dx) * k; s.dz += (tz / tl - s.dz) * k;
        const l = Math.hypot(s.dx, s.dz) || 1; s.dx /= l; s.dz /= l;
      }
      const nx = s.pos.x + s.dx * s.speed * dt, nz = s.pos.z + s.dz * s.speed * dt;
      const blocked = g.world.segmentHit(s.pos.x, s.pos.z, nx, nz, 0.9) >= 0;
      s.pos.x = nx; s.pos.z = nz;
      let done = blocked || s.life <= 0;
      if (!done && s.faction === 'hero') {
        for (const t of targets(g)) {
          if (Math.hypot(t.pos.x - s.pos.x, t.pos.z - s.pos.z) < t.radius + s.r) {
            hitTarget(g, t, s.dmg, { fromX: s.pos.x - s.dx, fromZ: s.pos.z - s.dz, knock: s.o.knock ?? 2, stop: 0.025, color: s.o.color, particles: 4 });
            done = true; break;
          }
        }
      } else if (!done && hero && hero.alive && Math.hypot(hero.pos.x - s.pos.x, hero.pos.z - s.pos.z) < hero.radius + s.r) {
        if (hero.iframe <= 0) { hurtHero(g, s.dmg, { fromX: s.pos.x - s.dx, fromZ: s.pos.z - s.dz, knock: 3, dot: s.o.dot, dotTime: s.o.dotTime }); done = true; }
      }
      if (done) {
        if (blocked) g.fx.burst(s.pos.x, 1, s.pos.z, s.o.color, 4, 3);
        g.scene.remove(s.mesh); s.mesh.material.dispose();
        this.shots.splice(i, 1);
      }
    }
  }

  /** 淨化：清掉範圍內的敵方投射物 */
  purge(x, z, r) {
    let n = 0;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (s.faction !== 'enemy' || Math.hypot(s.pos.x - x, s.pos.z - z) > r) continue;
      this.game.fx.burst(s.pos.x, 1, s.pos.z, 0x9ff5df, 4, 2);
      this.game.scene.remove(s.mesh); s.mesh.material.dispose();
      this.shots.splice(i, 1); n++;
    }
    return n;
  }
}
