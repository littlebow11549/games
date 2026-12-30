import * as T from '../../vendor/three/three.module.js';

// All four columns matter for terrain-aligned plants. Copy directly
// into the GPU upload prefix without allocating per-instance subarrays.
function put(a,i,m,j){
  a[i]=m[j];a[i+1]=m[j+1];a[i+2]=m[j+2];a[i+3]=m[j+3];
  a[i+4]=m[j+4];a[i+5]=m[j+5];a[i+6]=m[j+6];a[i+7]=m[j+7];
  a[i+8]=m[j+8];a[i+9]=m[j+9];a[i+10]=m[j+10];a[i+11]=m[j+11];
  a[i+12]=m[j+12];a[i+13]=m[j+13];a[i+14]=m[j+14];a[i+15]=m[j+15];
}

// Preserve the complete planting list for collision and shade. On tiers
// with a planar sea mirror, the reflected camera has the same symmetric
// projection as the player. A sphere at (x,-y,z) in the main frustum is
// therefore potentially visible in the mirror. Keep the union in original
// order for both passes. These instanced meshes do not cast shadow maps.
export function canopyView(mirror=false,meadow=false){
  const volume=new T.Frustum(),matrix=new T.Matrix4();
  const block=24;
  // Stems are close to the moving camera. A smaller reuse window makes
  // their conservative padding much cheaper without touching the forest.
  const minimum=meadow&&!mirror?5.7:8;
  let travel=minimum;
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
  function tiles(mesh,end=Infinity,horizontal=false,indexed=false){
    const rows=[];
    const entry={rows,size:0,count:0,limit:(end+minimum+.1)**2,horizontal,indexed,end};
    records.set(mesh,entry);
    return {
      clear(){entry.count=0;entry.size=0;dirty=true;},
      push(m,c,box,ids){
        // Indexed rows refer to the flowers already in the tile. Their
        // output budget is a camera-centred disk, not the whole tile set.
        const n=indexed?ids.length:Math.min(mesh.instanceMatrix.count-entry.count,m.length/16);
        if(n<=0)return;
        dirty=true;
        const i=entry.size++,r=(rows[i]??={});
        r.m=m;r.c=c;r.box=box;r.ids=ids;r.count=n;entry.count+=n;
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
    const pad=r+travel+.6+.117*(Math.abs(x-eye.x)+Math.abs(y-eye.y)+Math.abs(z-eye.z));
    for(let j=0;j<6;j++){
      const plane=volume.planes[j],n=plane.normal;
      if(x*n.x+y*n.y+z*n.z+plane.constant < -pad)return false;
    }
    return true;
  }
  function outside(box,limit){
    const dx=Math.max(0,Math.abs(box[0]-eye.x)-box[3]);
    const dz=Math.max(0,Math.abs(box[2]-eye.z)-box[5]);
    return dx*dx+dz*dz>limit;
  }
  function submit(camera,inValley=false){
    if(!camera)return;
    const tight=meadow&&!mirror&&inValley;
    const distance=tight?minimum:8;
    if(travel!==distance){travel=distance;dirty=true;}
    if(meadow&&!dirty){
      for(const [mesh,data] of records){
        if(data.sleeping&&mesh.visible){dirty=true;break;}
      }
    }
    if(!dirty&&camera.aspect===aspect&&Math.abs(fov-camera.fov)<2&&
      camera.position.distanceToSquared(eye)<travel*travel&&Math.abs(camera.quaternion.dot(rotation))>.99936)return;
    dirty=false;
    eye.copy(camera.position);rotation.copy(camera.quaternion);
    aspect=camera.aspect;fov=camera.fov;
    volume.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const [mesh,data] of records){
      const {count,matrix:m,color:c,extent:e,boxes,rows,size}=data;
      // Drop stale tile references when moving into a sparser region.
      if(rows&&rows.length>size)rows.length=size;
      if(!count){mesh.count=0;continue;}
      if(meadow){
        data.sleeping=!mesh.visible;
        if(data.sleeping){mesh.count=0;continue;}
      }
      const a=mesh.instanceMatrix.array,b=mesh.instanceColor?.array;
      let visible=0;
      if(data.indexed){
        // Pick the sculpted cups by their actual camera range. In chase
        // mode the rider can be over 15 m ahead of the camera. The mirror
        // uses the same roots reflected vertically through the sea.
        const limit=(data.end+travel+.1)**2;
        for(let i=0;i<size;i++){
          const {m,c,ids,box}=rows[i];
          if(box&&outside(box,limit))continue;
          for(let j=0;j<ids.length;j++){
            const u=16*ids[j],v=3*ids[j];
            const x=m[u+12],y=m[u+13],z=m[u+14],dx=x-eye.x,dz=z-eye.z;
            const planar=dx*dx+dz*dz;
            if(planar>limit)continue;
            const main=planar+(y-eye.y)**2<=limit,water=mirror&&planar+(y+eye.y)**2<=limit;
            if(!main&&!water)continue;
            const h=m[u+5],radius=.74*(Math.abs(m[u])+Math.abs(m[u+2])+h);
            if(!(main&&intersects(x,y+h*.5,z,radius))&&!(water&&intersects(x,-y-h*.5,z,radius)))continue;
            const t=16*visible,q=3*visible;
            put(a,t,m,u);
            b[q]=c[v];b[q+1]=c[v+1];b[q+2]=c[v+2];visible++;
          }
        }
      }else if(rows&&!mirror){
        // Read cached root arrays in place. Previously a cell change
        // packed every plant, backed up that buffer and copied again.
        for(let i=0;i<size;i++){
          const row=rows[i],m=row.m,c=row.c,box=row.box;
          if(box){
            if(tight&&outside(box,data.limit))continue;
            // Include the height offset at the centre of each individual
            // sphere and the additional angular margin over the whole row.
            const r=1.12*box[6]+1.117*(box[3]+box[4]+box[5]);
            if(!intersects(box[0],box[1],box[2],r))continue;
          }
          for(let j=0,k=0;j<row.count*16;j+=16,k+=3){
            const x=m[j+12],y=m[j+13],z=m[j+14];
            const dx=x-eye.x,dy=data.horizontal?0:y-eye.y,dz=z-eye.z;
            // Ends are exactly the shader fade limits plus camera travel.
            if(tight&&dx*dx+dy*dy+dz*dz>data.limit)continue;
            const h=m[j+5],w=Math.abs(m[j])+Math.abs(m[j+2]);
            const radius=.74*(w+h)+Math.abs(m[j+1])+Math.abs(m[j+9]);
            if(!intersects(x,y+h*.5,z,radius))continue;
            const u=visible*16,v=visible*3;
            put(a,u,m,j);
            b[v]=c[k];b[v+1]=c[k+1];b[v+2]=c[k+2];visible++;
          }
        }
      }else if(rows){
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
        put(a,visible*16,m,i*16);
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
