// Validate terrain topology and backdrop budgets without a WebGL context.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {mappedTerrain} from '../js/cities/geo-terrain.js';

for(const quality of ['low','medium','high']){
  const root=new T.Group();
  const field={pitch:32,heights:new Float32Array(1),side:1,walks:new Uint8Array(1),atlas:()=>new T.Texture()};
  const mat={shader:(name,vertexShader,fragmentShader,options)=>new T.ShaderMaterial({vertexShader,fragmentShader,...options})};
  const floor=mappedTerrain({root,field,quality,mat});
  assert.equal(root.children.length,1);
  const {geometry:g,material}=root.children[0];
  const {position:p,joint:j}=g.attributes;
  assert.equal(j.count,p.count);
  const point=i=>new T.Vector3().fromBufferAttribute(p,i);
  let area=0,outer=0;
  const contours=new Map();
  for(let k=0;k<g.index.count;k+=3){
    const [a,b,c]=g.index.array.subarray(k,k+3);
    const A=point(a),B=point(b),C=point(c);
    const n=B.sub(A).cross(C.sub(A));
    if(j.getX(a)<0){
      assert.equal(j.getX(a),j.getX(b));
      assert.equal(j.getX(a),j.getX(c));
      assert(n.dot(A)<0,'silhouette must face into the basin');
      const layer=-j.getX(a);
      if(!contours.has(layer))contours.set(layer,new Set());
      contours.get(layer).add(a);
    }else{
      assert(n.y>0);
      area+=n.y*.5;
      outer=Math.max(outer,Math.abs(A.x),Math.abs(A.z));
    }
  }
  assert.equal(area,(2*outer)**2,'ring area');
  assert.equal(contours.size,3);
  for(const indices of contours.values()){
    const peaks=[];
    for(const i of indices){
      const v=point(i);
      // The player moves within 11,760m of the city. The backdrop follows
      // 80% of that motion, giving it 20% of the usual parallax.
      assert(Math.hypot(v.x,v.z)+.2*11760<26700);
      if(v.y>0)peaks.push(v.y);
    }
    assert(peaks.length>500);
    assert(Math.max(...peaks)-Math.min(...peaks)>300);
  }
  floor.update(4320,2350);
  assert.equal(material.uniforms.snapped.value.x,4352);
  assert.equal(material.uniforms.snapped.value.y,2304);
  console.log(quality,{outer,triangles:g.index.count/3,ranges:contours.size});
  floor.dispose();g.dispose();material.dispose();
}
