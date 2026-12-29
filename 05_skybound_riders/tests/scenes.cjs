// Same production scenes, input, time, quality and projection before/after a scenery change.
// No HUD in these raw canvas captures. See tests/flight.cjs for gameplay with the full interface.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const samples={
  dunes:['wild','dunes','pilot',3.5], arch:['wild','dunes','pilot',5.5], pass:['wild','dunes','pilot',8.4],
  grove:['wild','grove','angel',2.8],field:['wild','grove','angel',4.1],valley:['wild','grove','angel',6.8],
  cascade:['wild','cascade','blade',3.9],frost:['wild','frost','armor',3.75],canyon:['wild','canyon','psy',4],
  isles:['wild','isles','blade',3.2],shore:['wild','shore','pilot',3.6],
  hero:['taipei','dunes','blade',3.5],tower:['taipei','dunes','blade',6.5],approach:['taipei','dunes','blade',8.8],
  taipei:['taipei','dunes','pilot',3.5],shanghai:['shanghai','dunes','pilot',3.5],
  tokyo:['tokyo','dunes','pilot',3.5],hollywood:['hollywood','dunes','pilot',3.5]
};
const list=process.argv.length>2?process.argv.slice(2):Object.keys(samples);
const w=+(process.env.SR_W||960),h=+(process.env.SR_H||Math.round(w*9/16)),quality=process.env.SR_QUALITY||'medium';
(async()=>{
  const b=await launch();
  try{
    const {page,errors}=await newPage(b,w,h);
    const start=origin+'05_skybound_riders/scene-test.html';
    await page.route(start,r=>r.fulfill({contentType:'text/html',body:'<html><head><style>body{margin:0}canvas{width:100%;height:100%;display:block}</style></head><body><canvas></canvas></body></html>'}));
    await page.goto(start);
    page.on('pageerror',e=>console.error(e.message));
    page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await page.evaluate(async()=>{
      window.engine=await import('./js/engine.js');
      window.renderer=engine.createRenderer(document.querySelector('canvas'));
    });
    for(const key of list){
      const [map,zone,id,time]=samples[key];
      const start=Date.now();
      const result=await page.evaluate(async opt=>{
        const s=await engine.createSession(renderer,opt);
        const input={turn:0,pitch:0,brake:false,burst:false,throttle:0};
        for(let n=0;n<Math.round(opt.time*90);n++)s.step(1/90,input);
        s.draw(1/30);
        const picture=renderer.domElement.toDataURL('image/png');
        const {f}=s,{triangles,calls}=renderer.info.render;
        const stats={...opt,triangles,calls,pos:[f.x,f.y,f.z],hits:f.hits,error:renderer.getContext().getError()};
        s.dispose();
        stats.remaining={...renderer.info.memory};
        return {picture,stats};
      },{map,zone,id,time,quality,reduced:false,view:process.env.SR_VIEW||'third',mode:'free',seed:45291});
      const {stats,picture}=result;
      fs.writeFileSync(out+'/'+key+'.png',Buffer.from(picture.split(',')[1],'base64'));
      fs.writeFileSync(out+'/'+key+'.json',JSON.stringify(stats,null,2)+'\n');
      console.log(key,Date.now()-start,stats.calls,stats.triangles,stats.hits,stats.remaining);
      assert.equal(stats.error,0);assert.equal(stats.remaining.geometries,0);
      assert.deepEqual(errors,[]);
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
