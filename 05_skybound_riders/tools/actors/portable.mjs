// Independent parse of the standalone assets with the stock Three.js loader.
// Node has no native ImageBitmap. Decode the actual JPEG bytes with sharp
// and make them available to the CPU loader. Browser rendering is tested separately.
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {clips} from '../../js/riders/motions.js';
const [dir,dest]=process.argv.slice(2);
const request=createRequire(path.resolve(dir,'build/package.json'));
const validator=request('gltf-validator');
const sharp=createRequire(import.meta.url)('sharp');
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{
  const {info,data}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return {width:info.width,height:info.height,data};
};
const THREE=await import(path.dirname(request.resolve('three'))+'/three.module.js');
const {GLTFLoader}=await import(request.resolve('three/addons/loaders/GLTFLoader.js'));
const files=fs.readdirSync(dest).filter(n=>n.includes('_ar122_')&&n.endsWith('.glb'));
const log=[];
for(const name of files){
  const bytes=new Uint8Array(fs.readFileSync(path.join(dest,name)));
  const check=await validator.validateBytes(bytes,{maxIssues:25});
  const {numErrors,numWarnings,messages}=check.issues;
  if(numErrors||numWarnings)console.warn(name,messages.filter(m=>m.severity<2).slice(0,3));
  assert.equal(numErrors+numWarnings,0);
  const loader=new GLTFLoader();
  const loaded=await loader.parseAsync(bytes.buffer,'');
  const scene=loaded.scene,model=[],mixer=new THREE.AnimationMixer(scene),gear=name.endsWith('_assembly.glb');
  scene.traverse(o=>{if(o.isSkinnedMesh)model.push(o);});
  assert.equal(model.length,gear?2:1);assert.deepEqual(loaded.animations.map(a=>a.name),clips);
  const mat=model[0].material;
  const sizes=[mat.map,mat.normalMap,mat.metalnessMap].map(t=>[t.image.width,t.image.height]);
  assert(sizes.every(([w,h])=>w>=512&&h===w));
  const p=new THREE.Vector3(),bounds=new THREE.Box3();
  let n=0;
  for(const action of loaded.animations){
    const a=mixer.clipAction(action);a.play();
    for(const progress of [0,.33,.5,.98]){
      mixer.setTime(action.duration*progress);
      scene.updateMatrixWorld(true);
      for(const body of model){
        body.skeleton.update();bounds.makeEmpty();
        for(let i=0;i<body.geometry.attributes.position.count;i+=17){
          body.getVertexPosition(i,p);
          bounds.expandByPoint(p);
        }
        const ends=[...bounds.min.toArray(),...bounds.max.toArray()];
        assert(ends.every(x=>Number.isFinite(x)&&Math.abs(x)<4.9),name+' '+action.name+' bounds '+ends);
        assert(bounds.min.y>=-1.55,name+' ground');
        n++;
      }
    }
    a.stop();
  }
  console.log(name,'PASS',n,'samples',model.length,'meshes');
  log.push({name,sizes,samples:n,meshes:model.length,numErrors,numWarnings});
  for(const m of model){m.skeleton.dispose();m.geometry.dispose();m.material.dispose();}
  mixer.uncacheRoot(scene);
}
assert(files.length>0);
fs.writeFileSync(path.join(dir,'check-'+path.basename(dest)+'.json'),JSON.stringify(log,null,2));
