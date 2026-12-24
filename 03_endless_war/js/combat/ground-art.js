import { SCREEN } from './screen-light.js';
// AR-051 E. These ground marks sit below hostile telegraphs and above the floor.
import * as THREE from 'three';

const DECALS = {
  heal:   { file: 'ally_healzone', tint: 0xb2ffec },
  quake:  { file: 'ally_quake', tint: 0xffc55f },
  summon: { file: 'ally_summon', tint: 0xffe59a },
  spawn:  { file: 'foe_spawn', tint: 0xff8454 },
};

export class GroundArt {
  constructor(scene, reduce, screenSkills=false) {
    this.screenSkills=screenSkills;
    this.scene = scene;
    this.reduce = reduce;
    this.textures = new Map();
    this.active = new Set();
    this.plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  }

  warm() {
    if (this.loading) return this.loading;
    const loader = new THREE.TextureLoader();
    this.loading = Promise.allSettled(Object.entries(DECALS).map(async ([kind, {file}]) => {
      if (this.textures.has(kind)) return;
      const pair = await Promise.allSettled(['', '_mask'].map(suffix =>
        loader.loadAsync(`assets/runtime/pic/fx/ground_${file}${suffix}.webp?v=${globalThis.EW?.VERSION ?? '0'}`)));
      if (pair.some(result => result.status === 'rejected')) {
        for (const result of pair) if (result.status === 'fulfilled') result.value.dispose();
        return;
      }
      const [paint, mask] = pair.map(result => result.value);
      paint.colorSpace = THREE.SRGBColorSpace;
      this.textures.set(kind, {paint, mask});
    })).finally(() => { this.loading = null; });
    return this.loading;
  }

  show(kind, center, radius, life, opts = {}) {
    const tx = this.textures.get(kind);
    if (!tx || this.active.size >= 64) return null;
    const luminous = this.screenSkills && kind!=='spawn';
    const layer = (map, color, opacity, order) => {
      const mat = new THREE.MeshBasicMaterial({map, color, opacity, ...(order===1 || luminous ? SCREEN : {transparent:true, depthWrite:false}), toneMapped:false});
      const mesh = new THREE.Mesh(this.plane, mat);
      mesh.renderOrder = order;
      return mesh;
    };
    const paint = layer(tx.paint, 0xffffff, 1, 0);
    const light = layer(tx.mask, DECALS[kind].tint, 0.12, 1);
    light.position.y = 0.002;
    const group = new THREE.Group();
    group.add(paint, light);
    group.userData.groundFx = kind;
    group.position.set(center.x, 0.035, center.z);
    // The authored footprint spans 920 of the 1024 source pixels.
    const span = 2 * radius * 1024 / 920;
    group.scale.set(span, 1, span);
    this.scene.add(group);
    const effect = {kind, group, paint, light, life, age:0, fade:opts.fade ?? 0};
    this.active.add(effect);
    return { remove: () => this.remove(effect) };
  }

  update(dt) {
    for (const effect of this.active) {
      effect.age += dt;
      if (effect.age >= effect.life) { this.remove(effect); continue; }
      const p = effect.age / effect.life;
      const fade = effect.fade > 0 ? Math.min(1, (effect.life-effect.age)/effect.fade)
        : effect.kind === 'quake' ? Math.min(1, (1-p)*3) : 1;
      effect.paint.material.opacity = fade;
      effect.light.material.opacity = fade * (this.reduce() ? 0.12 : 0.08 + 0.18*p);
    }
  }

  remove(effect) {
    if (!this.active.delete(effect)) return;
    this.scene.remove(effect.group);
    effect.paint.material.dispose();
    effect.light.material.dispose();
  }
  clear() { for (const effect of this.active) this.remove(effect); }
}
