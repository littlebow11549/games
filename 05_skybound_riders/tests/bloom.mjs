// Verify world-space roots, cell crossings and the moving pressure field.
// No DOM or GPU needed. See bloom.cjs for the paired real-canvas shots.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {woodland} from '../js/wild/woodland.js';
import {heightAt,wildSpawn} from '../js/wild/land.js';
import {meadowStream} from '../js/wild/meadow.js';
import {disturbance,flowerBank,colonies} from '../js/wild/meadow-bloom.js';
import {driftingPetals} from '../js/wild/wind-bloom.js';
import {poppies} from '../js/wild/poppies.js';
import {disposeTree} from '../js/math.js';

const sun=new T.Vector3(-.35,.135,-.92).normalize();
const shade=woodland(sun),start=wildSpawn('grove');
const px=Math.sin(start.yaw),pz=-Math.cos(start.yaw);
const x=431,z=13973,h=heightAt(x,z);
shade.prepare(-1535,3100);
assert.equal(shade.uniforms.turf.value,null,'coastal flight loaded the meadow');
let ticks=0;
while(!shade.uniforms.turf.value&&ticks++<179)shade.prepare(351,10600);
assert(shade.uniforms.turf.value&&shade.uniforms.blooms.value);
console.log('Cross-district texture prewarm in',ticks,'batches');
const wake=disturbance(shade.uniforms);
const gust=shade.uniforms.slipstream.value;
for(const [speed,alt,reduced,expected] of [
  [0,3,false,0],[122,2.65,false,1],[122,18,false,0],
  [122,2.65,true,0],[1500,3,false,0]
]){
  wake(x-speed*px/30,h+alt,z-speed*pz/30,1,reduced,h);
  wake(x,h+alt,z,1+1/30,reduced,h);
  assert.equal(gust.y,expected);
  const still=gust.clone();
  wake(x,h+alt,z,1+1/30,reduced,h);
  assert(still.equals(gust),'pause must preserve the whole gust');
  if(expected){
    const axis=shade.uniforms.passage.value;
    assert(Math.hypot(axis.z-px,axis.w-pz)<.00001);
  }
}
console.log('Idle, pressured, high, reduced and teleport cases passed. Frozen clock is stable.');

const [g,mat]=poppies(shade,{value:0});
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
for(let i=0;i<g.index.count;i+=3){
  for(const [offset,v] of [a,b,c].entries()){
    const k=g.index.getX(i+offset);
    assert(k<g.attributes.position.count);
    v.fromBufferAttribute(g.attributes.position,k);
  }
  assert(b.sub(a).cross(c.sub(a)).length()>1e-7,'collapsed petal');
}
console.log('Folded flowers,',g.index.count/3,'non-degenerate faces per group');
g.dispose();mat.dispose();

function roots(batch,x,z){
  const data=batch.instanceMatrix.array,ids=new Set();
  for(let j=0;j<batch.count*16;j+=16){
    const dx=data[j+12]-x,dz=data[j+14]-z;
    if(dx*dx+dz*dz>14.6**2)continue;
    ids.add(data[j+12]+','+data[j+14]);
  }
  return ids;
}
const budgets={low:[2200,1520,1184,382],medium:[8400,5600,2000,590],high:[15700,10600,2752,590]};
for(const [quality,limits] of Object.entries(budgets)){
  const [grass,petals,strips,buds]=limits.map(n=>({
    count:0,instanceMatrix:new T.InstancedBufferAttribute(new Float32Array(n*16),16)
  }));
  const field=meadowStream(grass,petals,strips,quality,buds,heightAt);
  let i,j,changes=0,pairs=0,total=0,peak=0;
  for(let d=1;d<630;d++){
    const x=start.x+px*d,z=start.z+pz*d;
    if(i===Math.floor(x/12)&&j===Math.floor(z/12))continue;
    i=Math.floor(x/12);j=Math.floor(z/12);
    const before=roots(buds,x,z);
    assert(field.update(x,heightAt(x,z)+3,z));
    const after=roots(buds,x,z);
    peak=Math.max(peak,buds.count);
    if(!total++){continue;}
    for(const id of before)if(!after.has(id))changes++;
    for(const id of after)if(!before.has(id))changes++;
    pairs+=before.size;
  }
  console.log(quality,total-1,'tile transitions,',pairs,'visible roots,',changes,'unexplained changes, peak',peak);
  assert.equal(changes,0,'near flowers changed on a cell crossing');
  assert(pairs>4000&&peak<limits[3]);
  field.dispose();
  const parent=new T.Group(),drift=driftingPetals(parent,shade,heightAt,quality);
  const loose=parent.getObjectByName('wind-petals');
  drift(x,h+3,z,h,false);
  assert(loose.visible&&loose.geometry.instanceCount>50);
  const attr=loose.geometry.attributes.launchPoint;
  for(let u=0;u<loose.geometry.instanceCount;u++){
    const x=attr.getX(u),y=attr.getY(u),z=attr.getZ(u);
    assert(Math.abs(heightAt(x,z)-y)<.002,'incorrect seed height');
    assert(flowerBank(x,z)>0&&colonies(x,z)>=0);
  }
  for(const [x,y,z,reduce] of [[431,h+3,13973,true],[431,h+60,13973,false],[1367,119,16042,false],[-1547,6,3157,false]]){
    drift(x,y,z,heightAt(x,z),reduce);
    assert(!loose.visible,'petal effect outside the low pass');
  }
  disposeTree(parent);
}
let disposed=0;
shade.uniforms.blooms.value.addEventListener('dispose',()=>disposed++);
shade.dispose();
assert.equal(disposed,1);
console.log('Petals grounded, hidden off-site, suppressed when reduced and resources released.');
