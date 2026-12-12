import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

const ART = {
  zhuyan: { file: 'beast01.glb', yaw: -0.44 },
  bifang: { file: 'model08.glb', yaw: 0.58 },
};

function disposeTree(root) {
  if (!root) return;
  const geometries = new Set(), materials = new Set(), textures = new Set(), skeletons = new Set();
  root.traverse(o => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.skeleton) skeletons.add(o.skeleton);
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (!m || materials.has(m)) continue;
      materials.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const value of skeletons) value.dispose();
  for (const value of geometries) value.dispose();
  for (const value of materials) value.dispose();
  for (const value of textures) value.dispose();
}

// Render in the existing CSS fighter slot: lunge, hit, clash and guard still
// come from its existing classes. No model bounds participate in fight rules.
export function attachKaijuModel(slug, slot, reduce = false, deps = {}) {
  const player = deps.side === 'player';
  if (player && !['zhuyan', 'xiangliu', 'kui', 'paoxiao', 'zhulong'].includes(slug)) return null;
  const key = player ? 'bifang' : slug;
  const art = Object.hasOwn(ART, key) ? ART[key] : null;
  if (!art || !slot) return null;
  const makeRenderer = deps.makeRenderer ?? (() => new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }));
  const load = deps.load ?? (url => new GLTFLoader().loadAsync(url));
  let renderer, scene, camera, canvas, mixer, gltf, frameWidth, frameHeight, disposed = false;
  let defeated = false, activeAction;
  const actions = new Map();
  const spin = new THREE.Group(), feet = new THREE.Group();
  function dispose() {
    if (disposed) return;
    disposed = true;
    slot.classList.remove('has-model');
    delete slot.dataset.modelClip;
    canvas?.removeEventListener('webglcontextlost', dispose);
    canvas?.remove();
    if (gltf) {
      mixer?.stopAllAction();
      if (mixer) mixer.uncacheRoot(gltf.scene);
      disposeTree(gltf.scene);
      gltf = null;
    }
    renderer?.dispose();
    renderer?.forceContextLoss?.();
  }
  function tick(dt = 0) {
    if (disposed || !gltf) return;
    try {
      const w = slot.clientWidth, h = slot.clientHeight;
      if (!w || !h) return;
      const resized = w !== frameWidth || h !== frameHeight;
      if (resized) {
        frameWidth = w; frameHeight = h;
        renderer.setSize(w, h, false);
        const ar = w / h;
        const hh = framing.height / 2;
        const hw = Math.max(hh * ar, framing.width / 2);
        const vh = hw / ar;
        camera.left = -hw; camera.right = hw;
        camera.top = vh; camera.bottom = -vh;
        camera.updateProjectionMatrix();
      }
      if (!resized && !mixer && slot.classList.contains('has-model')) return;
      if (mixer) {
        const state = defeated ? 'fall' : slot.classList.contains('hit') ? 'hurt' : (slot.classList.contains('lunge-c') || slot.classList.contains('lunge-p')) ? 'slash' : 'idle';
        const action = actions.get(state) ?? actions.get('idle');
        if (action && action !== activeAction) {
          slot.dataset.modelClip = action.getClip().name;
          activeAction?.fadeOut(.12);
          action.reset().setEffectiveWeight(1).fadeIn(.12).play();
          activeAction = action;
        }
        mixer.update(dt / 1000);
      }
      renderer.render(scene, camera);
      slot.classList.add('has-model');
    } catch {
      dispose();
    }
  }
  const framing = { width: 1, height: 1.16 };
  const url = new URL(`../../assets/runtime/models/${art.file}`, import.meta.url);
  url.search = new URL(import.meta.url).search;
  const ready = Promise.resolve().then(async () => {
    if (disposed) return false;
    renderer = makeRenderer();
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5));
    canvas = renderer.domElement;
    canvas.className = 'kaiju-model';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', dispose);
    slot.appendChild(canvas);
    const loaded = await load(url.href);
    if (disposed) { disposeTree(loaded.scene); return false; }
    gltf = loaded;
    const box = new THREE.Box3().setFromObject(gltf.scene, true);
    const size = box.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y < 1e-5) throw new Error('Invalid Kaiju model bounds');
    const center = box.getCenter(new THREE.Vector3()), scale = 1 / size.y;
    feet.scale.setScalar(scale);
    feet.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    feet.add(gltf.scene);
    spin.rotation.y = art.yaw;
    spin.add(feet);
    scene = new THREE.Scene();
    scene.add(spin, new THREE.HemisphereLight(0xe8ecff, 0x75604d, 1.9));
    const key = new THREE.DirectionalLight(0xffddad, 2.25);
    key.position.set(-3, 4, 4); scene.add(key);
    const cool = new THREE.DirectionalLight(0x7ebdff, 1.05);
    cool.position.set(2, 2, -3); scene.add(cool);
    camera = new THREE.OrthographicCamera(-.8, .8, .65, -.65, .1, 15);
    const pitch = 14 * Math.PI / 180, dist = 4.2;
    camera.position.set(0, .5 + dist * Math.sin(pitch), dist * Math.cos(pitch));
    camera.lookAt(0, .5, 0);
    camera.updateMatrixWorld(true);
    const renderedBounds = new THREE.Box3().setFromObject(spin, true);
    const ndc = [];
    for (const x of [renderedBounds.min.x, renderedBounds.max.x])
      for (const y of [renderedBounds.min.y, renderedBounds.max.y])
        for (const z of [renderedBounds.min.z, renderedBounds.max.z])
          ndc.push(new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse));
    const midX = (Math.min(...ndc.map(p => p.x)) + Math.max(...ndc.map(p => p.x))) / 2;
    const midY = (Math.min(...ndc.map(p => p.y)) + Math.max(...ndc.map(p => p.y))) / 2;
    const offset = new THREE.Vector3(midX, midY, 0).applyQuaternion(camera.quaternion);
    camera.position.add(offset);
    const safety = deps.side === 'player' ? 2.28 : 2.12;
    framing.width = safety * Math.max(...ndc.map(p => Math.abs(p.x - midX)));
    framing.height = safety * Math.max(...ndc.map(p => Math.abs(p.y - midY)));
    if (!reduce && loaded.animations?.length) {
      mixer = new THREE.AnimationMixer(gltf.scene);
      for (const clip of loaded.animations) {
        const name = clip.name.trim().toLowerCase();
        if (!['idle', 'hurt', 'slash', 'fall'].includes(name) || clip.duration <= 0) continue;
        const action = mixer.clipAction(clip);
        if (name !== 'idle') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
        actions.set(name, action);
      }
      if (actions.size === 0) mixer = null;
    }
    tick();
    return !disposed;
  }).catch(() => { dispose(); return false; });
  return { tick, dispose, ready, setDefeated: () => { defeated = true; } };
}
