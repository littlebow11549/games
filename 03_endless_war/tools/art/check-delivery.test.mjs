// Self-test for check-delivery.mjs with synthetic files: node --test 03_endless_war/tools/art/check-delivery.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {readImageInfo, decodePng, analyzePixels, checkName, readZip, runCheck} from './check-delivery.mjs';

const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]), crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
};
// RGBA or RGB 8-bit PNG; px(x, y) -> [r, g, b, a]
function png(w, h, px, rgba = true) {
  const ch = rgba ? 4 : 3, rows = [];
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * ch);
    for (let x = 0; x < w; x++) px(x, y).slice(0, ch).forEach((v, c) => { row[1 + x * ch + c] = v; });
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = rgba ? 6 : 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}
const checker = (x, y) => ((x >> 4) + (y >> 4)) & 1 ? [204, 204, 204, 255] : [255, 255, 255, 255];
const logo = (x, y) => Math.hypot(x - 150, y - 100) < 60 ? [200, 140, 40, 255] : [0, 0, 0, 0];
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

test('PNG and JPEG headers', () => {
  const i = readImageInfo(png(300, 200, logo));
  assert.deepEqual([i.format, i.width, i.height, i.alphaChannel], ['png', 300, 200, true]);
  const sof = Buffer.from([0xff, 0xc0, 0, 17, 8, 0x07, 0x80, 0x04, 0x38, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0]), sof, Buffer.from([0xff, 0xd9])]);
  const j = readImageInfo(jpg);
  assert.deepEqual([j.format, j.width, j.height], ['jpg', 1080, 1920]);
});

test('checkerboard is detected, real alpha and plain art are not', () => {
  assert.ok(analyzePixels(decodePng(png(300, 300, checker, false))).checker.corners >= 2);
  const a = analyzePixels(decodePng(png(300, 200, logo)));
  assert.equal(a.checker.corners, 0);
  assert.ok(a.borderClearRatio > 0.99 && a.nonOpaqueRatio > 0.5);
  const grad = analyzePixels(decodePng(png(300, 300, (x, y) => [x % 256, y % 256, 90, 255], false)));
  assert.equal(grad.checker.corners, 0);
});

test('naming rule', () => {
  assert.equal(checkName('endless_war_sheet01_weiyan_v2.png', 'endless_war_'), null);
  assert.match(checkName('endless_war_spirit_cast04_zheng.png', 'endless_war_'), /category/);
  assert.match(checkName('weiyan.png', 'endless_war_'), /prefix/);
  assert.match(checkName('endless_war_Sheet01_a.png', 'endless_war_'), /lowercase/);
});

test('zip members are read', () => {
  const data = Buffer.from('hello'), comp = zlib.deflateRawSync(data), name = Buffer.from('a.txt');
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(comp.length, 18); local.writeUInt16LE(name.length, 26);
  const cen = Buffer.alloc(46); cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(8, 10); cen.writeUInt32LE(comp.length, 20); cen.writeUInt16LE(name.length, 28);
  const head = Buffer.concat([local, name, comp]), dir = Buffer.concat([cen, name]);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(head.length, 16);
  const [m] = readZip(Buffer.concat([head, dir, end]));
  assert.equal(m.name, 'a.txt'); assert.equal(m.data.toString(), 'hello');
});

test('end to end: pass, fake transparency, size, record hash and overwrite guard', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'art-check-')), game = '99_test', dir = `${game}/assets/source/pic/branding/`;
  fs.mkdirSync(path.join(root, dir), {recursive: true}); fs.mkdirSync(path.join(root, game, 'assets/records'), {recursive: true});
  const good = png(300, 200, logo), fake = png(300, 300, checker, false), small = png(100, 100, logo);
  fs.writeFileSync(path.join(root, dir, 'tt_logo01_good.png'), good);
  fs.writeFileSync(path.join(root, dir, 'tt_logo02_fake.png'), fake);
  fs.writeFileSync(path.join(root, dir, 'tt_logo03_small.png'), small);
  fs.writeFileSync(path.join(root, dir, 'tt_logo04_changed.png'), good);
  fs.writeFileSync(path.join(root, game, 'assets/records/d.csv'), `request,png,delivery_width,delivery_height,delivery_sha256\nAR-1,${dir}tt_logo01_good.png,300,200,${sha(good)}\nAR-1,${dir}tt_logo03_small.png,100,100,${'0'.repeat(64)}\n`);
  const e = (f, w, h, more = {}) => ({id: 'x.' + f, path: dir + f, request: 'AR-1', version: 1, versionStatus: 'current', width: w, height: h, alpha: 'required', source: 'GPT', ...more});
  fs.writeFileSync(path.join(root, game, 'assets/records/tt_asset-inventory.json'), JSON.stringify({prefix: 'tt_', records: [`${game}/assets/records/d.csv`],
    requests: {'AR-1': {title: 't', request: null, folders: [dir]}},
    assets: [e('tt_logo01_good.png', 300, 200), e('tt_logo02_fake.png', 300, 300), e('tt_logo03_small.png', 300, 200),
      e('tt_logo04_changed.png', 300, 200, {sha256: 'f'.repeat(64)}), e('tt_logo05_todo.png', 300, 200, {status: 'pending'})]}));
  const rows = Object.fromEntries(runCheck({root, game, ars: ['AR-1'], git: false}).reports[0].rows.map(r => [path.basename(r.path), r]));
  assert.equal(rows['tt_logo01_good.png'].result, 'PASS');
  assert.ok(rows['tt_logo02_fake.png'].fails.some(f => /fake transparency/.test(f)));
  assert.ok(rows['tt_logo02_fake.png'].fails.some(f => /no alpha channel/.test(f)));
  assert.ok(rows['tt_logo03_small.png'].issues.some(f => /size.*documented/.test(f)), 'size deviation documented in the CSV is an ISSUE');
  assert.ok(rows['tt_logo03_small.png'].fails.some(f => /sha256/.test(f)));
  assert.ok(rows['tt_logo04_changed.png'].fails.some(f => /overwrite/.test(f)));
  assert.equal(rows['tt_logo05_todo.png'].result, 'PENDING');
  fs.rmSync(root, {recursive: true, force: true});
});
