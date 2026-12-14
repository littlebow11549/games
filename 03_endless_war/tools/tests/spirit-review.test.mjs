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

test('miracle stays at the cast site, has a still version and clears on retry',()=>{
  const {g,hero,fx}=fixture();
  const ult=roster.find(h=>h.id==='yueli').ult;
  for(const still of [false,true]){
    g.reduceMotion=still;
    const cast=g.party.cast={hero,ult,bond:false,t:1};
    fx.begin(cast);
    cast.t=.6;
    fx.update(hero,.4);
    const m=fx.miracle.mesh;
    assert.ok(m.visible && !m.material.depthWrite && m.material.depthTest);
    assert.ok(m.material.premultipliedAlpha);
    assert.equal(m.material.blending,THREE.CustomBlending);
    assert.equal(m.material.blendSrc,THREE.OneFactor);
    assert.equal(m.material.blendDst,THREE.OneMinusSrcColorFactor);
    assert.equal(m.position.x,hero.x);
    if(still){assert.equal(m.rotation.y,0);assert.equal(m.scale.x,1);}
    g.party.cast=null;
    fx.release(cast);
    const x=hero.x;
    hero.x+=2;
    fx.update(hero,.1);
    assert.equal(m.position.x,x);
    assert.equal(m.visible,true);
    fx.update(hero,1.6);
    assert.equal(m.visible,false);
    fx.begin(g.party.cast={...cast});
    fx.update(hero,.1);
    g.party.cast=null;
    fx.update(hero,.1);
    assert.equal(m.visible,false);
    fx.clear();
    assert.equal(g.scene.children.filter(o=>o.name==='yueli-miracle').length,1);
  }
});

test('preview palette covers each roster member with distinct pigments',async()=>{
  const {pigments}=await import('../../js/ui/skill-palette.js');
  assert.equal(new Set(roster.map(h=>pigments[h.id])).size,6);
  for(const h of roster)assert.match(pigments[h.id],/^[0-9a-f]{6}( [0-9a-f]{6}){8}$/);
  const {g,hero,fx}=fixture();
  g.flags.artReview=false;
  const normal=new TeamMotion(g);
  normal.begin({hero,ult:roster.find(h=>h.id==='yueli').ult,t:1});
  assert.ok(normal.miracle && !fx.miracle);
});


test('normal play and preview both reserve the stained-glass seal for Moon and the healing storm for Fox',async()=>{
  const {Party}=await import('../../js/combat/party.js');
  for(const review of [false,true]) for(const still of [false,true]){
    const {g,hero}=fixture();
    g.flags.artReview=review;
    g.reduceMotion=still;
    const effects=new TeamMotion(g), storms=[];
    Object.assign(g,{shake(){},bless:new Set(),foes:[],overdrive:{purify(){}},
      fx:{ultimates:effects,healMagic:(h,r,t,kind)=>storms.push([h.id,kind])}});
    const party=Object.assign(g.party,{g,iframe:0,heal(){}});
    for(const id of ['yueli','baizhi']){
      hero.id=id;
      const ult=roster.find(d=>d.id===id).ult;
      const cast=party.cast={hero,ult,bond:false,t:1};
      effects.begin(cast);
      cast.t=.56;
      effects.update(hero,.44,!review);
      assert.equal(effects.miracle.mesh.visible,id==='yueli');
      party.cast=null;
      Party.prototype.finishUlt.call(party,cast);
      effects.update(hero,.08,!review);
      assert.equal(effects.miracle.mesh.visible,id==='yueli');
    }
    assert.deepEqual(storms,[['baizhi','storm']]);
  }
});
