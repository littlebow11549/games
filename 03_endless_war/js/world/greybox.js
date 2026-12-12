// Keep only interactive gates. Floors and walls come from the stage GLB.
// Walkability and collision are still computed from dungeon data.
import * as THREE from 'three';
import { COLORS } from '../core/config.js';

export function buildGates(map) {
  const group = new THREE.Group();
  group.name = 'stage-gates';

  // 鎖門：青銅色柵欄（紅色只留給預警）
  const locks = new Map();
  const gates = [];
  for (const l of map.links) {
    if (l.lock) {
      const r = l.lock.rect;
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.x1 - r.x0, 1.8, r.z1 - r.z0), new THREE.MeshStandardMaterial({ color: COLORS.bronze, roughness: 0.6, emissive: 0x3a2a10 }));
      m.position.set((r.x0 + r.x1) / 2, 0.9, (r.z0 + r.z1) / 2);
      m.userData.assetId = 'key_item';
      group.add(m);
      locks.set(l.i, m);
    }
    if (l.gate) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 4), new THREE.MeshStandardMaterial({ color: 0xcfd6dd }));
      m.position.set(l.gate.at.x, 0.4, l.gate.at.z);
      group.add(m);
      gates.push(m);
    }
  }

  const dispose = () => group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  return { group, locks, gates, dispose };
}
