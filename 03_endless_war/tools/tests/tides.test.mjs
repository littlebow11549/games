import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const {Stage} = await import('../../js/combat/stage.js');
const {Save} = await import('../../js/core/save.js');
const {Party} = await import('../../js/combat/party.js');
const {STAGES} = await import('../../js/core/data.js');
const {setDict} = await import('../../js/core/i18n.js');
setDict(readJson('i18n/zh-Hant.json'));

function fixture(id, evaluating = true) {
  const h={x:0,z:0,radius:.4,alive:true};
  const noop=()=>{};
  const g={levels:{[id]:readJson('levels/'+id+'.dungeon.json')},evaluating,flags:{quickPass:evaluating},
    data:{encounters:readJson('data/combat/encounters.json')},scene:new THREE.Scene(),foes:[],diff:{},
    party:{active:h,heroes:[h],bf:{roomClear:noop,roomEnter:noop},
      place(x,z){Object.assign(h,{x,z});},move(_,x,z){h.x+=x;h.z+=z;},hurt(){g.hits++;}},
    hits:0,hud:{holdPrompt(on){g.prompt=on;},banner:noop,toast:noop,bossBar:noop,showEnd:noop,setRoom:noop},
    input:{held:key=>key==='interact' && g.press},fx:{ring:noop,bolt:noop,disc:noop,clear:noop,
      telegraph(){return {remove:noop};}},camRig:{snap:noop,setBoss:noop},projectiles:{clear:noop},
    save:{markClear(){g.saved=true;}},cityShowdown(s,finish){g.duel=s.id;finish();}};
  const s=g.stage=new Stage(g,id);
  s.offerBlessing=()=>g.offers=(g.offers??0)+1;
  s.spawnNow=(key,x,z)=>{const f={x,z,id:key,mesh:new THREE.Group()};g.foes.push(f);return f;};
  const enter=room=>{
    const r=s.map.byId[room],c=s.tides.data.controls[room];
    s.current=r;
    g.party.place(c?.x??r.cx,c?.z??r.cz);s.enterRoom(r);
  };
  const tick=(sec,press=false)=>{
    g.press=press;
    for (let i=0;i<Math.round(sec*20) && !s.done;i++) s.update(.05);
  };
  const clear=()=>{for(const f of g.foes) f.dead=true;};
  return {g,h,s,enter,tick,clear};
}
test('第 2 章加入正式流程，兩隊按關卡換人，回第一章恢復原編成',()=>{
  assert.deepEqual(STAGES,['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2']);
  const p=Object.create(Party.prototype);
  p.g={save:new Save(false,null),data:{heroes:readJson('data/combat/heroes.json')},levels:{'2-1':readJson('levels/2-1.dungeon.json'),'2-2':readJson('levels/2-2.dungeon.json')}};
  p.pool=new Map();p.createHero=id=>({id,mesh:{}});
  for(const [stage,team] of [['2-1','weiyan baizhi yueli'],['2-2','weiyan yueli hailan'],['1-1','weiyan shenting baizhi']]){
    p.selectTeam(stage);assert.equal(p.heroes.map(h=>h.id).join(' '),team);
  }
});
test('兩關操作點可到達，港區有深淺水與回岸，閘門排水後可通行',()=>{
  for(const id of ['2-1','2-2']){
    const {s,h}=fixture(id);
    for(const [room,c] of Object.entries(s.tides.data.controls)){
      s.sealed=room;
      assert.ok(s.canWalk(c.x,c.z,h.radius,h),room);
    }
  }
  const {s,h,enter,tick}=fixture('2-1');
  enter('canal');h.x=21;s.tides.water(h);assert.ok(s.tides.speed(h)<1);
  h.x=24;s.tides.water(h);assert.equal(h.x,21);
  enter('sluice');tick(1.25,true);assert.equal(s.tides.speed({x:21,z:104}),1);
});
test('第一道控制須操作及清敵，持續按住只敲三次，第二道排水守足 40 秒',()=>{
  const {s,g,enter,tick,clear}=fixture('2-2');
  enter('tidehall');tick(3);assert.equal(s.rooms.tidehall.wave,-1);
  tick(2,true);tick(.1);assert.equal(s.tides.hold,0);
  for(let i=1;i<=3;i++){
    tick(3,true);tick(.1);
    assert.equal(s.tides.steps.tidehall,i);
    assert.equal(s.rooms.tidehall.wave,i-1);
  }
  assert.ok(!s.keys.has('tide1'));assert.equal(g.prompt,false);
  for(let i=0;i<10;i++){clear();tick(.7);}
  assert.ok(s.keys.has('tide1'));assert.equal(s.openLocks.size,3);
  enter('drain');tick(1.3,true);
  for(let i=0;i<39;i++){clear();tick(1);}
  assert.ok(!s.keys.has('tide2'));assert.equal(s.rooms.drain.wave,1);
  clear();tick(1);assert.ok(s.keys.has('tide2'));assert.equal(s.openLocks.size,4);
  assert.equal(g.offers,2);
});
test('吊橋與燈塔。未守住海瀾會敗北，重生重置保護值，站入光圈可擋擊',()=>{
  const {s,h,g,enter,clear,tick}=fixture('2-1');
  enter('market');
  for(let i=0;i<8;i++){clear();tick(1);}
  assert.equal(s.sealed,'market');tick(1.6,true);
  assert.ok(s.keys.has('bridge'));enter('lighthouse');
  h.z=14;tick(31);
  assert.equal(g.result,'lose');assert.ok(!g.saved);
  s.respawnAt('start');assert.equal(h.x,56);assert.equal(s.tides.escortHp,100);
  tick(.1);h.z=7;tick(7);assert.equal(s.tides.escortHp,100);
  for(let i=0;i<6;i++){clear();tick(1);}
  assert.equal(g.result,'win');
});
test('九井輪流發動、淨化三次，倒地取消傷害。評測快轉接相柳戰且不存檔',()=>{
  const {s,h,g,tick}=fixture('2-2');
  const boss=readJson('data/combat/bosses.json').bosses[1];
  s.sealed='boss';s.current=s.map.byId.boss;
  s.boss={x:52,z:152,def:boss,radius:2.6};
  g.party.place(52,152);
  for(let i=0;i<3;i++)s.tides.purify(h,3);
  assert.equal(s.boss.vuln.mul,2);
  tick(3);assert.equal(s.tides.hazard.well,s.tides.wells[0]);
  tick(1);assert.equal(g.hits,1);
  tick(4);assert.equal(s.tides.hazard.well,s.tides.wells[1]);
  s.boss.down=true;s.onBossDown(s.boss);tick(4);
  assert.equal(g.hits,1);assert.equal(s.tides.hazard,null);
  assert.ok(s.clearForQuickPass());assert.equal(g.duel,'2-2');assert.ok(!g.saved);
});

test('正式存檔跨章解鎖，機關不依賴評測開關，相柳勝利後才結算', async () => {
  const { Save } = await import('../../js/core/save.js');
  const data = new Map();
  const store = { getItem: k=>data.get(k), setItem: (k,v)=>data.set(k,v) };
  const save = new Save(false,store);
  save.markClear('1-1');
  assert.equal(save.isUnlocked('2-1',STAGES),false);
  save.markClear('1-2');
  assert.ok(new Save(false,store).isUnlocked('2-1',STAGES));
  assert.equal(save.isUnlocked('2-2',STAGES),false);
  const port = fixture('2-1',false);
  port.g.save = save;
  assert.ok(port.s.tides);
  assert.equal(port.s.clearForQuickPass(),false);
  port.s.complete();
  const temple = fixture('2-2',false);
  const g = temple.g;
  g.save = new Save(false,store);
  assert.ok(g.save.isUnlocked('2-2',STAGES));
  assert.equal(temple.s.tides.wells.length,9);
  let victory;
  g.cityShowdown = (s,finish)=>{victory=finish;};
  temple.s.pendingSummon = {id:'summon_xiangliu'};
  temple.s.complete();
  assert.deepEqual(g.save.data.cleared, ['1-1','1-2','2-1']);
  assert.deepEqual(g.save.data.summons.unlocked, []);
  victory();
  assert.deepEqual(new Save(false,store).data.cleared, ['1-1','1-2','2-1','2-2']);
  assert.ok(new Save(false,store).isUnlocked('3-1',STAGES));
  assert.deepEqual(new Save(false,store).data.summons.unlocked,[]);
});
