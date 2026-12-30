import {test} from 'node:test';
import assert from 'node:assert/strict';
import './register.mjs';
const T=await import('three');
const {curvedProp,finishPixels,refineProp}=await import('../../js/world/prop-detail.js');

test('AR-061 mirror retains original topology, UVs, colour and scale, with reflection in preview only',()=>{
 const g=new T.PlaneGeometry(), map=new T.Texture(), m=new T.MeshStandardMaterial({map});
 const mesh=new T.Mesh(g,m);
 try {
  const reflection=new T.Texture();
  refineProp(mesh,'shard',reflection);
  assert.equal(m.userData.ewProp,undefined);
  globalThis.location={search:'?look=film&battle=1'};
  refineProp(mesh,'shard',reflection);
  assert.equal(mesh.geometry,g);assert.equal(m.map,map);
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.ewStation.value,reflection);
 } finally {delete globalThis.location}
});
test('Static pickup midpoint bends and carries both UV islands without separating their boundary',()=>{
 const g=new T.BufferGeometry();
 for (const [key,arr,n] of [['position',[0,0,0,1,0,0,0,1,0,1,0,0,0,0,0,0,-1,0],3],
 ['normal',[-.4,0,.9165,.4,0,.9165,0,0,1,.4,0,.9165,-.4,0,.9165,0,0,1],3],
 ['uv',[0,0,1,0,0,1,1,1,0,1,0,0],2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
 const out=curvedProp(g),p=out.attributes.position,t=out.attributes.uv;
 assert.equal(out.index.count,24);assert.ok(p.getZ(6)>0);assert.equal(p.getZ(6),p.getZ(9));
 assert.notEqual(t.getY(6),t.getY(9));assert.equal(g.attributes.position.count,6);
});
test('Lacquer, glass and gold have distinct roughness and metal masks',()=>{
 const buf=new Uint8ClampedArray([45,39,31,255,45,230,255,255,255,194,42,255]);
 finishPixels(buf,3,1,'supply');
 assert.ok(buf[5]<buf[1]&&buf[10]>buf[6]);
});
