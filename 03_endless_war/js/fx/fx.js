// 灰模用回饋：地面預警、命中粒子、擴散環、傷害數字、畫面閃白、震動。
import * as THREE from 'three';

const _v = new THREE.Vector3();

export class FX {
  constructor(scene, camera, layer, flashEl) {
    this.scene = scene;
    this.camera = camera;
    this.layer = layer;
    this.flashEl = flashEl;
    this.trauma = 0;
    this.items = [];          // 有壽命的 3D 物件（環、閃電、殘影）
    this.telegraphs = new Set();
    this.reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.particleMats = new Map();
    this.particles = [];
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(this.particleGeo, this._pmat(0xffffff));
      m.visible = false;
      scene.add(m);
      this.particles.push({ mesh: m, life: 0, max: 1, vx: 0, vy: 0, vz: 0 });
    }
    this.nums = [];
    for (let i = 0; i < 40; i++) {
      const el = document.createElement('div');
      el.className = 'dmg';
      layer.appendChild(el);
      this.nums.push({ el, life: 0, x: 0, y: 0, z: 0 });
    }
  }

  _pmat(color) {
    if (!this.particleMats.has(color)) this.particleMats.set(color, new THREE.MeshBasicMaterial({ color }));
    return this.particleMats.get(color);
  }

  shake(amount) { this.trauma = Math.min(1, this.trauma + amount * (this.reduced ? 0.3 : 1)); }

  flash(color = '#fff', strength = 0.5) {
    if (this.reduced) strength *= 0.4;
    this.flashEl.style.background = color;
    this.flashEl.style.transition = 'none';
    this.flashEl.style.opacity = String(strength);
    requestAnimationFrame(() => {
      this.flashEl.style.transition = 'opacity 0.35s ease-out';
      this.flashEl.style.opacity = '0';
    });
  }

  burst(x, y, z, color, n = 8, speed = 5) {
    let made = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = 2 + Math.random() * 4;
      p.life = p.max = 0.35 + Math.random() * 0.3;
      p.mesh.material = this._pmat(color);
      p.mesh.position.set(x, y, z);
      p.mesh.visible = true;
      if (++made >= n) break;
    }
  }

  number(x, y, z, text, cls = '') {
    const n = this.nums.find((q) => q.life <= 0) || this.nums[0];
    n.life = 0.75; n.x = x; n.y = y; n.z = z;
    n.el.textContent = text;
    n.el.className = 'dmg show ' + cls;
  }

  /** 平面擴散環：radius 由 r0 長到 r1 */
  ring(x, z, r0, r1, color, life = 0.35, opacity = 0.8) {
    const geo = new THREE.RingGeometry(0.85, 1, 48);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.06, z);
    this.scene.add(m);
    this.items.push({ mesh: m, life, max: life, update: (k) => { const r = r0 + (r1 - r0) * (1 - k); m.scale.set(r, r, 1); mat.opacity = opacity * k; } });
  }

  /** 揮擊弧（近戰攻擊的可見範圍） */
  arc(x, z, angle, radius, arcDeg, color, life = 0.14) {
    const arc = THREE.MathUtils.degToRad(arcDeg);
    const geo = new THREE.RingGeometry(radius * 0.45, radius, 24, 1, -arc / 2, arc);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = angle;
    m.position.set(x, 0.5, z);
    this.scene.add(m);
    this.items.push({ mesh: m, life, max: life, update: (k) => { mat.opacity = 0.75 * k; } });
  }

  /** 直線光束（雷槍、射手瞄準線、連鎖閃電） */
  beam(ax, ay, az, bx, by, bz, color, width = 0.12, life = 0.15) {
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    const geo = new THREE.BoxGeometry(width, width, len);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    m.lookAt(bx, by, bz);
    this.scene.add(m);
    this.items.push({ mesh: m, life, max: life, update: (k) => { mat.opacity = 0.95 * k; } });
    return m;
  }

  /** 暫時存在的任意物件（殘影等），會跟著淡出 */
  temp(mesh, life, onUpdate) {
    this.scene.add(mesh);
    this.items.push({ mesh, life, max: life, update: onUpdate || (() => {}) });
  }

  /**
   * 地面預警：shape = circle | cone | rect。fill 從 0 長到 1 代表倒數。
   * 回傳物件需由呼叫端在結束時 remove()。
   */
  telegraph(shape, opts) {
    const color = opts.color ?? 0xff3344;
    const group = new THREE.Group();
    const fillMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    const edgeMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    let fill, edge;
    if (shape === 'circle') {
      edge = new THREE.Mesh(new THREE.RingGeometry(opts.radius - 0.12, opts.radius, 56), edgeMat);
      fill = new THREE.Mesh(new THREE.CircleGeometry(opts.radius, 56), fillMat);
    } else if (shape === 'cone') {
      const a = THREE.MathUtils.degToRad(opts.arc);
      edge = new THREE.Mesh(new THREE.RingGeometry(opts.radius - 0.14, opts.radius, 40, 1, -a / 2, a), edgeMat);
      fill = new THREE.Mesh(new THREE.CircleGeometry(opts.radius, 40, -a / 2, a), fillMat);
    } else {
      // rect：從原點沿 +x 延伸 length，寬 width
      const outline = new THREE.Shape();
      const w = opts.width / 2, L = opts.length, e = 0.12;
      outline.moveTo(0, -w); outline.lineTo(L, -w); outline.lineTo(L, w); outline.lineTo(0, w); outline.lineTo(0, -w);
      const hole = new THREE.Path();
      hole.moveTo(e, -w + e); hole.lineTo(e, w - e); hole.lineTo(L - e, w - e); hole.lineTo(L - e, -w + e); hole.lineTo(e, -w + e);
      outline.holes.push(hole);
      edge = new THREE.Mesh(new THREE.ShapeGeometry(outline), edgeMat);
      const fg = new THREE.PlaneGeometry(1, opts.width);
      fg.translate(0.5, 0, 0);
      fill = new THREE.Mesh(fg, fillMat);
      fill.userData.rectLen = L;
    }
    group.add(edge, fill);
    group.rotation.x = -Math.PI / 2;
    group.position.set(opts.x, 0.04 + (opts.lift || 0), opts.z);
    if (opts.angle !== undefined) group.rotation.z = opts.angle;
    this.scene.add(group);
    const tg = {
      group, shape,
      set: (k) => {
        k = Math.max(0, Math.min(1, k));
        if (shape === 'rect') fill.scale.set(Math.max(0.001, k * fill.userData.rectLen), 1, 1);
        else fill.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1);
        fillMat.opacity = 0.18 + 0.3 * k;
        edgeMat.opacity = 0.6 + 0.4 * Math.abs(Math.sin(k * 12));
      },
      move: (x, z, angle) => { group.position.x = x; group.position.z = z; if (angle !== undefined) group.rotation.z = angle; },
      remove: () => {
        this.scene.remove(group);
        group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
        fillMat.dispose(); edgeMat.dispose();
        this.telegraphs.delete(tg);
      },
    };
    tg.set(0);
    this.telegraphs.add(tg);
    return tg;
  }

  clear() {
    for (const tg of [...this.telegraphs]) tg.remove();
    for (const it of this.items) this._dispose(it.mesh);
    this.items.length = 0;
    for (const p of this.particles) { p.life = 0; p.mesh.visible = false; }
    for (const n of this.nums) { n.life = 0; n.el.className = 'dmg'; }
  }

  _dispose(mesh) {
    this.scene.remove(mesh);
    mesh.traverse((o) => { if (o.geometry && o.geometry !== this.particleGeo) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
  }

  /** dt 用真實時間：命中停頓時回饋仍要繼續動 */
  update(dt, w, h) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(0.07, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
      const s = Math.max(0.05, p.life / p.max);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) p.mesh.visible = false;
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      it.update(Math.max(0, it.life / it.max));
      if (it.life <= 0) { this._dispose(it.mesh); this.items.splice(i, 1); }
    }
    for (const n of this.nums) {
      if (n.life <= 0) continue;
      n.life -= dt;
      n.y += dt * 1.6;
      _v.set(n.x, n.y, n.z).project(this.camera);
      const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
      n.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
      n.el.style.opacity = String(Math.min(1, n.life * 3));
      if (n.life <= 0) n.el.className = 'dmg';
    }
    this.trauma = Math.max(0, this.trauma - 1.5 * dt);
  }
}
