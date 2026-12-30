// Compare the same frozen flight with and without the second technique.
// SR_ALT_IDS=pilot,armor narrows the retest. SR_ALT_WIDE=1 tests a left
// turn. SR_ALT_REFLECT=1 uses the river launch with medium water detail.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {launch,newPage,origin,out}=require('./browser.cjs');
(async()=>{
  const browser=await launch();
  try{
    const wide=!!process.env.SR_ALT_WIDE,reflect=!!process.env.SR_ALT_REFLECT;
    const [w,h]=wide?[844,390]:[390,844];
    const {page,errors,snap}=await newPage(browser,w,h,true);
    page.setDefaultTimeout(200000);
    page.on('pageerror',e=>console.error(e));
    page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&from=high&lang=zh-Hant');
    await page.locator('.title-stack').waitFor();
    await page.evaluate(()=>srReview.freeze());
    const records=[];
    for(const id of (process.env.SR_ALT_IDS||'blade,angel,pilot,psy,armor').split(',')){
      console.log('Loading',id);
      const prefix=id+'-'+w+'x'+h+'-';
      await page.evaluate(async({id,reflect})=>{
        await srReview.fly({id,map:'taipei',mode:'free',view:'third',quality:reflect?'medium':'low',
          departure:reflect?2:0,reduced:false});
        srReview.step(.34,{},false);
        srReview.seek({y:620,speed:96,pitch:-.1});
        const s=srReview.session,m=s.scene.getObjectByName('alternate-'+id);
        if(!m||m.visible)throw Error('Expected one dormant alternate effect');
        window.batch={calls:0,secondary:0,reflections:0,mesh:m};
        const original=s.scene.onBeforeRender;
        s.scene.onBeforeRender=function(r,scene,camera,...args){
          if(r.getRenderTarget()&&camera!==s.camera)batch.reflections++;
          original.call(this,r,scene,camera,...args);
        };
        m.onBeforeRender=r=>{
          batch.start=r.info.render.calls;
          if(r.getRenderTarget())batch.secondary++;
        };
        m.onAfterRender=r=>{batch.calls+=r.info.render.calls-batch.start;};
      },{id,reflect});
      if(id==='pilot'&&wide)await page.keyboard.down('ArrowLeft');
      await page.locator('[data-do=alt]').tap();
      if(id==='pilot'&&wide)await page.keyboard.up('ArrowLeft');
      async function frame(name,view,seconds,active,show=true){
        const result=await page.evaluate(({view,seconds,name})=>{
          const {session:s}=srReview,renderer=s.review.renderer,m=batch.mesh;
          const reduced=name==='reduced';
          batch.calls=batch.secondary=batch.reflections=0;
          m.material.visible=name!=='before';
          s.options.view=view;
          s.options.reduced=reduced;
          if(name==='absorb')s.f.collide('building');
          srReview.step(seconds,{burst:name==='duo'||name==='head'||name==='absorb'});
          const gl=renderer.getContext();
          return {name,id:s.f.id,view:s.chase.view,time:s.f.time,left:s.f.altTime,hit:s.f.shieldHit,
            side:s.f.altSide,skill:s.f.skillTime,boost:s.f.boost,visible:m.visible,draws:batch.calls,
            reflections:batch.reflections,secondary:batch.secondary,triangles:m.geometry.drawRange.count/3,
            gain:m.material.uniforms.gain.value,gl:gl.getError()};
        },{view,seconds,name});
        records.push(result);
        console.log(JSON.stringify(result));
        assert.equal(result.gl,0,name);
        assert.equal(result.view,view,name);
        assert.equal(result.visible,active,name);
        assert.equal(result.draws,active&&name!=='before'?1:0,name);
        assert.equal(result.secondary,0,name);
        if(active)assert(result.gain>0&&result.triangles>0);
        else assert.equal(result.gain,0);
        if(id==='pilot'&&active)assert.equal(result.side,wide?-1:1);
        if(name==='duo')assert(result.skill>0&&result.boost>.3);
        if(name==='absorb')assert(result.hit>.5);
        if(show)await snap(prefix+name);
      }
      await frame('before','third',.19,true);
      await frame('cast','third',0,true);
      await page.keyboard.press('f');
      await frame('duo','third',.24,true);
      await frame('head','head',.18,true);
      await frame('first','first',.13,true);
      if(id==='armor')await frame('absorb','first',.04,true);
      await frame('reduced','first',.14,true);
      const end=await page.evaluate(()=>srReview.session.f.altTime);
      await frame('end','third',end+.04,false,false);
      if(reflect)assert(records.some(r=>r.id===id&&r.draws>0&&r.reflections>0),'Reflection not exercised');
    }
    fs.writeFileSync(path.join(out,'draws-'+w+'.json'),JSON.stringify(records,null,2)+'\n');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
