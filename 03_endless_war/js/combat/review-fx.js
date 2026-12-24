import * as THREE from 'three';
import { SCREEN } from './screen-light.js';

const url = new URL('../../assets/runtime/pic/fx/review/manifest.json', import.meta.url);
const STYLE = {
  weiyan_wings: { size: 4.25, alpha: .9, behind: .52, y: 1.12 },
  weiyan_hit: { size: 1.7, alpha: .82, y: .92 },
  shenting_spear: { size: 2.45, alpha: .92, directed: true, y: .92 },
  hailan_landing: { size: 3.2, alpha: .8, y: .52 },
  hailan_arc: { size: 2.1, alpha: .85, directed: true, y: .82 },
  baizhi_zone: { size: 2.6, alpha: .61, ground: true, y: .07 },
  target_lock: { size: 1.52, alpha: .77, ui: true, y: .88 },
  loot_pickup: { size: 2, alpha: .82, ground: true, y: .13 },
};
const PREPARE = {
  weiyan: ['weiyan_hit', 'weiyan_wings'],
  shenting: ['shenting_spear'],
  hailan: ['hailan_landing', 'hailan_arc'],
  baizhi: ['baizhi_zone'],
};
const MAX_ACTIVE = 10, MAX_LATE = .26;
const warm = new Map();
let manifest;
function readManifest() {
  if (!manifest) manifest = fetch(url, {cache: 'no-cache'}).then(r => {
    if (!r.ok) return {};
    return r.json();
  }).then(m => m.effects ?? m, () => ({}));
  return manifest;
}
function load(key) {
  if (!warm.has(key)) {
    warm.set(key, readManifest().then(async m => {
      const cfg = m[key];
      if (!cfg || typeof cfg.file !== 'string' || !/^[a-zA-Z0-9_.-]+[.]webp$/.test(cfg.file)) return null;
      const { cols, rows, width, height } = cfg;
      const count = Number(cfg.frames ?? cfg.durations?.length);
      if (![cols, rows, width, height, count].every(x => Number.isInteger(x) && x > 0) || count > cols * rows || count > 180) return null;
      const end = []; let total = 0;
      for (let i = 0; i < count; i++) {
        const delay = Number(cfg.durations?.[i] ?? 1000 / (cfg.fps || 24));
        total += Number.isFinite(delay) && delay > 0 ? delay : 42;
        end.push(total / 1000);
      }
      const tex = await new THREE.TextureLoader().loadAsync(new URL(cfg.file, url).href);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      if (tex.image.width < width * cols || tex.image.height < height * rows) {
        tex.dispose(); return null;
      }
      return {tex, cols, width, height, staticFrame: Math.min(count-1, Math.max(0, Math.trunc(cfg.staticFrame ?? count * .45))), end, life: total / 1000};
    }).catch(() => null));
  }
  return warm.get(key);
}
function setFrame(e, idx) {
  if (e.frame === idx) return;
  e.frame = idx;
  const {width, height, cols, tex} = e.sheet;
  const x = (idx % cols) * width, y = Math.floor(idx / cols) * height;
  const a = (x+.5) / tex.image.width, b = (x+width-.5) / tex.image.width;
  const c = 1-(y+.5) / tex.image.height, d = 1-(y+height-.5) / tex.image.height;
  const uv = e.mesh.geometry.attributes.uv;
  uv.setXY(0,a,c); uv.setXY(1,b,c); uv.setXY(2,a,d); uv.setXY(3,b,d); uv.needsUpdate = true;
}

export class ReviewFx {
  constructor(game) {
    this.g = game; this.items = []; this.pending = new Set(); this.previewTime = 0;
    this.prepDelay = 0; this.prepQueue = []; this.prepared = new Set();
    this.relative = new THREE.Vector3();
    this.heading = new THREE.Vector3();
    this.camInverse = new THREE.Quaternion();
  }

  update(dt, hero) {
    const g = this.g;
    this.previewTime += dt;
    if (g.stage && !g.kaijuOn && hero?.id && !this.prepared.has(hero.id)) {
      this.prepared.add(hero.id);
      this.prepQueue.push(...(PREPARE[hero.id] ?? []),'target_lock','loot_pickup');
    }
    this.prepDelay -= dt;
    while (this.prepDelay <= 0 && this.prepQueue.length) {
      const key = this.prepQueue.shift();
      if (warm.has(key)) continue;
      void load(key); this.prepDelay = .55;
    }
    for (let i = this.items.length-1; i >= 0; i--) {
      const e = this.items[i], s = e.style;
      const age = this.previewTime - e.at;
      if (g.stage !== e.stage || g.kaijuOn || e.hero && !e.hero.alive || s.ui && g.party.targetLock.target !== e.target || age >= (g.reduceMotion ? .24 : e.sheet.life)) {
        this.remove(i); continue;
      }
      const m = e.mesh;
      if (!s.ground) {
        m.quaternion.copy(g.camera.quaternion);
        if (s.directed && e.dir) {
          this.camInverse.copy(g.camera.quaternion).invert();
          this.heading.set(e.dir.x, 0, e.dir.z).applyQuaternion(this.camInverse);
          // Only mirror the atlas horizontally: preserve the artwork's upright axis.
          m.scale.x = Math.abs(m.scale.x) * (this.heading.x < 0 ? -1 : 1);
        }
      }
      if (e.hero && s.behind) {
        this.relative.set(e.hero.x-g.camera.position.x,0,e.hero.z-g.camera.position.z).normalize().multiplyScalar(s.behind);
        m.position.set(e.hero.x+this.relative.x, s.y, e.hero.z+this.relative.z);
      } else if (s.ui && e.target) {
        m.position.set(e.target.x, (e.target.def?.height ?? 1.4) * .59, e.target.z);
        const {sx,sy} = g.party.targetLock.project(e.target);
        m.visible = sx >= .035 && sx <= .965 && sy >= .06 && sy <= .97;
      }
      m.material.opacity = s.alpha * (g.reduceMotion ? .65 * (1-age/.24) : 1);
      setFrame(e, g.reduceMotion ? e.sheet.staticFrame : Math.max(0, e.sheet.end.findIndex(t => age < t)));
    }
  }

  play(key, point, opts = {}) {
    const g = this.g, stage = g.stage, style = STYLE[key];
    if (!style || !stage || g.kaijuOn || g.previewOnly2d || !Number.isFinite(point?.x) || !Number.isFinite(point.z)) return;
    if (style.ui) this.cancel(key);
    if (this.pending.size + this.items.length >= MAX_ACTIVE) return;
    const snapshot = {x:point.x, z:point.z, at:this.previewTime, stage, key, style,
      hero:opts.hero, target:opts.target, dir:opts.dir && {...opts.dir}, size:opts.size};
    this.pending.add(snapshot);
    void load(key).then(sheet => {
      if (!this.pending.delete(snapshot) || !sheet || g.stage !== stage || g.kaijuOn || this.previewTime - snapshot.at > MAX_LATE) return;
      if (snapshot.target && g.party.targetLock.target !== snapshot.target) return;
      const geom = new THREE.PlaneGeometry(1,1);
      if (style.ground) geom.rotateX(-Math.PI/2);
      const mat = new THREE.MeshBasicMaterial({map:sheet.tex, ...SCREEN, opacity:style.alpha, depthTest:!style.ui, toneMapped:false, fog:false});
      const mesh = new THREE.Mesh(geom, mat);
      const size = snapshot.size ?? style.size;
      mesh.scale.set(size, style.ground ? 1 : size * sheet.height / sheet.width, style.ground ? size * sheet.height / sheet.width : 1);
      mesh.position.set(snapshot.x, style.y, snapshot.z);
      mesh.renderOrder = style.ui ? 60 : style.behind ? 0 : 10;
      mesh.name = 'ReviewFx:'+key;
      if (!style.ground) mesh.quaternion.copy(g.camera.quaternion);
      if (style.behind && snapshot.hero) {
        this.relative.set(snapshot.x-g.camera.position.x,0,snapshot.z-g.camera.position.z).normalize().multiplyScalar(style.behind);
        mesh.position.add(this.relative);
      }
      const e = {...snapshot, sheet, mesh, frame:-1};
      setFrame(e,g.reduceMotion ? sheet.staticFrame : 0);
      g.scene.add(mesh); this.items.push(e);
    });
  }

  remove(i) {
    const [{mesh}] = this.items.splice(i,1);
    mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose();
  }
  cancel(key) {
    for (const e of this.pending) if (e.key === key) this.pending.delete(e);
    for (let i = this.items.length-1; i >= 0; i--) if (this.items[i].key === key) this.remove(i);
  }
  clear() {
    this.pending.clear();
    while (this.items.length) this.remove(this.items.length-1);
  }
}

