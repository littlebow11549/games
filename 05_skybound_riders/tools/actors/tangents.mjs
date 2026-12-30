// Generate the tangent basis once in the rest pose. Duplicate only mirrored
// UV corners so the bitangent sign remains constant per triangle.
import {createRequire} from 'node:module';
import path from 'node:path';
export async function addTangents(mesh,dir){
  const requireBuild=createRequire(path.resolve(dir,'build','package.json'));
  const {MeshoptTangents:m}=await import(requireBuild.resolve('meshoptimizer'));
  await m.ready;
  const {position,normal,uv,index}=mesh;
  const tangents=m.generateTangents(new Uint32Array(index),position,3,normal,3,Float32Array.from(uv,u=>u/65535),2,['Compatible']);
  const length=position.length/3,source=[],repeats=new Map();
  const signs=new Int8Array(length),result=new Float32Array(4*length*2);
  for(let i=0;i<index.length;i++){
    const v=index[i],sign=tangents[i*4+3]<0?-1:1;
    let dst=v;
    if(!signs[v])signs[v]=sign;
    if(signs[v]!==sign){
      if(!repeats.has(v)){
        repeats.set(v,length+source.length);
        source.push(v);
      }
      dst=repeats.get(v);
      if(dst>65535)throw Error('Too many UV seams');
      index[i]=dst;
    }
    if(result[4*dst+3])continue;
    const x=normal[3*v],y=normal[3*v+1],z=normal[3*v+2];
    let u=tangents[4*i],w=tangents[4*i+1],a=tangents[4*i+2];
    const dot=x*u+y*w+z*a;
    u-=dot*x;w-=dot*y;a-=dot*z;
    if(Math.hypot(u,w,a)<1e-6){
      if(Math.abs(y)<.91){u=-z;w=0;a=x;}
      else{u=y;w=-x;a=0;}
    }
    const scale=1/Math.hypot(u,w,a);
    result.set([u*scale,w*scale,a*scale,sign],4*dst);
  }
  for(const [key,stride] of Object.entries({position:3,normal:3,uv:2,joint:4,weight:4})){
    const old=mesh[key],copy=new old.constructor((length+source.length)*stride);
    copy.set(old);
    for(let j=0;j<source.length;j++)for(let k=0;k<stride;k++)copy[(length+j)*stride+k]=old[source[j]*stride+k];
    mesh[key]=copy;
  }
  mesh.tangent=result.slice(0,(length+source.length)*4);
}
