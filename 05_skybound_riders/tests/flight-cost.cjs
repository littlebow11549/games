// SR-19.5. Replays real game input, including the first use of several shaders.
// Fixed-step diagnostic with an explicit GPU fence; NEVER interpret as phone FPS.
// SR_TREE=/path/to/05_skybound_riders SR_OUT=/tmp/a SR_COST=sample node tests/flight-cost.cjs
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,origin,newPage,out}=require(path.resolve(process.env.SR_TREE||path.join(__dirname,'..'),'tests/browser.cjs'));
const {shots}=require('./reel-r54.cjs');
const stages={
  taipei:{...shots.kick,length:14,cast:7.7,cut:9.9},
  river:{...shots.river,length:8},
  bloom:{...shots.bloom,length:6},
  dunes:{...shots.dunes,length:7},
  isles:{...shots.isles,length:8},
  shanghai:{...shots.shanghai,length:7},
  tokyo:{...shots.tokyo,length:7},hollywood:{...shots.hollywood,length:7}
};
const width=Number(process.env.SR_W||390),height=Number(process.env.SR_H||844);
const quality=process.env.SR_QUALITY||'low',rate=Number(process.env.SR_HZ||30);
const mode=process.env.SR_COST||'sample',template=process.env.SR_PREFIX||'cost';
const order=process.argv.slice(2);
if(!order.length)order.push('taipei','bloom','dunes','river');
const q=(arr,p)=>arr.slice().sort((a,b)=>a-b)[Math.ceil(arr.length*p)-1];
const short=v=>+v.toFixed(3);
async function measure(browser,stage){
 const job=stages[stage];assert(job,stage);
 const {page,errors}=await newPage(browser,width,height,true);
 page.setDefaultTimeout(240000);
 page.on('pageerror',e=>console.error(e.stack));
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-510))});
 const options={id:job.id,map:job.map||'wild',zone:job.zone||stage,departure:job.departure||0,mode:'free',
  quality,view:job.view||'third',reduced:false};
 try{
  await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await page.locator('.title-stack').waitFor();
  const info=await page.evaluate(async({options,pose,scale})=>{
   const api=window.srReview;api.freeze();api.state.settings.audio=false;
   const g=WebGL2RenderingContext.prototype;
   let now;
   function reset(){now={bytes:0,writes:0,links:0,buffers:0,textures:0,copies:0,images:0,bufferData:0,draw:0,programs:0};}
   function hook(key,cb){
    const fn=g[key];g[key]=function(...a){cb(...a);return fn.apply(this,a);};
   }
   reset();
   hook('bufferSubData',(target,dst,src,off=0,n=0)=>{
    const b=src.BYTES_PER_ELEMENT||1;now.bytes+=n?n*b:src.byteLength-b*off;now.writes++;
   });
   hook('bufferData',(target,src,usage,off=0,n=0)=>{
    const b=src.BYTES_PER_ELEMENT||1;now.bufferData+=typeof src==='number'?src:n?n*b:src.byteLength-b*off;
   });
   for(const [key,index]of Object.entries({createTexture:'textures',createBuffer:'buffers',linkProgram:'links',
     copyTexSubImage2D:'copies',texImage2D:'images',texSubImage2D:'images',useProgram:'programs'}))hook(key,()=>now[index]++);
   const t0=performance.now();
   await api.fly(options);
   if(!api.session)throw Error(document.querySelector('#menu').innerText);
   const s=api.session,{renderer:r}=s.review,gl=r.getContext(),p=new Uint8Array(4);
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
   const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
   fence();
   const loadMs=performance.now()-t0;
   const initial={...now,geometries:r.info.memory.geometries,tex:r.info.memory.textures};
   const start=s.f;
   if(scale!==1)s.resize(innerWidth,innerHeight,scale);
   if(pose){api.step(2.44,{},false);api.seek(pose);api.draw();fence();}
   const sim=s.step.bind(s),ren=r.render.bind(r),camera=s.camera;
   let main=0,mirror=0,prep=0,physics=0;
   s.step=(...a)=>{const t=performance.now();sim(...a);physics+=performance.now()-t;};
   r.render=(scene,eye)=>{
    const t=performance.now();ren(scene,eye);
    if(eye===camera)main+=performance.now()-t;else mirror+=performance.now()-t;
   };
   window.measurePose=({buttons,dt,cast,flip,paint,capture})=>{
    reset();physics=main=mirror=prep=0;
    const t0=performance.now();
    if(cast)s.f.castSkill();
    if(flip)document.querySelector('[data-do=view]').click();
    api.step(dt,buttons,paint);
    if(!paint)return null;
    const submit=performance.now()-t0;
    const f=s.f;
    fence();
    const total=performance.now()-t0;
    const {calls,triangles,points}=r.info.render;
    const pixels=capture?r.domElement.toDataURL('image/png').split(',')[1]:null;
    return {row:{...now,at:f.time,x:f.x,y:f.y,z:f.z,yaw:f.yaw,view:s.options.view,speed:f.speed,hits:f.hits,boost:f.boost,
      cast:f.skillTime,actors:s.encounters.traffic.map(v=>v.kind),drops:s.encounters.cargo.map(v=>v.key),
      geometries:r.info.memory.geometries,tex:r.info.memory.textures,main,mirror,physics,prep:submit-physics-main-mirror,submit,total,calls,triangles,points,error:gl.getError()},pixels};
   };
   return {loadMs,initial,gpu,seed:s.options.seed,version:(await import('./js/config.js')).VERSION,
    buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],msaa:gl.getParameter(gl.SAMPLES),
    actor:s.rider.body.name,initialPose:[start.x,start.y,start.z,start.yaw]};
  },{options,pose:job.pose,scale:Number(process.env.SR_SCALE||1)});
  const rows=[],events=[];
  assert.equal(info.seed,45291);assert(info.actor.includes('AR-122'));
  const at=process.env.SR_ONLY?.split(',').map(Number)||[0,4,14,24,35,43,46,53,56,59,75,81,95,96,102,126,135,162,167,170,183,213,231,251,300,360,410];
  const count=Number(process.env.SR_N||Math.round(rate*job.length));
  const script=[];
  for(let i=0;i<count;i++){
   const cast=i===Math.round(job.cast*rate),flip=i===Math.round(job.flip*rate)||i===Math.round(job.cut*rate);
   const paint=mode==='dense'||i===0||i===count-1||at.includes(i)||cast||flip;
   script.push({i,buttons:job.input(i/rate),dt:1/rate,cast,flip,paint,capture:paint&&process.env.SR_PIXELS==='1'});
  }
  const dir=path.resolve(out,template+'-'+stage);
  fs.mkdirSync(dir,{recursive:true});
  for(let i=0;i<script.length;){
   let chunk=[];
   do{chunk.push(script[i++]);}while(i<script.length&&!chunk.at(-1).paint);
   const result=await page.evaluate(steps=>{let result;for(const step of steps)result=measurePose(step);return result;},chunk);
   const {row,pixels}=result;row.i=i-1;
   assert.equal(row.error,0);assert.equal(errors.length,0,errors.join('\n'));
   if(pixels)fs.writeFileSync(path.join(dir,row.i+'.png'),Buffer.from(pixels,'base64'));
   rows.push(row);
   if(row.links||row.bufferData>0||row.textures)events.push([row.i,row.links,row.bufferData,row.textures]);
  }
  const steady=rows.slice(1);
  const summary={};
  for(const key of ['calls','triangles','bytes','bufferData','programs','links','copies','physics','prep','main','mirror','submit','total']){
   const v=steady.map(r=>r[key]);
   summary[key]=[v.reduce((a,b)=>a+b,0)/v.length,q(v,.50),q(v,.95),Math.max(...v)].map(short);
  }
  fs.writeFileSync(path.join(dir,'trace.json'),JSON.stringify({stage,options,rate,mode,info,events,fields:['mean','p50','p95','max'],summary,rows},null,1)+'\n');
  console.log(stage,info.gpu,info.version,info.buffer,'startup',short(info.loadMs),'MSAA',info.msaa,'links,allocations,textures',JSON.stringify(events),'tri',summary.triangles,'issued',summary.submit,'wall',summary.total);
 }finally{await page.context().close();}
}
(async()=>{
 const browser=await launch();try{
  for(const k of order)await measure(browser,k);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
