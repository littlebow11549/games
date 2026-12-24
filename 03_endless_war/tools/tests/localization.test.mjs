import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './helpers.mjs';
import { loadAll, localizeRecords, localizeLevel } from '../../js/core/data.js';
import { loadLang, t, hasKey } from '../../js/core/i18n.js';
import { objectivePhrases } from '../../js/ui/hud.js';
import { loadStory, loadCityScript, loadExtraChapter, storyLines } from '../../js/ui/story.js';

const ui = readJson('i18n/zh-Hant.json');
const city = readJson('data/story/city-review.zh-Hant.json');
const base = readJson('data/story/public.zh-Hant.json');
const extra = readJson('data/story/review.zh-Hant.json');
const lines = { ...base.text };
for (const [id, [, dialog]] of Object.entries(city)) {
  dialog.forEach(([, text], i) => { lines['story.city.' + id + '.' + i] = text; });
}
const ids = [...Object.keys(city), ...Object.keys(extra).filter(k => Array.isArray(extra[k]) && k !== 'cgs'),
  ...[...base.cgs, ...extra.cgs].map(c => c.id.split('_')[0])];
const tokens = s => (s.match(/\{\w+\}/g) ?? []).sort();
const cues = lang => fs.readFileSync(path.join(ROOT, 'assets/runtime/video/mirror/restoration.' + lang + '.vtt'), 'utf8')
  .split(/\r?\n/).filter(s => s.includes('-->'));

for (const lang of ['en','ja']) {
  test(lang + ': UI, scene text and film cues match the current script', () => {
    for (const [source, file] of [[ui, lang], [lines, 'lines.' + lang], [extra.text, 'review.' + lang]]) {
      const translated = readJson('i18n/' + file + '.json');
      assert.deepEqual(Object.keys(translated).sort(), Object.keys(source).sort());
      for (const [key, value] of Object.entries(translated)) {
        assert.ok(value.trim() || !source[key], key);
        assert.deepEqual(tokens(value), tokens(source[key]), key);
        if (lang === 'en' && !key.startsWith('lang.')) assert.doesNotMatch(value, /\p{Script=Han}/u, key);
      }
    }
    assert.ok(cues(lang).length);
    assert.deepEqual(cues(lang), cues('zh-Hant'));
  });

  test(lang + ': localize HUD records and rooms, keeping IDs unchanged', async () => {
    const { combat, levels } = await loadAll(readJson);
    const fields = readJson('i18n/fields.' + lang + '.json');
    const copy = structuredClone(combat);
    localizeRecords(combat, fields);
    function check(data, original, blessing = false) {
      for (const [key, value] of Object.entries(data)) {
        if (value && typeof value === 'object') check(value, original[key], blessing || key === 'blessings');
        else if (['nameZh','titleZh','lineZh','abilityZh','beastZh','wipeRuleZh'].includes(key) || (blessing && key === 'descZh')) {
          assert.ok(value && fields[original[key]] === value, original[key]);
          assert.deepEqual(tokens(value), tokens(original[key]));
          if (lang === 'en') assert.doesNotMatch(value, /\p{Script=Han}/u);
        } else if (key === 'id' || key === 'slug') assert.equal(value, original[key]);
      }
    }
    check(combat, copy);
    levels['6-1'] = readJson('levels/6-1.dungeon.json');
    for (const level of Object.values(levels)) {
      const { rooms, title } = structuredClone(level);
      localizeLevel(level, fields);
      assert.equal(level.title, fields[title]);
      level.rooms.forEach((r, i) => {
        assert.equal(r.id, rooms[i].id);
        assert.equal(r.name, fields[rooms[i].name]);
        assert.equal(r.label, r.name);
      });
    }
  });
}

test('story language changes keep the same shots and speakers, and defer the hidden chapter', async () => {
  let reference;
  for (const lang of ['zh-Hant','en','ja','zh-Hant']) {
    const requests = [];
    const get = async file => { requests.push(file); return readJson(file); };
    await loadLang(get, lang);
    await loadStory(get, lang);
    assert.ok(await loadCityScript(get));
    assert.ok(!requests.some(f => f.startsWith('i18n/review.') || f.startsWith('data/story/review.')));
    assert.equal(hasKey('mirror.form1'), false);
    await loadExtraChapter(get);
    const all = storyLines(ids);
    if (!reference) reference = all;
    assert.deepEqual(all, reference);
    const expected = lang === 'zh-Hant' ? { ...lines, ...extra.text } :
      { ...readJson('i18n/lines.' + lang + '.json'), ...readJson('i18n/review.' + lang + '.json') };
    for (const line of all) {
      assert.ok(hasKey(line.key), line.key);
      assert.equal(t(line.key), expected[line.key]);
      if (line.speaker !== 'narration') assert.ok(hasKey('story.name.' + line.speaker), line.speaker);
    }
  }
});

test('mobile goals break by intent without altering the original stage text', () => {
  const zh = readJson('i18n/zh-Hant.json'), en = readJson('i18n/en.json'), ja = readJson('i18n/ja.json');
  assert.deepEqual(objectivePhrases(zh['obj.11.tower'], 'zh-Hant'), ['前往交通管制塔，', '恢復車站電源']);
  assert.deepEqual(objectivePhrases(en['obj.11.tower'], 'en'), ['Restore power', ' at Control Tower']);
  assert.deepEqual(objectivePhrases(ja['obj.11.tower'], 'ja'), ['交通管制塔で', '駅の電源を復旧せよ']);
  for (const [lang, ui] of [['zh-Hant', zh], ['en', en], ['ja', ja]]) {
    const mirror = lang === 'zh-Hant' ? extra.text : readJson('i18n/review.' + lang + '.json');
    for (const [key, text] of Object.entries({...ui, ...mirror})) {
      if (!/^(obj|sea)\./.test(key)) continue;
      const parts = objectivePhrases(text, lang);
      assert.equal(parts.join(''), text, key);
      if (lang === 'zh-Hant' && text.includes('，')) assert.ok(parts[0].endsWith('，'), key);
      if (lang === 'ja' && parts.length > 1) assert.ok(parts[1].length > 1, key);
      for (const name of ['Control Tower','Tank Room','Cooling Tower','Reactor Court','Station Hall','Tidal Hall','Drainage Well','Nine Heads Well','Mirror City','Bronze Bell Tower']) {
        if (text.includes(name)) assert.ok(parts.some(p => p.includes(name)), name);
      }
    }
  }
});

test('localized blessing effects do not repeat the displayed skill name', async () => {
  for (const lang of ['zh-Hant', 'en', 'ja']) {
    const { combat } = await loadAll(readJson);
    if (lang !== 'zh-Hant') localizeRecords(combat, readJson('i18n/fields.' + lang + '.json'));
    const skills = combat.heroes.heroes.flatMap(h => [h.attack, h.ult, ...h.skills]);
    const effects = combat.blessings.spirits.flatMap(s => s.blessings.flatMap(b => b.interactions ?? []));
    assert.ok(effects.length >= 12);
    for (const effect of effects) {
      const {nameZh} = skills.find(s => s.id === effect.skill);
      assert.ok(effect.descZh.trim() && !effect.descZh.includes(nameZh), lang + ' ' + effect.skill);
    }
  }
});
