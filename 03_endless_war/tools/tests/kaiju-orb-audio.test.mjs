import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GameAudio} from '../../js/core/audio.js';

test('The duel green orb loads only approved B, retaining all generic hit variants', async () => {
  const catalog=JSON.parse(readFileSync(new URL('../../data/audio-catalog.json',import.meta.url)));
  const loads=[];
  const a=new GameAudio({catalog,loadBuffer:async url=>{loads.push(url);return new Uint8Array([8]).buffer;}});
  a.ctx={decodeAudioData:async data=>({duration:.3,marker:new Uint8Array(data)[0]})};
  a.unlocked=true;
  const orb=a.sfx.get('sfx_duel_green_orb'), hit=a.sfx.get('sfx_foe_hit');
  assert.equal(orb.duelOnly,true);
  await a.ensure(orb);
  assert.deepEqual(loads.map(s=>s.split('?')[0]),['assets/runtime/audio/sfx/sfx_foe_hit_v08.mp3']);
  assert.equal(a.buffers.get(orb.id).length,1);
  await a.ensure(hit);
  assert.deepEqual(loads.slice(1).map(s=>/(v0[5-8])\.mp3/.exec(s)?.[1]),['v05','v06','v07','v08']);
});
