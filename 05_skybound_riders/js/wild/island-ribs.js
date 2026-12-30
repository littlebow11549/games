import {shoulders,foothills,foothillBatch} from './relief-foothills.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import {heightAt,terrainColor,islands} from './land.js?v=r54-world';
import {hash,noise,smooth} from '../math.js?v=r54-world';
import {ranges,highRange} from './high-range.js?v=r55-flight';

// Island coordinates keep the silhouette independent of camera-centred
// terrain rings. On approach the outcrops sink beneath the physical surface.
// Flight, wave depth, foliage and navigation retain the exact height field.
function* sample([cx,cz,radius,height]){
  const n=Math.min(62,Math.ceil(radius/24)),stride=n+1,cells=stride*stride;
  const step=1.94*radius/n,peak=Math.min(111,31+height*.21);
  const position=new Float32Array(cells*3),normal=new Float32Array(cells*3);
  const color=new Float32Array(cells*3),shade=new Uint8Array(cells);
  const indices=[],tint=[];
  for(let j=0,k=0;j<=n;j++){
    for(let i=0;i<=n;i++,k++){
      const u=(i-n/2+.48*(hash(i,j)-.5))*step;
      const v=(j-n/2+.48*(hash(j,i+13)-.5))*step;
      const range=Math.hypot(u,v)/radius;
      const x=cx+u,z=cz+v,base=heightAt(x,z);
      const fault=noise(x*.0038+3,z*.0027+5);
      const cleft=noise(x*.0082-fault,z*.0056+fault*.71);
      const ridge=1.-Math.abs(2*noise(x*.0041+2.7,z*.0017+fault*.41)-1.);
      const cap=1.-Math.abs(2*noise(.0113*x+.8*cleft,.0092*z)-1.);
      const faultLine=1.-Math.abs(2*noise(x*.0024+z*.00135+cleft*.22,z*.0022-.17*fault)-1.);
      const rib=ridge*ridge*(.44+.84*cleft)+.49*fault+.46*cleft+.48*cap*cap+.37*faultLine*faultLine;
      // Bend the lower flutes into the forest with a shallow apron. A
      // linear skirt would leave a continuous shelf around each island.
      const fade=smooth(24,133,base)*smooth(.974,.67,range);
      const t=1-fade;
      const y=base-(16+127*t*t*t*t)*t*t+fade*fade*Math.min(2.08,(rib-.67)*(.76+.73*faultLine))*peak;
      position[k*3]=x;position[k*3+1]=y;position[k*3+2]=z;
      tint.length=0;
      terrainColor(x,y,z,tint);
      color.set(tint,k*3);
      shade[k]=smooth(1.29,.41,rib)*223;
      if(i&&j&&range<1){
        const a=k-stride-1,b=a+stride;
        if(Math.max(y,position[a*3+1],position[(a+1)*3+1],position[b*3+1])<0)continue;
        if(hash(i+76,j)>.5)indices.push(a,b,a+1,a+1,b,k);
        else indices.push(a,b,k,a,k,a+1);
      }
    }
    yield;
  }
  // Cache normals as well as vertices. Returning to an island or restarting
  // a run doesn't repeat the sampling and normal calculation.
  for(let j=0,k=0;j<=n;j++){
    for(let i=0;i<=n;i++,k+=3){
      const p=k+1;
      const dx=position[i?p-3:p]-position[i<n?p+3:p];
      const dz=position[j?p-3*stride:p]-position[j<n?p+3*stride:p];
      const inv=1/Math.sqrt(dx*dx+4*step*step+dz*dz);
      normal[k]=dx*inv;normal[k+1]=2*step*inv;normal[k+2]=dz*inv;
    }
    if(j%8===0)yield;
  }
  return {position,normal,color,shade,indices:new Uint16Array(indices)};
}
const cache=[];

const firstHill=islands.length+ranges.length;
const formations=[...islands,...[...ranges,...shoulders].map(([x,z,w,d,h],j)=>
  [x,z,Math.hypot(w,d),j<ranges.length?h:1020])];
export function islandRibs(root,mat){
  const meshes=[],pending=[],bounds=formations.map(([x,z,r,h],i)=>i<islands.length?
    new T.Sphere(new T.Vector3(x,h*.43,z),r*1.12):
    new T.Sphere(new T.Vector3(x,h*.68,z),Math.hypot(r,h*.55)));
  const hills=foothillBatch(root,mat);
  let lastX=Infinity,lastZ=Infinity;
  function build(i){
    const alpine=i>=islands.length;
    const data=cache[i],geometry=new T.BufferGeometry();
    for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(data[key],3));
    geometry.setAttribute('shelter',new T.BufferAttribute(data.shade,1,true));
    const crag=new Uint8Array(data.shade.length*2);
    const type=alpine?1:250;
    for(let k=0;k<crag.length;k+=2)crag[k]=type;
    geometry.setAttribute('crag',new T.BufferAttribute(crag,2));
    geometry.setIndex(new T.BufferAttribute(data.indices,1));
    geometry.boundingSphere=bounds[i];
    const mesh=new T.Mesh(geometry,mat);
    mesh.name=alpine?'alpine-ridges-'+(i-islands.length):'basalt-ridges-'+i;
    // Opaque terrain occludes submerged skirts before their expensive fragment shader runs.
    mesh.renderOrder=10;
    root.add(mesh);
    return mesh;
  }
  return {
    update(x,z,frustum,mirror,heading){
      // Build just the visible launch view immediately. Prewarm approaching
      // ridges one strip at a time, never all islands on a tile crossing.
      const stop=performance.now()+.65;
      const jump=(x-lastX)**2+(z-lastZ)**2>750**2;
      // Prewarm the actual departure heading during loading. The opening
      // orbit looks to one side before it settles behind the pilot.
      const launch=Number.isFinite(heading);
      const sx=launch?Math.sin(heading):0,sz=launch?-Math.cos(heading):0;
      lastX=x;lastZ=z;
      for(let i=0;i<formations.length;i++){
        const [cx,cz,r,h]=formations[i];
        if(h<230)continue;
        const d2=(x-cx)**2+(z-cz)**2;
        const alpine=i>=islands.length,skyline=i>=firstHill&&shoulders[i-firstHill][5];
        const limit=(skyline?25200:alpine?9580:7160)+r;
        const close=d2<limit*limit;
        if(!meshes[i]&&d2<(limit+1690)**2){
          const now=jump&&close&&(launch?
            (cx-x)*sx+(cz-z)*sz+.24*r>.857*Math.sqrt(d2):
            !frustum||frustum.intersectsSphere(bounds[i])||mirror?.intersectsSphere(bounds[i]));
          if(!cache[i]&&(now||performance.now()<stop)){
            const rows=pending[i]??=(i>=firstHill?foothills(shoulders[i-firstHill]):
              alpine?highRange(ranges[i-islands.length]):sample(islands[i]));
            do{
              const row=rows.next();
              if(row.done){cache[i]=row.value;pending[i]=null;break;}
            }while(now||performance.now()<stop);
          }
          if(cache[i]){
            if(i>=firstHill){hills.add(i-firstHill,cache[i]);meshes[i]=hills;}
            else meshes[i]=build(i);
          }
        }
        if(i<firstHill&&meshes[i])meshes[i].visible=close;
      }
      hills.update(x,z,frustum,mirror);
    },
    dispose(){pending.length=0;hills.dispose();meshes.forEach(m=>{if(m!==hills){m.geometry.dispose();m.removeFromParent();}});}
  };
}
