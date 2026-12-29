// Package only Shipo's head from the AR119 generated layer at original size.
// Run in 03_endless_war. All pixels outside that small region stay original.
const {chromium}=require('playwright'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try {
 const p=await browser.newPage();
 const url=file=>'data:image/'+file.split('.').pop()+';base64,'+fs.readFileSync(file).toString('base64');
 const original='review/ew-audit/revisions/art/prior/cg16_brief.webp',file='assets/runtime/pic/cg/cg16_brief.webp';
 const result=await p.evaluate(async urls=>{
  const [base,art]=await Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode();return img}));
  if([base,art].some(x=>x.width!==941||x.height!==1672))throw Error('Dimensions changed');
  const ctx=()=>Object.assign(document.createElement('canvas'),{width:941,height:1672}).getContext('2d');
  const scene=ctx(),head=ctx();
  scene.drawImage(base,0,0);head.save();head.translate(531,410);
  head.filter='blur(2px)';
  head.fill(new Path2D('M52 183 L64 133 L96 99 L192 104 L226 154 L225 199 L194 248 L179 281 L124 287 L97 270 L75 242 L51 218 Z'));
  head.restore();head.globalCompositeOperation='source-in';head.drawImage(art,0,0);
  scene.drawImage(head.canvas,0,0);
  return scene.canvas.toDataURL().split(',')[1];
 },[url(original),url('assets/source/pic/ar119/shipo-brief-overlay.png')]);
 execFileSync('convert',['png:-','-define','webp:lossless=true',file],{input:Buffer.from(result,'base64')});
 console.log('Changed pixels',await p.evaluate(async urls=>{
   const [a,b]=await Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode();
     const c=Object.assign(document.createElement('canvas'),{width:941,height:1672}).getContext('2d');c.drawImage(img,0,0);
     return new Uint32Array(c.getImageData(0,0,941,1672).data.buffer);
   }));
   let n=0;
   for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
     if(i%941<572||i%941>767||i/941<496||i/941>708)throw Error('Unexpected background change');
     n++;
   }
   if(n<13000)throw Error('Missing art');
   return n;
 },[url(original),url(file)]));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
