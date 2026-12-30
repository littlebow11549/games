// Reproducible cross-version route and pose comparison through the shipping engine.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const entries={
 high:['taipei','angel',0],dive:['taipei','blade',1],river:['taipei','pilot',2],
 dunes:['wild','pilot'],grove:['wild','angel'],cascade:['wild','blade'],
 canyon:['wild','psy'],frost:['wild','armor'],shore:['wild','pilot'],isles:['wild','angel'],
 tokyo:['tokyo','angel'],shanghai:['shanghai','psy'],hollywood:['hollywood','armor']
};
const list=process.argv.length>2?process.argv.slice(2):Object.keys(entries);
const [w,h]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const view=process.env.SR_VIEW||'third',quality=process.env.SR_QUALITY||'low';
const time=+(process.env.SR_TIME||2.52);
(async()=>{
 const browser=await launch();
 try{
  const {page:p,errors,snap}=await newPage(browser,w,h,true);
  p.setDefaultTimeout(160000);
  p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
  const rows=[];
  for(const key of list){
    const [map,avatar,departure=1]=entries[key],id=process.env.SR_ID||avatar;
    const result=await p.evaluate(async ({key,options,time,departure})=>{
      const qa=srReview;
      qa.state.pick.departure=departure;
      await qa.fly(options);
      const s=qa.session;
      if(!s)throw Error(document.querySelector('#menu').innerText);
      const r=s.review.renderer,gl=r.getContext();
      qa.step(Math.max(0,time-.09),{throttle:1},false);
      qa.step(.09,{throttle:1});
      qa.draw();
      const {x,y,z,yaw,speed,alt}=s.f;
      return {key,...options,time,departure,x,y,z,yaw,speed,alt,tris:r.info.render.triangles,calls:r.info.render.calls,
        fov:s.camera.fov,error:gl.getError()};
    },{key,options:{id,quality,view,map,zone:map==='wild'?key:'dunes',reduced:false,mode:'free'},time,departure});
    assert.equal(result.error,0);
    rows.push(result);
    await snap('fly-'+w+'-'+key+'-'+view);
    fs.writeFileSync(out+'/flights-'+w+'-'+view+'.json',JSON.stringify(rows,null,2));
    console.log(key,result.tris,result.calls,result.alt.toFixed(1));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
