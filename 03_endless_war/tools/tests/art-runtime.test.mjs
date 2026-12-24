// 執行用美術：art-catalog 與 assets/runtime 一致、待重畫清單明確、預警貼圖幾何與碰撞形狀對位、HUD 圖示都有檔。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.mjs';

await import('../../js/version.js');
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/art-catalog.json'), 'utf8'));
const { teleGeometry, TX } = await import('../../js/combat/tele-art.js');

test('art-catalog：每筆 runtime 檔存在、容量記錄吻合、單檔 ≤ 300 KB', () => {
  for (const e of cat.items) {
    const f = path.join(ROOT, e.runtime); assert.ok(fs.existsSync(f), e.runtime);
    assert.equal(fs.statSync(f).size, e.bytesRuntime, e.id);
    assert.ok(e.bytesRuntime <= 300 * 1024, `${e.id} ${e.bytesRuntime}`);
    assert.ok(fs.existsSync(path.join(ROOT, e.source)), e.source);
  }
});

test('待重畫的 9 個圖示標明狀態，其餘為現役', () => {
  const pend = cat.items.filter((e) => e.status.startsWith('待重畫')).map((e) => e.id).sort();
  assert.deepEqual(pend, cat.pending);
  for (const id of ['icon_skill_hailan_atk', 'icon_skill_weiyan_featherkick', 'icon_skill_shenting_chain', 'icon_skill_shipo_quake', 'icon_skill_divine_bifang', 'icon_skill_baizhi_atk', 'icon_skill_bond_yueli_weiyan']) assert.ok(pend.includes(id), id);
});

test('HUD 會用到的圖示都有檔：每位隊員的普攻／技能／大招、合力技、召喚、閃避、切換', () => {
  const have = new Set(cat.items.map((e) => e.id));
  const heroes = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/combat/heroes.json'), 'utf8')).heroes;
  for (const h of Object.values(heroes)) { assert.ok(have.has(`icon_skill_${h.id}_atk`), h.id); assert.ok(have.has(`icon_skill_${h.id}_ult`), h.id); assert.ok(have.has(`icon_skill_${h.skills.find((s) => s.slot === 'tap').id}`), h.id); }
  const res = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/combat/resonance.json'), 'utf8'));
  for (const b of res.bonds.list ?? res.bonds.bonds ?? []) assert.ok(have.has(`icon_skill_${b.id}`), b.id);
  for (const id of ['icon_skill_dodge', 'icon_skill_switch', 'icon_soul_zhuyan']) assert.ok(have.has(id), id);
});

test('戰鬥按鍵依定案 UV 顯示透明圖集，切換待修與 V4 單圖時清除上一個圖示', async () => {
  const { setHudIcon } = await import('../../js/ui/hud.js');
  const uv = fs.readFileSync(path.join(ROOT, 'assets/records/endless_war_ar040_original_hud_glyph_uv_v3.csv'), 'utf8');
  const singles = new Set(cat.items.map((e) => e.id));
  const classes = new Set();
  const el = {
    dataset: {},
    classList: { toggle(name, active) { if (active) classes.add(name); else classes.delete(name); } },
    style: { removeProperty(name) { assert.equal(name, 'background-image'); this.backgroundImage = ''; } },
  };
  const counts = { atlas: 0, revised: 0, pending: 0 };
  for (const line of uv.trim().split(/\r?\n/).slice(1)) {
    const [name, , x, y] = line.split(',');
    const id = 'icon_' + name;
    setHudIcon(el, id);
    if (!cat.pending.includes(id)) {
      counts.atlas++;
      assert.ok(classes.has('atlas'), name);
      assert.equal(el.style.backgroundPosition, `${100 * (x / 128) / 7}% ${100 * (y / 128) / 4}%`, name);
      assert.equal(el.style.backgroundImage, '', name);
    } else {
      const revised = name.replace(/^skill_/, 'glyph_');
      const hasRevision = singles.has('icon_' + revised);
      counts[hasRevision ? 'revised' : 'pending']++;
      assert.ok(!classes.has('atlas'), name);
      assert.equal(el.style.backgroundPosition, '', name);
      assert.equal(el.style.backgroundImage, `url("assets/runtime/pic/icons/${hasRevision ? revised : id}.png?v=${globalThis.EW.VERSION}")`, name);
    }
  }
  assert.deepEqual(counts, { atlas: 28, revised: 7, pending: 2 });
});

test('version.js 的 CSS 自訂屬性都指向存在的檔案', () => {
  for (const v of Object.values(globalThis.EW.ART_CSS)) assert.ok(fs.existsSync(path.join(ROOT, 'assets/runtime/pic', `${v}.png`)), v);
});

const bounds = (g) => { g.computeBoundingBox(); return g.boundingBox; };
test('預警貼圖幾何：圓／環／扇／長條的遮罩範圍等於碰撞形狀', () => {
  const c = bounds(teleGeometry({ shape: 'circle', r: 3 })); assert.ok(Math.abs((c.max.x - c.min.x) - 3 * 2 * 1024 / (TX.circle.r * 2)) < 1e-6);
  const l = bounds(teleGeometry({ shape: 'rect', len: 4, w: 1.1 })); assert.ok(Math.abs(l.min.z + 64 * 4 / 864) < 1e-6 && l.max.z > 4);
  const f = bounds(teleGeometry({ shape: 'cone', r: 4, arc: 180 })); assert.ok(f.max.z <= 4 * 665 / 646 + 1e-6 && f.min.z < 0.5 && f.max.x > 3.9);
  const r = bounds(teleGeometry({ shape: 'ring', rIn: 2, rOut: 5 })); assert.ok(r.max.x >= 5 && r.max.x < 5.6);
});

test('title uses independent sky and full-width AVIF plus WebP fallback', () => {
  const item = id => cat.items.find(row => row.id === id);
  const css = fs.readFileSync(path.join(ROOT, 'css/game.css'), 'utf8');
  const poster = css.slice(css.indexOf('.title-poster {'), css.indexOf('.title-logo img'));
  assert.ok(poster.includes(item('title_sky').runtime));
  assert.doesNotMatch(poster, /bg_loading|title_trio_v5/);
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  for (const id of ['title_trio_v6','title_trio_compat']) {
    assert.ok(main.includes(item(id).runtime));
    assert.ok(item(id).px[0] >= 900);
  }
  for (const suffix of ['', '_en', '_ja']) assert.ok(item('ui_logo_title' + suffix).px[0] >= 900);
});
