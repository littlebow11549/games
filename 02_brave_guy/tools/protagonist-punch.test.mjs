import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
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

for (const kind of ['student', 'worker', 'brave']) {
  test(kind + ' punches extend at contact and recover to their original pose', async () => {
    const {scene, animations} = await loadRig(models[kind].url);
    const chest = scene.getObjectByName({student: 'mixamorigChest', worker: 'Chest', brave: 'mixamorigSpine2'}[kind]);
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
      assert(atHit >= Math.max(...samples) * .91);
      assert(atHit - samples[0] > .10 && atHit - samples.at(-1) > .10);
      assert(Math.abs(reach(original, 0) - samples[0]) < .003);
      assert(Math.abs(reach(original, .99999) - samples.at(-1)) < .003);
      assert(polished.tracks.every(track => track.values.every(Number.isFinite)));
    }
  });
}
