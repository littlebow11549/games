// 牆與走廊：所有關卡都不能穿牆、走廊不穿過其他房間或互相交叉，且每個房間都走得到
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMap, isWalkable, hitsWall, inRect } from '../../js/world/dungeon.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../levels');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.dungeon.json'));
const R = 0.32; // 主角碰撞半徑（radius × 0.8）
const ov = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
const ok = (map, x, z) => isWalkable(map, x, z, R) && !hitsWall(map, x, z, R);

for (const f of files) {
  const map = buildMap(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));

  test(`${f}：走廊沿整條路徑都可走（不因方向斷開）`, () => {
    for (const l of map.links) for (let i = 0; i < l.path.length - 1; i++) {
      const p = l.path[i], q = l.path[i + 1];
      for (let t = 0; t <= 1; t += 0.1) {
        const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
        assert.ok(isWalkable(map, x, z, R), `${l.a}->${l.b} 在 (${x.toFixed(1)}, ${z.toFixed(1)}) 斷開`);
      }
    }
  });

  test(`${f}：走廊不穿過其他房間、不和別的走廊交叉`, () => {
    for (const l of map.links) for (const s of l.segs) {
      for (const r of map.rooms) if (r.id !== l.a && r.id !== l.b) assert.ok(!ov(s, r, 0.25), `${l.a}->${l.b} 穿過 ${r.id}`);
      for (const k of map.links) if (k !== l && ![k.a, k.b].some((id) => id === l.a || id === l.b)) for (const t of k.segs) assert.ok(!ov(s, t), `${l.a}->${l.b} 與 ${k.a}->${k.b} 交叉`);
    }
  });

  test(`${f}：牆是實心的，從起點只經門口可走到每個房間`, () => {
    const s = map.byId[map.start] ?? map.rooms[0], sx = s.cx, sz = s.cz, step = 0.25;
    assert.ok(ok(map, sx, sz));
    const seen = new Set(['0,0']), q = [[0, 0]], reached = new Set();
    while (q.length) {
      const [i, j] = q.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj, k = `${ni},${nj}`;
        if (seen.has(k) || !ok(map, sx + ni * step, sz + nj * step)) continue;
        seen.add(k); q.push([ni, nj]);
        for (const r of map.rooms) if (inRect(r, sx + ni * step, sz + nj * step)) reached.add(r.id);
      }
    }
    assert.deepEqual(map.rooms.map((r) => r.id).filter((id) => !reached.has(id) && id !== s.id), []);
    // 每段牆的中線上都站不住（不能穿過）
    for (const w of map.walls) assert.ok(hitsWall(map, (w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, R));
  });
}
