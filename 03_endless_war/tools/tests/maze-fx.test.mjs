import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
const {Fx} = await import('../../js/combat/fx.js');
const {Projectiles} = await import('../../js/combat/proj.js');
const {Stage} = await import('../../js/combat/stage.js');
const {Party} = await import('../../js/combat/party.js');
const {COLORS}=await import('../../js/core/config.js');
test('hostile warning inks follow unscaled danger shape, keep timing and clear',()=>{
 const scene=new THREE.Scene(),fx=new Fx(scene), a=[{shape:'circle',r:2},{shape:'cone',r:3,arc:65},{shape:'ring',rIn:1,rOut:3},{shape:'rect',w:2,len:4}];
 fx.reduce=()=>true;
 for (const shape of a) fx.telegraph(shape,()=>({x:2,z:4}),()=>({x:0,z:1}),2);
 assert.equal(fx.tels.length,4);
 for(const t of fx.tels) {
   assert.ok(t.rim&&t.contrast); assert.equal(t.dur,2);
   assert.equal(t.contrast.material.opacity,.46);assert.deepEqual(t.grp.position.toArray(),[2,.05,4]);
   assert.deepEqual(t.contrast.scale.toArray(),[1,1,1]);
 }
 fx.telegraph(a[0],()=>({x:0,z:0}),()=>({x:0,z:1}),2,COLORS.ally);
 assert.equal(fx.tels[4].rim,null);
 fx.update(1.5); assert.equal(fx.tels[0].pulse,0);
 assert.ok(fx.tels[0].contrast.material.opacity>.46);
 fx.clear();assert.equal(fx.tels.length,0);assert.equal(scene.children.length,1);
});
test('blue pick and golden stars are scoped and cleaned even with reduced motion',()=>{
 const scene=new THREE.Scene(),fx=new Fx(scene); fx.reduce=()=>true;
 fx.fragmentPickup(4,7);fx.rewardClaim(1,2);
 assert.equal(fx.items.length,5);
 assert.equal(fx.items.filter(i=>i.kind==='reward-star').length,3);
 for(const i of fx.items)assert.equal(i.fixed,true);
 assert.equal(fx.items[0].m.material.color.getHex(),0x9edcff);
 assert.deepEqual(fx.items[0].m.position.toArray(),[4,.085,7]);
 fx.update(.24);assert.equal(fx.items.length,0);assert.equal(scene.children.length,1);
});
test('only already-ranged fox projectile has a teal tail and no collision tuning was changed',()=>{
 const g={scene:new THREE.Scene(),fx:{},reduceMotion:false},p=new Projectiles(g);
 const spec={team:'hero',x:1,z:2,dir:{x:0,z:1},speed:10,range:7,r:.31,dmg:42,hero:{id:'baizhi'},meta:{attackId:'baizhi_atk'}};
 p.spawn(spec); let f=p.list[0];
 assert.equal(f.m.userData.foxOrb,true); assert.equal(f.m.children[2].visible,true);
 assert.deepEqual([f.r,f.left,f.dmg,f.vz],[.31,7,42,10]);
 g.reduceMotion=true;p.spawn(spec);assert.equal(p.list[1].m.children[2].visible,false);
 p.spawn({...spec,team:'foe'});assert.equal(p.list[2].m.userData.foxOrb,undefined);
 p.clear();assert.equal(g.scene.children.length,0);
});
test('effects run on confirmed pickup and confirmed blessing, not offer or duplicate',()=>{
 let confirm; const events=[];
 const h={x:2,z:3}; const g={scene:{remove(){}},save:{addShard:id=>events.push(['save',id])},party:{active:h,bf:{supplyPicked:()=>events.push(['supply'])}},fx:{fragmentPickup:(...a)=>events.push(['fragment',...a]),rewardClaim:(...a)=>events.push(['reward',...a])},hud:{banner(){},showBlessing:(cards,cb)=>{confirm=cb;}},applyBlessing:c=>events.push(['claim',c.id]),bless:{offer:()=>[{id:'b'}]},data:{}};
 const stage={g,shards:[],blessings:[]};
 const p={kind:'shard',tag:'shard01',x:5,z:8};
 Stage.prototype.collect.call(stage,p);Stage.prototype.collect.call(stage,p);
 Stage.prototype.collect.call(stage,{kind:'supply',x:8,z:6});
 Stage.prototype.offerBlessing.call(stage,{type:'basic',bless:{pool:'test'}});
 assert.deepEqual(events,[['save','shard01'],['fragment',5,8],['supply']]);
 confirm({id:'b'});
 assert.deepEqual(events.slice(-2),[['claim','b'],['reward',2,3]]);
});

test('only the Shenting personal Lei Ting Wan Jun cast releases the atlas',()=>{
 const seen=[];
 const g={foes:[],fx:{ultimates:{release(){}},shentingResonance:(x,z)=>seen.push([x,z])},shake(){},bless:{has:()=>false}};
 const party={g,finishBond(){}},hero={id:'shenting',x:3,z:4};
 const ult={id:'shenting_ult',kind:'multi_bolt',params:{range:8,bolts:4}};
 Party.prototype.finishUlt.call(party,{ult,hero,bond:false});
 Party.prototype.finishUlt.call(party,{ult,hero,bond:true});
 Party.prototype.finishUlt.call(party,{ult:{...ult,id:'shenting_chain'},hero,bond:false});
 Party.prototype.finishUlt.call(party,{ult,hero:{...hero,id:'weiyan'},bond:false});
 assert.deepEqual(seen,[[3,4]]);
 const scene=new THREE.Scene(),fx=new Fx(scene);
 fx.reduce=()=>true; fx.shentingMap=new THREE.Texture();
 fx.shentingResonance(1,6);assert.equal(fx.items.length,0);
 fx.reduce=()=>false;fx.shentingResonance(1,6);
 assert.deepEqual(fx.items[0].m.position.toArray(),[1,1.47,6]);
 fx.update(.165);assert.equal(fx.items[0].map.offset.y,.5);
 fx.update(.45);assert.equal(fx.items.length,0);
});
