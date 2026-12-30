// Exact edge, corner, grid reset, mixed-cell and tie regressions.
// Uses two grids populated in the same order through the two registration APIs.
import assert from 'node:assert/strict';
import {colliders} from '../js/cities/colliders.js';
import {block} from '../js/cities/profiles.js';
const reference=colliders(),packed=colliders();
let comparisons=0;
function check(x,y,z,r){
  assert.deepEqual(packed.probe(x,y,z,r),reference.probe(x,y,z,r));
  comparisons++;
}
for(let pass=0;pass<2;pass++){
  const register=packed.surveyBoxes(128);
  for(let i=0;i<128;i++){
    const x=(i%16-8)*block,z=((i>>4)-4)*block,angle=i*521*Math.PI/65535;
    const c=Math.cos(angle),s=Math.sin(angle),w=4+i%15*.5,d=8+i%7;
    const bottom=4.03125,top=15+.25*i;
    if(i%3===0)for(const grid of [reference,packed])grid.disc(x,bottom,z,1,top,'post');
    reference.box(x,bottom,z,w,d,top,-angle);
    register(x,bottom,z,w,d,top,c,-s);
    if(i%3===1)for(const grid of [reference,packed])grid.beam([x-2,top,z],[x+2,top,z],1,'crane');
    if(i%3===2)for(const grid of [reference,packed])grid.box(x,bottom,z,6,6,top,angle,'deck');
    for(const r of [0,1.6]){
      for(const y of [bottom-r-1e-10,bottom-r,top,top+r,top+r+1e-10]){
        check(x,y,z,r);
        for(const offset of [-1e-10,0,1e-10]){
          const u=w*.5+r+offset,v=d*.5;
          check(x+c*u,y,z+s*u,r);
          check(x+c*u-s*v,y,z+s*u+c*v,r);
        }
      }
    }
  }
  for(const grid of [reference,packed]){
    grid.clear();
    assert.equal(grid.probe(0,10,0),null);
  }
}
console.log(comparisons,'exact collision comparisons');
