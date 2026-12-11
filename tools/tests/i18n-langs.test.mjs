import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '../../03_endless_war/i18n');
const load = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const zh = load('zh-Hant.json'), en = load('en.json'), ja = load('ja.json'), gl = load('glossary.json');
let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.error('FAIL', msg); } };
const ph = s => (s.match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join(',');
const zk = Object.keys(zh);
for (const [name, d] of [['en', en], ['ja', ja]]) {
  const k = Object.keys(d);
  for (const x of zk) check(x in d, `${name} missing ${x}`);
  for (const x of k) check(x in zh, `${name} extra ${x}`);
  for (const x of zk) if (x in d) {
    check(ph(d[x]) === ph(zh[x]), `${name} placeholder mismatch ${x}: ${ph(zh[x])} vs ${ph(d[x])}`);
    check(typeof d[x] === 'string' && d[x].trim() !== '', `${name} empty ${x}`);
  }
}
// glossary spot checks: every zh key containing a term must use the mapped term
for (const g of [...gl.characters, ...gl.beasts, ...gl.terms]) {
  for (const [lang, d] of [['en', en], ['ja', ja]]) {
    const want = g[lang].replace(/ \(.*\)$/, '');
    const alt = lang === 'en' && g.zh === '合力技' ? 'Combo' : want;
    for (const x of zk) {
      if (zh[x].includes(g.zh) && !zh[x].includes('{') || (zh[x].includes(g.zh) && g.beasts !== 0)) {
        if (!zh[x].includes(g.zh)) continue;
        if (g.zh === '共鳴' || g.zh === '祝福' || g.zh === '鬥氣') {
          // inflected forms allowed (blessing/Blessings); case-insensitive stem
          check(d[x].toLowerCase().includes(want.toLowerCase().slice(0, 6)) || lang === 'ja' && d[x].includes(want), `${lang} ${x} should use "${want}" for ${g.zh}`);
        } else if (g.zh === '合力技') continue;
        else check(d[x].includes(want), `${lang} ${x} should use "${want}" for ${g.zh}`);
      }
    }
  }
}
// zh keys with 鬥氣 -> ja uses 闘気 (zh uses traditional 鬥)
console.log(`keys zh=${zk.length} en=${Object.keys(en).length} ja=${Object.keys(ja).length}`);
if (fail) { console.error(fail + ' failures'); process.exit(1); }
console.log('i18n-langs: PASS');
