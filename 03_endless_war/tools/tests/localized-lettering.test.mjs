import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
import { moveTitle } from '../../js/kaiju/move-art.js';
import { ultimateTitle, titleURL } from '../../js/ui/ultimate.js';
import { letterArt } from '../../js/ui/impact-letter.js';

const original = readJson('i18n/zh-Hant.json');
const moves = Object.keys(original).filter(key => key.startsWith('duel.move.'));
const heroes = readJson('data/combat/heroes.json').heroes;
const bonds = readJson('data/combat/resonance.json').bonds.list;
const cuts = [...heroes.map(h => [h.id,h.ult.nameKey]), ...bonds.map(b => [b.id,b.nameKey]), ['divine','quick.divineName']];

for (const lang of ['en','ja']) {
  const dict = readJson('i18n/'+lang+'.json');
  test(lang+' 巨靈二十招和十二組共鳴、支援、合力與神炎字稿各自對應正確譯名', () => {
    const titles = new Set();
    function check(file,key) {
      const url = new URL('../../'+titleURL(file),import.meta.url);
      assert.ok(url.searchParams.has('v'));
      assert.ok(url.hash.endsWith('-'+lang));
      const svg = readFileSync(url,'utf8');
      const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
      const names = new Set(ids);
      assert.equal(names.size,ids.length,'duplicate SVG id in '+file);
      for (const [,ref] of svg.matchAll(/(?:href="|url\()#([\w-]+)/g)) assert.ok(names.has(ref),ref+' in '+file);
      const card = svg.split('<g class="card" id="'+url.hash.slice(1)+'"')[1]?.split('<g class="card"')[0];
      assert.ok(card, file);
      assert.ok(dict[key]);
      assert.equal(card.match(/<title>([^<]+)<\/title>/)?.[1],dict[key]);
      assert.doesNotMatch(svg, /undefined|NaN|<text\b|<image\b/);
      titles.add(file);
    }
    for (const key of moves) {
      const [,,actor,power] = key.split('.');
      check(moveTitle(actor,power,lang),key);
      assert.ok(moveTitle(actor,'wait',lang).endsWith('_wait_'+lang+'.webp'));
    }
    assert.equal(moves.length,20);
    assert.equal(cuts.length,12);
    for (const [id,key] of cuts) check(ultimateTitle(id,lang),key);
    assert.equal(moveTitle('bifang','big',lang),ultimateTitle('weiyan',lang));
    assert.equal(titles.size,31);
  });

  test(lang+' 九款擬聲字使用相符向量筆畫並保留角色色', () => {
    const paths = new Set();
    for (const {id,key} of readJson('data/combat/presentation.json').onomatopoeiaSet) {
      const svg = letterArt(id,'shenting',dict[key]);
      assert.match(svg,/#b326ff/);
      assert.doesNotMatch(svg, /undefined|NaN|<text/);
      const stroke = svg.match(/<path id="[^"]+" d="([^"]+)"/)[1];
      assert.ok(!letterArt(id,'shenting').includes(stroke));
      paths.add(stroke);
    }
    assert.equal(paths.size,9);
    assert.equal(letterArt('ono_hong','shenting','<unsupported>'),'');
  });
}
