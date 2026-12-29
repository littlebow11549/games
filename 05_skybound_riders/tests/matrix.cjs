// One WebGL renderer reused through every rider and map. HUD is the production DOM.
const {launch,newPage,origin,out}=require('./browser.cjs');
const {writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page,errors,snap}=await newPage(b,960,540);
  page.setDefaultTimeout(120000);
  page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await page.goto(origin+'05_skybound_riders/?dev=all');
  await page.locator('.title-stack').waitFor();
  const [maps,riders]=await page.evaluate(async()=>{
    srReview.freeze(true);
    const {MAPS,RIDERS}=await import('./js/config.js');
    return [MAPS,RIDERS];
  });
  const report=[];
  const zones=['cascade','grove','dunes','isles','frost'];
  const modes=['free','race','mission','survive','free'];
  const selection=process.argv.slice(2);
  for(const [i,map] of maps.entries()){
    if(selection.length&&!selection.includes(map))continue;
    for(const [j,id] of riders.entries()){
      const opt={map,id,zone:zones[j],quality:['medium','low','high','medium','low'][(i+j)%5],mode:modes[(i+j)%5],reduced:false};
      const data=await page.evaluate(async opt=>{
        const t=performance.now();
        await srReview.fly(opt);
        if(!srReview.session||srReview.state.page!=='flight')throw Error('Flight failed '+JSON.stringify(opt));
        const boot=performance.now()-t;
        const {f,world,review:{renderer},rider}=srReview.session;
        srReview.step(2.6,{},false);
        srReview.step(.31,{turn:.14,pitch:.06},true);
        const {calls,triangles}=renderer.info.render;
        return {bootMs:Math.round(boot),metres:f.distance,kmh:f.speed*3.6,altitude:f.alt,
          hits:f.hits,calls,triangles,mesh:rider.root.children.length,places:world.places.length,
          ...renderer.info.memory,gl:renderer.getContext().getError()};
      },opt);
      assert(data.metres>100&&data.kmh>200&&data.altitude>0&&data.mesh>0&&data.places>0);
      assert(data.hits===0&&data.calls>5&&data.triangles>20000&&data.gl===0);
      await snap('test-'+map+'-'+id);
      report.push({...opt,...data});
      console.log(JSON.stringify(report.at(-1)));
      assert.deepEqual(errors,[]);
    }
  }
  const final=await page.evaluate(()=>{
    const r=srReview.session.review.renderer;
    document.querySelector('[data-do=pause]').click();
    document.querySelector('[data-do=finish]').click();
    return {page:srReview.state.page,...r.info.memory};
  });
  assert.equal(final.page,'result');
  console.log('Disposed',final);
  assert(final.geometries===0&&final.textures<3);
  assert.deepEqual(errors,[]);
  writeFileSync(out+'/matrix'+(selection.length?'-'+selection.join('-'):'')+'.json',JSON.stringify({report,final,errors},null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
