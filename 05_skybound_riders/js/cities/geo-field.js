// Only the selected city's three data layers are fetched. Projection, ODbL
// attribution and height uncertainty are in tools/{taipei,geodata}.
import * as T from '../../vendor/three/three.module.js';
import {clamp} from '../math.js?v=r54-world';
const suffix={taipei:'01',shanghai:'03',tokyo:'04',hollywood:'05'};
export function geoLinksFor(id){
  if(!Object.hasOwn(suffix,id))throw Error('Unknown survey');
  const file=key=>new URL('../../assets/runtime/models/skybound_riders_map'+suffix[id]+'_'+key+'.bin',import.meta.url);
  return {landURL:file(id),reliefURL:file('relief'),pathsURL:file('paths')};
}
export const geoLinks=geoLinksFor('taipei');
const zipped=async (url,signal)=>{
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('Map data unavailable '+response.status);
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};
export async function loadSurveyLayers(id,signal,read=zipped){
  const {landURL,reliefURL,pathsURL}=geoLinksFor(id);
  const urls=[landURL,reliefURL,pathsURL];
  const aborted=()=>signal?.reason||new DOMException('Map loading cancelled','AbortError');
  if(signal?.aborted)throw aborted();
  if(read!==zipped)return Promise.all(urls.map(url=>read(url)));
  if(typeof DecompressionStream==='function')return Promise.all(urls.map(url=>zipped(url,signal)));
  // Safari 16.0–16.3 has module workers but no native gzip stream.
  // Termination also cancels pending requests and in-progress decoding.
  const worker=new Worker(new URL('./survey-gzip.js?v=r54-infinity',import.meta.url),{type:'module'});
  let cancel;
  try{
    return await new Promise((resolve,reject)=>{
      cancel=()=>reject(aborted());
      signal?.addEventListener('abort',cancel,{once:true});
      worker.onerror=worker.onmessageerror=()=>reject(Error('Could not load map decoder'));
      worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data.layers);
      worker.postMessage(urls.map(url=>url.href));
    });
  }finally{
    signal?.removeEventListener('abort',cancel);
    worker.terminate();
  }
}
export async function geoField(read,signal,id='taipei'){
  const [city,terrain,detail]=await loadSurveyLayers(id,signal,read);
  if(detail.byteLength!==4096*4096)throw Error('Invalid street path atlas');
  const walks=new Uint8Array(detail);
  const surface=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>=6144?0:
    walks[Math.floor((x+6144)/3)+4096*Math.floor((z+6144)/3)];
  const data=new DataView(city),relief=new DataView(terrain);
  const n=data.getUint16(4,true),extent=data.getUint16(6,true),cells=n*n;
  const count=data.getUint32(8,true),routes=data.getUint32(12,true);
  const side=relief.getUint16(4,true),pitch=relief.getUint16(6,true);
  if(data.getUint32(0)!==0x53524331||relief.getUint32(0)!==0x53524831||n!==4096||
     extent!==(id==='hollywood'?14336:12288)||side!==1025||pitch!==32||city.byteLength!==16+cells*2+14*count+10*routes||
     terrain.byteLength!==8+side*side*2)throw Error('Unknown survey data format');
  const classes=new Uint8Array(city,16,cells);
  const masks=new Uint8Array(city,16+cells,cells);
  // Two low, unclassified holes in the Tamsui polygon lie directly in the
  // launch corridor. Keep them in the downloadable ODbL dataset but treat
  // the small bars as inundated at this game tide, for both physics and mesh.
  const metre=2*extent/n;
  if(id==='taipei')for(let z=-1197;z<=-909;z+=metre)for(let x=-2553;x<=-2271;x+=metre){
    const k=(x+extent-metre*.5)/metre+n*((z+extent-metre*.5)/metre);
    const side=(x+2493)*.854+(z+910)*.521;
    const along=(x+2493)*.521-(z+910)*.854;
    if(Math.abs(side)<82&&along>=0&&along<370&&classes[k]===149)classes[k]=0;
  }
  const source=new Uint16Array(terrain,8);
  const base=16+cells*2;
  const records=new DataView(city,base,count*14),lines=new DataView(city,base+count*14);
  // The OSM Hollywood & Highland mall wraps around the Chinese Theatre.
  // Its compact bounding rectangle would also fill the open forecourt.
  // Keep the 156.25 m east wing. Use one footprint in both chart and scene.
  if(id==='hollywood'){
    const k=154281*14;
    if(k+14<=records.byteLength&&records.getInt16(k,true)===5349&&records.getInt16(k+2,true)===-11840&&
       records.getUint16(k+4,true)===749&&records.getUint16(k+6,true)===532){
      records.setInt16(k,5380,true);
      records.setUint16(k+4,625,true);
    }
  }
  const scale=n/(2*extent),half=(side-1)/2;
  const land=(x,z)=>Math.abs(x)>=extent||Math.abs(z)>=extent?68:
    classes[Math.floor(x*scale+n/2)+Math.floor(z*scale+n/2)*n];
  const heights=new Float32Array(side*side);
  for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k++){
    const x=(i-half)*pitch,z=(j-half)*pitch;
    let h=source[k]*.25;
    // Ensure the river's surface at play datum meets the banks. Keep hillside
    // reservoirs at their own elevation, outside the navigable river system.
    if(h<39&&Math.max(Math.abs(x),Math.abs(z))<extent){
      if(!land(x,z))h=.08;
      else if(!land(x-16,z)||!land(x+16,z)||!land(x,z-16)||!land(x,z+16))h=.26;
      else if(!land(x-38,z)||!land(x+38,z)||!land(x,z-38)||!land(x,z+38))h=1.47;
    }
    heights[k]=h;
  }
  function ground(x,z){
    const u=clamp(x/pitch+half,0,side-1.001),v=clamp(z/pitch+half,0,side-1.001);
    const i=Math.floor(u),j=Math.floor(v),k=j*side+i;
    const a=u-i,b=v-j;
    return a>b ? heights[k]*(1-a)+heights[k+1]*(a-b)+heights[k+side+1]*b :
      heights[k]*(1-b)+heights[k+side]*(b-a)+heights[k+side+1]*a;
  }
  function heightAt(x,z){
    const h=ground(x,z);
    return h<36&&!land(x,z)?-.45:h;
  }
  const water=new Uint8Array(96*96);
  for(let y=1;y<n;y+=5)for(let x=1;x<n;x+=5){
    if(classes[y*n+x]===0)water[Math.floor(y*96/n)*96+Math.floor(x*96/n)]=1;
  }
  function nearWater(x,z,r){
    const interval=extent/48;
    const i=Math.floor((extent+x)/interval),j=Math.floor((extent+z)/interval);
    const reach=Math.ceil(r/interval);
    for(let row=Math.max(0,j-reach);row<=Math.min(95,j+reach);row++){
      for(let k=Math.max(0,i-reach);k<=Math.min(95,i+reach);k++)if(water[row*96+k])return true;
    }
    return false;
  }
  function atlas(quality){
    const low=quality==='low',size=low?n/2:n;
    const bytes=new Uint8Array(size*size*2);
    for(let i=0;i<size*size;i++){
      if(low){
        const k=Math.floor(i/size)*2*n+(i%size)*2;
        bytes[2*i]=(classes[k]+classes[k+1]+classes[k+n]+classes[k+n+1])>>2;
        bytes[2*i+1]=(masks[k]+masks[k+1]+masks[k+n]+masks[k+n+1])>>2;
      }else{
        bytes[2*i]=classes[i];bytes[2*i+1]=masks[i];
      }
    }
    const t=new T.DataTexture(bytes,size,size,T.RGFormat,T.UnsignedByteType);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
    t.needsUpdate=true;
    return t;
  }
  return {id,ground,land,walks,surface,heightAt,nearWater,atlas,heights,records,lines,count,routes,side,pitch,extent};
}
