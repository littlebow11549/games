import assert from 'node:assert/strict';
import {act, createState, ROSTER} from '../js/model.js';
import {getBannerInfo} from '../js/arsenal.js';
import {renderBannerPanel, renderPermanentOverview} from '../js/arsenal-ui.js';
import {recruitWeek} from '../js/recruit-week.js';

const start = Date.parse('2026-12-20T16:00Z');
const weekMs=7*86400000;
const limited=['queen','frostbear','spring-crown','eclipse-bell'];
const allUR=ROSTER.filter(h=>h.rarity==='UR');
const funded=()=>Object.assign(createState(),{tickets:100,stones:100000,recruitMileage:{permanent:0,featured:0}});
const sample = (i) => {
  const values=[.995,(i+.5)/100];
  return ()=>values.shift();
};
for(let i=0;i<4;i++) {
  const now=start+i*weekMs;
  const week=recruitWeek(now);
  const info=getBannerInfo('featured',now);
  const ids=info.targets.map(h=>h.id);
  assert.deepEqual(ids,[limited[i],limited[(i+1)%4]]);
  assert.equal(info.start,now);
  assert.equal(info.end,now+weekMs);
  assert.equal(recruitWeek(now+weekMs-1).id,week.id);
  assert.notEqual(recruitWeek(now-1).id,week.id);
  assert.notEqual(recruitWeek(now+4*weekMs).id,week.id);
  assert.equal(getBannerInfo('weapon',now).id,'weapon');
  assert.deepEqual(new Set(week.permanent),new Set(i%2 ? ['selevna','sky-bastion'] : ['neon','kuroha']));
  for (const type of ['draw','stoneDraw']) {
    const counts={};
    for(let j=0;j<100;j++) {
      const state=funded();
      const draw=act(state,type,{weekId:week.id,count:1},sample(j),now);
      counts[draw.hero.id]=(counts[draw.hero.id]||0)+1;
    }
    for(const hero of allUR) assert.equal(counts[hero.id],week.permanent.includes(hero.id)?35:15);
    const state=funded();
    state.recruitMileage.permanent=99;
    const html=renderPermanentOverview(state,null,true,allUR,week);
    assert.ok(week.permanent.every(id=>html.includes('data-permanent-showcase="'+id+'"')));
    assert.equal(html.match(/一般 0.35% · 下一抽 25%/g).length,2);
    const ten=act(state,type,{count:10,weekId:week.id},()=>0,now);
    assert.equal(ten.results[0].milestone,100);
    assert.equal(state.recruitMileage.permanent,109);
    assert.equal(state.tickets,type==='draw'?90:100);
    assert.equal(state.stones,type==='draw'?100000:98400);
  }
  for(const targetId of ids) {
    const request={kind:'featured',count:1,targetId,bannerId:info.id};
    const counts={};
    for(let j=0;j<100;j++) {
      const roll=act(funded(),'bannerDraw',request,sample(j),now).results[0].hero.id;
      counts[roll]=(counts[roll]||0)+1;
    }
    assert.deepEqual(counts,{[ids[0]]:70,[ids[1]]:30});
    const state=funded();
    const panel=()=>renderBannerPanel(state,'featured',now,targetId);
    assert.match(panel(),/一般 0.7% · 下一抽 0.7%/);
    assert.match(panel(),/一般 0.3% · 下一抽 0.3%/);
    state.featuredGuaranteed=true;
    assert.match(panel(),/下一抽 1%/);
    assert.equal(act(state,'bannerDraw',request,sample(40),now).results[0].hero.id,targetId);
    state.recruitMileage.featured=199;
    assert.match(panel(),/下一抽 100%/);
    const roll=act(state,'bannerDraw',request,()=>0,now).results[0];
    assert.equal(roll.milestone,200);
    assert.equal(roll.hero.id,targetId);
  }
  for (const type of ['draw','stoneDraw','bannerDraw']) {
    const state=funded();
    state.featuredGuaranteed=true;
    const before=structuredClone(state);
    const stale=act(state,type,{count:10,weekId:week.id,kind:'featured',bannerId:info.id,targetId:ids[1]},()=>assert.fail('Stale order sampled'),now+weekMs);
    assert.equal(stale.ok,false);
    assert.deepEqual(state,before);
  }
}
console.log('PASS four weeks, both currencies, exact UR and RAINBOW shares, display, pity and stale order rejection');
