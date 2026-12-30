// node tests/urban-streets.mjs — no WebGL or network. Check ground
// intersection markings, traffic continuity across a hill and the exact
// retained road records after the tile-level plane test, including mirrors.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {groundSection,surfaceDepth,crossGrade} from '../js/cities/road-grade.js';
import {junctions} from '../js/cities/road-junctions.js';
import {roadways} from '../js/cities/geo-roads.js';
import {roadBounds,clipRoads,sightPlanes} from '../js/cities/corridors.js';

const routes=[
  [-80,0,0,0,12,3],[0,0,80,0,12,3],[0,0,0,-65,14,3],
  [80,0,136,16,9,3],[80,0,80,82,11,19],[80,0,80,122,7,9],
  [136,16,241,16,12,3],[136,16,333,16,12,3],
  [160,32,320,32,11,3]
];
const lines=new DataView(new ArrayBuffer(routes.length*10));
for(const [i,a] of routes.entries()){
  const k=i*10;
  for(let j=0;j<4;j++)lines.setInt16(k+j*2,2*a[j],true);
  lines.setUint8(k+8,a[4]*4);lines.setUint8(k+9,a[5]);
}
const ground=(x,z)=>z===32?5+6.4*Math.max(0,1-Math.abs(x-240)/80):5;
const field={lines,routes:routes.length,ground,heightAt:ground,land:()=>149};
const busy=()=>{};
const nodes=await junctions(field,busy);
assert.equal(nodes.widthCode(0,0),56);
assert.equal(nodes.widthCode(80,0),0,'tram/bridge must not open a crossing');
assert.equal(nodes.widthCode(136,16),0,'near-parallel lanes are not a crossing');
nodes.dispose();
const root=new T.Group();
const custom={paved:()=>false,stats:{},span:()=>false,grade:(x,z,c,s,w,h)=>h};
const collision={box(){},probe:()=>null};
const mat={shader:()=>new T.MeshBasicMaterial()};
const road=await roadways({field,collision,mat,root,quality:'low',custom,id:'tokyo',yieldIfBusy:busy});
road.update(0,0);
const strips=[];
for(const m of root.children){
  const {geometry:g}=m;
  if(!m.visible||!g.attributes.startLen)continue;
  const a=g.attributes.startLen.data.array;
  for(let i=0;i<g.instanceCount*12;i+=12){
    if(a[i+2]!==32)continue;
    const bias=(a[i+8]-Math.round(a[i+8]))*65536;
    assert.equal(Math.round(a[i+8]),3);
    assert(Math.abs(a[i]-240-bias)<.05,'vehicle offset changed');
    assert(Math.abs(ground(a[i],32)-(a[i+1]+a[i+7]*.5))<.25,'paint left the hills');
    strips.push(a[i]);
  }
}
assert.deepEqual(strips,[200,280]);
road.dispose();

for(const grade of [-.104,-.03,0,.054,.12]){
  const slope=(x,z)=>9.15+grade*z+.013*x;
  const section=groundSection(slope,0,0,86,1,0,16,4,.26,0,slope(-43,0),slope(43,0),slope(0,0));
  assert(Math.abs(crossGrade(section.span,16)-grade)<1e-8);
  for(const dz of [-8,0,8]){
    const top=section.y+surfaceDepth*.5+crossGrade(section.span,16)*dz;
    assert(top>slope(0,dz)&&top<slope(0,dz)+.14,'road lost contact on a side slope');
  }
}

const r=x=>.5+.5*Math.sin(19.37*x+3.88);
const camera=new T.PerspectiveCamera(77,390/844,.22,24000);
const matrix=new T.Matrix4(),frustum=new T.Frustum();
const limits=[47,199,472];
const samples=new Float32Array(limits[2]*12);
for(let n=0,k=0;n<limits[2];n++,k+=12){
  const angle=r(n*3+5)*Math.PI;
  samples.set([154+r(n)*301,1+r(n+1)*157,308+r(n+2)*196,5+r(n+17)*144,
    Math.cos(angle),Math.sin(angle),4+r(n+6)*14,(n%3?-1:1)*(.18+2*r(n+7)),3,0,r(n),24*r(n+11)-12],k);
}
const bounds=roadBounds(samples,limits);
let checked=0,whole=0,absent=0;
for(const low of [true,false]){
  const planes=sightPlanes(low);
  const buffer=new T.InstancedInterleavedBuffer(samples.slice(),12);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('startLen',new T.InterleavedBufferAttribute(buffer,4,0));
  const cell={mesh:new T.Mesh(g,mat.shader())};
  for(let j=0;j<120;j++){
    camera.aspect=j%2?390/844:844/390;
    camera.updateProjectionMatrix();
    const angle=.148*j;
    camera.position.set(353+Math.sin(angle)*1175,50+Math.sin(angle*2)*218,472+Math.cos(angle)*1175);
    camera.lookAt(300+Math.sin(j*.11)*924,60,332-Math.cos(j*.1)*332);
    camera.rotateZ(Math.sin(j*.45)*.438);
    planes.set(camera);
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const level=j%3;
    cell.limit=limits[level];
    const mask=planes.classify(bounds[level]);
    if(mask===0)whole++;
    if(mask<0){absent++;cell.mesh.visible=false;}
    else clipRoads(cell,planes.visible,mask);
    let count=0;
    for(let i=0;i<cell.limit*12;i+=12){
      const a=samples,c=Math.abs(a[i+4]),s=Math.abs(a[i+5]),length=a[i+3]*.5,width=a[i+6]*.5;
      const ex=c*length+s*width,ez=s*length+c*width,ey=(Math.abs(a[i+7])+Math.abs(a[i+11]))*.5;
      const keep=frustum.planes.every(p=>{
        const n=p.normal,h=n.y*a[i+1];
        const extent=Math.abs(n.x)*ex+Math.abs(n.y)*ey+Math.abs(n.z)*ez;
        return n.x*a[i]+(low?h:Math.abs(h))+n.z*a[i+2]+p.constant>=-extent-1;
      });
      checked++;
      if(!keep)continue;
      for(let k=i;k<i+12;k++)assert.equal(a[k],buffer.array[count++]);
    }
    assert.equal(count/12,cell.mesh.visible?g.instanceCount:0);
  }
  g.dispose();cell.mesh.material.dispose();
}
assert(whole>3&&absent>3);
console.log({records:checked,inside:whole,outside:absent,ground:strips});
