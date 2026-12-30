// Fixed-step capture of the actual WebGL canvas. No HUD, interpolation,
// substitute background, camera animation or visual post-production.
// SR_OUT=/tmp/sr-flight SR_CPU_COMPOSITE=1 node tests/capture.cjs
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const width=+(process.env.SR_W||960),height=+(process.env.SR_H||540);
const fps=+(process.env.SR_FPS||24),quality=process.env.SR_QUALITY||'medium';
const angles=!!process.env.SR_SWITCH;
const cuts=angles?[{from:1,seconds:8.25}]:[{from:0,seconds:3.5},{from:1,seconds:7.75},{from:2,seconds:6.25}];
const dry=!!process.env.SR_AUDIO_ONLY,rate=48000;
const write=(name,data)=>fs.writeFileSync(path.join(out,name),data);
const first=+(process.env.SR_BEGIN||0),last=+(process.env.SR_END||Infinity);
const frameName=i=>'frame-'+String(i).padStart(5,'0')+'.jpg';
assert.equal(rate%fps,0);
async function wind(page,rows,sampleFps=fps){
  assert.equal(rate%sampleFps,0);
  // Use the production graph and the pose of each rendered frame, including
  // directional pressure. One continuous wind bed spans the two edit points.
  const result=await page.evaluate(async({rows,rate,fps})=>{
    const base=location.pathname.endsWith('/flight/')?'../':'./';
    const {slipstream}=await import(base+'js/slipstream.js');
    const ctx=new OfflineAudioContext(2,rows.length*rate/fps,rate);
    const wav=await fetch(base+'assets/runtime/audio/sfx/skybound_riders_sfx01_wind.wav');
    if(!wav.ok)throw Error('Cannot load the game wind source');
    const sample=await ctx.decodeAudioData(await wav.arrayBuffer());
    const mix=ctx.createGain(),output=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
    mix.gain.value=0;mix.gain.setTargetAtTime(1,0,.09);
    mix.gain.setTargetAtTime(0,rows.length/fps-.205,.038);
    output.gain.value=1;
    limiter.threshold.value=-9;limiter.ratio.value=5;
    mix.connect(output).connect(limiter).connect(ctx.destination);
    const air=slipstream(ctx,mix,sample,0);
    for(let i=0;i<rows.length;i++)air.update(rows[i].mix,i/fps);
    const buf=await ctx.startRendering(),left=buf.getChannelData(0),right=buf.getChannelData(1);
    const pcm=new Int16Array(buf.length*2);
    let peak=0,power=0,diff=0;
    const quantize=x=>Math.round(Math.max(-1,Math.min(1,x))*32767);
    for(let i=0;i<buf.length;i++){
      const l=left[i],r=right[i];
      pcm[2*i]=quantize(l);pcm[2*i+1]=quantize(r);
      power+=l*l+r*r;diff+=(l-r)**2;peak=Math.max(peak,Math.abs(l),Math.abs(r));
    }
    const chunks=[],bytes=new Uint8Array(pcm.buffer);
    for(let i=0;i<bytes.length;i+=24576){
      chunks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
    }
    return {chunks,peak,rms:Math.sqrt(power/pcm.length),side:Math.sqrt(diff/buf.length)};
  },{rows,rate,fps:sampleFps});
  const data=Buffer.concat(result.chunks.map(s=>Buffer.from(s,'base64')));delete result.chunks;
  assert.equal(data.length,rows.length*rate/sampleFps*4);
  assert(result.rms>.001&&result.side>.0001&&result.peak<1);
  write('wind.s16le',data);return result;
}
module.exports={wind};
if(require.main===module)(async()=>{
 const browser=await launch(),rows=[];
 try{
  const {page:p,errors}=await newPage(browser,width,height);
  p.setDefaultTimeout(210000);
  p.on('pageerror',e=>console.error(e.stack));
  p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await p.goto(origin+'05_skybound_riders/flight/?dev=all&lang=zh-Hant&view=first&quality='+quality);
  await p.waitForFunction(()=>['ready','fault'].includes(document.body.dataset.phase));
  await p.evaluate(async()=>{
    window.readAirMix=(await import('../js/soar.js')).airMix;
    srAir.freeze();srAir.settings.audio=false;
    srAir.session.options.reduced=false;
  });
  for(const {from,seconds} of cuts){
    await p.evaluate(i=>{srAir.pause();srAir.select(i,false);srAir.start();},from);
    for(let i=0;i<Math.round(seconds*fps);i++){
      const n=rows.length,t=i/fps,name=frameName(n);
      const render=!dry&&n>=first&&n<last;
      // Actual player input switches perspective, with no reset between shots.
      if(angles&&[0,1.75,4.25,6].includes(t))await p.keyboard.press('v');
      const intent=angles&&t>=6.22&&t<7.38?{turn:-.86,pitch:.12}:from===0&&t>.32&&t<1.95?{turn:.083,pitch:-.145}:from===2&&t>4.96?{pitch:.19}:{};
      const [img,row]=await p.evaluate(({intent,fps,render,from})=>{
        srAir.step(1/fps,intent,render);
        const s=srAir.session,r=s.review.renderer;
        const frame=render?r.domElement.toDataURL('image/jpeg',.966).split(',')[1]:null;
        const {time,x,y,z,alt,hits,speed,roll,vertical}=s.f;
        return [frame,{from,view:s.options.view,arms:!!s.arms?.root.visible,time,x,y,z,alt,speed,roll,vertical,hits,mix:readAirMix(s.f)}];
      },{intent,fps,render,from});
      if(img)write(name,Buffer.from(img,'base64'));
      rows.push({...row,intent});
      assert.equal(row.hits,0,'Contact at frame '+n);
      if(i%fps===0)console.log(name,'site',from,'t',t,'alt',row.alt.toFixed(1),'km/h',(row.speed*3.6).toFixed(1));
    }
  }
  if(angles&&!dry){
    assert(rows.some(r=>r.view==='first'&&r.arms));
    assert(rows.some(r=>r.view==='third'&&!r.arms));
    assert(!rows.some(r=>r.view==='third'&&r.arms));
  }
  const audio=await wind(p,rows);
  const meta={type:'fixed-step WebGL canvas',width,height,fps,quality,rate,cuts,audio,rows};
  write('flight.json',JSON.stringify(meta,null,2)+'\n');
  assert.deepEqual(errors,[]);
  console.log('Checked',rows.length,'frames ·',rows.length/fps,'s',audio);
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
