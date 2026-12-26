/* Layout only. Preserve every HUD pixel, with no cropping or overlays. */
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const {writeFileSync}=require('fs');
const [before,after,out]=process.argv.slice(2);
if(!GlobalFonts.registerFromPath(process.env.EW_FONT,'TC'))throw Error('Set EW_FONT to Noto Sans CJK TC Bold');
async function board(name,rows) {
 const files=await Promise.all(rows.flatMap(([id])=>[before,after].map(prefix=>loadImage(prefix+'-'+id+'.png'))));
 const {width:w,height:h}=files[0], small=w<650;
 const pad=small?24:40, gap=small?16:24, width=pad*2+w*2+gap, top=small?132:165, row=h+(small?68:80);
 const c=createCanvas(width,top+row*rows.length+pad),ctx=c.getContext('2d');
 ctx.fillStyle='#0a1424';ctx.fillRect(0,0,c.width,c.height);
 function txt(str,x,y,size,col='#ecf4ff',align='left'){
   ctx.textAlign=align;ctx.fillStyle=col;ctx.font=size+'px TC';ctx.fillText(str,x,y);
 }
 const gold='#ffce76',teal='#78edda';
 txt('無盡之戰   /   '+(small?'迷宮首領':'巨獸決戰'),pad,small?51:70,small?32:47);
 txt('EW–TRIPO–4    /    R1',width-pad,small?49:65,small?19:26,'#98adc6','right');
 for(let i=0;i<2;i++){
   const x=pad+i*(w+gap);
   ctx.fillStyle=i?gold:'#6183a6';ctx.fillRect(x,top-18,w,3);
   txt(i?'新版    Tripo 綁骨模型':'前版    EW-FOUR 模型',x,top-35,small?24:32,i?gold:'#b4c9e0');
 }
 rows.forEach(([id,label],r)=>{
   const y=top+r*row;
   txt(id.slice(0,3)+'     '+label,pad,y+row-h-24,small?25:30,teal);
   files.slice(2*r,2*r+2).forEach((im,i)=>{
     if(im.width!==w||im.height!==h) throw Error('mismatched viewport');
     ctx.drawImage(im,pad+i*(w+gap),y+row-h);
   });
 });
 writeFileSync(out+'/'+name+'.jpg',c.toBuffer('image/jpeg',95));
}
(async()=>{
 await board('EW-arena',[['3-2arena','夔'],['4-2arena','狍鴞'],['6-1arena','帝江・真身']]);
 await board('EW-maze',[['1-1','小型巨獸'],['4-2','狍鴞・變身後']]);
})();
