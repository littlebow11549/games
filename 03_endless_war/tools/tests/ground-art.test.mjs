import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three');
const { GroundArt } = await import('../../js/combat/ground-art.js');

test('地面貼花依招式半徑定位，各層低於攻擊預警，移除和清場可重複執行', () => {
  const scene = new THREE.Scene();
  const art = new GroundArt(scene, () => false);
  assert.equal(art.show('heal',{x:1,z:2},3.4,5),null);
  for (const kind of ['heal','quake','summon','spawn']) {
    art.textures.set(kind,{paint:new THREE.Texture(),mask:new THREE.Texture()});
  }
  const handle = art.show('heal',{x:1,z:2},3.4,5);
  art.show('spawn',{x:5,z:6},.9,.45);
  const group = scene.children[0];
  assert.equal(group.position.x,1); assert.equal(group.position.z,2);
  assert.equal(group.scale.x*920/1024,6.8);
  assert.equal(group.scale.z,group.scale.x);
  assert.ok(group.children.every(m=>m.renderOrder<2&&!m.material.depthWrite));
  art.update(.45); assert.deepEqual(scene.children,[group]);
  handle.remove(); handle.remove(); assert.equal(scene.children.length,0);
  art.show('quake',{x:-2,z:3},2,.25); art.show('summon',{x:2,z:-3},2,.35);
  art.clear(); assert.equal(scene.children.length,0); assert.equal(art.active.size,0);
});

test('減少動態時著色遮罩維持穩定，治療圈到期即退場', () => {
  const art = new GroundArt(new THREE.Scene(),()=>true);
  art.textures.set('heal',{paint:new THREE.Texture(),mask:new THREE.Texture()});
  art.show('heal',{x:0,z:0},3.4,5);
  const [e] = art.active;
  art.update(.2); const opacity = e.light.material.opacity;
  art.update(4.7); assert.equal(e.light.material.opacity,opacity); assert.equal(art.active.size,1);
  art.update(.11); assert.equal(art.active.size,0);
});

test('preview uses Screen on both allied layers but preserves hostile spawn contrast',()=>{
  const scene=new THREE.Scene();
  const art=new GroundArt(scene,()=>false,true);
  for(const kind of ['heal','summon','quake','spawn']){
    art.textures.set(kind,{paint:new THREE.Texture(),mask:new THREE.Texture()});
    art.show(kind,{x:0,z:0},2,1);
    const [paint,light]=scene.children.at(-1).children;
    assert.equal(paint.material.blending,kind==='spawn'?THREE.NormalBlending:THREE.CustomBlending);
    assert.equal(light.material.blendDst,THREE.OneMinusSrcColorFactor);
  }
});
