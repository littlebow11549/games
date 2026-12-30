// Open each survey from production selection, then use the map as a flight instrument.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('fs');
const sizes=[['phone',390,844,true,'zh-Hant'],['narrow',320,568,true,'en'],
 ['pocket',568,320,true,'en'],['wide',844,390,true,'ja'],
 ['pad',768,1024,true,'zh-Hant'],['pc',1440,810,false,'ja']];
const zones=['dunes','grove','cascade','frost','canyon','isles','shore'];
(async()=>{
 const browser=await launch(),book=[];
 try{
  for(const [kind,w,h,touch,lang] of sizes){
    if(process.argv.length>2&&!process.argv.slice(2).includes(kind))continue;
    const {page:p,snap,errors}=await newPage(browser,w,h,touch);
    p.on('pageerror',e=>console.error(e.stack));
    p.setDefaultTimeout(65000);
    await p.addInitScript(()=>{
      const draw=CanvasRenderingContext2D.prototype.fillText;
      window.chartError=[];
      CanvasRenderingContext2D.prototype.fillText=function(...args){
        if(this.canvas.classList.contains('survey')&&/undefined|NaN|\[object/.test(String(args[0])))chartError.push(String(args[0]));
        return draw.apply(this,args);
      };
    });
    const click=sel=>p.locator(sel).first().click();
    const go=id=>click('[data-do='+id+']'),cmd=id=>click('[data-cmd='+id+']');
    const ready=async()=>{await p.waitForSelector('.survey[data-ready=yes]');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
    const verify=async(id,save=true)=>{
      await ready();
      const result=await p.evaluate(()=>{
        const query=q=>document.querySelector(q),r=query('.survey').getBoundingClientRect();
        const clipping=[...document.querySelectorAll('.chart button,.chart select,.chart small,.chart h1,.chart-caption,.chart-key,.map-fields')].filter(el=>{
          const b=el.getBoundingClientRect();
          if(!b.width)return false;
          return b.x<-.6||b.right>innerWidth+.6||b.y<-.6||b.bottom>innerHeight+.6||el.scrollWidth>el.clientWidth+3||el.scrollHeight>el.clientHeight+2;
        }).map(x=>[x.tagName,x.className,x.innerText.slice(0,35),x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight]);
        const credit=query('#map-credit').getBoundingClientRect(),buttons=query('.chart-actions').getBoundingClientRect();
        for(const el of document.querySelectorAll('.map-tools button,.chart-actions button,#map-credit a')){
          const b=el.getBoundingClientRect();
          if(!b.width||el.disabled)continue;
          const at=document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5);
          if(!el.contains(at))clipping.push(['occluded',el.dataset.cmd||el.innerText]);
        }
        return {area:query('.chart').dataset.area,sheet:query('.survey').dataset.sheet,wh:[r.width,r.height],clip:clipping,
          overlap:credit.width>0&&credit.x<buttons.right&&credit.right>buttons.x&&credit.top<buttons.bottom-1,summary:query('.chart-caption').innerText};
      });
      if(save)await snap(kind+'-'+id);
      if(result.clip.length||result.overlap)console.error('CLIP',kind,id,result);
      book.push({kind,id,...result});
      assert(result.wh[1]>155&&result.wh[0]>230);
      assert(!/undefined|NaN/.test(result.summary));
    };
    await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang='+lang);
    await p.locator('.title-stack').waitFor();await p.evaluate(()=>document.fonts.ready);
    await go('modes');await click('[data-id=free]');await go('maps');
    const all=kind==='phone'||process.env.SR_ALL;
    for(const id of all?['taipei','shanghai','tokyo','hollywood','wild']:['taipei','wild']){
      await click('[data-id='+id+']');await go('chart');await verify(id);
      await cmd('overview');await verify(id+'-region',all||id==='wild');
      const map=p.locator('.survey'),k=()=>map.getAttribute('data-scale');
      const initial=Number(await k());await cmd('zoomIn');await ready();assert(Number(await k())>initial);
      const rect=await map.boundingBox(),cx=rect.x+.48*rect.width,cy=rect.y+.47*rect.height;
      await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx-50,cy+45,{steps:3});await p.mouse.up();
      await cmd('detail');await ready();await cmd('recenter');await ready();
      if(id==='wild')for(const zone of all?zones:['cascade','shore']){
        await p.selectOption('[data-map-field=zone]',zone);await ready();await verify(zone,zone==='cascade'||all);
      }
      const el=p.locator('[data-map-field=spot]');
      await el.selectOption({index:1});await verify(id+'-spot',all);
      const key=await el.inputValue();assert(key);
      await cmd('go');await p.waitForSelector('.maps');
      assert.equal(await p.evaluate(()=>srReview.state.plan),key);
      await go('chart');await ready();assert.equal(await el.inputValue(),key);
      await cmd('clear');assert.equal(await p.evaluate(()=>srReview.state.plan),'');
    }
    await go('back');await go('back');
    for(const mode of ['race','survive']){
      await click('[data-id='+mode+']');await go('maps');
      await click('[data-id=taipei]');await go('chart');
      await verify(mode);await go('back');await go('back');await go('back');
    }
    console.log(kind,book.filter(x=>x.kind===kind).length,errors);assert.deepEqual(errors,[]);
    assert.deepEqual(await p.evaluate(()=>chartError),[]);
    await p.context().close();
  }
  assert.deepEqual(book.filter(r=>r.clip.length||r.overlap),[]);
 }finally{fs.writeFileSync(out+'/chart.json',JSON.stringify(book,null,2));await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
