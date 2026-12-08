import {buildPlayerGait} from '../js/player-gait.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {GltfVisual,ProcVisual} from '../js/visuals.js';
import {performances,performanceClip} from '../js/actor-performance.js';
import {combatClip,hasAttackVariant} from '../js/combat-motion.js';
import {polishPunchClip, punchTiming} from '../js/protagonist-punch.js';

const root = new URL('../', import.meta.url);
const {models} = JSON.parse(readFileSync(new URL('assets/manifest.json', root)));

// The GLB's embedded skeleton and animations can be sampled in Node without decoding its textures.
async function loadRig(path) {
  const glb = readFileSync(new URL(path, root)), jsonLength = glb.readUInt32LE(12);
  const scene = JSON.parse(glb.subarray(20, 20 + jsonLength));
  delete scene.materials;
  delete scene.images;
  delete scene.textures;
  for (const mesh of scene.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  glb.fill(0x20, 20, 20 + jsonLength);
  glb.write(JSON.stringify(scene), 20, jsonLength);
  return new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
}

for (const kind of ['student', 'worker', 'brave','nightmare']) {
  test(kind + ' punches extend at contact and recover to their original pose', async () => {
    const {scene, animations} = await loadRig(models[kind].url);
    const chest = scene.getObjectByName({student: 'mixamorigChest', worker: 'Chest', nightmare:'mixamorigChest', brave: 'mixamorigSpine2'}[kind]);
    for (const [state, side] of [['attack1', 'Left'], ['attack2', 'Right']]) {
      const original = THREE.AnimationClip.findByName(animations, models[kind].clips[state]);
      const polished = polishPunchClip(THREE, scene, original, kind, state);
      const hand = scene.getObjectByName(kind === 'worker' ? side[0] + '_Hand' : 'mixamorig' + side + 'Hand');
      const reach = (clip, t) => {
        const mixer = new THREE.AnimationMixer(scene);
        mixer.clipAction(clip).setLoop(THREE.LoopOnce).play();
        mixer.setTime(clip.duration * t);
        const distance = hand.getWorldPosition(new THREE.Vector3()).z - chest.getWorldPosition(new THREE.Vector3()).z;
        mixer.stopAllAction();
        mixer.uncacheRoot(scene);
        return distance;
      };
      const [duration, hitAt] = punchTiming[kind][state];
      const atHit = reach(polished, hitAt / duration);
      const samples = Array.from({length: 97}, (_, i) => reach(polished, Math.min(i / 96, .99999)));
      const upper=scene.getObjectByName(kind==='worker'?side[0]+'_Arm':'mixamorig'+side+'Arm');
      const lower=scene.getObjectByName(kind==='worker'?side[0]+'_Forearm':'mixamorig'+side+'ForeArm');
      const mixer=new THREE.AnimationMixer(scene);
      const action=mixer.clipAction(polished);
      action.setLoop(THREE.LoopOnce,1).play();
      const handPath=phase=>{
        mixer.setTime(phase);
        const world=node=>node.getWorldPosition(new THREE.Vector3());
        const shoulder=world(upper), elbow=world(lower), fist=world(hand);
        return fist.clone().sub(shoulder).divideScalar(shoulder.distanceTo(elbow)+elbow.distanceTo(fist));
      };
      const hit=hitAt/duration, loaded=handPath(hit*.42), contact=handPath(hit);
      const uppercut = kind==='brave' && side==='Right';
      const extension = uppercut ? .70 : .80;
      assert.ok(contact.z>extension && handPath(hit+.11).z>extension,'extension held through contact');
      if (uppercut) assert.ok(loaded.y<-.45 && contact.y>.53,'uppercut rises from the waist');
      else if (kind==='brave') assert.ok(loaded.y<-.24 && contact.z>.93,'super straight chambers low');
      else assert.ok(side==='Left' ? Math.abs(loaded.x)<.36 : loaded.x<-.53 && contact.x>.18,'jab and hook silhouettes');

      const foot=scene.getObjectByName(kind==='worker'?'L_Foot':'mixamorigLeftFoot');
      const thigh=scene.getObjectByName(kind==='worker'?'L_Thigh':'mixamorigLeftUpLeg');
      const footAt=phase=>{mixer.setTime(phase);return foot.getWorldPosition(new THREE.Vector3());};
      const start=footAt(0), length=start.distanceTo(thigh.getWorldPosition(new THREE.Vector3()));
      const lift=footAt(hit*.28), planted=footAt(hit*.56);
      assert.ok(lift.y-start.y>length*.12,'front foot lifts');
      assert.ok(planted.z-start.z>length*(kind==='brave' ? .48 : .30),'front foot steps forward');
      assert.ok(Math.abs(planted.y-start.y)<length*.02,'front foot lands at floor height');
      assert.ok(footAt(hit+.08).distanceTo(planted)<length*.02,'foot stays planted through the hit');
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      assert(atHit >= Math.max(...samples) * .91);
      assert(atHit - samples[0] > .10 && atHit - samples.at(-1) > .10);
      assert(Math.abs(reach(original, 0) - samples[0]) < .003);
      assert(Math.abs(reach(original, .99999) - samples.at(-1)) < .003);
      assert(polished.tracks.every(track => track.values.every(Number.isFinite)));
    }
  });
}


test('all six regular enemies have distinct strikes at the same contact time',async()=>{
  for(const kind of ['ganqiao','ganqiao_mid','folaidi','jiasen','jiamang','kaban']){
    assert.ok(hasAttackVariant(kind));
    const {scene,animations}=await loadRig(models[kind].url);
    const source=THREE.AnimationClip.findByName(animations,models[kind].clips.attack);
    const primary=combatClip(THREE,scene,source,kind,'attack');
    const alternate=combatClip(THREE,scene,source,kind,'attack',true);
    const torso=kind.startsWith('ganqiao')?'Body.quaternion':'Chest.quaternion';
    const track=clip=>clip.tracks.find(t=>t.name===torso);
    const at=(clip,f)=>new THREE.Quaternion().fromArray(track(clip).createInterpolant().evaluate(f*source.duration));
    const contact={ganqiao:2/3,ganqiao_mid:2/3,folaidi:.7/.95,jiasen:.75,jiamang:.8/1.05,kaban:.55/.8}[kind];
    assert.equal(primary.duration,source.duration);assert.equal(alternate.duration,source.duration);
    assert.ok(at(primary,contact).angleTo(at(alternate,contact))>.38,kind+' second delivery');
    assert.ok(at(primary,1).angleTo(at(alternate,1))<.003,kind+' recover');
    const changed=source.tracks.some((t,i)=>t!==primary.tracks[i]&&t.values.some((v,j)=>Math.abs(v-primary.tracks[i].values[j])>.008));
    assert.ok(changed,kind+' authored motion is amplified');
    for(const clip of [primary,alternate])assert.ok(clip.tracks.every(t=>t.values.every(Number.isFinite)));
  }
});


test('a side impact tips the body away and returns it to its planted origin',()=>{
  const mob = new ProcVisual('baguashe');
  for (const side of [-1,1]) {
    mob.recoil(side,0,.46,side*.5,true);
    mob.update(1/30);
    const top = mob.impactPivot.localToWorld(new THREE.Vector3(0,1,0));
    assert.ok(side*top.x>.35);
    assert.ok(side*mob.impactPivot.rotation.y>.2);
    mob.update(.3);
    assert.ok(mob.impactPivot.quaternion.angleTo(new THREE.Quaternion())<.001);
    assert.ok(mob.root.position.lengthSq()===0);
  }
  mob.dispose();
});

for (const [kind,cfg] of Object.entries(models).filter(([,cfg])=>cfg?.url)) {
  test(kind+' has playable clips with a distinct idle and intact timing',async()=>{
    const {scene,animations}=await loadRig(cfg.url);
    const clips={...cfg.clips};
    if (clips.run && !clips.stun) clips.stun=clips.idle;
    if (kind==='nightmare') clips.talk=clips.idle;
    const baked={};
    for (const [state,name] of Object.entries(clips)) {
      const source=THREE.AnimationClip.findByName(animations,name);
      assert.ok(source,name);
      const punch=polishPunchClip(THREE,scene,source,kind,state);
      const clip=punch===source ? combatClip(THREE,scene,source,kind,state,false,cfg.rotationY) : punch;
      baked[state]=clip;
      assert.equal(clip.duration,punch===source ? source.duration : 1);
      assert.ok(clip.validate(),state+' has finite keys');
      // Even single-clip companions need visible movement at the actual bone, not an empty wrapper clip.
      if (state==='idle') {
        const at=track=>new THREE.Quaternion().fromArray(track.createInterpolant().evaluate(clip.duration*.25));
        assert.ok(clip.tracks.some(track=>{
          if (!track.name.endsWith('.quaternion')) return false;
          const node=scene.getObjectByName(track.name.split('.')[0]);
          assert.ok(node,track.name);
          const old=source.tracks.find(t=>t.name===track.name);
          return at(track).angleTo(old?at(old):node.quaternion)>.035;
        }),'idle changes the quarter-cycle pose');
      }
    }
    if(kind==='angel_playable'){
      const arm=clip=>clip.tracks.find(t=>t.name==='mixamorigLeftArm.quaternion');
      const rotation=clip=>new THREE.Quaternion().fromArray(arm(clip).createInterpolant().evaluate(clip.duration*.13));
      assert.ok(rotation(baked.skill2).angleTo(rotation(baked.skill3))>.8,'open nova and raised shield differ');
    }
  });
}


test('nightmare combo shows each swing before its original damage beat',async()=>{
  globalThis.location={search:''};
  const {createNightmareBossSkills}=await import('../js/nightmare-boss-skills.js');
  const events=[], hero={pos:new THREE.Vector3(0,0,2)};
  const e={pos:new THREE.Vector3(),cast:{t:0},def:{},visual:{actions:{attackWindup:true},
    play(state){events.push([state,e.cast.t]);}}};
  const {moves}=createNightmareBossSkills({hero,say(){},fx:{telegraph(){},slash(){}},
    hurt(damage,from){assert.equal(from,e.pos);events.push([damage,e.cast.t]);}});
  moves.nPunch.start(e);
  for(let i=1;i<=190;i++){e.cast.t=i/100;moves.nPunch.update(e);}
  assert.deepEqual(events.map(([event])=>event),['attackWindup','attack1',85,'attack2',110,'attack3',170]);
  assert.deepEqual(events.filter(([event])=>typeof event==='number').map(([,t])=>t),[.55,.99,1.5]);
  for(const i of [2,4,6]) assert.ok(events[i][1]-events[i-1][1]>.12);
});


const sharedSkeletons={midKing:'ganqiao_mid',jiamangKing:'jiamang',folaidiKing:'folaidi'};
test('all shipped actor models and the three shared-rig bosses have a performance',()=>{
  const shipped=Object.keys(models).filter(k=>models[k]?.url);
  assert.deepEqual(Object.keys(performances).sort(),[...shipped,...Object.keys(sharedSkeletons)].sort());
});

for(const [role,profile] of Object.entries(performances)){
  test(role+' release drives two real joints and recovers without changing clip timing',async()=>{
    const kind=sharedSkeletons[role]||role,cfg=models[kind];
    const {scene,animations}=await loadRig(cfg.url);
    assert.ok(scene.getObjectByName(profile.joint),'emitter bone');
    for(const [state,beat] of Object.entries(profile.beats)){
      const name=state==='rescue'||(kind==='nightmare'&&state==='talk')?cfg.clips.idle:cfg.clips[state];
      const src=THREE.AnimationClip.findByName(animations,name);
      assert.ok(src,state+' source');assert.ok(beat>0&&beat<1);
      const out=performanceClip(THREE,scene,src,role,state);
      assert.equal(out.duration,src.duration);
      const changed=out.tracks.filter(track=>!src.tracks.includes(track));
      assert.equal(changed.length,2,state+' lead and follow');
      for(const track of changed){
        const bone=scene.getObjectByName(track.name.split('.')[0]);
        const old=src.tracks.find(t=>t.name===track.name)?.createInterpolant(), edited=track.createInterpolant();
        const delta=t=>{
          const original=old?new THREE.Quaternion().fromArray(old.evaluate(t)):bone.quaternion;
          return original.angleTo(new THREE.Quaternion().fromArray(edited.evaluate(t)).normalize());
        };
        assert.ok(delta(0)<.002 && delta(src.duration)<.002,state+' endpoints');
        assert.ok(Math.max(...[beat-.08,beat,beat+.065].map(t=>delta(Math.min(1,Math.max(0,t))*src.duration)))>.055,state+' visible turn');
      }
    }
  });
}

for (const kind of ['student','worker','brave','nightmare','angel_playable']) {
  test(kind + ' alternating contacts stay planted through walk and run', async () => {
    const {scene,animations} = await loadRig(models[kind].url);
    const cfg = models[kind];
    const source = THREE.AnimationClip.findByName(animations,cfg.clips.run);
    const scale = cfg.height / new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()).y;
    const feet = ['Left','Right'].map(s => scene.getObjectByName(kind==='worker' ? s[0]+'_Foot' : 'mixamorig'+s+'Foot'));
    const before = feet.map(b => b.getWorldPosition(new THREE.Vector3()));
    const gaits = buildPlayerGait(THREE,scene,source,kind,cfg.rotationY,THREE.AnimationClip.findByName(animations,cfg.clips.idle));
    feet.forEach((b,i) => assert.ok(b.getWorldPosition(new THREE.Vector3()).distanceTo(before[i]) < 1e-5));
    const posture = {};
    const bone = name => scene.getObjectByName((kind==='worker' ? '' : 'mixamorig')+name);
    const facing = new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),-(cfg.rotationY||0));
    for (const [mode,{clip,stride,offset}] of Object.entries(gaits)) {
      const mixer = new THREE.AnimationMixer(scene);
      mixer.clipAction(clip).play();
      const worldAt = (leg,t) => {
        mixer.setTime((t+1)%1);
        return feet[leg].getWorldPosition(new THREE.Vector3())
          .applyAxisAngle(new THREE.Vector3(0,1,0),cfg.rotationY||0).multiplyScalar(scale);
      };
      for (const leg of [0,1]) {
        const strike = 1-offset + leg*.5;
        const contact = mode==='run' ? .30 : .55;
        const first = worldAt(leg,strike+.025);
        for (let p=.055;p<contact-.025;p+=.03) {
          const end = worldAt(leg,strike+p);
          end.z += (p-.025)*stride*scale;
          assert.ok(first.distanceTo(end)<.025,mode+' foot drift '+first.distanceTo(end));
        }
        const peak = worldAt(leg,strike+contact+(1-contact)*.5);
        assert.ok(peak.y-first.y > (mode==='run' ? .17 : .065), mode+' swing clearance');
      }
      let tilt = 0;
      const swing = [];
      for (let i=0; i<48; i++) {
        mixer.setTime(i/48);
        const hip = bone('Hips').getWorldPosition(new THREE.Vector3());
        const upper = bone('Head').getWorldPosition(new THREE.Vector3()).sub(hip);
        tilt += Math.atan2(upper.dot(facing),upper.y);
        const wrist = bone(kind==='worker' ? 'R_Hand' : 'RightHand').getWorldPosition(new THREE.Vector3());
        swing.push(wrist.sub(hip).dot(facing)*scale);
      }
      posture[mode] = {tilt:tilt*180/(48*Math.PI),swing:Math.max(...swing)-Math.min(...swing)};
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    }
    assert.ok(Math.abs(posture.walk.tilt)<8, 'walk stays upright');
    assert.ok(posture.run.tilt-posture.walk.tilt>3, 'running visibly leans forward');
    assert.ok(posture.walk.swing>.09 && posture.walk.swing<.85*posture.run.swing,
      'walking retains a smaller counter-swing than running');
  });
}

test('changing gait preserves the supporting leg and advances at actual ground speed', () => {
  const actor = Object.create(GltfVisual.prototype);
  const root = new THREE.Group(), mixer = new THREE.AnimationMixer(root);
  const action = name => mixer.clipAction(new THREE.AnimationClip(name,1,[]));
  Object.assign(actor,{root, actions:{idle:action('idle')}, gaits:{
    walk:{action:action('walk'), stride:1.2, offset:.34},
    run:{action:action('run'), stride:2.8, offset:.15},
  }});
  actor.playLocomotion(1.2);
  mixer.update(.21);
  const walkPhase = (actor.current.time+actor.gaits.walk.offset)%1;
  actor.playLocomotion(5.6);
  assert.equal(actor.current,actor.gaits.run.action);
  assert.ok(Math.abs((actor.current.time+actor.gaits.run.offset)%1-walkPhase)<1e-8);
  assert.equal(actor.current.timeScale,2);
  actor.gaits.walk.stride = 1.881; // Brave at 38% of its 8.6 units/s top speed.
  actor.playLocomotion(.38*8.6);
  assert.equal(actor.current,actor.gaits.walk.action);
  actor.playLocomotion(0);
  assert.equal(actor.current,actor.actions.idle);
});
