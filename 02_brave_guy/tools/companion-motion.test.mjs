import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {companionClip} from '../js/companion-motion.js';
test('each actual companion rig gets finite, distinct joint gestures returning to its source pose',()=>{
 for(const kind of ['student_spirit','brave_spirit','angel']){
  const rig=new T.Group();for(const name of ['Body','Wing_L','Wing_R','mixamorigSpine2','mixamorigRightArm','mixamorigLeftArm','mixamorigRightForeArm','mixamorigLeftForeArm']){const b=new T.Bone();b.name=name;rig.add(b);}
  const idle=new T.AnimationClip('Idle',1,[]),signatures=[];
  for(const state of ['skill1','skill2','skill3','ult']){
   const clip=companionClip(T,rig,idle,kind,state);assert.ok(clip.tracks.length>=3);
   signatures.push(JSON.stringify(clip.tracks.map(t=>Array.from(t.values))));
   for(const t of clip.tracks){assert.ok(Array.from(t.values).every(Number.isFinite));assert.deepEqual(Array.from(t.values.slice(0,4)),[0,0,0,1]);assert.deepEqual(Array.from(t.values.slice(-4)),[0,0,0,1]);assert.ok(t.name.endsWith('.quaternion'));}
  }
  assert.equal(new Set(signatures).size,4);
 }
});
