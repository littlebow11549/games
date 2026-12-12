// Optional 1-1 visual layer. The dungeon, collision, input and combat still own gameplay.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const home = new URL('../../assets/runtime/models/', import.meta.url);
const loading = new Map();
const stageAsset = { '1-1':'stage11', '1-2':'stage12' };
const urlOf = (name) => {
  const url = new URL(name + '.glb', home);
  url.search = new URL(import.meta.url).search;
  return url.href;
};
function load(key) {
  if (!loading.has(key)) loading.set(key, loader.loadAsync(urlOf(key)).catch(e => {
    loading.delete(key);
    console.warn('Level art fallback: ' + key, e);
    return null;
  }));
  return loading.get(key);
}
export function heroArt(key) {
  return ['model01', 'model02', 'model03'].includes(key) ? load(key) : Promise.resolve(null);
}
export async function levelArt(id) {
  if (!stageAsset[id]) return {};
  const floodlight = id === '1-1' ? load('prop_floodlight') : null;
  const [stage, prop_nestcore] = await Promise.all([
    load(stageAsset[id]), id === '1-1' ? load('prop_nestcore') : null,
  ]);
  return { stage, prop_nestcore, floodlight };
}

function setMeshFlags(scene, shouldCast) {
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = shouldCast(o);
    o.receiveShadow = true;
  });
}

export function mountRoom(stage, data) {
  if (!data) return;
  const scene = data.scene.clone(true);
  const preserved = new Set(stage.box.locks.values());
  for (const gate of stage.box.gates) preserved.add(gate);
  for (const o of stage.box.group.children) if (!preserved.has(o)) o.visible = false;
  setMeshFlags(scene, o => {
    if (stage.id !== '1-2') return !/walkable|slab|inlay|water|wall_panel/i.test(o.name);
    // Cap shadow draw calls on the larger scene: major forms cast, the grid/trim receive.
    for (let n = o; n && n !== scene; n = n.parent) if (/^AR046__/.test(n.name)) return true;
    return false;
  });
  scene.name = stage.id === '1-2' ? 'Stage12TripoArt' : 'Stage11TripoArt';
  stage.g.scene.add(scene);
  if (data.animations.length) {
    stage.roomArtMixer = new THREE.AnimationMixer(scene);
    for (const a of data.animations) stage.roomArtMixer.clipAction(a).play();
  }
  stage.roomArt = scene;
}
export function removeRoom(stage) {
  if (stage.floodlightArt) {
    stage.floodlightArt.root.removeFromParent();
    for (const { mat } of stage.floodlightArt.emitters) mat.dispose();
    stage.floodlightArt = null;
  }
  if (!stage.roomArt) return;
  stage.roomArtMixer?.stopAllAction();
  stage.roomArtMixer?.uncacheRoot(stage.roomArt);
  stage.roomArt.removeFromParent();
}
// AR-051 A: the existing tower-clear grant is the only powered-state source.
const floodEmit = {
  LENS_CORE: { rgb:[.38,.92,1], boost:3.5 },
  LENS_RING: { rgb:[.019,.66,.82], boost:1.45 },
  POWER_STRIPE: { rgb:[.014,.69,.81], boost:2.4 },
};
export function attachFloodlight(stage, data) {
  const tower = stage.map.byId.tower;
  if (!data || stage.id !== '1-1' || !tower || stage.floodlightArt) return;
  const root = data.scene.clone(true);
  root.name = 'Stage11Floodlight';
  // On the east side of the room, outside the southern doorway center line.
  root.position.set(tower.cx + 4.15, 0, tower.cz + 4.5);
  root.rotation.y = -.24;
  const emitters = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = false; o.receiveShadow = true;
    const spec = floodEmit[o.name];
    if (!spec || !o.material?.emissive) return;
    const mat = o.material.clone();
    o.material = mat;
    mat.emissive.setRGB(...spec.rgb);
    emitters.push({mat, boost:spec.boost});
  });
  stage.g.scene.add(root);
  stage.floodlightArt = { root, emitters };
  syncFloodlight(stage);
}
export function syncFloodlight(stage) {
  if (!stage.floodlightArt) return;
  const { root, emitters } = stage.floodlightArt;
  const powered = stage.keys.has('floodlight');
  root.userData.powered = powered;
  for (const {mat, boost} of emitters) mat.emissiveIntensity = powered ? boost : 0;
}

function keepLocomotionInPlace(clip) {
  const a = clip.clone();
  for (const t of a.tracks) {
    if (!/hips\.position$/i.test(t.name) || t.getValueSize() !== 3) continue;
    for (let i = 3; i < t.values.length; i += 3) {
      t.values[i] = t.values[0];
      t.values[i+2] = t.values[2];
    }
  }
  return a;
}
const setPlaceholders = (mesh, show) => mesh.children.forEach(o => {
  if (o === mesh.userData.body || o.userData.originalNose) o.visible = show;
});
export function enableHero(hero, data) {
  const m = hero.mesh;
  if (!m.userData.artHero && data) {
    m.children.filter(x => x !== m.userData.body).forEach(o => { o.userData.originalNose = true; });
    const model = clone(data.scene);
    setMeshFlags(model, () => true);
    model.name = 'Stage11Hero_' + hero.id;
    m.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = new Map(data.animations.map(a => [a.name, keepLocomotionInPlace(a)]));
    m.userData.artHero = { model, mixer, clips, current:null, mode:null };
  }
  const a = m.userData.artHero;
  if (a) {
    a.on = !!data;
    a.model.visible = a.on;
    setPlaceholders(m, !a.on);
    if (!a.on) { a.mixer.stopAllAction(); a.current = null; a.mode = null; }
  }
}
export function tickHero(hero, party, dt) {
  const a = hero.mesh.userData.artHero;
  if (!a?.on) return;
  const mode = party.hurtFlash > 0 ? 'hit_to_body_01' : party.dodge ? 'football_save'
    : party.cast || party.dash || party.atkLock > 0 ? (hero.id === 'baizhi' ? 'shoot' : 'chop')
    : Math.hypot(hero.vx, hero.vz) > 0.2 ? 'run' : 'idle';
  if (mode !== a.mode) {
    const clip = a.clips.get(mode) ?? a.clips.get('idle');
    if (!clip) return;
    const next = a.mixer.clipAction(clip);
    if (mode === 'idle' || mode === 'run') next.setLoop(THREE.LoopRepeat, Infinity);
    else { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
    next.reset().fadeIn(.10).play();
    if (a.current && a.current !== next) a.current.fadeOut(.10);
    a.current = next; a.mode = mode;
    hero.mesh.userData.artClip = mode;
  }
  a.mixer.update(dt);
}

export function mountCore(foe, data) {
  if (!data) return;
  const model = data.scene.clone(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  // Fit the published silhouette to the existing footprint, never change its hurtbox.
  const scale = Math.min(1.25, foe.radius * 2 / Math.max(size.x,size.z));
  const pivot = new THREE.Group();
  pivot.name = 'Stage11DynamicNestCore';
  pivot.scale.setScalar(scale);
  pivot.add(model);
  const materials = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    o.castShadow = true; o.receiveShadow = true;
    const copy = m => {
      const n = m.clone();
      if (n.emissive) materials.push({ mat:n, glow:n.emissive.clone(), strength:n.emissiveIntensity });
      return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  });
  for (const o of foe.mesh.children) if (o !== foe.bar) o.visible = false;
  foe.mesh.add(pivot);
  foe.mesh.userData.coreArt = materials;
}
export function tickCore(foe) {
  const a = foe.mesh.userData.coreArt;
  if (!a) return;
  for (const {mat,glow,strength} of a) {
    if (foe.flash > 0) { mat.emissive.setHex(0xffffff); mat.emissiveIntensity = Math.max(1.8,strength); }
    else { mat.emissive.copy(glow); mat.emissiveIntensity = strength; }
  }
}

const enemyClips = {
  enemy01: ['idle','run','charge',1.40],
  enemy02: ['idle','walk','spit',1.30],
  enemy03: ['idle','scuttle','pounce',0.60],
  enemy04: ['idle','walk','charge',1.20],
  enemy05: ['fly','fly','dive',1.00],
  enemy06: ['idle','walk','slam',2.40],
  enemy07: ['idle','run','shoot',1.80],
  enemy09: ['idle','run','slash',1.85],
  beast01: ['idle','walk','slash',8.00],
};

// Let the existing Foe own position, combat timing and collision. These models are a visual layer only.
export function enableEnemy(foe) {
  const stage = foe.g.stage;
  const key = foe.def.model;
  const spec = enemyClips[key];
  if (!spec || !['1-1','1-2'].includes(stage?.id)) return;
  return load(key).then(data => {
    const {mesh,bar} = foe;
    if (!data || foe.dead || !mesh.parent || stage !== foe.g.stage) return;
    const model = clone(data.scene);
    model.name = 'Enemy3D_' + key;
    model.scale.setScalar(foe.def.height / spec[3]);
    const fly = key === 'enemy05';
    if (fly) { model.position.y = .55; bar.position.y += .55; }
    const mats = [];
    model.traverse(o => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.castShadow = false; // Keep room-level shadow draw calls bounded for large encounters.
      const make = m => { const n=m.clone(); mats.push({n,glow:n.emissive?.clone(),strength:n.emissiveIntensity}); return n; };
      o.material = Array.isArray(o.material) ? o.material.map(make) : make(o.material);
    });
    for(const child of mesh.children) if(child !== bar) child.visible = false;
    mesh.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = new Map(data.animations.map(c => [c.name,c]));
    const f = {mixer,clips,spec,mats,action:null,name:null,x:foe.x,z:foe.z,flash:false};
    mesh.userData.enemyArt3D = f;
    mesh.addEventListener('removed', () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      for (const {n} of mats) n.dispose();
    });
    tickEnemy(foe,0);
  });
}

export function tickEnemy(foe, dt) {
  const art = foe.mesh.userData.enemyArt3D;
  if (!art) return;
  const moving = Math.hypot(foe.x-art.x,foe.z-art.z) > Math.max(.0005,dt*.14);
  art.x = foe.x; art.z = foe.z;
  const attack = foe.state === 'windup' || foe.state === 'dash' || foe.state === 'multi' ||
    (foe.state === 'recover' && ['charge','spit','pounce','dive','slam','slash','shoot','roar'].includes(art.name));
  const key = foe.def.model;
  const atkName = String(foe.atk?.id ?? '');
  const act = key === 'beast01' && /roar|howl/.test(atkName) ? 'roar'
    : (key === 'enemy07' || key === 'enemy09') && foe.atk ? (foe.atk.projectile ? 'shoot' : 'slash') : art.spec[2];
  const name = foe.down && art.clips.has('fall') ? 'fall' : attack ? act
    : foe.stun > 0 && art.clips.has('hurt') ? 'hurt' : art.spec[moving ? 1 : 0];
  if (name !== art.name && art.clips.has(name)) {
    const next = art.mixer.clipAction(art.clips.get(name));
    if (attack || name === 'hurt' || name === 'fall') { next.setLoop(THREE.LoopOnce,1); next.clampWhenFinished = true; }
    else { next.setLoop(THREE.LoopRepeat,Infinity); next.clampWhenFinished = false; }
    next.reset().setEffectiveTimeScale(1).fadeIn(.09).play();
    if (art.action && art.action !== next) art.action.fadeOut(.09);
    art.action = next; art.name = name;
  }
  if (!foe.down && attack && art.action && foe.state === 'windup' && foe.w > 0) {
    art.action.time = (1-Math.max(0,Math.min(1,foe.t/foe.w))) * art.action.getClip().duration * .48;
    art.action.setEffectiveTimeScale(0);
  } else if (art.action) art.action.setEffectiveTimeScale(1);
  const flash = foe.flash > 0;
  if (flash !== art.flash) {
    for (const {n,glow,strength} of art.mats) if (glow) {
      if (flash) { n.emissive.setHex(0xffffff); n.emissiveIntensity=Math.max(1.3,strength); }
      else { n.emissive.copy(glow); n.emissiveIntensity=strength; }
    }
    art.flash=flash;
  }
  art.mixer.update(dt);
}
