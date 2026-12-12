import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './helpers.mjs';

const source = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

test('主畫面、地圖與出擊共用設定和返回圖示，音樂鍵只有可讀標籤和圖示', () => {
  const html = source('index.html');
  const button = id => html.match(new RegExp('<button id="' + id + '"[^>]*>[\\s\\S]*?</button>'))?.[0] || '';
  for (const id of ['title-settings', 'wm-gear', 'menu-gear', 'wm-back', 'menu-back', 'enable-music']) {
    const markup = button(id);
    assert.match(markup, /class="ew-secondary ew-tool"/, id);
    assert.match(markup, /data-i18n-aria="/, id);
    assert.equal(markup.replace(/<[^>]*>/g, '').trim(), '', id);
    if (id !== 'enable-music') assert.ok(markup.includes(id.endsWith('back') ? '#back-glyph' : '#settings-glyph'), id);
    else assert.match(markup, /<svg /);
  }
  assert.match(button('title-replay'), /class="ew-secondary".*hidden/);
});

test('選單與暫停共用設定不再提供大招圖鑑', () => {
  for (const file of ['index.html', 'js/ui/settings.js', 'css/game.css']) {
    assert.doesNotMatch(source(file), /set-ult-gallery|buildUltimateGallery|set\.ultGallery|大招圖鑑/, file);
  }
  for (const lang of ['zh-Hant', 'ja', 'en']) {
    assert.equal(readJson('i18n/' + lang + '.json')['set.ultGallery'], undefined);
  }
});
