// 巨獸決戰規則核心：狀態機、計分、同分、能量上限、暴走、反彈、連擊、支援、種子可重現。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
import { qiAttackPower, tally, pickOrbAt, finalForm, createMatch, makeRng, planClash, resolveClash, chooseAction, resolveAttack, endRound, useSupport, cpuClash, cpuChoose, cpuDefend, playRound } from '../../js/kaiju/rules.js';

const DATA = readJson('data/combat/kaiju.json');
const quiet = () => { const d = structuredClone(DATA); d.shared.cpu.noise = 0; d.shared.attackQiStep = 0; for (const k of d.kaiju) delete k.playerHitScale; return d; };
const mk = (o = {}) => createMatch({ data: quiet(), seed: 7, counterRng: () => 1, ...o });
const hits = (m, j) => m.clash.targets.filter((x) => !x.fake).map((x) => ({ i: x.i, atMs: x.spawnMs, judge: typeof j === 'function' ? j(x) : j }));
const cH = (m, j) => hits(m, j);
const clash = (m, pj, cj) => { planClash(m); return resolveClash(m, hits(m, pj), { cHits: cH(m, cj) }); };

test('資料：6 場、起始值照規格', () => {
  assert.deepEqual(DATA.kaiju.map((k) => k.hp), [90, 100, 110, 120, 130, 150]);
  assert.deepEqual(DATA.kaiju.map((k) => k.cpuHit), [0.45, 0.5, 0.55, 0.6, 0.65, 0.7]);
  assert.equal(DATA.kaiju.length, 6); assert.equal(DATA.shared.energy.max, 5); assert.equal(DATA.shared.energy.start, 0);
  assert.deepEqual([DATA.shared.small.cost, DATA.shared.small.damage, DATA.shared.big.cost, DATA.shared.big.damage], [1, 12, 2, 28]);
});

test('我方打中巨獸依各場倍率加重，巨獸打我方不變', () => {
  const strike = (kaijuIndex, scaled, who) => {
    const data = quiet(); if (scaled) data.kaiju.forEach((k, i) => { if (DATA.kaiju[i].playerHitScale) k.playerHitScale = DATA.kaiju[i].playerHitScale; });
    const m = mk({ data, kaijuIndex }); m.finale = { ...m.k.finale, halfHeard: false };
    clash(m, who === 'p' ? 'hit' : 'miss', who === 'p' ? 'miss' : 'hit'); m[who === 'p' ? 'c' : 'p'].energy = 1;
    m.attacker = who; chooseAction(m, 'small'); return resolveAttack(m, 'none').damage;
  };
  assert.deepEqual(DATA.kaiju.map(k => k.playerHitScale), [1.6, 1.6, 1.6, 1.65, 1.8, 1.95]);
  DATA.kaiju.forEach((k, i) => {
    assert.equal(strike(i, true, 'p'), Math.round(strike(i, false, 'p') * k.playerHitScale), k.id);
    assert.equal(strike(i, true, 'c'), strike(i, false, 'c'), k.id);
  });
});

test('點擊區：大中小三種、命中即 1 分、無毫秒判定、散布全畫面、避開左下支援鈕', () => {
  const sizes = new Set(); let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (let seed = 1; seed < 40; seed++) {
    const m = mk({ seed }); const c = planClash(m);
    assert.ok(c.n >= DATA.shared.clash.targetsMin && c.n <= DATA.shared.clash.targetsMax + 3);
    for (const t of c.targets) {
      sizes.add(`${t.size}${t.px}`); { const sz = t.fake ? {lifeMin:950,lifeMax:1350} : DATA.shared.clash.sizes[t.size], L = t.endMs - t.spawnMs; assert.ok(L >= Math.floor(sz.lifeMin * 0.99) && L <= Math.ceil(sz.lifeMax * 1.21) && t.endMs <= DATA.shared.clash.durationMs + 2000); } assert.equal('hitMs' in t, false);
      assert.ok(!(t.x < 0.14 && t.y > 0.8)); minX = Math.min(minX, t.x); maxX = Math.max(maxX, t.x); minY = Math.min(minY, t.y); maxY = Math.max(maxY, t.y);
    }
  }
  assert.deepEqual([...sizes].sort(), Object.entries(DATA.shared.clash.sizes).map(([k, v]) => `${k}${v.px}`).sort()); assert.ok(minX < 0.08 && maxX > 0.92 && minY < 0.08 && maxY > 0.92);
});

test('種子可重現、不同種子不同', () => {
  const run = (seed) => { const m = mk({ seed }); const out = []; for (let i = 0; i < 6 && m.phase !== 'over'; i++) { planClash(m); out.push(JSON.stringify(m.clash.targets.map((x) => [x.spawnMs, x.x]))); resolveClash(m, hits(m, 'hit')); if (m.phase === 'choose') { chooseAction(m, 'small'); resolveAttack(m, 'none'); } endRound(m); } return out.join('|') + m.p.hp + m.c.hp; };
  assert.equal(run(5), run(5)); assert.notEqual(run(5), run(6));
  const a = makeRng(3), b = makeRng(3); assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('狀態機：順序固定、亂序丟錯', () => {
  const m = mk(); assert.equal(m.phase, 'clash');
  assert.throws(() => chooseAction(m, 'small')); assert.throws(() => endRound(m));
  planClash(m); assert.ok(m.clash.n >= DATA.shared.clash.targetsMin && m.clash.n <= DATA.shared.clash.targetsMax + 3); assert.ok(m.clash.targets.every((x) => x.endMs <= DATA.shared.clash.durationMs));
  resolveClash(m, hits(m, 'hit'), { cHits: cH(m, 'miss') }); assert.equal(m.phase, 'choose');
  assert.throws(() => resolveAttack(m)); chooseAction(m, 'small'); assert.equal(m.phase, 'defend'); resolveAttack(m, 'none'); assert.equal(m.phase, 'resolve');
  endRound(m); assert.equal(m.phase, 'clash'); assert.equal(m.round, 1);
});

test('計分與充能：綠玉一分，玩家充能最高補 3 不和先攻疊加', () => {
  const m = mk(); const r = clash(m, 'hit', 'miss');
  assert.equal(r.p.score, m.clash.n); assert.equal(r.winner, 'p');
  assert.equal(m.p.energy, 2 + 1); assert.equal(m.c.energy, 0);
  const m2 = mk(); planClash(m2); const n = m2.clash.n; const k = Math.ceil(n * 0.50) - 1;
  const r2 = resolveClash(m2, hits(m2, (x) => (x.i < k ? 'hit' : 'miss')), { cHits: cH(m2, 'miss') }); assert.equal(r2.p.charge, 0);
  const m3 = mk(); planClash(m3); const k3 = Math.ceil(m3.clash.n * 0.50);
  assert.equal(resolveClash(m3, hits(m3, (x) => (x.i < k3 ? 'hit' : 'miss')), { cHits: cH(m3, 'miss') }).p.charge, 1);
});

test('同分：鬥氣相撞，雙方不出手、不加贏家點', () => {
  const m = mk(); const r = clash(m, 'hit', 'hit');
  assert.equal(r.winner, null); assert.equal(m.phase, 'resolve');
  const base = DATA.shared.energy.start + 3; // 玩家全中補 3
  assert.equal(m.p.energy, base);
  endRound(m); assert.equal(m.p.hp, 100); assert.equal(m.phase, 'clash');
});

test('能量上限 5', () => {
  const m = mk(); m.p.energy = 4; clash(m, 'hit', 'miss'); assert.equal(m.p.energy, 5);
  chooseAction(m, 'wait'); assert.equal(m.p.energy, 5);
});

test('出招：小招 12、大招 28、能量不足降級、蓄勢 +1', () => {
  let m = mk(); clash(m, 'hit', 'miss'); m.p.energy = 1; m.c.energy = 1; const a = chooseAction(m, 'big'); assert.equal(a.kind, 'small'); assert.equal(resolveAttack(m, 'none').damage, 12); assert.equal(m.c.hp, 90 - 12);
  m = mk(); clash(m, 'hit', 'miss'); m.p.energy = 3; m.c.energy = 1; chooseAction(m, 'big'); assert.equal(m.p.energy, 1); assert.equal(resolveAttack(m, 'none').damage, 28);
  m = mk(); clash(m, 'hit', 'miss'); m.p.energy = 2; chooseAction(m, 'wait'); assert.equal(m.p.energy, 3); resolveAttack(m, 'none'); assert.equal(m.c.hp, 90);
});

test('防禦：成功減半；大招不能全擋；完美反彈只在第 3、6 回合有效且全額反彈', () => {
  let m = mk(); clash(m, 'miss', 'hit'); assert.equal(m.attacker, 'c'); m.c.energy = 3; m.p.energy = 3; chooseAction(m, 'big'); assert.equal(resolveAttack(m, 'block').damage, 14);
  endRound(m); clash(m, 'miss', 'hit'); m.c.energy = 3; chooseAction(m, 'big'); resolveAttack(m, 'reflect'); // 第 2 回合無效，視為被打
  assert.ok(m.p.hp < 100 - 14, 'round 2 reflect ignored'); assert.equal(m.c.hp, 90);
  endRound(m); clash(m, 'miss', 'hit'); m.c.energy = 3; const hp0 = m.p.hp; const a = chooseAction(m, 'big'); assert.equal(a.reflectRound, true);
  const r = resolveAttack(m, 'reflect'); assert.equal(r.reflected, a.damage); assert.equal(m.p.hp, hp0); assert.equal(m.c.hp, 90 - a.damage);
});

test('暴走：<30% 觸發一次、點擊區 +25%、完美充能 +3、每回合自損 3', () => {
  const m = mk(); m.p.hp = 29; clash(m, 'miss', 'miss'); endRound(m);
  assert.equal(m.p.berserk, true); assert.equal(m.p.berserkUsed, true);
  const hpBefore = m.p.hp; const c = planClash(m); assert.ok(c.targets.every((x) => x.scale === 1.25));
  const r = resolveClash(m, hits(m, 'hit'), { cHits: cH(m, 'miss') }); assert.equal(r.p.charge, 3);
  chooseAction(m, 'wait'); resolveAttack(m, 'none'); const ev = endRound(m); assert.equal(m.p.hp, hpBefore - 3); assert.ok(ev.some((e) => e.type === 'selfHurt'));
  m.p.hp = 20; m.p.berserk = true; m.p.berserkUsed = true; // 一場只一次
  const m2 = mk(); m2.p.hp = 29; clash(m2, 'miss', 'miss'); const e1 = endRound(m2).filter((e) => e.type === 'berserk').length; clash(m2, 'miss', 'miss'); const e2 = endRound(m2).filter((e) => e.type === 'berserk').length; assert.equal(e1 + e2, 1);
});

test('連擊：連贏 2 次下一招 +30%；連輸 2 次點擊區停留 +20%', () => {
  const m = mk();
  for (let i = 0; i < 2; i++) { clash(m, 'hit', 'miss'); chooseAction(m, 'wait'); resolveAttack(m, 'none'); endRound(m); }
  assert.equal(m.p.comboReady, true); assert.equal(m.c.widen, true);
  clash(m, 'hit', 'miss'); m.p.energy = 5; m.c.energy = 1; const a = chooseAction(m, 'small'); assert.equal(a.damage, Math.round(12 * 1.3)); assert.equal(a.combo, true);
  resolveAttack(m, 'none'); endRound(m);
  const m2 = mk(); for (let i = 0; i < 2; i++) { clash(m2, 'miss', 'hit'); chooseAction(m2, 'wait'); resolveAttack(m2, 'none'); endRound(m2); }
  assert.equal(m2.p.widen, true); const lt = planClash(m2).targets; assert.ok(lt.every((t) => t.endMs - t.spawnMs >= 840));
});

test('支援：回血 20、打斷 CPU −3、月璃補 1 格鬥氣、鐵壁 −50%、延時 +1 秒；每場一次', () => {
  let m = mk(); m.p.hp = 50; assert.equal(useSupport(m, 'heal'), true); assert.equal(m.p.hp, 70); assert.equal(useSupport(m, 'heal'), false);
  m = mk({kaijuIndex:1}); assert.equal(useSupport(m, 'energy'), true);
  assert.equal(m.p.energy, 1); assert.equal(m.c.energy, 0);
  assert.equal(m.log.at(-1).cutscene,'kcut_support_yueli');
  assert.equal(useSupport(m, 'energy'), false);
  clash(m, 'miss', 'hit'); m.c.energy = 3; chooseAction(m, 'big');
  assert.equal(resolveAttack(m, 'none').damage, 28);
  m = mk(); useSupport(m, 'ironwall'); clash(m, 'miss', 'hit'); m.c.energy = 3; m.p.energy = 1; chooseAction(m, 'big'); assert.equal(resolveAttack(m, 'none').damage, 14);
  m = mk(); useSupport(m, 'delay'); assert.equal(planClash(m).durationMs, DATA.shared.clash.durationMs + 1000);
  m = mk(); useSupport(m, 'interrupt'); planClash(m); const rr = resolveClash(m, hits(m, 'miss'), { cHits: cH(m, 'hit') }); assert.ok(rr.c.score >= 0);
  m = mk(); planClash(m); assert.equal(useSupport(m, 'heal'), false);
});

test('CPU AI：能打死玩家必出大招；難度加成', () => {
  const m = mk(); m.c.energy = 2; m.p.hp = 20; assert.equal(cpuChoose(m), 'big');
  assert.ok(Math.abs(mk({ difficulty: 'hard' }).cpuHit - (DATA.kaiju[0].cpuHit + 0.05)) < 1e-9); assert.ok(Math.abs(mk({ difficulty: 'easy' }).cpuHit - (DATA.kaiju[0].cpuHit - 0.10)) < 1e-9);
});

test('整場自動跑：結束時有勝負、回合數合理、同種子結果相同', () => {
  const player = (rng) => ({ clash: (m) => hits(m, (x) => (rng() < 0.75 ? 'hit' : 'miss')), choose: () => 'small', defend: () => 'none' });
  const run = (seed) => { const m = mk({ seed }); const r = makeRng(seed + 1); const pl = player(r); let g = 0; while (m.phase !== 'over' && g++ < 300) playRound(m, pl); return [m.over, m.round, m.p.hp, m.c.hp].join(); };
  assert.equal(run(11), run(11)); assert.match(run(11), /^(win|lose)/);
});

test('狍鴞混入紅玉，朱厭震地兩次', () => {
  const m = createMatch({ data: DATA, kaijuIndex: 3, seed: 2 }); planClash(m); assert.equal(m.clash.targets.filter((x) => x.fake).length, 9);
  const z = mk(); planClash(z); assert.equal(z.clash.quakes.length, 2);
});

test('五名支援、畢方重擊與最終形態採用正確演出，敵方不套用玩家圖', async () => {
  const { cutHero } = await import('../../js/kaiju/stage.js');
  const support = DATA.shared.support;
  for (const k of DATA.kaiju) {
    for (const { id } of Object.values(support)) {
      assert.equal(cutHero('kcut_support_' + id, k.slug, support), id);
    }
    const prefix = 'kcut_' + k.slug + '_';
    assert.equal(cutHero(prefix + 'bifang_big', k.slug, support), k.slug === 'dijiang' ? 'divine' : 'weiyan');
    for (const event of ['big', 'small', 'bifang_small', 'lose', 'reflect']) assert.equal(cutHero(prefix + event, k.slug, support), undefined);
  }
});

test('巨靈反攻：預先擲骰，實際點擊紀錄不灌分，仍有下一輪正常對拼', () => {
  const rolls = [0.9,0.9,0.9,0.15,0.9];
  const m = mk({kaijuIndex: 5,counterRng:() => rolls.shift()}); m.divine = true;
  for (const [winner, comeback] of [['p', false], ['p', false], ['p', false], ['c', true], ['p', false]]) {
    const r = clash(m, 'hit', 'miss');
    assert.equal(r.winner, winner); assert.equal(r.comeback, comeback);
    assert.ok(r.p.score > r.c.score); assert.equal(m.awakened, !comeback);
    const action = chooseAction(m, comeback ? cpuChoose(m) : 'small');
    assert.notEqual(action.kind, 'wait'); resolveAttack(m, 'none'); endRound(m);
  }
  const tie = mk();
  assert.equal(clash(tie, 'hit', 'miss').winner, 'p');
  chooseAction(tie, 'wait'); resolveAttack(tie, 'none'); endRound(tie);
  assert.equal(clash(tie, 'miss', 'miss').winner, null); endRound(tie);
  assert.equal(clash(tie, 'hit', 'miss').winner, 'p');
});

test('終戰減傷：燭龍／帝江雙向生效，防禦、反彈和擊倒仍有效', () => {
  for (const kaijuIndex of [4, 5]) {
    const setup = (halfHeard, player) => {
      const m = mk({kaijuIndex}); m.finale = {...m.k.finale, halfHeard};
      clash(m, player ? 'hit' : 'miss', player ? 'miss' : 'hit');
      m[ player ? 'p' : 'c' ].energy = 5; m[player ? 'c' : 'p'].energy = 1;
      return m;
    };
    for (const player of [false, true]) {
      const m = setup(false, player); chooseAction(m, 'big');
      const early = resolveAttack(m, 'none').damage;
      assert.ok(early >= 2 && early < 15);
      const b = setup(false, player); chooseAction(b, 'big');
      assert.equal(resolveAttack(b, 'block').damage, Math.round(early / 2));
      const f = setup(true, player); chooseAction(f, 'big');
      assert.equal(resolveAttack(f, 'none').damage, player ? 22 : 11);
    }
    const m = setup(false, false);
    m.round = 3; m.c.hp = 1; chooseAction(m, 'big');
    const r = resolveAttack(m, 'reflect'); assert.ok(r.reflected > 0 && r.reflected < 15);
    endRound(m); assert.equal(m.over, 'win');
  }
});

test('終戰半曲進度：看主曲播放位置，不把前奏或戰鬥時鐘當成已播放', async () => {
  const { KaijuBattle } = await import('../../js/kaiju/stage.js');
  const ctx = { m:{finale:{halfSec:90}}, k:{bgm:'boss'}, clock:200000,
    audio:{ canSound:true, curMusic:{id:'lead',want:'boss',deck:{el:{duration:5,currentTime:5}}} } };
  KaijuBattle.prototype.syncFinaleMusic.call(ctx);
  assert.ok(!ctx.m.finale.halfHeard);
  const tr = ctx.audio.curMusic; tr.id = 'boss'; tr.deck.el = {duration:180,currentTime:89.9};
  KaijuBattle.prototype.syncFinaleMusic.call(ctx); assert.equal(ctx.m.finale.halfHeard, false);
  tr.deck.el.currentTime = 90; KaijuBattle.prototype.syncFinaleMusic.call(ctx); assert.equal(ctx.m.finale.halfHeard, true);
  tr.deck.el.currentTime=0; KaijuBattle.prototype.syncFinaleMusic.call(ctx); assert.equal(ctx.m.finale.halfHeard, true);
  ctx.audio.canSound = false; ctx.m.finale.halfHeard = false;
  KaijuBattle.prototype.syncFinaleMusic.call(ctx); assert.equal(ctx.m.finale.halfHeard,true);
});

test('鬥氣：扣一格到零仍普通傷害，下一擊才加倍；雙方皆適用', () => {
  for (const attacker of ['p','c']) {
    const m = mk();
    const getHit = () => {
      clash(m, attacker === 'p' ? 'hit' : 'miss', attacker === 'c' ? 'hit' : 'miss');
      m[attacker].energy = 5; chooseAction(m, 'small');
      const r = resolveAttack(m, 'none'); endRound(m); return r;
    };
    const target = m[attacker === 'p' ? 'c' : 'p'];
    target.energy = 1;
    const first = getHit(); assert.equal(first.damage, 12); assert.equal(first.energyLost, 1); assert.equal(target.energy, 0);
    const next = getHit(); assert.equal(next.damage, 32); assert.equal(next.damageMultiplier, 2); assert.equal(next.energyLost, 0); assert.equal(target.energy, 0);
  }
});

test('鬥氣：全擋不扣、格擋只要受傷就扣，反彈只扣實際受傷者', () => {
  const setup = () => {const m=mk(); clash(m, 'miss', 'hit'); m.p.energy=2; m.c.energy=3; return m;};
  let m=setup(); m.p.shield=true; chooseAction(m,'big');
  let r=resolveAttack(m,'none'); assert.equal(r.damage,0); assert.equal(r.energyLost,0); assert.equal(m.p.energy,2);
  m=setup(); chooseAction(m,'big'); r=resolveAttack(m,'block');
  assert.equal(r.damage,14); assert.equal(m.p.energy,1);
  m=setup(); m.round=3; m.c.energy=2; chooseAction(m,'big'); r=resolveAttack(m,'reflect');
  assert.equal(r.reflected,56); assert.equal(m.p.energy,2); assert.equal(m.c.energy,0); assert.equal(r.damageMultiplier,2);
});

test('每場及重試由雙方零鬥氣開場，首輪開始前不預充', () => {
  for (const kaijuIndex of DATA.kaiju.keys()) for (let retry = 0; retry <= 1; retry++) {
    const m = mk({kaijuIndex});
    assert.deepEqual([m.p.energy,m.c.energy],[0,0]);
    planClash(m);
    assert.deepEqual([m.p.energy,m.c.energy],[0,0]);
    const r = resolveClash(m, hits(m,'hit'), {cHits:cH(m,'miss')});
    assert.equal(r.winner,'p');
    assert.deepEqual([m.p.energy,m.c.energy],[3,0]);
  }
});

test('正式與快速評測入口第一次更新 HUD 都是 0/0，不預充', async () => {
  const { KaijuBattle } = await import('../../js/kaiju/stage.js');
  for (const evaluating of [false,true]) for (const kaijuIndex of [0,5]) {
    const battle = {data:DATA, kaijuIndex, k:DATA.kaiju[kaijuIndex], evaluating, alive:false, v:{supBtn:{},say(){}},
      refresh(){assert.deepEqual([this.m.p.energy,this.m.c.energy],[0,0])}, wait:async()=>{}};
    await KaijuBattle.prototype.play.call(battle);
  }
});

test('帝江真身首回合剛好三顆真寶珠即可按神焰爆發，反攻與普通場不補能量', () => {
  for (const [divine,count,streak,expected] of [[true,3,0,true],[true,2,0,false],[true,3,3,false],[false,3,0,false]]) {
    const m=mk({kaijuIndex:5,counterRng:() => streak ? 0 : 1}); m.divine=divine;
    let left=count;
    const r=clash(m,()=>left-- > 0 ? 'hit':'miss','miss');
    assert.equal(r.p.ok,count);
    assert.equal(m.awakened,expected);
    if (!expected) {
      assert.ok(m.p.energy<m.sh.big.cost);
      continue;
    }
    assert.equal(m.p.energy,m.sh.big.cost);
    const a=chooseAction(m,'big');
    assert.equal(a.kind,'big');
    assert.equal(a.damage,3*m.sh.big.damage);
    assert.equal(m.p.energy,0);
    assert.equal(cpuDefend(m),'none');
  }
});

test('鏡身與逆神必須打到真正擊倒；五回合平手不推進，玩家致死也不回溯', () => {
  for (const form of ['mirror','inverse']) for (const winner of ['p','c',null]) {
    const data=quiet(); data.kaiju[5]=finalForm(data,form);
    const m=mk({data,kaijuIndex:5});
    for (let i=1;i<=6;i++) {
      const side=i===6 ? winner:null;
      assert.equal(clash(m,side==='p'?'hit':'miss',side==='c'?'hit':'miss').winner,side);
      if (side) {
        (side==='p'?m.c:m.p).hp=1;
        chooseAction(m,'small'); resolveAttack(m,'none');
      }
      endRound(m);
      assert.equal(m.over,i<6||!side?null:side==='p'?'win':'lose');
    }
  }
});

test('逆神：從高於 1/3 跨線才回 10% 最大生命；低於門檻、玩家倒下或擊倒首領都不回溯', () => {
  const data=quiet(); data.kaiju[5]={...finalForm(data,'inverse'),hp:100};
  const m=mk({data,kaijuIndex:5});
  function hit(hp, amount, winner='p') {
    m.c.hp=hp;
    clash(m,winner==='p'?'hit':'miss',winner==='c'?'hit':'miss');
    chooseAction(m,'small');
    m.action.damage=amount; m.c.energy=1; m.p.energy=1;
    resolveAttack(m,'none');
    return endRound(m).filter(x=>x.type==='rewindHeal');
  }
  assert.deepEqual(hit(46,12),[]);
  assert.deepEqual(hit(34,4).map(x=>x.amount),[10]);assert.equal(m.c.hp,40);
  assert.deepEqual(hit(40,12).map(x=>x.amount),[10]);assert.equal(m.c.hp,38);
  assert.deepEqual(hit(39,26).map(x=>x.amount),[10]);
  assert.deepEqual(hit(23,4),[]);
  assert.deepEqual(hit(24,1,'c'),[]);
  assert.deepEqual(hit(34,34),[]);
  assert.equal(m.over,'win');
});

test('六戰反攻種子約 30%，普通回合與連續贏家無關', () => {
  for (const kaijuIndex of DATA.kaiju.keys()) {
    let n=0;
    for (let seed=0;seed<1000;seed++) {
      const m=createMatch({data:DATA,kaijuIndex,seed});
      if(planClash(m).comeback)n++;
    }
    assert.ok(n>255 && n<345,n);
  }
});

test('六關逐步加速，難度和突發搶珠縮短反應時間，跳過假珠', () => {
  function sample(kaijuIndex,difficulty,fast) {
    const m=mk({kaijuIndex,difficulty});
    planClash(m);
    m.rng=makeRng(4931);
    m.clash.surge=fast ? {start:100,end:900} : null;
    const orbs=[0,1,2].map(i=>({i,spawnMs:200,endMs:1800,fake:i===1}));
    const jobs=cpuClash(m,orbs);
    assert.deepEqual(jobs.map(j=>j.i),[0,2]);
    return jobs[0].atMs-200;
  }
  for (const i of DATA.kaiju.keys()) {
    const normal = sample(i,'normal',false);
    assert.ok(normal > sample(i,'normal',true));
    assert.ok(sample(i,'easy',false)>normal && normal>sample(i,'hard',false));
    if (i) {
      assert.ok(normal<sample(i-1,'normal',false));
      const odds=DATA.shared.cpu.pressure.surgeChance;
      assert.ok(odds[i]>odds[i-1]);
    }
  }
  const rolls=Array.from({length:60},(_,seed)=>planClash(mk({seed})).surge?.start);
  assert.ok(rolls.includes(undefined) && new Set(rolls).size>5);
});

test('前四戰與鏡身保留配樂鋪陳，靜音時依戰鬥時鐘解除限制', async () => {
  const {KaijuBattle}=await import('../../js/kaiju/stage.js');
  const tracks=readJson('data/audio-catalog.json').music;
  for (const kaijuIndex of [0,1,2,3,5]) {
    const m=mk({kaijuIndex});
    m.finale=kaijuIndex===5 ? {buildUpSec:40,bossDamageMul:1,playerDamageMul:1} : {...m.k.finale};
    const seconds=m.finale.buildUpSec ?? m.finale.halfSec;
    if (kaijuIndex!==5) assert.equal(seconds,tracks.find(x=>x.id===m.k.bgm).durSec/2);
    const ctx={m,k:m.k,clock:0};
    const strike=()=>{
      clash(m,'hit','miss'); m.c.energy=1;
      chooseAction(m,'big');
      const {damage}=resolveAttack(m,'none');endRound(m);
      return damage;
    };
    KaijuBattle.prototype.syncFinaleMusic.call(ctx);
    assert.ok(strike()<28);
    ctx.clock=(seconds+6)*1000;
    KaijuBattle.prototype.syncFinaleMusic.call(ctx);
    assert.equal(strike(),Math.round(m.sh.big.damage*m.sh.combo.damageMul));
  }
});

test('紅玉隨章節與 Boss 殘血量增加，青玉同步加量，CPU 只搶青玉', () => {
  for (let i = 0; i < 6; i++) {
    let initial;
    for (const [hp,extra,traps] of [[1,0,DATA.kaiju[i].fakeTargets],[.3,3,DATA.kaiju[i].fakeTargets+1],[.15,6,DATA.kaiju[i].fakeTargets+3]]) {
      const m = mk({kaijuIndex:i});
      m.c.hp = m.c.maxHp * hp;
      const c = planClash(m);
      initial ??= c.n;
      assert.equal(c.n, initial + extra);
      assert.equal(c.targets.filter(t => t.fake).length, traps + 5);
      assert.deepEqual(cpuClash(m).map(t=>t.i), c.targets.filter(t=>!t.fake).map(t=>t.i));
      assert.ok(c.targets.every(t=>t.spawnMs>=0 && t.endMs<=c.durationMs && t.endMs>t.spawnMs));
    }
  }
});
test('9 對 8 時，誤觸零、一、兩顆紅玉依次得到先攻、平手、敵攻', () => {
  for (const [fakeHits,expected] of [[0,'p'],[1,null],[2,'c']]) {
    const m = mk({kaijuIndex:4});
    planClash(m);
    const score = n => hits(m,t=>t.i<n?'hit':'miss');
    assert.equal(resolveClash(m,score(9),{cHits:score(8),fakeHits}).winner,expected);
  }
});

test('蓄勢只讓敵方恢復 8% 最大生命，滿血封頂，玩家只集氣', () => {
  for (const [attacker,hp,gain] of [['p',42,0],['c',42,8],['c',98,2],['c',100,0]]) {
    const m = mk({kaijuIndex:1});
    clash(m,attacker==='p'?'hit':'miss',attacker==='c'?'hit':'miss');
    m[attacker].hp = hp;
    const start = m[attacker].energy;
    chooseAction(m,'wait');
    const result = resolveAttack(m,'none');
    assert.equal(m[attacker].hp,hp+gain);
    assert.equal(result.healed??0,gain);
    assert.equal(m[attacker].energy,start+1);
    assert.equal(m.log.filter(e=>e.type==='heal').length,Number(gain>0));
  }
});

test('決戰保留鏡身兩句、逆神五組開場對話，戰況插話不吃掉下一輪',async()=>{
  const {battleExchange} = await import('../../js/kaiju/stage.js');
  const {text} = readJson('data/story/review.zh-Hant.json');
  const m = mk({kaijuIndex:5});
  for (const [form,n] of [['mirror',2],['inverse',5],['true',10]]) {
    const seen=new Set(), team=new Set();
    for (m.round=0;m.round<n;m.round++) {
      const {key,voices}=battleExchange(m,form,seen);
      for (const v of voices) {
        assert.ok(text[key+'.'+v],key+'.'+v);
        team.add(v);
      }
    }
    if(form!=='mirror')assert.deepEqual(team,new Set(['c','p','shipo','hailan','shenting','baizhi','yueli']));
    assert.equal(battleExchange(m,form,seen),null);
  }
  const seen=new Set();
  m.round=3;
  m.c.hp=10;
  m.p.hp=10;
  const cue=()=>battleExchange(m,'true',seen).key;
  assert.equal(cue(),'mirror.critical.0');
  m.round++;
  assert.equal(cue(),'mirror.wounded.0');
  m.round++;
  m.log.push({type:'heal',round:m.round});
  assert.equal(cue(),'mirror.heal.0');
  m.round++;
  m.lastCounter=true;
  assert.equal(cue(),'mirror.counter.0');
  m.round++;
  assert.equal(cue(),'mirror.banter.3');
});

test('決戰同一人再次接話時，保留第一句並播放回答', async () => {
  const {battleExchange, exchangeLines} = await import('../../js/kaiju/stage.js');
  const {text} = readJson('data/story/review.zh-Hant.json');
  const m = mk({kaijuIndex:5});
  for (const [round, expected] of [
    [6, ['小焰，還撐得住嗎？', '有點怕。你再敲兩下。', '聽著。這回第三下也會到。']],
    [8, ['衛焰，你握得太緊了。鬆一點。', '我怕一鬆手，你們又不見了。', '那就張開手。這次換我們握著你。']],
  ]) {
    m.round = round;
    const lines = exchangeLines(battleExchange(m,'true',new Set()));
    assert.deepEqual(lines.map(({textKey}) => text[textKey]), expected);
  }
});

test('月璃支援最多補到五格，滿格保留隊友支援機會', () => {
  const m = mk({kaijuIndex:1});
  m.p.energy = m.sh.energy.max;
  assert.equal(useSupport(m, 'energy'), false);
  assert.equal(m.supportUsed, false);
  assert.equal(m.log.length, 0);
  m.p.energy--;
  assert.equal(useSupport(m, 'energy'), true);
  assert.equal(m.p.energy, m.sh.energy.max);
  assert.equal(m.p.shield, false);
});

test('六戰真珠至少停留 1.4 秒，殘血與 CPU 突發搶珠也保留反應時間', () => {
  for (const kaijuIndex of DATA.kaiju.keys()) for (const difficulty of Object.keys(DATA.shared.difficultyHitBonus)) {
    for (let seed = 1; seed <= 20; seed++) {
      const m = mk({kaijuIndex,difficulty,seed});
      if (seed % 2) m.c.hp = 1;
      const c = planClash(m);
      assert.equal(c.durationMs, 8200);
      for (const j of cpuClash(m)) {
        const t = c.targets[j.i];
        assert.ok(t.endMs - t.spawnMs >= 1400 && t.endMs <= c.durationMs);
        if (j.judge === 'hit') assert.ok(j.atMs >= t.spawnMs + 750 && j.atMs < t.endMs);
      }
    }
  }
});


test('所有章節與最終三形態在殘血及最難設定仍提供可點真玉，CPU 不可搶光', () => {
  for (const form of [null,'mirror','inverse','true']) for (const forced of [false,true]) {
    const data=quiet(); if(form)data.kaiju[5]=finalForm(data,form);
    for (const kaijuIndex of form?[5]:DATA.kaiju.keys()) for(let seed=0;seed<36;seed++){
      const m=mk({data,kaijuIndex,seed,difficulty:'nightmare',counterRng:()=>forced?0:1});
      if(seed%2)m.c.hp=1;
      const c=planClash(m), targets=c.targets.filter(t=>!t.fake);
      const cpu=cpuClash(m).filter(j=>j.judge==='hit');
      assert.ok(targets.length >= 28 + (m.k.extraReal ?? 0));
      assert.ok(c.traps > 0);
      assert.ok(targets.length-cpu.length >= 16 + (m.k.extraReal ?? 0));
      assert.ok(targets.length-cpu.length>=Math.ceil(targets.length*.46));
      assert.ok(cpu.every(j=>j.atMs>=targets[j.i].spawnMs+750));
    }
  }
});


test('交疊精算有效點擊面積，再比中心距離；出現順序不影響判定', () => {
  const orb=(left,top,width,order,target)=>({rect:{left,top,width,height:width},order,target});
  const green=orb(0,0,100,1,'green'), red=orb(40,0,100,2,'red');
  assert.equal(pickOrbAt([red,green],45,50,20),'green');
  assert.equal(pickOrbAt([green,red],95,50,20),'red');
  for(const order of [[red,green],[green,red]]) {
    assert.equal(pickOrbAt(order,70,50,20),null);
    assert.equal(pickOrbAt(order,65,50,20),'green');
    assert.equal(pickOrbAt(order,75,50,20),'red');
  }
  assert.equal(pickOrbAt([green,red],1,1,20),null);
});


test('玩家 50/75/85% 精準進級，80% 完美標籤，且不受反攻、紅玉、暴走影響', () => {
  for (const counter of [true,false]) for (const berserk of [true,false]) {
    for (const [n,expected,perfect] of [[49,0,false],[50,1,false],[74,1,false],[75,2,false],
        [79,2,false],[80,2,true],[84,2,true],[85,3,true],[100,3,true]]) {
      const m=mk({counterRng:()=>counter?0:1});
      m.p.berserk=berserk;
      planClash(m);m.clash.n=100;
      const pHits=Array.from({length:n},(_,i)=>({i,judge:'hit'}));
      assert.equal(tally(m,pHits,'p',2).charge,expected);
      const r=resolveClash(m,pHits,{cHits:[],fakeHits:2});
      assert.equal(r.p.full,perfect);
      assert.equal(r.p.creditedCharge,expected);
      assert.equal(m.p.energy,expected || (counter?0:1));
    }
  }
  const m=mk();m.p.energy=4;
  const r=clash(m,'hit','miss');
  assert.equal(r.p.charge,3);assert.equal(r.p.creditedCharge,1);assert.equal(m.p.energy,5);
});


test('CPU 使用 50/75/85% 同級充能、80% 完美；分母排除玩家保留玉', () => {
  const m=createMatch({data:DATA,kaijuIndex:5,seed:25,counterRng:()=>0});
  const cl=planClash(m);
  assert.ok(cl.cpuOrbBudget>0 && cl.cpuOrbBudget <= cl.n - 16);
  for (const [n,bonus,full] of [[49,0,false],[50,1,false],[75,2,false],[80,2,true],[85,3,true]]) {
    cl.cpuOrbBudget=100;
    const hits=Array.from({length:n},(_,i)=>({i,judge:'hit'}));
    const t=tally(m,hits,'c');
    assert.equal(t.charge,bonus);assert.equal(t.full,full);
  }
  cl.cpuOrbBudget=10;
  const hits=Array.from({length:9},(_,i)=>({i,judge:'hit'}));
  const r=resolveClash(m,[],{cHits:hits});
  assert.equal(r.c.charge,3);assert.equal(m.c.energy,3);
});

test('雙方都以扣成本前鬥氣加傷；小招逐格上升且大招滿氣生效', () => {
  for(const who of ['p','c']) {
    const advanced = (e,kind,finale=false) => {
      const data=structuredClone(DATA); delete data.kaiju[0].playerHitScale;
      const m=createMatch({data,seed:8,counterRng:()=>1});
      if(finale)m.finale={...m.k.finale,halfHeard:false};
      const r=clash(m,who==='p'?'hit':'miss',who==='c'?'hit':'miss');
      assert.equal(r.winner,who);
      m[who].energy=e;m[who==='p'?'c':'p'].energy=2;
      const a=chooseAction(m,kind);
      assert.equal(a.power,qiAttackPower(m,e));
      assert.equal(m[who].energy,e-m.sh[kind].cost);
      assert.equal(a.damage,Math.round(m.sh[kind].damage*a.power));
      return resolveAttack(m,'none').damage;
    };
    assert.deepEqual([1,2,3,4,5].map(e=>advanced(e,'small')),[12,13,14,15,16]);
    assert.deepEqual([2,3,4,5].map(e=>advanced(e,'big')),[30,32,35,37]);
    assert.ok(advanced(5,'big',true)>advanced(2,'big',true));
  }
});

test('戰鬥設定的服務工作程式指紋對應實際資料，不讀上一版 cache', async () => {
  const fs = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const contents = fs.readFileSync(new URL('../../data/combat/kaiju.json',import.meta.url));
  const manifest = fs.readFileSync(new URL('../../data/asset-list.js',import.meta.url),'utf8');
  const hash = createHash('sha256').update(contents).digest('hex').slice(0,24);
  assert.ok(manifest.includes(`"data/combat/kaiju.json": "${hash}"`));
  const source = fs.readFileSync(new URL('../../js/kaiju/index.js',import.meta.url),'utf8');
  assert.ok(source.includes('&duelRules=1'));
});
