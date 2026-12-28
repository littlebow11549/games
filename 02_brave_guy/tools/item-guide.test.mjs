import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
globalThis.window ??= globalThis;
const { ITEMS } = await import('../js/field-items.js');
const { GUIDE, markOf } = await import('../js/item-guide.js');

test('every item explains itself in three languages without mixing them', () => {
  assert.deepEqual(Object.keys(GUIDE).sort(), Object.keys(ITEMS).sort());
  for (const g of Object.values(GUIDE)) for (const words of [g.verb, g.how, g.used]) {
    assert.equal(words.length, 3); for (const w of words) assert.ok(w);
    assert.ok(!/[A-Za-z]/.test(words[0]), words[0]); assert.ok(!/[\u3000-\u9fff]/.test(words[1]), words[1]);
  }
  for (const g of Object.values(GUIDE)) assert.ok(g.verb[0].length <= 3 && g.verb[1].length <= 6 && g.verb[2].length <= 4);
});
test('the ground mark equals the real hit area', () => {
  assert.deepEqual(markOf('toss', ITEMS.toss), { shape: 'fan', radius: ITEMS.toss.range, spread: ITEMS.toss.spread });
  for (const k of ['bomb', 'decoy']) assert.deepEqual(markOf(k, ITEMS[k]), { shape: 'circle', radius: ITEMS[k].radius, ahead: ITEMS[k].ahead });
  assert.equal(markOf('slip', ITEMS.slip).radius, ITEMS.slip.radius * .85); // the puddle trips enemies inside 85% of its size
  assert.equal(markOf('roll', ITEMS.roll).width, ITEMS.roll.width * 2);
});
test('the timings written on the cards follow the rules', () => {
  assert.equal(ITEMS.decoy.life, 4); assert.ok(ITEMS.bomb.fuse >= 1 && ITEMS.bomb.fuse < 1.5);
});
test('the item guide is the default and ?itemui=old goes back', async () => {
  const main = await read('../js/main.js'), css = await read('../css/field-items.css');
  assert.match(main, /get\('itemui'\) !== 'old'/);
  assert.match(main, /const itemGuide = ITEM_UI && fieldItems \?/);
  const added = css.slice(css.indexOf('Item guide (')); assert.ok(added.length > 500);
  for (const line of added.split('\n').filter((l) => /^html/.test(l))) assert.match(line, /^html\[data-item-ui=new\]/);
});
