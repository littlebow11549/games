// Fixed time steps. Both sides use the same painters as the browser review page.
const fs=require('node:fs'), {chromium}=require('playwright');
const out=process.argv[3];fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
 const p=await b.newPage({serviceWorkers:'block'});
 await p.route('**/studio.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
 await p.route('**/player.js*',async r=>{
   const res=await r.fetch();
   await r.fulfill({response:res,body:await res.text()+'\n export {layer};'});
 });
 await p.goto(process.argv[2]+'/review/ew-audit/');
 await p.exposeFunction('saveFrame',(n,data)=>fs.writeFileSync(out+'/'+String(n).padStart(4,'0')+'.jpg',Buffer.from(data.split(',')[1],'base64')));
 await p.evaluate(async()=>{
   const {layer}=await import('./fx/player.js');
   const {makeRevisions}=await import('./revisions/round3.js');
   const rows=makeRevisions(...await Promise.all(['fx','art'].map(k=>fetch('./'+k+'/catalog.json').then(r=>r.json()))));
   const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const ctx=canvas(1120,520).getContext('2d');
   let n=0;
   for(const row of rows.filter(x=>!x.url)){
     const views=[canvas(448,280),canvas(448,280)];
     const pair=await Promise.all(views.map((c,i)=>layer({...row,id:row.baseId,revision:i*3,auditReview:i*3},c)));
     ctx.fillStyle='#050c16';ctx.fillRect(0,0,1120,520);
     function label(s,x,y,px,color){ctx.fillStyle=color;ctx.font='600 '+px+'px "Noto Sans CJK TC", sans-serif';ctx.fillText(s,x,y)}
     label(String(row.order).padStart(2,'0')+'    /    10',24,49,22,'#f6c579');
     label(row.name,165,50,28,'#f1f7ff');
     label('無盡之戰     /     特效複審',853,49,20,'#87a4c1');
     label('原版',24,100,21,'#becfe3');label('修訂版',574,100,21,'#79f6da');
     label(row.description,24,495,20,'#d6e3f0');
     for(let f=0;f<72;f++){
       for(let i=0;i<2;i++){pair[i].frame(1/48);ctx.drawImage(views[i],24+550*i,118,522,326)}
       ctx.fillStyle='#4dcab6';ctx.fillRect(24,451,1072*(f+1)/72,3);
       await window.saveFrame(n++,ctx.canvas.toDataURL('image/jpeg',.96));
     }
     pair.forEach(p=>p.close?.());
   }
 });
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
