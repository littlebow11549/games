import { refineProp } from './prop-detail.js';
// Authored 3-1 props. Each host keeps its built-in shape until the GLB is ready, and for good if it fails.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { assetPath } from '../core/assets.js';

export const STORM_MODELS = ['prop_echostele', 'prop_stormguardian', 'prop_stormtrain_head', 'prop_stormtrain_car'];

export function stormModelUrl(id) {
  if (!STORM_MODELS.includes(id)) return null;
  const url = new URL('../../' + assetPath(id), import.meta.url);
  url.search = new URL(import.meta.url).search;
  return url.href;
}

export function stormModels(load = url => new GLTFLoader().loadAsync(url)) {
  const ready = new Map(), waiting = new Map(), owned = [];
  let closed = false;
  const free = scene => scene.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) o.material[k]?.dispose();
    o.material.dispose();
  });
  const fit = (host, id) => { host.clear(); host.add(ready.get(id).clone()); host.userData.model = id; };
  for (const id of STORM_MODELS) {
    waiting.set(id, []);
    Promise.resolve().then(() => load(stormModelUrl(id))).then(({ scene }) => {
      if (closed) return free(scene);
      // No environment map in the maze: hold metal back and lift the baked colour to the night key.
      scene.traverse(o => { if (o.isMesh) { o.material.metalness = .3; o.material.color.setScalar(1.45); o.material.emissiveIntensity = 1.25; o.castShadow = o.receiveShadow = false; } });
      scene.traverse(o=>refineProp(o,id));
      owned.push(scene); ready.set(id, scene);
      for (const host of waiting.get(id)) fit(host, id);
      waiting.delete(id);
    }).catch(() => { waiting.delete(id); });
  }
  return {
    /** Wrap a built-in shape in a host whose content is swapped once the model arrives. */
    host(id, builtIn) {
      const host = new THREE.Group(); host.name = id; host.add(builtIn);
      if (ready.has(id)) fit(host, id); else waiting.get(id)?.push(host);
      return host;
    },
    dispose() { closed = true; waiting.clear(); owned.forEach(free); ready.clear(); },
  };
}
