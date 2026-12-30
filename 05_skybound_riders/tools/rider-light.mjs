// Build ambient occlusion for the real posed mesh. One byte per vertex. No runtime
// shadow pass, view-dependent texture, or external 3D generator is required.
// Run with Node 22 after editing character geometry: node tools/rider-light.mjs
import * as T from '../vendor/three/three.module.js';
import {createRider} from '../js/riders/index.js';
import {RIDERS} from '../js/config.js';
import {writeFileSync,readFileSync} from 'node:fs';

function pose(rider,state){
  rider.update({time:1.95,dt:1/30,speed:159,turn:0,pitch:0,boost:0,hit:0,takeoff:1,idle:false,reduced:false,...state});
  rider.root.updateMatrixWorld(true);
  const mesh=rider.root.children[0],skin=mesh.skeleton;
  skin.update();
  const g=mesh.geometry, {position,normal,skinIndex,skinWeight}=g.attributes;
  const n=position.count,p=new Float32Array(n*3),norm=new Float32Array(n*3);
  const v=new T.Vector3(),q=new T.Vector3();
  const mat=skin.bones.map((_,j)=>new T.Matrix3().setFromMatrix4(new T.Matrix4().fromArray(skin.boneMatrices,16*j)));
  for(let i=0;i<n;i++){
    mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i)).toArray(p,3*i);
    q.fromBufferAttribute(normal,i).applyMatrix3(mat[skinIndex.getY(i)]);
    v.fromBufferAttribute(normal,i).applyMatrix3(mat[skinIndex.getX(i)]).lerp(q,skinWeight.getY(i)).normalize().toArray(norm,i*3);
  }
  return {n,p,norm,faces:g.index.array.subarray(0,g.groups[0]?.count||g.index.count)};
}
function bake({n,p,norm,faces},steps){
  // Fibonacci sampling. Project the whole mesh on each orthogonal depth plane
  // and integrate unoccluded solid angle in the vertex's outward hemisphere.
  const size=896,z=new Float32Array(size*size),sums=new Float32Array(n),light=new Float32Array(n);
  const x=new Float32Array(n),y=new Float32Array(n),d=new Float32Array(n);
  const dir=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  for(let j=0;j<steps;j++){
    const b=2*(j+.5)/steps-1,a=j*2.39996323,c=Math.sqrt(1-b*b);
    dir.set(c*Math.cos(a),b,c*Math.sin(a));
    right.set(Math.sin(a),0,-Math.cos(a));up.crossVectors(dir,right);
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(let i=0,k=0;i<n;i++,k+=3){
      const u=p[k],v=p[k+1],w=p[k+2];
      x[i]=u*right.x+w*right.z;
      y[i]=u*up.x+v*up.y+w*up.z;
      d[i]=u*dir.x+v*dir.y+w*dir.z;
      minX=Math.min(minX,x[i]);maxX=Math.max(maxX,x[i]);minY=Math.min(minY,y[i]);maxY=Math.max(maxY,y[i]);
    }
    const scale=(size-4)/Math.max(maxX-minX,maxY-minY);
    for(let i=0;i<n;i++){x[i]=(x[i]-minX)*scale+1;y[i]=(y[i]-minY)*scale+1}
    z.fill(-100);
    for(let k=0;k<faces.length;k+=3){
      const l=faces[k],m=faces[k+1],h=faces[k+2],x0=x[l],y0=y[l];
      const ex=x[m]-x0,ey=y[m]-y0,fx=x[h]-x0,fy=y[h]-y0;
      const det=ex*fy-ey*fx;
      if(Math.abs(det)<.001)continue;
      const x1=Math.floor(Math.max(x0,x[m],x[h])),y1=Math.floor(Math.max(y0,y[m],y[h]));
      const start=Math.ceil(Math.min(x0,x[m],x[h])),end=Math.ceil(Math.min(y0,y[m],y[h]));
      for(let iy=end;iy<=y1;iy++)for(let ix=start;ix<=x1;ix++){
        const u=((ix-x0)*fy-(iy-y0)*fx)/det;
        if(u<0||u>1)continue;
        const v=((iy-y0)*ex-(ix-x0)*ey)/det;
        if(v<0||v+u>1)continue;
        const idx=iy*size+ix,depth=d[l]+u*(d[m]-d[l])+v*(d[h]-d[l]);
        if(z[idx]<depth)z[idx]=depth;
      }
    }
    for(let i=0,k=0;i<n;i++,k+=3){
      const facing=norm[k]*dir.x+norm[k+1]*dir.y+norm[k+2]*dir.z;
      if(facing<=0)continue;
      const dz=z[Math.round(y[i])*size+Math.round(x[i])]-d[i];
      sums[i]+=facing;
      if(dz<.0024+.79/(scale*(.28+facing)))light[i]+=facing;
      else light[i]+=facing*Math.min(.54,dz*.95);
    }
  }
  return light.map((v,i)=>sums[i]?v/sums[i]:1);
}
const data=quality=>new URL('../assets/runtime/models/skybound_riders_light01_'+quality+'.bin',import.meta.url);
const verify=process.argv.includes('--verify');
for(const quality of ['low','medium','high']){
  const old=verify?readFileSync(data(quality)):null;
  const header=Buffer.alloc(4*RIDERS.length),chunks=[header];
  for(const [i,id] of RIDERS.entries()){
    const actor=createRider(id,quality),g=actor.root.children[0].geometry;
    const count=g.attributes.position.count;
    if(old){
      if(old.readUInt32LE(4*i)!==count)throw Error('Re-bake '+id+' '+quality);
    }else{
      const a=bake(pose(actor,{}),66),b=bake(pose(actor,{time:3.8,turn:-.7,pitch:.4,boost:.7}),36);
      // Preserve readability on hidden folds brought into light by animation.
      const bytes=Buffer.alloc(count);
      for(let j=0;j<count;j++){
        const v=.42*a[j]+.18*b[j]+.40*Math.max(a[j],b[j]);
        bytes[j]=Math.round(255*Math.min(1,.18+.86*v**1.44));
      }
      chunks.push(bytes);header.writeUInt32LE(count,i*4);
    }
    console.log(quality,id,count);
    actor.dispose();
  }
  if(!verify)writeFileSync(data(quality),Buffer.concat(chunks));
}
