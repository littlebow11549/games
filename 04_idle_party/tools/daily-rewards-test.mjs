import assert from 'node:assert/strict';
import {createState, act, getTrainingQuote, getMaxTrainingQuote, prepareMaxTraining} from '../js/model.js';
import {dailyRewardDay, prepareDailyClaim, renderDailyRewards} from '../js/daily-rewards.js';
import {openSession} from '../js/session.js';

// Only the DOM and storage are stubbed. Sessions acquire Node's actual Web Locks.
globalThis.document = Object.assign(new EventTarget(), {hidden:false});
globalThis.window = new EventTarget();
const storage = new Map();
let rejectWrites = false;
Object.defineProperty(globalThis, 'localStorage', {value:{
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) {
    if (rejectWrites) throw new Error('simulated storage failure');
    storage.set(key, value);
  }
}});

const old = createState();
old.coins = 42;
old.bestDistance = 300;
old.stage = 4;
old.tickets = 3;
storage.set('idle_party.save.preview.v1', JSON.stringify(old));
let now = Date.parse('2026-12-14T15:59:59.999Z');
const realNow = Date.now;
Date.now = () => now;
const sessions = [];
async function open(options) {
  const session = await openSession(options);
  sessions.push(session);
  return session;
}
try {
  const live = await open();
  assert.equal(live.command('claimDaily').ok, false);
  assert.equal(live.command('trainMax', {id:'pot'}).ok, false);
  const preview = await open({preview:true});
  const second = await open({preview:true});
  assert.equal(second.snapshot().readOnly, true);
  assert.equal(second.command('claimDaily').ok, false);
  assert.match(renderDailyRewards(second.snapshot()), /data-claim-daily disabled/);
  assert.equal(preview.command('claimDaily').ok, true);
  assert.equal(preview.command('claimDaily').ok, false);
  assert.equal(preview.snapshot().coins, 62);
  assert.equal(preview.snapshot().stage, 4);
  assert.equal(preview.snapshot().tickets, 3);

  await preview.close();
  for (let i = 0; i < 100 && second.snapshot().readOnly; i++)
    await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(second.snapshot().readOnly, false);
  assert.equal(second.command('claimDaily').ok, false);
  assert.equal(second.snapshot().dailyRewards.count, 1);
  const beforeMidnight = dailyRewardDay();
  now++;
  assert.equal(dailyRewardDay(), beforeMidnight + 1);
  rejectWrites = true;
  assert.equal(second.command('claimDaily').ok, false);
  assert.equal(second.snapshot().coins, 62);
  assert.equal(JSON.parse(storage.get('idle_party.save.preview.v1')).dailyRewards.count, 1);
  rejectWrites = false;
  assert.equal(second.command('claimDaily').ok, true);
  now -= 86400000;
  assert.equal(second.command('claimDaily').ok, false);
  now += 8 * 86400000;
  assert.equal(second.command('claimDaily').ok, true);
  assert.equal(second.snapshot().dailyRewards.count, 3);
  assert.equal(second.snapshot().coins, 102);
  const quote = getMaxTrainingQuote(second.snapshot(), 'pot');
  assert.deepEqual([quote.levels, quote.cost, quote.targetLevel], [4,90,5]);
  const stored = storage.get('idle_party.save.preview.v1');
  rejectWrites = true;
  assert.equal(second.command('trainMax', quote).ok, false);
  assert.equal(second.snapshot().coins, 102);
  assert.equal(second.snapshot().party[0].level, 1);
  assert.equal(storage.get('idle_party.save.preview.v1'), stored);
  rejectWrites = false;
  assert.equal(second.command('trainMax', quote).ok, true);
  assert.equal(second.command('trainMax', quote).ok, false);
  assert.equal(second.snapshot().party[0].level, 5);
  assert.equal(second.snapshot().coins, 12);
  assert.equal(JSON.parse(storage.get('idle_party.save.preview.v1')).party[0].level, 5);
  const dev = await open({dev:true,preview:true});
  assert.equal(dev.command('claimDaily').ok, true);
  assert.equal(dev.snapshot().dailyRewards.count, 1);
  assert.equal(live.snapshot().coins, 0);
  assert.equal(live.snapshot().dailyRewards, undefined);
} finally {
  rejectWrites = false;
  for (const session of sessions.reverse()) await session.close();
  Date.now = realNow;
}

// Model equivalence with repeated single training, including the level-60 cost change.
for (const [id, level, coins, xp] of [['pot',1,120,3],['runner',1,180,11],['pot',59,7000,53]]) {
  const state = createState();
  state.coins = coins;
  const active = state.party.find(h => h.id === id);
  const profile = getTrainingQuote(state, id);
  const training = {level,xp};
  state.training[id] = training;
  if (active) Object.assign(active, training, {maxHp:profile.maxHp+7*(level-1),hp:0,xpNext:10+level*5});
  const quote = getMaxTrainingQuote(state, id);
  const original = structuredClone(state);
  const result = prepareMaxTraining(state, quote);
  assert.ok(result.ok);
  assert.deepEqual(state, original);
  while (true) {
    const single = getTrainingQuote(original, id);
    if (!single.canTrain) break;
    assert.ok(act(original,'train',single).ok);
  }
  assert.deepEqual(result.next, original);
  for (const changes of [{phase:'battle'}, {readOnly:true}, {coins:coins+1}, {coins:0}]) {
    const changed = {...state,...changes};
    const before = structuredClone(changed);
    assert.equal(prepareMaxTraining(changed,quote).ok,false);
    assert.deepEqual(changed,before);
  }
}

// Isolate login growth from combat, weapons and offline training.
let team = createState();
const base = team.party.map(h => getTrainingQuote(team, h.id));
const samples = [];
for (let day = 1; day <= 14; day++) {
  const claim = prepareDailyClaim(team, Date.UTC(2026,11,day));
  assert.equal(claim.ok, true);
  team = claim.next;
  while (true) {
    const quotes = team.party.map(h => getTrainingQuote(team, h.id)).sort((a,b) => a.level - b.level);
    if (!quotes[0].canTrain) break;
    assert.equal(act(team, 'train', quotes[0]).ok, true);
  }
  if ([1,7,14].includes(day)) {
    const quotes = team.party.map(h => getTrainingQuote(team, h.id));
    samples.push({
      day, earned:day * 20, left:team.coins, levels:quotes.map(q => q.level),
      sumAttackGain:quotes.reduce((n,q,i) => n + q.attack - base[i].attack, 0),
      sumMaxHpGain:quotes.reduce((n,q,i) => n + q.maxHp - base[i].maxHp, 0)
    });
  }
}
assert.deepEqual(samples, [
  {day:1,earned:20,left:5,levels:[2,1,1,1],sumAttackGain:1,sumMaxHpGain:7},
  {day:7,earned:140,left:0,levels:[3,3,3,3],sumAttackGain:8,sumMaxHpGain:56},
  {day:14,earned:280,left:10,levels:[5,4,4,4],sumAttackGain:13,sumMaxHpGain:91}
]);
console.log('PASS: legacy, two writers, reload, Taipei midnight, skipped days, rollback, storage failure/retry, isolated preview/dev, multi-level training and progression', samples);
