// Build-only tool. Keep the originals outside runtime and derive all three
// detail levels from the same source. Output is an intermediate, not glTF.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const [dir,...ids]=process.argv.slice(2);
const requireBuild=createRequire(path.resolve(dir,'build','package.json'));
const {MeshoptSimplifier:S}=await import(requireBuild.resolve('meshoptimizer'));
await S.ready;
function read(id){
  const file=fs.readFileSync(path.join(dir,id+'.glb'));
  const end=20+file.readUInt32LE(12);
  const gltf=JSON.parse(file.subarray(20,end)),bin=end+8;
  if(gltf.meshes.length!==1||gltf.meshes[0].primitives.length!==1||gltf.nodes[0].matrix)throw Error(id);
  const prim=gltf.meshes[0].primitives[0];
  function data(i,type,w){
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
    if(v.byteStride||!((type===Uint32Array&&a.componentType===5125)||(type===Float32Array&&a.componentType===5126)))throw Error('stream');
    return new type(file.buffer,file.byteOffset+bin+(v.byteOffset||0)+(a.byteOffset||0),w*a.count);
  }
  gltf.images.forEach((img,i)=>{
    const v=gltf.bufferViews[img.bufferView],start=bin+(v.byteOffset||0);
    fs.writeFileSync(path.join(dir,id+'-'+i+'.img'),file.subarray(start,start+v.byteLength));
  });
  const pos=data(prim.attributes.POSITION,Float32Array,3),normal=data(prim.attributes.NORMAL,Float32Array,3);
  const uv=data(prim.attributes.TEXCOORD_0,Float32Array,2),indices=data(prim.indices,Uint32Array,1);
  const att=new Float32Array(pos.length/3*5);
  for(let v=0;v<pos.length/3;v++){
    for(let j=0;j<3;j++)att[5*v+j]=normal[3*v+j];
    att[5*v+3]=uv[2*v];att[5*v+4]=uv[2*v+1];
  }
  return {pos,att,indices};
}
// Pin a much denser sample of the visible face than of the back of a
// sleeve. Select by front surface rather than raw vertex ID so that UV
// seam copies of one eyelid are not mistaken for extra coverage.
const faces={angel:[.898,.037],blade:[.882,.035],psy:[.883,.044],pilot:[.848,.041],armor:[.86,.04]};
function features(id,pos,level){
  const [eye,width]=faces[id];
  const cell=[.0039,.00315,.00258][level]*(id==='angel'?.85:1);
  const lock=new Uint8Array(pos.length/3),grid=new Map();
  for(let v=0;v<lock.length;v++){
    const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];
    if(Math.abs(x)>width+.012||y<eye-.066||y>eye+.041||z<.0)continue;
    // Eyes, brow and lip contour carry identity even on a phone.
    const important=Math.abs(y-eye)<.013||Math.abs(y-eye+.034)<.009;
    const pitch=cell*(important?.71:1.37);
    const key=(important?1000000:0)+Math.floor(x/pitch)*512+Math.floor(y/pitch);
    const old=grid.get(key);
    if(old==null||z>pos[3*old+2])grid.set(key,v);
  }
  for(const v of grid.values())lock[v]=1;
  return {lock,pins:grid.size};
}
const targets={angel:[22000,33000,46000],blade:[17100,26400,40400],psy:[14600,23200,36400],
  pilot:[12900,19900,31600],armor:[16400,26000,38300]};
for(const id of ids){
  const {pos,att,indices}=read(id);
  console.log(id,indices.length/3);
  for(const [level,quality] of ['low','medium','high'].entries()){
    const start=performance.now(),target=targets[id][level];
    const {lock,pins}=features(id,pos,level);
    const [out,error]=S.simplifyWithAttributes(indices,pos,3,att,5,[.006,.006,.006,.21,.21],lock,
      (target+Math.round(1.75*pins))*3,.5,['RegularizeLight']);
    const [remap,n]=S.compactMesh(out);
    const column=new Float32Array(n*8);
    for(let i=0;i<remap.length;i++){
      const v=remap[i];if(v>=n)continue;
      for(let j=0;j<3;j++)column[v*8+j]=pos[i*3+j];
      for(let j=0;j<5;j++)column[v*8+3+j]=att[i*5+j];
    }
    const header=new Uint32Array([n,out.length]);
    const raw=Buffer.concat([header,column,out].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)));
    fs.writeFileSync(path.join(dir,id+'-'+quality+'.mesh'),raw);
    console.log(id,quality,'pinned',pins,'vertices',n,'faces',out.length/3,'error',error.toFixed(5),'ms',Math.round(performance.now()-start));
  }
}
