#!/usr/bin/env node
// Browser smoke QA for Brave Guy using the ?dev=all evaluation mode.
// Usage: node tools/qa/smoke.mjs [--stages 1-0,3-2,4-1] [--views 390x844,844x390]
//        [--character brave] [--query "&scene=claude"] [--out <dir>]
// Writes screenshots + report.json to --out (default: OS temp dir). Exit 1 on failures.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : fallback; };
const stages = arg('stages', '1-0,3-2,4-1').split(',');
const views = arg('views', '390x844,844x390').split(',').map(v => v.split('x').map(Number));
const character = arg('character', 'brave');
const query = arg('query', '');
const out = resolve(arg('out', join(tmpdir(), 'brave-guy-qa')));

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(root, path || 'index.html');
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
await mkdir(out, { recursive: true });

const browser = await playwright.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const report = [];
let failed = false;
for (const [w, h] of views) for (const id of stages) {
  // Handheld menus, dialogue and cutscenes are portrait-only (orientation gate); like a
  // player, enter the stage upright and rotate to landscape only for combat.
  const upright = w > h ? { width: h, height: w } : { width: w, height: h };
  const ctx = await browser.newContext({ viewport: upright, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [], modules = new Map();
  let bytes = 0;
  page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  page.on('requestfinished', async r => {
    try { bytes += (await r.sizes()).responseBodySize; } catch {}
    const u = new URL(r.url()); if (!u.pathname.endsWith('.js')) return;
    const v = u.searchParams.get('v') || '';
    if (!modules.has(u.pathname)) modules.set(u.pathname, new Set());
    modules.get(u.pathname).add(v);
  });
  const row = { stage: id, view: `${w}x${h}`, character };
  try {
    await page.goto(`${base}/play.html?dev=all${query}`);
    await page.waitForFunction(() => window.__booted === true && window.__dev, null, { timeout: 120000 });
    row.menuMB = +(bytes / 1e6).toFixed(1);
    await page.evaluate(([s, c]) => window.__dev.start(s, c), [id, character]);
    await page.waitForFunction(() => { window.__dev.skipDialog(); const s = window.__dev.state(); return s.phase === 'playing' && !s.dialog; }, null, { timeout: 120000, polling: 500 });
    row.stageMB = +((bytes / 1e6) - row.menuMB).toFixed(1);
    if (w > h) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1500); }
    await page.keyboard.down('j'); await page.waitForTimeout(6000); await page.keyboard.up('j');
    Object.assign(row, await page.evaluate(() => window.__dev.state()));
    row.shot = join(out, `${id}_${w}x${h}_${character}.png`);
    await page.screenshot({ path: row.shot });
  } catch (e) { errors.push('qa: ' + e.message.slice(0, 200)); }
  row.duplicateModules = [...modules].filter(([, v]) => v.size > 1).map(([p, v]) => `${p} ${[...v].join('/')}`);
  row.errors = errors;
  if (errors.length || row.duplicateModules.length) failed = true;
  report.push(row);
  console.log(`${failed && (errors.length || row.duplicateModules.length) ? 'FAIL' : 'PASS'} ${id} ${w}x${h} menu ${row.menuMB}MB stage ${row.stageMB}MB enemies ${row.enemies ?? '-'} fighting ${row.fighting ?? '-'} gameTime ${row.time ?? '-'}s errors ${errors.length}`);
  await ctx.close();
}
await browser.close();
server.close();
await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2));
console.log(`report: ${join(out, 'report.json')}`);
process.exit(failed ? 1 : 0);
