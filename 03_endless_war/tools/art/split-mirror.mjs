import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const base = fileURLToPath(new URL('../../assets/',import.meta.url));
const sheet = base + 'source/pic/cinematics/endless_war_cg';
function split(source, name, crop) {
  const output = base+'runtime/pic/mirror/'+name+'.png';
  const opts = [source, '-crop',crop,'+repage'];
  execFileSync('convert', [...opts,'-strip','PNG32:'+output]);
  const rgba = input => execFileSync('convert',[...input,'-depth','8','rgba:-'],{maxBuffer:5000000});
  if (!rgba(opts).equals(rgba([output]))) throw Error(name);
  console.log(name, 'RGBA identical');
}
[2,593,1185].forEach((x,i)=>split(sheet+'21_rewind_v1.png','loss'+i,'586x887+'+x+'+0'));
['divine','true'].forEach((id,i)=>split(sheet+'23_duel_v1.png',id,'887x887+'+(i*887)+'+0'));
// Shot 5 is a standalone approved redraw. Never overwrite it from the board.
for(const i of [0,1,2,3,5]) split(base+'source/pic/cinematics/endless_war_ed01_last-train_v1.png','ed'+(i+1),'356x718+'+(3+362*(i%3))+'+'+(3+724*Math.floor(i/3)));
