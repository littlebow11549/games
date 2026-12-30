import {Navigator,callout} from './navigator.js?v=r54-world';
import {surfAudio} from './surf-audio.js?v=r54-world';
import {airMix} from './soar.js?v=r54-world';
import {slipstream} from './slipstream.js?v=r54-world';
import {clamp} from './math.js?v=r54-world';

// Unpitched slipstream recording plus speed-linked resonators. Frequencies are effects, with no score.
const cues={wind:'01_wind',boom:'02_boom',spray:'03_spray',splash:'04_splash'};
const colors={
  // resonance, air pitch, engine timbre, gain, pulse rate and launch sweep
  blade:[137,1.14,'sine',.026,1.1,1310],
  angel:[216,.72,'sine',.012,4.32,2210],
  pilot:[49,1.05,'sawtooth',.097,21,275],
  psy:[76,.87,'triangle',.073,7,595],
  armor:[62,1.3,'square',.033,13,864]
};
export class AudioBus{
  constructor(settings){
    this.settings=settings;this.ctx=null;this.samples={};this.sources=new Set();
    this.active=false;this.frame=-1;this.id='pilot';
  }
  activate(){
    if(!this.settings.audio)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!this.ctx){
      try{this.ctx=new Audio({latencyHint:'interactive'});}catch{return;}
      const ctx=this.ctx;
      this.output=ctx.createGain();
      this.output.gain.value=this.settings.volume;
      this.limit=ctx.createDynamicsCompressor();
      this.limit.threshold.value=-9;this.limit.ratio.value=5;
      this.output.connect(this.limit).connect(ctx.destination);
      this.mix=ctx.createGain();this.mix.gain.value=0;
      const duck=ctx.createGain();this.mix.connect(duck).connect(this.output);
      this.voice=new Navigator(ctx,this.output,this.settings,duck.gain);
      this.motor=ctx.createOscillator();
      this.engine=ctx.createGain();this.engine.gain.value=0;
      this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';
      this.motor.connect(this.filter).connect(this.engine).connect(this.mix);
      this.motor.start();
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
  }
  preload(){
    this.activate();
    this.voice?.load();
    if(!this.settings.audio||!this.ctx||this.loading)return this.loading;
    this.loading=Promise.all(Object.entries(cues).map(async([name,suffix])=>{
      try{
        const url=new URL('../assets/runtime/audio/sfx/skybound_riders_sfx'+suffix+'.wav',import.meta.url);
        const req=await fetch(url);
        if(!req.ok)throw Error('audio');
        this.samples[name]=await this.ctx.decodeAudioData(await req.arrayBuffer());
        if(name==='wind'&&this.active)this.windStart();
      }catch{this.missing=true;}
    }));
    return this.loading;
  }
  refresh(){
    this.activate();
    if(!this.ctx)return;
    this.voice.refresh();
    const value=this.settings.audio?this.settings.volume:0;
    this.output.gain.setTargetAtTime(value,this.ctx.currentTime,.029);
    if(this.settings.audio&&this.active){
      this.preload();this.windStart();
      this.mix.gain.setTargetAtTime(1,this.ctx.currentTime,.09);
    }
  }
  windStart(){
    if(this.wind||this.air||!this.samples.wind)return;
    if(this.spatial){
      this.air=slipstream(this.ctx,this.mix,this.samples.wind);
      return;
    }
    const ctx=this.ctx;
    this.wind=ctx.createBufferSource();
    this.noise=ctx.createGain();
    this.wind.loop=true;this.wind.buffer=this.samples.wind;
    this.wind.connect(this.noise).connect(this.mix);
    this.wind.start();
  }
  start(id,spatial=!!this.settings.soar){
    if(this.spatial!==spatial){
      this.air?.dispose();this.air=null;
      this.wind?.stop();this.wind?.disconnect();this.noise?.disconnect();this.wind=null;
      this.spatial=spatial;
    }
    this.id=id;this.active=true;
    if(!this.settings.audio)return;
    this.preload();
    if(!this.ctx)return;
    this.motor.type=colors[id][2];
    this.windStart();
    this.frame=-1;
    this.mix.gain.setTargetAtTime(1,this.ctx.currentTime,.09);
  }
  stop(){
    this.active=false;
    if(!this.ctx)return;
    this.voice.stop();
    this.surf?.reset(this.ctx.currentTime);
    this.mix.gain.setTargetAtTime(0,this.ctx.currentTime,.028);
    for(const s of this.sources)s.stop(this.ctx.currentTime+.09);
    this.sources.clear();
  }
  update(f,water){
    if(!this.ctx || !this.active || !this.settings.audio || Math.abs(f.time-this.frame)<.033)return;
    this.frame=f.time;
    const t=this.ctx.currentTime;
    if(water?.strength>.005&&!this.surf&&this.samples.spray&&this.samples.splash){
      this.surf=surfAudio(this.ctx,this.mix,this.samples);
    }
    this.surf?.update(water,t);
    if(this.spatial&&(f.flow||f.breeze)){
      this.air?.update(airMix(f),t);
      if(this.settings.soar)return;
    }
    const [base,speed,_,level,flutter]=colors[f.id];
    const power=clamp(f.speed/225);
    const pulse=Math.sin(f.time*flutter*6.283);
    const change=(param,value)=>param.setTargetAtTime(value,t,.047);
    change(this.motor.frequency,base*(.72+power*.72+f.boost*.46+.028*pulse));
    change(this.engine.gain,level*(.26+power+f.boost*.56)*(1+pulse*(f.id==='angel'?.72:.16)));
    change(this.filter.frequency,140+power*360+f.boost*880);
    if(this.wind){
      change(this.wind.playbackRate,speed*(.65+power*.52+f.boost*.27));
      change(this.noise.gain,(.06+power*.86+f.boost*.77)*(1+Math.abs(f.roll)*.18));
    }
  }
  rush(){
    // Use a short filtered burst of the game's wind recording. No extra
    // file, music track, or loop. Keep room for a concurrent voice cue.
    const c=this.ctx,t=c.currentTime,air=this.samples.wind;
    if(!air||air.duration<.7||t-(this.lastRush??-1)<.23)return;
    this.lastRush=t;
    const b=c.createBufferSource(),v=c.createGain(),pass=c.createBiquadFilter();
    b.buffer=air;
    pass.type='bandpass';pass.Q.value=.59;
    b.playbackRate.setValueAtTime(1.52,t);
    b.playbackRate.exponentialRampToValueAtTime(.7,t+.405);
    pass.frequency.setValueAtTime(147,t);
    pass.frequency.exponentialRampToValueAtTime(1720,t+.082);
    pass.frequency.exponentialRampToValueAtTime(91,t+.42);
    v.gain.setValueAtTime(.0001,t);
    v.gain.linearRampToValueAtTime(1.12,t+.042);
    v.gain.exponentialRampToValueAtTime(.001,t+.455);
    b.connect(pass).connect(v).connect(this.mix);
    b.start(t,Math.min(air.duration-.69,1.31));b.stop(t+.46);
    this.sources.add(b);
    b.onended=()=>{this.sources.delete(b);b.disconnect();pass.disconnect();v.disconnect();};
  }
  sweep(hz,end,duration,gain,delay=0,type='sine'){
    const c=this.ctx,t=c.currentTime+delay;
    const osc=c.createOscillator(),v=c.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    v.gain.setValueAtTime(.0001,t);
    v.gain.exponentialRampToValueAtTime(gain,t+Math.min(.017,duration*.17));
    v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(v).connect(this.active?this.mix:this.output);
    osc.start(t);osc.stop(t+duration+.008);
    this.sources.add(osc);osc.onended=()=>this.sources.delete(osc);
  }
  play(event,key,goals){
    if(!this.ctx||!this.settings.audio)return;
    if(this.settings.soar&&event!=='hit'&&event!=='sonic')return;
    if(this.active)this.voice.say(callout(event,key,goals),event==='launch',key);
    const pitch=colors[this.id][5];
    const s=this.sweep.bind(this);
    switch(event){
      case 'ui':s(860,389,.085,.045);break;
      case 'skill':s(pitch*.32,pitch*1.65,.39,.09,0,colors[this.id][2]);break;
      case 'alt':s(pitch*1.92,pitch*.24,.26,.07,0,colors[this.id][2]);s(88,340,.34,.065,.06);break;
      case 'absorb':s(156,1230,.29,.095,0,'triangle');break;
      case 'skyStart':s(1120,732,.15,.041);break;
      case 'skyWin':s(443,1920,.34,.081,0,'triangle');s(908,2381,.23,.037,.06);break;
      case 'launch':s(pitch*.26,pitch*.91,.93,.062,0,colors[this.id][2]);break;
      case 'boost':this.rush();s(117,43,.29,.097,0,'sine');break;
      case 'hit':if(key==='water'&&this.samples.splash)break;s(135,25,.35,.24,0,'triangle');s(680,32,.15,.074,0,'sawtooth');break;
      case 'blocked':s(1424,315,.28,.125,0,'triangle');break;
      case 'warning':s(952,729,.17,.129);s(961,787,.12,.107,.15);break;
      case 'seal':case 'gate':case 'arrival':s(329,1160,.32,.17,0,'triangle');break;
      case 'collect':s(key==='slow'?1310:640,key==='slow'?300:1610,.28,.151,0,'triangle');break;
      case 'sonic':{
        if(!this.samples.boom){s(124,19,.54,.27,0,'triangle');return;}
        const c=this.ctx,b=c.createBufferSource(),g=c.createGain();
        b.buffer=this.samples.boom;g.gain.value=1.96;
        b.connect(g).connect(this.mix);b.start();
        this.sources.add(b);b.onended=()=>this.sources.delete(b);break;
      }
    }
  }
}
