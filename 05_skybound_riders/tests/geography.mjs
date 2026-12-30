// SR-06.2. Run from 05_skybound_riders. Use --base to compare the public handmade city.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const from=file=>import(pathToFileURL(resolve('js',file)));
const {Flight,neutral}=await from('flight.js');
const {depart}=await from('soar.js');
const {tamsui}=await from('cities/profiles.js');
const geo=!process.argv.includes('--base');
const files={
  'skybound_riders_map01_paths.bin':'4a75bef506870ef78520657092b2d1557027400d33b30e4c8c60adf8c4f1accf',
  'skybound_riders_map01_relief.bin':'5de18fbcbf6f980bd11aeb46f95ea1eb4f10102ff3a69c8b1fe8d4c210dc150c',
  'skybound_riders_map01_taipei.bin':'d462ca5edff21ba97f78da4a1434c67f45b01671b941d6b49f4af3296bd50e8f'
};
const read=url=>{
  const buffer=readFileSync(url);
  assert.equal(createHash('sha256').update(buffer).digest('hex'),files[url.pathname.split('/').at(-1)]);
  const b=gunzipSync(buffer);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
const world=geo?await (await from('cities/geo-city.js')).mappedTaipei('medium',45291,read):
    await (await from('cities/index.js')).createCity('taipei','medium',45291,true);
const events=[],f=new Flight('blade',world,world.spawn,(type,value)=>events.push({type,value,when:f.time}));
const session={world,f,chase:{},options:{map:'taipei',soar:true}};
const tower=geo?[4017,1144]:[76,76],bridge=geo?[-2493,-910]:[tamsui(320),320];
const round=v=>Math.round(v*1000)/1000;
const pos=()=>[f.x,f.y,f.z].map(round);
const result={geo,quality:'medium',seed:45291,radius:world.radius,step:1/90,
  buildings:world.count,lines:world.routeCount,roads:world.roads,points:[],runs:[]};
const point=(x,y,z,expect)=>{
  const hit=world.probe(x,y,z,1.6);
  result.points.push({p:[x,y,z].map(round),expect,kind:hit?.kind||null,ok:!!hit===expect});
};
try{
  point(tower[0],231,tower[1],true);
  point(tower[0]+47,231,tower[1],false);
  point(bridge[0],13,bridge[1],false);
  point(bridge[0],23,bridge[1],true);
  const launch=(i,name,seconds,stick={},reset)=>{
    depart(session,i);
    if(reset)reset(f);
    const input={...neutral(),...stick};
    events.length=0;
    const start=pos(),samples=[];
    let min=1e9,maxRadius=0,inside=0,maxOverhead=0;
    for(let n=0;n<seconds*90;n++){
      f.update(1/90,input);
      if(n%9===0)world.update(f);
      min=Math.min(min,f.alt);maxRadius=Math.max(maxRadius,Math.hypot(f.x,f.z));
      if(world.probe(f.x,f.y,f.z,1.59))inside++;
      maxOverhead=Math.max(maxOverhead,f.flow.ceiling);
      if(n%45===44)samples.push([...pos(),round(f.alt),round(f.speed)]);
    }
    const edge=name==='east',hit=name==='tower';
    const travel=Math.hypot(f.x-start[0],f.z-start[2]);
    const edgeOK=!edge||events.some(e=>e.type==='edge')&&Math.hypot(f.x,f.z)<Math.hypot(start[0],start[2])-90;
    const riverOK=name!=='span'||maxOverhead>.4;
    const hitOK=hit?f.hits===1&&f.z>tower[1]&&f.y>start[1]+16:f.hits===0;
    const ok=edgeOK&&riverOK&&hitOK&&min>=2.549&&inside===0&&maxRadius<world.radius&&travel>(hit?30:60);
    result.runs.push({name,ok,start,end:pos(),seconds,travel:round(travel),hits:f.hits,inside,
      min:round(min),maxRadius:round(maxRadius),overhead:round(maxOverhead),edgeOK,riverOK,hitOK,events:events.slice(),samples});
  };
  launch(0,'high',10);
  launch(1,'dive',10);
  launch(2,'span',8);
  launch(0,'left',3,{pitch:.44,turn:-1,throttle:1});
  launch(0,'right',3,{pitch:.44,turn:1,throttle:1});
  launch(0,'east',10,{},r=>{
    Object.assign(r,{x:world.radius-360,z:0,y:1600,yaw:Math.PI/2,track:Math.PI/2,pitch:0,vertical:0});
    r.alt=r.y-r.ground();
  });
  launch(0,'tower',3,{},r=>{
    Object.assign(r,{x:tower[0],y:221,z:tower[1]+117,yaw:0,track:0,pitch:0,vertical:0});
    r.alt=r.y-r.ground();
  });
  if(geo){
    assert.equal(world.routeCount,32159);
    assert.equal(world.count+world.replacements.replaced,104827);
    assert(world.heightAt(bridge[0],bridge[1])<.5);
    assert.equal(world.heightAt(tower[0],tower[1]),5);
    assert(world.roads.surface>15000&&world.roads.decks>6000&&world.roads.piers>2000);
    assert(world.nearWater(bridge[0],bridge[1],20));
  }
  console.log(JSON.stringify(result,null,2));
  assert(result.points.every(v=>v.ok)&&result.runs.every(v=>v.ok));
}finally{world.dispose();}
