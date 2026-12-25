import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {textureCompress, dedup, prune, resample, meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const [src,out,lod]=process.argv.slice(2),far=lod==='far';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read(src);
for(const a of d.getRoot().listAnimations()){
 if(!['tap','hit'].includes(a.getName()))continue;
 const target=a.getName()==='tap'?.6:.8;
 for(const ac of new Set(a.listSamplers().map(s=>s.getInput()))){
  const arr=ac.getArray();if(arr&&arr.length>1&&Math.abs(arr[arr.length-1]-target)<.042){arr[arr.length-1]=target;ac.setArray(arr);}
 }
}
// Remove tracks whose samples equal the node's rest property, not merely constant;
// leaves cross-fades and non-rest base pose channels intact.
let removed=0
for(const anim of d.getRoot().listAnimations()){
 for(const ch of anim.listChannels()){
  const sa=ch.getSampler(), n=ch.getTargetNode(), path=ch.getTargetPath(), ar=sa.getOutput().getArray();
  let target=path==='translation'?n.getTranslation():path==='rotation'?n.getRotation():path==='scale'?n.getScale():path==='weights'?(n.getWeights().length?n.getWeights():n.getMesh()?.getWeights()):null;
  if(path==='weights'&&(!target||!target.length))target=Array(sa.getOutput().getCount()/sa.getInput().getCount()).fill(0);
  if(!target||!target.length||!ar||ar.length%target.length!==0||sa.getInterpolation()==='CUBICSPLINE')continue;
  let eq=true;for(let k=0;k<ar.length;k++){if(Math.abs(ar[k]-target[k%target.length])>1e-5){eq=false;break;}}
  if(eq){anim.removeChannel(ch);ch.dispose();removed++;}
 }
 for(const sa of anim.listSamplers()){if(!anim.listChannels().some(ch=>ch.getSampler()===sa)){anim.removeSampler(sa);sa.dispose();}}
}console.log('removed default static tracks',removed)
await d.transform(
 textureCompress({encoder:sharp,slots:/baseColorTexture/,targetFormat:'jpeg',resize:far?[1024,1024]:[2048,2048],quality:far?72:90,chromaSubsampling:'4:4:4'}),
 textureCompress({encoder:sharp,slots:/normalTexture/,targetFormat:'jpeg',resize:far?[512,512]:[1024,1024],quality:far?70:88,chromaSubsampling:'4:4:4'}),
 textureCompress({encoder:sharp,slots:/metallicRoughnessTexture/,targetFormat:'jpeg',resize:far?[512,512]:[1024,1024],quality:far?68:83,chromaSubsampling:'4:4:4'}),
 resample(),dedup(),prune(),
 meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:far?12:14,quantizeNormal:far?8:10,quantizeTexcoord:far?11:12,quantizeWeight:8})
)
await io.write(out,d);
console.log('OUT',out,fs.statSync(out).size);
const check=await io.read(out);
console.log('clips',check.getRoot().listAnimations().map(x=>[x.getName(),x.listSamplers().reduce((m,s)=>Math.max(m,...s.getInput().getArray()),0)]));
console.log('textures',check.getRoot().listTextures().map(t=>[t.getName(),t.getSize(),t.getImage().length]));
