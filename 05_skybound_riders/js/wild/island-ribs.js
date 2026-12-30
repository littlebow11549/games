import * as T from '../../vendor/three/three.module.js';
import {heightAt,terrainColor,islands} from './land.js?v=r52-ar122';
import {hash,noise,smooth} from '../math.js?v=r52-ar122';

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
      const rib=ridge*ridge*(.52+.83*cleft)+.48*fault+.51*cleft+.44*cap*cap;
      const fade=smooth(17,93,base)*smooth(.936,.72,range);
      const y=base-143*(1-fade)+fade*(rib-.54)*peak;
      position[k*3]=x;position[k*3+1]=y;position[k*3+2]=z;
      tint.length=0;
      terrainColor(x,y,z,tint);
      color.set(tint,k*3);
      shade[k]=smooth(.86,.33,rib)*220;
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
export function islandRibs(root,mat){
  const meshes=[],pending=[],bounds=islands.map(([x,z,r,h])=>
    new T.Sphere(new T.Vector3(x,h*.43,z),r*1.12));
  let first=true;
  function build(i){
    const data=cache[i],geometry=new T.BufferGeometry();
    for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(data[key],3));
    geometry.setAttribute('shelter',new T.BufferAttribute(data.shade,1,true));
    geometry.setAttribute('crag',new T.BufferAttribute(new Uint8Array(data.shade.length).fill(250),1));
    geometry.setIndex(new T.BufferAttribute(data.indices,1));
    geometry.boundingSphere=bounds[i];
    const mesh=new T.Mesh(geometry,mat);
    mesh.name='basalt-ridges-'+i;
    mesh.renderOrder=-1;
    root.add(mesh);
    return mesh;
  }
  return {
    update(x,z,frustum,mirror){
      // Build just the visible launch view immediately. Prewarm approaching
      // islands one strip at a time, never all islands on a tile crossing.
      const stop=performance.now()+.65;
      for(let i=0;i<islands.length;i++){
        const [cx,cz,r,h]=islands[i];
        if(h<230)continue;
        const d2=(x-cx)**2+(z-cz)**2;
        const close=d2<(7160+r)**2;
        if(!meshes[i]&&d2<(8850+r)**2){
          const now=first&&close&&(!frustum||frustum.intersectsSphere(bounds[i])||mirror?.intersectsSphere(bounds[i]));
          if(!cache[i]&&(now||performance.now()<stop)){
            const rows=pending[i]??=sample(islands[i]);
            do{
              const row=rows.next();
              if(row.done){cache[i]=row.value;pending[i]=null;break;}
            }while(now||performance.now()<stop);
          }
          if(cache[i])meshes[i]=build(i);
        }
        if(meshes[i])meshes[i].visible=close;
      }
      first=false;
    },
    dispose(){pending.length=0;meshes.forEach(m=>{m.geometry.dispose();m.removeFromParent();});}
  };
}
