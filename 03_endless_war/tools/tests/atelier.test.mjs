import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {atelierOn,masterOn,studioOn} from '../../js/core/config.js';
import {quickPassHref} from '../../js/ui/quick-pass.js';
import {zhulongMaster} from '../../js/world/zhulong-master.js';
import {sunCourt} from '../../js/world/kunlun-atelier.js';

test('Atelier is explicit and never upgrades a Master or Studio URL',()=>{
  for (const mode of ['atelier','master','studio','art','new','','other']){
    globalThis.location=new URL('https://example.org/?stage=5-2&terrain='+mode);
    assert.equal(atelierOn(),mode==='atelier');
    assert.equal(masterOn(),['atelier','master'].includes(mode));
    assert.equal(studioOn(),['atelier','master','studio'].includes(mode));
    assert.equal(new URL(quickPassHref(location.href,true)).searchParams.get('terrain')==='atelier',atelierOn());
    assert.equal(new URL(quickPassHref(location.href,false)).searchParams.get('terrain')==='atelier',false);
  }
});

test('Sun court releases its light direction and every swapped actor shadow',()=>{
  const g={sun:{userData:{}}}, court=sunCourt(g);
  const parts=[false,true,false].map(castShadow=>({isSkinnedMesh:true,castShadow}));
  for(const part of parts)court.cast({mesh:{traverse(fn){fn(part);}}});
  assert(parts.every(p=>p.castShadow));assert(g.sun.userData.court);
  court.dispose();
  assert.deepEqual(parts.map(p=>p.castShadow),[false,true,false]);
  assert.equal(g.sun.userData.court,undefined);
});

test('The new swept coils and flexible hair keep the old combat anchor and reduced motion path',()=>{
  const held=new Set(), keep=x=>{held.add(x);return x;};
  const model=zhulongMaster(keep,true), prior=zhulongMaster(keep);
  const silk=[];
  model.root.traverse(m=>{if(m.name==='ZhulongSilk')silk.push(m);});
  assert(silk.length>=4);
  assert(!prior.root.getObjectByName('ZhulongSilk'));
  assert.equal(model.root.getObjectByName('ZhulongSpine').skeleton.bones.length,43);
  const b={state:'windup',w:1,t:.4,atk:{id:'zhulong_ambush'}};
  for(const dt of [1/60,1/30,.25,.013]){
    for(const d of [model,prior])d.animate(b,dt,.56,0,false);
    assert(model.head.position.distanceTo(prior.head.position)<1e-5);
  }
  for(const m of silk){
    assert(m.morphTargetInfluences.some(n=>Math.abs(n)>.001));
    for(const a of m.geometry.morphAttributes.position){
      assert.equal(a.count,m.geometry.attributes.position.count);
      assert(a.array.every(Number.isFinite));
      assert.equal(Math.abs(a.getX(0))+Math.abs(a.getY(0)),0);
    }
  }
  model.animate(b,1/30,.6,0,true);
  for(const m of silk)assert.deepEqual(m.morphTargetInfluences,[0,0]);
  for(const x of held)x.dispose();
});

test('The animated lower coil and relief stay above the arena in both motion modes',async()=>{
  const {Vector3}=await import('three');
  const held=new Set(), model=zhulongMaster(o=>{held.add(o);return o;},true);
  const body=model.root.getObjectByName('ZhulongSpine');
  const point=new Vector3(), atk={id:'zhulong_flame',recover:.9};
  for(const still of [false,true]){
    for(const [state,t] of [['chase',0],['windup',.38],['recover',.9],['down',0]]){
      model.animate({state,down:state==='down',w:1,t,atk},1/30,.42,0,still);
      model.root.updateMatrixWorld(true);
      body.skeleton.update();
      let lowest=Infinity;
      for(let i=0;i<body.geometry.attributes.position.count;i++){
        lowest=Math.min(lowest,body.getVertexPosition(i,point).y);
      }
      assert(lowest>=0 && lowest<.12,`unexpected ground clearance ${lowest} in ${state}`);
    }
  }
  for(const x of held)x.dispose();
});
