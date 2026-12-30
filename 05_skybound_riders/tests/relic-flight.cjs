// Launch through the touch menu. Stage the five known silhouettes in Taipei,
// fill the remaining three pool entries and then restore the live airspace.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

(async()=>{
  const browser=await launch();
  try{
    const {page,errors,snap}=await newPage(browser,390,844,true);
    page.setDefaultTimeout(210000);
    await page.goto(origin+'05_skybound_riders/?map=streets&from=high&lang=zh-Hant&art=celestial&dev=all');
    await page.locator('.title-stack').waitFor();
    await page.evaluate(()=>{
      srReview.freeze();
      Object.assign(srReview.state.settings,{audio:false,quality:'low',reduced:false,view:'third'});
    });
    for(const selector of ['[data-do=modes]','[data-id=free]','.card[data-id=blade]',
      '[data-do=maps]','[data-do=launch]'])await page.locator(selector).first().tap();
    await page.locator('#game[data-page=flight]').waitFor();
    const result=await page.evaluate(()=>{
      const qa=srReview,s=qa.session,{camera,THREE:T,renderer:r}=s.review,e=s.encounters;
      e.nextTraffic=e.nextItem=Infinity;e.cargo.length=e.traffic.length=0;
      qa.step(2.46,{throttle:1});
      qa.seek({x:0,y:430,z:2660,yaw:0,track:0,pitch:-.06,speed:127,roll:0,turn:0});
      qa.draw();
      const {calls,triangles}=r.info.render;
      const draw=()=>{
        qa.draw();
        return {calls:r.info.render.calls-calls,triangles:r.info.render.triangles-triangles,
          count:s.scene.getObjectByName('pickup-halo').count,gl:r.getContext().getError()};
      };
      function put(key,x,y,depth){
        const h=depth*Math.tan(camera.fov*Math.PI/360);
        const q=new T.Vector3(x*camera.aspect*h,y*h,-depth).applyMatrix4(camera.matrixWorld);
        const n=e.cargo.length;
        e.cargo.push({key,x:q.x,y:q.y,z:q.z,phase:n*1.24,id:100+n,until:100});
      }
      put('turbo',-.56,.34,38);put('slow',0,.36,38);put('energy',.56,.34,38);
      put('shield',-.34,.105,38);put('magnet',.34,.105,38);
      const five=draw();
      put('magnet',-.35,.54,860);put('magnet',0,.54,860);put('magnet',.35,.54,860);
      const eight=draw();
      e.cargo.length=5;
      const restored=draw();
      return {map:s.options.map,id:s.f.id,quality:s.options.quality,time:s.f.time,fov:camera.fov,
        five,eight,restored};
    });
    assert.equal(result.map,'taipei');assert.equal(result.id,'blade');
    assert.equal(result.five.count,5);assert.equal(result.eight.count,8);
    assert.equal(result.five.calls,6);assert.equal(result.eight.calls,6);
    assert.equal(result.five.gl,0);assert.equal(result.eight.gl,0);
    assert(result.five.triangles<1510);assert.deepEqual(result.five,result.restored);
    await snap('taipei');
    const empty=await page.evaluate(()=>{
      const s=srReview.session;
      s.encounters.cargo.length=0;
      srReview.draw();
      return s.scene.getObjectByName('pickup-halo').visible;
    });
    assert.equal(empty,false);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'taipei.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result));
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
