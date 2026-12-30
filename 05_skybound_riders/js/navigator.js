import {banks} from './navigation-cues.js?v=r54-world';

// One language and at most one speaking pilot. Important warnings have right
// of way. Never replay old turns, pickups or instructions after loading.
// Reuse complete words from the recorded warning when time is short.
// The English recording mentions traffic, so reserve it for aircraft.
const brief={'zh-Hant':[0,.79],en:[0,.631],ja:[.913,.517]};
const priority={failed:6,success:6,edge:5,danger:5,last:4,arrival:3,navigate:3,seal:3,launch:3,
  blade:2,angel:2,pilot:2,psy:2,armor:2,slow:2};
const repeat={danger:8,edge:8,arrival:3,sonic:22,slow:5,navigate:1.4};
export function callout(event,key,goals){
  switch(event){
    case 'gate':return goals?.index===goals?.gates?.length-1?'last':null;
    case 'warning':return 'danger';
    case 'skill':case 'collect':return key;
    case 'arrival':case 'edge':case 'sonic':case 'launch':case 'seal':return event;
    default:return null;
  }
}
export class Navigator{
  constructor(ctx,output,settings,duck){
    this.ctx=ctx;this.settings=settings;this.duck=duck;
    this.out=ctx.createGain();this.out.gain.value=.73;this.out.connect(output);
    this.last=new Map();this.count=0;
    this.bank=null;this.lang='';this.busy=null;this.epoch=0;
  }
  get allowed(){
    const {audio,voice,volume,soar}=this.settings;
    return audio&&voice!==false&&volume>0&&!soar;
  }
  refresh(){
    if(!this.allowed||this.settings.lang!==this.lang){
      this.stop();
      if(this.lang!==this.settings.lang){
        this.pending?.abort();this.pending=null;this.loading=null;
        this.bank=null;this.lang=this.settings.lang;
      }
    }
  }
  load(){
    this.refresh();
    if(!this.allowed||this.bank||this.loading)return this.loading;
    const {lang,ctx}=this,record=banks[lang];
    if(!record)return;
    const pending=this.pending=new AbortController();
    const url=new URL('../assets/runtime/audio/sfx/skybound_riders_sfx'+record.file+'.mp3',import.meta.url);
    this.loading=(async()=>{
      try{
        const response=await fetch(url,{signal:pending.signal});
        if(!response.ok)throw Error('No voice bank');
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
        if(!pending.signal.aborted&&lang===this.lang)this.bank=buffer;
      }catch{
        // Visual guidance and game sounds remain available offline.
        if(!pending.signal.aborted)this.loading=null;
      }finally{if(this.pending===pending)this.pending=null;}
    })();
    return this.loading;
  }
  fade(t){
    const old=this.busy;
    if(old){
      old.level.gain.cancelScheduledValues(t);
      old.level.gain.setTargetAtTime(0,t,.009);
      old.src.stop(old.starts>t?t:t+.04);
      this.busy=null;
    }
    this.duck.cancelScheduledValues(t);
    this.duck.setTargetAtTime(1,t,.064);
  }
  stop(){
    this.epoch++;this.fade(this.ctx.currentTime);this.last.clear();this.freeAt=0;
  }
  say(key,wait=false,hazard){
    if(!key||!this.allowed||!banks[this.settings.lang]?.segments[key])return false;
    if(!this.bank||this.lang!==this.settings.lang){
      if(!wait)return false;
      const ready=this.load(),epoch=this.epoch,t=this.ctx.currentTime;
      ready?.then(()=>{
        if(this.bank&&epoch===this.epoch&&this.ctx.currentTime-t<1.35)this.say(key);
      });
      return false;
    }
    const {ctx}=this,t=ctx.currentTime,level=priority[key]||1,now=this.busy;
    if(t<(this.last.get(key)??-100)+(repeat[key]??(level<2?11:2)))return false;
    if(now&&now.until>t&&now.levelNumber>=level)return false;
    if(level<5&&t<this.freeAt&&(!now||now.levelNumber+2>level))return false;
    let [from,length]=banks[this.lang].segments[key];
    const urgent=key==='danger'&&(['water','ground'].includes(hazard)||this.lang==='en'&&hazard!=='plane');
    if(urgent){
      const [offset,span]=brief[this.lang];
      from+=offset;length=span;
    }
    // Let the short skill/collect effect sound first. A flight warning in
    // this same input burst can then cancel the cue before its first syllable.
    const starts=t+(level<3?.185:now&&now.starts<=t&&now.until>t?.039:.008);
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    this.fade(t);
    const until=starts+length;
    this.duck.cancelScheduledValues(t);
    this.duck.setTargetAtTime(.51,Math.max(t,starts-.033),.038);this.duck.setTargetAtTime(1,until,.135);
    src.buffer=this.bank;src.connect(gain).connect(this.out);
    if(urgent){
      gain.gain.setValueAtTime(0,starts);
      gain.gain.linearRampToValueAtTime(1,starts+.009);
      gain.gain.setValueAtTime(1,until-.025);
      gain.gain.linearRampToValueAtTime(0,until);
    }
    const item={src,level:gain,levelNumber:level,key,starts,until};
    this.busy=item;
    src.onended=()=>{
      src.disconnect();gain.disconnect();
      if(this.busy===item)this.busy=null;
    };
    this.last.set(key,t);
    this.freeAt=until+(level<2?2.7:.51);
    this.count++;
    src.start(starts,from,length);
    return true;
  }
}
