import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {navigation} from '../js/stage-art/illustrated-route.js';
import {fitForestBridgeNavigation} from '../js/stage-art/forest-bridge-polish.js';

const dir=new URL('../assets/runtime/stage-art/routes/2-1/',import.meta.url);
const scene=JSON.parse(readFileSync(new URL('scene.json',dir)));
const tile=scene.tiles.find(t=>t.file.endsWith('31.webp'));
const baseline=navigation(scene,readFileSync(new URL('walk.bin',dir)));
const nav=fitForestBridgeNavigation(baseline,scene);
const world=(x,y)=>({x:(tile.x+(x+110-16)/1044*tile.w-.5)*scene.width,z:(tile.y+(y+170-16)/979*tile.h-.5)*scene.depth});

test('the five former water-gap foot points align to the new deck',()=>{
  for(const [x,y] of [[438.27,212.3655],[469.58,202.583],[500.89,192.8005],[532.2,184.9745],[563.51,179.105]]){
    assert.equal(nav.boundary.blocked(world(x,y),.5),false);
    assert.equal(nav.boundary.lineClear(world(x,y),world(x,y-1),.5),true);
  }
});

test('crossing remains continuous over both banks at player and enemy sizes',()=>{
  const route=[[240,306],[270,275],[285,263],[291,258],[310,255],[350,243],[410,227],[470,212],[530,199],[590,185],[650,170],[690,158],[730,147]].map(p=>world(...p));
  for(const r of [.33,.5,.84])for(let i=1;i<route.length;i++){
    assert(nav.boundary.lineClear(route[i-1],route[i],r),'outward '+r+' '+i);
    assert(nav.boundary.lineClear(route[i],route[i-1],r),'return '+r+' '+i);
  }
});

test('bridge cut blocks the front fascia, retains the far railing edge, and is local',()=>{
  const lip=world(338,281);
  assert.equal(baseline.boundary.blocked(lip,.5),false);
  assert.equal(nav.boundary.blocked(lip,.5),true);
  assert.equal(nav.boundary.lineClear(world(340,252),lip,.5),false);
  const far=world(505,169);
  assert.equal(nav.boundary.blocked(far,.5),true);
  assert.equal(nav.boundary.lineClear(world(505,205),far,.5),false);
  for(const [x,y] of [[210,275],[730,149],[300,25],[780,250],[440,400]]){
    const p=world(x,y);
    assert.equal(nav.boundary.blocked(p,.5),baseline.boundary.blocked(p,.5));
  }
});
