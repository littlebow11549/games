#!/usr/bin/env node
// 《無盡之戰》副本規劃的專案檢查（dungeon-check 之外）：11 關齊全、設計說明七件事、
// 每關 1 片碎片且不在主線、祝福房至少 1 間、上限 3 次且池為 3 隻不重複精靈、菁英 elite01～08 全作各一次且在 1～5 區、
// 首領房與首領對應、敵人 ID 合法、房間尺寸符合鏡頭規格（camera.roomRules）。
// 用法：node 03_endless_war/levels/check-levels.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkDungeon} from '../../tools/gate/dungeon-check.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const IDS = ['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1'];
const BOSS = {'1-2':'beast01','2-2':'beast02','3-2':'beast03','4-2':'beast04','5-2':'beast05','6-1':'beast06'};
const ENEMY = /^(enemy(0[1-9]|10)|elite0[1-8]|beast0[1-6])$/;
const BLESS = /^bless0[1-8]$/;
const FIELDS = ['role','location','objective','structure','guidance','signature','pacing'];
const problems = []; const eliteSeen = new Map();
const p = (id, m) => problems.push(`${id}: ${m}`);
for (const id of IDS) {
 const f = path.join(dir, `${id}.dungeon.json`);
 if (!fs.existsSync(f)) { p(id, '缺檔'); continue; }
 const d = JSON.parse(fs.readFileSync(f, 'utf8'));
 const r = checkDungeon(d); const crit = new Set(r.stats.criticalPath || []);
 for (const k of FIELDS) if (!String(d.design?.[k] || '').trim()) p(id, `設計說明缺 ${k}`);
 if (d.rooms.length < 8 || d.rooms.length > 12) p(id, `房數 ${d.rooms.length} 不在 8～12`);
 const shards = d.rooms.filter(x => x.shard);
 if (shards.length !== 1) p(id, `碎片 ${shards.length} 片，應為 1`);
 for (const s of shards) if (crit.has(s.id)) p(id, `碎片房 ${s.id} 在主線上`);
 const bl = d.rooms.filter(x => x.bless);
 if (bl.length < 1 || d.blessingCap > 3) p(id, `祝福房 ${bl.length} 間、上限 ${d.blessingCap}`);
 for (const b of bl) { const pool = b.bless.pool; if (pool.length !== 3 || new Set(pool).size !== 3 || !pool.every(x => BLESS.test(x))) p(id, `${b.id} 祝福池不合法`); }
 for (const x of d.rooms.filter(x => x.elite)) { if (eliteSeen.has(x.elite)) p(id, `${x.elite} 已出現在 ${eliteSeen.get(x.elite)}`); eliteSeen.set(x.elite, id); if (d.zone > 5) p(id, '菁英應在 1～5 區'); }
 const bossRooms = d.rooms.filter(x => x.type === 'boss');
 if (BOSS[id] && !bossRooms.some(x => x.boss?.id === BOSS[id])) p(id, `首領房應為 ${BOSS[id]}`);
 for (const x of d.rooms) {
  const s = Math.min(x.w, x.h), l = Math.max(x.w, x.h);
  for (const w of x.fight?.waves || []) for (const e of w) if (!ENEMY.test(e.id)) p(id, `${x.id} 敵人 ID ${e.id} 不在 AR-039 清單`);
  if (['combat','objective','hub','gauntlet','boss'].includes(x.type) && !(x.fight?.tier >= 1 && x.fight?.tier <= 5)) p(id, `${x.id} 缺強度 1～5`);
  if (['combat','objective'].includes(x.type) && (s < 14 || l > 24)) p(id, `${x.id} ${x.w}×${x.h} 不符戰鬥房 14～24 m`);
  if (x.type === 'hub' && (s < 14 || l > 28)) p(id, `${x.id} ${x.w}×${x.h} 不符樞紐房 ≤ 28 m`);
  if (x.type === 'gauntlet' && (s < 10 || s > 12 || l > 30)) p(id, `${x.id} 長廊寬 ${s} m 應 10～12 m`);
  if (x.type === 'boss' && x.boss?.id !== 'minibeast') { if (s < 26 || l > 30) p(id, `${x.id} 首領房 ${x.w}×${x.h} 應 26～30 m`); if (!(x.boss.scale_m >= 6 && x.boss.scale_m <= 10 && x.boss.scale_m <= s * 0.4)) p(id, `${x.id} 首領尺度 ${x.boss.scale_m} m 不符`); }
 }
}
for (let i = 1; i <= 8; i++) if (!eliteSeen.has(`elite0${i}`)) problems.push(`全作: elite0${i} 沒有菁英房`);
for (const m of problems) console.log('   x ' + m);
console.log(`${problems.length ? 'FAIL' : 'PASS'} 無盡之戰副本專案檢查（${IDS.length} 關；菁英 ${eliteSeen.size}/8）`);
process.exit(problems.length ? 1 : 0);
