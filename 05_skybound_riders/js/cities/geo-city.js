import * as THREE from '../../vendor/three/three.module.js';
import {sunsetHorizon} from './geo-sun.js?v=r54-world';
import {geoField} from './geo-field.js?v=r54-world';
import {riverDetails} from './geo-river.js?v=r55-flight';
import {mappedTerrain} from './geo-terrain.js?v=r55-flight';
import {mappedBlocks} from './geo-blocks.js?v=r55-flight';
import {roadways} from './geo-roads.js?v=r55-flight';
import {profiles} from './profiles.js?v=r54-world';
import {tower,stadium} from './taipei.js?v=r54-world';
import {cityMaterials} from './materials.js?v=r54-world';
import {colliders} from './colliders.js?v=r54-world';
import {beacons} from './architecture.js?v=r54-world';
import {express,traffic} from './viaducts.js?v=r54-world';
import {trees} from './trees.js?v=r55-flight';

import {cities} from '../atlas/cities.js?v=r54-world';
import {parcels} from './parcels.js?v=r54-world';
import {taiwanSites,taiwanExtras,taiwanPaving} from './landmarks/taiwan-sites.js?v=r54-world';

export const mappedStarts=cities.taipei.starts;
export const mappedTaipei=(...args)=>mappedCity('taipei',...args);

export async function mappedCity(id,quality='medium',seed=45291,read,signal){
  const city=cities[id],taipei=id==='taipei';
  const custom=parcels(id,taipei?[...taiwanSites,...taiwanExtras]:city.places,taipei?taiwanPaving:[]);
  let last=performance.now();
  async function yieldIfBusy(){
    signal?.throwIfAborted?.();
    if(performance.now()-last<13)return;
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    last=performance.now();
  }
  const root=new THREE.Group();
  root.name=id+' · WGS84 neighbourhoods';
  const field=await geoField(read,signal,id);
  signal?.throwIfAborted?.();
  const profile=taipei?{...profiles.taipei,key:0xffc782,fill:0x97a8cf,night:.68}:profiles[id];
  const materials=await cityMaterials(id,profile,quality,yieldIfBusy);
  const horizon=sunsetHorizon(field.extent,profile.sun);
  const mat={...materials,shader(...args){
    const shader=materials.shader(...args);
    shader.defines.SURVEY_SPAN=(field.extent*2).toFixed(1);
    shader.uniforms.skyline={value:horizon.texture};
    return shader;
  }};
  const collision=colliders();
  const ctx={THREE,id,custom,quality,seed,root,mat,profile,collision,field,routes:[],lights:[],
    study:true,mapped:true,horizon,yieldIfBusy};
  const floor=mappedTerrain(ctx);
  await yieldIfBusy();
  const blocks=await mappedBlocks(ctx);
  if(taipei){
    horizon.footprint(4017,1144,70,70,Math.cos(.53),Math.sin(.53),453);
    horizon.footprint(4076,1139,113,140,1,0,33);
    horizon.footprint(3400,175,170,160,1,0,62);
  }
  custom.shadow(horizon,field);
  await horizon.bake(yieldIfBusy);
  let banks,landmarks;
  if(taipei){
    tower(ctx,4017,1144);
    stadium(ctx,3400,175);
    await yieldIfBusy();
    express(ctx,'Zhongxiao · river span',-2493,23,-910,976,-.548,36,'girder');
    banks=riverDetails(ctx);
    const {buildTaiwan}=await import('./landmarks/taiwan.js?v=r54-world');
    landmarks=await buildTaiwan(ctx);
  }else{
    const {buildLandmarks}=await import('./landmarks/index.js?v=r54-world');
    landmarks=await buildLandmarks(ctx);
  }
  const crossings=ctx.routes.slice();
  const roads=await roadways(ctx);
  const scrub=id==='hollywood'?(await import('./chaparral.js?v=r54-world')).chaparral(ctx):null;
  traffic(ctx);beacons(ctx);
  const grove=trees(ctx);
  const spawn=city.courseStart||city.starts[0];
  const places=city.places.map(({key,x,y,z})=>({key,x,y,z}));
  function update(view){
    const {time=0,x,z,camera,reduced=false}=view;
    landmarks.update(view);scrub?.update(view);
    mat.clock.value=reduced?0:time;
    floor.update(x,z,camera);
    grove.update(x,z,camera);
    blocks.update(x,z,camera);roads.update(x,z,camera,grove);banks?.(camera);
  }
  function probe(x,y,z,r=1){
    return collision.probe(x,y,z,r)||grove.probe(x,y,z,r);
  }
  function dispose(){
    root.removeFromParent();landmarks.dispose();blocks.dispose();roads.dispose();grove.dispose();floor.dispose();
    const materials=new Set();
    root.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});
    for(const m of materials)m.dispose();
    horizon.texture.dispose();mat.atlas.dispose();collision.clear();root.clear();
  }
  update(spawn);
  return {root,radius:city.base.span*.5,spawn,places,departures:city.starts,crossings,heightAt:field.heightAt,
    nearWater:field.nearWater,waterAt:(x,z)=>field.heightAt(x,z)<0?0:null,
    probe,update,dispose,count:blocks.num,sourceCount:field.count,replacements:custom.stats,routeCount:field.routes,roads:{surface:roads.surface,decks:roads.decks,piers:roads.piers}};
}
