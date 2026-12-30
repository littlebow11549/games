import assert from 'node:assert/strict';
import {FramePacer} from '../js/pacing.js';
for(const hz of [60,90,120,144]){
  for(const target of [30,60]){
    const clock=new FramePacer(),frames=[];
    for(let i=0;i<10*hz;i++){
      const now=i*1000/hz+.48*Math.sin(i*7);
      const dt=clock.sample(now,target);
      if(dt)frames.push(dt);
    }
    assert(Math.abs(frames.length-10*target)<=1,hz+' '+target+' '+frames.length);
    assert.equal(clock.scale,1);
    assert(Math.max(...frames)<1000/target+1000/hz+1);
    if(hz%target===0)assert(Math.max(...frames)-Math.min(...frames)<2);
    clock.reset();
    assert.equal(clock.sample(130000,target),1000/target);
  }
}
const pacing=new FramePacer();
let now=0;
function feed(delta,n){for(let i=0;i<n;i++)pacing.sample(now+=delta,30);}
feed(1000/60,15);feed(245,1);feed(1000/60,65);
assert.equal(pacing.scale,1);
feed(1000/17,19);
assert(pacing.scale<=.94);
feed(1000/10,40);assert.equal(pacing.scale,.69);
const floor=pacing.scale;
pacing.reset();assert.equal(pacing.scale,floor);
feed(1000/60,230);assert.equal(pacing.scale,floor);
feed(1000/60,88);assert(pacing.scale>floor);
feed(1000/15,14);assert(pacing.recovery>4200);
feed(1000/60,2600);assert.equal(pacing.scale,1);
pacing.reset(true);assert.equal(pacing.recovery,4200);
console.log('Frame pacing: 8 refresh/target pairs, jitter, interruption, recovery and anti-chatter passed.');
