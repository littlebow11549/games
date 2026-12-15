// One reveal cue at a time. A cue may be prepared early, but is never played
// until its actual result appears. This module never reads or changes rewards.
const stems = {
  paper:'paper-star', silver:'silver-seal', palace:'star-palace',
  crown:'prism-crown', steel:'tempered-steel'
};
export function createRevealCues(canPlay) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const cached=new Map();
  let ctx=null, active=null, epoch=0, wanted=null;
  const enabled=()=>canPlay()&&!document.hidden&&!motion.matches;
  function unlock(event) {
    if(!event.isTrusted||!enabled())return;
    const AudioContextCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextCtor)return;
    try {
      ctx??=new AudioContextCtor();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    } catch {}
  }
  document.addEventListener('click',unlock,{capture:true});
  function prepare(name) {
    if(!enabled()||!ctx||!Object.hasOwn(stems,name))return null;
    if(!cached.has(name)){
      const path='../assets/runtime/audio/star-gate-score/'+stems[name]+'.mp3';
      const task=fetch(new URL(path,import.meta.url))
        .then(r=>{if(!r.ok)throw Error('Audio unavailable'); return r.arrayBuffer();})
        .then(bytes=>ctx.decodeAudioData(bytes))
        .catch(()=>{cached.delete(name);return null;});
      cached.set(name,task);
    }
    return cached.get(name);
  }
  function stop(owner,immediate=false) {
    if(owner!==undefined&&owner!==wanted)return;
    ++epoch;wanted=null;
    if(!active)return;
    const {source,gain}=active;
    active=null;
    const now=ctx.currentTime;
    const release=immediate||ctx.state!=='running'?0:.085;
    try {
      gain.gain.cancelScheduledValues(now);
      if(release)gain.gain.setTargetAtTime(0,now,.018);
      else gain.gain.setValueAtTime(0,now);
      source.stop(now+release);
    } catch {}
  }
  function play(name,owner) {
    if(!enabled()||!ctx)return;
    stop(undefined,true);
    wanted=owner;
    const request=++epoch, at=performance.now();
    prepare(name)?.then(buffer=>{
      if(!buffer||request!==epoch||!enabled()||ctx.state!=='running'||performance.now()-at>220)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;
      gain.gain.value=.59;
      source.connect(gain);gain.connect(ctx.destination);
      const voice={source,gain};
      active=voice;
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(active===voice)active=null;
      };
      source.start();
    }).catch(()=>{});
  }
  motion.addEventListener('change',()=>{if(motion.matches)stop(undefined,true);});
  return {prepare,play,stop};
}
