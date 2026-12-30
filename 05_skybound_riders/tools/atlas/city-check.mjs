// Check against real game worlds, independent of the build-time rendering code.
// node tools/atlas/city-check.mjs [taipei shanghai tokyo hollywood]
import assert from 'node:assert/strict';
import {cities} from '../../js/atlas/cities.js';
import {mappedCity} from '../../js/cities/geo-city.js';
import {Goals} from '../../js/goals.js';
import {Flight} from '../../js/flight.js';
import {readGeo} from './city-data.mjs';

for(const [map,chart] of Object.entries(cities)){
  if(process.argv.length>2&&!process.argv.slice(2).includes(map))continue;
  const world=await mappedCity(map,'low',45291,readGeo);
  try{
    assert.equal(chart.base.span,world.radius*2);
    assert.deepEqual(chart.starts,world.departures||[world.spawn]);
    assert.deepEqual(chart.courseStart||chart.starts[0],world.spawn);
    assert.deepEqual(chart.places.slice(0,world.places.length).map(({key,x,y,z})=>({key,x,y,z})),world.places);
    assert(chart.places.length>=10);
    assert.equal(chart.places.length,new Set(chart.places.map(p=>p.key)).size);
    for(const p of chart.places){
      assert(Math.hypot(p.x,p.z)<world.radius);
      if(p.label)assert.equal(p.label.filter(Boolean).length,3);
      world.update(p);
      const floor=world.heightAt(p.x,p.z);
      assert(p.y>floor+15,p.key+' terrain');
      if(p.kind==='water')assert(floor<=0);
      assert(!world.probe(p.x,p.y,p.z,8),p.key+' structure');
    }
    const flight=new Flight('pilot',world,world.spawn,()=>{});
    const {gates}=new Goals(flight,world,{mode:'race',map,zone:''},()=>{});
    assert.equal(gates.length,8);
    const {x,z,span}=chart.detail;
    const margin=p=>span*.5-Math.max(Math.abs(p.x-x),Math.abs(p.z-z));
    const gateMargin=Math.min(...gates.map(margin)),rimMargin=Math.min(...gates.map(g=>margin(g)-g.r));
    assert(rimMargin>span*.065);
    assert(margin(chart.starts[0])>span*.058);
    assert(chart.starts.every(p=>Math.hypot(p.x,p.z)<world.radius-300));
    console.log(map,chart.places.length,'places',chart.starts.length,'starts',gates.length,
      'gates',gateMargin,'min margin',rimMargin,'min rim margin');
  }finally{
    world.dispose();
  }
}
