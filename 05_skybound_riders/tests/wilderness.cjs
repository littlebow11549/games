// Render the real flight scene on a fixed clock. The coast and headwaters are
// deliberately within skimming range; dropped camera tests must fail loudly.
// SR_TURN=1 performs a portrait / landscape / portrait check in one session.
// SR_COMPASS=1 sweeps all eight headings at the selected positions.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const positions={
  upper:[1367.124,16042,118.5,0,0],
  cross:[1367.124,16042,118.5,Math.PI*.5,0],
  bank:[1422.47,16003,122.43,.89,-.15],
  inlet:[1419,15868,122.4,2.68,-.116],
  brink:[1360,15877,137.3,.08,-.27],
  plunge:[1366.4,15643,41.8,Math.PI,.053],
  ribbon:[1393,15710,171,Math.PI,-.31],
  sand:[-1065,-8746,85.45,-.06,-.071],
  arch:[-1083,-8970,109,-.06,-.08],
  bloom:[439,13999,43.21,-.3,-.102],
  meadow:[485.731,14150,48.1,-.3,-.217],
  ice:[-8625,10395,1347,-.36,-.17],
  ridge:[-7665.75,11087.35,1929.435,-.12,-.225],
  slot:[5420,-11300,102,.57,.06],
  ravine:[5525,-11434,232,.57,-.05],
  reef:[-700,1886,24,-1.14,-.094],
  isle:[-615,2372,183,-.06,-.12],
  bay:[-1368,2017,17.4,1.192,-.13],
  strand:[-1535,3100,13.1,-1.14,-.061],
  tide:[-1547,3157,6.4,-.45,-.19],
  coast:[-1663.2,3975,140.3,.14,-.148]
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(positions);
const [w,h]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const view=process.env.SR_VIEW||'first',quality=process.env.SR_QUALITY||'low';
const id=process.env.SR_ID||'blade',clock=Number(process.env.SR_TIME||5);
const compass=!!process.env.SR_COMPASS,turn=!!process.env.SR_TURN;
const hydro=!!process.env.SR_WASH;
const washCases=hydro?[
  ['idle',0,0,false],['skim',96,0,false],['bank',141,.7,false],['reduced',96,0,true]
]:[['',96,0,!!process.env.SR_REDUCED]];
const poses=turn?[[w,h,'v1'],[h,w,'h'],[w,h,'v2']]:[[w,h,'']];
(async()=>{
  const browser=await launch();
  try{
    const {page:p,errors,snap}=await newPage(browser,w,h,true);
    p.setDefaultTimeout(240000);
    p.on('pageerror',e=>console.error(e.stack));
    p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    const options={map:'wild',zone:'cascade',mode:'free',view,id,quality,reduced:!!process.env.SR_REDUCED};
    await p.evaluate(async ({options,hydro})=>{
      const qa=srReview;qa.freeze();qa.state.settings.audio=false;
      await qa.fly(options);
      if(!qa.session)throw Error(document.querySelector('#menu').innerText);
      const s=qa.session,e=s.encounters;
      e.cargo.length=e.traffic.length=0;e.nextItem=e.nextTraffic=1e8;
      qa.step(2.53,{throttle:hydro?0:1},false);
      // Count actual screen submissions by object. Shadows and reflections
      // may also be submitted when running on the higher quality presets.
      const r=s.review.renderer,issue=r.renderBufferDirect.bind(r);
      s.review.draws=[];
      r.renderBufferDirect=function(camera,scene,geometry,material,object,group){
        if(camera===s.camera){
          const g=geometry,limit=g.index?.count??g.attributes.position.count;
          const n=Math.min(limit,g.drawRange.count)*(object.count??1);
          s.review.draws.push([object.name||object.type,n]);
        }
        return issue(camera,scene,geometry,material,object,group);
      };
    },{options,hydro});
    const rows=[];
    for(const name of names){
      assert(positions[name],'Unknown sample '+name);
      const [x,z,y,az,pitch]=positions[name];
      for(let angle=0;angle<(compass?8:1);angle++){
        for(const [suf,speed,bank,reduced] of washCases)for(const [width,height,mode] of poses){
          if(turn)await p.setViewportSize({width,height});
          const pose={x,y,z,yaw:az+angle*Math.PI/4,pitch,speed,turn:bank,clock,reduced};
          const label=[name,compass?'dir'+angle:'',suf,mode].filter(Boolean).join('-');
          const result=await p.evaluate(async ({pose,mode})=>{
            const qa=srReview,s=qa.session,r=s.review.renderer,gl=r.getContext();
            if(mode)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const f=s.f;
            f.time=pose.clock;f.takeoff=1;f.vertical=f.boost=0;s.options.reduced=pose.reduced;
            qa.seek(pose);
            s.review.draws.length=0;
            qa.draw();
            const surface=s.scene.getObjectByName('waterfall').material.uniforms;
            return {floor:s.world.heightAt(f.x,f.z),water:s.world.waterAt(f.x,f.z),
              wash:surface.wash.value.toArray(),pressure:s.spray.strength,
              camera:s.camera.position.toArray(),rotation:s.camera.quaternion.toArray(),
              fov:s.camera.fov,near:s.camera.near,far:s.camera.far,seed:s.options.seed,
              draws:s.review.draws,calls:r.info.render.calls,triangles:r.info.render.triangles,
              points:r.info.render.points,memory:r.info.memory,glError:gl.getError(),
              buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],altitude:f.alt};
          },{pose,mode});
          assert.equal(result.glError,0);
          if(result.water>100){
            assert(Math.abs(result.wash[0]-result.pressure*(reduced?.33:1))<.002,'upper wake power');
            if(suf&&name==='upper')assert.equal(result.wash[0]>.02,suf!=='idle','upper pressure '+suf);
            if(result.wash[0]>.002)assert.equal(result.wash[3],bank);
          }else assert.equal(result.wash[0],0,'upper wake on other water or dry ground');
          assert(result.altitude>2.49,label+' starts below minimum clearance');
          assert(result.triangles>3000,label+' no surface');
          assert(Math.abs(result.buffer[0]/result.buffer[1]-width/height)<.01,label+' viewport mismatch');
          const row={name:label,...options,width,height,...pose,...result};
          if(mode==='v2'){
            const first=rows[rows.length-2];
            assert.deepEqual(first.camera,result.camera);
            assert.equal(first.fov,result.fov);
          }
          rows.push(row);
          await snap(label);
          fs.writeFileSync(out+'/wilderness.json',JSON.stringify(rows,null,2)+'\n');
          console.log(label,result.triangles,result.calls,result.altitude.toFixed(2),result.buffer);
        }
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
