// Fly each optional free-flight seal using only pilot inputs at the real spawn.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {BIOMES,MAPS} from '../js/config.js';
import {Goals} from '../js/goals.js';
import {Flight,neutral} from '../js/flight.js';
import {Encounters} from '../js/encounters.js';
import {depart} from '../js/soar.js';
import {mappedCity} from '../js/cities/geo-city.js';
import {makeWilderness} from '../js/wild/index.js';
import {translate,langs} from '../js/i18n.js';
const inputs={
  basin:{pitch:.18},xinyi:{pitch:-.66},tamsui:{},
  shanghai:{burst:true,pitch:.34},tokyo:{pitch:.76,throttle:1},hollywood:{turn:1,pitch:.36},
  dunes:{throttle:1},grove:{pitch:.08},cascade:{pitch:.82},frost:{pitch:.45},
  canyon:{turn:1,pitch:.1},isles:{pitch:-.57},shore:{burst:true}
};
const fail=[];
for(const map of MAPS)for(const zone of map==='wild'?BIOMES:['']){
  const seed=45291;
  const world=map==='wild'?makeWilderness('low',zone,null):await mappedCity(map,'low',seed,url=>Uint8Array.from(gunzipSync(readFileSync(url))).buffer);
  for(const departure of map==='taipei'?[0,1,2]:[0]){
    const options={id:'blade',map,zone,mode:'free',seed,departure,mapped:map!=='wild',streets:map==='taipei'};
    let count=0;
    const emit=event=>{if(event==='seal')count++};
    const f=new Flight(options.id,world,world.spawn,emit);
    if(options.mapped)depart({f,options,world,chase:{}},departure);
    const goals=new Goals(f,world,options,emit),traffic=new Encounters(options,world,emit);
    const key=goals.feat.key;
    if(key==='grove'){
      // 25 m pickup collects turbo 11 ticks earlier than the legacy 15 m
      // pass. Keep the original input as a near miss: the last sample is
      // above 55 m, so a rounded timer must never award a premature seal.
      const log=[],observe=(event,key)=>log.push([event,key]);
      const probe=new Flight(options.id,world,world.spawn,observe);
      const air=new Encounters(options,world,observe),episode=new Goals(probe,world,options,observe);
      const controls={...neutral(),...inputs[key]};
      let held=0;
      while(probe.time<6.25){
        const prev={x:probe.x,y:probe.y,z:probe.z};
        probe.update(1/90,controls,()=>air.update(1/90,probe,prev));
        episode.update(probe,prev);held=Math.max(held,episode.feat.time);
      }
      assert(log.some(([e,k])=>e==='collect'&&k==='turbo'));
      assert(held>3.98&&held<4&&probe.alt>=55);
      assert(!episode.feat.won&&!log.some(([e])=>e==='seal'));
      console.log('grove near miss',held,probe.alt,'no early award');
    }
    for(const lang of langs)assert.notEqual(translate(lang,key+'Feat'),key+'Feat');
    const intent={...neutral(),...inputs[key]};
    let best=0;
    for(let j=0;j<90*20;j++){
      if(key==='isles'){intent.turn=f.time<4?-.48:0;if(f.y<33)intent.pitch=0;}
      // Level off below the canopy limit on the actual pass, including
      // during a turbo pickup. No pose changes or bonuses forced.
      if(key==='grove'&&f.alt>40)intent.pitch=0;
      const prev={x:f.x,y:f.y,z:f.z};
      f.update(1/90,intent,()=>traffic.update(1/90,f,prev));
      goals.update(f,prev);
      if(j%15===0)world.update(f);
      best=Math.max(best,goals.feat.time);
      if(goals.feat.won&&j%90===89)break;
    }
    console.log(key,'held',best,'of',goals.feat.duration,'hits',f.hits);
    if(count!==1||goals.end||goals.report(f).seal!==key)fail.push(key);
  }
  world.dispose();
}
assert.deepEqual(fail,[]);
