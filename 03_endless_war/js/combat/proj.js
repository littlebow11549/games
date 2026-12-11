// 投射物：我方狐火與敵方吐息、點射。命中判定走 hitShape 之外的簡單圓形。
import * as THREE from 'three';

const geo = new THREE.SphereGeometry(1, 8, 6);

export class Projectiles {
  constructor(g) { this.g = g; this.list = []; }

  spawn({ team, x, z, dir, speed, range, r = 0.25, dmg, knock = 0, homing = false, pierce = 0, dot = null, from = null, color = 0xffffff, hero = null, meta = {} }) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
    m.scale.setScalar(r);
    m.position.set(x, 1.0, z);
    this.g.scene.add(m);
    this.list.push({ team, x, z, vx: dir.x * speed, vz: dir.z * speed, speed, left: range, r, dmg, knock, homing, pierce, dot, from, m, hero, hit: new Set(), meta });
  }

  update(dt) {
    const g = this.g;
    this.list = this.list.filter((p) => {
      let dead = false;
      if (p.homing && p.team === 'hero') {
        const t = g.nearestFoe(p.x, p.z, 8);
        if (t) {
          const dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz) || 1;
          const k = Math.min(1, 8 * dt);
          p.vx += ((dx / l) * p.speed - p.vx) * k; p.vz += ((dz / l) * p.speed - p.vz) * k;
        }
      }
      const sx = p.vx * dt, sz = p.vz * dt;
      p.x += sx; p.z += sz; p.left -= Math.hypot(sx, sz);
      p.m.position.set(p.x, 1.0, p.z);
      if (p.left <= 0 || !g.canWalk(p.x, p.z, 0.05)) dead = true;
      if (!dead && p.team === 'hero') {
        for (const f of g.foes) {
          if (f.dead || p.hit.has(f)) continue;
          if (Math.hypot(f.x - p.x, f.z - p.z) <= f.radius + p.r) {
            p.hit.add(f);
            g.party.dealDamage(f, p.dmg, { knock: p.knock, dir: { x: p.vx, z: p.vz }, hero: p.hero, ...p.meta });
            if (p.hit.size > p.pierce) { dead = true; break; }
          }
        }
      } else if (!dead && p.team === 'foe') {
        const h = g.party.active;
        if (g.party.bf.absorbs(p)) dead = true;
        else if (h && Math.hypot(h.x - p.x, h.z - p.z) <= h.radius + p.r) {
          g.damageHero(p.dmg, { from: p.from, knock: p.knock, dir: { x: p.vx, z: p.vz }, dot: p.dot });
          dead = true;
        }
      }
      if (dead) { g.scene.remove(p.m); p.m.material.dispose(); }
      return !dead;
    });
  }
  clear() { for (const p of this.list) { this.g.scene.remove(p.m); p.m.material.dispose(); } this.list = []; }
}
