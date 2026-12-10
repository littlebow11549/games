// 佔位模型（灰模形體）：隊員、小怪、巨獸。行為程式只透過這三個函式取得模型，
// ⑥ 接入 Tripo GLB 時替換這裡即可（回傳同樣的 { g, body?, mats } 形狀；mats 用來做受擊閃白）。
import * as THREE from 'three';

function std(color, extra = {}, roughness = 0.6) { return new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }

const GREY = { grunt: 0x6b6f76, shooter: 0x8a8f96, core: 0x7a7d84, dummy: 0x9c9fa5 };

/** 每位隊員用不同的形體＋顏色區分：衛焰＝膠囊＋雙拳、沈霆＝高瘦膠囊＋長槍、白芷＝矮膠囊＋尾巴＋狐火 */
export function buildHeroMesh(def) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const mats = [];
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); mats.push(mat); return m; };
  const r = def.radius * 0.85;
  const len = def.height - r * 2;
  add(new THREE.CapsuleGeometry(r, len, 6, 14), std(def.color), 0, def.height / 2, 0);
  // 朝向標記（臉）：前方的白色小方塊
  add(new THREE.BoxGeometry(0.16, 0.12, 0.34), std(0xf4f4f4), r * 0.9, def.height - 0.35, 0);
  if (def.id === 'weiyan') {
    add(new THREE.SphereGeometry(0.2, 12, 10), std(0xffa040, { emissive: 0xff5010, emissiveIntensity: 0.6 }), 0.32, 0.95, 0.38);
    add(new THREE.SphereGeometry(0.2, 12, 10), std(0xffa040, { emissive: 0xff5010, emissiveIntensity: 0.6 }), 0.32, 0.95, -0.38);
  } else if (def.id === 'shenting') {
    const lance = add(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), std(0xd8dcff, { emissive: 0x5a50ff, emissiveIntensity: 0.7 }), 0.25, 1.05, 0.42);
    lance.rotation.z = -Math.PI / 2 + 0.35;
    add(new THREE.ConeGeometry(0.11, 0.35, 8), std(0xffffff, { emissive: 0x8080ff, emissiveIntensity: 1 }), 1.25, 1.42, 0.42).rotation.z = -Math.PI / 2 + 0.35;
  } else {
    for (let i = 0; i < 3; i++) {
      const tail = add(new THREE.ConeGeometry(0.14, 0.9, 8), std(0xf6f2ea), -0.45, 0.65 + i * 0.05, (i - 1) * 0.28);
      tail.rotation.z = Math.PI / 2 + 0.5;
      tail.rotation.x = (i - 1) * 0.35;
    }
    for (let i = 0; i < 2; i++) {
      const orb = add(new THREE.SphereGeometry(0.13, 10, 8), std(0x9ff5ff, { emissive: 0x40e0ff, emissiveIntensity: 1.2 }), 0, 1.45, 0, g);
      orb.name = 'orb' + i;
    }
  }
  // 腳下的角色色環（操控中）
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  g.add(ring);
  for (const m of mats) { m.userData.baseEmissive = m.emissive.getHex(); m.userData.baseIntensity = m.emissiveIntensity; }
  return { g, body, mats };
}

/** 小怪、目標核心、訓練假人 */
export function buildEnemyMesh(type) {
  const stdE = (c, e = {}) => std(c, e, 0.8);
  const g = new THREE.Group();
  const mats = [];
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); mats.push(mat); return m; };
  if (type === 'grunt') {
    add(new THREE.BoxGeometry(0.8, 1.0, 0.8), stdE(GREY.grunt), 0, 0.6, 0);
    add(new THREE.BoxGeometry(0.5, 0.36, 0.5), stdE(0x5b5f66), 0, 1.28, 0);
    add(new THREE.BoxGeometry(0.12, 0.08, 0.34), stdE(0x222222, { emissive: 0xff3030, emissiveIntensity: 1.2 }), 0.26, 1.3, 0);
  } else if (type === 'shooter') {
    add(new THREE.CylinderGeometry(0.34, 0.4, 1.3, 10), stdE(GREY.shooter), 0, 0.65, 0);
    add(new THREE.BoxGeometry(0.7, 0.16, 0.16), stdE(0x55595f), 0.4, 1.0, 0);
    add(new THREE.SphereGeometry(0.1, 8, 6), stdE(0x222222, { emissive: 0xc0ff40, emissiveIntensity: 1.2 }), 0.3, 1.25, 0);
  } else if (type === 'core') {
    add(new THREE.CylinderGeometry(0.9, 1.1, 0.4, 8), stdE(0x5d6067), 0, 0.2, 0);
    const c = add(new THREE.OctahedronGeometry(0.75), stdE(GREY.core, { emissive: 0xb040ff, emissiveIntensity: 0.6 }), 0, 1.5, 0);
    c.name = 'crystal';
  } else {
    add(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 10), stdE(GREY.dummy), 0, 0.7, 0);
    add(new THREE.BoxGeometry(1.0, 0.14, 0.14), stdE(0x7d8086), 0, 1.15, 0);
  }
  for (const m of mats) m.userData.baseEmissive = m.emissive.getHex(), m.userData.baseIntensity = m.emissiveIntensity;
  return { g, mats };
}

/** 大型猿形灰模：身體、頭、長手臂。ally=true 時是喚醒後的召喚體（帶藍光）。 */
export function buildApe(ally = false) {
  const stdA = (c, e = {}) => std(c, e, 0.75);
  const g = new THREE.Group();
  const mats = [];
  const grey = ally ? 0x8e96a8 : 0x7d7f86;
  const eye = ally ? 0x60c0ff : 0xff3030;
  const add = (geo, mat, x, y, z, name) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (name) m.name = name; g.add(m); mats.push(mat); return m; };
  add(new THREE.BoxGeometry(2.0, 2.3, 2.6), stdA(grey, ally ? { emissive: 0x2050ff, emissiveIntensity: 0.25 } : {}), 0, 2.0, 0, 'torso');
  add(new THREE.SphereGeometry(0.85, 16, 12), stdA(grey), 0.7, 3.5, 0, 'head');
  add(new THREE.BoxGeometry(0.3, 0.16, 0.3), stdA(0x222222, { emissive: eye, emissiveIntensity: 1.5 }), 1.45, 3.65, 0.32);
  add(new THREE.BoxGeometry(0.3, 0.16, 0.3), stdA(0x222222, { emissive: eye, emissiveIntensity: 1.5 }), 1.45, 3.65, -0.32);
  const armL = add(new THREE.BoxGeometry(0.6, 2.8, 0.6), stdA(grey), 0.5, 1.6, 1.6, 'armL');
  const armR = add(new THREE.BoxGeometry(0.6, 2.8, 0.6), stdA(grey), 0.5, 1.6, -1.6, 'armR');
  armL.geometry.translate(0, -1.0, 0); armR.geometry.translate(0, -1.0, 0);
  armL.position.y = 2.9; armR.position.y = 2.9;
  add(new THREE.BoxGeometry(0.7, 0.9, 0.7), stdA(grey), -0.3, 0.45, 0.7);
  add(new THREE.BoxGeometry(0.7, 0.9, 0.7), stdA(grey), -0.3, 0.45, -0.7);
  // 背上的紋樣環：之後換成青銅器紋樣的位置
  add(new THREE.TorusGeometry(0.8, 0.09, 8, 24), stdA(0x9a8a5a, { emissive: ally ? 0x3070ff : 0x803020, emissiveIntensity: 0.6 }), -1.05, 2.6, 0, 'sigil').rotation.y = Math.PI / 2;
  for (const m of mats) { m.userData.baseEmissive = m.emissive.getHex(); m.userData.baseIntensity = m.emissiveIntensity; }
  return { g, mats };
}

/** 移除並釋放模型的幾何與材質（換關、敵人消失時用，避免 GPU 記憶體累積） */
export function disposeObject(obj) {
  obj.parent?.remove(obj);
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
