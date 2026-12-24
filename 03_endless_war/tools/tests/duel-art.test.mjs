import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
import { setDict } from '../../js/core/i18n.js';
import { createMatch, chooseAction, resolveAttack } from '../../js/kaiju/rules.js';
import { orbGrade, moveHint, playerReflections } from '../../js/kaiju/duel-art.js';

test('破珠評級依總擊破數計算，空場不評級，七成邊界不受浮點誤差影響', () => {
  assert.deepEqual([0,49,50,69,70,99,100].map(h=>orbGrade(h,100)),['C','C','B','B','A','A','S']);
  assert.equal(orbGrade(0,0),null);
  assert.equal(orbGrade(63,90),'A');
});
test('招式說明使用實際格數、蓄勢上限與各語系名稱', () => {
  const m = createMatch({data:readJson('data/combat/kaiju.json')});
  for(const lang of ['zh-Hant','en','ja']){
    const d=readJson('i18n/'+lang+'.json');setDict(d);
    m.p.energy=1;
    assert.equal(moveHint(m,m.sh.small.cost),d['duel.cost'].replace('{n}','1'));
    assert.equal(moveHint(m,m.sh.big.cost),d['duel.missing'].replace('{n}','1'));
    assert.equal(moveHint(m,0),d['duel.gain'].replace('{n}','1'));
    m.p.energy=m.sh.energy.max;
    assert.equal(moveHint(m,0),d['duel.atMax']);
    for(const k of m.data.kaiju.slice(0,5)) assert.ok(d['duel.'+k.slug]);
  }
});
test('決戰美術分層為原生二倍透明 PNG，格數與尺寸固定', () => {
  const dims = {hud:[144,48],ranks:[768,192],target_hit:[1020,340],cpu_claw:[1020,340],rims:[1020,340],perfect:[520,240],round:[720,180]};
  for(const [key,size] of Object.entries(dims)){
    const b=readFileSync(new URL('../../assets/runtime/pic/ui/v2/duel_'+key+'.png',import.meta.url));
    assert.equal(b[25],6);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],size);
  }
});

test('只計玩家成功反彈，排除巨獸反彈及護盾優先擋下的攻擊', () => {
  const m = createMatch({data:readJson('data/combat/kaiju.json')});
  m.round=m.sh.defense.reflectEvery;
  for (const [who,shield,count] of [['p',false,0],['c',true,0],['c',false,1],['p',false,1]]) {
    m.phase='choose';
    m.attacker=who;
    m[who].energy=3;
    m.p.shield=shield;
    chooseAction(m,'small');
    resolveAttack(m,'reflect');
    assert.equal(playerReflections(m.log),count);
  }
});
