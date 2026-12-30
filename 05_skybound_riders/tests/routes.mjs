// Survey the 88 gate planes and their approaches. For live stick, encounter and
// timer coverage pair with SR_MODE=race SR_ALL=1 node tests/course.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {MAPS,BIOMES} from '../js/config.js';
import {Goals} from '../js/goals.js';
import {Flight} from '../js/flight.js';
import {mappedTaipei} from '../js/cities/geo-city.js';
import {createCity} from '../js/cities/index.js';
import {makeWilderness} from '../js/wild/index.js';
import {angleDiff} from '../js/math.js';

const read=url=>{
  const bytes=gunzipSync(readFileSync(url));
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
};
const quality=process.env.SR_QUALITY||'low',seed=Number(process.env.SR_SEED||45291);
const turns=new Set(),problems=[];
for(const map of MAPS)for(const zone of map==='wild'?BIOMES:['']){
  const name=zone||map;
  if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
  const world=zone?makeWilderness(quality,zone,null):
    map==='taipei'?await mappedTaipei(quality,seed,read):await createCity(map,quality,seed);
  try{
    const f=new Flight('pilot',world,world.spawn,()=>{});
    const {gates}=new Goals(f,world,{mode:'race',map,zone},()=>{});
    if(map==='taipei')assert.equal(world.count,104827);
    assert.equal(gates.length,8);
    const angles=[];
    let prev=world.spawn,heading=prev.yaw,length=0;
    for(const [index,g] of gates.entries()){
      const dx=g.x-prev.x,dz=g.z-prev.z,dy=g.y-prev.y;
      const bearing=Math.atan2(dx,-dz),span=Math.hypot(dx,dz);
      const turn=angleDiff(bearing,heading);
      angles.push(Math.round(turn*10));
      assert(Math.abs(turn)<(index?1.3:.1),name+' approach '+index);
      assert(span>=325&&span<=860,name+' spacing '+index);
      assert(Math.abs(dy)<span*.7,name+' climb '+index);
      length+=Math.hypot(span,dy);
      // Check the actual ring perimeter and the centreline between gates.
      world.update(g);
      for(let k=0;k<32;k++){
        const a=k*Math.PI/16,side=Math.sin(a)*g.r;
        const x=g.x+side*Math.cos(g.yaw),z=g.z+side*Math.sin(g.yaw),y=g.y+Math.cos(a)*g.r;
        if(y<Math.max(0,world.heightAt(x,z))+2||world.probe(x,y,z,2)){
          problems.push([name,index,'rim',k]);break;
        }
      }
      const steps=Math.ceil(span/6);
      for(let k=1;k<=steps;k++){
        const x=prev.x+dx*k/steps,y=prev.y+dy*k/steps,z=prev.z+dz*k/steps;
        const hit=world.probe(x,y,z,2);
        if(hit||y<Math.max(0,world.heightAt(x,z))+2.55){
          problems.push([name,index,hit?.kind||'terrain',Math.round(x),Math.round(y),Math.round(z)]);break;
        }
      }
      prev=g;heading=bearing;
    }
    assert(!turns.has(angles.join()),name+' repeats another course');
    turns.add(angles.join());
    console.log(name,Math.round(length)+'m',gates.length,'gates');
  }finally{world.dispose();}
}
assert.equal(turns.size,process.argv.length>2?process.argv.length-2:11);
assert.deepEqual(problems,[]);
