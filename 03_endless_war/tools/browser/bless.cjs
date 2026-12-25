const {L,open,enter,go}=require('./g.cjs');(async()=>{const b=await L.launch();const s=L.SAVE(4);s.team=['yueli','hailan','weiyan'];const p=await open(b,{save:s,w:300,h:540});const F=p.F;await enter(p,2,'2-1');await go(p);await p.waitForTimeout(400);
const r=await F.evaluate(()=>{const g=__G,P=g.party;g.paused=true;const set=ids=>{g.bless.has=id=>ids.includes(id)};const out={team:P.heroes.map(h=>h.id)};const T=g.stage.tides,w=T.data.water[0];const pt={x:(w[0]+w[2])/2,z:(w[1]+w[3])/2};T.wet=()=>true;
set([]);out.slow=T.speed(pt);set(['bless02_c']);out.slowWithBless=T.speed(pt);out.inWater=g.party.bf.inWater(pt);
const h=P.heroes[0];const met=[];const am=g.addMeter.bind(g);g.addMeter=(n,x)=>{met.push(n);return am(n,x)};
set(['bless08_b']);P.tryUltTest=1;g.meter=100;P.switchTo(0);P.tryUlt(false);for(let i=0;i<200&&(P.cast||!met.includes(25));i++){g.pres.update(1/60);g.step(1/60)}out.meterYueli=met.filter(x=>x>=15);
return out});console.log(JSON.stringify(r));console.log(p.er.join());await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
