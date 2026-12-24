import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../../', import.meta.url);
const scripts = JSON.parse(fs.readFileSync(new URL('data/story/cg-scripts.json', root), 'utf8'));
const text = JSON.parse(fs.readFileSync(new URL('i18n/story.zh-Hant.json', root), 'utf8'));
const MAX = 28;
const PLAYABLE = ['weiyan', 'shenting', 'baizhi', 'hailan', 'yueli'];
const EXPR = ['neutral', 'smile', 'angry', 'sad'];
const SPEAKERS = new Set([...PLAYABLE, 'shipo', 'yanlie', 'baichong', 'zhuyan', 'sijing', 'narration']);
const SPOILERS = ['藏鏡', '叛神', '逆熵', '帝江', '渾沌', '混沌', '重置', '輪迴', '世界碎片', '鏡淵'];

test('24 CG 齊全且 id 唯一', () => {
  assert.equal(scripts.cgs.length, 24);
  assert.equal(new Set(scripts.cgs.map(c => c.id)).size, 24);
  scripts.cgs.forEach((c, i) => { assert.equal(c.cg, i + 1); assert.match(c.id, new RegExp(`^cg${String(i + 1).padStart(2, '0')}_`)); assert.ok(c.timing && c.stage); });
  assert.deepEqual(scripts.cgs.filter(c => c.hidden).map(c => c.cg), [20, 21, 22, 23, 24]);
});
test('每筆 2~4 句，key 有文字，字數合規，說話者與立繪合法', () => {
  for (const c of scripts.cgs) {
    assert.ok(c.lines.length >= 2 && c.lines.length <= 4, c.id);
    for (const l of c.lines) {
      assert.ok(SPEAKERS.has(l.speaker), `${l.key} speaker`);
      assert.ok(typeof text[l.key] === 'string' && text[l.key].length > 0, `${l.key} 缺文字`);
      assert.ok([...text[l.key]].length <= MAX, `${l.key} 超過 ${MAX} 字`);
      if (l.key === 'story.cg10.l3') {
        // 沈霆以夔的形態說話，這一格有獨立立繪。
        assert.equal(l.speaker, 'shenting');
        assert.equal(l.portrait, 'portrait_kui');
        assert.ok(fs.existsSync(new URL('assets/runtime/pic/portraits/portrait_kui.webp', root)));
      } else if (l.portrait) {
        const m = l.portrait.match(/^portrait_(\w+)_(\w+)$/);
        assert.ok(m && m[1] === l.speaker && PLAYABLE.includes(m[1]) && EXPR.includes(m[2]), `${l.key} portrait`);
      }
      if (PLAYABLE.includes(l.speaker)) assert.ok(l.portrait, `${l.key} 應有立繪`);
    }
  }
});
test('story.zh-Hant.json 都是 story.* 且字串，沒有多餘孤兒 key', () => {
  const used = new Set(scripts.cgs.flatMap(c => c.lines.map(l => l.key)));
  for (const k of Object.keys(text)) {
    assert.ok(k.startsWith('story.'));
    if (!k.startsWith('story.name.')) assert.ok(used.has(k), `${k} 未被使用`);
  }
});
test('CG21 以前不揭露司鏡身分／隱藏章設定', () => {
  for (const c of scripts.cgs.filter(c => c.cg < 21))
    for (const l of c.lines)
      for (const w of SPOILERS) assert.ok(!text[l.key].includes(w), `${l.key} 含劇透字詞 ${w}`);
  for (const c of scripts.cgs.filter(c => c.cg < 21 && c.cg !== 2))
    for (const l of c.lines) assert.notEqual(l.speaker, 'sijing', c.id);
});
test('劇情時點（STORY_FLOW／STORY_BEATS）都對得到腳本、timing 與執行用 CG', async () => {
  const { STORY_FLOW, STORY_BEATS } = await import(new URL('js/ui/story.js', root));
  const byNo = (id) => scripts.cgs.find(c => c.id.startsWith(`${id}_`));
  const ids = [...Object.values(STORY_FLOW).flat()];
  for (const [stage, beats] of Object.entries(STORY_BEATS)) for (const [timing, list] of Object.entries(beats)) for (const id of list) {
    const c = byNo(id); assert.ok(c, `${id} 沒有腳本`);
    assert.equal(c.stage, stage, `${id} stage`); assert.equal(c.timing, timing, `${id} timing`); ids.push(id);
  }
  for (const id of ids) assert.ok(fs.existsSync(new URL(`assets/runtime/pic/cg/${id}.webp`, root)), `${id}.webp 不存在`);
  assert.deepEqual(STORY_BEATS['1-2'], { boss_intro: ['cg03'], boss_mid: ['cg04', 'cg05'], boss_awaken: ['cg06'] });
});

test('Pages 只帶公開過場和逐句所需字串，完整來源保留在製作端', () => {
  const release = JSON.parse(fs.readFileSync(new URL('data/story/public.zh-Hant.json', root), 'utf8'));
  assert.deepEqual(release.cgs.map(c => c.cg), Array.from({length: 19}, (_, i) => i + 1));
  assert.ok(release.cgs.every(c => !c.hidden && !c.spoiler));
  const lines = release.cgs.flatMap(c => c.lines);
  assert.equal(lines.length, 57);
  assert.ok(lines.every(l => release.text[l.key] === text[l.key]));
  assert.ok(Object.keys(release.text).every(k => !/^story\.cg(?:20|21|22|23|24)\./.test(k)));
  const config = fs.readFileSync(new URL('../_config.yml', root), 'utf8');
  for (const filename of ['03_endless_war/data/story/cg-scripts.json', '03_endless_war/i18n/story.zh-Hant.json']) {
    assert.ok(config.split('\n').includes('  - ' + filename));
  }
});

test('評測插敘逐句配圖，敲管不用學院圖，異獸依登場時機揭露', () => {
  const inserts = JSON.parse(fs.readFileSync(new URL('data/story/city-review.zh-Hant.json', root), 'utf8'));
  const art = Object.fromEntries(Object.entries(inserts).map(([id, [scene, lines]]) =>
    [id, lines.map(([, , , override]) => override || scene)]));
  for (const image of new Set(Object.values(art).flat())) {
    const folder = image.startsWith('keyart_') ? 'bg' : 'cg';
    assert.ok(fs.existsSync(new URL('assets/runtime/pic/' + folder + '/' + image + '.webp', root)), image);
  }
  assert.equal(art.pipe[1], 'cg03_listen');
  assert.equal(art.reply[2], 'cg03_reply');
  assert.ok(!Object.values(art).flat().includes('cg02'));
  assert.equal(art.net.includes('keyart_2-2'), false);
  assert.deepEqual(art.tideRise, ['keyart_2-2']);
  assert.deepEqual(art.sleeve.slice(5,8), ['cg10_spark','cg10_change','cg10_sleeve_kui']);
  assert.deepEqual(art.ledger.slice(4,10), [
    'cg14_tags','cg14_rage','cg14_swallow','cg14_change','cg14_roar','keyart_4-2',
  ]);
  assert.deepEqual(art.signal.slice(0,3), ['cg12_vigil','cg12_search','cg13_call']);
  for (const id of ['empty','signal','witness','evacuation']) assert.ok(!art[id].includes('cg12'));
  assert.deepEqual(art.lastTrain.slice(-2), ['cg09_broken','cg09_lantern']);
  assert.equal(art.duel1[2], 'cg03_hat');
  assert.equal(art.lantern[5], 'cg18_touch');
  assert.deepEqual(art.supper.slice(-4), ['cg19_supper','cg19_stranger','cg19_glasses','cg19_glasses']);
});

test('院長在揭曉前維持人形，面具破裂後才改用後段立繪', async () => {
  const { loadStory, loadExtraChapter, storyLines, portraitSource } = await import(new URL('js/ui/story.js', root));
  const read = async path => JSON.parse(fs.readFileSync(new URL(path, root), 'utf8'));
  await loadStory(read);
  const dean = storyLines(['cg02'])[0];
  assert.equal(dean.speaker, 'sijing');
  assert.equal(dean.portrait, undefined);
  await loadExtraChapter(read);
  const reveal = storyLines(['cg21']).filter(l => l.speaker === 'sijing');
  assert.equal(reveal[0].portrait, undefined);
  assert.ok(reveal.every(l => portraitSource(l) === 'portrait_sijing_mask'));
  assert.equal(storyLines(['cg21']).at(-1).img, 'mirror_crack');
  assert.equal(storyLines(['cg22']).at(-1).img, 'mirror_awaken');
  const final = storyLines(['cg22','cg23']).filter(l => l.speaker === 'sijing');
  assert.deepEqual(final.map(l => l.portrait), ['portrait_sijing_true','portrait_sijing_true']);
  for (const form of ['dean','mirror','true']) {
    assert.ok(fs.existsSync(new URL('assets/runtime/pic/portraits/portrait_sijing_' + form + '.webp', root)));
  }
});

test('港區影片播過才省略對應旁白，保留海瀾的回憶與無影片的敘事', async () => {
  const {loadCityScript, storyLines} = await import(new URL('js/ui/story.js', root));
  await loadCityScript(async path => JSON.parse(fs.readFileSync(new URL(path, root))));
  for (const [id, film] of [['net','net'],['duel2','boat']]) {
    const original = storyLines([id]);
    const shown = storyLines([id],[film]);
    assert.equal(original.length,shown.length + 1);
    assert.deepEqual(shown,original.filter(line => line.speaker !== 'narration'));
    assert.deepEqual(storyLines([id],['dock']),original);
  }
});

test('全章、回合插敘與真結局逐句對應發言者，旁白留原畫', async () => {
  const {loadStory, loadCityScript, loadExtraChapter, storyLines, portraitSource} = await import('../../js/ui/story.js');
  const read = async path => JSON.parse(fs.readFileSync(new URL(path,root)));
  await loadStory(read);
  await loadCityScript(read);
  await loadExtraChapter(read);
  const stages = Object.keys(await read('data/story/city-review.zh-Hant.json'));
  const extra = await read('data/story/review.zh-Hant.json');
  const ids = [...stages,...Object.keys(extra).filter(k=>Array.isArray(extra[k])&&k!=='cgs'),
    ...scripts.cgs.map(c=>'cg'+String(c.cg).padStart(2,'0'))];
  for (const line of storyLines(ids)) {
    const file = portraitSource(line);
    if (line.speaker==='narration') assert.equal(file,null);
    else {
      assert.ok(file && fs.existsSync(new URL('assets/runtime/pic/portraits/'+file+'.webp',root)),line.key);
      if (line.speaker === 'sijing' && line.img === 'cg21') assert.equal(file,'portrait_sijing_mask');
    }
  }
});

test('神殿先共鳴再播相柳，戰後通訊與護核各有劇照', async () => {
  const {loadCityScript, storyLines, SEA_BEATS} = await import('../../js/ui/story.js');
  const {chapter} = await import('../../js/ui/review.js');
  await loadCityScript(async path=>JSON.parse(fs.readFileSync(new URL(path,root))));
  const {scenes,ending} = chapter('2-2',true);
  assert.deepEqual(scenes.slice(-2), [...SEA_BEATS.boss_intro,...SEA_BEATS.boss_awaken]);
  const before = storyLines(scenes,['net']);
  assert.equal(before.at(-1).img,'cg08_wings');
  assert.equal(before.at(-1).speaker,'narration');
  const after = storyLines(ending);
  assert.ok(after.some(l=>l.img==='cg08_order' && l.speaker==='yanlie'));
  assert.ok(after.some(l=>l.img==='cg08_core' && l.speaker==='yueli'));
});

test('影廊的沈霆仍是獸核，白崇按下核心後才進入燭龍合一劇照', () => {
  const city = JSON.parse(fs.readFileSync(new URL('data/story/city-review.zh-Hant.json', root)));
  const {storyCues} = JSON.parse(fs.readFileSync(new URL('data/audio-catalog.json', root)));
  const chase = city.shadowway[1].find(line=>line[0]==='narration' && line[3]==='cg15_dark');
  assert.match(chase[1], /月璃懷裡的紫晶/);
  const lines = city.origin[1];
  const fusion = lines.findIndex(line=>line[3]==='cg15_fusion');
  assert.equal(new Set(lines.slice(-7).map(line=>line[3])).size, 7);
  assert.match(lines[fusion-1][1], /按上核心/);
  assert.equal(lines[fusion][0],'narration');
  assert.equal(storyCues['story.city.origin.'+fusion].sound,'story_roar');
  assert.equal(lines[fusion+1][0],'yueli');
  assert.ok(lines.slice(fusion).every(line=>line[3] && line[3]!=='cg15'));
});

test('鏡淵五區與鐘樓各有對應畫面，倒流全景只在開場連用兩句', async () => {
  const {loadStory, loadExtraChapter, storyLines, MIRROR_BEATS} = await import('../../js/ui/story.js');
  const {KEYART} = await import('../../js/ui/stage-keyart.js');
  const read = async path => JSON.parse(fs.readFileSync(new URL(path, root), 'utf8'));
  await loadStory(read);
  await loadExtraChapter(read);
  const lines = storyLines(['cg20', ...Object.values(MIRROR_BEATS).flat(), 'cg21', 'cg22', 'cg23', 'cg24']);
  assert.deepEqual(lines.filter(l => l.img === 'cg20').map(l=>l.key), ['story.cg20.l2','story.cg20.l3']);
  for (const [part,shot] of Object.entries({
    'cg20.ext1':'platform', 'road.echo2':'harbor', 'road.pit':'forge',
    'road.lens3':'cards', 'cg21.ext4':'prism', 'cg21.ext10':'storm',
  })) {
    assert.equal(lines.find(l=>l.key==='story.'+part)?.img, 'mirror_'+shot);
  }
  for (const stage of ['5-2','6-1']) {
    assert.equal(KEYART[stage], 'bg/keyart_'+stage+'_brief.webp');
    assert.ok(fs.existsSync(new URL('assets/runtime/pic/'+KEYART[stage],root)));
  }
  for (let i=1;i<=19;i++) assert.ok(fs.existsSync(new URL('assets/runtime/pic/cg/hd/cg'+String(i).padStart(2,'0')+'.webp',root)));
});
