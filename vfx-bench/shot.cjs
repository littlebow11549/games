#!/usr/bin/env node
// 特效自動截圖：改完配方不用開遊戲，直接拍一組連續圖檢查。
// 用法：node vfx-bench/shot.cjs --recipe <配方檔或範例編號> --out 圖.png [--game brave|endless] [--frames 12] [--view game|side] [--ground dark|light|night] [--url 網址]
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const root = path.resolve(__dirname, '..'), type = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
(async () => {
  const want = arg('recipe'), out = arg('out', 'vfx.png'); if (!want) { console.error('缺少 --recipe'); process.exit(2); }
  const file = fs.existsSync(want) ? JSON.parse(fs.readFileSync(want, 'utf8')) : null, all = JSON.parse(fs.readFileSync(path.join(__dirname, 'recipes.json'), 'utf8')), raw = file ?? all.find((r) => r.id === want), game = raw?.game ?? arg('game', 'brave');
  let base = arg('url'), server = null;
  if (!base) { server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': type[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }); await new Promise((r) => server.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${server.address().port}/vfx-bench/index.html`; }
  const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let code = 0;
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.goto(`${base}?game=${game}`); await p.waitForFunction(() => globalThis.bench, null, { timeout: 45000 }); await p.evaluate(() => bench.ready);
    const r = await p.evaluate(async ({ raw, want, frames, view, ground }) => {
      bench.pause(); if (raw) { if (!bench.load(raw)) return { bad: document.getElementById('note').textContent }; } else { const m = bench.moves.find((x) => x.id === want); if (!m) return { bad: '找不到：' + want }; bench.watch(m); bench.pause(); }
      bench.setView(view); bench.ground(ground); await new Promise((r) => setTimeout(r, 400));
      const s = bench.sheet(bench.evenly(frames), { w: 480, h: view === 'side' ? 270 : 360 }); return { peak: s.peak, cap: bench.cap, url: s.canvas.toDataURL('image/png') };
    }, { raw, want, frames: Number(arg('frames', 12)), view: arg('view', 'game'), ground: arg('ground', 'dark') });
    if (r.bad) { console.error(r.bad); code = 1; } else { fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64')); console.log(`${out}　光點最多 ${r.peak}／${r.cap}${r.peak > r.cap * .85 ? '　太多，遊戲裡會掉光點' : ''}`); }
    if (errors.length) { console.error(errors.join('\n')); code = 1; }
  } catch (e) { console.error(e.message); code = 1; } finally { await b.close(); server?.close(); }
  process.exit(code);
})();
