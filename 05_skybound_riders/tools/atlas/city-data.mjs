// Decode the game's actual numerical survey. No tile or network requests.
// © OpenStreetMap contributors. Coverage and projection in ../{taipei,geodata}.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {geoField} from '../../js/cities/geo-field.js';
import {parcels} from '../../js/cities/parcels.js';
import {cities} from '../../js/atlas/cities.js';
import {taiwanSites,taiwanExtras} from '../../js/cities/landmarks/taiwan-sites.js';

export function readGeo(url) {
  const b=gunzipSync(readFileSync(url));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}

export async function cityData(id) {
  const field=await geoField(readGeo,undefined,id),tp=id==='taipei';
  const buildings=[],roads=[],landmarks=[],routes=[];
  const points=tp?[...taiwanSites,...taiwanExtras]:cities[id].places;
  const custom=parcels(id,points);
  const {records,lines,count}=field;
  for(let i=0;i<count;i++){
    const k=i*14,x=records.getInt16(k,true)*.5,z=records.getInt16(k+2,true)*.5;
    if(field.ground(x,z)<(tp?1.4:.28)||!field.land(x,z))continue;
    const w=records.getUint16(k+4,true)*.25,d=records.getUint16(k+6,true)*.25;
    const a=records.getUint16(k+8,true)*Math.PI/65535,h=records.getUint16(k+10,true)*.25;
    if(!custom.replaces(x,z,w,d,a,h))buildings.push({x,z,w,d,a,h});
  }
  for(let i=0;i<field.routes;i++){
    const k=i*10,flags=lines.getUint8(k+9),w=lines.getUint8(k+8)*.25;
    const x=lines.getInt16(k,true)*.5,z=lines.getInt16(k+2,true)*.5;
    const u=lines.getInt16(k+4,true)*.5,v=lines.getInt16(k+6,true)*.5;
    if(w<1.55||Math.hypot(x-u,z-v)<1.5)continue;
    roads.push({x,z,u,v,type:flags&15,raised:!!(flags&16)});
  }
  if(tp){
    landmarks.push({x:4076,z:1139,w:113,d:140,h:33,a:0},{x:4017,z:1144,w:70,d:70,h:453,a:.53},
      {x:3400,z:175,w:170,d:160,h:62,a:0,round:true});
    routes.push({x:-2493,z:-910,y:23,length:976,angle:-.548,width:36});
  }
  for(const {x,z,footprint:[w,d,angle],height:h,deck,kind} of points){
    if(kind==='bridge')routes.push({x,z,y:deck,length:w,width:d,angle});
    else if(!['water','road','walk'].includes(kind))landmarks.push({x,z,w,d,h,a:-angle,round:kind==='stadium'});
  }
  return {field,buildings,roads,landmarks,routes};
}
