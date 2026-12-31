import assert from 'node:assert/strict';
import {ROAD_HALF_WIDTHS,roadHalfWidth,roadFormation,roadPreviewSize,roadEncounterDepth,roadEncounterRanks} from '../js/road-layout.js';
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

for(const half of Object.values(ROAD_HALF_WIDTHS))for(const mode of ['normal','hard','hell','nightmare'])for(const boss of [false,true]){
  const preview=roadPreviewSize(mode,boss);
  assert.equal(preview,boss||mode==='normal'||mode==='hard'?1:4);
  const depth=roadEncounterDepth(mode,boss,0);
  assert.ok(Math.abs(roadEncounterDepth(mode,boss,.01)-depth-.0028)<1e-8);
  if(preview===4) assert.deepEqual(roadEncounterRanks(4,half),roadFormation(4,half));
  if(mode==='hard'&&!boss)for(const size of [2,3]){
    const ranks=roadEncounterRanks(size,half,0);
    assert.equal(ranks[0].x,.1);
    for(const t of [.1,.5,.9,1]){
      const actual=roadEncounterRanks(size,half,t);
      assert.ok(Math.abs(actual[0].x-(.1+(roadFormation(size,half)[0].x-.1)*t))<1e-9);
      assert.deepEqual(actual.slice(1),roadFormation(size,half).slice(1));
    }
  }
}
console.log('PASS all districts/modes/bosses: same encounter depth, fixed preview ranks and continuous hard lead');
