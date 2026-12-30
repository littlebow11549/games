// Node 24 + sharp 0.35.5. `node tools/icons/render.cjs` writes both native-size
// sheets and their frame records. A proof only run takes --proof /path.png.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const {colors,document}=require('./metal.cjs');
const root=path.resolve(__dirname,'../../assets');
sharp.concurrency(1);
const groups=[
 ['skybound_riders_skill01_abilities','abilities',['blade','angel','pilot','psy','armor']],
 ['skybound_riders_item01_pickups','pickups',['turbo','slow','energy','shield','magnet']]
];
const spec={ticket:'AR-SR16A',generator:'tools/icons/render.cjs',origin:'top-left',units:'px',sheets:[]};
const cell=512;
async function main(){
  const proof=process.argv[2]==='--proof';
  const images=[];
  for(const [name,source,keys] of groups){
    if(proof&&!fs.existsSync(path.resolve(__dirname,source+'.cjs')))continue;
    const drawings=require('./'+source+'.cjs');
    const layers=[],frames={};
    for(const [i,key] of keys.entries()){
      const svg=document(key,drawings[key](colors[key]));
      const input=await sharp(Buffer.from(svg)).png().toBuffer();
      frames[key]={x:i*cell,y:0,width:cell,height:cell};
      layers.push({input,left:cell*i,top:0});
      images.push(input);
    }
    if(proof)continue;
    const png='source/pic/icons/'+name+'.png',webp='runtime/pic/icons/'+name+'.webp';
    const opts={width:cell*5,height:cell,channels:4,background:'#00000000'};
    const src=path.join(root,png),out=path.join(root,webp);
    fs.mkdirSync(path.dirname(src),{recursive:true});fs.mkdirSync(path.dirname(out),{recursive:true});
    const rgba=await sharp({create:opts}).composite(layers).raw().toBuffer();
    // SVG antialiasing can leave hidden RGB under fully transparent pixels.
    // Store canonical clear black there in the master as well as in WebP.
    for(let i=0;i<rgba.length;i+=4)if(!rgba[i+3])rgba.fill(0,i,i+3);
    const atlas=await sharp(rgba,{raw:opts}).png({compressionLevel:6}).toBuffer();
    const encoded=await sharp(atlas).webp({lossless:true,exact:true,effort:2}).toBuffer();
    const pixels=b=>sharp(b).ensureAlpha().raw().toBuffer();
    const a=await pixels(atlas),b=await pixels(encoded);
    if(!a.equals(b)){
      const i=a.findIndex((v,i)=>v!==b[i])&~3;
      throw Error('Pixel mismatch '+name+' '+i+' '+a.slice(i,i+4).toString('hex')+' '+b.slice(i,i+4).toString('hex'));
    }
    for(let y=0;y<cell;y++)for(let x=0;x<cell*5;x++){
      if(Math.min(x%cell,cell-1-x%cell,y,cell-1-y)<3)assert.equal(a[(y*cell*5+x)*4+3],0,'Bleed '+name);
    }
    fs.writeFileSync(src,atlas);fs.writeFileSync(out,encoded);
    spec.sheets.push({png,webp,width:cell*5,height:cell,frames});
    console.log(name,atlas.length,encoded.length,'RGBA verified');
  }
  if(!proof){
    fs.writeFileSync(path.join(root,'records/flight-icons.json'),JSON.stringify(spec,null,2)+'\n');
    return;
  }
  const layers=[],rows=images.length/5,width=1000;
  let top=0;
  for(const [size,bg] of [[190,'#12243b'],[96,'#daeaf6'],[54,'#132133'],[32,'#fcf8e9'],[24,'#080f20']]){
    const height=(size+8)*rows;
    const strip=await sharp({create:{width,height,channels:3,background:bg}}).png().toBuffer();
    layers.push({input:strip,top,left:0});
    for(const [i,img] of images.entries()){
      const input=await sharp(img).resize(size).png().toBuffer();
      layers.push({input,left:100+200*(i%5)-size/2,top:top+4+Math.floor(i/5)*(size+8)});
    }
    top+=height;
  }
  await sharp({create:{width,height:top,channels:3,background:'#000'}}).composite(layers).png().toFile(process.argv[3]);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
