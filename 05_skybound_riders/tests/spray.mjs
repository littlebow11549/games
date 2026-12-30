// In-engine geometry and the real terrain, with controlled flyover inputs.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeFalls} from '../js/wild/waterfall.js';
import {heightAt,river,falls} from '../js/wild/land.js';
import {waterField} from '../js/wild/spring.js';
import {makeSpray} from '../js/spray.js';
import {sprayFlow,rise} from '../js/spray-flow.js';
import {disposeTree} from '../js/math.js';
import {Flight,neutral} from '../js/flight.js';
import {RIDERS} from '../js/config.js';

const open={heightAt:()=>-40};
const pose=(patch={})=>({x:-600,y:3,z:2830,vertical:0,turn:0,track:0,pitch:0,
  time:2,boost:0,speed:141,...patch});
function check(opts={},id='blade',world=open){
  const sim=sprayFlow(id,world);
  sim.update(pose(opts));return sim.state;
}
const sea=check(),idle=check({speed:0}),high=check({y:32}),hover=check({y:8});
assert.equal(idle.active,false);assert.equal(high.active,false);
assert(hover.strength>0&&hover.strength<sea.strength);
assert(check({boost:1}).strength>sea.strength);
assert(check({speed:48}).strength<sea.strength);
assert(check({flow:{acceleration:.92}}).strength>sea.strength);
assert(check({y:4},'blade').gap<check({y:4},'armor').gap);
const touchdown=sprayFlow('blade',open);
touchdown.update(pose({y:11,vertical:-80}));
touchdown.update(pose({time:2.1,y:2.55,vertical:0,z:2816}));
assert(touchdown.state.impact>.48,'fast descent caught after kinematic clamp');
const start={...touchdown.state};assert.equal(start.serial,1);
touchdown.update(pose({time:2.22,z:2801}));
assert.equal(touchdown.state.serial,1);assert(touchdown.state.impact<start.impact);
for(const v of [1.1,2.32,5.6,11]){
  const apex=v/9.81;
  assert(rise(v,apex)>rise(v,apex+.1));
  assert(Math.abs(rise(v,2*apex))<1e-8);
  assert(Math.abs(rise(v,.42)-2*rise(v,.32)+rise(v,.22)+.0981)<1e-8);
}
console.log('Pressure',sea.strength,'at 3 m,',hover.strength,'at 8 m, dry/hover cutoffs, altitude, acceleration, impact and g=9.81 passed');

for(const quality of ['low','high']){
  const root=new T.Group(),water=makeFalls(root,quality,null),world=waterField(root,heightAt);
  const mesh=root.getObjectByName('waterfall'),g=mesh.geometry,idx=g.index.array;
  const v=new T.Vector3(),a=new T.Vector3();let samples=0;
  for(let k=0;k<idx.length;k+=3*17){
    if(g.attributes.uv.getY(idx[k])>.38)continue;
    v.setScalar(0);
    for(let j=0;j<3;j++)v.add(a.fromBufferAttribute(g.attributes.position,idx[k+j]));
    v.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
    if(heightAt(v.x,v.z)>=v.y)continue;
    assert(Math.abs(world.waterAt(v.x,v.z)-v.y)<.0001);
    assert.equal(world.heightAt(v.x,v.z),world.waterAt(v.x,v.z));
    samples++;
  }
  assert(samples>46);
  for(const [x,z] of [[-600,2830],[river(11890),11890],[falls.x,15680]]){
    assert.equal(world.waterAt(x,z),0);
    assert.equal(world.heightAt(x,z),heightAt(x,z));
  }
  assert.equal(world.waterAt(falls.x+244,16042),null);
  assert.equal(world.waterAt(-1050,-8550),null);
  assert.equal(world.heightAt(-1050,-8550),heightAt(-1050,-8550));
  const spring=check({x:falls.x,y:118.9,z:16042},'blade',world);
  assert(spring.level>114&&spring.strength>.4);
  console.log(quality,samples,'exact elevated-water samples, overhead level',spring.level,'metres');
  water.dispose();
}

function fixture(world,quality='low'){
  const root=new T.Group(),fx=makeSpray(root,'blade',quality,world,null);
  const body=root.getObjectByName('hydro-wake'),mist=root.getObjectByName('airborne-spray');
  return {root,fx,body,mist};
}
{
  const coast={heightAt:(x,z)=>x>=0||z>2841?1:-1};
  const {root,fx,body,mist}=fixture(coast);
  const p=pose({x:-.48,turn:.72});
  fx.update(p,false);
  assert(body.visible&&mist.visible);
  const pos=mist.geometry.attributes.position;
  for(let i=0;i<mist.geometry.drawRange.count;i++){
    assert(coast.heightAt(pos.getX(i),pos.getZ(i))<0);
    assert(pos.getY(i)>0);
  }
  const sheet=body.geometry.attributes;
  for(let i=0;i<sheet.position.count;i++)if(sheet.flow.getZ(i)>0){
    assert(coast.heightAt(sheet.position.getX(i),sheet.position.getZ(i))<0);
  }
  fx.update(p,true);assert(body.visible&&!mist.visible);
  fx.update(pose({x:44,z:2802,time:2.51}),false);
  assert(!fx.state.water&&fx.state.strength===0);
  fx.update(pose({x:44,z:2776,time:2.7}),false);
  assert(!fx.state.active&&!mist.visible&&!body.visible);
  disposeTree(root);
}
{
  const {fx,body,mist,root}=fixture(open);
  const p=pose({turn:.87});
  fx.update(p,false);
  const attr=body.geometry.attributes.position;
  let left=0,right=0;
  for(let i=0;i<attr.count;i++){
    if(attr.getX(i)<p.x)left=Math.max(left,attr.getY(i));
    else right=Math.max(right,attr.getY(i));
  }
  assert(left>right*1.28);
  const before=mist.geometry.attributes.position.array.slice();
  fx.update(p,false);assert.deepEqual(mist.geometry.attributes.position.array,before);
  fx.update({...p,time:p.time+.016,z:p.z-2.256},false);
  assert.notDeepEqual(mist.geometry.attributes.position.array,before);
  fx.update({...p,time:p.time+1.04,speed:0},false);
  assert(!body.visible&&!mist.visible);
  console.log('Outside/inside crest m',left,right,'shoreline, freeze and reduced-motion passed');
  disposeTree(root);
}
{
  // Compare the droplet acceleration structure to the unsimplified wet mask.
  const group=new T.Group(),pool=makeFalls(group,'low',null),w=waterField(group,heightAt);
  let tested=0,bad=0;
  for(const [ox,oz,wid,hgt] of [[falls.x-190,15700,380,840],[-1950,1450,2350,2000],[-1210,10780,2600,2760]]){
    for(let j=0;j<88;j++)for(let i=0;i<64;i++){
      const x=ox+(i+.356)*wid/64,z=oz+(j+.614)*hgt/88;
      if(w.waterAt(x,z)!==w.sprayAt(x,z))bad++;
      tested++;
    }
  }
  pool.dispose();
  assert.equal(bad,0);
  console.log('Uncached versus cached water levels at',tested,'spring / island / lake points: equal');
}
{
  // Stable approach under typical 30/60/90 Hz frame spans at a turn.
  const history=[];
  for(const hz of [30,60,90]){
    const {root,fx,body,mist}=fixture(open);
    let x=-80,z=650;
    for(let i=0;i<=hz;i++){
      const t=i/hz,heading=.662*t;
      x+=120*Math.sin(heading)/hz;z-=120*Math.cos(heading)/hz;
      fx.update(pose({x,z,time:t,turn:.55,speed:120,track:heading,y:3.82}),false);
    }
    assert(mist.geometry.drawRange.count>0);
    history.push(fx.state.strength);
    const p=body.geometry.attributes.position;
    for(const v of p.array)assert(Number.isFinite(v));
    disposeTree(root);
  }
  assert(Math.max(...history)-Math.min(...history)<.0001);
  console.log('Curve pressure at 30/60/90 Hz',history);
}
{
  // Integrate a diving entry and pull out. Sample the effect once per three
  // physics ticks, including a downward velocity clamped inside Flight.move.
  const group=new T.Group(),pool=makeFalls(group,'low',null);
  const world={...waterField(group,heightAt),probe:()=>null,radius:35500};
  for(const spawn of [{x:-600,z:2830,yaw:0},{x:falls.x,z:16028,yaw:Math.PI}]){
    for(const id of RIDERS){
      const entry={...spawn,y:world.waterAt(spawn.x,spawn.z)+17};
      const hits=[],f=new Flight(id,world,entry,(event,key)=>{if(event==='hit')hits.push(key);});
      Object.assign(f,{time:4,takeoff:1,speed:142,throttle:142,pitch:-.46,vertical:-65});
      const sim=sprayFlow(id,world);
      let peak=0,min=Infinity;
      for(let i=0;i<162;i++){
        f.update(1/90,{...neutral(),pitch:i<25?-.42:.53});
        if(i%3===2){
          sim.update(f);
          peak=Math.max(peak,sim.state.impact);
        }
        min=Math.min(min,f.alt);
      }
      assert.deepEqual(hits,['water']);
      assert(Math.abs(min-2.55)<1e-6&&peak>.53);
      assert.equal(sim.state.serial,1);
      assert(f.alt>45&&!sim.state.active&&sim.state.strength===0);
    }
  }
  console.log(RIDERS.length,'flight profiles × sea and elevated spring, one water hit then full exit');
  pool.dispose();
}
