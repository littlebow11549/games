import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { Save } = await import('../../js/core/save.js');
const { canPick, defaultTeam, pickable, teamFor } = await import('../../js/core/team.js');

const heroes = readJson('data/combat/heroes.json').heroes;
const levels = Object.fromEntries(['1-1', '1-2', '2-1', '2-2'].map(id => [id, readJson(`levels/${id}.dungeon.json`)]));
const saved = data => new Save(false, { getItem: () => JSON.stringify(data), setItem() {} });

test('打完 2-2 才能選人；之前存了隊伍也照關卡預設', () => {
  const s = saved({ cleared: ['1-1', '1-2', '2-1'], team: ['baizhi', 'yueli', 'weiyan'] });
  assert.equal(canPick(s), false);
  assert.deepEqual(teamFor(s, heroes, levels, '2-1'), defaultTeam(levels, '2-1'));
});
test('打完 2-2 之後照選的人與順序上場', () => {
  const s = saved({ cleared: ['1-1', '1-2', '2-1', '2-2'], team: ['hailan', 'yueli', 'shenting'] });
  for (const id of ['1-1', '2-2', '6-1']) assert.deepEqual(teamFor(s, heroes, levels, id), ['hailan', 'yueli', 'shenting']);
});
test('沒選過、人數不對、重複、沒加入或沒有模型的隊伍改用預設', () => {
  const cleared = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'];
  for (const team of [undefined, [], ['weiyan'], ['weiyan', 'weiyan', 'baizhi'], ['weiyan', 'baizhi', 'shipo'], 'weiyan'])
    assert.deepEqual(teamFor(saved({ cleared, team }), heroes, levels, '2-2'), defaultTeam(levels, '2-2'));
});
test('可選名單只有已加入且有模型的角色', () => {
  assert.deepEqual(pickable(saved({ cleared: ['1-1', '1-2', '2-1', '2-2'] }), heroes), ['weiyan', 'shenting', 'baizhi', 'yueli', 'hailan']);
});
test('石破在 4-1 通關後可加入自選隊，在重玩關卡仍保留', () => {
  const team = ['weiyan', 'baizhi', 'shipo'];
  const s = saved({ cleared: ['1-1','1-2','2-1','2-2','3-1','3-2'], team });
  assert.ok(!pickable(s, heroes).includes('shipo'));
  s.markClear('4-1');
  assert.ok(pickable(s, heroes).includes('shipo'));
  assert.deepEqual(teamFor(s, heroes, levels, '2-2'), team);
});
