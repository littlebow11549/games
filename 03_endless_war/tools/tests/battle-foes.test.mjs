// EW-AUDIT.3.8D. Real Three.js mixer, including the shipping enemy tracks.
// Stub image decoding only. No simulation time or damage is advanced here.
import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const T=await import('three');
const { Foe }=await import('../../js/combat/foes.js');
const { tickEnemy }=await import('../../js/world/stage11-art.js');
const { useBattleFoe }=await import('../../js/world/rig-policy.js');
const { hunterMech }=await import('../../js/world/hunter-mech.js');
const { GLTFLoader }=await import('../../vendor/three/loaders/GLTFLoader.js');
const step=1/60;
function actor(battleRig) {
  return {
    battleRig, x:3,z:-2,face:{x:0,z:1},state:'chase',hpFrac:1,
    g:{camera:new T.Camera()},mesh:new T.Group(),bar:new T.Group(),
    fill:{scale:{},position:{},material:{map:{repeat:{}}}},def:{speed:3.4},
  };
}

test('Battle rig requires both flags and keeps simulation facing, shield and release exact',()=>{
  for(const q of ['','?battle=1','?look=film','?battle=1&look=x'])assert.equal(useBattleFoe(q),false);
  assert.equal(useBattleFoe('?look=film&battle=1'),true);
  for(const preview of [false,true]){
    const f=actor(preview);
    const tick=()=>Foe.prototype.sync.call(f,step);
    tick();
    f.face={x:0,z:-1};
    f.mesh.scale.y=.85;
    tick();
    assert.equal(f.mesh.position.x,3);
    assert.equal(f.mesh.position.z,-2);
    assert.deepEqual(f.face,{x:0,z:-1});
    assert.equal(f.mesh.scale.y,preview?1:.85);
    assert.ok(preview?Math.abs(f.mesh.rotation.y)<.27:f.mesh.rotation.y===Math.PI);
    f.state='windup';
    for(let i=20;i>0;i--){f.t=i*step;tick();}
    assert.ok(Math.abs(Math.PI-f.mesh.rotation.y)<1e-8);
    f.state='dash';f.face={x:1,z:0};tick();
    assert.equal(f.mesh.rotation.y,Math.PI/2);
    f.state='chase';f.turnRate=1;f.face={x:-1,z:0};tick();
    assert.equal(f.mesh.rotation.y,-Math.PI/2);
  }
});

test('Mech feet advance independently on shared geometry, stop on a wall and respect reduced motion',()=>{
  const mat=new T.MeshBasicMaterial();
  for(const opt of [false,true]){
    globalThis.location=new URL('https://example.org/'+(opt?'?look=film&battle=1':''));
    const factory=hunterMech(x=>x,new T.BoxGeometry(),{shell:mat,joints:mat,lamps:mat},()=>{});
    const first=factory(),second=factory();
    assert.equal(first.children.length,3);
    assert.equal(first.children[0].geometry,second.children[0].geometry);
    if(!opt){assert.equal(first.userData.stepMech,undefined);continue;}
    const f=actor(true);f.id='enemy08';f.mesh.add(first);
    const tick=()=>Foe.prototype.sync.call(f,step);
    tick();
    let l=0,r=0;
    const values=first.children[0].morphTargetInfluences;
    for(let i=0;i<36;i++){
      f.z+=.04;tick();
      l=Math.max(l,values[1]);r=Math.max(r,values[2]);
      assert.equal(values[1]*values[2],0);
    }
    assert.ok(l>.8&&r>.8);
    assert.deepEqual(second.children[0].morphTargetInfluences,[0,0,0]);
    for(let i=0;i<30;i++)tick();
    assert.ok(values.every(v=>Math.abs(v)<.001));
    f.g.reduceMotion=true;
    for(let i=0;i<30;i++){f.z+=.04;tick();}
    assert.ok(values.every(v=>Math.abs(v)<.001));
  }
  delete globalThis.location;
});

test('Ground, flying and boss clips retain phase at contact and recover without leaking actions',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const clips={
    enemy01:['idle','run','charge'],enemy02:['idle','walk','spit'],enemy03:['idle','scuttle','pounce'],
    enemy04:['idle','walk','charge'],enemy05:['fly','fly','dive'],enemy06:['idle','walk','slam'],
    enemy07:['idle','run','shoot'],enemy09:['idle','run','slash'],beast01:['idle','walk','slash']
  };
  for(const [key,spec] of Object.entries(clips)){
    const file=readFileSync(new URL('../../assets/runtime/models/'+key+'.glb',import.meta.url));
    const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
    const f=actor(true);f.def.model=key;
    const art=f.mesh.userData.enemyArt3D={
      x:f.x,z:f.z,model:gltf.scene,clips:new Map(gltf.animations.map(c=>[c.name,c])),spec,
      mixer:new T.AnimationMixer(gltf.scene),auditMotion:true,mats:[],flash:false
    };
    const tick=()=>tickEnemy(f,step);
    const phase=()=>art.action.time/art.action.getClip().duration;
    tick();
    for(let i=0;i<25;i++){f.z+=f.def.speed*step;tick();}
    assert.equal(art.name,spec[1],key);
    const previous=art.action.time;
    tick();assert.equal(art.name,spec[1]);
    for(let i=0;i<14;i++)tick();
    assert.equal(art.name,spec[0]);
    for(let pass=0;pass<3;pass++){
      f.atk={id:'strike',recover:.5,telegraph:{gap:.3},projectile:key==='enemy07'};
      f.w=.6;f.state='windup';
      for(let i=36;i>0;i--){f.t=i*step;tick();}
      assert.equal(art.name,spec[2]);
      f.state='multi';f.pending=[{at:.3}];f.t=0;tick();
      assert.ok(Math.abs(phase()-.5)<1e-6);
      f.t=-.15;tick();
      assert.ok(phase()<.5 && phase()>.35);
      f.state='recover';f.t=.5;tick();
      assert.ok(Math.abs(phase()-.5)<1e-6);
      for(let i=1;i<30;i++){f.t=.5-i*step;tick();}
      assert.ok(phase()>.96);
      f.state='chase';f.z+=f.def.speed*step;tick();
      if(pass===0 && key!=='enemy05')assert.ok(art.action.time>=previous,key);
      assert.ok(art.mixer.stats.actions.inUse<=2);
    }
    gltf.scene.traverse(o=>{if(o.isBone)assert.ok(o.quaternion.toArray().every(Number.isFinite));});
  }
});
