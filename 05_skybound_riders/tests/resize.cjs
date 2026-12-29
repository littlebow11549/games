// Diagnostic, not an FPS benchmark. Advance seven callbacks at a forced cadence
// so an adaptive size change is exercised in both orientations. A resize clears
// WebGL until the next draw. Read pixels inside the callback, before presentation.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  for(const [w,h,v] of [[448,252,'first'],[252,448,'third']]){
    const {page:p,errors}=await newPage(b,w,h,w<h);
    p.setDefaultTimeout(200000);
    await p.goto(origin+'05_skybound_riders/flight/?from=dive&view='+v+'&quality=low&dev=all');
    await p.waitForFunction(()=>window.srAir?.phase==='ready');
    const frames=await p.evaluate(()=>{
      const api=window.srAir,session=api.session,canvas=session.review.renderer.domElement;
      const gl=session.review.renderer.getContext();
      const request=window.requestAnimationFrame, cancel=window.cancelAnimationFrame;
      const table=[];
      try{
        let scheduled;
        window.requestAnimationFrame=f=>{scheduled=f;return -1};
        window.cancelAnimationFrame=id=>{if(id!==-1)cancel(id);};
        api.settings.audio=false;
        api.start();
        for(let i=0;i<7;i++){
          const cb=scheduled;scheduled=null;cb(1200+500*i);
          const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
          const sample=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,sample);
          let colors=new Set();
          for(let k=0;k<sample.length;k+=116)colors.add(sample[k]+sample[k+1]*256+sample[k+2]*65536);
          table.push({frame:i+1,w,h,colors:colors.size,err:gl.getError(),phase:api.phase,canvas:canvas.width});
        }
      }finally{api.pause();window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;}
      return table;
    });
    fs.writeFileSync(out+'/'+v+'.json',JSON.stringify(frames,null,2)+'\n');
    console.log(v,frames.map(r=>r.w+'/'+r.colors).join(' '));
    assert(frames.at(-1).w<frames[0].w,'adaptive resize must run');
    assert(frames.every(r=>r.err===0&&r.colors>50&&r.phase==='flying'&&r.w===r.canvas),'clear-only frame');
    assert.deepEqual(errors,[]);await p.context().close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
