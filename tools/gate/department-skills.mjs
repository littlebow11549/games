// Read-only. The production table is the single source of department assignments.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => readFileSync(resolve(root, path), 'utf8').replaceAll('\r\n', '\n');
const list = dir => readdirSync(resolve(root, dir));
const external = new Set(['character-motion-rabbit', 'design:accessibility-review', 'design:design-critique', 'design:ux-copy']);
const skillPath = id => '.claude/skills/' + id + '/SKILL.md';
function routes() {
  const table = read('docs/GAME_DEV_PROCESS.md').split('<a id="department-skills"></a>')[1]?.split('\n### 3.3')[0];
  if (!table) throw Error('缺少製作流程 §3.2');
  const rows = [];
  for (const line of table.split('\n').filter(l => /^\| [①-⑭審冊] \|/.test(l))) {
    const [, number, role, title, main, phaser] = line.split('|').map(s => s.trim());
    const id = number === '審' ? 'director' : number === '冊' ? 'artbook' : String(number.charCodeAt(0) - 0x245f).padStart(2,'0');
    if (!/^(game-[a-z-]+|central-plan|central-release)$/.test(role) ||
        rows.some(r => r.id === id || r.role === role)) throw Error('部門重複或格式錯誤 ' + role);
    const names = [...(main + ' ' + phaser).matchAll(/`([a-z][a-z0-9:-]*)`/g)].map(m => m[1]);
    const skills = [...new Set(names.filter(n => !external.has(n)))];
    if (!skills.length) throw Error('未配置技能 ' + role);
    rows.push({id, role, title, main, phaser, skills});
  }
  return rows;
}

function check(row) {
  const central = row.role.startsWith('central-');
  const entry = central ? skillPath('game-workflow') : '.claude/agents/' + row.role + '.md';
  if (!read(entry).includes('department-skills.mjs ' + (central ? row.id : row.role) + '`'))
    throw Error(entry + ' 缺少對應的開工前檢查');
  for (const key of row.skills) {
    const doc = read(skillPath(key));
    const [, header, body] = doc.split(/^---[ \t]*$/m);
    if (!body?.trim() || !/^name: +\S/m.test(header) || !/^description: +\S/m.test(header))
      throw Error(skillPath(key) + ' 缺少技能名稱、用途或內文');
  }
}

try {
  const rows = routes();
  const arg = process.argv[2];
  if (arg === '--check') {
    if (rows.length !== 16 || !rows.some(r => r.id === 'artbook' && r.role === 'game-artbook') || !rows.some(r => r.id === 'director' && r.role === 'game-director') ||
        !rows.some(r => r.id === '01' && r.role === 'central-plan') ||
        !rows.some(r => r.id === '14' && r.role === 'central-release')) throw Error('請核對 14 個模塊、設定集同步部與總監');
    rows.forEach(check);
    const used = new Set(rows.flatMap(r => r.skills));
    for (const file of list('.claude/agents').filter(f => /^game-.*\.md$/.test(f)))
      if (!rows.some(r => r.role + '.md' === file)) throw Error('未分配部門 ' + file);
    for (const dir of list('.claude/skills').filter(d => !d.startsWith('.')))
      if (!used.has(dir)) throw Error('未分配技能 ' + dir);
    // Production checkout uses the full archive check. Isolated table tests have no Git index.
    if (existsSync(resolve(root, '.git'))) {
      execFileSync('python3', ['game-library/library.py', 'check'], {cwd: root, stdio: 'inherit'});
    }
    console.log('14 個模塊、設定集同步部與遊戲總監，' + used.size + ' 個技能。已檢查對應、入口及文件結構。');
  } else {
    const row = rows.find(r => r.role === arg || r.id === arg);
    if (!row) throw Error('請指定 01–14、部門名（如 game-combat）、game-director 或 --check');
    console.log(row.role, row.title, '\n主流程', row.main, '\nPhaser', row.phaser);
    check(row);
    const library = JSON.parse(read('game-library/catalog.json'));
    const mapped = library.skills.filter(s => s.roles.includes(row.role));
    if (mapped.length !== row.skills.length || mapped.some(s => !row.skills.includes(s.name)))
      throw Error('技能庫與部門表不同步，請重建 catalog.json');
    console.log('共用技能庫 game-library/BROWSE.md · 收件', library.records.length, '· 參考', library.references.length);
    for (const ref of library.references.filter(r => r.role === row.role))
      console.log('研究原文', ref.path, ref.tags);
    console.log('LIB-02～10 game-library/ADOPTION.md · game-library/USAGE.md　按工單主動採用，未用記原因，交接附證據。');
    if (row.role === 'central-release' || row.role === 'game-qa')
      console.log('LIB-09 發版前執行 --check，按工單核對實作、評測、正式入口與驗收，缺證據標待驗。');
    if (row.role === 'central-plan')
      console.log('鐵則 22 新遊戲或大改版先調用工具箱 https://github.com/littlebow11549/skill-library/blob/main/skills/game-toolbox/SKILL.md\n填 PLAN.md「工具箱選用」後執行 node tools/gate/toolbox-check.mjs --game NN_game');
    const query = process.argv.slice(3).join(' ');
    const lookup = query ? ['find', '--', query] : ['department', row.role];
    execFileSync('python3', ['game-library/library.py', ...lookup], {cwd: root, stdio: 'inherit'});
    console.log('先讀共用技能庫守則與查表 https://github.com/littlebow11549/skill-library');
    console.log('候選文件（外部技能另查）\n' + row.skills.map(skillPath).join('\n'));
    console.log('開工前逐份閱讀適用文件。記錄引擎、工具可用性、擬用步驟和略過原因。交件附實際證據。');
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
