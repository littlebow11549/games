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
test('the models are a preview: nothing loads without ?ar112', async () => {
  const { ar112Mode } = await import('../../js/core/config.js');
  assert.equal(ar112Mode(), null);
  for (const [q, want] of [['', null], ['?ar112=0', null], ['?ar112=1', 'near'], ['?ar112=far', 'far']]) {
    globalThis.location = { search: q }; assert.equal(ar112Mode(), want);
  }
  delete globalThis.location;
});
