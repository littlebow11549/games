import { prepareSurfaces } from './terrain-art.js';
import { enterZone } from '../core/config.js';
import { prepareRelics } from './relic-art.js';
// Retain native dimensions. Each lossless tile stays under the mobile transfer cap.
import * as THREE from 'three';
const cache = new Map();
const loader = new THREE.ImageLoader();
function image(key) {
  return loader.loadAsync('assets/runtime/pic/bg/endless_war_terrain'+key+'.webp?v='+globalThis.EW.VERSION);
}
async function load(key) {
  if (key === '22_station' || key.startsWith('_district_') || key.startsWith('_walk_')) return image(key);
  const [upper,lower]=await Promise.all([image(key+'_0'),image(key+'_1')]);
  const canvas=document.createElement('canvas');
  canvas.width=upper.width;canvas.height=upper.height+lower.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(upper,0,0);
  ctx.drawImage(lower,0,upper.height);
  return canvas;
}
function request(key) {
  if (!cache.has(key)) cache.set(key,load(key).catch(err=>{
    cache.delete(key);
    console.warn('Terrain texture unavailable: '+key,err);
    return null;
  }));
  return cache.get(key);
}
export async function warmTerrain(id) {
  enterZone(id);
  const keys={
    '1-1':['_sea','11_station'], '1-2':['_sea','12_reactor'],
    '2-1':['_sea','21_port'], '2-2':['_sea','22_station','22_tidal_court']
  }[id]??[];
  const zone=['1-1','1-2','2-1','2-2'].indexOf(id);
  if(zone>=0)keys.push('_district_'+zone,'_walk_'+zone);
  for(const key of cache.keys()) if(!keys.includes(key))cache.delete(key);
  await Promise.all([prepareSurfaces(id), prepareRelics(id), ...keys.map(request)]);
}
export function terrainMap(key) {
  const map=new THREE.Texture();
  map.colorSpace=THREE.SRGBColorSpace;
  if(key==='_sea') map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;
  map.anisotropy=4;
  request(key).then(img=>{if(img){map.image=img;map.needsUpdate=true;}});
  return map;
}
