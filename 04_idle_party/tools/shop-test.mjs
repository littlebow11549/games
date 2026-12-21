import assert from 'node:assert/strict';
import {openSession} from '../js/session.js';
import {seasonKeys} from '../js/season.js';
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
const catalogue = renderShop({...state,shopSandbox:true});
assert.match(catalogue, /評測專用/);
assert.doesNotMatch(renderShop(state, 'vault'), /data-pack=|data-confirm-pack=|NT\$0/);
assert.match(renderShop(state), /查看驛站入帳/);
for (const pack of STONE_PACKS) {
  const balance = state.stones ?? 0;
  const confirm = renderShop({...state,shopSandbox:true}, pack.id);
  assert.ok(catalogue.includes('stone-' + pack.id + '.webp'));
  assert.ok(confirm.includes('stone-' + pack.id + '.webp'));
  assert.ok(confirm.includes('確認領取</button>'));
  assert.ok(confirm.includes('實際扣款</dt><dd>NT$0'));
  assert.ok(confirm.includes('領取後餘額</dt><dd>' + (balance + pack.stones).toLocaleString('zh-TW') + ' 星石'));
  assert.ok(confirm.includes('data-confirm-pack="' + pack.id + '"'));
  assert.ok(confirm.includes('data-cancel-pack'));
  assert.ok(act(state, 'topUp', {id:pack.id}).ok);
  assert.equal(state.stones, balance + pack.stones);
}
assert.match(renderShop({...state,readOnly:true,shopSandbox:true}, 'pouch'), /data-confirm-pack="pouch" disabled/);
const full = {...state, stones:Number.MAX_SAFE_INTEGER - 100};
assert.equal(act(full, 'topUp', {id:'vault'}).ok, false);
assert.equal(full.stones, Number.MAX_SAFE_INTEGER - 100);

const other = createState(true);
assert.equal(other.stones, 0);
const resumed = JSON.parse(JSON.stringify(state));
assert.equal(resumed.stones, state.stones);
resumed.tickets = 1;
const draws = () => 0;
assert.equal(act(resumed,'draw',{},draws).hero.rarity, 'N');
assert.equal(resumed.tickets, 0);
const before = resumed.stones;
const beforeCoins = resumed.coins;
const ten = act(resumed, 'stoneDraw', {count:10}, draws);
assert.equal(ten.results.length, 10);
// No 10-draw pity: a ten-pull of low rolls is all N.
assert.ok(ten.results.every(result => result.hero.rarity === 'N'));
assert.equal(resumed.coins - beforeCoins, 200);
assert.equal(resumed.stones, before - 10 * STONES_PER_DRAW);
assert.equal(resumed.tickets, 0);
assert.equal((renderDrawResults(ten).match(/class="summon-art"/g) ?? []).length, 10);
const one = act(resumed, 'stoneDraw', {count:1}, () => 0.99);
assert.equal(one.hero.rarity, 'UR');
assert.equal(one.duplicate, false);
assert.ok(resumed.owned.includes(one.hero.id));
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

const storage = new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key) ?? null,
  setItem:(key,value)=>storage.set(key,String(value)),
  removeItem:key=>storage.delete(key),
}});
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{
  locks:{request:async (_key,_options,callback)=>callback({})},
}});
globalThis.document = new EventTarget();
globalThis.window = new EventTarget();
const publicUid='SJ-0123456789ABCDEF';
const existing={...createState(false),deviceUid:publicUid,stones:451};
const normalKey=seasonKeys().save;
storage.set(normalKey,JSON.stringify(existing));
const live = await openSession({deviceUid:publicUid});
assert.equal(live.snapshot().shopSandbox,false);
const record = storage.get(normalKey);
assert.equal(live.command('topUp',{id:'vault',preview:true,shopSandbox:true}).ok,false);
assert.equal(live.snapshot().stones,451);
assert.equal(storage.get(normalKey),record);
const gm={publicUid,credits:[{entry_id:'tx_'+'a'.repeat(32),grant_id:'gr_'+'b'.repeat(32),wallet_version:1,credited_stones:39}]};
assert.equal(live.command('applyDeviceCredits',gm).appliedStones,39);
assert.equal(live.command('applyDeviceCredits',gm).appliedStones,0);
assert.equal(live.snapshot().stones,490);
await live.close();
for (const mode of [{preview:true},{dev:true}]) {
  const sandbox = await openSession(mode);
  assert.equal(sandbox.snapshot().shopSandbox,true);
  assert.equal(sandbox.command('topUp',{id:'pouch'}).ok,true);
  assert.equal(sandbox.snapshot().stones,160);
  await sandbox.close();
}
assert.equal(JSON.parse(storage.get(normalKey)).stones,490);
const reloaded = await openSession({deviceUid:publicUid});
assert.equal(reloaded.snapshot().stones,490);
assert.equal(reloaded.command('topUp',{id:'pouch'}).ok,false);
await reloaded.close();
console.log('PASS: production self-claim blocked, existing balance and GM dedupe preserved, preview and dev isolated, reload verified');

const ticketState={...createState(false),deviceUid:publicUid,stones:490,tickets:11};
storage.set(normalKey,JSON.stringify(ticketState));
const tickets=await openSession({deviceUid:publicUid});
const tenTickets=tickets.command('draw',{count:10});
assert.equal(tenTickets.ok,true);
assert.equal(tenTickets.results.length,10);
assert.equal(tickets.snapshot().tickets,1);
assert.equal(tickets.snapshot().stones,490);
assert.ok(tickets.snapshot().drawHistory.every(row=>row.currency==='ticket'));
const beforeFailed=storage.get(normalKey);
assert.equal(tickets.command('draw',{count:10}).ok,false);
assert.equal(tickets.command('draw',{count:3}).ok,false);
assert.equal(storage.get(normalKey),beforeFailed);
assert.equal(tickets.command('draw',{count:1}).ok,true);
assert.equal(tickets.snapshot().tickets,0);
assert.equal(tickets.snapshot().stones,490);
await tickets.close();
console.log('PASS: ten and single tickets, explicit currency, unchanged stones, failure without a write');

const coinsSession = await openSession({deviceUid:publicUid});
try {
  const wallet = () => {
    const {stones,coins} = coinsSession.snapshot();
    return {stones,coins};
  };
  const start = wallet();
  const exchange = payload => coinsSession.command('exchangeCoins',payload);
  const record = storage.get(normalKey);
  for (const amount of [0,-4,1.2,'10',null,NaN,Infinity,491,Number.MAX_SAFE_INTEGER]) {
    assert.equal(exchange({...start,amount}).ok,false);
  }
  assert.equal(exchange({...start,amount:1,coins:start.coins+1}).ok,false);
  assert.equal(exchange({amount:1}).ok,false);
  const write = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('full'); };
  try {
    assert.equal(exchange({...start,amount:25}).ok,false);
  } finally {localStorage.setItem=write;}
  assert.deepEqual(wallet(),start);
  assert.equal(storage.get(normalKey),record);
  const request = {...start,amount:481,gain:1e9};
  assert.equal(exchange(request).ok,true);
  assert.equal(exchange(request).ok,false);
  assert.deepEqual(wallet(),{stones:9,coins:start.coins+2405});
  assert.equal(exchange({...wallet(),amount:10}).ok,false);
  assert.equal(exchange({...wallet(),amount:9}).ok,true);
  assert.deepEqual(wallet(),{stones:0,coins:start.coins+2450});
  assert.equal(coinsSession.snapshot().tickets,0);
} finally {await coinsSession.close();}
const settled=JSON.parse(storage.get(normalKey));
const restored=await openSession({deviceUid:publicUid});
assert.equal(restored.snapshot().stones,0);
assert.equal(restored.snapshot().coins,settled.coins);
await restored.close();
storage.set(normalKey,JSON.stringify({...settled,coins:Number.MAX_SAFE_INTEGER-4,stones:1}));
const fullWallet=await openSession({deviceUid:publicUid});
assert.equal(fullWallet.command('exchangeCoins',{amount:1,stones:1,coins:Number.MAX_SAFE_INTEGER-4}).ok,false);
assert.equal(fullWallet.snapshot().stones,1);
await fullWallet.close();
console.log('PASS: exchange validation, atomic local failure, replay, exact balance, storage, overflow');
