import {offensiveMove, strikeWindow, carryStep, finishStrike} from './player-attack.js?v=20261230attack3';
import {companionClip} from './companion-motion.js?v=20261226assist1';
import {PoseTransition,useNewMotion} from './motion-transition.js?v=20261230attack3';
import {polishActorClip,motionTransitionSeconds} from './motion-polish.js?v=20261226motion2';
const MOTION_V2=typeof location!=='undefined'&&useNewMotion(location.search);
import {createEnemyFooting} from './enemy-footing.js?v=20261226duo';
import {buildPlayerStride} from './player-stride.js?v=20261230attack3';
import {prepareStrideSkin,fitCostume} from './player-skin.js?v=20261230attack3';
// Keep the original comparison URL working for reviewers of the approved build.
export function usePlayerStride(search = '') {
  return useNewMotion(search) && !['old','current'].includes(new URLSearchParams(search).get('gait'));
}
const PLAYER_STRIDE = typeof location !== 'undefined' && usePlayerStride(location.search);
import {buildPlayerGait} from './player-gait.js?v=20261226duo';
import {performances,performanceClip} from './actor-performance.js?v=20261226duo';
import {ActorInk} from './actor-ink.js?v=20261226duo';
import {combatClip,hasAttackVariant} from './combat-motion.js?v=20261226duo';
import {polishPunchClip, punchTiming} from './protagonist-punch.js?v=20261230attack3';
import { buildJiamangPan } from './jiasen-motion.js?v=20261226duo';
import { buildFolaidiBed } from './folaidi-motion.js?v=20261226duo';
import {applyBraveToon} from './stage-art/brave-toon.js';
// 角色外觀層。兩種實作共用同一介面：
//   root（THREE.Group，原點在腳底、面向 +Z）、play(state)、update(dt)、flash()
// ProcVisual：程式拼出的佔位角色與程式動畫（student、brave、angel、ganqiao、jiasen、folaidi、boss）。
// GltfVisual：載入 GLB（骨架動畫），由 assets/manifest.json 指定後自動取代佔位版。
import * as THREE from '../vendor/three/three.module.min.js';
// GLB 載入器約 150KB，只有 manifest 真的指定了模型才動態載入，沒模型時不拖慢開場
let SkeletonUtils = null;

const ONE_SHOT = new Set(['assistTransform','rescue', 'attack', 'attack1', 'attack2', 'attack3', 'skill1', 'skill2', 'skill3', 'ult', 'dodge', 'hit', 'die', 'transformArrival', 'burst', 'spawn', 'talk', 'attackWindup', 'wave', 'finalDash', 'finalQuake', 'copyCast', 'chargeRush', 'gossipCast', 'spreadCast', 'officeFan', 'officeSummon', 'officeWhistle', 'officeHeal', 'officeMeeting', 'hellRush', 'hellQuake', 'hellFire', 'hellTaunt', 'hellKi', 'guanDive', 'guanPies', 'kabanSlam', 'kabanSummon']);

const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, ...extra });
const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};

// ---------- 佔位角色 ----------
// 比例依概念圖（人形約 4–5 頭身），不做 Q 版。全部是程式拼的幾何體，正式模型到位後由 GLB 取代。

const LOOKS = {
  student: { scale: 1, shirt: 0xf6c21c, pants: 0x2a2f3a, skin: 0xf7c9a0, hair: 0xa9642b, shoes: 0xf2f2f2, cap: true },
  brave: { scale: 1.03, shirt: 0xf6c21c, pants: 0x151515, skin: 0xf7c9a0, hair: 0x8a4b1f, shoes: 0xe23a1e, spiky: true, scarf: 0xe23a1e, gloves: 0xe23a1e, knee: 0x3fb53a, guard: true },
  ganqiao: { scale: 0.62, shirt: 0x2fa043, pants: 0x1f7a33, skin: 0x2fa043, hair: 0x2fa043, shoes: 0x1f7a33, horns: 0xf4d03f, claws: true, redEyes: true, stubby: true },
  jiasen: { scale: 0.95, shirt: 0xd9822b, pants: 0xb5651d, skin: 0xd9822b, hair: 0xd9822b, shoes: 0xb5651d, ears: true, mask: true, mohawk: 0xd62b1f, stubby: true },
  folaidi: { scale: 1, shirt: 0xf2f2f2, pants: 0x2b2b2b, skin: 0xc8322b, hair: 0x6b4a2a, shoes: 0x1b1b1b, stripes: true, hat: 0x6b4a2a },
  boss: { scale: 2.5, shirt: 0xf2f2f2, pants: 0x2b2b2b, skin: 0xc8322b, hair: 0x6b4a2a, shoes: 0x1b1b1b, stripes: true, hat: 0x6b4a2a, boss: true },
  // 以下為各關新增的佔位角色
  worker: { scale: 1.01, shirt: 0xf2f2f2, pants: 0x2c3440, skin: 0xf7c9a0, hair: 0x8a4b1f, shoes: 0x1b1b1b, shortHair: true, tie: 0x2c3440 },
  kaban: { scale: 1, shirt: 0x3a4660, pants: 0x232a3a, skin: 0xc8322b, hair: 0x6b4a2a, shoes: 0x1b1b1b, stripes: true, hat: 0x232a3a },
  kabanKing: { scale: 2.5, shirt: 0x3a4660, pants: 0x232a3a, skin: 0xc8322b, hair: 0x6b4a2a, shoes: 0x1b1b1b, stripes: true, hat: 0x232a3a, boss: true },
  jiamang: { scale: 0.95, shirt: 0x39404f, pants: 0x2a2f3a, skin: 0xd9822b, hair: 0xd9822b, shoes: 0x1b1b1b, ears: true, mask: true, mohawk: 0xd62b1f, stubby: true, tie: 0xe23a1e },
  ganqiao_mid: { scale: 1.25, shirt: 0x2b2b30, pants: 0x1c1c20, skin: 0x7c7f86, hair: 0x7c7f86, shoes: 0x1c1c20, horns: 0xf2f2f2, manyHorns: true, purpleEyes: true, stubby: true },
  midKing: { scale: 2.6, shirt: 0x2b2b30, pants: 0x1c1c20, skin: 0x7c7f86, hair: 0x7c7f86, shoes: 0x1c1c20, horns: 0xf2f2f2, manyHorns: true, purpleEyes: true, stubby: true, boss: true },
  ganqiaoFull: { scale: 3.0, shirt: 0xf29a2e, pants: 0xd97f1a, skin: 0xf29a2e, hair: 0xf29a2e, shoes: 0xd97f1a, horns: 0xf4d03f, redEyes: true, stubby: true, snout: true, boss: true },
  junxiong: { scale: 0.6, shirt: 0xf4f4f0, pants: 0xf4f4f0, skin: 0xf4f4f0, hair: 0x8a5a2b, shoes: 0xf7c9a0, hood: 0x8a5a2b, stubby: true },
  qian: { scale: 1.05, shirt: 0xffffff, pants: 0x1f3fa0, skin: 0xf7c9a0, hair: 0xf26fb5, shoes: 0x1b1b1b, ponytail: true, fan: true, scarf: 0xf4c542, boss: true },
  lan: { scale: 1.35, shirt: 0x1e4e9a, pants: 0x12305e, skin: 0xf0b98a, hair: 0x7a4a22, shoes: 0x1b1b1b, shortHair: true, whistle: true, boss: true },
  lanMgr: { scale: 1.35, shirt: 0x2a3550, pants: 0x1a2236, skin: 0xf0b98a, hair: 0x7a4a22, shoes: 0x1b1b1b, shortHair: true, whistle: true, tie: 0x1e4e9a, boss: true },
  nightmare: { scale: 1.03, shirt: 0x5b2a86, pants: 0x1a1024, skin: 0xe6c2a6, hair: 0x6a3a18, shoes: 0x2e8b2e, spiky: true, scarf: 0x2e8b2e, gloves: 0x2e8b2e, knee: 0x5b2a86, redEyes: true, guard: true, boss: true },
  hell: { scale: 1.12, shirt: 0x2a0f3a, pants: 0x120818, skin: 0x8a6a7a, hair: 0x9b3bd6, shoes: 0x3a0f4f, spiky: true, scarf: 0x3a0f4f, gloves: 0xff6a1a, knee: 0x3a0f4f, redEyes: true, guard: true, aura: 0x9b3bd6, boss: true },
  incubus: { scale: 1.08, shirt: 0x22252b, pants: 0x191b20, skin: 0xe6c2a6, hair: 0x4a2a14, shoes: 0x0b0b10, shortHair: true, tie: 0x2e8b2e, redEyes: true, boss: true },
  xinji: { scale: 0.75, shirt: 0x5c6b84, pants: 0xf9d84a, skin: 0xf9d84a, hair: 0xf9d84a, shoes: 0xf28a1b, beak: 0xf28a1b, stubby: true, boss: true },
  guan: { scale: 1.9, shirt: 0x1f2a44, pants: 0x5a3a1e, skin: 0xf2ede0, hair: 0x5a3a1e, shoes: 0xf2b21c, beak: 0xf2b21c, crown: true, wings: 0x5a3a1e, stubby: true, boss: true },
};

function buildHumanoid(look) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.setScalar(look.scale);
  rig.name = 'Hips';
  root.add(rig);

  const stubby = !!look.stubby;
  const legLen = stubby ? 0.2 : 0.52;
  const legR0 = stubby ? 0.11 : 0.085;
  const hipY = legLen + legR0 * 2;
  const bodyR = stubby ? 0.34 : 0.21;
  const bodyLen = stubby ? 0.24 : 0.36;
  const torsoY = hipY + bodyR + bodyLen / 2 - 0.06;
  const headR = stubby ? 0.34 : 0.2;

  const mats = {
    shirt: toon(look.shirt), pants: toon(look.pants), skin: toon(look.skin),
    hair: toon(look.hair), shoes: toon(look.shoes), dark: toon(0x111111), white: toon(0xffffff),
  };

  const torso = new THREE.Group();
  torso.position.y = torsoY;
  rig.add(torso);
  torso.add(mesh(new THREE.CapsuleGeometry(bodyR, bodyLen, 4, 12), mats.shirt));
  if (look.stripes) {
    for (let i = 0; i < 4; i++) {
      const band = mesh(new THREE.CylinderGeometry(bodyR + 0.012, bodyR + 0.012, 0.07, 16), mats.dark, 0, -0.2 + i * 0.14, 0);
      torso.add(band);
    }
  }

  const head = new THREE.Group();
  head.position.y = bodyLen / 2 + bodyR + headR * 0.8;
  torso.add(head);
  head.add(mesh(new THREE.SphereGeometry(headR, 20, 16), mats.skin));
  const eyeColor = look.redEyes ? 0xd21f1f : look.purpleEyes ? 0xa24be0 : null;
  const eyeMat = eyeColor ? toon(eyeColor, { emissive: eyeColor, emissiveIntensity: 0.8 }) : mats.dark;
  if (!look.mask) for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(headR * 0.14, 8, 8), eyeMat, sx * headR * 0.38, 0, headR * 0.9));

  if (look.cap) {
    const cap = mesh(new THREE.SphereGeometry(headR + 0.02, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.shirt, 0, 0.02, 0);
    head.add(cap);
    head.add(mesh(new THREE.BoxGeometry(headR * 1.5, 0.03, headR * 0.9), mats.shirt, 0, 0.04, headR * 0.95));
    head.add(mesh(new THREE.SphereGeometry(headR * 0.98, 14, 10), mats.hair, 0, -0.03, -0.04));
  }
  if (look.spiky) {
    head.add(mesh(new THREE.SphereGeometry(headR + 0.015, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, 0, 0.01, -0.02));
    const spikes = [[0, 1, 0, 0], [0.55, 0.8, 0, -0.6], [-0.55, 0.8, 0, 0.6], [0.3, 0.85, -0.5, -0.3], [-0.3, 0.85, -0.5, 0.3], [0, 0.7, -0.75, 0], [0.75, 0.45, -0.2, -1.1], [-0.75, 0.45, -0.2, 1.1], [0, 0.9, 0.45, 0]];
    for (const [x, y, z, rz] of spikes) {
      const sp = mesh(new THREE.ConeGeometry(headR * 0.3, headR * 1.1, 5), mats.hair, x * headR, y * headR + headR * 0.3, z * headR);
      sp.rotation.z = rz;
      sp.rotation.x = z < 0 ? -0.7 : z > 0 ? 0.5 : 0;
      head.add(sp);
    }
  }
  if (look.horns) {
    for (const sx of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(headR * 0.22, headR * 0.7, 6), toon(look.horns), sx * headR * 0.5, headR * 0.95, 0);
      horn.rotation.z = -sx * 0.4;
      head.add(horn);
    }
    const mouth = mesh(new THREE.BoxGeometry(headR * 1.0, headR * 0.16, 0.04), mats.white, 0, -headR * 0.4, headR * 0.86);
    head.add(mouth);
  }
  if (look.ears) for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(headR * 0.32, 10, 8), mats.skin, sx * headR * 0.75, headR * 0.7, 0));
  if (look.mask) {
    const mask = mesh(new THREE.SphereGeometry(headR * 0.92, 16, 12), toon(0xc9cdd3), 0, -0.02, headR * 0.28);
    mask.scale.set(0.9, 1.05, 0.7);
    head.add(mask);
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(headR * 0.15, 8, 8), mats.dark, sx * headR * 0.32, 0.03, headR * 0.92));
    head.userData.mask = mask;
  }
  if (look.mohawk) {
    for (let i = 0; i < 5; i++) {
      const sp = mesh(new THREE.ConeGeometry(headR * 0.2, headR * 0.8, 5), toon(look.mohawk), 0, headR * (1.0 - Math.abs(i - 2) * 0.12), headR * (0.5 - i * 0.28));
      sp.rotation.x = (i - 2) * -0.35;
      head.add(sp);
    }
  }
  if (look.hat) {
    head.add(mesh(new THREE.CylinderGeometry(headR * 1.5, headR * 1.5, 0.04, 18), toon(look.hat), 0, headR * 0.55, 0));
    head.add(mesh(new THREE.CylinderGeometry(headR * 0.8, headR * 0.9, headR * 0.7, 14), toon(look.hat), 0, headR * 0.9, 0));
  }
  if (look.shortHair) head.add(mesh(new THREE.SphereGeometry(headR + 0.015, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.hair, 0, 0.02, -0.03));
  if (look.manyHorns) {
    for (const [x, z, rz] of [[0, 0.3, 0], [0.7, 0, -0.9], [-0.7, 0, 0.9], [0.35, -0.5, -0.4], [-0.35, -0.5, 0.4]]) {
      const horn = mesh(new THREE.ConeGeometry(headR * 0.2, headR * 0.9, 6), toon(look.horns), x * headR, headR * 0.95, z * headR);
      horn.rotation.z = rz;
      head.add(horn);
    }
  }
  if (look.snout) {
    const snout = mesh(new THREE.BoxGeometry(headR * 1.1, headR * 0.7, headR * 1.2), mats.skin, 0, -headR * 0.2, headR * 1.1);
    head.add(snout);
    head.add(mesh(new THREE.BoxGeometry(headR * 1.0, headR * 0.12, headR * 0.9), mats.white, 0, -headR * 0.5, headR * 1.25));
  }
  if (look.hood) {
    head.add(mesh(new THREE.SphereGeometry(headR + 0.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), toon(look.hood), 0, 0.02, -0.05));
    for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(headR * 0.34, 10, 8), toon(look.hood), sx * headR * 0.8, headR * 0.85, 0));
  }
  if (look.ponytail) {
    head.add(mesh(new THREE.SphereGeometry(headR + 0.02, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, 0, 0.01, -0.02));
    const tail = mesh(new THREE.CapsuleGeometry(headR * 0.3, headR * 1.6, 4, 8), mats.hair, 0, headR * 0.5, -headR * 1.3);
    tail.rotation.x = -0.9;
    head.add(tail);
  }
  if (look.beak) {
    const beak = mesh(new THREE.ConeGeometry(headR * 0.3, headR * 0.7, 6), toon(look.beak), 0, -headR * 0.1, headR * 1.05);
    beak.rotation.x = Math.PI / 2;
    head.add(beak);
  }
  if (look.crown) {
    head.add(mesh(new THREE.CylinderGeometry(headR * 0.5, headR * 0.42, headR * 0.35, 8), toon(0xe9c46a, { emissive: 0x7a5a10, emissiveIntensity: 0.6 }), 0, headR * 1.05, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      head.add(mesh(new THREE.ConeGeometry(headR * 0.1, headR * 0.3, 4), toon(0xe9c46a), Math.cos(a) * headR * 0.42, headR * 1.35, Math.sin(a) * headR * 0.42));
    }
  }
  if (look.tie) torso.add(mesh(new THREE.BoxGeometry(0.07, bodyLen * 0.9, 0.03), toon(look.tie), 0, 0.02, bodyR + 0.01));
  if (look.whistle) torso.add(mesh(new THREE.SphereGeometry(0.05, 8, 8), toon(0xc9ced6), 0.06, bodyLen * 0.3, bodyR + 0.03));
  if (look.aura) {
    const aura = mesh(new THREE.SphereGeometry(bodyR * 2.6, 12, 10), new THREE.MeshBasicMaterial({ color: look.aura, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.1, 0);
    aura.castShadow = false;
    aura.scale.y = 1.6;
    torso.add(aura);
  }
  if (look.scarf) {
    const scarfMat = toon(look.scarf);
    const ring = mesh(new THREE.TorusGeometry(bodyR * 0.75, 0.07, 8, 16), scarfMat, 0, bodyLen / 2 + bodyR * 0.75, 0);
    ring.rotation.x = Math.PI / 2;
    torso.add(ring);
    const tail = new THREE.Group();
    tail.position.set(0.08, bodyLen / 2 + bodyR * 0.7, -bodyR * 0.8);
    tail.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.75), scarfMat, 0, 0, -0.38));
    torso.add(tail);
    torso.userData.scarfTail = tail;
  }

  const armR0 = stubby ? 0.1 : 0.065;
  const armLen = stubby ? 0.2 : 0.38;
  const limb = (r, len, material) => {
    const pivot = new THREE.Group();
    pivot.add(mesh(new THREE.CapsuleGeometry(r, len, 3, 8), material, 0, -(len / 2 + r), 0));
    return pivot;
  };
  const armR = limb(armR0, armLen, look.stubby ? mats.shirt : mats.skin);
  const armL = limb(armR0, armLen, look.stubby ? mats.shirt : mats.skin);
  armR.position.set(-(bodyR + armR0), bodyLen / 2 + bodyR * 0.35, 0);
  armL.position.set(bodyR + armR0, bodyLen / 2 + bodyR * 0.35, 0);
  torso.add(armR, armL);
  const handY = -(armLen + armR0 * 2);
  for (const arm of [armR, armL]) {
    if (look.claws) {
      const claw = mesh(new THREE.SphereGeometry(0.2, 10, 8), toon(0xb9bdc4), 0, handY - 0.05, 0.05);
      claw.scale.set(1, 0.6, 1.3);
      arm.add(claw);
    } else if (look.gloves) {
      arm.add(mesh(new THREE.SphereGeometry(armR0 * 1.7, 10, 8), toon(look.gloves), 0, handY, 0));
    }
  }

  const legR = limb(legR0, legLen, mats.pants);
  const legL = limb(legR0, legLen, mats.pants);
  legR.position.set(-bodyR * 0.5, hipY, 0);
  legL.position.set(bodyR * 0.5, hipY, 0);
  rig.add(legR, legL);
  for (const leg of [legR, legL]) {
    const shoe = mesh(new THREE.BoxGeometry(legR0 * 2.2, legR0 * 1.4, legR0 * 3.4), mats.shoes, 0, -(legLen + legR0 * 2) + legR0 * 0.7, legR0 * 0.6);
    const side = leg === legR ? 'R' : 'L';
    leg.name = side+'_Leg';
    shoe.name = side+'_Foot';
    leg.add(shoe);
    if (look.knee) leg.add(mesh(new THREE.SphereGeometry(legR0 * 1.5, 10, 8), toon(look.knee), 0, -(legLen * 0.5 + legR0), legR0 * 0.8));
  }

  const hand = new THREE.Group();
  hand.position.y = handY;
  armR.add(hand);
  if (look.wings) {
    for (const arm of [armR, armL]) {
      const wing = mesh(new THREE.BoxGeometry(0.08, armLen * 2.6, 0.7), toon(look.wings), 0, handY * 0.7, -0.1);
      arm.add(wing);
    }
  }
  if (look.fan) {
    const fan = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.03, 16, 1, false, 0, Math.PI), mats.white, 0, -0.1, 0.1);
    fan.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    hand.add(fan);
  }
  return { root, rig, torso, head, armR, armL, legR, legL, hand, look, torsoY };
}

function buildSnake() {
  // 八卦蛇：一串球體，由 updateSnake 做蠕動
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const segs = [];
  for (let i = 0; i < 9; i++) {
    const r = i === 0 ? 0.34 : 0.3 - i * 0.022;
    const seg = mesh(new THREE.SphereGeometry(r, 12, 10), toon(i % 2 ? 0xf2f2f2 : 0x2f5d50), 0, r, -i * 0.42);
    rig.add(seg);
    segs.push(seg);
  }
  for (const sx of [-1, 1]) segs[0].add(mesh(new THREE.SphereGeometry(0.06, 8, 8), toon(0xd62b1f, { emissive: 0xd62b1f, emissiveIntensity: 0.8 }), sx * 0.15, 0.12, 0.26));
  const tongue = mesh(new THREE.BoxGeometry(0.04, 0.02, 0.3), toon(0xd62b1f), 0, -0.05, 0.42);
  segs[0].add(tongue);
  return { root, rig, segs, snake: true };
}

function buildAngel() {
  // 小天使：只跟著飄，不參與戰鬥
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const pink = toon(0xf48fc6), red = toon(0xe0261c), white = toon(0xffffff), skin = toon(0xf7c9a0);
  rig.add(mesh(new THREE.CapsuleGeometry(0.14, 0.26, 4, 10), red, 0, 0.45, 0));
  rig.add(mesh(new THREE.ConeGeometry(0.24, 0.3, 12), toon(0x2a6fb8), 0, 0.2, 0));
  rig.add(mesh(new THREE.SphereGeometry(0.17, 16, 12), skin, 0, 0.82, 0));
  rig.add(mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), pink, 0, 0.83, -0.02));
  rig.add(mesh(new THREE.BoxGeometry(0.3, 0.6, 0.08), pink, 0, 0.5, -0.17));
  for (const sx of [-1, 1]) {
    const tip = mesh(new THREE.ConeGeometry(0.07, 0.3, 6), red, sx * 0.16, 1.03, 0);
    tip.rotation.z = -sx * 0.9;
    rig.add(tip);
    rig.add(mesh(new THREE.SphereGeometry(0.045, 8, 8), toon(0xf4c542), sx * 0.3, 1.1, 0));
    const wing = mesh(new THREE.SphereGeometry(0.2, 10, 8), white, sx * 0.3, 0.55, -0.14);
    wing.scale.set(1.3, 0.8, 0.2);
    wing.rotation.z = sx * 0.5;
    rig.add(wing);
    rig.userData[sx < 0 ? 'wingR' : 'wingL'] = wing;
    rig.add(mesh(new THREE.SphereGeometry(0.025, 6, 6), toon(0xd21f1f), sx * 0.06, 0.83, 0.16));
  }
  return { root, rig, angel: true };
}

// Separate playable body and companion variants; original angel remains the tiny guide.
function addSpiritWings(p, color = 0xffffff) {
  p.spiritWings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * .19, .12, -.2);
    p.torso.add(pivot);
    for (let j = 0; j < 3; j++) {
      const feather = mesh(new THREE.SphereGeometry(1, 10, 8), toon(color), side * (.21 + j * .09), .12 - j * .12, 0);
      feather.scale.set(.32, .13, .045); feather.rotation.z = side * (.6 - j * .25); pivot.add(feather);
    }
    p.spiritWings.push(pivot);
  }
}
function buildPlayableAngel() {
  const p = buildHumanoid({scale:1,shirt:0xe0261c,pants:0x29233d,skin:0xf7c9a0,hair:0xf48fc6,shoes:0xf5d4ea});
  p.torso.add(mesh(new THREE.BoxGeometry(.26,.4,.045),toon(0xffffff),0,0,.205));
  p.rig.add(mesh(new THREE.CylinderGeometry(.22,.36,.29,12),toon(0x2a6fb8),0,.78,0));
  p.head.add(mesh(new THREE.BoxGeometry(.37,.9,.1),toon(0xf48fc6),0,-.28,-.19));
  for(const side of [-1,1]) {
    const hat=mesh(new THREE.ConeGeometry(.12,.4,10),toon(0xe0261c),side*.16,.25,0);
    hat.rotation.z=-side*.9;p.head.add(hat);
    p.head.add(mesh(new THREE.SphereGeometry(.055,10,8),toon(0xffdc54),side*.32,.34,0));
  }
  addSpiritWings(p);p.playableAngel=true;return p;
}
function buildHeroSpirit(kind) {
  const p=buildHumanoid({...LOOKS[kind],scale:.42,guard:false});
  p.head.scale.setScalar(1.35);
  addSpiritWings(p,kind==='brave'?0xe4ffd0:0xcdeaff);
  p.spirit=true;return p;
}

const ease = (x) => 1 - (1 - x) * (1 - x);

class ImpactVisual {
  playLocomotion(speed) {
    if (speed < .02) this.play('idle');
    else this.playStride('run',speed/7);
  }

  playGroundStride(mode,speed) {
    if (mode==='idle' || speed<.015) this.play('idle');
    else this.playStride(mode,speed/(this.root.scale.x*3.5));
  }

  playStride(state,rate) {
    this.play(state);
    if (this.state!==state) return;
    this.strideRate=THREE.MathUtils.clamp(rate,.10,1.85);
    if (this.current) this.current.timeScale=this.strideRate;
  }

  recoil(localX,localZ,strength,torque=0,punch=false) {
    this.impactDuration=punch ? .29 : .22;
    this.impactLeft=this.impactDuration;
    this.impactYaw=torque*strength*1.3;
    this.impactRoll=-localX*strength;
    this.impactPitch=localZ*strength;
    this.impactPivot.rotation.set(this.impactPitch*.80, this.impactYaw*.80, this.impactRoll*.80);
  }

  updateRecoil(dt) {
    if (this.impactLeft > 0) {
      this.impactLeft=Math.max(0,this.impactLeft-dt);
      const t=1-this.impactLeft/this.impactDuration;
      const weight=(1-t)**2*(.8*Math.cos(t*6.1)+1.5*Math.sin(t*6.1));
      this.impactPivot.rotation.set(this.impactPitch*weight,this.impactYaw*weight,this.impactRoll*weight);
    }
  }
}

export class ProcVisual extends ImpactVisual {
  constructor(kind) {
    super();
    this.kind = kind;
    this.p = kind === 'angel_playable' ? buildPlayableAngel() : kind === 'student_spirit' ? buildHeroSpirit('student') : kind === 'brave_spirit' ? buildHeroSpirit('brave') : kind === 'angel' ? buildAngel() : kind === 'baguashe' ? buildSnake() : buildHumanoid(LOOKS[kind==='qian_school'?'qian':kind==='lan_school'?'lan':kind] || LOOKS.ganqiao);
    this.root = this.p.root;
    this.impactPivot = new THREE.Group();
    this.root.add(this.impactPivot);
    this.impactPivot.add(this.p.rig);
    if (this.p.legL && !this.p.spirit && !this.p.playableAngel) this.footing = createEnemyFooting(this.root,this.p.rig);
    if (punchTiming[kind] && this.p.hand) {
      const leftHand = new THREE.Object3D();
      leftHand.position.copy(this.p.hand.position);
      this.p.armL.add(leftHand);
      this.fists = [leftHand,this.p.hand];
    }
    this.state = 'idle';
    this.t = 0;
    this.dur = 0.4;
    this.clock = Math.random() * 10;
    this.flashT = 0;
    this.glowOn = false;
    this.mats = [];
    this.root.traverse((o) => {
      if (o.isMesh && o.material.emissive && !o.userData.keepEmissive) { // 沒有自發光屬性的材質（光暈）略過
        this.mats.push({ m: o.material, e: o.material.emissive.getHex(), i: o.material.emissiveIntensity });
      }
    });
  }

  playGroundStride(mode,speed) {
    if (!this.footing) return super.playGroundStride(mode,speed);
    this.play(mode);
    this.footing.select(mode,speed);
    // The fallback arm swing uses sin(clock * 13), one cycle per full stride.
    this.strideRate = 2*Math.PI*speed/(13*this.footing.stride*this.root.scale.x);
  }

  updateGroundFeet(dt) { this.footing?.update(dt); }

  clearGroundFeet(force=false) { if (force || !this.footing?.transitioning) this.footing?.release(); }

  play(state, dur = 0.4) {
    if (state==='idle') this.footing?.select('idle',0);
    else if (state!=='run' && state!=='backstep') this.footing?.interrupt();
    if (state === this.state && !ONE_SHOT.has(state)) return;
    this.state = state;
    this.t = 0;
    this.dur = dur;
  }

  flash() { this.flashT = 0.12; }

  // 持續發光（變身中的光之剪影）
  glow(on, color = 0xffffff) {
    this.glowOn = on;
    this.glowColor = color;
    this.applyEmissive();
  }

  applyEmissive() {
    const lit = this.flashT > 0 || this.glowOn;
    for (const s of this.mats) {
      s.m.emissive.setHex(lit ? (this.glowOn ? this.glowColor : 0xffffff) : s.e);
      s.m.emissiveIntensity = lit ? (this.glowOn ? 1.6 : 0.9) : s.i;
    }
  }

  update(dt) {
    this.footing?.restore();
    this.t += dt;
    this.clock += dt*(['run','backstep'].includes(this.state) ? this.strideRate || 1 : 1);
    this.updateRecoil(dt);
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.applyEmissive();
    }
    if (this.p.angel) this.updateAngel(); else if (this.p.snake) this.updateSnake(); else this.updateHumanoid();
    if(this.p.spiritWings) {
      this.p.spiritWings.forEach((wing,i)=>wing.rotation.y=(i?1:-1)*Math.sin(this.clock*10)*.4);
      if(this.p.spirit){this.p.rig.position.y+=Math.sin(this.clock*4)*.09;this.p.legR.rotation.x=.18;this.p.legL.rotation.x=-.15;}
      if(this.p.playableAngel && ['attack','skill1','skill2','skill3','ult'].includes(this.state)) {
        const cast=Math.sin(Math.PI*Math.min(1,this.t/this.dur));
        this.p.armR.rotation.x=-.55-1.35*cast;this.p.armL.rotation.x=-.65-.95*cast;
      }
    }
  }

  updateSnake() {
    const { rig, segs } = this.p;
    const k = Math.min(1, this.t / this.dur);
    const speed = this.state === 'run' ? 9 : 4;
    segs.forEach((seg, i) => { seg.position.x = Math.sin(this.clock * speed - i * 0.7) * 0.22 * Math.min(1, i * 0.4); });
    segs[0].position.y = 0.34 + (this.state === 'attack' ? 0.9 * Math.sin(k * Math.PI) : 0.25);
    rig.scale.setScalar(this.state === 'die' ? Math.max(0.001, 1 - k) : 1);
  }

  updateAngel() {
    const { rig } = this.p;
    rig.position.y = Math.sin(this.clock * 2.4) * 0.08;
    const flap = Math.sin(this.clock * 9) * 0.35;
    rig.userData.wingR.rotation.y = flap;
    rig.userData.wingL.rotation.y = -flap;
  }

  updateHumanoid() {
    const { rig, torso, armR, armL, legR, legL, look, torsoY } = this.p;
    const c = this.clock;
    const k = Math.min(1, this.t / this.dur);
    const s = this.state;
    const sin = Math.sin(k * Math.PI);

    // 每幀先回到基準姿勢，再依狀態疊加
    rig.rotation.set(0, 0, 0);
    rig.position.y = 0;
    rig.scale.setScalar(look.scale);
    torso.rotation.set(0, 0, 0);
    torso.position.set(0, torsoY + Math.sin(c * 3) * 0.012, 0);
    armR.rotation.set(look.guard ? -1.3 : 0.05, 0, look.guard ? 0.25 : 0);
    armL.rotation.set(look.guard ? -1.1 : 0.05, 0, look.guard ? -0.25 : 0);
    legR.rotation.x = legL.rotation.x = 0;
    const tail = torso.userData.scarfTail;
    if (tail) tail.rotation.set(Math.sin(c * 5) * 0.15 - 0.2, Math.sin(c * 3.3) * 0.3, 0);

    if (s === 'run') {
      const sw = Math.sin(c * 13);
      legR.rotation.x = sw * 0.9;
      legL.rotation.x = -sw * 0.9;
      armR.rotation.x += -sw * 0.6;
      armL.rotation.x += sw * 0.6;
      torso.rotation.x = 0.2;
      torso.position.y += Math.abs(sw) * 0.04;
      if (tail) tail.rotation.x = 0.5;
    } else if (s === 'attack1' || s === 'attack2') {
      const left = s === 'attack1', power = this.kind === 'brave';
      const arm = left ? armL : armR, dir = left ? -1 : 1;
      const timing = punchTiming[this.kind]?.[s], contact = timing ? timing[1]/timing[0] : .4;
      const phase = k/contact, plant = Math.min(1,phase/.56);
      const settle = 1-ease(Math.max(0,(k-contact)/(1-contact)));
      const punch = ease(Math.max(0,Math.min(1,(phase-.5)/.5)))*settle;
      const load = Math.sin(Math.PI*Math.min(1,phase))*settle;
      rig.rotation.y = dir*((power ? .58 : .36)*ease(plant)*settle-.3*load);
      torso.rotation.y = dir*(1.05*punch-.65*load);
      torso.rotation.x = .37*punch;
      torso.position.y -= (power ? .14 : .08)*load;
      arm.rotation.x = -.65-(power && !left ? 1.95 : 1.20)*punch;
      arm.position.z = (power ? .47 : .32)*punch;
      legL.rotation.x = -(power ? .90 : .55)*Math.sin(Math.PI*plant)-.38*settle;
      legR.rotation.x = .34*ease(plant)*settle;
    } else if (s === 'attack3') {
      // 迴旋踢
      legR.rotation.x = -1.7 * sin;
      torso.rotation.x = -0.35 * sin;
      torso.rotation.y = -Math.PI * 2 * ease(k);
    } else if (s === 'skill1') {
      // 勇氣衝拳
      armR.rotation.x = -Math.PI / 2;
      armR.position.z = 0.3;
      torso.rotation.x = 0.55;
      legR.rotation.x = 0.9;
      legL.rotation.x = -0.5;
    } else if (s === 'skill2' || s === 'ult') {
      // 氣功彈／超勇氣波：雙手前推
      const push = s === 'ult' ? 1 : ease(Math.min(1, k * 2.5));
      armR.rotation.set(-Math.PI / 2 * push - 0.3 * (1 - push), 0, -0.25);
      armL.rotation.set(-Math.PI / 2 * push - 0.3 * (1 - push), 0, 0.25);
      torso.rotation.x = 0.15;
      legR.rotation.x = -0.4;
      legL.rotation.x = 0.4;
      if (s === 'ult') torso.position.z = Math.sin(c * 40) * 0.015;
    } else if (s === 'skill3') {
      // 氣功震地：舉拳後捶地
      const down = ease(Math.min(1, k * 2.2));
      armR.rotation.x = -3.0 + 2.6 * down;
      torso.rotation.x = -0.2 + 0.9 * down;
      torso.position.y -= 0.3 * down;
      legR.rotation.x = -0.9 * down;
      legL.rotation.x = 0.5 * down;
    } else if (s === 'transform') {
      // 變身：浮起、雙手高舉、緩慢旋轉
      armR.rotation.set(-2.9, 0, -0.3);
      armL.rotation.set(-2.9, 0, 0.3);
      rig.position.y = 0.35 + Math.sin(c * 4) * 0.05;
      rig.rotation.y = this.t * 3;
    } else if (s === 'dodge') {
      torso.rotation.x = 1.0;
      legR.rotation.x = 0.9;
      legL.rotation.x = -0.7;
    } else if (s === 'attack') {
      // 敵人通用攻擊：前段蓄力後仰，後段出手
      const wind = Math.min(1, k / 0.6);
      const strike = k > 0.6 ? (k - 0.6) / 0.4 : 0;
      const hit = Math.sin(strike * Math.PI);
      torso.rotation.x = -0.35 * wind + 0.8 * hit;
      armR.rotation.x = -0.6 * wind - 1.3 * hit;
      armL.rotation.x = -0.6 * wind - 1.3 * hit;
      if (look.boss) { armL.rotation.x = armR.rotation.x = -3.0 * wind + 2.6 * strike; }
    } else if (s === 'stun') {
      torso.rotation.z = Math.sin(c * 8) * 0.25;
      torso.rotation.x = 0.3;
    } else if (s === 'hit') {
      torso.rotation.x = -0.5 * (1 - k);
    } else if (s === 'die') {
      rig.rotation.x = -Math.PI / 2 * ease(Math.min(1, k * 2));
      rig.position.y = 0.2 * look.scale * ease(Math.min(1, k * 2));
      rig.scale.setScalar(look.scale * (k < 0.5 ? 1 : Math.max(0.001, 1 - (k - 0.5) * 2)));
    }
    if (s !== 'attack1' && s !== 'attack2' && s !== 'skill1') { armR.position.z = 0; armL.position.z = 0; }
    else if (s === 'attack1') armR.position.z = 0;
    else if (s === 'attack2') armL.position.z = 0;
  }

  dispose() {
    // 腳下的假陰影是共用的幾何與材質（MeshBasicMaterial），不能跟著釋放
    this.root.traverse((o) => { if (o.isMesh && o.material.isMeshToonMaterial) { o.geometry.dispose(); o.material.dispose(); } });
  }
}

// ---------- GLB 角色 ----------

let loader = null;
const library = {}; // kind -> { scene, clips, cfg }

// cfg 格式見 assets/README.md。載入失敗時回傳 false，呼叫端會退回佔位角色。
export async function loadModel(kind, cfg) {
  try {
    if (!loader) {
      const [{ GLTFLoader }, utils] = await Promise.all([import('../vendor/three/addons/loaders/GLTFLoader.js'), import('../vendor/three/addons/utils/SkeletonUtils.js')]);
      loader = new GLTFLoader();
      SkeletonUtils = utils;
    }
    const url=cfg.url==='assets/runtime/stage-art/brave_guy_charactor03_ganqiao_final_motion.glb'
      ? cfg.url+'?v=20261209hindpaws' : cfg.url;
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const bounds=cfg.cacheBounds?new THREE.Box3().setFromObject(gltf.scene):null;
    // Cache spacious animation bounds once; offscreen crowd clones need not be drawn.
    if(bounds)gltf.scene.traverse(o=>{
      if(o.isSkinnedMesh){o.computeBoundingSphere();o.boundingSphere.radius*=1.55;o.frustumCulled=true;}
    });
    library[kind] = { scene: gltf.scene, clips: gltf.animations, cfg, bounds, motion:new Map() };
    return true;
  } catch (err) {
    console.warn(`[models] ${kind} 載入失敗，改用佔位角色：`, err);
    return false;
  }
}

// The old procedural fan disappears with the placeholder. Keep the same prop on the new hand bone.
function attachCampusProp(kind,model) {
  if (kind!=='qian_school'&&kind!=='lan_school') return null;
  const hand=model.getObjectByName('R_Hand');
  if (!hand) return null;
  const prop=new THREE.Group();
  if (kind==='qian_school') {
    prop.name='Campus Qian | Paper Fan';
    prop.position.set(-.014,-.029,.025);prop.rotation.y=.55;prop.rotation.z=-.33;
    const paper=new THREE.Mesh(new THREE.CircleGeometry(.156,20,0,Math.PI),
      new THREE.MeshToonMaterial({color:0xfff1d8,side:THREE.DoubleSide}));
    paper.rotation.z=Math.PI;prop.add(paper);
    const trim=new THREE.Mesh(new THREE.RingGeometry(.146,.156,20,1,0,Math.PI),
      new THREE.MeshToonMaterial({color:0xe39c58,side:THREE.DoubleSide}));
    trim.rotation.z=Math.PI;trim.position.z=.002;prop.add(trim);
    const gold=new THREE.MeshToonMaterial({color:0xa86d43});
    for (let i=0;i<=6;i++) {
      const theta=-Math.PI*i/6, rib=new THREE.Mesh(new THREE.BoxGeometry(.004,.144,.003),gold);
      rib.position.set(Math.cos(theta)*.072,Math.sin(theta)*.072,.004);
      rib.rotation.z=theta-Math.PI/2;prop.add(rib);
    }
  } else {
    prop.name='Campus Lan | Whistle';
    prop.position.set(0,-.028,.025);
    const body=new THREE.Mesh(new THREE.BoxGeometry(.026,.017,.037),new THREE.MeshToonMaterial({color:0xffd368}));
    const mouth=new THREE.Mesh(new THREE.BoxGeometry(.018,.012,.020),new THREE.MeshToonMaterial({color:0x797684}));
    mouth.position.z=.023;prop.add(body,mouth);prop.visible=false;
  }
  hand.add(prop);
  return prop;
}

function attachKabanClock(kind,model) {
  if(kind!=='kabanKing')return null;
  const hand=model.getObjectByName('L_Hand');
  if(!hand)return null;
  const clock=new THREE.Group();
  clock.name='Overtime king clock';clock.position.set(.016,-.022,.054);clock.rotation.set(.13,-.2,-.16);
  const body=toon(0x46556e),edge=toon(0xb2c6d2),screen=toon(0x14382f),ink=toon(0xaadcb0),button=toon(0xffc878);
  const add=(dims,mat,x,y,z)=>clock.add(mesh(new THREE.BoxGeometry(...dims),mat,x,y,z));
  add([.14,.18,.087],body,0,0,0);
  add([.126,.164,.014],edge,0,0,.044);
  add([.094,.047,.008],screen,0,.034,.054);
  const segments=[
    [-.030,.042,.015,.004],[-.030,.026,.015,.004],[-.022,.034,.004,.017],
    [-.008,.042,.011,.004],[-.008,.025,.011,.004],[-.014,.034,.004,.017],[-.002,.034,.004,.017],
    [.007,.039,.004,.004],[.007,.029,.004,.004],
    [.022,.042,.013,.004],[.022,.025,.013,.004],[.015,.034,.004,.018],[.029,.034,.004,.018]
  ];
  for(const [x,y,w,h] of segments)add([w,h,.003],ink,x,y,.060);
  add([.086,.018,.008],screen,0,-.025,.054);
  add([.042,.014,.009],button,0,-.054,.055);
  hand.add(clock);
  return clock;
}

// Select only vertices skinned to the striking glove. The mesh provides its own
// depth and silhouette even when the hero punches towards or away from camera.
function bindNightmareGlove(mesh,fists){
 const bones=fists.map(hand=>mesh.skeleton.bones.indexOf(hand));
 if(bones.includes(-1))return null;
 const light={value:new THREE.Vector2(-1,0)};
 mesh.material.onBeforeCompile=shader=>{
  shader.uniforms.strikingGlove=light;
  shader.vertexShader='uniform vec2 strikingGlove; varying float gloveWeight;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
   #include <skinning_vertex>
   vec4 jointMask=1.-step(vec4(.5),abs(vec4(skinIndex)-strikingGlove.x));
   gloveWeight=smoothstep(.22,.8,dot(jointMask,skinWeight))*strikingGlove.y;
  `);
  shader.fragmentShader='varying float gloveWeight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
   outgoingLight+=vec3(.43,.14,.65)*gloveWeight*(.20+.80*edge*edge);
   #include <opaque_fragment>
  `);
 };
 return {bones,light};
}

export class GltfVisual extends ImpactVisual {
  constructor(kind,appearance=null) {
    super();
    const { scene, clips, cfg, bounds, motion } = library[kind];
    this.kind = kind;
    this.cfg = cfg;
    this.ownedMats = cfg.cacheBounds ? new Set() : null;
    this.root = new THREE.Group();
    const model = SkeletonUtils.clone(scene);
    model.updateMatrixWorld(true); // 骨架世界矩陣要先更新，否則蒙皮模型的包圍盒會算錯
    const box = bounds || new THREE.Box3().setFromObject(model);
    if (PLAYER_STRIDE) fitCostume(THREE, model, kind, box);
    this.newStride = PLAYER_STRIDE && appearance?.player === true;
    this.strikeStyle = this.newStride && (!!punchTiming[kind] || kind==='angel_playable');
    if (this.newStride) this.useStrideSkin = prepareStrideSkin(THREE, model, kind, box);
    // The 1-4 boss shares the glove defect, but keeps its own combat clips.
    else if (PLAYER_STRIDE && kind === "nightmare") prepareStrideSkin(THREE, model, kind, box)?.(1);
    const size = box.getSize(new THREE.Vector3());
    const scale = (appearance?.height || cfg.height || 1.5) / (size.y || 1);
    model.scale.setScalar(scale);
    model.position.y = -box.min.y * scale;
    model.rotation.y = cfg.rotationY || 0;
    this.impactPivot = new THREE.Group();
    this.root.add(this.impactPivot);
    this.impactPivot.add(model);
    if (punchTiming[kind]) {
      const prefix = kind === 'worker' ? ['L_','R_'] : ['mixamorigLeft','mixamorigRight'];
      this.fists = prefix.map(side => model.getObjectByName(side + 'Hand'));
    }
    this.groundHeight=appearance?.height || cfg.height;
    if (cfg.clips.run && !['student','worker','brave','angel_playable'].includes(kind)) {
      this.footing=createEnemyFooting(this.root,model,kind);
    }
    this.campusProp=attachCampusProp(kind,model);
    this.kabanClock=attachKabanClock(kind,model);
    this.wakeBed=appearance?.kingWake?buildFolaidiBed(THREE,document.documentElement.lang):null;
    if(this.wakeBed)this.root.add(this.wakeBed);


    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    const role=appearance?.role || kind, profile=performances[role];
    this.motionRole=role;
    if(profile)this.ink=new ActorInk(role,this.root,model,appearance?.height || cfg.height || 1.5);
    const states={...cfg.clips};
    if(profile?.beats.rescue)states.rescue=states.idle;
    if (states.run && !states.stun) states.stun=states.idle;
    if (kind==='nightmare') states.talk=states.idle;
    if(['student_spirit','brave_spirit','angel'].includes(kind))for(const state of ['skill1','skill2','skill3','ult',...(kind==='student_spirit'?['assistTransform']:[])])states[state]=cfg.clips.idle;
    for (const [state, clipName] of Object.entries(states)) {
      const clip = THREE.AnimationClip.findByName(clips, appearance?.kingWake&&state==='spawn'?'KingWake':clipName);
      if (!clip) continue;
      const strike=this.strikeStyle && offensiveMove(state);
      const key = (strike?'player/':'') + role + '/' + state + '/' + clip.name+(MOTION_V2?'/motion-v2':'');
      if (!motion.has(key)) {
        const companion = companionClip(THREE,scene,clip,kind,state);
        const punch = companion || polishPunchClip(THREE, scene, clip, kind, state, strike);
        const base=punch !== clip ? punch : combatClip(THREE,scene,clip,kind,state,false,cfg.rotationY);
        const performed=performanceClip(THREE,scene,base,role,state);
        const polished=MOTION_V2?polishActorClip(THREE,scene,performed,role,state):performed;
        motion.set(key,strike ? finishStrike(THREE,scene,polished,kind,state,cfg.rotationY||0) : polished);
        if (state==='attack' && hasAttackVariant(kind)) {
          const alternate=combatClip(THREE,scene,clip,kind,state,true,cfg.rotationY);
          const performedAlternate=performanceClip(THREE,scene,alternate,role,state);
          motion.set(key+'/alternate',MOTION_V2?polishActorClip(THREE,scene,performedAlternate,role,state):performedAlternate);
        }
      }
      this.actions[state] = this.mixer.clipAction(motion.get(key));
      if (state === 'attack' && motion.has(key+'/alternate')) this.alternateAttack=this.mixer.clipAction(motion.get(key+'/alternate'));
    }
    if (['student','worker','brave','nightmare','angel_playable'].includes(kind) && !appearance?.role) {
      const source = THREE.AnimationClip.findByName(clips,cfg.clips.run);
      const gaitKey=this.newStride?'playerGait/stride':MOTION_V2?'playerGait/motion-v2':'playerGait';
      if (source && !motion.has(gaitKey)) {
        const idle = THREE.AnimationClip.findByName(clips,cfg.clips.idle);
        const baked=this.newStride
          ? buildPlayerStride(THREE,scene,source,kind,cfg.rotationY)
          : buildPlayerGait(THREE,scene,source,kind,cfg.rotationY,idle);
        if(MOTION_V2&&baked)for(const gait of Object.values(baked))gait.clip=polishActorClip(THREE,scene,gait.clip,role,'run');
        motion.set(gaitKey,baked);
      }
      const gait = motion.get(gaitKey);
      if (gait) this.gaits = Object.fromEntries(Object.entries(gait).map(([mode,{clip,stride,offset}]) =>
        [mode,{action:this.mixer.clipAction(clip),stride:stride*scale,offset}]));
    }
    this.transition=MOTION_V2?new PoseTransition(THREE,this.mixer,[...Object.values(this.actions),...Object.values(this.gaits||{}).map(g=>g.action),this.alternateAttack]):null;
    this.current = null;
    this.state = '';
    this.flashT = 0;
    this.mats = [];
    model.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        this.ownedMats?.add(o.material);
        if(kind==='brave')applyBraveToon(o);
        if(kind==='nightmare'&&o.isSkinnedMesh)this.glove=bindNightmareGlove(o,this.fists);
        if (o.material.emissive) this.mats.push({ m: o.material, e: o.material.emissive.getHex(), i: o.material.emissiveIntensity });
      }
    });

    // 武器：若 manifest 另有 sword 模型且指定了手部骨骼，就掛上去
    if (cfg.weapon && library[cfg.weapon.kind] && cfg.weapon.bone) {
      const bone = model.getObjectByName(cfg.weapon.bone);
      if (bone) {
        const w = library[cfg.weapon.kind].scene.clone();
        const wc = cfg.weapon;
        w.scale.setScalar((wc.scale || 1) / scale);
        if (wc.position) w.position.fromArray(wc.position);
        if (wc.rotation) w.rotation.fromArray(wc.rotation);
        bone.add(w);
      }
    }
    this.panProp=null;
    if(kind==='jiamang'&&!appearance?.height) {
      const hand=model.getObjectByName('R_Hand');
      if(hand){this.panProp=buildJiamangPan(THREE,.105);this.panProp.position.set(0,-.042,.197);this.panProp.rotation.z=-.22;this.panProp.visible=false;hand.add(this.panProp);}
    }
    this.play('idle');
  }

  releasePan(){if(this.panProp)this.panProp.visible=false;}

  updateSpawn(progress) {
    if(!this.wakeBed)return;
    const u=Math.max(0,Math.min(1,(progress-.54)/.46));
    this.wakeBed.visible=u<1;
    this.wakeBed.position.y=-u*.36;
    this.wakeBed.scale.setScalar(1-u*u*.98);
  }

  pick(state) {
    if (this.actions[state]) return this.actions[state];
    if (/^attack\d$/.test(state)) return this.actions.attack1 || this.actions.attack;
    if (/^skill\d$/.test(state)) return this.actions.attack3 || this.actions.attack1 || this.actions.attack;
    if (state === 'ult') return this.actions.skill2 || this.actions.attack1 || this.actions.attack;
    if (state === 'transform' || state === 'stun') return this.actions.idle;
    if (state === 'dodge') return this.actions.run;
    return this.actions.idle;
  }

  playLocomotion(speed) {
    if (!this.gaits || speed < .02) return super.playLocomotion(speed);
    if (this.reactionLeft>0 && this.state==='hit') return;
    const wasRunning = this.current===this.gaits.run.action;
    const walkCyclesPerSecond = speed / (this.gaits.walk.stride * this.root.scale.z);
    const threshold = this.newStride ? (wasRunning ? 2.10 : 2.20) : (wasRunning ? 1.88 : 1.94);
    const mode = walkCyclesPerSecond > threshold ? 'run' : 'walk';
    const {action,stride,offset} = this.gaits[mode];
    if (this.current!==action) {
      const previous = wasRunning ? this.gaits.run : this.gaits.walk;
      const phase = this.current===previous.action ? this.current.time + previous.offset : 0;
      action.reset().setLoop(THREE.LoopRepeat,Infinity);
      action.time = (phase - offset + 1) % 1;
      if(this.transition)this.transition.to(action,.09);
      else if (this.current) action.crossFadeFrom(this.current,.09,false);
      this.current = action.play();
      this.state = 'run';
      this.transitionSkin(1);
    }
    action.timeScale = speed / (stride*this.root.scale.z);
  }

  playGroundStride(mode,speed) {
    const stopped=mode==='idle' || speed<.015;
    // A single blocked tick at melee range should pause the run clip in
    // place, without crossfading through idle and restarting its cycle.
    const state=stopped ? (this.state==='run' && this.footing?.briefStop ? 'run' : 'idle') : mode;
    this.play(state);
    if (this.state!==state) return;
    this.footing?.select(stopped?'idle':state,speed);
    if (state!=='idle' && this.current) {
      const stride=this.footing?.stride || this.groundHeight*1.3;
      this.current.timeScale=speed*this.current.getClip().duration/(stride*this.root.scale.x);
    }
  }

  updateGroundFeet(dt) { this.footing?.update(dt); }

  clearGroundFeet(force=false) { if (force || !this.footing?.transitioning) this.footing?.release(); }

  playReaction(state,duration){
    this.reactionLeft=0;
    this.play(state,duration);
    this.reactionLeft=duration*.91;
  }

  play(state, dur = 0.4) {
    if (this.reactionLeft>0 && (state==='idle' || (state==='run' &&
      (this.state==='hit' || (this.kind==='incubus_final' && this.state==='spawn'))))) return;
    this.reactionLeft=0;
    if (state==='idle') this.footing?.select('idle',0);
    else if (state!=='run' && state!=='backstep') this.footing?.interrupt();
    if (state === this.state && !ONE_SHOT.has(state)) return;
    this.state = state;
    if(this.kind==='lan_school'&&this.campusProp)this.campusProp.visible=state==='skill1';
    if(this.wakeBed&&state!=='spawn')this.wakeBed.visible=false;
    if(this.panProp)this.panProp.visible=state==='attack';
    let next = this.pick(state);
    if (state === 'attack' && this.alternateAttack) {
      if (this.useAlternate) next = this.alternateAttack;
      this.useAlternate = !this.useAlternate;
    }
    if (!next) return;
    next.reset();
    if (ONE_SHOT.has(state)) {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
      next.timeScale = next.getClip().duration / Math.max(0.05, dur); // 讓動作長度對齊判定時間
    } else {
      next.setLoop(THREE.LoopRepeat, Infinity);
      next.timeScale = 1;
    }
    const strike=this.strikeStyle && this.gaits && offensiveMove(state);
    if(this.transition && strike){
      const moving=this.current===this.gaits.run.action || this.current===this.gaits.walk.action;
      const gait=moving && !this.transition.duration ? this.current : null;
      const phase=gait?.time;
      const {legs,arms}=strikeWindow(this.kind,state,dur,moving);
      this.transition.to(next,legs);
      if(this.transition.duration)carryStep(THREE,this.transition,gait,phase,arms);
    }
    else if(this.transition)this.transition.to(next,motionTransitionSeconds(this.motionRole,state,dur));
    else if (this.current && this.current !== next && (punchTiming[this.kind]?.[state] || state === 'hit' || state === 'attack')) next.crossFadeFrom(this.current, Math.min(.032, dur * .12), false);
    else if (this.current && this.current !== next && state==='spawn')this.current.stop();
    else if (this.current && this.current !== next) next.crossFadeFrom(this.current, this.kind==='brave' && ['dodge','skill1','skill2','skill3','ult','hit','transformArrival','burst'].includes(state) ? Math.min(0.05,dur*0.2) : 0.1, false);
    next.play();
    const gesture=this.strikeStyle && this.kind==='nightmare' && (state==='talk' || state==='hit');
    this.transitionSkin(strike || gesture ? 1 : 0);
    this.current = next;
  }

  // Keep the displayed skin on interruptions, including a change of
  // direction halfway between a punch and the first step.
  transitionSkin(target) {
    if (!this.useStrideSkin) return;
    const current = this.skinAmount ?? 0;
    const blendEntry = this.strikeStyle || this.kind === 'angel_playable' || this.kind === 'nightmare';
    if (current !== target && this.transition?.duration && (!target || blendEntry)) {
      this.skinFrom = current;
      this.skinTo = target;
    } else {
      this.skinFrom = null;
      this.skinAmount = target;
      if (current || target) this.useStrideSkin(target);
    }
  }

  flash(compact = false) {
    this.flashT = compact ? .065 : .12;
    this.flashIntensity = compact ? .24 : .6;
  }

  glow(on, color = 0xffffff) {
    this.glowOn = on;
    for (const m of this.mats) { m.m.emissive.setHex(on ? color : m.e); m.m.emissiveIntensity = on ? 1.2 : m.i; }
  }

  update(dt) {
    this.updateRecoil(dt);
    this.reactionLeft=Math.max(0,(this.reactionLeft||0)-dt);
    this.footing?.restore();
    this.transition?.update(dt);
    this.mixer.update(dt);
    if (this.skinFrom != null) {
      const fade = this.transition;
      const t = fade.duration ? fade.elapsed / fade.duration : 1;
      // A stop brings the hands back beside the hips before removing the fix.
      const weight = this.state==='idle' ? THREE.MathUtils.smoothstep(t,.75,1) : t;
      this.skinAmount = THREE.MathUtils.lerp(this.skinFrom, this.skinTo, weight);
      this.useStrideSkin(this.skinAmount);
      if (t>=1) this.skinFrom = null;
    }
    if(this.current){
      const punch=this.glove&&(this.state==='attack1'||this.state==='attack2');
      if(this.glove){
        const index=this.state==='attack2'?1:0;
        const phase=this.current.time/this.current.getClip().duration;
        const beat=this.ink.profile.beats[this.state];
        const strength=punch?Math.max(0,1-Math.abs(phase-beat)/.24):0;
        this.glove.light.value.set(this.glove.bones[index],strength);
      }
      this.ink?.update(!punch&&this.actions[this.state]?this.state:'',this.current,this.current===this.alternateAttack);
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      if (!this.glowOn) for (const s of this.mats) {
        s.m.emissive.setHex(on ? 0xffffff : s.e);
        s.m.emissiveIntensity = on ? this.flashIntensity : s.i;
      }
    }
  }

  dispose() {
    this.ink?.dispose();
    this.transition?.dispose();
    this.useStrideSkin?.dispose?.();
    this.mixer.stopAllAction();
    if(this.ownedMats){
      const model=this.mixer.getRoot();
      this.mixer.uncacheRoot(model);
      const skins=new Set();model.traverse(o=>{if(o.isSkinnedMesh)skins.add(o.skeleton);});
      for(const skin of skins)skin.dispose();
      for(const mat of this.ownedMats)mat.dispose();
      this.ownedMats.clear();
    }
    for(const prop of [this.wakeBed,this.panProp,this.kabanClock])if(prop) {
      const geometries=new Set(),materials=new Set();
      prop.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
      for(const g of geometries)g.dispose();
      for(const m of materials){m.map?.dispose();m.dispose();}
      prop.removeFromParent();
    }
    if(this.campusProp) {
      const materials=new Set();
      this.campusProp.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material);}});
      for(const mat of materials)mat.dispose();
      this.campusProp.removeFromParent();
    }
  }
}

// shadow=false 時這個角色不投射即時陰影（成群的小怪用，省掉一半的繪製次數）
export function createVisual(kind, shadow = true, appearance=null) {
  const modelKind=appearance?.modelKind||kind;
  const v = library[modelKind] ? new GltfVisual(modelKind,appearance) : new ProcVisual(kind);
  if (!shadow) v.root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return v;
}
