#!/usr/bin/env node
// Art intake check. Compares the files in each request's delivery folder with the file list kept
// in assets/records/*_asset-inventory.json (the machine-readable copy of every request table),
// and cross-checks that list against the request markdown. Plain Node, no dependencies.
//
//   node 03_endless_war/tools/art/check-delivery.mjs --ar AR-030[,AR-031 | all] [--json out.json] [--strict] [--no-git]
//   node 03_endless_war/tools/art/check-delivery.mjs --scan <dir>      size / alpha / sha256 for baseline records
//
// Exit codes: 0 = no failure (pending items allowed), 1 = at least one FAIL, 2 = usage error,
// 3 = --strict and something is still pending.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;
const NAME_RE = /^([a-z]+(?:_[a-z]+)*_)([a-z]+)(\d{2})(?:_([a-z0-9-]+(?:_[a-z0-9-]+)*))?\.(png|jpe?g|webp)$/;
const VARIANT_RE = /_(v\d+|b)$/;

// ---------- image headers ----------
export function readImageInfo(buf) {
  if (buf.length >= 33 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a) {
    if (buf.toString('ascii', 12, 16) !== 'IHDR') return {format: 'png', error: 'IHDR is not the first chunk'};
    let trns = false;
    for (let i = 8; i + 12 <= buf.length;) {
      const len = buf.readUInt32BE(i), type = buf.toString('ascii', i + 4, i + 8);
      if (type === 'tRNS') trns = true;
      if (type === 'IDAT' || type === 'IEND') break;
      i += 12 + len;
    }
    const colorType = buf[25];
    return {format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bitDepth: buf[24], colorType,
      interlace: buf[28], alphaChannel: colorType === 4 || colorType === 6 || trns};
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
        return {format: 'jpg', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7), components: buf[i + 9], alphaChannel: false};
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return {format: 'jpg', error: 'no SOF marker'};
  }
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return {format: 'webp', width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3), alphaChannel: !!(buf[20] & 0x10)};
    if (chunk === 'VP8L') { const b = buf.readUInt32LE(21); return {format: 'webp', width: (b & 0x3fff) + 1, height: ((b >>> 14) & 0x3fff) + 1, alphaChannel: !!((b >>> 28) & 1)}; }
    if (chunk === 'VP8 ') return {format: 'webp', width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, alphaChannel: false};
  }
  return {format: 'unknown'};
}

// ---------- PNG decode (all colour types, bit depths 1-16, Adam7) ----------
const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };

export function decodePng(buf) {
  const info = readImageInfo(buf);
  if (info.format !== 'png' || info.error) throw new Error(info.error || 'not a PNG');
  const {width: w, height: h, bitDepth: bd, colorType: ct, interlace} = info;
  let plte = null, trns = null; const idat = [];
  for (let i = 8; i + 12 <= buf.length;) {
    const len = buf.readUInt32BE(i), type = buf.toString('ascii', i + 4, i + 8), d = buf.subarray(i + 8, i + 8 + len);
    if (type === 'PLTE') plte = d; else if (type === 'tRNS') trns = d; else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break;
    i += 12 + len;
  }
  const ch = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ct];
  if (!ch) throw new Error('bad colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = Math.max(1, (ch * bd) >> 3), max = (1 << bd) - 1, out = new Uint8Array(w * h * 4);
  const passes = interlace ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] : [[0, 0, 1, 1]];
  let pos = 0;
  for (const [x0, y0, dx, dy] of passes) {
    const pw = Math.ceil((w - x0) / dx), ph = Math.ceil((h - y0) / dy);
    if (pw <= 0 || ph <= 0) continue;
    const stride = Math.ceil(pw * ch * bd / 8);
    let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
    for (let y = 0; y < ph; y++) {
      const f = raw[pos++];
      if (f > 4) throw new Error('bad PNG filter ' + f);
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
        cur[i] = (raw[pos + i] + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? paeth(a, b, c) : 0)) & 255;
      }
      pos += stride;
      const s = (x, c) => { // raw sample value at full precision
        if (bd === 8) return cur[x * ch + c];
        if (bd === 16) { const k = (x * ch + c) * 2; return (cur[k] << 8) | cur[k + 1]; }
        const bit = (x * ch + c) * bd; return (cur[bit >> 3] >> (8 - bd - (bit & 7))) & max;
      };
      const to8 = v => bd === 16 ? v >> 8 : bd < 8 ? Math.round(v * 255 / max) : v;
      for (let x = 0; x < pw; x++) {
        const o = ((y0 + y * dy) * w + x0 + x * dx) * 4;
        if (ct === 3) {
          const idx = s(x, 0);
          out[o] = plte[idx * 3]; out[o + 1] = plte[idx * 3 + 1]; out[o + 2] = plte[idx * 3 + 2];
          out[o + 3] = trns && idx < trns.length ? trns[idx] : 255;
        } else if (ct === 0 || ct === 4) {
          const g = s(x, 0); out[o] = out[o + 1] = out[o + 2] = to8(g);
          out[o + 3] = ct === 4 ? to8(s(x, 1)) : trns && g === trns.readUInt16BE(0) ? 0 : 255;
        } else {
          const r = s(x, 0), g = s(x, 1), b = s(x, 2);
          out[o] = to8(r); out[o + 1] = to8(g); out[o + 2] = to8(b);
          out[o + 3] = ct === 6 ? to8(s(x, 3)) : trns && r === trns.readUInt16BE(0) && g === trns.readUInt16BE(2) && b === trns.readUInt16BE(4) ? 0 : 255;
        }
      }
      [prev, cur] = [cur, prev];
    }
  }
  return {width: w, height: h, data: out};
}

// ---------- pixel analysis ----------
// Fake transparency shows up as a two-tone neutral grid (typically white / light grey) filling
// the background. Each corner square is tested for: mostly neutral opaque pixels, exactly two
// tight luminance levels, a dominant run length, and the 2D checker relation at that period.
function checkerRegion(data, w, ox, oy, n) {
  const lum = new Int16Array(n * n).fill(-1), hist = new Uint32Array(256);
  let neutral = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = ((oy + y) * w + ox + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    if (data[i + 3] < 250 || Math.max(r, g, b) - Math.min(r, g, b) > 16) continue;
    const l = (r * 299 + g * 587 + b * 114 + 500) / 1000 | 0;
    lum[y * n + x] = l; hist[l]++; neutral++;
  }
  if (neutral < 0.85 * n * n) return null;
  let best = -1, t = 0, sum = 0, sumB = 0, wB = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB || wB === neutral) continue;
    sumB += i * hist[i];
    const mB = sumB / wB, mF = (sum - sumB) / (neutral - wB), v = wB * (neutral - wB) * (mB - mF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  const st = [[0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 256; i++) if (hist[i]) { const k = i <= t ? 0 : 1; st[k][0] += hist[i]; st[k][1] += i * hist[i]; st[k][2] += i * i * hist[i]; }
  const [m0, m1] = st.map(s => s[1] / (s[0] || 1)), [s0, s1] = st.map((s, k) => Math.sqrt(Math.max(0, s[2] / (s[0] || 1) - [m0, m1][k] ** 2)));
  if (Math.min(st[0][0], st[1][0]) < 0.25 * neutral || m1 - m0 < 10 || m1 - m0 > 120 || s0 > 10 || s1 > 10) return null;
  const cls = new Int8Array(n * n);
  for (let k = 0; k < n * n; k++) cls[k] = lum[k] < 0 ? -1 : lum[k] <= t ? 0 : 1;
  const runs = [];
  for (let y = 0; y < n; y += 2) {
    let start = 0;
    for (let x = 1; x <= n; x++) {
      if (x < n && cls[y * n + x] === cls[y * n + start]) continue;
      if (start > 0 && x < n && cls[y * n + start] >= 0) runs.push(x - start);
      start = x;
    }
  }
  if (runs.length < 20) return null;
  runs.sort((a, b) => a - b);
  const cell = runs[runs.length >> 1];
  if (cell < 3 || runs.filter(r => Math.abs(r - cell) <= 1).length < 0.7 * runs.length || n < 3 * cell) return null;
  let tot = 0, flip = 0, diag = 0;
  for (let y = 0; y + cell < n; y += 2) for (let x = 0; x + cell < n; x += 2) {
    const a = cls[y * n + x], bx = cls[y * n + x + cell], by = cls[(y + cell) * n + x], bd = cls[(y + cell) * n + x + cell];
    if (a < 0 || bx < 0 || by < 0 || bd < 0) continue;
    tot++; if (a !== bx && a !== by) flip++; if (a === bd) diag++;
  }
  return tot >= 100 && flip / tot >= 0.8 && diag / tot >= 0.8 ? {cell} : null;
}

export function detectCheckerboard({width: w, height: h, data}) {
  const n = Math.min(256, Math.floor(w / 3), Math.floor(h / 3));
  if (n < 24) return {corners: 0, cell: null};
  let corners = 0, cell = null;
  for (const [ox, oy] of [[0, 0], [w - n, 0], [0, h - n], [w - n, h - n]]) {
    const r = checkerRegion(data, w, ox, oy, n);
    if (r) { corners++; cell ??= r.cell; }
  }
  return {corners, cell};
}

export function analyzePixels(img) {
  const {width: w, height: h, data} = img;
  let nonOpaque = 0, semi = 0, matte = 0, border = 0, clear = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 255) continue;
    nonOpaque++;
    if (data[i] > 0) {
      semi++;
      const r = data[i - 3], g = data[i - 2], b = data[i - 1];
      if ((r > 235 && g > 235 && b > 235) || (r < 20 && g < 20 && b < 20)) matte++;
    }
  }
  const edge = (x, y) => { border++; if (data[(y * w + x) * 4 + 3] <= 8) clear++; };
  for (let x = 0; x < w; x++) { edge(x, 0); if (h > 1) edge(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { edge(0, y); if (w > 1) edge(w - 1, y); }
  return {nonOpaqueRatio: nonOpaque / (w * h), borderClearRatio: clear / border, semiCount: semi,
    matteRatio: semi ? matte / semi : 0, checker: detectCheckerboard(img)};
}

// ---------- one file against one spec ----------
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const extFormat = f => { const e = path.extname(f).slice(1).toLowerCase(); return e === 'jpeg' ? 'jpg' : e; };

export function checkFile(abs, spec, prefix) {
  const fails = [], warns = [], file = path.basename(abs);
  const buf = fs.readFileSync(abs), info = readImageInfo(buf);
  const m = NAME_RE.exec(file);
  if (!file.startsWith(prefix)) fails.push(`name: missing prefix ${prefix}`);
  else if (!m) fails.push('name: not <prefix>_<category>NN_<use>.<ext> in lowercase');
  if (spec.format && extFormat(file) !== spec.format) fails.push(`format: extension .${extFormat(file)}, request says .${spec.format}`);
  if (info.format === 'unknown' || info.error) fails.push(`format: unreadable image (${info.error || 'unknown signature'})`);
  else if (info.format !== extFormat(file)) fails.push(`format: content is ${info.format} but extension is .${extFormat(file)}`);
  if (info.width && spec.width && (info.width !== spec.width || info.height !== spec.height))
    fails.push(`size: ${info.width}x${info.height}, request says ${spec.width}x${spec.height}`);
  let px = null;
  if (info.format === 'png' && !info.error) {
    try { px = analyzePixels(decodePng(buf)); } catch (e) { fails.push('decode: ' + e.message); }
  }
  if (spec.alpha === 'required') {
    if (!info.alphaChannel) fails.push('alpha: no alpha channel (transparent PNG required)');
    else if (px && px.nonOpaqueRatio === 0) fails.push('alpha: alpha channel present but every pixel is opaque');
    else if (px && px.borderClearRatio < 0.9) fails.push(`alpha: only ${(px.borderClearRatio * 100).toFixed(1)}% of edge pixels are transparent (baked background?)`);
    if (px && px.semiCount > 1000 && px.matteRatio > 0.4) warns.push(`alpha: ${(px.matteRatio * 100).toFixed(0)}% of soft-edge pixels are near white/black (matte fringe?)`);
  } else if (spec.alpha === 'forbidden' && info.alphaChannel) {
    if (px && px.nonOpaqueRatio > 0) fails.push(`alpha: ${(px.nonOpaqueRatio * 100).toFixed(2)}% of pixels are transparent, request says opaque`);
    else warns.push('alpha: unused alpha channel (fully opaque); strip it in the runtime copy');
  }
  if (px && px.checker.corners >= 2) fails.push(`fake transparency: checkerboard (${px.checker.cell}px cells) baked into ${px.checker.corners} corners`);
  else if (px && px.checker.corners === 1) warns.push('fake transparency: checkerboard-like pattern in one corner; inspect');
  if (!px && info.format === 'jpg') warns.push('pixels: JPEG not decoded, alpha/checkerboard not inspected');
  return {file, format: info.format, width: info.width ?? null, height: info.height ?? null, alphaChannel: !!info.alphaChannel,
    bytes: buf.length, sha256: sha256(buf), fails, warns};
}

// ---------- request markdown ----------
export function namesInRequest(md, prefix) {
  const re = new RegExp(`(${prefix})?\\b([a-z]+\\d{2}(?:_[a-z0-9_-]+)?\\.(?:png|jpe?g|webp))`, 'g');
  const out = new Map();
  for (const m of md.matchAll(re)) {
    const full = (m[1] || '') + m[2];
    if (!out.has(prefix + m[2])) out.set(prefix + m[2], {written: full, prefixed: !!m[1]});
    else if (m[1]) out.get(prefix + m[2]).prefixed = true;
  }
  return out;
}

// ---------- git guard ----------
function gitTouched(root, rel) {
  const log = spawnSync('git', ['log', '--diff-filter=MD', '--name-only', '--format=', '--', rel], {cwd: root, encoding: 'utf8'});
  if (log.status !== 0) return null;
  const st = spawnSync('git', ['status', '--porcelain', '--', rel], {cwd: root, encoding: 'utf8'});
  const touched = new Set(log.stdout.split('\n').filter(Boolean));
  for (const line of (st.stdout || '').split('\n')) if (/^( M|M |MM| D|D |R)/.test(line)) touched.add(line.slice(3).replace(/^.* -> /, ''));
  return touched;
}

// ---------- main check ----------
export function loadInventory(root, game) {
  const dir = path.join(root, game, 'assets', 'records');
  const file = fs.readdirSync(dir).find(f => f.endsWith('_asset-inventory.json'));
  if (!file) throw new Error('no *_asset-inventory.json in ' + path.relative(root, dir));
  return {rel: path.relative(root, path.join(dir, file)), inv: JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))};
}

export function runCheck({root, game, ars, git = true}) {
  const {rel: invRel, inv} = loadInventory(root, game);
  const prefix = inv.prefix;
  const ids = ars.includes('all') ? Object.keys(inv.requests) : ars;
  const reports = [];
  for (const ar of ids) {
    const req = inv.requests[ar];
    if (!req) { reports.push({ar, error: `${ar} is not in ${invRel} (reserved or unknown)`}); continue; }
    const specs = inv.assets.filter(a => a.request === ar);
    const rows = [], notes = [];
    // request markdown vs inventory
    const mdPath = path.join(root, req.request);
    if (!fs.existsSync(mdPath)) notes.push({level: 'FAIL', text: `request file missing: ${req.request}`});
    else {
      const md = fs.readFileSync(mdPath, 'utf8');
      const state = /^- 狀態：(.+)$/m.exec(md)?.[1]?.trim();
      if (state) notes.push({level: 'INFO', text: `request state: ${state}`});
      const named = namesInRequest(md, prefix), known = new Set(inv.assets.map(a => path.basename(a.path)));
      for (const [full, n] of named) {
        if (!n.prefixed && specs.some(s => path.basename(s.path) === full)) notes.push({level: 'WARN', text: `request writes "${n.written}" without the ${prefix} prefix; expected ${full}`});
        if (!known.has(full)) notes.push({level: 'WARN', text: `request names ${n.written}, not in the inventory`});
      }
      for (const s of specs) if (!named.has(path.basename(s.path))) notes.push({level: 'WARN', text: `inventory lists ${path.basename(s.path)}, request does not name it`});
    }
    // each listed file
    const folders = [...new Set([req.folder, ...specs.map(s => path.dirname(s.path) + '/')])];
    const listed = new Set(specs.map(s => s.path));
    for (const s of specs) {
      const abs = path.join(root, s.path), row = {usageId: s.usageId, path: s.path, spec: `${s.width}x${s.height} ${s.format} alpha:${s.alpha}`, slot: s.slot};
      if (!fs.existsSync(abs)) {
        row.result = ['delivered', 'accepted'].includes(s.status) ? 'FAIL' : 'PENDING';
        row.fails = row.result === 'FAIL' ? [`recorded as ${s.status} but the file is missing`] : [];
        row.warns = [];
      } else {
        Object.assign(row, checkFile(abs, s, prefix));
        if (s.sha256 && row.sha256 !== s.sha256) row.fails.push('overwrite: sha256 differs from the recorded delivery');
        row.result = row.fails.length ? 'FAIL' : 'DELIVERED';
      }
      rows.push(row);
    }
    // variants, unlisted files and overwrite guard per folder
    let guarded = 0;
    for (const folder of folders) {
      const absDir = path.join(root, folder);
      if (!fs.existsSync(absDir)) { notes.push({level: 'INFO', text: `folder not created yet: ${folder}`}); continue; }
      for (const f of fs.readdirSync(absDir).sort()) {
        const relPath = path.posix.join(folder, f);
        if (listed.has(relPath) || !IMAGE_EXT.test(f)) continue;
        const stem = f.replace(IMAGE_EXT, ''), base = stem.replace(VARIANT_RE, '');
        const parent = base !== stem && specs.find(s => path.basename(s.path).replace(IMAGE_EXT, '') === base);
        const recorded = inv.assets.find(a => a.path === relPath);
        if (parent) {
          const row = {usageId: parent.usageId, path: relPath, spec: `${parent.width}x${parent.height} ${parent.format} alpha:${parent.alpha}`,
            slot: VARIANT_RE.exec(stem)[1] === 'b' ? 'alternate' : 'revision', ...checkFile(path.join(absDir, f), parent, prefix)};
          row.result = row.fails.length ? 'FAIL' : 'DELIVERED';
          rows.push(row);
        } else if (!recorded) notes.push({level: 'WARN', text: `unlisted image in delivery folder: ${relPath}`});
      }
      for (const a of inv.assets.filter(a => a.sha256 && path.dirname(a.path) + '/' === folder)) {
        const abs = path.join(root, a.path);
        if (!fs.existsSync(abs)) notes.push({level: 'FAIL', text: `overwrite guard: recorded file deleted or moved: ${a.path}`});
        else if (sha256(fs.readFileSync(abs)) !== a.sha256) notes.push({level: 'FAIL', text: `overwrite guard: ${a.path} changed since it was recorded`});
        else guarded++;
      }
      const touched = git ? gitTouched(root, folder) : null;
      for (const t of touched || []) if (IMAGE_EXT.test(t)) notes.push({level: 'FAIL', text: `overwrite guard (git): ${t} was modified or deleted after it was added`});
    }
    if (guarded) notes.push({level: 'INFO', text: `overwrite guard: ${guarded} recorded file(s) in the delivery folder unchanged (sha256${git ? ' + git history' : ''})`});
    reports.push({ar, title: req.title, folder: req.folder, rows, notes});
  }
  return {game, inventory: invRel, reports};
}

// ---------- CLI ----------
function scan(dir) {
  for (const f of fs.readdirSync(dir).filter(f => IMAGE_EXT.test(f)).sort()) {
    const buf = fs.readFileSync(path.join(dir, f)), info = readImageInfo(buf);
    console.log(JSON.stringify({file: f, format: info.format, width: info.width, height: info.height, alphaChannel: !!info.alphaChannel, bytes: buf.length, sha256: sha256(buf)}));
  }
}

function main(argv) {
  const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const root = path.resolve(opt('--root') || path.join(scriptDir, '../../..'));
  const game = opt('--game') || path.basename(path.resolve(scriptDir, '../..'));
  if (opt('--scan')) { scan(path.resolve(opt('--scan'))); return 0; }
  const ar = opt('--ar');
  if (!ar) { console.error('Usage: check-delivery.mjs --ar AR-030[,AR-031|all] [--json out.json] [--strict] [--no-git] | --scan <dir>'); return 2; }
  const res = runCheck({root, game, ars: ar.split(',').map(s => s.trim()), git: !argv.includes('--no-git')});
  const tally = {DELIVERED: 0, PENDING: 0, FAIL: 0, WARN: 0};
  console.log(`Art delivery check: ${game}  (spec: ${res.inventory})`);
  for (const r of res.reports) {
    if (r.error) { console.log(`FAIL ${r.error}`); tally.FAIL++; continue; }
    console.log(`\n${r.ar} ${r.title}  -> ${r.folder}`);
    for (const row of r.rows) {
      tally[row.result]++;
      const got = row.width ? `  got ${row.width}x${row.height} ${row.format}${row.alphaChannel ? '+alpha' : ''}` : '';
      console.log(`  ${row.result.padEnd(9)} ${row.usageId.padEnd(26)} ${path.basename(row.path).padEnd(46)} ${row.spec}${row.slot !== 'current' ? ' [' + row.slot + ']' : ''}${got}`);
      for (const f of row.fails || []) console.log(`            x ${f}`);
      for (const w of row.warns || []) { console.log(`            ! ${w}`); tally.WARN++; }
    }
    for (const n of r.notes) {
      if (n.level === 'FAIL') tally.FAIL++;
      if (n.level === 'WARN') tally.WARN++;
      console.log(`  ${n.level.padEnd(9)} ${n.text}`);
    }
  }
  console.log(`\nTOTAL delivered-pass ${tally.DELIVERED}, pending ${tally.PENDING}, fail ${tally.FAIL}, warn ${tally.WARN}`);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({...res, tally}, null, 2));
  if (tally.FAIL) return 1;
  return argv.includes('--strict') && tally.PENDING ? 3 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
