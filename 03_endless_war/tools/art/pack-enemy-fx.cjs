// Offline compositor for the four AR-051 C review sheets. Run with Node + sharp.
const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs/promises');
const game = path.resolve(__dirname, '../..');
const master = path.join(game, 'assets/records/ar051_enemy_fx/keyframes.png');
const cell = 256;
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

async function keyframes() {
  const {width, height} = await sharp(master).metadata();
  const rows = [];
  for (let y = 0; y < 4; ++y) {
    const frames = [];
    for (let x = 0; x < 4; ++x) {
      const left = Math.round(x * width / 4), top = Math.round(y * height / 4);
      frames.push(await sharp(master).extract({left, top, width: Math.round((x + 1) * width / 4) - left,
        height: Math.round((y + 1) * height / 4) - top}).resize(cell, cell).ensureAlpha().png().toBuffer());
    }
    rows.push(frames);
  }
  return rows;
}

// Interpolate in premultiplied alpha, preserving dark outlines and clear gutters.
async function blend(a, b, t) {
  const [left, right] = await Promise.all([sharp(a).raw().toBuffer(), sharp(b).raw().toBuffer()]);
  const out = Buffer.alloc(left.length);
  for (let i = 0; i < out.length; i += 4) {
    const w1 = left[i + 3] * (1 - t), w2 = right[i + 3] * t, alpha = w1 + w2;
    out[i + 3] = Math.round(alpha);
    if (!out[i + 3]) continue;
    for (let ch = 0; ch < 3; ++ch) out[i + ch] = Math.round((left[i + ch] * w1 + right[i + ch] * w2) / alpha);
  }
  return sharp(out, {raw:{width:cell, height:cell, channels:4}}).png().toBuffer();
}
async function loop(frames) {
  const out = [];
  for (let i = 0; i < frames.length; ++i) out.push(frames[i], await blend(frames[i], frames[(i+1)%frames.length], 0.5));
  return out;
}
async function fit(im, size, opacity = 1) {
  const tile = await sharp(im).resize(size,size).linear([1,1,1,opacity],[0,0,0,0]).png().toBuffer();
  return sharp({create:{width:cell,height:cell,channels:4,background:transparent}})
    .composite([{input:tile,gravity:'centre'}]).png().toBuffer();
}
async function muzzle(im) {
  // The muzzle star is at the left end of each streak. Feather the extracted
  // footprint to transparent before fitting it on the projectile origin.
  const n = 82, raw = await sharp(im).extract({left:0,top:77,width:n,height:n}).raw().toBuffer();
  for (let y = 0; y < n; ++y) for (let x = 0; x < n; ++x) {
    const k = Math.max(0, Math.min(1, (n - 1 - x) / 21, x / 6, y / 7, (n - 1 - y) / 7));
    raw[(y*n+x)*4+3] *= k;
  }
  return sharp(raw,{raw:{width:n,height:n,channels:4}}).png().toBuffer();
}
async function pack(name, frames) {
  const file = path.join(game, 'assets/source/pic/fx', 'endless_war_fx_enemy_'+name+'_v1.png');
  const encoded = await sharp({create:{width:4*cell,height:frames.length/4*cell,channels:4,background:transparent}})
    .composite(frames.map((input,i)=>({input,left:i%4*cell,top:Math.floor(i/4)*cell}))).png().toBuffer();
  await fs.writeFile(file, encoded);
  await sharp(encoded).webp({lossless:true,effort:6}).toFile(path.join(game,'assets/runtime/pic/fx','enemy_'+name+'.webp'));
}

(async()=>{
  const [spit, pool, light, blast] = await keyframes();
  await pack('spit', await loop(spit));
  await pack('spit_pool', await loop(pool));
  const tracer = await loop(await Promise.all(light.map(f=>sharp(f).flop().png().toBuffer())));
  const sparks = await Promise.all(light.map(muzzle));
  const flash = [];
  for (const [i,size,alpha] of [[0,210,1],[1,224,1],[2,196,1],[3,174,.95],[0,150,.86],[1,128,.72],[2,110,.48],[3,88,.25]])
    flash.push(await fit(sparks[i],size,alpha));
  await pack('tracer', [...tracer,...flash]);
  const burst = [];
  for(const size of [146,174,207,249]) burst.push(await fit(blast[0],size));
  burst.push(await fit(blast[1],209),blast[1],await blend(blast[1],blast[2],.62),blast[2],
    await blend(blast[2],blast[3],.55),blast[3],await fit(blast[3],239,.72),await fit(blast[3],223,.32));
  await pack('selfdestruct',burst);
})().catch(e=>{console.error(e);process.exitCode=1;});
