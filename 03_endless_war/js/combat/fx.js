// 地面預警、命中閃光、鏈電線、傷害數字。敵方預警（預警紅）用 assets/runtime/fx/fx_telegraph_* 貼圖（warm() 載入前或載入失敗時退回程式畫的形狀）；
// AR-051 E 的地面貼花可從戰鬥審稿入口檢查。
import * as THREE from 'three';
import { ElementArt } from './element-art.js';
import { GroundArt } from './ground-art.js';
import { EnemyArt } from './enemy-art.js';
import { COLORS, TELE } from '../core/config.js';
import { teleGeometry, TELE_KIND } from './tele-art.js';

const yawOf = (d) => Math.atan2(d.x, d.z);
const smooth = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
// 預警 v2 在亮青地板偏淡：發動前不透明度爬升 ramp 倍、脈動振幅 amp、頻率 hz（WCAG 閃爍上限每秒 3 次，這裡 1.5）。
export const TELE_PULSE = { hz: 1.5, ramp: 0.45, amp: 0.25 };

function shapeGeometry(s) {
  let g;
  switch (s.shape) {
    case 'circle': g = new THREE.CircleGeometry(s.r, 40); break;
    case 'ring': g = new THREE.RingGeometry(s.rIn, s.rOut, 48); break;
    case 'cone': g = new THREE.CircleGeometry(s.r, 32, -Math.PI / 2 - (s.arc * Math.PI / 180) / 2, s.arc * Math.PI / 180); break;
    default: g = new THREE.PlaneGeometry(s.w, s.len); g.translate(0, -s.len / 2, 0);
  }
  g.rotateX(-Math.PI / 2);
  return g;
}

export class Fx {
  constructor(scene, layer, camera, reviewEnemyArt = false, reviewGroundArt = false, elementReview = false) {
    this.scene = scene; this.layer = layer; this.camera = camera;
    this.items = []; this.tels = []; this.art = null;
    this.elementArt = elementReview ? new ElementArt(scene, () => this.reduce()) : null;
    this.groundArt = reviewGroundArt ? new GroundArt(scene, () => this.reduce()) : null;
    this.enemyArt = reviewEnemyArt ? new EnemyArt(scene, () => this.reduce()) : null;
    // 減少動態：預警不脈動，只保留接近發動時的不透明度爬升。由 game 指定；未指定時看系統偏好與 ?reduce=1。
    this.reduce = () => (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) || (typeof location !== 'undefined' && /[?&]reduce=1\b/.test(location.search));
  }

  /** 戰鬥開始時載入預警貼圖（首屏不載）。檔名帶版本字串，同名換檔後會重抓。 */
  warm() {
    this.elementArt?.warm();
    this.numberArt?.warm();
    this.groundArt?.warm();
    this.enemyArt?.warm();
    if (this.art !== null || typeof Image === 'undefined') return;
    this.art = false;
    const L = new THREE.TextureLoader(), v = globalThis.EW?.VERSION ?? '0', load = (n) => L.loadAsync(`assets/runtime/fx/fx_telegraph_${n}.png?v=${v}`).then((tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; });
    const names = ['circle', 'ring', 'fan', 'line'];
    Promise.all(names.flatMap((n) => [load(n), load(`${n}_mask`)])).then((a) => { this.art = Object.fromEntries(names.map((n, i) => [n, { art: a[i * 2], mask: a[i * 2 + 1] }])); }).catch(() => { this.art = false; });
  }

  /** 預警：origin()/dir() 每幀取得（可跟隨攻擊者）；dur 秒內填滿，之後由呼叫端 remove。 */
  telegraph(shape, origin, dir, dur, color = COLORS.warn) {
    const tx = color === COLORS.warn && this.art ? this.art[TELE_KIND[shape.shape]] : null;
    const g = tx ? teleGeometry(shape) : shapeGeometry(shape);
    const fo = tx ? TELE.fillOpacity : 0.5;
    const base = new THREE.Mesh(g, tx ? new THREE.MeshBasicMaterial({ map: tx.art, transparent: true, opacity: TELE.artOpacity, depthWrite: false, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }));
    const fill = new THREE.Mesh(g, tx ? new THREE.MeshBasicMaterial({ map: tx.mask, color: TELE.tint, transparent: true, opacity: fo, depthWrite: false, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
    const grp = new THREE.Group();
    base.renderOrder = 2; fill.renderOrder = 3;
    fill.position.y = 0.01;
    grp.add(base, fill);
    grp.userData.assetId = `fx_telegraph_${TELE_KIND[shape.shape] ?? shape.shape}`;
    this.scene.add(grp);
    const t = { grp, base, fill, shape, origin, dir, dur, age: 0, dead: false, fo, art: !!tx };
    this.tels.push(t);
    this._place(t);
    return { remove: () => { t.dead = true; } };
  }

  _place(t) {
    const o = t.origin(), d = t.dir();
    t.grp.position.set(o.x, 0.05, o.z);
    t.grp.rotation.y = yawOf(d);
    const p = Math.min(1, t.age / t.dur);
    if (t.shape.shape === 'rect' || t.shape.shape === 'trail') t.fill.scale.set(1, 1, Math.max(0.001, p));
    else t.fill.scale.set(Math.max(0.001, p), 1, Math.max(0.001, p));
    if (t.shape.shape === 'ring') t.fill.scale.set(1, 1, 1);
    // 接近發動（後 45%）不透明度爬升；同段疊一個緩慢正弦脈動（TELE.pulseHz，≤3 次／秒，連續明暗不閃爍）。
    const k = t.art ? smooth((p - 0.55) / 0.45) : 0;
    const pulse = k > 0 && !this.reduce() ? 0.5 - 0.5 * Math.cos(t.age * Math.PI * 2 * TELE_PULSE.hz) : 0;
    const boost = 1 + k * TELE_PULSE.ramp + pulse * k * TELE_PULSE.amp;
    t.fill.material.opacity = Math.min(0.95, (t.shape.shape === 'ring' ? (0.15 + 0.4 * p) * (t.fo / 0.5) : t.fo) * boost);
    if (t.art) t.base.material.opacity = Math.min(1, TELE.artOpacity + k * (1 - TELE.artOpacity));
    t.k = k; t.pulse = pulse;
  }

  ring(x, z, r, color = COLORS.ally, life = 0.35) {
    this._flash(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), x, 0.08, z, r, color, life);
  }
  disc(x, z, r, color = COLORS.ally, life = 0.3) {
    this._flash(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), x, 0.07, z, r, color, life);
  }
  _flash(geo, x, y, z, r, color, life) {
    if (this.items.length > 60) return;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }));
    m.position.set(x, y, z);
    this.scene.add(m);
    this.items.push({ m, age: 0, life, r, kind: 'flash' });
  }
  bolt(a, b, color = 0xc9c7ff, life = 0.18, heroBolt = false) {
    if (heroBolt && this.elementArt?.bolt(a, b, color === 0xffffff, life)) return;
    if (this.items.length > 60) return;
    const pts = [new THREE.Vector3(a.x, 1.0, a.z), new THREE.Vector3((a.x + b.x) / 2 + (Math.random() - 0.5), 1.4, (a.z + b.z) / 2 + (Math.random() - 0.5)), new THREE.Vector3(b.x, 1.0, b.z)];
    const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true }));
    this.scene.add(m);
    this.items.push({ m, age: 0, life, kind: 'line' });
  }

  /** 傷害數字：投影到螢幕座標的 DOM。 */
  number(x, y, z, text, cls = '') {
    if (!this.layer || this.layer.childElementCount > 24) return;
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const el = document.createElement('span');
    el.className = `dmg ${cls}`;
    el.textContent = cls === 'dmg-heal' ? '+' + text : text;
    if (this.numberArt) {
      this.numberArt.paint(el, text, cls, document.documentElement.lang);
      if (this.reduce()) el.classList.add('dmg-still');
    }
    el.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
    this.layer.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  update(dt, activeHero) {
    const gained = this.numberArt?.takeHealing(dt, activeHero);
    if (gained) this.number(activeHero.x, 2.4, activeHero.z, String(gained), 'dmg-heal');
    this.elementArt?.update(dt);
    this.groundArt?.update(dt);
    this.enemyArt?.update(dt);
    for (const t of this.tels) { t.age += dt; this._place(t); if (t.age > t.dur + 0.6) t.dead = true; }
    this.tels = this.tels.filter((t) => {
      if (!t.dead) return true;
      this.scene.remove(t.grp); t.base.geometry.dispose(); t.base.material.dispose(); t.fill.material.dispose();
      return false;
    });
    this.items = this.items.filter((i) => {
      i.age += dt;
      const p = i.age / i.life;
      if (i.kind === 'flash') { i.m.scale.setScalar(i.r * (0.4 + 0.6 * Math.min(1, p))); i.m.material.opacity = 0.8 * (1 - p); }
      else i.m.material.opacity = 1 - p;
      if (p >= 1) { this.scene.remove(i.m); i.m.geometry.dispose(); i.m.material.dispose(); return false; }
      return true;
    });
  }
  clear() {
    if (this.numberArt) {
      this.numberArt.healing = null;
      this.layer?.querySelectorAll('.dmg').forEach(el => el.remove());
    }
    this.elementArt?.clear();
    this.groundArt?.clear();
    this.enemyArt?.clear();
    for (const t of this.tels) t.dead = true;
    for (const i of this.items) i.age = i.life;
    this.update(0);
  }
}
