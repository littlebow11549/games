import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {zhulongMaster} from '../../js/world/zhulong-master.js';
import {Vector3} from '../../vendor/three/three.module.min.js';

test('Master gallery is opt-in and persists only in the preview link', async()=>{
  const {masterOn,studioOn}=await import('../../js/core/config.js');
  const {quickPassHref}=await import('../../js/ui/quick-pass.js');
  for(const mode of ['master','studio','art','new','unknown','']){
    globalThis.location = new URL('https://example.org/?stage=5-2&terrain='+mode);
    assert.equal(masterOn(),mode==='master');
    assert.equal(studioOn(),['master','studio'].includes(mode));
    const link = new URL(quickPassHref(location.href,true));
    assert.equal(link.searchParams.get('terrain')==='master',masterOn());
  }
});

test('Zhulong skin, five attack timelines, knockdown and reduced motion',()=>{
  const owned=new Set();
  const d=zhulongMaster(x=>{owned.add(x);return x});
  const skeleton=d.root.getObjectByName('ZhulongSpine');
  assert.equal(skeleton.skeleton.bones.length,43);
  assert(owned.has(skeleton.skeleton));
  let tris=0,meshes=0;
  d.root.traverse(m=>{
    if(!m.isMesh)return;
    meshes++;const g=m.geometry;
    assert(owned.has(m.material));assert(owned.has(g));
    tris+=(g.index?.count??g.attributes.position.count)/3;
    for (const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
    if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count));
  });
  const geo=skeleton.geometry;
  for(let i=0;i<geo.attributes.skinWeight.count;i++){
    assert(Math.abs(geo.attributes.skinWeight.getX(i)+geo.attributes.skinWeight.getY(i)-1)<1e-6);
    assert(geo.attributes.skinIndex.getX(i)>=0&&geo.attributes.skinIndex.getY(i)<=42);
  }
  const p=new Vector3(); const locked = [];
  for(const still of [false,true])for(const id of ['zhulong_flame','zhulong_coil','zhulong_gaze','zhulong_ambush','zhulong_daynight']){
    const atk={id,recover:.9}; const h=[];
    for(let i=0;i<180;i++){
      const t=i/30,b=t<1?{state:'chase'}:t<2?{state:'windup',w:1,t:2-t}:t<2.9?{state:'recover',t:2.9-t}:t<4?{state:'chase'}:t<5?{state:'down',down:true}:{state:'chase'};
      d.animate(Object.freeze({...b,atk}),1/30,t,id==='zhulong_ambush'?1:0,still);d.root.updateMatrixWorld(true);
      skeleton.skeleton.update();
      assert(skeleton.skeleton.boneMatrices.every(Number.isFinite));d.root.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)));
      if([20,55,65,101,149,179].includes(i)){
        h.push(d.head.position.toArray().map(v=>+v.toFixed(2)));
        for(let j=0;j<geo.attributes.position.count;j+=7){skeleton.getVertexPosition(j,p);assert(Number.isFinite(p.length())&&p.length()<12);}
      }
    }
    assert(h[1][2]<h[2][2]);assert(h[4][1]<3);
    if(id==='zhulong_flame')locked.push(h);
  }
  assert(locked[0][2][2]>locked[1][2][2]);
  assert.equal(meshes,13);
  assert.equal(tris,36192);
  for (const x of owned) x.dispose();
});

test('Five mirror memories decode before entry, falling back to the abyss on failure', async()=>{
  const {prepareMirrorArt}=await import('../../js/world/mirror-depths.js');
  globalThis.EW={VERSION:'test'};
  const paths=[];
  globalThis.Image=class {
    async decode(){
      paths.push(this.src);
      if(this.src.includes('keyart_2'))throw Error('missing memory image');
    }
  };
  for(const mode of ['studio','master']){
    globalThis.location={search:'?terrain='+mode};
    paths.length=0;
    await prepareMirrorArt();
    assert.equal(new Set(paths).size,mode==='studio'?2:7);
    assert.equal(paths.filter(p=>p.includes('abyss.png')).length,1);
  }
});

test('All three ambush strikes reach the target on dequeue, with recoil between them',()=>{
  const owned=new Set(), d=zhulongMaster(x=>{owned.add(x);return x});
  const atk={id:'zhulong_ambush',telegraph:{gap:.6},recover:.9};
  const frames=[];
  for(let i=-30;i<=72;i++){
    const pending=[0,.6,1.2].filter(at=>at>i/60).map(at=>({at}));
    const state=i<-1?'windup':i<72?'multi':'recover';
    d.animate({state,pending,atk,w:1,t:i===-1?0:-i/60},1/60,1+i/60,1,false);
    if(i>=0)frames.push(d.head.position.z);
  }
  for(const i of [0,36,72])assert(frames[i]>2.5);
  for(const i of [25,61])assert(frames[i]<.4);
  for(const x of owned)x.dispose();
});
