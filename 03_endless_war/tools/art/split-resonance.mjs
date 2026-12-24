// Runtime sprite atlas slicing. Keep the three original masters unchanged.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const src = root + 'assets/source/pic/ui/ar044/endless_war_';
const out = root + 'assets/runtime/pic/ui/ult-gallery/';
const combat = key => JSON.parse(readFileSync(root + 'data/combat/' + key + '.json'));
function convert(...args) {
  const dest = args.pop();
  execFileSync('convert', [...args, dest]);
  const rgba = files => execFileSync('convert',[...files,'-depth','8','rgba:-'],{maxBuffer:10000000});
  if (!rgba(args).equals(rgba([dest]))) throw Error('Pixel mismatch '+dest);
  console.log(dest.split('/').at(-1), 'RGBA identical');
}
for (const [i, id] of ['weiyan','shenting','baizhi','yueli','hailan','shipo'].entries()) {
  const x = i%2*627+2, y = Math.floor(i/2)*418+2;
  convert(src+'resonance_v1.png','-crop','623x414+'+x+'+'+y,'+repage','-define','webp:lossless=true',out+'spirit_'+id+'.webp');
}
for (const [i, id] of ['bond_weiyan_shenting','bond_shenting_baizhi','bond_weiyan_baizhi','bond_yueli_weiyan','bond_hailan_shipo'].entries()) {
  if (!combat('resonance').bonds.list.some(b => b.id === id)) throw Error(id);
  const x = i%2*768, y = [65,362,673][Math.floor(i/2)];
  convert(src+'bond_titles_zh-Hant_v1.png','-crop','768x296+'+x+'+'+y,'+repage','-strip','PNG32:'+out+'title_'+id+'_zh-Hant.png');
}
convert(src+'bifang_title_zh-Hant_v1.png','-strip','PNG32:'+out+'title_weiyan_zh-Hant.png');
