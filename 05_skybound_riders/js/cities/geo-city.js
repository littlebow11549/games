import * as THREE from '../../vendor/three/three.module.js';
import {geoField} from './geo-field.js';
import {mappedTerrain} from './geo-terrain.js';
import {mappedBlocks} from './geo-blocks.js';
import {roadways} from './geo-roads.js';
import {profiles} from './profiles.js';
import {tower,stadium} from './taipei.js?v=r4.4';
import {cityMaterials} from './materials.js';
import {colliders} from './colliders.js';
import {beacons} from './architecture.js';
import {express,traffic} from './viaducts.js?v=r4.4';
import {trees} from './trees.js?v=r4.4';

export const mappedStarts=[
  {x:4320,y:604,z:2350,yaw:-.656,pitch:-.128,speed:75},
  {x:3942,y:408,z:1726,yaw:0,pitch:-.696,speed:96},
  {x:-2687,y:10.85,z:-714,yaw:.689,pitch:0,speed:68}
];

export async function mappedTaipei(quality='medium',seed=45291,read){
  let last=performance.now();
  async function yieldIfBusy(){
    if(performance.now()-last<13)return;
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    last=performance.now();
  }
  const root=new THREE.Group();
  root.name='Taipei · WGS84 neighbourhoods';
  const field=await geoField(read);
  const profile={...profiles.taipei,key:0xffc782,fill:0x97a8cf,night:.68};
  const mat=await cityMaterials('taipei',profile,quality,yieldIfBusy);
  const collision=colliders();
  const ctx={THREE,id:'taipei',quality,seed,root,mat,profile,collision,field,routes:[],lights:[],
    study:true,mapped:true,yieldIfBusy};
  const floor=mappedTerrain(ctx);
  await yieldIfBusy();
  const blocks=await mappedBlocks(ctx);
  tower(ctx,4017,1144);
  stadium(ctx,3400,175);
  await yieldIfBusy();
  // Zhongxiao Bridge. Direction taken from neighbouring OSM carriageway
  // centrelines. Deck construction, lighting, piers and clearance are illustrative.
  express(ctx,'Zhongxiao · river span',-2493,23,-910,976,-.548,36,'girder');
  const crossings=ctx.routes.slice();
  const roads=await roadways(ctx);
  traffic(ctx);beacons(ctx);
  const grove=trees(ctx);
  const spawn=mappedStarts[0];
  const places=[{key:'101',x:4017,y:551,z:1144},{key:'tamsui',x:-2493,y:91,z:-910}];
  function update({time=0,x,z,reduced=false}){
    mat.clock.value=reduced?0:time;
    floor.update(x,z);
    blocks.update(x,z);roads.update(x,z);
    grove.update(x,z);
  }
  function probe(x,y,z,r=1){
    return collision.probe(x,y,z,r)||grove.probe(x,y,z,r);
  }
  function dispose(){
    root.removeFromParent();blocks.dispose();roads.dispose();grove.dispose();floor.dispose();
    const materials=new Set();
    root.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});
    for(const m of materials)m.dispose();
    mat.atlas.dispose();collision.clear();root.clear();
  }
  update(spawn);
  return {root,radius:11760,spawn,places,departures:mappedStarts,crossings,heightAt:field.heightAt,
    nearWater:field.nearWater,probe,update,dispose,count:blocks.num,routeCount:field.routes,roads:{surface:roads.surface,decks:roads.decks,piers:roads.piers}};
}
