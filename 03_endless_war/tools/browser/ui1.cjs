const {L,open,enter}=require('./g.cjs');const [w,h,lang]=process.argv.slice(2);const O=__dirname+'/../shots/';
(async()=>{const b=await L.launch();const s=L.SAVE(7);s.shards=['shard02','shard04'];s.team=['hailan','weiyan','shenting'];const tag=`${w}_${lang}`;
const p=await open(b,{w:+w,h:+h,lang,save:s,q:{from:'game-center'}});const F=p.F;await p.waitForTimeout(700);await p.screenshot({path:O+tag+'_title.png'});
await F.evaluate(()=>document.querySelector('#title-start').click());await p.waitForTimeout(900);
console.log('opening hidden',await F.evaluate(()=>[document.querySelector('#opening')?.hidden,document.querySelector('#worldmap').hidden]));
await p.screenshot({path:O+tag+'_map.png'});console.log(await F.evaluate(()=>document.querySelector('.wm-shards').innerText));
await F.evaluate(()=>document.querySelector('[data-zone="2"]').click());await p.waitForTimeout(700);
await F.evaluate(()=>[...document.querySelectorAll('#stage-list button')].find(x=>x.dataset.stage==='2-1').click());await p.waitForTimeout(400);await p.screenshot({path:O+tag+'_menu.png'});
const pick=await F.evaluate(()=>{const b=[...document.querySelectorAll('#menu button')].filter(x=>x.offsetHeight).map(x=>x.id+'|'+x.className+'|'+x.textContent.trim().slice(0,20));return b});console.log(pick.join(' ; '));
await F.evaluate(()=>[...document.querySelectorAll('#menu button')].find(x=>/team|squad/i.test(x.id+x.className)).click());await p.waitForTimeout(500);
await F.evaluate(()=>{const c=[...document.querySelectorAll('.tp-card')];const on=c.filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>x.dataset.hero);if(on.includes('baizhi')){c.find(x=>x.dataset.hero==='baizhi').click();c.find(x=>x.dataset.hero==='yueli').click()}});
await p.waitForTimeout(300);await p.screenshot({path:O+tag+'_pick.png'});
console.log(await F.evaluate(()=>[...document.querySelectorAll('.tp-card')].map(x=>x.dataset.hero+(x.disabled?'(dis)':'')+x.getAttribute('aria-pressed')).join()));
await F.evaluate(()=>document.querySelector('.tp-close').click());await p.waitForTimeout(300);
await F.evaluate(()=>[...document.querySelectorAll('button')].find(x=>x.id==='menu-gear').click());await p.waitForTimeout(500);await p.screenshot({path:O+tag+'_set.png'});
console.log(await F.evaluate(()=>[[...document.querySelectorAll('.set-row.lang button')].map(x=>x.lang+x.disabled).join(),JSON.parse(localStorage['endless_war.save.v1']).settings.lang,JSON.parse(localStorage['endless_war.save.v1']).bonds.unlocked.join(),document.documentElement.lang]));
console.log('err',p.er.join('|'));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
