import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import en from '../js/lang_en.js';
import ja from '../js/lang_ja.js';
import {FIRST_TRANSFORM, STAGES, MAP_NAMES} from '../js/story.js';

const page = readFileSync(new URL('../play.html', import.meta.url), 'utf8');
const placeholders = text => [...text.matchAll(/\{\d+\}/g)].map(m => m[0]).sort();

test('English and Japanese dictionaries cover the same keys and all substitutions', () => {
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());
  for (const dict of [en,ja]) {
    for (const [key,translation] of Object.entries(dict)) {
      assert.ok(translation.trim(), key);
      assert.deepEqual(placeholders(translation), placeholders(key), key);
    }
  }
});

test('static HUD labels, map names, rewards and every story exchange have both translations', () => {
  const keys = new Set([...page.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)].map(m => m[1]));
  for (const name of Object.values(MAP_NAMES)) keys.add(name);
  const lines = [...FIRST_TRANSFORM];
  for (const stage of STAGES) {
    keys.add(stage.name).add(stage.sub);
    for (const name of stage.grantName?.split('、') ?? []) keys.add(name);
    for (const script of [stage.intro,stage.mid?.dialog,stage.bossIntro,stage.outro]) {
      if (script) lines.push(...script);
    }
  }
  for (const [speaker,text] of lines) {
    if (speaker) keys.add(speaker);
    keys.add(text);
  }
  for (const [code,dict] of Object.entries({en,ja})) {
    assert.deepEqual([...keys].filter(key => !dict[key]), [], code);
  }
});

// Re-import the entry point as if a new tab had loaded, keeping preferences isolated.
let instance = 0;
async function load(search, stored = {}) {
  globalThis.location = new URL('https://example.test/games/02_brave_guy/play.html' + search);
  const storage = {
    getItem(key) { return stored[key] ?? null; },
    setItem(key, value) { stored[key] = value; },
  };
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:storage});
  globalThis.history = {replaceState(_state, _title, url) { globalThis.location = url; }};
  globalThis.document = {documentElement:{}, getElementById:()=>null, querySelectorAll:()=>[]};
  return import('../js/i18n.js?test=' + ++instance);
}

test('aliases, unknown language codes and unavailable storage resolve to a supported locale', async () => {
  for (const [code,expected] of [['zh','zh-Hant'], ['zh-TW','zh-Hant'], ['en-US','en'], ['ja_JP','ja'], ['constructor','ja']]) {
    const app = await load('?lang=' + code, {'braveguy.lang':'ja'});
    assert.equal(app.lang, expected);
  }
  const app = await load('', null);
  assert.equal(app.lang, 'zh-Hant');
  app.setLang('en');
  assert.equal(document.title, 'Brave Guy');
  assert.equal(app.t('constructor'), 'constructor');
});

test('switching language updates a direct link, without changing other parameters or progress', async () => {
  const saved = {'braveguy.save.v1':'unchanged'};
  const app = await load('?dev=all&lang=en#test', saved);
  app.setLang('ja');
  assert.equal(document.documentElement.lang, 'ja');
  assert.equal(location.search, '?dev=all&lang=ja');
  assert.equal(location.hash, '#test');
  assert.equal((await load(location.search,saved)).lang, 'ja');
  assert.equal((await load('',saved)).lang, 'ja');
  assert.deepEqual(saved, {'braveguy.save.v1':'unchanged','braveguy.lang':'ja'});
});

test('Game Center sets the first language of a hub launch, and a change in the game is handed back to it', async () => {
  const stored = {gamehub_language:'ja', 'braveguy.lang':'zh-Hant'};
  const app = await load('?from=game-center&lang=en', stored);
  assert.equal(app.hubLang,true);
  assert.equal(app.lang,'en');
  assert.equal((await load('?from=game-center',stored)).lang, 'ja');
  assert.equal((await load('',stored)).lang, 'zh-Hant');
  const again = await load('?from=game-center&lang=en', stored);
  again.setLang('zh-Hant');
  assert.equal(again.lang,'zh-Hant');
  assert.equal(stored.gamehub_language,'zh-Hant');
  assert.equal(location.search,'?from=game-center&lang=zh-Hant');
  const direct = await load('', stored);
  direct.setLang('en');
  assert.equal(stored.gamehub_language,'zh-Hant','a direct launch leaves the hub choice alone');
});
