// Actual scheduler. Deterministic callback traces, not device frame rates.
import path from 'node:path';
import assert from 'node:assert/strict';
const {FramePacer}=await import(path.resolve(process.env.SR_TREE||path.dirname(import.meta.dirname),'js/pacing.js'));
const profile=process.argv.includes('--profile');
function replay(first,second,target,jitter){
  let pacer=new FramePacer(),frames=[],elapsed=0,min=100,worst=0,short=0;
  for(const hz of [first,second]){
    const before=elapsed,period=1000/hz;
    for(let i=1;i<=4*hz;i++){
      elapsed=before+i*period;
      const ms=Math.round(elapsed+jitter*(i%2?1:-1));
      const delta=pacer.sample(ms,target);
      if(!delta||!before)continue;
      min=Math.min(min,delta);worst=Math.max(worst,delta);
      if(delta<650/target)short++;
      if(i<=hz)frames.push(delta);
    }
  }
  const result={first,second,target,jitter,count:frames.length,min,worst,short};
  console.log(JSON.stringify(result));
  if(profile)return;
  assert(Math.abs(frames.length-target)<=1,'excess frames after power cap');
  assert(worst<1.5*1000/target+2,'missed refresh');
  assert(short<=1,'successive short draws');
}
for(const jitter of [0,1.12,2.24]){
  for(const [before,after,target] of [[30,60,30],[30,120,30],[60,120,30],[30,60,60],[60,120,60],[60,60,60],[120,120,60]])replay(before,after,target,jitter);
}
