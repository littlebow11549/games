import assert from 'node:assert/strict';
import {ROAD_HALF_WIDTHS,roadHalfWidth,roadFormation} from '../js/road-layout.js';
const before=[4.15,4.05,4.14,4.10,4.14,4.04,4.16,3.86,4.12,4.18];
assert.equal(Object.keys(ROAD_HALF_WIDTHS).length,10);
for(const [i,[region,half]] of Object.entries(ROAD_HALF_WIDTHS).entries()){
  assert.ok(half/before[i]>=1.57 && half/before[i]<=1.66,region);
  for(const n of [1,2,3,4]){
    const slots=roadFormation(n,roadHalfWidth(region));
    assert.equal(slots.length,n);
    assert.deepEqual(slots.map(s=>s.index),Array.from({length:n},(_,j)=>j));
    for(const s of slots){const radius=s.index===0?4.85*.44:3.38*.44;assert.ok(Math.abs(s.x)+radius<=half-.15,`${region}/${n}/${s.index}`);}
    if(n===3||n===4)assert.ok(new Set(slots.map(s=>s.dz)).size===2);
    if(n===4)assert.ok(Math.abs(slots[2].x)>Math.abs(slots[0].x));
  }
}
console.log('PASS 10 districts, 40 formations, widened deck, footprints inside rails and stable lane indices');
