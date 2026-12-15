import assert from 'node:assert/strict';
import {COSMIC_BLUEPRINTS,COSMIC_ELEMENTS,COSMIC_REGIONS,cosmicCommand,cosmicStatus} from '../js/cosmic-mechanics.js';

const save = {coins:71,stones:82,party:['pot'],worldRoute:{cleared:[]}};
const original = structuredClone(save);
const inspect = () => cosmicStatus(save);
const request = (type,payload={}) => cosmicCommand(save,type,{revision:inspect().revision,...payload});
function accept(type,payload={}) {
  const before = inspect().revision;
  const response = request(type,payload);
  assert.equal(response.ok,true,response.message);
  assert.equal(inspect().revision,before+1);
  return inspect();
}
function reject(type,payload={}) {
  const before = structuredClone(save);
  assert.equal(request(type,payload).ok,false);
  assert.deepEqual(save,before);
}
function start(regionId) { return accept('cosmicStart',{regionId}); }
function choose(element) { return accept('cosmicChoose',{runId:inspect().run.id,element}); }
function leave() { return accept('cosmicLeave',{runId:inspect().run.id}); }
function clear(regionId) {
  start(regionId);
  while (inspect().node) choose(inspect().node.favored[0]);
  assert.equal(inspect().run.status,'won');
  return inspect().run.receipt;
}

assert.equal(Object.keys(COSMIC_ELEMENTS).length,6);
assert.equal(Object.keys(COSMIC_REGIONS).length,3);
assert.equal(Object.keys(COSMIC_BLUEPRINTS).length,3);
assert.deepEqual(inspect().resources,{dust:0,cores:0});
assert.equal(inspect().revision,0);
assert.deepEqual(save,original);
reject('cosmicStart',{regionId:'forge'});
reject('cosmicStart',{regionId:'constructor'});
reject('cosmicBuild',{blueprintId:'beacon'});
reject('grantPrivilege',{});
const locked = {...original,readOnly:true};
assert.equal(cosmicCommand(locked,'cosmicStart',{revision:0,regionId:'shoal'}).ok,false);
assert.deepEqual(locked,{...original,readOnly:true});

start('shoal');
const first=inspect().run.id;
reject('cosmicStart',{regionId:'shoal'});
reject('cosmicChoose',{runId:'wrong',element:'wind'});
reject('cosmicChoose',{runId:first,element:'__proto__'});
reject('cosmicBuild',{blueprintId:'beacon'});
const oldRevision=inspect().revision;
let view=choose('wind');
assert.equal(view.run.resonance,2);
assert.equal(view.run.bonusDust,1);
reject('cosmicChoose',{revision:oldRevision,runId:first,element:'wind'});
// Reload in the middle, including the exact next node and optimistic revision.
save.cosmicLedger=JSON.parse(JSON.stringify(save.cosmicLedger));
assert.deepEqual(inspect(),view);
choose('tide');
const beforeBoss=inspect().revision;
view=choose('rock');
assert.equal(view.run.status,'won');
assert.equal(view.node,null);
assert.deepEqual(view.resources,{dust:5,cores:1});
assert.deepEqual(view.run.receipt,view.resources);
reject('cosmicChoose',{revision:beforeBoss,runId:first,element:'rock'});
reject('cosmicChoose',{runId:first,element:'rock'});
assert.equal(inspect().clears.shoal,1);

view=accept('cosmicBuild',{blueprintId:'beacon'});
assert.deepEqual(view.resources,{dust:1,cores:0});
reject('cosmicBuild',{blueprintId:'beacon'});
assert.equal(start('forge').run.resonance,1);
assert.equal(choose('flame').run.stability,2);
assert.equal(inspect().run.resonance,4);
view=choose('rock');
assert.equal(view.run.shield,true);
view=choose('forest'); // Does not match boss; the rock shield prevents the penalty.
assert.equal(view.run.stability,2);
assert.equal(view.run.status,'won');
assert.equal(view.clears.forge,1);
view=accept('cosmicBuild',{blueprintId:'sanctuary'});
assert.equal(view.world,'sanctuary');
assert.equal(start('canopy').run.maxStability,4);
assert.equal(inspect().run.resonance,0);
assert.equal(choose('forest').run.seed,true);
assert.equal(choose('wind').run.resonance,5);
view=choose('thunder');
assert.equal(view.run.resonance,9);
assert.deepEqual(view.run.receipt,{dust:9,cores:2});
view=accept('cosmicBuild',{blueprintId:'loom'});
const resourcesBefore=structuredClone(view.resources);
const clearsBefore=structuredClone(view.clears);
start('shoal');
assert.equal(choose('flame').run.stability,1);
view=choose('tide'); // Two points for the main tide affinity, plus a point of stability.
assert.equal(view.run.stability,2);
leave();
assert.deepEqual(inspect().resources,resourcesBefore);
assert.deepEqual(inspect().clears,clearsBefore);
start('shoal');
choose('flame');
view=choose('flame');
assert.equal(view.run.status,'lost');
assert.deepEqual(view.resources,resourcesBefore);
assert.deepEqual(view.clears,clearsBefore);
assert.equal(view.run.receipt,null);
start('canopy');
choose('rock');
choose('rock');
view=choose('rock');
assert.equal(view.run.status,'lost');
assert.ok(view.run.stability>0);
assert.deepEqual(view.resources,resourcesBefore);
assert.deepEqual(clear('shoal'),{dust:7,cores:1});
leave();
assert.equal(inspect().run,null);
reject('cosmicLeave',{runId:first});

const clone=cosmicStatus(save);
clone.resources.dust=999;
assert.notEqual(inspect().resources.dust,999);
const {cosmicLedger,...oldFields}=save;
assert.deepEqual(oldFields,original);
assert.deepEqual(JSON.parse(JSON.stringify(cosmicLedger)),cosmicLedger);
console.log('PASS three cosmic regions, six distinct actions, three paid world choices, both defeat paths, free retreat, durable replay guards, JSON reload and gameplay isolation');
