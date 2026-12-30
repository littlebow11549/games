// Deterministic camera, real terrain & fitted pilot. No overlay or added lights.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const cases={
  sea:{y:2.78,speed:142},first:{view:'first',y:2.78,speed:142},
  lift:{y:8.2,speed:188},high:{y:38,speed:390},
  burst:{y:4.5,speed:395,boost:1},
  slow:{y:3.15,speed:39},idle:{y:2.55,speed:0},
  bank:{y:3,speed:143,turn:.81,roll:-.77},
  impact:{y:2.62,speed:93,vertical:-65},
  reduced:{y:2.78,speed:142,reduced:true},
  lake:{x:633.47,z:11890,y:3.17,speed:165},
  spring:{x:1367.124,z:16042,y:118.5,speed:96},
  dry:{x:-1050,z:-8550,y:78,speed:120},
  tamsui:{map:'taipei',x:-2687,z:-714,y:4.6,yaw:.689,speed:112}
};
const sample=process.argv.length>2?process.argv.slice(2):Object.keys(cases);
const [width,height]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const id=process.env.SR_ID||'blade',quality=process.env.SR_QUALITY||'low';
(async()=>{
  const browser=await launch();
  try{
    const {page:p,errors,snap}=await newPage(browser,width,height,true);
    p.setDefaultTimeout(180000);
    p.on('pageerror',e=>console.error(e.stack));
    p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
    let last='';
    const rows=[];
    for(const name of sample){
      const row={name,x:-600,z:2830,yaw:0,pitch:0,vertical:0,roll:0,turn:0,boost:0,
        view:'third',reduced:false,quality,map:'wild',id,...cases[name]};
      if(row.map!==last){
        last=row.map;
        await p.evaluate(async o=>{
          const qa=srReview;
          qa.state.pick.departure=2;
          await qa.fly({...o,zone:'isles',mode:'free'});
          if(!qa.session)throw Error(document.querySelector('#menu').innerText);
          const {encounters:e}=qa.session;
          e.cargo.length=e.traffic.length=0;e.nextItem=e.nextTraffic=1e8;
          qa.step(1.84,{throttle:1});
        },row);
      }
      const report=await p.evaluate(o=>{
        const qa=srReview,s=qa.session,{f,review:{renderer:r}}=s;
        const gl=r.getContext();
        s.options.view=o.view;s.options.reduced=o.reduced;
        f.time=5;f.vertical=o.vertical;f.boost=o.boost;f.takeoff=1;
        qa.seek(o);qa.draw();
        const spray=s.spray||s.scene.getObjectByName('hydro-wake')?.userData?.state;
        const snapshot=spray?{water:spray.water,level:spray.level,strength:spray.strength,
          speed:spray.speed,gap:spray.gap,impact:spray.impact,serial:spray.serial}:null;
        const body=s.scene.getObjectByName('hydro-wake'),drops=s.scene.getObjectByName('airborne-spray');
        return {floor:s.world.heightAt(o.x,o.z),spray:snapshot,calls:r.info.render.calls,
          sheet:body.visible,droplets:drops.visible?drops.geometry.drawRange.count:0,
          triangles:r.info.render.triangles,error:gl.getError()};
      },row);
      assert.equal(report.error,0);
      const active=!['high','idle','dry'].includes(name);
      assert.equal(report.sheet,active,name+' water sheet');
      assert.equal(report.droplets>0,active&&!row.reduced,name+' droplets');
      assert.equal(report.spray.water,name!=='dry');
      if(name==='impact')assert(report.spray.impact>.5);
      if(name==='spring')assert(report.spray.level>114&&report.floor===report.spray.level);
      rows.push({...row,...report});console.log(name,JSON.stringify(report));
      await snap(name);
      fs.writeFileSync(out+'/spray.json',JSON.stringify(rows,null,2)+'\n');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
