// Run from any directory with sharp available to Node.
const assert = require('node:assert/strict');
const path = require('node:path');
const sharp = require('sharp');
const { buildCjk } = require('./courage-palm-cjk.cjs');

async function build() {
  const titles = path.resolve(__dirname, '../assets/runtime/lossless/pic/titles');
  const official = path.join(titles, 'brave_guy_dialogue04_勇氣超人_對話招式圖集01.webp');
  const source = path.join(__dirname, '../assets/source/pic/titles/brave_guy_dialogue04_勇氣推掌_爆框與英文字稿.svg');
  const output = process.argv[2] || path.join(titles, 'brave_guy_dialogue04_勇氣推掌_三語.webp');
  const width = 1536;
  const height = 220;
  const { zh, ja } = await buildCjk(official);
  const pixels = await sharp(source).composite([
    { input: zh, left: 0, top: 0 },
    { input: ja, left: 1024, top: 0 }
  ]).ensureAlpha().raw().toBuffer();
  const alpha = await sharp(official)
    .extract({ left: 0, top: 0, width, height })
    .ensureAlpha().extractChannel('alpha').raw().toBuffer();

  // Keep the official burst silhouette, including its lightly transparent paper texture.
  for (let i = 0; i < alpha.length; i++) {
    const channel = i * 4 + 3;
    assert(alpha[i] >= 10 || pixels[channel] <= 128, 'Lettering extends beyond the original burst');
    pixels[channel] = alpha[i];
  }
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ lossless: true, effort: 6 }).toFile(output);
}

build().catch(error => { console.error(error); process.exitCode = 1; });
