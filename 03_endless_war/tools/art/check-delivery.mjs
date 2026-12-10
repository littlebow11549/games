#!/usr/bin/env node
// Art intake check. The spec is assets/records/*_asset-inventory.json (one entry per file, with the
// size and alpha each request asks for); GPT's own delivery records (CSV / JSON listed in
// inventory.records) supply the documented size, SHA-256 and native original. Plain Node, no deps.
//
//   node 03_endless_war/tools/art/check-delivery.mjs --ar AR-030[,AR-031 | all] [--json out.json] [--strict] [--no-git] [--quiet]
//   node 03_endless_war/tools/art/check-delivery.mjs --scan <dir>      size / alpha / sha256 for baseline records
//
// Per file: PASS, ISSUE (documented deviation or rule problem for central to decide), FAIL (missing,
// wrong size, hash mismatch, fake transparency, overwrite), PENDING (not delivered yet).
// Exit: 0 no FAIL, 1 FAIL, 2 usage, 3 --strict with ISSUE or PENDING left.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const extOf = f => { const e = path.extname(f).slice(1).toLowerCase(); return e === 'jpeg' ? 'jpg' : e; };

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
      const row = (y0 + y * dy) * w;
      if (bd === 8 && !interlace && (ct === 6 || ct === 2) && !trns) { // fast path for the usual RGB/RGBA output
        for (let x = 0, k = 0, o = row * 4; x < w; x++, o += 4) {
          out[o] = cur[k++]; out[o + 1] = cur[k++]; out[o + 2] = cur[k++]; out[o + 3] = ct === 6 ? cur[k++] : 255;
        }
      } else {
        const s = (x, c) => {
          if (bd === 8) return cur[x * ch + c];
          if (bd === 16) { const k = (x * ch + c) * 2; return (cur[k] << 8) | cur[k + 1]; }
          const bit = (x * ch + c) * bd; return (cur[bit >> 3] >> (8 - bd - (bit & 7))) & max;
        };
        const to8 = v => bd === 16 ? v >> 8 : bd < 8 ? Math.round(v * 255 / max) : v;
        for (let x = 0; x < pw; x++) {
          const o = (row + x0 + x * dx) * 4;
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
      }
      [prev, cur] = [cur, prev];
    }
  }
  return {width: w, height: h, data: out};
}

// ---------- ZIP (stored / deflate, no ZIP64) ----------
export function readZip(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('no end of central directory');
  const n = buf.readUInt16LE(e + 10), members = [];
  for (let i = 0, p = buf.readUInt32LE(e + 16); i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen), off = buf.readUInt32LE(p + 42);
    p += 46 + nlen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (name.endsWith('/')) continue;
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), raw = buf.subarray(start, start + csize);
    members.push({name, data: method === 0 ? raw : method === 8 ? zlib.inflateRawSync(raw) : null});
  }
  return members;
}

// ---------- pixel analysis ----------
// Fake transparency shows up as a two-tone neutral grid (typically white / light grey) filling the
// background. Each corner square is tested for: mostly neutral opaque pixels, exactly two tight
// luminance levels, a dominant run length, and the 2D checker relation at that period.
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
  let nonOpaque = 0, semi = 0, matte = 0, border = 0, clear = 0, solid = 0, solidMatte = 0;
  const bw = i => { const r = data[i - 3], g = data[i - 2], b = data[i - 1]; return (r > 235 && g > 235 && b > 235) || (r < 20 && g < 20 && b < 20); };
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 255) { solid++; if (bw(i)) solidMatte++; continue; }
    nonOpaque++;
    if (data[i] > 0) {
      semi++;
      if (bw(i)) matte++;
    }
  }
  const edge = (x, y) => { border++; if (data[(y * w + x) * 4 + 3] <= 8) clear++; };
  for (let x = 0; x < w; x++) { edge(x, 0); if (h > 1) edge(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { edge(0, y); if (w > 1) edge(w - 1, y); }
  return {nonOpaqueRatio: nonOpaque / (w * h), borderClearRatio: clear / border, semiCount: semi,
    matteRatio: semi ? matte / semi : 0, artIsBlackOrWhite: solid > 0 && solidMatte / solid > 0.5, checker: detectCheckerboard(img)};
}

// ---------- naming (AGENTS.md: <prefix>_<category>NN_<use>[_vN|_b].<ext>, lowercase) ----------
export function checkName(file, prefix) {
  if (!file.startsWith(prefix)) return `missing prefix ${prefix}`;
  const rest = file.slice(prefix.length);
  if (rest !== rest.toLowerCase()) return 'not lowercase';
  const m = /^([a-z]+)(\d{2})(?:_([a-z0-9-]+(?:_[a-z0-9-]+)*))?\.([a-z0-9]+)$/.exec(rest);
  if (!m) return `"${rest}" is not <category>NN_<use>.<ext>`;
  const v = /_v(\d+)$/.exec(m[3] || '');
  if (v && +v[1] < 2) return 'version suffix starts at _v2';
  return null;
}

// ---------- delivery records (GPT CSV / JSON) ----------
const px = s => { const m = /(\d+)\s*[×x]\s*(\d+)/.exec(s || ''); return m ? [+m[1], +m[2]] : null; };
function parseCsv(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/).map(l => l.split(','));
  return lines.map(l => Object.fromEntries(head.map((h, i) => [h, l[i]])));
}
export function loadRecords(root, game, files) {
  const map = new Map();
  const put = (p, r) => { if (p) map.set(p.startsWith(game + '/') ? p : `${game}/${p}`, r); };
  for (const f of files) {
    const abs = path.join(root, f), src = path.basename(f);
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, 'utf8');
    if (f.endsWith('.csv')) for (const r of parseCsv(text)) put(r.png || r.file, {src,
      size: r.delivery_width ? [+r.delivery_width, +r.delivery_height] : px(r.delivery_px), sha256: r.delivery_sha256,
      native: r.native_width ? [+r.native_width, +r.native_height] : px(r.source_master_px),
      nativeSha: r.native_sha256 || r.source_hash, archive: r.native_zip || r.originals_archive || null, method: r.derivation || r.method || ''});
    else (function walk(o) {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      if (typeof o.file === 'string' && IMAGE_EXT.test(o.file) && o.sha256) put(o.file, {src, size: o.pixels || null, sha256: o.sha256, native: o.pixels || null, nativeSha: o.sha256, archive: null, method: ''});
      Object.values(o).forEach(walk);
    })(JSON.parse(text));
  }
  return map;
}

// ---------- one file ----------
export function checkFile(abs, spec, prefix, rec) {
  const fails = [], issues = [], file = path.basename(abs);
  const buf = fs.readFileSync(abs), info = readImageInfo(buf), ext = extOf(file), hash = sha256(buf);
  const nameErr = /\.(png|jpe?g|webp|svg)$/i.test(file) ? checkName(file, prefix) : null;
  if (nameErr) issues.push('name: ' + nameErr);
  if (IMAGE_EXT.test(file)) {
    if (info.format === 'unknown' || info.error) fails.push(`format: unreadable (${info.error || 'unknown signature'})`);
    else if (info.format !== ext) fails.push(`format: content is ${info.format}, extension .${ext}`);
  }
  const got = info.width ? [info.width, info.height] : null, eq = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  const want = spec.width ? [spec.width, spec.height] : null, doc = rec?.size || (spec.doc?.width ? [spec.doc.width, spec.doc.height] : null);
  if (got && want && !eq(got, want)) {
    if (eq(got, doc)) issues.push(`size: ${got.join('x')}, request asks ${want.join('x')} (deviation documented in ${rec?.src || 'request'})`);
    else fails.push(`size: ${got.join('x')}, request asks ${want.join('x')}`);
  } else if (got && !want && doc && !eq(got, doc)) fails.push(`size: ${got.join('x')}, delivery record says ${doc.join('x')}`);
  if (got && rec?.native && rec.native[0] < got[0] && rec.native[1] < got[1]) {
    const fx = got[0] / rec.native[0], fy = got[1] / rec.native[1];
    if (/lanczos/i.test(rec.method) || Math.abs(fx - fy) / fx < 0.03)
      issues.push(`upscaled: native original ${rec.native.join('x')} enlarged x${Math.max(fx, fy).toFixed(2)} (${rec.method || 'method not stated'})`);
  }
  const expectSha = rec?.sha256 || spec.doc?.sha256;
  if (expectSha && expectSha.toLowerCase() !== hash) fails.push(`sha256: differs from ${rec?.src || 'request'} (${expectSha.slice(0, 12)}…)`);
  else if (!expectSha && spec.source === 'GPT') issues.push('record: no SHA-256 in any delivery record');
  if (spec.sha256 && spec.sha256 !== hash) fails.push('overwrite: sha256 differs from the inventory baseline');
  let pxa = null;
  if (info.format === 'png' && !info.error && spec.alpha !== 'skip') {
    try { pxa = analyzePixels(decodePng(buf)); } catch (e) { fails.push('decode: ' + e.message); }
  }
  if (spec.alpha === 'required') {
    if (!info.alphaChannel) fails.push('alpha: no alpha channel (transparent PNG required)');
    else if (pxa && pxa.nonOpaqueRatio === 0) fails.push('alpha: alpha channel present but every pixel is opaque');
    else if (pxa && pxa.borderClearRatio < 0.9) fails.push(`alpha: only ${(pxa.borderClearRatio * 100).toFixed(1)}% of edge pixels transparent (baked background?)`);
    if (pxa && pxa.semiCount > 1000 && pxa.matteRatio > 0.4 && !pxa.artIsBlackOrWhite) issues.push(`alpha: ${(pxa.matteRatio * 100).toFixed(0)}% of soft-edge pixels near white/black (matte fringe?)`);
  } else if (spec.alpha === 'forbidden' && info.alphaChannel && pxa && pxa.nonOpaqueRatio > 0)
    fails.push(`alpha: ${(pxa.nonOpaqueRatio * 100).toFixed(2)}% transparent pixels, request says opaque`);
  if (pxa && pxa.checker.corners >= 2) fails.push(`fake transparency: checkerboard (${pxa.checker.cell}px cells) in ${pxa.checker.corners} corners`);
  else if (pxa && pxa.checker.corners === 1) issues.push('fake transparency: checkerboard-like pattern in one corner; inspect');
  return {file, format: info.format, width: info.width ?? null, height: info.height ?? null, alphaChannel: !!info.alphaChannel,
    bytes: buf.length, sha256: hash, fails, issues};
}

// ---------- git guard: committed images modified or deleted after they were added ----------
function gitTouched(root, rel) {
  const log = spawnSync('git', ['log', '--diff-filter=MD', '--name-only', '--format=', '--', rel], {cwd: root, encoding: 'utf8'});
  if (log.status !== 0) return null;
  const st = spawnSync('git', ['status', '--porcelain', '--', rel], {cwd: root, encoding: 'utf8'});
  const touched = new Set(log.stdout.split('\n').filter(Boolean));
  for (const line of (st.stdout || '').split('\n')) if (/^( M|M |MM| D|D |R)/.test(line)) touched.add(line.slice(3).replace(/^.* -> /, ''));
  return touched;
}

const walkFiles = abs => !fs.existsSync(abs) ? [] : fs.statSync(abs).isFile() ? [abs]
  : fs.readdirSync(abs).flatMap(f => walkFiles(path.join(abs, f)));

// ---------- main ----------
export function loadInventory(root, game) {
  const dir = path.join(root, game, 'assets', 'records');
  const file = fs.readdirSync(dir).find(f => f.endsWith('_asset-inventory.json'));
  if (!file) throw new Error('no *_asset-inventory.json in ' + path.relative(root, dir));
  return {rel: path.relative(root, path.join(dir, file)), inv: JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))};
}

export function runCheck({root, game, ars, git = true}) {
  const {rel: invRel, inv} = loadInventory(root, game), prefix = inv.prefix;
  const recs = loadRecords(root, game, inv.records || []);
  const ids = ars.includes('all') ? Object.keys(inv.requests) : ars;
  const zipCache = new Map(), zipShas = rel => {
    if (!zipCache.has(rel)) {
      const abs = path.join(root, rel);
      zipCache.set(rel, fs.existsSync(abs) ? new Map(readZip(fs.readFileSync(abs)).filter(m => m.data).map(m => [sha256(m.data), m])) : null);
    }
    return zipCache.get(rel);
  };
  const reports = [];
  for (const ar of ids) {
    const req = inv.requests[ar];
    if (!req) { reports.push({ar, error: `${ar} is not in ${invRel}`}); continue; }
    const rows = [], notes = [];
    if (req.request) {
      const md = path.join(root, req.request);
      if (!fs.existsSync(md)) notes.push({level: 'FAIL', text: `request file missing: ${req.request}`});
      else {
        const known = new Set(inv.assets.map(a => path.basename(a.path)));
        const re = new RegExp(`(${prefix})?\\b([a-z]+\\d{2}(?:_[a-z0-9_-]+)?\\.(?:png|jpe?g|webp|svg))`, 'g');
        const seen = new Set(), bare = [];
        for (const m of fs.readFileSync(md, 'utf8').matchAll(re)) {
          const full = prefix + m[2];
          if (seen.has(full + !!m[1])) continue;
          seen.add(full + !!m[1]);
          if (!known.has(full)) notes.push({level: 'ISSUE', text: `request names ${m[0]}, no such file in the inventory`});
          else if (!m[1] && inv.assets.some(a => a.request === ar && path.basename(a.path) === full)) bare.push(m[2]);
        }
        if (bare.length) notes.push({level: 'ISSUE', text: `request writes ${bare.length} file name(s) without the ${prefix} prefix: ${bare.slice(0, 3).join(', ')}${bare.length > 3 ? ' …' : ''}`});
      }
    }
    for (const s of inv.assets.filter(a => a.request === ar && a.role !== 'archive')) {
      const abs = path.join(root, s.path), rec = recs.get(s.path);
      const row = {id: s.id, path: s.path, version: s.version, versionStatus: s.versionStatus, listed: s.listed !== false, spec: s.width ? `${s.width}x${s.height}` : 'size n/a', alpha: s.alpha};
      if (!fs.existsSync(abs)) {
        row.result = s.status === 'pending' ? 'PENDING' : 'FAIL';
        row.fails = row.result === 'FAIL' ? [`listed in the inventory${rec ? ' and ' + rec.src : ''} but the file is missing`] : [];
        row.issues = [];
      } else {
        Object.assign(row, checkFile(abs, s, prefix, rec));
        if (rec?.archive && rec.nativeSha && rec.nativeSha !== rec.sha256) {
          const members = zipShas(rec.archive.startsWith(game + '/') ? rec.archive : `${game}/${rec.archive}`);
          const hit = members?.get(rec.nativeSha.toLowerCase());
          if (!members) row.fails.push(`native: archive ${path.basename(rec.archive)} missing`);
          else if (!hit) row.fails.push(`native: no member of ${path.basename(rec.archive)} has the recorded native SHA-256`);
          else {
            row.nativeVerified = true;
            const ni = readImageInfo(hit.data);
            if (rec.native && ni.width && (ni.width !== rec.native[0] || ni.height !== rec.native[1])) row.issues.push(`native: ${hit.name} is ${ni.width}x${ni.height}, record says ${rec.native.join('x')}`);
          }
        }
        row.result = row.fails.length ? 'FAIL' : row.issues.length ? 'ISSUE' : 'PASS';
      }
      rows.push(row);
    }
    const nv = rows.filter(r => r.nativeVerified).length;
    if (nv) notes.push({level: 'INFO', text: `native originals: ${nv} found in their archives by recorded SHA-256`});
    reports.push({ar, title: req.title, folders: req.folders, rows, notes});
  }
  // folder-level checks, once per run
  const folderNotes = [], listed = new Set(inv.assets.map(a => a.path));
  const texts = [...(inv.records || []), ...Object.values(inv.requests).map(r => r.request).filter(Boolean)]
    .map(f => path.join(root, f)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const folders = [...new Set(ids.flatMap(id => inv.requests[id]?.folders || []))];
  let guarded = 0;
  for (const folder of folders) {
    for (const abs of walkFiles(path.join(root, folder))) {
      const rel = path.relative(root, abs).split(path.sep).join('/');
      if (!listed.has(rel)) folderNotes.push({level: 'ISSUE', text: `unlisted file in a delivery folder: ${rel}`});
    }
    for (const a of inv.assets.filter(a => a.sha256 && a.path.startsWith(folder))) {
      const abs = path.join(root, a.path);
      if (!fs.existsSync(abs)) folderNotes.push({level: 'FAIL', text: `overwrite guard: recorded file deleted or moved: ${a.path}`});
      else if (sha256(fs.readFileSync(abs)) !== a.sha256) folderNotes.push({level: 'FAIL', text: `overwrite guard: ${a.path} changed since it was recorded`});
      else guarded++;
      if (a.role === 'archive' && !texts.includes(path.basename(a.path))) folderNotes.push({level: 'ISSUE', text: `archive not referenced by any delivery record or request: ${a.path}`});
    }
    for (const t of (git ? gitTouched(root, folder) : null) || []) if (/\.(png|jpe?g|webp|svg|zip)$/i.test(t))
      folderNotes.push({level: 'FAIL', text: `overwrite guard (git): ${t} was modified or deleted after it was added`});
  }
  for (const [p, r] of recs) if (folders.some(f => p.startsWith(f)) && !fs.existsSync(path.join(root, p))) folderNotes.push({level: 'FAIL', text: `${r.src} lists ${p}, file missing`});
  if (guarded) folderNotes.push({level: 'INFO', text: `overwrite guard: ${guarded} recorded files unchanged (sha256${git ? ' + git history' : ''})`});
  for (const o of inv.outsideFolders || []) {
    const files = walkFiles(path.join(root, o.path));
    if (files.length) folderNotes.push({level: 'ISSUE', text: `outside delivery folders: ${o.path} (${files.length} files, ${(files.reduce((s, f) => s + fs.statSync(f).size, 0) / 1048576).toFixed(1)} MB): ${o.rule}`});
  }
  return {game, inventory: invRel, reports, folderNotes};
}

// ---------- CLI ----------
function main(argv) {
  const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const root = path.resolve(opt('--root') || path.join(scriptDir, '../../..'));
  const game = opt('--game') || path.basename(path.resolve(scriptDir, '../..'));
  if (opt('--scan')) {
    for (const f of fs.readdirSync(opt('--scan')).filter(f => IMAGE_EXT.test(f)).sort()) {
      const buf = fs.readFileSync(path.join(opt('--scan'), f)), info = readImageInfo(buf);
      console.log(JSON.stringify({file: f, format: info.format, width: info.width, height: info.height, alphaChannel: !!info.alphaChannel, bytes: buf.length, sha256: sha256(buf)}));
    }
    return 0;
  }
  const ar = opt('--ar');
  if (!ar) { console.error('Usage: check-delivery.mjs --ar AR-030[,AR-031|all] [--json out.json] [--strict] [--no-git] [--quiet] | --scan <dir>'); return 2; }
  const quiet = argv.includes('--quiet');
  const res = runCheck({root, game, ars: ar.split(',').map(s => s.trim()), git: !argv.includes('--no-git')});
  const total = {PASS: 0, ISSUE: 0, FAIL: 0, PENDING: 0};
  console.log(`Art delivery check: ${game}  (spec: ${res.inventory})`);
  for (const r of res.reports) {
    if (r.error) { console.log(`FAIL ${r.error}`); total.FAIL++; continue; }
    const t = {PASS: 0, ISSUE: 0, FAIL: 0, PENDING: 0};
    for (const row of r.rows) t[row.result]++;
    for (const n of r.notes) if (t[n.level] !== undefined) t[n.level]++;
    Object.keys(t).forEach(k => { total[k] += t[k]; });
    console.log(`\n${r.ar} ${r.title}: ${r.rows.length} files  pass ${t.PASS}, issue ${t.ISSUE}, fail ${t.FAIL}, pending ${t.PENDING}`);
    for (const row of r.rows) {
      if (quiet && row.result === 'PASS') continue;
      const tag = `v${row.version}${row.versionStatus !== 'current' ? ' ' + row.versionStatus : ''}${row.listed ? '' : ' extra'}`;
      const got = row.width ? ` got ${row.width}x${row.height}${row.alphaChannel ? '+a' : ''}` : '';
      console.log(`  ${row.result.padEnd(7)} ${path.basename(row.path).padEnd(48)} [${tag}] want ${row.spec} alpha:${row.alpha}${got}`);
      for (const f of row.fails || []) console.log(`          x ${f}`);
      for (const i of row.issues || []) console.log(`          ! ${i}`);
    }
    for (const n of r.notes) if (!quiet || n.level !== 'INFO') console.log(`  ${n.level.padEnd(7)} ${n.text}`);
  }
  console.log('\nFolders');
  for (const n of res.folderNotes) { if (total[n.level] !== undefined) total[n.level]++; console.log(`  ${n.level.padEnd(7)} ${n.text}`); }
  console.log(`\nTOTAL pass ${total.PASS}, issue ${total.ISSUE}, fail ${total.FAIL}, pending ${total.PENDING}`);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({...res, total}, null, 2));
  if (total.FAIL) return 1;
  return argv.includes('--strict') && (total.PENDING || total.ISSUE) ? 3 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
