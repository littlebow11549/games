// AR-041 的真實技能審稿。圖集逐列編排；每一張圖只有一個 GPU 來源。
import * as THREE from 'three';

const sheets = {
  flame: { frames: 16, fps: 16, width: 1.9 },
  fire_feather: { frames: 16, fps: 16, width: 2.5 },
  foxfire: { frames: 8, fps: 12, width: 1.6 },
  halo: { frames: 8, fps: 12, width: 2.3 },
  beast_core: { frames: 8, fps: 8, width: 1.65 },
  awakening: { frames: 8, fps: 9, width: 3.6 },
  dodge_echo: { frames: 4, fps: 16, width: 1.65 },
  lightning_blue: { frames: 4 },
  lightning_violet: { frames: 4 },
};
const skills = {
  weiyan_flamedash: 'flame', weiyan_featherkick: 'fire_feather',
  baizhi_healzone: 'halo', baizhi_foxorbs: 'foxfire',
};
export class ElementArt {
  constructor(scene, reduced) {
    this.scene = scene;
    this.reduced = reduced;
    this.cells = new Map();
    this.active = [];
    this.variant = 0;
  }

  warm() {
    if (this.loading) return;
    const loader = new THREE.TextureLoader();
    this.loading = Promise.all(Object.entries(sheets).map(async ([key, spec]) => {
      const href = new URL('../../assets/runtime/fx/elements/' + key + '.webp', import.meta.url);
      href.search = new URL(import.meta.url).search;
      try {
        const base = await loader.loadAsync(href.href);
        base.colorSpace = THREE.SRGBColorSpace;
        base.generateMipmaps = false;
        base.minFilter = THREE.LinearFilter;
        const columns = spec.frames === 4 ? 2 : 4;
        this.cells.set(key, Array.from({ length: spec.frames }, (_, i) => {
          const cell = i ? base.clone() : base;
          cell.repeat.set(1 / columns, 1 / columns);
          cell.offset.set(i % columns / columns, 1 - (1 + Math.floor(i / columns)) / columns);
          return cell;
        }));
      } catch { /* Combat already supplies the underlying hit and cast feedback. */ }
    }));
  }

  cast(skill, hero) {
    this.show(skills[skill], hero, hero.face);
  }

  show(key, position, direction) {
    const frames = this.cells.get(key);
    if (!frames || this.active.length >= 12) return;
    const spec = sheets[key];
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: frames[0], transparent: true, depthWrite: false, toneMapped: false,
    }));
    sprite.name = 'ar041-' + key;
    sprite.position.set(position.x + .28 * (direction?.x ?? 0), 1.4, position.z + .28 * (direction?.z ?? 0));
    sprite.scale.setScalar(spec.width);
    if (key === 'dodge_echo' && direction?.x < 0) sprite.scale.x *= -1;
    this.scene.add(sprite);
    this.active.push({ node: sprite, frames, age: 0, life: spec.frames / spec.fps, fps: spec.fps });
  }

  bolt(a, b, ultimate, life) {
    const frames = this.cells.get(ultimate ? 'lightning_violet' : 'lightning_blue');
    if (!frames || this.active.length >= 12) return false;
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length < .05) return false;
    const material = new THREE.MeshBasicMaterial({ map: frames[this.variant++ % 4],
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const node = new THREE.Mesh(new THREE.PlaneGeometry(length / .95, Math.min(2.5, length * .65)), material);
    node.name = ultimate ? 'ar041-lightning_violet' : 'ar041-lightning_blue';
    node.rotation.order = 'YXZ';
    node.rotation.set(-Math.PI / 2, -Math.atan2(dz, dx), 0);
    node.position.set((a.x + b.x) / 2, 1, (a.z + b.z) / 2);
    this.scene.add(node);
    this.active.push({ node, age: 0, life });
    return true;
  }

  update(dt) {
    this.active = this.active.filter(entry => {
      entry.age += dt;
      const { node, frames, age, life } = entry;
      if (age >= life) {
        this.scene.remove(node);
        if (node.isMesh) node.geometry.dispose();
        node.material.dispose();
        return false;
      }
      if (frames) node.material.map = this.reduced() ? frames[Math.floor(frames.length / 2)]
        : frames[Math.floor(age * entry.fps) % frames.length];
      node.material.opacity = .85 * Math.min(1, (life - age) / (life * .35));
      return true;
    });
  }

  clear() { this.update(Infinity); }
}
