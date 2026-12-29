// npm install --no-save sharp in a tools checkout. Masters remain byte-for-byte unchanged.
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../..');
const asset=path.resolve(__dirname,'../assets');
const stage=path.join(root,'assets/runtime/pic/stage');
const source=path.join(root,'assets/source/pic');
async function encode(master,dest,w,h) {
  if(process.argv.includes('--missing') && await fs.stat(dest).catch(()=>false))return;
  const input=sharp(master);
  const meta=await input.metadata();
  await fs.mkdir(path.dirname(dest),{recursive:true});
  if(w && h){
    assert(meta.width>=w);
    // Native original retained separately. Only fit down with a transparent letterbox as required.
    if(meta.width!==w||meta.height!==h)input.resize(w,h,{fit:'contain',withoutEnlargement:true,background:'#00000000'});
  }
  const raster=await input.png().toBuffer();
  const webp=await sharp(raster).webp({lossless:true,effort:5,exact:true}).toBuffer();
  const pixels=buf=>sharp(buf).ensureAlpha().raw().toBuffer();
  const a=await pixels(raster),b=await pixels(webp);
  assert.equal(a.length,b.length);
  let changed=0,hidden=0;
  for(let i=0;i<a.length;i+=4){
    if(a[i+3]!==b[i+3])changed++;
    else if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){
      if(a[i+3])changed++;else hidden++;
    }
  }
  assert.equal(changed,0);
  const dst=await sharp(webp).metadata();
  if(w){assert.equal(dst.width,w);assert.equal(dst.height,h);}
  await fs.writeFile(dest,webp);
  console.log(path.basename(dest),dst.width,dst.height,webp.length,'changed',changed,'alpha0RGB',hidden);
  if(w && h && (meta.width!==w||meta.height!==h)){
    await fs.writeFile(master.replace('.png','_spec.png'),raster);
  }
}
async function build() {
  if(process.argv.includes('--flight-art')){
    const samples=require('../../assets/records/game_center_record04_skybound_riders_flight.json');
    for(const e of samples.originals){
      await encode(path.join(root,e.path),path.join(root,e.runtime),e.width,e.height);
    }
    return;
  }
  if(!process.argv.includes('--game')){
    for(const id of ['desktop','mobile']){
      await encode(path.join(source,'hub-stage/game_center_stage_skybound-riders_'+id+'.png'),path.join(stage,'skybound-riders_'+id+'.webp'));
    }
    for(const id of ['logo_zh','logo_en','logo_ja','icon_base']){
      const icon=id==='icon_base';
      await encode(path.join(source,'hub-refresh/game_center_game05_skybound_riders_'+id+'.png'),
        path.join(stage,'skybound-riders_'+(icon?'icon':id)+'.webp'),icon?1024:1536,1024);
    }
  }
  if(process.argv.includes('--hub'))return;
  for(const dir of ['menu','world','branding']){
    const src=path.join(asset,'source/pic',dir);
    const files=await fs.readdir(src).catch(()=>[]);
    for(const file of files.filter(f=>f.endsWith('.png'))){
      await encode(path.join(src,file),path.join(asset,'runtime/pic',dir,file.replace('.png','.webp')));
    }
  }
}
build().catch(e=>{console.error(e);process.exitCode=1});
