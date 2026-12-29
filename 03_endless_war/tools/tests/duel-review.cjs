// Launch from 03_endless_war with a local static server running.
// node tools/tests/duel-review.cjs http://127.0.0.1:8638 [comparison.png]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:896,height:1120}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.route('**/probe.html',r=>r.fulfill({contentType:'text/html',body:`
      <script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script>
      <style>body{margin:0;background:#0a1223;color:white;font:15px sans-serif}section{display:flex}
      .slot{position:relative;width:448px;height:280px}.slot span{position:absolute;left:10px;top:10px}</style>
      <body></body>`}));
    await page.goto(process.argv[2]+'/probe.html');
    const stats=await page.evaluate(async()=>{
      const {revisedDuelLayer,reviewLayer}=await import('./js/kaiju/duel-review.js');
      const {createInkStage}=await import('./js/kaiju/ink-stage.js');
      const {mountComparison}=await import('./review/ew-audit/fx/player.js');
      const catalog=await (await fetch('./review/ew-audit/fx/catalog.json')).json();
      const check=(ok,label)=>{if(!ok)throw Error(label)};
      history.replaceState(null,'','?auditReview=0');check(revisedDuelLayer({},()=>false)===null,'legacy mode');
      history.replaceState(null,'','?');
      const box=(left,width)=>{const el=document.createElement('div');
        el.getBoundingClientRect=()=>({width,height:540,left,top:0});return el};
      const world=box(0,960);
      const b={clock:0,tickers:new Set(),v:{el:world,world,fp:box(80,260),fc:box(620,260)}};
      const stage=createInkStage(b,()=>{throw Error('WebGL disabled in live test')});
      await stage.pendingBifangBreath();
      await reviewLayer('bifang-small',document.createElement('canvas'));
      check(!stage.play('xiangliu','small','c'),'pass interception');
      const stats={},pairs=[];
      const keys=['bifang-small','bifang-big','xiangliu-big','paoxiao-small'];
      for(const key of keys){
        const [actor,kind]=key.split('-');
        const who=actor==='bifang'?'p':'c';
        check(stage.play(actor,kind,who,{x:who==='p'?196:760,y:255}),key);
        const node=world.querySelector('canvas[data-duel-revision]');
        check(node?.dataset.duelRevision===key,'wrong move');
        const counts=[135,295].map(t=>{
          for(const tick of b.tickers)tick(t);
          const pixels=node.getContext('2d').getImageData(0,0,960,540).data;
          let n=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>40)n++;
          return n;
        });
        check(Math.min(...counts)>350&&counts[0]!==counts[1],key+' pixels '+counts);
        stats[key]=counts;
        for(const tick of b.tickers)tick(4000);
        check(!b.tickers.size&&node.hidden,'cleanup');
        const row=catalog.find(v=>v.id==='kaiju-'+key);
        const section=document.createElement('section');document.body.append(section);
        pairs.push(mountComparison(section,{...row,baseId:row.id}));
      }
      b.reduce=true;
      check(!stage.play('bifang','big','p'),'reduced motion');
      stage.close();check(!world.querySelector('canvas'),'dispose');
      window.pairs=pairs;
      return stats;
    });
    await page.waitForFunction(()=>[...document.querySelectorAll('canvas')].length===8&&
      [...document.querySelectorAll('canvas')].every(c=>{
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return pixels.some((p,i)=>i%4!==3&&p>70);
      }),null,{timeout:15000});
    await page.evaluate(()=>window.pairs.forEach(x=>x.pause()));
    if(process.argv[3])await page.screenshot({path:process.argv[3]});
    await page.evaluate(()=>window.pairs.forEach(x=>x()));
    assert.deepEqual(errors,[]);
    console.log('OK: default, pass, live ticks, reduced motion, cleanup, 4 comparisons',stats);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
