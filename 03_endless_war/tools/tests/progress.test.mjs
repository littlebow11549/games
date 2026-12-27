// 進度與難度銜接：合力技補發、碎片計數、決戰續戰、連敗放慢、休息房存點。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const { Save } = await import('../../js/core/save.js');
const { heroReady, teamFor } = await import('../../js/core/team.js');
const { wipeAction, wipeNote } = await import('../../js/combat/difficulty.js');
const { createMatch, cpuClash, easeStep, planClash } = await import('../../js/kaiju/rules.js');

const heroes = readJson('data/combat/heroes.json').heroes, resonance = readJson('data/combat/resonance.json');
const progression = readJson('data/combat/progression.json'), kaiju = readJson('data/combat/kaiju.json');
const levels = Object.fromEntries(['1-1', '1-2', '2-1', '2-2', '6-1'].map(id => [id, readJson(`levels/${id}.dungeon.json`)]));
const canFight = id => resonance.bonds.list.find(b => b.id === id).heroes.every(h => heroReady(heroes, h));
const store = raw => ({ raw, getItem() { return this.raw ?? null; }, setItem(_, v) { this.raw = v; } });

test('舊存檔依過關紀錄補發合力技，組不成隊的不發', () => {
  const save = new Save(false, store(JSON.stringify({ version: 1, cleared: ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2'] })));
  assert.deepEqual(save.data.bonds.unlocked, ['bond_weiyan_shenting']);
  const early = new Save(false, store(JSON.stringify({ version: 1, cleared: save.data.cleared.slice(0,-1) })));
  assert.ok(!early.syncBonds(progression, canFight).includes('bond_hailan_shipo'));
  const unavailable = new Save(false, store(JSON.stringify(save.data)));
  assert.ok(!unavailable.syncBonds(progression, id => id !== 'bond_hailan_shipo' && canFight(id)).includes('bond_hailan_shipo'));
  assert.deepEqual(save.syncBonds(progression, canFight).sort(), ['bond_hailan_shipo', 'bond_shenting_baizhi', 'bond_weiyan_baizhi', 'bond_yueli_weiyan']);
  assert.deepEqual(save.syncBonds(progression, canFight), []);
});

test('碎片只算十片，並列出已過關但缺片的關卡', () => {
  const save = new Save(false, store(JSON.stringify({ version: 1, cleared: ['1-1', '1-2', '2-1'], shards: ['shard02', 'shard11'] })));
  const { ids, ...rest } = save.shardProgress(progression);
  assert.equal(ids.length, 10); assert.ok(!ids.includes('shard11'));
  assert.deepEqual(rest, { have: 1, total: 10, missing: ['1-1', '2-1'] });
});

test('到過決戰會記住，過關後清掉；連敗勝利後歸零', () => {
  const box = store(), save = new Save(false, box);
  save.reachDuel('1-2', { time: 300, kills: 40, shards: 1, bless: 3 });
  assert.equal(new Save(false, box).duel('1-2').stats.kills, 40);
  save.markClear('1-2'); assert.ok(!save.duel('1-2').ready);
  save.reachDuel('1-2', {}); assert.ok(!save.duel('1-2').ready);
  save.countDuel('duel-1', false); save.countDuel('duel-1', false); assert.equal(save.duel('duel-1').losses, 2);
  save.countDuel('duel-1', true); assert.equal(save.duel('duel-1').losses ?? 0, 0);
});

test('連敗兩次後巨獸搶珠放慢，最多三級，第一次挑戰不變', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(n => easeStep(kaiju.shared, n)), [0, 0, 1, 2, 3, 3]);
  const taken = losses => {
    let sum = 0;
    for (let seed = 1; seed <= 60; seed++) { const m = createMatch({ data: kaiju, kaijuIndex: 5, seed, losses }); planClash(m); sum += cpuClash(m).filter(h => h.judge === 'hit').length; }
    return sum;
  };
  assert.ok(taken(4) < taken(2)); assert.ok(taken(2) < taken(0)); assert.equal(taken(1), taken(0));
});

test('2-1 不能帶海瀾，改用預設隊員補位；其他關照選', () => {
  const save = new Save(false, store(JSON.stringify({ version: 1, cleared: ['1-1', '1-2', '2-1', '2-2'], team: ['hailan', 'weiyan', 'shenting'] })));
  assert.deepEqual(teamFor(save, heroes, levels, '2-1'), ['baizhi', 'weiyan', 'shenting']);
  assert.deepEqual(teamFor(save, heroes, levels, '1-1'), ['hailan', 'weiyan', 'shenting']);
});

test('困難到過 2-2 首領前休息房後從那裡重來', () => {
  const hard = { wipeRule: 'restart_stage' }, rest = { hardCheckpoint: true };
  assert.equal(wipeAction(hard, {}), 'stage'); assert.equal(wipeAction(hard, { rested: {} }), 'stage');
  assert.equal(wipeAction(hard, { rested: rest }), 'checkpoint');
  assert.equal(wipeNote({ wipeRule: 'checkpoint' }, {}), 'end.wipe.start');
  assert.equal(wipeNote({ wipeRule: 'checkpoint' }, { rested: {} }), 'end.wipe.rest');
  assert.equal(levels['2-2'].rooms.find(r => r.type === 'rest').hardCheckpoint, true);
});

test('大水祝福：站在潮水裡不減速', async () => {
  const { Tides } = await import('../../js/world/tides.js');
  const at = blessed => {
    const tide = Object.create(Tides.prototype);
    Object.assign(tide, { data: { water: [[0, 0, 10, 10]], slow: .6 }, s: { g: { bless: { has: () => blessed } } }, wet: () => true, waterSpan: () => 10 });
    return tide.speed({ x: 5, z: 5 });
  };
  assert.equal(at(false), .6); assert.equal(at(true), 1);
});
