import './register.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fourOn} from '../../js/core/config.js';
import {quickPassHref} from '../../js/ui/quick-pass.js';
const {reserve,mazeModel,release,arenaModel}=await import('../../js/world/four.js');
const T=await import('three');

test('four dedicated meshes default on and never replace the human mirror',()=>{
  for(const params of ['','?beasts=old','?quickpass=1&beasts=old','?terrain=atelier','?beasts=3d','?quickpass=1','?quickpass=1&beasts=3d']){
    globalThis.location=new URL('https://example.org/'+params);
    assert.equal(fourOn(),!params.includes('beasts=old'));
    assert.equal(new URL(quickPassHref(location.href,false)).searchParams.has('beasts'),params.includes('beasts=old'));
  }
  assert.equal(arenaModel({v:{},k:{slug:'dijiang'},form:'mirror',alive:true}),null);
  for(const id of ['1-2','2-2','3-2','5-2','6-1'])assert.equal(reserve(id),null);
  for(const id of ['enemy06','beast01','beast06'])assert.equal(mazeModel({id}),null);
});

const pose={t:.5,dt:1/60,id:'big',move:0,wind:0,hit:0,recover:0,hurt:0,down:0,still:false};
for(const name of ['mini','kui','paoxiao','dijiang']){
  test(name+' uses articulated textured 3D geometry with a grounded attack and recovery',async()=>{
    const {create}=await import('../../js/world/four-'+name+'.js');
    const rig=create(),seen=new Set(),maps=new Set();
    let triangles=0;
    rig.root.traverse(o=>{
      if(!o.isMesh)return;
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      if(o.material.map)maps.add(o.material.map);
    });
    assert.ok(maps.size>0 && triangles>10000);
    for(const part of ['idle','wind','hit','hurt','down']){
      rig.animate({...pose,[part]:1});rig.root.updateMatrixWorld(true);
      const matrices=[];
      rig.root.traverseVisible(o=>{
        if(!o.isMesh)return;
        const p=new T.Vector3();
        matrices.push(...o.matrixWorld.elements);
        for(let i=0;i<o.geometry.attributes.position.count;i++){
          o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);
          if(!Number.isFinite(p.lengthSq())||p.y<-.001)assert.fail(name+' '+part+' '+p.y);
        }
      });
      seen.add(matrices.map(x=>x.toFixed(4)).join('/'));
    }
    assert.ok(seen.size>=4);
    let freed=0;
    for(const t of maps)t.addEventListener('dispose',()=>freed++);
    release(rig.root);assert.equal(freed,maps.size);
  });
}
test('maze actor claims prebuilt rig, uses combat dimensions and releases it on removal',()=>{
  for(const [level,id,height] of [['1-1','miniboss01',4.3],['4-2','beast04',6.5]]){
    const scene=new T.Scene(),mesh=new T.Group(),rig=reserve(level);
    const f={id,g:{stage:{fourReady:rig}},def:{height},mesh,x:0,z:0,flash:0};
    scene.add(mesh);
    const actor=mazeModel(f);assert.equal(f.g.stage.fourReady,null);
    assert.ok(Math.abs(new T.Box3().setFromObject(actor.root,true).max.y-height)<.001);
    const frames=[],animate=rig.animate;
    rig.animate=p=>{frames.push({...p});animate(p)};
    f.atk={recover:.8,id:'mini_slam'};f.state='windup';f.w=1;f.t=.12;actor.tick(.016);
    f.state='recover';f.t=.8;actor.tick(.016);
    f.t=0;actor.tick(.016);
    assert.ok(frames[0].wind>.95 && frames[1].hit===1 && frames[2].hit===0);
    scene.remove(mesh);assert.equal(mesh.children.length,0);
  }
});
