// Run from the game directory with Node 22.7+
// node tests/riders.mjs
// CPU-only geometry and animation regression. Requires no DOM or renderer.
import assert from 'node:assert/strict';
import { Box3, Quaternion, Vector3 } from '../vendor/three/three.module.js';
import { createRider } from '../js/riders/index.js';
import { grips } from '../js/riders/turbines.js';

const socketCount = { pilot:2, blade:3, angel:2, psy:2, armor:6 };
const standard = {
  time:1.156, dt:1/60, speed:154, turn:0, pitch:0, boost:0, hit:0,
  idle:false, takeoff:1, reduced:false
};
const poses = {
  level:{}, idle:{takeoff:0,idle:true,speed:0}, launch:{takeoff:.46,speed:40},
  left:{turn:-1}, right:{turn:1}, climb:{pitch:1}, dive:{pitch:-1},
  burst:{boost:1,speed:444}, impact:{hit:1,speed:0},
  combined:{turn:1,pitch:.99,hit:1,speed:220,boost:1},
  reduced:{turn:-1,pitch:-1,hit:.5,boost:.37,reduced:true}
};
const position = new Vector3(), target = new Vector3(), quaternion = new Quaternion();

function verifyGeometry(root,model) {
  assert(model.isSkinnedMesh);
  let triangles=0, draws=0;
  const resources = new Set(), disposed = new Set();
  root.traverse(node=>{
    if (!node.isMesh) return;
    const { geometry, material } = node;
    const { attributes, index, groups } = geometry;
    assert(index.count>0 && index.count%3===0);
    assert(index.array.every(i=>i<attributes.position.count));
    for (const attr of Object.values(attributes)) {
      assert.equal(attr.count, attributes.position.count);
      assert(attr.array.every(Number.isFinite));
    }
    triangles+=index.count/3;
    draws+=groups.length || 1;
    resources.add(geometry);
    for (const m of [].concat(material)) resources.add(m);
  });
  for (const item of resources) item.addEventListener('dispose',()=>disposed.add(item));
  assert(draws<=2,'Too many material groups');
  const bones=model.skeleton.bones.length;
  assert(bones<=50);
  const { skinIndex,skinWeight } = model.geometry.attributes;
  assert(skinIndex.array.every(i=>i>=0 && i<bones));
  for (let i=0;i<skinWeight.count;i++) {
    let sum=0;
    for (let j=0;j<4;j++) {
      const w=skinWeight.array[i*4+j];
      assert(w>=0 && w<=1);
      sum+=w;
    }
    assert(Math.abs(1-sum)<1e-5,'Skin weights must sum to one');
  }
  return {triangles,draws,bones,checkDisposal() {
    assert.equal(root.children.length,0);
    assert.equal(disposed.size,resources.size);
  }};
}

function pose(actor,overrides) {
  actor.update({...standard,...overrides});
  actor.root.updateMatrixWorld(true);
}

function verifyPoses(actor,model) {
  const transforms=()=>model.skeleton.bones.flatMap(b=>b.matrixWorld.elements);
  let level, minY=Infinity;
  for (const [name,state] of Object.entries(poses)) {
    pose(actor,state);
    const matrices=transforms();
    assert(matrices.every(Number.isFinite));
    if (name==='level') level=matrices;
    else assert(matrices.some((v,i)=>Math.abs(v-level[i])>1e-4),'Missing pose '+name);
    for (const socket of actor.sockets) {
      assert(socket.getWorldPosition(position).toArray().every(Number.isFinite));
    }
    const box=new Box3();
    for (let i=0;i<model.geometry.attributes.position.count;i++) {
      box.expandByPoint(model.getVertexPosition(i,position));
    }
    assert([...box.min,...box.max].every(Number.isFinite),'Invalid skinned bounds');
    assert(box.min.y>=-1.55,'Rider below clearance in '+name);
    minY=Math.min(minY,box.min.y);
  }
  pose(actor,poses.level);
  assert.deepEqual(transforms(),level,'Pose should not depend on previous updates');
  return +minY.toFixed(4);
}

// The streetwear revision keeps the loop on the wearer's right and the
// energy sources at the two open palms even as the elbows and wrists move.
function verifyStreetwear(actor) {
  const {root,sockets}=actor;
  const strap=root.getObjectByName('Violet strap.A');
  assert.equal(strap.parent.name,'Hips');
  assert(strap.position.x>0);
  for (const prefix of ['L.','R.']) {
    assert.equal(root.getObjectByName(prefix+'Tailcoat.A'),undefined);
    const hand=root.getObjectByName(prefix+'Hand');
    const socket=sockets[prefix==='L.'?0:1];
    assert.equal(socket.parent.parent,hand);
    hand.worldToLocal(socket.getWorldPosition(position));
    assert(position.y<-.04 && position.y>-.16 && position.length()<.15);
  }
}

function verifyContacts(actor,id) {
  const {root,sockets}=actor;
  const node=name=>root.getObjectByName(name);
  const platform=id==='pilot'?node('Windrider'):node('Balance');
  const near=(bone,x,y,z)=>{
    platform.worldToLocal(bone.getWorldPosition(position));
    assert(position.distanceTo(target.set(x,y,z))<1e-4,'Contact lost at '+bone.name);
  };
  for (let i=0;i<192;i++) {
    const p=i/192, time=p*15;
    pose(actor,{time,takeoff:Math.min(1,time/2),speed:384*Math.abs(Math.sin(9*p)),
      turn:Math.sin(23*p),pitch:Math.cos(32*p),boost:Math.max(0,Math.sin(21*p)),
      hit:i%43===0?1:0});
    if (id==='psy' && i%48===0) verifyStreetwear(actor);
    if (id==='armor' && i>0 && i%48===0) {
      sockets.forEach((socket,j)=>{
        if (j===2 || j===3) position.set(j===2?-1:1,0,0);
        else position.set(0,-1,0);
        position.applyQuaternion(socket.getWorldQuaternion(quaternion));
        assert(position.z>.5,'Exhaust must point aft at '+socket.name);
      });
    }
    for (let j=0;j<2;j++) {
      const prefix=j?'R.':'L.', s=j?1:-1;
      if (id==='pilot') {
        const {x,y,z}=grips[j];
        near(node(prefix+'Hand'),x,y+.026,z+.107);
        near(node(prefix+'Foot'),s*.284,-.306,.353);
      }
      if (id==='blade') near(node(prefix+'Foot'),s*.069,-.906,s*.231);
    }
  }
}

assert.throws(()=>createRider('unknown'),RangeError);
for (const [id,count] of Object.entries(socketCount)) {
  let previous=0;
  for (const quality of ['low','medium','high']) {
    const actor=createRider(id,quality);
    try {
      assert(actor.root.isGroup);
      assert.equal(actor.sockets.length,count);
      const model=actor.root.children[0];
      const {triangles,draws,bones,checkDisposal}=verifyGeometry(actor.root,model);
      assert(triangles>previous,'Higher quality should increase mesh detail');
      previous=triangles;
      const minY=verifyPoses(actor,model);
      verifyContacts(actor,id);
      actor.dispose();
      checkDisposal();
      console.log(JSON.stringify({id,quality,triangles,draws,bones,minY}));
    } catch (error) {
      throw new Error(id+' '+quality+' failed',{cause:error});
    }
  }
}
