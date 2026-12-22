import assert from 'node:assert/strict';
import {createState, act} from '../js/model.js';
import {BAG_MAX, BAG_LIMIT, BAG_STEP, BAG_COST, bagCapacity, saleStock, quoteSale, refreshBagFull, bagCount, enforceBag, autoEquip, heroClass, SELL_PRICE, KEEP_SPARE} from '../js/bag.js';
import {gearBonus} from '../js/equipment.js';
import {renderArmory} from '../js/arsenal-ui.js';
import {drawBanner, grantWeaponDrop, weaponBonus} from '../js/arsenal.js';

assert.equal(BAG_MAX, 1000);
for (const count of [300, 999]) {
  const old = {...createState(), weaponCounts:{'trail-knife':count}, bagFull:true};
  const restored = refreshBagFull(JSON.parse(JSON.stringify(old)));
  assert.equal(restored.bagFull, undefined);
  enforceBag(restored);
  assert.equal(bagCount(restored), count);
  assert.equal(restored.sellReport, undefined);
  assert.ok(renderArmory(restored).includes(count + ' / 1000'));
}

// A drop fills the last slot. Restoring a paused bag never spends or sells.
const edge = {...createState(), weaponCounts:{'trail-knife':999}, bagSettings:{autoSell:false}};
grantWeaponDrop(edge, true, () => 0);
enforceBag(edge);
assert.equal(bagCount(edge), 1000);
assert.equal(edge.bagFull, true);
const loaded = refreshBagFull(JSON.parse(JSON.stringify(edge)));
assert.equal(loaded.bagFull, true);
assert.equal(bagCount(loaded), 1000);
assert.ok(renderArmory(loaded).includes('背包已滿'));
assert.ok(act(loaded, 'bagSettings', {autoSell:true}).ok);
assert.equal(loaded.bagFull, undefined);

// Multi-item rewards settle as a batch before the capacity policy runs.
const ten = {...createState(), weaponCounts:{'trail-knife':995}, stones:1600};
assert.equal(drawBanner(ten,{kind:'weapon',count:10},()=>0).results.length, 10);
assert.equal(bagCount(ten), 1005);
enforceBag(ten);
assert.equal(ten.sellReport.count + bagCount(ten), 1005);
assert.equal(ten.bagFull, undefined);

// Auto-sell at the cap keeps equipped copies valid and records a login report.
const s = createState();
s.owned.push('yaocen');
s.weaponCounts = {'trail-knife':840, 'astral-bow':2};
s.gearCounts = {'courier-cap':100, 'crystal-ward':60};
s.equippedWeapons = {pot:'trail-knife:120'};
s.equippedGear = {head:{bear:'courier-cap:99'}};
assert.equal(bagCount(s), 839 + 2 + 99 + 60);
enforceBag(s);
assert.equal(s.bagFull, undefined);
assert.deepEqual(s.weaponCounts, {'trail-knife':1 + KEEP_SPARE, 'astral-bow':2});
assert.equal(s.gearCounts['crystal-ward'], KEEP_SPARE);
assert.equal(s.equippedWeapons.pot, 'trail-knife:1');
assert.equal(s.equippedGear.head.bear, 'courier-cap:1');
assert.equal(weaponBonus(s,'pot'), 1);
assert.equal(gearBonus(s,'bear','attack'), 1);
const sold = (839 + 99 + 60) - 3 * KEEP_SPARE;
assert.equal(s.sellReport.count, sold);
assert.equal(s.sellReport.coins, (839 - KEEP_SPARE)*SELL_PRICE.N + (99 - KEEP_SPARE)*SELL_PRICE.N + (60 - KEEP_SPARE)*SELL_PRICE.R);
assert.equal(s.coins, s.sellReport.coins);
assert.ok(act(s,'dismissSellReport').ok);
assert.equal(s.sellReport, undefined);

// Auto-sell off: a full bag halts the march until the player sells.
const off = createState();
assert.ok(act(off,'bagSettings',{autoSell:false}).ok);
off.weaponCounts = {'trail-knife':BAG_MAX};
enforceBag(off);
assert.equal(off.bagFull, true);
assert.equal(off.weaponCounts['trail-knife'], BAG_MAX);
assert.ok(act(off,'sellSurplus',{maxTier:'N'}).ok);
assert.equal(off.bagFull, undefined);
// Nothing at or below the chosen tier: still full, still halted.
const ssr = createState();
ssr.weaponCounts = {'astral-bow':BAG_MAX};
enforceBag(ssr);
assert.equal(ssr.bagFull, true);

// Role-aware auto-equip: guardians take guard, strikers take attack.
assert.equal(heroClass('pot'), 'guardian');
assert.equal(heroClass('yaocen'), 'striker');
const kit = createState();
kit.owned.push('yaocen');
kit.gearCounts = {'brass-glove':1, 'duelist-glove':1, 'crystal-ward':1, 'trail-compass':1};
kit.weaponCounts = {'trail-knife':1, 'astral-bow':1};
kit.equippedGear = {charm:{medic:'crystal-ward:1'}};
const done = act(kit,'autoEquip',{heroIds:['pot','yaocen']});
assert.ok(done.ok, done.message);
assert.equal(kit.equippedGear.hands.yaocen, 'duelist-glove:1');   // 3 atk / 0 guard
assert.equal(kit.equippedGear.hands.pot, 'brass-glove:1');        // 1 atk / 1 guard
assert.equal(kit.equippedWeapons.yaocen, 'astral-bow:1');
assert.equal(kit.equippedWeapons.pot, 'trail-knife:1');
assert.equal(kit.equippedGear.charm.medic, 'crystal-ward:1', 'never takes gear from other heroes');
assert.equal(kit.equippedGear.charm.pot, 'trail-compass:1');
assert.equal(kit.equippedGear.charm.yaocen, undefined, 'striker cannot wear the spare guardian charm');
assert.equal(act(kit,'autoEquip',{heroIds:['pot','yaocen']}).ok, false, 'second run reports no change');
kit.phase = 'battle';
assert.equal(act(kit,'autoEquip',{heroIds:['pot']}).ok, false);
console.log('PASS: 1000 cap, auto-sell renumbering and report, halt when off or unsellable, role-aware auto-equip');

// Manual sales may consume the last free copy, never worn or protected items.
const stock = {...createState(), coins:42, weaponCounts:{'trail-knife':5,'copper-lance':2,
  'astral-bow':1,'prism-astrolabe':1,'halo-aegis':1}, equippedWeapons:{pot:'trail-knife:5'},
  gearCounts:{'courier-cap':2,'crystal-ward':1}, equippedGear:{head:{bear:'courier-cap:2'}}};
const order = {revision:0, items:[{id:'trail-knife',count:4},{id:'courier-cap',count:1},
  {id:'crystal-ward',count:1},{id:'copper-lance',count:1}]};
assert.equal(saleStock(stock).length,4);
const original = structuredClone(stock);
assert.equal(quoteSale(stock,order).coins,160);
for (const invalid of [[], [null], [...order.items,order.items[0]], [{id:'trail-knife',count:5}],
    ...[0, -1, 1.5, '1', NaN, Infinity].map(count=>[{id:'trail-knife',count}]),
    ...['unknown','astral-bow','halo-aegis','prism-astrolabe'].map(id=>[...order.items,{id,count:1}])]) {
  assert.equal(act(stock,'sellSelected',{revision:0,items:invalid}).ok,false);
  assert.deepEqual(stock,original);
}
assert.equal(act(stock,'sellSelected',order).sold,7);
assert.equal(stock.coins,202);
assert.equal(stock.equippedGear.head.bear,'courier-cap:1');
assert.equal(stock.equippedWeapons.pot,'trail-knife:1');
assert.equal(stock.gearCounts['crystal-ward'],0);
assert.equal(bagCount(stock),4);
assert.equal(act(stock,'sellSelected',{revision:0,items:[{id:'copper-lance',count:1}]}).ok,false);
assert.equal(stock.coins,202);

assert.equal(BAG_LIMIT,3000);
assert.equal(BAG_STEP,100);
assert.equal(BAG_COST,100);
const upgraded={...createState(), weaponCounts:{'trail-knife':1000}, stones:2100, bagSettings:{autoSell:false}};
refreshBagFull(upgraded);
assert.equal(upgraded.bagFull,true);
for (let capacity=1000;capacity<3000;capacity+=100) {
  assert.equal(act(upgraded,'expandBag',{capacity}).ok,true);
  assert.equal(act(upgraded,'expandBag',{capacity}).ok,false);
  assert.equal(bagCapacity(JSON.parse(JSON.stringify(upgraded))),capacity+100);
  assert.equal(upgraded.bagFull,undefined);
}
assert.equal(act(upgraded,'expandBag',{capacity:3000}).ok,false);
assert.equal(upgraded.stones,100);
assert.match(renderArmory(upgraded),/已達上限/);
upgraded.weaponCounts['trail-knife']=3000;
enforceBag(upgraded);
assert.equal(upgraded.bagFull,true);
assert.equal(act(upgraded,'sellSelected',{revision:0,items:[{id:'trail-knife',count:1}]}).ok,true);
assert.equal(upgraded.bagFull,undefined);
assert.equal(bagCount(upgraded),2999);
console.log('PASS: manual quantities and protected copies, price validation, capacity steps, stale requests and pause recovery');
