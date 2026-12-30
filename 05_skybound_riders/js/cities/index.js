import * as THREE from '../../vendor/three/three.module.js';
import {profiles,radius,nearWater} from './profiles.js?v=r54-world';
import {heightField,terrain} from './terrain.js?v=r54-world';
import {cityMaterials} from './materials.js?v=r54-world';
import {colliders} from './colliders.js?v=r54-world';
import {districts} from './districts.js?v=r54-world';
import {beacons} from './architecture.js?v=r54-world';
import {trees} from './trees.js?v=r55-flight';
import {traffic} from './viaducts.js?v=r54-world';
import {taipei} from './taipei.js?v=r54-world';
import {shanghai} from './shanghai.js?v=r54-world';
import {tokyo} from './tokyo.js?v=r54-world';
import {hollywood} from './hollywood.js?v=r54-world';

const maps = {taipei,shanghai,tokyo,hollywood};
export async function createCity(id, quality='medium', seed=19, study=false) {
  let last=performance.now();
  async function yieldIfBusy() {
    if(performance.now()-last<10) return;
    if(globalThis.scheduler?.yield) await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    last=performance.now();
  }
  const profile=profiles[id];
  if(!maps[id]) throw new Error('Unknown city '+id);
  const root=new THREE.Group();
  root.name='SKYBOUND · '+id;
  const mat=await cityMaterials(id,profile,quality,yieldIfBusy);
  const collision=colliders();
  const field=heightField(profile.height);
  const ctx={THREE,study,id,quality,seed:seed|0,root,mat,profile,field,collision,routes:[],lights:[],yieldIfBusy};
  const spawn={...profile.spawn};
  const floor=terrain(ctx);
  await floor.prime(spawn);
  const blocks=districts(ctx);
  await maps[id](ctx);
  await blocks.prime(spawn);
  traffic(ctx);
  beacons(ctx);
  await yieldIfBusy();
  const grove=trees(ctx);
  const places=profile.places.map(p=>({...p}));
  function update({time=0,x,z,reduced=false}) {
    mat.clock.value=reduced?0:time;
    ctx.ferries?.update(mat.clock.value);
    floor.update(x,z);
    blocks.update(x,z);
    grove.update(x,z);
  }
  function probe(x,y,z,r=1) {
    const a=collision.probe(x,y,z,r),b=blocks.probe(x,y,z,r);
    const hard=b && (!a || b.top>a.top) ? b:a;
    return hard || ctx.ferries?.probe(x,y,z,r) || (y-r<=1490 ? grove.probe(x,y,z,r):null);
  }
  function dispose() {
    root.removeFromParent();
    blocks.dispose();
    grove.dispose();
    root.traverse(o=>{
      o.geometry?.dispose();
      o.material?.dispose();
    });
    mat.atlas.dispose();
    collision.clear();
    root.clear();
  }
  update(spawn);
  return {root,radius,crossings:ctx.crossings,spawn,places,heightAt:field.heightAt,nearWater:(x,z,r)=>nearWater(id,x,z,r),probe,update,dispose};
}
