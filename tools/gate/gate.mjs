#!/usr/bin/env node
// Central gate: runs every module's registered self-checks for one game and reports
// PASS / FAIL / NO-CHECK per module. A module with no automated check never counts as passed.
// Usage: node tools/gate/gate.mjs --game 02_brave_guy [--module 05,08] [--json out.json]
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const game = opt('--game');
if (!game) { console.error('Usage: node tools/gate/gate.mjs --game <NN_game> [--module 05,08] [--json out.json]'); process.exit(2); }
const regPath = path.join(root, game, 'tools', 'gate.json');
if (!fs.existsSync(regPath)) { console.error('No gate registry: ' + path.relative(root, regPath)); process.exit(2); }
const reg = JSON.parse(fs.readFileSync(regPath, 'utf8'));
const only = opt('--module')?.split(',').map(s => s.trim().padStart(2, '0'));

const results = [];
for (const [id, mod] of Object.entries(reg.modules).sort((a, b) => a[0].localeCompare(b[0]))) {
  if (only && !only.includes(id)) continue;
  const checks = mod.checks || [];
  const rows = [];
  for (const c of checks) {
    const t0 = Date.now();
    const r = spawnSync(c.cmd, {cwd: root, shell: true, encoding: 'utf8', timeout: (c.timeoutSec || 180) * 1000});
    const out = (r.stdout || '') + (r.stderr || '');
    const failLines = out.split('\n').filter(l => /^not ok|AssertionError|Error:/.test(l)).slice(0, 4);
    rows.push({id: c.id, ok: r.status === 0, exit: r.status, ms: Date.now() - t0, detail: failLines});
  }
  const status = !checks.length ? 'NO-CHECK' : rows.every(r => r.ok) ? 'PASS' : 'FAIL';
  results.push({id, name: mod.name, owner: mod.owner, status, passed: rows.filter(r => r.ok).length, total: rows.length, rows, manual: mod.manual || []});
}

const icon = {PASS: 'PASS    ', FAIL: 'FAIL    ', 'NO-CHECK': 'NO-CHECK'};
console.log(`Gate: ${game}  (${new Date().toISOString()})`);
for (const m of results) {
  console.log(`${icon[m.status]} ${m.id} ${m.name}  [${m.owner}]  ${m.total ? m.passed + '/' + m.total : 'no automated check'}`);
  for (const r of m.rows.filter(r => !r.ok)) console.log(`         x ${r.id} (exit ${r.exit})${r.detail.length ? ': ' + r.detail.join(' | ').slice(0, 220) : ''}`);
  if (m.manual.length) console.log(`         manual: ${m.manual.length} item(s) need evidence outside this script`);
}
// Artbook delivery may trail a gameplay hotfix. Surface the pending list on
// every full gate, independently of the existing module pass/fail status.
if (!only && fs.existsSync(path.join(root, 'tools', 'artbook', game + '.json'))) {
  const report = spawnSync('python3', ['tools/artbook/sync.py', '--game', game], {
    cwd:root, encoding:'utf8', timeout:30000
  });
  if (report.status === 0) console.log('[game-artbook]\n' + report.stdout.trim());
  else console.warn('[game-artbook] 無法核對設定集，交接須列待確認', report.error?.message ?? report.stderr?.trim());
}
const all = results.every(m => m.status === 'PASS');
console.log(all ? 'GATE PASS: every module passed its automated checks.' : 'GATE NOT PASSED: ' + results.filter(m => m.status !== 'PASS').map(m => m.id + ' ' + m.status).join(', '));
const json = opt('--json');
if (json) fs.writeFileSync(json, JSON.stringify({game, time: new Date().toISOString(), pass: all, modules: results}, null, 2));
process.exit(all ? 0 : 1);
