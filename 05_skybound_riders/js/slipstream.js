// Filter three decorrelated parts of the same licensed wind recording.
// Web Audio is shared with the offline mix so a capture reflects game inputs.
export function slipstream(ctx,dest,buffer,start=ctx.currentTime){
  const split=ctx.createStereoPanner();
  const air=ctx.createBiquadFilter();air.type='lowpass';air.Q.value=.3;
  const lane=(filter,cutoff,q,offset)=>{
    const src=ctx.createBufferSource(),tone=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=buffer;src.loop=true;gain.gain.value=0;
    tone.type=filter;tone.frequency.value=cutoff;tone.Q.value=q;
    src.connect(tone).connect(gain);
    src.start(start,offset);
    return {src,tone,gain};
  };
  const field=lane('highpass',56,.48,0);
  const bass=lane('lowpass',166,.75,2.9);
  const silk=lane('highpass',1800,.46,5.25);
  const echo=lane('bandpass',288,.57,3.2);
  field.gain.connect(air).connect(split);silk.gain.connect(split);
  bass.gain.connect(dest);echo.gain.connect(split);split.connect(dest);
  function update(m,t=ctx.currentTime){
    const ramp=(param,v,tau=.058)=>param.setTargetAtTime(v,t,tau);
    ramp(air.frequency,m.pitch);
    ramp(field.src.playbackRate,m.rate);
    ramp(field.gain.gain,m.air*1.34);
    ramp(silk.src.playbackRate,m.rate*1.29);
    ramp(silk.tone.frequency,1350+1600*m.rate);
    ramp(silk.gain.gain,m.hiss*2.62);
    ramp(bass.src.playbackRate,.52+m.rate*.21);
    ramp(bass.gain.gain,m.bass*2.62,.087);
    ramp(bass.tone.frequency,m.focus);
    ramp(echo.src.playbackRate,.65+m.rate*.53);
    ramp(echo.tone.frequency,m.focus*1.68);
    ramp(echo.gain.gain,m.whoosh*1.62,.032);
    ramp(split.pan,m.pan,.07);
  }
  return {update,split,dispose(){
    for(const layer of [field,bass,silk,echo]){
      layer.src.stop();layer.src.disconnect();layer.tone.disconnect();layer.gain.disconnect();
    }
    split.disconnect();air.disconnect();
  }};
}
