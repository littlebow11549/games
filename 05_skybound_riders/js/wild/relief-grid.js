import * as T from '../../vendor/three/three.module.js';

// One indexed draw per level. Split each side of the annulus in two
// dimensions, so a narrow portrait view does not pull in an entire side.
// The centre has no hole and is partitioned into a 4 × 4 square.
export function ringParts(inner){
  return Array.from({length:inner?32:16},()=>({box:new T.Box3()}));
}

export function boundRing(grid,inner){
  const {N,stride,regions,step,ox,oz}=grid,p=grid.pos.array;
  let index=0;
  function block(x0,z0,x1,z1){
    const region=regions[index++];
    region.x=x0;region.z=z0;region.w=x1-x0;region.h=z1-z0;
    let minY=Infinity,maxY=-Infinity;
    // Include the shared row and column, including all stitched vertices.
    // A morphed midpoint stays inside the two adjacent samples.
    const pad=grid.blend?1:0;
    const left=Math.max(0,x0-pad),right=Math.min(N,x1+pad);
    const endRow=Math.min(N,z1+pad);
    for(let z=Math.max(0,z0-pad);z<=endRow;z++){
      const end=3*(z*stride+right)+1;
      for(let k=3*(z*stride+left)+1;k<=end;k+=3){
        minY=Math.min(minY,p[k]);maxY=Math.max(maxY,p[k]);
      }
    }
    region.box.min.set((x0+ox)*step,minY-1,(z0+oz)*step);
    region.box.max.set((x1+ox)*step,maxY+1,(z1+oz)*step);
  }
  function quarter(l,t,r,b){
    const x=(l+r)>>1,z=(t+b)>>1;
    block(l,t,x,z);block(x,t,r,z);block(l,z,x,b);block(x,z,r,b);
  }
  if(inner){
    const l=inner.ox/2-ox,t=inner.oz/2-oz;
    const r=l+inner.N/2,b=t+inner.N/2;
    if(l!==grid.left||t!==grid.top)grid.mask=0;
    grid.left=l;grid.top=t;grid.ix=inner.ox;grid.iz=inner.oz;
    quarter(0,0,l,t);quarter(l,0,r,t);quarter(r,0,N,t);
    quarter(0,t,l,b);quarter(r,t,N,b);
    quarter(0,b,l,N);quarter(l,b,r,N);quarter(r,b,N,N);
  }else{
    const h=N/2;
    quarter(0,0,h,h);quarter(h,0,N,h);
    quarter(0,h,h,N);quarter(h,h,N,N);
  }
}

export function selectRing(grid,frustum,mirror){
  const {mesh,geom,regions,stride,indices}=grid;
  let mask=0;
  for(let i=0;i<regions.length;i++){
    const box=regions[i].box;
    if(!frustum||frustum.intersectsBox(box)||mirror?.intersectsBox(box))mask|=1<<i;
  }
  mesh.visible=!!mask;
  if(!mask||mask===grid.mask)return;
  grid.mask=mask;
  // Only upload the live prefix. Changing position without changing the
  // aperture, pitch or hole alignment often reuses the same index list.
  let end=0;
  const idx=indices.array;
  for(let i=0;i<regions.length;i++)if(mask&(1<<i)){
    const {x,z,w,h}=regions[i];
    for(let row=z;row<z+h;row++){
      const start=row*stride+x;
      for(let a=start;a<start+w;a++){
        const b=a+stride;
        idx[end++]=a;idx[end++]=b;idx[end++]=a+1;
        idx[end++]=a+1;idx[end++]=b;idx[end++]=b+1;
      }
    }
  }
  geom.setDrawRange(0,end);
  indices.clearUpdateRanges();
  indices.addUpdateRange(0,end);
  indices.needsUpdate=true;
}
