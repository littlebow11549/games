// Fixed flight, field of view and buffer. Synchronize each GPU frame via a
// single pixel read in the benchmark only. Use perf.cjs for real rAF intervals.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const tag=process.env.SR_TAG||'trial',count=Number(process.env.SR_FRAMES||12);
(async()=>{
 const browser=await launch();
 try{
 const {page:p,errors,snap}=await newPage(browser,390,844,true);
 p.setDefaultTimeout(180000);
 p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
 await p.locator('.title-stack').waitFor();
 await p.evaluate(async()=>{
   srReview.freeze();srReview.state.settings.audio=false;
   await srReview.fly({map:'taipei',mode:'free',id:'blade',view:'third',quality:'low',reduced:true});
   const r=srReview.session.review.renderer,gl=r.getContext();
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   window.gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
   const pix=new Uint8Array(4);
   window.mark=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
   mark();
 });
 const rows=[];
 for(const i of [1,0,2]){
   const result=await p.evaluate(async({i,count})=>{
    const s=srReview.session,{renderer:r}=s.review,gl=r.getContext();
    const {depart}=await import('./js/soar.js');
    depart(s,i);s.resize(390,844,1);
    const samples=[],tris=[],calls=[],submits=[],groups={};
    srReview.step(.1);mark();
    for(let j=0;j<count+3;j++){
      const t=performance.now();
      srReview.step(1/30,{turn:j<6?.12:-.12,throttle:1});
      const submit=performance.now()-t;
      mark();
      if(j>=3){
       samples.push(performance.now()-t);submits.push(submit);
       tris.push(r.info.render.triangles);calls.push(r.info.render.calls);
      }
    }
    const list=r.renderLists.get(s.scene,0);
    for(const {object:o,geometry:g} of [...list.opaque,...list.transparent]){
     const k=o.name||o.material?.name||o.type;
     const q=(groups[k]??={calls:0,tri:0});q.calls++;
     if(o.isMesh)q.tri+=Math.round((g.index?.count||g.attributes.position.count)*(g.instanceCount??o.count??1)/3);
    }
    const percentile=(a,q=.5)=>[...a].sort((x,y)=>x-y)[Math.ceil(q*a.length)-1];
    return {i,gpu,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],buildings:s.world.count+s.world.replacements.replaced,p50:percentile(samples),p95:percentile(samples,.95),
      cpu:percentile(submits),tri:percentile(tris),calls:percentile(calls),err:gl.getError(),samples,submits,groups};
   },{i,count});
   const {groups,samples,submits,...brief}=result;
   console.log(JSON.stringify(brief),Object.entries(groups).sort((a,b)=>b[1].tri-a[1].tri).slice(0,5));
   rows.push(result);fs.writeFileSync(out+'/'+tag+'.json',JSON.stringify(rows,null,2));
   await snap(tag+'-'+i);assert.equal(result.buildings,104827);assert.equal(result.err,0);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
