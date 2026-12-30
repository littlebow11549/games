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
  // Odd outer vertices also read one adjacent sample for the stitch.
  const extent=(field.extent??Infinity)-32*pitch;
  const index=m=>Math.min(limit,Math.max(0,m));
  const altitude=new Float32Array(pos.length/3);
  // Every position on the moving rings lands on an integral DEM texel.
  // Precompute offsets and the exceptional, averaged edge seams. On a
  // 128 m anchor change, clamp one lookup per row and column instead
  // of repeating the clamp and division for every vertex on every ring.
  let land=0,reach=0;
  const offsets=new Int16Array(altitude.length*2),seams=[];
  while(land<altitude.length&&stitch[2*land]>=0){
    const x=pos[land*3]/pitch,z=pos[land*3+2]/pitch;
    const dx=stitch[land*2]/pitch,dz=stitch[land*2+1]/pitch;
    offsets[land*2]=x;offsets[land*2+1]=z;
    reach=Math.max(reach,Math.abs(x)+dx,Math.abs(z)+dz);
    if(dx||dz)seams.push(land,x+dx,z+dz,x-dx,z-dz);
    land++;
  }
  const cols=new Int32Array(2*reach+1),rows=new Int32Array(cols.length);
  // Neighbouring quads share two endpoints. A strip can skip an inner
  // hole or continue on another row, so explicitly keep both end pairs
  // whenever the original topology is discontinuous.
  const Corners=land<65536?Uint16Array:Uint32Array;
  const corners=new Corners(firstRange*2/3);
  let used=0;
  for(const part of spans){
    if(part.skyline)break;
    part.start=used;
    let a=-1,b=-1;
    for(let i=part.lo;i<part.hi;i+=6){
      if(all[i]!==a||all[i+1]!==b){corners[used++]=all[i];corners[used++]=all[i+1];}
      a=all[i+5];b=all[i+2];
      corners[used++]=a;corners[used++]=b;
    }
    part.end=used;
  }
  function heightBounds(x,z){
    const u=x/pitch+limit/2-reach,v=z/pitch+limit/2-reach;
    for(let i=0;i<cols.length;i++){
      cols[i]=index(u+i);rows[i]=index(v+i)*side;
    }
    for(let i=0,j=0;i<land;i++,j+=2){
      altitude[i]=heights[cols[offsets[j]+reach]+rows[offsets[j+1]+reach]];
    }
    for(let j=0;j<seams.length;j+=5){
      const a=cols[seams[j+1]+reach]+rows[seams[j+2]+reach];
      const b=cols[seams[j+3]+reach]+rows[seams[j+4]+reach];
      altitude[seams[j]]=(heights[a]+heights[b])*.5;
    }
    for(const part of spans){
      if(part.skyline)break;
      let lo=Infinity,hi=-Infinity;
      for(let i=part.start;i<part.end;i+=2){
        const a=altitude[corners[i]],b=altitude[corners[i+1]];
        lo=Math.min(lo,a,b);hi=Math.max(hi,a,b);
      }
      // Beyond the survey the rendered apron falls towards sea level.
      // Include the lower bound even if every raw edge sample is high.
      const outside=part.x1+x>extent||part.x0+x< -extent||part.z1+z>extent||part.z0+z< -extent;
      part.low=outside?Math.min(0,lo):lo;part.high=hi;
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
