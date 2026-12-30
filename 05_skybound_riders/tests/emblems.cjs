// No mock markup. Follow the shared game center and exercise the real menus.
const {launch,newPage,origin,out}=require('./browser.cjs');
const {writeFileSync}=require('node:fs'),{join}=require('node:path');
const assert=require('node:assert/strict');
const roles=['blade','angel','pilot','psy','armor'];
const spec=require('../assets/records/flight-emblems.json');
const reports=[];
const sizes=[[390,844],[844,390],[320,568],[568,320],[1440,900]];
const langCodes=['zh-Hant','en','ja'];
async function test(b,lang,preview){
  const {page:p,snap,errors}=await newPage(b,390,844,true);
  p.setDefaultTimeout(125000);
  const files=new Set();
  const mode=preview?'review':'standard';
  p.on('request',r=>{const n=new URL(r.url()).pathname;if(n.includes('/pic/icons/'))files.add(n.split('/').pop())});
  p.on('pageerror',console.error);
  const act=key=>p.locator('[data-do='+key+']').first().click();
  const frame=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  const check=async(selector,keys)=>{
    const rows=await p.locator(selector).evaluateAll(async icons=>Promise.all(icons.map(async el=>{
      const {width:w,height:h,left,top}=el.getBoundingClientRect();
      const css=getComputedStyle(el),file=css.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
      const result={key:el.dataset.emblem,hidden:el.getAttribute('aria-hidden'),pos:css.backgroundPosition,size:css.backgroundSize,
        w,h,left,top,visible:w>0&&h>0&&left>=-.5&&left+w<=innerWidth+1&&top>=-.5&&top+h<=innerHeight+1};
      if(file){
        const i=new Image();i.src=file;await i.decode();
        Object.assign(result,{file:new URL(file).pathname.split('/').pop(),natural:[i.naturalWidth,i.naturalHeight]});
      }
      return result;
    })));
    assert.equal(rows.length,keys.length);
    for(const [i,row] of rows.entries()){
      const key=keys[i],sheet=spec.sheets.find(s=>s.frames[key]);
      assert.equal(row.hidden,'true');
      assert.ok(Math.abs(row.w-row.h)<1,JSON.stringify(row));
      if(!preview){
        assert.equal(row.key,undefined);
        if(key.endsWith('Alt'))assert.equal(row.file,undefined);
        else assert.match(row.file,/_(skill|item)01_/);
        continue;
      }
      assert.equal(row.key,key);
      assert.equal(row.file,sheet.file.split('/').pop());
      assert.deepEqual(row.natural,[sheet.width,sheet.height]);
      const [x,y,n]=sheet.frames[key].rect;
      const expected=[100*x/(sheet.width-n),sheet.height===n?50:100*y/(sheet.height-n)];
      assert.equal(row.pos,expected.join('% ')+'%',JSON.stringify(row));
      assert.equal(row.size,100*sheet.columns+'% '+100*sheet.rows+'%');
    }
    return rows;
  };
  try{
    await p.goto(origin+'?game=skybound-riders&lang='+lang+(preview?'&art=celestial':''));
    const url=new URL(await p.locator('#hero-play').evaluate(el=>el.href));
    assert.equal(url.searchParams.get('art'),preview?'celestial':null);
    assert.equal(url.searchParams.get('v'),preview?'r56-art':'r55-flight');
    assert.equal(url.searchParams.get('lang'),lang);
    assert.equal(url.pathname,'/05_skybound_riders/');
    await p.goto(url.href);
    await p.waitForSelector('.title-stack');
    assert.equal(await p.locator('.hub-link').evaluate(el=>new URL(el.href).searchParams.get('art')),preview?'celestial':null);
    assert.equal(files.size,0,'No atlas loaded on home');
    await act('modes');
    await p.locator('[data-do=mode][data-id=free]').click();
    const detail=[];
    for(const [w,h] of (preview?sizes:sizes.slice(0,1))){
      await p.setViewportSize({width:w,height:h});
      for(const id of roles){
        await p.locator('[data-do=select][data-id='+id+']').click();
        await frame();
        const rows=await check('.duo button .ico',[id+'Skill',id+'Alt']);
        const buttons=await p.locator('.duo button').evaluateAll(nodes=>nodes.map(n=>{
          const {left,top,width,height}=n.getBoundingClientRect();
          const label=n.querySelector('b');
          return {left,top,width,height,overflow:Math.max(n.scrollWidth-n.clientWidth,label.scrollWidth-label.clientWidth),text:label.textContent};
        }));
        detail.push({w,h,id,rows,buttons});
        const [a,d]=buttons;
        assert.ok(a.left+a.width<=d.left+.1&&Math.min(a.height,d.height)>=43.9,JSON.stringify(buttons));
        assert.ok(buttons.every(v=>v.overflow<=1),JSON.stringify(buttons));
        assert.equal(await p.locator('.duo .emblem-mark').count(),0);
        for(const r of rows)assert.ok(r.visible,[w,h,lang,id,JSON.stringify(r)].join(' '));
        if(h===844&&lang==='zh-Hant' || preview&&id==='angel'&&w!==1440)await snap([mode,lang,w,id].join('-'));
        await p.locator('[data-do=skillInfo][data-id=Alt]').click();
        assert.equal(await p.locator('[data-tip=Alt]').isVisible(),true);
        if(w===390&&lang==='zh-Hant'&&id==='blade')assert.equal(files.size,1,'Load the selected row first');
      }
    }
    await p.setViewportSize({width:390,height:844});
    await act('controls');await frame();
    await check('.guide p .ico.ability',[preview?'armorSkill':'psySkill']);
    const help=await check('.perks .ico',['turbo','slow','energy','shield','magnet']);
    if(lang==='zh-Hant'||preview)await snap([mode,lang,'guide'].join('-'));
    assert.equal(files.size,preview?6:2,[...files].join(' '));
    assert.deepEqual(errors,[]);
    reports.push({lang,mode,href:url.href,files:[...files],detail,help});
    console.log(mode,lang,detail.length,'selections;',help.length,'items',Math.max(...detail.flatMap(x=>x.buttons.map(v=>v.overflow))),'max overflow');
  }finally{await p.close()}
}
(async()=>{
 const b=await launch();
 try{
   for(const code of langCodes)for(const review of [true,false])await test(b,code,review);
   writeFileSync(join(out,'emblems.json'),JSON.stringify(reports,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
