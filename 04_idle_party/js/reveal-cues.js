// One reveal cue at a time. A cue may be prepared early, but is never played
// until its actual result appears. This module never reads or changes rewards.
const stems = {
  paper:'paper-star', silver:'silver-seal', palace:'star-palace',
  crown:'prism-crown', steel:'tempered-steel'
};
// Allow a cold fetch and a gesture-resume to settle while the reveal is active.
// The owner/epoch still prevents a delayed cue from leaking into the next view.
const REVEAL_AUDIO_GRACE_MS = 1000;
export function createRevealCues(canPlay) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const cached=new Map();
  let ctx=null, resumeOnGesture=null, active=null, epoch=0, wanted=null;
  const enabled=()=>canPlay()&&!document.hidden&&!motion.matches;
  function unlock(event) {
    if(!event.isTrusted||!enabled())return;
    const AudioContextCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextCtor)return;
    try {
      ctx??=new AudioContextCtor();
      if(ctx.state!=='running')resumeOnGesture=ctx.resume().then(()=>true,()=>false);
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
    const audio = prepare(name);
    if(!audio)return;
    // resume() must have been requested inside a trusted click, not inside
    // this asynchronous reveal. Waiting never blocks showing the result.
    const ready = ctx.state==='running' || resumeOnGesture || false;
    Promise.all([audio,ready]).then(([buffer,resumed])=>{
      if(!buffer||!resumed||request!==epoch||!enabled()||ctx.state!=='running'||performance.now()-at>REVEAL_AUDIO_GRACE_MS)return;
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
