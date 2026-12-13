import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameAudio} from '../../js/core/audio.js';

test('movie SFX plays at media time through SFX bus and never stops BGM',async()=>{
 const vid=Object.assign(new EventTarget(),{currentTime:.64,playbackRate:1,paused:false,ended:false});
 const originals={id:'score',deck:{el:{currentTime:7,paused:false}}}, created=[], sfxBus={};
 const mock={sfx:new Map([['clip',{}]]),canSound:true,sfxBus,curMusic:originals,ensure:async()=>[{duration:4}],ctx:{createBufferSource:()=>{const x={playbackRate:{},connect(bus){this.bus=bus},start(_,at){this.offset=at},stop(){this.stopped=true},disconnect(){}};created.push(x);return x}}};
 const cleanup=GameAudio.prototype.bindFilmSound.call(mock,vid,'clip');
 vid.dispatchEvent(new Event('playing'));await Promise.resolve();
 assert.equal(created[0].bus,sfxBus);assert.equal(created[0].offset,.64);assert.equal(mock.curMusic,originals);assert.equal(originals.deck.el.paused,false);
 vid.dispatchEvent(new Event('waiting'));assert(created[0].stopped);
 vid.currentTime=1.25;vid.dispatchEvent(new Event('playing'));await Promise.resolve();assert.equal(created[1].offset,1.25);
 cleanup();assert(created[1].stopped);
 vid.dispatchEvent(new Event('playing'));await Promise.resolve();assert.equal(created.length,2);
});

test('all six opponents get first and second exchange in each supported language',()=>{
 const slugs=['zhuyan','xiangliu','kui','paoxiao','zhulong','dijiang'];
 for(const l of ['zh-Hant','en','ja']){
  const d=JSON.parse(readFileSync(new URL('../../i18n/'+l+'.json',import.meta.url),'utf8'));
  for(const slug of slugs)for(let i=0;i<2;i++)for(const side of ['p','c'])assert(d['duel.banter.'+slug+'.'+i+'.'+side]?.length>2);
 }
});

test('Orb taps use the short hit sound while jade is archived and film sounds stay dedicated',()=>{
 const catalog=JSON.parse(readFileSync(new URL('../../data/audio-catalog.json',import.meta.url),'utf8'));
 const hit=catalog.mazeSfx.find(e=>e.id==='sfx_brave_hit');
 const jade=catalog.cinematicSfx.find(e=>e.id==='sfx_jade');
 const audio=new GameAudio({catalog});
 assert.equal(jade.archived,true);
 assert.equal(audio.sfx.has('sfx_jade'),false);
 const strike=audio.sfx.get('sfx_foe_hit');
 assert.ok(strike.runtimeVariants.length>0);
 for(const file of strike.runtimeVariants) assert.ok(readFileSync(new URL('../../'+file,import.meta.url)).length>1000);
 assert.equal(jade.runtimeVariants.length,3);
 assert.ok(jade.runtimeVariants.every(f=>!hit.runtimeVariants.includes(f)));
 assert.equal(hit.runtimeVariants.length,3);
 for(const file of hit.runtimeVariants) assert(readFileSync(new URL('../../'+file,import.meta.url)).length>1000);
 for(const key of ['sfx_duel_bifang_big','sfx_duel_bifang_small','sfx_duel_bifang_wait','sfx_duel_zhuyan_big','sfx_duel_zhuyan_small']){
  const e=catalog.duelSfx.find(x=>x.id===key);
  assert(e?.duelOnly);assert(readFileSync(new URL('../../'+e.runtime,import.meta.url)).length>1000);
 }
});

test('過場一律使用已下載的 Suno 聲軌。結算音樂單獨播放，舊鼓聲不上線',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../../data/audio-catalog.json',import.meta.url),'utf8'));
  const audio = new GameAudio({catalog});
  assert.equal(audio.sfx.has('sfx_ui_clear'),false);
  const films=catalog.duelSfx.filter(s=>s.id.includes('harbour_'));
  assert.equal(films.length,7);
  assert.equal(audio.sfx.has('sfx_duel_first_encounter'),false);
  for (const clip of [...catalog.cinematicSfx,...catalog.storySfx,...films,...catalog.music.filter(s=>s.id==='bgm_win')]) {
    assert.match(clip.sunoId,/^[0-9a-f-]{36}$/);
    for(const file of [clip.source,...(clip.runtimeVariants??[clip.runtime])])assert.ok(readFileSync(new URL('../../'+file,import.meta.url)).length>1000,file);
  }
});
