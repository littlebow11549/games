import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inspect,check} from './qa/validate-glb.mjs';

test('validator reads a delivered rigged model',async()=>{
  const info=inspect(await readFile(new URL('../assets/runtime/stage-art/brave_guy_charactor02_angel_companion.glb',import.meta.url)));
  assert.ok(info.tris>1000);
  assert.equal(info.skins,1);
  assert.equal(info.textures[0].size[0],768);
  assert.deepEqual(check(info,{maxTris:15000,maxTexture:1024,maxMaterials:1,tolerance:.25,rig:true}),[]);
  assert.ok(check(info,{maxTris:100,maxTexture:512,maxMaterials:1,tolerance:.25,rig:false}).length>=3);
});
