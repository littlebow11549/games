// Fly each optional free-flight seal using only pilot inputs at the real spawn.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {BIOMES,MAPS} from '../js/config.js';
import {Goals} from '../js/goals.js';
import {Flight,neutral} from '../js/flight.js';
import {Encounters} from '../js/encounters.js';
import {depart} from '../js/soar.js';
import {mappedTaipei} from '../js/cities/geo-city.js';
import {createCity} from '../js/cities/index.js';
import {makeWilderness} from '../js/wild/index.js';
import {translate,langs} from '../js/i18n.js';
const inputs={
  basin:{pitch:.18},xinyi:{pitch:-.66},tamsui:{},
  shanghai:{burst:true,pitch:.34},tokyo:{pitch:.76},hollywood:{turn:1,pitch:.36},
  dunes:{throttle:1},grove:{pitch:.08},cascade:{pitch:.82},frost:{pitch:.45},
  canyon:{turn:1,pitch:.1},isles:{pitch:-.57},shore:{burst:true}
};
const fail=[];
for(const map of MAPS)for(const zone of map==='wild'?BIOMES:['']){
  const seed=45291;
  const world=map==='wild'?makeWilderness('low',zone,null):map==='taipei'?
    await mappedTaipei('low',seed,url=>Uint8Array.from(gunzipSync(readFileSync(url))).buffer):await createCity(map,'low',seed);
  for(const departure of map==='taipei'?[0,1,2]:[0]){
    const options={id:'blade',map,zone,mode:'free',seed,departure,streets:map==='taipei'};
    let count=0;
    const emit=event=>{if(event==='seal')count++};
    const f=new Flight(options.id,world,world.spawn,emit);
    if(options.streets)depart({f,options,world,chase:{}},departure);
    const goals=new Goals(f,world,options,emit),traffic=new Encounters(options,world,emit);
    const key=goals.feat.key;
    for(const lang of langs)assert.notEqual(translate(lang,key+'Feat'),key+'Feat');
    const intent={...neutral(),...inputs[key]};
    let best=0;
    for(let j=0;j<90*20;j++){
      if(key==='isles'){intent.turn=f.time<4?-.48:0;if(f.y<33)intent.pitch=0;}
      const prev={x:f.x,y:f.y,z:f.z};
      f.update(1/90,intent);
      traffic.update(1/90,f,prev);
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
