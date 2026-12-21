import assert from 'node:assert/strict';
import {createState, normalizeTraining, act, ROSTER} from '../js/model.js';
import {getBannerInfo, drawBanner} from '../js/arsenal.js';
import {getRecruitMileage} from '../js/recruit-mileage.js';
import {getBreakthrough} from '../js/breakthrough.js';
import {getHeroSkills} from '../js/hero-skills.js';

const startWeek=Date.parse('2026-12-21T00:00:00+08:00');
const info = getBannerInfo('featured', startWeek);
assert.deepEqual(info.targets.map(h => h.id), ['queen','frostbear']);
assert.notEqual(getBannerInfo('featured', Date.UTC(2100,0)).id, info.id);
assert.equal(getBannerInfo('featured', startWeek, 'frostbear').featured.alternate, 'queen');
assert.equal(getBannerInfo('featured', startWeek, 'unknown'), null);
assert.deepEqual(Object.fromEntries(info.rates.map(r => [r.rarity, r.rate])), {N:60,R:25,SR:10,SSR:4,RAINBOW:1}); // 22d: limited 1% total
assert.deepEqual(new Set(ROSTER.filter(h => h.limitedOnly && !h.upcoming).map(h => h.id)), new Set(['queen','frostbear','spring-crown','eclipse-bell']));

function funded() {
  return Object.assign(createState(), {stones:200000, tickets:12});
}
function featured(state, targetId, count, random = () => 0) {
  return act(state, 'bannerDraw', {kind:'featured', count, bannerId:info.id, targetId}, random, startWeek);
}
// Check each tier interval and the 70/30 weekly shares with no
// carry-over. A 200th/guaranteed draw belongs to a different probability table.
for (const target of info.targets) {
  const counts = {};
  for (let tier = 0; tier < 100; tier++) {
    for (let i=0;i<10;i++) {
      const rolls = [(tier+0.5)/100,(i+.5)/10];
      const state = funded();
      const draw = drawBanner(state,{kind:'featured',count:1,targetId:target.id},
        () => rolls.shift(), ROSTER, (_,hero) => ({hero}),startWeek);
      const {hero} = draw.results[0];
      const key = hero.rarity === 'RAINBOW' ? hero.id : hero.rarity;
      counts[key] = (counts[key] ?? 0)+1;
    }
  }
  assert.deepEqual(counts,{N:600,R:250,SR:100,SSR:40,queen:7,frostbear:3});
}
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
assert.ok(second.owned.every(id => !['queen','frostbear'].includes(id)));
assert.equal(getRecruitMileage(second,'permanent').total,200);
assert.equal(getRecruitMileage(second,'featured').total,197);

const limited = JSON.parse(JSON.stringify(second));
const high = featured(limited,'queen',1,()=>0.9999);
assert.equal(high.results[0].hero.id,'frostbear');
assert.equal(limited.featuredGuaranteed,true);
assert.equal(getRecruitMileage(limited,'featured').remaining,2);
const afterSwitch = featured(limited,'frostbear',1,()=>0.9999);
assert.equal(afterSwitch.results[0].hero.id,'frostbear');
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
assert.deepEqual(carried.recruitMileage,{...stable.recruitMileage,weapon:stable.recruitMileage.weapon+10});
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
assert.deepEqual(legacy.recruitMileage,{permanent:2,featured:3,weapon:0});
assert.deepEqual(normalizeTraining(JSON.parse(JSON.stringify(legacy))).recruitMileage, legacy.recruitMileage);

// The old permanent/limited weapon receipts were separate transactions. Within each
// receipt, names and IDs are parallel arrays; inventory and field drops prove no purchase.
const olderWeapon = funded();
olderWeapon.recruitMileage={permanent:113,featured:211};
olderWeapon.weaponCounts={'prism-astrolabe':100};
olderWeapon.gearCounts={'courier-cap':50};
olderWeapon.bannerPity={weapon:1,limited:4};
olderWeapon.bannerHistory={
  weapon:{bannerId:'weapon',ids:['trail-knife','bad-id','trail-knife'],names:['驛路短刀','飛郵風帽','驛路短刀']},
  limited:{bannerId:'limited:0',names:['回聲星杖','銅脈長槍']}
};
assert.deepEqual(getRecruitMileage(olderWeapon,'weapon'),{total:7,progress:7,remaining:193,threshold:200});
assert.deepEqual(normalizeTraining(olderWeapon).recruitMileage,{permanent:113,featured:211,weapon:7});
assert.deepEqual(normalizeTraining(structuredClone(olderWeapon)).recruitMileage,olderWeapon.recruitMileage);
assert.equal(getRecruitMileage({weaponCounts:olderWeapon.weaponCounts,gearCounts:olderWeapon.gearCounts},'weapon').total,0);
const aliased={bannerHistory:{weapon:olderWeapon.bannerHistory.weapon,limited:olderWeapon.bannerHistory.weapon}};
assert.equal(getRecruitMileage(aliased,'weapon').total,3);

const equipmentDraw=(state,count,random)=>act(state,'bannerDraw',{kind:'weapon',count,bannerId:'weapon'},random);
olderWeapon.recruitMileage.weapon=195;
const early=equipmentDraw(olderWeapon,1,()=>.9999).results[0];
assert.equal(early.weapon.id,'prism-astrolabe');
assert.equal(early.milestone,undefined);
assert.equal(getRecruitMileage(olderWeapon,'weapon').remaining,4);
const beforeWeapon=olderWeapon.weaponCounts['prism-astrolabe'];
const beforeCost=olderWeapon.stones;
let rollIndex=0;
const mixed=equipmentDraw(olderWeapon,10,()=>[.51,.999][rollIndex++%2]);
assert.equal(mixed.results.length,10);
assert.deepEqual(mixed.results.flatMap((reward,index)=>reward.milestone ? [index] : []),[3]);
assert.equal(mixed.results[3].weapon.id,'prism-astrolabe');
assert.equal(olderWeapon.weaponCounts['prism-astrolabe'],beforeWeapon+1);
assert.equal(olderWeapon.gearCounts['prism-knot'],9);
assert.equal(olderWeapon.stones,beforeCost-1600);
assert.deepEqual(olderWeapon.recruitMileage,{permanent:113,featured:211,weapon:206});
const oldReceipt=structuredClone(olderWeapon.bannerHistory.weapon);
const reloaded=normalizeTraining(JSON.parse(JSON.stringify(olderWeapon)));
assert.equal(getRecruitMileage(reloaded,'weapon').remaining,194);
assert.deepEqual(reloaded.bannerHistory.weapon,oldReceipt);
reloaded.recruitMileage.weapon=399;
const secondWeaponPity=equipmentDraw(reloaded,1,()=>{throw Error('a guaranteed single should not sample');});
assert.equal(secondWeaponPity.results[0].milestone,200);
assert.equal(secondWeaponPity.results[0].weapon.id,'prism-astrolabe');
assert.equal(reloaded.recruitMileage.weapon,400);
const blockedWeapon=Object.assign(funded(),{stones:1599});
const originalBlocked=structuredClone(blockedWeapon);
assert.equal(equipmentDraw(blockedWeapon,10,()=>0).ok,false);
assert.deepEqual(blockedWeapon,originalBlocked);

const nextEdition = {id:'qa-next',targets:[info.targets[1]]};
carried.recruitMileage.featured=399;
const afterRotation = drawBanner(carried,{kind:'featured',count:1,targetId:'frostbear',bannerId:'featured:qa-next'},
  ()=>0,ROSTER,(_s,hero)=>({hero}),Date.now(),nextEdition);
assert.equal(afterRotation.results[0].hero.id,'frostbear');
assert.equal(afterRotation.results[0].milestone,200);
assert.ok(carried.owned.includes('queen'));
assert.ok(act(carried,'swap',{id:'queen',slot:2}).ok);
assert.ok(act(carried,'swap',{id:'frostbear',slot:0}).ok);
const limitedParty = carried.party.filter(h=>h.id==='queen' || h.id==='frostbear');
const skills = limitedParty.map(h => getHeroSkills(h));
assert.ok(skills.every(kit => kit.length===4 && kit.slice(0,3).every(s => s.cooldown>0)));
for(const hero of limitedParty){
  carried.recruitCopies[hero.id]=10;
  const growth=getBreakthrough(carried,hero);
  assert.equal(growth.stars,7);
  assert.equal(growth.passives.length,6);
}
console.log('PASS: separate repeatable 100/200, actual replacement and cost, source-evidenced migration, switching target and edition, both limited recruits excluded from permanent and kept after retirement.');
