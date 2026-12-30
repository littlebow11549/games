// SR-19.5. Exercise repeated reuse including simultaneous survival flanks,
// stale bounding spheres, different flight seeds and scene disposal.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeAirspace} from '../js/airspace.js';
import {wings} from '../js/encounters.js';
import {randomSeed} from '../js/math.js';

const scene=new T.Scene(),camera=new T.PerspectiveCamera();
const f={time:0},encounters={cargo:[],traffic:[]};
const space=makeAirspace(scene,encounters,{gates:[]});
const rand=randomSeed(45291),kinds=['plane','flock','crows'];
const matrix=new T.Matrix4(),check=new T.Object3D(),center=new T.Vector3();
const shapes=new Set();
let serial=0,total=0;
function wave(kind){
  return {x:++serial*10,y:rand()*300,z:rand()*300,heading:rand()*7,kind,
    birds:kind==='plane'?null:wings(kind,rand)};
}
function tick(){
  f.time+=.05;
  space.update(f,camera,false);
  const visible=[];
  space.root.traverseVisible(o=>{if(o.name.startsWith('crossing-'))visible.push(o);});
  assert.equal(visible.length,encounters.traffic.length);
  total+=visible.length;
  for(const h of encounters.traffic){
    const o=visible.find(o=>o.position.x===h.x);
    assert.ok(o);
    assert.equal(o.rotation.y,-h.heading);
    assert.deepEqual(o.position.toArray(),[h.x,h.y,h.z]);
    if(h.kind==='plane'){
      shapes.add(o.children[0].geometry);
      assert.equal(o.children[1].material.opacity,.4+.6*Math.pow(Math.max(0,Math.cos(f.time*8.7)),4));
      continue;
    }
    assert.equal(o.count,h.birds.length);
    const phases=o.geometry.attributes.phase;
    for(const [i,b] of h.birds.entries()){
      check.position.set(b.x,b.y,b.z);check.rotation.y=Math.cos(i)*.185;check.scale.setScalar(b.size);check.updateMatrix();
      o.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);
      assert.ok(o.boundingSphere.containsPoint(center));
      assert.equal(Math.fround(b.phase),phases.getX(i));
      for(let j=0;j<16;j++)assert.equal(Math.fround(check.matrix.elements[j]),matrix.elements[j]);
    }
  }
}
for(const kind of kinds){
  encounters.traffic=Array.from({length:5},()=>wave(kind));
  tick();
}
encounters.traffic=[];tick();
const assets=new Set(),disposed=new Set();
scene.traverse(o=>{
  for(const a of [o.geometry,o.material,o.isInstancedMesh?o:null]){
    if(!a||assets.has(a))continue;
    assets.add(a);
    a.addEventListener('dispose',()=>{assert(!disposed.has(a));disposed.add(a);});
  }
});
for(let i=0;i<1024;i++){
  const a=encounters.traffic;
  if(a.length>=5||rand()<.6)a.splice(Math.floor(rand()*a.length),1+Math.floor(rand()*3));
  if(a.length<5)a.push(wave(kinds[Math.floor(rand()*3)]));
  if(i%4===0&&a.length<5)a.push(wave(a.at(-1).kind));
  tick();
}
assert.equal(disposed.size,0);
assert.equal(shapes.size,1);
scene.traverse(o=>{
  if(o.geometry)assert(assets.has(o.geometry)&&assets.has(o.material));
});
space.dispose();
assert.equal(scene.children.length,0);
assert.equal(disposed.size,assets.size);
console.log({waves:serial,visible:total,hull:shapes.size,disposed:disposed.size});
