import * as T from '../../vendor/three/three.module.js';

// Phone profile only. Keep the full planting list for the collision probes
// and the rolling shade map. Submit just the visible instances for the main
// pass. High quality keeps both hemispheres for its shadow / mirror cameras.
export function canopyView(){
  const volume=new T.Frustum(),matrix=new T.Matrix4(),bounds=new T.Sphere();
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
          extent:new Float32Array(capacity*4)};
        records.set(mesh,data);
      }
      data.count=count;
      if(!count)continue;
      const m=data.matrix;
      m.set(mesh.instanceMatrix.array.subarray(0,count*16));
      if(attr)data.color.set(attr.array.subarray(0,count*3));
      for(let i=0;i<count;i++){
        const h=Math.abs(m[i*16+5]),w=Math.abs(m[i*16])+Math.abs(m[i*16+2]);
        const slope=Math.abs(m[i*16+1])+Math.abs(m[i*16+9]);
        data.extent[i*4]=m[i*16+12];
        data.extent[i*4+1]=m[i*16+13]+h*.5;
        data.extent[i*4+2]=m[i*16+14];
        // Include the highest twig, a full gust and the tilted ground card.
        data.extent[i*4+3]=.74*(w+h)+slope;
      }
    }
  }
  function submit(camera){
    if(!camera)return;
    if(!dirty&&camera.aspect===aspect&&Math.abs(fov-camera.fov)<2&&
      camera.position.distanceToSquared(eye)<64&&Math.abs(camera.quaternion.dot(rotation))>.99936)return;
    dirty=false;
    eye.copy(camera.position);rotation.copy(camera.quaternion);
    aspect=camera.aspect;fov=camera.fov;
    volume.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const [mesh,{count,matrix:m,color:c,extent:e}] of records){
      if(!count)continue;
      const a=mesh.instanceMatrix.array,b=mesh.instanceColor?.array;
      let visible=0;
      for(let i=0;i<count;i++){
        bounds.center.fromArray(e,4*i);
        const dx=Math.abs(bounds.center.x-eye.x),dy=Math.abs(bounds.center.y-eye.y),dz=Math.abs(bounds.center.z-eye.z);
        // Movement until the next recull, including the chase camera's bank.
        bounds.radius=e[4*i+3]+8.6+.117*(dx+dy+dz);
        if(!volume.intersectsSphere(bounds))continue;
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
  return {record,submit,dispose(){records.clear();}};
}
