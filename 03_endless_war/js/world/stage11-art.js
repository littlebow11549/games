import { useBattleFoe } from './rig-policy.js';
import { carveBeast } from './beast-detail.js';
import { tailorActor } from './hero-detail.js';
import { refineProp } from './prop-detail.js';
import { finishCast } from './cinematic.js';
import { refineSkin, rig4 } from './rig4-weights.js';
import { auditOn, detailMaterial } from './scene-audit.js';
import { auditSource } from './terrain-art.js';
import { startPose, soleSamples, supportFoot } from './pose-transition.js';
import { battleProfile, battleArcs, strideStart, battleMoves, battleHeading, repairHeroSkin, releasedMotion, auditMotion, capturePose, discardPose, advancePose, polishMotion, settleMazeActor } from './hero-pose.js';
import { lightHero, spiritInk } from '../combat/spirit-effects.js';
import { castClips,castCue } from './cast-motion.js';
// Optional 1-1 visual layer. The dungeon, collision, input and combat still own gameplay.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';
import { ASSETS } from '../core/assets.js';
import { prepareMirrorArt } from './mirror-depths.js';
import { warmTerrain } from './terrain-maps.js';
import { equipThunderSpear, updateThunderSpear } from './hero-spear.js';
import { RUN_PACE, guardRun, mountShield, rockCue, updateShield } from './rock-rig.js';
import { retargetZhuyan, fitZhuyan, groundZhuyan } from './zhuyan-maze-art.js';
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
  if (!loading.has(key)) loading.set(key, loader.loadAsync(urlOf(key)).then(data=>{
    refineSkin(data.scene,key);
    if (/^model0[1-6]/.test(key)) data.scene.traverse(o=>{
      if (!o.isMesh) return;
      for (const mat of [o.material].flat()) {
        if(mat.map) mat.map.anisotropy=4;
        if(mat.normalMap) mat.normalMap.anisotropy=2;
      }
    });
    return data;
  }).catch(e => {
    loading.delete(key);
    console.warn('Level art fallback: ' + key, e);
    return null;
  }));
  return loading.get(key);
}
const mazeActions = {
  model04: {
    hash: '80c97db25ee6fecf3ed6609a1698d720437142031a781c39b7d4555d5ef0c8b3',
    names: ['idle','run','chop','day_shield','night_veil','revive_prayer','hit_to_body_01','football_save'],
  },
  model05: {
    hash: '03f47289da12932a7ee5644f35c41f415af338931317f82626f93be43efafb1f',
    names: ['shoot','tide_cast','tide_glide','hit_to_body_01','football_save'],
  },
};
async function rotationClips(model, key, suffix, names, signal) {
  const motion = new URL(key+'-'+suffix+'.json', home);
  motion.search = new URL(import.meta.url).search;
  const r=await fetch(motion,{signal});
  if (!r.ok) throw new Error('Maze motion HTTP ' + r.status);
  const spec=await r.json();
  const bones=new Map();
  model.scene.traverse(o=>{if(o.isBone) bones.set(o.name.replace(/^mixamorig:?/i,''),o.name);});
  if (bones.size!==65 || spec.schema!==1 || spec.translationChannels!==0
    || spec.targetSha256!==mazeActions[key].hash || !Array.isArray(spec.clips)
    || spec.clips.length!==names.length) throw new Error('Invalid maze motion inputs for '+key);
  const seenClips=new Set();
  return spec.clips.map(c=>{
    if (!names.includes(c.name) || seenClips.has(c.name) || !Array.isArray(c.times)
      || c.times.length<2 || c.times[0]!==0 || !Array.isArray(c.tracks) || c.tracks.length!==22
      || !c.times.every((t,i)=>Number.isFinite(t)&&(i===0||t>c.times[i-1]))) throw new Error('Invalid maze clip');
    seenClips.add(c.name);
    const seen=new Set(), tracks=c.tracks.map(t=>{
      if (!bones.has(t.joint) || seen.has(t.joint) || !Array.isArray(t.values) || t.values.length!==c.times.length*4)
        throw new Error('Invalid maze joint track');
      for(let i=0;i<t.values.length;i+=4) {
        if(Math.abs(Math.hypot(...t.values.slice(i,i+4))-1)>.002 || !t.values.slice(i,i+4).every(Number.isFinite))
          throw new Error('Invalid maze rotation');
      }
      seen.add(t.joint);
      return new THREE.QuaternionKeyframeTrack(bones.get(t.joint)+'.quaternion',c.times,t.values);
    });
    return new THREE.AnimationClip(c.name,c.times.at(-1),tracks);
  });
}
export function heroArt(key, id) {
  if (key === 'model04') return moonMazeArt();
  if (key === 'model05') return hailanPlayerArt();
  if (key === 'model06') return shipoArt();
  return /^model0[1-6]$/.test(key) && ASSETS[key]?.status==='ready' ? load(key) : Promise.resolve(null);
}
/** Null while his model is not registered as ready. The shell is optional, the body is not. */
async function shipoArt() {
  if (ASSETS.model06?.status !== 'ready') return null;
  const [body, shell] = await Promise.all([load('model06'), load('model06-shield')]);
  return body && { ...body, mazeStyle:'rock', shell:shell?.scene };
}
let moonLoading;
function moonMazeArt() {
  if(!moonLoading) moonLoading=load('model04').then(async model=>{
    let bones=0;
    model?.scene.traverse(o=>{if(o.isBone) bones++;});
    if(bones!==65) {moonLoading=undefined;return null;}
    return attachMazeActions(model,'model04','moon',[]);
  });
  return moonLoading;
}
let hailanLoading, hailanPlayerLoading;
export function hailanMazeArt() {
  if (!hailanLoading) hailanLoading=load('model05').then(async model=>{
    if(!model) {hailanLoading=undefined;return null;}
    const animations=await rotationClips(model,'model05','locomotion',['idle','run']);
    return {...model,animations,mazeStyle:'sea'};
  }).catch(e=>{hailanLoading=undefined;console.warn('Hailan maze art fallback',e);return null;});
  return hailanLoading;
}
function hailanPlayerArt() {
  if(!hailanPlayerLoading) hailanPlayerLoading=hailanMazeArt().then(model=>{
    if(!model) {hailanPlayerLoading=undefined;return null;}
    return attachMazeActions(model,'model05','sea',model.animations);
  });
  return hailanPlayerLoading;
}
async function attachMazeActions(model,key,mazeStyle,original) {
  const actions=await rotationClips(model,key,'maze-actions',mazeActions[key].names).catch(e=>{
    console.warn('Maze motion fallback: '+key,e);
    return null;
  });
  return {...model,animations:actions ? [...original,...actions] : original,mazeStyle,mazeActions:!!actions};
}
// Only the non-preview Hailan player requests this optional solo cast.
// Attach it after the normal mesh and actions; even a hanging request
// cannot hold the 3D actor, the old combat art, or 2-1 escort initialization.
let tidalLoading;
function loadTidalClip(data) {
  if(!tidalLoading) {
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),3500);
    tidalLoading=rotationClips(data,'model05','tidal-cry',['tidal_cry'],controller.signal).catch(e=>{
      console.warn('Hailan tidal motion fallback',e);
      return [];
    }).finally(()=>clearTimeout(deadline));
  }
  return tidalLoading;
}
function fitMazeBody(model, meters) {
  // Skinned precise bounds need a fresh bind inverse, before and after fit.
  // Use the existing maze cast's 1.32 scene units per configured meter.
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model,true), height=box.max.y-box.min.y;
  if (!(height>.01 && Number.isFinite(height) && Number.isFinite(meters) && meters>0)) return false;
  model.scale.multiplyScalar((meters*1.32)/height);
  model.updateMatrixWorld(true);
  box.setFromObject(model,true);
  model.position.y-=box.min.y;
  model.updateMatrixWorld(true);
  return true;
}
export function mountHailanEscort(data, root, meters) {
  if (data?.mazeStyle!=='sea') return null;
  const model=clone(data.scene);
  if (!fitMazeBody(model,meters)) return null;
  model.name='HailanEscortModel';
  lightHero({model},spiritInk.hailan);
  setMeshFlags(model,()=>true);
  root.add(model);
  const mixer=new THREE.AnimationMixer(model);
  const idle=castClips(data.scene,model,'hailan',limbSolver).find(c=>c.name==='idle');
  mixer.clipAction(idle||data.animations.find(c=>c.name==='idle')).play();
  mixer.update(0);
  return {model,mixer,dispose(){
    mixer.stopAllAction(); mixer.uncacheRoot(model); model.removeFromParent();
    model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});
  }};
}
export async function levelArt(id) {
  if (!stageAsset[id]) return {};
  const [stage, prop_nestcore] = await Promise.all([
    load(stageAsset[id]), id === '1-1' ? load('prop_nestcore') : null,
  ]);
  return { stage, prop_nestcore };
}
// Warm only the models used in this dungeon. Reuse the parsed GLBs when
// spawning waves, including on retries. Failed reads must surface in Loading.
const warmedEnemies = new Map();
export const xiangliuArt = () => load('beast02');
export async function prepareStageArt(id, party = []) {
  const actors = ['model01','model02','model03','enemy01','enemy02','enemy03','enemy04'];
  if (id === '1-1') actors.push('enemy06', 'prop_nestcore');
  if (id === '1-2') actors.push('enemy05', 'enemy07', 'enemy09', 'beast01');
  if (id === '2-1' || id === '2-2') actors.push('enemy05','enemy06','enemy07','enemy09');
  if (id === '3-1' || id === '3-2') actors.push('enemy05','enemy06','enemy07','enemy09');
  if (id === '6-1') actors.push('enemy05','enemy06','enemy07','enemy09');
  if (id === '4-1' || id === '4-2' || id === '5-1' || id === '5-2') actors.push('enemy05','enemy06','enemy07','enemy09');
  // Never enter a fight with an invisible actor. Use the loading screen's retry.
  const bodies=[];
  if (id==='2-1' || id==='2-2') {
    bodies.push(moonMazeArt(),id==='2-2' ? hailanPlayerArt() : hailanMazeArt());
    if (id==='2-2') actors.push('beast02');
  }
  if (id==='3-1') bodies.push(moonMazeArt(),hailanPlayerArt());
  if (id==='4-1' || id==='4-2' || id==='5-1' || id==='5-2') bodies.push(moonMazeArt());
  if ((id==='4-1' || party.includes('shipo')) && ASSETS.model06?.status==='ready') bodies.push(shipoArt());
  if (stageAsset[id]) actors.push(stageAsset[id]);
  const surfaces = Promise.all([warmTerrain(id), id==='6-1' && prepareMirrorArt()]);
  await Promise.all([surfaces, ...actors.map(async key => {
    const data = await load(key);
    if (!data) throw new Error('Could not load ' + key);
    if (key.startsWith('enemy')) warmedEnemies.set(key,data);
  })]);
  if ((await Promise.all(bodies)).some(model=>!model)) throw new Error('Could not load the stage party');
}
let zhuyanMaze;
function loadZhuyanMaze() {
  if (!zhuyanMaze) zhuyanMaze=Promise.all([load('beast01'),load('beast01-maze')])
    .then(([legacy, native])=>{
      if (!legacy || !native) { zhuyanMaze=undefined; return legacy; }
      try {
        return {...native, animations:retargetZhuyan(legacy,native), mazeZhuyan:true, legacy};
      } catch(e) {
        zhuyanMaze=undefined;
        console.warn('Zhu Yan maze motion fallback',e);
        return legacy;
      }
    });
  return zhuyanMaze;
}
export async function mountSummon(root) {
  const data = await load('beast01');
  if (!root.parent || !data) return;
  const model = clone(data.scene);
  model.scale.setScalar(2.4 / enemyClips.beast01[3]);
  const materials = [];
  model.traverse(node => {
    if (!node.isMesh) return;
    const tint = src => {
      const mat = src.clone();
      mat.emissive?.setHex(0x145a88);
      mat.transparent = true;
      mat.opacity = .85;
      materials.push(mat);
      return mat;
    };
    node.material = Array.isArray(node.material) ? node.material.map(tint) : tint(node.material);
  });
  carveBeast(model,'zhuyan');
  finishCast(model,'zhuyan');
  model.name = 'SummonedZhuyan';
  root.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const clip = data.animations.find(a => a.name === 'slash');
  const action = clip && mixer.clipAction(clip);
  action?.setLoop(THREE.LoopOnce, 1);
  root.userData.spirit = { mixer, action };
  root.addEventListener('removed', () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    for (const mat of materials) mat.dispose();
    model.traverse(node => node.skeleton?.dispose());
  });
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
  if (!stage.roomArt) return;
  stage.roomArtMixer?.stopAllAction();
  stage.roomArtMixer?.uncacheRoot(stage.roomArt);
  stage.roomArt.removeFromParent();
}
function keepLocomotionInPlace(clip, model) {
  const a = clip.clone();
  let hips = null;
  model.traverse(o => { if (o.isBone && /hips$/i.test(o.name)) hips = o; });
  for (const t of a.tracks) {
    if (!/hips\.position$/i.test(t.name) || t.getValueSize() !== 3) continue;
    const x = hips?.position.x ?? t.values[0], z = hips?.position.z ?? t.values[2];
    for (let i = 0; i < t.values.length; i += 3) { t.values[i] = x; t.values[i+2] = z; }
  }
  return a;
}
function limbSolver(model, rootQ) {
  const q = THREE.Quaternion, axisY = new THREE.Vector3(0,1,0);
  const pos = o => model.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  function pointBone(bone, current, goal) {
    const turn = new q().setFromUnitVectors(current.normalize().applyQuaternion(rootQ),goal.normalize().applyQuaternion(rootQ));
    const parentQ = bone.parent.getWorldQuaternion(new q());
    bone.quaternion.copy(parentQ.clone().invert().multiply(turn).multiply(parentQ).multiply(bone.quaternion));
    bone.updateWorldMatrix(false,true);
  }
  function solve([upper,lower,hand], target, pole, wristTip) {
    const shoulder = pos(upper), elbow = pos(lower), before = pos(hand);
    const u = elbow.distanceTo(shoulder), v = before.distanceTo(elbow);
    const ray = target.clone().sub(shoulder);
    const d = THREE.MathUtils.clamp(ray.length(), Math.abs(u-v)+.018, u+v-.017);
    ray.normalize();
    const e = (u*u-v*v+d*d)/(2*d);
    const side = pole.clone().addScaledVector(ray,-pole.dot(ray)).normalize();
    const bend = shoulder.clone().addScaledVector(ray,e).addScaledVector(side,Math.sqrt(Math.max(0,u*u-e*e)));
    const wrist = shoulder.clone().addScaledVector(ray,d);
    pointBone(upper,elbow.sub(shoulder),bend.clone().sub(shoulder));
    const newElbow = pos(lower);
    pointBone(lower,pos(hand).sub(newElbow),wrist.clone().sub(newElbow));
    const handY = axisY.clone().applyQuaternion(hand.getWorldQuaternion(new q())).applyQuaternion(rootQ.clone().invert());
    pointBone(hand,handY,wristTip ?? wrist.clone().sub(newElbow));
  }
  return { pos, solve };
}
// Bake actor-local IK once per rig. The simulation root and hitboxes stay put.
function makeBasicAttackClips(hero, model, review) {
  const caster = hero.id === 'baizhi';
  if (!['weiyan','shenting'].includes(hero.id) && !(caster && review)) return [];
  const bones = new Map();
  model.traverse(o => { if (o.isBone) bones.set(o.name.replace(/^mixamorig:?/i, ''), o); });
  const arms = ['Left','Right'].map(side => ['Arm','ForeArm','Hand'].map(key => bones.get(side + key)));
  const spine = bones.get('Spine1'), chest = bones.get('Spine2');
  if (!spine || !chest || arms.flat().some(b => !b)) return [];
  const fingers = ['Left','Right'].map(side => ['Index','Middle','Ring','Pinky'].map(
    finger => [1,2,3,4].map(j => bones.get(side+'Hand'+finger+j))).filter(chain => chain.every(Boolean)));
  const hips = bones.get('Hips');
  const legs = ['Left','Right'].map(side => ['UpLeg','Leg','Foot'].map(key => bones.get(side + key)));
  const brace = review && hips && legs.flat().every(Boolean);
  const drivenFingers = caster ? [] : hero.id === 'shenting' ? fingers[0] : fingers.flat();
  const keys = [spine, chest, ...(brace ? legs.flat() : []), ...arms.flat(), ...drivenFingers.flatMap(chain=>chain.slice(0,3))], bind = new Map(keys.map(b => [b,b.quaternion.clone()]));
  // Work in actor-local +Z, irrespective of world yaw or character scale.
  const rootQ = model.getWorldQuaternion(new THREE.Quaternion());
  const {pos, solve} = limbSolver(model,rootQ);
  const pulse = (phase, a, b, c) => Math.max(0, Math.min((phase-a)/(b-a), (c-phase)/(c-b), 1));
  const smooth = x => x*x*(3-2*x);
  const sampleTimes = Array.from({length:25},(_,i)=>i/24);
  const vector = (x,y,z) => new THREE.Vector3(x,y,z);
  const q = THREE.Quaternion, axisX = vector(1,0,0), axisY = vector(0,1,0);
  const mix = THREE.MathUtils.lerp;

  function closeFingers(side, strength) {
    const hand = arms[side][2], n = vector(0,0,side === 0 ? -1 : 1);
    n.applyQuaternion(hand.getWorldQuaternion(new q())).applyQuaternion(rootQ.clone().invert());
    for(const chain of fingers[side]) for(let j=0;j<3;j++) {
      const bone = chain[j], forward = pos(chain[j+1]).sub(pos(bone)).normalize();
      const rotation = new q().setFromAxisAngle(
        vector(0,0,0).crossVectors(forward,n).normalize(),[.62,.78,.47][j]*strength);
      const pq = bone.parent.getWorldQuaternion(new q());
      bone.quaternion.premultiply(pq.clone().invert().multiply(rootQ).multiply(rotation).multiply(rootQ.clone().invert()).multiply(pq));
      bone.updateWorldMatrix(false,true);
    }
  }
  // Lower the pelvis into the supporting foot. Solve both legs back to
  // their planted ankles and preserve the original sole orientation.
  const rest = brace && hips.position.clone();
  const ankles = brace && legs.map(([, ,foot]) => ({ p:pos(foot), q:foot.getWorldQuaternion(new q()) }));
  function stance(sign, drive, draw, power) {
    const delta = vector(sign*.036*draw, -.048-.055*draw-.066*power, drive*.093-draw*.045);
    const origin = hips.parent.worldToLocal(model.localToWorld(delta));
    const zero = hips.parent.worldToLocal(model.localToWorld(vector(0,0,0)));
    hips.position.copy(rest).add(origin.sub(zero));
    hips.updateWorldMatrix(true,true);
    legs.forEach((leg,i) => {
      const foot=leg[2], dir=i ? -1 : 1;
      const goal=ankles[i].p.clone().add(vector(dir*.105,0,dir*sign*.138));
      solve(leg,goal,vector(.23*dir,0,1));
      foot.quaternion.copy(foot.parent.getWorldQuaternion(new q()).invert().multiply(ankles[i].q));
    });
  }
  function make(name, striking, finisher, gather=false) {
    const translations = [];
    const values = new Map(keys.map(b => [b,[]]));
    const sign = striking === 0 ? 1 : -1, opposite = -sign;
    const spear = hero.id === 'shenting';
    for (const t of sampleTimes) {
      for(const b of keys)b.quaternion.copy(bind.get(b));
      model.updateWorldMatrix(true,true);
      const draw = gather ? smooth(pulse(t,0,.57,.85)) : smooth(pulse(t,0,.17,.34));
      const drive = gather ? smooth(pulse(t,.55,.97,1.3)) : smooth(pulse(t,.17,finisher ? .46 : .39,.86));
      if (brace) {
        stance(sign,drive,draw,finisher ? drive : 0);
        translations.push(...hips.position.toArray());
      }
      // Pull back visibly, then snap/chase straight through the target line.
      const yaw = -sign * (review ? (finisher ? .59 : .43)*drive - .34*draw : (finisher ? .34 : .26)*drive - .18*draw);
      const lean = (spear ? .095 : .14)*drive - .025*draw;
      for(const [bone,factor] of [[spine,.57],[chest,.43]]) {
        const target = new q().setFromAxisAngle(axisY,yaw*factor)
          .multiply(new q().setFromAxisAngle(axisX,lean*factor));
        const pq = bone.parent.getWorldQuaternion(new q());
        const local = pq.clone().invert().multiply(rootQ).multiply(target).multiply(rootQ.clone().invert()).multiply(pq);
        bone.quaternion.premultiply(local);
        bone.updateWorldMatrix(false,true);
      }
      if (caster) {
        const lift = gather ? .47*draw : .10*draw;
        // Open palms spiral inward, then push the foxfire out together.
        for (let i=0;i<2;i++) {
          const side=i ? -1 : 1, lead = i===striking || finisher;
          const extension = lead ? drive : .27*drive;
          solve(arms[i],vector(side*(.29+.21*draw-.17*extension),
            1.01+lift+(lead ? .26 : .12)*drive,.17+.42*extension),
            vector(side*.8,-1,-.1),vector(-side*.21,.76,.49));
        }
      } else if(spear) {
        // Front hand drives the spear; off hand follows behind the grip without
        // popping to the wrong side. The existing prop stays on the left hand.
        solve(arms[0],vector(mix(.35,.27,drive),1.17+.12*drive+(review && finisher ? .25*draw : 0),.16-.11*draw+(review ? .48 : .36)*drive),vector(.82,-1,-.10),vector(.26,-.37,.84));
        solve(arms[1],vector(-.13+.16*drive,1.18+.02*drive,.17+.22*drive),vector(-.82,-1,-.10),vector(.71,-.2,.68));
        closeFingers(0,.78);
      } else {
        const height = finisher ? 1.14+.21*drive+(review ? .10*drive-.24*draw : 0) : 1.15+.17*drive;
        solve(arms[striking],vector(sign*(.25-.105*drive+.08*draw+(review && striking===0 ? .21*draw-.14*drive : 0)),height,.20-.18*draw+.34*drive),
          vector(sign*.86,-1,-.08));
        solve(arms[1-striking],vector(opposite*.21,1.22+.05*draw,.22-.07*drive),vector(opposite*.74,-1,.02),vector(-opposite*.30,.72,.64));
        closeFingers(striking,.78+.22*drive);
        closeFingers(1-striking,.69);
      }
      for(const b of keys) values.get(b).push(...b.quaternion.toArray());
    }
    for(const b of keys)b.quaternion.copy(bind.get(b));
    if (brace) hips.position.copy(rest);
    model.updateWorldMatrix(true,true);
    const tracks = keys.map(b => new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',sampleTimes,values.get(b)));
    if (brace) tracks.push(new THREE.VectorKeyframeTrack(hips.name+'.position',sampleTimes,translations));
    return new THREE.AnimationClip(name,1,tracks);
  }
  const casts = review ? [make('link_cast',caster || hero.id==='shenting' ? 0 : 1,true,true)] : [];
  if (caster) return [...casts,make('fox_left',0,false),make('fox_right',1,false),make('fox_release',0,true)];
  return hero.id === 'shenting'
    ? [...casts,make('spear_thrust',0,false),make('spear_drive',0,true)]
    : [...casts,make('punch_right',1,false),make('punch_left',0,false),make('punch_finish',1,true)];
}
const heroCue = (hero, cue) => {
  const caster = hero.id === 'baizhi';
  const rig=hero.mesh.userData.artHero;
  if (rig?.battle && hero.id==='weiyan' && cue?.name==='dodge')return ['flame_step',0,1,.083];
  if (rig?.battle && cue?.skill==='spin_aoe')return ['flame_roundhouse',0,1,.085];
  if (rig?.animatedMaze) {
    const action=castCue(cue);
    return action ? [action,0,1,action==='invoke'?.085:.042] : null;
  }
  const enhanced=rig?.review && rig.clips.has('link_cast');
  if (enhanced) {
    if (cue?.name==='ult') return ['link_cast',0,1,.068];
    if (caster && cue?.name==='attack') return [cue.step===2?'fox_release':cue.step?'fox_right':'fox_left',0,1,.04];
    if (cue?.name==='tag' || cue?.name==='skill' && cue.skill!=='dash_burst') {
      return [caster?'fox_release':hero.id==='shenting'?'spear_drive':'punch_finish',0,1,.04];
    }
  }
  switch(cue?.name) {
    // Crop out multi-second stock anticipation/recovery; preserve the expressive beat.
    case 'attack':
      if (caster) return ['shoot', .54 + .07 * (cue.step % 3), 1.37, .045];
      if (hero.id === 'weiyan') return [cue.heavy ? 'punch_finish' : cue.step % 2 ? 'punch_left' : 'punch_right',0,1,.043];
      if (hero.id === 'shenting') return [cue.heavy ? 'spear_drive' : 'spear_thrust',0,1,.047];
      return ['chop',1.91,2.82,.04];
    case 'skill': return caster ? ['shoot', .39, 1.66, .065]
      : cue.skill === 'dash_burst' ? ['run', 0, .57, .055] : ['chop', 1.52, 2.97, .05];
    case 'dodge': return ['football_save', .45, 1.57, .04];
    case 'hurt': return ['hit_to_body_01', .03, .61, .045];
    case 'tag': return caster ? ['shoot', .56, 1.52, .055] : ['chop', 1.9, 2.89, .05];
    case 'ult': return caster ? ['shoot', .41, 1.68, .075] : ['chop', 1.19, 3.33, .07];
    default: return null;
  }
};
// Map actual game art cues to available rotation sidecars; game logic stays authoritative.
function mazeCue(style,cue) {
  if (!cue) return null;
  if (style==='rock') return rockCue(cue);
  let clip;
  if(cue.name==='attack') clip=style==='moon' ? castCue(cue) : 'shoot';
  if(cue.name==='hurt') clip='hit_to_body_01';
  if(cue.name==='dodge') clip='football_save';
  if(cue.name==='skill' || cue.name==='tag') {
    clip=style==='moon' ? ({party_barrier:'day_shield',debuff_dome:'night_veil'})[cue.skill]
      : ({dash_wave:'tide_cast',glide_volley:'tide_glide'})[cue.skill];
  }
  if(cue.name==='ult' && style==='moon' && cue.miracle) clip='revive_prayer';
  return clip ? [clip,0,Infinity,.07] : null;
}
export function enableHero(hero, data, review = false, motion = false, candidate = releasedMotion) {
  const m = hero.mesh;
  const cached = m.userData.artHero;
  if (data && cached && cached.review !== review) {
    cached.mixer.stopAllAction();
    discardPose(cached);
    for (const clip of makeBasicAttackClips(hero,cached.model,review)) cached.clips.set(clip.name,clip);
    if(cached.profile)cached.arcs=battleArcs(hero.id,cached.clips);
    cached.review=review;
    cached.current=cached.mode=cached.cue=null;
  }
  if (!m.userData.artHero && data) {
    const model = clone(data.scene);
    if (data.mazeStyle && !fitMazeBody(model,hero.def.stats.height)) return;
    if (candidate) repairHeroSkin(model,hero.id);
    const rock = data.mazeStyle==='rock', shell = rock ? mountShield(model, data.shell) : null;
    setMeshFlags(model, () => true);
    model.name = 'Stage11Hero_' + hero.id;
    m.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = new Map(data.animations.map(a => [a.name, rock ? a : keepLocomotionInPlace(a, model)]));
    if (rock) guardRun(clips);
    // Each rig owns its idle in normal play too. Retain the released maze
    // tracks when present, filling gaps from the same actor's skeleton.
    const profile=candidate && battleProfile(hero.id);
    const step=!!profile && !rock && hero.id!=='weiyan';
    const authored=castClips(data.scene,model,hero.id,limbSolver,step);
    for(const clip of authored) {
      if(clip.name==='idle' || motion || !clips.has(clip.name)) clips.set(clip.name,clip);
    }
    const animatedMaze=!!data.mazeStyle && !rock && (motion || !data.mazeActions) && clips.has('invoke');
    for (const clip of makeBasicAttackClips(hero, model, review)) clips.set(clip.name,clip);
    if (candidate) for (const [name,clip] of clips) {
      if (name==='run' || (hero.id==='yueli' && /^(first|second)$/.test(name)) || /^(punch_right|punch_left|punch_finish|quake|guard|veil|evade)$/.test(name)) clips.set(name,polishMotion(clip));
    }
    if(profile)for(const clip of battleMoves(hero,model,limbSolver))clips.set(clip.name,clip);
    let left, right;
    model.traverse(node => {
      if (node.isBone && /LeftHand$/i.test(node.name)) left=node;
      if (node.isBone && /RightHand$/i.test(node.name)) right=node;
    });
    m.userData.artHero = { model, mixer, clips, review, auditMotion:candidate, lift:0, support:candidate?soleSamples(model,hero.def.stats.height*1.32,rock,hero.id):null, personalIdle:authored.length>0, animatedMaze, left, right, current:null, mode:null, cue:null, mazeStyle:data.mazeStyle, mazeActions:data.mazeActions, restY:model.position.y, bodyHeight:hero.def.stats.height*1.32,
      profile, arcs:profile?battleArcs(hero.id,clips):null, activeFor:0, speed:0, weapon: equipThunderSpear(model, hero.id, !!profile), shell };
    if(profile)tailorActor(model,hero.id);
    if (!motion && data.mazeStyle==='sea' && data.mazeActions) {
      void loadTidalClip(data).then(result=>{
        for(const clip of result) clips.set(clip.name,clip);
      });
    }
  }
  const a = m.userData.artHero;
  if (a) {
    a.on = !!data;
    a.model.visible = a.on;
    // Briefings and countdowns render before the first simulation tick.
    if (a.on && !a.current && a.clips.has('idle')) {
      a.current=a.mixer.clipAction(a.clips.get('idle')).reset().play();
      a.mode=m.userData.artMotion=m.userData.artClip='idle';
      a.mixer.update(0);
      updateShield(a.shell, 'idle', 0, 0, true);
    }
    if (!a.on) { if(a.baseFacing){a.model.quaternion.copy(a.baseFacing);a.heading=null;} a.mixer.stopAllAction(); discardPose(a); a.current = null; a.mode = null; a.cue = null; a.activeFor = 0; a.speed = 0; if (a.mazeStyle || a.support) a.model.position.y=a.restY; a.lift=0; }
  }
}
export function tickHero(hero, party, dt) {
  const a = hero.mesh.userData.artHero;
  if (!a?.on) return;
  battleHeading(a,hero,party,dt);
  const cue = hero.artCue, newCue = cue !== a.cue;
  if (newCue) {
    a.cue = cue;
    a.activeFor = cue ? Math.max(.12, cue.sec || .28) : 0;
    // Team links also emit an "ult" art cue. Only the exact solo tidal
    // cast can use this clip, and only if the self-contained clip loaded.
    const cast=party.cast;
    a.tidalCue=cue?.name==='ult' && a.mazeStyle==='sea' && a.clips.has('tidal_cry')
      && cast?.hero===hero && !cast.bond && cast.ult.id==='hailan_ult' ? cue : null;
    a.tidalCast=a.tidalCue ? cast : null;
    a.tidalRecovery=0;
    if (!cue) a.speed = 0;
  }
  if (a.tidalCast && a.tidalCue===cue) {
    const phase=a.tidalCast;
    if (party.cast===phase) a.activeFor=Math.max(0,phase.t)+.16;
    else if (phase.t<=0) a.activeFor=Math.max(0,.16-a.tidalRecovery);
    else {a.tidalCue=a.tidalCast=null;a.activeFor=0;} // Interrupted before release.
  }
  let spec=null;
  // His longer recoveries give way as soon as he walks.
  if(!newCue && a.free && a.speed>1 && a.current?.time>a.free) a.activeFor=0;
  if(a.activeFor>0) {
    if(a.battle && cue?.name==='dodge' && a.clips.has('side_step')) spec=['side_step',0,1,.078];
    else if(a.tidalCue && a.tidalCue===cue) spec=['tidal_cry',0,Infinity,.08];
    else if(a.mazeStyle && !a.animatedMaze) spec=mazeCue(a.mazeStyle,cue);
    if(!spec || !a.clips.has(spec[0])) {
      const action=a.mazeStyle && castCue(cue);
      spec=action ? [action,0,1,.06] : heroCue(hero,cue);
    }
  }
  if(newCue) { a.free=spec?.[5]; if(spec?.[4]) a.activeFor=spec[4]; }
  const hasCue = !!spec && (!a.mazeStyle || a.clips.has(spec[0]));
  const move = Number.isFinite(hero.artSpeed) ? hero.artSpeed : Math.hypot(hero.vx, hero.vz);
  a.speed += (move - a.speed) * (1 - Math.exp(-18 * dt));
  const running = a.speed > (/run$/.test(a.mode) ? .30 : .55), hold = party.rock?.holds(hero);
  const mode = hasCue ? cue.name : hold ? (running ? 'guard_run' : 'guard_hold') : running ? 'run' : 'idle';
  if (a.edge) a.edge.value=party.g.reduceMotion ? .24 : mode==='ult' ? .91 : hasCue ? .54 : .24;
  if (mode !== a.mode || (hasCue && newCue)) {
    const requested = hasCue ? spec[0] : mode;
    const raw = a.clips.has(requested) ? requested : (hasCue && cue.name === 'attack' && a.clips.has('chop') ? 'chop' : 'idle');
    const clip = (a.battle && a.arcs.get(raw)) || a.clips.get(raw);
    if (!clip) return;
    const next = a.mixer.clipAction(clip);
    const blend = a.auditMotion && a.mode==='dodge' && a.mazeStyle==='rock' ? .115 : (hasCue ? spec[3] : null) ?? (mode === 'run' ? .13 : .16);
    if(a.mazeStyle && !a.current) a.mixer.stopAllAction();
    const contact = a.review && hasCue && mode==='attack' && (cue.contact || hero.id==='baizhi') && a.clips.has('link_cast');
    // Blend from the visible pose on restarts, interrupted fades and battle cuts.
    const snapshot = a.auditMotion && a.current && (a.battle || (!contact && (a.current===next || a.mixer.stats.actions.inUse>1)));
    if (a.auditMotion) a.retiring=null;
    const stride=a.battle && /run$/.test(mode) && !hasCue ? strideStart(a,clip) : 0;
    if (snapshot) capturePose(a,Math.max(blend,a.battle ? (contact?a.profile.hit:a.profile.enter) : .08));
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
    if (hasCue) {
      const [_, first, last] = raw !== requested && raw === 'chop' ? ['chop',1.91,2.82] : spec;
      const from = Math.min(first, clip.duration * .93), until = Math.min(last,clip.duration);
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
      next.time = from;
      next.setEffectiveTimeScale(Math.max(.05,until - from)/a.activeFor);
    } else {
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.time=stride;
      next.clampWhenFinished = false;
    }
    // Damage resolves on input. Preserve the contact beat when seeking.
    if (contact) {
      if (!snapshot) { if (a.poseBlend) a.poseBlend.age=a.poseBlend.duration; a.mixer.stopAllAction(); }
      next.reset().setLoop(THREE.LoopOnce,1).setEffectiveWeight(snapshot?0:1);
      next.clampWhenFinished=true;
      next.time=hero.id==='baizhi' ? (cue.step===2 ? .40 : .33) : (cue.heavy ? .45 : .38);
      next.setEffectiveTimeScale((1-next.time)/a.activeFor).play();
    } else if (snapshot) next.setEffectiveWeight(0).play();
    else if (a.current !== next) {
      if (a.current) {
        next.fadeIn(blend); a.current.fadeOut(blend);
        if (a.auditMotion) a.retiring=a.current;
      }
      next.play();
    } else next.play(); // Same-clip combo attacks still restart at their own contact beat.
    a.current = next; a.mode = mode;
    hero.mesh.userData.artClip = raw;
    hero.mesh.userData.artMotion = mode;
  }
  if (mode==='idle' && a.personalIdle && a.current) a.current.setEffectiveTimeScale(party.g.reduceMotion ? .45 : 1);
  if (/run$/.test(mode) && a.current) a.current.setEffectiveTimeScale(THREE.MathUtils.clamp(a.speed / (a.mazeStyle==='rock' ? RUN_PACE : 4.5),.66,1.65));
  if (a.auditMotion) advancePose(a,dt);
  // Don't advance past the curated section if the frame crosses its end.
  if (hasCue && a.tidalCast && a.current?.getClip().name==='tidal_cry') {
    // The game finishes the cast before ticking hero art. Follow its
    // authoritative countdown, then finish only the rendered hand pose.
    const phase=a.tidalCast, casting=party.cast===phase;
    a.current.time=casting ? THREE.MathUtils.clamp(.70-phase.t,0,.70) : .70+a.tidalRecovery;
    a.current.setEffectiveTimeScale(0);
    a.mixer.update(dt);
    if(!casting) a.tidalRecovery=Math.min(.16,a.tidalRecovery+dt);
  } else a.mixer.update(hasCue ? Math.min(dt,a.activeFor) : dt);
  if (a.retiring && a.retiring.getEffectiveWeight()===0) {
    a.retiring.stop();
    a.retiring=null;
  }
  if (a.support && a.mazeActions) { a.model.position.y-=a.lift; a.lift=0; }
  if (a.mazeActions && !(a.animatedMaze && a.mazeStyle==='moon')) settleMazeActor(a,dt);
  if (a.support && !a.shell) supportFoot(a,dt);
  a.activeFor = Math.max(0,a.activeFor - dt);
  updateThunderSpear(a.weapon, hero.mesh, mode, dt, a.battle ? a.heading : undefined);
  if (a.shell && a.current) {updateShield(a.shell, a.current.getClip().name, a.current.time, dt); if(a.support)supportFoot(a,dt);}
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
      const tile = (auditOn() || useBattleFoe()) && !m.map && auditSource('basalt');
      const n = tile ? detailMaterial(m.clone(),'basalt',tile,.48) : m.clone();
      if (n.emissive) materials.push({ mat:n, glow:n.emissive.clone(), strength:n.emissiveIntensity });
      return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
    refineProp(o,'core');
  });
  foe.mesh.add(pivot);
  foe.mesh.userData.coreArt = materials;
}
export function tickCore(foe) {
  const a = foe.mesh.userData.coreArt;
  if (!a) return;
  for (const {mat,glow,strength} of a) {
    if (foe.flash > 0) { mat.emissive.setHex(foe.flashInk ?? 0xffffff); mat.emissiveIntensity = Math.max(1.8,strength); }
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
export function enableEnemy(foe, candidate=auditMotion||rig4) {
  const stage = foe.g.stage;
  const key = foe.def.model;
  const spec = enemyClips[key];
  if (!spec || !['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1'].includes(stage?.id)) return;
  const attach = data => {
    const {mesh,bar} = foe;
    if (!data || foe.dead || !mesh.parent || stage !== foe.g.stage) return;
    const model = clone(data.scene);
    model.name = 'Enemy3D_' + key;
    const scale=foe.def.height / spec[3];
    if (data.mazeZhuyan) {
      try { fitZhuyan(model,data.legacy.scene,scale); }
      catch(e) {
        model.traverse(o=>{ if(o.isSkinnedMesh) o.skeleton.dispose(); });
        console.warn('Zhu Yan maze scale fallback',e);
        return attach(data.legacy);
      }
    } else model.scale.setScalar(scale);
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
    carveBeast(model,key);
    finishCast(model,key);
    mesh.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const clips = new Map(data.animations.map(c => [c.name,c]));
    const f = {model,auditMotion:candidate,mixer,clips,spec,mats,mazeModel:data.mazeZhuyan?model:null,mazeZhuyan:!!data.mazeZhuyan,action:null,name:null,x:foe.x,z:foe.z,flash:false};
    mesh.userData.enemyArt3D = f;
    mesh.addEventListener('removed', () => {
      mixer.stopAllAction();
      discardPose(f); mixer.uncacheRoot(model);
      for (const {n} of mats) n.dispose();
      if(data.mazeZhuyan) model.traverse(o=>{ if(o.isSkinnedMesh) o.skeleton.dispose(); });
    });
    tickEnemy(foe,0);
  };
  if (stage.id==='1-2' && key==='beast01' && foe.id==='beast01') return loadZhuyanMaze().then(attach);
  if (warmedEnemies.has(key)) return attach(warmedEnemies.get(key));
  return load(key).then(attach);
}

export function tickEnemy(foe, dt) {
  const art = foe.mesh.userData.enemyArt3D;
  if (!art) return;
  const distance = Math.hypot(foe.x-art.x,foe.z-art.z);
  const battle = foe.battleRig && !foe.g.reduceMotion;
  let moving = distance > Math.max(.0005,dt*.14);
  if (battle && dt>0) {
    // Blend through brief wall contacts instead of restarting on the same
    // support leg. Knockback and boss dashes do not drive the walking cycle.
    const speed = foe.state==='chase' && !(foe.stun>0) && distance<dt*13
      ? Math.min(1.6,distance/(dt*Math.max(.1,foe.def.speed))) : 0;
    const previous = art.pace ?? 0;
    art.pace = previous + (speed-previous)*(1-Math.exp(-(speed>previous?28:46)*dt));
    moving = art.pace > .16;
  }
  art.x = foe.x; art.z = foe.z;
  const attack = foe.state === 'windup' || foe.state === 'dash' || foe.state === 'multi' ||
    (foe.state === 'recover' && ['charge','spit','pounce','dive','slam','slash','shoot','roar'].includes(art.name));
  const key = foe.def.model;
  const atkName = String(foe.atk?.id ?? '');
  const act = key === 'beast01' && /roar|howl/.test(atkName) ? 'roar'
    : (key === 'enemy07' || key === 'enemy09') && foe.atk ? (foe.atk.projectile ? 'shoot' : 'slash') : art.spec[2];
  const name = foe.down && art.clips.has('fall') ? 'fall' : attack ? act
    : foe.stun > 0 && art.clips.has('hurt') ? 'hurt' : art.spec[moving ? 1 : 0];
  const restart = battle && foe.state==='windup' && art.lastState!=='windup';
  if ((name !== art.name || restart) && art.clips.has(name)) {
    if (battle && art.action && art.name===art.spec[1]) art.strideTime=art.action.time;
    const next = art.mixer.clipAction(art.clips.get(name));
    if (attack || name === 'hurt' || name === 'fall') { next.setLoop(THREE.LoopOnce,1); next.clampWhenFinished = true; }
    else { next.setLoop(THREE.LoopRepeat,Infinity); next.clampWhenFinished = false; }
    if (art.auditMotion) startPose(art,next.setEffectiveTimeScale(1),foe.state==='windup'?Math.min(.15,Math.max(.025,foe.t)):.15);
    else {
      next.reset().setEffectiveTimeScale(1).fadeIn(.09).play();
      if (art.action && art.action !== next) art.action.fadeOut(.09);
    }
    if (battle && name===art.spec[1]) next.time=art.strideTime ?? 0;
    art.action = next; art.name = name;
  }
  if (battle && attack && art.action && !foe.down && foe.w>0) {
    // Windup and recovery lengths vary by attack even for the same clip.
    // Reach its strike pose at release, then use the entire follow-through.
    const progress = THREE.MathUtils.clamp(1-foe.t/foe.w,0,1);
    const recovery = THREE.MathUtils.clamp(1-foe.t/Math.max(.01,foe.atk?.recover??.5),0,1);
    const dash = foe.state==='dash';
    if (foe.state==='windup') art.contact = .5;
    if (dash) art.contact = .5+.16*THREE.MathUtils.clamp(foe.traveled/Math.max(.01,foe.atk.telegraph.len),0,1);
    // Between repeated blows ease back, keeping the original strike pose
    // at both ends of every scheduled interval.
    const gap = foe.atk?.telegraph?.gap;
    const remaining = foe.pending?.[0]?.at+foe.t;
    const reload = gap>0 && foe.state==='multi' && remaining>dt
      ? Math.sin(Math.PI*Math.min(1,remaining/gap))**2 * Math.min(.13,.32*gap) : 0;
    const phase = foe.state==='windup' ? .5*progress
      : foe.state==='recover' ? THREE.MathUtils.lerp(art.contact??.5,1,recovery)
      : (art.contact??.5)-reload;
    art.action.time = phase*art.action.getClip().duration;
    art.action.setEffectiveTimeScale(0);
  } else if (battle && art.action && name===art.spec[1] && art.spec[0]!==name) {
    art.action.setEffectiveTimeScale(THREE.MathUtils.clamp(art.pace??1,.4,1.5));
  } else if (!foe.down && attack && art.action && foe.state === 'windup' && foe.w > 0) {
    art.action.time = (1-Math.max(0,Math.min(1,foe.t/foe.w))) * art.action.getClip().duration * .48;
    art.action.setEffectiveTimeScale(0);
  } else if (art.action) art.action.setEffectiveTimeScale(1);
  if (battle) art.lastState=foe.state;
  const flash = foe.flash > 0;
  if (flash !== art.flash) {
    for (const {n,glow,strength} of art.mats) if (glow) {
      if (flash) { n.emissive.setHex(foe.flashInk ?? 0xffffff); n.emissiveIntensity=Math.max(1.3,strength); }
      else { n.emissive.copy(glow); n.emissiveIntensity=strength; }
    }
    art.flash=flash;
  }
  if (art.auditMotion) advancePose(art,dt);
  art.mixer.update(dt);
  if(art.mazeModel && art.action) groundZhuyan(art.mazeModel,art.name,art.action.getClip().duration,art.action.time,dt);
}
