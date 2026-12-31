// One identity across route previews, encounters, difficulty tiers and side rooms.
// Never key off the background or the side battle's scaled combat stage.
import {DUNGEONS} from './dungeons.js?v=20261215-R3.3';
import {ROAD_MONSTERS} from './road-monsters.js?v=20261231-monsters1';

const airborne = new Set(['沉鐘潮鰩','井底弦蛾','空鳴繭母','逆行星傀','晷面遊靈','蝕星天儀',
  '鏡沼鷺王','纜風翼蜥','斷索風隼','垂索鐘蝠','沉月鐘靈','日輪哨衛']);
const byName = new Map();
for (const district of DUNGEONS) {
  [...district.mobs,district.bossName].forEach((name,i)=>{
    const id=district.id+'-'+['a','b','boss'][i];
    byName.set(name,Object.freeze({id,name,boss:i===2,airborne:airborne.has(name),
      url:new URL('../assets/runtime/pic/monsters-art10/'+id+'.webp',import.meta.url).href}));
  });
}
for(const entry of ROAD_MONSTERS)byName.set(entry.name,Object.freeze({...entry,boss:false,
  url:new URL('../assets/runtime/pic/monsters-art10-v2/'+entry.id+'.webp',import.meta.url).href}));
export function monsterArt(name) {return byName.get(name);}

// Keep every live rank and nearby preview decoded.
// The field keeps rendering while decoding, even when the camera is stationary.
export function createMonsterArt() {
  const cache=new Map();
  function request(name) {
    const art=monsterArt(name);
    if(!art)return null;
    let image=cache.get(name);
    if(!image){
      image=new Image();
      image.src=art.url;
      if(cache.size>=8)cache.delete(cache.keys().next().value);
    }else cache.delete(name);
    cache.set(name,image);
    return {image,art};
  }
  return {request,destroy(){cache.clear();}};
}
