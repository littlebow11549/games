import './register.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {needsPortrait, isHandheld} from '../../js/core/orientation.js';
const {Game}=await import('../../js/core/game.js');

test('手機迷宮含首領戰限直式，獨立巨靈決戰維持橫式，桌機保留 H5',()=>{
  for (const phase of ['menu','combat','boss','clear','awakening']) {
    assert.equal(needsPortrait({handheld:true,landscape:true,phase}),true);
    assert.equal(needsPortrait({handheld:true,landscape:false,phase}),false);
    assert.equal(needsPortrait({handheld:true,landscape:true,phase,kaijuOn:true}),false);
    assert.equal(needsPortrait({handheld:false,landscape:true,phase}),false);
  }
  assert.equal(isHandheld({location:{search:''}},{userAgent:'Macintosh',maxTouchPoints:5}),true);
});

test('迷宮轉橫期間凍結場上角色、冷卻與合體倒數，不取消玩家手動暫停',t=>{
  const old=globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame=()=>{};
  t.after(()=>{if(old)globalThis.requestAnimationFrame=old;else delete globalThis.requestAnimationFrame;});
  let clears=0;
  const g={phase:'combat',orientationBlocked:true,stage:{},last:200,time:3,
    input:{endFrame(reset){if(reset)clears++;}},pres:{update(){assert.fail('橫向不應推進戰鬥演出');}},
    step(){assert.fail('橫向不應推進戰鬥');}};
  for(const paused of [true,false]) {
    g.paused=paused;
    Game.prototype.frame.call(g,1200+clears*100);
    assert.equal(g.paused,paused);
    assert.equal(g.time,3);
  }
  assert.equal(g.last,1300);
  assert.equal(clears,2);
});

test('手持裝置迷宮橫放停用輸入，移除轉向圖示，不影響選單與巨靈',async t=>{
  const {OrientationGate}=await import('../../js/core/orientation.js');
  globalThis.window=new EventTarget();
  t.after(()=>{delete globalThis.window;});
  const state={handheld:true,landscape:true,maze:true};
  let visible;
  const gate=new OrientationGate({classList:{toggle(_k,v){visible=v;}},setAttribute(){}},()=>state);
  assert.equal(gate.sync(),true);
  assert.equal(visible,false);
  state.maze=false;
  assert.equal(gate.sync(),true);
  assert.equal(visible,true);
  state.kaijuOn=true;
  assert.equal(gate.sync(),false);
  assert.equal(visible,false);
});

test('手機直握與橫握巨靈決戰全寬，迷宮橫握和桌機保留原畫幅',async()=>{
  const { h5Bounds, deviceLandscape } = await import('../../js/core/orientation.js');
  for (const [w,h] of [[390,844],[320,568],[393,664],[390,520],[430,820],[1024,1024],[844,390],[1189,479],[932,430],[1280,720],[1024,1366],[1920,1080]]) {
    for(const handheld of [true,false]) {
      for(const duel of [false,true,false]) {
        const wide=duel&&(!handheld||w>h);
        const b=h5Bounds(w,h,duel,handheld);
        if(handheld && (w<=h||duel)) assert.deepEqual(b,{width:w,height:h,scale:1});
        else assert.equal(b.width*(wide?9:16),b.height*(wide?16:9));
        assert.ok(b.width*b.scale<=w+.01 && b.height*b.scale<=h+.01);
        if(handheld)assert.ok(Math.abs(w-b.width*b.scale)<.01||Math.abs(h-b.height*b.scale)<.01);
      }
    }
    const host={innerWidth:w,innerHeight:h};
    assert.equal(deviceLandscape({frameElement:{id:'ew-h5'},parent:host,innerWidth:360,innerHeight:640}),w>h);
  }
});
