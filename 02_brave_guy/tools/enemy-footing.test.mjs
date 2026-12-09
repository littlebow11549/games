import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {createEnemyFooting} from '../js/enemy-footing.js';
import {combatClip} from '../js/combat-motion.js';
import {performanceClip} from '../js/actor-performance.js';
import {loadRig,models} from './glb-fixture.mjs';

const vertex = s => s.mesh.getVertexPosition(s.index,new T.Vector3()).applyMatrix4(s.mesh.matrixWorld);
// Select a fixed vertex from the lowest skin band independently of the solver.
function shoe(model,foot,height) {
  const points=[];
  model.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    const bone=mesh.skeleton.bones.indexOf(foot);
    if (bone<0) return;
    const ids=mesh.geometry.attributes.skinIndex, weights=mesh.geometry.attributes.skinWeight;
    for (let index=0;index<ids.count;index++) {
      let weight=0;
      for (let slot=0;slot<4;slot++) if (ids.getComponent(index,slot)===bone) weight+=weights.getComponent(index,slot);
      if (weight<.4) continue;
      const s={mesh,index};s.bind=vertex(s);points.push(s);
    }
  });
  if (!points.length) return null;
  points.sort((a,b)=>a.bind.y-b.bind.y);
  const band=points.filter(p=>p.bind.y<points[0].bind.y+.015*height);
  const center=band.reduce((sum,p)=>sum.add(p.bind),new T.Vector3()).divideScalar(band.length);
  band.sort((a,b)=>a.bind.distanceToSquared(center)-b.bind.distanceToSquared(center));
  return band[Math.floor(band.length*.1)];
}

const actors=Object.keys(models).filter(k=>models[k]?.clips.run &&
  !['student','worker','brave','angel_playable','baguashe'].includes(k));
for (const [kind,mode,size,height] of [
  ...actors.map(k=>[k,'run',k==='jiasen'?1.4:1,models[k].height]),
  ['jiasen','run',.78,1.4],['folaidi','backstep',1.4,1.9],
  ['folaidi','run',1.3,4.6],['jiamang','run',1.3,2.8],['ganqiao_mid','run',1.3,2.6],
]) {
  test(kind+' '+mode+' h='+height+' x'+size+' plants real feet through straight travel and turns',async()=>{
    const cfg=models[kind], {scene:model,animations}=await loadRig(cfg.url);
    const box=new T.Box3().setFromObject(model),scale=height/(box.max.y-box.min.y);
    const root=new T.Group();
    model.scale.setScalar(scale);model.position.y=-box.min.y*scale;root.add(model);root.updateMatrixWorld(true);
    const rig=createEnemyFooting(root,model,kind), mixer=new T.AnimationMixer(model);
    const source=animations.find(a=>a.name===cfg.clips[mode]);
    const clip=performanceClip(T,model,combatClip(T,model,source,kind,mode,false,cfg.rotationY),kind,mode);
    const action=mixer.clipAction(clip).play();
    root.scale.setScalar(size);root.updateMatrixWorld(true);
    const samples=rig.legs.map(l=>shoe(model,l.foot,height*size));
    assert.ok(samples.filter(Boolean).length>=2);
    const speed=kind==='jiasen'?3.77:height*1.6,dt=1/60;
    action.timeScale=speed*clip.duration/(rig.stride*size);
    const starts=[],tickCount=rig.legs.map(()=>0);
    let maxSlide=0, prior, first=true;
    for(let i=0;i<180;i++){
      if(i>=76)root.rotation.y+=Math.PI/2/40;
      const delta=speed*dt*(mode==='backstep'?-1:1);
      root.position.x+=Math.sin(root.rotation.y)*delta;root.position.z+=Math.cos(root.rotation.y)*delta;
      rig.select(mode,speed);rig.restore();mixer.update(dt);rig.update(dt);root.updateMatrixWorld(true);
      rig.legs.forEach((l,j)=>{
        // Some early dragon assets have bones for four paws but vertices bound
        // strongly to only two; verify the remaining end joints themselves.
        const p=samples[j]?vertex(samples[j]):l.foot.getWorldPosition(new T.Vector3());
        if (!l.planted || first) {starts[j]=null;return;}
        tickCount[j]++;
        starts[j] ||= p.clone();
        maxSlide=Math.max(maxSlide,Math.hypot(p.x-starts[j].x,p.z-starts[j].z));
        const top=l.top.getWorldPosition(new T.Vector3());
        const mid=(l.mid||l.foot).getWorldPosition(new T.Vector3());
        assert.ok(Math.abs(top.distanceTo(mid)-l.upper*size)<.002*height*size);
      });
      first=i<8;
    }
    assert.ok(tickCount.every(n=>n>28 && n<125),'every foot alternates between contact and swing');
    assert.ok(maxSlide<height*size*.023, 'max support slip '+maxSlide);
    if (kind==='jiasen' && size===1.4) {
      prior=samples.map(vertex);
      const attack=mixer.clipAction(animations.find(a=>a.name===cfg.clips.attack));
      rig.interrupt();attack.crossFadeFrom(action,.032,false).play();
      for (let i=0;i<12;i++) {
        rig.restore();mixer.update(dt);rig.update(dt);root.updateMatrixWorld(true);
        const points=samples.map(vertex);
        if (i===0) points.forEach((p,j)=>assert.ok(p.distanceTo(prior[j])<.04,'abrupt attack entry '+p.distanceTo(prior[j])));
        prior=points;
      }
      assert.equal(rig.transitioning,false);
      assert.ok(attack.time>.18,'the attack advances during the foot handoff');
      rig.select('run',speed);rig.restore();mixer.update(dt);rig.update(dt);root.updateMatrixWorld(true);
      samples.forEach((s,j)=>assert.ok(vertex(s).distanceTo(prior[j])<.05,'abrupt re-entry'));
    }
  });
}

test('snake keeps its native slithering skeleton', async()=>{
  const {scene}=await loadRig(models.baguashe.url);
  const root=new T.Group();root.add(scene);
  assert.equal(createEnemyFooting(root,scene),null);
});

test('full dragon completes alternating short pursuit steps and lands in place',async()=>{
  const kind='ganqiaoFull', cfg=models[kind], {scene:model,animations}=await loadRig(cfg.url);
  const box=new T.Box3().setFromObject(model),scale=cfg.height/(box.max.y-box.min.y);
  const root=new T.Group();
  root.add(model);model.scale.setScalar(scale);model.position.y=-box.min.y*scale;
  const rig=createEnemyFooting(root,model,kind);
  const mixer=new T.AnimationMixer(model);
  mixer.clipAction(animations.find(a=>a.name===cfg.clips.run)).play();
  root.scale.setScalar(1.3);
  const legs=rig.legs.filter(l=>l.foot.name.endsWith('HindPaw'));
  const samples=legs.map((l,j)=>(j===0?[16855,15476]:[348,318]).map(index=>({mesh:l.claw.mesh,index})));
  const history=[null,null], contacts=[0,0], dt=1/60;
  function tick(moving){
    const distance=moving?3*dt:0;
    root.position.x+=Math.sin(root.rotation.y)*distance;
    root.position.z+=Math.cos(root.rotation.y)*distance;
    rig.select(moving?'run':'idle',distance/dt);rig.restore();mixer.update(dt);rig.update(dt);
    root.updateMatrixWorld(true);
    return samples.map(pair=>pair.map(vertex));
  }
  for(let i=0;i<190;i++){
    root.rotation.y+=.005;
    const points=tick(i%4!==3);
    legs.forEach((l,j)=>{
      if (!l.planted || i<18) {history[j]=null;return;}
      if (!history[j]) {history[j]=points[j];contacts[j]++;}
      points[j].forEach((p,k)=>{
        assert.ok(p.distanceTo(history[j][k])<.015,'both sole and edge remain planted');
        assert.ok(p.distanceTo(root.position)<5,'paw stays attached to its limb');
      });
    });
  }
  assert.ok(contacts.every(n=>n>=3),'both hind legs must lift and land repeatedly');
  const stop=tick(false);
  let settled;
  for(let i=0;i<15;i++){
    const points=tick(false);
    points.forEach((pair,j)=>pair.forEach((p,k)=>{
      const a=stop[j][k];
      assert.ok(Math.hypot(a.x-p.x,a.z-p.z)<.025,'halt adds no horizontal step');
      if(i>2) assert.ok(p.distanceTo(settled[j][k])<.015,'hind paw landed by the third tick');
    }));
    if(i===2) settled=points;
  }
});
