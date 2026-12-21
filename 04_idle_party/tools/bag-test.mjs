import assert from 'node:assert/strict';
import {createState, act} from '../js/model.js';
import {BAG_MAX, bagCount, enforceBag, autoEquip, heroClass, SELL_PRICE, KEEP_SPARE} from '../js/bag.js';
import {gearBonus} from '../js/equipment.js';
import {weaponBonus} from '../js/arsenal.js';

// Auto-sell at the cap keeps equipped copies valid and records a login report.
const s = createState();
s.owned.push('yaocen');
s.weaponCounts = {'trail-knife':150, 'astral-bow':2};
s.gearCounts = {'courier-cap':100, 'crystal-ward':60};
s.equippedWeapons = {pot:'trail-knife:120'};
s.equippedGear = {head:{bear:'courier-cap:99'}};
assert.equal(bagCount(s), 149 + 2 + 99 + 60);
enforceBag(s);
assert.equal(s.bagFull, undefined);
assert.deepEqual(s.weaponCounts, {'trail-knife':1 + KEEP_SPARE, 'astral-bow':2});
assert.equal(s.gearCounts['crystal-ward'], KEEP_SPARE);
assert.equal(s.equippedWeapons.pot, 'trail-knife:1');
assert.equal(s.equippedGear.head.bear, 'courier-cap:1');
assert.equal(weaponBonus(s,'pot'), 1);
assert.equal(gearBonus(s,'bear','attack'), 1);
const sold = (149 + 99 + 60) - 3 * KEEP_SPARE;
assert.equal(s.sellReport.count, sold);
assert.equal(s.sellReport.coins, (149 - KEEP_SPARE)*SELL_PRICE.N + (99 - KEEP_SPARE)*SELL_PRICE.N + (60 - KEEP_SPARE)*SELL_PRICE.R);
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
console.log('PASS: 300 cap, auto-sell renumbering and report, halt when off or unsellable, role-aware auto-equip');
