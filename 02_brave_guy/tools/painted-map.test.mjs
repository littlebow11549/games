import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const id of ['1-0', '1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '3-0', '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '4-1']) {
const meta = JSON.parse(readFileSync(new URL(`../assets/runtime/stage-art/painted_${id}.json`, import.meta.url)));

test(`painted ${id} collision rows are square, marked and fully connected`, () => {
  const rows = meta.rows, n = rows.length;
  assert.ok(rows.every(r => r.length === n));
  const find = ch => { for (let r = 0; r < n; r++) { const c = rows[r].indexOf(ch); if (c >= 0) return [r, c]; } };
  const [s, e, b] = ['S', 'E', 'B'].map(find);
  assert.ok(s && e && b);
  const seen = new Set([s.join()]), todo = [s];
  while (todo.length) {
    const [r, c] = todo.pop();
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = [r + dr, c + dc];
      if (rows[q[0]]?.[q[1]] && rows[q[0]][q[1]] !== '#' && !seen.has(q.join())) { seen.add(q.join()); todo.push(q); }
    }
  }
  const walk = rows.join('').replace(/#/g, '').length;
  assert.equal(seen.size, walk);
  assert.ok(seen.has(e.join()) && seen.has(b.join()));
});
}
