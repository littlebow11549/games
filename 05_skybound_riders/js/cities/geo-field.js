// Numerical map records are optional. They load only in the street layout.
// See tools/taipei/DATA.md for attribution, format, scale and limitations.
import * as T from '../../vendor/three/three.module.js';
import {clamp} from '../math.js?v=r52-ar122';
const landURL=new URL('../../assets/runtime/models/skybound_riders_map01_taipei.bin',import.meta.url);
const reliefURL=new URL('../../assets/runtime/models/skybound_riders_map01_relief.bin',import.meta.url);
const pathsURL=new URL('../../assets/runtime/models/skybound_riders_map01_paths.bin',import.meta.url);
export const geoLinks={landURL,reliefURL,pathsURL};
const zipped=async (url,signal)=>{
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('Map data unavailable '+response.status);
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};
export async function geoField(read=zipped,signal){
  const [city,terrain,detail]=await Promise.all([landURL,reliefURL,pathsURL].map(url=>read===zipped?read(url,signal):read(url)));
  if(detail.byteLength!==4096*4096)throw Error('Invalid Taipei path atlas');
  const walks=new Uint8Array(detail);
  const surface=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>=6144?0:
    walks[Math.floor((x+6144)/3)+4096*Math.floor((z+6144)/3)];
  const data=new DataView(city),relief=new DataView(terrain);
  const n=data.getUint16(4,true),extent=data.getUint16(6,true),cells=n*n;
  const count=data.getUint32(8,true),routes=data.getUint32(12,true);
  const side=relief.getUint16(4,true),pitch=relief.getUint16(6,true);
  if(data.getUint32(0)!==0x53524331||relief.getUint32(0)!==0x53524831||n!==4096||
     extent!==12288||side!==1025||pitch!==32||city.byteLength!==16+cells*2+14*count+10*routes||
     terrain.byteLength!==8+side*side*2)throw Error('Unknown Taipei data format');
  const classes=new Uint8Array(city,16,cells);
  const masks=new Uint8Array(city,16+cells,cells);
  // Two low, unclassified holes in the Tamsui polygon lie directly in the
  // launch corridor. Keep them in the downloadable ODbL dataset but treat
  // the small bars as inundated at this game tide, for both physics and mesh.
  const metre=2*extent/n;
  for(let z=-1197;z<=-909;z+=metre)for(let x=-2553;x<=-2271;x+=metre){
    const k=(x+extent-metre*.5)/metre+n*((z+extent-metre*.5)/metre);
    const side=(x+2493)*.854+(z+910)*.521;
    const along=(x+2493)*.521-(z+910)*.854;
    if(Math.abs(side)<82&&along>=0&&along<370&&classes[k]===149)classes[k]=0;
  }
  const source=new Uint16Array(terrain,8);
  const base=16+cells*2;
  const records=new DataView(city,base,count*14),lines=new DataView(city,base+count*14);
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
    const i=Math.floor((extent+x)/256),j=Math.floor((extent+z)/256);
    const reach=Math.ceil(r/256);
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
  return {ground,land,walks,surface,heightAt,nearWater,atlas,heights,records,lines,count,routes,side,pitch,extent};
}
