import * as THREE from 'three';

// AR-043 approved city prototype: exact texture planes, world coordinates and mesh records.
// Combat actors/HUD remain governed by the formal DOM battle; no review controls are ported.
const planes = [
  ['far', -900, 1, false, 1.12, 0], ['city', -480, 2, true, 1, 0],
  ['deck', -125, 3, true, 1, 0], ['scale', -97, 4, true, 1, 0],
  ['gravel', 310, 8, true, 1.11, -49],
];
const D = 1600, PITCH = Math.PI * 14 / 180;
export function attachKaijuCity(slug, slot, finish = null) {
  if (slug !== 'zhuyan' || !slot) return null;
  const mats = [], geos = [], textures = [];
  let canvas, renderer, scene, camera, w = 0, h = 0, closed = false;
  const url = file => {
    const u = new URL(`../../assets/runtime/pic/bg/kaiju01/${file}`, import.meta.url);
    u.search = new URL(import.meta.url).search;
    return u.href;
  };
  function dispose() {
    if (closed) return;
    closed = true; slot.classList.remove('city-webgl');
    canvas?.removeEventListener('webglcontextlost', dispose); canvas?.remove();
    for (const object of [...mats, ...geos, ...textures]) object.dispose();
    renderer?.dispose(); renderer?.forceContextLoss?.();
  }
  function tick() {
    if (closed || !scene) return;
    const a = slot.clientWidth, b = slot.clientHeight;
    if (!a || !b || a === w && b === h) return;
    try {
      w = a; h = b; renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      slot.classList.add('city-webgl');
    } catch { dispose(); }
  }
  const ready = Promise.resolve().then(async () => {
    if (closed) return false;
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(1.45, globalThis.devicePixelRatio || 1));
    renderer.setClearColor(0x152b3c);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
    canvas = renderer.domElement; canvas.className = 'city-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', dispose);
    slot.querySelector('.world').prepend(canvas);
    const loader = new THREE.TextureLoader(), tt = {};
    const get = async n => {
      const tex = await loader.loadAsync(url(n + '.webp'));
      if (closed) { tex.dispose(); return; }
      tex.colorSpace = n === 'roughdetail' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      textures.push(tex); tt[n] = tex;
    };
    const geomData = fetch(url('city-mesh.json')).then(r => {
      if (!r.ok) throw new Error('Kaiju city mesh unavailable');
      return r.json();
    });
    const [records] = await Promise.all([geomData, ...[...planes.map(([n]) => n), 'concrete', 'roughdetail'].map(get)]);
    if (closed) return false;
    scene = new THREE.Scene();
    for (const [name, z, order, transparent, scaleY, yOffset] of planes) {
      const u = (D - z) / D;
      const geo = new THREE.PlaneGeometry(3840 * u, 1080 * u); geos.push(geo);
      const mat = new THREE.MeshBasicMaterial({ map: tt[name], transparent, alphaTest: transparent ? .016 : 0, depthWrite: !transparent }); mats.push(mat);
      const layer = new THREE.Mesh(geo, mat); layer.position.set(960, 540 + yOffset, z);
      layer.scale.y = scaleY; layer.renderOrder = order; scene.add(layer);
    }
    const base = (color, metalness = .2, roughness = .77, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
    const detail = { map: tt.concrete, bumpMap: tt.roughdetail, bumpScale: 3.0 };
    const palette = {
      stone: base(0x9e9c92, .1, .87, detail), iron: base(0x263b4b, .47, .63), bronze: base(0x9b7445, .43, .69),
      pale: base(0x8d9691, 0, .83, { ...detail, bumpScale: 3.5 }),
      jade: base(0x366569, 0, .78, { emissive: 0x47c6c0, emissiveIntensity: .34 }),
      amber: base(0xe3b766, 0, .72, { emissive: 0xffa64a, emissiveIntensity: .49 }),
    };
    const cube = new THREE.BoxGeometry(1, 1, 1), tmp = new THREE.Object3D(); geos.push(cube);
    for (const [id, original] of Object.entries(palette)) {
      const material=finish?.(id,original) ?? original;
      mats.push(material);
      const items = records.filter(q => q.m === id), batch = new THREE.InstancedMesh(cube, material, items.length);
      batch.frustumCulled = false;
      items.forEach((q, i) => {
        tmp.position.fromArray(q.p); tmp.rotation.set(...q.r); tmp.scale.fromArray(q.s);
        tmp.updateMatrix(); batch.setMatrixAt(i, tmp.matrix);
      });
      batch.instanceMatrix.needsUpdate = true; scene.add(batch);
    }
    scene.add(new THREE.HemisphereLight(0x9fd8df, 0x43352d, 2.12));
    const sun = new THREE.DirectionalLight(0xffb76f, 2.01); sun.position.set(-950, 1080, 945); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x69cbe5, .75); rim.position.set(950, 170, 480); scene.add(rim);
    camera = new THREE.PerspectiveCamera(2 * Math.atan(540 / D) * 180 / Math.PI, 16 / 9, .5, 8000);
    camera.position.set(960, 540 + D * Math.sin(PITCH), D * Math.cos(PITCH)); camera.lookAt(960, 540, 0);
    tick();
    return !closed;
  }).catch(() => { dispose(); return false; });
  return { tick, dispose, ready };
}
