// Run from the repository root with Node 22.12 or newer.
// node 05_skybound_riders/tests/cities.mjs
// Append --timings for a 10 km streaming flight and CPU timings. This excludes WebGL.
import assert from 'node:assert/strict';
import {createCity} from '../js/cities/index.js';
import {profiles,tamsui,la,signal} from '../js/cities/profiles.js';
import {Flight,neutral} from '../js/flight.js';
import {RIDERS} from '../js/config.js';

const expected={
  taipei:['101','xinyi','tamsui','basin'],
  shanghai:['pearl','lujiazui','bund','huangpu'],
  tokyo:['tokyoTower','skytree','tokyoBay','fuji'],
  hollywood:['sign','downtown','freeway','coast']
};

function landmarks(id,city){
  const blocked=(x,y,z)=>{
    const hit=city.probe(x,y,z,1.6);
    assert.equal(hit?.kind,'building',id+' missing collision at '+[x,y,z]);
    assert.ok(Number.isFinite(hit.top));
  };
  const clear=(x,y,z)=>assert.equal(city.probe(x,y,z,1.6),null,id+' blocked at '+[x,y,z]);
  assert.deepEqual(city.places.map(p=>p.key),expected[id]);
  for(const p of city.places){
    assert.equal(city.probe(p.x,p.y,p.z,7),null,p.key+' obstructed');
    assert.ok(p.y-city.heightAt(p.x,p.z)>40,p.key+' near ground');
    assert.ok(Math.hypot(p.x,p.z)<city.radius,p.key+' outside flight area');
  }
  switch(id){
    case 'taipei':
      blocked(76,231,76);
      clear(123,231,76);
      clear(tamsui(320),13,320);   // Underside of arch crossing
      blocked(tamsui(320),23,320);
      break;
    case 'shanghai':
      blocked(-310,277,110);
      clear(210,455,-32);         // Open trapezoid in the SWFC
      blocked(210,489,-32);
      blocked(390,235,134);
      blocked(596,324,46);
      {
        const ferry=city.root.children.find(o=>o.name.startsWith('Huangpu · illuminated ferry'));
        assert.ok(ferry,'Huangpu ferry missing');
        const {x,z}=ferry.position;
        blocked(x,7,z);
        city.update({...city.spawn,time:10});
        assert.ok(Math.hypot(ferry.position.x-x,ferry.position.z-z)>35);
        clear(x,7,z);
        blocked(ferry.position.x,7,ferry.position.z);
      }
      break;
    case 'tokyo':
      blocked(76,151,76);
      blocked(1750,354,-2080);
      clear(-190,15,140);         // Centre of the torii
      blocked(-190,25,140);
      break;
    case 'hollywood': {
      blocked(la.x,251,la.z);
      blocked(1368,34,1368);
      clear(1368,26,1368);        // Gap between two decks
      const x=signal.x-238,z=signal.z-238*.083+2*Math.sin(-238*.025);
      blocked(x,city.heightAt(x,z)+40,z);
      break;
    }
  }
}

function takeoff(id,city,rider){
  const f=new Flight(rider,city,city.spawn,()=>{});
  const input=neutral();
  for(let i=0;i<600 && f.distance<500;i++){
    f.update(1/60,input);
    city.update(f);
    assert.ok(Number.isFinite(f.alt) && f.alt>0);
    assert.equal(f.hits,0,id+' '+rider+' hit during launch');
  }
  assert.ok(f.distance>=500,id+' '+rider+' did not travel 500 m');
}

function coast(id,city){
  let water=0;
  const wet=(x,z)=>city.heightAt(x,z)<0;
  for(let z=-11400;z<11400;z+=201)for(let x=-11400;x<11400;x+=211){
    assert.ok(Number.isFinite(city.heightAt(x,z)));
    if(wet(x,z)){
      assert.ok(city.nearWater(x,z,0),id+' missed surface at '+[x,z]);
      water++;
    }
  }
  assert.ok(water>50,id+' water missing');
  for(let i=0;i<2000;i++) {
    const x=10987*Math.sin(i*132),z=11528*Math.cos(i*.677);
    const r=300+1221*(.5+.5*Math.sin(i*2.94));
    if(city.nearWater(x,z,r))continue;
    for(let j=0;j<24;j++){
      assert.equal(wet(x+r*Math.sin(j*.262),z+r*Math.cos(j*.262)),false,
        id+' missed water in reflection radius at '+[x,z,r]);
    }
  }
}

function timings(id,city){
  const steps=[],batches=[];
  for(let i=0;i<1480;i++){
    const x=city.spawn.x+Math.sin(i*.009)*1150,z=city.spawn.z-i*7,y=132+74*Math.sin(i*.018);
    const t=performance.now();
    city.update({x,y,z,time:i/60});
    const b=performance.now();
    for(let k=0;k<80;k++) city.probe(x,y,z-k*4,1.6);
    steps.push(b-t);
    batches.push(performance.now()-b);
  }
  function summary(rows){
    rows.sort((a,b)=>a-b);
    return [.5,.95,.99,1].map(q=>+rows[Math.floor(q*(rows.length-1))].toFixed(3));
  }
  console.log(id,'CPU ms [p50, p95, p99, max] update',summary(steps),'80 probes',summary(batches));
}

assert.deepEqual(Object.keys(profiles).sort(),Object.keys(expected).sort());
for(const id of Object.keys(expected)){
  for(const quality of ['low','medium','high']){
    const city=await createCity(id,quality,19);
    try{
      landmarks(id,city);
      for(const rider of RIDERS)takeoff(id,city,rider);
      if(quality==='medium'){
        coast(id,city);
        if(process.argv.includes('--timings'))timings(id,city);
      }
    }finally{
      city.dispose();
    }
    assert.equal(city.root.children.length,0);
  }
  console.log(id,'OK · 3 quality levels ×',RIDERS.length,'riders');
}
