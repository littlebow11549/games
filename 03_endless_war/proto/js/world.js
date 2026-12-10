// 灰模場景：房間、通道、牆、掩體、門與碰撞。1 單位 = 1 公尺。
import * as THREE from 'three';

export const ROOMS = [
  { id: 0, name: '起點', minX: -7, maxX: 7, minZ: -6, maxZ: 6, spawn: [-3, 0] },
  { id: 1, name: '戰鬥房', minX: 13, maxX: 37, minZ: -9, maxZ: 9, spawn: [10.5, 0] },
  { id: 2, name: '首領房', minX: 45, maxX: 75, minZ: -11, maxZ: 11, spawn: [41, 0] },
];
const CORRIDORS = [
  { minX: 7, maxX: 13, minZ: -2, maxZ: 2 },
  { minX: 37, maxX: 45, minZ: -2, maxZ: 2 },
];
const GAP = 2; // 門洞半寬
const WALL_T = 0.6;
const WALL_H = 2.4;
const FRONT_H = 0.45; // 靠鏡頭一側的牆降低，避免遮住角色（前景切開）

const COVER = [
  // [cx, cz, sx, sz, h, 名稱]
  [19.5, -3, 3.2, 0.8, 1.1, '矮牆'],
  [24, 4.5, 0.8, 3.2, 1.1, '矮牆'],
  [27.5, -4.6, 3.6, 1.8, 1.3, '廢車'],
  [22, 1, 1.2, 1.2, 3.2, '斷柱'],
  [31, 2.6, 1.2, 1.2, 3.2, '斷柱'],
  [33, -1.8, 0.8, 3.0, 1.1, '矮牆'],
  [17, 5.6, 1.4, 1.4, 1.2, '貨箱'],
  [53, -6, 2, 2, 3.6, '石柱'],
  [53, 6, 2, 2, 3.6, '石柱'],
  [67, -6, 2, 2, 3.6, '石柱'],
  [67, 6, 2, 2, 3.6, '石柱'],
];

export const CORES = [[34.6, -6.6], [29, 6.8]];
export const DOOR_IDS = ['d1', 'd2', 'd3'];

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.occluders = [];
    this.doors = {};
    this.group = new THREE.Group();
    scene.add(this.group);
    this._mats = {
      floor: new THREE.MeshStandardMaterial({ color: 0x5a5d63, roughness: 0.95 }),
      corridor: new THREE.MeshStandardMaterial({ color: 0x4d5056, roughness: 0.95 }),
      wall: new THREE.MeshStandardMaterial({ color: 0x8b8e94, roughness: 0.9 }),
      wallFront: new THREE.MeshStandardMaterial({ color: 0x74777d, roughness: 0.9 }),
      cover: new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.85 }),
      city: new THREE.MeshStandardMaterial({ color: 0x3e4147, roughness: 1 }),
      void: new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 1 }),
    };
    this._build();
  }

  _box(cx, cz, sx, sz, h, mat, opts = {}) {
    const geo = new THREE.BoxGeometry(sx, h, sz);
    const m = new THREE.Mesh(geo, opts.ownMat ? mat.clone() : mat);
    m.position.set(cx, h / 2 + (opts.y || 0), cz);
    m.castShadow = opts.shadow !== false;
    m.receiveShadow = true;
    this.group.add(m);
    if (opts.collide !== false) {
      const c = { minX: cx - sx / 2, maxX: cx + sx / 2, minZ: cz - sz / 2, maxZ: cz + sz / 2, h, active: true, tag: opts.tag || 'wall', mesh: m };
      this.colliders.push(c);
      m.userData.collider = c;
    }
    return m;
  }

  _floor(r, mat) {
    const w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2);
    m.receiveShadow = true;
    this.group.add(m);
    this._grid(r);
  }

  _grid(r) {
    const pts = [];
    for (let x = Math.ceil(r.minX); x <= r.maxX; x++) pts.push(x, 0.012, r.minZ, x, 0.012, r.maxZ);
    for (let z = Math.ceil(r.minZ); z <= r.maxZ; z++) pts.push(r.minX, 0.012, z, r.maxX, 0.012, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x6c7076, transparent: true, opacity: 0.55 }));
    this.group.add(l);
  }

  /** 沿房間一側建牆，gaps 為門洞（沿牆方向的區間）。 */
  _wallRun(axis, fixed, from, to, gaps, h, mat) {
    const segs = [];
    let cur = from;
    for (const [a, b] of gaps.sort((p, q) => p[0] - q[0])) {
      if (a > cur) segs.push([cur, a]);
      cur = Math.max(cur, b);
    }
    if (cur < to) segs.push([cur, to]);
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      if (axis === 'x') this._box(mid, fixed, len, WALL_T, h, mat, { shadow: h > 1 });
      else this._box(fixed, mid, WALL_T, len, h, mat, { shadow: h > 1 });
    }
  }

  _build() {
    const g = this._mats;
    // 外圍深色地面，避免看到空白
    const base = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), g.void);
    base.rotation.x = -Math.PI / 2; base.position.set(34, -0.02, 0);
    base.receiveShadow = true;
    this.group.add(base);

    for (const r of ROOMS) this._floor(r, g.floor);
    for (const c of CORRIDORS) this._floor(c, g.corridor);

    const t = WALL_T / 2;
    for (const r of ROOMS) {
      const eastGap = r.id < 2 ? [[-GAP, GAP]] : [];
      const westGap = r.id > 0 ? [[-GAP, GAP]] : [];
      // 北牆（遠側，高）與南牆（近側，矮）
      this._wallRun('x', r.minZ - t, r.minX - WALL_T, r.maxX + WALL_T, [], WALL_H, g.wall);
      this._wallRun('x', r.maxZ + t, r.minX - WALL_T, r.maxX + WALL_T, [], FRONT_H, g.wallFront);
      this._wallRun('z', r.minX - t, r.minZ, r.maxZ, westGap, WALL_H, g.wall);
      this._wallRun('z', r.maxX + t, r.minZ, r.maxZ, eastGap, WALL_H, g.wall);
    }
    for (const c of CORRIDORS) {
      this._wallRun('x', c.minZ - t, c.minX, c.maxX, [], WALL_H, g.wall);
      this._wallRun('x', c.maxZ + t, c.minX, c.maxX, [], FRONT_H, g.wallFront);
    }

    for (const [cx, cz, sx, sz, h, name] of COVER) {
      const tall = h > 2;
      const m = this._box(cx, cz, sx, sz, h, g.cover, { tag: tall ? 'pillar' : 'cover', ownMat: tall });
      m.userData.name = name;
      if (tall) { m.material.transparent = true; this.occluders.push(m); }
    }

    // 門：關閉時是實心方塊（紅色發光），打開時沉入地面
    const doorDefs = { d1: 13, d2: 37, d3: 45 };
    for (const [id, x] of Object.entries(doorDefs)) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x6a3a3a, emissive: 0xff3030, emissiveIntensity: 0.35, roughness: 0.6 });
      const m = this._box(x, 0, WALL_T + 0.1, GAP * 2, WALL_H, mat, { tag: 'door' });
      this.doors[id] = { id, mesh: m, collider: m.userData.collider, open: false, y: 0 };
    }

    // 牆外的廢墟城市灰模（只當背景剪影，不參與碰撞）
    const city = [[-4, -14, 6, 5, 9], [6, -16, 5, 6, 13], [20, -15, 8, 5, 7], [31, -17, 6, 6, 15], [42, -14, 4, 4, 6],
      [52, -18, 7, 5, 11], [64, -17, 6, 6, 17], [74, -15, 5, 5, 8], [-10, -4, 4, 6, 5], [82, 2, 5, 8, 7]];
    for (const [cx, cz, sx, sz, h] of city) {
      const m = this._box(cx, cz, sx, sz, h, g.city, { collide: false });
      m.rotation.y = (cx * 13 % 7) * 0.03;
    }
    // 斷裂的高架橋，暗示魔法科幻都市
    this._box(28, -12.5, 34, 1.4, 0.8, g.city, { collide: false, y: 5.5 });
  }

  setDoor(id, open, instant = false) {
    const d = this.doors[id];
    d.open = open;
    d.collider.active = !open;
    if (instant) { d.y = open ? -WALL_H - 0.1 : 0; d.mesh.position.y = WALL_H / 2 + d.y; }
  }

  update(dt) {
    for (const d of Object.values(this.doors)) {
      const target = d.open ? -WALL_H - 0.1 : 0;
      d.y += (target - d.y) * (1 - Math.exp(-8 * dt));
      d.mesh.position.y = WALL_H / 2 + d.y;
      d.mesh.visible = d.y > -WALL_H;
    }
  }

  /** 是否在可走範圍（房間或通道）內；用來偵測穿牆 */
  walkable(x, z) {
    if (this.roomAt(x, z) >= 0) return true;
    return CORRIDORS.some((c) => x >= c.minX - 0.5 && x <= c.maxX + 0.5 && z >= c.minZ && z <= c.maxZ);
  }

  roomAt(x, z) {
    for (const r of ROOMS) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r.id;
    return -1;
  }

  /** 圓形與 AABB 碰撞推出；回傳是否碰到（tag 列表） */
  resolveCircle(pos, r, hits) {
    for (let iter = 0; iter < 2; iter++) {
      for (const c of this.colliders) {
        if (!c.active) continue;
        const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
        const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
        let dx = pos.x - cx, dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          pos.x += (dx / d) * (r - d); pos.z += (dz / d) * (r - d);
        } else {
          // 圓心在方塊內：沿最短軸推出
          const pushL = pos.x - c.minX + r, pushR = c.maxX - pos.x + r;
          const pushT = pos.z - c.minZ + r, pushB = c.maxZ - pos.z + r;
          const m = Math.min(pushL, pushR, pushT, pushB);
          if (m === pushL) pos.x -= pushL; else if (m === pushR) pos.x += pushR;
          else if (m === pushT) pos.z -= pushT; else pos.z += pushB;
        }
        if (hits) hits.push(c);
      }
    }
  }

  /** 線段是否被高度 ≥ minH 的方塊擋住；回傳 0..1 的命中比例或 -1 */
  segmentHit(ax, az, bx, bz, minH = 0.9) {
    let best = -1;
    const dx = bx - ax, dz = bz - az;
    for (const c of this.colliders) {
      if (!c.active || c.h < minH) continue;
      let t0 = 0, t1 = 1;
      if (Math.abs(dx) < 1e-9) { if (ax < c.minX || ax > c.maxX) continue; }
      else {
        let ta = (c.minX - ax) / dx, tb = (c.maxX - ax) / dx;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) continue;
      }
      if (Math.abs(dz) < 1e-9) { if (az < c.minZ || az > c.maxZ) continue; }
      else {
        let ta = (c.minZ - az) / dz, tb = (c.maxZ - az) / dz;
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) continue;
      }
      if (best < 0 || t0 < best) best = t0;
    }
    return best;
  }

  /** 分段移動再推出，避免高速衝刺穿牆（每段最多 0.2 公尺） */
  moveCircle(pos, dx, dz, r, hits) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    for (let i = 0; i < n; i++) {
      pos.x += dx / n; pos.z += dz / n;
      this.resolveCircle(pos, r, hits);
    }
  }

  pointBlocked(x, z, r = 0) {
    for (const c of this.colliders) {
      if (!c.active) continue;
      if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
    }
    return false;
  }
}
