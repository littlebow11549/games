// 3D 小巴。toon＝卡通渲染：手繪色塊貼圖、三階明暗、墨線描邊。
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/libs/meshopt_decoder.module.js';

const MODEL = '../assets/runtime/models/pug-mouth-v2.glb', TOON = '../assets/runtime/models/pug-toon.glb', W = 308, H = 440;
const CLIP = { idle: 'idle', happy: 'joy_small', sad: 'sad', celebrate: 'joy_big', wave: 'wave', point: 'point' };

// 皺摺太細會讓色塊邊緣碎掉：把法線跟鄰居平均幾次，明暗就是一整塊。
function soften(geo, times = 10) {
  const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index.array, id = new Int32Array(p.count), seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (!seen.has(k)) seen.set(k, seen.size); id[i] = seen.get(k); }
  let a = new Float32Array(seen.size * 3); for (let i = 0; i < p.count; i++) { const j = id[i] * 3; a[j] += n.getX(i); a[j + 1] += n.getY(i); a[j + 2] += n.getZ(i); }
  const unit = v => { for (let j = 0; j < v.length; j += 3) { const l = Math.hypot(v[j], v[j + 1], v[j + 2]) || 1; v[j] /= l; v[j + 1] /= l; v[j + 2] /= l; } return v; }; unit(a);
  while (times--) { const b = a.slice(); for (let f = 0; f < ix.length; f += 3) { const q = [id[ix[f]] * 3, id[ix[f + 1]] * 3, id[ix[f + 2]] * 3]; for (let c = 0; c < 3; c++) { const s = a[q[0] + c] + a[q[1] + c] + a[q[2] + c]; b[q[0] + c] += s; b[q[1] + c] += s; b[q[2] + c] += s; } } a = unit(b); }
  const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = a[id[i] * 3 + c];
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3)); delete geo.morphAttributes.normal;
}
// 眼睛亮點：模型原始座標（x, y, z, 半徑），跟著骨架走，閉眼時被眼皮蓋住。
const GLINTS = [[-.229, .652, .279, .026], [.16, .653, .295, .026], [-.16, .571, .308, .012], [.23, .572, .29, .012]];
// 明暗換成三階；描邊是同一個網格沿法線往外推、只畫背面，骨架與表情共用。
function cartoon(body) {
  const ramp = new THREE.DataTexture(new Uint8Array([...Array(16)].map((_, i) => i < 8 ? 120 : i < 10 ? 190 : 255)), 16, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
  const ink = new THREE.MeshBasicMaterial({ color: '#2a1636', side: THREE.BackSide });
  ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec3 inkN = normal;
    #ifdef USE_SKINNING
      inkN = mat3(bindMatrixInverse) * (mat3(boneMatX) * skinWeight.x + mat3(boneMatY) * skinWeight.y + mat3(boneMatZ) * skinWeight.z + mat3(boneMatW) * skinWeight.w) * mat3(bindMatrix) * inkN;
    #endif
    vec4 inkC = projectionMatrix * vec4(normalize(normalMatrix * inkN), 0.);
    gl_Position.xy += normalize(inkC.xy + 1e-5) * vec2(2. / 308., 2. / 440.) * 2.2 * gl_Position.w;
    gl_Position.z += .0045 * gl_Position.w;`); };
  const list = []; body.traverse(o => o.isMesh && list.push(o));
  for (const o of list) {
    const m = o.material; if (m.transparent) continue;
    const c = o.material = new THREE.MeshToonMaterial({ map: m.map, gradientMap: ramp, side: m.side }); if (!m.map) c.color.copy(m.color).multiplyScalar(1.7);
    if (m.map) {
      soften(o.geometry);
      c.onBeforeCompile = s => {
        s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRest = position;\n#include <begin_vertex>');
        s.fragmentShader = 'varying vec3 vRest;\n' + s.fragmentShader.replace('#include <opaque_fragment>', GLINTS.map(g => `outgoingLight = mix(vec3(1.), outgoingLight, smoothstep(${(g[3] * .85).toFixed(5)}, ${(g[3] * 1.1).toFixed(5)}, distance(vRest, vec3(${g.slice(0, 3).map(v => v.toFixed(5))}))));`).join('\n') + '\n#include <opaque_fragment>');
      };
    }
    if (/eyelid/i.test(m.name)) continue;
    const e = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, ink) : new THREE.Mesh(o.geometry, ink);
    e.frustumCulled = false; e.position.copy(o.position); e.quaternion.copy(o.quaternion); e.scale.copy(o.scale); o.parent.add(e);
    if (o.isSkinnedMesh) e.bind(o.skeleton, o.bindMatrix); if (o.morphTargetInfluences) e.morphTargetInfluences = o.morphTargetInfluences;
  }
}

export async function loadPug(toon = false) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(toon ? TOON : MODEL);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), body = gltf.scene, camera = new THREE.PerspectiveCamera(24, W / H, .1, 20);
  const sky = new THREE.HemisphereLight('#dfeaff', '#3a2a6a', 1.7); scene.add(body, sky);
  const key = new THREE.DirectionalLight('#fff3dc', 2.6); key.position.set(-1.6, 2.6, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#62d8ff', 2.4); rim.position.set(2.4, 1.6, -2.2); scene.add(rim);
  // 金屬要有東西可以反射：一間只有燈板的小房間，烘一次就丟。
  const room = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), panel = (c, k, x, y, z, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.background = new THREE.Color('#33407a'); panel('#fff1d6', 7, -3, 4, 3, 4); panel('#8fdcff', 4, 4, 1, -2, 4); panel('#ffffff', 3, 2, 2, 5, 3);
  scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .8; pm.dispose();
  // 頭罩原本用折射材質，每格要多畫一次場景；手機改成普通透明。
  body.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; const m = o.material; if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = .07; m.color.set('#bfe6ff'); m.depthWrite = false; m.roughness = .1; } });
  if (toon) { cartoon(body); renderer.toneMapping = THREE.NoToneMapping; scene.environment = null; sky.intensity = 1.7; key.intensity = 2.9; key.position.set(-2.4, 2.6, 2.2); rim.intensity = 1.2; }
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
