// Pause network responses on the shipping portrait menu. The user can keep
// selecting, consulting a skill and reading pickup help while images arrive.
const {launch,newPage,origin,out}=require('./browser.cjs');
const {writeFileSync}=require('node:fs'),{join}=require('node:path');
const assert=require('node:assert/strict');
const roles=['blade','angel','pilot','psy','armor'];
const spec=require('../assets/records/flight-emblems.json');
const deferred=()=>{let done;return {wait:new Promise(r=>done=r),done}};
async function trial(browser,corrupt){
 const {page:p,errors,snap}=await newPage(browser,390,844,true);
 p.setDefaultTimeout(125000);
 const pending=new Map(),files=new Set(),marks=new Set();
 for(const s of spec.sheets)pending.set(s.file.split('/').pop(),deferred());
 const resume=()=>{for(const gate of pending.values())gate.done()};
 const act=key=>p.locator('[data-do='+key+']').first().click();
 const choose=id=>p.locator('[data-do=select][data-id='+id+']').click();
 const read=async(selector,n)=>{
   const items=await p.locator(selector+' .emblem-mark').evaluateAll(nodes=>nodes.map(el=>{
     const b=el.getBoundingClientRect();
     return {d:el.querySelector('path').getAttribute('d'),w:b.width,h:b.height,
       key:el.parentNode.dataset.emblem,hidden:el.parentNode.getAttribute('aria-hidden')};
   }));
   assert.equal(items.length,n);
   for(const item of items){
     assert(item.w>10&&Math.abs(item.w-item.h)<1,item.key+' '+item.w+'×'+item.h);
     assert.equal(item.hidden,'true');
     assert.ok(item.d.length>=8);marks.add(item.d);
   }
 };
 try{
   await p.route('**/pic/icons/*',async route=>{
     const name=new URL(route.request().url()).pathname.split('/').pop();
     files.add(name);
     if(!pending.has(name))return route.fallback();
     await pending.get(name).wait;
     if(corrupt)return route.fulfill({status:200,contentType:'image/webp',body:'bad image data'});
     return route.fallback();
   });
   await p.goto(origin+'05_skybound_riders/?map=streets&from=game-center&art=celestial&lang=zh-Hant');
   await act('modes');
   await p.locator('[data-do=mode][data-id=free]').click();
   for(const id of roles){
     await choose(id);await read('.duo',2);
     await p.locator('[data-do=skillInfo][data-id=Alt]').click();
     await p.locator('[data-tip=Alt]').waitFor({state:'visible'});
   }
   if(!corrupt)await snap('waiting-skills');
   await act('controls');
   await read('.perks',5);
   await read('.guide p',1);
   if(!corrupt)await snap('waiting-items');
   assert.equal(marks.size,15);
   assert.equal([...files].filter(k=>!pending.has(k)).length,0);
   resume();
   await p.waitForFunction(()=>document.querySelectorAll('.emblem-mark').length===0);
   await p.waitForFunction(()=>document.querySelectorAll('.perks .ico').length===5);
   if(corrupt){
     assert.equal(await p.locator('.celestial').count(),0);
     assert.equal(await p.locator('.guide p i.insignia.ability').count(),1);
     assert.equal(await p.locator('.perks i.insignia.item').count(),5);
     await snap('restore-items');
   }else{
     assert.equal(await p.locator('.guide p .celestial').count(),1);
     assert.equal(await p.locator('.perks .celestial').count(),5);
   }
   await p.keyboard.press('Escape');
   await p.locator('.perks').waitFor({state:'hidden'});
   for(const id of roles){
     await choose(id);
     await p.waitForFunction(()=>!document.querySelector('.duo .emblem-mark'));
     assert.equal(await p.locator('.duo .celestial').count(),corrupt?0:2);
     assert.equal(await p.locator('.duo svg.secondary').count(),corrupt?1:0);
     assert.equal(await p.locator('.duo i.insignia.ability').count(),corrupt?1:2);
     assert.equal(await p.locator('.duo .ico').count(),2);
   }
   if(corrupt)await snap('restore-skills');
   assert.equal(files.size,corrupt?8:6,JSON.stringify([...files]));
   assert.deepEqual(errors,[]);
   return {corrupt,distinct:marks.size,files:[...files],errors};
 }finally{resume();await p.close()}
}
(async()=>{
 const b=await launch();
 try{
   const results=[await trial(b,false),await trial(b,true)];
   writeFileSync(join(out,'network.json'),JSON.stringify(results,null,2)+'\n');
   console.log('OK 15 marks before decode, 6 sheets when ready, broken images revert to classic');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
