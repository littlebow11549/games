import assert from 'node:assert/strict';
import {act, createState} from '../js/model.js';
import {STONE_PACKS, STONES_PER_DRAW} from '../js/shop.js';
import {renderShop, renderStoneDraw, renderDrawResults} from '../js/shop-ui.js';

const state = createState();
assert.deepEqual(STONE_PACKS.map(p => [p.id,p.stones,p.twd]), [
  ['petal',80,15], ['pouch',160,30], ['vial',480,90], ['box',800,150],
  ['chest',1600,300], ['bowl',3200,600], ['cart',8000,1500], ['vault',20000,3750]
]);
delete state.drawHistory;
delete state.stones; // Existing saves do not have a star-stone wallet.
const prior = structuredClone(state);
for (const count of [0, 1, 2, 10, -1, '1', 1.5, null]) {
  assert.equal(act(state, 'stoneDraw', {count}).ok, false);
}
assert.equal(act(state, 'topUp', {id:'bogus', stones:999}).ok, false);
assert.deepEqual(state, prior);
const catalogue = renderShop(state);
assert.match(catalogue, /實際扣款皆為 NT\$0/);
for (const pack of STONE_PACKS) {
  const balance = state.stones ?? 0;
  const confirm = renderShop(state, pack.id);
  assert.ok(catalogue.includes('stone-' + pack.id + '.webp'));
  assert.ok(confirm.includes('stone-' + pack.id + '.webp'));
  assert.ok(confirm.includes('確認購買</button>'));
  assert.ok(confirm.includes('實際扣款</dt><dd>NT$0'));
  assert.ok(confirm.includes('儲值後餘額</dt><dd>' + (balance + pack.stones).toLocaleString('zh-TW') + ' 星石'));
  assert.ok(confirm.includes('data-confirm-pack="' + pack.id + '"'));
  assert.ok(confirm.includes('data-cancel-pack'));
  assert.ok(act(state, 'topUp', {id:pack.id}).ok);
  assert.equal(state.stones, balance + pack.stones);
}
assert.match(renderShop({...state,readOnly:true}, 'pouch'), /data-confirm-pack="pouch" disabled/);
const full = {...state, stones:Number.MAX_SAFE_INTEGER - 100};
assert.equal(act(full, 'topUp', {id:'vault'}).ok, false);
assert.equal(full.stones, Number.MAX_SAFE_INTEGER - 100);

const other = createState(true);
assert.equal(other.stones, 0);
const resumed = JSON.parse(JSON.stringify(state));
assert.equal(resumed.stones, state.stones);
resumed.tickets = 1;
resumed.pity = 8;
const draws = () => 0;
assert.equal(act(resumed,'draw',{},draws).hero.rarity, 'N');
assert.equal(resumed.pity, 9);
assert.equal(resumed.tickets, 0);
const before = resumed.stones;
const beforeCoins = resumed.coins;
const ten = act(resumed, 'stoneDraw', {count:10}, draws);
assert.equal(ten.results.length, 10);
assert.equal(ten.results[0].hero.rarity, 'SSR');
assert.ok(ten.results.slice(1).every(result => result.hero.rarity === 'N'));
assert.equal(resumed.coins - beforeCoins, 200);
assert.equal(resumed.pity, 9);
assert.equal(resumed.stones, before - 10 * STONES_PER_DRAW);
assert.equal(resumed.tickets, 0);
assert.equal((renderDrawResults(ten).match(/class="summon-art"/g) ?? []).length, 10);
const one = act(resumed, 'stoneDraw', {count:1}, () => 0.99);
assert.equal(one.hero.rarity, 'UR');
assert.equal(one.duplicate, false);
assert.ok(resumed.owned.includes(one.hero.id));
assert.equal(resumed.pity, 0);
assert.equal(resumed.stones, before - 11 * STONES_PER_DRAW);
assert.equal(resumed.owned.includes('queen'), false);
assert.equal(resumed.drawHistory.length, 12);
assert.equal(resumed.drawHistory[0].currency, 'stone');
assert.equal(resumed.drawHistory[11].currency, 'ticket');
assert.equal(resumed.drawHistory[0].id, one.hero.id);
const historyTest = structuredClone(resumed);
historyTest.tickets = 55;
for (let i = 0; i < 55; i++) act(historyTest, 'draw', {}, draws);
assert.equal(historyTest.drawHistory.length, 50);
resumed.stones = 10 * STONES_PER_DRAW - 1;
const old = structuredClone(resumed);
assert.equal(act(resumed,'stoneDraw',{count:10}).ok, false);
assert.deepEqual(resumed, old);
assert.match(renderStoneDraw(resumed), /data-stone-draw="10" disabled/);
assert.match(renderStoneDraw({...resumed, readOnly:true}), /data-stone-draw="1" disabled/);
console.log('PASS: simulated packs, confirmation, balances, single/ten draws, shared pity, duplicates, insufficient funds and save compatibility');
