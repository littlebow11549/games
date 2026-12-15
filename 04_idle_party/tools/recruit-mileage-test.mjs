import assert from 'node:assert/strict';
import {createState, normalizeTraining, act, ROSTER} from '../js/model.js';
import {getBannerInfo, drawBanner} from '../js/arsenal.js';
import {getRecruitMileage} from '../js/recruit-mileage.js';
import {getBreakthrough} from '../js/breakthrough.js';
import {getHeroSkills} from '../js/hero-skills.js';

const info = getBannerInfo('featured', 0);
assert.deepEqual(info.targets.map(h => h.id), ['queen','selevna']);
assert.equal(getBannerInfo('featured', Date.UTC(2100,0)).id, info.id);
assert.equal(getBannerInfo('featured', 0, 'selevna').featured.alternate, 'queen');
assert.equal(getBannerInfo('featured', 0, 'unknown'), null);
assert.deepEqual(Object.fromEntries(info.rates.map(r => [r.rarity, r.rate])), {N:66,R:27.5,SR:5.5,RAINBOW:0.5,UR:0.5});
assert.deepEqual(ROSTER.filter(h => h.limitedOnly).map(h => h.id), ['queen','selevna']);

function funded() {
  return Object.assign(createState(), {stones:200000, tickets:12});
}
function featured(state, targetId, count, random = () => 0) {
  return act(state, 'bannerDraw', {kind:'featured', count, bannerId:info.id, targetId}, random);
}
assert.equal(info.highRate,1);
assert.equal(info.pityMax,undefined);
for (const targetId of ['queen','selevna']) {
  const otherId=targetId==='queen'?'selevna':'queen';
  for (const [tierRoll,memberRoll,wanted] of [[0.98999999,0.8,'SR'],[0.99,0.49999999,targetId],[0.99,0.5,otherId]]) {
    const random=[tierRoll,memberRoll];
    const draw=featured(funded(),targetId,1,()=>random.shift()).results[0];
    assert.ok(wanted==='SR' ? draw.hero.rarity==='SR' && !draw.hero.limitedOnly : draw.hero.id===wanted);
  }
  const own=funded();
  own.bannerPity={featured:9,weapon:7};
  own.recruitMileage={permanent:67,featured:9};
  own.featuredGuaranteed=true;
  const ten=featured(own,targetId,10,()=>0);
  assert.ok(ten.results.every(r=>!r.hero.limitedOnly && !r.milestone));
  assert.deepEqual(own.recruitMileage,{permanent:67,featured:19});
  assert.deepEqual(own.bannerPity,{weapon:7});
  assert.equal(own.featuredGuaranteed,true);
  const reloaded=JSON.parse(JSON.stringify(own));
  assert.equal(featured(reloaded,otherId,1,()=>0.99).results[0].hero.id,otherId);
  assert.equal(reloaded.featuredGuaranteed,false);
  reloaded.recruitMileage.featured=195;
  const cross=featured(reloaded,targetId,10,()=>0);
  assert.deepEqual(cross.results.flatMap((r,i)=>r.hero.limitedOnly ? [[i,r.hero.id,r.milestone]]:[]),[[4,targetId,200]]);
  assert.equal(reloaded.recruitMileage.featured,205);
}
const partial=funded();
partial.recruitMileage={permanent:198};
partial.bannerPity={featured:9};
featured(partial,'queen',1,()=>0);
assert.deepEqual(partial.recruitMileage,{permanent:198,featured:10});
const onlyFeatured=funded();
onlyFeatured.recruitMileage={featured:199};
assert.equal(featured(onlyFeatured,'selevna',1,()=>0).results[0].milestone,200);
const regular = funded();
regular.recruitMileage = {permanent:95, featured:197};
const credit = regular.stones;
const ten = act(regular, 'stoneDraw', {count:10}, () => 0);
assert.equal(ten.results.length, 10);
assert.deepEqual(ten.results.flatMap((r,i) => r.milestone ? [i] : []), [4]);
assert.equal(ten.results[4].hero.rarity, 'UR');
assert.equal(ten.results[4].hero.limitedOnly, false);
assert.equal(regular.stones, credit - 1600);
assert.equal(getRecruitMileage(regular,'permanent').remaining,95);
assert.equal(getRecruitMileage(regular,'featured').remaining,3);
const second = JSON.parse(JSON.stringify(regular));
for (let i=0;i<94;i++) act(second,'stoneDraw',{count:1},()=>0.99999);
assert.equal(getRecruitMileage(second,'permanent').remaining,1);
const ticket = act(second,'draw',{},()=>0);
assert.equal(ticket.milestone,100);
assert.equal(ticket.hero.rarity,'UR');
assert.equal(second.tickets,11);
assert.ok(second.owned.every(id => !['queen','selevna'].includes(id)));
assert.equal(getRecruitMileage(second,'permanent').total,200);
assert.equal(getRecruitMileage(second,'featured').total,197);

const limited = JSON.parse(JSON.stringify(second));
const high = featured(limited,'queen',1,()=>0.9999);
assert.equal(high.results[0].hero.id,'selevna');
assert.equal(limited.featuredGuaranteed,true);
assert.equal(getRecruitMileage(limited,'featured').remaining,2);
const afterSwitch = featured(limited,'selevna',1,()=>0.9999);
assert.equal(afterSwitch.results[0].hero.id,'selevna');
assert.equal(limited.featuredGuaranteed,false);
const start = limited.stones;
const crossing = featured(limited,'queen',10);
assert.equal(crossing.results.length,10);
assert.equal(crossing.results[0].milestone,200);
assert.equal(crossing.results[0].hero.id,'queen');
assert.equal(limited.stones,start-1600);
assert.equal(getRecruitMileage(limited,'featured').progress,9);
assert.equal(getRecruitMileage(limited,'permanent').total,200);
const carried = normalizeTraining(JSON.parse(JSON.stringify(limited)));
assert.equal(getRecruitMileage(carried,'featured').total,209);
const stable = structuredClone(carried);
for(const invalid of [{kind:'featured',count:1,targetId:'runner'}, {kind:'featured',count:1,bannerId:'ended'}]){
  assert.equal(act(carried,'bannerDraw',invalid).ok,false);
  assert.deepEqual(carried,stable);
}
for(const kind of ['weapon','limited']) act(carried,'bannerDraw',{kind,count:10},()=>0.99);
assert.deepEqual(carried.recruitMileage,stable.recruitMileage);
for(const type of ['draw','stoneDraw','bannerDraw']){
  const poor = Object.assign(createState(),{tickets:0,stones:0});
  const before = structuredClone(poor);
  assert.equal(act(poor,type,{kind:'featured',count:1}).ok,false);
  assert.deepEqual(poor,before);
}

const legacy = funded();
legacy.drawHistory=[{id:'bear',currency:'stone'},{id:'pot',currency:'ticket'},{id:'nilo',currency:'featured'},{id:'runner'}];
legacy.bannerHistory={featured:{ids:['bear','nilo','nilo'], names:['熊','妮','妮']}};
legacy.recruitCopies={bear:150,queen:99};
normalizeTraining(legacy);
assert.deepEqual(legacy.recruitMileage,{permanent:2,featured:3});
assert.deepEqual(normalizeTraining(JSON.parse(JSON.stringify(legacy))).recruitMileage, legacy.recruitMileage);

const nextEdition = {id:'qa-next',targets:[info.targets[1]]};
carried.recruitMileage.featured=399;
const afterRotation = drawBanner(carried,{kind:'featured',count:1,targetId:'selevna',bannerId:'featured:qa-next'},
  ()=>0,ROSTER,(_s,hero)=>({hero}),Date.now(),nextEdition);
assert.equal(afterRotation.results[0].hero.id,'selevna');
assert.equal(afterRotation.results[0].milestone,200);
assert.ok(carried.owned.includes('queen'));
assert.ok(act(carried,'swap',{id:'queen',slot:2}).ok);
assert.ok(act(carried,'swap',{id:'selevna',slot:3}).ok);
const skills = carried.party.slice(2).map(h => getHeroSkills(h));
assert.ok(skills.every(kit => kit.length===4 && kit.slice(0,3).every(s => s.cooldown>0)));
for(const hero of carried.party.slice(2)){
  carried.recruitCopies[hero.id]=10;
  const growth=getBreakthrough(carried,hero);
  assert.equal(growth.stars,7);
  assert.equal(growth.passives.length,6);
}
console.log('PASS: separate repeatable 100/200, actual replacement and cost, source-evidenced migration, switching target and edition, both limited recruits excluded from permanent and kept after retirement.');
