import test from 'node:test';
import assert from 'node:assert/strict';
import './register.mjs';

const THREE = await import('three');
const { STORM_MODELS, stormModels, stormModelUrl } = await import('../../js/world/storm-models.js');

const tick = () => new Promise(r => setTimeout(r, 5));
const scene = () => { const s = new THREE.Group(); s.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); return { scene: s }; };

test('storm props swap in when ready and keep the built-in shape on failure', async () => {
  const kit = stormModels(url => url.includes('guardian') ? Promise.reject(new Error('offline')) : Promise.resolve(scene()));
  const early = kit.host('prop_echostele', new THREE.Object3D()), broken = kit.host('prop_stormguardian', new THREE.Object3D());
  assert.equal(early.userData.model, undefined);
  await tick();
  assert.equal(early.userData.model, 'prop_echostele');
  assert.equal(broken.userData.model, undefined); assert.equal(broken.children.length, 1);
  assert.equal(kit.host('prop_stormtrain_car', new THREE.Object3D()).userData.model, 'prop_stormtrain_car');
});

test('models arriving after the stage closes are released, not attached', async () => {
  let done; const freed = scene(); let released = 0; freed.scene.children[0].geometry.addEventListener('dispose', () => released++);
  const kit = stormModels(url => url.includes('echostele') ? new Promise(r => { done = r; }) : Promise.reject(new Error('skip')));
  const host = kit.host('prop_echostele', new THREE.Object3D()); await tick();
  kit.dispose(); done(freed); await tick();
  assert.equal(host.userData.model, undefined); assert.equal(released, 1);
});

test('every storm prop is a registered shipped model', () => {
  for (const id of STORM_MODELS) assert.match(stormModelUrl(id), new RegExp(`/models/${id}\\.glb`));
  assert.equal(stormModelUrl('other'), null);
});
