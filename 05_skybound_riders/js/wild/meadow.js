// The player moves over 12 m flower patches. Only new patches sample the underlying
// terrain. Matrices in still-visible patches are reused across camera moves.
import * as T from '../../vendor/three/three.module.js';
import {hash,noise,smooth,TAU} from '../math.js';
import {heightAt} from './land.js';

export function meadowStream(grass,petals,quality){
  const low=quality==='low',high=quality==='high';
  const cells=low?3:high?6:5;
  const density=low?7:high?11:9;
  const width=12,step=width/density;
  const cache=new Map(),dummy=new T.Object3D();
  const key=(x,z)=>x*65536+z;
  let previousX,previousZ;
  function fill(ix,iz){
    const plants={stalks:[],flowers:[],hues:[],colours:[]};
    for(let i=0;i<density;i++)for(let j=0;j<density;j++){
      const a=ix*density+i,b=iz*density+j,seed=hash(a-146,b);
      const x=(a+seed)*step,z=(b+hash(b+212,a))*step;
      const h=heightAt(x,z);
      if(h<2.7||h>955)continue;
      const cluster=noise(x*.047,z*.041),size=hash(a+24,b+512);
      const tint=.5+.63*noise(x*.091,z*.105)+size*.22;
      const tall=.46+.81*size+.43*cluster;
      dummy.rotation.set(0,seed*TAU,0);
      dummy.scale.set(step*1.3,tall,step*1.3);
      dummy.position.set(x,h-.126,z);dummy.updateMatrix();
      plants.stalks.push(...dummy.matrix.elements);
      plants.hues.push(tint*(.85+cluster*.33),tint*(.65+.51*seed),tint*.77);
      if(h>794||hash(a+39,b-4)<.9-1.32*cluster)continue;
      const variation=noise(x*.034+23,z*.032+8);
      const red=smooth(.31,.61,variation);
      const gold=smooth(.3,.08,variation);
      const sun=.8+.56*size;
      plants.colours.push(sun*(1.+red*1.2+gold*.52),sun*(.96-red*.88),sun*(1.11-red*.96-.88*gold));
      const scale=(.56+hash(a+412,b+73)*.71)*(.77+.78*cluster);
      dummy.scale.set(scale*1.61,scale,scale*1.61);
      dummy.rotation.y=hash(a+63,b-7)*Math.PI;
      dummy.updateMatrix();
      plants.flowers.push(...dummy.matrix.elements);
    }
    for(const name in plants)plants[name]=new Float32Array(plants[name]);
    return plants;
  }
  function append(mesh,matrix,color){
    if(!matrix.length)return;
    const n=Math.min(mesh.instanceMatrix.count-mesh.count,matrix.length/16);
    if(n<=0)return;
    mesh.instanceMatrix.array.set(matrix.length===n*16?matrix:matrix.subarray(0,n*16),mesh.count*16);
    mesh.instanceColor.array.set(color.length===n*3?color:color.subarray(0,n*3),mesh.count*3);
    mesh.count+=n;
  }
  for(const m of [grass,petals]){
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
  }
  return {
    update(x,y,z){
      const altitude=y-heightAt(x,z);
      const visible=altitude<105&&y<960&&y>1;
      petals.visible=visible;grass.visible=visible&&altitude<67;
      if(!visible)return;
      const a=Math.floor(x/width),b=Math.floor(z/width);
      if(a===previousX&&b===previousZ)return;
      previousX=a;previousZ=b;
      petals.count=grass.count=0;
      for(const id of cache.keys()){
        const col=Math.round(id/65536);
        if(Math.abs(a-col)>cells+1||Math.abs(b-id+col*65536)>cells+1)cache.delete(id);
      }
      // Keep the closest patches even on hardware with a smaller instance budget.
      for(let r=0;r<=cells;r++){
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          if(Math.max(Math.abs(i),Math.abs(j))!==r||i*i+j*j>(cells+.35)**2)continue;
          const id=key(i+a,j+b);
          let tile=cache.get(id);
          if(!tile){tile=fill(i+a,j+b);cache.set(id,tile);}
          append(grass,tile.stalks,tile.hues);
          append(petals,tile.flowers,tile.colours);
        }
      }
      for(const mesh of [grass,petals]){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
      }
    },
    dispose(){cache.clear();}
  };
}

// Intersect at the roots to retain a flower silhouette even from the side.
export function sprays(){
  const geometry=new T.BufferGeometry(),p=[],uv=[],idx=[];
  for(let k=0;k<2;k++){
    const angle=k*1.48,co=Math.cos(angle),si=Math.sin(angle);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const s=i-.5;
      p.push(s*co+.11*j*si,j*(k?.88:1)-.037,s*si-.11*j*co);
      uv.push(i,j);
    }
    const a=k*4;
    idx.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(idx);return geometry;
}
