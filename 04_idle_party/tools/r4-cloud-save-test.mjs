import assert from 'node:assert/strict';
import test from 'node:test';
import {createCloudStore} from '../js/cloud-save.js';
import {validOpeningReward} from '../js/season.js';
import {prepareCoinExchange} from '../js/shop.js';
import {createState} from '../js/model.js';

const uid='SJ-0000000000001234';
const tempStorage=new Map();
globalThis.localStorage={
  getItem:key=>tempStorage.get(key)??null,
  setItem:(key,value)=>tempStorage.set(key,value),
  removeItem:key=>tempStorage.delete(key)
};
globalThis.window=new EventTarget();

function createAuthority(rank=1) {
  let writer='device-A',epoch=1,version=0,snapshot=null;
  let loseReply=false,offline=false;
  const written=new Map(), puts=[];
  const account=device=>({public_uid:uid,season:'r6',reward:{rank,stones:rank===null?0:5000000},
    version,writer_epoch:epoch,is_writer:device===writer});
  async function request(path,{deviceKey,method='GET',body}) {
    if (offline) throw TypeError('temporary network loss');
    if (path==='/me/save' && method==='GET') return {...account(deviceKey),snapshot:structuredClone(snapshot)};
    if (path==='/me/writer') {
      assert.equal(body.writer_epoch,epoch);
      writer=deviceKey;
      epoch++;
      return account(deviceKey);
    }
    assert.equal(path,'/me/save');
    assert.equal(method,'PUT');
    puts.push(body.request_id);
    if (writer!==deviceKey || epoch!==body.writer_epoch)
      throw Object.assign(Error('writer changed'),{status:409});
    if (written.has(body.request_id)) {
      assert.deepEqual(body,written.get(body.request_id));
      return {...account(deviceKey),duplicate:true};
    }
    if (version!==body.version) throw Object.assign(Error('version conflict'),{status:409});
    if (version===0) assert.equal(body.snapshot.stones,account(deviceKey).reward.stones);
    assert.equal(body.snapshot.version,1);
    assert.equal(body.snapshot.deviceUid,uid);
    assert.equal(body.snapshot.dev,false);
    written.set(body.request_id,structuredClone(body));
    snapshot=structuredClone(body.snapshot);
    version++;
    if (loseReply) {loseReply=false;throw TypeError('lost acknowledgement');}
    return {...account(deviceKey),duplicate:false};
  }
  const run=crypto.randomUUID();
  function store(label,device='device-A') {
    const restores=[];
    const identity={...account(device),publicUid:uid,deviceKey:device};
    const seed=stones=>({...createState(false),season:'r6',deviceUid:uid,stones});
    const cache=createCloudStore({identity,key:run+label,seed,localOwner:()=>true,
      onRestore:value=>restores.push(value),request});
    return {cache,restores};
  }
  return {store,puts,get snapshot(){return snapshot;},get version(){return version;},
    dropReply(){loseReply=true;},setOffline(value){offline=value;}};
}

test('only version zero uses the server award; all later devices restore the exact squad, progress and wallet',async()=>{
  for (const rank of [1,10,null]) {
    const service=createAuthority(rank);
    const {cache}=service.store('A');
    await cache.open();
    assert.equal(service.version,1);
    const start=rank===null?0:5000000;
    assert.equal(cache.read().stones,start);
    const changed={...cache.read(),stones:start+80,stage:17,victories:21};
    changed.party.reverse();
    cache.write(changed);
    await cache.flush();
    const {cache:other}=service.store('B','device-B');
    await other.open();
    assert.equal(other.writer,false);
    assert.equal(other.read().stones,start+80);
    assert.equal(other.read().stage,17);
    assert.deepEqual(other.read().party,changed.party);
    assert.equal(other.read().victories,21);
    assert.throws(()=>other.write(changed));
    assert.equal(service.version,2);
  }
});

test('lost first acknowledgement survives reload; later offline commands survive retry without a second grant',async()=>{
  const service=createAuthority(10);
  const {cache:first}=service.store('A');
  service.dropReply();
  await first.open();
  assert.equal(service.version,1);
  const {cache}=service.store('A');
  await cache.open();
  assert.deepEqual(service.puts.length,1);
  assert.equal(cache.read().stones,5000000);
  cache.write({...cache.read(),stones:4999840});
  service.dropReply();
  await cache.sync();
  assert.match(cache.message,/同步/);
  cache.write({...cache.read(),stones:4999680});
  await cache.flush();
  assert.equal(service.puts[1],service.puts[2]);
  assert.equal(service.snapshot.stones,4999680);
  assert.equal(service.version,3);
  service.setOffline(true);
  cache.write({...cache.read(),stage:28});
  await cache.sync();
  assert.equal(cache.read().stage,28);
  await assert.rejects(cache.flush(),TypeError);
  service.setOffline(false);
  await cache.flush();
  assert.equal(service.snapshot.stage,28);
  assert.equal(cache.message,'');
});

test('old writer cannot roll back paired device or replay an offline reward after takeover',async()=>{
  const service=createAuthority();
  const {cache:a,restores}=service.store('A');
  await a.open();
  a.write({...a.read(),stones:5000456});
  await a.flush();
  const {cache:b}=service.store('B','device-B');
  await b.open();
  a.write({...a.read(),stones:2000000});
  await b.takeover();
  b.write({...b.read(),stones:80,victories:123});
  await b.flush();
  const committed=service.version;
  await a.sync();
  assert.equal(a.writer,false);
  assert.equal(service.version,committed);
  assert.equal(a.read().stones,80);
  assert.equal(a.read().victories,123);
  assert.equal(restores.at(-1).victories,123);
  await a.takeover();
  assert.equal(a.writer,true);
  a.write({...a.read(),stones:40});
  await a.flush();
  await b.sync();
  assert.equal(b.writer,false);
  assert.equal(b.read().stones,40);
});

test('only an unchanged archived baseline can be reset; retry after a lost reset reply is idempotent',async()=>{
  const service=createAuthority();
  const {cache}=service.store('A');
  await cache.open();
  const checkpoint=cache.checkpoint();
  cache.write({...cache.read(),stones:180});
  await cache.flush();
  const fresh={...cache.read(),stones:0,creditFloor:{serviceVersion:0,githubIds:['gh_fixture']}};
  const id=crypto.randomUUID();
  await assert.rejects(cache.reset(fresh,id,checkpoint),error=>error.code==='reset_conflict');
  assert.equal(service.snapshot.stones,180);
  const accepted=cache.checkpoint();
  service.dropReply();
  await assert.rejects(cache.reset(fresh,id,accepted),TypeError);
  assert.equal(service.snapshot.stones,0);
  const version=service.version;
  const after=await cache.reset(fresh,id,accepted);
  assert.equal(after.memoryResetId,id);
  assert.deepEqual(after.creditFloor,fresh.creditFloor);
  assert.equal(service.version,version);
  const {cache:paired}=service.store('B','device-B');
  await paired.open();
  assert.equal(paired.read().stones,0);
  assert.equal(paired.read().memoryResetId,id);
});

test('R6 gives its fixed award only to ranks 1–10, and never persists an R5 snapshot',async()=>{
  for (let rank=1; rank<=10; rank++) assert.ok(validOpeningReward({rank,stones:5_000_000}));
  assert.ok(validOpeningReward({rank:null,stones:0}));
  for (const reward of [{rank:11,stones:5_000_000},{rank:1,stones:1_000_000},
    {rank:10,stones:0},{rank:null,stones:5_000_000}]) assert.equal(validOpeningReward(reward),false);
  const service=createAuthority(1);
  const {cache}=service.store('R6');
  await cache.open();
  assert.throws(()=>cache.write({...cache.read(),season:'r5'}),/目前帳號不符/);
  await cache.flush();
  assert.equal(service.version,1);
  assert.equal(service.snapshot.stones,5_000_000);
});

test('a second device restores both exchanged balances after a lost acknowledgement',async()=>{
  const service=createAuthority(1);
  const {cache}=service.store('A');
  await cache.open();
  const wallet=cache.read();
  const result=prepareCoinExchange(wallet,{amount:1000,stones:wallet.stones,coins:wallet.coins});
  assert.equal(result.ok,true);
  service.dropReply();
  cache.write(result.next);
  await assert.rejects(cache.flush(),/lost acknowledgement/);
  await cache.flush();
  const {cache:second}=service.store('B','device-B');
  await second.open();
  assert.equal(second.read().stones,4999000);
  assert.equal(second.read().coins,wallet.coins+10000);
  assert.equal(service.version,2);
});
