// Build the two frame, bottom-anchored gameplay texture for each new recruit.
// Source sheets are retained at native resolution. Requires ImageMagick 7.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {expansionProfiles} from '../js/roster-expansion.js';

process.chdir(fileURLToPath(new URL('../assets/',import.meta.url)));
const magick = (...args)=>execFileSync('magick',args,{maxBuffer:16000000});
const groups=[
  ['reed-shield','bell-port','kite-shot','moss-herb'],
  ['rope-knot','chalk-route','tide-buckler','kiln-gate'],
  ['swift-shuttle','wax-mender','tea-steam','hook-pilot'],
  ['glass-chime','forge-tortoise','loom-guard','flare-skater'],
  ['rain-cantor','moth-signal','dawn-suture','prism-trap'],
  ['sky-bastion','spring-crown','eclipse-bell']
];
const log=JSON.parse(readFileSync('records/idle_party_combat-r3.json'));
if (!expansionProfiles.every(({id})=>groups.flat().includes(id)))throw Error('Missing recruit');
for(const [n,group] of groups.entries()){
 const master='source/pic/combat-r61/field-0'+(n+1)+'.png';
 const [w,h]=String(magick('identify','-format','%w %h',master)).split(' ').map(Number);
 const alpha=magick(master,'-alpha','extract','-depth','8','gray:-');
 for(const [i,id] of group.entries()){
  const frames=[0,1].map(row=>{
   let l=w,t=h,r=0,b=0;
   const cuts=n===5 && row===1 ? [0,465,996,w] : Array.from({length:group.length+1},(_,j)=>Math.round(j*w/group.length));
   const x0=cuts[i], x1=cuts[i+1];
   const y0=Math.round(row*h/2),y1=Math.round((row+1)*h/2);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(alpha[y*w+x]>75){
     l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
   }
   if(l===x0||r===x1-1||t===y0||b===y1-1)console.warn('check boundary',id,row,l,t,r,b);
   l=Math.max(l-2,x0);r=Math.min(r+2,x1-1);t=Math.max(t-2,y0);b=Math.min(b+2,y1-1);
   return {x:l,y:t,width:r-l+1,height:b-t+1};
  });
  const scale=Math.min(220/frames[0].height,230/frames[1].height,236/Math.max(...frames.map(f=>f.width)));
  const file='runtime/pic/combat-r3/'+id+'.webp';
  const layers=frames.flatMap(({x,y,width,height})=>['(',master,'-gravity','NorthWest','-crop',width+'x'+height+'+'+x+'+'+y,'+repage','-resize',scale*100+'%','-background','none','-gravity','South','-extent','256x240','-gravity','North','-extent','256x256',')']);
  magick(...layers,'+append','-define','webp:lossless=true',file);
  log.heroes[id]={file,nativeSize:[512,256],sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),master,masterSize:[w,h],frames,scale};
 }
}
writeFileSync('records/idle_party_combat-r3.json', JSON.stringify(log,null,2)+'\n');
