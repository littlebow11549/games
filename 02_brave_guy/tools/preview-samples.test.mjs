import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {NEW_MUSIC,previewMusic} from '../js/music-preview.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(root+'assets/manifest.json','utf8'));

test('new music plays only with ?music=new and never edits the shipped list',()=>{
  const before=JSON.stringify(manifest);
  assert.equal(previewMusic(manifest,''),manifest);
  assert.equal(previewMusic(manifest,'?music=old'),manifest);
  const on=previewMusic(manifest,'?dev=all&music=new');
  for(const [slot,file] of Object.entries(NEW_MUSIC))assert.equal(on.audio[slot],file);
  assert.equal(on.audio.bgm_victory,manifest.audio.bgm_victory);
  assert.equal(JSON.stringify(manifest),before);
});
test('every sample song replaces a real slot and ships as OGG and MP3',()=>{
  for(const [slot,file] of Object.entries(NEW_MUSIC)){
    assert.ok(manifest.audio[slot],slot);assert.notEqual(manifest.audio[slot],file);
    for(const f of[file,file.replace(/\.ogg$/,'.mp3')])assert.ok(existsSync(root+f)&&statSync(root+f).size>5e5,f);
  }
});
test('texture sample stays off by default and its sheets exist',async()=>{
  globalThis.location=undefined;
  const {EYE_THEMES}=await import('../js/new-view/eye-themes.js?plain');
  assert.equal(EYE_THEMES['3-6'].textures,undefined);
  globalThis.location={search:'?tex=new'};
  const on=(await import('../js/new-view/eye-themes.js?tex')).EYE_THEMES;
  delete globalThis.location;
  assert.deepEqual(Object.keys(on).filter(k=>on[k].textures),['3-6']);
  const {wall,floor,brass}=on['3-6'].textures;
  for(const f of[wall,floor,brass])assert.ok(existsSync(root+'assets/runtime/stage-art/eye-textures/'+f),f);
});
