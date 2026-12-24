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
      assert.ok(existsSync(new URL('../../assets/runtime/pic/'+key+'.webp',import.meta.url)), key);
    }
  }
});
test('司鏡與衛焰對峙時不使用神焰與帝江真身立繪',()=>{
  const human=composition('dijiang','mirror'), awaken=composition('dijiang','true');
  assert.match(human.ally[0],/mirror_weiyan/);
  assert.match(human.foe[0],/mirror_sijing/);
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

test('十種出招型態各有大小招字稿與橫幅',async()=>{
  const {moveActor, movePath, moveTitle} = await import('../../js/kaiju/move-art.js');
  const forms = new Set(), names = new Set(), files = new Set();
  const text = json('i18n/zh-Hant.json');
  for (const {slug} of bosses) for (const side of ['p','c']) {
    forms.add(moveActor(slug,'true',side));
    forms.add(moveActor(slug,'mirror',side));
  }
  assert.equal(forms.size,10);
  const charge = new Set();
  for (const actor of forms) for (const lang of ['zh-Hant','en','ja']) {
    const path = moveTitle(actor,'wait',lang);
    assert.ok(existsSync(new URL('../../assets/runtime/pic/'+path,import.meta.url)),path);
    charge.add(path);
  }
  assert.equal(charge.size,30);
  for (const actor of forms) {
    files.add(movePath(actor)+'.webp');
    for (const kind of ['big','small']) {
      const name = text['duel.move.'+actor+'.'+kind];
      assert.equal(name.length,4);
      names.add(name);
      files.add(moveTitle(actor,kind));
    }
  }
  assert.equal(names.size,20);
  assert.equal(files.size,30);
  for (const file of files) assert.ok(existsSync(new URL('../../assets/runtime/pic/'+file,import.meta.url)),file);
});

test('第二場仍用一般畢方，第三場才有覺醒立繪及招式',async()=>{
  const {moveActor}=await import('../../js/kaiju/move-art.js');
  const second=composition('dijiang','inverse');
  assert.match(second.ally[0],/bifang/);
  assert.match(second.foe[0],/dijiang/);
  assert.equal(moveActor('dijiang','inverse','p'),'bifang');
  assert.equal(moveActor('dijiang','inverse','c'),'dijiang');
  assert.equal(moveActor('dijiang','true','p'),'divine');
});

test('十種出招者各有獨立的小招與大招動作圖，蓄勢維持原圖',async()=>{
  const {moveActor,movePath,moveSource} = await import('../../js/kaiju/move-art.js');
  const {createHash} = await import('node:crypto');
  const actors = new Set(), hashes = new Set();
  for (const {slug} of bosses) for (const form of [null,'mirror','inverse','true']) {
    for (const who of ['p','c']) actors.add(moveActor(slug,form,who));
  }
  for (const actor of actors) {
    assert.equal(moveSource(actor,'wait'),'assets/runtime/pic/'+movePath(actor)+'.webp');
    for (const kind of ['small','big']) {
      const src = moveSource(actor,kind);
      assert.ok(src.endsWith('/'+actor+'-'+kind+'.webp'));
      const art = readFileSync(new URL('../../'+src,import.meta.url));
      assert.equal(art.toString('ascii',8,12),'WEBP');
      hashes.add(createHash('sha256').update(art).digest('hex'));
    }
  }
  assert.equal(hashes.size,20);
});
