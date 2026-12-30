// Re-clock the production Web Audio graph with recorded flight input and
// events. No changes to speed, pitch or time of the recorded navigation cues.
// SR_OUT=.../after node tests/reel-sound.cjs [shot ...]
const fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,newPage,origin,out}=require('./browser.cjs');
const {shots}=require('./reel-r54.cjs');
const rate=48000;
async function render(p,file,announce,lang='zh-Hant'){
 const {rows,options,n,fps,key}=JSON.parse(fs.readFileSync(file+'/flight.json','utf8'));
 assert.equal(rows.length,n);assert(Number.isInteger(rate/fps));
 const result=await p.evaluate(async({rows,id,fps,rate,announce,lang})=>{
  const {AudioBus}=await import('./js/audio.js'),{airMix}=await import('./js/soar.js');
  const raw=new OfflineAudioContext(2,rate*rows.length/fps,rate);
  // Supply absolute times to unscheduled AudioBufferSourceNode.start() calls.
  let t=0;
  const ctx=new Proxy(raw,{get(target,k){
    if(k==='currentTime')return t;
    if(k==='state')return 'running';
    if(k==='createBufferSource')return ()=>{
      const src=raw.createBufferSource(),start=src.start.bind(src);
      src.start=(when=t,...args)=>start(when,...args);
      return src;
    };
    const value=Reflect.get(target,k,target);
    return typeof value==='function'?value.bind(target):value;
  }});
  const bus=new AudioBus({lang,audio:true,voice:true,volume:.58});
  const orig=window.AudioContext;
  try{
    window.AudioContext=function(){return ctx;};
    await bus.preload();await bus.voice.load();
  }finally{window.AudioContext=orig;}
  if(!bus.voice.bank||bus.missing)throw Error('Game voice or sound failed to decode');
  bus.start(id,true);
  const water={},spoken=[],events=[],omitted=[];
  const {banks}=await import('./js/navigation-cues.js');
  // An edit can land mid-syllable, especially when earning a seal after
  // 6 s. Omit only the clipped line, preserving the event and its sound.
  // The real game has no editorial cut and plays the whole line.
  const say=bus.voice.say.bind(bus.voice);
  bus.voice.say=(cue,wait,hazard)=>{
    const duration=banks[lang].segments[cue]?.[1];
    if(duration&&t+duration+.24>rows.length/fps){
      omitted.push([t,cue,'end-of-shot']);return false;
    }
    return say(cue,wait,hazard);
  };
  for(let i=0;i<rows.length;i++){
    const row=rows[i];t=i/fps;
    const f={...row,id,flow:row.air};
    if(!f.flow)throw Error('Missing recorded flight pressure');
    const mix=airMix(f);
    if(Object.keys(mix).some(k=>Math.abs(row.mix[k]-mix[k])>1e-6))throw Error('Slipstream mismatch');
    for(const {event,key,index,gates} of row.events){
      if(event==='launch'&&!announce)continue; // Avoid repeated "take off" at editorial cuts.
      const count=bus.voice.count;
      bus.play(event,key,{index,gates:{length:gates}});
      events.push([t,event,key??null]);
      if(bus.voice.count!==count){
        if(spoken.at(-1)?.[0]>t)spoken.pop();
        spoken.push([bus.voice.busy.starts,bus.voice.busy.key]);
      }
    }
    bus.update(f,Object.assign(water,row.water));
  }
  const hits=bus.surf?.hits||0;
  const buf=await raw.startRendering(),a=buf.getChannelData(0),b=buf.getChannelData(1);
  const pcm=new Int16Array(a.length*2);
  let peak=0,sum=0,side=0;
  for(let i=0;i<a.length;i++){
    const l=a[i],r=b[i];peak=Math.max(peak,Math.abs(l),Math.abs(r));
    sum+=l*l+r*r;side+=(l-r)**2;
    pcm[2*i]=Math.round(l*32767);pcm[2*i+1]=Math.round(r*32767);
  }
  const chunks=[],bytes=new Uint8Array(pcm.buffer);
  for(let i=0;i<bytes.length;i+=24576)chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
  return {rate,chunks,peak,rms:Math.sqrt(sum/pcm.length),side:Math.sqrt(side/a.length),events,spoken,omitted,hits,lang};
 },{rows,id:options.id,fps,rate,announce,lang});
 const data=Buffer.concat(result.chunks.map(s=>Buffer.from(s,'base64')));delete result.chunks;
 assert.equal(data.length,rate*n/fps*4);
 assert(result.peak<1&&result.rms>.001&&result.side>.00001,JSON.stringify(result));
 fs.writeFileSync(file+'/game.s16le',data);
 fs.writeFileSync(file+'/audio.json',JSON.stringify(result,null,2)+'\n');
 console.log(key,result.lang,result.peak.toFixed(3),result.rms.toFixed(3),result.spoken,'splash hits',result.hits);
 return result;
}
if(require.main===module)(async()=>{
 const b=await launch();
 try{
   const {page:p,errors}=await newPage(b,390,844,true);
   await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
   await p.locator('.title-stack').waitFor();
   for(const shot of process.argv.length>2?process.argv.slice(2):Object.keys(shots)){
     const audio=await render(p,out+'/'+shot,['dunes','bridge'].includes(shot),process.env.SR_LANG);
     if(shot==='impact')assert.equal(audio.hits,1);
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
module.exports={render};
