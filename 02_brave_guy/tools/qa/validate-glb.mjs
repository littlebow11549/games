#!/usr/bin/env node
// Validate delivered GLB models against the game's asset spec before integration.
// Usage: node tools/qa/validate-glb.mjs <file.glb|dir> [--max-tris 3000] [--size 1.6x1.2x3.2]
//        [--tolerance 0.25] [--max-texture 1024] [--max-materials 1] [--rigged|--static]
// Size is width(X) x height(Y) x depth(Z) in metres; checked with the given relative tolerance.
// Exit 1 when any file fails. No dependencies.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const target = args.find(a => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--')) || '';
const maxTris = +opt('max-tris', 3000);
const size = opt('size', '')?.split('x').map(Number);
const tolerance = +opt('tolerance', .25);
const maxTexture = +opt('max-texture', 1024);
const maxMaterials = +opt('max-materials', 1);
const rig = args.includes('--rigged') ? true : args.includes('--static') ? false : null;

export function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;
  return { json, bin: buf.subarray(binStart) };
}

const mul = (a, b) => { const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function local(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], [sx, sy, sz] = node.scale || [1, 1, 1], [tx, ty, tz] = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

function imageSize(bytes, mime) {
  if (mime === 'image/png' || bytes.readUInt32BE(0) === 0x89504e47) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let i = 2; i < bytes.length;) { const len = bytes.readUInt16BE(i + 2); if (bytes[i + 1] >= 0xc0 && bytes[i + 1] <= 0xc2) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]; i += 2 + len; }
  }
  if (bytes.toString('ascii', 8, 12) === 'WEBP') {
    const kind = bytes.toString('ascii', 12, 16);
    if (kind === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const b = bytes.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
    if (kind === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  }
  return null;
}

export function inspect(buf) {
  const { json, bin } = parseGlb(buf);
  let tris = 0; const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const visit = (idx, parent) => {
    const node = json.nodes[idx], m = mul(parent, local(node));
    if (node.mesh != null) for (const p of json.meshes[node.mesh].primitives) {
      const pos = json.accessors[p.attributes.POSITION];
      tris += (p.indices != null ? json.accessors[p.indices].count : pos.count) / 3;
      if (pos.min && pos.max) for (const cx of [0, 1]) for (const cy of [0, 1]) for (const cz of [0, 1]) {
        const v = apply(m, [cx ? pos.max[0] : pos.min[0], cy ? pos.max[1] : pos.min[1], cz ? pos.max[2] : pos.min[2]]);
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); }
      }
    }
    for (const c of node.children || []) visit(c, m);
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const n of json.scenes[json.scene || 0].nodes) visit(n, I);
  const textures = (json.images || []).map(img => {
    if (img.bufferView == null) return { name: img.uri || img.name, size: null };
    const bv = json.bufferViews[img.bufferView];
    return { name: img.name || `image${img.bufferView}`, size: imageSize(bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength), img.mimeType) };
  });
  return { tris: Math.round(tris), min, max, dims: max.map((v, k) => v - min[k]), materials: (json.materials || []).length,
    textures, skins: (json.skins || []).length, animations: (json.animations || []).map(a => a.name) };
}

export function check(info, spec) {
  const issues = [];
  const r = v => +v.toFixed(2);
  if (info.tris > spec.maxTris) issues.push(`triangles ${info.tris} > ${spec.maxTris}`);
  if (info.materials > spec.maxMaterials) issues.push(`materials ${info.materials} > ${spec.maxMaterials}`);
  for (const t of info.textures) if (t.size && Math.max(...t.size) > spec.maxTexture) issues.push(`texture ${t.name} ${t.size.join('x')} > ${spec.maxTexture}`);
  if (Math.abs(info.min[1]) > Math.max(.02, info.dims[1] * .03)) issues.push(`base not on floor (min Y ${r(info.min[1])})`);
  const cx = (info.min[0] + info.max[0]) / 2, cz = (info.min[2] + info.max[2]) / 2;
  if (Math.abs(cx) > info.dims[0] * .1 || Math.abs(cz) > info.dims[2] * .1) issues.push(`origin not centred (X ${r(cx)}, Z ${r(cz)})`);
  if (spec.size?.length === 3) spec.size.forEach((want, k) => {
    if (want > 0 && Math.abs(info.dims[k] - want) / want > spec.tolerance) issues.push(`${'XYZ'[k]} size ${r(info.dims[k])} m, expected ${want} ±${spec.tolerance * 100}%`);
  });
  if (spec.rig === true && !info.skins) issues.push('expected a skeleton');
  if (spec.rig === false && info.skins) issues.push('unexpected skeleton on a static prop');
  return issues;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!target) { console.error('usage: validate-glb.mjs <file.glb|dir> [--max-tris N] [--size WxHxD]'); process.exit(2); }
  const files = (await stat(target)).isDirectory() ? (await readdir(target)).filter(f => f.endsWith('.glb')).map(f => join(target, f)) : [target];
  let failed = false;
  for (const file of files) {
    try {
      const info = inspect(await readFile(file));
      const issues = check(info, { maxTris, size, tolerance, maxTexture, maxMaterials, rig });
      failed ||= issues.length > 0;
      console.log(`${issues.length ? 'FAIL' : 'PASS'} ${basename(file)}  tris ${info.tris}  size ${info.dims.map(v => v.toFixed(2)).join('x')} m  materials ${info.materials}  textures ${info.textures.map(t => t.size?.join('x') || '?').join(',') || '-'}  skins ${info.skins}`);
      for (const i of issues) console.log('  - ' + i);
    } catch (e) { failed = true; console.log(`FAIL ${basename(file)}  ${e.message}`); }
  }
  process.exit(failed ? 1 : 0);
}
