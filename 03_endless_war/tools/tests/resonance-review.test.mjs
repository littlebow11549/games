import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
const asset = file => readFileSync(new URL('../../assets/runtime/pic/ui/ult-gallery/'+file, import.meta.url));
test('六名守護靈與五組合力技有圖、有繁中原字稿、英日有譯名', () => {
  const heroes = readJson('data/combat/heroes.json').heroes;
  const bonds = readJson('data/combat/resonance.json').bonds.list;
  assert.equal(heroes.length,6);
  assert.equal(bonds.length,5);
  for (const hero of heroes) {
    assert.equal(asset('spirit_'+hero.id+'.webp').toString('ascii',8,12),'WEBP');
  }
  const [zh,en,ja] = ['zh-Hant','en','ja'].map(lang=>readJson('i18n/'+lang+'.json'));
  for (const move of [...bonds,...heroes.map(h=>({...h.ult,id:h.id}))]) {
    assert.equal(zh[move.nameKey],move.nameZh);
    assert.ok(en[move.nameKey] && ja[move.nameKey]);
    const title = asset('title_'+move.id+'_zh-Hant.png');
    assert.equal(title[25],6);
    if (move.heroes) for (const id of move.heroes) assert.ok(heroes.some(h=>h.id===id));
  }
});

import { chapter } from '../../js/ui/review.js';
import { echoStep } from '../../js/ui/mirror.js';
import { loadStory, loadCityScript, loadExtraChapter, storyLines } from '../../js/ui/story.js';
import { t } from '../../js/core/i18n.js';
import { existsSync } from 'node:fs';

test('評測先提示暗號，救我台詞保留到決戰後，所有立繪與 CG 可讀',async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  assert.ok(await loadCityScript(json));
  const city = chapter('1-2', true);
  assert.equal(city.fight,1);
  assert.equal(storyLines(city.scenes).length,57);
  assert.ok(!city.scenes.includes('cg06'));
  assert.equal(storyLines(city.ending).length,27);
  assert.equal(t(storyLines(city.ending)[0].key),'……救我……');
  assert.deepEqual(chapter('1-2').scenes, ['cg03','cg04','cg05','cg06']);
  await loadExtraChapter(json);
  const final = chapter('6-1');
  const reveal = storyLines(['cg21']).map(l=>t(l.key)).join('');
  for (const motive of ['白崇','手套','神界','逆熵']) assert.ok(reveal.includes(motive));
  for (const line of storyLines([...city.scenes,...city.ending,...final.scenes,...final.ending])) {
    assert.notEqual(t(line.key),line.key);
    const path = line.img.startsWith('mirror_') || Number(line.img.slice(2)) >= 20 ? 'runtime/pic/chapters/' : 'runtime/pic/cg/';
    assert.ok(existsSync(new URL('../../assets/'+path+line.img+'.webp',import.meta.url)));
    if (line.portrait) assert.ok(existsSync(new URL('../../assets/runtime/pic/portraits/'+line.portrait+'.webp',import.meta.url)));
  }
});

test('回聲廊只有兩短一長可開門，錯誤輸入可就地重試', () => {
  const play = notes => notes.reduce(echoStep,0);
  assert.equal(play(['short','long']),0);
  assert.equal(play(['short','short','short']),0);
  assert.equal(play(['long','short','short','long']),3);
});

import { createMatch, planClash, resolveClash, chooseAction, cpuDefend } from '../../js/kaiju/rules.js';
import { cueSeconds, endingPlates } from '../../js/ui/ending.js';
test('神焰只在真身戰取得淨三分後取得先攻與三倍大招', () => {
  const hits = n => Array.from({length:n},()=>({judge:'hit'}));
  for (const [divine,n,fakeHits,active] of [[false,3,0,false],[true,2,0,false],[true,3,0,true],[true,3,1,false],[true,4,1,true]]) {
    const m = createMatch({data:readJson('data/combat/kaiju.json'),kaijuIndex:5});
    m.divine = divine;
    planClash(m);
    const r = resolveClash(m,hits(n),{cHits:hits(9),fakeHits});
    assert.equal(m.awakened,active);
    assert.equal(r.winner,active?'p':'c');
    if (active) {
      m.p.energy = m.sh.energy.max;
      assert.equal(chooseAction(m,'big').damage,3*m.sh.big.damage);
      assert.equal(cpuDefend(m),'none');
    }
  }
});
test('片尾六張圖、獨立感謝句與 28.8 秒曲長', () => {
  const {text} = readJson('data/story/review.zh-Hant.json');
  assert.equal(text['ed.thanks'],'謝謝你陪我走到這裡。');
  assert.equal(cueSeconds.length,8);
  assert.equal(cueSeconds.at(-1),28.8);
  assert.equal(endingPlates.length,6);
  assert.ok(existsSync(new URL('../../assets/runtime/audio/music/last-train.mp3',import.meta.url)));
  for (const file of endingPlates) {
    assert.ok(existsSync(new URL('../../assets/runtime/pic/mirror/'+file,import.meta.url)));
  }
});

test('五場巨獸戰有獨立戰中段落，喚醒和墜落留到戰後',async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  for (let n=1;n<=5;n++) {
    const {scenes,ending,fight}=chapter(n+'-2', true);
    assert.equal(fight,n);
    const mid = storyLines(['duel'+n]);
    assert.ok(mid.length>=4);
    for (const line of [...storyLines(scenes),...mid,...storyLines(ending)]) {
      assert.notEqual(t(line.key),line.key);
      const folder=line.img.startsWith('keyart_')?'bg':'cg';
      assert.ok(existsSync(new URL('../../assets/runtime/pic/'+folder+'/'+line.img+'.webp',import.meta.url)));
      if (line.portrait) assert.ok(existsSync(new URL('../../assets/runtime/pic/portraits/'+line.portrait+'.webp',import.meta.url)));
    }
    const aftermath=['','cg06','cg08','cg11','cg14','cg18'][n];
    assert.ok(!scenes.includes(aftermath) && ending.includes(aftermath));
  }
  assert.ok(chapter('5-2',true).scenes.includes('cg16'));
});

test('衛焰原生人物、火羽、背景與透明藝術字保留原尺寸', () => {
  for (const file of ['weiyan.png','weiyan_fx.png','title_weiyan_zh-Hant.png']) {
    const img = asset(file);
    assert.deepEqual([img.readUInt32BE(16),img.readUInt32BE(20)],file.startsWith('title')?[2172,724]:[1600,900]);
  }
  const bg = asset('weiyan_bg.webp');
  assert.equal(bg.toString('ascii',12,16),'VP8L');
  const dimensions = bg.readUInt32LE(21);
  assert.deepEqual([1+(dimensions&16383),1+((dimensions>>>14)&16383)],[1600,900]);
});

test('畢方焚天等待原圖時不鎖住舊截圖，圖到後同一次出招就能呈現', async () => {
  const { Presentation } = await import('../../js/ui/presentation.js');
  const key = 'weiyan-bifang', c = { artKey: key, name: '畢方焚天', sec: 1 };
  const portrait = { complete: false, naturalWidth: 0, classList: { toggle() {} } };
  const title = { complete: false };
  const root = { dataset: { art: '' }, style: { setProperty() {} }, classList: { toggle() {} },
    querySelector: () => null, querySelectorAll: () => [] };
  const pres = Object.assign(Object.create(Presentation.prototype), {
    cutEl: root, reduce: () => false, compositionArt: new Map([[key, portrait]]),
    titleArt: new Map([[key, title]]), approvedArt: { complete: true, naturalWidth: 270 },
  });
  assert.equal(pres.revealUltimate(c), false);
  assert.equal(root.dataset.art, '');
  Object.assign(portrait, { complete: true, naturalWidth: 1600 });
  assert.equal(pres.revealUltimate(c), false);
  title.complete = true;
  const previous = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'en' } };
    assert.equal(pres.revealUltimate(c), true);
    assert.equal(root.dataset.art, 'composition');
    assert.equal(root.dataset.ult, key);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
  assert.doesNotMatch(readFileSync(new URL('../../js/ui/presentation.js', import.meta.url), 'utf8'), /weiyan-bifang-fentian[.]png/);
});

test('帝江先展翼壓境，再奪走隊友，最後天光才能降下', async () => {
  const { mirrorShots } = await import('../../js/ui/mirror.js');
  const { MIRROR_TRACKS } = await import('../../js/core/audio.js');
  assert.deepEqual(mirrorShots.map(([name]) => name),
    ['fracture','wings','rupture','descent','snow','hesitation','tremor','hesitation','shelter','fledged',
     'loss0','loss1','loss2','loss2','loss2','light']);
  const {text} = readJson('data/story/review.zh-Hant.json');
  for (const [name,line,ms] of mirrorShots) {
    const path = name.startsWith('loss') ? 'mirror/'+name+'.png' : 'chapters/mirror_'+name+'.webp';
    assert.ok(existsSync(new URL('../../assets/runtime/pic/'+path,import.meta.url)),path);
    assert.ok(text['mirror.'+line] && ms >= 3000);
  }
  const beforeDuel = mirrorShots.slice(0,mirrorShots.findIndex(([id]) => id==='loss0'))
    .map(([,line]) => text['mirror.'+line]).join('');
  assert.match(beforeDuel,/鐘輪炸裂.*帝江.*小手套.*下不了手.*沈霆.*一個都沒丟下.*化身畢方/);
  assert.doesNotMatch(beforeDuel,/神炎|神焰/);
  assert.equal(new Set(Object.values(MIRROR_TRACKS)).size,7);
  assert.ok((readJson('data/audio-catalog.json')).music.some(track => track.id === MIRROR_TRACKS.rescue));
});

test('相柳戰後六節劇情依序播放 CG09–19，戰中插段各一次，圖與台詞齊備', async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  assert.ok(await loadCityScript(json));
  const ids = readJson('data/combat/progression.json').stageOrder.slice(4,10);
  const scenes = ids.flatMap(id => {
    const {scenes, fight, ending} = chapter(id, true);
    assert.equal(fight, id.endsWith('-2') ? Number(id[0]) : null);
    return [...scenes, ...(fight ? ['duel'+fight] : []), ...ending];
  });
  assert.deepEqual(scenes, [
    'plan31','flight','lastTrain','switchyard','carriage','cg09','promise','platform','plan32','thunderHall','ambush','summit','sleeve','duel3','shield','cg10','cg11','cg12','empty',
    'signal','plan41','stockade','prison','cg13','witness','evacuation','plan42','pumps','courier','order','ledger','duel4','cg14','names',
    'receipt','plan51','ascent','shadowway','archive','porcupine','doorway','cg15','origin','plan52','rings','resonator','seat','cg16','thunderBridge','duel5','cg17','together','lantern','cg18','returns','dawn','cg19','supper',
  ]);
  for (const line of storyLines(scenes)) {
    assert.notEqual(t(line.key),line.key);
    const folder = line.img.startsWith('keyart_') ? 'bg' : 'cg';
    assert.ok(existsSync(new URL('../../assets/runtime/pic/'+folder+'/'+line.img+'.webp',import.meta.url)),line.img);
    if (line.portrait) assert.ok(existsSync(new URL('../../assets/runtime/pic/portraits/'+line.portrait+'.webp',import.meta.url)),line.portrait);
  }
});

test('相柳舊檔可續玩，未解鎖不能越關，重播不重複獲得碎片，評測不動正式進度', async () => {
  const { Save } = await import('../../js/core/save.js');
  const progression = readJson('data/combat/progression.json');
  const data = new Map();
  const storage = { getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v) };
  const prev = new Save(false, storage);
  for (const id of ['1-1','1-2','2-1','2-2']) prev.markClear(id);
  const save = new Save(false, storage);
  assert.ok(save.canEnter('3-1',progression));
  save.completeStory('3-2',progression);
  assert.deepEqual(save.data.cleared,prev.data.cleared);
  for (const id of progression.stageOrder.slice(4,10)) {
    assert.ok(save.canEnter(id,progression));
    save.completeStory(id,progression);
    save.completeStory(id,progression);
  }
  assert.deepEqual(save.data.shards,['shard05','shard06','shard07','shard08','shard09','shard10']);
  assert.equal(save.canEnter('6-1',progression),false);
  for (const shard of ['shard01','shard02','shard03','shard04']) save.addShard(shard);
  assert.ok(new Save(false,storage).canEnter('6-1',progression));
  const review = new Save(true,storage);
  assert.ok(review.canEnter('6-1',progression));
  review.completeStory('3-1',progression);
  assert.deepEqual(review.data.cleared,[]);
  assert.deepEqual(review.data.shards,[]);
  assert.deepEqual(new Save(false,storage).data,save.data);
});

test('全篇含港口同伴、失憶代價、三幅新插圖、雙結局，港口影片播過不重述', async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  await loadExtraChapter(json);
  const { PORT_BEATS } = await import('../../js/ui/story.js');
  const main = readJson('data/combat/progression.json').stageOrder.flatMap(id => {
    const {scenes, ending, fight} = chapter(id,true);
    const middle = id === '2-1' ? Object.values(PORT_BEATS).flat() : fight && fight < 6 ? ['duel'+fight] : [];
    return [...scenes, ...middle, ...ending];
  });
  assert.deepEqual(main.filter(id=>/^cg\d+$/.test(id)),Array.from({length:24},(_,i)=>'cg'+String(i+1).padStart(2,'0')));
  const lines = storyLines(main);
  for (const img of ['cg09_drinks','cg13_bridge','cg15_threshold']) {
    const frame = lines.filter(line=>line.img===img);
    assert.equal(frame.length,1);
    assert.equal(frame[0].speaker,'narration');
  }
  const spoken = storyLines(main,['dock','beacon','rescue','boat','net']);
  assert.equal(lines.length - spoken.length,5);
  for (const id of ['fare','lifeline','origin','together','supper','restoration']) {
    assert.ok(storyLines([id]).length >= 4);
  }
  for (const line of [...lines,...storyLines(['restoration'])]) {
    assert.notEqual(t(line.key),line.key);
    const folder = /^(mirror_|cg2[0-4])/.test(line.img) ? 'runtime/pic/chapters' : line.img.startsWith('keyart_') ? 'runtime/pic/bg' : 'runtime/pic/cg';
    assert.ok(existsSync(new URL('../../assets/'+folder+'/'+line.img+'.webp',import.meta.url)),line.img);
  }
});

test('海瀾、石破、月璃在燭龍戰、授力、帝江真身第一回合及回程都有台詞', async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  await loadExtraChapter(json);
  for (const id of ['duel5','cg22','duel6','cg24']) {
    const lines = storyLines([id]);
    for (const role of ['hailan','shipo','yueli']) {
      const line = lines.find(l=>l.speaker === role);
      assert.ok(line, id+' '+role);
      assert.notEqual(t(line.key),line.key);
      assert.notEqual(t('story.name.'+role),'story.name.'+role);
    }
  }
  const power = storyLines(['cg22']);
  const anchor = power.findIndex(l=>l.img==='mirror_anchor');
  assert.ok(anchor > 0 && anchor < power.findIndex(l=>l.img==='mirror_grasp'));
  assert.ok(power.findIndex(l=>l.img==='mirror_grasp') < power.findIndex(l=>l.img==='mirror_awaken'));
  assert.ok(storyLines(['cg21']).some(l=>l.speaker==='yueli' && t(l.key).includes('不跟你換')));
});

test('十關出發理由、迷宮遭遇、六人歸一與鏡淵呼應都有演出', async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  await loadExtraChapter(json);
  const script = ids => storyLines(ids).map(l => t(l.key)).join('\n');
  const objectives = {
    '1-1':['備用電源','疏散列車'], '1-2':['蒸汽','洩壓閥','打撈船'],
    '2-1':['名冊','燈塔','海底神殿'], '2-2':['海底神殿','相柳','氣象塔'],
    '3-1':['氣象塔','讙','轉轍器','避難所'], '3-2':['雷鼓','駮','回收艇'],
    '4-1':['通訊器','拘束環','裂岩','地心熔爐'], '4-2':['泵站','冷卻池','巴蛇','崑崙'],
    '5-1':['研究室','瞳鏡','孟槐','共鳴台'], '5-2':['外環','共鳴台','雷橋','六聲'],
  };
  const seen = new Set();
  for (const [stage, words] of Object.entries(objectives)) {
    const {scenes,ending} = chapter(stage,true);
    const ids = [...scenes,...(stage==='2-1'?['beacon','lifeline']:[]),...ending];
    for (const word of words) assert.ok(script(ids).includes(word),stage+' '+word);
    for (const line of storyLines(ids)) seen.add(line.img);
  }
  const {MIRROR_BEATS} = await import('../../js/ui/story.js');
  const rooms = readJson('levels/6-1.dungeon.json').rooms;
  for (const [room, ids] of Object.entries(MIRROR_BEATS)) {
    assert.ok(rooms.find(r=>r.id===room)?.fight);
    for (const l of storyLines(ids)) {
      seen.add(l.img);
      assert.notEqual(t(l.key),l.key);
      const folder = /^(mirror_|cg2[0-4]$)/.test(l.img) ? 'runtime/pic/chapters' : l.img.startsWith('keyart_') ? 'runtime/pic/bg' : 'runtime/pic/cg';
      assert.ok(existsSync(new URL('../../assets/'+folder+'/'+l.img+'.webp',import.meta.url)));
    }
  }
  for (const [ids,frame] of [[['cg17','together'],'cg17'],[['cg22'],'mirror_unity']]) {
    const frames = frame === 'cg17'
      ? ['cg17','cg17_current','cg17_remember','cg17_share']
      : ['mirror_unity','mirror_sparks','mirror_tether','mirror_bond'];
    const shot = storyLines(ids).filter(l=>frames.includes(l.img));
    for (const img of frames) assert.ok(shot.some(l=>l.img===img),img);
    seen.add(frame);
    for (const hero of ['weiyan','baizhi','shenting','yueli','hailan','shipo']) {
      assert.ok(shot.some(l=>l.speaker===hero), frame+' '+hero);
    }
    assert.ok(!shot.some(l=>t(l.key).includes('三個人')));
  }
  for (const l of storyLines(['cg20','cg24'])) seen.add(l.img);
  for (const {name} of readJson('assets/records/story-inserts-h9.json')) assert.ok(seen.has(name),name);
});

test('前十關簡報播放作戰前夜，隱藏章保留青銅之鐘至進入迷宮', async () => {
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  await loadExtraChapter(json);
  const { operationScore } = await import('../../js/ui/story.js');
  const { musicFor, MIRROR_TRACKS } = await import('../../js/core/audio.js');
  const paintings = new Set();
  for (const stageId of readJson('data/combat/progression.json').stageOrder) {
    const ids = stageId === '6-1' ? ['cg20'] : chapter(stageId,true).scenes;
    const shots = storyLines(ids).map(l => l.img).filter((img,i,a) => img !== a[i-1]);
    const meetings = shots.filter(img => img.endsWith('_brief'));
    assert.equal(meetings.length,1,stageId);
    paintings.add(meetings[0]);
    const maze = stageId === '6-1' ? MIRROR_TRACKS.maze : 'bgm_z'+stageId[0]+'-explore';
    assert.equal(musicFor({phase:'combat',stageId,briefing:true}),maze);
    for (const replay of [false,true]) {
      const changes = [];
      const score = operationScore({audio:{music:id=>changes.push(id)}},stageId,replay);
      const opening = stageId === '1-1' ? ['bgm_s-sacrifice'] : stageId === '6-1' ? [MIRROR_TRACKS.bell] : [];
      assert.deepEqual(changes,opening);
      for (const img of shots) {
        if (img === meetings[0]) assert.deepEqual(changes,opening);
        score(img);
        if (img === meetings[0] && stageId !== '6-1') assert.deepEqual(changes,[...opening,'bgm_briefing']);
      }
      assert.deepEqual(changes,stageId === '6-1' ? opening : [...opening,'bgm_briefing',...(replay ? [maze] : [])],stageId);
    }
  }
  assert.equal(paintings.size,11);
  assert.ok(paintings.has('cg02_brief'));
  const prose = (...ids) => storyLines(ids).map(l=>t(l.key)).join('');
  assert.match(prose(...chapter('1-1',true).scenes),/疏散列車.*山海雨.*最後一條路.*封鎖.*第一次出勤/);
  assert.match(prose(...chapter('1-2',true).scenes),/畢方.*巨靈化.*衛焰.*開門了/);
  assert.match(prose('fare','empty','cg21','cg24'),/燭龍.*掌心.*半路放了一面鏡子.*小滿/);
});

test('過場語音與震動對應現有台詞，五位同伴各有行動，雷鼓與失控不混用',async()=>{
  const json = async path => readJson(path);
  await loadStory(json);
  await loadCityScript(json);
  await loadExtraChapter(json);
  const {storySfx,storyCues} = readJson('data/audio-catalog.json');
  assert.deepEqual(storySfx.map(x=>x.id).sort(), ['story_breath_f','story_breath_m','story_growl','story_roar']);
  for (const [key,cue] of Object.entries(storyCues)) {
    assert.notEqual(t(key),key);
    if (cue.sound) assert.ok(storySfx.some(s=>s.id===cue.sound),key);
  }
  for (const s of storySfx) {
    assert.ok(Object.values(storyCues).some(cue=>cue.sound===s.id),s.id);
    assert.ok(existsSync(new URL('../../'+s.runtime,import.meta.url)),s.runtime);
  }
  for (const [id,img] of Object.entries({badge:'cg03_fox',thunderHall:'cg10_drums',evacuation:'cg13_shell',pumps:'cg14_fish',seat:'cg16_sun'})) {
    assert.ok(storyLines([id]).some(l=>l.img===img && l.speaker==='narration'),id);
  }
  const scenes = storyLines(['plan32','thunderHall','sleeve']);
  const {operationScore} = await import('../../js/ui/story.js');
  const changes = [];
  const score = operationScore({audio:{music:id=>changes.push(id)}},'3-2',true);
  for (const line of scenes) {
    score(line.img);
    if (line.img==='cg10_cup') assert.deepEqual(changes,['bgm_briefing']);
  }
  assert.deepEqual(changes,['bgm_briefing','bgm_z3-explore']);
  const shots = scenes.map(l=>l.img);
  const ordered = ['cg10_drums','cg10_lift','cg10_band','cg10_spark','cg10_change','cg10_sleeve_kui','cg10_wings'];
  assert.deepEqual([...new Set(shots.filter(s=>ordered.includes(s)))], ordered);
});

test('鏡淵覺醒由睜眼接畢方顯形，只在顯形一刻使用最強震動', () => {
  const lines = readJson('data/story/review.zh-Hant.json').cgs.find(c=>c.cg===23).lines;
  const {storyCues} = readJson('data/audio-catalog.json');
  const index = lines.findIndex(l=>l.key==='story.cg23.l2');
  assert.deepEqual(lines.slice(index,index+3).map(l=>l.img), ['mirror_ignition','mirror_sunburst','mirror_sunburst']);
  assert.equal(storyCues[lines[index].key].sound,'story_breath_m');
  assert.deepEqual(Object.keys(storyCues).filter(k=>storyCues[k].impact==='awakening'),[lines[index+1].key]);
  for (const {img} of lines.slice(index,index+2)) assert.ok(existsSync(new URL('../../assets/runtime/pic/chapters/'+img+'.webp',import.meta.url)));
});

test('諸神降臨到破鏡延續天光，單獨預覽時才起播，決戰切至戰神頌', async () => {
  const { showAwakening } = await import('../../js/ui/mirror.js');
  const { MIRROR_TRACKS: tracks } = await import('../../js/core/audio.js');
  const played = [];
  const game = { audio:{music:id=>played.push(id)} };
  assert.equal(tracks.inverse, 'bgm_b6-dijiang');
  assert.equal(tracks.rescue, 'bgm_sky');
  const scenes = readJson('data/story/review.zh-Hant.json').cgs;
  for (const preview of [false, true]) {
    played.length = 0;
    game.menuTrack = preview ? 'bgm_map' : tracks.rescue;
    await showAwakening(game, (ids, show) => {
      assert.deepEqual(ids, preview ? ['cg23'] : ['cg22','cg23']);
      for (const id of ids) {
        for (const {img} of scenes.find(c=>'cg'+c.cg===id).lines) {
          show?.(img);
          assert.equal(game.menuTrack, tracks.rescue);
        }
      }
    }, preview);
    assert.deepEqual(played, preview ? [tracks.rescue] : []);
  }
  const music = readJson('data/audio-catalog.json').music;
  const film = music.find(x=>x.id===tracks.transformed);
  const battle = music.find(x=>x.id===tracks.finale);
  const boss = readJson('data/combat/kaiju.json').kaiju[5];
  assert.equal(film.id, 'bgm_bifang_dawn');
  assert.equal(battle.id, boss.bgm);
  assert.notEqual(film.runtime, battle.runtime);
  assert.match(battle.use, /戰神頌/);
  assert.equal(battle.durSec/2, boss.finale.halfSec);
});

test('末班車求救不沿用世界地圖曲，回到孩子身上時音樂不中斷', async () => {
  const { operationScore } = await import('../../js/ui/story.js');
  const played = [];
  const game = { menuTrack:'bgm_map', audio:{ music:id => played.push(id) } };
  const score = operationScore(game, '1-1', true);
  for (const image of ['cg01_sos', 'cg01', 'cg01_rain', 'cg01_sos']) {
    score(image);
    assert.equal(game.menuTrack, 'bgm_s-sacrifice');
  }
  score('cg02_brief');
  score('cg02_cut');
  score('keyart_1-1');
  assert.deepEqual(played, ['bgm_s-sacrifice', 'bgm_briefing', 'bgm_z1-explore']);
});

test('劇情連播由地圖切入時，讀圖前即有各章配樂，正式關卡保留原曲',async()=>{
  const { openingTrack } = await import('../../js/ui/story.js');
  const { musicFor, MIRROR_TRACKS } = await import('../../js/core/audio.js');
  for(const id of readJson('data/combat/progression.json').stageOrder){
    const music=openingTrack(id);
    assert.equal(music,id==='1-1'?'bgm_s-sacrifice':id==='6-1'?MIRROR_TRACKS.bell:'bgm_briefing');
    assert.equal(musicFor({phase:'combat',stageId:id}),id==='6-1'?MIRROR_TRACKS.maze:'bgm_z'+id[0]+'-explore');
  }
});
