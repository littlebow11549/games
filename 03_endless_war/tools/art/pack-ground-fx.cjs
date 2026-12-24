// Usage: node tools/art/pack-ground-fx.cjs <directory of the four native RGBA masters>
// Requires sharp. Writes the named AR-051 E sources and lossless review textures.
const path = require('node:path');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../../assets');
const ids = ['ally_healzone', 'ally_quake', 'ally_summon', 'foe_spawn'];
const clamp = x => Math.max(0, Math.min(1, x));

function inkBounds(pixels, width, height) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y*width+x)*4+3] < 8) continue;
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  if (right < left) throw Error('No visible paint in master');
  return {left, top, width:right-left+1, height:bottom-top+1};
}

function lightMask(id, rgba) {
  const mask = Buffer.alloc(rgba.length,255);
  for(let i=0; i<rgba.length; i+=4) {
    const r=rgba[i], g=rgba[i+1], b=rgba[i+2];
    let strength;
    if (id==='ally_healzone') strength = clamp((g+b-150)/240) * clamp((g+b-2*r+48)/65);
    else if (id==='foe_spawn') strength = clamp((r-g+5)/65) * clamp((r-75)/125);
    else strength = clamp((r+g-175)/225) * clamp((r-b+12)/72);
    mask[i+3] = Math.round(rgba[i+3] * strength);
  }
  return mask;
}

async function pack(id, directory) {
  const file = path.join(directory,id+'.png');
  const {data, info} = await sharp(file).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const box = inkBounds(data,info.width,info.height);
  const ink = await sharp(file).extract(box).resize({width:920,height:920,fit:'inside'}).png().toBuffer();
  const paint = await sharp({create:{width:1024,height:1024,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
    .composite([{input:ink,gravity:'centre'}]).png().toBuffer();
  const rgba = await sharp(paint).raw().toBuffer();
  const mask = await sharp(lightMask(id,rgba),{raw:{width:1024,height:1024,channels:4}}).png().toBuffer();
  for (const [suffix,input] of [['',paint],['_mask',mask]]) {
    await fs.writeFile(path.join(root,'source/pic/fx','endless_war_fx_'+id+suffix+'_v1.png'),input);
    await sharp(input).resize(512,512).webp({lossless:true,effort:6})
      .toFile(path.join(root,'runtime/pic/fx','ground_'+id+suffix+'.webp'));
  }
  console.log(id, info.width, info.height, box);
}
(async()=>{
  if (!process.argv[2]) throw Error('Supply a directory containing the four native PNG masters');
  for (const id of ids) await pack(id,process.argv[2]);
})().catch(e=>{console.error(e);process.exitCode=1;});
