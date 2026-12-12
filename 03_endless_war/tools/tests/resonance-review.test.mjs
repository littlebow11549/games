import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
const asset = file => readFileSync(new URL('../../assets/runtime/ui/ult-gallery/'+file, import.meta.url));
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
