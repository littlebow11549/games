import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const source = JSON.parse(readFileSync(new URL('data/story/cg-scripts.json', root), 'utf8'));
const dictionary = JSON.parse(readFileSync(new URL('i18n/story.zh-Hant.json', root), 'utf8'));
// This is the deliberate release allowlist, not every scene currently marked non-hidden.
const allow = Array.from({ length: 19 }, (_, i) => i + 1);
const cgs = allow.map((num) => {
  const matches = source.cgs.filter((cg) => cg.cg === num);
  if (matches.length !== 1 || matches[0].hidden !== false || matches[0].spoiler !== false) {
    throw new Error('Unexpected scene in the release manifest: ' + num);
  }
  return matches[0];
});
writeScenes(cgs, 'public');
// Separate asset, fetched only when explicitly reviewing the extra chapter.
const extra = source.cgs.filter(c => c.hidden);
if (extra.map(c => c.cg).join() !== '20,21,22,23,24') throw new Error('Check review manifest');
writeScenes(extra, 'review');

function writeScenes(cgs, name) {
  const keys = new Set();
  for (const { lines } of cgs) {
    for (const l of lines) {
      if (typeof dictionary[l.key] !== 'string') throw new Error('Missing script text: ' + l.key);
      keys.add(l.key);
      const name = 'story.name.' + l.speaker;
      if (l.speaker !== 'narration' && typeof dictionary[name] === 'string') keys.add(name);
    }
  }
  const text = Object.fromEntries([...keys].sort().map((k) => [k, dictionary[k]]));
  const out = JSON.stringify({ version: source.version, cgs, text }, null, 1) + '\n';
  const dest = new URL(`data/story/${name}.zh-Hant.json`, root);
  if (process.argv.includes('--check')) {
    if (readFileSync(dest, 'utf8') !== out) throw new Error(name + ' story is stale; run build-public-story.mjs');
  } else writeFileSync(dest, out);
}
