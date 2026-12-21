import assert from 'node:assert/strict';
import {ROSTER, DRAW_RATES, createState, act} from '../js/model.js';
import {capacityBlock, rosterCapacity} from '../js/recruit-capacity.js';
import {getHeroSkills} from '../js/hero-skills.js';
import {getBannerInfo} from '../js/arsenal.js';
import {heroClass} from '../js/bag.js';
import {renderSkillBook} from '../js/battle-skills-ui.js';
import {existsSync} from 'node:fs';

const countBy = key => Object.fromEntries([...new Set(ROSTER.map(h=>h[key]))].map(k=>[k,ROSTER.filter(h=>h[key]===k).length]));
assert.deepEqual(countBy('rarity'),{N:10,R:8,SR:6,SSR:4,UR:4,RAINBOW:4});
assert.deepEqual(countBy('duty'),{guard:9,attack:9,heal:9,control:9});
assert.deepEqual(countBy('row'),{front:18,back:18});
const all=ROSTER.map(h=>h.id);
assert.equal(new Set(all).size,36);
assert.deepEqual(rosterCapacity(all),{used:36,limit:36,free:0});
assert.equal(capacityBlock(all.slice(0,26),ROSTER,10),'');
assert.equal(capacityBlock(all,ROSTER,10),'');
assert.equal(createState().owned.length,5);
assert.deepEqual(new Set(createState(true).owned),new Set(all));

const expectedClass={guard:'guardian',attack:'striker',heal:'healer',control:'support'};
for (const hero of ROSTER) {
  assert.equal(heroClass(hero.id),expectedClass[hero.duty]);
  const book=renderSkillBook(hero);
  for (const skill of getHeroSkills(hero)) assert.ok(book.includes(skill.name),hero.id);
  const icons=[...book.matchAll(/src="([^"]+)"/g)];
  assert.equal(icons.length,4,hero.id);
  for (const [,path] of icons) assert.ok(existsSync(new URL('../'+path,import.meta.url)),path);
}

const startWeek=Date.parse('2026-12-21T00:00:00+08:00');
const active=getBannerInfo('featured',startWeek);
assert.equal(active.highRate,1);
assert.deepEqual(active.targets.map(h=>h.id),['queen','frostbear']);
assert.deepEqual(getBannerInfo('featured',startWeek+14*86400000).targets.map(h=>h.id),['spring-crown','eclipse-bell']);
assert.equal(ROSTER.filter(h=>h.limitedOnly&&!h.upcoming).length,4);
assert.deepEqual(DRAW_RATES,{N:60,R:25,SR:10,SSR:4,UR:1});
// Request every distinct normal reward through the ordinary paid-recruit entry point.
let start=0;
const reachable=new Set();
for (const [tier,rate] of Object.entries(DRAW_RATES)) {
  const band=ROSTER.filter(h=>h.rarity===tier && !h.limitedOnly);
  for (const [i,hero] of band.entries()) {
    const state=createState();
    state.stones=160;
    const rolls=[(start+rate/2)/100,tier==='UR'?[.175,.525,.775,.925][i]:(i+.5)/band.length];
    const receipt=act(state,'stoneDraw',{count:1},()=>rolls.shift(),startWeek);
    assert.ok(receipt.ok);
    assert.equal(receipt.hero.id,hero.id);
    assert.equal(state.stones,0);
    reachable.add(receipt.hero.id);
  }
  start+=rate;
}
assert.equal(reachable.size,32);
console.log('PASS 36 roster identities, 9×4 duties, 18/18 rows, capacity, all skill icons, 32 ordinary recruit outcomes and original featured pair.');
