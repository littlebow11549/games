// Film real production HUD + WebGL frames. SR_TREE can be an unmodified old
// checkout of the game (including tests/browser.cjs) for before/after runs.
// Use SR_OUT=... SR_FPS=30 node tests/reel-r54.cjs [names ...]. No interpolation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const harness=path.resolve(process.env.SR_TREE||path.join(__dirname,'..'),'tests/browser.cjs');
const {launch,newPage,origin,out}=require(harness);
const fps=+(process.env.SR_FPS||30),width=+(process.env.SR_W||480),height=+(process.env.SR_H||960);
const quality=process.env.SR_QUALITY||'medium';
const dry=process.env.SR_DRY==='1',trial=process.env.SR_TRIAL==='1';
const shots={
  kick:{map:'taipei',departure:0,id:'blade',length:6.5,flip:3.17,
    input:t=>({throttle:t>.43&&t<1.75||t>3.51&&t<4.14?1:0,
       pitch:t>1.65&&t<2.47?-.38:t>4.5&&t<5.66?.38:0,
       turn:t>1.33&&t<2.5?.54:t>3.64&&t<4.75?-.63:0,
       burst:t>1.43&&t<2.64||t>4.11&&t<5.72,brake:t>5.91})},
  sand:{zone:'dunes',id:'pilot',length:5.3,pose:{x:-1053,y:72.2922740238,z:-8600,yaw:-.055,pitch:-.02,speed:107,throttle:107},
    input:t=>({pitch:t>1.27&&t<2.48?-.119:0})},
  bloom:{zone:'grove',id:'blade',length:4.8,flip:2.42,pose:{x:442,z:14004,y:42.29,yaw:-.305,pitch:-.04,speed:78,throttle:78},
    input:t=>({pitch:t<2.2?-.019:t<3.07?-.065:t<3.87?-.021:.35,
      turn:t<.44?.064:t<.94?-.072:t<1.49?0:t<1.81?-.056:t<2.21?.067:0,throttle:t>3.2?1:0})},
  surf:{zone:'isles',id:'blade',length:6,pose:{x:-600,z:2830,y:3.1,yaw:0,pitch:0,speed:116,throttle:116},cast:2.4,
    input:t=>({turn:t<.82?0:t<1.94?-.34:t<3?.23:0,throttle:t>.71&&t<2?1:0,burst:t>2.25&&t<3.7,pitch:t>3.3&&t<4.9?.42:0})},
  impact:{zone:'isles',id:'psy',length:4,pose:{x:-590,z:2890,y:51,yaw:0,pitch:-.43,speed:132,throttle:132},
    input:t=>({pitch:t<1.07?-.48:.03,turn:t>1.7?.3:0,throttle:t>1.3?1:0})},
  river:{map:'taipei',departure:2,id:'angel',length:6,cast:1.37,flip:3.5,
    input:t=>({throttle:t<2.5?1:0,burst:t>1.55&&t<2.26,pitch:t>3.25&&t<4.7?.34:0})},
  taipei:{map:'taipei',departure:1,id:'blade',length:6,cast:1.06,
    input:t=>({throttle:1,turn:t>2.4&&t<2.9?-.24:0,pitch:t>2.07&&t<3.7?.36:0})},
  shanghai:{map:'shanghai',id:'psy',length:5,cast:2.54,
    input:t=>({throttle:t>1?1:0,turn:t>.83&&t<1.55?-.166:t>2&&t<2.68?.16:0,pitch:t>3?.27:.03})},
  tokyo:{map:'tokyo',id:'pilot',length:5,cast:2.4,
    input:t=>({throttle:t>.8?1:0,pitch:t>2.1?.28:.045,turn:t>.38&&t<.83?.175:t>3.6?.26:0})},
  hollywood:{map:'hollywood',id:'armor',length:5.5,cast:2.45,
    input:t=>({turn:t>3.45?-.44:0,pitch:t>3.26?.254:0,throttle:t>2.6?1:0})},
  bridge:{map:'shanghai',departure:2,id:'angel',length:6,flip:3.24,
    input:t=>({turn:t>4.9?-.27:0,burst:t>1.78&&t<2.96,pitch:t>4.75?.42:0})},
  bay:{map:'tokyo',departure:2,id:'pilot',length:7,view:'first',flip:3.9,
    input:t=>({throttle:t<4?1:0,pitch:t>5.7?.38:0})},
  pier:{map:'hollywood',departure:2,id:'armor',length:7,cast:2.05,
    input:t=>({throttle:t>1&&t<3.7?1:0,pitch:t>3.8?.226:0})},
  city:{map:'hollywood',departure:3,id:'armor',length:6,flip:3.12,
    input:t=>({turn:t>2.46?.36:0,pitch:t<2.4?-.13:.2,burst:t>.9&&t<2.2})},
  tower:{map:'tokyo',departure:1,id:'psy',length:5,cast:1.15,
    input:t=>({throttle:t>2?1:0,pitch:t>.93?.21:0,turn:t>3.4?-.33:0})},
  dunes:{id:'pilot',length:4,cast:2.67,input:t=>({throttle:1,pitch:t>2.44?.066:0,turn:0})},
  grove:{id:'angel',length:4,cast:2.45,input:t=>({throttle:1,pitch:.041,turn:t>2.48?.15:0})},
  cascade:{id:'blade',length:5.5,cast:2.72,input:t=>({throttle:1,pitch:t>2.54?.472:.012})},
  frost:{id:'angel',length:4,cast:2.36,input:t=>({throttle:1,pitch:-.342,turn:t>2.38?-.255:0})},
  canyon:{id:'psy',length:4,cast:2.43,input:t=>({throttle:1,pitch:-.055,turn:t>2.52?.29:0})},
  isles:{id:'armor',length:4.5,cast:2.4,input:t=>({throttle:1,pitch:t>3.21?.27:-.238,turn:t>2.81?-.43:0})},
  shore:{id:'pilot',length:4,cast:2.36,input:t=>({throttle:1,pitch:-.192,turn:t>2.9?.26:0})}
};
module.exports={shots};
function encode(file){
 const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264',
    '-threads','2','-preset','veryfast','-crf','12','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
 const done=new Promise((resolve,reject)=>proc.on('close',code=>code?reject(Error('Encode '+code)):resolve()));
 return {append:bytes=>new Promise((resolve,reject)=>proc.stdin.write(bytes,err=>err?reject(err):resolve())),
   close(){proc.stdin.end();return done;}};
}
async function record(browser,key){
 const spec=shots[key];assert(spec,key);
 const map=spec.map||'wild',zone=spec.zone||(!spec.map?key:'dunes');
 const o={id:spec.id,departure:spec.departure||0,view:spec.view||'third',mode:'free',quality,map,zone,reduced:false};
 const n=Math.round(spec.length*fps),rows=[],initial=Date.now();
 const folder=path.join(out,key);fs.mkdirSync(folder,{recursive:true});
 const {page,errors}=await newPage(browser,width,height,true);
 page.setDefaultTimeout(420000);
 page.on('pageerror',e=>console.error(e.stack));
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-1200));});
 let stream;
 try{
  await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await page.locator('.title-stack').waitFor();
  const meta=await page.evaluate(async({o,pose})=>{
    srReview.freeze();
    // The GPU may take longer than a film frame. Record the unmodified
    // event stream here and render the same game's audio graph against
    // simulation timestamps later, rather than recording wall-clock gaps.
    srReview.state.settings.audio=false;
    window.eventsForFilm=[];
    const audio=srReview.sound;
    if(audio){
      const play=audio.play.bind(audio);
      audio.play=(event,key,goals)=>{
        eventsForFilm.push({event,key,index:goals?.index,gates:goals?.gates?.length});
        return play(event,key,goals);
      };
    }
    srReview.state.pick.departure=o.departure;
    window.mixFor=(await import('./js/soar.js')).airMix;
    await srReview.fly(o);
    if(!srReview.session)throw Error('No flight');
    const {f,rider,options,review:{renderer:r}}=srReview.session;
    if(rider.body.name!==o.id+' • AR-122')throw Error('Missing AR-122 '+o.id);
    if(pose){
      // One fixed, disclosed low pass at the same pose in both builds.
      // Advance past takeoff, then let the regular integrator take over.
      srReview.step(2.44,{},false);
      srReview.seek(pose);
      srReview.draw();
    }
    if(pose)eventsForFilm.length=0;
    await document.fonts.ready;
    const gl=r.getContext(),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    return {gpu,version:(await import('./js/config.js')).VERSION,actor:rider.body.name,seed:options.seed,
      initial:{x:f.x,y:f.y,z:f.z,yaw:f.yaw,time:f.time},size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
  },{o,pose:spec.pose});
  if(!dry&&!trial)stream=encode(folder+'/capture.mp4');
  const start=Date.now();
  for(let i=0;i<n;i++){
    const intent=spec.input(i/fps);
    const cast=i===Math.round(spec.cast*fps),flip=i===Math.round(spec.flip*fps);
    if(cast)await page.keyboard.press('f');
    if(flip)await page.keyboard.press('v');
    const sample=(key==='kick'&&[14,18,46,60,78,109,125,152,173,184].includes(i))||i===0||i===n-1||i%Math.round(fps*.9)===0||cast||flip;
    const draw=!dry&&(!trial||sample);
    const row=await page.evaluate(({intent,draw,fps})=>{
      srReview.step(1/fps,intent,draw);
      const {f,options,review:{renderer:r},spray}=srReview.session;
      const {time,x,y,z,alt,speed,hits,turn,roll,vertical,boost,skillTime,boom}=f;
      return {time,x,y,z,alt,speed,hits,turn,roll,vertical,boost,skillTime,boom,mix:mixFor(f),air:f.flow||f.breeze,events:eventsForFilm.splice(0),
        water:spray?{water:spray.water,turn:spray.turn,strength:spray.strength,serial:spray.serial,speed:spray.speed,impact:spray.impact}:null,
        view:options.view,triangles:r.info.render.triangles,calls:r.info.render.calls};
    },{intent,draw,fps});
    if(cast)assert(row.skillTime>0,'Skill '+key+' '+i);
    rows.push({...row,intent,cast,flip});
    if(draw){
      const bytes=await page.screenshot({type:'jpeg',quality:97,timeout:150000});
      if(sample)fs.writeFileSync(folder+'/'+String(i).padStart(3,'0')+'.jpg',bytes);
      if(stream)await stream.append(bytes);
    }
    assert.deepEqual(errors,[]);
    if(i%(3*fps)===0)console.log(key,i,Math.round(row.alt),Math.round(row.speed),row.hits,Date.now()-start);
  }
  const hits=rows.at(-1).hits,wet=Math.max(...rows.map(e=>e.water?.strength||0));
  fs.writeFileSync(folder+'/flight.json',JSON.stringify({key,n,width,height,fps,...meta,options:o,rows},null,2)+'\n');
  console.log(key,'n',n,'hits',hits,'wet',wet.toFixed(3),'ms',Date.now()-initial);
 }finally{if(stream)await stream.close();await page.context().close();}
}
if(require.main===module)(async()=>{
 const b=await launch();
 try{for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(shots))await record(b,key);}
 finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
