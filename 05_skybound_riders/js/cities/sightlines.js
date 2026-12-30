// Maintain the original index order and every triangle which can reach a
// screen pixel. A patch is one short run in an existing LOD ring. Re-test
// elevation only when that ring's origin advances to the next 128 m snap.
import {Frustum,Matrix4,BufferAttribute,DynamicDrawUsage} from '../../vendor/three/three.module.js';

export function terrainSightlines(g,field,firstRange,reflect){
  const all=g.index.array;
  const pos=g.attributes.position.array,stitch=g.attributes.joint.array;
  const working=new BufferAttribute(all.slice(),1).setUsage(DynamicDrawUsage);
  g.setIndex(working);
  const spans=[];
  function group(start,end,stride,skyline){
    for(let lo=start;lo<end;lo+=stride){
      const hi=Math.min(lo+stride,end);
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,low=Infinity,high=-Infinity;
      for(let i=lo;i<hi;i++){
        const v=all[i]*3;
        const x=pos[v],y=pos[v+1],z=pos[v+2];
        x0=Math.min(x,x0);x1=Math.max(x,x1);
        z0=Math.min(z,z0);z1=Math.max(z,z1);
        low=Math.min(y,low);high=Math.max(y,high);
      }
      spans.push({lo,hi,skyline,x0,x1,z0,z1,low,high,kept:true});
    }
  }
  group(0,firstRange,6*12,false);
  group(firstRange,all.length,6*16,true);
  const cameraMatrix=new Matrix4(),frustum=new Frustum();
  const {side,heights,pitch}=field,limit=side-1;
  const index=m=>Math.min(limit,Math.max(0,m));
  const altitude=new Float32Array(pos.length/3);
  function heightBounds(x,z){
    const u=x/pitch+limit/2,v=z/pitch+limit/2;
    // All positions and seam offsets are multiples of the source height
    // texel. Match the two nearest, clamp-to-edge samples in the shader.
    for(let i=0;i<altitude.length;i++){
      const j=i*2;
      if(stitch[j]<0)break;
      const a=u+pos[i*3]/pitch,b=v+pos[i*3+2]/pitch;
      const dx=stitch[j]/pitch,dz=stitch[j+1]/pitch;
      const h=heights[index(a+dx)+index(b+dz)*side];
      altitude[i]=dx||dz?(h+heights[index(a-dx)+index(b-dz)*side])*.5:h;
    }
    for(const chunk of spans){
      if(chunk.skyline)break;
      let lo=Infinity,hi=-Infinity;
      for(let i=chunk.lo;i<chunk.hi;i+=6){
        // Diagonal corners 0 and 2 occur twice in every pair of triangles.
        const v0=altitude[all[i]],v1=altitude[all[i+1]],v2=altitude[all[i+2]],v3=altitude[all[i+5]];
        lo=Math.min(lo,v0,v1,v2,v3);hi=Math.max(hi,v0,v1,v2,v3);
      }
      chunk.low=lo;chunk.high=hi;
    }
  }
  let sx=Infinity,sz=Infinity;
  return function cull(camera,x,z){
    if(camera){
      camera.updateMatrixWorld();
      cameraMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(cameraMatrix);
      if(sx!==x||sz!==z){sx=x;sz=z;heightBounds(x,z);}
    }
    let dirty=false;
    for(const part of spans){
      let kept=true;
      if(camera){
        const dx=part.skyline?.8*camera.position.x:x;
        const dz=part.skyline?.8*camera.position.z:z;
        for(let i=0;i<6;i++){
          const plane=frustum.planes[i],n=plane.normal;
          // The rear ranges receive a tiny depth offset in clip space.
          // Skip near and far rejection for those strips altogether.
          if(part.skyline&&i>=4)break;
          const px=dx+(n.x<0?part.x0:part.x1),pz=dz+(n.z<0?part.z0:part.z1);
          const y=reflect?Math.abs(n.y)*Math.max(Math.abs(part.low),Math.abs(part.high)):
            n.y*(n.y<0?part.low:part.high);
          if(n.x*px+n.z*pz+y+plane.constant < -3){kept=false;break;}
        }
      }
      if(kept!==part.kept){dirty=true;part.kept=kept;}
    }
    if(!dirty)return;
    let start=-1,n=0;
    for(let i=0;i<=spans.length;i++){
      const part=spans[i];
      if(part?.kept){if(start===-1)start=part.lo;continue;}
      if(start===-1)continue;
      const end=part?.lo??all.length;
      working.array.set(all.subarray(start,end),n);
      n+=end-start;start=-1;
    }
    g.setDrawRange(0,n);
    working.clearUpdateRanges();
    if(n>0)working.addUpdateRange(0,n);
    working.needsUpdate=true;
  };
}
