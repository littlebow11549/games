// No GPU required. Validate the production airspace, transforms and simulation.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeAirspace} from '../js/airspace.js';
import {items} from '../js/config.js';
import {Flight,neutral} from '../js/flight.js';
import {Encounters} from '../js/encounters.js';

const keys=Object.keys(items);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(78,390/844,.22,26700);
const cargo=[],space=makeAirspace(scene,{traffic:[],cargo},{gates:[]});
const meshes=keys.map(k=>scene.getObjectByName('pickup-'+k));
const glow=scene.getObjectByName('pickup-halo');
const mirror=new T.Matrix4(),v=new T.Vector3();
const resources=new Set();
const disposed=[];
for(const m of [...meshes,glow]){
  assert.equal(m.isInstancedMesh,true);
  assert(!m.material.map);
  for(const asset of [m,m.geometry,m.material])resources.add(asset);
  assert.equal(m.count,0);
  const p=m.geometry.attributes.position;
  for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite),m.name);
  if(m!==glow){
    m.geometry.computeBoundingBox();
    const size=m.geometry.boundingBox.getSize(v);
    assert(size.x>1.55&&size.y>1.87&&size.z>.35,m.name+' 3D volume');
    for(let i=0;i<p.count;i+=3){
      const a=new T.Vector3().fromBufferAttribute(p,i);
      const b=new T.Vector3().fromBufferAttribute(p,i+1);
      const c=new T.Vector3().fromBufferAttribute(p,i+2);
      assert(b.sub(a).cross(c.sub(a)).length()>1e-7,m.name+' degenerate facet '+i);
    }
  }
}
for(const asset of resources)asset.addEventListener('dispose',()=>disposed.push(asset));
const serial=()=>[...meshes,glow].map(m=>[m.uuid,m.geometry.uuid,m.material.uuid]);
const ids=serial(),triangles=meshes.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0);
assert(triangles<1500);
const frame=()=>[...meshes,glow].map(m=>[m.count,m.visible,...m.instanceMatrix.array,
  ...(m.instanceColor?.array||[]),m.material.uniforms.sweep?.value]);
const widths={};
for(const [w,h,fov] of [[390,844,81],[844,390,64],[320,568,95]]){
  camera.fov=fov;camera.aspect=w/h;camera.updateProjectionMatrix();
  camera.position.set(3528,815,-2379);camera.rotation.set(-.46,1.1,-.18,'YXZ');camera.updateMatrixWorld();
  for(const d of [15,38,84,245,860]){
    cargo.length=0;
    for(let i=0;i<keys.length;i++){
      const p=new T.Vector3((i-2)*.058*d,0,-d).applyMatrix4(camera.matrixWorld);
      cargo.push({...p,key:keys[i],phase:i*.72});
    }
    space.update({time:2.1},camera,true);
    assert.equal(glow.count,keys.length);
    const still=frame();space.update({time:11.52},camera,true);
    assert.deepEqual(still,frame(),'reduced motion drift');
    const spans=[];
    for(const [i,m] of meshes.entries()){
      assert(m.visible&&m.count===1);
      m.getMatrixAt(0,mirror);
      assert(v.setFromMatrixPosition(mirror).distanceTo(cargo[i])<.001);
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
      const p=m.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(mirror).project(camera);
        x0=Math.min(v.x,x0);x1=Math.max(v.x,x1);y0=Math.min(v.y,y0);y1=Math.max(v.y,y1);
      }
      const width=(x1-x0)*w/2,height=(y1-y0)*h/2;
      assert(width>=14&&Math.max(width,height)<.21*Math.min(w,h),m.name+' scale '+d+' '+[width,height]);
      spans.push(Math.round(height));
    }
    widths[w+'x'+h+' '+d+'m']=spans;
    space.update({time:11.52},camera,false);
    assert.notDeepEqual(still,frame());
    const moving=frame();space.update({time:11.52},camera,false);
    assert.deepEqual(moving,frame(),'same pose changed');
    space.update({time:11.89},camera,false);assert.notDeepEqual(moving,frame());
  }
}
const anchor=cargo[0];
for(let i=0;i<36;i++){
  cargo.length=0;
  for(let k=0;k<8;k++)cargo.push({...anchor});
  space.update({time:5+i},camera,false);
  assert.equal(meshes[0].count,8);assert.equal(glow.count,8);
  assert.equal(meshes.filter(m=>m.visible).length,1);
  cargo.length=0;space.update({time:5+i},camera,false);
  assert.equal(glow.visible,false);assert(!meshes.some(m=>m.visible));
}
assert.deepEqual(ids,serial());assert.equal(disposed.length,0);
space.dispose();assert.equal(disposed.length,resources.size);
assert.equal(new Set(disposed).size,resources.size);assert.equal(scene.children.length,0);
console.log('Projection heights (px)',widths);
console.log(triangles,'facets, 36 eight-item spawn/clear cycles,',resources.size,'resources disposed once');

for(const key of keys)for(const [offset,expect] of [[0,1],[14.9,1],[15.1,1],[24.9,1],[25,1],[25.1,0]]){
  const world={heightAt:()=>0,probe:()=>null,radius:35500};
  const f=new Flight('blade',world,{x:0,y:700,z:0,yaw:0},()=>{});
  const e=new Encounters({mode:'mission',map:'wild',zone:'isles'},world,()=>{});
  for(let k=0;k<250;k++)f.update(1/90,neutral());
  e.nextItem=e.nextTraffic=Infinity;
  const first=f.collected;
  e.cargo.push({key,x:f.x+offset,y:f.y,z:f.z-35,until:64,phase:1});
  for(let k=0;k<62;k++){
    const prev={x:f.x,y:f.y,z:f.z};
    f.update(1/90,neutral());
    e.update(1/90,f,prev);
    if(f.collected>first)break;
  }
  assert.equal(f.collected-first,expect,key);
  assert.equal(e.cargo.length,1-expect);
  if(expect)assert.equal(f.effects[key],items[key].duration);
}
console.log('All 5 pickups: through-centre, old 15m threshold and new 25m boundary, triggers and durations passed');
