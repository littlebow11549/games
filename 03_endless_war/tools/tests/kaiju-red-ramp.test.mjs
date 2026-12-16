import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMatch, planClash, finalForm} from '../../js/kaiju/rules.js';
const data=JSON.parse(readFileSync(new URL('../../data/combat/kaiju.json',import.meta.url)));
test('red orbs ramp every countdown without lowering the green quota',()=>{
 const cases=[...data.kaiju.map((_,idx)=>[data,idx]),...['mirror','inverse','true'].map(form=>[{...data,kaiju:[...data.kaiju.slice(0,5),finalForm(data,form)]},5])];
 for (const [arena,kaijuIndex] of cases) for(const tier of [1,.30,.12]) for(let seed=1;seed<=100;seed++){
  const m=createMatch({data:arena,kaijuIndex,seed});
  m.c.hp=Math.ceil(m.c.maxHp*tier);
  if(seed%2===0)m.mods.extraMs=1200;
  const c=planClash(m), reds=c.targets.filter(t=>t.fake), thirds=[0,0,0];
  for(const t of reds){thirds[Math.min(2,Math.floor(t.spawnMs*3/c.durationMs))]++;assert.ok(t.endMs<=c.durationMs);}
  assert.ok(thirds[0]>0&&thirds[1]>thirds[0]&&thirds[2]>thirds[1],thirds.join('/'));
  assert.equal(Math.max(...reds.map(t=>t.endMs)),c.durationMs);
  assert.ok(c.targets.filter(t=>!t.fake).length>=28);
 }
});
