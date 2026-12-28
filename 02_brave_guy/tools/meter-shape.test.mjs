import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const css=name=>readFile(new URL('../css/'+name,import.meta.url),'utf8');

test('comic meters glow along their own outline, never as a rectangle',async()=>{
 const s=await css('ui-comic.css');
 assert.match(s,/\.bars \.bar:not\(\.bond\)\{box-shadow:none/);
 for(const name of ['meter-full-shape','meter-explode-shape']){
  const frames=s.match(new RegExp('@keyframes '+name+'\\{.*'))?.[0];
  assert.ok(frames,name);assert.doesNotMatch(frames,/box-shadow/);assert.match(frames,/drop-shadow/);
 }
});
test('the bond fill is scaled once, so half charge draws half the bar',async()=>{
 assert.match(await css('field-items.css'),/\.bar\.bond i\{width:100%\}/);
});
