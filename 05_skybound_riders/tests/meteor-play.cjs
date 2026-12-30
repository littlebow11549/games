// SR_OUT=... node tests/meteor-play.cjs [taipei|tokyo|shanghai]
// Production camera and event logic. Only the launch pose, reserve and
// opportunity bag are fixed. Suppress GPU work between the requested frames.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {launch,newPage,origin,out}=require('./browser.cjs');
const map=process.argv[2]||'taipei',on=process.env.SR_METEOR_OFF!=='1';
const quality=process.env.SR_METEOR_QUALITY||'low',view=process.env.SR_METEOR_VIEW||'third';
const reduced=process.env.SR_METEOR_REDUCED==='1';
const size=process.env.SR_METEOR_WIDE?[844,390]:[390,844];
const wanted=(process.env.SR_METEOR_FRAMES||'24,39,54,72,84,96,98,99,101,104,106,112').split(',').map(Number);

async function run(){
  const browser=await launch();
  try{
    const {page,errors}=await newPage(browser,...size,true);
    page.setDefaultTimeout(360000);
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-1100));});
    await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant'+(on?'&art=celestial':''));
    await page.locator('.title-stack').waitFor();
    const options={id:'blade',mode:'free',map,departure:0,zone:'dunes',quality,view,reduced};
    const meta=await page.evaluate(async options=>{
      const a=srReview;
      a.freeze();
      a.state.settings.audio=false;
      const notes=[],play=a.sound.play.bind(a.sound);
      a.sound.play=(event,key,g)=>{notes.push({event,key});return play(event,key,g);};
      let links=0;
      const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram;
      proto.linkProgram=function(...args){links++;return link.apply(this,args);};
      await a.fly(options);
      const s=a.session,{events,encounters,f,camera:c}=s;
      a.step(6,{pitch:.7},false);a.step(1,{},false);
      a.seek({x:0,y:1190,z:4200,yaw:.04,pitch:0,speed:104,throttle:104});
      f.turn=f.roll=f.vertical=0;f.energy=48;
      encounters.scan(f);
      events.pool=['comet'];events.last='';events.next=f.time+.22;
      a.draw();
      await document.fonts.ready;
      notes.length=0;
      const m=s.scene.getObjectByName('sky-comet');
      const r=s.review.renderer,gl=r.getContext(),draw=r.render.bind(r);
      let visible=true,start=-1,won=-1;
      const fromLoad=links;
      r.render=(...args)=>{if(visible)return draw(...args);};
      const clamp=x=>Math.max(-1,Math.min(1,x));
      window.flyFrame=({i,paint})=>{
        const v={},e=events.active;
        if(e){
          if(e.kind!=='comet')throw Error('Unexpected '+e.kind);
          if(start<0)start=i;
          if((i-start)/30>.43){
            const p=e.targets[0],x=p.x-f.x,z=p.z-f.z;
            const turn=Math.atan2(x,-z)-f.yaw;
            v.turn=clamp(Math.atan2(Math.sin(turn),Math.cos(turn))*2.12);
            v.pitch=clamp(Math.atan2(p.y-f.y,Math.hypot(x,z)));
          }
        }
        visible=paint;a.step(1/30,v,true);
        if(notes.some(n=>n.event==='skyWin'))won=i;
        if(notes.some(n=>n.event==='skySkip'))throw Error('Opportunity missed');
        const active=events.active;
        return {i,intent:v,time:f.time,x:f.x,y:f.y,z:f.z,speed:f.speed,hits:f.hits,
          shield:f.effects.shield,won,events:notes.splice(0),warning:!!encounters.warning,
          edge:!!f.edgeWarning,hit:f.hit,visible:m.visible&&m.parent.visible,
          e:active?{kind:active.kind,duration:active.duration,left:active.left,sign:active.sign,
            a:active.a,b:active.b,targets:active.targets}:null,receipt:events.cometHit,
          camera:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),
            fov:c.fov,aspect:c.aspect,near:c.near,far:c.far},
          render:paint?{calls:r.info.render.calls,triangles:r.info.render.triangles,
            newPrograms:links-fromLoad,error:gl.getError()}:null};
      };
      return {seed:s.options.seed,actor:s.rider.body.name,material:m.material.type,programs:fromLoad,
        buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)};
    },options);
    assert.equal(meta.material,on?'ShaderMaterial':'MeshBasicMaterial');
    const rows=[];
    for(let i=0;i<181;i++){
      const paint=wanted.includes(i);
      const row=await page.evaluate(args=>flyFrame(args),{i,paint});
      rows.push(row);assert.equal(row.hits,0);
      if(paint){
        assert.equal(row.render.error,0);
        await page.screenshot({path:path.join(out,String(i).padStart(3,'0')+'.jpg'),
          type:'jpeg',quality:97,timeout:160000});
      }
      if(row.won>=0&&i-row.won>=27)break;
    }
    assert.deepEqual(errors,[]);
    const awards=rows.flatMap(r=>r.events).filter(e=>e.event==='skyWin');
    assert.equal(awards.length,1);
    const won=rows.at(-1).won;
    assert(won>0&&rows[won].receipt?.time>0);
    assert.equal(rows.at(-1).visible,false);
    assert.equal(rows[won].visible,on);
    const links=Math.max(...rows.map(r=>r.render?.newPrograms||0));
    fs.writeFileSync(path.join(out,'camera.json'),JSON.stringify({map,on,options,size,meta,rows})+'\n');
    console.log(JSON.stringify({map,on,quality,view,reduced,size,won,awards,links,frames:rows.length,errors}));
  }finally{await browser.close();}
}

run().catch(err=>{console.error(err);process.exitCode=1;});
