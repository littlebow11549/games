// node tests/hands-surface.mjs
// Check the welded skin rather than a silhouette or a count of primitives.
import assert from 'node:assert/strict';
import {DetachedBindMode,Matrix4,PerspectiveCamera,Vector3} from '../vendor/three/three.module.js';
import {makeViewArms} from '../js/riders/view-arms.js';
import {abilities} from '../js/abilities.js';
import {RIDERS} from '../js/config.js';

const a=new Vector3(),b=new Vector3(),c=new Vector3(),cross=new Vector3();
const camera=new PerspectiveCamera(93,390/844,.21,26700);

function closedSkin({index,attributes},limb) {
  const {start,end}=limb.skin;
  const edges=new Map(),nodes=new Set();
  let faces=0,volume=0;
  function edge(x,y) {
    const key=Math.min(x,y)*65536+Math.max(x,y);
    const pair=edges.get(key)||{count:0,balance:0};
    pair.count++;
    pair.balance+=Math.sign(y-x);
    edges.set(key,pair);
  }
  for(let i=0;i<index.count;i+=3) {
    const x=index.array[i],y=index.array[i+1],z=index.array[i+2];
    if(x<start||x>=end)continue;
    for(const j of [x,y,z]) {
      assert(j>=start&&j<end,'skin index outside the hand');
      nodes.add(j);
    }
    edge(x,y);edge(y,z);edge(z,x);
    a.fromBufferAttribute(attributes.position,x);
    b.fromBufferAttribute(attributes.position,y);
    c.fromBufferAttribute(attributes.position,z);
    volume+=cross.crossVectors(b,c).dot(a);
    faces++;
  }
  for(const {count,balance} of edges.values()) {
    assert.equal(count,2,'open seam or non-manifold edge');
    assert.equal(balance,0,'inconsistent winding');
  }
  assert.equal(nodes.size,end-start);
  assert.equal(nodes.size-edges.size+faces,2,'closed hand, no handles');
  assert(volume>0,'inside-out skin');
}

function contact(mesh,limb) {
  const {start,end}=limb.skin;
  const {skinIndex}=mesh.geometry.attributes;
  const byBone=new Map();
  const gap=[Infinity,Infinity,Infinity,Infinity,Infinity,Infinity];
  for(const {a,b,c,i} of limb.digits)for(const b0 of [a,b,c])byBone.set(b0.boneIndex,i);
  const inv=new Matrix4().copy(limb.hand.matrixWorld).invert();
  for(let i=start;i<end;i++) {
    mesh.getVertexPosition(i,a).applyMatrix4(inv);
    const k=byBone.get(skinIndex.getX(i))??5;
    // Third-person handlebar radius. Sample the pad facing the cylinder.
    const mm=Math.hypot(a.y*1000+79,a.z*1000-43)-26;
    gap[k]=Math.min(gap[k],mm);
  }
  return gap;
}

let maxGap=0;
for(const [tier,quality] of ['low','medium','high'].entries())for(const id of RIDERS) {
  const rig=makeViewArms(quality,id),mesh=rig.root.children[0],g=mesh.geometry;
  try {
    assert.equal(rig.root.children.length,1);
    assert(!Array.isArray(mesh.material));
    assert.equal(mesh.skeleton.bones.length,37);
    assert.equal(mesh.bindMode,DetachedBindMode);
    const {position,skinWeight,skinIndex}=g.attributes;
    assert(position.count<[7104,11904,18304][tier],'arm buffer allocation');
    assert(g.index.count/3<=[11200,15800,22000][tier],'arm triangle budget');
    for(const {array} of Object.values(g.attributes))assert(array.every(Number.isFinite));
    for(let i=0;i<position.count;i++) {
      const x=skinWeight.getX(i),y=skinWeight.getY(i);
      assert(x>=0&&y>=0&&Math.abs(x+y-1)<1e-6);
      assert(skinIndex.getX(i)<37&&skinIndex.getY(i)<37);
    }
    for(const limb of rig.limbs)closedSkin(g,limb);
    for(const age of [0,.271,.581,.85]) {
      const f={time:2.4,skillCooldown:abilities[id].cooldown-age,
        flow:{bankArm:age-.42,liftArm:.971,pressure:.634}};
      let first;
      for(const distance of [0,13828,23125]) {
        camera.position.set(distance*.174+.116,476.21,distance);
        camera.rotation.set(.367,-1.023,.133);
        camera.updateMatrixWorld(true);
        rig.update({camera,f,reduced:false});
        rig.root.updateMatrixWorld(true);
        mesh.skeleton.update();
        const palette=mesh.skeleton.boneMatrices;
        if(!first)first=palette.slice();
        else assert.deepEqual(palette,first,'moving the camera must not quantise the skin');
      }
      if(id==='pilot')for(const limb of rig.limbs) {
        const mm=contact(mesh,limb);
        maxGap=Math.max(maxGap,...mm.map(Math.abs));
        assert(mm.every(d=>Math.abs(d)<2.35),quality+' pad to grip gaps '+mm);
      }
    }
    console.log(id,quality,position.count,'vertices',g.index.count/3,'triangles');
  }finally{rig.dispose();}
}
console.log('Closed hands and camera-stable skeletons. Largest sampled grip gap',maxGap.toFixed(2),'mm');
