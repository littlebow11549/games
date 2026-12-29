import { reviewScenery } from '../world/review-scenery.js';
// 關卡流程：房間遭遇、波次、鎖門與鑰匙、祝福、碎片、首領與過關。地圖來自 dungeon.json。
import { Tides } from '../world/tides.js';
import { Storm } from '../world/storm.js';
import { Tower } from '../world/tower.js';
import { Mine } from '../world/mine.js';
import { Forge } from '../world/forge.js';
import { Eye } from '../world/eye.js';
import { Rings } from '../world/rings.js';
import { installDepths, mirrorObjective, mirrorSentinel } from '../world/mirror-depths.js';
import { installCity } from '../world/city-layer.js';
import * as THREE from 'three';
import { mountRoom, removeRoom, mountCore } from '../world/stage11-art.js';
import { installRims } from '../world/maze-surfaces.js';
import { outsideRim, buildMap, inRect, roomAt, isWalkable, hitsWall } from '../world/dungeon.js';
import { buildGates } from '../world/greybox.js';
import { resolveDef, Foe } from './foes.js';
import { COLORS, WORLD } from '../core/config.js';
import { t } from '../core/i18n.js';
import { maxConcurrent } from './difficulty.js';
import { auditOn } from '../world/scene-audit.js';
import { mountPickupArt, unmountPickupArt } from '../world/pickup-art.js';
import { playBeat, CITY_BEFORE, MIRROR_BEATS } from '../ui/story.js';

const OBJECTIVES = {
  '6-1': mirrorObjective,
  '1-1': (k, s) => t(!k.has('floodlight') ? 'obj.11.tower' : !s.bossDead ? 'obj.11.beast' : 'obj.11.core'),
  '1-2': (k, s) => t(!k.has('valve1') ? 'obj.12.valve1' : !k.has('valve2') ? 'obj.12.valve2' : !k.has('card') ? 'obj.12.card' : s.awakenFoe ? 'obj.12.awaken' : 'obj.12.boss'),
};

export class Stage {
  constructor(g, id) {
    this.g = g; this.id = id; this.kills = 0;
    const d = g.levels[id];
    // 共用隊伍最大移動半徑，避免貼橋邊換人後站進牆內。
    if (d.tides || d.storm || d.tower || d.mine || d.forge || d.eye || d.rings || id === '1-1' || id === '1-2' || id === '6-1') {
      this.partyRadius = Math.max(...g.party.heroes.map(hero => hero.radius)) * 0.8;
    }
    if(g.flags?.four){
      try{this.fourReady=g.flags.four.reserve(id)}
      catch(e){console.warn('EW-FOUR',e)}
    }
    this.map = buildMap(d); this.checkpoint = this.map.start;
    this.box = buildGates(this.map);
    g.scene.add(this.box.group);
    this.keys = new Set(); this.rooms = {}; this.sealed = null; this.pending = []; this.bossDead = false; this.done = false;
    this.shards = []; this.blessings = []; this.openLocks = new Set(); this.pickups = []; this.queues = {}; this.awakenFoe = null; this.hold = 0; this.lastFight = null;
    for (const r of this.map.rooms) this.rooms[r.id] = { cleared: false, active: false, wave: -1, alive: 0, waveSize: 0, t: 0 };
    this.current = null; this.time = 0;
    for (const r of this.map.rooms) {
      if (r.shard) this.addPickup(r, 'shard', 0xffd25a, r.shard.id);
      if (r.type === 'loot' || r.type === 'vault') this.addPickup(r, 'loot', 0x9ad0ff, 'loot');
    }
    const s = this.map.byId[this.map.start];
    this.startPos = { x: s.cx, z: s.cz + 1 };
    this.activeLocks = this.map.links.filter((l) => l.lock);
    if (d.tides) this.tides = new Tides(this, d.tides);
    // Same hook set as the tide rules, so fights, waves and retries stay shared.
    if (d.storm) this.tides = new Storm(this, d.storm);
    if (d.tower) this.tides = new Tower(this, d.tower);
    if (d.mine) this.tides = new Mine(this, d.mine);
    if (d.forge) this.tides = new Forge(this, d.forge);
    if (d.eye) this.tides = new Eye(this, d.eye);
    if (d.rings) this.tides = new Rings(this, d.rings);
    if (id === '6-1') this.scenery = installDepths(this);
    this.removeRims = installRims(this);
    if (id === '1-2') {
      const west=this.map.byId.westplant;
      if(west) {
        this.reviewAsh=reviewScenery(g.scene,this,{key:'reactor_ash',room:'westplant',position:[west.cx,1.25,west.z0-.45],width:Math.min(10,west.w*.72),height:2.55,opacity:.36});
      }
    }
    g.audio?.ambient({ '1-1': ['sfx_amb_neon_hum', 'sfx_amb_rain'], '1-2': ['sfx_amb_steam'], '3-1': ['sfx_amb_rain'], '3-2': ['sfx_amb_rain'], '4-1': ['sfx_amb_steam'], '4-2': ['sfx_amb_steam'], '5-1': ['sfx_amb_neon_hum'], '5-2': ['sfx_amb_neon_hum'] }[id] ?? []);
  }

  installArt(bundle) {
    this.art = bundle;
    mountRoom(this, bundle.stage);
    if (this.roomArt && this.g.flags?.cityReview !== '0') this.scenery = installCity(this);
    if (this.core && !this.core.dead && !this.core.mesh.userData.coreArt) mountCore(this.core, bundle.prop_nestcore);
  }

  get objective() { return this.tides?.objective() ?? OBJECTIVES[this.id](this.keys, this); }
  get activeRoom() { return this.sealed ? this.map.byId[this.sealed] : this.current; }

  addPickup(room, kind, color, tag) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 }));
    m.position.set(room.cx, 0.9, room.cz);
    m.userData.assetId = kind === 'shard' ? 'shard' : 'key_item';
    this.finishPickup?.(m);
    this.g.scene.add(m);
    const item={ m, kind, tag, x: room.cx, z: room.cz, got: false };
    this.pickups.push(item);
    if (auditOn()) void mountPickupArt(item);
  }

  canWalk(x, z, r, who) {
    const player = this.partyRadius && who === this.g.party.active;
    if (this.tides?.solid?.(x, z, r, who)) return false;
    if (player) r = this.partyRadius;
    if (this.sealed) {
      const inside = inRect(this.map.byId[this.sealed], x, z, player ? r : r * 0.5);
      // 清場只解除房間邊界，玩家在戰鬥中仍須遵守實牆與鎖門碰撞。
      if (!inside || !player) return inside && !outsideRim(this.map.byId[this.sealed],x,z,r);
    }
    for (const l of this.activeLocks) {
      if (this.openLocks.has(l.i)) continue;
      const k = l.lock.rect;
      if (x > k.x0 - r && x < k.x1 + r && z > k.z0 - r && z < k.z1 + r) return false;
    }
    for (const l of this.map.links) {
      const gt = l.gate;
      if (!gt || !who) continue;
      // 單向門的模型在房外，慢走時會先離開房間才抵達模型。在門檻攔下逆行。
      const room = this.map.byId[gt.room];
      if (!inRect(room, who.x, who.z) || inRect(room, x, z)) continue;
      const horizontal = l.sideB === 'N' || l.sideB === 'S';
      const across = horizontal ? Math.abs(x - l.pb.x) : Math.abs(z - l.pb.z);
      const outside = horizontal ? (z - l.pb.z) * (gt.at.z - l.pb.z) : (x - l.pb.x) * (gt.at.x - l.pb.x);
      if (across <= WORLD.doorW / 2 && outside > 0) return false;
    }
    // 只能站在房間或走廊的可走區內（牆＝可走區之外）；之前漏了這一條，角色會穿牆
    return isWalkable(this.map, x, z, r) && !hitsWall(this.map, x, z, r);
  }

  // 短橋兩端的門心有偏移。直推撞到折角時，沿橋面側移一步，仍逐步檢查碰撞。
  followBridge(hero, dx, dz) {
    if (!this.partyRadius || this.sealed || roomAt(this.map, hero.x, hero.z)) return;
    const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
    const cross = axis === 'x' ? 'z' : 'x';
    const forward = axis === 'x' ? dx : dz;
    const lateral = axis === 'x' ? dz : dx;
    if (Math.abs(lateral) > Math.abs(forward) * 0.25) return;
    const link = this.map.links.find(l => l.segs.some(s => inRect(s, hero.x, hero.z)));
    if (!link || link.lock || link.gate) return;
    const { pa, pb } = link;
    const vertical = link.sideA === 'N' || link.sideA === 'S';
    if (vertical !== (axis === 'z') || Math.abs(pa[cross] - pb[cross]) > WORLD.corridorW) return;
    const target = (pb[axis] - pa[axis]) * forward > 0 ? pb : pa;
    const offset = target[cross] - hero[cross];
    const step = Math.sign(offset) * Math.min(Math.abs(offset), Math.abs(forward));
    const x = hero.x + (cross === 'x' ? step : 0);
    const z = hero.z + (cross === 'z' ? step : 0);
    if (this.canWalk(x, z, this.partyRadius, hero)) hero[cross] += step;
  }

  // ---------- 每幀 ----------
  update(dt) {
    const g = this.g, h = g.party.active;
    this.time += dt;
    this.roomArtMixer?.update(dt);
    this.scenery?.update(dt);
    this.reviewAsh?.update(dt);
    for (const p of this.pickups) if (!p.got && !p.locked) {
      const dx = h.x - p.x, dz = h.z - p.z;
      // Coalesce model requests by kind; keep the original marker until the GLB is ready.
      if (!p.m.userData.pickupArt && dx * dx + dz * dz < 16 * 16) void mountPickupArt(p);
      p.m.rotation.y += dt * 2;
      if (Math.hypot(dx, dz) < 1.3) this.collect(p);
    }
    let r = roomAt(this.map, h.x, h.z);
    if (this.partyRadius && r?.fight && !this.rooms[r.id].cleared && !this.rooms[r.id].active) {
      const sealInset = this.partyRadius + .02;
      if (!inRect(r, h.x, h.z, sealInset)) r = null;
    }
    if (r !== this.current) {
      this.current = r; if (r) this.enterRoom(r);
      if (['3-1', '3-2', '4-1', '4-2', '5-1', '5-2'].includes(this.id) && g.storyOn) return;
    }
    // 出生預警 -> 實體
    this.pending = this.pending.filter((p) => { p.t -= dt; if (p.t > 0) return true; p.fn(); return false; });
    for (const rm of this.map.rooms) { const st = this.rooms[rm.id]; if (st.active) this.updateFight(rm, st, dt); }
    if (!this.done && !g.paused) this.tides?.update(dt);
    if (this.awakenFoe) this.updateAwaken(dt, h);
  }

  // ---------- 喚醒（首領倒地後按住互動鍵） ----------
  onBossDown(b) {
    this.tides?.stopHazards();
    this.awakenFoe = b; this.hold = 0; this.g.hud.bossBar(null);
    const prompt = () => this.g.hud.banner(t('awaken.down'), t('awaken.downSub', { name: b.def.nameZh }));
    // 雷神塔：倒地時交代墜落；若傷害跳過末階段，依序補播護人與墜落。
    if (this.id === '3-2') this.beat(['boss_fight', 'boss_end'], prompt);
    else prompt();
  }
  updateAwaken(dt, h) {
    const g = this.g, b = this.awakenFoe, need = b.def.awaken.holdSec;
    const near = Math.hypot(b.x - h.x, b.z - h.z) <= b.radius + 2.6;
    g.hud.holdPrompt(near, this.hold / need);
    if (near && g.input.held('interact')) this.hold += dt; else this.hold = Math.max(0, this.hold - dt * 2);
    if (this.hold >= need) this.awaken();
  }
  awaken() {
    const g = this.g, b = this.awakenFoe;
    this.awakenFoe = null; this.hold = 0; g.hud.holdPrompt(false, 0);
    g.awakening = true; b.dead = true; g.scene.remove(b.mesh);
    g.fx.disc(b.x, b.z, 4, COLORS.ally, 0.8); g.fx.ring(b.x, b.z, 6, COLORS.ally, 0.8);
    this.bossDead = true;
    this.awakenedBossId = b.def.id;
    // 未播過的段落依序補起；雷神塔正常流程此時只餘戰後對話。
    const beats = this.id === '3-2' ? ['boss_fight', 'boss_end', 'after_boss']
      : this.id === '5-2' ? ['boss_mid', 'boss_final', 'boss_awaken'] : ['boss_mid', 'boss_awaken'];
    this.beat(beats, () => {
      if (this.tides || (g.flags?.director && this.id === '1-2')) {
        g.awakening = false;
        this.complete();
        return;
      }
      g.audio?.play('sfx_ui_confirm');
      this.pending.push({ t: 1.6, room: null, fn: () => { g.awakening = false; this.complete(); } });
    });
  }
  /** 關卡中的劇情卡（js/ui/story.js STORY_BEATS）；沒有對應劇情時直接呼叫 after。 */
  beat(timings, after) {
    // 階段變更、致命傷可能發生在同一幀；等待畫面離場，再補還沒播過的段落。
    if (this.pendingStory) {
      return this.pendingStory.then(() => this.g.stage === this ? this.beat(timings, after) : false);
    }
    const result = playBeat(this.g, timings, after);
    if (!this.g.storyOn) return result;
    const tracked = result.finally(() => { if (this.pendingStory === tracked) this.pendingStory = null; });
    this.pendingStory = tracked;
    return tracked;
  }
  dropSupply(x, z) { this.addPickup({ cx: x, cz: z }, 'supply', 0x6fd08a, 'supply'); }

  enterRoom(r) {
    const g = this.g, st = this.rooms[r.id];
    this.tides?.enter(r);
    g.hud.setRoom(r.name || r.label);
    g.camRig.setBoss(r.type === 'boss');
    g.party.bf.roomEnter();
    if (r.type === 'rest') { this.checkpoint = r.id; this.rested = r; if (!st.cleared) { st.cleared = true; for (const h of g.party.heroes) { h.hp = h.maxHp; h.alive = true; } g.hud.toast(t('toast.rest')); } }
    // The existing train rest-room is the scripted chapter beat, not stage entry.
    if (this.id === '3-1' && r.id === 'train') this.beat('stage_mid');
    if (this.id === '3-2' && r.id === 'lookout') this.beat('lookout');
    if (r.fight && !st.cleared && !st.active && !this.tides?.gateway?.(r)) this.startFight(r, st);
  }

  startFight(r, st) {
    const g = this.g;
    st.active = true; st.wave = -1; st.t = 0; this.sealed = r.id; this.lastFight = r.id; this.queues[r.id] = [];
    if (r.type === 'boss') {
      const bossId = r.boss.id === 'minibeast' ? 'miniboss01' : r.boss.id;
      const b = this.spawnNow(bossId, r.cx, r.z0 + 7); b.room = r.id; this.boss = b;
      if (this.id === '1-1') { const c = this.spawnNow('prop_nestcore', r.cx, r.cz + 2); c.invuln = true; c.room = r.id; this.core = c; }
      g.hud.bossBar(b);
      this.beat('boss_intro', () => {
        if (g.stage === this) g.hud.banner(t('banner.boss'), r.name || r.label, b.def);
      });
    } else {
      g.hud.banner(t('banner.encounter'), r.name || r.label);
      if (!this.tides || r.id !== 'tidehall') this.nextWave(r, st);
    }
  }

  updateFight(r, st, dt) {
    st.t += dt;
    if (r.type === 'boss') return;
    const q = this.queues[r.id] ?? (this.queues[r.id] = []);
    const live = this.g.foes.filter((f) => !f.dead && f.room === r.id).length + this.pending.filter((p) => p.room === r.id).length;
    const cap = maxConcurrent(this.g.data.encounters, r.fight.tier, this.g.diff);
    const alive = live + q.length;
    for (let room = cap - live; q.length && room > 0; room--) this.spawnTelegraphed(q.shift(), r);
    const waves = r.fight.waves;
    const trigger = this.tides?.waveReady(r, st) ?? (alive <= st.waveSize * .35 || st.t > 12);
    if (st.wave < waves.length - 1 && trigger) this.nextWave(r, st);
    else if (st.wave >= waves.length - 1 && alive === 0 && !this.tides?.blocked(r)) this.clearRoom(r, st);
  }

  nextWave(r, st) {
    const g = this.g;
    st.wave++; st.t = 0;
    const list = r.fight.waves[st.wave];
    st.waveSize = list.reduce((a, e) => a + e.n, 0);
    if (r.fight.waves.length > 1) g.hud.toast(t('toast.wave', { n: st.wave + 1, total: r.fight.waves.length }));
    for (const e of list) for (let i = 0; i < e.n; i++) (this.queues[r.id] ?? (this.queues[r.id] = [])).push(e.id);
  }

  spawnPoint(r) {
    const h = this.g.party.active;
    for (let i = 0; i < 20; i++) {
      const x = r.x0 + 2 + Math.random() * (r.w - 4), z = r.z0 + 2 + Math.random() * (r.h - 4);
      if (!outsideRim(r,x,z,1) && this.tides?.free?.(x, z, 1) !== false && Math.hypot(x - h.x, z - h.z) >= 6) return { x, z };
    }
    return { x: r.cx, z: r.z0 + 2 };
  }

  spawnTelegraphed(id, r) {
    // Use the normal wave, warning and timing for the lighthouse encounter.
    const site = id === r.elite && this.reviewEliteRoom === r
      ? { x:r.cx, z:r.z0 + 8 } : this.tides?.spawn(r,id);
    if (id === r.elite) this.reviewEliteRoom = null;
    const p = site && !outsideRim(r,site.x,site.z,1) ? site : this.spawnPoint(r);
    const tel = this.g.fx.groundArt?.show('spawn', p, 0.9, 0.45) ?? this.g.fx.telegraph({ shape: 'circle', r: 0.9 }, () => p, () => ({ x: 0, z: 1 }), 0.45, COLORS.spawn);
    this.pending.push({ t: 0.45, room: r.id, fn: () => { tel.remove(); if (this.sealed === r.id || this.rooms[r.id].active) { const f = this.spawnNow(id, p.x, p.z); f.room = r.id; } } });
  }

  spawnNow(id, x, z) {
    const def = resolveDef(this.g.data, id);
    if (id === 'beast06' && this.id === '6-1') mirrorSentinel(def);
    const f = new Foe(this.g, def, x, z);
    // 迷宮沒有角色等級，小怪的血量與傷害依關卡另外加權；首領、首領召來的小怪和場景物件不套用。
    const scale = !def.isBoss && !def.isProp && this.map.byId[this.sealed]?.type !== 'boss' && this.g.data.encounters.roomScale?.[this.id];
    if (scale) { f.hp = f.maxHp = f.maxHp * scale.hp; f.dmgMul = scale.dmg; }
    this.scenery?.attachGuard?.(f);
    this.tides?.arrive?.(f); this.tides?.art?.actor(f);
    if (id === 'prop_nestcore') mountCore(f, this.art?.prop_nestcore);
    this.g.foes.push(f);
    return f;
  }

  /** 召喚技與巢核孵化：在指定點周圍出生 */
  spawnAround(id, n, x, z, spread = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * spread;
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      const r = this.sealed ? this.map.byId[this.sealed] : null;
      const ok = r ? inRect(r, px, pz, 1) && !outsideRim(r,px,pz,1) : this.canWalk(px,pz,1);
      const f = this.spawnNow(id, ok ? px : x, ok ? pz : z); f.room = this.sealed;
    }
  }

  onFoeDead(f) {
    const g = this.g, m = g.data.resonance.meter.gain;
    if (!f.def.isProp) this.kills++;
    g.addMeter(f.def.tier === 'elite' ? m.eliteKill : m.kill);
    g.party.bf.foeDead(f);
    if (f === this.boss) { this.bossDead = true; g.hud.bossBar(null); g.pres.impact({ intensity: 0.9, invert: true, hitstop: 0.16 }); g.ono('ono_ka', f, 'bossUlt'); if (this.core) { this.core.invuln = false; g.hud.banner(t('banner.weak'), t('banner.weakSub')); g.hud.bossBar(this.core, t('hud.nestcore')); } else this.complete(); }
    if (f === this.core) { g.ono('ono_ka', f, 'bossUlt'); this.complete(); }
  }

  clearRoom(r, st) {
    const g = this.g;
    st.active = false; st.cleared = true; this.sealed = null;
    for (const h of g.party.heroes) if (!h.alive) { h.alive = true; h.hp = h.maxHp * g.data.heroes.common.downed.reviveOnRoomClear; }
    g.hud.toast(t('toast.cleared', { room: r.label.replace(/\u3014.*\u3015/, '') }));
    g.party.bf.roomClear();
    if (this.id === '6-1' && r.grants === 'bell') {
      this.beat(r.id, () => void this.ringBell());
      return;
    }
    if (r.grants) this.grant(r.grants);
    if (this.tides?.finale?.(r)) return;
    if (this.tides && r.id === 'lighthouse') { this.beat('lighthouse', () => this.complete()); return; }
    const offer = () => {
      if (r.bless && this.blessings.length < this.map.blessingCap) this.offerBlessing(r);
    };
    // 研究室的戰鬥結束才揭露父女對話，先播過場，再呈現祝福。
    if (this.id === '6-1' && MIRROR_BEATS[r.id]) this.beat(r.id, offer);
    else if (this.id === '2-1' && r.id === 'market') this.beat('market', offer);
    else if (this.id === '3-1' && r.id === 'weather') this.beat('switch', offer);
    else if (this.id === '4-1' && r.id === 'prison') this.beat('cell', () => this.tides.demo());
    else if (this.id === '4-1' && r.id === 'shaft') this.beat('shaft', offer);
    else if (this.tides?.story) this.tides.story(r, offer);
    else if (this.id === '3-2' && r.grants) this.beat(r.id === 'drumhall' ? 'drums' : 'ambush', offer);
    else if (this.id === '5-1' && r.id === 'office') this.beat('stage_mid', offer);
    else if (g.flags?.director && this.id === '1-2' && r.grants) this.beat(r.grants, offer);
    else offer();
  }

  async ringBell() {
    const g = this.g;
    g.storyOn = g.paused = true;
    g.input.reset();
    try {
      const { echoes } = await import('../ui/mirror.js');
      if (g.stage !== this) return;
      this.bellPuzzle = true;
      const solved = await echoes(g);
      if (g.stage !== this) return;
      if (solved) this.grant('bell');
      else g.review.toMap();
    } catch (err) {
      console.error(err);
      if (g.stage === this) g.review.toMap();
    } finally {
      this.bellPuzzle = false;
      g.storyOn = g.paused = false;
      g.input.reset();
    }
  }

  grant(key) {
    this.keys.add(key);
    for (const l of this.activeLocks) if (l.lock.key === key && !this.tides?.holdsLock?.(l)) { this.openLocks.add(l.i); const m = this.box.locks.get(l.i); if (m) m.visible = false; }
    this.g.hud.banner(t('banner.unlock'), t(`grant.${key}`));
    this.g.audio?.play('sfx_door_open');
    this.tides?.granted?.(key);
  }

  offerBlessing(r) {
    const g = this.g;
    const cards = g.bless.offer(r.bless.pool, { intensity: r.fight?.tier ?? 3, minRarity: r.type === 'vault' ? g.data.blessings.rarity.vaultMinRarity : 'common' });
    g.hud.showBlessing(cards, (c) => {
      this.blessings.push(c.id); g.applyBlessing(c);
      const h = g.party.active;
      if (h) g.fx?.rewardClaim?.(h.x, h.z);
    });
  }

  collect(p) {
    const g = this.g;
    if (p.got) return;
    p.got = true; g.scene.remove(p.m); unmountPickupArt(p.m);
    if (p.kind === 'loot') g.reviewFx?.play('loot_pickup', p);
    if (p.kind === 'shard') { this.shards.push(p.tag); g.save.addShard(p.tag); g.fx?.fragmentPickup?.(p.x, p.z); const { have, total, ids } = g.save.shardProgress(g.data.progression); g.hud.banner(t('banner.shard'), ids.includes(p.tag) ? t('banner.shardGot', { n: have, total }) : ''); g.audio?.play('sfx_pickup_shard'); }
    else if (p.kind === 'supply') { g.party.bf.supplyPicked(); g.audio?.play('sfx_pickup_shard'); }
    else { g.addMeter(20); for (const h of g.party.heroes) g.party.heal(h, h.maxHp * 0.3); g.hud.toast(t('toast.supply')); g.audio?.play('sfx_pickup_key'); }
  }

  onHeroDown(h) { this.g.hud.toast(t('toast.down', { name: h.name })); }
  onWipe() { if (this.done) return; this.done = true; this.g.result = 'lose'; this.g.hud.showEnd(false, this.endStats(this.g.lastHit)); }
  endStats(cause) { return { time: this.time, kills: this.kills, shards: this.shards.length, bless: this.blessings.length, awakenedBossId: this.awakenedBossId, cause: cause ?? null }; }
  /** In QA mode only: show the real result screen without recording a clear. */
  clearForQuickPass() {
    if (!(this.g.flags.quickPass || this.g.flags.dev) || this.done) return false;
    this.done = true; this.pending = [];
    this.tides?.hide(); this.tides?.stopHazards();
    this.g.hud.bossBar(null);
    if (this.id === '1-2') this.beat(this.g.flags?.director ? CITY_BEFORE : ['boss_intro', 'boss_mid', 'boss_awaken'], () => this.resolveClear(true));
    else if (this.tides && this.id === '2-1') this.beat(['market','lighthouse'], () => this.resolveClear(true));
    else if (this.tides && this.id === '2-2') this.beat(['boss_intro','boss_awaken'], () => this.resolveClear(true));
    else if (this.id === '3-1') this.beat(['switch', 'stage_mid', 'platform'], () => this.resolveClear(true));
    else if (this.id === '3-2') this.beat(['drums', 'ambush', 'lookout', 'summit'], () => this.resolveClear(true));
    else if (this.id === '4-1') this.beat(['camp', 'cell', 'shaft', 'lift'], () => this.resolveClear(true));
    else if (this.id === '4-2') this.beat(['pumps', 'courier', 'order', 'boss_intro', 'boss_awaken', 'after_duel'], () => this.resolveClear(true));
    else if (this.id === '5-1') this.beat(['shadowway', 'archive', 'spikes', 'truce', 'doorway', 'father'], () => this.resolveClear(true));
    else if (this.id === '5-2' && this.tides) this.beat(['rings', 'resonator', 'seat', 'bridge', 'oath', 'boss_intro'], () => this.resolveClear(true));
    else if (this.id === '6-1') this.beat(Object.keys(MIRROR_BEATS), () => this.resolveClear(true));
    else this.resolveClear(true);
    return true;
  }
  complete() {
    if (this.done) return; this.done = true;
    this.resolveClear(false);
  }
  resolveClear(preview) {
    const g = this.g;
    const result = () => {
      if (!preview) g.save.markClear(this.id);
      g.result = 'win';
      // The result music carries the entire victory cue.
      g.hud.showEnd(true, this.endStats());
    };
    if (this.id === '6-1' && g.review) {
      // Finish the current simulation tick before retiring its scene and actors.
      g.paused = true;
      queueMicrotask(() => {
        if (g.stage === this) void g.review.finishMaze();
      });
    } else if (this.tides && ['2-2', '3-2', '4-2', '5-2'].includes(this.id)) {
      void g.cityShowdown(this, result);
    } else if (this.id === '1-2' && (preview || this.awakenedBossId === 'beast01')) {
      void g.cityShowdown(this, result);
    } else if (this.id === '5-2' && !preview) {
      const stillHere = () => g.stage === this;
      void import('../ui/ending.js').then(({ showLanternEnding }) => {
        if (stillHere()) return showLanternEnding(g);
      }).catch(err => console.warn('Ending playback failed', err)).finally(() => {
        if (stillHere()) result();
      });
    } else result();
  }

  /** 全滅後重來：把隊伍送回指定房間（房間重置），隊員補滿。祝福與已通過的房間保留。 */
  respawnAt(roomId) {
    if (this.tides?.escortFailed) roomId = 'lighthouse';
    if (this.awakenFoe) this.g.hud.holdPrompt(false,0);
    this.tides?.retry();
    const g = this.g, r = this.map.byId[roomId];
    for (const f of g.foes) if (!f.dead) { f.dead = true; g.scene.remove(f.mesh); }
    g.foes.length = 0; g.projectiles.clear(); g.fx.clear(); this.pending = []; this.sealed = null; this.queues = {};
    for (const rm of this.map.rooms) { const st = this.rooms[rm.id]; if (st.active) Object.assign(st, { active: false, wave: -1, t: 0, cleared: false }); }
    this.boss = null; this.core = null; this.awakenFoe = null; this.done = false; g.hud.bossBar(null);
    for (const h of g.party.heroes) { h.hp = h.maxHp; h.alive = true; h.dot = null; }
    g.party.cast = null; g.party.dodge = null; g.party.dash = null; g.party.iframe = 1.5;
    const x = r.cx, z = r.type === 'start' ? r.cz + 1 : r.cz + Math.min(3, r.h / 3);
    g.party.place(x, z); g.camRig.snap(x, z); this.current = null;
  }

  dispose() {
    if(this.fourReady){
      this.g.flags.four.release(this.fourReady.root);
      this.fourReady=null;
    }
    this.g.reviewFx?.clear();
    if (this.awakenFoe) this.g.hud.holdPrompt(false,0);
    this.removeRims?.();
    this.tides?.dispose();
    this.scenery?.dispose();
    this.reviewAsh?.dispose();
    removeRoom(this);
    this.g.scene.remove(this.box.group); this.box.dispose();
    for (const p of this.pickups) { this.g.scene.remove(p.m); unmountPickupArt(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }
    this.pending = [];
  }

  /** 開發用：傳送到指定房間中央（會觸發進房遭遇）。 */
  teleport(id) {
    const r = this.map.byId[id]; if (!r || this.sealed) return false;
    this.g.party.place(r.cx, r.cz + Math.min(3, r.h / 3)); this.g.camRig.snap(r.cx, r.cz); this.current = null; return true;
  }

  /** 開發用：直接把隊伍送到首領房（並解開所有鑰匙）。 */
  jumpToBoss({ review = false } = {}) {
    const g = this.g;
    const preview = review && g.evaluating;
    const r = this.map.byId[this.map.goal];
    if (preview) {
      if (this.done || this.awakenFoe || this.bossDead) return;
      g.input.reset();
      // Do not respawn a damaged opponent or duplicate the lighthouse wave.
      if (this.sealed === r.id) return;
      (g.storySeen ??= new Set()).add(this.id + ':boss_intro');
      this.pending.length = 0;
      if (r.elite) this.reviewEliteRoom = r;
    }
    const keys = { '1-1': ['floodlight'], '1-2': ['valve1', 'valve2', 'card'], '2-1': ['bridge'], '2-2': ['tide1','tide2'], '3-1': ['switch'], '3-2': ['lift1','lift2'], '4-1': ['quake','miners'], '4-2': ['pipeA','pipeB'], '5-1': ['trace','mirror'], '5-2': ['ring1','shenting'], '6-1': ['lens', 'bell'] }[this.id];
    for (const k of keys) this.grant(k);
    this.tides?.retry();
    for (const f of g.foes) if (!f.dead) { f.dead = true; g.scene.remove(f.mesh); }
    g.foes.length = 0; this.sealed = null;
    for (const rm of this.map.rooms) if (this.rooms[rm.id].active) { this.rooms[rm.id].active = false; }
    const z = preview ? r.z0 + (r.elite ? 14 : 17) : r.z1 - 3;
    g.party.place(r.cx, z);
    this.current = null;
    if (preview) {
      this.current = r;
      this.enterRoom(r);
    }
    g.camRig.snap(r.cx, preview && this.boss ? z - (g.camRig.portrait ? 8 : 6) : z);
  }
}
