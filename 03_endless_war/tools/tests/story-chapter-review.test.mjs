import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { STORY_BEATS, STORY_CHAPTER_REVIEW } from '../../js/ui/story.js';
import { STAGES } from '../../js/core/data.js';
const { Stage } = await import('../../js/combat/stage.js');

test('chapter review covers exactly the first 18 approved CGs and leaves stage progression alone', () => {
  const ids = Object.values(STORY_CHAPTER_REVIEW).flat();
  assert.deepEqual(ids, Array.from({length: 18}, (_, i) => 'cg' + String(i + 1).padStart(2, '0')));
  assert.equal(Object.hasOwn(STORY_CHAPTER_REVIEW, 'hidden'), false);
  assert.deepEqual(STAGES, ['1-1', '1-2']);
  for (const id of ids) assert.ok(existsSync(new URL('../../assets/runtime/cg/' + id + '.webp', import.meta.url)));
});

test('CG09 uses the train room, not an arbitrary stage start', () => {
  const seen = [];
  const context = { id: '3-1', rooms: { train: {}, other: {} }, beat: (key) => seen.push(key),
    g: { hud: { setRoom(){}, toast(){} }, camRig: { setBoss(){} },
      party: { bf: { roomEnter(){} }, heroes: [] } } };
  Stage.prototype.enterRoom.call(context, { id:'other', label:'X', type:'rest' });
  Stage.prototype.enterRoom.call(context, { id:'train', label:'Y', type:'rest' });
  assert.deepEqual(seen, ['stage_mid']);
  assert.deepEqual(STORY_BEATS['3-1'].stage_mid, ['cg09']);
});

test('3-2 existing awaken interaction chains beats before the original result callback', () => {
  const seen = [];
  const context = { id: '3-2', hold:1, pending: [],
    awakenFoe: { def:{},x:0,z:0,mesh:{} }, complete(){seen.push('result');},
    beat: (keys, cb) => { seen.push(keys); context.finishStory=cb; },
    g: { hud:{ holdPrompt(){} }, scene:{ remove(){} }, fx:{ disc(){},ring(){} } } };
  Stage.prototype.awaken.call(context);
  assert.deepEqual(seen, [['boss_fight','boss_end','after_boss']]);
  assert.equal(context.pending.length,0);
  context.finishStory();
  assert.equal(context.pending.length,1);
  context.pending[0].fn();
  assert.deepEqual(seen, [['boss_fight','boss_end','after_boss'],'result']);
});
