import { SCREEN } from './screen-light.js';
// AR-051 C. Four 256 px flipbooks in rows of four. Only loaded by the art review.
import * as THREE from 'three';

const SHEETS = { spit: 8, spit_pool: 8, tracer: 16, selfdestruct: 12 };
const ground = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// Flight art faces local +X. The bright head is three quarters across the tile.
const flight = ground.clone().translate(-0.25, 0, 0);
const clips = {
  spit:   { sheet: 'spit', first: 0, count: 8, hz: 16 },
  tracer: { sheet: 'tracer', first: 0, count: 8, hz: 24 },
  muzzle: { sheet: 'tracer', first: 8, count: 8 },
  pool:   { sheet: 'spit_pool', first: 0, count: 8, hz: 12 },
  charge: { sheet: 'selfdestruct', first: 0, count: 4 },
  burst:  { sheet: 'selfdestruct', first: 4, count: 8 },
};

export class EnemyArt {
  constructor(scene, reduce) {
    this.scene = scene;
    this.reduce = reduce;
    this.frames = {};
    this.effects = new Set();
  }

  warm() {
    if (!this.ready) {
      const loader = new THREE.TextureLoader();
      const missing = Object.entries(SHEETS).filter(([name]) => !this.frames[name]);
      this.ready = Promise.allSettled(missing.map(async ([name, count]) => {
        const texture = await loader.loadAsync(`assets/runtime/pic/fx/enemy_${name}.webp?v=${globalThis.EW?.VERSION ?? '0'}`);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        const rows = count / 4;
        this.frames[name] = Array.from({ length: count }, (_, i) => {
          const frame = texture.clone();
          frame.repeat.set(0.25, 1 / rows);
          frame.offset.set(i % 4 / 4, 1 - (Math.floor(i / 4) + 1) / rows);
          return frame;
        });
      })).then(results => {
        if (results.some(result => result.status === 'rejected')) this.ready = null; // Retry missing sheets on the next stage.
      });
    }
    return this.ready;
  }

  mesh(kind, size, dir) {
    const clip = clips[kind], frames = this.frames[clip.sheet];
    if (!frames) return null;
    const material = new THREE.MeshBasicMaterial({ map: frames[clip.first], ...SCREEN, toneMapped: false });
    const m = new THREE.Mesh(kind === 'spit' || kind === 'tracer' ? flight : ground, material);
    m.userData.enemyFx = kind;
    m.scale.setScalar(size);
    if (dir) m.rotation.y = -Math.atan2(dir.z, dir.x);
    m.renderOrder = 1; // Keep active ground warnings visible over the pool.
    return m;
  }

  setFrame(m, age, life) {
    const clip = clips[m.userData.enemyFx];
    let index = clip.hz ? Math.floor(age * clip.hz) % clip.count : Math.min(clip.count - 1, Math.floor(age / life * clip.count));
    if (this.reduce()) index = clip.hz ? 0 : index < clip.count / 2 ? 0 : clip.count - 1;
    m.material.map = this.frames[clip.sheet][clip.first + index];
  }

  play(kind, x, y, z, size, life, dir) {
    if (this.effects.size >= 60) return null;
    const m = this.mesh(kind, size, dir);
    if (!m) return null;
    m.position.set(x, y, z);
    this.scene.add(m);
    const effect = { m, age: 0, life };
    this.effects.add(effect);
    return { remove: () => this.remove(effect) };
  }

  remove(effect) {
    if (!this.effects.delete(effect)) return;
    this.scene.remove(effect.m);
    effect.m.material.dispose();
  }

  update(dt) {
    for (const effect of this.effects) {
      effect.age += dt;
      if (effect.age >= effect.life) { this.remove(effect); continue; }
      this.setFrame(effect.m, effect.age, effect.life);
      if (effect.m.userData.enemyFx === 'pool') effect.m.material.opacity = Math.min(1, (effect.life - effect.age) / 0.3);
    }
  }

  clear() { for (const effect of this.effects) this.remove(effect); }
}
