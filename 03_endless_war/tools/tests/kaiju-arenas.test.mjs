import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { composition } from '../../js/kaiju/arena-art.js';
const json = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url)));
const bosses = json('data/combat/kaiju.json').kaiju;
test('每場都有獨立戰場、敵方與我方，所有分片可載入',()=>{
  const stages=bosses.map(({slug})=>composition(slug,'true'));
  assert.equal(stages.length,6);
  assert.equal(new Set(stages.map(s=>s.back[0])).size,6);
  assert.equal(new Set(stages.map(s=>s.foe[0])).size,6);
  for (const scene of [...stages,composition('dijiang','mirror')]) {
    for (const key of [...scene.back,...scene.ally,...scene.foe]) {
      assert.ok(existsSync(new URL('../../assets/runtime/'+key+'.webp',import.meta.url)), key);
    }
  }
});
test('司鏡與衛焰對峙時不使用神焰與帝江真身立繪',()=>{
  const human=composition('dijiang','mirror'), awaken=composition('dijiang','true');
  assert.match(human.ally[0],/portrait_weiyan/);
  assert.match(human.foe[0],/portrait_sijing/);
  assert.match(awaken.ally[0],/divine/);
  assert.match(awaken.foe[0],/dijiang/);
  for(const boss of bosses.slice(0,5)) assert.match(composition(boss.slug).ally[0],/bifang/);
});
test('已開放迷宮的通行提示有對應文字',()=>{
  const text={...json('i18n/zh-Hant.json'),...json('data/story/review.zh-Hant.json').text};
  for(const id of ['1-1','1-2','2-1','2-2','6-1']){
    const {rooms}=json('levels/'+id+'.dungeon.json');
    for(const {grants} of rooms) if(grants)assert.ok(text['grant.'+grants],grants);
  }
});
test('潮汐大廳三段退水後減速範圍隨水面縮小',async()=>{
  const {Tides}=await import('../../js/world/tides.js');
  const tide=new Tides({keys:new Set(),g:{party:{}}}, {water:[[0,0,1,1],[30,50,50,62]],slow:.78});
  assert.equal(tide.speed({x:40,z:51}),.78);
  tide.steps.tidehall=1;
  assert.equal(tide.speed({x:40,z:51}),1);
  assert.equal(tide.speed({x:40,z:56}),.78);
  tide.steps.tidehall=3;
  assert.equal(tide.speed({x:40,z:56}),1);
});
