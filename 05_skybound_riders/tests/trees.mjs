// CPU only. Compare a moving neighbourhood with a fresh planting at every stop.
import assert from 'node:assert/strict';
import {Group,MeshBasicMaterial} from '../vendor/three/three.module.js';
import {trees} from '../js/cities/trees.js';
import {colliders} from '../js/cities/colliders.js';

const buildings=colliders();
const routes=24,lines=new DataView(new ArrayBuffer(routes*10));
for(let i=0;i<routes;i++){
  const k=i*10,x=i*80-960;
  lines.setInt16(k,x*2,true);lines.setInt16(k+2,-1550,true);
  lines.setInt16(k+4,x*2+210,true);lines.setInt16(k+6,1550,true);
  lines.setUint8(k+8,40);lines.setUint8(k+9,3);
  buildings.box(x,0,0,40,300,36,.32);
}
const field={lines,routes,heightAt:()=>5,land:()=>85,surface:()=>0};
const mat={shader:()=>new MeshBasicMaterial()};
function make(quality){
  const root=new Group();
  let calls=0;
  const collision={probe(x,y,z,r){calls++;return buildings.probe(x,y,z,r);}};
  const grove=trees({id:'taipei',root,quality,mapped:true,field,seed:45291,collision,mat});
  const batches=root.children.map(child=>child.geometry).filter(g=>g.attributes.species);
  return {...grove,batches,calls:()=>calls};
}

for(const quality of ['low','medium','high']){
  const moving=make(quality);
  let coldCalls=0;
  for(const x of [-512,-384,-256,-128,0,128,256,128,0,-128,5500,0]){
    const cold=make(quality);
    cold.update(x,0);moving.update(x,0);
    coldCalls+=cold.calls();
    for(const [index,batch] of moving.batches.entries()){
      const expected=cold.batches[index];
      assert.equal(batch.instanceCount,expected.instanceCount);
      const active=g=>g.attributes.grove.data.array.subarray(0,g.instanceCount*8);
      const data=active(batch);
      assert.deepEqual(data,active(expected));
      for(let k=0;k<data.length;k+=80){
        const p=[data[k],data[k+1]+1,data[k+2],1];
        assert.deepEqual(moving.probe(...p),cold.probe(...p));
      }
    }
    cold.dispose();
  }
  assert.ok(moving.calls()<coldCalls*.6,'Overlapping plantings should reuse static clearance tests');
  console.log(quality,{coldCalls,cachedCalls:moving.calls()});
  moving.dispose();
}
