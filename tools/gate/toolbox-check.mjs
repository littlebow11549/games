#!/usr/bin/env node
// 鐵則第 22 條：新遊戲的 PLAN.md 必須逐項寫明五款工具的決定與原因。
// Usage: node tools/gate/toolbox-check.mjs --game NN_game
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const TOOLS = ['工作室範本', 'Unreal', 'Blender', 'Audio2Face', 'ACE-Step'];
const DECISIONS = ['採用', '不採用', '待條件'];

export function toolboxProblems(plan) {
  const section = plan.replaceAll('\r\n', '\n').split(/^## 工具箱選用[ \t]*$/m)[1]?.split(/^## /m)[0];
  if (!section) return ['PLAN.md 缺少「## 工具箱選用」'];
  const rows = section.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
  return TOOLS.flatMap(tool => {
    const found = rows.filter(r => r[0] === tool);
    if (found.length !== 1) return [`${tool}：需要剛好一列，目前 ${found.length} 列`];
    const [, decision, reason = '', use = ''] = found[0], out = [];
    if (!DECISIONS.includes(decision)) out.push(`${tool}：決定要填 ${DECISIONS.join('／')}`);
    if (reason.length < 6 || /^(不需要|不適用|無)[。.]?$/.test(reason)) out.push(`${tool}：原因要寫這款遊戲的理由`);
    if (decision === '採用' && !use) out.push(`${tool}：採用時要寫用在哪、怎麼驗`);
    return out;
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const game = process.argv[process.argv.indexOf('--game') + 1];
  if (!process.argv.includes('--game') || !/^[\w-]+$/.test(game ?? '')) {
    console.error('用法：node tools/gate/toolbox-check.mjs --game NN_game');
    process.exit(2);
  }
  const plan = resolve(fileURLToPath(new URL('../../', import.meta.url)), game, 'PLAN.md');
  const problems = existsSync(plan) ? toolboxProblems(readFileSync(plan, 'utf8')) : [game + '/PLAN.md 不存在'];
  if (problems.length) {
    console.error('工具箱選用未完成（鐵則第 22 條），不得進入設計：\n- ' + problems.join('\n- '));
    console.error('表格與判斷方式：https://github.com/littlebow11549/skill-library/blob/main/skills/game-toolbox/SKILL.md');
    process.exit(1);
  }
  console.log('工具箱選用已填齊。');
}
