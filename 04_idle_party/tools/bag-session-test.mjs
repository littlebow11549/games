import assert from 'node:assert/strict';
import {openSession} from '../js/session.js';
import {createState} from '../js/model.js';
import {bagCapacity,bagCount} from '../js/bag.js';
const uid='SJ-0B0B0B0B0B0B0B0B';
const season='r6';
const primary='abc-first', second='abc-second';
let owner=primary, epoch=1, version=2, puts=0;
const location=new URL('http://127.0.0.1:7002/');
globalThis.document=Object.assign(new EventTarget(),{hidden:false});
globalThis.window=Object.assign(new EventTarget(),{location});
globalThis.location=location;
let failed=false;
function storage(){
 const data=new Map();
 globalThis.localStorage={
  getItem:k=>data.get(k)??null,
  setItem(k,v){if(failed)throw Error('simulated quota');data.set(k,v);},
  removeItem:k=>data.delete(k)
 };
}
storage();
const clock=Date.now();Date.now=()=>clock;
let cloud={...createState(false),deviceUid:uid,season,savedAt:clock,stones:160,coins:123,
   weaponCounts:{'trail-knife':999,'astral-bow':1},equippedWeapons:{pot:'trail-knife:999'},
   gearCounts:{'courier-cap':2},equippedGear:{head:{bear:'courier-cap:2'}},
   bagSettings:{autoSell:false,maxTier:'R'}};
const response=k=>({public_uid:uid,season,writer_epoch:epoch,version,is_writer:k===owner,reward:{rank:null,stones:0}});
let offline=false;
globalThis.fetch=async(input, options={})=>{
 const url=new URL(input);
 const k=options.headers.Authorization.slice(7);
 assert.equal(url.origin,location.origin);
 assert.equal(options.headers['X-Journey-Season'],season);
 assert.ok([primary,second].includes(k));
 if (offline) throw new TypeError('intentional disconnection');
 if(url.pathname.endsWith('/me/writer')){
  assert.equal(options.method,'POST');assert.equal(JSON.parse(options.body).writer_epoch,epoch);
  owner=k;epoch++;return Response.json(response(k));
 }
 assert.equal(url.pathname,'/player/v1/me/save');
 if (options.method==='GET')return Response.json({...response(k),snapshot:cloud});
 assert.equal(options.method,'PUT');
 const body=JSON.parse(options.body);
 assert.equal(body.version,version);assert.equal(k,owner);assert.equal(body.writer_epoch,epoch);
 cloud=body.snapshot;version++;puts++;
 return Response.json({...response(k),duplicate:false});
};
const open=k=>openSession({deviceUid:uid,account:{publicUid:uid,season,deviceKey:k,version,is_writer:k===owner,writer_epoch:epoch}});
const snap=s=>[bagCapacity(s),bagCount(s),!!s.bagFull,s.stones,s.coins,s.bagRevision??0];
const check=(s,a)=>assert.deepEqual(snap(s),a);
const settle=()=>new Promise(r=>setTimeout(r,15));
const expand={capacity:1000};
const sell={items:[{id:'trail-knife',count:2},{id:'courier-cap',count:1}],revision:0};
const initial=[1000,1000,true,160,123,0];
const expanded=[1100,1000,false,60,123,0];
const sold=[1100,997,false,60,153,1];
const reject=(s,cmd,p)=>{
 const before=structuredClone(s.snapshot());
 const result=s.command(cmd,p);
 assert.equal(result.ok,false,cmd+': '+result.message);
 assert.deepEqual(s.snapshot(),before);
};
const verifyReadOnly=s=>{
 assert.equal(s.snapshot().readOnly,true);
 reject(s,'expandBag',expand);reject(s,'sellSelected',sell);
};
const first=await open(primary);
try {
 check(first.snapshot(),initial);
 const reader=await open(primary);
 try {verifyReadOnly(reader)}finally{await reader.close()}
 console.log('PASS legacy full state and read-only tab');
 failed=true;
 try {reject(first,'expandBag',expand);reject(first,'sellSelected',sell);}
 finally{failed=false}
 check(cloud,[1000,1000,false,160,123,0]); assert.equal(puts,0);
 console.log('PASS storage refusal rollback');
 const ex=first.command('expandBag',expand);
 assert.ok(ex.ok,ex.message);
 check(first.snapshot(),expanded);await settle();check(cloud,expanded);
 reject(first,'expandBag',expand);
 reject(first,'expandBag',{capacity:1100});
 reject(first,'sellSelected',{...sell,items:[...sell.items,{id:'astral-bow',count:1}]});
 reject(first,'sellSelected',{...sell,items:[sell.items[0],{id:'courier-cap',count:2}]});
 console.log('PASS capacity cloud commit, duplicate and insufficient balance, protected items');
 offline=true;
 const out=first.command('sellSelected',sell);
 assert.ok(out.ok,out.message);await settle();
 check(first.snapshot(),sold);check(cloud,expanded);
 reject(first,'sellSelected',sell);
 offline=false;
 window.dispatchEvent(new Event('online'));await settle();
 check(cloud,sold);
 assert.equal(cloud.gearCounts['courier-cap'],1);
 assert.equal(cloud.weaponCounts['trail-knife'],997);
 assert.equal(cloud.equippedGear.head.bear,'courier-cap:1');
 assert.ok(Number(cloud.equippedWeapons.pot.split(':')[1])<=997);
 console.log('PASS offline sale, stale retry rejection, wallet sync, equipped-item rekey');
} finally {offline=false;await first.close();await settle()}
storage();
const other=await open(second);
try {
 verifyReadOnly(other);check(other.snapshot(),sold);
 assert.equal(await other.takeover(),true);
 assert.equal(other.snapshot().readOnly,false);
 check(other.snapshot(),sold);
 reject(other,'sellSelected',sell);
 reject(other,'expandBag',{capacity:1100});
 const out=other.command('sellSelected',{revision:1,items:[{id:'trail-knife',count:1}]});
 assert.ok(out.ok,out.message);await settle();
 check(cloud,[1100,996,false,60,163,2]);
}finally{await other.close();await settle()}
storage();
const back=await open(primary);
try{
 verifyReadOnly(back);check(back.snapshot(),[1100,996,false,60,163,2]);
 assert.equal(await back.takeover(),true);
 check(back.snapshot(),[1100,996,false,60,163,2]);
}finally{await back.close();await settle()}
console.log('PASS 2-device mocked cloud, read-only role, takeover, restore and second sale');
