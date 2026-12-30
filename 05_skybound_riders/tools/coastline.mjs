// Sample the in-game terrain around the sea, river and falls. Store runs of
// depths (0.25m precision) to avoid expensive heightAt lookups on the phone.
import {heightAt} from '../js/wild/land.js';
import {writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const size=2048, packed=[];
const path=new URL('../assets/runtime/models/skybound_riders_map02_tides.bin',import.meta.url);
let last,run=0;
const flush=()=>{if(run)packed.push(run&255,run>>8,last);};
for(let j=0;j<size;j++){
  const z=(j+.5)*16-13104;
  for(let i=0;i<size;i++){
    const x=(i+.5)*16-16384,h=heightAt(x,z);
    const k=Math.min(255,Math.max(0,Math.round(32-h*4)));
    if(k!==last||run===65535){flush();last=k;run=0;}
    run++;
  }
}
flush();
const bytes=Buffer.from(packed);
if(process.argv.includes('--verify'))assert(bytes.equals(readFileSync(path)),'Rebuild depth cache');
else writeFileSync(path,bytes);
console.log('Coastlines',size,bytes.length,'bytes');
