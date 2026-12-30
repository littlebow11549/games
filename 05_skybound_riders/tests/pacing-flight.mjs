// Exercise the actual scheduler, without a GPU or timing assumptions about the host.
// SR_TREE=/path/to/older/game node tests/pacing-flight.mjs --profile
import assert from 'node:assert/strict';
import path from 'node:path';
const {FramePacer}=await import(path.resolve(process.env.SR_TREE||path.dirname(import.meta.dirname),'js/pacing.js'));
const profile=process.argv.includes('--profile');
function trace(hz,target,jitter=0,round=0,seconds=60){
  const clock=new FramePacer(),times=[],gaps=[],frames=[],tiers=new Set();
  let slot=0,total=0;
  for(let i=0;i<Math.round(hz*seconds);i++){
    const wobble=jitter*(.58*Math.sin(i*.0977)+.18*Math.sin(i*.672)+.24*Math.sin(1.877*i));
    const ms=i*1000/hz+wobble;
    const now=round?Math.round(ms/round)*round:ms;
    const dt=clock.sample(now,target);
    if(!dt)continue;
    if(times.length){
      assert(Math.abs(now-times.at(-1)-dt)<1e-4);
      gaps.push(dt);frames.push(i-slot);total+=dt;
    }
    slot=i;times.push(now);tiers.add(clock.scale);
  }
  const actual=1000*gaps.length/total;
  const skip=frames.filter(n=>n!==Math.round(hz/target)).length;
  const arr=gaps.slice().sort((a,b)=>a-b);
  const p95=arr[Math.ceil(.95*arr.length)-1],max=arr.at(-1);
  if(profile)console.log(hz,target,jitter,round,actual.toFixed(2),skip,p95.toFixed(2),max.toFixed(2),[...tiers]);
  return {actual,skip,p95,max,frames,tiers};
}
for(const hz of [59,59.94,60,60.016,89.91,90,119.88,120,144,165]){
  for(const target of [30,60]){
    const cadence=hz/target;
    const integer=Math.abs(cadence-Math.round(cadence))<.025*cadence;
    for(const [amplitude,round] of [[.35,0],[2.7,1],[3.2,2]]){
      const r=trace(hz,target,amplitude,round);
      if(profile)continue;
      const label=[hz,target,amplitude,round,r.actual,r.skip,r.max,[...r.tiers]].join(' ');
      assert(Math.abs(r.actual-target)<target*.023,label);
      assert.deepEqual([...r.tiers],[1],label);
      if(integer)assert(r.skip===0,label);
      else assert(r.max<1000/target+1000/hz+5,label);
    }
  }
}
if(!profile){
  const cap=trace(30,60,.6,1);
  assert.equal(cap.skip,0);
  assert.deepEqual([...cap.tiers],[1]);
  const slow=trace(25,30,.4,0,9);
  assert(slow.tiers.size>1);
  // One lost callback followed by normal cadence, no short catch-up draws.
  for(const hz of [60,90,120]){
    const clock=new FramePacer(),gaps=[];
    for(let i=0;i<hz*15;i++){
      if(i===hz*3)continue;
      const dt=clock.sample(i*1000/hz,30);
      if(dt)gaps.push(dt);
    }
    assert(Math.min(...gaps)>33.32);
    assert.equal(clock.scale,1);
  }
  console.log('60 simulated one-minute traces, fractional refresh, capped webview and missed-vsync recovery passed.');
}
