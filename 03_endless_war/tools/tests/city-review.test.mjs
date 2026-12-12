import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './helpers.mjs';
import { buildMap } from '../../js/world/dungeon.js';
const { frontage } = await import('../../js/world/city-layer.js');
import { Contact } from '../../js/combat/contact.js';

for (const level of ['1-1','1-2']) test(level+' 新增沿街建物保留門洞、橋面與轉角', () => {
  const map = buildMap(readJson('levels/'+level+'.dungeon.json'));
  const original = JSON.stringify(map);
  const slots = frontage(map, []);
  assert.ok(slots.length > 5);
  for (const [i, slot] of slots.entries()) {
    for (const r of [...map.walk, ...slots.slice(0,i)]) {
      assert.ok(slot.x1<=r.x0 || slot.x0>=r.x1 || slot.z1<=r.z0 || slot.z0>=r.z1,slot.id);
    }
  }
  assert.equal(JSON.stringify(map),original);
});

test('同幀多目標取最重的一次，無效、短時間重複與持續傷害不震不響',()=>{
  const c = new Contact(), calls = [];
  const g = {
    audio:{play:id=>calls.push(id)}, spark:(target,p)=>calls.push([target,p]),
    pres:{clock:0,impact:f=>assert.equal(f.silent,true)}, data:{presentation:{systemic:{crit:{impactFrame:{invert:true}}}}},
    shake:a=>calls.push(a), addHitstop:()=>{}, reduceMotion:false,
  };
  c.add('blank',{}, {},false,0);
  c.add('dot',{}, {quiet:true},false,5);
  assert.equal(c.flush(g),false);
  c.add('a',{}, {},false,1);
  c.add('b',{}, {heavy:true},false,1);
  c.add('c',{}, {},true,1);
  assert.ok(c.flush(g));
  assert.deepEqual(calls,['sfx_brave_heavy',['c','crit'],.43]);
  g.pres.clock=.08;
  c.add('a',{}, {},false,1);
  assert.equal(c.flush(g),false);
  g.pres.clock=.26;
  assert.equal(c.flush(g),false);
  g.reduceMotion=true;
  c.add('d',{}, {},false,1);
  assert.ok(c.flush(g));
  assert.deepEqual(calls.slice(3),['sfx_brave_hit',['d','normal']]);
});

test('迷宮命中沿用勇氣超人原始 WAV',()=>{
  const list=readJson('data/audio-catalog.json').mazeSfx;
  assert.deepEqual(list.map(s=>s.runtimeVariants.length),[3,1,1]);
  for(const s of list) for(const name of s.runtimeVariants) {
    const wav=fs.readFileSync(path.join(ROOT,name));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    const original=path.join(ROOT,'../02_brave_guy/assets/source/sfx/brave',path.basename(name));
    if(fs.existsSync(original)) assert.deepEqual(wav,fs.readFileSync(original));
  }
});

test('近戰空揮也有光刃，停擊只推進拖尾，減少動態不建立光刃',async()=>{
  const { Fx }=await import('../../js/combat/fx.js');
  const fx = new Fx({add(){},remove(){}},null,null);
  const h = {x:0,z:0,face:{x:0,z:1},combo:0,color:0xffa540};
  const fist={hitbox:{shape:'cone',r:2,arc:110}};
  const spear={hitbox:{shape:'rect',len:4,w:1.1},heavy:true};
  fx.reduce=()=>true;
  fx.sweep(h,fist);
  assert.equal(fx.items.length,0);
  fx.reduce=()=>false;
  fx.sweep(h,fist);
  fx.sweep({...h,combo:1},fist);
  fx.sweep(h,spear);
  fx.disc(0,0,1);
  const [left,right,pierce,disc]=fx.items;
  assert.equal(left.turn,-right.turn);
  assert.equal(pierce.turn,0);
  assert.equal(pierce.m.material.uniforms.bolt.value,1);
  assert.ok(pierce.life>left.life);
  fx.advanceTrails(.026,true);
  assert.ok(pierce.m.material.uniforms.age.value>0);
  assert.equal(disc.age,0);
  fx.advanceTrails(.4,true);
  assert.deepEqual(fx.items,[disc]);
});
