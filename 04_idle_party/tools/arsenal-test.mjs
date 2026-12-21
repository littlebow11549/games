import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote, ROSTER} from '../js/model.js';
import {getArmory, getBannerInfo, grantWeaponDrop, drawBanner, WEAPON_LIST} from '../js/arsenal.js';
import {GEAR} from '../js/equipment-catalog.js';
import {renderBannerPanel, renderArmory} from '../js/arsenal-ui.js';

const first = Date.parse('2026-12-21T00:00:00+08:00');
const next = Date.parse('2026-12-28T00:00:00+08:00');
const mockRecruit = (_state, hero) => ({hero, duplicate:false});
function scheduled(state, kind, count, random, now=first, bannerId=getBannerInfo(kind, now).id) {
  return drawBanner(state, {kind,count,bannerId}, random, ROSTER, mockRecruit, now);
}
const infoWeapon = getBannerInfo('weapon', first);
const rates = {N:50, R:35, SR:10, SSR:4, UR:0.9, RAINBOW:0.1};
assert.deepEqual(Object.fromEntries(infoWeapon.rates.map(({rarity,rate})=>[rarity,rate])), rates);
assert.equal(infoWeapon.rates.reduce((sum,tier)=>sum+tier.rate,0), 100);
assert.equal(getBannerInfo('limited', first), null);
for (const date of [first, next-1, next, next+next-first]) {
  assert.equal(getBannerInfo('weapon',date).id, 'weapon');
  assert.equal(getBannerInfo('featured',date).targets.length,2);
}
const allRolls = new Set();
let cumulative = 0;
const individual = createState();
individual.stones = 20000;
for (const [rarity, rate] of Object.entries(rates)) {
  const weapons = WEAPON_LIST.filter(item=>item.rarity===rarity);
  const band = [...weapons,...GEAR.filter(item=>item.rarity===rarity)];
  assert.deepEqual(new Set(band.map(item=>item.duty)), new Set(rarity==='RAINBOW' ? ['all'] : ['guard','attack','heal','control']));
  assert.equal(weapons.length, rarity==='RAINBOW' ? 1 : 4);
  const shown=infoWeapon.rates.find(tier=>tier.rarity===rarity).items;
  assert.deepEqual(new Set(shown.map(item=>item.id)),new Set(band.map(item=>item.id)));
  for(const item of shown) assert.equal(item.percent,rate/band.length);
  const tierRoll = (cumulative+rate/2)/100;
  cumulative += rate;
  const drawn = [];
  for (let i=0;i<band.length;i++) {
    const rolls=[tierRoll,(i+0.5)/band.length];
    const result=scheduled(individual,'weapon',1,()=>rolls.shift());
    assert.equal(result.results.length,1);
    const reward=result.results[0];
    assert.equal(reward.rewardType,band[i].slot ? 'gear' : 'weapon');
    const item=reward[reward.rewardType];
    assert.equal(item.rarity,rarity);
    assert.equal(individual[item.slot ? 'gearCounts' : 'weaponCounts'][item.id],1);
    drawn.push(item.id);
    allRolls.add(item.id);
  }
  assert.deepEqual(drawn.sort(),band.map(w=>w.id).sort());
}
assert.equal(individual.stones,20000-160*(WEAPON_LIST.length+GEAR.length));
assert.ok(['tide-glaive','well-scepter','astral-bow'].every(id=>allRolls.has(id)));
assert.equal(allRolls.size,WEAPON_LIST.length+GEAR.length);
assert.equal(getBannerInfo('missing'), null);
const old = createState();
assert.deepEqual(getArmory(old), []);
assert.ok(renderArmory(old).includes('背包尚無裝備'));
assert.ok(!renderBannerPanel(old, 'featured', first).includes('kuroha.webp'));
const drops = createState();
assert.equal(grantWeaponDrop(drops, false, () => 0.2), null);
assert.equal(grantWeaponDrop(drops, false, () => 0.19).rarity, 'N');
const rolls = [0.19,0.8,0];
assert.equal(grantWeaponDrop(drops, false, () => rolls.shift()).rarity, 'R');
assert.equal(grantWeaponDrop(drops, true, () => 0.699).rarity, 'R');
assert.equal(grantWeaponDrop(drops, true, () => 0.7).rarity, 'SR');

const funded = createState();
funded.stones = 20000;
const originalPity = funded.pity;
const single=scheduled(funded,'weapon',1,()=>0);
assert.equal(single.results[0].weapon.rarity,'N');
assert.equal(funded.stones,20000-160);
const weaponDraw = scheduled(funded,'weapon',10,()=>0);
assert.equal(weaponDraw.results.length,10);
assert.ok(weaponDraw.results.every(item=>item.rewardType==='weapon' && item.weapon.rarity==='N'));
assert.equal(funded.stones,20000-1760);
assert.equal(funded.bannerPity, undefined);
assert.equal(funded.pity, originalPity);
const stale = structuredClone(funded);
for (const payload of [{kind:'limited',count:1,bannerId:'limited:0'}, {kind:'weapon',count:10,bannerId:'limited:0'}]) {
  assert.equal(act(funded,'bannerDraw',payload,()=>0).ok,false);
  assert.deepEqual(funded,stale);
}
// 0.995 lands in the limited band (99–100) and lands on the 30% secondary target.
const featuredLow = scheduled(funded,'featured',1,()=>0.995);
assert.equal(featuredLow.results[0].hero.id,'frostbear');
assert.equal(funded.featuredGuaranteed,true);
assert.ok(scheduled(funded,'featured',10,()=>0.7).results.every(item=>item.hero.rarity==='R'), 'no 10-draw pity');
assert.equal(funded.featuredGuaranteed,true);
const carried = JSON.parse(JSON.stringify(funded));
const guaranteed = scheduled(carried,'featured',10,i=>0.7,next);
assert.ok(guaranteed.results.every(item=>item.hero.rarity==='R'));
const won = scheduled(carried,'featured',1,()=>0.99,next);
assert.equal(won.results[0].hero.id,'frostbear');
assert.equal(carried.featuredGuaranteed,false);
assert.ok(guaranteed.results.every(item=>item.rewardType==='hero' && !item.weapon));
assert.equal(carried.bannerHistory.featured.names.length,1);
assert.deepEqual(carried.bannerHistory.featured.ids,['frostbear']);
const twins=['runner','runner-sr'];
for(const id of twins) {
  const snippet=renderBannerPanel({bannerHistory:{featured:{names:['林澈（重複 +20 金幣）'],ids:[id]}}},'featured',first);
  assert.ok(snippet.includes('data-view-art="'+id+'"'));
  assert.ok(!snippet.includes('data-view-art="'+twins.find(other => other !== id)+'"'));
}
const legacy=renderBannerPanel({bannerHistory:{featured:{names:['林澈（重複 +20 金幣）','梨栖・玄羽']}}},'featured',first);
assert.ok(legacy.includes('<li>林澈（重複 +20 金幣）</li>'));
assert.ok(legacy.includes('data-view-art="kuroha"'));
assert.equal(carried.stones,20000 - 33*160);
assert.equal(carried.pity,originalPity);
const pools = ['featured','weapon'];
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
  if (kind==='featured') assert.ok(panel.includes(info.featured.name));
  else for(const item of WEAPON_LIST) assert.ok(panel.includes(item.name),item.name);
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
// A pre-13b save can contain a weapon whose current duty differs from its owner.
const oldWeaponState = Object.assign(createState(), {
  weaponCounts:{'bell-hammer':2,'copper-lance':1},
  equippedWeapons:{bear:'copper-lance:1',pot:'bell-hammer:2'}
});
for(const [id,hero] of [['trail-knife:2','pot'],['bell-hammer:1','queen'],['bell-hammer:2:1','pot'],['bell-hammer:01','pot']]) {
  const unchanged=structuredClone(oldWeaponState);
  assert.equal(equip(oldWeaponState,id,hero).ok,false);
  assert.deepEqual(oldWeaponState,unchanged);
}
const afterReload=JSON.parse(JSON.stringify(oldWeaponState));
assert.deepEqual(getArmory(afterReload), getArmory(oldWeaponState));
const baseline=getTrainingQuote(createState(),'bear').attack;
assert.equal(getTrainingQuote(afterReload,'bear').attack,baseline+6);
assert.equal(getTrainingQuote(afterReload,'bear').nextAttack,baseline+7);
const comparison=structuredClone(afterReload);
assert.ok(equip(comparison,'copper-lance:1','').ok);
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
console.log('PASS: unified six-rarity weapon banner, every rate band and legacy limited weapon, costs, fail-atomic old requests, featured guarantees, field drops, legacy ownership and combat bonuses.');

const patrol={enemy:{mechanic:'patrolCharge'}};
for (const [chance,tier,expected] of [[.30,0,null],[.29999,.69999,'N'],[.29999,.70,'R']]) {
  const sample=[chance,tier,0];
  assert.equal(grantWeaponDrop(patrol,false,()=>sample.shift())?.rarity ?? null,expected);
}
