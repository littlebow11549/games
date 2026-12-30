// Lossless runtime packing of a complete row per rider. Never change, scale or
// premultiply source pixels, including the RGB bytes under transparent edges.
// Run with Node 24 and sharp 0.35.5. Use --check in a checkout with sources.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const sharp=require('sharp');
sharp.concurrency(1);
const assets=path.resolve(__dirname,'../../assets');
const check=process.argv.includes('--check');
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=name=>fs.readFileSync(path.join(assets,name));
const output=(name,data)=>{
  if(check)assert.ok(read(name).equals(data),'Stale metadata '+name);
  else fs.writeFileSync(path.join(assets,name),data);
};
const sources=[
  ['skill02_blade_angel',627,['blade','angel']],
  ['skill03_pilot_psy',627,['pilot','psy']],
  ['skill04_armor',887,['armor']],
  ['item02_relics',512,null]
];
const spec={
  ticket:'AR-SR20.7A/B',review:'art=celestial',generator:'tools/icons/emblems.cjs',
  language:['zh-Hant','en','ja'],origin:'top-left',units:'px',
  pixels:'straight RGBA8, lossless',anchor:[.5,.5],
  bounds:'[x,y,w,h] in the delivery sheet. Safe insets in L,T,R,B order at alpha >= 33. All pixels are retained.',
  states:'ready, pressed, active, cooldown, disabled via CSS and SVG ring',sheets:[]
};
function insets(p,width,l,t,n){
  let left=n,right=n,top=n,bottom=n,edge=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=p[4*((y+t)*width+x+l)+3];
    if(!x||!y||x===n-1||y===n-1)edge=Math.max(a,edge);
    if(a<33)continue;
    left=Math.min(x,left);right=Math.min(n-1-x,right);
    top=Math.min(y,top);bottom=Math.min(n-1-y,bottom);
  }
  const safe=[left,top,right,bottom];
  assert.ok(Math.min(...safe)>=3 && Math.max(...safe)<n/3 && edge<=4,'Check frame registration and edges');
  return {safe,maxOuterAlpha:edge};
}
async function run(){
  let total=0;
  for(const [master,n,ids] of sources){
    const source='source/pic/icons/skybound_riders_'+master+'.png',png=read(source);
    const {data:rgba,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const width=n*(ids?2:3),height=n*(ids?1:2),pitch=width*height*4;
    assert.deepEqual([info.width,info.height,info.channels],[width,n*(ids?.length||2),4]);
    for(const [i,id] of (ids||['relics']).entries()){
      const name=ids?master.split('_')[0]+'_'+id:master;
      const file='runtime/pic/icons/skybound_riders_'+name+'.webp';
      const raw=rgba.subarray(i*pitch,(i+1)*pitch);
      const webp=check?read(file):await sharp(raw,{raw:{width,height,channels:4}})
        .webp({lossless:true,exact:true,effort:3}).toBuffer();
      const decoded=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});
      assert.deepEqual([decoded.info.width,decoded.info.height,decoded.info.channels],[width,height,4]);
      assert.ok(raw.equals(decoded.data),'Every channel must round-trip '+file);
      const frames={};
      const names=ids?[id+'Skill',id+'Alt']:['turbo','slow','energy','shield','magnet','skyComet'];
      for(const [index,key] of names.entries()){
        const x=(index*n)%width,y=Math.floor(index*n/width)*n;
        frames[key]={rect:[x,y,n,n],...insets(raw,width,x,y,n)};
      }
      if(!check)output(file,webp);
      spec.sheets.push({id,source,sourceSHA256:sha(png),sourceRow:i,file,sha256:sha(webp),bytes:webp.length,
        width,height,columns:width/n,rows:height/n,frames});
      total+=width*height;
      console.log(id,width+'x'+height,webp.length,'bytes, RGBA exact');
    }
  }
  output('records/flight-emblems.json',Buffer.from(JSON.stringify(spec,null,2)+'\n'));
  console.log(total,'pixels verified');
}
run().catch(e=>{console.error(e);process.exitCode=1});
