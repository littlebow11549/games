import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {reliefMaps,shoreTexture} from '../js/new-view/surface-detail.js';

test('relief data remains deterministic, linear, mipmapped and non-flat',()=>{
 const a=reliefMaps(null,{rock:true}),b=reliefMaps(null,{rock:true});
 for(const key of ['bump','roughness']){
  const t=a[key];assert.deepEqual(t.image.data,b[key].image.data);
  assert.equal(t.colorSpace,T.NoColorSpace);assert.equal(t.wrapS,T.RepeatWrapping);
  assert.equal(t.minFilter,T.LinearMipmapLinearFilter);assert.ok(t.generateMipmaps);
  const values=new Set(t.image.data.filter((_,i)=>i%4===0));assert.ok(values.size>20);
  t.dispose();b[key].dispose();
 }
});
test('shore mask follows the actual boundary, leaves deep centre clear and is owned by the stage',()=>{
 const owned=[],ring={points:[{x:-4,y:-4},{x:4,y:-4},{x:4,y:4},{x:-4,y:4}]};
 const {map,area}=shoreTexture([ring],t=>(owned.push(t),t));
 const sample=(x,z)=>{const px=Math.floor((x-area.x)*area.z*map.image.width),py=Math.floor((z-area.y)*area.w*map.image.height);return map.image.data[(py*map.image.width+px)*4]/255;};
 assert.equal(owned[0],map);assert.ok(sample(0,0)>.95);
 assert.ok(sample(3.9,0)<.12);assert.ok(sample(0,-3.9)<.12);
 assert.ok(sample(2,0)>sample(3,0));map.dispose();
});
