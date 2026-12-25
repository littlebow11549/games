const {L,open,enter}=require('./g.cjs');const [w,h,lang,id='1-2']=process.argv.slice(2);const O=__dirname+'/../shots/';
(async()=>{const b=await L.launch();const s=L.SAVE({'1-2':1,'2-2':3,'3-2':5}[id]);s.settings.lang=lang;s.duels={[id]:{ready:true,stats:{time:321,kills:44,shards:1,bless:3}},'duel-1':{losses:1}};const tag=`d${w}_${lang}_${id}`;
const p=await open(b,{w:+w,h:+h,lang,save:s});const F=p.F;
await F.evaluate(async()=>{const im=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;const base=document.baseURI.replace(/index\.html.*|\?.*/,'');const {KaijuBattle}=await import(im[base+'js/kaiju/stage.js']);const f=KaijuBattle.prototype.play;KaijuBattle.prototype.play=function(){window.__B=this;return f.call(this)}});
await enter(p,+id[0],id);await p.waitForTimeout(300);await F.evaluate(()=>document.querySelector('#menu-start').click());await p.waitForTimeout(600);
await p.screenshot({path:O+tag+'_resume.png'});console.log(await F.evaluate(()=>document.querySelector('#overlay').innerText.replace(/\n+/g,' / ')));
await F.evaluate(()=>document.querySelector('#overlay .ov-actions button').click());
let ok=false;for(let i=0;i<60&&!ok;i++){await p.waitForTimeout(500);ok=await F.evaluate(()=>{const k=document.querySelector('.st-skip');if(k&&!document.querySelector('#kj'))window.__sawStory=true;return !!window.__B?.m})}
console.log('duel',ok,'story before duel',await F.evaluate(()=>!!window.__sawStory),'losses',await F.evaluate(()=>window.__B?.losses+'/'+window.__B?.kept+'/ease'+window.__B?.m?.ease));
await p.waitForTimeout(1500);await p.screenshot({path:O+tag+'_duel.png'});
const portrait=+h>+w;
if(portrait){await F.click('.rot-menu',{timeout:3000});await p.waitForTimeout(200);await p.screenshot({path:O+tag+'_rot2.png'});await F.click('.rot-menu');}
else{await F.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(400);console.log('paused by hide',await F.evaluate(()=>__B.userPaused));await F.evaluate(()=>{delete document.hidden});
await p.screenshot({path:O+tag+'_pause.png'});await F.click('.kj-return');await p.waitForTimeout(200);await p.screenshot({path:O+tag+'_leave.png'});
 if(process.env.LOSE){await F.evaluate(()=>{__B.setPaused(false);__B.m.over='lose';__B.m.phase='over'; __B.onOver('lose');__B.endScreen()});await p.waitForTimeout(3500);await p.screenshot({path:O+tag+'_lose.png'});console.log(await F.evaluate(()=>document.querySelector('#kj .end').innerText.replace(/\n+/g,' / ')));await F.evaluate(()=>document.querySelector('#kj .end [data-a=retry]').click());await p.waitForTimeout(6000);console.log('retry',await F.evaluate(()=>[__B.losses,__B.m?.ease]))}
 else if(process.env.WIN){await F.evaluate(()=>{__B.setPaused(false);__B.m.over='win';__B.m.phase='over';__B.onOver('win');__B.endScreen()});await p.waitForTimeout(2500);await F.evaluate(()=>document.querySelector('#kj .end [data-a=exit]').click());for(let i=0;i<50;i++){await p.waitForTimeout(500);const d=await F.evaluate(()=>{const k=document.querySelector('.st-skip');if(k)k.click();return !document.querySelector('#kj')&&!document.querySelector('#overlay').hidden});if(d)break}await p.screenshot({path:O+tag+'_win.png'});console.log(await F.evaluate(()=>document.querySelector('#overlay').innerText.replace(/\n+/g,' / ').slice(0,300)))}
 else await F.click('.kj-return');}
await p.waitForTimeout(1500);await p.screenshot({path:O+tag+'_after.png'});
console.log('after',await F.evaluate(()=>[!!document.querySelector('#kj'),document.querySelector('#menu').hidden,document.querySelector('#worldmap').hidden,JSON.stringify(JSON.parse(localStorage['endless_war.save.v1']).duels),JSON.parse(localStorage['endless_war.save.v1']).cleared.join()]));
console.log('err',p.er.join('|'));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)})
