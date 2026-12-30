import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, readdirSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cli = 'tools/gate/department-skills.mjs';
const run = (arg, cwd = root) => spawnSync(process.execPath, [cli, arg], {cwd, encoding: 'utf8'});

test('production table covers the repository and each entry point resolves', () => {
  const result = run('--check');
  assert.equal(result.status, 0, result.stderr);
  for (let n = 1; n <= 14; n++) {
    const byId = run(String(n).padStart(2, '0'));
    assert.equal(byId.status, 0, byId.stderr);
    assert.equal(run(byId.stdout.split(' ')[0]).stdout, byId.stdout);
  }
  assert.equal(run('game-director').status, 0);
  assert.match(run('game-artbook').stdout, /create-game-assets/);
  assert.notEqual(run('unknown').status, 0);
});

test('departments recall prior use even without search terms', () => {
  assert.match(run('game-vfx').stdout, /T03 視覺特效/);
  assert.match(run('central-release').stdout, /LIB-09/);
  assert.match(run('central-plan').stdout, /game-toolbox/);
});

test('conditional skills reach the relevant departments', () => {
  for (const [role, skill] of [
    ['game-scene','godot-voxel'], ['game-scene','recast-navigation'],
    ['game-combat','recast-navigation'], ['game-character','ozz-animation'],
    ['game-vfx','effekseer'], ['game-ui','phaser-graphics-and-shapes'],
  ]) assert.ok(run(role).stdout.includes('.claude/skills/' + skill + '/SKILL.md'));
});

test('missing files, orphaned skills and omitted checks are reported', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'department-check-'));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  const copy = file => cpSync(join(root,file), join(cwd,file), {recursive:true});
  for (const file of [cli, 'docs/GAME_DEV_PROCESS.md', '.claude/agents']) copy(file);
  const dir = join(cwd,'.claude/skills');
  for (const id of readdirSync(join(root,'.claude/skills')).filter(d => !d.startsWith('.'))) {
    copy('.claude/skills/' + id + '/SKILL.md');
  }
  assert.equal(run('--check',cwd).status,0);
  mkdirSync(join(dir,'unmapped'));
  writeFileSync(join(dir,'unmapped/SKILL.md'),'test');
  assert.match(run('--check',cwd).stderr,/未分配技能 unmapped/);
  rmSync(join(dir,'unmapped'),{recursive:true});
  rmSync(join(dir,'effekseer/SKILL.md'));
  assert.match(run('--check',cwd).stderr,/effekseer/);
  writeFileSync(join(cwd,'.claude/agents/game-qa.md'),'# QA');
  assert.match(run('game-qa',cwd).stderr,/缺少對應/);
});
