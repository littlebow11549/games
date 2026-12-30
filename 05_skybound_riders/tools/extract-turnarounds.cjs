// Export the three character frames from the actual non-uniform reference
// sheets. Do not divide the 2172 px canvas into equal thirds: fingers cross
// those boundaries. Preserve every native pixel and centre on a common field.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const directory=path.resolve(__dirname,'../assets/source/pic/sheet');
const out=process.argv[2];
if(!out)throw Error('Pass an output directory for Tripo source frames');
const frame=896, sources=fs.readdirSync(directory).filter(f=>f.endsWith('.png')).sort();
const anchors=[[426,1056,1748],[415,1059,1760],[426,1083,1746],[449,1072,1726],[386,1077,1786]];
const labels=['front','side-facing-right','back'];
const margins=[[0,863],[863,1265],[1265,2172]];
(async()=>{
 assert.equal(sources.length,5);
 for(const [i,file] of sources.entries()){
   const sheet=fs.readFileSync(path.join(directory,file));
   const {data,info}=await sharp(sheet).removeAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(info.width,2172);assert.equal(info.height,724);
   const folder=path.join(out,file.match(/charactor(\d\d_\w+?)_turnaround/)[1]);
   fs.mkdirSync(folder,{recursive:true});
   for(const [idx,anchor] of anchors[i].entries()){
     const [start,end]=margins[idx],width=Math.min(anchor+frame/2,end)-Math.max(anchor-frame/2,start);
     const x=Math.max(anchor-frame/2,start),left=frame/2-(anchor-x),top=(frame-info.height)/2;
     const filename=path.join(folder,(idx+1)+'_'+labels[idx]+'.png');
     const pixels=await sharp(sheet).extract({left:x,top:0,width,height:info.height}).removeAlpha().raw().toBuffer();
     // Sample the neutral field for unused gutters. Copying the bottom edge extends the boots. Never rescale the model.
     await sharp(pixels,{raw:{width,height:info.height,channels:3}})
       .extend({left,top,right:frame-width-left,bottom:top,background:{r:data[0],g:data[1],b:data[2]}}).png().toFile(filename);
     const original=await sharp(filename).extract({top,left,width,height:info.height}).raw().toBuffer();
     assert(original.equals(pixels));
     let bounds=[frame,frame,0,0];
     for(let y=0;y<info.height;y++)for(let u=start;u<end;u++){
       const p=(y*info.width+u)*3;
       const d=(data[p]-data[0])**2+(data[p+1]-data[1])**2+(data[p+2]-data[2])**2;
       if(d<47**2)continue;
       const dx=u+left-x,dy=y+top;
       bounds[0]=Math.min(bounds[0],dx); bounds[1]=Math.min(bounds[1],dy);
       bounds[2]=Math.max(bounds[2],dx); bounds[3]=Math.max(bounds[3],dy);
     }
     assert(bounds[0]>=50&&bounds[1]>50&&bounds[2]<frame-50&&bounds[3]<frame-50);
     console.log(path.basename(folder),labels[idx],bounds.join(','),'identical');
   }
 }
})().catch(e=>{console.error(e);process.exit(1)});
