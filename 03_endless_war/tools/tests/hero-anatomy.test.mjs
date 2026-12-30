import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const T=await import('three');
const { GLTFLoader }=await import('../../vendor/three/loaders/GLTFLoader.js');
const { repairHeroSkin }=await import('../../js/world/hero-pose.js');
const { tailorActor }=await import('../../js/world/hero-detail.js');

const read=name=>readFileSync(new URL('../../assets/runtime/models/'+name,import.meta.url));
function mazeClip(name,mesh) {
  const bones=new Map(mesh.skeleton.bones.map(b=>[b.name.replace(/^mixamorig:?/i,''),b.name]));
  const c=JSON.parse(read(name+'-maze-actions.json')).clips.find(c=>c.name===(name==='model05'?'shoot':'chop'));
  return new T.AnimationClip(c.name,c.times.at(-1),c.tracks.map(t=>
    new T.QuaternionKeyframeTrack(bones.get(t.joint)+'.quaternion',c.times,t.values)));
}

test('Six fitted heads and both hands gain local samples without opening UV cuts during attack',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  globalThis.location={search:'?battle=1&look=film'};
  try{
    for(const [ix,id] of ['weiyan','shenting','baizhi','yueli','hailan','shipo'].entries()){
      const name='model0'+(ix+1),file=read(name+'.glb');
      const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
      const root=gltf.scene;
      repairHeroSkin(root,id);
      let mesh;root.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
      const src=mesh.geometry,old=src.attributes.position.count;
      tailorActor(root,id);
      const g=mesh.geometry,{position:p,skinWeight:w,skinIndex:j}=g.attributes;
      const {scale}=g.userData.ewTailoring;
      const a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3();
      const first=new Map(),seams=[];
      const keyOf=i=>a.fromBufferAttribute(p,i).toArray().join(',');
      const uv=g.attributes.uv;
      function matchingEdge(k,ring){
        const centre=mid.fromBufferAttribute(p,k);
        for(const u of ring)for(const v of ring)if(u<v){
          if(Math.fround(.5*(uv.getX(u)+uv.getX(v)))!==uv.getX(k)||
            Math.fround(.5*(uv.getY(u)+uv.getY(v)))!==uv.getY(k))continue;
          a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);
          if(a.lerp(b,.5).distanceTo(centre)*scale<.003)return [u,v];
        }
      }
      const added={Head:0,LeftHand:0,RightHand:0};
      let curved=0;
      // Group by the original edge, not by the final point. Two displaced
      // copies on opposite sides of a UV seam must not hide a crack.
      const neighbours=Array.from({length:p.count-old},()=>new Set());
      const idx=g.index.array;
      for(let i=0;i<idx.length;i+=3)for(let t=0;t<3;t++){
        const u=idx[i+t],v=idx[i+(t+1)%3];
        if(u>=old&&v<old)neighbours[u-old].add(v);
        if(v>=old&&u<old)neighbours[v-old].add(u);
      }
      for(let k=old;k<p.count;k++){
        const bone=mesh.skeleton.bones[j.getX(k)].name.match(/Head|LeftHand|RightHand/)?.[0];
        if(!bone||w.getX(k)<.24)continue;
        const edge=matchingEdge(k,neighbours[k-old]);
        assert.ok(edge,id+' original edge');
        const key=edge.map(keyOf).sort().join('|');
        if(first.has(key))seams.push([k,first.get(key)]);
        else first.set(key,k);
        const [u,v]=edge;
        a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);
        if(a.distanceTo(b)*scale>=.0205)continue; // already split in r37
        added[bone]++;
        const deviation=mid.lerpVectors(a,b,.5).distanceTo(a.fromBufferAttribute(p,k))*scale;
        if(deviation>1e-5)curved++;
        assert.ok(deviation<.0028,id+' projection bound');
      }
      assert.ok(Object.values(added).every(n=>n>70)&&curved>180&&seams.length>10,id+' local coverage');
      const clip=gltf.animations.find(c=>c.name===(ix===5?'punch_right':'chop'))||mazeClip(name,mesh);
      const mixer=new T.AnimationMixer(root);
      mixer.clipAction(clip).play();
      let worst=0;
      for(let t=0;t<12;t++){
        mixer.setTime(clip.duration*t/12);
        root.updateMatrixWorld(true);
        for(const [u,v] of seams){
          mesh.applyBoneTransform(u,a.fromBufferAttribute(p,u));
          mesh.applyBoneTransform(v,b.fromBufferAttribute(p,v));
          worst=Math.max(worst,a.distanceTo(b)*scale);
        }
      }
      console.log(id,g.index.count/3,added,{curved,seams:seams.length,worst});
      assert.ok(worst<1e-6,id+' animated seam');
    }
  }finally{delete globalThis.location;}
});
