import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const here=p=>new URL('../js/'+p,import.meta.url),src=p=>fs.readFileSync(here(p),'utf8');
// Pure helpers, without the browser-only imports.
const load=async name=>{const code=src(name).replace(/^import .*$/gm,'');return import('data:text/javascript,'+encodeURIComponent(code));};

test('reply all always leaves one reachable lane, never the one the hero stands in',async()=>{
  const {openLane}=await load('boss-next.js');
  for(let lane=0;lane<7;lane++)for(const roll of[0,.3,.5,.99]){const hole=openLane(lane,7,roll);assert.notEqual(hole,lane);assert.equal(Math.abs(hole-lane),1);assert.ok(hole>0&&hole<6);}
});
test('a pan is only returned by a swing that is out, near and facing it',async()=>{
  const {swingCovers}=await load('boss-next.js'),hero={pos:{x:0,z:0},yaw:0,state:'attack',t:.1};
  assert.ok(swingCovers(hero,{x:0,z:2}));assert.ok(!swingCovers(hero,{x:0,z:-2}));assert.ok(!swingCovers(hero,{x:0,z:5}));
  assert.ok(!swingCovers({...hero,t:.6},{x:0,z:2}));assert.ok(!swingCovers({...hero,state:'free'},{x:0,z:2}));
  assert.ok(swingCovers({...hero,state:'skill3',t:.3},{x:-4,z:-3}));
});
test('every hurtful word and every answer exists in three languages',async()=>{
  const {BARBS}=await load('boss-next.js'),{CHOICES,choiceText,cleanOwn}=await load('ending-choice.js');
  for(const l of[...BARBS,...CHOICES.map(c=>c[1])]){assert.equal(l.length,3);assert.ok(l.every(Boolean));}
  assert.equal(CHOICES.length,5);assert.equal(cleanOwn('  a <b>\n c '),'a b c');assert.equal(cleanOwn('x'.repeat(60)).length,24);
  assert.equal(choiceText({id:'guitar'},'zh-Hant'),'把吉他從紙箱拿出來');assert.equal(choiceText(null,'en'),'');assert.equal(choiceText({id:'nope'},'en'),'');
});
test('the release has the mechanics; the review bar stays out of it',()=>{
  const main=src('main.js');assert.match(main,/^import \{createBossNext\} from/m);assert.match(main,/^import \{askEnding,choiceText\} from/m);
  assert.doesNotMatch(main,/^import .*boss-check/m);assert.match(main,/if \(DEV_ALL[\s\S]*get\('boss'\) === 'next'\) import\('\.\/boss-check\.js/);
  assert.match(main,/BOSSES\.jiamangKing\.moves = \['pot',/);assert.match(main,/BOSSES\.ganqiaoFull\.moves = \['replyAll',/);
  assert.match(src('../play.html'),/css\/boss-next\.css/);
});
