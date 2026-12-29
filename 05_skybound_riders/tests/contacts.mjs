// Adversarial city contacts, independent of the unobstructed start routes.
import assert from 'node:assert/strict';
import {Flight,neutral} from '../js/flight.js';
import {depart} from '../js/soar.js';
import {createCity} from '../js/cities/index.js';
import {tamsui} from '../js/cities/profiles.js';
import {RIDERS} from '../js/config.js';
const world=await createCity('taipei','medium',45291,true);
const dt=1/90,results=[];
try{
  for(const id of RIDERS){
    const f=new Flight(id,world,world.spawn,()=>{});
    const session={world,f,chase:{},options:{map:'taipei',soar:true}};
    for(let a=0;a<16;a++){
      const angle=a*Math.PI/8;
      depart(session,0);
      const z=76+117*Math.cos(angle),x=76-117*Math.sin(angle);
      Object.assign(f,{x,y:221,z,yaw:angle,track:angle,pitch:0,vertical:0});
      f.alt=f.y-f.ground();
      assert.equal(world.probe(x,f.y,z,1.6),null);
      let inside=0,closest=1e9;
      for(let k=0;k<270;k++){
        f.update(dt,neutral());
        if(world.probe(f.x,f.y,f.z,1.599))inside++;
        closest=Math.min(closest,Math.hypot(f.x-76,f.z-76));
      }
      const departure=Math.hypot(f.x-76,f.z-76);
      results.push({id,a,inside,closest,departure,hits:f.hits});
    }
    // Deliberate upward pressure under the deck must not warp to its top.
    depart(session,2);
    const x=tamsui(320);
    Object.assign(f,{x,y:17.73,z:325,yaw:0,track:0,pitch:.5,vertical:32});
    f.alt=f.y-f.ground();
    let under=0;
    for(let k=0;k<72;k++){
      f.update(dt,{...neutral(),pitch:1});
      if(f.z>311){
        under++;
        assert(f.y<=17.901,id+' above deck clearance');
        assert.equal(world.probe(f.x,f.y,f.z,1.599),null);
      }
    }
    assert(under>8&&f.z<311&&f.hits===1,id+' failed passage under arch');
    // A steering command in either direction must cancel wall assistance.
    for(const turn of [-1,1]){
      depart(session,0);
      f.slideSide=-turn;f.slideTime=.49;
      f.update(dt,{...neutral(),turn});
      assert(f.turn*turn>0);
    }
    depart(session,1);
    assert.equal(f.slideSide,0);assert.equal(f.slideTime,0);
  }
  const failed=results.filter(e=>e.inside||e.hits!==1||e.closest<32||e.departure<e.closest+8);
  const hits=results.map(e=>e.hits),inside=results.map(e=>e.inside);
  console.log('contacts',results.length,'failed',failed.length,'hits',Math.min(...hits),Math.max(...hits),'overlap steps',inside.reduce((a,b)=>a+b,0));
  if(failed.length)console.log(JSON.stringify(failed.slice(0,5)));
  if(process.env.SR_DETAIL)console.log(JSON.stringify(results));
  assert(!failed.length);
  console.log('Taipei 101 approaches, arch underside, steering override, departure reset OK');
}finally{world.dispose();}
