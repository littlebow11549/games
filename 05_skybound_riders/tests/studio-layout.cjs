// Measure the shipping 3D viewer markup in every locale. The renderer is
// unnecessary for text metrics. See studio.cjs for live model and camera QA.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
const sizes=[[320,568],[350,700],[351,720],[360,800],[375,667],[390,844],[412,915],
  [430,932],[480,854],[540,720],[768,1024],[568,320],[667,375],[844,390],[1366,768]];
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,390,844,true);
  await p.goto(origin+'05_skybound_riders/?stage=riders&lang=zh-Hant');
  await p.locator('.riders').waitFor();
  let count=0;
  const failures=[];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   const result=await p.evaluate(async()=>{
    const {screen}=await import('./js/views.js?v=r54-world');
    const {translate}=await import('./js/i18n.js?v=r54-world');
    const {RIDERS}=await import('./js/config.js?v=r54-world');
    const menu=document.querySelector('#menu'),problems=[];
    let n=0;
    for(const lang of ['zh-Hant','en','ja']){
     document.documentElement.lang=lang;
     for(const id of RIDERS){
      menu.innerHTML=screen({page:'studio',settings:{lang},pick:{id}});
      const label=menu.querySelector('h1'),left=menu.querySelector('.return'),right=menu.querySelector('.inspect');
      if(id===RIDERS[0]){
       await document.fonts.load(getComputedStyle(label).fontWeight+' 24px '+getComputedStyle(label).fontFamily);
       await document.fonts.ready;
      }
      const text=document.createRange();text.selectNodeContents(label);
      for(const action of ['detailView','bodyView']){
       right.setAttribute('aria-label',translate(lang,action));
       const a=left.getBoundingClientRect(),c=right.getBoundingClientRect();
       const r=text.getBoundingClientRect(),css=getComputedStyle(label);
       const lines=Math.round(label.offsetHeight/parseFloat(css.lineHeight));
       if(lines!==1||r.left<a.right+2||r.right>c.left-2||a.left<0||c.right>innerWidth+.1||
          Math.min(a.width,a.height,c.width,c.height)<43.9||parseFloat(css.fontSize)<15)
         problems.push({lang,id,action,lines,space:Math.round(c.left-a.right),width:Math.round(r.width),font:css.fontSize});
       n++;
      }
     }
    }
    return {n,problems};
   });
   count+=result.n;
   if(result.problems.length)failures.push([width,height,result.problems]);
  }
  console.log(count,'labels checked. Issues:',JSON.stringify(failures));
  assert.equal(failures.length,0);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
