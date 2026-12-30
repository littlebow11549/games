// Bake the live continuous flight controller into portable review clips.
// In-game the live bones remain authoritative for controller input and IK.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as T from '../../vendor/three/three.module.js';
import {createRider} from '../../js/riders/index.js';
import {measure} from '../../js/riders/dimensions.js';
import {addFittings} from '../../js/riders/fittings.js';
import {addTangents} from './tangents.mjs';
import {lineLegs} from './linings.mjs';
import {includeEquipment} from './equipment.mjs';
import {fitHandle} from './handle.mjs';
import {skeletonFor,bindSkin} from './bind.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const [dir,dest,...ids]=process.argv.slice(2);
const levels=['low','medium','high'];
const order=['blade','angel','pilot','psy','armor'];
const source=JSON.parse(fs.readFileSync(new URL('../../../docs/art-requests/deliveries/AR-122/manifest-v1.json',import.meta.url)));
import {clips,durationOf,frame} from '../../js/riders/motions.js';
const types=new Map([[Uint8Array,5121],[Uint16Array,5123],[Float32Array,5126]]);
function transforms(matrix){
  const t=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
  matrix.decompose(t,q,s);
  return {translation:t.toArray(),rotation:q.toArray(),scale:s.toArray()};
}
function arrayBounds(a,n){
  const min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity);
  for(let i=0;i<a.length;i++){
    min[i%n]=Math.min(min[i%n],a[i]);max[i%n]=Math.max(max[i%n],a[i]);
  }
  return {min,max};
}
const pads=(n,t=0)=>Buffer.alloc((4-n%4)%4,t);
async function pack(id,q,actor,rig,mesh){
  const chunks=[],views=[],accessors=[];let length=0;
  function buffer(bytes,target){
    const raw=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength),pad=pads(raw.length);
    const view=views.length;
    views.push({buffer:0,byteOffset:length,byteLength:raw.length,target});
    chunks.push(raw,pad);length+=raw.length+pad.length;
    return view;
  }
  function field(a,type,width,normalized=false,target,bounds=false){
    const ix=accessors.length;
    accessors.push({bufferView:buffer(a,target),componentType:types.get(a.constructor),type,
      count:a.length/width,normalized:normalized||undefined,...(bounds?arrayBounds(a,width):{})});
    return ix;
  }
  const attrs={
    POSITION:field(mesh.position,'VEC3',3,false,34962,true),
    NORMAL:field(mesh.normal,'VEC3',3,false,34962),
    TANGENT:field(mesh.tangent,'VEC4',4,false,34962),
    TEXCOORD_0:field(mesh.uv,'VEC2',2,true,34962),
    JOINTS_0:field(mesh.joint,'VEC4',4,false,34962),
    WEIGHTS_0:field(mesh.weight,'VEC4',4,true,34962)
  };
  const indices=field(mesh.index,'SCALAR',1,false,34963);
  const bodyJoints=rig.joints.slice();
  const preview=process.env.SR_ASSEMBLY==='yes'?includeEquipment(id,rig,actor,field):null;
  const nodes=rig.joints.map(({name,local,bone})=>({name,...transforms(preview?bone.matrix:local)}));
  rig.joints.forEach((j,i)=>{if(j.parent!==-1)(nodes[j.parent].children??=[]).push(i);});
  const skin={name:id+' flight',skeleton:0,joints:bodyJoints.map((_,i)=>i),inverseBindMatrices:
    field(new Float32Array(bodyJoints.flatMap(j=>j.inverse.toArray())),'MAT4',16)};
  const animations=[];
  for(const name of clips){
    const duration=durationOf(name);
    const num=name==='Hover'?44:32;
    const frames=Array.from({length:num+1},(_,i)=>{
      actor.update(frame(name,i/num,duration));actor.root.updateMatrixWorld(true);
      return rig.joints.map(j=>transforms(j.bone.matrix));
    });
    // Crossfade the tail of each looping clip to its own first sample.
    // The launch clip is intentionally one-shot, like the live controller.
    const channels=[],samplers=[];
    const input=field(new Float32Array(frames.map((_,i)=>duration*i/num)),'SCALAR',1,false,undefined,true);
    for(let i=0;i<nodes.length;i++){
      for(const key of ['translation','rotation','scale']){
        const track=frames.map(f=>f[i][key]),n=track[0].length;
        if(track.every(p=>p.every((v,k)=>Math.abs(v-nodes[i][key][k])<1e-6)))continue;
        if(name!=='Launch')for(let j=0;j<=5;j++){
          const p=track[num-5+j],weight=(1-Math.cos(j*Math.PI/5))*.5;
          if(n===4)new T.Quaternion().fromArray(p).slerp(new T.Quaternion().fromArray(track[0]),weight).toArray(p);
          else p.forEach((v,k)=>p[k]=v+(track[0][k]-v)*weight);
        }
        const output=field(new Float32Array(track.flat()),'VEC'+n,n);
        channels.push({sampler:samplers.length,target:{node:i,path:key}});
        samplers.push({input,output,interpolation:'LINEAR'});
      }
    }
    animations.push({name,samplers,channels});
  }
  nodes.push({name:id+' • AR-122',mesh:0,skin:0});
  const images=[];
  for(const [i,name] of ['Base color','Roughness + metal','Tangent normal'].entries()){
    const dim=(i===0?[1536,2048,4096]:[512,1024,1536])[levels.indexOf(q)];
    const cache=path.join(dir,id+'-pbr'+i+'-'+dim+'.jpg');
    if(dim===4096)fs.copyFileSync(path.join(dir,id+'-0.img'),cache);
    else if(!fs.existsSync(cache))await sharp(path.join(dir,id+'-'+i+'.img')).resize(dim,dim)
      .jpeg({quality:i===0?93:90,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(cache);
    const data=fs.readFileSync(cache);
    images.push({name,bufferView:buffer(data),mimeType:'image/jpeg'});
  }
  const materials=[{name:id+' • PBR',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:1}},
    normalTexture:{index:2,scale:.78}}];
  const gltf={asset:{version:'2.0',generator:'Skybound Riders • AR-122 mobile rigs'},
    extras:{role:id,quality:q,sourceSHA256:source.jobs.find(c=>c.id===id).sha256,forward:'-Z',controller:'SR-14',metresPerUnit:measure(id).unit,eyeAnchor:{parent:'Head',translation:[0,.095,-.086]}},
    scene:0,scenes:[{nodes:[0,nodes.length-1]}],nodes,skins:[skin],animations,
    meshes:[{name:id,primitives:[{indices,attributes:attrs,material:0}]}],
    materials,images,textures:images.map((_,i)=>({source:i})),bufferViews:views,accessors,buffers:[{byteLength:length}]};
  preview?.(gltf);
  const json=Buffer.from(JSON.stringify(gltf));const jp=pads(json.length,32);
  const glbLength=length+json.length+jp.length+28;
  const head=new Uint32Array([0x46546c67,2,glbLength,json.length+jp.length,0x4e4f534a]);
  const binary=new Uint32Array([length,0x004e4942]);
  const glb=Buffer.concat([Buffer.from(head.buffer),json,jp,Buffer.from(binary.buffer),...chunks]);
  if(glb.length!==glbLength)throw Error('length');
  const filename='skybound_riders_charactor0'+(order.indexOf(id)+1)+'_'+id+'_ar122_'+q+(preview?'_assembly':'')+'.glb';
  fs.writeFileSync(path.join(dest,filename),glb);
  console.log(filename,mesh.index.length/3,'tri',rig.joints.length,'bones',glb.length,'bytes');
}
fs.mkdirSync(dest,{recursive:true});
for(const id of ids.length?ids:order){
  for(const q of process.env.SR_QUALITY?[process.env.SR_QUALITY]:levels){
    const actor=createRider(id,q,'assembly');addFittings(actor);
    const rig=skeletonFor(actor);
    for(const j of rig.joints)if(j.parent!==-1&&rig.joints[j.parent].bone!==j.bone.parent)
      throw Error(j.name+' hierarchy '+j.bone.parent.name);
    const data=bindSkin(path.join(dir,id+'-'+q+'.cut'),id,rig);
    lineLegs(data,id,rig,q);
    if(id==='pilot')fitHandle(data,actor,rig);
    await addTangents(data,dir);
    await pack(id,q,actor,rig,data);actor.dispose();
  }
}
