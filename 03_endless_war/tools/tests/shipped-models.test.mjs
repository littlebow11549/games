import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { ASSETS, modelRoot } = await import('../../js/core/assets.js');
const { buildGates } = await import('../../js/world/greybox.js');
const { buildMap } = await import('../../js/world/dungeon.js');
import { readJson, ROOT } from './helpers.mjs';
import path from 'node:path';

test('shipped model slots start empty and every ready GLB exists', () => {
  const models = Object.values(ASSETS).filter(a => a.kind === 'model' && a.status === 'ready');
  for (const id of ['stage11', 'stage12', 'model08', 'model01', 'beast01', 'prop_nestcore']) {
    assert.ok(models.some(a => a.id === id), id);
    assert.equal(modelRoot(id).children.length, 0);
  }
  for (const asset of models) {
    const file = readFileSync(path.join(ROOT, asset.path));
    assert.equal(file.toString('ascii', 0, 4), 'glTF');
    assert.equal(file.readUInt32LE(8), file.length);
  }
});

test('dungeon art only keeps interactive locks and gates alongside the GLB', () => {
  for (const id of ['1-1', '1-2']) {
    const map = buildMap(readJson('levels/' + id + '.dungeon.json'));
    const { group, locks, gates, dispose } = buildGates(map);
    assert.equal(locks.size, map.links.filter(l => l.lock).length);
    assert.equal(gates.length, map.links.filter(l => l.gate).length);
    assert.equal(group.children.length, locks.size + gates.length);
    dispose();
  }
});

test('月璃沿用角色檔模型編號，未交付的模型不發出下載要求',async()=>{
  const {heroArt}=await import('../../js/world/stage11-art.js');
  const {heroes}=readJson('data/combat/heroes.json');
  const model=heroes.find(h=>h.id==='yueli').model;
  assert.equal(ASSETS[model].path,'assets/runtime/models/model04.glb');
  if(ASSETS[model].status!=='ready') assert.equal(await heroArt(model),null);
});
