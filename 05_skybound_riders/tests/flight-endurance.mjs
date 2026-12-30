// Node 24+. Simulate through the actual session, including the character,
// camera, terrain, weather, hazards and effects. Renderer calls stand in for
// the matrix pass only; no rasterization, HUD, audio, WebGL driver, thermal
// load or device FPS measurement. For the browser use tests/flight-cost.cjs.
import * as T from '../vendor/three/three.module.js';
import {createSession} from '../js/engine.js';
import {neutral} from '../js/flight.js';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
globalThis.fetch=async url=>new Response(readFileSync(url));
globalThis.devicePixelRatio=3;
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture({data:new Uint8Array(16),width:2,height:2});
const no=()=>{};
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(16,16)};
const out=process.env.SR_OUT||'/tmp';
const [map='taipei',id='blade',length='600',zone='grove',tier='low']=process.argv.slice(2);
const duration=Number(length);
const dims=[390,844];
const size=[0,0];
const renderer={shadowMap:{},info:{reset:no},renderLists:{dispose:no},initTexture:no,compileAsync:async()=>{},
  domElement:{getBoundingClientRect:()=>({width:dims[0],height:dims[1]})},
  setDrawingBufferSize:(w,h,r)=>{size[0]=Math.floor(w*r);size[1]=Math.floor(h*r);},
  getDrawingBufferSize:v=>v.set(...size),
  setRenderTarget:no,getRenderTarget:()=>null,
  render:(scene,camera)=>{scene.updateMatrixWorld();camera.updateMatrixWorld();}
};
const options={id,map,mode:'free',zone,view:'third',quality:tier,reduced:false,
  departure:0,mapped:map!=='wild',streets:map==='taipei',seed:45291,fitted:true};
const events={},casts={},views=new Set(),samples=[],tick=1/90,rate=30,rows=[];
const session=await createSession(renderer,options,(key,kind)=>{
  events[key]=(events[key]||0)+1;
  if(key==='skyStart')casts[kind]=(casts[kind]||0)+1;
});
const {f,scene}=session;
session.draw(0);
f.setUnlimited(true);
function batch(v){
  const a=v.slice().sort((x,y)=>x-y);
  const q=p=>+(a[Math.ceil(p*a.length)-1]/1000).toFixed(3);
  return {count:a.length,mean:+(a.reduce((n,t)=>n+t,0)/a.length/1000).toFixed(3),p95:q(.95),p99:q(.99),max:q(1),
    over33:a.filter(v=>v>33333).length,over100:a.filter(v=>v>100000).length};
}
const series=[];
let bounds=[Infinity,0],speed=0,turns=0,longest=0,boost=0;
const memory=()=>{const {heapUsed,external,arrayBuffers}=process.memoryUsage();return [heapUsed,external,arrayBuffers].map(n=>+(n/1048576).toFixed(2))};
const start=memory();
assert(process.threadCpuUsage);
for(let i=0;i<duration*rate;i++){
  const time=i/rate;
  const begin=process.threadCpuUsage();
  const view=['third','first','head','third'][Math.floor(time/17)%4];
  views.add(view);options.view=view;
  if(i&&i%(rate*33)===0){dims.reverse();session.resize();turns++;}
  if(time>2.8){
    if(!f.skillCooldown)f.castSkill();
    if(!f.altCooldown)f.castAlt(f.turn);
  }
  const input={...neutral(),burst:time>2.7&&(time%55<49),throttle:1,
    turn:.28*Math.sin(time*.52)+.13*Math.sin(time*1.36),
    pitch:f.y<410?.42:f.y>1980?-.38:.12*Math.cos(time*.73)};
  for(let j=0;j<3;j++)session.step(tick,input);
  session.draw(1/rate,0,.6);
  const elapsed=process.threadCpuUsage(begin);
  samples.push(elapsed.user+elapsed.system);
  assert(Number.isFinite(f.x+f.y+f.z+f.yaw+f.pitch+f.alt+f.speed+f.distance));
  assert.equal(f.energy,100);
  assert.equal(session.goals.end,'');
  bounds=[Math.min(bounds[0],f.y),Math.max(bounds[1],f.y)];
  speed=Math.max(f.speed,speed);
  boost=f.burn?boost+1:0;longest=Math.max(longest,boost);
  if((i+1)%(rate*30)===0||i===duration*rate-1){
    const index=Math.floor(i/(rate*30))*rate*30;
    const row={through:(i+1)/rate,cpu:batch(samples.slice(index)),memory:memory(),pos:[f.x,f.y,f.z].map(Math.round),hits:f.hits};
    series.push(row);console.log(JSON.stringify(row));
  }
}
const end=memory();
const summary={rate,duration,map,id,zone,tier,views:[...views],turns,
  distances:f.distance,peak:Math.round(speed*3.6),bounds,longestBoost:longest/rate,hits:f.hits,picked:f.collected,events,casts,
  start,end,full:batch(samples),warm:batch(samples.slice(2*rate)),series};
assert(f.distance>duration*75);
session.dispose();
assert.equal(scene.children.length,0);
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,[map,zone,id,tier,duration].join('-')+'.json'),JSON.stringify(summary,null,2));
console.log('Fixed-step CPU study only',JSON.stringify(summary.full));
