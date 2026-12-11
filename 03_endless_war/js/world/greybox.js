// 灰盒地圖的 THREE 物件：地坪與牆各用一個 InstancedMesh（2 個 draw call），鎖門與單向門另計。
import * as THREE from 'three';
import { COLORS, WORLD } from '../core/config.js';

const tmp = new THREE.Object3D();

export function buildGreybox(map) {
  const group = new THREE.Group();
  group.name = 'greybox';

  const floors = [
    ...map.rooms.map((r) => ({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, color: COLORS.floor[r.type] ?? 0x555b63, y: 0 })),
    ...map.links.flatMap((l) => l.segs.map((s) => ({ ...s, color: COLORS.corridor, y: -0.02 }))),
  ];
  const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshStandardMaterial({ roughness: 0.95 }), floors.length);
  floors.forEach((f, i) => {
    tmp.position.set((f.x0 + f.x1) / 2, -0.15 + f.y, (f.z0 + f.z1) / 2);
    tmp.scale.set(f.x1 - f.x0, 1, f.z1 - f.z0);
    tmp.rotation.set(0, 0, 0);
    tmp.updateMatrix();
    fm.setMatrixAt(i, tmp.matrix);
    fm.setColorAt(i, new THREE.Color(f.color));
  });
  fm.receiveShadow = true;
  fm.userData.assetId = 'floor_greybox';
  group.add(fm);

  const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: COLORS.wall, roughness: 0.9 }), Math.max(1, map.walls.length));
  map.walls.forEach((w, i) => {
    tmp.position.set((w.x0 + w.x1) / 2, WORLD.wallH / 2, (w.z0 + w.z1) / 2);
    tmp.scale.set(w.x1 - w.x0, WORLD.wallH, w.z1 - w.z0);
    tmp.updateMatrix();
    wm.setMatrixAt(i, tmp.matrix);
  });
  wm.castShadow = true;
  wm.userData.assetId = 'wall_greybox';
  group.add(wm);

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
