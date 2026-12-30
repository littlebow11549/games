// Actual 3D production page, including the HUD, attribution, in-flight
// survey pause, navigation and the quality normally used on a handset.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const maps=['taipei','shanghai','tokyo','hollywood'];
const quality=process.env.SR_QUALITY||'low';
const w=Number(process.env.SR_W||390),h=Number(process.env.SR_H||844);
const lang=process.env.SR_LANG||'zh-Hant';
const run=async()=>{
 const b=await launch(),report=[];
 try{
  const {page:p,snap,errors}=await newPage(b,w,h,true);
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!m.text().includes('ReadPixels'))console.log(m.text().slice(0,1300))});
  p.on('pageerror',e=>console.log(e.stack));
  p.setDefaultTimeout(65000);
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang='+lang);
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false});
  for(const map of (process.argv.length>2?process.argv.slice(2):maps)){
    const id=process.env.SR_ID||({shanghai:'angel',tokyo:'pilot',taipei:'blade',hollywood:'armor'})[map];
    const first=Number(process.env.SR_START||0);
    for(let departure=first;departure<=(process.env.SR_START?first:map==='hollywood'?3:2);departure++){
      const key=map+'-'+departure;
      const result=await p.evaluate(async({map,id,quality,departure})=>{
        const t=performance.now();
        await srReview.fly({id,map,mode:'free',view:'third',quality,reduced:false,departure});
        if(!srReview.session)throw Error('Failed to load '+map);
        const {world,f}=srReview.session;
        for(let i=0;i<5;i++)srReview.step(1/30);
        return {time:performance.now()-t,count:world.count,routes:world.routeCount,roads:world.roads,sites:world.places.length,replacements:world.replacements,
          y:f.y,d:Math.abs(f.x-world.departures[departure].x)+Math.abs(f.z-world.departures[departure].z)};
      },{map,id,quality,departure});
      assert(result.d<40&&result.sites>=10&&result.routes>10000);
      assert(await p.locator('#map-credit').isVisible());
      await snap(key);
      if(departure===0&&!process.env.SR_NO_MAP){
        const time=await p.evaluate(()=>srReview.session.f.time);
        await p.locator('button.radar').click();
        await p.waitForSelector('.survey[data-ready=yes]');
        await snap(key+'-chart');
        await p.selectOption('[data-map-field=spot]',{index:1});
        await p.locator('[data-cmd=go]').click();
        const after=await p.evaluate(()=>[srReview.state.page,srReview.session.f.time,srReview.session.goals.waypoint?.key]);
        assert.equal(after[0],'flight');assert.equal(after[1],time);assert(after[2]);
      }
      const run=await p.evaluate(()=>{
        const {f,world,options,goals,spray,renderer}=srReview.session;
        const trajectory=[];
        for(let i=0;i<10;i++){
          for(let tick=0;tick<4;tick++)srReview.step(.12,{},tick===3&&i%4===0);
          trajectory.push([f.x,f.y,f.z,f.alt,f.hits,spray.strength].map(x=>Math.round(x*100)/100));
        }
        srReview.draw();
        return {trajectory,hits:f.hits,waypoint:goals.target?.key,water:world.waterAt(f.x,f.z)};
      });
      await snap(key+'-through');
      report.push({map,id,quality,departure,...result,...run});
      console.log(key,JSON.stringify(result),'hits',run.hits);
      assert.deepEqual(errors,[]);
    }
  }
  assert.deepEqual(report.filter(r=>r.hits).map(r=>[r.map,r.departure]),[]);
 }finally{fs.writeFileSync(out+'/city.json',JSON.stringify(report,null,2));await b.close()}
};
run().catch(e=>{console.error(e.stack);process.exitCode=1})
