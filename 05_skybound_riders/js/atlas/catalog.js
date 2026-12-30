export {launchNames} from './cities.js?v=r54-world';
import {cities} from './cities.js?v=r54-world';
import {wild} from './wild.js?v=r54-world';
import {routes} from './routes.js?v=r54-world';

// The discovery tours are optional visits. They do not add rings or steer
// the rider. Each Taipei launch has a different first sight and approach.
const tours={
  taipei:['101','dome','keelungBend','songshanAir','grandHotel','tamsui'],
  xinyi:['101','dome','sunYatSen','elephantHill'],
  tamsui:['tamsui','northGate','taipeiStation','redHouse','presidentHall','libertyGate','chiangHall'],
  shanghai:['huangpu','bund','pearl','jinMao','swfc','lujiazui','nanpu'],
  tokyo:['tokyoTower','palace','station','sensoji','skytree','rainbow'],
  hollywood:['sign','observatory','capitol','cinema','bowl'],
  dunes:['sickle-arch','wind-gate','twin-spires'],
  grove:['rouge-hollow','stillwater','dawn-hill'],
  cascade:['cloudfall','rain-ridge','headwater','cedar-lookout'],
  frost:['silver-crest','north-fang','sunspire'],
  canyon:['golden-wall','hawks-rest','red-mesa','ember-arch'],
  isles:['crown-isle','white-sail','starlet-isle'],
  shore:['tide-strand','jade-bluff','windward']
};
const excursions={
  shanghai:[null,['heroes','waibaidu','pearl','lujiazui','swfc','jinMao','bund'],['nanpu','huangpu','bundDome','heroes','pearl']],
  tokyo:[null,['skytree','kaminarimon','sensoji','tokyoDome','shinjuku','shibuya'],['tokyoBay','rainbow','tokyoTower','station','skytree']],
  hollywood:[null,['observatory','sign','bowl','walk','cinema'],['coast','walk','bowl','sign'],['wilshire','downtown','observatory','capitol']]
};
export const zones=Object.keys(wild.zones);
export const atlas={...cities,wild};
export const extraLabels=new Map();
export const portals=zones.map(key=>({key,...wild.zones[key].start,kind:'zone',zone:key}));
export const discovery=Object.fromEntries(Object.entries(cities).map(([key,city])=>[key,city.places]));
discovery.wild=[...portals,...zones.flatMap(zone=>wild.zones[zone].places.map(p=>({...p,zone})))];
for(const points of Object.values(discovery))for(const point of points){
  if(point.label)extraLabels.set(point.key,point.label);
}
export const localKey=o=>o.map==='wild'?o.zone:o.map;
export const detailFor=o=>o.map==='wild'?wild.zones[o.zone].detail:cities[o.map].detail;
export const departuresFor=o=>o.map==='wild'?[wild.zones[o.zone].start]:
  o.mode==='free'?cities[o.map].starts:[cities[o.map].courseStart||cities[o.map].starts[0]];
export const startFor=o=>{
  const choices=departuresFor(o);
  return choices[o.departure]||choices[0];
};
export function tourFor(o){
  const key=o.map==='taipei'?['taipei','xinyi','tamsui'][o.departure]||'taipei':localKey(o);
  return (excursions[key]?.[o.departure]||tours[key]).map(id=>discovery[o.map].find(p=>p.key===id));
}
export function gatesFor(o){
  return routes[localKey(o)].map(([x,y,z],i)=>({x,y,z,key:'gate',number:i+1,kind:'hoop'}));
}
export const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
export const meters=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km';
export function contains(tile,p,inset=0){
  return Math.max(Math.abs(p.x-tile.x),Math.abs(p.z-tile.z))<=tile.span*.5-inset;
}
export function nearestZone(p,prefer){
  if(prefer&&contains(wild.zones[prefer].detail,p))return prefer;
  let best=Infinity,id;
  for(const key of zones){
    const tile=wild.zones[key].detail;
    const delta=horizontal(tile,p);
    if(delta<best){best=delta;id=key;}
  }
  return id;
}
export function mapFile(tile,thumbnail=false){
  const name=thumbnail?tile.file.replace('.webp','_mini.webp'):tile.file;
  return new URL('../../assets/runtime/pic/atlas/'+name,import.meta.url).href;
}
