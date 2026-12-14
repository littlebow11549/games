import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createState, settleOffline} from '../js/model.js';
import {getChapters, getStoryProgress} from '../js/story.js';

const milestones = [0, 100, 200, 300, 600, 900, 1200, 1500, 1800, 2100, 2400,
  2700, 3000, 3300, 3600, 3900, 4200, 4500];
const fields = ['id', 'title', 'at', 'body', 'speaker', 'line'];
const complete = getStoryProgress(4500);
assert.deepEqual(complete.parts.map(part => part.total), [8, 5, 5]);
const chapters = getChapters(4500);
assert.equal(new Set(chapters.map(chapter => chapter.id)).size, 18);
assert.deepEqual(chapters.map(chapter => chapter.at), milestones);

const rows = chapters.map(chapter => fields.map(field => chapter[field]));
const text = readFileSync(new URL('../STORY.md', import.meta.url), 'utf8');
const sourceRows = text.split('\n').filter(line => /^\| [a-z]+-[a-z-]+ \|/.test(line))
  .map(line => line.slice(1, -1).split('|').map(value => value.trim()));
assert.deepEqual(rows.map(row => row.map(String)), sourceRows, 'Published chapters must match STORY.md');
// The original eight chapter records, with only their original six fields in order.
const originalDigest = createHash('sha256').update(JSON.stringify(rows.slice(0, 8))).digest('hex');
assert.equal(originalDigest, '99bf6b05d49240aee91fc117c9c3498dee7441f9eaee21560e224c0b060f6559');

for (const at of milestones) {
  for (const distance of [at - 1, at, at + 1]) {
    const passed = Math.max(0, distance);
    const available = chapters.filter(chapter => chapter.at <= passed);
    const firstLocked = chapters[available.length];
    const progress = getStoryProgress(distance);
    assert.deepEqual(getChapters(distance), available);
    assert.deepEqual(progress.parts.flatMap(part => part.chapters), available);
    assert.deepEqual(progress.parts.map(part => part.unlocked),
      progress.parts.map(part => available.filter(chapter => chapter.partId === part.id).length));
    assert.equal(progress.currentPartId, available.at(-1).partId);
    assert.equal(progress.complete, !firstLocked);
    if (firstLocked) {
      const part = complete.parts.find(part => part.id === firstLocked.partId);
      assert.deepEqual(progress.next, {at: firstLocked.at, partId: part.id, partTitle: part.title});
    } else {
      assert.equal(progress.next, null);
    }
  }
}
assert.deepEqual(getStoryProgress(9000), complete);
assert.deepEqual(getStoryProgress(NaN), getStoryProgress(0));

const again = getStoryProgress(1800);
again.parts[1].chapters[0].body = 'changed';
again.parts[1].chapters.length = 0;
again.next.at = -1;
const copy = getChapters(1800);
copy[0].title = 'changed';
assert.deepEqual(getChapters(1800), chapters.slice(0, 9));
assert.equal(getStoryProgress(1800).next.at, 2100);

const oldSave = createState();
Object.assign(oldSave, {stage: 18, distance: 1800, bestDistance: 1700, savedAt: 1});
settleOffline(oldSave, oldSave.savedAt + 8 * 3600_000);
assert.ok(oldSave.offline.xpPerHero > 0);
assert.equal(oldSave.bestDistance, 1700);
assert.equal(getStoryProgress(oldSave.bestDistance).currentPartId, 'part-1');
console.log('PASS: 18 documented chapters, original six fields, chapter boundaries, spoiler-free next objective, copies, offline progression');
