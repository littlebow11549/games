// node tools/audit.cjs [--write] — requires Sharp. Paths are relative to the repository.
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const assert=require('node:assert/strict');
const sharp=require('sharp');
process.chdir(path.resolve(__dirname,'../..'));
const game='05_skybound_riders/';
const asset=game+'assets/';
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const own=json(asset+'records/skybound_riders_record01_art.json');
const hub=json('assets/records/game_center_record03_skybound_riders.json');
const flightArt=json('assets/records/game_center_record04_skybound_riders_flight.json');
const catalog={ticket:own.ticket,build:own.release,relativeTo:'littlebow11549/games',images:[],sounds:[],licenses:[]};
function file(path){
  const content=fs.readFileSync(path);
  return {path,bytes:content.length,sha256:crypto.createHash('sha256').update(content).digest('hex')};
}
async function image(path){
  const {width,height,space,hasAlpha}=await sharp(path).metadata();
  return {...file(path),width,height,space,hasAlpha};
}
function wave(p){
  const data=fs.readFileSync(p);
  assert.equal(data.toString('ascii',8,12),'WAVE');
  let pos=12,format,bytes;
  while(pos+8<=data.length){
    const len=data.readUInt32LE(pos+4),kind=data.toString('ascii',pos,pos+4);
    if(kind==='fmt ')format={type:data.readUInt16LE(pos+8),channels:data.readUInt16LE(pos+10),
      rate:data.readUInt32LE(pos+12),bits:data.readUInt16LE(pos+22)};
    if(kind==='data')bytes=len;
    pos+=8+len+(len&1);
  }
  assert.equal(format.type,1);assert([1,2].includes(format.channels));assert.equal(format.bits,16);
  return {...file(p),...format,seconds:bytes/format.rate/format.channels/2};
}
async function run(){
  const seen=new Set();
  for(const e of [...hub.originals,...own.originals,...flightArt.originals]){
    assert(!seen.has(e.id));seen.add(e.id);
    for(const f of e.consumer.split(' / '))assert(fs.existsSync(f),f);
    const target={id:e.id,source:await image(e.path),consumer:e.consumer};
    assert.equal(target.source.sha256,e.sha256,e.id+' master');
    if(e.spec)target.spec=await image(e.spec);
    if(e.runtime){
      target.runtime=await image(e.runtime);
      const left=target.spec||target.source,right=target.runtime;
      assert.equal(left.width,right.width);assert.equal(left.height,right.height);
      const raw=p=>sharp(p).ensureAlpha().raw().toBuffer();
      const [a,b]=await Promise.all([raw(left.path),raw(right.path)]);
      let diff=0,transparentRGB=0;
      for(let i=0;i<a.length;i+=4){
        if(a[i+3]!==b[i+3])diff++;
        else if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){
          if(a[i+3])diff++;else transparentRGB++;
        }
      }
      assert.equal(diff,0,e.id+' pixel changes');
      target.difference={visiblePixels:diff,fullyTransparentRGB:transparentRGB};
      if(e.id.startsWith('logo'))assert(right.hasAlpha&&right.width===1536&&right.height===1024);
      if(e.id==='icon'||e.id==='flightIcon')assert(right.width===1024&&right.height===1024);
    }else assert(e.id.startsWith('sheet'));
    catalog.images.push(target);
  }
  for(const s of own.sounds){
    const source=wave(s.path),speech=s.runtime.endsWith('.mp3');
    if(s.sha256)assert.equal(source.sha256,s.sha256);
    assert(fs.existsSync(s.consumer));assert.equal(source.seconds,s.seconds);
    assert.equal(source.channels,speech?1:2);
    let runtime;
    if(speech){
      const info=json(asset+'records/navigation-voice.json');
      const language=Object.values(info.languages).find(row=>row.runtime===path.basename(s.runtime));
      assert.equal(language.source,path.basename(s.path));
      let end=0;
      for(const [start,duration,line] of Object.values(language.segments)){
        assert(start>=end&&duration>.3&&line.trim());
        end=start+duration;
      }
      assert(end<source.seconds);
      const audio=fs.readFileSync(s.runtime);
      assert(audio.length>20000&&audio.toString('ascii',0,3)==='ID3');
      runtime={...file(s.runtime),seconds:language.seconds,segments:Object.keys(language.segments).length};
    }else{
      runtime=wave(s.runtime);
      assert.equal(runtime.channels,2);
    }
    assert.equal(runtime.seconds,s.deliverySeconds??(s.path.includes('_wind')?8.7:3.2));
    catalog.sounds.push({source,runtime,consumer:s.consumer});
  }
  // The review sheets are native PNG rows, not resized stand-alone images.
  // Keep their activation and source rectangles distinct from current art.
  const review=json(asset+'records/flight-emblems.json');
  const originals=json(asset+'records/flight-emblems-source.json');
  const registered=new Set(),masters=new Set();
  for(const sheet of review.sheets){
    const id=sheet.id;
    assert(!registered.has(id));registered.add(id);
    const source=await image(asset+sheet.source),runtime=await image(asset+sheet.file);
    assert.equal(source.sha256,sheet.sourceSHA256);assert.equal(runtime.sha256,sheet.sha256);
    assert.equal(runtime.bytes,sheet.bytes);
    assert.ok(source.hasAlpha&&runtime.hasAlpha);
    const {width,height}=sheet,y=sheet.sourceRow*height;
    assert.equal(source.width,width);assert.equal(runtime.width,width);assert.equal(runtime.height,height);
    assert.ok(y>=0&&y+height<=source.height);
    assert.ok(originals.inputs.some(p=>originals.path.replace('{id}',p.id)===sheet.source));
    masters.add(sheet.source);
    const [a,b]=await Promise.all([source,runtime].map(im=>sharp(im.path).ensureAlpha().raw().toBuffer()));
    assert.ok(a.subarray(4*y*width,4*(y+height)*width).equals(b),id+' all channels');
    const consumer=['js/icons.js','js/hud.js','js/views.js','css/abilities.css'].map(n=>game+n);
    for(const path of consumer)assert(fs.existsSync(path));
    catalog.images.push({id:'emblems_'+id,review:review.review,source,sourceFrame:[0,y,width,height],
      runtime,consumer:consumer.join(' / '),difference:{visiblePixels:0,fullyTransparentRGB:0}});
  }
  assert.equal(registered.size,6);
  assert.equal(masters.size,4);
  const fonts=asset+'runtime/fonts/';
  for(const key of ['barlow-condensed','rajdhani']){
    const files=fs.readdirSync(fonts).filter(n=>n.startsWith(key));
    assert.equal(files.length,2);
    catalog.licenses.push({id:key,license:'OFL-1.1',files:files.sort().map(n=>file(fonts+n))});
  }
  const vendor=game+'vendor/three/';
  catalog.licenses.push({id:'three',version:'0.188.0',license:'MIT',
    files:['LICENSE','three.module.js','three.core.js'].map(n=>file(vendor+n))});
  // AR-122 masters remain in the delivery directory. Ship only independent
  // mobile/medium/high derivatives and verify the texture paths are internal.
  const region='docs/art-requests/deliveries/AR-122/';
  const supplied=json(region+'manifest-v1.json').jobs;
  const models=asset+'runtime/models/';
  catalog.characters=[];
  for(const current of fs.readdirSync(models).filter(n=>n.endsWith('.glb')).sort()){
    const raw=fs.readFileSync(models+current);
    assert.equal(raw.readUInt32LE(0),0x46546c67);
    assert.equal(raw.readUInt32LE(8),raw.length);
    const g=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
    const {role,quality,sourceSHA256,forward,metresPerUnit,eyeAnchor}=g.extras;
    assert.equal(sourceSHA256,supplied.find(a=>a.id===role).sha256);
    const n=['blade','angel','pilot','psy','armor'].indexOf(role)+1;
    assert.equal(current,`skybound_riders_charactor0${n}_${role}_ar122_${quality}.glb`);
    assert.equal(forward,'-Z');
    const clips=g.animations.map(a=>a.name);
    assert.deepEqual(clips,['Hover','Launch','Glide','BankLeft','BankRight','Climb','Dive','Boost','Impact']);
    assert.equal(g.images.length,3);assert.equal(g.materials.length,1);
    assert(g.images.every(i=>i.mimeType==='image/jpeg'&&!i.uri&&g.bufferViews[i.bufferView]));
    const packed=28+raw.readUInt32LE(12);
    const textures=await Promise.all(g.images.map(async i=>{
      const view=g.bufferViews[i.bufferView],start=packed+view.byteOffset;
      const {width,height}=await sharp(raw.subarray(start,start+view.byteLength)).metadata();
      return {texture:i.name,width,height};
    }));
    catalog.characters.push({ticket:'AR-122',role,quality,sourceSHA256,metresPerUnit,forward,eyeAnchor,
      clips,triangles:g.accessors[g.meshes[0].primitives[0].indices].count/3,joints:g.skins[0].joints.length,textures,...file(models+current)});
  }
  assert.equal(catalog.characters.length,15);
  catalog.geometry=fs.readdirSync(models).filter(n=>n.endsWith('.bin')).sort().map(n=>file(models+n));
  const coordinates=json(asset+'records/geodata.json');
  assert.equal(catalog.geometry.length,16);
  assert.equal(coordinates.cities.length,3);
  for(const city of coordinates.cities){
    assert.equal(Object.keys(city.files).length,3);
    for(const db of Object.values(city.files)){
      assert.deepEqual(catalog.geometry.find(f=>f.path===game+db.path),{path:game+db.path,bytes:db.bytes,sha256:db.sha256});
    }
  }
  catalog.credits=[file(models+'CREDITS.txt'),...['geodata.json','landmarks-taiwan.md','landmarks.md',
    'navigation-voice.json','flight-icons.json','flight-emblems.json','flight-emblems-source.json'].map(n=>file(asset+'records/'+n))];
  const tracked=new Set([...catalog.images,...catalog.sounds].flatMap(x=>[x.source,x.spec,x.runtime])
    .filter(Boolean).map(x=>x.path));
  for(const dir of ['source','runtime']){
    for(const name of fs.readdirSync(asset+dir,{recursive:true})){
      if(/\.(png|webp|wav|mp3)$/i.test(name))assert(tracked.has(asset+dir+'/'+name),name+' orphan');
    }
  }
  const out=asset+'manifest.json';
  if(process.argv.includes('--write'))fs.writeFileSync(out,JSON.stringify(catalog,null,2)+'\n');
  else assert.deepEqual(json(out),catalog);
  console.log(new Set(catalog.images.map(x=>x.source.path)).size,'originals,',catalog.images.filter(x=>x.runtime).length,
    'lossless deliveries,',catalog.sounds.length,'sounds (effects and cue banks),',catalog.licenses.length,'licenses');
}
run().catch(e=>{console.error(e);process.exitCode=1});
