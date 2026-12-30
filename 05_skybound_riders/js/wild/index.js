import * as T from '../../vendor/three/three.module.js';
import { RADIUS, heightAt, wildSpawns, wildSpawn } from './land.js?v=r54-world';
import { buildSurface } from './tiles.js?v=r54-infinity';
import { loadFoliage,makeForest } from './forest.js?v=r54-grove';
import { woodland } from './woodland.js?v=r54-world';
import { Stands } from './stands.js?v=r54-world';
import { waterField } from './spring.js?v=r54-world';
import { makeFalls } from './waterfall.js?v=r54-world';
import { makeRocks } from './rocks.js?v=r54-infinity';

export function makeWilderness(quality,key,weather){
  const root=new T.Group();
  const rocks=makeRocks(root,quality,weather);
  const spawn=wildSpawn(key);
  const places=Object.keys(wildSpawns).map(key=>({key,...wildSpawn(key)}));
  const stands=new Stands();
  return {root,spawn,places,rocks,stands,heightAt,radius:RADIUS,
    probe(x,y,z,r){return rocks.probe(x,y,z,r)||stands.probe(x,y,z,r)||null;},
    update({x,z}){rocks.update(x,z);stands.prune(x,z,20);},
    dispose(){stands.lots.clear();rocks.dispose();root.removeFromParent();}
  };
}
export function createWild(quality,sky,key='dunes'){
  const land=makeWilderness(quality,key,sky.weather);
  const {root,spawn,places,rocks,stands}=land;
  const treeShade=woodland(sky.sun);
  const horizon=sky.sky?.material?.uniforms?.horizon;
  const surface=buildSurface(quality,sky.weather,sky.sun,treeShade,rocks.shade,horizon);
  root.add(surface.root);
  const waterfall=makeFalls(root,quality,sky.weather,sky,surface.floor,rocks.shade.uniforms.rockRelief.value);
  const liquid=waterField(root,heightAt);
  let forest,pending,disposed=false,retryAfter=0;
  function plant(){
    if(!pending)pending=loadFoliage().then(maps=>{
      if(disposed){maps.forEach(m=>m.dispose());return;}
      forest=makeForest(root,quality,maps,stands,treeShade,surface.floor);
    });
    return pending;
  }
  function update(state){
    const {x,z}=state;
    surface.update(x,z,state);
    rocks.update(x,z,state.camera,surface.floor);
    waterfall.update(state);
    if(forest)forest.update(state);
    else if(z> -6650&&!pending&&performance.now()>=retryAfter){
      plant().catch(()=>{pending=null;retryAfter=performance.now()+8000;});
    }
  }
  update(spawn);
  return {
    root,spawn,radius:RADIUS,...liquid,places,update,upperWake:waterfall.upperWake,
    get ready(){return pending;},get forest(){return forest;},
    probe:land.probe,
    dispose(){disposed=true;waterfall.dispose();forest?.dispose();treeShade.dispose();surface.dispose();land.dispose();}
  };
}
