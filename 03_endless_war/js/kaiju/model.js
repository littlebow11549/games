import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

const ART = {
  zhuyan: { file: 'beast01.glb', yaw: -0.44 },
  bifang: { file: 'model08.glb', yaw: 0.58 },
};

// Shared arena clock offsets: the cue is the exact foot contact / wing snap / hand release.
export const SIGNATURE_MOVES = {
  p: { big: { ms:1050, cue:480 }, small: { ms:760, cue:320 } },
  c: { big: { ms:1050, cue:535 }, small: { ms:1040, cue:650 } }
};
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const UP = new THREE.Vector3(0,1,0);
function poseAt(time, keys) {
  const i = keys.findIndex(k => time <= k[0]);
  if (i <= 0) return keys[i < 0 ? keys.length - 1 : 0].slice(1);
  const a = keys[i-1], b = keys[i], t = THREE.MathUtils.smoothstep(time, a[0], b[0]);
  return a.slice(1).map((v,k) => THREE.MathUtils.lerp(v,b[k+1],t));
}
function alignBone(b, child, to) {
  const p = b.getWorldPosition(V());
  const from = child.getWorldPosition(V()).sub(p).normalize();
  const next = to.clone().sub(p).normalize();
  const parentQ = b.parent.getWorldQuaternion(Q());
  const worldQ = b.getWorldQuaternion(Q());
  b.quaternion.copy(parentQ.invert().multiply(Q().setFromUnitVectors(from,next).multiply(worldQ)));
  b.updateWorldMatrix(false,true);
}
// Two-bone IK keeps segment lengths fixed and lets the planted leg stay put.
function reach(a,b,c,target,pole) {
  if (!a || !b || !c) return;
  const start = a.getWorldPosition(V()), mid = b.getWorldPosition(V()), end = c.getWorldPosition(V());
  const A = start.distanceTo(mid), B = mid.distanceTo(end);
  if (Math.min(A,B)<1e-4) return;
  const line = target.clone().sub(start), len = THREE.MathUtils.clamp(line.length(),Math.abs(A-B)+.001,A+B-.001);
  line.normalize();
  let bend = mid.sub(start); bend.addScaledVector(line,-bend.dot(line));
  if (pole) bend.lerp(pole.clone().addScaledVector(line,-pole.dot(line)).normalize().multiplyScalar(Math.max(.04,bend.length())),.68);
  if (bend.lengthSq()<1e-6) bend = UP.clone().cross(line);
  if (bend.lengthSq()<1e-6) bend.set(1,0,0);
  const along = (A*A-B*B+len*len)/(2*len);
  const knee = start.clone().addScaledVector(line,along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,A*A-along*along)));
  const goal = start.clone().addScaledVector(line,len);
  alignBone(a,b,knee);
  alignBone(b,c,goal);
}
function worldRotation(bone, axis, angle) {
  if (!bone) return;
  const local = axis.clone().applyQuaternion(bone.parent.getWorldQuaternion(Q()).invert());
  bone.quaternion.premultiply(Q().setFromAxisAngle(local,angle));
  bone.updateWorldMatrix(false,true);
}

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
  let defeated = false, activeAction, signature = null, rock;
  const bones = new Map();
  const find = id => bones.get(id);
  function resetSignature() {
    if (!signature) return;
    for (const [bone, pose] of signature.pose ?? []) bone.quaternion.copy(pose);
    spin.position.set(0,0,0); spin.rotation.set(0,art.yaw,0);
    if (rock) rock.visible = false;
    signature = null;
    if (actions.has('idle')) actions.get('idle').setEffectiveTimeScale(1);
    activeAction = undefined;
    mixer?.stopAllAction();
  }
  function playSignature(kind) {
    if (disposed || !gltf || reduce || !SIGNATURE_MOVES[player?'p':'c']?.[kind]) return false;
    resetSignature();
    const def = SIGNATURE_MOVES[player?'p':'c'][kind];
    signature = { kind, def, elapsed:0, pose:new Map(), lastAnchor:null };
    if (player) {
      const a = actions.get(kind === 'big' ? 'slash' : 'shoot');
      if (a) {
        mixer.stopAllAction();
        const clip = a.getClip();
        a.reset().setEffectiveWeight(1).setEffectiveTimeScale(clip.duration/((def.ms-130)/1000)).play();
        activeAction = a;
        mixer.update(0);
        slot.dataset.modelClip = clip.name;
      }
    } else {
      mixer?.stopAllAction();
      const idle = actions.get('idle');
      idle?.reset().setEffectiveWeight(1).play();
      mixer?.update(0);
      spin.updateMatrixWorld(true);
      const ids = ['L_Thigh','L_Calf','L_Foot','Waist','Spine01','R_Upperarm','R_Forearm','L_Upperarm'];
      for (const i of ids) if (find(i)) signature.pose.set(find(i),find(i).quaternion.clone());
      signature.foot = find('L_Foot')?.getWorldPosition(V());
      signature.footQ = find('L_Foot')?.getWorldQuaternion(Q());
      signature.hand = find('R_Hand')?.getWorldPosition(V());
      if (!rock) {
        rock = new THREE.Mesh(new THREE.IcosahedronGeometry(.091,0),new THREE.MeshStandardMaterial({color:0x80624b,roughness:.98}));
        rock.scale.set(1, .83,.94); scene.add(rock); rock.visible=false;
      }
      slot.dataset.modelClip = kind === 'big' ? 'stomp' : 'rock-throw';
    }
    slot.dataset.signature = kind;
    tick(0);
    return true;
  }
  function screenAnchor(kind) {
    if (!gltf || !camera) return null;
    const name = player ? (kind === 'big' ? 'tripoHead_0' : 'bone_22') : (kind === 'big' ? 'L_ToeBase' : 'R_Hand');
    const p = find(name)?.getWorldPosition(V());
    if (!p) return null;
    p.project(camera);
    const box=slot.getBoundingClientRect();
    return {x:box.left+(p.x*.5+.5)*box.width,y:box.top+(.5-p.y*.5)*box.height};
  }
  function animateSignature(dt) {
    const s = signature;
    s.elapsed=Math.min(s.def.ms,s.elapsed+dt);
    const t=s.elapsed;
    if (player) {
      mixer?.update(dt/1000);
      const [dip,dart,pitch] = poseAt(t, s.kind === 'big'
        ? [[0,0,0,0],[225,-.11,0,.13],[480,-.035,.05,-.14],[680,0,.035,-.045],[1050,0,0,0]]
        : [[0,0,0,0],[190,-.035,-.025,.08],[320,.018,.065,-.10],[515,0,.025,0],[760,0,0,0]]);
      spin.position.set(dart,dip,0);
      spin.rotation.x=pitch;
      spin.updateMatrixWorld(true);
      const [flap] = poseAt(t,s.kind === 'big'
        ? [[0,0],[225,-.28],[480,.31],[690,.13],[1050,0]]
        : [[0,0],[185,-.14],[320,.25],[540,.04],[760,0]]);
      const forward = new THREE.Vector3(0,0,1).applyQuaternion(spin.quaternion);
      worldRotation(find('bone_10'),forward,-flap);
      worldRotation(find('bone_22'),forward,flap);
    } else {
      for (const [bone, pose] of s.pose) bone.quaternion.copy(pose);
      spin.updateMatrixWorld(true);
      const fwd = new THREE.Vector3(0,0,1).applyQuaternion(spin.quaternion);
      const side = new THREE.Vector3(1,0,0).applyQuaternion(spin.quaternion);
      if (s.kind === 'big' && s.foot) {
        const [lift,step,lean] = poseAt(t,[[0,0,0,0],[425,.265,.137,-.12],[535,0,.025,.24],[670,0,.025,.12],[1050,0,0,0]]);
        worldRotation(find('Waist'),side,lean);
        const goal = s.foot.clone().addScaledVector(UP,lift).addScaledVector(fwd,step);
        reach(find('L_Thigh'),find('L_Calf'),find('L_Foot'),goal,fwd);
        // Counter ankle pitch so the sole meets the ground at contact.
        const foot=find('L_Foot');
        if (foot && s.footQ) {
          const pitch=Q().setFromAxisAngle(side,-lift*.72);
          foot.quaternion.copy(foot.parent.getWorldQuaternion(Q()).invert().multiply(pitch.multiply(s.footQ)));
          foot.updateWorldMatrix(false,true);
        }
      } else if (s.hand) {
        const [lift,ext,lean,bank] = poseAt(t,[[0,0,0,0,0],[225,-.23,.14,.48,-.06],[470,.31,-.11,-.34,.08],[650,.13,.37,.29,-.09],[820,.07,.24,.17,-.05],[1040,0,0,0,0]]);
        worldRotation(find('Waist'),side,lean);
        const goal = s.hand.clone().addScaledVector(UP,lift).addScaledVector(fwd,ext).addScaledVector(side,bank);
        reach(find('R_Upperarm'),find('R_Forearm'),find('R_Hand'),goal,side.clone().addScaledVector(UP,.35));
        rock.visible = t>=205 && t<s.def.cue;
        if (rock.visible) rock.position.copy(find('R_Hand').getWorldPosition(V())).addScaledVector(UP,-.016);
      }
    }
    if (s.elapsed >= s.def.ms) {
      resetSignature();
      delete slot.dataset.signature;
    }
  }
  const actions = new Map();
  const spin = new THREE.Group(), feet = new THREE.Group();
  function dispose() {
    if (disposed) return;
    disposed = true;
    slot.classList.remove('has-model');
    delete slot.dataset.modelClip;
    delete slot.dataset.signature;
    if (rock) { rock.geometry.dispose(); rock.material.dispose(); scene?.remove(rock); rock=null; }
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
      if (!resized && !mixer && !signature && slot.classList.contains('has-model')) return;
      if (signature) animateSignature(dt);
      else if (mixer) {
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
    gltf.scene.traverse(o => { if (o.isBone) bones.set(o.name,o); });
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
        if (!['idle', 'hurt', 'slash', 'fall', 'shoot'].includes(name) || clip.duration <= 0) continue;
        const action = mixer.clipAction(clip);
        if (name !== 'idle') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
        actions.set(name, action);
      }
      if (actions.size === 0) mixer = null;
    }
    tick();
    return !disposed;
  }).catch(() => { dispose(); return false; });
  return { tick, dispose, ready, playSignature, screenAnchor, setDefeated: () => { defeated = true; } };
}
