import assert from 'node:assert/strict';
import {createPartyWipeCue} from '../js/party-wipe.js';
const audio = new class extends EventTarget {
  count = 0; stops=0; currentTime=0;
  play(){++this.count;return Promise.resolve()}
  pause(){++this.stops}
};
let muted=false, hidden=false, changes=0;
const c=createPartyWipeCue({allowed:()=>!muted,blocked:()=>hidden,onChange:()=>++changes,makeAudio:()=>audio});
const go=(phase,extra)=>c.update({phase,...extra});
go('defeat');assert.equal(audio.count,0); // saved loss doesn't start stale music
go('battle',{party:[{hp:0},{hp:1}]});assert.equal(audio.count,0);
go('defeat');go('defeat');assert.equal(audio.count,1);assert.equal(c.playing,true);
go('battle');assert.equal(c.playing,false); // retry interruption
go('defeat');assert.equal(audio.count,2);audio.dispatchEvent(new Event('ended'));assert.equal(c.playing,false);
go('defeat');assert.equal(audio.count,2); // no repeat at end
go('battle',{sideRun:{status:'battle'}});
go('battle',{sideRun:{status:'defeat'}});assert.equal(audio.count,3);
go('march',{materialRun:{status:'battle'}});
go('march',{materialRun:{status:'defeat'}});assert.equal(audio.count,4);
go('battle'); muted=true; go('defeat');muted=false; go('defeat'); assert.equal(audio.count,4);
go('battle'); hidden=true; go('defeat');hidden=false; go('defeat'); assert.equal(audio.count,4);
go('battle');go('defeat',{readOnly:true});go('defeat');assert.equal(audio.count,4);
assert.equal(audio.loop,false);
console.log('PASS main, side, material, single casualty, retries, historical, mute, hidden, read-only');
