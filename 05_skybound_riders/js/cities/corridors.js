// Intersections, bank-side lights and guardrails use their real footprints.
// Keep every record that could touch either the player or reflection pass.
// Never reorder markers: overlapping road paint can share a depth value.
import {Frustum,Matrix4,BufferAttribute,DynamicDrawUsage} from '../../vendor/three/three.module.js';

export function sightPlanes(low){
  const view=new Matrix4(),clip=new Frustum();
  let enabled=false;
  function set(camera){
    enabled=!!camera;
    if(!enabled)return;
    camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    clip.setFromProjectionMatrix(view);
  }
  function visible(x,y,z,ex,ey,ez,mask=63){
    if(!enabled)return true;
    const planes=clip.planes;
    while(mask){
      const i=31-Math.clz32(mask&-mask);
      mask&=mask-1;
      const p=planes[i],n=p.normal;
      const extent=Math.abs(n.x)*ex+Math.abs(n.y)*ey+Math.abs(n.z)*ez;
      const dy=n.y*y;
      if(n.x*x+(low?dy:Math.abs(dy))+n.z*z+p.constant < -extent-1)return false;
    }
    return true;
  }
  // A whole cell can already be on the retained side of some planes.
  // Only its straddling planes require a per-record test. The mirrored
  // ordinate uses the minimum absolute y of the interval, not its centre.
  function classify({x,y,z,ex,ey,ez}){
    if(!enabled)return 0;
    const planes=clip.planes;
    let mask=0;
    for(let i=0;i<6;i++){
      const p=planes[i],n=p.normal;
      const horiz=n.x*x+n.z*z+p.constant;
      const span=Math.abs(n.x)*ex+Math.abs(n.z)*ez;
      const dy=n.y*y,vertical=Math.abs(n.y)*ey;
      if(horiz+span+(low?dy:Math.abs(dy))+vertical < -1)return -1;
      const bottom=low?dy-vertical:Math.max(0,Math.abs(dy)-vertical);
      if(horiz-span+bottom<0)mask|=1<<i;
    }
    return mask;
  }
  return {set,visible,classify};
}

// Tighter per-detail bounds replace the tall bounding cube around an
// entire 1184 m road tile. Match the sloped slab's exact projected width.
export function roadBounds(a,counts){
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity,k=0;
  return counts.map(n=>{
    for(;k<n*12;k+=12){
      const c=Math.abs(a[k+4]),s=Math.abs(a[k+5]),l=a[k+3]*.5,w=a[k+6]*.5;
      const dx=c*l+s*w,dy=(Math.abs(a[k+7])+Math.abs(a[k+11]))*.5,dz=s*l+c*w;
      minX=Math.min(minX,a[k]-dx);maxX=Math.max(maxX,a[k]+dx);
      minY=Math.min(minY,a[k+1]-dy);maxY=Math.max(maxY,a[k+1]+dy);
      minZ=Math.min(minZ,a[k+2]-dz);maxZ=Math.max(maxZ,a[k+2]+dz);
    }
    return n?{x:(minX+maxX)*.5,y:(minY+maxY)*.5,z:(minZ+maxZ)*.5,
      ex:(maxX-minX)*.5+1,ey:(maxY-minY)*.5+1,ez:(maxZ-minZ)*.5+1}:null;
  });
}

// A cell's original buffer is immutable. Allocate the upload buffer lazily,
// only for cells the flight ever enters. Reuse it when turning in place.
export function clipRoads(cell,visible,mask=63){
  const g=cell.mesh.geometry;
  const {limit}=cell,buffer=g.attributes.startLen.data;
  if(!cell.original){
    const a=cell.original=buffer.array;
    cell.kept=new Uint8Array(a.length/12);
    buffer.array=new Float32Array(a.length);
    buffer.setUsage(DynamicDrawUsage);
  }
  const a=cell.original,bits=cell.kept;
  let changed=limit!==cell.oldLimit;
  cell.oldLimit=limit;
  if(!mask){
    if(cell.full&&!changed){cell.mesh.visible=limit>0;return;}
    bits.fill(1,0,limit);changed=true;
  }else for(let k=0,i=0;k<limit;k++,i+=12){
    const c=Math.abs(a[i+4]),s=Math.abs(a[i+5]),l=a[i+3]*.5,w=a[i+6]*.5;
    const h=(Math.abs(a[i+7])+Math.abs(a[i+11]))*.5;
    const keep=+visible(a[i],a[i+1],a[i+2],l*c+w*s,h,l*s+w*c,mask);
    if(keep!==bits[k]){bits[k]=keep;changed=true;}
  }
  cell.full=!mask;
  if(!changed){cell.mesh.visible=g.instanceCount>0;return;}
  const dest=buffer.array;
  let count=0;
  if(!mask){
    count=limit*12;
    dest.set(a.subarray(0,count));
  }else for(let k=0;k<limit;k++)if(bits[k]){
    for(let i=k*12,end=i+12;i<end;i++)dest[count++]=a[i];
  }
  g.instanceCount=count/12;
  cell.mesh.visible=count>0;
  if(count){
    buffer.clearUpdateRanges();buffer.addUpdateRange(0,count);
    buffer.needsUpdate=true;
  }
}

export function clipBanks(group,center,low){
  const {set,visible}=sightPlanes(low);
  const batches=group.children.map(mesh=>{
    const g=mesh.geometry,src=g.index.array,v=g.attributes.position.array;
    const dst=new BufferAttribute(src.slice(),1).setUsage(DynamicDrawUsage);
    const spans=[];
    for(let lo=0;lo<src.length;lo+=288){
      const hi=Math.min(lo+288,src.length);
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
      for(let i=lo;i<hi;i++){
        const a=src[i]*3;
        x0=Math.min(x0,v[a]);x1=Math.max(x1,v[a]);
        y0=Math.min(y0,v[a+1]);y1=Math.max(y1,v[a+1]);
        z0=Math.min(z0,v[a+2]);z1=Math.max(z1,v[a+2]);
      }
      spans.push({x:(x0+x1)*.5,y:(y0+y1)*.5,z:(z0+z1)*.5,ex:(x1-x0)*.5,ey:(y1-y0)*.5,ez:(z1-z0)*.5,
        data:src.subarray(lo,hi),keep:true});
    }
    g.setIndex(dst);
    return {g,dst,spans};
  });
  return camera=>{
    if(camera&&center.distanceToSquared(camera.position)>4200**2)return;
    set(camera);
    for(const {g,dst,spans} of batches){
      let dirty=false;
      for(const p of spans){
        const keep=visible(p.x,p.y,p.z,p.ex,p.ey,p.ez);
        if(keep!==p.keep){p.keep=keep;dirty=true;}
      }
      if(!dirty)continue;
      let n=0;
      for(const p of spans)if(p.keep){dst.array.set(p.data,n);n+=p.data.length;}
      g.setDrawRange(0,n);
      if(n){dst.clearUpdateRanges();dst.addUpdateRange(0,n);dst.needsUpdate=true;}
    }
  };
}
