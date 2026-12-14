import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
import { buildMap, isWalkable, outsideRim, hitsWall } from '../../js/world/dungeon.js';
const { Party }=await import('../../js/combat/party.js');
const { Foe }=await import('../../js/combat/foes.js');
const { lightHero,spiritInk }=await import('../../js/combat/spirit-effects.js');
const T=await import('three');

for(const stage of ['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1']) {
  test(stage+' irregular play polygon preserves approaches, centers and controls',()=>{
    const d=readJson('levels/'+stage+'.dungeon.json'), map=buildMap(d);
    for(const r of map.rooms) {
      assert.ok(r.outline.length>4,r.id);
      assert.ok(isWalkable(map,r.cx,r.cz,.5),r.id);
      for(const c of r.rim)assert.equal(isWalkable(map,c.x+.05*c.sx,c.z+.05*c.sz,.12),false);
    }
    for(const d of map.doors) {
      const r=map.byId[d.room];
      for(let t=0;t<=1;t+=.02) {
        const x=d.x+(r.cx-d.x)*t,z=d.z+(r.cz-d.z)*t;
        assert.ok(!outsideRim(r,x,z,.5),r.id+' '+d.side);
      }
      assert.ok(!hitsWall(map,d.x,d.z,.5));
    }
    for(const p of Object.values(d.tides?.controls??{}))assert.ok(isWalkable(map,p.x,p.z,.5));
  });
}

test('Moon seal hits only in front, stops at a wall and does not refresh a running bind',()=>{
  const def=readJson('data/combat/heroes.json').heroes.find(h=>h.id==='yueli');
  const h={id:def.id,def,combo:0,x:0,z:0,face:{x:1,z:0}};
  function target(x,z,boss=false) {
    return Object.assign(Object.create(Foe.prototype),{x,z,def:{isBoss:boss},radius:.25,kv:{x:2,z:0},hp:90,g:{canWalk:()=>true}});
  }
  const foes=[target(3,0),target(-1,0),target(3,2),target(4.5,0),target(2,0,true),target(6.5,0)];
  let length;
  const g={foes,canWalk:x=>x<4,fx:{team:{signature:{daylight:(_,hit,d)=>length=d}}}};
  const p={active:h,g,bf:{feather(){},attackWave(){}},nearest:()=>foes[0],dealDamage(f,d){f.hp-=d;return d;}};
  Party.prototype.attack.call(p);
  assert.deepEqual(foes.map(f=>f.hp),[78,90,90,90,78,90]);
  assert.ok(length<=4&&length>3.8);
  const [f]=foes;
  assert.ok(foes[4].bound>0&&foes[4].bound<f.bound);
  assert.equal(f.moveBy(1,0),false);
  f.bound=.15;
  Party.prototype.attack.call(p);
  assert.equal(f.bound,.15);
  f.bound=0;
  assert.equal(f.moveBy(1,0),true);
  f.bindCooldown=0; g.canWalk=()=>true;
  Party.prototype.attack.call(p);
  assert.equal(length,5.6);
  assert.equal(foes[3].hp,68);
  assert.equal(foes[5].hp,90);
  assert.equal(f.bound,.72);
  f.x=f.z=0;
  const before=foes[5].hp;
  Party.prototype.attack.call(p);
  assert.equal(foes[5].hp,before);
  assert.deepEqual(h.face,{x:1,z:0});
});

test('Five individual woven maps preserve source albedo and mip filtering',()=>{
  const patterns=new Set();
  for (const id of ['weiyan','shenting','baizhi','yueli','hailan']) {
    const m=new T.MeshStandardMaterial({map:new T.Texture()});
    const model=new T.SkinnedMesh(new T.BoxGeometry(),m);
    lightHero({model},spiritInk[id]);
    const shader={uniforms:{},fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
    model.material.onBeforeCompile(shader);
    const tex=shader.uniforms.heroWeave.value;
    assert.equal(model.material.map,m.map);
    assert.ok(model.material.normalMap);
    assert.equal(m.normalMap,null);
    assert.equal(tex.generateMipmaps,true);
    patterns.add(Buffer.from(tex.image.data).toString('base64'));
    assert.match(shader.fragmentShader,/jacquard/);
  }
  assert.equal(patterns.size,5);
});
