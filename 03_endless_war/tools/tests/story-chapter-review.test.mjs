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

test('CG15 comes after the 5-1 office fight and before the blessing overlay', () => {
  const events = [];
  const stage = {
    id: '5-1', sealed: 'office', blessings: [], map: {blessingCap: 2},
    g: {party: {heroes: [], bf: {roomClear() {events.push('room clear');}}}, hud: {toast(){}}},
    grant: (key) => events.push(key), offerBlessing: (r) => events.push(r.id + ':blessing'),
    beat(key, after) {events.push(key); this.afterStory = after;},
  };
  const office = {id: 'office', label: '白崇研究室', grants:'trace', bless: {}};
  const state = {active: true, cleared: false};
  Stage.prototype.clearRoom.call(stage, office, state);
  assert.deepEqual(state, {active:false, cleared:true});
  assert.equal(stage.sealed, null);
  assert.deepEqual(events, ['room clear', 'trace', 'stage_mid']);
  assert.deepEqual(STORY_BEATS['5-1'].stage_mid, ['cg15']);
  stage.afterStory();
  assert.deepEqual(events, ['room clear', 'trace', 'stage_mid', 'office:blessing']);
  stage.blessings = ['a', 'b'];
  Stage.prototype.clearRoom.call(stage, office, state);
  stage.afterStory();
  assert.equal(events.filter((e) => e === 'office:blessing').length, 1);
});

test('clearing an unrelated room does not use the office story hook', () => {
  const events = [];
  const stage = {
    id: '5-1', sealed: 'observatory', blessings: [], map: {blessingCap: 1},
    g: {party: {heroes: [], bf: {roomClear(){}}}, hud: {toast(){}}},
    offerBlessing: (r) => events.push(r.id),
    beat() {assert.fail('wrong room fired the office story');},
  };
  Stage.prototype.clearRoom.call(stage, {id:'observatory', label:'觀測迴廊', bless:{}}, {});
  assert.deepEqual(events, ['observatory']);
});


test('3-2 down event queues the battle/fall CGs before the original awaken hint', () => {
  const seen = [];
  const target = {id:'3-2', hold:1, g:{hud:{bossBar(){seen.push('hide boss bar');}, banner(){seen.push('awaken hint');}}}, beat(keys,cb){seen.push(keys);this.finishStory=cb;}};
  const boss = {def:{nameZh:'夔'}};
  Stage.prototype.onBossDown.call(target,boss);
  assert.equal(target.awakenFoe,boss);
  assert.equal(target.hold,0);
  assert.deepEqual(seen,['hide boss bar',['boss_fight','boss_end']]);
  target.finishStory();
  assert.deepEqual(seen,['hide boss bar',['boss_fight','boss_end'],'awaken hint']);
});

test('a beat queued behind a cutscene cannot fire after the player changes stage', async () => {
  let resolve;
  const stage={g:{stage:{}},pendingStory:new Promise(r=>{resolve=r;}),beat(){assert.fail('old stage callback ran');}};
  const waiting=Stage.prototype.beat.call(stage,'boss_end',()=>assert.fail('old stage hint ran'));
  resolve();
  assert.equal(await waiting,false);
});
