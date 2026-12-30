import * as THREE from '../../vendor/three/three.module.js';
import {sunsetHorizon} from './geo-sun.js?v=r52-ar122';
import {geoField} from './geo-field.js?v=r52-ar122';
import {riverDetails} from './geo-river.js?v=r52-ar122';
import {mappedTerrain} from './geo-terrain.js?v=r52-ar122';
import {mappedBlocks} from './geo-blocks.js?v=r52-ar122';
import {roadways} from './geo-roads.js?v=r52-ar122';
import {profiles} from './profiles.js?v=r52-ar122';
import {tower,stadium} from './taipei.js?v=r52-ar122';
import {cityMaterials} from './materials.js?v=r52-ar122';
import {colliders} from './colliders.js?v=r52-ar122';
import {beacons} from './architecture.js?v=r52-ar122';
import {express,traffic} from './viaducts.js?v=r52-ar122';
import {trees} from './trees.js?v=r52-ar122';

export const mappedStarts=[
  {x:4320,y:604,z:2350,yaw:-.656,pitch:-.128,speed:75},
  {x:3942,y:408,z:1726,yaw:0,pitch:-.696,speed:96},
  {x:-2687,y:10.85,z:-714,yaw:.689,pitch:0,speed:68}
];

export async function mappedTaipei(quality='medium',seed=45291,read,signal){
  let last=performance.now();
  async function yieldIfBusy(){
    signal?.throwIfAborted?.();
    if(performance.now()-last<13)return;
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    last=performance.now();
  }
  const root=new THREE.Group();
  root.name='Taipei · WGS84 neighbourhoods';
  const field=await geoField(read,signal);
  signal?.throwIfAborted?.();
  const profile={...profiles.taipei,key:0xffc782,fill:0x97a8cf,night:.68};
  const materials=await cityMaterials('taipei',profile,quality,yieldIfBusy);
  const horizon=sunsetHorizon(field.extent,profile.sun);
  const mat={...materials,shader(...args){
    const shader=materials.shader(...args);
    shader.uniforms.skyline={value:horizon.texture};
    return shader;
  }};
  const collision=colliders();
  const ctx={THREE,id:'taipei',quality,seed,root,mat,profile,collision,field,routes:[],lights:[],
    study:true,mapped:true,horizon,yieldIfBusy};
  const floor=mappedTerrain(ctx);
  await yieldIfBusy();
  const blocks=await mappedBlocks(ctx);
  // The custom landmarks replace the source footprints.
  horizon.footprint(4017,1144,70,70,Math.cos(.53),Math.sin(.53),453);
  horizon.footprint(4076,1139,113,140,1,0,33);
  horizon.footprint(3400,175,170,160,1,0,62);
  await horizon.bake(yieldIfBusy);
  tower(ctx,4017,1144);
  stadium(ctx,3400,175);
  await yieldIfBusy();
  // Zhongxiao Bridge. Direction taken from neighbouring OSM carriageway
  // centrelines. Deck construction, lighting, piers and clearance are illustrative.
  express(ctx,'Zhongxiao · river span',-2493,23,-910,976,-.548,36,'girder');
  const banks=riverDetails(ctx);
  const crossings=ctx.routes.slice();
  const roads=await roadways(ctx);
  traffic(ctx);beacons(ctx);
  const grove=trees(ctx);
  const spawn=mappedStarts[0];
  const places=[{key:'101',x:4017,y:551,z:1144},{key:'tamsui',x:-2493,y:91,z:-910}];
  function update({time=0,x,z,camera,reduced=false}){
    mat.clock.value=reduced?0:time;
    floor.update(x,z,camera);
    blocks.update(x,z,camera);roads.update(x,z,camera);banks?.(camera);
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
    horizon.texture.dispose();mat.atlas.dispose();collision.clear();root.clear();
  }
  update(spawn);
  return {root,radius:11760,spawn,places,departures:mappedStarts,crossings,heightAt:field.heightAt,
    nearWater:field.nearWater,probe,update,dispose,count:blocks.num,routeCount:field.routes,roads:{surface:roads.surface,decks:roads.decks,piers:roads.piers}};
}
