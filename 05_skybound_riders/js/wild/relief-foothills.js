import * as T from '../../vendor/three/three.module.js';
import {heightAt,terrainColor,river} from './land.js?v=r54-world';
import {hash,noise,smooth} from '../math.js?v=r54-world';

// Follow the shoulders on both banks of the valley, leaving the lake,
// river, central flight lane and foreground collision mesh untouched.
// Farthest ridge, middle watershed and low spurs, in world metres.
export const shoulders=[
  [-2050,8420,3160,1220,488],
  [-1570,10310,2070,974,291],
  [-770,11650,1070,782,163],
  [2170,11730,1270,1000,323],
  [1320,13320,875,677,143],
  [2510,7280,1670,1050,379],
  [-1270,5950,1180,742,196],
  [-95,17360,1260,1160,272],
  [2930,17410,1460,1270,303],
  // The 20 km skyline across the bay has a 1,280 m grid spacing. Trace
  // only the summit bands of the existing height field.
  [-3890,22900,5120,2050,529,true],
  [4110,22820,4540,1950,501,true],
  [7880,10500,1950,5160,489,true]
];
const columns=([,,rx,,,far])=>far?(rx>4000?67:8):rx>2100?54:rx>1600?41:26;
const rows=([,,,rz,,far])=>far?(rz>4000?67:8):rz>1200?13:11;
export function* foothills(shape){
  const [cx,cz,rx,rz,peak,far]=shape;
  const nx=columns(shape),nz=rows(shape),stride=nx+1;
  const count=stride*(nz+1);
  const position=new Float32Array(count*3),normal=new Float32Array(count*3);
  const color=new Float32Array(count*3),shade=new Uint8Array(count),indices=[];
  const tint=[],dx=rx*2/nx,dz=rz*2/nz;
  for(let j=0,k=0;j<=nz;j++){
    for(let i=0;i<=nx;i++,k++){
      const u=(i-nx*.5+.44*(hash(i+14,j)-.5))*dx;
      const v=(j-nz*.5+.53*(hash(j,i-84)-.5))*dz;
      const x=cx+u,z=cz+v,h=heightAt(x,z);
      const fracture=noise(x*.00112+7.05,z*.0023+1.05)-.5;
      const bend=Math.sin(x*.00277+.71)*.23+.28*fracture;
      const slope=smooth(.95,.04,Math.abs(v/rz+bend));
      const shore=smooth(39,130,h)*smooth(230,680,Math.abs(x-river(z)));
      const end=smooth(1,.58,Math.abs(u/rx))*smooth(1,.69,Math.abs(v/rz));
      const ridge=1-Math.abs(2*noise(x*.0031+v*.00119+fracture*.56,z*.00094)-1);
      const rib=1-Math.abs(2*noise(x*.0092+v*.0021+fracture,z*.0023)-1);
      // Glacial erosion at the saddle leaves a gap for the morning sun.
      const saddle=1-.38*smooth(672,145,Math.abs(x+980+.35*(10310-z)))*smooth(1080,270,Math.abs(z-10310));
      const spine=far?Math.min(smooth(.98,.46,Math.abs(v/rz)),smooth(.98,.46,Math.abs(u/rx))):0;
      const rise=far?spine*smooth(650,1170,h):slope*end*shore*saddle;
      const crest=.36+.57*fracture+.51*ridge*ridge+.39*rib*rib;
      const skirt=far?625*(1.-spine):165*(1.-end*shore)**2;
      const y=h+Math.min(peak,peak*rise*crest)-skirt;
      position[k*3]=x;position[k*3+1]=y;position[k*3+2]=z;
      tint.length=0;terrainColor(x,y,z,tint);
      color.set(tint,3*k);shade[k]=163*smooth(.87,.11,ridge);
      if(i&&j&&h>5){
        const a=k-stride-1,b=a+stride;
        if(hash(i+77,j)>.5)indices.push(a,b,a+1,a+1,b,k);
        else indices.push(a,b,k,a,k,a+1);
      }
    }
    yield;
  }
  for(let j=0,k=0;j<=nz;j++){
    for(let i=0;i<=nx;i++,k+=3){
      const p=k+1,r=3*stride;
      const a=(position[i?p-3:p]-position[i<nx?p+3:p])/(2*dx);
      const b=(position[j?p-r:p]-position[j<nz?p+r:p])/(2*dz);
      const inv=1/Math.sqrt(a*a+b*b+1);
      normal[k]=a*inv;normal[k+1]=inv;normal[k+2]=b*inv;
    }
  }
  return {position,normal,color,shade,indices:new Uint16Array(indices)};
}

// The valley shoulders sit in several directions. Keep them together in
// one draw and copy indices only on an actual change of visible patches.
// Mountain and island geometries still stream independently on approach.
export function foothillBatch(root,mat){
  const g=new T.BufferGeometry(),mesh=new T.Mesh(g,mat);
  const patches=shoulders.map(()=>({box:new T.Box3(),indices:null}));
  const items=shoulders.reduce((n,b)=>n+(columns(b)+1)*(rows(b)+1),0);
  const xyz=new Float32Array(items*3);
  const normals=new Float32Array(items*3),colors=new Float32Array(items*3);
  const shade=new Uint8Array(items),crag=new Uint8Array(items*2);
  const indices=new T.BufferAttribute(new Uint16Array(items*6),1);
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  g.setAttribute('shelter',new T.BufferAttribute(shade,1,true));
  g.setAttribute('crag',new T.BufferAttribute(crag,2));
  indices.setUsage(T.DynamicDrawUsage);
  g.setIndex(indices);
  mesh.name='valley-ridges';mesh.renderOrder=10;
  mesh.visible=mesh.frustumCulled=false;
  root.add(mesh);
  let base=0,mask=0;
  return {
    add(i,data){
      if(patches[i].indices)return;
      const count=data.shade.length;
      xyz.set(data.position,base*3);normals.set(data.normal,base*3);colors.set(data.color,base*3);
      shade.set(data.shade,base);
      for(let k=0;k<count;k++)crag[(base+k)*2]=shoulders[i][5]?3:2;
      const part=patches[i];
      part.indices=data.indices.map(x=>x+base);
      part.box.setFromArray(data.position);
      part.box.min.y-=675;
      for(const a of Object.values(g.attributes)){
        a.addUpdateRange(base*a.itemSize,count*a.itemSize);
        a.needsUpdate=true;
      }
      base+=count;
    },
    update(x,z,frustum,mirror){
      let live=0;
      for(let i=0;i<patches.length;i++){
        const p=patches[i];
        if(!p.indices)continue;
        const {min,max}=p.box;
        const dx=Math.max(0,min.x-x,x-max.x),dz=Math.max(0,min.z-z,z-max.z);
        if(dx*dx+dz*dz>(shoulders[i][5]?25200:9520)**2)continue;
        if(!frustum||frustum.intersectsBox(p.box)||mirror?.intersectsBox(p.box))live|=1<<i;
      }
      mesh.visible=!!live;
      if(!live||live===mask)return;
      let start=0;
      for(let i=0;i<patches.length;i++)if(live&(1<<i)){
        const src=patches[i].indices;
        indices.array.set(src,start);start+=src.length;
      }
      g.setDrawRange(0,start);indices.clearUpdateRanges();indices.addUpdateRange(0,start);
      indices.needsUpdate=true;mask=live;
    },
    dispose(){g.dispose();mesh.removeFromParent();}
  };
}
