import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote, ROSTER} from '../js/model.js';
import {getArmory, getBannerInfo, grantWeaponDrop, drawBanner} from '../js/arsenal.js';
import {renderBannerPanel, renderArmory} from '../js/arsenal-ui.js';

const first = Date.parse('2026-12-14T00:00:00+08:00');
const next = Date.parse('2026-12-28T00:00:00+08:00');
const mockRecruit = (_state, hero) => ({hero, duplicate:false});
function scheduled(state, kind, count, random, now=first, bannerId=getBannerInfo(kind, now).id) {
  return drawBanner(state, {kind,count,bannerId}, random, ROSTER, mockRecruit, now);
}
const expected = {weapon:['astral-bow','astral-bow'],limited:['tide-glaive','well-scepter'],featured:['queen','queen']};
for (const [kind,ids] of Object.entries(expected)) {
  const current = getBannerInfo(kind, first);
  assert.equal(current.featured.id, ids[0]);
  assert.equal(getBannerInfo(kind, next-1).featured.id, ids[0]);
  assert.equal(getBannerInfo(kind, next).featured.id, ids[1]);
  assert.equal(getBannerInfo(kind, next+next-first).featured.id, ids[0]);
  assert.equal(current.rates.reduce((sum,tier) => sum+tier.rate, 0), 100);
}
assert.equal(getBannerInfo('missing'), null);
const old = createState();
assert.deepEqual(getArmory(old), []);
assert.ok(renderArmory(old).includes('背包尚無裝備'));
assert.ok(!renderBannerPanel(old, 'featured', first).includes('kuroha.webp'));
const drops = createState();
assert.equal(grantWeaponDrop(drops, false, () => 0.2), null);
assert.equal(grantWeaponDrop(drops, false, () => 0.19).rarity, 'N');
const rolls = [0.19,0.8];
assert.equal(grantWeaponDrop(drops, false, () => rolls.shift()).rarity, 'R');
assert.equal(grantWeaponDrop(drops, true, () => 0.699).rarity, 'R');
assert.equal(grantWeaponDrop(drops, true, () => 0.7).rarity, 'SR');

const funded = createState();
funded.stones = 20000;
const originalPity = funded.pity;
assert.equal(scheduled(funded,'weapon',1,()=>0).results[0].weapon.id, 'trail-knife');
assert.equal(scheduled(funded,'limited',1,()=>0).results[0].weapon.id, 'trail-knife');
const weaponDraw = scheduled(funded,'weapon',10,()=>0);
assert.equal(weaponDraw.results[8].weapon.id, 'astral-bow');
assert.ok(weaponDraw.results.every(item=>item.rewardType==='weapon' && !item.hero));
assert.deepEqual(funded.bannerPity,{weapon:1,limited:1});
assert.equal(funded.pity, originalPity);
const stale = structuredClone(funded);
assert.equal(scheduled(funded,'limited',1,()=>0,next,getBannerInfo('limited',first).id).ok,false);
assert.deepEqual(funded, stale);
funded.bannerPity.limited=9;
assert.equal(scheduled(funded,'limited',1,()=>0,next).results[0].weapon.id,'well-scepter');
assert.equal(scheduled(funded,'limited',1,()=>0.9999,first).results[0].weapon.id,'tide-glaive');
funded.bannerPity.featured=9;
const featuredLow = scheduled(funded,'featured',10,()=>0.7);
assert.ok(featuredLow.results.every(row=>!row.hero.limitedOnly));
assert.equal(funded.bannerPity.featured,undefined);
assert.equal(funded.recruitMileage.featured,19); // The old nine count once on migration.
const offTarget = scheduled(funded,'featured',1,()=>0.9999);
assert.equal(offTarget.results[0].hero.id,'selevna');
assert.equal(funded.featuredGuaranteed,true);
const carried = JSON.parse(JSON.stringify(funded));
const naturalRolls = [...Array(18).fill(0.7),0.99]; // Nine ordinary draws, then a natural limited.
const guaranteed = scheduled(carried,'featured',10,()=>naturalRolls.shift(),next);
assert.equal(guaranteed.results[9].hero.id,'queen');
assert.equal(carried.featuredGuaranteed,false);
assert.ok(guaranteed.results.every(item=>item.rewardType==='hero' && !item.weapon));
assert.equal(carried.bannerHistory.featured.names.length,10);
assert.deepEqual(carried.bannerHistory.featured.ids,guaranteed.results.map(item => item.hero.id));
const twins=['runner','runner-sr'];
for(const id of twins) {
  const snippet=renderBannerPanel({bannerHistory:{featured:{names:['林澈（重複 +20 金幣）'],ids:[id]}}},'featured',first);
  assert.ok(snippet.includes('data-view-art="'+id+'"'));
  assert.ok(!snippet.includes('data-view-art="'+twins.find(other => other !== id)+'"'));
}
const legacy=renderBannerPanel({bannerHistory:{featured:{names:['林澈（重複 +20 金幣）','梨栖・玄羽']}}},'featured',first);
assert.ok(legacy.includes('<li>林澈（重複 +20 金幣）</li>'));
assert.ok(legacy.includes('data-view-art="kuroha"'));
assert.equal(carried.bannerPity.weapon,1);
assert.equal(carried.stones,20000 - 35*160);
assert.equal(carried.pity,originalPity);
const pools = ['featured','weapon','limited'];
for (const kind of pools) {
  for (const [balance, count, readOnly] of [[0,1,false],[1600,2,false],[1600,1,true],[1599,10,false]]) {
    const state=Object.assign(createState(),{stones:balance, readOnly});
    const original=structuredClone(state);
    assert.equal(act(state,'bannerDraw',{kind,count},()=>0).ok,false);
    assert.deepEqual(state,original);
  }
  const info=getBannerInfo(kind,first);
  const panel=renderBannerPanel(carried,kind,first);
  assert.ok(panel.includes('data-banner-id="'+info.id+'"'));
  assert.ok(panel.includes('data-banner-count="10"'));
  assert.ok(panel.includes(info.featured.name));
}
const real = createState();
real.stones=320;
real.bannerPity={featured:9};
real.featuredGuaranteed=true;
const info = getBannerInfo('featured');
for(let i=0;i<2;i++) {
  const result = act(real,'bannerDraw',{kind:'featured',count:1,bannerId:info.id},()=>0.99);
  assert.ok(result.ok);
  if (!i) {
    assert.equal(result.results[0].hero.id,info.featured.id);
    assert.ok(real.owned.includes(info.featured.id));
    real.featuredGuaranteed=true;
  } else {
    assert.ok(result.results[0].duplicate);
    assert.equal(real.coins,20);
  }
}
assert.equal(real.stones,0);
assert.equal(real.drawHistory[0].currency,'featured');

const equip = (state,weaponId,heroId) => act(state,'equipWeapon',{weaponId,heroId});
assert.ok(equip(drops,'bell-hammer:1','pot').ok);
assert.ok(equip(drops,'bell-hammer:2','runner').ok);
assert.ok(equip(drops,'bell-hammer:1','bear').ok);
assert.equal(drops.equippedWeapons.pot,undefined);
assert.ok(equip(drops,'copper-lance:1','bear').ok);
assert.equal(getArmory(drops).find(item=>item.id==='bell-hammer').freeWeaponId, 'bell-hammer:1');
assert.ok(equip(drops,'bell-hammer:2','').ok);
assert.equal(getArmory(drops).find(item=>item.id==='bell-hammer').freeCount,2);
for(const [id,hero] of [['trail-knife:2','pot'],['bell-hammer:2','queen'],['bell-hammer:2:1','pot'],['bell-hammer:01','pot']]) {
  assert.equal(equip(drops,id,hero).ok,false);
}
assert.ok(renderArmory(drops).includes('data-equip-weapon="copper-lance:1"'));
const afterReload=JSON.parse(JSON.stringify(drops));
assert.deepEqual(getArmory(afterReload),getArmory(drops));
const baseline=getTrainingQuote(createState(),'bear').attack;
assert.equal(getTrainingQuote(afterReload,'bear').attack,baseline+6);
assert.equal(getTrainingQuote(afterReload,'bear').nextAttack,baseline+7);
const comparison=structuredClone(afterReload);
equip(comparison,'copper-lance:1','');
function enterBattle(state) {
  state.distance=100;
  advance(state,.05);
  assert.equal(state.phase,'battle');
  state.party.forEach(h=>{h.hold=true; h.attackTimer=h.id==='bear' ? 0 : 5;});
  state.enemy.hp=state.enemy.maxHp=1000;
}
for (const state of [afterReload,comparison]) {
  enterBattle(state);
  assert.equal(equip(state,'bell-hammer:1','pot').ok,false);
  advance(state,.05);
}
assert.equal(comparison.enemy.hp-afterReload.enemy.hp,6);
for (const state of [afterReload,comparison]) {
  const hp=state.enemy.hp;
  assert.ok(act(state,'cast',{slot:1}).ok);
  assert.equal(hp-state.enemy.hp,19);
}
const elite=createState(true);
assert.ok(act(elite,'visitDungeon',{index:0}).ok);
elite.enemy.hp=1;
assert.ok(act(elite,'cast',{slot:1}).ok);
assert.equal(elite.phase,'march');
assert.ok(elite.lastEvent.weaponDrop);
assert.equal(getArmory(elite)[0].count,1);
console.log('PASS: Taipei weapon rotation, manually scheduled dual featured heroes, separate hard guarantees and cross-period featured guarantee, rate disclosures, duplicate heroes, eligible drops, stack ownership, equip/transfer/reload, displayed and simulated attack, unchanged skill damage.');
