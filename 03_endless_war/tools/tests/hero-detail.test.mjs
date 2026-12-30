import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { GLTFLoader }=await import('../../vendor/three/loaders/GLTFLoader.js');
const { tailoredGeometry,fabricTile }=await import('../../js/world/hero-detail.js');
const { battleProfile }=await import('../../js/world/hero-pose.js');

test('tailoring only follows the paired battle preview',()=>{
  try{
    for(const search of ['','?look=film','?battle=1','?battle=1&look=film']){
      globalThis.location={search};
      assert.equal(!!battleProfile('weiyan'),search==='?battle=1&look=film');
    }
  }finally{delete globalThis.location;}
});

test('Six gameplay bodies and mounted shell keep all original vertices, seams and unit skin weights',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const tiles=new Set();
  for(const [index,id] of ['weiyan','shenting','baizhi','yueli','hailan','shipo','shield'].entries()){
    const name=index===6?'6-shield':String(index+1);
    const file=readFileSync(new URL('../../assets/runtime/models/model0'+name+'.glb',import.meta.url));
    const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
    let src;gltf.scene.traverse(o=>{if(o.isMesh)src=o.geometry});
    const count=src.attributes.position.count,geo=tailoredGeometry(src,id),size=geo.attributes.position.count;
    assert.equal(geo,tailoredGeometry(src,id));
    assert.ok(size>count&&geo.index.count>src.index.count);
    assert.ok(geo.index.array.every(i=>i<size));
    assert.ok(!src.attributes.ewBend);
    for(const [key,attr] of Object.entries(geo.attributes)){
      assert.ok(attr.array.every(Number.isFinite),id+key);
      if(key==='ewBend')continue;
      const orig=src.attributes[key];
      for(let i=0;i<count;i++)for(let j=0;j<attr.itemSize;j++)
        assert.ok(Math.abs(attr.getComponent(i,j)-orig.getComponent(i,j))<1.e-6);
    }
    const weight=geo.attributes.skinWeight;
    if(weight)for(let i=count;i<size;i++){
      const sum=weight.getX(i)+weight.getY(i)+weight.getZ(i)+weight.getW(i);
      assert.ok(Math.abs(sum-1)<1.e-5,id+' unit weight');
    }
    const tile=fabricTile(id);
    assert.equal(tile.image.data.length,256*256*4);
    assert.equal(tile,fabricTile(id));
    tiles.add(Buffer.from(tile.image.data).toString('base64'));
    console.log(id,src.index.count/3,'→',geo.index.count/3);
  }
  assert.equal(tiles.size,7);
});
