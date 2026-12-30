import * as T from '../../vendor/three/three.module.js';

// Preserve the complete planting list for collision and shade. On tiers
// with a planar sea mirror, the reflected camera has the same symmetric
// projection as the player. A sphere at (x,-y,z) in the main frustum is
// therefore potentially visible in the mirror. Keep the union in original
// order for both passes. These instanced meshes do not cast shadow maps.
export function canopyView(mirror=false){
  const volume=new T.Frustum(),matrix=new T.Matrix4();
  const block=24;
  const eye=new T.Vector3(),rotation=new T.Quaternion();
  const records=new Map();
  let dirty=true,aspect=0,fov=0;
  function record(batches){
    dirty=true;
    for(const mesh of batches){
      let data=records.get(mesh);
      const count=mesh.count,attr=mesh.instanceColor;
      if(!data||data.capacity<count){
        const capacity=Math.min(mesh.instanceMatrix.count,Math.ceil(1.15*count));
        data={capacity,matrix:new Float32Array(capacity*16),
          color:attr?new Float32Array(capacity*3):null,
          extent:mirror?null:new Float32Array(capacity*4),
          boxes:mirror?new Float64Array(Math.ceil(capacity/block)*7):null};
        records.set(mesh,data);
      }
      data.count=count;
      if(!count)continue;
      const m=data.matrix;
      m.set(mesh.instanceMatrix.array.subarray(0,count*16));
      if(attr)data.color.set(attr.array.subarray(0,count*3));
      if(mirror){
        for(let start=0,k=0;start<count;start+=block,k+=7){
          plantBox(data.boxes,k,m,start*16,Math.min(count,start+block)*16);
        }
      }else for(let i=0;i<count;i++){
        const h=Math.abs(m[i*16+5]),w=Math.abs(m[i*16])+Math.abs(m[i*16+2]);
        const slope=Math.abs(m[i*16+1])+Math.abs(m[i*16+9]);
        data.extent[i*4]=m[i*16+12];
        data.extent[i*4+1]=m[i*16+13]+h*.5;
        data.extent[i*4+2]=m[i*16+14];
        data.extent[i*4+3]=.74*(w+h)+slope;
      }
    }
  }
  // Cached 12 m flower patches keep their own matrices and tints. Leave
  // those in place and pack just the ranges needed by the two cameras.
  function tiles(mesh){
    const rows=[];
    const entry={rows,size:0,count:0};
    records.set(mesh,entry);
    return {
      clear(){entry.count=0;entry.size=0;dirty=true;},
      push(m,c,box){
        const n=Math.min(mesh.instanceMatrix.count-entry.count,m.length/16);
        if(n<=0)return;
        dirty=true;
        const i=entry.size++,r=(rows[i]??={});
        r.m=m;r.c=c;r.box=box;r.count=n;entry.count+=n;
      }
    };
  }
  function inView(box,i){
    const x=box[i],y=box[i+1],z=box[i+2],w=box[i+3],h=box[i+4],d=box[i+5];
    const pad=box[i+6]+8.61+.117*(Math.abs(x-eye.x)+Math.abs(z-eye.z)+w+h+d);
    const main=pad+.117*Math.abs(y-eye.y),reflect=pad+.117*Math.abs(y+eye.y);
    let above=true,below=true;
    for(let j=0;j<6;j++){
      const plane=volume.planes[j],n=plane.normal;
      const limit=x*n.x+z*n.z+plane.constant+w*Math.abs(n.x)+h*Math.abs(n.y)+d*Math.abs(n.z);
      if(limit+y*n.y < -main)above=false;
      if(limit-y*n.y < -reflect)below=false;
      if(!above&&!below)return false;
    }
    return true;
  }
  function intersects(x,y,z,r){
    // Include camera travel and bank between updates.
    const pad=r+8.6+.117*(Math.abs(x-eye.x)+Math.abs(y-eye.y)+Math.abs(z-eye.z));
    for(let j=0;j<6;j++){
      const plane=volume.planes[j],n=plane.normal;
      if(x*n.x+y*n.y+z*n.z+plane.constant < -pad)return false;
    }
    return true;
  }
  function submit(camera){
    if(!camera)return;
    if(!dirty&&camera.aspect===aspect&&Math.abs(fov-camera.fov)<2&&
      camera.position.distanceToSquared(eye)<64&&Math.abs(camera.quaternion.dot(rotation))>.99936)return;
    dirty=false;
    eye.copy(camera.position);rotation.copy(camera.quaternion);
    aspect=camera.aspect;fov=camera.fov;
    volume.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const [mesh,{count,matrix:m,color:c,extent:e,boxes,rows,size}] of records){
      // Drop stale tile references when moving into a sparser region.
      if(rows&&rows.length>size)rows.length=size;
      if(!count){mesh.count=0;continue;}
      const a=mesh.instanceMatrix.array,b=mesh.instanceColor?.array;
      let visible=0;
      if(rows){
        for(let i=0;i<size;i++){
          const r=rows[i];
          if(!inView(r.box,0))continue;
          const n=r.count;
          a.set(n*16===r.m.length?r.m:r.m.subarray(0,n*16),visible*16);
          b.set(n*3===r.c.length?r.c:r.c.subarray(0,n*3),visible*3);
          visible+=n;
        }
      }else if(mirror){
        // Merge adjacent spans to avoid making a temporary view per block.
        let first=0;
        for(let start=0,i=0;first<count;start+=block,i+=7){
          if(start<count&&inView(boxes,i))continue;
          const end=Math.min(start,count);
          if(end>first){
            a.set(m.subarray(first*16,end*16),visible*16);
            if(b)b.set(c.subarray(first*3,end*3),visible*3);
            visible+=end-first;
          }
          first=start+block;
        }
      }else for(let i=0;i<count;i++){
        if(!intersects(e[i*4],e[i*4+1],e[i*4+2],e[i*4+3]))continue;
        for(let k=0;k<16;k++)a[visible*16+k]=m[i*16+k];
        if(b)for(let k=0;k<3;k++)b[visible*3+k]=c[i*3+k];
        visible++;
      }
      mesh.count=visible;
      if(visible){
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,visible*16);
        mesh.instanceMatrix.needsUpdate=true;
        if(b){
          mesh.instanceColor.clearUpdateRanges();
          mesh.instanceColor.addUpdateRange(0,visible*3);
          mesh.instanceColor.needsUpdate=true;
        }
      }
    }
  }
  return {record,tiles,submit,dispose(){records.clear();}};
}

// Conservative world-space bounds shared by tree runs and meadow tiles.
// Pad above the tallest twig plus lateral wind, yaw and root shear.
export function plantBox(box,a,m,begin=0,end=m.length){
  let left=Infinity,right=-Infinity,base=Infinity,top=-Infinity,back=Infinity,front=-Infinity,radius=0;
  for(let i=begin;i<end;i+=16){
    const x=m[i+12],y=m[i+13],z=m[i+14];
    left=Math.min(left,x);right=Math.max(right,x);
    base=Math.min(base,y);top=Math.max(top,y);
    back=Math.min(back,z);front=Math.max(front,z);
    radius=Math.max(radius,1.25*Math.abs(m[i+5])+Math.abs(m[i])+Math.abs(m[i+2])+Math.abs(m[i+1])+Math.abs(m[i+9]));
  }
  box[a]=(left+right)*.5;box[a+1]=(base+top)*.5;box[a+2]=(back+front)*.5;
  box[a+3]=(right-left)*.5;box[a+4]=(top-base)*.5;box[a+5]=(front-back)*.5;box[a+6]=radius;
  return box;
}
