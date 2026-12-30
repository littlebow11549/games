import { useBattleFoe } from './rig-policy.js';
import { refineProp, prepareReflection } from './prop-detail.js';
// AR-061: render-only replacement. Stage owns proximity, rewards and save data.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { auditOn } from './scene-audit.js';
import { assetPath } from '../core/assets.js';

const HEIGHT = { loot: .96, supply: 1.02, shard: .94 };
const loader = new GLTFLoader(), cache = new Map();

export function pickupModelUrl(kind) {
  if (!Object.hasOwn(HEIGHT, kind)) return null;
  const url = new URL('../../' + assetPath('pickup_' + kind), import.meta.url);
  url.search = new URL(import.meta.url).search;
  return url.href;
}
// Retain the baked paint even on the shadow side. Reuse its fine pattern
// for height so every new drop shares one cached texture and material.
export function pickupFinish(map, kind, detailed = auditOn()) {
  if (!detailed) return new THREE.MeshBasicMaterial({ map, toneMapped:false });
  const [metalness,roughness,bumpScale] = {
    loot:[.27,.48,.013], supply:[.15,.56,.009], shard:[.11,.28,.006]
  }[kind];
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({
    map, metalness, roughness, bumpMap:map, bumpScale, color:0xb9b9b9,
    emissiveMap:map, emissive:0xffffff, emissiveIntensity:.58, toneMapped:false
  });
}
export function preparePickups() {
  if (auditOn() || useBattleFoe()) return Promise.all(Object.keys(HEIGHT).map(prototypeFor));
}
async function loadPrototype(kind) {
  const [{ scene:model },reflection] = await Promise.all([loader.loadAsync(pickupModelUrl(kind)),
    kind==='shard' ? prepareReflection() : null]);
  let count = 0;
  model.traverse(obj => {
    if (!obj.isMesh) return;
    const map = obj.material?.map;
    if (!map) throw new Error('Pickup missing base color');
    obj.material = pickupFinish(map,kind,auditOn() || useBattleFoe());
    refineProp(obj,kind,reflection);
    count++;
  });
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const height = box.getSize(new THREE.Vector3()).y;
  if (count !== 1 || !Number.isFinite(height) || height < .0001) throw new Error('Invalid pickup bounds');
  const ratio = HEIGHT[kind] / height;
  model.scale.setScalar(ratio);
  model.position.copy(center.multiplyScalar(-ratio));
  model.name = 'AR061-' + kind;
  return model;
}
function prototypeFor(kind) {
  // Failure is cached for this page: leave the original marker visible rather than spam retries.
  if (!cache.has(kind)) cache.set(kind, loadPrototype(kind).catch(() => null));
  return cache.get(kind);
}
export async function mountPickupArt(pickup, load = prototypeFor) {
  const marker = pickup.m;
  if (!Object.hasOwn(HEIGHT, pickup.kind)) return false;
  marker.userData.pickupArt = 'loading';
  let prototype;
  try { prototype = await load(pickup.kind); } catch { prototype = null; }
  if (pickup.got || !marker.parent) return false;
  if (!prototype) { marker.userData.pickupArt = 'fallback'; return false; }
  marker.add(prototype.clone(true));
  marker.material.visible = false;
  marker.userData.pickupArt = 'ready';
  return true;
}
export function unmountPickupArt(marker) {
  const replacement = marker.children.find(x => x.name.startsWith('AR061-'));
  if (replacement) marker.remove(replacement);
}
