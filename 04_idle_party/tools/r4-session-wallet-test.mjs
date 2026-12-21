import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {openSession} from '../js/session.js';
import {createState} from '../js/model.js';
import {seasonKeys} from '../js/season.js';
import {syncDeviceCredits,archiveDeviceMemory} from '../js/device-service.js';

const location=new URL('http://127.0.0.1:8000/');
globalThis.document=Object.assign(new EventTarget(),{hidden:false});
globalThis.window=Object.assign(new EventTarget(),{location});
globalThis.location=location;
const storage=new Map();
globalThis.localStorage={
  getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
};
const uid='SJ-A12B34C56D78E90F',key=randomBytes(32).toString('base64url');
const identity={publicUid:uid,deviceKey:key,season:'r5',writer_epoch:1,version:0,is_writer:true};
const recipient=createHash('sha256').update('star-journey:recipient:v1:'+uid).digest('hex');
const grant='gh_'+'a'.repeat(64);
let version=0,snapshot=null,mailSeason='r5',archiveBody,reads=0;
const account=()=>({public_uid:uid,season:'r5',reward:{rank:10,stones:1000000},writer_epoch:1,version,is_writer:true});
globalThis.fetch=async(input,options={})=>{
  const url=new URL(input);
  if (url.hostname==='raw.githubusercontent.com') {
    assert.match(url.pathname,/\/ops\/grants-r5\.json$/);
    assert.equal(options.headers?.Authorization,undefined);
    return Response.json({schema:1,season:mailSeason,recipients:{[recipient]:[{id:grant,amount:222}]}});
  }
  reads++;
  assert.equal(url.origin,location.origin);
  assert.equal(options.headers.Authorization,'Bearer '+key);
  assert.equal(new Headers(options.headers).get('X-Journey-Season'),'r5');
  if (url.pathname.endsWith('/memory-archives')) {
    archiveBody=JSON.parse(options.body);
    return Response.json({public_uid:uid,request_id:archiveBody.request_id,archived_at:'2026-12-01',expires_at:'2027-01-01'});
  }
  assert.equal(url.pathname,'/player/v1/me/save');
  if (options.method==='GET') return Response.json({...account(),snapshot});
  const body=JSON.parse(options.body);
  assert.equal(options.method,'PUT');
  assert.equal(body.writer_epoch,1);
  assert.equal(body.version,version);
  assert.equal(body.snapshot.season,'r5');
  if (!version) assert.equal(body.snapshot.stones,1000000);
  snapshot=body.snapshot;version++;
  return Response.json({...account(),duplicate:false});
};
const legacy=seasonKeys().save;
const previous={...createState(false),stones:784607,deviceUid:uid};
storage.set(legacy,JSON.stringify(previous));
const before=storage.get(legacy);
const first=await openSession({deviceUid:uid,account:identity});
try {
  assert.equal(first.snapshot().stones,1000000);
  assert.equal(snapshot.stones,1000000);
  const reader=await openSession({deviceUid:uid,account:identity});
  try {
    assert.equal(reader.snapshot().readOnly,true);
    assert.equal(reader.command('claimDaily').ok,false);
    assert.equal((await syncDeviceCredits(reader,identity)).appliedStones,0);
  } finally {await reader.close();}
  mailSeason='r4';
  await assert.rejects(syncDeviceCredits(first,identity),/版本不符/);
  assert.equal(first.snapshot().stones,1000000);
  mailSeason='r5';
  assert.equal((await syncDeviceCredits(first,identity)).appliedStones,222);
  assert.equal((await syncDeviceCredits(first,identity)).appliedStones,0);
  const archive=await first.prepareMemoryArchive();
  assert.equal(archive.snapshot.stones,1000222);
  assert.equal(snapshot.stones,1000222);
  assert.deepEqual(archive.snapshot.deviceCredits.githubIds,[grant]);
  const receipt=await archiveDeviceMemory(identity,archive);
  assert.deepEqual(Object.keys(archiveBody).sort(),['request_id','snapshot']);
  assert.equal(JSON.stringify(archiveBody).includes(key),false);
  await first.finishMemoryArchive(receipt.request_id);
  assert.equal(first.snapshot().stones,0);
  assert.deepEqual(snapshot.creditFloor.githubIds,[grant]);
  assert.equal(snapshot.memoryResetId,receipt.request_id);
  assert.equal((await syncDeviceCredits(first,identity)).appliedStones,0);
} finally {await first.close();}
const reopened=await openSession({deviceUid:uid,account:identity});
try {
  assert.equal(reopened.snapshot().stones,0);
  assert.deepEqual(reopened.snapshot().creditFloor.githubIds,[grant]);
} finally {await reopened.close();}
assert.equal(storage.get(legacy),before);
const count=reads;
for (const options of [{dev:true},{preview:true}]) {
  const game=await openSession(options);
  try {assert.equal(game.snapshot().stones,0);} finally {await game.close();}
}
assert.equal(count,reads);
console.log('R5 session: R3/preview/dev isolation, confirmed opening grant, local read-only tab, R5-only GM mail, server archive, cloud reset and replay floor passed.');
