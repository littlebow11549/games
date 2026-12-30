// Build only the small, separate previews for the map selector, from the
// project's own map data. The installed full-resolution charts are unaltered.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {atlas} from '../../js/atlas/catalog.js';
const sharp=createRequire(import.meta.url)('sharp');
sharp.concurrency(1);
const folder=name=>fileURLToPath(new URL('../../assets/'+name+'/pic/atlas/',import.meta.url));
const tiles=Object.values(atlas).flatMap(c=>c.zones?Object.values(c.zones).map(z=>z.detail):[c.detail]);
for(const tile of tiles){
  const name=tile.file.replace('.webp',''),dest=name+'_mini';
  const png=folder('source')+dest+'.png',webp=folder('runtime')+dest+'.webp';
  await sharp(folder('source')+name+'.png').resize(176,176).sharpen({sigma:.6}).png({compressionLevel:9}).toFile(png);
  const delivery=await sharp(png).webp({lossless:true,effort:5}).toFile(webp);
  assert.deepEqual(await sharp(png).raw().toBuffer(),await sharp(webp).raw().toBuffer());
  console.log(dest,delivery.width,delivery.height,delivery.size);
}
