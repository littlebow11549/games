#!/usr/bin/env node
// Dungeon depth check: validates a level's room graph and design brief before any art
// is requested. It enforces a structural floor (sandbox rooms, loops, branches, an
// objective before the exit, no soft-lock, a paced tension curve) and, across a game's
// levels, that no two levels share a layout. It cannot judge whether a design is good;
// that is reviewed against the design brief. Optionally renders the SVG layout that is
// attached to the art request as the base for the master image.
// Usage: node tools/gate/dungeon-check.mjs <file.dungeon.json|dir> [--svg out.svg] [--json]
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_RULES = {
  minRooms: 8, minSandbox: 5, sandboxMinSide: 8, minLoops: 2, minJunctions: 2,
  minGateKeys: 1, minOptionalShare: 0.3, maxDeadEndShare: 0.25, minCriticalRooms: 5,
};
const SANDBOX = new Set(['combat', 'objective', 'gauntlet', 'hub', 'boss']);
const DEAD_END_OK = new Set(['start', 'loot', 'vault', 'secret', 'boss', 'exit']);
const PASSAGE = new Set(['junction', 'corridor']);
export const DESIGN_FIELDS = ['role', 'objective', 'structure', 'guidance', 'signature'];

// Port of the level-design skill's pacing check: open with a teach beat, no more than
// two high-intensity beats in a row, and a rest beat right before the climax.
export function pacingProblems(beats, high = 0.7, maxHighRun = 2) {
  const out = []; let run = 0;
  beats.forEach((b, i) => {
    run = b.intensity >= high ? run + 1 : 0;
    if (run > maxHighRun) out.push(`pacing: ${b.room} is the ${run}th high-intensity beat in a row`);
    if (b.type === 'climax' && (i === 0 || beats[i - 1].type !== 'rest')) out.push(`pacing: no rest beat right before the climax at ${b.room}`);
  });
  if (beats.length && beats[0].type !== 'teach') out.push(`pacing: the level does not open with a teach beat (${beats[0].room})`);
  return out;
}

export function checkDungeon(d) {
  const rules = {...DEFAULT_RULES, ...(d.rules || {})};
  const problems = [];
  const rooms = new Map((d.rooms || []).map(r => [r.id, r]));
  const links = d.links || [];
  for (const l of links) for (const k of ['a', 'b']) if (!rooms.has(l[k])) problems.push(`link references unknown room "${l[k]}"`);
  if (!rooms.has(d.start)) problems.push(`start room "${d.start}" missing`);
  if (!rooms.has(d.goal)) problems.push(`goal room "${d.goal}" missing`);
  if (problems.length) return {pass: false, problems, stats: {}};

  // Directed exits as the player can use them; links are two-way unless oneWay.
  const exits = new Map([...rooms.keys()].map(id => [id, []]));
  for (const l of links) {
    const needs = [].concat(l.needs || []);
    exits.get(l.a).push({to: l.b, needs});
    if (!l.oneWay) exits.get(l.b).push({to: l.a, needs});
  }
  // State search over (room, held keys); keys are never consumed.
  const key = (room, held) => room + '|' + [...held].sort().join(',');
  const grantsOf = r => [].concat(rooms.get(r).grants || []);
  const startHeld = new Set(grantsOf(d.start));
  const states = new Map(); const prev = new Map(); const succ = new Map();
  const queue = [[d.start, startHeld]];
  states.set(key(d.start, startHeld), [d.start, startHeld]);
  while (queue.length) {
    const [room, held] = queue.shift();
    const id = key(room, held); succ.set(id, []);
    for (const e of exits.get(room)) {
      if (!e.needs.every(n => held.has(n))) continue;
      const next = new Set([...held, ...grantsOf(e.to)]);
      const nid = key(e.to, next);
      succ.get(id).push(nid);
      if (!states.has(nid)) { states.set(nid, [e.to, next]); prev.set(nid, id); queue.push([e.to, next]); }
    }
  }
  const goalStates = [...states.keys()].filter(s => states.get(s)[0] === d.goal);
  if (!goalStates.length) problems.push(`goal "${d.goal}" is unreachable with the keys the player can obtain (soft-lock)`);
  // Every reachable state must still be able to reach the goal (no traps).
  const canFinish = new Set(goalStates); let grew = true;
  while (grew) { grew = false; for (const [s, ns] of succ) if (!canFinish.has(s) && ns.some(n => canFinish.has(n))) { canFinish.add(s); grew = true; } }
  const traps = [...new Set([...states.keys()].filter(s => !canFinish.has(s)).map(s => states.get(s)[0]))];
  if (goalStates.length && traps.length) problems.push(`player can be trapped in: ${traps.join(', ')}`);
  const visited = new Set([...states.values()].map(([r]) => r));
  const unreachable = [...rooms.keys()].filter(r => !visited.has(r));
  if (unreachable.length) problems.push(`rooms never reachable: ${unreachable.join(', ')}`);

  // Critical path: the shortest state path from start to goal (BFS order).
  let critical = [];
  if (goalStates.length) { let s = goalStates[0]; while (s) { critical.unshift(states.get(s)[0]); s = prev.get(s); } }
  const criticalRooms = new Set(critical);
  const gateKeys = new Set(links.flatMap(l => [].concat(l.needs || [])));
  // The exit must not be reachable by walking through ungated links alone.
  const open = new Set([d.start]); const walk = [d.start];
  while (walk.length) { const r = walk.shift(); for (const e of exits.get(r)) if (!e.needs.length && !open.has(e.to)) { open.add(e.to); walk.push(e.to); } }

  // Undirected structure.
  const pairs = new Set(links.map(l => [l.a, l.b].sort().join('~')));
  const degree = new Map([...rooms.keys()].map(id => [id, 0]));
  for (const p of pairs) { const [a, b] = p.split('~'); degree.set(a, degree.get(a) + 1); degree.set(b, degree.get(b) + 1); }
  const parent = new Map([...rooms.keys()].map(id => [id, id]));
  const find = x => parent.get(x) === x ? x : (parent.set(x, find(parent.get(x))), parent.get(x));
  for (const p of pairs) { const [a, b] = p.split('~'); parent.set(find(a), find(b)); }
  const components = new Set([...rooms.keys()].map(find)).size;
  const loops = pairs.size - rooms.size + components;
  const junctions = [...degree].filter(([, n]) => n >= 3).map(([id]) => id);
  const deadEnds = [...degree].filter(([id, n]) => n <= 1 && !DEAD_END_OK.has(rooms.get(id).type) && id !== d.goal).map(([id]) => id);
  const sandbox = [...rooms.values()].filter(r => SANDBOX.has(r.type));
  const small = sandbox.filter(r => Math.min(r.w ?? 0, r.h ?? 0) < rules.sandboxMinSide).map(r => r.id);
  const overlaps = [];
  const list = [...rooms.values()];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if ([a.x, a.y, a.w, a.h, b.x, b.y, b.w, b.h].some(v => typeof v !== 'number')) continue;
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps.push(`${a.id}/${b.id}`);
  }
  const optionalShare = 1 - criticalRooms.size / rooms.size;

  const need = (ok, msg) => { if (!ok) problems.push(msg); };
  need(rooms.size >= rules.minRooms, `rooms ${rooms.size} < ${rules.minRooms}`);
  need(sandbox.length >= rules.minSandbox, `sandbox rooms ${sandbox.length} < ${rules.minSandbox}`);
  need(!small.length, `sandbox rooms narrower than ${rules.sandboxMinSide}: ${small.join(', ')}`);
  need(loops >= rules.minLoops, `loops ${loops} < ${rules.minLoops} (layout is too linear)`);
  need(junctions.length >= rules.minJunctions, `junction rooms (3+ exits) ${junctions.length} < ${rules.minJunctions}`);
  need(gateKeys.size >= rules.minGateKeys, `progression locks ${gateKeys.size} < ${rules.minGateKeys}`);
  need(!open.has(d.goal), `the exit can be reached without completing any objective`);
  need(optionalShare >= rules.minOptionalShare, `optional rooms ${(optionalShare * 100).toFixed(0)}% < ${rules.minOptionalShare * 100}%`);
  need(deadEnds.length / rooms.size <= rules.maxDeadEndShare, `pointless dead ends: ${deadEnds.join(', ')}`);
  need(critical.length >= rules.minCriticalRooms, `critical path ${critical.length} rooms < ${rules.minCriticalRooms}`);
  need(!overlaps.length, `overlapping rooms: ${overlaps.join(', ')}`);
  // Design brief: every level states why it exists and how it plays; every room has a job.
  const design = d.design || {};
  const missing = DESIGN_FIELDS.filter(f => !String(design[f] || '').trim());
  need(!missing.length, `design brief missing: ${missing.join(', ')}`);
  const idle = [...rooms.values()].filter(r => !PASSAGE.has(r.type) && !String(r.purpose || r.encounter || '').trim()).map(r => r.id);
  need(!idle.length, `rooms without a purpose or encounter: ${idle.join(', ')}`);
  const unplanned = sandbox.filter(r => !String(r.encounter || '').trim()).map(r => r.id);
  need(!unplanned.length, `sandbox rooms without an encounter design: ${unplanned.join(', ')}`);
  const beats = design.beats || [];
  need(beats.length >= 3, `design.beats (tension curve) has ${beats.length} beats; need at least 3`);
  for (const b of beats) if (!rooms.has(b.room)) problems.push(`beat references unknown room "${b.room}"`);
  problems.push(...pacingProblems(beats));
  return {pass: !problems.length, problems, stats: {
    rooms: rooms.size, sandbox: sandbox.length, loops, junctions: junctions.length, gateKeys: [...gateKeys],
    criticalPath: critical, optionalShare: +optionalShare.toFixed(2), deadEnds, rules}};
}

// Layout fingerprint: two levels with the same fingerprint are the same dungeon reskinned.
export function signature(d) {
  const deg = new Map((d.rooms || []).map(r => [r.id, 0]));
  for (const p of new Set((d.links || []).map(l => [l.a, l.b].sort().join('~')))) for (const id of p.split('~')) deg.set(id, (deg.get(id) || 0) + 1);
  const rooms = (d.rooms || []).map(r => `${r.type}:${deg.get(r.id)}`).sort().join(',');
  const locks = (d.links || []).filter(l => l.needs).map(l => [].concat(l.needs).length).sort().join(',');
  return `${rooms}|${locks}`;
}

// Across a game's levels: no repeated layout, no two consecutive levels with the same
// structure, and a warning when consecutive levels share an objective.
export function checkSeries(levels) {
  const problems = [], warnings = [];
  const ordered = [...levels].sort((a, b) => (a.d.order ?? 0) - (b.d.order ?? 0) || a.name.localeCompare(b.name));
  const seen = new Map();
  for (const {name, d} of ordered) {
    const sig = signature(d);
    if (seen.has(sig)) problems.push(`${name} has the same layout as ${seen.get(sig)} (reskinned copy)`); else seen.set(sig, name);
  }
  for (let i = 1; i < ordered.length; i++) {
    const [a, b] = [ordered[i - 1], ordered[i]];
    const norm = v => String(v || '').trim().toLowerCase();
    if (norm(a.d.design?.structure) && norm(a.d.design?.structure) === norm(b.d.design?.structure)) problems.push(`${a.name} and ${b.name} use the same structure "${b.d.design.structure}" back to back`);
    if (norm(a.d.design?.objective) && norm(a.d.design?.objective) === norm(b.d.design?.objective)) warnings.push(`${a.name} and ${b.name} share the objective "${b.d.design.objective}"`);
  }
  return {pass: !problems.length, problems, warnings};
}

const COLORS = {start: '#5aa9e6', exit: '#7bd389', boss: '#e15554', objective: '#f2c14e', loot: '#c08cff', vault: '#c08cff',
  gauntlet: '#f08a4b', combat: '#8d99ae', hub: '#8d99ae', rest: '#4ecdc4', junction: '#5c6470', secret: '#9d4edd'};
export function renderSvg(d, result) {
  const rs = d.rooms.filter(r => typeof r.x === 'number');
  const minX = Math.min(...rs.map(r => r.x)) - 4, minY = Math.min(...rs.map(r => r.y)) - 4;
  const maxX = Math.max(...rs.map(r => r.x + r.w)) + 4, maxY = Math.max(...rs.map(r => r.y + r.h)) + 4;
  const s = 1100 / Math.max(maxX - minX, maxY - minY);
  const X = v => ((v - minX) * s).toFixed(1), Y = v => ((v - minY) * s).toFixed(1);
  const byId = new Map(rs.map(r => [r.id, r]));
  const crit = new Set(result.stats.criticalPath || []);
  const c = r => [r.x + r.w / 2, r.y + r.h / 2];
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${((maxX - minX) * s).toFixed(0)}" height="${((maxY - minY) * s + 40).toFixed(0)}" font-family="sans-serif">`;
  out += `<rect width="100%" height="100%" fill="#16181d"/>`;
  for (const l of d.links) {
    const a = byId.get(l.a), b = byId.get(l.b); if (!a || !b) continue;
    const [ax, ay] = c(a), [bx, by] = c(b);
    const onPath = crit.has(l.a) && crit.has(l.b);
    out += `<line x1="${X(ax)}" y1="${Y(ay)}" x2="${X(bx)}" y2="${Y(by)}" stroke="${onPath ? '#ffd166' : '#6c7380'}" stroke-width="${onPath ? 10 : 7}"${l.oneWay ? ' stroke-dasharray="14 8"' : ''}/>`;
    if (l.needs) out += `<text x="${X((ax + bx) / 2)}" y="${Y((ay + by) / 2)}" fill="#ffd166" font-size="17" font-weight="bold" text-anchor="middle" dominant-baseline="middle" paint-order="stroke" stroke="#16181d" stroke-width="7">🔒 需要 ${[].concat(l.needs).join(' + ')}</text>`;
  }
  for (const r of rs) {
    out += `<rect x="${X(r.x)}" y="${Y(r.y)}" width="${(r.w * s).toFixed(1)}" height="${(r.h * s).toFixed(1)}" fill="#2b2f37" stroke="${COLORS[r.type] || '#aaa'}" stroke-width="4"/>`;
    out += `<text x="${X(r.x + r.w / 2)}" y="${Y(r.y + r.h / 2)}" fill="#fff" font-size="20" text-anchor="middle">${r.label || r.id}</text>`;
    out += `<text x="${X(r.x + r.w / 2)}" y="${Number(Y(r.y + r.h / 2)) + 22}" fill="${COLORS[r.type] || '#aaa'}" font-size="15" text-anchor="middle">${r.type}</text>`;
    if (r.grants) out += `<text x="${X(r.x + r.w / 2)}" y="${Number(Y(r.y + r.h / 2)) + 42}" fill="#ffd166" font-size="15" text-anchor="middle">取得 ${[].concat(r.grants).join(', ')}</text>`;
  }
  const st = result.stats;
  out += `<text x="12" y="${((maxY - minY) * s + 28).toFixed(0)}" fill="#ccc" font-size="18">${d.stage || ''} ${result.pass ? 'PASS' : 'FAIL'} · 房間 ${st.rooms} · 沙盒 ${st.sandbox} · 回環 ${st.loops} · 岔路 ${st.junctions} · 支線 ${Math.round((st.optionalShare || 0) * 100)}% · 黃線＝主線</text>`;
  return out + '</svg>';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const target = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--svg');
  if (!target) { console.error('Usage: node tools/gate/dungeon-check.mjs <file|dir> [--svg out.svg] [--json]'); process.exit(2); }
  const files = fs.statSync(target).isDirectory() ? fs.readdirSync(target).filter(f => f.endsWith('.dungeon.json')).map(f => path.join(target, f)) : [target];
  if (!files.length) { console.error('No *.dungeon.json found in ' + target); process.exit(1); }
  let all = true; const levels = [];
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(f, 'utf8')); levels.push({name: path.basename(f), d});
    const r = checkDungeon(d); all &&= r.pass;
    if (args.includes('--json')) console.log(JSON.stringify({file: f, ...r}, null, 1));
    else {
      const st = r.stats;
      console.log(`${r.pass ? 'PASS' : 'FAIL'} ${f}  rooms ${st.rooms ?? '-'} · sandbox ${st.sandbox ?? '-'} · loops ${st.loops ?? '-'} · junctions ${st.junctions ?? '-'} · optional ${st.optionalShare ?? '-'} · critical ${st.criticalPath ? st.criticalPath.join('>') : '-'}`);
      for (const p of r.problems) console.log('   x ' + p);
    }
    const svgAt = args.indexOf('--svg');
    if (svgAt >= 0) { const out = files.length > 1 ? path.join(args[svgAt + 1], path.basename(f, '.json') + '.svg') : args[svgAt + 1]; fs.writeFileSync(out, renderSvg(d, r)); }
  }
  if (levels.length > 1) {
    const s = checkSeries(levels); all &&= s.pass;
    console.log(`${s.pass ? 'PASS' : 'FAIL'} series of ${levels.length} levels (layout and structure variety)`);
    for (const p of s.problems) console.log('   x ' + p);
    for (const w of s.warnings) console.log('   ! ' + w);
  }
  process.exit(all ? 0 : 1);
}
