import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {toolboxProblems} from './toolbox-check.mjs';

const row = (tool, decision = '不採用', reason = '這款是手機網頁遊戲', use = '') => `| ${tool} | ${decision} | ${reason} | ${use} |`;
const plan = rows => '# PLAN\n\n## 工具箱選用\n\n| 工具 | 決定 | 原因 | 用在哪、怎麼驗 |\n|---|---|---|---|\n' + rows.join('\n') + '\n\n## 預算\n';
const full = ['工作室範本', 'Unreal', 'Blender', 'Audio2Face', 'ACE-Step'].map(t => row(t));

test('a complete table passes', () => {
  assert.deepEqual(toolboxProblems(plan(full)), []);
  assert.deepEqual(toolboxProblems(plan(full).replaceAll('\n', '\r\n')), []);
});
test('a missing section, row, decision, reason or use is reported', () => {
  assert.match(toolboxProblems('# PLAN')[0], /缺少/);
  assert.match(toolboxProblems(plan(full.slice(1)))[0], /工作室範本/);
  const swap = r => toolboxProblems(plan([...full.slice(0, 4), r]));
  assert.match(swap(row('ACE-Step', ''))[0], /決定/);
  assert.match(swap(row('ACE-Step', '不採用', '不需要'))[0], /原因/);
  assert.match(swap(row('ACE-Step', '採用', '需要三首試聽草稿'))[0], /怎麼驗/);
  assert.deepEqual(swap(row('ACE-Step', '採用', '需要三首試聽草稿', '選單曲，使用者試聽')), []);
});
test('the command fails for a game without a plan', () => {
  const run = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL('toolbox-check.mjs', import.meta.url)), ...a], {encoding: 'utf8'});
  assert.equal(run('--game', '99_missing').status, 1);
  assert.equal(run().status, 2);
});
