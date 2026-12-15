import assert from 'node:assert/strict';
import {createState} from '../js/model.js';
import {openSession} from '../js/session.js';
import {syncPurchases} from '../js/device-service.js';
import {seasonKeys} from '../js/season.js';

globalThis.document=Object.assign(new EventTarget(),{hidden:false});
globalThis.window=new EventTarget();
globalThis.location=new URL('http://localhost:4173/04_idle_party/');
Object.defineProperty(navigator,'onLine',{value:true,writable:true});
const records=new Map();
let diskFull=false;
globalThis.localStorage={
  getItem:key=>records.get(key)??null,
  setItem(key,value){if(diskFull)throw Error('quota');records.set(key,value);},
  removeItem:key=>records.delete(key),
  key:i=>[...records.keys()][i],
  get length(){return records.size;}
};
const identity={publicUid:'SJ-0123456789ABCDEF',deviceKey:'D'.repeat(43)};
const uid=identity.publicUid;
const initial=createState();initial.deviceUid=uid;
const key=seasonKeys().save;
records.set(key,JSON.stringify(initial));
const response=data=>Response.json(data);
let dropPost=true,approved=false;
const ids=[], cursors=[];
globalThis.fetch=async (url,options)=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/status'))return response({service:'star-journey-player',version:1});
  if(path.endsWith('/register'))return response({public_uid:uid});
  assert.equal(options.headers.Authorization,'Bearer '+identity.deviceKey);
  if(path.endsWith('/purchases')){
    const order=JSON.parse(options.body);
    assert.deepEqual(Object.keys(order).sort(),['pack_id','request_id']);
    ids.push(order.request_id);
    if(dropPost){dropPost=false;throw Error('lost response');}
    return response({purchase:{id:'purchase_7',pack_id:'pouch',amount:160,status:'pending'}});
  }
  assert.ok(path.endsWith('/purchases/approved'));
  const after=Number(new URL(url).searchParams.get('after'));cursors.push(after);
  return response({purchases:approved && after===0 ? [{id:'purchase_7',pack_id:'pouch',amount:160,sequence:1}] : [],has_more:false});
};

let primary=await openSession({deviceUid:uid});
let follower=await openSession({deviceUid:uid});
const submit={uid,pack:'pouch',requestId:crypto.randomUUID()};
assert.equal(primary.command('topUp',{id:'pouch'}).ok,false);
assert.equal(follower.command('purchaseStage',submit).ok,false);
assert.equal(primary.command('purchaseStage',submit).ok,true);
await assert.rejects(syncPurchases(primary,identity));
assert.equal(primary.snapshot().stones,0);
assert.equal(primary.snapshot().purchaseLedger.outbox.requestId,submit.requestId);
navigator.onLine=false;
await syncPurchases(primary,identity);
assert.equal(ids.length,1);
await follower.close();await primary.close();
primary=await openSession({deviceUid:uid});
navigator.onLine=true;
await Promise.all([syncPurchases(primary,identity),syncPurchases(primary,identity)]);
assert.deepEqual(ids,[submit.requestId,submit.requestId]);
assert.equal(primary.snapshot().purchaseLedger.outbox,null);
assert.equal(primary.snapshot().purchaseLedger.submitted.length,1);
assert.equal(primary.snapshot().stones,0);
approved=true;diskFull=true;
await assert.rejects(syncPurchases(primary,identity));
assert.equal(primary.snapshot().purchaseLedger.after,0);
assert.equal(primary.snapshot().stones,0);
diskFull=false;
await syncPurchases(primary,identity);
let saved=JSON.parse(records.get(key));
assert.equal(saved.stones,160);
assert.equal(saved.purchaseLedger.after,1);
assert.equal(saved.purchaseLedger.notices[0].sequence,1);
assert.equal(saved.purchaseLedger.submitted.length,0);
const gap=primary.command('purchaseApply',{uid,rows:[{id:3,pack_id:'pouch',amount:160,sequence:3}]});
assert.equal(gap.ok,false);
await primary.close();
primary=await openSession({deviceUid:uid});
assert.equal(primary.snapshot().purchaseLedger.notices.length,1);
assert.equal(primary.command('purchaseAcknowledge',{uid,sequence:1}).ok,true);
await syncPurchases(primary,identity);
assert.equal(cursors.at(-1),1);
assert.equal(primary.snapshot().stones,160);
assert.equal(JSON.parse(records.get(key)).purchaseLedger.notices.length,0);
const archived=primary.prepareMemoryArchive();
primary.finishMemoryArchive(archived.request_id);
await primary.close();
const fresh=await openSession({deviceUid:uid});
assert.equal(fresh.snapshot().purchaseLedger.after,1);
await syncPurchases(fresh,identity);
assert.equal(fresh.snapshot().stones,0);
await fresh.close();
console.log('PASS: offline POST replay uses one UUID, formal-only purchases, reader lock, atomic credit + persisted notification, failed write, reload, approval cursor and memory reset.');
