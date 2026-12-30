import {clamp} from './math.js?v=r54-world';

// The physics contact and banked wake drive a single stereo loop and a
// short transient. Airborne UI movement and new viewpoints make no sound.
export function surfAudio(ctx,target,samples){
  const loop=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  const wet=ctx.createGain(),pan=ctx.createStereoPanner?.();
  filter.type='lowpass';filter.Q.value=.48;
  wet.gain.value=0;loop.buffer=samples.spray;loop.loop=true;
  loop.connect(filter).connect(wet);
  if(pan)wet.connect(pan).connect(target);else wet.connect(target);
  loop.start();
  let serial=0,lastImpact=-1,playing=false,token=null;
  const accents=new Set();
  function update(s,t){
    const contact=s?.water?s.strength:0;
    if(!playing&&contact<.005)return;
    if(token!==s){token=s;serial=(s?.serial??0)-(s?.impact>.05?1:0)}
    const fast=clamp((s?.speed||0)/220);
    wet.gain.setTargetAtTime(.93*contact,t,contact>.02?.051:.071);
    playing=contact>.005;
    if(!playing)return;
    filter.frequency.setTargetAtTime(2500+8200*fast+3100*contact,t,.048);
    loop.playbackRate.setTargetAtTime(.87+.47*fast+.115*contact,t,.065);
    pan?.pan.setTargetAtTime(-s.turn*.39,t,.083);
    if(s.serial!==serial&&t-lastImpact>.235){
      lastImpact=t;
      const b=ctx.createBufferSource(),v=ctx.createGain();
      b.buffer=samples.splash;
      b.playbackRate.value=1.11-.31*s.impact+.12*fast;
      v.gain.value=.17*contact+.96*s.impact;
      b.connect(v).connect(target);b.start(t);
      accents.add(b);b.onended=()=>{v.disconnect();accents.delete(b)};
    }
    serial=s.serial;
  }
  return {update,get active(){return playing},get hits(){return accents.size},
    reset(t){
      playing=false;
      wet.gain.setTargetAtTime(0,t,.013);
      for(const b of accents)b.stop(t+.044);
      accents.clear();
    },
    dispose(){loop.stop();loop.disconnect();filter.disconnect();wet.disconnect();pan?.disconnect()}
  };
}
