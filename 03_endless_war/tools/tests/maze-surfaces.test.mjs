import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
const { finishScenery } = await import('../../js/world/maze-surfaces.js');

for (const id of ['1-1','1-2','2-1','2-2']) test(id+' 預覽貼圖保留原模型與貼圖，隱藏批次共用材質', () => {
  const root = new THREE.Group();
  const source = new THREE.MeshStandardMaterial();
  const geometry = new THREE.BoxGeometry();
  geometry.deleteAttribute('uv');
  const wall = new THREE.InstancedMesh(geometry,source,7);
  const hidden = wall.clone();
  hidden.visible = false;
  const authored = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:new THREE.Texture()}));
  const original = authored.material;
  root.add(wall,hidden,authored);
  const owned = [];
  const keep = o => { owned.push(o); return o; };
  const stage = {id,g:{flags:{}}};
  finishScenery(stage,root,keep);
  assert.equal(wall.material,source);
  assert.equal(owned.length,0);
  const context = new Proxy({}, {get:()=>()=>{}});
  const old = globalThis.document;
  try {
    globalThis.document = {createElement:()=>({getContext:()=>context})};
    stage.g.flags.artReview = true;
    finishScenery(stage,root,keep);
  } finally {
    if (old) globalThis.document=old;
    else delete globalThis.document;
  }
  assert.equal(root.children.length,3);
  assert.equal(wall.geometry,geometry);
  assert.equal(wall.count,7);
  assert.equal(wall.material,hidden.material);
  assert.equal(owned.length,2);
  assert.ok(owned.includes(wall.material.map) && owned.includes(wall.material));
  assert.equal(wall.material.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(wall.material.map.wrapS,THREE.RepeatWrapping);
  assert.equal(source.map,null);
  assert.equal(authored.material,original);
  const shader = {vertexShader:'#include <uv_vertex>'};
  wall.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/mat3\(instanceMatrix\)/);
  assert.match(shader.vertexShader,/vMapUv =/);
  for (const o of owned) o.dispose();
});
