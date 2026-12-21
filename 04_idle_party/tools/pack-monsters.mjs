// Repack the manually approved crop boxes from the unchanged transparent originals.
// Run from the game directory with ImageMagick 7 installed.
import {readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {monsterArt} from '../js/monster-art.js';
const data=JSON.parse(readFileSync('assets/records/idle_party_monsters-art10.json'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const dest='assets/runtime/pic/monsters-art10';
mkdirSync(dest,{recursive:true});
for(const sheet of data.sheets){
  if(hash(sheet.source)!==sheet.sha256)throw Error(sheet.source+' does not match the original');
  for(const item of sheet.sprites){
    if(monsterArt(item.name)?.id!==item.id)throw Error('Name mismatch '+item.name);
    const target=dest+'/'+item.id+'.webp';
    execFileSync('magick',[sheet.source,'-crop',item.box,'+repage','-define','webp:lossless=true','-define','webp:exact=true',target]);
    execFileSync('magick',['compare','-metric','AE',sheet.source+'['+item.box+']',target,'null:'],{stdio:'pipe'});
    console.log('PASS',item.name,item.box,target);
  }
}
