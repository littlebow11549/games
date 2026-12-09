import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadRig, models} from './glb-fixture.mjs';

test('planted dragon hind pads and their outer edges stay together while the body turns', async () => {
  const {scene} = await loadRig(models.ganqiaoFull.url);
  scene.updateMatrixWorld(true);
  const mesh = scene.getObjectByProperty('isSkinnedMesh', true);
  const body = mesh.skeleton.getBoneByName('Body');
  // These are the same two pairs sampled by the game-camera replay.
  const pads = [['L_HindPaw', [16855, 15476]], ['R_HindPaw', [348, 318]]];
  const vertex = index => mesh.localToWorld(mesh.getVertexPosition(index, new T.Vector3()));
  const initial = pads.map(([name, indices]) => {
    const bone = mesh.skeleton.getBoneByName(name);
    return {bone, transform:bone.matrixWorld.clone(), points:indices.map(vertex), indices};
  });
  body.rotation.y += .35;
  body.position.x += .03;
  scene.updateMatrixWorld(true);
  for (const {bone, transform, points, indices} of initial) {
    const local = bone.parent.matrixWorld.clone().invert().multiply(transform);
    local.decompose(bone.position, bone.quaternion, bone.scale);
    bone.updateWorldMatrix(true, false);
    indices.forEach((index, i) => assert.ok(vertex(index).distanceTo(points[i]) < 1e-6,
      bone.name + ' vertex ' + index + ' moved with the body'));
  }
});
