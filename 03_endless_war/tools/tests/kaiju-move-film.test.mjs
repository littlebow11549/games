import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareBattleFilms, prepareMoveFilm, playMoveFilm, disposeMoveFilm} from '../../js/kaiju/move-film.js';
class Element extends EventTarget {
  constructor(tag){super();this.tag=tag;this.dataset={};this.style={};this.children=[];this.paused=true;this.currentTime=0;this.isConnected=true;}
  get parentElement(){return this.parent;}
  setAttribute(){}
  append(...x){this.children.push(...x); for(const e of x)e.parent=this;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  focus(){}
  pause(){this.paused=true;}
  play(){this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve();}
  removeAttribute(key){delete this[key];}
  load(){}
}
const win=new EventTarget();
globalThis.addEventListener=win.addEventListener.bind(win);
globalThis.removeEventListener=win.removeEventListener.bind(win);
globalThis.document=Object.assign(new EventTarget(),{createElement:tag=>new Element(tag),hidden:false,activeElement:new Element('button')});
globalThis.innerWidth=844; globalThis.innerHeight=390; globalThis.EW={VERSION:'test'};
test('K-01 uses actor file, preserves clip audio and clears on end',async()=>{
 const v=prepareMoveFilm(), root=new Element('main');
 assert.match(v.src,/bifang-big.mp4\?v=test$/);
 const done=playMoveFilm(v,root,{label:'跳過',muted:false,volume:.64});
 assert.equal(v.volume,.64);assert.equal(v.muted,false);assert.equal(v.paused,false);
 assert.equal(root.children[0].dataset.moveFilm,'k01');
 v.dispatchEvent(new Event('ended'));
 assert.equal(await done,true);assert.equal(root.children.length,0);
 disposeMoveFilm(v);assert.equal(v.src,undefined);
});
test('K-01 respects mute, orientation and skip',async()=>{
 const v=prepareMoveFilm(), root=new Element('main'), ac=new AbortController();
 const done=playMoveFilm(v,root,{label:'跳過',muted:true,volume:.7,signal:ac.signal});
 assert.equal(v.muted,true);
 innerWidth=380;win.dispatchEvent(new Event('resize'));assert.equal(v.paused,true);
 innerWidth=844;win.dispatchEvent(new Event('resize'));assert.equal(v.paused,false);
 ac.abort();assert.equal(await done,true);assert.equal(root.children.length,0);
});
test('missing or blocked asset returns to existing presentation',async()=>{
 const v=prepareMoveFilm(), root=new Element('main');
 v.play=()=>Promise.reject(new DOMException('blocked','NotAllowedError'));
 assert.equal(await playMoveFilm(v,root,{label:'跳過',volume:1}),false);
 assert.equal(root.children.length,0);
 v.error=new Error('missing');
 assert.equal(await playMoveFilm(v,root,{label:'跳過',volume:1}),false);
});

test('enemy films select the right reusable 朱厭 clips',()=>{
 const big=prepareMoveFilm('big','zhuyan'), small=prepareMoveFilm('small','zhuyan');
 assert.match(big.src,/zhuyan-big.mp4/);assert.equal(big.dataset.moveId,'k02');
 assert.match(small.src,/zhuyan-small.mp4/);assert.equal(small.dataset.moveId,'k07');
 const enemy=prepareMoveFilm('big','xiangliu');
 assert.match(enemy.src,/xiangliu-big.mp4/); assert.equal(enemy.style.transform,'scaleX(-1)');
 const bite=prepareMoveFilm('small','xiangliu');
 assert.match(bite.src,/xiangliu-small.mp4/);assert.equal(bite.style.transform,'scaleX(-1)');
 assert.notEqual(bite.dataset.sound,enemy.dataset.sound);
 assert.equal(prepareMoveFilm('wait','zhuyan'),null);
});
test('requested zero SFX mutes even if an iPhone ignores volume writes',async()=>{
 const v=prepareMoveFilm('big','zhuyan'), root=new Element('main');
 Object.defineProperty(v,'volume',{get:()=>1,set:()=>{}});
 const out=playMoveFilm(v,root,{label:'跳過',muted:false,volume:0});
 assert.equal(v.volume,1);
 assert.equal(v.muted,true);
 v.dispatchEvent(new Event('ended')); assert.equal(await out,true);
});

test('first encounter allows portrait, calls cue once, and clears on skip', async()=>{
 const v=prepareMoveFilm(), root=new Element('main'); let cue=0;
 innerWidth=390; innerHeight=844;
 try {
  const done=playMoveFilm(v,root,{label:'skip',volume:0.8,intro:true,requireLandscape:false,onPlaying(){cue++}});
  assert.equal(v.paused,false);assert.equal(cue,1); assert.equal(root.children[0].className,'ew-encounter-film');
  v.dispatchEvent(new Event('playing'));assert.equal(cue,1);
  root.children[0].children[1].onclick();
  assert.equal(await done,true); assert.equal(root.children.length,0);
 } finally { innerWidth=844;innerHeight=390; }
});

test('相柳只在取得主攻、能量足夠時優先使用首次大招', async()=>{
 const {createMatch,cpuChoose,chooseAction}=await import('../../js/kaiju/rules.js');
 const {readFileSync}=await import('node:fs');
 const data=JSON.parse(readFileSync(new URL('../../data/combat/kaiju.json',import.meta.url)));
 const m=createMatch({data,kaijuIndex:1,rng:()=>.99});
 m.attacker='c';m.phase='choose';m.c.energy=0;
 assert.notEqual(cpuChoose(m),'big');
 m.c.energy=m.sh.big.cost;
 assert.equal(chooseAction(m,cpuChoose(m)).kind,'big');
 m.c.energy=m.sh.big.cost;
 assert.notEqual(cpuChoose(m),'big');
});

test('相柳低能量先突咬，再次取得主攻時發動潮湧',async()=>{
 const {createMatch,planClash,resolveClash,cpuChoose,chooseAction,resolveAttack,endRound}=await import('../../js/kaiju/rules.js');
 const {readFileSync}=await import('node:fs');
 const data=JSON.parse(readFileSync(new URL('../../data/combat/kaiju.json',import.meta.url)));
 const m=createMatch({data,kaijuIndex:1,seed:9});
 for (const kind of ['small','big']) {
   planClash(m);
   const r=resolveClash(m,[],{cHits:[{i:0,judge:'hit'}]});
   assert.equal(r.winner,'c');
   assert.equal(chooseAction(m,cpuChoose(m)).kind,kind);
   assert.equal(m.c.energy,0);
   resolveAttack(m,'block');endRound(m);
 }
});

test('過場與相柳出招首幀前保留戰場，重播與略過不殘留舊畫面',async()=>{
 const v=prepareMoveFilm('big','xiangliu'), root=new Element('main');
 let frame;
 v.requestVideoFrameCallback=fn=>{frame=fn;return 1};
 for (const intro of [true,false]) {
   v.readyState=2;
   const done=playMoveFilm(v,root,{label:'跳過',volume:0,intro});
   assert.equal(v.style.opacity,'0');
   assert.match(root.children[0].style.cssText,/background:transparent/);
   frame();assert.equal(v.style.opacity,'1');
   root.children[0].children[1].onclick();
   assert.equal(await done,true);assert.equal(root.children.length,0);
 }
});

test('救援船時間只走到 0.017 秒時保留戰場，實際送出後續影格才顯示',async()=>{
 const v=prepareMoveFilm(), root=new Element('main');
 let frame;
 v.readyState=4;v.requestVideoFrameCallback=fn=>{frame=fn;return 1};
 const done=playMoveFilm(v,root,{label:'跳過',volume:0,intro:true,guardFrames:true});
 v.currentTime=.017;
 v.dispatchEvent(new Event('timeupdate'));frame();
 assert.equal(v.style.opacity,'0');
 v.currentTime=.26;
 v.dispatchEvent(new Event('timeupdate'));
 assert.equal(v.style.opacity,'0');
 frame();
 assert.equal(v.style.opacity,'1');
 assert.equal(root.children[0].style.background,undefined);
 v.dispatchEvent(new Event('ended'));
 assert.equal(await done,true);assert.equal(root.children.length,0);
});

test('救援船無進度時自動結束、清除聲音並還原戰場',async()=>{
 const v=prepareMoveFilm(), root=new Element('main');
 let closed=false;
 const done=playMoveFilm(v,root,{label:'跳過',volume:.8,intro:true,guardFrames:true,bindSound:()=>()=>{closed=true}});
 v.currentTime=.007;v.dispatchEvent(new Event('timeupdate'));
 assert.equal(v.style.opacity,'0');
 assert.equal(await done,false);assert.equal(root.children.length,0);assert.ok(closed);
});

test('只有普通畢方使用蓄勢影片，未出首幀就報錯時交回大招圖', async () => {
 const v=prepareMoveFilm('wait','bifang'), root=new Element('main');
 assert.match(v.src,/bifang-wait\.mp4\?v=test$/);
 assert.equal(v.dataset.sound,'sfx_duel_bifang_wait');
 assert.notEqual(v.style.transform,'scaleX(-1)');
 for(const actor of ['weiyan','divine','zhuyan','xiangliu','kui','paoxiao','zhulong','sijing','dijiang']){
  assert.equal(prepareMoveFilm('wait',actor),null,actor);
 }
 const done=playMoveFilm(v,root,{guardFrames:true,label:'跳過',muted:true});
 assert.equal(v.style.opacity,'0');
 v.dispatchEvent(new Event('error'));
 assert.equal(await done,false);
 assert.equal(root.children.length,0);
});

test('逆神只有普通畢方大招播 K01，鏡身和神炎不播放舊影片', () => {
  const films = prepareBattleFilms('dijiang','inverse');
  assert.deepEqual(Object.keys(films), ['p']);
  assert.deepEqual(Object.keys(films.p), ['big']);
  assert.equal(films.p.big.dataset.moveId,'k01');
  for (const form of ['mirror','true',null]) assert.equal(prepareBattleFilms('dijiang',form),undefined);
  assert.equal(prepareBattleFilms('xiangliu').c.small.dataset.moveId,'xiangliu-small');
});

test('鏡淵兩次變身依影片時間換字幕與觸發效果，跳過繼續、故障回退', async () => {
  const { mirrorCues, playMirrorFilm } = await import('../../js/ui/mirror-film.js');
  const { mirrorShots } = await import('../../js/ui/mirror.js');
  const { readJson } = await import('./helpers.mjs');
  const script = readJson('data/story/review.zh-Hant.json');
  const awakening = script.cgs.find(c=>c.cg===23).lines;
  assert.deepEqual(mirrorCues.dijiang.map(c=>c[1]),mirrorShots.slice(0,3).map(c=>'mirror.'+c[1]));
  assert.deepEqual(mirrorCues.bifang.map(c=>c[1]),awakening.slice(3,6).map(c=>c.key));
  assert.equal(awakening[6].key,'story.cg23.l3');
  for (const dict of [script.text,readJson('i18n/review.en.json'),readJson('i18n/review.ja.json')]) {
    for (const [,key] of Object.values(mirrorCues).flat()) assert.ok(dict[key],key);
  }
  globalThis.matchMedia=()=>({matches:false});
  document.getElementById=()=>null;
  for (const id of ['bifang','dijiang']) {
    const root = new Element('main'), effects=[];
    const opts = { onCue:key=>effects.push(key) };
    assert.equal(await playMirrorFilm(root,id,{ ...opts, reduce:true }),false);
    assert.equal(root.children.length,0);
    const done = playMirrorFilm(root,id,opts);
    const [v,skip,caption] = root.children[0].children;
    assert.equal(v.src,'assets/runtime/video/mirror/'+id+'-v2.mp4?v=test');
    assert.equal(v.muted,true);
    v.readyState=3;
    for (const [start,key,impact] of mirrorCues[id]) {
      const at = frame=>{ v.currentTime=frame/24; v.dispatchEvent(new Event('timeupdate')); };
      at(start);
      assert.equal(caption.textContent,key);
      if (impact>start) assert.ok(!effects.includes(key));
      at(impact); at(impact);
      assert.equal(effects.filter(k=>k===key).length,1);
    }
    skip.onclick();
    assert.equal(await done,true);
    assert.equal(root.children.length,0);
    const broken = playMirrorFilm(root,id,opts);
    root.children[0].children[0].dispatchEvent(new Event('error'));
    assert.equal(await broken,false);
    assert.equal(root.children.length,0);
  }
});
