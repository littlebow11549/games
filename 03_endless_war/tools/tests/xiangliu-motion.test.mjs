import './register.mjs';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const T = await import('three');
const {GLTFLoader} = await import('../../vendor/three/loaders/GLTFLoader.js');
const {createXiangliuMotion} = await import('../../js/world/xiangliu-motion.js');
const source = readFileSync(new URL('../../assets/runtime/models/beast02.glb',import.meta.url));
const beast = readJson('data/combat/bosses.json').bosses.find(b=>b.id==='beast02');
// Decode the real r170 skin and bind transforms. WebGL is checked in the maze.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1,height:1,close(){}});
async function setup() {
  const {scene} = await new GLTFLoader().parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.length),'');
  const node=name=>scene.getObjectByName(name);
  const f={state:'chase',def:beast,phase:2,x:0,z:0,flash:0,face:{x:0,z:1}};
  const animate=createXiangliuMotion(scene);
  const tick=(n=1,moving=false,behind=false,reduced=false)=>{
    for(let i=0;i<n;i++) animate(f,1/60,moving,behind,reduced);
    scene.updateMatrixWorld(true);
  };
  const heads=Array.from({length:9},(_,i)=>node('head_0'+(i+1)));
  const positions=()=>heads.map(b=>b.getWorldPosition(new T.Vector3()));
  return {f,node,scene,tick,heads,positions};
}
test('相柳以九條獨立頸鏈待機、游移、受擊與倒地，根骨維持原位', async()=>{
  const {node,f,tick,positions,heads}=await setup();
  assert.equal(createXiangliuMotion(new T.Group()),null);
  const root=node('root'), original=root.position.clone();
  tick(1);
  const a=positions();
  tick(54);
  const b=positions();
  assert.ok(a.every((v,i)=>v.distanceTo(b[i])>.001));
  assert.equal(new Set(heads.map(n=>n.quaternion.x)).size,9);
  tick(28,true);
  const run=positions();
  f.flash=.08;tick(1);
  assert.ok(positions()[0].distanceTo(run[0])>.04);
  f.down=true;f.state='down';f.flash=0;tick(60);
  assert.ok(positions()[0].y < a[0].y-.25);
  assert.ok(root.position.equals(original));
});
test('相柳五招沿用原招式蓄力及命中節點，連咬逐拍換首，收招後回待機',async()=>{
  for(const atk of beast.moves){
    const {f,tick,node,positions}=await setup();
    f.atk=atk;f.w=f.t=atk.windup;f.state='windup';
    f.targets=Array.from({length:atk.telegraph.count??1},(_,i)=>({x:i-2,z:5,at:i*(atk.telegraph.gap??0)}));
    tick(1);
    const rest=positions()[0];
    f.t=f.w*.19;tick(1);
    const prep=positions();
    const tail=node('tail_coil').quaternion.clone();
    if(atk.id==='xiangliu_bites'){
      f.state='multi';
      for(let i=0;i<f.targets.length;i++){
        f.t=-f.targets[i].at;tick();
        const p=positions();
        assert.ok(p[[0,1,5,2,6][i]].z>prep[[0,1,5,2,6][i]].z+.04,'bite '+i);
      }
    }
    f.state='recover';f.t=atk.recover;tick();
    if(atk.id==='xiangliu_tail')assert.ok(node('tail_coil').quaternion.angleTo(tail)>.5);
    else if(atk.id!=='xiangliu_bites')assert.ok(positions()[0].distanceTo(prep[0])>.08,atk.id);
    f.t=0;tick();
    const end=positions()[0];f.state='chase';tick();
    assert.ok(end.distanceTo(positions()[0])<.01 && end.distanceTo(rest)<.1,atk.id);
  }
});

test('相柳依原始三段資料展開 3、6、9 首，遮擋時只淡化角色材質',async()=>{
  const {scene,node,f,tick}=await setup();
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  const active=()=>mesh.skeleton.bones.filter(b=>b.name.endsWith('_01') && b.name.startsWith('neck_') && b.scale.x>.95).length;
  for(let i=0;i<beast.phases.length;i++) {
    f.phase=i;
    tick(48);
    assert.equal(active(),beast.phases[i].heads);
    assert.equal(mesh.skeleton.bones.length,39);
    assert.ok(mesh.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
  }
  tick(16,false,true);
  assert.ok(mesh.material.opacity<.4 && mesh.material.opacity>.3);
  tick(24);
  assert.ok(mesh.material.opacity>.99);
  node('neck_06_02').removeFromParent();
  assert.equal(createXiangliuMotion(scene),null);
});
test('降低動態時保留相柳攻擊預兆，但減少頭部移動距離',async()=>{
  const distance=async(reduced)=>{
    const {f,tick,positions}=await setup();
    f.atk=beast.moves.find(m=>m.id==='xiangliu_headstrike');
    f.state='windup';f.w=f.atk.windup;f.t=f.w*.22;tick(1,false,false,reduced);
    const ready=positions()[0];f.state='recover';f.t=f.atk.recover;tick(1,false,false,reduced);
    return ready.distanceTo(positions()[0]);
  };
  const full=await distance(false), soft=await distance(true);
  assert.ok(soft>.01 && soft<full*.5);
});
