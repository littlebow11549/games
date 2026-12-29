// Wall-clock intervals from real requestAnimationFrame paints. No simulation steps or screenshots in the timing window.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const targets=[['desktop',1280,720,60,'medium'],['portrait',390,844,30,'low'],['landscape',844,390,30,'low']];
const frames=Math.max(8,+(process.env.SR_FRAMES||20)),tag=process.env.SR_TAG||'r2';
const map=process.env.SR_GEO?'streets':process.env.SR_MAP||'taipei';
const study=!!process.env.SR_STUDY;
const start=process.env.SR_FROM||'high';
const measure=async (p,params)=>{
  if(study){
    await p.goto(origin+'05_skybound_riders/flight/?dev=all&view='+params.view+'&quality='+params.quality+'&from='+start+(map==='streets'?'&map=streets':''));
    await p.waitForFunction(()=>document.body.dataset.phase==='ready',null,{timeout:160000});
    await p.evaluate(()=>{srAir.settings.reduced=false;srAir.session.options.reduced=false;});
    await p.locator('[data-action=start]').click({timeout:120000});
    await p.waitForFunction(n=>srAir.durations.length>=n||srAir.phase!=='flying',frames+4,{polling:'raf',timeout:540000});
  }else{
  await p.goto(origin+'05_skybound_riders/?dev=all');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async opt=>{
    srReview.freeze();srReview.state.settings.fps=opt.fps;
    await srReview.fly({...opt,zone:'dunes',mode:'free',reduced:false});
    srReview.freeze(false);
  },params);
  await p.waitForFunction(n=>srReview.samples.length>=n||srReview.state.page!=='flight',frames+4,{polling:'raf',timeout:480000});
  }
  return p.evaluate(n=>{
    const api=window.srAir||window.srReview;
    api.freeze();
    const {session}=api,samples=api.durations||api.samples;
    if(!session)throw Error('Lost flight session');
    const gl=session.review.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    // Discard one synthetic interval and three startup intervals before calculating rates.
    const durations=samples.slice(4,4+n),sorted=[...durations].sort((a,b)=>a-b);
    const total=durations.reduce((a,b)=>a+b,0);
    return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      samples:durations,measuredFPS:n*1000/total,totalMs:total,p50ms:sorted[Math.ceil(n*.5)-1],p95ms:sorted[Math.ceil(n*.95)-1],
      resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],secondsInSimulation:session.f.time,webglError:gl.getError()};
  },frames);
};
(async()=>{
 const b=await launch(),rows=[];
 try {
  for(const [name,width,height,fps,quality] of targets){
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
    const {page,errors}=await newPage(b,width,height,name!=='desktop');
    const params={map,fps,quality,id:study?'blade':process.env.SR_RIDER||'pilot',view:process.env.SR_VIEW||(study?'first':'third')};
    if(study)params.from=start;
    const m=await measure(page,params);
    const row={name,width,height,...params,...m};
    rows.push(row);
    fs.writeFileSync(path.join(out,tag+'-'+map+'-perf.json'),JSON.stringify(rows,null,2)+'\n');
    console.log(name,params,JSON.stringify(m));
    assert.equal(m.samples.length,frames);assert(m.samples.every(d=>d>0));assert.equal(m.webglError,0);assert.deepEqual(errors,[]);
    await page.context().close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
