// 3D 小巴（?look=new）。跟 2D 圖用同一組狀態；載入前或載入失敗時，畫面維持 2D。
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/libs/meshopt_decoder.module.js';

const MODEL = '../assets/runtime/models/pug-mouth-v2.glb', W = 308, H = 440;
const CLIP = { idle: 'idle', happy: 'joy_small', sad: 'sad', celebrate: 'joy_big', wave: 'wave', point: 'point' };

export async function loadPug() {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), body = gltf.scene, camera = new THREE.PerspectiveCamera(24, W / H, .1, 20);
  scene.add(body, new THREE.HemisphereLight('#dfeaff', '#3a2a6a', 1.7));
  const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(-1.6, 2.6, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#62d8ff', 2.4); rim.position.set(2.4, 1.6, -2.2); scene.add(rim);
  // 金屬要有東西可以反射：一間只有燈板的小房間，烘一次就丟。
  const room = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), panel = (c, k, x, y, z, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color('#33407a'); panel('#fff1d6', 7, -3, 4, 3, 4); panel('#8fdcff', 4, 4, 1, -2, 4); panel('#ffffff', 3, 2, 2, 5, 3);
  scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .8; pm.dispose();
  // 頭罩原本用折射材質，每格要多畫一次場景；手機改成普通透明。
  body.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; const m = o.material; if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = .07; m.color.set('#bfe6ff'); m.depthWrite = false; m.roughness = .1; } });
  const box = new THREE.Box3().setFromObject(body), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  camera.position.set(mid.x, mid.y + size.y * .10, mid.z + size.y * 2.95); camera.lookAt(mid.x, mid.y + size.y * .035, mid.z);
  body.rotation.y = .16;
  const mixer = new THREE.AnimationMixer(body), clips = Object.fromEntries(gltf.animations.map(a => [a.name, mixer.clipAction(a)]));
  const faces = []; let head = null, mood = 0, glee = 0;
  body.traverse(o => { if (o.morphTargetDictionary) faces.push([o, o.morphTargetDictionary]); if (o.isBone && /^head$/i.test(o.name)) head = o; });
  let now = null, state = '';
  function play(name) {
    if (name === state) return; state = name;
    const a = clips[CLIP[name] || 'idle'] || clips.idle; a.reset().play(); if (now && now !== a) a.crossFadeFrom(now, .22, false); now = a;
  }
  play('idle');
  return {
    clips: Object.keys(clips), play,
    draw(targets, dt) {
      mixer.update(dt);
      // 遊戲裡小巴很小，喜怒要比動作檔再誇張一點。
      mood += ((state === 'sad' ? 1 : 0) - mood) * Math.min(1, dt * 6 || 1); glee += ((state === 'happy' || state === 'celebrate' ? 1 : 0) - glee) * Math.min(1, dt * 6 || 1);
      for (const [m, d] of faces) { const w = m.morphTargetInfluences; if (d.sad != null) w[d.sad] = Math.max(w[d.sad], mood); if (d.smile != null) w[d.smile] = Math.max(w[d.smile], glee * .8); }
      if (head) head.rotation.x += mood * .3;
      renderer.render(scene, camera);
      for (const c of targets) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(renderer.domElement, 0, 0, c.width, c.height); }
    },
  };
}
