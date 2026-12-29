import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { InkArts } from '../../js/combat/ink-arts.js';
import { INK } from '../../js/combat/ink-fx.js';

const catalog = JSON.parse(readFileSync(new URL('../../review/ew-audit/fx/catalog.json', import.meta.url)));
const rows = catalog.filter(row => row.type === 'ult');
const foes = [{ x: 2, z: 0 }, { x: 4, z: 1 }];

function play(id, auditReview, reduce) {
  const { ids, p: params } = rows.find(row => row.id === id);
  const scene = new Scene(), ink = new InkArts(scene, reduce);
  const cue = { ids, params, x: 1, z: 0, fx: .6, fz: -.8, auditReview };
  const handled = ink.ultimate(cue, foes);
  return { scene, ink, cue, handled, count: type => ink.items.filter(i => i.type === type).length };
}

test('v3 只刪指定兩組火翼、兩組狐尾，保留法環、追擊與落雷', () => {
  for (const [hero, bond, type, n] of [
    ['weiyan_ult', 'bond_weiyan_shenting', INK.FEATHER, 28],
    ['baizhi_ult', 'bond_shenting_baizhi', INK.TAIL, 9],
  ]) for (const id of [hero, bond]) {
    const old = play(id), next = play(id, 3);
    assert.equal(old.count(type), n);
    assert.equal(next.count(type), 0);
    assert.ok(next.handled && next.count(INK.RING));
    if (id === bond) assert.ok(next.count(INK.BOLT));
    if (type === INK.TAIL) assert.equal(next.count(INK.FEATHER), foes.length);
  }
});

test('其餘大招與合力技的元件和時序不變', () => {
  for (const id of ['shenting_ult', 'yueli_ult', 'shipo_ult', 'bond_weiyan_baizhi', 'bond_yueli_weiyan']) {
    const old = play(id), next = play(id, 3);
    assert.equal(old.handled, next.handled);
    assert.deepEqual(old.ink.items, next.ink.items);
    assert.deepEqual(old.ink.dims, next.ink.dims);
    assert.equal(next.scene.getObjectByName('TidalSurge'), undefined);
  }
});

test('海瀾捲浪跟隨攻擊朝向與長寬，雙人保留裂地，暫停定格，收招釋放', () => {
  for (const id of ['hailan_ult', 'bond_hailan_shipo']) {
    const { ink, scene, cue, count } = play(id, 3);
    assert.equal(play(id).count(INK.CREST), 2);
    assert.equal(count(INK.CREST), 0);
    const bond = id === 'bond_hailan_shipo';
    assert.equal(count(INK.CRACK) > 0, bond);
    const wave = scene.getObjectByName('TidalSurge');
    const [water, spray] = wave.children;
    assert.ok(wave.getWorldDirection(new Vector3()).distanceTo(new Vector3(cue.fx, 0, cue.fz)) < 1e-6);
    const uniforms = water.material.uniforms;
    assert.equal(uniforms.bond.value, Number(bond));
    assert.equal(uniforms.width.value, cue.params.w);
    assert.equal(uniforms.reach.value, cue.params.len);
    assert.equal(uniforms.pattern, ink.mesh.material.uniforms.tex);
    ink.update(.42);
    assert.ok(spray.count > 0 && spray.count <= 166);
    const pose = spray.instanceMatrix.array.slice();
    ink.update(0);
    assert.deepEqual(spray.instanceMatrix.array, pose);
    assert.equal(uniforms.clock.value, .42);
    const disposed = [];
    for (const obj of [water.geometry, water.material, spray.geometry, spray.material, spray])
      obj.addEventListener('dispose', () => disposed.push(obj));
    ink.update(.9);
    assert.equal(wave.parent, null);
    ink.clear();
    assert.equal(disposed.length, 5);
    assert.equal(new Set(disposed).size, 5);
  }
});

test('遊戲網址開關可由檢視台顯式覆寫，尊重減少動態與中途重播', () => {
  const previous = globalThis.location;
  try {
    globalThis.location = { search: '?auditReview=3&circle=old' };
    const { scene, ink, cue } = play('hailan_ult');
    const wave = scene.getObjectByName('TidalSurge');
    assert.ok(wave);
    assert.equal(play('hailan_ult', 0).count(INK.CREST), 2);
    assert.equal(play('hailan_ult', 3, () => true).handled, false);
    ink.ultimate(cue, foes);
    assert.equal(wave.parent, null);
    ink.clear();
    assert.equal(scene.getObjectByName('TidalSurge'), undefined);
  } finally {
    if (previous === undefined) delete globalThis.location;
    else globalThis.location = previous;
  }
});
