// 預覽場景：鏡頭、色調與主角動作都取自遊戲，只有地板和木樁是工作台自己的。
import * as THREE from 'three';
export const DIR = { x: 0, z: -1 };
const GROUNDS = { dark: ['#262b35', '#2f3542', '#10131a', 1.5], light: ['#c2b59c', '#b3a58b', '#9fb4c4', 2.3], night: ['#3d5a46', '#36503f', '#142033', 1.3] };

function tiles(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; for (const k of [0, 128, 256]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function dummy() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#b98a52', roughness: .75 }), dark = new THREE.MeshStandardMaterial({ color: '#5b3d22', roughness: .8 });
  const post = (r0, r1, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), m); o.position.y = y; g.add(o); };
  post(.5, .58, .16, .08, dark); post(.1, .1, .6, .4, dark); post(.3, .24, .95, 1.1, wood); post(.315, .315, .08, 1.35, dark); post(.28, .28, .08, .85, dark);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), wood); head.position.y = 1.8; g.add(head);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.3, 12), dark); arm.rotation.z = Math.PI / 2; arm.position.y = 1.3; g.add(arm);
  return g;
}

export async function createStage(canvas, game) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene(), set = new THREE.Group(); scene.add(set);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 200);
  let aim;
  if (game === 'brave') {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const { framing } = await import('../02_brave_guy/js/new-view/follow-camera.js');
    aim = (aspect) => { const f = framing(aspect); return { fov: f.fov, at: [DIR.x * f.ahead, f.look, DIR.z * f.ahead], from: [-DIR.x * f.back, f.up, -DIR.z * f.back] }; };
  } else {
    const { CAM } = await import('../03_endless_war/js/core/config.js');
    aim = (aspect) => {
      const p = aspect < 1 ? CAM.portrait : CAM.landscape, a = p.pitch * Math.PI / 180, d = aspect < 1 ? p.width / 2 / (Math.tan(p.fov * Math.PI / 360) * aspect) : p.dist, z = DIR.z * 2.4;
      return { fov: p.fov, at: [0, 0, z], from: [0, Math.sin(a) * d, z + Math.cos(a) * d] };
    };
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .95 })); set.add(floor);
  const hemi = new THREE.HemisphereLight('#dfe8ff', '#5a5048', 1.5), sun = new THREE.DirectionalLight('#fff0dd', 1.9); sun.position.set(-4, 9, 6); set.add(hemi, sun);
  const foes = [[0, 7], [-2.4, 8.4], [2.4, 8.4]].map(([x, f]) => { const d = dummy(); d.position.set(x, 0, DIR.z * (game === 'brave' ? f : f * .62)); set.add(d); return d; });
  const hero = { pos: new THREE.Vector3(), yaw: Math.atan2(DIR.x, DIR.z), visual: { fists: null }, root: new THREE.Group() }; set.add(hero.root);
  const stand = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1, 6, 16), new THREE.MeshStandardMaterial({ color: '#8793a8', roughness: .6 })); stand.position.y = .84; hero.root.add(stand);

  let mixer = null, clips = {}, action = null, shake = null, view = 'game', orbit = { yaw: Math.PI / 2, pitch: .3, dist: 11 }, W = 0, H = 0;
  async function loadHero() {
    if (game !== 'brave') return;
    const { GLTFLoader } = await import('../02_brave_guy/vendor/three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync('../02_brave_guy/assets/runtime/stage-art/BraveGuy_Toon_Actions_Runtime.glb');
    const body = gltf.scene, box = new THREE.Box3().setFromObject(body), k = 1.75 / (box.max.y - box.min.y);
    body.scale.multiplyScalar(k); body.position.y = -box.min.y * k; body.traverse((o) => { o.frustumCulled = false; });
    const hand = (side) => { let h = null; body.traverse((o) => { if (!h && o.isBone && new RegExp(side + 'Hand$', 'i').test(o.name)) h = o; }); return h; };
    const hands = [hand('Left'), hand('Right')]; if (hands[0] && hands[1]) hero.visual.fists = hands;
    hero.root.remove(stand); hero.root.add(body); mixer = new THREE.AnimationMixer(body); clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
  }
  const api = {
    THREE, renderer, scene, camera, hero, foes, loadHero,
    get clips() { return Object.keys(clips); },
    ground(id) { const [a, b, sky, light] = GROUNDS[id] ?? GROUNDS.dark; floor.material.map?.dispose(); floor.material.map = tiles(a, b); floor.material.needsUpdate = true; scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 24, 60); hemi.intensity = light * (game === 'brave' ? 1.7 : 1); sun.intensity = game === 'brave' ? 3.4 : 1.9; },
    view(id) { view = id; }, get viewing() { return view; },
    turn(dx, dy) { if (view === 'game') return; view = 'free'; orbit.yaw -= dx * .008; orbit.pitch = Math.min(1.45, Math.max(.05, orbit.pitch + dy * .006)); },
    zoom(k) { if (view !== 'game') orbit.dist = Math.min(30, Math.max(3, orbit.dist * k)); },
    shake(level, life) { shake = { level, life, t: 0 }; },
    /** 回到起點：同一份配方每次重播都相同。 */
    reset(cast, seconds) {
      hero.pos.set(0, 0, 0); hero.root.position.set(0, 0, 0); hero.root.rotation.y = hero.yaw; shake = null;
      if (!mixer) return; mixer.stopAllAction(); mixer.setTime(0);
      const clip = clips[cast] ?? clips.Idle; if (!clip) return;
      action = mixer.clipAction(clip); action.reset(); action.setLoop(clips[cast] ? THREE.LoopOnce : THREE.LoopRepeat); action.clampWhenFinished = true; action.timeScale = seconds && clips[cast] ? clip.duration / seconds : 1; action.play(); mixer.update(0); hero.root.updateMatrixWorld(true);
    },
    step(dt) { mixer?.update(dt); hero.root.position.copy(hero.pos); hero.root.updateMatrixWorld(true); if (shake && (shake.t += dt) >= shake.life) shake = null; },
    size(w, h, ratio = Math.min(2, devicePixelRatio || 1)) { if (w === W && h === H && renderer.getPixelRatio() === ratio) return; W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); },
    draw(t = 0) {
      camera.aspect = W / H;
      if (view === 'game') { const a = aim(camera.aspect); camera.fov = a.fov; camera.position.set(...a.from); camera.lookAt(...a.at); }
      else { const o = view === 'side' ? { yaw: Math.PI / 2, pitch: .16, dist: 11 } : orbit, c = Math.cos(o.pitch) * o.dist; camera.fov = 45; camera.position.set(Math.sin(o.yaw) * c, 1.1 + Math.sin(o.pitch) * o.dist, DIR.z * 3.6 + Math.cos(o.yaw) * c); camera.lookAt(0, 1.3, DIR.z * 3.6); }
      if (shake) { const k = shake.level * (1 - shake.t / shake.life) * .22; camera.position.x += Math.sin(t * 91) * k; camera.position.y += Math.cos(t * 117) * k; }
      camera.updateProjectionMatrix(); renderer.render(scene, camera);
    },
    /** 只畫特效、黑底：加色特效疊回遊戲就是這個樣子。 */
    bare(on) { set.visible = !on; if (on) { api.keep = [scene.background, scene.fog]; scene.background = new THREE.Color('#000'); scene.fog = null; } else if (api.keep) [scene.background, scene.fog] = api.keep; },
  };
  api.ground('dark'); return api;
}

/** 特效引擎本體：和遊戲載入的是同一支檔案。 */
export async function createEngine(stage, game) {
  if (game === 'brave') {
    const [{ CourageArts }, { GuestArts }] = await Promise.all([import('../02_brave_guy/js/glow/courage-arts.js'), import('../02_brave_guy/js/glow/guest-arts.js')]);
    const fx = new CourageArts(stage.scene, () => false); return { fx, guest: new GuestArts(fx, (l) => stage.shake({ skill1: .3, skill2: .45, skill3: .6, final: .9 }[l] ?? .2, .35)), cap: fx.attr.iPos.count };
  }
  const { InkFx } = await import('../03_endless_war/js/combat/ink-fx.js'); const fx = new InkFx(stage.scene, () => false); return { fx, guest: null, cap: fx.attr.iPos.count };
}
