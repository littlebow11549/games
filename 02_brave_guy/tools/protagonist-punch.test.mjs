import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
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
      assert.ok(contact.z>.82 && handPath(hit+.11).z>.80,'extension held through contact');
      assert.ok(side==='Left' ? Math.abs(loaded.x)<.36 : loaded.x<-.53 && contact.x>.18,'jab and hook silhouettes');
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
