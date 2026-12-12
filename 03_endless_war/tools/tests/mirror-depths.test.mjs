import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
import { buildMap, isWalkable, hitsWall } from '../../js/world/dungeon.js';
const { mirrorSentinel, mirrorObjective, returnThroughMirror } = await import('../../js/world/mirror-depths.js');
const { resolveDef } = await import('../../js/combat/foes.js');
import { setDict } from '../../js/core/i18n.js';
const { Stage } = await import('../../js/combat/stage.js');

const level = readJson('levels/6-1.dungeon.json');
const { text } = readJson('data/story/review.zh-Hant.json');
setDict(text);

test('鏡淵保留十二房、兩把鑰匙及獨立首領，進出鏡門不落在牆裡', () => {
  const map = buildMap(level);
  const portal = map.links.find(l => l.oneWay);
  assert.equal(map.rooms.length, 12);
  const keys = new Set();
  const hero = { ...portal.pa };
  const g = {
    party: { place(x,z) { Object.assign(hero,{x,z}); } },
    input: { reset() {} }, camRig: { snap() {} }, fx: { ring() {} },
  };
  const stage = {map, keys, g, current:map.byId.study};
  assert.equal(mirrorObjective(keys,stage),text['obj.61.study']);
  assert.equal(returnThroughMirror(stage,hero),false);
  keys.add('lens');
  assert.equal(mirrorObjective(keys,stage),text['obj.61.return']);
  assert.equal(returnThroughMirror(stage,hero),true);
  assert.equal(returnThroughMirror(stage,hero),false);
  assert.ok(isWalkable(map,hero.x,hero.z,.55) && !hitsWall(map,hero.x,hero.z,.55));
  stage.current=map.byId.frag1;
  assert.equal(mirrorObjective(keys,stage),text['obj.61.tower']);
  keys.add('bell');
  assert.equal(mirrorObjective(keys,stage),text['obj.61.depths']);
});

test('封鏡古鐘只放迷宮可顯示預警的招式，資料不污染後面的決戰', () => {
  const data = {enemies:readJson('data/combat/enemies.json'), bosses:readJson('data/combat/bosses.json')};
  const def = resolveDef(data,'beast06');
  const hp = def.hp;
  mirrorSentinel(def);
  assert.equal(def.titleZh,text['mirror.sentinel']);
  for (const {moves} of def.phases) for (const id of moves) {
    const move = def.attacks.find(a => a.id === id);
    assert.ok(['ring','circle','cone'].includes(move.telegraph.shape));
  }
  assert.equal(resolveDef(data,'beast06').hp,hp);
});

test('鏡淵完成後只移交一次，離開關卡後不會被拉回決戰', async () => {
  for (const leave of [true,false]) {
    let count=0;
    const g={review:{finishMaze(){ count++; }}};
    const stage=Object.assign(Object.create(Stage.prototype),{id:'6-1',g});
    g.stage=stage;
    stage.complete(); stage.complete();
    if(leave)g.stage=null;
    await Promise.resolve();
    assert.equal(count,leave ? 0 : 1);
  }
});
