import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../../' + p, import.meta.url));
const doc = p => { const b = read(p); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); };
const clips = {
  zhulong: ['idle', 'move', 'attack', 'skill', 'hit', 'death', 'close_eyes', 'open_eyes', 'recover'], yanlie: ['idle', 'move', 'command', 'stop', 'take_core', 'kneel'],
  miner: ['idle', 'move', 'crouch', 'stand_up', 'hit', 'enter_cage'], guard: ['idle', 'move', 'guard', 'attack', 'skill', 'hit', 'death'],
};
const source = { zhulong: 'beast05/runtime/AR112_beast05_near', 'zhulong-far': 'beast05/runtime/AR112_beast05_far', yanlie: 'model10/runtime/AR112_model10_game', guard: 'enemy10/runtime/AR112_enemy10_game', miner: 'npc_miner01/runtime/AR112_npc_miner01_game_variants' };

test('packed models keep the delivered meshes, bones and clips', () => {
  for (const [key, from] of Object.entries(source)) {
    const a = doc(`assets/source/model/ar112/${from}.glb`), b = doc(`assets/runtime/models/ar112/${key}.glb`);
    assert.deepEqual(b.accessors, a.accessors, key); assert.deepEqual(b.skins, a.skins); assert.deepEqual(b.nodes, a.nodes);
    assert.deepEqual(b.animations.map(x => x.name).sort(), [...clips[key.replace('-far', '')]].sort());
  }
});
test('the models are the release and ?ar112=old rolls them back', async () => {
  const { ar112Mode, ar112File } = await import('../../js/core/config.js');
  const near = 'assets/runtime/models/ar112/zhulong.glb', far = 'assets/runtime/models/ar112/zhulong-far.glb', miner = 'assets/runtime/models/ar112/miner.glb';
  for (const [q, want, files] of [['', 'near', [near, miner]], ['?ar112=1', 'near', [near, miner]], ['?ar112=far', 'far', [far, miner]], ['?ar112=old', null, []]]) {
    globalThis.location = { search: q };
    assert.equal(ar112Mode(), want); assert.deepEqual([near, far, miner].filter(ar112File), files);
  }
  delete globalThis.location;
});
test('each stage downloads its own cast first', async () => {
  const { stagePriority } = await import('../../js/core/preload.js');
  const at = (id, key) => stagePriority(id, `assets/runtime/models/ar112/${key}.glb`);
  assert.deepEqual([at('5-2', 'zhulong'), at('5-2', 'guard'), at('4-1', 'miner'), at('4-2', 'yanlie')], [1, 1, 1, 1]);
  assert.ok(at('1-1', 'zhulong') >= 5);
});
