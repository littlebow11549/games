import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const THREE=await import('three');
const { TeamMotion }=await import('../../js/combat/team-motion.js');
const { lightHero }=await import('../../js/combat/spirit-effects.js');
const { setHudIcon }=await import('../../js/ui/hud.js');
await import('../../js/version.js');
const roster=readJson('data/combat/heroes.json').heroes;
const bonds=readJson('data/combat/resonance.json').bonds.list;

test('32 hand-painted skill slots are unique; original UVs are still available',()=>{
  const ids=['dodge','switch','divine_bifang',...bonds.map(b=>b.id)];
  for(const h of roster) ids.push(h.attack.id,h.ult.id,...h.skills.filter(s=>s.slot!=='tagIn').map(s=>s.id));
  const slots=new Set();
  const el={dataset:{},style:{removeProperty(){}},classList:{toggle(){}}};
  for (const id of ids) {
    setHudIcon(el,'icon_skill_'+id,true);
    assert.ok(el.dataset.painted,id);
    slots.add(el.style.backgroundImage+el.style.backgroundPosition);
    setHudIcon(el,'icon_skill_'+id);
    assert.equal(el.dataset.painted,undefined);
  }
  assert.equal(slots.size,32);
});

function fixture(id='yueli'){
  const hero={id,face:{x:.6,z:-.8},mesh:new THREE.Group(),x:2,z:-3};
  const g={flags:{artReview:true},party:{heroes:[hero],active:hero},scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera()};
  g.camera.position.set(0,9,8);
  const fx=new TeamMotion(g);
  return {g,hero,fx};
}
function points(fx){
  const {lines}=fx;
  assert.ok(lines.n>0 && lines.n<lines.limit);
  assert.equal(lines.mesh.geometry.drawRange.count,(lines.n/3-1)*12);
  const a=lines.data.array.slice(0,lines.n*9);
  assert.ok(a.every(Number.isFinite));
  // Signature of the centreline, deliberately ignoring ink and width.
  return [...a.filter((_,i)=>i%27>=9 && i%27<=11)].map(x=>x.toFixed(2)).join(',');
}
test('each playable hero skill and bond has distinct geometry; no double healing motif',()=>{
  const signatures=new Set();
  function distinct(name,shape){
    assert.ok(!signatures.has(shape),name);
    signatures.add(shape);
  }
  for(const def of roster.filter(h=>h.id!=='shipo')){
    for(const skill of def.skills) {
      const {g,hero,fx}=fixture(def.id);
      if(skill.kind==='party_barrier')g.party.barrier={sec:5};
      if(skill.kind==='debuff_dome')g.party.dome={...skill.params,left:3,x:2,z:-3};
      fx.signature.trigger(hero,skill);
      fx.update(hero,.16);
      distinct(skill.id,points(fx));
    }
  }
  for(const ult of [...roster.filter(h=>h.id!=='shipo').map(h=>h.ult),...bonds]) {
    const {g,hero,fx}=fixture(ult.heroes?.[0]??ult.id.split('_')[0]);
    const c=g.party.cast={hero,ult,bond:!!ult.heroes,t:.8};
    fx.begin(c);
    c.t=.3;
    fx.update(hero,.1);
    points(fx);
    assert.ok(fx.release(c));
    g.party.cast=null;
    fx.update(hero,.23);
    distinct(ult.id,points(fx));
    fx.update(hero,1);
    assert.equal(fx.lines.n,0);
  }
  assert.equal(signatures.size,25);
});
test('day shield follows a switch, the night field stays put; low motion and exit clear the batch',()=>{
  const {g,hero,fx}=fixture();
  g.party.barrier={sec:5};
  fx.update(hero,0);
  const old=points(fx);
  const ally={...hero,id:'weiyan',x:7};
  fx.update(ally,0);
  assert.notEqual(points(fx),old);
  g.party.barrier=null;
  g.party.dome={x:2,z:-3,r:4,sec:4,left:3};
  fx.update(hero,0);
  const stationary=points(fx);
  fx.update(ally,0);
  assert.equal(points(fx),stationary);
  g.reduceMotion=true;
  fx.update(ally,.01);
  assert.equal(fx.lines.n,0);
  assert.equal(fx.lines.mesh.visible,false);
  fx.clear();
  assert.equal(fx.signature.events.length,0);
});
test('rim shader leaves cached skin materials untouched and does not clone on retries',()=>{
  const source=new THREE.MeshStandardMaterial();
  const model=new THREE.SkinnedMesh(new THREE.BoxGeometry(),source);
  const rig={model};
  lightHero(rig,0x00ffef);
  const material=model.material;
  assert.notEqual(material,source);
  lightHero(rig,0x00ffef);
  assert.equal(model.material,material);
  const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.heroEdge,rig.edge);
  assert.match(shader.fragmentShader,/outgoingLight/);
});
