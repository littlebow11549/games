// Lossless sprite extraction. Keep the artist's colours, alpha and native pixels.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const base = fileURLToPath(new URL('../../assets/', import.meta.url));
const sheet = base + 'source/pic/ui/ar044/endless_war_ultimate_titles_zh-Hant_v3.png';
const rows = [['shenting','baizhi'], ['yueli','hailan'], ['shipo','divine']];
const x = [0,761,1536], y = [44,360,676];
for (const [row, keys] of rows.entries()) {
  for (const [col, key] of keys.entries()) {
    const dest = base + 'runtime/pic/ui/ult-gallery/title_' + key + '_zh-Hant.png';
    const crop = [sheet, '-crop', (x[col+1]-x[col])+'x316+'+x[col]+'+'+y[row], '+repage'];
    execFileSync('convert', [...crop, '-define', 'png:exclude-chunk=date,time', 'PNG32:'+dest]);
    const rgba = files => execFileSync('convert', [...files, '-depth', '8', 'rgba:-']);
    if (!rgba(crop).equals(rgba([dest]))) throw Error('pixel mismatch: '+key);
    console.log(key, 'RGBA identical');
  }
}
