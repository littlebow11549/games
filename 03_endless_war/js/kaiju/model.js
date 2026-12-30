import { carveBeast } from '../world/beast-detail.js';
import { useBattleFoe } from '../world/rig-policy.js';
import { finishCast } from '../world/cinematic.js';
import { refineSkin, rig4 } from '../world/rig4-weights.js';
import { auditOn, detailMaterial } from '../world/scene-audit.js';
import { readDetail } from '../world/scene-trim.js';
import { poseBridge } from '../world/pose-transition.js';
import { auditMotion } from '../world/hero-pose.js';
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
function samplePose(time, keys, continuous) {
  const i = keys.findIndex(k => time <= k[0]);
  if (i <= 0) return keys[i < 0 ? keys.length - 1 : 0].slice(1);
  const a = keys[i-1], b = keys[i], t = THREE.MathUtils.smoothstep(time, a[0], b[0]);
  if (!continuous) return a.slice(1).map((v,k) => THREE.MathUtils.lerp(v,b[k+1],t));
  // Preserve velocity through intermediate points on the same arc. Keep
  // stops at extrema and use each key's actual time, including strike cues.
  const span=b[0]-a[0], u=(time-a[0])/span;
  const tangent=(j,k)=>{
    const left=keys[j-1], mid=keys[j], right=keys[j+1];
    if (!left || !right) return 0;
    const rise=(mid[k]-left[k])/(mid[0]-left[0]);
    const fall=(right[k]-mid[k])/(right[0]-mid[0]);
    return rise*fall<=0 ? 0 : 2*rise*fall/(rise+fall);
  };
  return a.slice(1).map((v,k)=>THREE.MathUtils.lerp(v,b[k+1],t)+
    span*u*(1-u)*((1-u)*tangent(i-1,k+1)-u*tangent(i,k+1)));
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
function reach(a,b,c,target,pole,previous) {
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
  if(previous){
    // Transport the prior bend onto the next reach plane. This prevents a
    // pole crossing at the top of the throw from reversing the elbow.
    const p=previous.clone().addScaledVector(line,-previous.dot(line));
    if(p.lengthSq()>1e-5)bend.normalize().lerp(p.normalize(),.72);
    previous.copy(bend).normalize();
  }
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

// Retain the approved painted base color; add separate micro-surface and
// reflectance at render time without touching the exported skeleton/UVs.
function refineMaterial(material, gpu, bird) {
  if (!material?.isMeshStandardMaterial || !material.map || material.emissiveMap) return;
  material.map.anisotropy = Math.min(8, gpu.capabilities?.getMaxAnisotropy?.() ?? 1);
  material.roughness = .84;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
#include <map_fragment>
#ifdef USE_MAP
vec3 baseEW = diffuseColor.rgb;
float warmthEW = smoothstep(.03,.25,baseEW.r-baseEW.b);
float goldEW = warmthEW*smoothstep(.0,.17,baseEW.g-baseEW.b)*smoothstep(.045,.14,baseEW.g);
vec2 stripEW = vMapUv * vec2(1330.0,470.0);
float bandEW = .5 + .5*sin(stripEW.x + sin(stripEW.y*.21)*2.0 + stripEW.y*.52);
float detailEW = (bandEW-.5)*.16*(1.0-smoothstep(.6,2.8,fwidth(stripEW.x)));
${bird ? 'diffuseColor.rgb *= 1.0 + detailEW; diffuseColor.rgb += warmthEW*vec3(.037,.012,-.012);'
        : 'diffuseColor.rgb = mix(baseEW*vec3(.82,.88,1.0),baseEW*vec3(1.13,.997,.84),warmthEW); diffuseColor.rgb *= 1.0 + detailEW*mix(1.0,.38,goldEW);'}
#endif
`).replace('#include <roughnessmap_fragment>', `
#include <roughnessmap_fragment>
#ifdef USE_MAP
roughnessFactor = ${bird ? 'mix(.83,.53,warmthEW)' : 'mix(.91,.44,goldEW)'};
#endif
`).replace('#include <metalnessmap_fragment>', `
#include <metalnessmap_fragment>
#ifdef USE_MAP
metalnessFactor = ${bird ? '0.025*warmthEW' : '.42*goldEW'};
#endif
`);
  };
  material.customProgramCacheKey = () => bird ? 'ew-feather-detail' : 'ew-fur-and-bronze';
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
  const continuous=useBattleFoe() && !reduce;
  const poseAt=(time,keys)=>samplePose(time,keys,continuous);
  const player = deps.side === 'player';
  if (player && !['zhuyan', 'xiangliu', 'kui', 'paoxiao', 'zhulong'].includes(slug)) return null;
  const key = player ? 'bifang' : slug;
  const art = Object.hasOwn(ART, key) ? ART[key] : null;
  if (!art || !slot) return null;
  const makeRenderer = deps.makeRenderer ?? (() => new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }));
  const load = deps.load ?? (url => new GLTFLoader().loadAsync(url));
  let renderer, scene, camera, canvas, mixer, gltf, frameWidth, frameHeight, disposed = false;
  const candidate=deps.candidate ?? (auditMotion||rig4);
  let bridge;
  let defeated = false, activeAction, signature = null, rock, mineral;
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
    bridge?.start(.085); bridge?.restore();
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
        const base = new THREE.MeshStandardMaterial({color:0x80624b,roughness:.98});
        rock = new THREE.Mesh(new THREE.IcosahedronGeometry(.091,0),mineral ? detailMaterial(base,'basalt',mineral,.62) : base);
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
      if (candidate && s.wings) for (const [bone,q] of s.wings) bone.quaternion.copy(q);
      mixer?.update(dt/1000);
      if(candidate){
        s.wings??=['bone_10','bone_22'].map(find).filter(Boolean).map(bone=>[bone,Q()]);
        for(const [bone,q] of s.wings) q.copy(bone.quaternion);
      }
      const [dip,dart,pitch] = poseAt(t, s.kind === 'big'
        ? [[0,0,0,0],[225,-.15,-.026,.19],[390,-.09,-.014,.14],[480,.006,.075,-.17],[610,.027,.055,-.08],[795,0,.016,-.02],[1050,0,0,0]]
        : [[0,0,0,0],[190,-.035,-.025,.08],[320,.018,.065,-.10],[515,0,.025,0],[760,0,0,0]]);
      spin.position.set(dart,dip,0);
      spin.rotation.x=pitch;
      spin.updateMatrixWorld(true);
      const [flap] = poseAt(t,s.kind === 'big'
        ? [[0,0],[225,-.34],[390,-.25],[480,.47],[590,.34],[785,.08],[1050,0]]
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
        const [lift,step,lean] = poseAt(t,[[0,0,0,0],[205,.10,.042,-.16],[425,.31,.146,-.18],[499,.15,.086,.035],[535,0,.025,.34],[610,0,.025,.25],[770,0,.019,.07],[1050,0,0,0]]);
        worldRotation(find('Waist'),side,lean);
        const [arm] = poseAt(t,[[0,0],[425,.35],[535,-.23],[720,-.11],[1050,0]]);
        worldRotation(find('L_Upperarm'),side,arm);
        worldRotation(find('R_Upperarm'),side,arm*.78);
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
        reach(find('R_Upperarm'),find('R_Forearm'),find('R_Hand'),goal,side.clone().addScaledVector(UP,.35),candidate?(s.elbow??=V()):null);
        rock.visible = t>=205 && t<s.def.cue;
        if (rock.visible) rock.position.copy(find('R_Hand').getWorldPosition(V())).addScaledVector(UP,-.016);
      }
    }
    if (s.elapsed >= s.def.ms) {
      bridge?.start(.12);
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
      const wasSignature=!!signature;
      if (signature) {
        bridge?.restore();
        animateSignature(dt);
      }
      else if (mixer) {
        const state = defeated ? 'fall' : slot.classList.contains('hit') ? 'hurt' : (slot.classList.contains('lunge-c') || slot.classList.contains('lunge-p')) ? 'slash' : 'idle';
        const action = actions.get(state) ?? actions.get('idle');
        if (action && action !== activeAction) {
          slot.dataset.modelClip = action.getClip().name;
          if(bridge){
            if(activeAction)bridge.start(.095);
            bridge.restore();
            mixer.stopAllAction();
            action.reset().setEffectiveWeight(1).play();
          } else {
            activeAction?.fadeOut(.12);
            action.reset().setEffectiveWeight(1).fadeIn(.12).play();
          }
          activeAction = action;
        }
        bridge?.restore(); mixer.update(dt / 1000);
      }
      bridge?.render(wasSignature&&!signature?0:dt/1000);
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
    const stone = key==='zhuyan' && auditOn() ? readDetail('basalt') : null;
    const [loaded, tile] = await Promise.all([load(url.href),stone]);
    mineral = tile;
    if (disposed) { disposeTree(loaded.scene); return false; }
    gltf = loaded;
    refineSkin(gltf.scene,art.file);
    gltf.scene.traverse(o => {
      if (o.isBone) bones.set(o.name,o);
      if (o.isMesh && slug === 'zhuyan') for (const mat of [].concat(o.material ?? [])) refineMaterial(mat,renderer,player);
    });
    carveBeast(gltf.scene,key);
    finishCast(gltf.scene,key);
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
    scene.add(spin, new THREE.HemisphereLight(0xe1ebff, 0x59473f, slug === 'zhuyan' ? 1.30 : 1.9));
    const keyLight = new THREE.DirectionalLight(0xffddad, 2.25);
    keyLight.position.set(-3, 4, 4); scene.add(keyLight);
    const cool = new THREE.DirectionalLight(0x91c9ff, slug === 'zhuyan' ? 1.55 : 1.05);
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
    if(candidate && mixer)bridge=poseBridge(spin,spin);
    tick();
    return !disposed;
  }).catch(() => { dispose(); return false; });
  return { tick, dispose, ready, playSignature, screenAnchor, setDefeated: () => { defeated = true; } };
}
