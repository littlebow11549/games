import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gutters,panelBounds} from '../js/cinema-panels.js';
import {assetPath} from '../js/asset-paths.js';
import {BOSS_STORYBOARDS} from '../js/boss-storyboards.js';
import {VICTORY_KEYS} from '../js/victory-storyboard.js';

test('Each first-edition sheet has three disjoint measured rows and native size',()=>{
  const expected = [...Object.keys(BOSS_STORYBOARDS).filter(k=>k!=='folaidiKing').map(k=>'boss_'+k+'_storyboard'),
    ...VICTORY_KEYS.map(k=>'victory_'+k),'defeat_storyboard','awakening_armor_a','awakening_armor_b','incubus_firststrike'];
  assert.deepEqual(Object.keys(gutters).sort(),expected.sort());
  for(const key of expected){
    const url=assetPath('assets/runtime/pic/cinematics/'+key+'.webp');
    const data=readFileSync(new URL('../'+url,import.meta.url));
    assert.deepEqual([26,28].map(offset=>data.readUInt16LE(offset)&0x3fff),[1024,1536],key);
    const rows=[0,1,2].map(i=>panelBounds(key,i,1536));
    let end=-1;
    for(const [y,h] of rows){
      assert(y>end && h>400 && h<620,key);
      end=y+h;
    }
    assert.equal(end,1536,key);
  }
  assert.deepEqual(panelBounds('victory_qianBiz',1,1536),[537,519]);
  assert.deepEqual(panelBounds('defeat_retry',0,1024),[0,1024]);
});
