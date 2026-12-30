import {COMPANION_SECONDS} from './companion-motion.js?v=20261226assist1';
import {useNewMotion} from './motion-transition.js?v=20261230attack3';
const NEW_ACTOR_MOTION=useNewMotion(location.search);
import {useNewMaterials} from './new-view/material-mode.js';
import {renderSkillCallout,placeSkillCallouts} from './skill-callout.js?v=20261227cast1';
import {createRushRoute,makeRushBarrier,rushWaves,useThreeRush} from './rush-route.js?v=20261229view2';
import {makeRouteRibbon,routeRibbonPoints} from './route-ribbon.js?v=20261226duo';
import {hordeHp,musouDamageScale,musouWaveCount,musouWaveSupply,musouSquadPoint} from './musou-balance.js?v=20261229view2';
import {palmLabelFor} from './palm-art.js?v=20261226duo';
import {PUSH_PALM,palmTarget} from './push-palm.js?v=20261226duo';
import {makeCrowdVisualBudget,makeCrowdResolution,makeWaveLoad,waveSupply,needsChaseSight} from './crowd-visual-budget.js?v=20261226duo';
import {makeEnemySeparation} from './crowd-separation.js?v=20261229view2';
import {bossHealthRows} from './boss-health.js?v=20261226duo';
import {showSupportBubble} from './support-bubble.js?v=20261226duo';
import {enableCameraZoom} from './stage-art/camera-zoom.js?v=20261227rush1';
import {createFollowCamera,stickToWorld,enableLook} from './new-view/follow-camera.js?v=20261229fixview1';
import {createEdgeThreats,unseenThreats} from './new-view/edge-threats.js?v=20261226duo';
import {makeStoryMaze} from './stage-art/story-maze-engine.js?v=20261226duo';
import {paintCampusRadar} from './stage-art/campus-radar.js?v=20261226duo';
const useBraveQuake=new URLSearchParams(location.search).get('vfx')!=='legacy';
// The approved update is the default. Keep an explicit no-storage comparison switch.
const motionRoutePreview = new URLSearchParams(location.search).get('polish') !== '0';
const musouPreview = motionRoutePreview && new URLSearchParams(location.search).get('musou') !== 'off';
// The scene of the stage being entered; the next stage replaces it.
let stagePack=null;
async function prepareScene(id){
  const pack=id==='1-1'
    ? await (await import('./new-view/campus-stage.js?v=20261229view2')).prepareCampusView({renderer,quality:Q()})
    : await (await import('./new-view/eye-stage.js?v=20261230tree1')).prepareEyeStage(id,{renderer,quality:Q()});
  stagePack={id,pack};
}
import { applyCharacterArt, applyCharacterSpeech, characterSkillTitle } from './character-art.js?v=20261227rush1';
import { NONE as NO_BOON, POINTS as BOON_POINTS, cleanBoons, owed as boonOwed, deal as dealBoons, take as takeBoon, effects as boonEffects, separateRecords } from './boons.js?v=20261229pick3';
import { askBoon, boonName, warmBoonArt } from './boon-pick.js?v=20261229pick3';
import { AILMENTS, afflict, tickAilments, ailSpeed, ailHurt, shownAilment } from './ailments.js?v=20261229own1';
import {createBossNext} from './boss-next.js?v=20261229boss3';
import { createPuaProjectile, disposeProjectileMaterial } from './pua-projectile.js?v=20261227rush1';
import { angelText } from './angel-language.js?v=20261227rush1';
import { createNightmareBossSkills } from './nightmare-boss-skills.js?v=20261227rush1';
import { ROSTER, createRosterPicker, characterUnlocked, createUnlockNotice } from './playable-roster.js?v=20261227rush1';
import { createFieldItems, ITEMS, ITEM_STAGES } from './field-items.js?v=20261230pour1';
import { createItemGuide } from './item-guide.js?v=20261229food1';
import { prepareItems } from './item-models.js?v=20261230pour1';
import { BOND, createBond, chooseAssist, bestHeading } from './companion-assist.js?v=20261229pick1';
import { createPartnerAssist, PARTNERS, HERO_MOVES } from './partner-assist.js?v=20261226assist1';
import { createGuestCombat } from './guest-combat.js?v=20261227rush1';
import { prepareNightmareSpirit, nightmareSpiritIsReady, setNightmareSpiritHeight } from './nightmare-drone-art.js?v=20261226duo';
import { makeBurstAura } from './burst-aura.js?v=20261227rush1';
import { findDeadEnds } from './dead-ends.js?v=20261226duo';
import { placeSpeech } from './speech-layout.js?v=20261226duo';
import { speechSlotFree, heroRect, bubbleRect, overlaps } from './speech-spacing.js?v=20261230qa1';
import { createSecretToggle } from './secret-toggle.js?v=20261226duo';
import { createJourneyRestart } from './journey-restart.js?v=20261227rush1';
import { createCoach } from './coach.js?v=20261230qa1';
import { createProgressReset } from './progress-reset.js?v=20261227rush1';
import { preloadImages, prepareGameplay, gameplayIsReady, waitForArtwork, preloadLanguage, warmCharacterTitles } from './loading.js?v=20261227rush1';
// 勇氣超人 遊戲底層：關卡流程（14 關）、兩種型態、四條計量、拳頭與氣功、變身、守關者招式庫、三層死亡保險。
// 規格見 DESIGN.md；關卡與對白在 story.js，正式介面/過場素材由美術層接入。
import { RunRecords, formatTime, words } from './run-records.js?v=20261226duo';
import { disposeOwned } from './dispose-owned.js?v=20261226duo';
import * as THREE from '../vendor/three/three.module.min.js';
import { buildWorld, ARENA_RADIUS } from './world.js?v=20261226duo';
import { advancePlayerStride, turnPlayer, followPlayerInput } from './player-locomotion.js?v=20261226duo';
import { punchTiming } from './protagonist-punch.js?v=20261230attack3';
import { createVisual, loadModel } from './visuals.js?v=20261230attack3';
import { createActorShadows } from './actor-shadows.js?v=20261226duo';
import { GANQIAO_MODELS, ganqiaoStageModels, ganqiaoMove, ganqiaoAttackDuration } from './ganqiao-motion.js?v=20261226duo';
import { folaidiNeeded, folaidiMove, folaidiSpawn } from './folaidi-motion.js?v=20261226duo';
import { jiasenModels, jiasenMove, jiasenAttackTime, buildJiamangPan } from './jiasen-motion.js?v=20261226duo';
import {beamInk,kiOrb} from './attack-art.js?v=20261227rush1';
import {breathShot,advanceBreath,disposeBreath} from './energy-art.js?v=20261226duo';
import { lighten } from './glow/blend.js?v=20261227rush1';
import { ImpactFeel } from './glow/impact-feel.js?v=20261227rush1';
import { GuestArts, HOLD } from './glow/guest-arts.js?v=20261229nowing1';
import { CourageArts, glowOn, placeCourageBeam } from './glow/courage-arts.js?v=20261227rush1';
import { Fx } from './fx.js?v=20261227rush1';
import { revealMobHealth, remainingInWave } from './battle-readability.js?v=20261230qa1';
import {queueEnding,creditEnding,restoreEnding} from './ending-save.js?v=20261226duo';
import { setSystemArt, updateCombo, decorateSystemUI, burstMeter } from './system-art.js?v=20261228uiart3';
import { createCinematics } from './cinematics.js?v=20261230story3';
import { createOrientationGate, handheldViewport } from './orientation-gate.js?v=20261226duo';
import { createStoryOpening } from './story-opening.js?v=20261230story3';
import { createMenuMotion } from './menu-motion.js?v=20261226duo';
import { nextLockTarget, lockCandidates, isLockTarget, directionalLockTarget } from './targeting.js?v=20261226duo';
import { Input, lockViewport } from './input.js?v=20261226duo';
import { createTransformArt, TRANSFORM_SFX } from './transform-art.js?v=20261229tf2';
import { GameAudio } from './audio.js?v=20261226duo';
import {previewMusic} from './music-preview.js?v=20261229ost2';
import { STAGES, MAP_NAMES, FIRST_TRANSFORM, abilitiesFor } from './story.js?v=20261226duo';
import { t, tf, lang, nextLang, setLang, applyStatic } from './i18n.js?v=20261227rush1';
import { moveEnemyStride, finishEnemyStride, turnEnemyFacing } from './enemy-stride.js?v=20261226duo';
import { drawMinimapSprite, minimapArtReady } from './minimap-art.js?v=20261226duo';

// ---------- 數值表（調手感改這裡；基準值出自 DESIGN.md 4.8） ----------

const HERO = { maxHp: 1000, radius: 0.5, critRate: 0.2, critMult: 2 };
const FORM = {
  student: { speed: 7, atk: 12, dodgeInvuln: 0.5, dodgeCd: 0.8, hurtMult: 1 },
  brave: { speed: 8.6, atk: 34, dodgeInvuln: 0.34, dodgeCd: 1.0, hurtMult: 0.7 },
};

const GAUGE = {
  courageMax: 100,
  courageHitStudent: 1.5, courageHitBrave: 0.5, courageKill: 1,
  courageExtendCap: 50,       // 一次變身最多靠命中補回 50 → 最長約 30 秒
  courageDodge: 5, couragePerfect: 15, courageHurt: -5,
  courageFarDelay: 4, courageFarDrain: 3, courageFarDist: 11,
  courageDrain: 5,            // 變身中每秒消耗 → 基本 20 秒
  lowHp: 0.3,                 // 血量低於三成，勇氣獲得加倍
  qiMax: 100, qiHit: 1.6, qiPerfect: 10, qiKill: 0.8, qiCombo: 10,
  guiltBase: 100, guiltStep: 25, guiltCap: 200, guiltPerHpPct: 1.8,
  guiltHesitate: 0.6,         // 六成以上勇氣獲得減半
  burstTime: 12, burstHeal: 0.15, burstInvuln: 1.5, burstExtend: 6,
  clutchAt: 0.8, reviveHp: 0.3,
  transformMin: 1.0, transformMax: 3.0,
};

// dur 動作總長、hitAt 判定時間點、range/arc 範圍、mult 傷害倍率、lunge 前衝、kb 擊退、launch 打飛
const COMBO = {
  student: [
    { dur: punchTiming.student.attack1[0], hitAt: punchTiming.student.attack1[1], range: 2.0, arc: 1.8, mult: 1, lunge: 0.5, kb: 2, anim: 'attack1' },
    { dur: punchTiming.student.attack2[0], hitAt: punchTiming.student.attack2[1], range: 2.0, arc: 1.8, mult: 1.2, lunge: 0.5, kb: 3, anim: 'attack2' },
  ],
  brave: [
    { dur: punchTiming.brave.attack1[0], hitAt: punchTiming.brave.attack1[1], range: 3.2, arc: 2.6, mult: 1.0, lunge: 1.0, kb: 4, anim: 'attack1' },
    { dur: punchTiming.brave.attack2[0], hitAt: punchTiming.brave.attack2[1], range: 3.2, arc: 2.6, mult: 1.1, lunge: 1.0, kb: 4, anim: 'attack2' },
    { dur: 0.46, hitAt: 0.18, range: 3.8, arc: Math.PI * 2, mult: 2.0, lunge: 1.2, kb: 10, launch: 7, heavy: true, anim: 'attack3' },
  ],
};

COMBO.nightmare=COMBO.brave.map(c=>({...c,
  dur:punchTiming.nightmare[c.anim]?.[0] ?? c.dur, hitAt:punchTiming.nightmare[c.anim]?.[1] ?? c.hitAt,
  mult:c.mult*1.3,range:c.range+.6,kb:c.kb*1.2,lunge:c.lunge*1.15}));
const heroCombo=()=>COMBO[hero.character==='nightmare'?'nightmare':hero.form==='brave'?'brave':'student'];

// 無雙感：範圍大、一次掃一片、把怪打飛
const SKILLS = {
  skill1: { name: '勇氣衝拳', cd: 3, dur: 0.34, dash: 15, width: 5.5, mult: 3.2, kb: 14, launch: 7, endRadius: 6.5 },
  skill2: { name: '氣功彈', cd: 4.5, dur: 0.4, radius: 2.8, speed: 24, life: 1.25, mult: 3.4, blast: 9, blastMult: 3 },
  skill3: { name: '氣功震地', cd: 7, dur: 0.6, radius: 11, mult: 3.6, kb: 6, launch: 12, stun: 1.8, ripple: 17, rippleMult: 1.6 },
  ult: { name: '超勇氣波', dur: 2.3, length: 40, width: 10, tick: 0.1, mult: 1.6, turn: 2.2, endMult: 6, endRadius: 11, novaMult: 14 },
};

// body：跟其他小怪互相推開時的身寬（量自模型，龍類多留爪子和尾巴的空間）；沒寫就用 radius。
// bulk：佔同場上限幾隻的份量，大隻的少放一點才不會把主角整個擋住。
// hp 是原始值；兩波制的小怪改用 musou-balance.js 的 hordeHp（血少、數量多）。
const ENEMIES = {
  ganqiao: { name: '小幹譙', hp: 90, speed: 3.8, radius: 0.42, body: 0.66, reach: 1.5, windup: 0.5, recover: 0.8, dmg: 45, height: 1.0 },
  ganqiao_mid: { name: '悶幹譙', hp: 240, speed: 4.6, radius: 0.6, body: 1.05, bulk: 1.7, reach: 1.9, windup: 0.5, recover: 0.7, dmg: 80, height: 1.7, enrage: true },
  folaidi: { name: '佛賴弟', hp: 130, speed: 2.4, radius: 0.5, reach: 13, windup: 0.7, recover: 2.2, dmg: 90, height: 1.9, ranged: true, bar: true },
  jiasen: { name: '假森', hp: 300, speed: 2.8, radius: 0.6, reach: 1.9, windup: 0.75, recover: 1.1, dmg: 110, height: 1.4, armored: true, bar: true },
  kaban: { name: '加班鬼', hp: 150, speed: 3.4, radius: 0.5, body: 0.6, reach: 1.7, windup: 0.55, recover: 0.9, dmg: 65, height: 1.9 },
  jiamang: { name: '假忙森', hp: 280, speed: 2.4, radius: 0.6, reach: 12, windup: 0.8, recover: 2.6, dmg: 80, height: 1.4, ranged: true, pan: true, armored: true, bar: true },
};

// 守關者。moves 是會用的招式（定義在下方 MOVES），lines 是出招時喊的話
const BOSSES = {
  folaidiKing: { name: '佛賴弟王', vis: 'boss', hp: 4200, speed: 2.6, radius: 1.5, height: 4.6, moves: ['slam', 'charge', 'summon'], minion: 'ganqiao', lines: ['再五分鐘啦～', '明天的你會處理的～'] },
  qian: { name: '錢大姐', vis: 'qian_school', hp: 3600, speed: 3.6, radius: 0.7, height: 2.1, moves: ['fan', 'charge', 'summon'], minion: 'folaidi', minionN: 3, lines: ['過路費！', '這個場子我罩的！'] },
  qianBiz: { name: '錢經理', vis: 'qian', hp: 5200, speed: 3.8, radius: 0.7, height: 2.1, moves: ['fan', 'charge', 'summon'], minion: 'jiamang', minionN: 3, lines: ['先幫我墊一下嘛～', '這個業績，算你的喔～'] },
  jiamangKing: { name: '假忙森主管', vis: 'jiamang', hp: 5600, speed: 3.0, radius: 1.2, height: 3.4, moves: ['charge', 'summon', 'slam'], minion: 'jiamang', minionN: 4, lines: ['這不是我的業務範圍～', '鍋給你，接好。', '我有 cc 你啊。'] },
  lan: { name: '藍教頭', vis: 'lan_school', hp: 4600, speed: 3.0, radius: 0.9, height: 2.7, moves: ['whistle', 'spread', 'slam'], lines: ['立正！', '稍息！', '我沒說可以動！', '你要檢討你自己！'] },
  nightmare: { name: '惡夢超人', vis: 'nightmare', hp: 4800, speed: 4.2, radius: 0.6, height: 2.1, fear: true, moves: ['mDash', 'mKi', 'mQuake', 'guiltTalk'], lines: ['我這麼做都是為你好。', '好啊你打。打死我好了。', '我沒關係。你開心就好。', '全世界只有我是真的替你想。'] },
  midKing: { name: '特大隻的悶幹譙', vis: 'midKing', hp: 5200, speed: 3.6, radius: 1.5, height: 4.4, enrage: true, moves: ['charge', 'slam', 'summon'], minion: 'ganqiao_mid', minionN: 3, lines: ['……！', '……！！'] },
  hell: { name: '地獄超人', vis: 'hell', hp: 6400, speed: 4.6, radius: 0.7, height: 2.3, enrage: true, moves: ['mDash', 'mQuake', 'firePools', 'guiltTalk', 'mKi'], lines: ['都是你害我變這樣！', '你有考慮過我的感受嗎！', '你明明答應過我！', '廢物！'] },
  kabanKing: { name: '加班鬼王', vis: 'kabanKing', hp: 5200, speed: 2.8, radius: 1.5, height: 4.6, moves: ['slam', 'charge', 'summon'], minion: 'kaban', minionN: 5, lines: ['再五分鐘就好～', '把這個弄完～'] },
  xinji: { name: '新雞', vis: 'xinji', hp: 2600, speed: 5.0, radius: 0.5, height: 1.4, moves: ['copy', 'charge'], lines: ['前輩這招我學起來了～', '我只是做紀錄嘛～'] },
  baguashe: { name: '八卦蛇', vis: 'baguashe', hp: 2600, speed: 3.6, radius: 0.6, height: 1.5, moves: ['gossip', 'spread'], lines: ['私訊～私私～', '你聽說了嗎～', '這個不要說是我講的～'] },
  lanMgr: { name: '藍經理', vis: 'lanMgr', hp: 6200, speed: 3.0, radius: 0.9, height: 2.7, moves: ['meeting', 'spread', 'heal', 'whistle'], lines: ['我們先對齊一下！', '這個我們拉個會！', '太保守！', '太冒險！'] },
  ganqiaoFull: { name: '幹譙龍', vis: 'ganqiaoFull', hp: 7200, speed: 3.0, radius: 1.8, height: 4.8, moves: ['breath', 'slam', 'charge'], lines: ['抗壓性低！', '草莓族！', '不做有的是人做！'] },
  guan: { name: '冠老闆', vis: 'guan', hp: 7000, speed: 3.2, radius: 1.1, height: 3.4, moves: ['dive', 'pies', 'spread'], lines: ['責任制！', '這是你的成長機會！', '共體時艱！', '公司不會虧待你的！'] },
  incubus: { name: '夢魘超人', vis: 'incubus', hp: 8000, speed: 4.0, radius: 0.6, height: 2.2, fear: true, incubus: true, moves: ['mDash', 'mKi', 'mQuake', 'guiltTalk', 'firePools'], lines: ['何必呢。', '你這樣讓我很難做。', '我是對你有期待，才跟你講這些。', '你離開我，還有誰要你？'] },
};
for (const b of Object.values(BOSSES)) Object.assign(b, { boss: true, reach: 4.2, windup: 0.95, recover: 1.0, dmg: 200, ...b });
for(const id of ['nightmare','hell','incubus']){const b=BOSSES[id];b.hp*=1.15;b.speed*=1.12;b.recover=.75;b.skillRate=.75;b.moves=['nPunch','nDash','nDrones','nShout','nKing',...(id==='hell'?['firePools']:[]),'guiltTalk'];}
const BOSS_GROUPS = { duo: ['xinji', 'baguashe'] }; // 一關有兩隻守關者時
// 難度：怪的數量、同場上限、嘲諷頻率、俊熊出現的次數都跟著變。
// crowd／cap 是乘在 CROWD 上的倍率；bossHp／bossHurt 只作用在守關者；comboRescues 是每關靠連擊補救援的次數。
// 地獄難度的怪會直接生在整張地圖上，幾乎鋪滿。
const DIFFS = [
  { id: 'easy', name: '輕鬆', crowd: 0.6, cap: 0.6, tauntGap: 1.4, bubbles: 2, hurt: 0.75, bearMax: 3, bearGap: [9, 14], spread: false, rescues: 2, rescueCap: 5, comboRescues: 3, bossHp: 1, bossHurt: 1, pressure: false, pulse: [12, 16] },
  { id: 'normal', name: '普通', crowd: 1, cap: 1, tauntGap: 1, bubbles: 3, hurt: 1, bearMax: 5, bearGap: [6, 10], spread: true, rescues: 2, rescueCap: 4, comboRescues: 2, bossHp: 1, bossHurt: 1, pressure: true, pulse: [9, 12] },
  { id: 'hell', name: '地獄', crowd: 1.7, cap: 1.7, tauntGap: 0.5, bubbles: 6, hurt: 1, bearMax: 9, bearGap: [3, 6], spread: true, rescues: 1, rescueCap: 3, comboRescues: 2, bossHp: 1.5, bossHurt: 1.3, pressure: true, pulse: [6, 8] },
];
const DIFF_KEY = 'braveguy.diff';
let diff = 1;
try { const d = localStorage.getItem(DIFF_KEY); if (d !== null && DIFFS[+d]) diff = +d; } catch { /* 讀不到就用普通 */ }
const D = () => DIFFS[diff];
function setDiff(i) { if(i!==diff)runs.invalidate('difficulty');diff = i; game.rescues = Math.min(game.rescues || 0, D().rescueCap); try { localStorage.setItem(DIFF_KEY, String(i)); } catch { /* 存不了也沒關係 */ } }

const PRESSURE_DAMAGE = 0.75; // 魔王戰拖過 45 秒後，對魔王的傷害倍率

// 負面狀態：每個守關者有自己的招牌狀態，每隔一陣子在主角腳下畫圈，圈爆開時還站在裡面就中。
// 變身中持續時間減半。效果寫在 updateDebuffs 與各處的 hasDebuff() 判斷。
const DEBUFFS = {
  sleepy: { name: '想睡', tip: '走不快', color: 0x8fb4ff, dur: 5 },
  extort: { name: '被勒索', tip: '勇氣一直掉', color: 0xf4c542, dur: 5 },
  mute: { name: '禁言', tip: '招式放不出來', color: 0x9aa3b5, dur: 4 },
  guilty: { name: '內疚', tip: '罪惡感一直漲', color: 0x8a4fd6, dur: 5 },
  weak: { name: '憋氣', tip: '拳頭變軟', color: 0x7c7f86, dur: 6 },
  burn: { name: '灼燒', tip: '持續扣血', color: 0xff6a1a, dur: 5 },
  tired: { name: '爆肝', tip: '不能閃避', color: 0x5c6b84, dur: 5 },
  confuse: { name: '謠言', tip: '左右顛倒', color: 0x5fe07a, dur: 4 },
  blind: { name: '畫大餅', tip: '看不到小地圖', color: 0xf2b21c, dur: 6 },
};
const BOSS_DEBUFF = { folaidiKing: ['sleepy'], qian: ['extort'], qianBiz: ['extort', 'tired'], jiamangKing: ['tired', 'confuse'], lan: ['mute'], nightmare: ['guilty'], midKing: ['weak'], hell: ['burn', 'guilty'],
  kabanKing: ['tired', 'sleepy'], xinji: ['mute'], baguashe: ['confuse'], lanMgr: ['weak', 'mute'], ganqiaoFull: ['burn', 'mute'], guan: ['blind', 'extort'], incubus: ['confuse', 'guilty', 'weak'] };

const MAX_ATTACKERS = 6;      // 同時出手的小怪上限，避免被圍毆到無法反應
// Evaluation mode (?dev=all): every stage, ability and playable character open, a
// separate save so real progress is untouched, and window.__dev for QA scripts.
const DEV_PARAM = new URLSearchParams(location.search).has('dev');
const DEV_ALL = new URLSearchParams(location.search).get('dev') === 'all';
const threeRush = useThreeRush(location.search);
const SAVE_KEY = DEV_ALL ? 'braveguy.save.dev' : 'braveguy.save.v1';

// 小天使的吐槽（節錄自 SCRIPT.md 附錄 A）
const ANGEL = {
  start: '左邊那根是搖桿。不是裝飾。',
  ready: '勇氣滿了。按變身，還是你要再想三年？',
  transform: '衣服換好了？上工。',
  // 變身結束時隨機挑一句，越嗆越好
  revert: ['魔法時間結束，灰姑娘。', '沒電了嗎，三十秒英雄。', '就這樣？我阿嬤變身都比你久。', '時間到。普通人模式，啟動。', '帥三十秒，遜一輩子。',
    '圍巾還我。你不配戴那麼久。', '喔，變回那個只會說「沒關係」的了。', '電池這麼小顆也敢叫超人。', '剛剛那個很帥的人去哪了？喔，是你。', '喘成這樣。你是變身還是跑馬拉松。'],
  burst: '喔，終於會生氣了。',
  clutch: '……這樣都沒倒。還行。',
  // 救援時隨機挑一句。救歸救，嘴不能輸
  revive: ['起來。我可沒說你可以躺。', '又倒？地板很好睡是不是。', '我是天使，不是你的復活點。', '救你比救一隻倉鼠還累。', '你欠我一條命。利息很高。',
    '丟臉死了。起來，當我沒看到。', '這次算我的。下次也算我的。煩死了。', '躺著也能輸，你也算是一種人才。', '喂，有人在看。至少倒得帥一點。'],
  reviveLast: '沒了。再倒我就真的下班。',
  noRescue: '額度用完了。你自己保重。',
  far: '你要退到哪？退到出生前嗎？',
  perfect: '喔。',
  guilt: '你又在怪自己了。被打的是你耶。',
  wave: '下一批。別擺姿勢。',
  noSkill: '那招要先變身。你現在只有小拳。',
  hurt3: '你是用臉在防禦嗎？',
  ult: '……還行。',
  locked: '那招你還沒學會（或者還沒想起來）。',
  scared: '哈。',
  caught: '喔，這次有長眼睛。',
  suanle: '你以前至少還會喊「夠了」。現在連爆都爆不起來。',
  walk: '不要回頭看我。往前走。',
  shield: '他只會擋。衝拳、氣功彈、震地，各破他一次。',
};

// ---------- 基礎建置 ----------

const $ = (id) => document.getElementById(id);

// 瀏覽器快取到舊版頁面、卻載到新版程式時，頁面上會少元素而整個卡住。偵測到就強制重新抓一次頁面。
if (!$('dialog') || !$('ov-stages') || !$('loadbar') || !$('btn-lock') || !$('pause-menu') || !document.querySelector('[data-lang-toggle]') || !$('minimap') || !$('ov-diff') || !$('menu-art')) {
  if (!location.search.includes('r=')) location.replace(`${location.pathname}?r=${Date.now()}`);
  throw new Error('頁面版本過舊，正在重新載入');
}

// ---------- 畫質分級（效能） ----------
// 手機預設中等；執行中若持續掉幀會自動往下調，並記住下次直接用較低的等級。
const QUALITY_KEY = 'braveguy.quality';
const QUALITY = [
  { name: '低', ratio: 1, shadows: false, shadowSize: 512 },
  { name: '中', ratio: 1.5, shadows: true, shadowSize: 1024 },
  { name: '高', ratio: 2, shadows: true, shadowSize: 2048 },
];
// 怪量與畫質無關，不同裝置的計時成績才能比較。
// count：每波總數的倍率；cap／paintedCap：同時在場的小怪上限（超過的排隊，有怪倒下就補上）
const CROWD = { count: 9, cap: 64, paintedCap: 36 };
const coarse = matchMedia('(pointer: coarse)').matches;
// On-screen stick and touch hints follow the device in use; hybrid laptops switch when touched.
let touchUi = false;
function setTouchUi(on) { if (on === touchUi) return; touchUi = on; document.body.classList.toggle('touch-ui', on); }
setTouchUi(coarse);
addEventListener('pointerdown', e => setTouchUi(e.pointerType === 'mouse' ? coarse : true), true);
const forced = new URLSearchParams(location.search).get('q');
const defaultQuality = coarse ? 1 : 2;
const QUALITY_PICK_KEY = 'braveguy.quality.pick'; // 玩家在暫停選單選的畫質；沒有這個值就是自動
let quality = forced !== null ? +forced : defaultQuality;
let qualityPicked = false;
try {
  const pick = localStorage.getItem(QUALITY_PICK_KEY), q = localStorage.getItem(QUALITY_KEY);
  if (forced === null && pick !== null && QUALITY[+pick]) { quality = +pick; qualityPicked = true; }
  else if (forced === null && q !== null) quality = Math.min(quality, +q);
} catch { /* 無法讀取就用預設 */ }
quality = Math.max(0, Math.min(2, quality | 0));
const Q = () => QUALITY[quality];

const progress = (value, text) => { if (window.__progress) window.__progress(value, t(text)); };
progress(62, '啟動 3D 繪圖');

const canvas = $('scene');
let glReason = '';
canvas.addEventListener('webglcontextcreationerror', (e) => { glReason = e.statusMessage || glReason; });

// 3D 繪圖（WebGL）啟動不了時，告訴玩家原因與解法，而不是丟一句看不懂的英文
function explainNoWebGL() {
  const probe = (type) => { try { return !!document.createElement('canvas').getContext(type); } catch { return false; } };
  const has2 = probe('webgl2'), has1 = probe('webgl');
  const say3 = (...s) => words(lang, ...s); // tr() is not initialised yet when this runs
  const why = has2 ? say3('這個分頁暫時拿不到 3D 繪圖資源（可能同時開了太多 3D 網頁，或顯示卡驅動剛出狀況）。', 'This tab cannot get 3D graphics right now (too many 3D pages open, or the graphics driver just had a problem).', 'このタブで 3D 描画を使えません（3D ページの開きすぎ、またはグラフィックドライバーの不調が考えられます）。')
    : has1 ? say3('這個瀏覽器只支援舊版的 3D 繪圖（WebGL 1），這款遊戲需要 WebGL 2。請更新瀏覽器或系統。', 'This browser only supports WebGL 1. The game needs WebGL 2, so please update your browser or system.', 'このブラウザは WebGL 1 のみ対応です。WebGL 2 が必要なため、ブラウザか OS を更新してください。')
      : say3('這個瀏覽器沒有開啟 3D 繪圖（WebGL），所以遊戲畫面出不來。這不是網路問題。', 'This browser has 3D graphics (WebGL) turned off, so the game cannot be shown. Your connection is fine.', 'このブラウザでは 3D 描画（WebGL）がオフのため、ゲームを表示できません。通信の問題ではありません。');
  const fix = has2 ? say3('請關掉其他分頁後重試，或把瀏覽器整個關掉再開。', 'Close other tabs and retry, or restart the browser.', '他のタブを閉じて再試行するか、ブラウザを再起動してください。')
    : say3('Chrome／Edge：設定 → 系統 → 開啟「使用硬體加速」，再重新啟動瀏覽器。\nSafari：更新 macOS／iOS。\n在 App 內建的瀏覽器裡打開的話，請改用 Chrome 或 Safari。', 'Chrome / Edge: Settings → System → turn on graphics acceleration, then restart the browser.\nSafari: update macOS or iOS.\nInside another app? Open the page in Chrome or Safari instead.', 'Chrome／Edge：設定 → システム → グラフィック アクセラレーションをオンにして再起動。\nSafari：macOS／iOS を更新。\nアプリ内ブラウザの場合は Chrome か Safari で開いてください。');
  window.__fail?.(`${say3('3D 繪圖啟動失敗', '3D graphics could not start', '3D 描画を開始できません')}\n${why}\n${fix}${glReason ? `\n(${glReason})` : ''}`);
}

// 依序用越來越保守的設定嘗試建立，全部失敗才放棄
function makeRenderer() {
  const tries = [
    { antialias: !coarse, powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default' },
    { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false, precision: 'mediump', stencil: false },
  ];
  for (const opts of tries) {
    try { return new THREE.WebGLRenderer({ canvas, ...opts }); } catch (err) { console.warn('[WebGL] 建立失敗，改用較保守的設定重試', opts, err); }
  }
  explainNoWebGL();
  throw new Error('WebGL unavailable');
}
// 手機螢幕像素密度高，關掉抗鋸齒差異不大但省很多
const renderer = makeRenderer();
progress(70, '建立場景');
renderer.setPixelRatio(Math.min(devicePixelRatio, Q().ratio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = coarse ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const burstAura = makeBurstAura(scene);
const actorShadows=createActorShadows(THREE,scene);
const crowdVisual=makeCrowdVisualBudget(THREE);
const crowdResolution=makeCrowdResolution();
const waveLoad=makeWaveLoad();
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
const CAM_OFFSET = new THREE.Vector3(0, 13, 12.5);
let follow = null, edgeThreats = null; // third-person camera of a rebuilt stage
const moveInput = () => { const mv = input.move(); return follow ? stickToWorld(mv, follow.heading) : mv; };
let { sun } = buildWorld(scene, 'corridor', Q());
const fx = new Fx(scene);
const glow = glowOn() ? fx.glow = new CourageArts(scene, () => reducedBattleMotion.matches) : null;
const feel = glow && new ImpactFeel(glow, () => reducedBattleMotion.matches);
const jolt = (level) => { if (feel) game.shake = Math.max(game.shake, feel.hit(level, forward(hero.yaw))); };
lockViewport();
const landscapeViewport = matchMedia('(orientation: landscape)');
const orientationGate = createOrientationGate({
  root: $('portrait-gate'), title: $('portrait-gate-title'), copy: $('portrait-gate-copy'),
  input: window, getLang: () => lang,
  getState: () => ({
    handheld: handheldViewport(window, navigator), landscape: landscapeViewport.matches,
    phase: game.phase, opening: opening.active,
    cinematic: cinematics.active, menu: !$('overlay').hidden || rosterPicker.open || unlockNotice.open,
  }),
  onBlock: () => { walkVelocity.set(0,0,0); input.resetMovement(); input.takeActions(); input.keys.clear(); input.held.clear(); audio.stopLoops(); },
});
const battleKeysActive = () => game.phase === 'playing' && !game.paused && !cinematics.active;
function focusBattle() {
  if (battleKeysActive() && !document.hidden && !orientationGate.blocked) canvas.focus({preventScroll: true});
}
const input = new Input(battleKeysActive);
let audio = new GameAudio(null);
const cinematics = createCinematics(renderer, () => audio, () => orientationGate.blocked, renderLocation);
const menuMotion = createMenuMotion();
const replayOnLoad = new URLSearchParams(location.search).get('opening') === 'story';
const opening = createStoryOpening(() => audio, () => orientationGate.blocked, refreshLang);
progress(76, '讀取設定');

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,Q().ratio)*crowdResolution.scale);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 58 : 42; // 直式畫面拉寬視野
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- 狀態 ----------

const game = { phase: 'loading', time: 0, kills: 0, wave: -1, waveTimer: 0, hitstop: 0, shake: 0, paused: false, combo: 0, comboT: 0, fails: 0, easy: false,
  stage: 0, rules: {}, abilities: new Set(), bossSpawned: false, midDone: false, suanle: 0, ambushT: 8, caught: 0, queue: [], queueT: 0, bossFodderT: 0 };
// unlocked：重玩前通過的關卡。重玩時 cleared 從零開始，選關仍看得到這些關
let save = { cleared: [], unlocked: [], tips: null, seenTransform: false, seenOpening: false, rounds: 0, freshRun: false };
if (DEV_ALL) Object.assign(save, { seenOpening: true, seenTransform: true, secretCharacters: ['angel', 'nightmare'] });
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* 存檔壞掉就從頭 */ }
// 正式逐關解鎖；?unlock=all 僅供選關預覽，不贈送招式。
const DEV_UNLOCK = false;
const unlockParam = new URLSearchParams(location.search).get('unlock');
const unlockAll = DEV_ALL || unlockParam === 'all' || (DEV_UNLOCK && unlockParam !== 'off');
save.cleared=Array.isArray(save.cleared)?save.cleared.filter(id=>STAGES.some(s=>s.id===id)):[];
save.unlocked=Array.isArray(save.unlocked)?save.unlocked.filter(id=>STAGES.some(s=>s.id===id)):[];
// Saves from before the lessons existed: anyone past the first stage already knows the basics.
save.tips=Array.isArray(save.tips)?save.tips:save.cleared.length>1||save.rounds>0?['hit','dodge','courage','transform','brave']:[];
restoreEnding(save,STAGES.at(-1).id);
save.secretCharacters=Array.isArray(save.secretCharacters)?[...new Set(save.secretCharacters.filter(id=>['angel','nightmare'].includes(id)))]:[];
const runs = new RunRecords({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
// ---------- 每區打完三選一強化（正式版；?pick=off 關掉比對；評測模式要加 ?pick=on，才不會打斷其他檢查頁）----------
const pickParam = new URLSearchParams(location.search).get('pick');
const BOONS_ON = DEV_ALL ? pickParam === 'on' : pickParam !== 'off';
let boon = NO_BOON; // 這一關生效的強化；只有接著往下玩的旅程才有，重打已通過的關卡沒有
if (BOONS_ON) { save.boons = cleanBoons(save.boons); separateRecords(runs, () => boon !== NO_BOON); }
const tr=(zh,en,ja)=>words(lang,zh,en,ja);
const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* 無法存檔時本次仍可玩 */ } };
const walkVelocity = new THREE.Vector3();
const hero = { pos: new THREE.Vector3(), yaw: 0, vis: {}, visual: null, cds: {} };
const angel = { visual: null, pos: new THREE.Vector3(), sayT: 0, lastKey: '', quiet: 0 };
let enemies = [];
let shots = [];       // 飛行物（敵方彈、我方氣功彈）
let beam = null;      // 超勇氣波的光束網格
const beamForward = new THREE.Vector3();
let hazards = [];     // 地面上的危險區與陷阱（火、會議、大餅）
let ambush = null;    // 俊熊的埋伏
let deadEnds = null;  // 死路口袋：走到盡頭俊熊才跳出來
let dialog = null;    // 進行中的對話
const tmp = new THREE.Vector3();
const camTarget = new THREE.Vector3();
let stageFocusHeight = 0.9;
const reducedBattleMotion = matchMedia('(prefers-reduced-motion: reduce)');

const rand = (a, b) => a + Math.random() * (b - a);
const forward = (yaw, out = new THREE.Vector3()) => out.set(Math.sin(yaw), 0, Math.cos(yaw));
const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const alive = (e) => e.state !== 'dead' && e.state !== 'spawn';
const stats = () => {const base=FORM[hero.form === 'brave' ? 'brave' : 'student'];return hero.guestBurstT>0?{...base,atk:base.atk*1.5,speed:base.speed*1.15,hurtMult:base.hurtMult*.8}:base;}; // 上班族沿用大學生的數值
const stage = () => STAGES[game.stage];
let hallArt = null, rushRoute = null, rushBarrier = null;
function rushTitle(k) {
  const n=(k+1)+'/'+game.waves.length;
  return tr('第 '+n+' 波','Wave '+n,'第'+n+'波');
}
function remainingLabel(n) {
  return tr('剩 '+n+' 隻', n+' left', '残り'+n+'体');
}
function rushObjective(remaining){
  const done=rushRoute.progress.cleared;
  if(done===rushRoute.progress.total)return tr('前往挑戰守關者','Face the boss','ボスのもとへ');
  const label=rushTitle(done);
  if(game.wave<done)return tr('前往第 '+(done+1)+' 波','Head to wave '+(done+1),'第'+(done+1)+'波へ');
  return label+' · '+remainingLabel(remaining ?? remainingInWave(game.queue,enemies));
}
let routeGuide = null, routeRibbon = null;
const routeHeading = new THREE.Vector3(), routeEnd = new THREE.Vector3();
function routeTarget(kind) {
  if (rushRoute) return rushRoute.objective(kind==='boss'?rushRoute.progress.total:game.wave+1);
  if (kind === 'boss') return maze?.boss;
  return hallArt?.objective?.(game.wave+1);
}
function routeGuideVisible() {
  return !!routeGuide && game.phase==='playing' && !game.paused && !game.walkTest &&
    !game.victoryShown && hero.state!=='dead' && !game.queue.length && enemies.every(e=>e.state==='dead');
}
function updateRouteGuide(blocked = false) {
  const el = $('route-guide');
  const visible = !blocked && routeGuideVisible();
  if (el.hidden === visible) el.hidden = !visible;
  if(visible && routeGuide.points?.length && !routeRibbon)routeRibbon=makeRouteRibbon(THREE,scene);
  routeRibbon?.update(visible?routeGuide:null,game.time,reducedBattleMotion.matches);
  if (!visible) return;
  const { direction, kind } = routeGuide;
  // "Up the screen" is away from the camera, whichever way it faces.
  const h = follow ? follow.heading : Math.PI, away = direction && direction.x*Math.sin(h)+direction.z*Math.cos(h);
  const north = direction && away > .5 && Math.abs(direction.z*Math.sin(h)-direction.x*Math.cos(h)) <= away*.7;
  const label = rushRoute && kind!=='boss' ? rushObjective() : kind==='boss' ? tr('往前挑戰守關者','Onward to the boss','ボスのもとへ') :
    north ? tr('往畫面上方前進','Head up the screen','画面上へ進もう') :
    tr('前往下一區','Head to the next area','次のエリアへ');
  textIfChanged('route-guide-label',label);
  const arrow = el.firstElementChild;
  arrow.hidden = !direction;
  if (!direction) {
    textIfChanged('route-guide-label',tr('往小地圖金圈前進','Follow the gold radar marker','レーダーの金の輪へ'));
    return;
  }
  const from = screenPos(hero.pos);
  const to = screenPos(routeEnd.copy(hero.pos).addScaledVector(direction,2.5));
  const deg = Math.round(Math.atan2(to.x-from.x,from.y-to.y)*180/Math.PI);
  if (arrow.style.rotate !== deg+'deg') arrow.style.rotate = deg+'deg';
}
// Keep route directions readable when the companion speaks. The floor arrows
// remain active even if a short screen has no space for a second text panel.
function placeRouteLabel() {
  const el = $('route-guide');
  if (el.hidden) return;
  const bubble = $('angel-bubble'), coach = $('coach');
  let shift = '', visibility = '';
  if (!bubble.hidden || !coach.hidden) {
    const w = el.offsetWidth, h = el.offsetHeight;
    // Offsets give the original center anchor, independent of the previous shift.
    const x = el.offsetLeft - w/2, y = el.offsetTop;
    const home = {left:x, top:y, right:x+w, bottom:y+h};
    const messages = [bubble, coach].filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
    if (messages.some(r=>overlaps(home,r))) {
      const q = document.querySelector('.quest').getBoundingClientRect();
      // A persistent lesson can sit below the quest. Leave the lower half for
      // the hero and controls, even with a long translation or expanded quest.
      const top = Math.max(q.bottom, coach.hidden ? 0 : coach.getBoundingClientRect().bottom) + 3;
      const slot = {left:q.left, top, right:q.left+w, bottom:top+h};
      const obstacles = [...messages, $('minimap').getBoundingClientRect(), $('btn-view').getBoundingClientRect()];
      if (slot.bottom <= innerHeight / 2 && !obstacles.some(r=>overlaps(slot,r))) shift = `${q.left-x}px ${top-y}px`;
      else visibility = 'hidden';
    }
  }
  if (el.style.translate !== shift) el.style.translate = shift;
  if (el.style.visibility !== visibility) el.style.visibility = visibility;
}
let maze = null; // 這一關的迷宮（教學關與黑影單挑沒有）
const navTmp = new THREE.Vector3();
const heroFloorAnchor = new THREE.Vector3();
function clampArena(p, margin = 0, from) {
  const body = Math.max(0.3, margin);
  // Limit the intended displacement before the terrain sweep, so a dash
  // into a locked fork cannot be pushed sideways into a wall.
  if (rushRoute && !game.walkTest) rushRoute.progress.clamp(p,body);
  if (from && maze?.constrainMove) maze.constrainMove(p, from, body);
  else if (maze) maze.collide(p, body);
  if (!game.walkTest) {
    if (rushRoute) rushRoute.progress.recover(p,body,from);
    else hallArt?.progress?.clamp(p,body);
  }
  const r = Math.hypot(p.x, p.z), max = (maze?.arenaRadius ?? ARENA_RADIUS) - margin;
  if (r > max) { p.x *= max / r; p.z *= max / r; }
}
// 分段推進主角：高速位移（衝刺、閃避、擊退）一次跨太多格會「穿牆」——
// maze.collide 是靜態推出，單幀位移若大於牆厚就整個跳過去。切成每段 ≤0.35（小於牆半厚 0.4）
// 逐段推進並碰撞，確保每段都被牆擋下。
function moveHeroBy(dx, dz) {
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.35));
  const sx = dx / steps, sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    heroFloorAnchor.copy(hero.pos);
    hero.pos.x += sx; hero.pos.z += sz;
    clampArena(hero.pos, HERO.radius, heroFloorAnchor);
  }
}
// 開發期間（關卡全開）每一關都能用全部招式；正式流程才照劇情逐關取得
const ALL_ABILITIES=['transform','skill1','skill2','skill3','ult','hp','qi'];
// 天下無敵（godMode）即使從序章重玩也維持全招式開掛
// Replaying the journey while a later stage is picked from the list: that pick is a free visit.
const jumpedAhead=index=>save.unlocked.length>0&&!save.cleared.includes(STAGES.at(-1).id)&&index>firstOpenStage();
const finishedOnce=()=>(save.rounds||0)>0||[...save.cleared,...save.unlocked].includes(STAGES.at(-1).id);
const stageAbilities=index=>(DEV_ALL||godMode()||save.cleared.includes(STAGES.at(-1).id)||(jumpedAhead(index)&&save.unlocked.includes(STAGES.at(-1).id)))?new Set(ALL_ABILITIES):abilitiesFor(index,jumpedAhead(index)?save.unlocked:save.cleared);
// 輪迴（New Game+）：每破關一輪強度升一階，最多 +3 階；超過三次＝天下無敵（開掛模式）
const roundTier = () => Math.min(save.rounds || 0, 3);          // 0,1,2,3
const roundCrowd = () => 1 + roundTier() * 0.5;                 // 怪量倍率 1 / 1.5 / 2 / 2.5
const roundRush = () => 1 + roundTier() * 0.3;                  // 守關者出招頻率倍率
const godMode = () => (save.rounds || 0) > 3;                   // 超過三次：天下無敵、勇氣超人開掛
const rosterPicker = createRosterPicker();
const unlockNotice = createUnlockNotice();
async function announceUnlocks(){
 if(unlockNotice.open)return;
 for(const id of [...(save.pendingCharacters||[])]){
   if(characterUnlocked(id,save.rounds,save.secretCharacters)){await unlockNotice.show(id);}
   save.pendingCharacters=(save.pendingCharacters||[]).filter(x=>x!==id);writeSave();
 }
}
const guest = () => hero.character === 'angel' || hero.character === 'nightmare';
const supportName = () => hero.character === 'angel' ? '主角' : hero.character === 'nightmare' ? '勇氣超人' : '小天使';
function renderSupportLine(line) {
  const theme=hero.character==='angel'?'student':hero.character==='nightmare'?'brave':'angel';
  angel.sayRaw = line;
  showSupportBubble($('angel-bubble'),t(supportName()),t(line),theme);
  clearTauntsUnder(angelBox());
}
// Remove enemy taunts the moment a support line covers them, not a frame later.
function clearTauntsUnder(box) {
  if (!box) return;
  for (const e of enemies) {
    if (!e.sayEl) continue;
    const r = e.sayEl.getBoundingClientRect();
    if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) { e.sayEl.remove(); e.sayEl = null; }
  }
}
const guestCombat = createGuestCombat({scene,hero,enemies:()=>enemies,fx,audio:{sfx:name=>audio.sfx(name)},arena:ARENA_RADIUS,
  hit:(e,m,o)=>{const result=damageEnemy(e,m,o);asSource(guest()?null:'assist',()=>tally([result],false,true));return result;},
  line:lineStrike,move:moveHeroBy,constrain:clampArena,
  arts:glow&&new GuestArts(glow,level=>{jolt(level);if(HOLD[level])game.hitstop=Math.max(game.hitstop,HOLD[level]);})});
// ---------- 隨機道具與夥伴助陣（正式版，1-0 與 4-1 不出現；?items=old 關掉比對）----------
let hitSource = null; // 'item'：道具打中；'assist'：夥伴打中。用來決定默契怎麼加
function asSource(source, run) { const was = hitSource; hitSource = source; try { return run(); } finally { hitSource = was; } }
const ITEMS_ON = new URLSearchParams(location.search).get('items') !== 'old';
const ITEM_UI = new URLSearchParams(location.search).get('itemui') !== 'old';
const ITEM_PRINTS = new URLSearchParams(location.search).get('itemprint') !== 'old'; // AR-120 正式美術；?itemprint=old 看回舊圖
const STAGE_PRINTS = new URLSearchParams(location.search).get('stageprint') !== 'old'; // AR-121 三組場景道具；?stageprint=old 看舊外觀
const ITEM_SOUND = { pickup_drop: 'combo_10', pickup: 'ui_confirm', item_throw: 'swing', bomb_tick: 'guilt_tick', ball_bounce: 'guard' };
const bond = createBond();
let itemIcons = null; // 模型與按鍵圖準備好之後才開始掉道具
const fieldItems = ITEMS_ON ? createFieldItems({ scene, hero, fx, sfx: name => audio.sfx(ITEM_SOUND[name] || name),
  targets: () => enemies.filter(e => alive(e) && !e.fly), constrain: clampArena, aim: aimYaw,
  open: (a, b) => !maze || maze.lineClear(a, b, .2),
  strike: (list, mult, o) => asSource('item', () => tally(list.map(e => damageEnemy(e, mult * plainForm(), { ...o, src: 'item', power: 'skill' })), o.heavy, o.quiet)),
  ready: () => Boolean(itemIcons), notice: (name, extra) => extra ? popup(hero.pos, 3, tr(`收好：${t(name)}`, `Pocketed: ${t(name)}`, `しまった：${t(name)}`), 'good') : itemGuide ? itemGuide.picked() : popup(hero.pos, 3, tf('撿到：{0}', t(name)), 'good'),
  full: () => itemGuide?.full(), tag: ITEM_UI ? kind => itemGuide.tag(kind) : null,
  whole: () => itemGuide ? itemGuide.whole() : popup(hero.pos, 2.6, tr('血還是滿的', 'Health is full', '体力は満タン'), 'guard'),
  mend(share) { const was = hero.hp; hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * share)); popup(hero.pos, 3.6, `+${Math.round(hero.hp - was)} HP`, 'good heal'); fx.ring(hero.pos, .4, 3, 0x9dff7a, .5); audio.sfx('ui_confirm'); } }) : null;
// 道具說明卡、用途字、落點範圍：正式外觀；?itemui=old 看回舊版
const itemGuide = ITEM_UI && fieldItems ? createItemGuide({ art: new URLSearchParams(location.search).get('itemart') !== 'old', scene, hero, items: fieldItems, specs: ITEMS, tr, name: () => t(fieldItems.name || ''), icons: () => itemIcons,
  known: id => save.tips.includes(id), learn: id => { if (!save.tips.includes(id)) { save.tips.push(id); writeSave(); } },
  touch: () => touchUi, still: () => reducedBattleMotion.matches, say: text => popup(hero.pos, 2.8, text, 'good item-word') }) : null;
const plainForm = () => hero.form === 'brave' ? 1 : 1.9; // 平常型態的拳頭很弱，道具與助陣不能跟著變弱
const itemsActive = () => Boolean(fieldItems?.active);
const bondActive = () => ITEMS_ON && Boolean(ITEM_STAGES[stage().id]);
const assistFoes = () => enemies.filter(e => alive(e) && !e.fly && !e.untouchable && !e.castInvuln);
// 操作小天使或惡夢超人時，換主角、勇氣超人來幫忙；招式與特效都用他自己原本的
const partnerAssist = createPartnerAssist({ scene, hero, pos: angel.pos, skills: SKILLS, glow, fx, jolt, sfx: name => audio.sfx(name), constrain: clampArena,
  reduce: () => reducedBattleMotion.matches, dispose: disposeOwned, makeBeam: (w, l) => glow ? glow.beam(w, l) : beamInk(w, l),
  aim: from => bestHeading(from, assistFoes().map(e => e.pos)),
  line: (a, b, w, m, o, skip) => asSource('assist', () => lineStrike(a, b, w, m, o, skip)), area: (p, r, m, o) => asSource('assist', () => areaStrike(p, r, m, o)),
  shoot: (from, f, power) => fireKi(from, f, power, true),
  animate(state,duration) { angel.visual?.play(state,duration); },
  place(name) { const v = angel.vis?.[name]; if (!v || v === angel.visual) return; angel.visual = v; for (const x of Object.values(angel.vis)) x.root.visible = x === v; v.play('idle'); } });
function startItems(id) {
  if (!fieldItems) return;
  bond.reset(); fieldItems.start(id, guest() ? hero.character : 'brave'); itemIcons = null; delete $('btn-item').dataset.item;
  const theme = fieldItems.theme; if (theme) prepareItems(renderer, theme, ITEM_PRINTS ? () => lang : null, STAGE_PRINTS).then(icons => { if (fieldItems.theme === theme) itemIcons = icons; }).catch(err => console.warn('items', err));
  boolIfChanged($('bond'), 'hidden', !bondActive()); $('hud').classList.toggle('with-bond', bondActive());
}
function useItem() {
  if (!itemsActive() || hero.state === 'dead' || hero.state === 'transforming' || game.phase !== 'playing') return;
  if (!fieldItems.held) { if (itemGuide) itemGuide.empty(); else popup(hero.pos, 2.6, t('（沒有道具）'), 'guard'); return; }
  const kind = fieldItems.use(); if (kind) itemGuide?.used(kind);
}
// 默契滿了，夥伴看情況出一招；威力是親自操作時的一半
function updateItems(dt) {
  if (partnerAssist.busy) { if (hero.state === 'dead') partnerAssist.clear(); else partnerAssist.update(dt); }
  if (!bondActive()) return;
  if (itemsActive()) fieldItems.update(dt, game.bossSpawned && enemies.some(e => e.def.boss && alive(e)));
  bond.tick(dt);
  if (!bond.ready || hero.state === 'dead' || game.phase !== 'playing') return;
  const foes = assistFoes(), at = r => foes.filter(e => dist2d(e.pos, hero.pos) <= r + e.def.radius);
  const seen = at(BOND.reach), move = chooseAssist({ near: at(BOND.crowdReach).length, seen: seen.length, hp: hero.hp / hero.maxHp, combo: game.combo, ultUsed: bond.ultUsed });
  if (!move) return;
  bond.spend(move);
  if (hero.sayEl) { hero.sayEl.remove(); hero.sayEl = null; } hero.sayNext = null; taunt.backT = Math.max(taunt.backT, 2.6); // 夥伴講話時主角先閉嘴，對話框才不會疊在一起
  const yaw = bestHeading(hero.pos, seen.map(e => e.pos)) ?? hero.yaw;
  if (guest()) {
    const partner = PARTNERS[hero.character], own = HERO_MOVES[move];
    partnerAssist.begin(hero.character, own, { power: BOND.power, yaw });
    popup(hero.pos, 4.2, tf(partner.label, t(SKILLS[own].name)), 'good');
    supportSpeech(partner.lines[own]);
    return;
  }
  asSource('assist', () => guestCombat.begin('angel', move, { assist: BOND.power * plainForm(), yaw }));
  angel.assistT = COMPANION_SECONDS[move]; if (angel.visual?.actions?.[move]) angel.visual.play(move,angel.assistT);
  const name = ROSTER.angel.skills[['skill1', 'skill2', 'skill3', 'ult'].indexOf(move)];
  popup(hero.pos, 4.2, tf('小天使助陣：{0}', angelText(t(name))), 'good');
  supportSpeech({ skill1: '看不下去了，閃邊。', skill2: '圍這麼近，當我是空氣嗎？', skill3: '站我後面。只有這一次。', ult: '打得還行。剩下的我收。' }[move]);
}
let itemHudAt = 0;
function updateItemHud() {
  const on = itemsActive(), btn = $('btn-item'), kind = on ? fieldItems.held : null;
  boolIfChanged(btn, 'hidden', !on);
  if (itemGuide) { const now = performance.now(); itemGuide.update(Math.min(.1, (now - itemHudAt) / 1000), on, game.phase === 'playing' && !game.dialog && hero.state !== 'dead', lang); itemHudAt = now; }
  if (!bondActive()) return;
  $('bond').style.setProperty('--charge', (bond.value / BOND.full).toFixed(2)); $('bond').classList.toggle('full', bond.value >= BOND.full);
  if (!on) return;
  btn.toggleAttribute('data-spare', Boolean(fieldItems.spare));
  if (btn.dataset.item === (kind ? fieldItems.art : '') && btn.lang === lang) return;
  btn.lang = lang;
  btn.dataset.item = kind ? fieldItems.art : ''; if (!itemGuide) btn.firstElementChild.innerHTML = kind && itemIcons ? `<img src="${itemIcons[fieldItems.art]}" alt="">` : ''; btn.classList.toggle('ready', !!kind);
  btn.setAttribute('aria-label', kind ? tf('使用道具：{0}', t(fieldItems.name)) : t('沒有道具'));
}
function supportSpeech(text, reply=null) {
  renderSupportLine(text);
  angel.sayT=2.5;angel.quiet=5;angel.rescueT=1.2;
  if(reply)hero.sayNext={text:reply,t:2.5};
}
function rescueSpeech(){
 const a=hero.character==='angel';
 const pairs=a?[
  ['以前都是妳拉我起來，這次換我。','少煽情，我只是鞋帶鬆了。'],
  ['接住了！妳還能站嗎？','能。你先別擋住我的射程。'],
  ['妳也可以說需要幫忙。','我剛剛不是喊救命了嗎？']
 ]:[['你也是我的一部分。我不會把你丟下。','……我可沒有求你。'],
 ['站起來，這次不用一個人忍。','我只是怕你失望。'],
 ['幫你不代表什麼都得聽你的。','我明明都是為你好……好啦。']];
 const n=hero.rescueLines||0;hero.rescueLines=n+1;
 const pair=n===0?pairs[0]:game.rescues===0?(a?['我還在，但暫時沒力氣拉妳起來了。','那就躲好，這次我罩你。']:['力量用完了，但我還會陪你。','……那就別走。']):game.rescues===1?(a?['最後一次援護了，我們一起撐過去。','知道啦。你也別逞強。']:['最後一次了。害怕也要看著前面。','你會陪著我，對吧？']):pairs[n%pairs.length];
 supportSpeech(...pair);
}
function applyCharacterHud(){
 const id=hero.character||'brave';$('hud').dataset.character=id;applyCharacterArt($('hud'),id);
 const gem=document.querySelector('.act.transform');gem.querySelector('.burst-emblem')?.remove();
 if(guest()){const emblem=document.createElement('b');emblem.className='burst-emblem';emblem.textContent=id==='angel'?'♡':'◆';emblem.setAttribute('aria-hidden','true');gem.append(emblem);}
 $('portrait').querySelector('.guest-face')?.remove();
 if(guest()){const face=document.createElement('span');face.className=`roster-face guest-face ${id}`;$('portrait').append(face);}
 for(const btn of ACT_BUTTONS){btn.querySelector('.guest-icon')?.remove();if(btn.dataset.action==='attack')btn.setAttribute('aria-label',id==='angel'?angelText('嘴砲攻擊'):t('攻擊'));const i=['skill1','skill2','skill3','ult'].indexOf(btn.dataset.action);
  if(guest()&&(i>=0||id==='angel'&&btn.dataset.action==='attack')){const el=document.createElement('span');el.className='guest-icon';el.setAttribute('aria-hidden','true');const tile=id==='angel'?(i<0?0:i+1):i+5;el.style.backgroundPosition=`${tile%3*50}% ${Math.floor(tile/3)*50}%`;btn.append(el);}
 }
}

const unlockRequirement = ability => STAGES.find(s=>(stage().map===3?s.map===3:s.map!==3)&&s.grant?.split('+').includes(ability));
const unlockHint = ability => {const required=unlockRequirement(ability);return required?tr(`通過 ${required.id} 解鎖`,`Clear ${required.id} to unlock`,`${required.id} クリアで解放`):t('未解鎖');};

// ---------- 背景音樂 ----------
// 場面原曲保留在 game.bgm；只有可操作戰場的勇氣超人形態覆蓋配樂。
function setBgm(name) { game.bgm = name; applyBgm(); }
function applyBgm() {
  if (!game.bgm) return;
  audio.playBgm(game.phase === 'playing' && hero.form === 'brave' && audio.tracks.bgm_brave && game.bgm !== 'bgm_transform' ? 'bgm_brave' : game.bgm);
}
const stageBgm = () => { const key = `bgm_stage_${stage().id.replace('-', '_')}`; return audio.tracks[key] ? key : 'bgm_battle'; };

function setForm(form) {
  walkVelocity.set(0, 0, 0);
  const changed = hero.form !== form;
  hero.form = form;
  const visualKind = guest() ? hero.character : form;
  for (const [k, v] of Object.entries(hero.vis)) v.root.visible = k === visualKind;
  hero.visual = hero.vis[visualKind];
  // Dialog frames do not run the combat update: place the selected model immediately.
  hero.visual.root.position.copy(hero.pos);
  hero.visual.root.rotation.y = hero.yaw;
  hero.visual.glow(false);
  if (changed) applyBgm();
  hero.visual.play('idle');
}

function playBraveCue(type){
  const dur={hit:.23,transformArrival:.56,burst:.60}[type];
  if (!dur || hero.state!=='free' || hero.stunT>0 || game.phase!=='playing') return;
  if (type==='hit' || (hero.character==='brave' && hero.visual===hero.vis.brave))
    hero.visual.playReaction?.(type,dur);
}

let portraitHurtTimer;
function resetHero() {
  burstAura.clear();
  clearTimeout(portraitHurtTimer);
  $('portrait').classList.remove('hurt');
  $('hit-feedback').classList.remove('hit');
  if (!hero.vis.student) {
    for (const k of ['student', 'worker', 'brave', 'angel', 'nightmare']) { hero.vis[k] = createVisual(k === 'angel' ? 'angel_playable' : k, true, {player:true}); scene.add(hero.vis[k].root); }
    angel.vis={angel:createVisual('angel'),student:createVisual('student_spirit'),brave:createVisual('brave_spirit')};
    for(const v of Object.values(angel.vis))scene.add(v.root);
    angel.visual=angel.vis.angel;
  }
  hero.base = stage().form;
  angel.visual=hero.character==='angel'?angel.vis.student:hero.character==='nightmare'?angel.vis.brave:angel.vis.angel;
  for(const v of Object.values(angel.vis))v.root.visible=v===angel.visual;
  angel.sayT=0;angel.quiet=0;angel.rescueT=0;angel.assistT=0;hero.rescueLines=0;hero.guestHurtAt=0;$('angel-bubble').hidden=true;
  hero.maxHp = HERO.maxHp + (game.abilities.has('hp') ? 200 : 0);
  Object.assign(hero, {
    hp: hero.maxHp, courage: 0, qi: 0, guilt: 0, guiltMax: GAUGE.guiltBase,
    state: 'free', actionLockTarget: null, t: 0, combo: -1, queued: false, comboGap: 0, hitDone: false, invuln: 0, cds: {}, yaw: 0, data: null,
    mode: null, burstT: 0, burstAuraUntil: 0, guestBurstT:0, extendLeft: 0, farT: 0, hurtStreak: 0, hurtStreakT: 0, usedClutch: false, usedRevive: false, debuff: {}, readySaid: false,
    kb: new THREE.Vector3(), stunT: 0, slowT: 0, silenceT: 0, movingT: 9, inMeeting: false,
  });
  // The arena and minimap share this origin; the maze clears the central area.
  hero.pos.set(0, 0, 0);
  if (maze?.startAtSpawn && maze.start) hero.pos.set(maze.start.x, 0, maze.start.z); // painted maps are larger than the arena circle
  clampArena(hero.pos, HERO.radius);
  // 天下無敵從進場就使用勇氣超人；不觸發變身動畫或範圍傷害。
  const preview = DEV_ALL && new URLSearchParams(location.search);
  const requested = preview && preview.get('previewStage') === stage().id && preview.get('previewCharacter');
  const trial = requested === hero.character;
  // A matching student/worker trial can still show Palm in a completed evaluation save.
  const palmTrial = requested === hero.base && !guest();
  if (trial) hero.qi = GAUGE.qiMax;
  if ((godMode() && !palmTrial) || guest() || trial) {
    hero.mode = 'courage';
    hero.courage = GAUGE.courageMax;
    hero.extendLeft = GAUGE.courageExtendCap;
    setForm('brave');
  } else setForm(hero.base);
  supportTarget(angel.pos);
  // 地圖三前段小天使縮成巴掌大，找回變身後長回來
  angel.visual.root.scale.setScalar(guest()?1:stage().map === 3 && !game.abilities.has('transform') ? 0.35 : 1);
  applyCharacterHud();
}

function clearField() {
  guestCombat.clear();partnerAssist.clear();fieldItems?.clear();nightmareBossSkills.clear();bossNext.clear();
  lockTargetEnemy = null;
  manualLockTarget = null;
  for (const e of enemies) { scene.remove(e.visual.root); e.visual.dispose(); if (e.bar) e.bar.remove();if(e.controlBadge)e.controlBadge.remove(); }
  for (const s of shots) disposeShot(s.mesh);
  for (const h of hazards) disposeOwned(h.mesh);
  if (ambush) { scene.remove(ambush.visual.root); ambush.visual.dispose(); ambush = null; }
  if (beam) { disposeOwned(beam); beam = null; }
  enemies = [];
  shots = [];
  hazards = [];
  fx.clear();
  $('world-ui').replaceChildren();
  $('skill-announcements').replaceChildren();
}

// 開始（或重來）指定的關卡
const junxiongModel = stage => stage.map===3 ? "junxiong_office" : "junxiong";
const OFFICE_BOSS_MODELS={qianBiz:'qian_manager',lanMgr:'lan_manager'};
const ARCHIVE_STAGE_BOSSES=new Set(['hell','guan']);
const guestSpiritSlots={student_spirit:"student",brave_spirit:"brave"};
// 'brave' (largest GLB) is only seen after transforming, so it loads behind the menu instead of blocking it.
const deferredModelKinds=new Set([...Object.keys(guestSpiritSlots),'brave','student','worker','angel_playable','nightmare','qian_school','lan_school','folaidi','jiasen','jiamang','junxiong','junxiong_office','incubus','incubus_final',...BOSS_GROUPS.duo,...Object.values(OFFICE_BOSS_MODELS),'kaban','kabanKing',...ARCHIVE_STAGE_BOSSES,...GANQIAO_MODELS]);
const deferredModels=new Map(), deferredModelLoads=new Map();
function prepareStageModel(kind) {
  if (!deferredModels.has(kind)) return deferredModelLoads.get(kind);
  if (deferredModelLoads.has(kind)) return deferredModelLoads.get(kind);
  const cfg=deferredModels.get(kind);
  const task=loadModel(kind,cfg).then(ok=>{
    deferredModels.delete(kind);
    const spiritSlot=guestSpiritSlots[kind];
    const slot=kind==='angel_playable'?'angel':kind;
    const prevGroup=spiritSlot?angel.vis:hero.vis;
    const key=spiritSlot||slot;
    const previous=prevGroup?.[key];
    if (!ok || !previous) return;
    const next=createVisual(kind,true,spiritSlot ? null : {player:true});
    next.root.visible=false;
    scene.remove(previous.root);previous.dispose();
    prevGroup[key]=next;scene.add(next.root);
  });
  deferredModelLoads.set(kind,task);
  return task;
}
function disposeStageScene() {
  follow = null; edgeThreats?.dispose(); edgeThreats = null;
  rushBarrier?.dispose(); rushBarrier = null; rushRoute = null;
  hallArt?.dispose(); hallArt = null;
  maze?.dispose(); maze = null;
  deadEnds = null;
}

// 沒選完就關掉網頁，下次接著玩會看到同樣三張
async function pickBoon(at) {
  const b = save.boons;
  if (b.offer?.at !== at) { b.offer = { at, ids: dealBoons(b) }; writeSave(); }
  game.phase = 'pick'; $('overlay').hidden = true; $('hud').hidden = true; audio.stopLoops(); input.takeActions(); input.held.clear();
  const id = await askBoon({ ids: b.offer.ids, boons: b, tr, sfx: name => audio.sfx(name) });
  takeBoon(b, id, at); writeSave(); input.takeActions(); input.keys.clear();
}
function startStage(index, character=null) {
  if(((save.rounds||0)>=3||save.secretCharacters.length>0)&&character===null){
    if(rosterPicker.open)return;
    const wasPaused=game.paused;game.paused=true;audio.stopLoops();input.takeActions();input.held.clear();input.resetMovement();
    return rosterPicker.choose(hero.character||'brave',save.rounds,save.secretCharacters).then(id=>{game.paused=wasPaused;input.takeActions();input.held.clear();input.keys.clear();if(id)return startStage(index,id);if(game.phase==='over'&&$('overlay').hidden)showMenu();});
  }
  // A cancelled character choice leaves the current fight and its pause menu intact.
  if (!$('pause-menu').hidden) setPaused(false);
  routeGuide = null;
  game.walkTest=false;
  hero.character=ROSTER[character]&&characterUnlocked(character,save.rounds,save.secretCharacters)?character:'brave';
  input.resetMovement();
  const selectedCharacter=hero.character;
  const journey = BOONS_ON && selectedCharacter === 'brave' && Boolean(STAGES[index]) && !save.cleared.includes(STAGES[index].id) && !jumpedAhead(index);
  boon = journey ? boonEffects(save.boons) : NO_BOON;
  const pickAt = journey && boonOwed(save.boons, save.cleared);
  if (journey && BOON_POINTS.includes(STAGES[index].id)) warmBoonArt();
  if (pickAt) return pickBoon(pickAt).then(() => startStage(index, selectedCharacter));
  const stageId=STAGES[index]?.id;
  if(!stageId)return;
  const pack=stagePack?.id===stageId&&stagePack.pack.available!==false?stagePack.pack:null;
  const stageVisualKinds=selectedCharacter==='angel'?['angel_playable','student_spirit','brave_spirit']:selectedCharacter==='nightmare'?['nightmare','brave_spirit']:[STAGES[index].form];
  if(selectedCharacter!=='angel'&&selectedCharacter!=='nightmare')stageVisualKinds.push('brave');
  if (STAGES[index].boss==='nightmare'&&!stageVisualKinds.includes('nightmare')) stageVisualKinds.push('nightmare');
  const campusModel=STAGES[index].boss==='qian'?'qian_school':STAGES[index].boss==='lan'?'lan_school':null;
  if(campusModel)stageVisualKinds.push(campusModel);
  const data=STAGES[index], rushGroups=threeRush && rushWaves(data);
  const st=rushGroups?{...data,waves:rushGroups}:data;
  const bosses=(BOSS_GROUPS[st.boss]||(st.boss?[st.boss]:[])).map(key=>BOSSES[key]);
  stageVisualKinds.push(...ganqiaoStageModels(st,bosses,BOSS_FODDER_KIND[st.map]));
  if(folaidiNeeded(st,bosses))stageVisualKinds.push('folaidi');
  stageVisualKinds.push(...jiasenModels(st,bosses));
  if (st.rules?.junxiong) stageVisualKinds.push(junxiongModel(st));
  const officeBossModel=OFFICE_BOSS_MODELS[st.boss];
  if(officeBossModel)stageVisualKinds.push(officeBossModel);
  if(ARCHIVE_STAGE_BOSSES.has(st.boss))stageVisualKinds.push(st.boss);
  if (st.boss==='duo') stageVisualKinds.push(...BOSS_GROUPS.duo);
  if(st.waves.some(wave=>wave.kaban)||(st.boss&&BOSS_FODDER_KIND[st.map]==='kaban'))stageVisualKinds.push('kaban');
  if(st.boss==='kabanKing')stageVisualKinds.push('kabanKing');
  if (st.boss==='incubus') {stageVisualKinds.push('incubus','incubus_final');if(selectedCharacter==='brave')stageVisualKinds.push('student');}
  const pendingModels=stageVisualKinds.filter(kind=>deferredModels.has(kind));
  const needsNightmareSpirit=selectedCharacter==='nightmare'&&!nightmareSpiritIsReady();
  if(!pack||!gameplayIsReady(selectedCharacter)||pendingModels.length||needsNightmareSpirit){
    game.phase='loading-assets';$('overlay').hidden=true;
    waitForArtwork(()=>Promise.all([prepareGameplay(selectedCharacter),pack?null:prepareScene(stageId),needsNightmareSpirit?prepareNightmareSpirit():null,...pendingModels.map(prepareStageModel)]),()=>startStage(index,selectedCharacter));
    return;
  }
  audio.stopCelebration();input.takeActions();
  runs.start(index,diff);
  if(unlockAll||guest())runs.invalidate(guest()?'guest':'shortcut');
  pendingVictory = null;
  opening.cancel();
  audio.stopLoops();
  cinematics.cancel();
  transformArt.hide();
  game.stage = index;
  if(index===STAGES.length-1&&!guest())cinematics.prepareEnding().catch(()=>{});
  if(st.id==='3-0')audio.sfx('punch_clock');
  if(st.boss)cinematics.prepareBoss(BOSS_GROUPS[st.boss]||[st.boss]).catch(()=>{});
  disposeStageScene();
  ({ sun } = buildWorld(scene, st.theme, Q()));
  const {rows,cell,boundary}=pack.meta;
  maze=makeStoryMaze(THREE,rows,cell,boundary);
  // The final duel starts in front of the boss, without a corridor or a gate.
  if(st.id==='4-1') maze.start=maze.nearestWalkable({x:maze.boss.x,z:maze.boss.z+7},HERO.radius);
  maze.arenaRadius=200;maze.startAtSpawn=true;scene.add(maze.group);
  hallArt=pack.dress(scene,sun,camera,hero,fx);
  if(rushGroups && (rushRoute=createRushRoute(st.id,maze))){
    Object.assign(hallArt,rushRoute);
    rushBarrier=makeRushBarrier(THREE,scene,maze,rushRoute);
  }
  follow=createFollowCamera(hallArt.thirdPerson);edgeThreats=createEdgeThreats($('hud'));
  deadEnds=findDeadEnds(maze);
  // 有小怪波次的關卡最後多一波「狂潮」：前面出過的怪全部再來一次，數量再多三成
  game.waves = st.waves.slice();
  if (!rushGroups && st.waves.length && !st.rules.tutorial && st.id !== '3-0') {
    const rush = {};
    for (const w of st.waves) for (const [k, n] of Object.entries(w)) rush[k] = Math.max(rush[k] || 0, n);
    for (const k of Object.keys(rush)) rush[k] = Math.round(rush[k] * 1.3);
    game.waves.push(rush);
  }
  game.rules = st.rules || {};
  game.abilities = stageAbilities(index);
  if(guest())for(const ability of ['transform','skill1','skill2','skill3','ult'])game.abilities.add(ability);
  if (game.rules.tutorial) for (const ability of ['transform','skill1']) game.abilities.add(ability);
  clearField();
  resetHero();
  startItems(st.id);
  if (fieldItems) fieldItems.slots = boon.items; bond.gain = boon.bond; game.healedWave = -1;
  Object.assign(game, { phase: 'playing', time: 0, kills: 0, wave: -1, waveTimer: 0.8, hitstop: 0, shake: 0, paused: false, combo: 0, comboT: 0,
    bossFightTime:0, bossSpawned: false, bossKinds: null, bossActors: null, midDone: false, suanle: 0, ambushT: ambushGap(), ambushes: 0, caught: 0, comboRescues: 0, ultUsed: false, dodges: 0, perfects: 0, final: false, awakened: false, victoryShown: false, bossKoPlayed: false, counterT: 0, pressure: false, rescues: D().rescues, pulse: null, pulseT: rand(5, 8), queue: [], queueT: 0, bossFodderT: 3 });
  Object.assign(taunt, { t: 2.5, recent: [], last: null, begT: 0, backT: 3 });
  if (hero.sayEl) { hero.sayEl.remove(); hero.sayEl = null; }
  hero.sayNext = null;
  coach.reset(); coachAt = 0; $('coach').hidden = true; announceRunNotice();
  updateAngel(0);
  snapStageCamera();
  $('overlay').hidden = true;
  $('hud').hidden = false;
  $('boss-bar').hidden = true;
  $('btn-pause').classList.remove('on');
  renderStageTitle(st);
  $('quest-wave').textContent = t(st.sub);
  $('suanle').hidden = st.map !== 3;
  // 開場對話播對話曲，講完才進該關的戰鬥曲
  const talk = st.intro && st.intro.length && audio.tracks.bgm_talk;
  setBgm(talk ? 'bgm_talk' : stageBgm());
  const lines=guest()?[[ROSTER[hero.character].name,ROSTER[hero.character].intro],[supportName(),'這是你的夢境重演。照原本的關卡目標突破，我會在旁邊。']]:st.intro;
  runDialog(lines, () => {
    if (st.id === '4-1') return startBossIntro();
    if (talk) setBgm(stageBgm());
    if (index === 0 && !guest()) say('start', true);
  });
}
const startGame = () => startStage(game.stage);

// ---------- 對話 ----------

// 台詞提到搖桿時，用滑鼠鍵盤的玩家改看鍵盤版
const KEYBOARD_LINES = {
  '左邊那根是搖桿。不是裝飾。': '移動用 WASD。那幾顆鍵不是裝飾。',
  '左邊是搖桿。紅圈是叫你閃開，不是叫你站進去拍照。貼著牠們閃，勇氣漲得最快。': '移動用 WASD。紅圈是叫你閃開，不是叫你站進去拍照。貼著牠們閃，勇氣漲得最快。',
};
const deviceLine = text => (!touchUi && KEYBOARD_LINES[text]) || text;

// 播放一段對話，播完呼叫 done。對話期間遊戲暫停。
const transformArt = createTransformArt($('tf-art'), (id, stillCurrent) => {
  for (const sound of TRANSFORM_SFX[id] || []) audio.sfx(sound, {sampleOnly: true, stillCurrent});
});
function runDialog(lines, done, cls = '') {
  if (!lines || !lines.length) { if (done) done(); focusBattle(); return; }
  dialog = { lines, i: 0, done, prev: game.phase };
  game.phase = 'dialog';
  applyBgm();
  $('dialog').className = `dialog ${cls}`;
  showLine();
}
function showLine() {
  dialog.pendingLine = orientationGate.blocked;
  if (dialog.pendingLine) return;
  $('dialog').hidden = false;
  const [who, text, art] = dialog.lines[dialog.i];
  const transformation = dialog.lines === FIRST_TRANSFORM;
  // A line without its own drawing keeps the last one, instead of flashing back to the stage in the middle of the show.
  if (!transformation || art) transformArt.show(transformation ? art : null,
    transformation ? dialog.lines[dialog.i + 1]?.[2] : null);
  $('dialog').classList.toggle('has-transform-art', transformation && (Boolean(art) || dialog.i > 0));
  $('dlg-name').textContent = t(who);
  $('dlg-name').hidden = !who;
  $('dlg-text').textContent = t(deviceLine(text));
  $('dlg-bingo').hidden = !text.includes('賓果');
  $('dialog').classList.toggle('narration', !who);
  $('dialog').dataset.who = who === '小天使' ? 'angel' : who === '主角' ? 'hero' : who ? 'other' : '';
}
function advanceDialog(skip = false) {
  if (!dialog || orientationGate.blocked) return;
  dialog.i = skip ? dialog.lines.length : dialog.i + 1;
  if (dialog.i < dialog.lines.length) { showLine(); return; }
  const d = dialog;
  dialog = null;
  $('dialog').hidden = true;
  transformArt.hide();
  game.phase = d.prev === 'dialog' ? 'playing' : d.prev;
  input.takeActions(); // 對話時按的鍵不要帶進戰鬥
  if (d.done) d.done();
  if (game.phase === 'playing') { applyBgm(); focusBattle(); }
}

// ---------- HUD ----------
function renderStageTitle(st) {
  const code=document.createElement('span'),name=document.createElement('span');
  code.className='stage-number';code.textContent=st.id;
  name.className='stage-name';name.textContent=t(st.name);
  $('quest-title').replaceChildren(code,document.createTextNode(' '),name);
}

function banner(text) {
  const b = $('banner');
  setSystemArt(b, text);
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}

function screenPos(world, yOffset = 0) {
  tmp.set(world.x, yOffset, world.z).project(camera);
  return { x: (tmp.x * 0.5 + 0.5) * innerWidth, y: (-tmp.y * 0.5 + 0.5) * innerHeight, visible: tmp.z < 1, behind: !!follow && tmp.z >= 1 };
}

function popup(world, height, text, cls = '', voice = '') {
  if (cls === 'shout' && voice === 'nightmare') {
    return showSkillCastName('shout', text, {pos:world, kind:voice}, voice, height);
  }
  const ui = $('world-ui');
  if (cls !== 'shout' && ui.childElementCount > 70) return; // 大量敵人時不要塞爆 DOM
  const p = screenPos(world, height);
  if (p.behind && cls !== 'shout') return; // behind the third-person camera
  const el = document.createElement('div');
  el.className = `dmg ${cls}`;
  setSystemArt(el, text);
  el.style.left = `${p.x + rand(-14, 14)}px`;
  el.style.top = `${p.y + rand(-8, 8)}px`;
  // Junxiong can pop out at the screen edge; keep his small scare label fully visible.
  if (cls === 'scare') { el.style.left = `${Math.min(innerWidth - 70, Math.max(70, p.x))}px`; el.style.top = `${Math.min(innerHeight - 120, Math.max(90, p.y))}px`; }
  const announcement=cls==='shout'&&el.classList.contains('has-word-art');
  if(cls==='shout'&&!announcement){
    ui.querySelector('.battle-shout')?.remove(); // Keep large shouts from covering each other.
    el.classList.add('battle-shout');
    if(voice)el.dataset.voice=voice;
    const width=Math.min(innerWidth*.82,470),pad=width*.55+5;
    el.style.setProperty('--shout-width',width+'px');
    el.style.left=`${Math.max(pad,Math.min(innerWidth-pad,p.x))}px`;
    el.style.top=`${Math.max(96,Math.min(innerHeight-90,p.y))}px`;
  }
  if (announcement) {
    const layer = $('skill-announcements');
    // A new atlas shout replaces only its predecessor, not a skill title.
    layer.querySelector('.popup-announcement')?.remove();
    el.classList.add('popup-announcement');
    el.dataset.sourceLine = text;
    el.setAttribute('aria-hidden','true');
    layer.append(el);
  } else ui.append(el);
  el.addEventListener('animationend', () => el.remove());
}

function showSkillCastName(action, label, caster = hero, character = caster.character || 'brave', height = 2.8) {
  // A confirmed cast is neither dialogue nor a damage number: do not overwrite
  // speech or let the crowd's world-UI cap suppress the name.
  const layer = $('skill-announcements');
  const el = document.createElement('div');
  el.className = 'skill-cast-name';
  el.dataset.action = action;
  el.dataset.character = character;
  el.dataset.caster = caster === hero ? 'player' : 'boss';
  // Only the actual Nightmare boss shares the player's portrait. Hell and
  // Incubus borrow its moves and keep the original, portrait-free title art.
  const comic = caster === hero || caster.kind === 'nightmare';
  // Keep the casting form through a language change or a subsequent transformation.
  if (action === 'pushPalm') el.dataset.form = caster.form;
  if (action === 'shout') el.dataset.line = label;
  if (!comic || !renderSkillCallout(el)) {
    el.setAttribute('aria-hidden', 'true');
    const title = characterSkillTitle(character, action);
    if (title) el.append(title);
    else { el.classList.add('system-lettering'); el.textContent = angelText(t(label)); }
  }
  const p = screenPos(caster.pos, height);
  if (p.visible) {
    el.style.setProperty('--cast-x', `${p.x}px`);
    el.style.setProperty('--cast-y', `${p.y}px`);
  }
  layer.querySelector(`.skill-cast-name[data-caster="${el.dataset.caster}"]`)?.remove();
  layer.append(el);
  placeSkillCallouts(layer);
  el.addEventListener('animationend', event => {
    if (event.target === el && !event.pseudoElement) el.remove();
  });
}

// Existing 4 × 2 atlas; one non-looping burst, removed on completion.
function showGuiltBurstArt() {
  if (!document.body.classList.contains('game-art')) return;
  const p = screenPos(hero.pos, 2.4);
  const el = document.createElement('div');
  el.className = 'guilt-burst-art';
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${p.x}px`; el.style.top = `${p.y}px`;
  $('world-ui').append(el);
  el.addEventListener('animationend', () => el.remove(), { once: true });
}

// 小天使講話。force 可插隊；一般吐槽之間至少隔幾秒，同一句不連講
function say(key, force = false) {
  if (!force && (angel.quiet > 0 || angel.lastKey === key)) return;
  angel.lastKey = key;
  angel.sayT = 2.8;
  angel.quiet = 5;
  const line = ANGEL[key];
  const hint = Array.isArray(line) ? line[0] : deviceLine(line);
  const partner = key === 'perfect' ? '閃得漂亮，換你反擊！'
    : key === 'hurt3' ? '別硬撐，我在這裡。'
    : key === 'guilt' ? '不必把一切都怪在自己身上。'
    : ['shield','walk','locked'].includes(key) ? hint || '一起突破這裡。'
    : key === 'wave' ? '下一批來了，我會替你留意後方。'
    : key === 'ult' ? '把你的力量釋放出來吧！' : '我在這裡。照自己的步調前進。';
  renderSupportLine(guest() ? partner : Array.isArray(line) ? line[Math.floor(Math.random() * line.length)] : hint);
}

const ACTION_PANEL = document.querySelector('.actions');
const ACT_BUTTONS = [...document.querySelectorAll('.act[data-action]:not(.item)')]; // 道具鍵自己管理；每幀都要用，先查好

function textIfChanged(id, value) { const el=$(id), text=String(value); if(el.textContent!==text)el.textContent=text; }
function attrIfChanged(el,name,value){if(el.getAttribute(name)!==String(value))el.setAttribute(name,value);}
function boolIfChanged(el,name,value){value=Boolean(value);if(el[name]!==value)el[name]=value;}
// Use the old fill as a delayed trail only when HP actually decreases.
function setHealthCharge(meter, value, reset=false) {
  const current=String(value), previous=meter.style.getPropertyValue('--charge');
  if(!reset&&previous===current)return;
  meter.classList.toggle('taking-damage',!reset&&previous!==''&&value<Number(previous));
  meter.style.setProperty('--charge',current);
}
function updateHud() {
  updateItemHud();
  const brave = hero.form === 'brave';
  ACTION_PANEL.classList.toggle('base-form', !brave);
  const transformStatus = $('transform-status');
  boolIfChanged(transformStatus,'hidden',brave || canTransform());
  if(!transformStatus.hidden){
    const message=game.final
      ? tr('閃避集滿勇氣，再走向董事長','Dodge to fill courage, then approach the chairman','回避で勇気を満たし、会長へ近づこう')
      : stage().id==='3-1'
      ? tr('先清完第一波，找回變身能力','Clear wave 1 to restore transformation','第1波を倒して変身能力を取り戻そう')
      : stage().id==='3-0'
      ? tr('變身暫時封印，下一關找回能力','Transformation sealed. Recover it next stage','変身は封印中。次のステージで取り戻そう')
      : tr('變身未解鎖，先過前置關卡','Transformation locked: clear earlier stages','変身未解放：前のステージをクリア');
    textIfChanged('transform-status', message);
  }


  textIfChanged('hp-text', `${Math.max(0, Math.ceil(hero.hp))} / ${hero.maxHp}`);
  if((godMode()||guest())&&!game.final&&hero.form==='brave'){hero.courage=GAUGE.courageMax;hero.mode='courage';}
  const courageShown = hero.mode === 'burst' ? hero.burstT / GAUGE.burstTime : hero.courage / GAUGE.courageMax;

  $('courage').classList.toggle('full', !brave && canTransform() && hero.courage >= GAUGE.courageMax);
  $('courage').classList.toggle('burst', hero.mode === 'burst');
  boolIfChanged($('courage'),'hidden',guest());
  const burstActive=guest()&&hero.guestBurstT>0;
  const resourceName=hero.character==='angel'?tr('包容心','Compassion','包容力'):hero.character==='nightmare'?tr('極限值','Limit','限界値'):t('罪惡感');
  const resourceLabel=$('guilt').querySelector('b');if(resourceLabel.hasAttribute('data-i18n'))resourceLabel.removeAttribute('data-i18n');const resourceText=burstActive?`${tr('爆氣','Burst','覚醒')} ${hero.guestBurstT.toFixed(1)}s`:resourceName;if(resourceLabel.textContent!==resourceText)resourceLabel.textContent=resourceText;
  attrIfChanged($('guilt'),'aria-label',resourceName);$('hud').classList.toggle('guest-burst',burstActive);
  const g = burstActive?hero.guestBurstT/8:hero.guilt / hero.guiltMax;
  if(game.phase==='playing'&&!game.paused){const old=hero.guiltSoundRatio||0;if(g>=.9&&old<.9)audio.sfx('guilt_crack');else if(g>old+.001)audio.sfx('guilt_tick');}
  hero.guiltSoundRatio=g;

  $('guilt').classList.toggle('crack', g >= 0.9);
  $('guilt').classList.toggle('full', g >= 1);
  $('hp-fill').parentElement.classList.toggle('full', hero.hp >= hero.maxHp);
  $('courage').style.setProperty('--charge', Math.max(0, Math.min(1, courageShown)));
  $('guilt').style.setProperty('--charge', Math.max(0, Math.min(1, g)));
  setHealthCharge($('hp-fill').parentElement,Math.max(0,Math.min(1,hero.hp/hero.maxHp)));
  $('guilt').classList.toggle('heavy', g >= GAUGE.guiltHesitate);
  $('portrait').classList.toggle('brave', brave);
  $('portrait').classList.toggle('worker', hero.form === 'worker');
  boolIfChanged($('btn-quick-clear'),'hidden',!(secretToggle.enabled||DEV_ALL) || game.phase !== 'playing' || game.paused || !!dialog || cinematics.active);
  const jumpToBoss = stage().boss && !game.bossSpawned;
  textIfChanged('btn-quick-clear', jumpToBoss
    ? (lang === 'ja' ? 'ボスへ' : lang === 'en' ? 'Jump to boss' : '跳到魔王')
    : stage().boss==='incubus'&&!game.awakened?tr('第二形態','Second form','第二形態')
    : (lang === 'ja' ? '即クリア' : lang === 'en' ? 'Clear stage' : '一鍵過關'));
  boolIfChanged($('btn-cycle-lock'),'disabled',game.phase !== 'playing' || game.paused || !!dialog);
  textIfChanged('quest-count', tf('擊倒 {0}', game.kills));
  textIfChanged('suanle-n', game.suanle);
  const hearts = '♥'.repeat(Math.max(0, game.rescues || 0)) || '—';
  textIfChanged('rescue-n', hearts);
  const rescueLabel=$('rescue').querySelector('span'),rescueText=tf('{0}救援',t(supportName()));if(rescueLabel.textContent!==rescueText)rescueLabel.textContent=rescueText;
  const inRush=rushRoute && !game.bossSpawned && !game.walkTest;
  const activeWave = !game.walkTest && !game.bossSpawned && game.wave >= 0 &&
    (!rushRoute || game.wave === rushRoute.progress.cleared);
  const remaining = activeWave ? remainingInWave(game.queue, enemies) : 0;
  if(inRush)textIfChanged('quest-wave',rushObjective(remaining));
  const segment=inRush && rushRoute.progress.cleared<rushRoute.progress.total ? `<strong>${rushTitle(rushRoute.progress.cleared)}</strong>` : '';
  const rescues=segment && game.rescues>=3 ? '♥×'+game.rescues : hearts;
  const miniCount = remaining > 0 && remaining <= 5 ? remainingLabel(remaining) : '✊ '+game.kills;
  const miniHTML = `<b>${stage().id}</b>${segment}<span>${miniCount}</span><i>${rescues}</i>`;
  if ($('quest-mini').innerHTML !== miniHTML) $('quest-mini').innerHTML = miniHTML; // 收合時只顯示這一行
  $('btn-lock').hidden = false;
  $('btn-cycle-lock').hidden = false;
  $('combo').hidden = game.combo < 5 || game.phase !== 'playing' || game.paused || Boolean(dialog);
  updateCombo(game.combo);

  for (const btn of ACT_BUTTONS) {
    const a = btn.dataset.action;
    const palm=a==='skill1'&&palmAvailable();
    if(a==='skill1')btn.classList.toggle('push-palm',palm);
    if(palm){
      boolIfChanged(btn,'hidden',false);
      btn.classList.remove('unlearned');
      btn.classList.toggle('locked',hero.silenceT>0);
      attrIfChanged(btn,'aria-disabled',String(hero.silenceT>0 || hero.cds.pushPalm>0));
      attrIfChanged(btn,'aria-label',palmLabel());
      attrIfChanged(btn,'title',palmLabel());
      btn.style.setProperty('--cd',`${(hero.cds.pushPalm||0)/PUSH_PALM.cd}turn`);
      continue;
    }
    const buttonHidden = a==='transform' ? (guest()?game.final||hero.guilt<hero.guiltMax||hero.guestBurstT>0:brave || !canTransform() || hero.courage < GAUGE.courageMax) : Boolean(SKILLS[a]) && !brave;
    boolIfChanged(btn,'hidden',buttonHidden);
    if(btn.hidden)input.held.delete(a);
    if(SKILLS[a]){const unlearned=!game.abilities.has(a);btn.classList.toggle('unlearned',unlearned);if(btn.getAttribute('aria-disabled')!==String(unlearned))btn.setAttribute('aria-disabled',String(unlearned));const hint=unlearned?unlockHint(a):(guest()?angelText(t(ROSTER[hero.character].skills[['skill1','skill2','skill3','ult'].indexOf(a)])):t(SKILLS[a].name));if(btn.title!==hint)btn.title=hint;attrIfChanged(btn,'aria-label',hint);}
    if (SKILLS[a] && a !== 'ult') {
      btn.style.setProperty('--cd', `${(hero.cds[a] || 0) / (guest()?ROSTER[hero.character].cd[['skill1','skill2','skill3'].indexOf(a)]:SKILLS[a].cd)}turn`);
      btn.classList.toggle('locked', !brave || !game.abilities.has(a) || hero.silenceT > 0);
      if (a === 'skill1') { const again = hero.cds.again > 0; btn.classList.toggle('again', again); if (again) { btn.style.setProperty('--cd', '0turn'); attrIfChanged(btn, 'data-again', tr('再衝', 'AGAIN', 'もう一度')); } }
    } else if (a === 'ult') {
      btn.style.setProperty('--qi', `${hero.qi / GAUGE.qiMax}turn`);
      btn.classList.toggle('locked', !brave || !game.abilities.has('ult') || hero.silenceT > 0);
      btn.classList.toggle('ready', ultimateReady());
    } else if (a === 'transform') {
      const ready=guest()?!game.final&&hero.guilt>=hero.guiltMax&&!(hero.guestBurstT>0):!brave&&canTransform()&&hero.courage>=GAUGE.courageMax;
      btn.classList.toggle('ready',ready);btn.classList.toggle('locked',!ready);
      const burst = guest();
      const label = burst ? tr('爆氣','Burst','覚醒') : t('變身');
      attrIfChanged(btn,'aria-label',label);
      if (!burst) attrIfChanged(btn,'title',label);
      else if (btn.hasAttribute('title')) btn.removeAttribute('title');
    } else if (a === 'dodge') {
      btn.style.setProperty('--cd', `${(hero.cds.dodge || 0) / (stats().dodgeCd * boon.dodge)}turn`);
    }
  }

  updateBossHealth();
  ailBadges=0;
  let controlTop; // Read layout only if a visible control badge needs the Boss-bar floor.
  for (const e of enemies) {
    if(e.crowdDrawOmit){
      if(e.bar&&e.bar.style.display!=='none')e.bar.style.display='none';
      if(e.controlBadge&&!e.controlBadge.hidden)e.controlBadge.hidden=true;
      continue;
    }
    controlTop=updateControlBadge(e,controlTop)??controlTop;
    if (e.def.boss) continue;
    if (!e.bar) continue;
    if(e.state==='dead'||e.state==='spawn'||!e.shown||!e.visual.root.visible
      ||!revealMobHealth(enemies.length,e===lockTargetEnemy,e.hp,e.maxHp)){
      if(e.bar.style.display!=='none')e.bar.style.display='none';continue;
    }
    const p = screenPos(e.pos, e.def.height + 0.3 + e.y);
    const show = p.visible && e.hp > 0 && p.x>=-15 && p.x<=innerWidth+15 && p.y>=-6 && p.y<=innerHeight+6;
    const display=show?'':'none';if(e.bar.style.display!==display)e.bar.style.display=display;
    if (show) {
      e.bar.style.left = `${p.x}px`;
      e.bar.style.top = `${p.y}px`;
      e.bar.firstChild.style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`;
    }
  }


  const b = $('angel-bubble');
  if (!b.hidden) {
    const p = screenPos(angel.pos, 2.9);
    placeSpeech(b, p);
    clearTauntsUnder(b.getBoundingClientRect()); // the bubble follows the angel after taunts were placed
  }
  placeRouteLabel();
}

// ---------- 新手提示 ----------

const coach = createCoach({
  known: id => save.tips.includes(id),
  learn: id => { if (!save.tips.includes(id)) { save.tips.push(id); writeSave(); } },
});
function ultimateReady() {
  return hero.form === 'brave' && game.abilities.has('ult') && hero.qi >= GAUGE.qiMax &&
    !(hero.silenceT > 0) && !guestCombat.ultActive;
}
let coachAt = 0, lastUltReady = false;
function updateCoach(force = false) {
  const ultReady = ultimateReady();
  // Refresh immediately when the button changes, without advancing notice timers.
  const due = game.time >= coachAt || game.time <= coachAt - 1;
  if (!due && !force && lastUltReady === ultReady) return;
  lastUltReady = ultReady;
  const dt = due ? .25 : 0;
  if (due) coachAt = game.time + dt;
  const line = guest() || game.final ? coach.tick({ stage: 99 }, dt) : coach.tick({
    stage: game.stage, touch: touchUi, form: hero.form, kills: game.kills, combo: game.combo, perfects: game.perfects, dodges: game.dodges,
    canTransform: canTransform(), courageFull: hero.courage >= GAUGE.courageMax, guilt: hero.guilt / hero.guiltMax,
    rescued: game.rescues < D().rescues, ultReady,
    ultUsed: game.ultUsed, enemyNear: Boolean(nearestEnemy(6)),
  }, dt);
  const el = $('coach');
  boolIfChanged(el, 'hidden', !line);
  if (!line) return;
  textIfChanged('coach', tr(...line));
  positionCoach();
}

function positionCoach() {
  const el = $('coach');
  if (el.hidden) return;
  const q = document.querySelector('.quest').getBoundingClientRect();
  const boss = $('boss-bar').getBoundingClientRect();
  const underBoss = boss.right > q.left && boss.left < q.left + (el.offsetWidth || q.width);
  const bottom = underBoss ? Math.max(q.bottom, boss.bottom) : q.bottom;
  el.style.top = `${Math.round(bottom + 8)}px`;
  el.style.left = `${Math.round(q.left)}px`;
}
// 計時挑戰失效時當場說明原因
const RUN_NOTICES = {
  difficulty: ['換了難度，這輪總時間不列入排行。', 'Difficulty changed: this run no longer counts for the total board.', '難易度を変えたため、この通し記録はランキング対象外です。'],
  skip: ['跳過了關卡，這輪總時間不列入排行。', 'You skipped a stage: this run no longer counts for the total board.', 'ステージを飛ばしたため、この通し記録はランキング対象外です。'],
  guest: ['換了角色，這輪總時間不列入排行。', 'Character changed: this run no longer counts for the total board.', 'キャラクターを変えたため、この通し記録はランキング対象外です。'],
  shortcut: ['用了跳關，這輪總時間不列入排行。', 'Shortcut used: this run no longer counts for the total board.', 'ショートカットを使ったため、この通し記録はランキング対象外です。'],
};
function announceRunNotice() { const reason = runs.takeNotice(); if (reason) coach.notice(RUN_NOTICES[reason], 7); }

// ---------- 計量 ----------

function addCourage(x) {
  if (hero.mode === 'burst') return;
  if (hero.form === 'brave' && x > 0) {
    x = Math.min(x, hero.extendLeft); // 變身中靠命中延長的總量有上限
    hero.extendLeft -= x;
  }
  if (hero.form !== 'brave' && x > 0) {
    if (hero.inMeeting) return; // 站在「會議中」裡什麼都不會發生
    if (hero.hp < hero.maxHp * GAUGE.lowHp) x *= 2;
    if (hero.guilt >= hero.guiltMax * GAUGE.guiltHesitate) x *= 0.5;
    x *= game.rules.courageBoost || 1;
  }
  hero.courage = Math.max(0, Math.min(GAUGE.courageMax, hero.courage + x));
  if (hero.form !== 'brave' && canTransform() && hero.courage >= GAUGE.courageMax && !hero.readySaid) { hero.readySaid = true; say(game.final ? 'walk' : 'ready', true); audio.sfx('courage_full'); }
}
function addQi(x) { if (hero.form === 'brave' && hero.state !== 'ult' && !guestCombat.ultActive) {const old=hero.qi;hero.qi = Math.min(GAUGE.qiMax, hero.qi + x * (game.abilities.has('qi') ? 1.3 : 1));if(old<GAUGE.qiMax&&hero.qi>=GAUGE.qiMax)audio.sfx('qi_full');} } // 大招期間不回氣
// 終章最後一段與地圖三找回變身之前不能變身
const canTransform = () => game.abilities.has('transform') && !game.final;

function addRescues(count = 1) {
  const before = Math.min(game.rescues || 0, D().rescueCap);
  game.rescues = Math.min(D().rescueCap, before + count);
  return game.rescues - before;
}

function onHit(count, killed) {
  if (!count) return;
  if (hitSource !== 'assist') bond.add(hitSource === 'item' ? 'item' : 'hit', count);
  const oldCombo=game.combo;
  game.combo += count;
  for(const milestone of [100,50,10])if(oldCombo<milestone&&game.combo>=milestone){audio.sfx('combo_'+milestone);break;}
  // Each threshold is awarded once per uninterrupted combo, including multi-hit jumps.
  if (oldCombo < 20 && game.combo >= 20) {
    hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.05);
    popup(hero.pos, 3.2, tr('20 連擊：血量 +5%', '20 COMBO: HP +5%', '20 コンボ：HP +5%'), 'good');
  }
  if (oldCombo < 40 && game.combo >= 40) {
    hero.qi = Math.min(GAUGE.qiMax, hero.qi + GAUGE.qiCombo);
    popup(hero.pos, 3.8, tr(`40 連擊：氣量 +${GAUGE.qiCombo}`, `40 COMBO: Qi +${GAUGE.qiCombo}`, `40 コンボ：気 +${GAUGE.qiCombo}`), 'good');
  }
  const rescueAwards = Math.min(D().comboRescues - game.comboRescues, Math.floor(game.combo / 50) - Math.floor(oldCombo / 50));
  if (rescueAwards > 0) {
    const gained = addRescues(rescueAwards);
    game.comboRescues += gained;
    if(gained>0&&guest())supportSpeech(hero.character==='angel'?'勇氣回來了，我還能再接妳一次！':'看，你也能把勇氣找回來。',hero.character==='angel'?'還行。這句是說你，別得意。':'別說得好像我剛剛很丟臉。');
    if (gained > 0) popup(hero.pos, 4.4, tf('連擊獎勵：{0}救援 +{1}',t(supportName()),gained), 'good');
  }
  if(guest()&&!game.final&&!(hero.guestBurstT>0))hero.guilt=Math.min(hero.guiltMax,hero.guilt+count*1.5+killed*2);
  game.comboT = 2.2;
  if (hero.form === 'brave') { addCourage(GAUGE.courageHitBrave * count); addQi(GAUGE.qiHit * count + GAUGE.qiKill * killed); }
  else addCourage(GAUGE.courageHitStudent * count);
  addCourage(GAUGE.courageKill * killed);
}

// ---------- 變身 ----------

const TRANSFORM_RELEASE_RADIUS = 6;

function shockwaveVisual(center, radius, color) {
  fx.dome(center, radius, color, 0.55);
  fx.ring(center, 1, radius, 0xffffff, 0.45);
  fx.burst(center, color, 36, 13, 0.6, 0.32);
  game.shake = Math.max(game.shake, 0.7);
}

function shockwave(center, radius, mult, color, sound='quake') {
  shockwaveVisual(center, radius, color);
  if (sound === 'transform_done') {
    const level = game.stage, visual = hero.visual;
    audio.sfx(sound, {sampleOnly: true, stillCurrent: () => game.phase === 'playing' && game.stage === level && hero.visual === visual && hero.form === 'brave'});
  } else audio.sfx(sound);
  areaStrike(center, radius, mult, { kb: 12, launch: 9, stun: 0.8, heavy: true });
}

function finishTransform() {
  audio.stopLoop('transform_charge');
  const held = Math.min(GAUGE.transformMax, hero.t);
  const extra = (held - GAUGE.transformMin) / (GAUGE.transformMax - GAUGE.transformMin); // 0–1，拖越久越強
  setForm('brave');
  hero.mode = 'courage';
  hero.extendLeft = GAUGE.courageExtendCap;
  hero.state = 'free';
  hero.invuln = Math.max(hero.invuln, 0.4);
  hero.guilt *= 0.5;
  playBraveCue('transformArrival');
  shockwave(hero.pos, TRANSFORM_RELEASE_RADIUS + 5 * extra, 1.6 + 1.6 * extra, 0x9be564, 'transform_done');
  popup(hero.pos, 2.6, '勇氣超人！', 'shout');
  for (const e of enemies) if (e.sayEl) { e.sayEl.remove(); e.sayEl = null; } // 囂張的話收回去
  setTimeout(() => tauntFrom(TAUNTS_SCARED), 350);
  setTimeout(() => tauntFrom(TAUNTS_SCARED), 900);
  say('transform', true);
}

function startGuestBurst(){
  if(!guest()||game.final||hero.guilt<hero.guiltMax||hero.guestBurstT>0)return;
  hero.guilt=0;hero.guestBurstT=8;hero.state='free';hero.invuln=Math.max(hero.invuln,.6);
  const color=hero.character==='angel'?0xff9de0:0xb080ff;
  shockwaveVisual(hero.pos, TRANSFORM_RELEASE_RADIUS, color);
  audio.sfx('guilt_burst');popup(hero.pos,2.8,tr('爆氣！','BURST!','覚醒！'),'good');
}

function guiltBurst() {
  if(guest()){hero.guilt=hero.guestBurstT>0?0:Math.min(hero.guilt,hero.guiltMax);return;} // Guests activate their full resource manually.
  burstMeter();
  if (!canTransform()) {
    audio.sfx('guilt_crack');
    // 悶爆：爆不起來，只說「……算了」
    hero.guilt = 0;
    hero.invuln = Math.max(hero.invuln, 0.8);
    fx.ring(hero.pos, 0.5, 4, 0x8a8f96, 0.4);
    areaStrike(hero.pos, 4, 0.1, { kb: 8 });
    popup(hero.pos, 2.6, '……算了。', 'guard');
    if (stage().map === 3) { game.suanle++; say('suanle'); }
    return;
  }
  hero.guilt = 0;
  showGuiltBurstArt();
  hero.guiltMax = Math.min(GAUGE.guiltCap, hero.guiltMax + GAUGE.guiltStep);
  hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * GAUGE.burstHeal);
  hero.invuln = Math.max(hero.invuln, GAUGE.burstInvuln);
  if (beam) endUlt();
  if (hero.form !== 'brave') {
    setForm('brave');
    hero.mode = 'burst';
    hero.burstT = GAUGE.burstTime + boon.extra;
  } else if (hero.mode === 'burst') {
    hero.burstT += GAUGE.burstExtend;
  } else {
    hero.burstAuraUntil = game.time + GAUGE.burstExtend; // Effect follows this burst extension, not the full courage form.
    hero.courage = Math.min(GAUGE.courageMax, hero.courage + GAUGE.burstExtend * GAUGE.courageDrain); // 不受命中延長上限限制
  }
  hero.state = 'free';
  playBraveCue('burst');
  shockwave(hero.pos, 9, 3, 0xb06cff, 'guilt_burst');
  fx.pillar(hero.pos, 2, 14, 0xd9b0ff, 0.6);
  popup(hero.pos, 2.6, '夠了！！', 'shout');
  game.hitstop = 0.12;
  say('burst', true);
}

function revert(silent = false) {
  if (!silent) audio.sfx('revert');
  setForm(hero.base);
  hero.mode = null;
  hero.burstAuraUntil = 0;
  hero.courage = 0;
  hero.qi *= 0.5;
  hero.readySaid = false;
  hero.state = 'free';
  fx.ring(hero.pos, 0.5, 2.5, 0xffffff, 0.3);
  if (!silent) say('revert', true);
  hero.sayNext = { text: pickLine(HERO_BACK_ANGEL), t: 1.1 }; // 主角小聲頂回去
}

// ---------- 怪物 ----------

// 小怪腳下的假陰影：全部共用同一份幾何與材質

// 小怪有大中小三種體型：小隻的跑得快但一碰就倒，大隻的血厚、打人痛、走得慢
const SIZES = [
  { w: 45, s: 0.78, hp: 0.6, dmg: 0.8, speed: 1.2 },
  { w: 40, s: 1, hp: 1, dmg: 1, speed: 1 },
  { w: 15, s: 1.4, hp: 2.2, dmg: 1.3, speed: 0.82 },
];
function pickSize() { let r = Math.random() * 100; for (const z of SIZES) { if ((r -= z.w) < 0) return z; } return SIZES[1]; }

function spawnEnemy(kind, at, delay = 0, waveEntry = false) {
  let def = ENEMIES[kind] || BOSSES[kind];
  // Scale the Boss presentation only. Its collision and attack dimensions stay on def.
  let size = def.boss ? 1.3 : 1, sizeHp = 1;
  if (!def.boss) {
    const z = pickSize();
    size = z.s; sizeHp = z.hp;
    def = { ...def, hp: def.hp * z.hp, dmg: def.dmg * z.dmg, speed: def.speed * z.speed, radius: def.radius * z.s, body: (def.body ?? def.radius) * z.s, height: def.height * z.s, reach: def.ranged ? def.reach : def.reach * (0.6 + 0.4 * z.s) };
  }
  const officeModel=OFFICE_BOSS_MODELS[kind];
  const visual = createVisual(def.vis || kind, !!def.boss,
    kind==='midKing'?{role:kind,modelKind:'ganqiao_mid',height:def.height}:
    kind==='folaidiKing'?{role:kind,modelKind:'folaidi',height:def.height,kingWake:true}:
    kind==='jiamangKing'?{role:kind,height:def.height}:officeModel?{modelKind:officeModel,height:def.height}:ARCHIVE_STAGE_BOSSES.has(kind)?{height:def.height}:null); // 只有守關者投射即時陰影

  const pos = at ? at.clone() : new THREE.Vector3();
  if (!at) {
    const a = rand(0, Math.PI * 2);
    const r = D().spread ? Math.sqrt(rand(0.04, 1)) * (ARENA_RADIUS - 2) : rand(13, ARENA_RADIUS - 2); // 地獄難度：鋪滿整張地圖
    pos.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (dist2d(pos, hero.pos) < (D().spread ? 5 : 8)) pos.multiplyScalar(-1); // 不要生在主角臉上
    if (def.boss) pos.set(rand(-3, 3), 0, -7);
    if(maze?.walkCells){
      if(def.boss) pos.set(maze.boss.x,0,maze.boss.z);
      else if(hallArt?.spawnPoint){
        const entry=waveEntry ? hallArt.waveSpawnPoint : hallArt.spawnPoint;
        pos.copy(entry(hero.pos,maze,game.wave,def.radius,enemies));
      }else {
        const prog=hallArt?.progress;
        let cells=maze.walkCells.filter(p=>{const d=dist2d(p,hero.pos);return d>4.9&&d<11.3&&(!prog||prog.allows(p,game.wave));});
        if(!cells.length&&prog)cells=maze.walkCells.filter(p=>prog.allows(p,game.wave)&&dist2d(p,hero.pos)>3);
        if(cells.length){
          const k=enemies.length,c=cells[k%cells.length],twist=k*2.39996323;
          const spread=.52+(Math.floor(k/cells.length)%5)*.21;
          pos.set(c.x+Math.cos(twist)*spread,0,c.z+Math.sin(twist)*spread);
        }
      }
    }
  }
  if(maze?.nearestWalkable) pos.copy(maze.nearestWalkable(pos,def.radius));
  clampArena(pos, def.radius);
  visual.root.position.copy(pos);
  visual.root.visible = false;
  scene.add(visual.root);
  let bar = null;
  if (!def.boss) {
    bar = document.createElement('div');
    bar.className = 'ebar';
    bar.append(document.createElement('i'));
    bar.style.display = 'none';
    $('world-ui').append(bar);
  }
  let hpMult = game.rules.enemyHpMult || 1;
  if (game.rules.enemyHpMultWave0 && game.wave <= 0) hpMult = game.rules.enemyHpMultWave0;
  const maxHp = def.boss ? Math.round(def.hp * D().bossHp) : Math.max(1,Math.round(threeRush ? hordeHp(kind,def.hp/sizeHp,hpMult)*sizeHp : def.hp*hpMult));
  const e = { kind, def, visual, pos, floorAnchor: pos.clone(), y: 0, vy: 0, yaw: 0, hp: maxHp, maxHp, state: 'spawn', t: -delay, vel: new THREE.Vector3(), bar,
    cool: rand(0.6, 2.5), stun: 0, struck: false, shown: false, cds: {}, cast: null, haste: 0, fear: 0, fly: false, lineT: 0,
    shield: !!def.incubus, broken: new Set(), phase: 0, size,
    strideMode: null };
  enemies.push(e);
  return e;
}

function nextWave() {
  routeGuide = null;
  audio.sfx('wave');
  if(!rushRoute && hallArt?.objective)textIfChanged('quest-wave',t(stage().sub));
  game.wave++;
  const wave = game.waves[game.wave];
  // 最後一波（更多敵人）喊「狂潮來襲」，前面的報第幾波
  const rush = game.wave > 0 && game.wave === game.waves.length - 1 && (threeRush || game.waves.length > stage().waves.length);
  banner(rush ? t('狂潮來襲') : tf('第 {0} 波', game.wave + 1));
  // 怪的總數是關卡表的 crowd 倍；同時在場有上限，其餘排隊陸續補進來（清不完的感覺，但不會卡）
  const list = [];
  const surge = musouPreview && paintedWave();
  for (const [kind, n] of Object.entries(wave)) {
    const standard = Math.max(1,Math.round(n*CROWD.count*D().crowd*roundCrowd()*(game.rules.tutorial ? .5 : 1)));
    for(let k=0, count=musouWaveCount(standard,surge); k<count; k++)list.push(kind);
  }
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  game.queue = list;
  game.queueT = 0;
  if(rushRoute)textIfChanged('quest-wave',rushObjective());
}

// 打王時持續補一點小怪，讓玩家有東西打來集氣／集大招
const BOSS_FODDER_KIND = { 1: 'ganqiao', 2: 'ganqiao_mid', 3: 'kaban', 4: 'kaban' };
function feedBossFodder(dt) {
  if (!game.bossSpawned || game.phase !== 'playing') return;
  const boss = enemies.find((e) => e.def.boss && alive(e));
  if (!boss) return; // 王倒了就不再補，好讓關卡結算
  const base = Math.round(({ easy: 6, normal: 10, hell: 16 }[D().id] || 10) * roundCrowd());   // 同時在場的小怪數，遠少於一般波次，不會蓋過王
  const target = Math.min(hallArt?.capacity?.(game.wave)??Infinity,base + (game.desperate ? 8 : 0));                  // 危機時補更多，給割草回血的機會
  const fodder = enemies.filter((e) => !e.def.boss && e.state !== 'dead').length;
  game.bossFodderT -= dt;
  if (game.bossFodderT > 0 || fodder >= target) return;
  game.bossFodderT = rand(0.7, 1.4) * (game.desperate ? 0.4 : 1);
  const kind = boss.def.minion || BOSS_FODDER_KIND[stage().map] || 'ganqiao';
  spawnEnemy(kind);
}

// 一般波次的危機補兵（守關者戰由 feedBossFodder 處理）
function feedDesperation(dt) {
  if (!game.desperate || game.bossSpawned || game.phase !== 'playing') return;
  // Once the finite horde is exhausted, low HP must never hold the gate shut.
  if (rushRoute && !game.queue.length) return;
  const mobs = enemies.filter((e) => !e.def.boss && e.state !== 'dead').length;
  game.despT = (game.despT || 0) - dt;
  if (game.despT > 0 || mobs >= Math.min(12,hallArt?.capacity?.(game.wave)??12)) return;
  game.despT = rand(0.4, 0.8);
  spawnEnemy(BOSS_FODDER_KIND[stage().map] || 'ganqiao');
}

function paintedWave(){return !!hallArt?.waveSpawnPoint && !game.rules.tutorial && !game.bossSpawned;}
function feedQueue(dt) {
  if (!game.queue.length || game.walkTest) return; // QA walk test: no spawns, waves never end
  game.queueT -= dt;
  if (game.queueT > 0) return;
  const waveEntry=paintedWave(), surge=musouPreview && waveEntry;
  const onField=enemies.reduce((n,e)=>n+(e.state!=='dead'&&!e.def.boss ? e.def.bulk??1 : 0),0);
  const capacity=waveEntry ? hallArt.waveCapacity(game.wave,maze) : 0;
  const supply=waveEntry ? (surge ? musouWaveSupply(capacity,CROWD.paintedCap,D().cap,waveLoad.limited,onField) :
    waveSupply(capacity,CROWD.paintedCap,D().cap,waveLoad.limited)) : null;
  const roomCap=supply?.cap ?? hallArt?.capacity?.(game.wave);
  game.queueT=supply?.interval ?? (hallArt?.capacity ? .28 : .04);
  const cap=Math.min(roomCap??Infinity,Math.round(CROWD.cap*D().cap*roundCrowd()));
  const squad=supply?.batch ?? (hallArt?.capacity ? 3 : 6);
  let budget=Math.min(squad,Math.floor(cap-onField),game.queue.length), anchor=null;
  while(budget-->0){
    const p=surge && !waveLoad.limited && anchor ? musouSquadPoint(maze,hero.pos,anchor,enemies,
      pos=>hallArt.progress?.allows(pos,game.wave)??true) : null;
    const e=spawnEnemy(game.queue.shift(),p?new THREE.Vector3(p.x,0,p.z):null,0,waveEntry);
    anchor ||= e.pos;
  }
}

// 沿用各關原有配樂規則，讓登場對話／過場先播守關者原曲。
function bossBgm(entrance = false) {
  // 使用者指定：冠老闆登場沿用頂樓辦公室原曲，戰鬥配樂規則不變。
  if (entrance && stage().boss === 'guan' && audio.tracks.bgm_stage_3_5) return 'bgm_stage_3_5';
  const own = `bgm_stage_${stage().id.replace('-', '_')}`;
  const shadowFight = ['nightmare', 'hell', 'incubus'].includes(stage().boss);
  if (audio.tracks[own] && (!stage().waves.length || shadowFight)) return own;
  const specific = `bgm_boss_${stage().boss}`;
  return audio.tracks[specific] ? specific : 'bgm_boss';
}
function startBossIntro() {
  routeGuide = null;
  routeRibbon?.update(null,0,true);
  if (['nightmare', 'hell', 'incubus'].includes(stage().boss)) warmCharacterTitles('nightmare');
  if(guest())heroSay(hero.character==='angel'?'排場這麼大，是怕大家不知道你欠罵？':'你也要我忍一下？我已經忍夠了。',3);
  const names=(BOSS_GROUPS[stage().boss]||[stage().boss]).map(k=>t(BOSSES[k]?.name||k)).join(t('＋'));
  const encounter=guest()?[[names,'這裡不是你該來的地方。'],[ROSTER[hero.character].name,hero.character==='angel'?'排場這麼大，是怕大家不知道你欠罵？':stage().boss==='nightmare'?'原來從外面看，我一直都是這個樣子……。':'你也要我忍一下？我已經忍夠了。'],[supportName(),hero.character==='angel'?'放心，我會接住妳。':'這次，你可以自己決定要不要忍。']]:stage().bossIntro;
  runDialog(encounter, spawnBoss);
  if (dialog) setBgm(bossBgm(true));
}
function spawnBoss() {
  const key = stage().boss;
  game.phase = 'cinematic';
  setBgm(bossBgm(true));
  cinematics.boss(BOSS_GROUPS[key] || [key], () => {
    input.takeActions(); game.phase = 'playing'; spawnBossActual();
  });
}
const updateBossHealth=(()=>{
 const box=$('boss-bar');
 const cells=Array.from(box.querySelectorAll('.boss-meter'),el=>({el,name:el.querySelector('.boss-meter-name'),meter:el.querySelector('.bar')}));
 return ()=>{
  if(box.hidden)return;
  const list=game.bossActors||enemies.filter(e=>e.def.boss).slice(0,2);
  const rows=bossHealthRows(list,game.awakened);
  if(!rows.length)return;
  box.classList.toggle('boss-split',rows.length>1);
  for(let i=0;i<cells.length;i++){
   const row=rows[i],{el,name,meter}=cells[i];
   if(el.hidden===Boolean(row))el.hidden=!row;
   if(!row)continue;
   const boss=t(BOSSES[row.kind]?.name||row.kind);
   const label=row.phase?boss+' · '+(row.phase===1?tr('第一階段','Phase I','第1形態'):tr('第二階段','Phase II','第2形態')):boss;
   if(name.textContent!==label)name.textContent=label;
   el.classList.toggle('inactive',!row.active);
   const phase=row.phase?String(row.phase):'';
   const phaseChanged=(el.dataset.bossPhase||'')!==phase;
   if(phase&&phaseChanged)el.dataset.bossPhase=phase;
   if(!phase&&el.dataset.bossPhase)delete el.dataset.bossPhase;
   const pc=Math.round(row.fill*100);
   if(meter.getAttribute('aria-valuenow')!==String(pc))meter.setAttribute('aria-valuenow',String(pc));
   setHealthCharge(meter,row.fill,phaseChanged);
  }
 };
})();
// Use the same projected points for an establishing shot and the subsequent enemy spawn.
function bossPosition(kinds,index){
  const anchor=maze?.boss||{x:0,z:-7};
  const p=new THREE.Vector3(anchor.x+(index-(kinds.length-1)/2)*2.8,0,anchor.z);
  return maze?.nearestWalkable ? maze.nearestWalkable(p,BOSSES[kinds[index]].radius) : p;
}
const locationCamera=new THREE.PerspectiveCamera();
const locationFocus=new THREE.Vector3(),locationOffset=new THREE.Vector3(),locationTarget=new THREE.Vector3();
function renderLocation(mode,index,travel){
  if(!hero.visual||!maze||!sun)return false;
  const kinds=BOSS_GROUPS[stage().boss]||[stage().boss];
  const target=mode==='defeat'?hero.pos:mode==='boss'?bossPosition(kinds,index):
    game.bossActors?.[index]?.pos||maze.boss||hero.pos;
  locationFocus.copy(hero.pos).lerp(locationTarget.set(target.x,0,target.z),travel);
  locationCamera.copy(camera,false);
  locationOffset.copy(camera.position).sub(camTarget);
  if(mode==='defeat')locationOffset.multiplyScalar(1-.12*travel);
  locationCamera.position.copy(locationFocus).add(locationOffset);
  locationCamera.lookAt(locationFocus.x,locationFocus.y+.45,locationFocus.z);
  locationCamera.updateMatrixWorld();renderer.render(scene,locationCamera);
  return true;
}
function spawnBossActual() {
  game.bossSpawned = true;
  const key = stage().boss;
  const kinds = BOSS_GROUPS[key] || [key];
  game.bossKinds = kinds; // 記下目前守關者，供切語系時重算名牌
  game.bossActors=kinds.map((k,i)=>spawnEnemy(k,bossPosition(kinds,i)));
  const names = kinds.map((k) => t(BOSSES[k].name)).join(t('＋'));
  banner('危機襲來');
  audio.sfx('boss_appear'); // 守關者登場音效
  $('boss-bar').hidden = false;
  updateBossHealth();
  positionCoach();
  $('quest-wave').textContent = tf('打倒{0}', names);
  setBgm(bossBgm());
  if (stage().boss === 'incubus') say('shield', true);
}

function endTransformIfDead() {
  // 變身中血量歸零：先解除變身並留 1 滴血，變身本身就是一層保護
  hero.hp = 1;
  hero.invuln = Math.max(hero.invuln, 1.2);
  if (beam) endUlt();
  revert();
}

function hurtHero(amount, opts = {}) {
  if (hero.invuln > 0 || hero.state === 'dead' || hero.state === 'transforming' || game.phase !== 'playing') return;
  const dmg = Math.round(amount * rand(0.9, 1.1) * stats().hurtMult * boon.hurt * D().hurt * (game.bossSpawned ? D().bossHurt : 1));
  hero.hp -= dmg;bond.add('hurt');
  hero.invuln = 0.4;
  hero.visual.flash();
  const direction = opts.direction || (opts.from && hero.pos.clone().sub(opts.from));
  if (direction) {
    const length = Math.hypot(direction.x,direction.z);
    if (length>.001) {
      const sin=Math.sin(hero.yaw), cos=Math.cos(hero.yaw);
      hero.visual.recoil?.((direction.x*cos-direction.z*sin)/length,(direction.x*sin+direction.z*cos)/length,.30);
    }
  }
  popup(hero.pos, 2.2, `-${dmg}`, 'hurt');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  game.shake = Math.max(game.shake,reducedMotion?0:Math.min(.65,.35+dmg/hero.maxHp));
  game.hitstop=Math.max(game.hitstop,.065);
  if(dmg>0){
    clearTimeout(portraitHurtTimer);$('portrait').classList.add('hurt');
    portraitHurtTimer=setTimeout(()=>$('portrait').classList.remove('hurt'),700);
    const feedback=$('hit-feedback');feedback.classList.remove('hit');void feedback.offsetWidth;feedback.classList.add('hit');
  }
  audio.sfx('hurt');
  if(guest()&&game.time>=(hero.guestHurtAt||0)){hero.guestHurtAt=game.time+5;heroSay(hero.character==='angel'?'喂！翅膀很貴耶！':'你看，果然沒人在乎我。');}
  tauntFrom(TAUNTS_HIT, 0.6);
  game.combo = 0;
  if (hero.form !== 'brave') addCourage(GAUGE.courageHurt);
  if(!(guest()&&hero.guestBurstT>0))hero.guilt = Math.min(hero.guiltMax,hero.guilt+(dmg / hero.maxHp) * 100 * GAUGE.guiltPerHpPct + (opts.guilt || 0));
  if (game.final) hero.guilt = 0; // 終章最後一段不再累積罪惡感
  // 上班族被打會自動回話，取代學生時的「沒關係」
  if (hero.form === 'worker') popup(hero.pos, 2.9, ['好的。', '收到。', '沒問題。'][Math.floor(Math.random() * 3)], 'guard');
  hero.hurtStreak++; hero.hurtStreakT = 3;
  if (hero.hurtStreak >= 3) { say('hurt3'); hero.hurtStreak = 0; }
  else if (hero.guilt >= hero.guiltMax * GAUGE.guiltHesitate && hero.guilt < hero.guiltMax) say('guilt');

  if (hero.hp <= 0) {
    if (hero.form === 'brave'&&!guest()) { endTransformIfDead(); return; }
    if (!guest() && !hero.usedClutch && canTransform() && hero.guilt >= hero.guiltMax * GAUGE.clutchAt) {
      // 保險一：不甘心
      hero.usedClutch = true;
      hero.hp = 1;
      guiltBurst();
      say('clutch', true);
      return;
    }
    if (game.rescues > 0) {
      // 保險二：小天使救援。每關有幾次額度，抓到俊熊可以加
      game.rescues--;
      if(angel.visual?.actions?.rescue)angel.visual.play('rescue',.64);
      hero.hp = hero.maxHp * 0.45;
      hero.invuln = 2.5;
      hero.debuff = {};
      popup(hero.pos, 3.4, guest()?tf('{0}救援！剩 {1} 次',t(supportName()),game.rescues):tf('小天使救援！剩 {0} 次', game.rescues), 'good');
      fx.ring(hero.pos, 0.5, 7, guest()?0xcaff70:0xf48fc6, 0.5);
      fx.pillar(hero.pos, 1.2, 10, guest()?0xffed8a:0xffc4e3, 0.6);
      areaStrike(hero.pos, 6, 0.2, { kb: 14, launch: 4 });
      if(guest()){hero.state='free';hero.kb.set(0,0,0);hero.stunT=hero.slowT=hero.silenceT=0;rescueSpeech();}else say(game.rescues > 0 ? 'revive' : 'reviveLast', true);
      audio.sfx('revive');
      return;
    }
    hero.state = 'dead';
    hero.t = 0;
    hero.visual.play('die', 1.0);
    endGame(false);
    return;
  }
  if (hero.guilt >= hero.guiltMax) guiltBurst();
  else playBraveCue('hit');
}

function enemyImpact(e,kind,from,fist,src){
  if(game.time<(e.nextHitSparkAt||0))return;
  const y=fist ? THREE.MathUtils.clamp(fist.y,e.y+e.def.height*.28,e.y+e.def.height*.88) : e.y+Math.max(.6,e.def.height*.65);
  let surfaceX=e.pos.x, surfaceZ=e.pos.z;
  if (fist) {
    const dx=fist.x-e.pos.x, dz=fist.z-e.pos.z;
    const k=Math.min(1,e.def.radius/Math.max(.001,Math.hypot(dx,dz)));
    surfaceX+=dx*k; surfaceZ+=dz*k;
  }
  const cam=camera.position,dx=cam.x-e.pos.x,dy=cam.y-y,dz=cam.z-e.pos.z;
  // Pull the sprite to the visible surface without changing its screen-space hit location.
  const shift=Math.max(.58,(e.def.radius||.6)*.94)/(Math.hypot(dx,dy,dz)||1);
  let aimX=0,aimY=0;
  if(kind!=='light'||fist){
    const source=screenPos(from||hero.pos,y),target=screenPos(e.pos,y);
    aimX=target.x-source.x;aimY=target.y-source.y;
  }
  if (glow && ['skill1', 'skill2', 'skill3', 'ult'].includes(hero.state)) { glow.strike({x:surfaceX,z:surfaceZ}, y, forward(hero.yaw), hero.state === 'ult' ? 'light' : 'heavy', false, enemies.length >= 24, hero.state); e.nextHitSparkAt=game.time+.08; return; }
  if (glow && kind !== 'guard' && guest() && ['skill1', 'skill2', 'skill3', 'ult'].includes(src)) { glow.strike({x:surfaceX,z:surfaceZ}, y, forward(hero.yaw), src === 'ult' ? 'light' : 'heavy', false, enemies.length >= 24, src); e.nextHitSparkAt=game.time+.08; return; }
  fx.hitSpark({x:surfaceX+dx*shift,z:surfaceZ+dz*shift},y+dy*shift,kind,aimX,aimY,e.def.boss,enemies.length>=36||crowdResolution.scale<1,Boolean(fist),
    hero.character==='nightmare'?'shadowPunch':hero.form==='brave'?'power':'jab');
  e.nextHitSparkAt=game.time+.08;
}

// 回傳 { hit, killed, crit }
function damageEnemy(e, mult, o = {}) {
  if (!alive(e) || e.fly) return null;
  if (e.untouchable) return { killed: false, crit: false, damaged: false }; // 終章最後一段：打不到，但出手仍然算數
  if (e.castInvuln) { enemyImpact(e,'guard',o.from);audio.sfx('guard'); return { killed: false, crit: false, damaged: false }; } // 放超惡夢波時無敵
  if (e.shield) {
    enemyImpact(e,'guard',o.from);audio.sfx('guard');
    // 夢魘超人只會擋：要用三個小招各破一次
    if (['skill1', 'skill2', 'skill3'].includes(o.src) && !e.broken.has(o.src)) {
      e.broken.add(o.src); audio.sfx('mask_off');
      popup(e.pos, e.def.height + 0.6, tf('破防 {0}/3', e.broken.size), 'good');
      fx.ring(e.pos, 0.5, 4, 0x9be564, 0.4);
      if (e.broken.size >= 3) { e.shield = false; popup(e.pos, e.def.height + 1.2, '……有點痛。', 'shout',e.kind); game.shake = 0.6; }
    } else if (e.lineT <= 0) { e.lineT = 1.5; popup(e.pos, e.def.height + 0.4, '何必呢。', 'guard'); }
    return { killed: false, crit: false, damaged: false };
  }
  const crit = Math.random() < HERO.critRate;
  let dmg = stats().atk * mult * rand(0.9, 1.1) * (crit ? HERO.critMult : 1) * (hasDebuff('weak') ? 0.6 : 1);
  dmg*=musouDamageScale(musouPreview&&!game.rules.tutorial&&!game.final,e.def,o,hero.form);
  if (hero.character === 'angel' && e.def.boss) dmg *= 1.35; // Angel boss-only balance; keep all boss phase rules below.
  if(godMode())dmg/=2; // 天下無敵：承傷由1/3提高至1/2，相較上一版增加50%。
  if (e.def.boss && game.pressure) dmg *= PRESSURE_DAMAGE;
  const guarded = e.def.armored && e.y === 0 && e.stun <= 0 && !e.ail?.open && (e.state === 'chase' || e.state === 'spawn');
  if (guarded) {dmg *= 0.35;audio.sfx('guard');} // 假森：平常打不動，出手後或被打飛時才打得痛
  dmg *= (game.counterT>0?1.5:game.combo>=20?1.25:1)*ailHurt(e);
  dmg = Math.round(dmg);
  if (e.def.incubus && !game.final) {
    // 套用反擊／連擊倍率後仍保留轉場門檻，避免重擊跳過最終收尾。
    const phaseFloor=game.awakened?Math.floor(e.maxHp*.1)+1:Math.ceil(e.maxHp*.6);
    dmg=Math.min(dmg,Math.max(0,e.hp-phaseFloor));
  }
  e.hp -= dmg;
  if(dmg>0)enemyImpact(e,guarded?'guard':game.counterT>0?'counter':crit||mult>=1.8?'heavy':'light',o.from,o.fist,o.src);
  if (!o.fist || guarded) e.visual.flash(Boolean(o.fist));
  popup(e.pos, e.def.height + e.y, guarded ? tf('擋 {0}', dmg) : `-${dmg}`, guarded ? 'guard' : crit ? 'crit' : '');
  const from = o.from || hero.pos;
  tmp.set(e.pos.x - from.x, 0, e.pos.z - from.z);
  if (tmp.lengthSq() < .01) {
    if (o.fist) tmp.set(Math.sin(hero.yaw),0,Math.cos(hero.yaw));
    else tmp.set(rand(-1, 1), 0, rand(-1, 1));
  }
  tmp.normalize();
  // The shoulder-to-target line provides the shove; the travelling fist supplies
  // its sideways component. Off-centre contact also turns the struck flank away.
  if (o.swing) tmp.addScaledVector(o.swing,.75).normalize();
  if (dmg > 0 && (e.hp > 0 || o.fist)) {
    const facing=e.visual.root.rotation.y, cos=Math.cos(facing), sin=Math.sin(facing);
    const localX=tmp.x*cos-tmp.z*sin, localZ=tmp.x*sin+tmp.z*cos;
    const punchStrength = hero.form==='brave' ? .66 : .46;
    const strength = guarded ? .10 : e.def.boss ? .15 : o.fist ? punchStrength : (crit || o.launch) ? .32 : .22;
    const torque = o.fist ? ((o.fist.z-e.pos.z)*tmp.x-(o.fist.x-e.pos.x)*tmp.z)/e.def.radius : 0;
    e.visual.recoil?.(localX,localZ,strength,THREE.MathUtils.clamp(torque,-1,1),!!o.fist);
    if (o.fist && e.hp<=0 && !e.def.boss && !e.fly) e.tumbleAxis=new THREE.Vector3(localZ,0,-localX);
  }
  if (!e.def.boss) {
    e.vel.addScaledVector(tmp, o.kb || 0);
    if (o.launch && !guarded) {e.vy = Math.max(e.vy, o.launch);audio.sfx(e.def.armored?'mask_off':'enemy_fly');}
    if (o.stun) e.stun = Math.max(e.stun, o.stun);
  }
  const killed = e.hp <= 0;
  if (o.ail && !killed) afflict(e, o.ail, o.linger);
  if (killed) {
    e.state = 'dead';
    updateLockMarker(0); // Release the killed target in the damage event, even during hitstop.
    if(!e.def.boss)audio.sfx('enemy_down');
    e.t = 0;
    e.visual.play('die', 0.8);
    if (e.bar) e.bar.remove();if(e.controlBadge)e.controlBadge.remove();
    game.kills++;fieldItems?.onKill(e);
    if (!e.def.boss && TAUNTS_BEG[e.kind] && taunt.begT <= 0 && Math.random() < 0.3) { taunt.begT = 1.4; popup(e.pos, e.def.height + 0.6 + e.y, pickLine(TAUNTS_BEG[e.kind]), 'beg'); }
    if (!e.def.boss) { e.vel.addScaledVector(tmp, 6); e.vy = Math.max(e.vy, 6 + (o.launch || 0) * 0.5); // 被打倒的怪飛出去
      if (game.desperate) { hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.045); fx.ring(e.pos, 0.3, 2.2, 0x7dff9a, 0.4); } } // 危機時割草回血
    else { fx.ring(e.pos, 1, 14, 0xffb347, 0.9); fx.burst(e.pos, 0xffb347, 50, 13, 2, 0.4); game.shake = 0.9; playBossKO(); }
  } else if (!e.def.boss && !guarded && e.state !== 'spawn') {
    e.state = 'stagger';
    e.t = 0;
    e.visual.play(e.stun > 0 ? 'stun' : 'hit', 0.25);
  }
  if(hero.character==='angel'&&o.src==='skill1'&&dmg>0&&!guarded)e.guestKnockT=.8;
  return { killed, crit, damaged: dmg > 0 && !guarded };
}

function tally(results, heavy, quiet) {
  const hits = results.filter(Boolean);
  if (!hits.length) return 0;
  const killed = hits.filter((r) => r.killed).length;
  const crit = hits.some((r) => r.crit);
  onHit(hits.length, killed);
  // 超勇氣波持續命中（quiet）不逐 tick 播拳擊音、也不每 tick 頓幀，避免吵雜與卡頓；聲音由 beam_loop 與節流的 beam_hit 擔當
  if (!quiet && hits.some(r => r.damaged)) {
    game.hitstop = Math.max(game.hitstop, heavy || crit ? 0.07 : 0.035);
    audio.sfx(heavy || crit ? 'crit' : 'hit');
  }
  if (feel) jolt(quiet ? 'tick' : heavy || crit ? 'heavy' : 'light'); else game.shake = Math.max(game.shake, heavy ? 0.4 : 0.15);
  return hits.length;
}

// 扇形判定（arc 接近 2π 時等於圓形）
function arcStrike(center, yaw, range, arc, mult, o = {}) {
  const f = forward(yaw);
  const res = [];
  for (const e of enemies) {
    if (!alive(e)) continue;
    const dx = e.pos.x - center.x, dz = e.pos.z - center.z;
    const d = Math.hypot(dx, dz);
    if (d > range + e.def.radius) continue;
    if (arc < Math.PI * 1.9 && d > 0.6) {
      const ang = Math.acos(THREE.MathUtils.clamp((dx * f.x + dz * f.z) / d, -1, 1));
      if (ang > arc / 2 + Math.atan2(e.def.radius, d)) continue;
    }
    res.push(damageEnemy(e, mult, { from: center, ...o }));
  }
  return tally(res, o.heavy);
}
const areaStrike = (center, radius, mult, o = {}) => arcStrike(center, 0, radius, Math.PI * 2, mult, o);

// 直線判定：從 a 到 b、寬度 width 的帶狀範圍。skip 可排除已命中的怪
function lineStrike(a, b, width, mult, o = {}, skip = null) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1;
  const res = [];
  for (const e of enemies) {
    if (!alive(e) || (skip && skip.has(e))) continue;
    const along=((e.pos.x-a.x)*dx+(e.pos.z-a.z)*dz)/len2;
    if(o.forwardOnly&&(along<0||along>1))continue;
    const t = THREE.MathUtils.clamp(along, 0, 1);
    const px = a.x + dx * t, pz = a.z + dz * t;
    if (Math.hypot(e.pos.x - px, e.pos.z - pz) > width / 2 + e.def.radius) continue;
    if (skip) skip.add(e);
    res.push(damageEnemy(e, mult, { from: a, ...o }));
  }
  return tally(res, o.heavy, o.quiet);
}

// ---------- 嘲諷 ----------
// 怪會輪流用賤賤的話嘲諷主角：一次只有一隻開口、每句之間有間隔、同一句短時間內不重複。
// 主角變身後，小怪的台詞會從囂張變成卑微。
const TAUNTS = {
  ganqiao: ['就這？', '打不到～打不到～', '你出拳像在趕蚊子', '回去睡啦', '我阿嬤閃得比你快', '欸他在喘耶', '手痠了齁', '這拳有吃飯嗎', '好了啦可以放棄了', '你期中考準備了嗎？', '再練十年啦', '廢物～', '你是不是在放水？喔沒有，這就是全力', '看他那個認真的臉，好好笑', '加油喔（敷衍）', '打這麼慢是在等誰', '你剛剛那下是在按摩嗎', '同學，動作不標準喔'],
  ganqiao_mid: ['你也只敢打我們', '回去又要一個人生悶氣了齁', '有種去跟本人講啊', '……（嘆氣，很大聲）', '這口氣你吞得下去的啦', '……（翻譯：遜）', '……！（翻譯：就這？）', '嗯？有人打我嗎', '吞下去啊，你不是很會吞', '……（鄙視的眼神）', '講啊，你不是有話要講', '又不敢講了齁', '悶著吧，習慣就好'],
  folaidi: ['再睡五分鐘啦～', '這麼拚幹嘛，明天再打', '你鬧鐘響了喔，按掉按掉', '打我？你醒了我就不見了，白打', '報告寫了沒？', '你眼袋好重喔', '躺著不是比較舒服嗎', '明天的你會感謝現在偷懶的你', '我在夢裡等你很久了', '欸你今天是不是又遲到', '這麼努力要給誰看'],
  jiasen: ['我很兇喔（抖）', '怕了吧！……怕了嗎？', '吼～～（小聲）', '面具很貴不要打臉', '不要看我裡面', '我、我可是恐怖片主角', '你小時候看到我會哭的', '我今天狀態不好而已', '有種你不要閃', '嚇到了吧（自己先嚇到）'],
  kaban: ['這個今天要喔', '你要下班？真好，我沒有', '加一下班啦，又不會死', '打卡了沒？', '老闆在看喔', '我也不想這樣，但我有房貸', '這個很急，那個也很急', '你走了誰來做', '年輕人肝很新鮮嘛', '假日可以聯絡你吧？', '辛苦了（沒有加班費）'],
  jiamang: ['我很忙不要吵', '這不是我的業務範圍', '當初是你提的', '我再確認一下（不會確認）', '鍋給你，接好', '已讀', '我手上三個案子耶', '這個要問你主管', '我有 cc 你啊', '你自己沒看信', '我只是轉達'],
};
// 主角變身後，小怪改講這些
const TAUNTS_SCARED = ['等一下等一下', '我只是路過', '大哥我錯了', '剛剛那句是牠講的不是我', '有話好說', '我有小孩（沒有）', '可以用講的嗎', '我今天其實請假', '不公平啦，換衣服犯規', '我要回家了', '欸欸欸他看這邊了', '剛剛是開玩笑的啦', '我其實很尊敬你'];
// 主角被打中時，附近的怪補一句
const TAUNTS_HIT = ['哈哈哈', '痛齁', '就說打不到嘛', '中了中了', '再來一下', '臉接得很準喔', '欸他是不是要哭了', '好可憐喔（笑）'];
// 小怪被打倒時偶爾講一句（取自腳本附錄 B）
const TAUNTS_BEG = {
  ganqiao: ['我只是嘴巴壞！', '你打人就有禮貌嗎！'],
  ganqiao_mid: ['我沒有生氣！！', '……！！'],
  folaidi: ['再讓我躺五分鐘～', '是你自己按掉鬧鐘的！'],
  jiasen: ['不要拿我面具！', '我裡面是棉花，不要打！'],
  kaban: ['我也想下班啦～', '你先走我才能走～'],
  jiamang: ['我很忙！我真的很忙！', '螢幕沒開是省電！'],
};
// 主角也會頂嘴。括號是心裡話
const HERO_BACK = ['（真想變成勇氣超人揍你……）', '你才廢物！', '吵死了！', '等我變身你就知道。', '我有在準備期中考啦！', '（忍住……先記起來。）', '一個一個來好不好！', '嘴巴這麼壞，你媽知道嗎。'];
const HERO_BACK_BRAVE = ['剛剛誰說我廢物？', '再講一次？', '現在知道怕了？', '排好隊，一個一個來。', '剛剛不是很會講嗎。'];
const HERO_BACK_ANGEL = ['（真想變成勇氣超人揍妳……）', '妳到底是哪一邊的！', '我聽得到好嗎。', '（忍住。她會飛，我追不到。）', '……等我集滿再跟妳算。', '妳行妳來啊！'];
const taunt = { t: 2.5, recent: [], last: null, begT: 0, backT: 3 };
function heroSay(text, dur = 1.8) {
  if (hero.sayEl) hero.sayEl.remove();
  const el = document.createElement('div');
  el.className = 'taunt hero';
  setSystemArt(el, text);
  if(!el.classList.contains('has-word-art'))applyCharacterSpeech(el,hero.character||'brave');
  $('world-ui').append(el);
  hero.sayEl = el; hero.sayRaw = text; hero.sayT = dur;
}

function pickLine(pool) {
  // 先挑最近沒講過的；句子不夠用時，至少不跟畫面上正在講的重複
  const showing = enemies.filter((e) => e.sayEl).map((e) => e.sayRaw);
  let fresh = pool.filter((l) => !taunt.recent.includes(l) && !showing.includes(l));
  if (!fresh.length) fresh = pool.filter((l) => !showing.includes(l));
  if (!fresh.length) fresh = pool;
  const line = fresh[Math.floor(Math.random() * fresh.length)];
  taunt.recent.push(line);
  if (taunt.recent.length > 10) taunt.recent.shift(); // 最近講過的十句不重複
  return line;
}

function enemySay(e, text, dur = 2.0) {
  if (e.sayEl) e.sayEl.remove();
  const el = document.createElement('div');
  el.className = `taunt ${hero.form === 'brave' && !e.def.boss ? 'scared' : ''}`;
  setSystemArt(el, text);
  $('world-ui').append(el);
  e.sayEl = el;
  e.sayRaw = text;
  e.sayT = dur;
  taunt.last = e;
}

// Screen boxes already taken by bubbles and the hero; a new speaker must avoid them.
// The angel's support bubble carries tutorial and story hints, so taunts always yield to it.
function angelBox() {
  const b = $('angel-bubble');
  return !b.hidden && b.getClientRects().length ? b.getBoundingClientRect() : null;
}
function speechRoom() {
  const occupied = [];
  const angelRect = angelBox(); if (angelRect) occupied.push(angelRect);
  for (const e of enemies) if (e.sayEl) occupied.push(e.sayEl.getBoundingClientRect());
  if (hero.sayEl) occupied.push(hero.sayEl.getBoundingClientRect());
  for (const b of document.querySelectorAll('#world-ui .battle-shout')) occupied.push(b.getBoundingClientRect());
  return { occupied, hero: heroRect(screenPos(hero.pos, 0), screenPos(hero.pos, 2.2)) };
}
const roomFor = (e, room) => speechSlotFree(screenPos(e.pos, e.def.height + 0.9 + e.y), room.occupied, room.hero);

function onScreen(e) { const p = screenPos(e.pos, e.def.height); return p.visible && p.x > 60 && p.x < innerWidth - 60 && p.y > 70 && p.y < innerHeight - 40; }

function updateTaunts(dt) {
  let talking = 0;
  const placed = [];
  const angelRect = angelBox(); if (angelRect) placed.push(angelRect);
  const heroBox = heroRect(screenPos(hero.pos, 0), screenPos(hero.pos, 2.2));
  for (const e of enemies) {
    if (!e.sayEl) continue;
    e.sayT -= dt;
    const p = screenPos(e.pos, e.def.height + 0.9 + e.y);
    if (e.sayT <= 0 || e.state === 'dead' || !p.visible) { e.sayEl.remove(); e.sayEl = null; continue; }
    talking++;
    placeSpeech(e.sayEl, p);
    // Speakers keep moving; a bubble that drifts onto the hero or another bubble ends early.
    const box = { w: e.sayEl.offsetWidth, h: e.sayEl.offsetHeight };
    if (!speechSlotFree(p, placed, heroBox, box)) { e.sayEl.remove(); e.sayEl = null; talking--; }
    else placed.push(bubbleRect(p, box));
  }
  if (hero.sayEl) {
    hero.sayT -= dt;
    const p = screenPos(hero.pos, 2.9);
    if (hero.sayT <= 0 || game.phase !== 'playing') { hero.sayEl.remove(); hero.sayEl = null; }
    else { placeSpeech(hero.sayEl, p); }
  }
  if (hero.sayNext && (hero.sayNext.t -= dt) <= 0) { heroSay(hero.sayNext.text); hero.sayNext = null; }
  taunt.backT -= dt;
  taunt.begT -= dt;
  taunt.t -= dt;
  if (taunt.t > 0 || talking >= D().bubbles || game.phase !== 'playing') return; // 同時開口的上限看難度
  taunt.t = rand(0.55, 1.1) * D().tauntGap;                                          // 每句之間的間隔
  const room = speechRoom();
  const pool = enemies.filter((e) => alive(e) && e !== taunt.last && !e.sayEl && e.y === 0 && !e.def.boss && TAUNTS[e.kind] && dist2d(e.pos, hero.pos) < 18 && onScreen(e) && roomFor(e, room));
  if (!pool.length) return;
  const e = pool[Math.floor(Math.random() * pool.length)];
  enemySay(e, pickLine(hero.form === 'brave' ? TAUNTS_SCARED : TAUNTS[e.kind]));
  // 被嗆了幾句之後，主角偶爾回嘴
  if (taunt.backT <= 0 && !hero.sayEl && Math.random() < 0.3) {
    taunt.backT = rand(4, 7);
    const back = guest()?(hero.character==='angel'?pickLine(['嘴這麼忙，腳倒是跑快點啊。','你們一起上，省得我重複罵。','別誤會，我對你沒有期待。']):pickLine(['我已經很努力了，你還想怎樣？','這都是你逼我的。','忍一下，很快就過去了。'])):pickLine(hero.form === 'brave' ? HERO_BACK_BRAVE : HERO_BACK);
    hero.sayNext = { text: back, t: 0.6 };
  }
}

// 事件觸發的嘲諷：找一隻附近、沒在講話的怪來講
function tauntFrom(lines, chance = 1) {
  if (Math.random() > chance) return;
  const room = speechRoom();
  const pool = enemies.filter((e) => alive(e) && !e.sayEl && !e.def.boss && e.y === 0 && dist2d(e.pos, hero.pos) < 12 && roomFor(e, room));
  if (pool.length) { enemySay(pool[Math.floor(Math.random() * pool.length)], pickLine(lines)); taunt.t = Math.max(taunt.t, 0.7); }
}

// 讓主角受到擊退、定身、緩速、封招
const knockHero = (from, power) => { tmp.set(hero.pos.x - from.x, 0, hero.pos.z - from.z).normalize(); hero.kb.addScaledVector(tmp, power); };
function stunHero(sec, text) {
  if (hero.form === 'brave' || hero.invuln > 0 || hero.state === 'transforming') return false;
  hero.stunT = sec;
  hero.state = 'free';
  if (text) popup(hero.pos, 2.8, text, 'hurt');
  return true;
}
const bossArtHeight=e=>e.def.height*e.size*(e.def.incubus&&game.awakened?1.2:1);
const bossLine = (e, i) => popup(e.pos, bossArtHeight(e) + 0.5, e.def.lines[i === undefined ? Math.floor(Math.random() * e.def.lines.length) : i % e.def.lines.length], 'shout',e.kind);
function boomAt(pos, r, color=0xff9b50) {
  audio.sfx('boss_slam');
  fx.releaseWave(pos,r,color,.53);
  fx.groundFracture(pos,r,color,0,reducedBattleMotion.matches);
  if(!reducedBattleMotion.matches)fx.burst(pos,color,10,7,.34,.18);
  game.shake = Math.max(game.shake, 0.6);
}
function disposeShot(mesh){if(mesh.name==='Dragon breath')disposeBreath(mesh);else if(mesh.isSprite){disposeProjectileMaterial(mesh.material);mesh.removeFromParent();}else disposeOwned(mesh);}
function hostileShot(from, yaw, o = {}) {
  if(o.pan)audio.sfx('pan_fly');
  const r = o.radius || 0.3;
  const mesh = o.breath !== undefined ? breathShot(r,yaw,o.breath) : o.pan ? buildJiamangPan(THREE,r*.95) : o.word ? bossNext.word(o.word) : o.pua !== undefined ? createPuaProjectile(o.pua) : new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: o.color || 0xff5a4f }));
  mesh.position.set(from.x, 1.2, from.z);
  if(o.pan){mesh.rotation.x=.23;mesh.rotation.y=yaw;}
  scene.add(mesh);
  const vel=forward(yaw).multiplyScalar(o.speed||11);
  shots.push({ mesh, vel, life: o.life || 2.4, radius: r + 0.3, dmg: o.dmg || 80, hostile: true, owner:o.owner, thrower:o.thrower, pan: o.pan, silence: o.silence });
  if(!o.word&&o.pua===undefined&&o.breath===undefined)fx.projectileWake(mesh,vel,Math.max(r,.38),o.pan?0xffae67:(o.color||0xff5a4f));
}
function addHazard(type, pos, r, warn, life) {
  const color = { fire: 0x9b3bd6, meeting: 0x8a8f96, pie: 0xffd98a }[type];
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(pos.x, 0.06, pos.z);
  scene.add(mesh);
  if(warn>0){fx.telegraph(pos,r,warn,color);mesh.visible=false;}
  hazards.push({ type, color, pos: pos.clone(), r, warn, life, t: 0, tick: 0, mesh });
}

// 守關者的招式庫。start 在出招瞬間呼叫；update 每幀呼叫，回傳 true 表示這招結束。
// range／minRange 是與主角距離的條件，cd 是這招的冷卻。
const nightmareBossSkills=createNightmareBossSkills({scene,hero,fx,arena:ARENA_RADIUS,arenaCenter:()=>maze?.startAtSpawn&&maze.boss,hurt:(n,from)=>hurtHero(n,{from}),shot:hostileShot,say:(e,text)=>popup(e.pos,bossArtHeight(e)+.5,text,'shout',e.kind),announce:(e,action)=>showSkillCastName(action,'',e,'nightmare',bossArtHeight(e)+.9+(e.y||0)),clamp:(pos,from,radius=1)=>clampArena(pos,radius,from)});
const MOVES = {
 ...nightmareBossSkills.moves,
  slam: { range: 5, cd: 3,
    start(e) { e.aim = e.pos.clone(); e.visual.play(...(jiasenMove(e,'slam')||folaidiMove(e,'slam')||ganqiaoMove(e,'slam')||(e.visual.actions?.kabanSlam?['kabanSlam',.95]:null)||(e.def.vis==='lan_school'&&e.visual.actions?.skill3?['skill3',0.95/0.6]:['attack',0.95/0.6]))); fx.telegraph(e.aim,5.5+HERO.radius,.95,0xff3b30,'impact'); },
    update(e) { if (e.cast.t < 0.95) return false; boomAt(e.aim,5.5+HERO.radius); if (dist2d(hero.pos, e.aim) < 5.5 + HERO.radius) hurtHero(e.def.dmg,{from:e.pos}); return true; } },
  charge: { minRange: 6, cd: 7,
    start(e, dx, dz, d) { e.chargeDir = new THREE.Vector3(dx / d, 0, dz / d); e.struck = false; e.visual.play(...(jiasenMove(e,'charge')||folaidiMove(e,'charge')||ganqiaoMove(e,'charge')||(e.visual.actions?.chargeRush?['chargeRush',1.5]:null)||(e.def.vis==='qian_school'&&e.visual.actions?.skill2?['skill2',.7]:['attack',.7]))); fx.laneTelegraph(e.pos,e.pos.clone().addScaledVector(e.chargeDir,12),e.def.radius*2+2.4,0xff5635,.7); },
    update(e, dt, d) {
      const t = e.cast.t;
      if (t > 0.7 && t < 1.5) {
        const first=!e.cast.burstArt;
        if(first){e.cast.burstArt=true;fx.releaseWave(e.pos,2.4,0xff8f48,.3);}
        const prev=e.pos.clone();
        e.pos.addScaledVector(e.chargeDir, 15 * dt);
        clampArena(e.pos,e.def.radius,prev);
        if(first||Math.floor(t*14)!==Math.floor((t-dt)*14))fx.trail(prev,e.pos,e.def.radius*2+1,0xffbd69,.22);
        e.yaw = Math.atan2(e.chargeDir.x, e.chargeDir.z);
        if (!e.struck && d < e.def.radius + 1.2) { e.struck = true; hurtHero(150,{from:e.pos}); knockHero(e.pos, 10); }
      }
      return t >= 1.5;
    } },
  summon: { cd: 16, cond: (e) => enemies.filter((x) => alive(x) && !x.def.boss).length < 4 && e.hp < e.maxHp * 0.8,
    start(e) { const pose=jiasenMove(e,'summon')||folaidiMove(e,'summon')||ganqiaoMove(e,'summon');if(pose)e.visual.play(...pose);else if(e.visual.actions?.kabanSummon)e.visual.play('kabanSummon',.52);else if(e.visual.actions?.officeSummon)e.visual.play('officeSummon',.52);else if(e.def.vis==='qian_school'&&e.visual.actions?.skill3)e.visual.play('skill3',.52); bossLine(e);fx.releaseWave(e.pos,5,0xc19cff,.46); banner('心魔召喚爪牙'); for (let i = 0; i < (e.def.minionN || 7); i++) spawnEnemy(e.def.minion, new THREE.Vector3(e.pos.x + rand(-5, 5), 0, e.pos.z + rand(-5, 5)), i * 0.06); },
    update: (e) => e.cast.t > 0.5 },
  fan: { range: 7, cd: 3.5,   // 錢大姐的紙扇：把人扇回場邊
    start(e) { e.visual.play(e.visual.actions?.officeFan?'officeFan':e.def.vis==='qian_school'&&e.visual.actions?.skill1?'skill1':'attack', 1); fx.telegraph(e.pos,7.5,.6,0xf4c542); bossLine(e); },
    update(e, dt, d) {
      if (e.cast.t < 0.6) return false;
      audio.sfx('fan');
      fx.slash(e.pos,e.yaw,7.5,2.4,0xffcf66,1,1.2,true);
      fx.releaseWave(e.pos,7.5,0xffcf66,.43,true);
      if (d < 7.5 && hero.invuln <= 0) { hurtHero(70,{from:e.pos}); knockHero(e.pos, 22); }
      return true;
    } },
  whistle: { cd: 6,           // 藍教頭吹哨：站著不動就是罰站
    start(e) { if(e.visual.actions?.officeWhistle)e.visual.play('officeWhistle',1);else if(e.def.vis==='lan_school'&&e.visual.actions?.skill1)e.visual.play('skill1',1); bossLine(e); fx.telegraph(e.pos, 10, 1.0, 0x3a6fd0); audio.sfx('whistle'); },
    update(e, dt, d) {
      if (e.cast.t < 1.0) return false;
      fx.releaseWave(e.pos,10,0x9fd4ff,.4);
      if (d < 10 && hero.movingT > 0.2 && stunHero(1.3, '罰站！')) hurtHero(90,{from:e.pos});
      return true;
    } },
  spread: { minRange: 4, cd: 5,
    start(e) { bossLine(e);fx.telegraph(e.pos,2.2,.5,0xffdca2); e.visual.play(e.visual.actions?.spreadCast?'spreadCast':e.def.vis==='lan_school'&&e.visual.actions?.skill2?'skill2':'attack', e.visual.actions?.spreadCast?.getClip().duration ?? 0.5 / 0.6); },
    update(e) { if (e.cast.t < 0.5) return false; for (let i = -2; i <= 2; i++) hostileShot(e.pos, e.yaw + i * 0.25, { dmg: 80, speed: 12, color: 0xf2efe0 }); audio.sfx('shoot'); return true; } },
  mDash: { minRange: 4, cd: 4, // 鏡像的勇氣衝拳
    start(e, dx, dz, d) { e.chargeDir = new THREE.Vector3(dx / d, 0, dz / d); e.struck = false; e.visual.play(...(e.def.incubus&&e.visual.actions?.finalDash?['finalDash',.95]:e.visual.actions?.hellRush?['hellRush',.95]:['skill1',.9])); fx.laneTelegraph(e.pos, e.pos.clone().addScaledVector(e.chargeDir, 11), 3, 0xb06cff, 0.55); },
    update(e, dt, d) {
      const t = e.cast.t;
      if (t > 0.5 && t < 0.72) {
        const prev=e.pos.clone();
        e.pos.addScaledVector(e.chargeDir, (11 / 0.22) * dt);
        clampArena(e.pos,e.def.radius,prev);
        fx.trail(prev,e.pos,2.6,0xc283ff,.22);
        if (!e.struck && d < 2.2) { e.struck = true; hurtHero(140,{from:e.pos}); knockHero(e.pos, 8); }
      }
      return t >= 0.95;
    } },
  mKi: { minRange: 5, cd: 5,   // 鏡像的氣功彈
    start(e) { fx.telegraph(e.pos,2.2,.5,0xb06cff);e.visual.play(e.visual.actions?.hellKi?'hellKi':'skill2',0.7); },
    update(e) { if (e.cast.t < 0.5) return false; hostileShot(e.pos, e.yaw, { dmg: 150, speed: 13, radius: 1.3, color: 0xb06cff, life: 2.6 }); audio.sfx('shoot'); return true; } },
  mQuake: { range: 6.5, cd: 6, // 鏡像的氣功震地
    start(e) { e.aim = e.pos.clone(); e.visual.play(...(e.def.incubus&&e.visual.actions?.finalQuake?['finalQuake',.85]:e.visual.actions?.hellQuake?['hellQuake',.9]:['skill3',.9])); fx.telegraph(e.aim,7.5,.8,0xb06cff,'impact'); },
    update(e) { if (e.cast.t < 0.8) return false; boomAt(e.aim,7.5,0xb06cff); if (dist2d(hero.pos, e.aim) < 7.5) hurtHero(180,{from:e.aim}); return true; } },
  guiltTalk: { cd: 5,          // 情勒：不扣血，但罪惡感會漲
    start(e) { if(e.visual.actions?.hellTaunt)e.visual.play('hellTaunt',.7);else if(e.visual.actions?.talk)e.visual.play('talk',.7); bossLine(e); if (hero.state !== 'transforming' && !game.final && !(guest()&&hero.guestBurstT>0)) { hero.guilt += 8; if (hero.guilt >= hero.guiltMax) guiltBurst(); } },
    update: (e) => e.cast.t > 0.7 },
  firePools: { cd: 9,          // 寫著難聽話的黑火
    start(e) { e.visual.play(e.visual.actions?.hellFire?'hellFire':'skill3',.51); bossLine(e); for (let i = 0; i < 5; i++) { const a = rand(0, 6.28), r = i === 0 ? 0 : rand(2, 7); addHazard('fire', tmp.set(hero.pos.x + Math.cos(a) * r, 0, hero.pos.z + Math.sin(a) * r), 2.4, 0.9, 5); } },
    update: (e) => e.cast.t > 0.5 },
  heal: { cd: 16, cond: (e) => e.hp < e.maxHp * 0.6, // 「會後再討論」：沒被打斷就回血
    start(e) { popup(e.pos, e.def.height + 0.5, '這個我們會後再討論！', 'shout',e.kind); e.cast.hp0 = e.hp; if(e.visual.actions?.officeHeal)e.visual.play('officeHeal',2.2); fx.telegraph(e.pos, 3, 2.2, 0x5fe07a); },
    update(e) {
      if (e.cast.hp0 - e.hp > e.maxHp * 0.03) { popup(e.pos, e.def.height + 0.5, '（被打斷了）', 'good'); e.stun = 1.2; return true; }
      if (e.cast.t < 2.2) return false;
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.06);
      popup(e.pos, e.def.height + 0.5, '回血', 'good');fx.releaseWave(e.pos,3,0x83ffa0,.42);
      return true;
    } },
  meeting: { cd: 9,            // 「會議中」：站在裡面什麼都不會發生，只有勇氣一直掉
    start(e) { if(e.visual.actions?.officeMeeting)e.visual.play('officeMeeting',.52); bossLine(e, hazards.length % 2); addHazard('meeting', hero.pos, 6, 0.8, 7); },
    update: (e) => e.cast.t > 0.5 },
  breath: { range: 13, cd: 5,  // 幹譙龍用噴的
    start(e) { bossLine(e); e.cast.n = 0; e.cast.yaw0 = e.yaw;fx.telegraph(e.pos,2.5,.5,0xa6daff); e.visual.play(...(ganqiaoMove(e,'breath')||['attack',1.9])); },
    update(e) {
      const t = e.cast.t;
      while (e.cast.n < 12 && t >= 0.5 + e.cast.n * 0.1) {
        if(e.cast.n===0)fx.burst(e.pos,0xffc877,5,5,1.1,.10);
        hostileShot(e.pos, e.cast.yaw0 - 0.6 + e.cast.n * 0.11, { dmg: 70, speed: 13, radius: 0.5, breath: e.cast.n, silence: 2 });
        e.cast.n++;
      }
      if (t >= 1.9) { bossNext.breathEnd(e); return true; }
      return false;
    } },
  dive: { cd: 8,               // 冠老闆飛起來打不到，俯衝落地後才有空檔
    start(e) { if(e.visual.actions?.guanDive)e.visual.play('guanDive',2.2); bossLine(e); e.fly = true; e.aim = null; },
    update(e, dt) {
      const t = e.cast.t;
      if (t < 1.6) {
        e.y = Math.min(9, e.y + 14 * dt);
        tmp.set(hero.pos.x - e.pos.x, 0, hero.pos.z - e.pos.z);
        if (tmp.length() > 0.5) e.pos.addScaledVector(tmp.normalize(), 9 * dt);
        return false;
      }
      if (!e.aim) { e.aim = hero.pos.clone(); fx.telegraph(e.aim,4.8,Math.max(.01,2.2-t),0xff3b30,'impact'); }
      e.pos.lerp(e.aim, Math.min(1, 6 * dt));
      e.y = Math.max(0, 9 * (1 - (t - 1.6) / 0.6));
      if (t < 2.2) return false;
      e.y = 0; e.fly = false;
      boomAt(e.aim,4.8);
      if (dist2d(hero.pos, e.aim) < 4.8) hurtHero(200,{from:e.aim});
      e.stun = 2.2; // 落地後的空檔
      return true;
    } },
  pies: { cd: 10,              // 畫大餅：看起來像補血道具
    start(e) { if(e.visual.actions?.guanPies)e.visual.play('guanPies',.41); bossLine(e, 3); for (let i = 0; i < 3; i++) { const a = rand(0, 6.28); addHazard('pie', tmp.set(hero.pos.x + Math.cos(a) * rand(3, 7), 0, hero.pos.z + Math.sin(a) * rand(3, 7)), 1.2, 0, 9); } },
    update: (e) => e.cast.t > 0.4 },
  copy: { minRange: 4, cd: 4.5, // 新雞模仿主角的氣功彈
    start(e) { bossLine(e,0);fx.telegraph(e.pos,2,.5,0xa9e670);e.visual.play(e.visual.actions?.copyCast?'copyCast':'attack',0.8); },
    update(e) { if (e.cast.t < 0.5) return false; hostileShot(e.pos, e.yaw, { dmg: 90, speed: 14, radius: 0.9, color: 0x9be564 }); audio.sfx('shoot'); return true; } },
  gossip: { cd: 8,             // 八卦蛇咬耳朵：其他敵人加速
    start(e) { audio.sfx('notify');bossLine(e); fx.releaseWave(e.pos,12,0xffa85c,.6); for (const x of enemies) if (x !== e && alive(x)) x.haste = 5; e.visual.play(e.visual.actions?.gossipCast?'gossipCast':'attack', 0.6); },
    update: (e) => e.cast.t > 0.6 },
  // 超惡夢波：魔王二型態的大招。蓄力後放出三道擴張的惡夢衝擊波；施放全程無敵，玩家要靠走位閃到場邊。
  nightmareWave: { cd: 8,
    start(e) { bossLine(e); e.castInvuln = true; e.cast.wv = 0; audio.sfx('beam_start'); popup(e.pos, e.def.height + 0.9, '超惡夢波！', 'shout',e.kind); fx.telegraph(e.pos,7,.9,0x8a4fd6); const gesture=['wave','ult','spreadCast','officeSummon','officeMeeting','copyCast','kabanSummon','skill3'].find(key=>e.visual.actions?.[key]);
      e.visual.play(gesture || 'attack',2); game.shake = 0.4; },
    update(e) {
      const t = e.cast.t;
      if (t > 0.9 && e.cast.wv < 3 && t > 0.9 + e.cast.wv * 0.33) {
        const r = 7 + e.cast.wv * 4.5;
        fx.releaseWave(e.pos,r,0xb06cff,.65);
        if(e.cast.wv<2)fx.telegraph(e.pos,r+4.5,Math.max(.01,.9+(e.cast.wv+1)*.33-t),0x8a4fd6);
        if (dist2d(hero.pos, e.pos) < r && hero.invuln <= 0 && hero.state !== 'transforming') { hurtHero(210,{from:e.pos}); hero.invuln = Math.max(hero.invuln, 0.45); }
        audio.sfx('beam_hit');
        e.cast.wv++;
      }
      if (t >= 2.0) { e.castInvuln = false; audio.sfx('beam_end'); game.shake = 0.7; fx.burst(e.pos, 0x8a4fd6, 40, 16, 1.5, 0.4); return true; }
      return false;
    } },
};

const bossNext = createBossNext({ scene, hero, game, fx, tr, popup, alive, audio, addCourage, damageEnemy, tally, heroSay, enemySay, banner, bossLine, guest,
  enemies: () => enemies, shots: () => shots, dist: dist2d, shot: hostileShot, hurt: hurtHero, knock: knockHero, boom: boomAt, clamp: (p, r, from) => clampArena(p, r, from), angelSay: line => { angel.sayT = 2.8; angel.quiet = 5; renderSupportLine(line); },
  hush: () => { hero.sayNext = null; taunt.backT = 4; taunt.t = 4; }, screenPos, selfMax: GAUGE.courageMax, dragonPose: e => ganqiaoMove(e, 'breath'), lowQuality: () => quality === 0 });
Object.assign(MOVES, { pot: bossNext.pot, replyAll: bossNext.replyAll, copy: bossNext.mimic });
BOSSES.jiamangKing.moves = ['pot', ...BOSSES.jiamangKing.moves]; BOSSES.ganqiaoFull.moves = ['replyAll', ...BOSSES.ganqiaoFull.moves];

// 守關者決定下一招。回傳 true 表示開始出招
function bossThink(e, d, dx, dz) {
  if (e.cool > 0 || hero.state === 'dead') return false;
  let pool = e.def.moves;
  if (e.shield) pool = ['guiltTalk'];                 // 夢魘第一段只會擋和講話
  else if (e.untouchable) pool = hero.courage >= GAUGE.courageMax ? [] : ['mDash', 'mQuake']; // 最後一段給玩家閃的機會
  else if (game.pressure) { // 二型態：追加超惡夢波大招；boss 快死時提高觸發機率
    pool = [...pool, 'nightmareWave'];
    if (e.hp <= e.maxHp * 0.25) pool.push('nightmareWave', 'nightmareWave');
  }
  const options = pool.filter((m) => {
    const M = MOVES[m];
    return (e.cds[m] || 0) <= 0 && (M.range === undefined || d <= M.range) && (M.minRange === undefined || d >= M.minRange) && (!M.cond || M.cond(e));
  });
  if (!options.length) return false;
  const name = options[Math.floor(Math.random() * options.length)];
  e.cds[name] = MOVES[name].cd * (e.def.skillRate||1) * (e.untouchable ? 1.6 : 1);
  e.state = 'cast';
  e.cast = { name, t: 0 };
  audio.sfx('boss_warn');
  MOVES[name].start(e, dx, dz, d);
  return true;
}

// 終章最後一段：把主角打回平常型態，兩種變身都封住；他不再能被打，只能靠閃避撐到勇氣滿，然後走上前
function swapIncubusArmor(e) {
  const old=e.visual;
  if(old.kind==='incubus_final')return;
  const next=createVisual('incubus',true,{modelKind:'incubus_final'});
  if(next.kind!=='incubus_final'){next.dispose();return;}
  next.root.position.copy(old.root.position);
  next.root.quaternion.copy(old.root.quaternion);
  next.root.scale.copy(old.root.scale);
  next.root.visible=old.root.visible;
  scene.add(next.root);
  scene.remove(old.root);
  old.dispose();
  e.visual=next;
  e.guestTint=null;
  next.playReaction('spawn',.72);
}
function startAwakening(e) {
  guestCombat.clear();nightmareBossSkills.clear();
  game.awakened=true;game.phase='cinematic';setBgm(bossBgm());audio.stopLoops();input.takeActions();
  if(beam)endUlt();e.cast=null;e.castInvuln=false;e.state='chase';e.t=0;e.cool=2.5;
  e.shown=true;e.visual.root.visible=true;
  hazards.forEach(h=>h.life=0);$('hud').hidden=true;
  // 第一階段打完：先播勇氣超人一拳打倒董事長的過場（新圖），再接原本的甦醒鎧甲過場
  cinematics.firstStrike(()=>cinematics.awakening(()=>{game.phase='playing';updateBossHealth();$('hud').hidden=false;e.visual.root.scale.setScalar(e.size*1.2);swapIncubusArmor(e);hero.invuln=2;input.takeActions();setBgm(stageBgm());}));
}
function startFinalPhase(e) {
  guestCombat.clear();nightmareBossSkills.clear();
  game.final = true;hero.guestBurstT=0;hero.visual.glow(false);
  e.untouchable = true;
  e.cast = null; e.castInvuln = false; e.state = 'chase'; e.cool = 2.5;
  if (beam) endUlt();
  if (hero.form === 'brave') revert(guest());
  if(guest()){hero.sayNext=null;heroSay(hero.character==='angel'?'不用魔法也能往前走。看好了。':'這一次，我不會再叫自己忍下去。',3);}
  hero.courage = 0; hero.guilt = 0; hero.readySaid = false;
  hazards.forEach((h) => { h.life = 0; });
  banner('沒有超能力的時候');
  popup(e.pos, e.def.height + 0.6, '這次沒有這個。', 'shout',e.kind);
  fx.ring(e.pos, 1, 16, 0x2e8b2e, 0.8);
  game.shake = 0.7;
}

// 道具留下的狀態：人多時只標最近的幾隻，字才不會蓋滿畫面
let ailBadges=0;
function itemAilment(e){
 const id=shownAilment(e);if(!id)return null;
 if(!e.def.boss&&(ailBadges>=8||dist2d(e.pos,hero.pos)>10))return null;
 ailBadges++;return id;
}
function updateControlBadge(e,bottom){
 let kind=e.guestHold>0?(e.guestStatus||'stun'):e.guestKnockT>0?'knock':e.guestPullT>0?'pull':e.def.boss&&e.guestControlCooldown>0?'resist':null, ail=kind?null:itemAilment(e);
 if(ail)kind=ail;
 if(!kind||!alive(e)||!e.shown||e.hp<=0){e.controlBadge?.remove();e.controlBadge=null;return;}
 const point=screenPos(e.pos,e.def.height+.75+e.y);if(!point.visible){if(e.controlBadge)e.controlBadge.hidden=true;return;}
 const bossBar=$('boss-bar');bottom??=bossBar.hidden?12:bossBar.getBoundingClientRect().bottom+12;
 if(!e.controlBadge){e.controlBadge=document.createElement('span');e.controlBadge.className='control-badge';$('world-ui').append(e.controlBadge);}
 const badge=e.controlBadge;badge.hidden=false;badge.dataset.status=kind;
 const names={freeze:['❄ 凍結','❄ Frozen','❄ 凍結'],paralyze:['ϟ 麻痺','ϟ Paralyzed','ϟ 麻痺'],stun:['✦ 震懾','✦ Stunned','✦ スタン'],knock:['↗ 吹飛','↗ Blown away','↗ 吹き飛ばし'],pull:['◎ 聚攏','◎ Pulled','◎ 引き寄せ'],resist:['控制抗性','Control resist','制御耐性']};
 const seconds=ail?e.ail[ail].t:kind==='resist'?e.guestControlCooldown:e.guestHold;
 badge.textContent=(ail?AILMENTS[ail].name:names[kind])[lang==='en'?1:lang==='ja'?2:0]+(seconds>0&&kind!=='pull'&&kind!=='knock'?` ${seconds.toFixed(1)}s`:'');
 badge.style.left=`${Math.max(65,Math.min(innerWidth-65,point.x))}px`;badge.style.top=`${Math.max(bottom,Math.min(innerHeight-30,point.y))}px`;
 return bottom;
}

// The hero fits through gaps that stop a wider enemy. When an enemy has no route at its own size it
// squeezes through at a slimmer one, and returns to its real size once it has room and a route again.
const SQUEEZE_RADIUS = 0.36;
const bodyRadius = e => e.squeezed ? SQUEEZE_RADIUS : e.def.radius;
function steerEnemy(e) {
  if (!maze) return navTmp.set(hero.pos.x - e.pos.x, 0, hero.pos.z - e.pos.z).normalize();
  // A wide chaser can reach the last navigation cell but still cannot
  // enter a pocket the player fits in. Use the existing narrow stride there.
  const tightTarget = rushRoute && !game.bossSpawned && !e.def.boss && e.def.radius > .5
    && maze.blocked(hero.pos, e.def.radius + .09);
  if (tightTarget) {
    e.squeezed = true;
    e.squeezeCheckAt = game.time + .5;
  }
  if (e.squeezed && game.time >= e.squeezeCheckAt) {
    e.squeezeCheckAt = game.time + .5;
    if (!maze.blocked(e.pos, e.def.radius + .02)) {
      maze.steer(e.pos, hero.pos, navTmp, e.def.radius);
      if (maze.steerReached !== false) e.squeezed = false;
    }
  }
  maze.steer(e.pos, hero.pos, navTmp, bodyRadius(e));
  if (maze.steerReached === false && !e.squeezed && !e.def.boss && e.def.radius > SQUEEZE_RADIUS) {
    e.squeezed = true; e.squeezeCheckAt = game.time + .5;
    maze.steer(e.pos, hero.pos, navTmp, SQUEEZE_RADIUS);
  }
  return navTmp;
}

function updateEnemy(e, dt, attackers) {
  e.strideMode = null;
  e.freezePose = false;
  guestCombat.repelEnemy(e);
  e.guestPullT=Math.max(0,(e.guestPullT||0)-dt);e.guestKnockT=Math.max(0,(e.guestKnockT||0)-dt);
  const tint=alive(e)&&e.guestHold>0?e.guestStatus:null;
  if(tint!==e.guestTint){e.visual.glow(!!tint,tint==='freeze'?0x7bdfff:0xffd751);e.guestTint=tint;}
  e.guestControlCooldown=Math.max(0,(e.guestControlCooldown||0)-dt);
  if(alive(e)&&e.guestHold>0){
    e.guestHold=Math.max(0,e.guestHold-dt);
    e.freezePose = !!e.cast || e.state === 'windup' || e.guestStatus === 'freeze';
    if (!e.freezePose) e.visual.play('stun');
    return;
  }
  e.t += dt;
  const def = e.def;
  if (e.lineT > 0) e.lineT -= dt;
  for (const k of Object.keys(e.cds)) e.cds[k] -= dt*(def.boss&&game.pressure?1.7:1)*(def.incubus&&game.awakened?1.2:1)*(def.boss?roundRush():1);

  if (e.state === 'spawn') {
    if (e.t < 0) return;
    const intro=folaidiSpawn(e.kind,e.visual);
    if (!e.shown) {
      e.shown = true; audio.sfx('spawn'); e.visual.root.visible = true;
      if(!e.crowdDrawOmit)fx.ring(e.pos,0.3,def.radius*3,0xb48cff,0.4);
      if(intro)e.visual.play('spawn',intro);
      else if((e.kind==='kabanKing'||OFFICE_BOSS_MODELS[e.kind]||ARCHIVE_STAGE_BOSSES.has(e.kind)||BOSS_GROUPS.duo.includes(e.kind))&&e.visual.actions?.spawn)e.visual.play('spawn',.45);
    }
    e.visual.root.scale.setScalar((intro?1:Math.min(1, e.t / 0.35)) * e.size);
    if(intro)e.visual.updateSpawn?.(e.t/intro);
    if (e.t > 0.45) { e.state = 'chase'; e.t = 0; if(intro)e.visual.play('idle'); }
    return;
  }

  // 擊退與打飛
  e.pos.addScaledVector(e.vel, dt);
  e.vel.multiplyScalar(Math.max(0, 1 - 6 * dt));
  if (!e.fly && (e.y > 0 || e.vy > 0)) {
    e.vy -= 30 * dt;
    e.y = Math.max(0, e.y + e.vy * dt);
    if (e.y === 0) { e.vy = 0; if (alive(e)&&!e.crowdDrawOmit) fx.ring(e.pos, 0.2, 1.4, 0xffffff, 0.2); }
  }
  clampArena(e.pos, bodyRadius(e), e.floorAnchor);guestCombat.repelEnemy(e);
  e.floorAnchor.copy(e.pos);
  e.visual.root.position.set(e.pos.x, e.y, e.pos.z);
  const tumble=e.y>0 && !e.fly ? e.t*9 : 0;
  const facing = tumble ? e.yaw : e.visual.root.rotation.y;
  e.visual.root.rotation.set(e.tumbleAxis ? 0 : tumble, facing, 0);
  if (tumble && e.tumbleAxis) e.visual.root.rotateOnAxis(e.tumbleAxis,tumble);

  if (e.state === 'dead') {
    if (e.t > 0.9) { scene.remove(e.visual.root); e.visual.dispose(); e.gone = true; }
    return;
  }
  if (e.ail) {
    const lost = tickAilments(e, dt);
    if (lost && !e.shield && !e.untouchable && !e.castInvuln) { e.hp -= lost; popup(e.pos, e.def.height + e.y, `-${lost}`, 'worry'); }
  }
  if (e.y > 0 && !e.fly) return; // 被打飛時無法行動
  if (e.stun > 0 && !e.cast) { e.stun -= dt; e.visual.play('stun'); if (!def.boss) { e.state = 'stagger'; e.t = 0; } return; }
  if (e.haste > 0) e.haste -= dt;

  const lure = fieldItems?.lure(e) || null, goal = lure || hero.pos; // 誘餌在場時，小怪改追誘餌
  const dx = goal.x - e.pos.x, dz = goal.z - e.pos.z;
  const d = Math.hypot(dx, dz) || 0.001;
  const heroAlive = hero.state !== 'dead';
  let speed = def.speed * (e.haste > 0 ? 1.5 : 1) * ailSpeed(e);
  if (def.enrage) speed *= 1 + (1 - e.hp / e.maxHp) * 0.7;      // 血越少越快
  if (def.fear) {                                               // 玩家越逃，黑影越強
    e.fear = Math.max(0, Math.min(6, e.fear + (d > 9 ? dt : -dt * 0.5)));
    speed *= 1 + e.fear / 6;
  }

  if (def.boss) {
    if(def.incubus&&!game.awakened&&!e.shield&&e.hp<=e.maxHp*.6+2){startAwakening(e);return;}
    if (def.incubus && !game.final && !e.shield && e.hp <= e.maxHp * 0.1 + 2) startFinalPhase(e); // 剩一成血才進入走上前收尾（原本 3 成太早）
    if (e.state === 'cast') {
      turnEnemyFacing(e,e.yaw,20*dt);
      e.cast.t += dt;
      if (MOVES[e.cast.name].update(e, dt, d)) { e.cast = null; e.state = 'recover'; e.t = 0; e.visual.play('idle'); }
      return;
    }
    if (e.state === 'recover') { if (e.t >= def.recover * (def.enrage ? 0.4 + 0.6 * e.hp / e.maxHp : 1) * (def.boss && game.pressure ? 0.55 : 1)) { e.state = 'chase'; e.t = 0; e.cool = rand(0.3, 0.9) * (def.boss && game.pressure ? 0.5 : 1); } return; }
    e.state = 'chase';
    e.cool -= dt*(game.pressure?1.7:1)*(e.def.incubus&&game.awakened?1.2:1)*(e.def.boss?roundRush():1);
    e.yaw = Math.atan2(dx, dz);
    if (e.untouchable && (hero.courage >= GAUGE.courageMax || bossNext.state.sea)) {
      if (bossNext.sea(e, dt, d)) return;
      // 等主角走上前
      e.strideMode = 'idle';
      if (d < 3.2 && game.phase === 'playing') { e.hp = 0; e.state = 'dead'; e.t = 0; playBossKO(); e.visual.play('die', 0.9); fx.pillar(e.pos, 2, 14, 0xffffff, 0.9); fx.ring(e.pos, 1, 12, 0x9be564, 0.9); }
      return;
    }
    const clearSight = !maze || maze.lineClear(e.pos, hero.pos, 0.2);
    if (heroAlive && clearSight && bossThink(e, d, dx, dz)) { turnEnemyFacing(e,e.yaw,20*dt); return; }
    if (!clearSight || d > Math.max(2.2, def.radius + 1.6)) {
      const go = steerEnemy(e); // 迷宮裡繞路走
      moveEnemyStride(e,go,speed*dt);
    } else e.strideMode = 'idle';
    return;
  }

  if (e.state === 'stagger') {
    if (e.t > 0.3) { e.state = 'chase'; e.t = 0; }
  } else if (e.state === 'chase') {
    e.cool -= dt*(game.pressure?1.7:1)*(e.def.incubus&&game.awakened?1.2:1)*(e.def.boss?roundRush():1);
    e.yaw = Math.atan2(dx, dz);
    const canAttack = def.ranged ? attackers.ranged < 2 : attackers.melee < MAX_ATTACKERS;
    const clearSight=!!lure||!maze||!needsChaseSight(def.ranged,d,def.reach)||maze.lineClear(e.pos,hero.pos,0.2);
    if (heroAlive && clearSight && d <= def.reach && e.cool <= 0 && canAttack) {
      e.state = 'windup'; e.t = 0; e.struck = false;
      turnEnemyFacing(e,e.yaw,20*dt);
      if (def.ranged) attackers.ranged++; else attackers.melee++;
      const jiasenDur=e.visual.actions?.attack?jiasenAttackTime(e.kind,def.windup):null;
      e.visual.play('attack', (e.kind==='kaban'&&e.visual.actions?.attack?.getClip().duration)||jiasenDur||(e.kind==='folaidi'&&e.visual.actions?.spawn?def.windup+.25:ganqiaoAttackDuration(e.kind,def.windup)));
    } else if (def.ranged) {
      // 遠程：保持距離
      const want = !clearSight || d > 7 ? 1 : d < 4 ? -1 : 0;
      const go = want > 0 && maze ? steerEnemy(e) : navTmp.set(dx / d, 0, dz / d);
      if (want) moveEnemyStride(e,go,speed*want*dt);
      else e.strideMode = 'idle';
    } else {
      // 近戰：還沒輪到出手的也一直往主角擠（被 separate() 推開 → 整團不停湧動，不會定在原地）
      const go = (maze && !lure && (!clearSight || d > def.reach)) ? steerEnemy(e) : navTmp.set(dx / d, 0, dz / d);
      const press = e.crowded ? 0.35 : d > def.reach * 0.8 ? 1 : 0.55; // 已經貼到就慢慢頂
      moveEnemyStride(e,go,speed*press*dt);
    }
  } else if (e.state === 'windup') {
    turnEnemyFacing(e,e.yaw,20*dt);
    if (!e.struck && e.t >= def.windup) {
      e.struck = true;
      if (def.ranged) {
        // 假忙森丟的是鍋：被砸到要揹著走（緩速）
        if(def.pan)e.visual.releasePan?.();
        hostileShot(e.pos, e.yaw, { dmg: def.dmg, pan: def.pan, color: def.pan ? 0x39404f : 0xff5a4f, radius: def.pan ? 0.5 : 0.3, thrower: e });
        audio.sfx('shoot');
      } else {
        fx.slash(e.pos,e.yaw,def.reach+.6,1.8,0xff6f56,1,.76);
        const f = forward(e.yaw);
        const ang = Math.acos(THREE.MathUtils.clamp((dx * f.x + dz * f.z) / d, -1, 1));
        if (!lure && d < def.reach + 0.6 && ang < 0.9) hurtHero(def.dmg);
      }
    }
    if (e.t >= def.windup + 0.25) { e.state = 'recover'; e.t = 0; e.visual.play('idle'); }
  } else if (e.state === 'recover') {
    if (e.t >= def.recover) { e.state = 'chase'; e.t = 0; e.cool = rand(1.0, 3.0); }
  }
}

// 地面危險區與陷阱
function updateHazards(dt) {
  hero.inMeeting = false;
  for (const h of hazards) {
    h.t += dt;
    const active = h.t >= h.warn;
    if(active&&!h.mesh.visible){h.mesh.visible=true;fx.releaseWave(h.pos,h.r,h.color,.46);if(h.type==='fire')fx.burst(h.pos,0xd683ff,9,3,.12,.18); }
    const inside = dist2d(hero.pos, h.pos) < h.r;
    h.mesh.material.opacity = active ? 0.55 : 0.2 + 0.2 * Math.sin(h.t * 20);
    if (active && inside && game.phase === 'playing') {
      if (h.type === 'fire') { h.tick -= dt; if (h.tick <= 0) { h.tick = 0.5; hurtHero(45,{from:h.pos}); } }
      else if (h.type === 'meeting') {
        hero.inMeeting = true;
        hero.courage = Math.max(0, hero.courage - 12 * dt);
        h.tick -= dt;
        if (h.tick <= 0) { h.tick = 1.2; popup(hero.pos, 2.8, '（會議中）', 'guard'); }
      } else if (h.type === 'pie') {
        audio.sfx('pie');
        popup(h.pos, 1.5, '「明年一定調薪」', 'guard');
        popup(hero.pos, 2.8, '……空的。', 'hurt');
        hero.courage = Math.max(0, hero.courage - 10);
        h.life = 0;
      }
    }
    if (h.t >= h.life) { scene.remove(h.mesh); h.mesh.geometry.dispose(); h.mesh.material.dispose(); h.gone = true; }
  }
  hazards = hazards.filter((h) => !h.gone);
}

// 俊熊：只躲在死路盡頭，走進去才跳出來用恐懼攻擊；沒有死路的地圖不會出現。預兆期間打牠或閃開就會抓到牠。
// Junxiong is a side chase: each dead end hides him once, appearances are capped, and he stays
// rare once the run is in invincible (god) mode.
const ambushLimit = () => godMode() ? Math.min(1, D().bearMax) : D().bearMax;
const ambushGap = () => rand(...D().bearGap) * (godMode() ? 2 : 1);
function updateAmbush(dt) {
  if (!game.rules.junxiong || game.walkTest) return;
  if (!ambush) {
    if ((game.ambushes || 0) >= ambushLimit()) return;
    let pos;
    if (!game.ambushForce) {
      // Maps with dead ends: he waits at the far end and jumps out when you walk in.
      const pk = deadEnds?.at(hero.pos);
      if (!pk) return;
      pk.used = true;
      pos = new THREE.Vector3(pk.x, 0, pk.z);
      const d = dist2d(pos, hero.pos);
      if (d < 2.6) { // already at the tip: pop out right in front of the hero instead of inside him
        const dx = d > .3 ? (pos.x - hero.pos.x) / d : Math.sin(hero.yaw), dz = d > .3 ? (pos.z - hero.pos.z) / d : Math.cos(hero.yaw);
        pos.set(hero.pos.x + dx * 2.6, 0, hero.pos.z + dz * 2.6);
      }
    } else {
      // Dev only (__dev.ambush): force a pop-out around the hero. Maps without dead ends have no ambush.
      const a = rand(0, 6.28), r = rand(3.5, 6);
      pos = new THREE.Vector3(hero.pos.x + Math.cos(a) * r, 0, hero.pos.z + Math.sin(a) * r);
    }
    game.ambushes = (game.ambushes || 0) + 1; game.ambushForce = false;
    clampArena(pos, 1);
    const visual = createVisual('junxiong',true,{modelKind:junxiongModel(STAGES[game.stage])});
    visual.root.position.set(pos.x, -0.6, pos.z);
    scene.add(visual.root);
    ambush = { pos, t: 0, warn: 1.2, visual, done: false };
    fx.ring(pos, 0.3, 1.6, 0xf4f4f0, 0.5);
    popup(pos, 1.2, '蛤……', 'guard');
    return;
  }
  const a = ambush;
  a.t += dt;
  a.visual.update(dt);
  a.visual.root.rotation.y = Math.atan2(hero.pos.x - a.pos.x, hero.pos.z - a.pos.z);
  const d = dist2d(hero.pos, a.pos);
  if (!a.done) {
    a.visual.root.position.y = -0.6 + 0.3 * Math.sin(a.t * 14) * 0.2 + Math.min(0.2, a.t * 0.2);
    const striking = ['attack', 'skill1', 'skill3'].includes(hero.state) || hero.state === 'dodge';
    if ((striking && d < 3.4) || (a.t >= a.warn && hero.form === 'brave' && d < 4.5)) {
      // 被抓到（變身中不會被嚇到，等於直接抓到）
      a.done = true; a.t = 0; a.caught = true; audio.sfx('revive');
      if (a.visual.actions?.hit) a.visual.play('hit',.9);
      game.caught++;
      if (addRescues() > 0) { popup(hero.pos, 3.8, tf('救援 +1（共 {0} 次）', game.rescues), 'good'); }
      addCourage(15);
      const heal = Math.round(hero.maxHp * 0.1);
      hero.hp = Math.min(hero.maxHp, hero.hp + heal);
      popup(hero.pos, 3.2, `+${heal} HP`, 'good heal');
      fx.ring(hero.pos, 0.4, 2.4, 0x7dff9a, 0.45);
      popup(a.pos, 1.8, '你怎麼知道我在這裡啦～～', 'good');
      say('caught');
    } else if (a.t >= a.warn) {
      a.done = true; a.t = 0;
      a.visual.root.position.y = 0; audio.sfx('junxiong_pop');
      if (a.visual.actions?.attack) a.visual.play('attack',.9);
      popup(a.pos, 2.2, '蛤～～～', 'scare'); // small label over Junxiong, not a full-screen battle shout
      fx.ring(a.pos, 0.5, 4.5, 0x4a4458, 0.5);
      if (d < 4.5 && stunHero(0.8, '嚇！')) { hero.courage = Math.max(0, hero.courage - 10); hero.guilt += 6; say('scared'); }
    }
  } else {
    if (a.caught) a.visual.root.position.y = Math.max(-1.2, a.visual.root.position.y - dt * 2);
    if (a.t > 0.9) { scene.remove(a.visual.root); a.visual.dispose(); ambush = null; game.ambushT = ambushGap(); }
  }
}

const separateEnemies=makeEnemySeparation();
function separate(){separateEnemies(enemies,hero,HERO.radius,alive);}

// ---------- 主角 ----------

function nearestEnemy(maxDist) {
  let best = null, bd = maxDist;
  for (const e of enemies) {
    if (!alive(e)) continue;
    const d = dist2d(e.pos, hero.pos) - e.def.radius;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// 滑鼠游標指到的地面位置 → 主角該面向的角度。沒在用滑鼠時回傳 null
const raycaster = new THREE.Raycaster();
const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const aimPoint = new THREE.Vector3();
function mouseYaw() {
  if (!input.mouse.active) return null;
  tmp.set((input.mouse.x / innerWidth) * 2 - 1, -(input.mouse.y / innerHeight) * 2 + 1, 0);
  raycaster.setFromCamera(tmp, camera);
  if (!raycaster.ray.intersectPlane(GROUND, aimPoint)) return follow ? Math.atan2(raycaster.ray.direction.x, raycaster.ray.direction.z) : null;
  const dx = aimPoint.x - hero.pos.x, dz = aimPoint.z - hero.pos.z;
  return Math.hypot(dx, dz) < 0.3 ? null : Math.atan2(dx, dz);
}

// ---------- 自動鎖定 ----------
// 開啟時，普攻與招式一律朝鎖定的敵人打，不看游標也不看移動方向。
// 目標會黏住同一隻，直到牠倒下或離太遠才換最近的一隻。
// ---------- 固定視角 ----------
// 開啟後鏡頭方向不再跟著搖桿或鎖定目標轉；手指在畫面上拖曳仍可自己換方向。
const VIEW_KEY = 'braveguy.view.fixed';
let viewFixed = false;
try { viewFixed = localStorage.getItem(VIEW_KEY) === '1'; } catch { /* 讀不到就用跟隨 */ }
function renderViewButton() {
  const b = $('btn-view'), name = tr('固定視角', 'Fixed view', '視点固定');
  b.setAttribute('aria-pressed', String(viewFixed)); b.setAttribute('aria-label', name); b.title = `${name} (V)`;
  b.querySelector('b').textContent = viewFixed ? tr('固定', 'FIXED', '固定') : tr('跟隨', 'FOLLOW', '追従');
}
function setViewFixed(on) {
  viewFixed = on; renderViewButton();
  try { localStorage.setItem(VIEW_KEY, on ? '1' : '0'); } catch { /* 存不了也沒關係 */ }
  if (game.phase === 'playing') popup(hero.pos, 2.8, on ? tr('視角固定', 'View fixed', '視点固定') : tr('視角跟隨', 'View follows', '視点追従'), on ? 'good' : 'guard');
}
// Sits right under the radar, whatever size and corner the radar has in this layout.
function placeViewButton() {
  const r = $('minimap').getBoundingClientRect(); if (!r.width) return;
  const b = $('btn-view'); b.style.left = `${Math.round(r.left + r.width / 2)}px`; b.style.top = `${Math.round(r.bottom + 4)}px`;
}

const LOCK_KEY = 'braveguy.lock';
const LOCK_RANGE = 16;
const LOCK_RELEASE_RANGE = 18; // Small hysteresis prevents boundary flicker.
let lockOn = false;
try { lockOn = localStorage.getItem(LOCK_KEY) === '1'; } catch { /* 讀不到就預設關閉 */ }
let lockTargetEnemy = null;
let manualLockTarget = null;
let manualLockUntil = 0;
const lockMarker = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 4, 1), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
// Reuse the ground-lock window from the existing atlas; retain the vector fallback.
if (document.body.classList.contains('game-art')) {
  new THREE.TextureLoader().load('assets/runtime/pic/icons/brave_guy_ui35_鎖定治療圖集.webp', texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.repeat.set(884 / 1536, 368 / 1024);
    texture.offset.set(54 / 1536, 1 - (610 + 368) / 1024);
    lockMarker.geometry.dispose();
    lockMarker.geometry = new THREE.PlaneGeometry(2, 2);
    lockMarker.material.map = texture;
    lockMarker.material.color.set(0xffffff);
    lockMarker.material.needsUpdate = true;
  }, undefined, () => { /* Keep the original marker when art is unavailable. */ });
}
lockMarker.rotation.x = -Math.PI / 2;
lockMarker.visible = false;
scene.add(lockMarker);

function lockTarget(fresh = false) {
  if (!lockOn) return null;
  if (!fresh && ['attack','skill1','skill2'].includes(hero.state)) {
    const committed = hero.actionLockTarget;
    lockTargetEnemy = enemies.includes(committed) && isLockTarget(committed, hero.pos, LOCK_RELEASE_RANGE) ? committed : null;
    return lockTargetEnemy;
  }
  const t = lockTargetEnemy;
  // Briefly honor an explicit switch so automatic search cannot undo the same input.
  if (game.time < manualLockUntil && t === manualLockTarget && enemies.includes(t) && isLockTarget(t, hero.pos, LOCK_RELEASE_RANGE)) return t;
  manualLockTarget = null;
  lockTargetEnemy = lockCandidates(enemies, hero.pos, LOCK_RANGE)[0] || null;
  return lockTargetEnemy;
}
const yawTo = (e) => Math.atan2(e.pos.x - hero.pos.x, e.pos.z - hero.pos.z);

function setLock(on) {
  lockOn = on;
  manualLockUntil = 0;
  lockTargetEnemy = null;
  manualLockTarget = null;
  try { localStorage.setItem(LOCK_KEY, on ? '1' : '0'); } catch { /* 存不了也沒關係 */ }
  $('btn-lock').classList.toggle('on', on);
  $('btn-lock').setAttribute('aria-pressed', String(on));
  if (game.phase === 'playing') popup(hero.pos, 2.8, on ? '自動鎖定：開' : '鎖定解除', on ? 'good' : 'guard');
}

function selectLock() {
  if (game.phase !== 'playing' || game.paused || dialog) return;
  if (moveInput().len > 0) cycleLockTarget();
  else { setLock(!lockOn); updateLockMarker(0); }
}

function cycleLockTarget(direction = 1) {
  if (game.phase !== 'playing' || game.paused || dialog) return;
  const current = lockOn ? lockTargetEnemy : null;
  const candidates = lockCandidates(enemies, hero.pos, LOCK_RANGE);
  const movement = moveInput();
  const next = movement.len > 0 ? directionalLockTarget(candidates.filter(e => e !== current), hero.pos, LOCK_RANGE, movement) : nextLockTarget(candidates, current, hero.pos, LOCK_RANGE, direction);
  const button = $('btn-cycle-lock');
  button.getAnimations().forEach(animation => animation.cancel());
  button.animate([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:180});
  if (!next) {
    const message = movement.len > 0 ? tr('該方向沒有目標', 'No target in that direction', 'その方向に標的がいない') : candidates.length
      ? tr('附近沒有其他目標','No other target nearby','近くに他の標的はいない')
      : tr('附近沒有可鎖定目標','No target in range','範囲内に標的がいない');
    popup(hero.pos, 2.8, message, 'guard');
    audio.sfx('ui_back');
    return;
  }
  if (!lockOn) setLock(true);
  lockTargetEnemy = next;
  manualLockTarget = next;
  manualLockUntil = game.time + 1.2;
  popup(next.pos, next.def.height + 0.7, next===current
    ? tr('已鎖定最近目標','Nearest target locked','最も近い標的をロック済み')
    : t('目標切換'), 'good');
  audio.sfx('lock_switch');
}

function updateLockMarker(dt) {
  const t = game.phase === 'playing' ? lockTarget() : null;
  lockMarker.visible = !!t;
  if (!t) return;
  lockMarker.position.set(t.pos.x, Math.max(0, t.y || 0) + 0.08, t.pos.z);
  const ringRadius = t.def.boss ? t.def.radius * 1.9 + .5 : t.def.radius * 1.25 + .26;
  lockMarker.scale.setScalar(ringRadius + Math.sin(game.time * 8) * .035);
  lockMarker.material.opacity = t.def.boss ? .9 : .64;
  lockMarker.rotation.z += dt * 2.5;
}

function faceForAction(mv, autoRange = 9) {
  const locked = lockTarget(true);
  hero.actionLockTarget = locked;
  if (locked) { hero.yaw = yawTo(locked); return; } // 自動鎖定優先
  const aim = mouseYaw();
  if (aim !== null) { hero.yaw = aim; return; } // 電腦：朝游標方向打
  if (mv.len > 0) { hero.yaw = Math.atan2(mv.x, mv.y); return; }
  const target = nearestEnemy(autoRange); // 沒推搖桿時自動朝向最近的怪
  if (target) hero.yaw = Math.atan2(target.pos.x - hero.pos.x, target.pos.z - hero.pos.z);
}

// Refresh only the lock: unlocked attacks retain their committed input direction.
function trackAttackLock() {
  const target = lockTarget();
  if (target && dist2d(target.pos, hero.pos) > 0.001) hero.yaw = yawTo(target);
  return target;
}
function advanceLockedAttack(distance) {
  const target = trackAttackLock();
  if (target) distance = Math.min(distance, Math.max(0, dist2d(target.pos, hero.pos) - target.def.radius - HERO.radius));
  const f = forward(hero.yaw);
  moveHeroBy(f.x * distance, f.z * distance);
  trackAttackLock();
}

// 有攻擊即將命中時閃避，才算完美閃避
function threatNear() {
  for (const e of enemies) {
    if (e.state === 'windup' && !e.struck && e.def.windup - e.t < 0.45) {
      const reach = e.def.boss ? 6.5 : e.def.ranged ? 0 : e.def.reach + 1.4;
      if (dist2d(e.pos, e.def.boss ? e.aim : hero.pos) < reach || (!e.def.boss && dist2d(e.pos, hero.pos) < reach)) return true;
    }
    if (e.state === 'charge' && dist2d(e.pos, hero.pos) < 5) return true;
  }
  for (const e of enemies) if (e.def.boss && e.state === 'cast' && dist2d(e.pos, hero.pos) < 9) return true; // 守關者出招中
  for (const s of shots) if (s.hostile && dist2d(s.mesh.position, hero.pos) < 3.5) return true;
  return false;
}

function startAttack(index, mv) {
  faceForAction(mv, hero.character==='angel'?18:6);
  if(hero.character==='angel'){hero.state='guestCast';hero.t=0;hero.guestCastDuration=.38;hero.visual.play('attack',.38);guestCombat.attack();return;}
  const c = heroCombo()[index];
  hero.state = 'attack'; hero.t = 0; hero.combo = index; hero.queued = false; hero.hitDone = false;
  hero.visual.play(c.anim, c.dur);
  hero.punchPath = [];
  const fist = !c.heavy && hero.visual.fists?.[index];
  if (fist) {
    hero.visual.root.rotation.y = hero.yaw;
    hero.punchPath.push(fist.getWorldPosition(new THREE.Vector3()));
  }
  audio.sfx('swing'); // Every attack has a whoosh, even when it misses.
}

function startDodge(mv) {
  if ((hero.cds.dodge || 0) > 0) return;
  if (hasDebuff('tired')) { popup(hero.pos, 2.6, '（肝不動了）', 'guard'); hero.cds.dodge = 0.5; return; }
  const f = stats();
  hero.cds.dodge = f.dodgeCd * boon.dodge;
  if (mv.len > 0) hero.yaw = Math.atan2(mv.x, mv.y);
  const perfect = threatNear();
  game.dodges++; if (perfect) {game.perfects++;bond.add('perfect');}
  hero.state = 'dodge'; hero.t = 0;
  hero.invuln = Math.max(hero.invuln, f.dodgeInvuln);
  hero.visual.play('dodge', 0.28);
  audio.sfx(perfect?'dodge_perfect':'dodge');
  if (perfect) {
    game.counterT=3;
    popup(hero.pos,3.1,tr('反擊窗口 ×1.5','COUNTER ×1.5','反撃チャンス ×1.5'),'good');
    addCourage(GAUGE.couragePerfect);
    addQi(GAUGE.qiPerfect);
    popup(hero.pos, 2.4, '完美閃避', 'good');
    fx.ring(hero.pos, 0.4, 2.6, 0x9be564, 0.3);
    say('perfect');
  } else if (nearestEnemy(5)) {
    addCourage(GAUGE.courageDodge);
  }
}

const palmAvailable=()=>!guest()&&(hero.form==='student'||hero.form==='worker');
const palmLabel=()=>palmLabelFor(lang);
const isAngelStraightCast = action => hero.character === 'angel' && action === 'skill1';

// 變身多幾秒：把每秒消耗按比例調低
const braveDrain = () => { const base = GAUGE.courageMax / GAUGE.courageDrain; return base / (base + boon.extra); };
function startSkill(name, mv) {
  if(name==='skill1'&&palmAvailable()){
    if(hero.silenceT>0){popup(hero.pos,2.6,'（被噴到說不出話）','guard');return;}
    if((hero.cds.pushPalm||0)>0)return;
    faceForAction(mv,4.6);
    hero.cds.pushPalm=PUSH_PALM.cd;
    hero.state='pushPalm';hero.t=0;hero.hitDone=false;
    hero.visual.play('attack2',PUSH_PALM.dur);
    audio.sfx('swing');
    showSkillCastName('pushPalm',palmLabel());
    return;
  }
  if (!game.abilities.has(name)) { popup(hero.pos,2.8,unlockHint(name),'guard');say('locked');return; }
  if (hero.form !== 'brave') { say('noSkill'); return; }
  if (hero.silenceT > 0) { popup(hero.pos, 2.6, '（被噴到說不出話）', 'guard'); return; }
  if(guest()){
    const idx=['skill1','skill2','skill3','ult'].indexOf(name);if(idx<0)return;
    if(name==='ult'){if(hero.qi<GAUGE.qiMax||guestCombat.ultActive)return;hero.qi=0;game.ultUsed=true;}
    else {if((hero.cds[name]||0)>0)return;hero.cds[name]=ROSTER[hero.character].cd[idx];}
    // Q uses the direction she already faces, never the cursor or a newly acquired lock.
    if(isAngelStraightCast(name))hero.actionLockTarget=null;
    else faceForAction(mv,18);
    hero.state='guestCast';hero.t=0;hero.guestCastDuration=.4;
    hero.invuln=Math.max(hero.invuln,.45);hero.visual.play(name,.4);
    guestCombat.begin(hero.character,name);
    showSkillCastName(name,ROSTER[hero.character].skills[idx]);
    return;
  }
  const def = SKILLS[name];
  if (name === 'ult') { if (hero.qi < GAUGE.qiMax) return; hero.qi = 0; game.ultUsed = true; }
  else {
    const again = name === 'skill1' && hero.cds.again > 0; // 衝拳兩段：衝完一小段時間內可以再衝一次，不重算等待
    if ((hero.cds[name] || 0) > 0 && !again) return;
    if (again) hero.cds.again = 0; else { hero.cds[name] = def.cd; if (name === 'skill1' && boon.dash) hero.cds.again = def.dur + 1.1; }
    hero.wideDash = again && boon.dash > 1 ? 1.35 : 1; bossNext.skill(name);
  }
  faceForAction(mv, 12);
  hero.state = name; hero.t = 0; hero.data = { step: 0, hitSet: new Set(), from: hero.pos.clone(), tick: 0 };
  hero.visual.play(name, def.dur);
  if(name==='ult')audio.sfx('beam_start');else if(name==='skill1')audio.sfx('dash');
  if (name === 'skill1') { hero.invuln = Math.max(hero.invuln, def.dur); glow?.punchStart(hero, forward(hero.yaw), 0.24); }
  if (name === 'ult') {
    hero.invuln = Math.max(hero.invuln, def.dur + 0.3);
    beam=glow?glow.beam(def.width,def.length):beamInk(def.width,def.length,0);
    hero.visual.root.position.copy(hero.pos);
    hero.visual.root.rotation.y = hero.yaw;
    placeCourageBeam(beam, hero, def.length);
    if (glow) glow.beamStart(hero.pos, forward(hero.yaw, beamForward), def.dur, beam.position);
    else { beam.scale.x = beam.scale.y = .01; fx.releaseWave(hero.pos,4,0xe1ff9c,.42); }
    scene.add(beam);
    game.shake = 0.5;
    say('ult');
  }
  showSkillCastName(name,def.name);
}

function endUlt() {
  audio.stopLoop('beam_loop');
  if(beam)audio.sfx('beam_end');
  if (beam) { disposeOwned(beam); beam = null; }
}

function updateHero(dt) {
  hero.t += dt;
  if(hero.guestBurstT>0){hero.guestBurstT=Math.max(0,hero.guestBurstT-dt);if(!hero.guestBurstT)hero.visual.glow(false);}
  if((godMode()||guest())&&!game.final&&hero.form==='brave'){hero.courage=GAUGE.courageMax;hero.mode='courage';}
  hero.invuln = Math.max(0, hero.invuln - dt);
  for (const k of Object.keys(hero.cds)) hero.cds[k] = Math.max(0, hero.cds[k] - dt);
  if (hero.hurtStreakT > 0) { hero.hurtStreakT -= dt; if (hero.hurtStreakT <= 0) hero.hurtStreak = 0; }
  hero.visual.update(dt);
  if (hero.state !== 'free' || hero.stunT > 0) walkVelocity.set(0, 0, 0);
  if (hero.state === 'dead') return;

  // 擊退、定身、緩速、封招
  moveHeroBy(hero.kb.x * dt, hero.kb.z * dt);
  hero.kb.multiplyScalar(Math.max(0, 1 - 7 * dt));
  hero.slowT = Math.max(0, hero.slowT - dt);
  hero.silenceT = Math.max(0, hero.silenceT - dt);
  if (hero.stunT > 0) {
    hero.stunT -= dt;
    hero.visual.play('stun');
    input.takeActions();
    clampArena(hero.pos, HERO.radius);
    return;
  }

  // 計量隨時間的變化
  if (hero.form === 'brave') {
    if (hero.mode === 'burst') hero.burstT -= dt; else if (!godMode()&&!guest()) hero.courage -= GAUGE.courageDrain * dt * braveDrain(); // 天下無敵：勇氣不衰減，保持勇氣超人
    const over = !guest()&&(!godMode()||game.final)&&(hero.mode === 'burst' ? hero.burstT <= 0 : hero.courage <= 0);
    if (over && hero.state === 'free') { revert(); return; }
  } else if (enemies.some(alive)) {
    hero.farT = nearestEnemy(GAUGE.courageFarDist) ? 0 : hero.farT + dt;
    if (hero.farT > GAUGE.courageFarDelay) { addCourage(-GAUGE.courageFarDrain * dt); say('far'); }
  }

  const mv = moveInput();
  const actions = input.takeActions().filter(a => { if (a !== 'item') return true; useItem(); return false; });
  if (input.held.has('attack') && !actions.includes('attack')) actions.push('attack'); // 按住連打
  const baseSpeed=stats().speed;
  const speed = baseSpeed * (hero.slowT > 0 ? 0.55 : 1) * (hasDebuff('sleepy') ? 0.6 : 1); // 揹鍋、想睡時變慢
  if (hasDebuff('confuse')) { mv.x = -mv.x; mv.y = -mv.y; } // 謠言：方向顛倒
  hero.movingT = mv.len > 0 ? 0 : hero.movingT + dt;
  const combo = heroCombo();

  const act = (a) => {
    if (a === 'attack') startAttack((hero.combo + 1) % combo.length, mv);
    else if (a === 'dodge') startDodge(mv);
    else if (a === 'transform') {
      if(guest()){startGuestBurst();return;}
      if (hero.form !== 'brave' && canTransform() && hero.courage >= GAUGE.courageMax) {
        hero.state = 'transforming'; hero.t = 0;
        hero.visual.play('transform');
        hero.visual.glow(true, 0xfff7c2);
        audio.startLoop('transform_charge',false);
        if (!save.seenTransform) {
          // 全遊戲只播一次的完整變身演出（企劃書 4.6）
          save.seenTransform = true; writeSave();
          const back = game.bgm;
          setBgm('bgm_transform');
          runDialog(FIRST_TRANSFORM, () => {
            setBgm(back);
            hero.t = GAUGE.transformMax;
          }, 'stars');
        }
      } else if (!canTransform() && hero.form !== 'brave') popup(hero.pos, 2.6, stage().map === 3 ? '（圍巾是灰的）' : '（還不會變身）', 'guard');
    } else startSkill(a, mv);
  };

  if(hero.state==='guestCast'){if(hero.t>=hero.guestCastDuration)hero.state='free';}
  else if (hero.state === 'free') {
    hero.comboGap += dt;
    if (hero.comboGap > 0.6) hero.combo = -1;
    let groundSpeed;
    if (motionRoutePreview) {
      const travel = followPlayerInput(hero.pos, moveHeroBy, mv, speed, dt);
      groundSpeed = travel.speed;
      if (travel.yaw !== null) hero.yaw = travel.yaw;
      if(NEW_ACTOR_MOTION)hero.visual.playLocomotion(groundSpeed);
      else if (groundSpeed > .05) hero.visual.playStride('run',Math.max(.48,groundSpeed/baseSpeed));
      else hero.visual.play('idle');
    } else {
      groundSpeed = advancePlayerStride(walkVelocity, hero.pos, moveHeroBy, mv, speed, dt);
      if (mv.len && groundSpeed > .05) hero.yaw = turnPlayer(hero.yaw, walkVelocity.x, walkVelocity.z, dt);
      hero.visual.playLocomotion(groundSpeed);
    }
    // Do not turn the idle model toward a target on the same frame that Angel Q fires.
    if (mv.len === 0 && groundSpeed < .05 && !actions.some(isAngelStraightCast)) trackAttackLock();
    for (const a of actions) { if (hero.state !== 'free') break; act(a); }
  } else if (hero.state === 'transforming') {
    // 可按住拖延 1–3 秒，全程無敵；拖越久衝擊波越強
    hero.invuln = Math.max(hero.invuln, 0.2);
    if (Math.floor(hero.t * 6) !== Math.floor((hero.t - dt) * 6)) fx.ring(hero.pos, 3 + hero.t, 0.6, 0xfff7c2, 0.3);
    const holding = input.held.has('transform');
    if ((hero.t >= GAUGE.transformMin && !holding) || hero.t >= GAUGE.transformMax) finishTransform();
  } else if (hero.state === 'attack') {
    const c = combo[hero.combo];
    if (!hero.hitDone) trackAttackLock();
    // Finish the travelling step before the hips drive over the planted foot.
    const plantAt = c.heavy ? c.hitAt : c.hitAt*.56;
    const advanceTime = Math.max(0, Math.min(dt, plantAt - (hero.t - dt)));
    if (advanceTime > 0) advanceLockedAttack(c.lunge * advanceTime / plantAt);
    const fist = !c.heavy && hero.visual.fists?.[hero.combo];
    if (fist && !hero.hitDone) {
      hero.visual.root.position.copy(hero.pos);
      hero.visual.root.rotation.y = hero.yaw;
      hero.punchPath.push(fist.getWorldPosition(new THREE.Vector3()));
    }
    if (!hero.hitDone && hero.t >= c.hitAt) {
      hero.hitDone = true;
      const brave = hero.form === 'brave';
      const color = hero.character==='nightmare' ? 0xb46cff : brave ? 0xffbb5d : hero.form==='worker' ? 0xb3e6fa : 0xffd289;
      if (c.heavy) fx.slash(hero.pos,hero.yaw,c.range,Math.min(c.arc,Math.PI*2),color,1,1);
      else if (fist && hero.character!=='nightmare') fx.punchTrace(hero.punchPath,color);
      if(c.heavy)fx.releaseWave(hero.pos,c.range,hero.character==='nightmare'?0xbb65ff:0xffc061,.32);
      const contact = fist && hero.punchPath.at(-1);
      const swing = contact && contact.clone().sub(hero.punchPath[Math.floor((hero.punchPath.length-1)*.5)]);
      if (swing) { swing.y=0; swing.normalize(); }
      const hits = arcStrike(hero.pos, hero.yaw, c.range, c.arc, c.mult, {kb:c.kb, launch:c.launch, heavy:c.heavy, src:'combo', fist:contact, swing});
      if (contact && hits && game.hitstop>0) game.hitstop=Math.max(game.hitstop,brave ? .075 : .05);
    }
    for (const a of actions) {
      if (a === 'attack') hero.queued = true;
      else if (hero.hitDone || a === 'dodge') { act(a); if (hero.state !== 'attack') return; } // 命中後可用招式取消收招；閃避隨時可取消
    }
    if (hero.t >= c.dur) {
      if (hero.queued && hero.combo < combo.length - 1) startAttack(hero.combo + 1, mv);
      else { hero.state = 'free'; hero.comboGap = 0; if (hero.combo === combo.length - 1) hero.combo = -1; }
    }
  } else if (hero.state === 'dodge') {
    const f = forward(hero.yaw);
    moveHeroBy(f.x * 17 * dt, f.z * 17 * dt);
    if (hero.t >= 0.28) hero.state = 'free';
  } else if (hero.state === 'pushPalm') {
    const p=PUSH_PALM;
    if(!hero.hitDone&&hero.t>=p.windup){
      hero.hitDone=true;
      fx.slash(hero.pos,hero.yaw,p.range,p.arc,0xffdc9b,1,.8);
      const f=forward(hero.yaw),tip=hero.pos.clone().addScaledVector(f,1.35);
      fx.burst(tip,0xf8e3b0,9,3.6,.86,.13);
      const gates=game.walkTest?[]:hallArt?.progress?.debug()??[];
      const hits=enemies.filter(e=>alive(e)&&palmTarget(hero.pos,e.pos,hero.yaw,e.def.radius,(a,b)=>!maze?.lineClear||maze.lineClear(a,b,.04),gates))
         .map(e=>damageEnemy(e,p.mult,{kb:p.kb,stun:p.stun,src:'pushPalm'}));
      tally(hits,false);
    }
    if(hero.t>=p.dur)hero.state='free';
  } else if (hero.state === 'skill1') {
    // 勇氣衝拳：長距離突進，路徑上的怪全部打飛
    const s = SKILLS.skill1;
    const before = hero.pos.clone();
    if (hero.t < 0.24) advanceLockedAttack((s.dash / 0.24) * dt);
    const wide = hero.wideDash || 1;
    lineStrike(before, hero.pos, s.width * wide, s.mult, { kb: s.kb, launch: s.launch, heavy: true, src: 'skill1' }, hero.data.hitSet);
    if (hero.cds.again > 0 && actions.includes('skill1')) hero.data.next = true;
    if (hero.data.step === 0 && hero.t >= 0.24) {
      hero.data.step = 1;
      if (glow) glow.punchEnd(hero.data.from, hero.pos, forward(hero.yaw), s.endRadius * wide, s.width * wide);
      else {
        fx.trail(hero.data.from,hero.pos,s.width*wide,0xffaf44,.35);
        fx.releaseWave(hero.pos,s.endRadius*wide,0xffa648,.35);
        fx.burst(hero.pos, 0xffe08a, 24, 12, 0.4, 0.3);
      }
      areaStrike(hero.pos, s.endRadius * wide, 1.8, { kb: 10, launch: 7, heavy: true, power: 'skill' });
      game.shake = Math.max(game.shake, 0.4); jolt('skill1');
      if (feel) game.hitstop = Math.max(game.hitstop, 0.075);
    }
    if (hero.t >= s.dur) { hero.state = 'free'; if (hero.data.next) startSkill('skill1', mv); }
  } else if (hero.state === 'skill2') {
    // 氣功彈：大顆、貫穿、飛到底會爆
    const s = SKILLS.skill2;
    if (hero.data.step === 0) trackAttackLock();
    if (hero.data.step === 0 && hero.t >= 0.14) {
      hero.data.step = 1;
      fireKi(hero.pos, forward(hero.yaw));
    }
    if (hero.t >= s.dur) hero.state = 'free';
  } else if (hero.state === 'skill3') {
    // 氣功震地：大範圍把怪震飛並暈眩，外圈再一波餘震
    const s = boon.quake > 1 ? { ...SKILLS.skill3, radius: SKILLS.skill3.radius * boon.quake, ripple: SKILLS.skill3.ripple * boon.quake } : SKILLS.skill3;
    if (hero.data.step === 0 && hero.t >= 0.26) {
      hero.data.step = 1;
      if(useBraveQuake)fx.braveQuake(hero.pos,s.radius,'contact',reducedBattleMotion.matches);
      else {
        fx.releaseWave(hero.pos,s.radius,0xffad45,.5);
        fx.groundFracture(hero.pos,s.radius,0xffb84b,hero.yaw,reducedBattleMotion.matches);
      }
      if(!reducedBattleMotion.matches)fx.burst(hero.pos,0xffdf91,16,useBraveQuake?7:9,.3,useBraveQuake?.15:.22);
      game.shake = Math.max(game.shake, 0.8); jolt('skill3');
      audio.sfx('boom');
      areaStrike(hero.pos, s.radius, s.mult, { kb: s.kb, launch: s.launch, stun: s.stun, heavy: true, src: 'skill3' });
      game.hitstop = Math.max(game.hitstop, feel ? 0.13 : 0.1);
    }
    if (hero.data.step === 1 && hero.t >= 0.46) {
      hero.data.step = 2;
      if(useBraveQuake)fx.braveQuake(hero.pos,s.ripple,'echo',reducedBattleMotion.matches);
      else fx.releaseWave(hero.pos,s.ripple,0xffd67d,.4);
      areaStrike(hero.pos, s.ripple, s.rippleMult, { kb: 5, launch: 5, power: 'skill' });
    }
    if (hero.t >= s.dur) hero.state = 'free';
  } else if (hero.state === 'ult') {
    // 超勇氣波：粗大的光束，可左右轉向，施放中無敵
    const s = SKILLS.ult;
    const locked = lockTarget();
    const aim = locked ? yawTo(locked) : mouseYaw();
    if (aim !== null || mv.len > 0) {
      const want = aim !== null ? aim : Math.atan2(mv.x, mv.y); // 鎖定時追著目標；否則電腦用游標帶著光束掃
      let diff = ((want - hero.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (locked) hero.yaw = want;
      else hero.yaw += THREE.MathUtils.clamp(diff, -s.turn * dt, s.turn * dt);
    }
    const f = forward(hero.yaw);
    const k = hero.t / s.dur;
    if (beam) {
      if (glow) beam.update(hero.t, s.dur, reducedBattleMotion.matches);
      else {
        beam.userData.mat.uniforms.phase.value=k;
        const w = k < 0.08 ? k / 0.08 : k > 0.9 ? (1 - k) / 0.1 : 1 + Math.sin(hero.t * 50) * 0.06;
        beam.scale.set(Math.max(0.01, w), Math.max(0.01, w), 1);
      }
    }
    hero.data.tick -= dt;
    hero.data.zapT = (hero.data.zapT || 0) - dt;
    if (hero.data.tick <= 0 && k < 0.92) {
      hero.data.tick = s.tick;
      const a = hero.pos.clone().addScaledVector(f, 1);
      const b = hero.pos.clone().addScaledVector(f, s.length);
      const hits = lineStrike(a, b, s.width, s.mult, { kb: 9, launch: 4, from: hero.pos, quiet: true, power: 'ult' });
      if (hits > 0 && hero.data.zapT <= 0) { hero.data.zapT = 0.18; audio.sfx('beam_hit'); } // 節流的能量 zap，取代每 tick 的拳擊音
      game.shake = Math.max(game.shake, 0.3); jolt('tick');
    }
    if (hero.t >= s.dur) {
      const lastMuzzle = beam?.position;
      endUlt();
      const end = hero.pos.clone().addScaledVector(f, s.length * 0.5);
      areaStrike(end, s.endRadius, s.endMult, { kb: 12, launch: 10, heavy: true, power: 'ult' });
      if(glow)glow.beamEnd(hero.pos,end,s.endRadius,lastMuzzle);else fx.releaseWave(end,s.endRadius,0xc8ff75,.5);
      // 收尾：以主角為中心的全場衝擊波，場上小怪基本上一次清光（守關者只是受重傷）
      areaStrike(hero.pos, ARENA_RADIUS * 2.2, s.novaMult, { kb: 16, launch: 14, stun: 1.5, heavy: true, power: 'ult' });
      if(!glow){
        for(let i=0;i<3;i++)fx.releaseWave(hero.pos,ARENA_RADIUS*(.5+i*.36),i%2?0xf3ffa4:0xb3ee58,.56+i*.12);
        fx.dome(hero.pos, ARENA_RADIUS * 0.9, 0xc8ff8a, 0.8);
        for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = rand(4, ARENA_RADIUS - 2); fx.pillar(new THREE.Vector3(hero.pos.x + Math.sin(a) * r, 0, hero.pos.z + Math.cos(a) * r), 1.4, 16, 0xe8ffc0, 0.7); }
        fx.burst(hero.pos, 0xc8ff8a, 60, 22, 0.6, 0.4);
      }
      game.shake = 1.4; game.hitstop = Math.max(game.hitstop, feel ? 0.2 : 0.16); jolt('final');
      audio.sfx('boom');
      popup(hero.pos, 3.2, '全．場．清．空', 'shout',hero.character||'brave');
      hero.state = 'free';
    }
  }

  clampArena(hero.pos, HERO.radius);
}

// ---------- 飛行物 ----------

// 主角親手打的與助陣的氣功彈同一顆；助陣那顆只是威力減半、不算進默契
function fireKi(from, f, power = 1, assist = false) {
  const s = SKILLS.skill2, g = new THREE.Group();
  g.add(lighten(kiOrb(s.radius)));
  g.position.set(from.x, 1.2, from.z).addScaledVector(f, 1.2);
  scene.add(g);
  shots.push({ mesh: g, vel: f.clone().multiplyScalar(s.speed), life: s.life, radius: s.radius, mult: s.mult * power, hostile: false, hitSet: new Set(), blast: s.blast, blastMult: s.blastMult * power, src: 'skill2', assist });
  fx.projectileWake(g,shots.at(-1).vel,s.radius,0xa5ed63);
  if (glow) { glow.kiShot(from, f, g, s.life); jolt('heavy'); } else fx.releaseWave(from,3,0xbfee75,.25);
  audio.sfx('ki_shot');
}

// 氣功彈分裂：各自飛向最近的不同敵人，沒有就平均散開
function splitKi(shot, n) {
  const at = shot.mesh.position, base = Math.atan2(shot.vel.x, shot.vel.z), near = enemies.filter(e => alive(e) && !e.fly && dist2d(e.pos, at) < 15).sort((a, b) => dist2d(a.pos, at) - dist2d(b.pos, at));
  for (let i = 0; i < n; i++) {
    const e = near[i], yaw = e ? Math.atan2(e.pos.x - at.x, e.pos.z - at.z) : base + (i - (n - 1) / 2) * (Math.PI * 2 / n), g = new THREE.Group();
    g.add(lighten(kiOrb(1))); g.position.set(at.x, 1.2, at.z); scene.add(g);
    shots.push({ mesh: g, vel: forward(yaw).multiplyScalar(20), life: e ? Math.min(.6, Math.max(.12, dist2d(e.pos, at) / 20)) : .4, radius: 1, mult: .3, hostile: false, hitSet: new Set(), blast: 4, blastMult: .5, src: 'skill2', mini: true });
    fx.projectileWake(g, shots.at(-1).vel, 1, 0xa5ed63);
  }
}

function updateShots(dt) {
  for (const s of shots) {
    s.life -= dt;
    if(s.owner&&(!alive(s.owner)||s.owner.shield||s.owner.untouchable)){s.life=0;continue;}
    s.mesh.position.addScaledVector(s.vel, dt);
    if(s.pan)s.mesh.rotation.y+=dt*13;
    if(s.mesh.name==='Dragon breath')advanceBreath(s.mesh,dt,reducedBattleMotion.matches);
    const {x,z}=s.mesh.position, bounds=maze?.startAtSpawn&&maze.bounds;
    const out=bounds
      ?x<bounds.minX-3||x>bounds.maxX+3||z<bounds.minZ-3||z>bounds.maxZ+3
      :Math.hypot(x,z)>ARENA_RADIUS+3;
    if (s.hostile && maze && maze.blocked(s.mesh.position)) s.life = 0; // 敵人的子彈會被牆擋下
    if (s.hostile && s.pan) bossNext.deflect(s);
    if (s.returned) bossNext.returned(s, dt);
    else if (s.hostile) {
      if (dist2d(s.mesh.position, hero.pos) < s.radius + HERO.radius && hero.invuln <= 0 && hero.state !== 'transforming') {
        if(s.pan)audio.sfx('pan_hit');
        if (s.pan && hero.form !== 'brave') { hero.slowT = 2.5; popup(hero.pos, 2.9, '（揹鍋）', 'guard'); }
        if (s.silence) hero.silenceT = s.silence;
        hurtHero(s.dmg,{direction:s.vel}); s.life = 0;
      }
      // 我方的大招可以把敵方彈打掉
      for (const o of shots) if (!o.hostile && dist2d(o.mesh.position, s.mesh.position) < o.radius) s.life = 0;
    } else {
      const res = [];
      for (const e of enemies) {
        if (s.hitSet.has(e) || !alive(e)) continue;
        if (dist2d(s.mesh.position, e.pos) < s.radius + e.def.radius) { s.hitSet.add(e); res.push(damageEnemy(e, s.mult, { from: hero.pos, kb: 9, launch: 6, src: s.src })); }
      }
      const source = s.assist ? 'assist' : hitSource;
      asSource(source, () => tally(res, false));
      s.mesh.rotation.y += dt * 6;
      if (s.life <= 0 || out) {
        audio.sfx('ki_blast');
        if (boon.split && s.src === 'skill2' && !s.assist && !s.mini) splitKi(s, boon.split);
        if (s.mini) { if (glow) glow.kiBlast(s.mesh.position, s.blast); else fx.releaseWave(s.mesh.position, s.blast, 0xb9ff62, .3); }
        else if (glow) { glow.kiBlast(s.mesh.position, s.blast); jolt('skill2'); game.hitstop = Math.max(game.hitstop, 0.1); }
        else { fx.releaseWave(s.mesh.position,s.blast,0xb9ff62,.4); fx.burst(s.mesh.position, 0x9be564, 24, 10, 1, 0.3); }
        asSource(source, () => areaStrike(s.mesh.position, s.blast, s.blastMult, { kb: 10, launch: 8, heavy: true, power: 'skill' }));
        s.life = 0;
      }
    }
    if (s.life <= 0 || out) {
      disposeShot(s.mesh);
      if (s.hostile) fx.burst(s.mesh.position, 0xff5a4f, 6, 3, s.mesh.position.y);
      s.gone = true;
    }
  }
  shots = shots.filter((s) => !s.gone);
}

// ---------- 流程 ----------

let lastOverlay = null;
let pendingVictory = null;
function showOverlay(config) {
  progressReset.refresh();
  lastOverlay = config;
  $('ov-run').hidden=true;
  $('ov-opening').hidden = true;
  $('ov-replay').hidden = config.outcome !== 'ending';
  if(config.outcome === 'ending') $('ov-replay').textContent = t('重播結局');
  const { title, text, note, btn, next, easy, outcome = 'clear', stats, nextLabel = '下一關' } = config;
  $('overlay').dataset.outcome = outcome;
  if(outcome!=='clear')$('overlay').classList.remove('victory-arrive');
  $('overlay').classList.remove('menu', 'stages');
  $('ov-menu').textContent = t(outcome === 'ending' ? '直接選關' : '選關'); // 破關結算：直接選關＝自由挑戰、不計刷
  $('ov-logo').hidden = true;
  $('ov-local-logo').hidden = true;
  $('ov-title').hidden = false;
  $('overlay').classList.add('result');
  setSystemArt($('ov-title'), title);
  $('ov-text').textContent = typeof text === 'function' ? text() : text;
  $('ov-text').classList.toggle('result-stats', Boolean(stats));
  if (stats) {
    const heading = document.createElement('strong');
    heading.className = 'result-stage';
    heading.textContent = `${stats.id}　${t(stats.name)}`;
    const time = document.createElement('span');
    const kills = document.createElement('span');
    time.className = kills.className = 'result-metric';
    for (const [node, label, value] of [[time, t('用時・秒'), stats.time], [kills, t('擊倒'), stats.kills]]) {
      const caption = document.createElement('small'); caption.textContent = label;
      const number = document.createElement('b'); number.textContent = value;
      node.append(caption, number);
    }
    $('ov-text').replaceChildren(heading, time, kills);
  }
  $('ov-load').textContent = (typeof note === 'function' ? note() : note) || '';
  $('ov-btn').textContent = typeof btn==='function'?btn():t(btn);
  $('ov-btn').disabled = false;
  $('ov-next').hidden = !next;
  $('ov-btn').classList.toggle('ghost', Boolean(next)); // one primary action per result
  $('ov-next').textContent = t(nextLabel);
  $('ov-easy').hidden = !easy;
  $('ov-menu').hidden = false;
  $('ov-stages').hidden = true;
  $('ov-diff').hidden = true;
  $('hud').hidden = true;
  $('overlay').hidden = false;
  renderRunResult(outcome);
}

function renderRunResult(outcome){
  document.getElementById('run-result')?.remove();if(!['ending','clear'].includes(outcome))return;
  const total=outcome==='ending',result=total?runs.result:runs.stageResult,box=document.createElement('section');box.id='run-result';
  const title=document.createElement('h3');title.textContent=total?tr('全關通關時間總和','TOTAL OF ALL STAGES','全ステージ合計タイム'):tr('本關最快 3 次','STAGE BEST 3','このステージのベスト3');box.append(title);
  const time=document.createElement('strong');time.textContent=result?formatTime(result.seconds):tr('選關體驗・不列榜','Unranked preview','体験・記録対象外');if(total)box.append(time);
  const heading=document.createElement('p');heading.textContent=tr('本機・同難度 TOP 3','LOCAL · SAME DIFFICULTY · TOP 3','この端末・同難易度 TOP 3');box.append(heading);
  const list=document.createElement('ol');for(const row of result?.rows||[]){const li=document.createElement('li');li.textContent=`${formatTime(row.seconds)}  ·  ${row.date||''}`;list.append(li);}box.append(list);
  const note=document.createElement('p');note.textContent=guest()?t('夢境換角：通關進度照常保存，不列入一般計時排行。'):!result?.ranked?(total?tr('完整從序章挑戰，不使用跳關，才能列入總榜。','Complete all stages without shortcuts to rank.','全ステージをスキップなしでクリアすると合計記録対象になります。'):result?.boons?tr('帶著強化的成績不列入單關排行。','Runs with upgrades stay off the stage table.','強化ありの記録はステージ順位の対象外です。'):tr('跳關預覽不列入紀錄。','Preview shortcuts are unranked.','スキップ体験は記録対象外です。')):result.rank?tr(`第 ${result.rank} 名！再快一點，突破自己。`,`Rank ${result.rank}! Beat your best.`,`${result.rank} 位！自分の記録を超えよう。`):tr('這記錄太爛，我還需要更多勇氣！','This record sucks. I need more courage!','この記録はひどい。もっと勇気が必要だ！');box.append(note);
  if(result&&!result.saved){const warning=document.createElement('p');warning.textContent=tr('無法保存紀錄，本次仍可查看。','Record could not be saved.','記録を保存できませんでした。');box.append(warning);}
  $('ov-text').after(box);if(total)$('ov-btn').textContent=tr('從序章開始重玩','Restart from the prologue','序章からやり直す');
}
function endGame(win) {
  if(win)return clearStage();
  if(game.phase!=='playing')return;
  guestCombat.clear();nightmareBossSkills.clear();
  audio.stopCelebration();game.fails++;game.phase='cinematic';game.paused=false;audio.stopLoops();input.takeActions();$('hud').hidden=true;
  cinematics.defeat(()=>{game.phase='over';game.bgm=null;audio.playBgm(audio.tracks.bgm_defeat?'bgm_defeat':null);
    const bossRetry = game.bossSpawned;
    const hasWaves = game.waves.length > 0;
    showOverlay({
      outcome:'defeat', title:'倒 下', text:()=>`${stage().id}　${t(stage().name)}`,
      note:()=>{
        if (!bossRetry) return tr('只要還願意站起來，這就不是結局。','If you stand up again, this is not the end.','もう一度立ち上がれば、これで終わりじゃない。');
        return hasWaves
          ? tr('重試會從本關第 1 波開始。','Retrying takes you back to wave 1.','このステージの第1波からやり直します。')
          : tr('重試會從頭開始這場王戰。','Retrying restarts the boss fight.','ボス戦の最初からやり直します。');
      },
      btn:()=>bossRetry ? tr('從頭再戰一次！','Restart stage','もう一度挑戦！')
        : tr('我不甘心，我還要再試一次','I WILL NOT GIVE UP. LET ME TRY AGAIN.','諦めたくない。もう一度挑戦する！'),
      easy:game.fails>=2&&diff>0
    });
  },{short:game.fails>=2});
}

function playBossKO() {
  if (game.bossKoPlayed) return;
  game.bossKoPlayed = true;
  audio.sfx('boss_ko');
}
function clearStage() {
  if (game.phase !== 'playing') return; // One award / one victory screen per clear.
  guestCombat.clear();nightmareBossSkills.clear();
  const st = stage(), index = game.stage, last = index === STAGES.length - 1;
  if(st.boss)playBossKO(); // Includes quick-clear and scripted victory paths.
  if(st.boss&&!guest()&&!game.victoryShown){game.victoryShown=true;game.phase='cinematic';setBgm(bossBgm());$('hud').hidden=true;audio.stopLoops();input.takeActions();cinematics.victory(BOSS_GROUPS[st.boss]||[st.boss],()=>{game.phase='playing';clearStage();});return;}
  runs.clear(index,last);
  const stats = { id: st.id, name: st.name, time: (runs.stageResult?.seconds??game.time).toFixed(0), kills: game.kills };
  game.phase = 'over'; game.fails = 0; game.paused = false;
  audio.stopLoops(); input.takeActions();
  const jumped=jumpedAhead(index);
  const newlyCleared=!jumped&&!save.cleared.includes(st.id);
  if(newlyCleared)save.cleared.push(st.id);
  if(last){queueEnding(save,stats,guest());if(jumped)save.pendingEnding.credited=true;} // a free visit plays the ending but is not a new round
  if(newlyCleared||last)writeSave();
  if(st.grant)st.grant.split('+').forEach(ability=>game.abilities.add(ability));
  game.bgm = null; audio.stopBgm(); audio.stopCelebration();
  if (hero.form === 'brave'&&!guest()) revert(true);
  audio.playBgm('bgm_victory'); audio.sfx('win'); audio.sfx('victory_human_cheer');
  pendingVictory = { index, st, last, stats };
  showOverlay({outcome:'clear', title:'突 破', stats,
    note:()=>guest()?quoted(t(ROSTER[hero.character].name),t(ROSTER[hero.character].win)):st.grantName ? tf('得到：{0}',st.grantName.split('、').map(t).join(lang==='en'?', ':'、')) : t('小天使：「還行。」'),
    btn:'再打一次', next:true, nextLabel:last?'繼續':'下一關'});
  $('overlay').classList.remove('victory-arrive');void $('overlay').offsetWidth;
  $('overlay').classList.add('victory-arrive');
  $('ov-next').focus({preventScroll:true});
}

function continueVictory() {
  const result = pendingVictory;
  if (!result || game.phase !== 'over') return;
  pendingVictory = null; // Repeated taps cannot advance twice.
  $('overlay').hidden = true;
  if (result.last) {
    finishJourney();
  } else {
    if(guest()){startStage(result.index+1);return;}
    if (result.st.outro?.length) setBgm('bgm_talk');
    const outro=guest()?[[supportName(),hero.character==='angel'?'妳剛剛真的很帥。':'你做到了。'],[ROSTER[hero.character].name,hero.character==='angel'?'現在才知道？':'……你沒有走，真好。']]:result.st.outro;
    runDialog(outro, () => startStage(result.index + 1));
  }
}

function finishJourney(){
  const result=save.pendingEnding;
  if(!result||game.phase==='cinematic')return;
  if(creditEnding(save))writeSave();
  playEnding(async () => {
    await announceUnlocks();
    delete save.pendingEnding;writeSave();
    game.phase='over';
    showOverlay({outcome:'ending',title:'醒 來',stats:result.stats,
        text:()=>t('他知道自己要往哪走了。'),note:()=>t('小天使留下的便利貼：「還行。」'),btn:'再打一次'});
  },result.creditsOnly);
}

function playEnding(done,creditsOnly=guest()) {
  game.phase = 'cinematic';
  $('overlay').hidden = true; $('hud').hidden = true;
  cinematics.ending(() => { input.takeActions(); done(); },creditsOnly);
}

function update(dt) {
  if (game.hitstop > 0) { game.hitstop -= dt; fx.update(dt * 0.2); return; } // 命中頓幀
  game.time += dt;
  // 危機模式：血快見底又沒救援次數時，補更多小兵給玩家割草回血的機會
  game.desperate = game.phase === 'playing' && hero.state !== 'dead' && hero.hp > 0 && hero.hp < hero.maxHp * 0.25 && game.rescues <= 0;
  game.counterT=Math.max(0,game.counterT-dt);
  if(game.bossSpawned&&!game.pressure&&(game.bossFightTime=(game.bossFightTime||0)+dt)>=45&&D().pressure){game.pressure=true;banner(tr('久戰加壓！','PRESSURE!','長期戦！'));if(audio.tracks['bgm_boss_rage'])setBgm('bgm_boss_rage');}
  if (game.comboT > 0) { game.comboT -= dt; if (game.comboT <= 0) game.combo = 0; }
  updateHero(dt);
  burstAura.update(hero,game);
  if((guest()||guestCombat.busy)&&hero.state!=='dead')guestCombat.update(dt);
  updateItems(dt);
  nightmareBossSkills.update(dt);bossNext.update(dt);
  if(game.phase!=='playing'&&game.phase!=='ending')return;
  if (maze) maze.updateFlow(hero.pos);
  updateDebuffs(dt);
  const attackers = { melee: 0, ranged: 0 };
  for (const e of enemies) if (e.state === 'windup' && !e.def.boss) { if (e.def.ranged) attackers.ranged++; else attackers.melee++; }
  for (const e of enemies) {
    e.floorAnchor.copy(e.pos);
    updateEnemy(e, dt, attackers);
    if(game.phase!=='playing'&&game.phase!=='ending')return;
    clampArena(e.pos,bodyRadius(e),e.floorAnchor);
    e.floorAnchor.copy(e.pos);
  }
  enemies = enemies.filter((e) => !e.gone);
  heroFloorAnchor.copy(hero.pos);
  separate();
  clampArena(hero.pos,HERO.radius,heroFloorAnchor);
  // Movement and separation must finish before rendering either enemy or lock marker.
  for (const e of enemies) {
    clampArena(e.pos,bodyRadius(e),e.floorAnchor);
    guestCombat.repelEnemy(e);
    const groundSpeed = e.strideMode && e.state==='chase' ? finishEnemyStride(e,dt) : 0;
    e.visual.root.position.set(e.pos.x,e.y,e.pos.z);
    crowdVisual.animate(e,dt,groundSpeed);
  }
  updateShots(dt);
  updateHazards(dt);
  updateAmbush(dt);
  updateTaunts(dt);
  hero.visual.root.position.copy(hero.pos);
  hero.visual.root.rotation.y = hero.yaw;
  if (beam) {
    placeCourageBeam(beam, hero, SKILLS.ult.length);
    glow?.beamHold(hero.pos, forward(hero.yaw, beamForward), hero.t, SKILLS.ult.dur, beam.position);
  }
  fx.update(dt);
  if (hero.hp<hero.maxHp && !game.walkTest && hallArt?.collectForestSupplies?.(hero.pos)) {
    hero.hp=Math.min(hero.maxHp,hero.hp+Math.round(hero.maxHp*.18));
    banner(tr('找到林間補給','Forest supplies found','森の補給を発見'));
    fx.ring(hero.pos,.2,1.65,0xcda2de,.48);
  }

  // 關卡流程：一波一波 →（中途事件）→ 守關者 → 過關
  feedQueue(dt);
  feedBossFodder(dt);
  feedDesperation(dt);
  // 王倒了直接過關：清掉場上剩下的小兵，不用再補刀。
  // 用 state!=='dead'（而非 alive）判斷：登場中(spawn)的王也算存在，只有真的死了才過關，否則王一出場就被誤判成過關。
  if (game.phase === 'playing' && game.bossSpawned && !game.victoryShown && enemies.some((e) => e.def.boss) && !enemies.some((e) => e.def.boss && e.state !== 'dead')) {
    for (const e of enemies) if (alive(e) && !e.def.boss) { e.state = 'dead'; e.t = 0; if (e.bar) e.bar.remove();if(e.controlBadge)e.controlBadge.remove(); e.visual.play('die', 0.6); fx.ring(e.pos, 0.2, 2, 0xffffff, 0.3); }
    clearStage();
    return;
  }
  if (game.phase === 'playing' && !game.walkTest && !game.queue.length && enemies.every((e) => e.state === 'dead')) {
    const st = stage(), prog = hallArt?.progress;
    if (rushRoute && !game.bossSpawned && prog.release(game.wave)){
      game.waveTimer=0;
      textIfChanged('quest-wave',rushObjective());
      audio.sfx('wave');
    }
    function seekEncounter(kind){
      if(hallArt?.objective && !rushRoute)textIfChanged('quest-wave',tr('前往小地圖的金色圓圈','Reach the gold ring on the minimap','ミニマップの金の輪へ'));
      // First approach isn't a clear-after-fight hint. On real room transitions,
      // guide toward a walkable first leg rather than through walls.
      const target = motionRoutePreview && (rushRoute || game.wave>=0) ? routeTarget(kind) : null;
      if (target && maze) {
        routeEnd.set(target.x,0,target.z);
        const goal = maze.nearestWalkable?.(routeEnd,HERO.radius+.03) ?? routeEnd;
        if (maze.lineClear(hero.pos,goal,HERO.radius)) routeHeading.copy(goal).sub(hero.pos).setY(0).normalize();
        else maze.steer(hero.pos,goal,routeHeading,HERO.radius);
        const onRadar = {x:goal.x,z:goal.z};
        const following = routeEnd.copy(hero.pos).addScaledVector(routeHeading,.45);
        const direction = routeHeading.lengthSq()>.01 && maze.lineClear(hero.pos,following,HERO.radius) ? routeHeading : null;
        const points=direction?routeRibbonPoints(hero.pos,direction,maze.lineClear,HERO.radius):[];
        routeGuide = {kind, direction, target:onRadar, points};
      } else routeGuide = null;
      game.waveTimer=.2;
    }
    game.waveTimer -= dt;
    if (game.waveTimer > 0) return;
    game.waveTimer = 1.4;
    if (boon.heal && game.wave >= 0 && !game.bossSpawned && game.healedWave !== game.wave) {
      game.healedWave = game.wave; const was = hero.hp; hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * boon.heal);
      if (hero.hp > was) { popup(hero.pos, 2.8, `+${Math.round(hero.hp - was)}`, 'good'); fx.ring(hero.pos, .3, 2.4, 0x7dff9a, .5); }
    }
    if (st.mid && !game.midDone && game.wave === st.mid.afterWave) {
      // 中途找回能力（地圖三）
      game.midDone = true;
      runDialog(guest()?[[supportName(),'下一段路打開了，繼續前進。'],[ROSTER[hero.character].name,hero.character==='angel'?'知道了，別搶我的台詞。':'……我會走下去的。']]:st.mid.dialog, () => {
        st.mid.grant.split('+').forEach((g) => game.abilities.add(g));
        angel.visual.root.scale.setScalar(guest()?1:1);
        hero.readySaid = false;
        if(st.mid.grant.split('+').includes('transform')){
          hero.courage = GAUGE.courageMax;
          hero.farT = 0;
          addCourage(0);
        }
        popup(hero.pos, 2.8, guest()?tr('前路開啟','The way is open','道が開いた'):'可以變身了', 'good');
      });
    } else if (game.wave < game.waves.length - 1) {
      if (prog && !prog.ready(game.wave + 1, hero.pos)) { seekEncounter('wave'); return; } // walk into the next room first
      if (game.wave >= 0) say('wave');
      nextWave();
    } else if (st.boss && !game.bossSpawned) {
      if (prog && !prog.readyBoss(hero.pos)) { seekEncounter('boss'); return; }
      startBossIntro();
    } else if (enemies.length === 0) {
      clearStage();
    }
  }
}

function supportTarget(out) {
  return out.set(hero.pos.x - (angel.rescueT > 0 ? 0.3 : 1.3), 0, hero.pos.z - 0.6);
}

function updateAngel(dt) {
  if (!angel.visual) return;
  if (partnerAssist.busy && game.phase !== 'playing' && game.phase !== 'ending') partnerAssist.clear();
  const pose = partnerAssist.pose;
  angel.rescueT=Math.max(0,(angel.rescueT||0)-dt);
  angel.assistT=Math.max(0,(angel.assistT||0)-dt);
  const target=supportTarget(tmp);
  const followX=THREE.MathUtils.clamp((target.x-angel.pos.x)*.16,-.26,.26);
  const followZ=THREE.MathUtils.clamp((target.z-angel.pos.z)*.14,-.21,.21);
  if(!pose)angel.pos.lerp(target,1-Math.exp(-4*dt));
  const root=angel.visual.root, modelCompanion=angel.visual.kind==='angel'&&!!angel.visual.actions?.idle;
  const facing=Math.atan2(hero.pos.x-angel.pos.x,hero.pos.z-angel.pos.z);
  if(modelCompanion){
    // Keep the shoulder anchor and rescue approach, but let the textured fairy hover and bank in 3D.
    angel.hoverClock=((angel.hoverClock||0)+dt)%(Math.PI*20);
    const hover=Math.sin(angel.hoverClock*4.3), bank=Math.cos(angel.hoverClock*3.8);
    root.position.set(angel.pos.x,1.5+hover*.10+(angel.rescueT>0?.07:0),angel.pos.z);
    root.rotation.set(bank*.055+followZ,facing*.40,hover*.085-followX);
  } else if(guest()&&angel.visual.actions?.idle){
    angel.hoverClock=((angel.hoverClock||0)+dt)%(Math.PI*20);
    const k=Math.sin(angel.hoverClock*4.1);
    root.position.set(angel.pos.x,2.05+k*.12,angel.pos.z);
    root.rotation.set(k*.055+followZ,facing*.42,k*.08-followX);
  } else {
    root.position.set(angel.pos.x,guest()?2.1+Math.sin(game.time*4)*.15:1.5,angel.pos.z);
    root.rotation.y=facing;
  }
  if (pose) { // 出招中：位置與姿勢由招式決定，收招後再飄回肩旁
    root.position.set(pose.x, pose.y, pose.z); root.rotation.set(pose.lean, pose.yaw, 0, 'YXZ'); root.scale.setScalar(pose.size); angel.acted = true;
  } else if (angel.acted) { angel.acted = false; for (const v of Object.values(angel.vis)) { v.root.scale.setScalar(1); v.root.rotation.order = 'XYZ'; } }
  angel.visual.update(dt);
  if(!partnerAssist.busy && (['skill1','skill2','skill3','ult'].includes(angel.visual.state)?angel.assistT===0:angel.visual.state==='rescue'&&angel.rescueT===0))angel.visual.play('idle');
  angel.quiet = Math.max(0, angel.quiet - dt);
  if (angel.sayT > 0) { angel.sayT -= dt; if (angel.sayT <= 0) $('angel-bubble').hidden = true; }
}

// ---------- 小地圖 ----------
// 整個場地縮在一個圓裡：小怪小點、較強的怪中點、守關者大點；主角是黃色箭頭，前方扇形是目前的瞄準方向。
// 畫面上方 = 遠離鏡頭的方向，和主畫面一致。
const mini = { cv: $('minimap'), ctx: $('minimap').getContext('2d'), skip: 0 };
const isElite = (e) => e.def.bar || e.def.armored || e.def.enrage || e.maxHp >= 220 || e.size > 1.2;
function aimYaw() {
  const locked = lockTarget();
  if (locked) return yawTo(locked);
  const m = mouseYaw();
  return m !== null ? m : hero.yaw;
}
// 點一下放大、再點一下縮小；記住上次的大小
const MINI_KEY = 'braveguy.minimap';
try { mini.cv.classList.toggle('big', localStorage.getItem(MINI_KEY) === 'big'); } catch { /* 讀不到就用小的 */ }
mini.cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  const big = mini.cv.classList.toggle('big');
  try { localStorage.setItem(MINI_KEY, big ? 'big' : 'small'); } catch { /* 存不了也沒關係 */ }
});
function updateMinimap() {
  if (mini.skip++ % 3) return; // 每三幀畫一次就夠
  mini.cv.classList.toggle('campus-radar',!!maze?.walkCells);
  if(maze?.walkCells){
    const goal=rushRoute ? rushRoute.objective(rushRoute.progress.cleared) : hallArt?.objective?.(game.wave+1);
    paintCampusRadar(mini,maze,hero,enemies,hazards,ambush,lockOn ? lockTargetEnemy : null,routeGuideVisible()?routeGuide.target:goal,follow?.heading);
    return;
  }
  const useArt = document.body.classList.contains('game-art') && minimapArtReady();
  mini.cv.classList.toggle('art-loaded', useArt);
  const c = mini.ctx, S = mini.cv.width, R = S / 2, k = (R - (useArt ? 28 : 10)) / ARENA_RADIUS;
  const X = (p) => R + p.x * k, Y = (p) => R + p.z * k;
  c.clearRect(0, 0, S, S);
  if (useArt) drawMinimapSprite(c, 'frame', R, R, S);
  c.save();
  c.beginPath(); c.arc(R, R, useArt ? R - 22 : R, 0, Math.PI * 2); c.clip();
  if (useArt) drawMinimapSprite(c, 'ground', R, R, S - 44);
  c.strokeStyle = '#ffffff30'; c.lineWidth = 2;
  c.beginPath(); c.arc(R, R, ARENA_RADIUS * k, 0, 6.283); c.stroke();
  c.beginPath(); c.arc(R, R, ARENA_RADIUS * k * 0.5, 0, 6.283); c.stroke();
  if (maze) { c.fillStyle = '#e9f2ffb0'; for (const w of maze.walls) c.fillRect(X({ x: w.x0, z: 0 }), R + w.z0 * k, (w.x1 - w.x0) * k, (w.z1 - w.z0) * k); }
  // 危險區
  for (const h of hazards) { c.fillStyle = '#ff3b3040'; c.beginPath(); c.arc(X(h.pos), Y(h.pos), Math.max(3, h.r * k), 0, 6.283); c.fill(); }
  // 瞄準方向：扇形
  const yaw = aimYaw(), a = Math.atan2(Math.cos(yaw), Math.sin(yaw)); // 世界 +z 對應畫面往下
  const hx = X(hero.pos), hy = Y(hero.pos);
  const g = c.createRadialGradient(hx, hy, 0, hx, hy, 80);
  g.addColorStop(0, lockOn && lockTargetEnemy ? '#ff5a4fcc' : '#ffe98acc'); g.addColorStop(1, '#ffe98a00');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(hx, hy); c.arc(hx, hy, 80, a - 0.32, a + 0.32); c.closePath(); c.fill();
  // 怪
  const locked = lockOn ? lockTargetEnemy : null;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const boss = !!e.def.boss, r = boss ? 11 : isElite(e) ? 6.5 : 3.6;
    c.fillStyle = boss ? '#c05cff' : isElite(e) ? '#ff9a2e' : '#ff4a3d';
    c.globalAlpha = e.state === 'spawn' ? 0.4 : 1;
    if (!useArt || !drawMinimapSprite(c, boss ? 'boss' : isElite(e) ? 'elite' : 'enemy', X(e.pos), Y(e.pos), r * 2.3)) {
      c.beginPath(); c.arc(X(e.pos), Y(e.pos), r, 0, 6.283); c.fill();
    }
    c.beginPath(); c.arc(X(e.pos), Y(e.pos), r + (useArt ? 2 : 0), 0, 6.283);
    if (boss || e === locked) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
  }
  c.globalAlpha = 1;
  if (ambush && !ambush.done) {
    if (!useArt || !drawMinimapSprite(c, 'bear', X(ambush.pos), Y(ambush.pos), 22)) {
      c.fillStyle = '#b58048'; c.fillRect(X(ambush.pos) - 5, Y(ambush.pos) - 5, 10, 10);
    }
  }
  // 主角：朝向的小箭頭
  const f = Math.atan2(Math.cos(hero.yaw), Math.sin(hero.yaw));
  c.save(); c.translate(hx, hy); c.rotate(f);
  c.fillStyle = hero.form === 'brave' ? '#9be564' : '#ffd23c'; c.strokeStyle = '#10131a'; c.lineWidth = 2.5;
  if (!useArt || !drawMinimapSprite(c, 'hero', 0, 0, 26, Math.PI / 2)) {
    c.beginPath(); c.moveTo(12, 0); c.lineTo(-8, 8); c.lineTo(-4, 0); c.lineTo(-8, -8); c.closePath(); c.fill(); c.stroke();
  }
  if (useArt && hero.form === 'brave') { c.strokeStyle = '#9be564'; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.stroke(); }
  c.restore();
  c.restore();
}

// ---------- 負面狀態 ----------
const hasDebuff = (k) => (hero.debuff[k] || 0) > 0;
function applyDebuff(k, by) {
  const def = DEBUFFS[k];
  hero.debuff[k] = def.dur * (hero.form === 'brave' ? 0.5 : 1);
  if (k === 'mute') hero.silenceT = Math.max(hero.silenceT, hero.debuff[k]);
  popup(hero.pos, 3.3, `${t(def.name)}！`, 'hurt');
  fx.ring(hero.pos, 0.4, 3, def.color, 0.5);
  audio.sfx('hurt');
  if (by) bossLine(by);
}
function updateDebuffs(dt) {
  const box = $('debuffs');
  let html = '';
  for (const k of Object.keys(hero.debuff)) {
    if (hero.debuff[k] <= 0) continue;
    hero.debuff[k] -= dt;
    html += `<span style="--c:#${DEBUFFS[k].color.toString(16).padStart(6, '0')}"><b>${t(DEBUFFS[k].name)}</b> ${t(DEBUFFS[k].tip)} ${Math.max(0, hero.debuff[k]).toFixed(0)}</span>`;
  }
  if (game.pressure && game.phase === 'playing') html += `<span style="--c:#ff9a5a"><b>${tr('久戰加壓', 'Pressure', '長期戦')}</b> ${tr('魔王加速、你的傷害 −25%', 'faster boss, your damage −25%', 'ボス加速・与ダメージ −25%')}</span>`;
  if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; }
  if (hasDebuff('extort')) hero.courage = Math.max(0, hero.courage - 7 * dt);
  if (hasDebuff('guilty') && hero.form !== 'brave') hero.guilt = Math.min(hero.guiltMax * 0.98, hero.guilt + hero.guiltMax * 0.06 * dt);
  if (hasDebuff('burn')) hero.hp = Math.max(1, hero.hp - hero.maxHp * 0.02 * dt);
  mini.cv.style.visibility = hasDebuff('blind') ? 'hidden' : '';
  document.body.classList.toggle('blind', hasDebuff('blind'));

  // 守關者的狀態圈：先在主角腳下預告，一秒後爆開
  const boss = enemies.find((e) => e.def.boss && alive(e) && BOSS_DEBUFF[e.kind] && !e.untouchable);
  if (!boss || game.phase !== 'playing') { game.pulse = null; return; }
  if (game.pulse) {
    game.pulse.t -= dt;
    if (game.pulse.t <= 0) {
      const p = game.pulse; game.pulse = null;
      fx.dome(p.pos, p.r, DEBUFFS[p.kind].color, 0.4);
      if (dist2d(hero.pos, p.pos) < p.r && hero.invuln <= 0 && hero.state !== 'transforming' && hero.state !== 'dead') applyDebuff(p.kind, boss);
    }
    return;
  }
  game.pulseT -= dt;
  if (game.pulseT > 0) return;
  game.pulseT = rand(...D().pulse);
  const kinds = BOSS_DEBUFF[boss.kind], kind = kinds[Math.floor(Math.random() * kinds.length)];
  game.pulse = { pos: hero.pos.clone(), r: 4.2, t: 1.1, kind };
  fx.telegraph(game.pulse.pos, 4.2, 1.1, DEBUFFS[kind].color);
  popup(game.pulse.pos, 0.6, t(DEBUFFS[kind].name), 'guard');
}

function snapStageCamera() {
  // Evaluate the entry idle pose once, not the bobbing or attack pose every frame.
  hero.visual.update(0);
  const box = new THREE.Box3().setFromObject(hero.visual.root);
  const centerY = (box.min.y + box.max.y) * 0.5 - hero.pos.y;
  stageFocusHeight = Number.isFinite(centerY) ? centerY : 0.9;
  camTarget.copy(hero.pos);
  if (follow) { follow.reset(hero.pos); hero.yaw = hero.visual.root.rotation.y = follow.heading; }
  updateCamera(0);
  camera.updateMatrixWorld(); // First-frame projection/aiming, before rendering.
}

function shakeCamera(dt) {
  if (feel) { game.shake = Math.max(0, game.shake - dt * 1.7); feel.move(camera, game.shake, dt); return; }
  if (game.shake <= 0) return;
  game.shake = Math.max(0, game.shake - dt * 2.2);
  const s = matchMedia('(prefers-reduced-motion: reduce)').matches?0:game.shake * game.shake * 1.2;
  camera.position.x += rand(-s, s);
  camera.position.y += rand(-s, s);
}
function updateFollowCamera(dt) {
  const live = game.phase === 'playing' && !game.paused;
  const view = follow.update(dt, { hero: hero.pos, mv: live ? input.move() : { x: 0, y: 0, len: 0 }, busy: hero.state !== 'free' || !!nearestEnemy(5), crowd: enemies.reduce((n, e) => n + (alive(e) && dist2d(e.pos, hero.pos) < 11), 0),
    tall: enemies.reduce((h, e) => e.def.boss && alive(e) && dist2d(e.pos, hero.pos) < 13 ? Math.max(h, e.def.height || 0) : h, 0),
    target: live && lockOn && lockTargetEnemy ? lockTargetEnemy.pos : null, aspect: camera.aspect, zoom: camera.zoom, fixed: viewFixed });
  if (camera.fov !== view.fov) { camera.fov = view.fov; camera.updateProjectionMatrix(); }
  camTarget.copy(hero.pos);
  camera.position.copy(view.position);
  shakeCamera(dt * 1.4);
  camera.lookAt(view.look.x, view.look.y, view.look.z);
  feel?.tilt(camera, game.shake, view.fov);
  sun.position.copy(hallArt.sunFrom).multiplyScalar(34).add(hero.pos);
  sun.target.position.copy(hero.pos);
}
function updateEdgeThreats() {
  const seen = e => { const p = screenPos(e.pos, (e.def.height || 1.6) * .5); return p.visible && p.x > 0 && p.x < innerWidth && p.y > 0 && p.y < innerHeight; };
  edgeThreats.update(game.phase === 'playing' ? unseenThreats(enemies, hero.pos, follow.heading, seen) : []);
}
function updateCamera(dt) {
  if (follow) { updateFollowCamera(dt); return; }
  const fov = camera.aspect < 1 ? 58 : 42;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camTarget.lerp(hero.pos, 1 - Math.exp(-8 * dt));
  camera.position.copy(camTarget).addScaledVector(CAM_OFFSET, camera.aspect < 1 ? 1.25 : 1);
  shakeCamera(dt);
  camera.lookAt(camTarget.x, camTarget.y + stageFocusHeight, camTarget.z);
  feel?.tilt(camera, game.shake, fov);
  sun.position.set(camTarget.x - 14, 26, camTarget.z + 10);
  sun.target.position.copy(camTarget);
}

function applyQuality() {
  if (sun) sun.castShadow = Q().shadows;
  resize();
}
// level：0～2 固定用該畫質；null 回到自動（從裝置預設開始，掉幀才往下調）
function pickQuality(level) {
  qualityPicked = level !== null;
  quality = level ?? defaultQuality;
  perf.acc = perf.n = perf.slow = 0;
  try {
    localStorage.removeItem(QUALITY_KEY);
    if (qualityPicked) localStorage.setItem(QUALITY_PICK_KEY, String(level)); else localStorage.removeItem(QUALITY_PICK_KEY);
  } catch { /* 存不了也沒關係 */ }
  applyQuality();
  staticFrame = null; // 暫停中的畫面要重畫一次才看得到差別
}
// 持續掉幀就自動降一級畫質（只降不升，避免來回跳）
const perf = { acc: 0, n: 0, slow: 0 };
function watchPerformance(rawDt) {
  waveLoad.tick(rawDt,game.phase==='playing'&&!game.paused&&game.queue.length&&!game.walkTest&&paintedWave());
  if (game.phase !== 'playing' || game.paused) { crowdResolution.tick(rawDt,0,false); return; }
  if(crowdResolution.tick(rawDt,enemies.length,true)){
    renderer.setPixelRatio(Math.min(devicePixelRatio,Q().ratio)*crowdResolution.scale);
  }
  // Don't drop the old quality tier during a crowd: that tier also controls wave size.
  if(enemies.length>=36||crowdResolution.scale<1){perf.acc=perf.n=perf.slow=0;return;}
  if(quality===0||forced!==null||qualityPicked)return;
  perf.acc += rawDt; perf.n++;
  if (perf.n < 90) return;
  const avg = perf.acc / perf.n;
  perf.acc = 0; perf.n = 0;
  perf.slow = avg > 1 / 38 ? perf.slow + 1 : 0;   // 平均低於約 38 FPS
  if (perf.slow < 2) return;
  perf.slow = 0;
  quality--;
  try { localStorage.setItem(QUALITY_KEY, String(quality)); } catch { /* 存不了也沒關係 */ }
  applyQuality();
  console.info(`[效能] 畫質自動降為「${Q().name}」`);
}

let last = performance.now(), lastHud=0, staticFrame=null;
addEventListener('resize',()=>{staticFrame=null;positionCoach();placeSkillCallouts($('skill-announcements'));});
document.addEventListener('visibilitychange',()=>{last=performance.now();});
function frame(now) {
  const rawDt = (now - last) / 1000;
  const dt = Math.min(0.05, rawDt);
  last = now;
  if (orientationGate.sync()) { if(motionRoutePreview)updateRouteGuide(true); requestAnimationFrame(frame); return; }
  if (dialog?.pendingLine) showLine();
  if (document.hidden||game.phase==='loading'||game.phase==='loading-assets') { requestAnimationFrame(frame); return; }
  if (opening.active) { if(motionRoutePreview)updateRouteGuide(true); requestAnimationFrame(frame); return; }
  const firstTransformActive = game.phase === 'dialog' && dialog?.lines === FIRST_TRANSFORM && hero.state === 'transforming';
  audio.syncCombatLoops((game.phase === 'playing' || firstTransformActive) && !game.paused && !cinematics.active ? hero.state : null);
  if (cinematics.update(dt)) { if(motionRoutePreview)updateRouteGuide(true); requestAnimationFrame(frame); return; }
  if(game.phase==='cinematic'){requestAnimationFrame(frame);return;}
  menuMotion.update(now, game.phase === 'ready');
  if(game.phase==='ready'){staticFrame=null;requestAnimationFrame(frame);return;}
  const frozen=game.paused||game.phase==='over';
  const frameKey=frozen?`${game.phase}:${game.stage}:${game.paused}`:null;
  if(frameKey!==null&&staticFrame===frameKey){requestAnimationFrame(frame);return;}
  staticFrame=frameKey;
  watchPerformance(rawDt);
  if(game.phase==='playing'&&!game.paused)runs.tick(rawDt);
  if (!game.paused && (game.phase === 'playing' || game.phase === 'ending')) { update(dt); updateAngel(dt); updateCoach(); }
  else if (game.phase === 'dialog' && hero.visual) { hero.visual.update(dt); updateAngel(dt); fx.update(dt); }
  else if (hero.visual) { hero.visual.update(dt); updateAngel(dt); }
  updateCamera(dt);
  if(motionRoutePreview){ camera.updateMatrixWorld(); updateRouteGuide(); }
  if(follow)updateEdgeThreats();
  crowdVisual.classify(enemies,camera,hero.pos,lockOn?lockTargetEnemy:null);
  updateLockMarker(dt);
  if (game.phase !== 'loading' && (frozen || now-lastHud>=1000/30)) {updateHud();lastHud=now;}
  if (game.phase === 'playing' || game.phase === 'dialog') updateMinimap();
  hallArt?.update?.(frozen?0:dt);
  rushBarrier?.update(!game.walkTest);
  if (!rushRoute && hallArt?.progress && game.phase === 'playing') {
    const opened = hallArt.progress.sync({ wave: game.wave, cleared: !game.queue.length && enemies.every(e => e.state === 'dead') });
    for (const at of opened) { popup(at, 2.4, tr('通道開啟！','Passage open!','通路が開いた！'), 'good'); audio.sfx('wave'); }
  }
  burstAura.update(hero,game);
  crowdVisual.draw(()=>{
    actorShadows.update(hero,angel,enemies,ambush,!!sun?.castShadow);
    renderer.render(scene,camera);
  });
  requestAnimationFrame(frame);
}

// ---------- 啟動 ----------

function warmJapaneseFont() {
  // Japanese text is also drawn into canvas textures. Start early, but let CSS
  // and canvas fall back locally even if this optional font never responds.
  if (lang === 'ja') document.fonts?.load?.('900 64px "BG JP"', 'バカ！あっち行って！黙りなさい！近寄らないで！').catch(() => {});
}

async function boot() {
  warmJapaneseFont();
  async function loadManifest(){
  try {
    const url = new URLSearchParams(location.search).get('manifest') || 'assets/manifest.json?v=20261208roster';
    return await (await fetch(url)).json();
  } catch (err) {
    console.warn('[manifest] 讀取失敗，全部使用佔位素材', err);
  }
  return {};
  }
  const [manifest]=await Promise.all([loadManifest(),preloadImages((done,total)=>progress(76+done/total*15,tr('準備圖像','Preparing artwork','画像を準備中')+' '+done+'/'+total))]);
  audio = new GameAudio(previewMusic(manifest));
  audio.onLoading = (on) => { $('music-loading').hidden = !on; }; // 音樂進關後才下載，載的時候在任務欄提示
  setNightmareSpiritHeight(manifest.models?.brave_spirit?.height);
  const availableModels = Object.entries(manifest.models || {}).filter(([,cfg])=>cfg?.url);
  for (const [kind,cfg] of availableModels) if (deferredModelKinds.has(kind)) deferredModels.set(kind,cfg);
  const models = availableModels.filter(([kind])=>!deferredModelKinds.has(kind));
  progress(91, models.length ? '載入角色模型' : '準備角色');
  let got = 0;
  const loaded = await Promise.all(models.map(([kind, cfg]) => loadModel(kind, cfg).then((r) => { progress(91 + (++got / models.length) * 4, tf('載入角色模型 {0}/{1}', got, models.length)); return r; })));
  const ok = loaded.filter(Boolean).length;

  game.stage = firstOpenStage();
  game.abilities = stageAbilities(game.stage);
  resetHero();
  camTarget.copy(hero.pos);
  game.phase = 'ready';
  progress(96, '準備選關畫面');
  $('ov-load').textContent = models.length ? tf('已載入模型 {0}/{1}，其餘使用佔位角色', ok, models.length) : t('3D 角色目前使用佔位模型');
  $('btn-mute').classList.toggle('off', audio.muted);
  if (!models.length) document.getElementById('ov-load').dataset.i18n = '3D 角色目前使用佔位模型';
  showMenu();
  setTimeout(()=>prepareStageModel('brave')?.catch(()=>{}),0);
  window.__booted = true; // 讓 index.html 的載入逾時提示知道已經開好了
  progress(100, '完成');
  document.getElementById('boot-scene').hidden=true;
  if (replayOnLoad || !save.seenOpening) playOpening();
}

// ---------- 選關 ----------

const isOpen = (i) => godMode() || save.cleared.includes(STAGES.at(-1).id) || unlockAll || i === 0 || [save.cleared, save.unlocked].some(ids => ids.includes(STAGES[i - 1].id) || ids.includes(STAGES[i].id));
// 從序章開始重玩：劇情進度歸零、已通過的關卡保留在選關，標記這一輪的破關要計入「第幾次尋找勇氣」
async function restartJourney() { if(unlockNotice.open)return;await announceUnlocks();save.unlocked = [...new Set([...save.unlocked, ...save.cleared])]; save.cleared = []; save.freshRun = true; if (save.boons) save.boons = cleanBoons(null); writeSave(); runs.reset(); menuView = 'title'; startStage(0); }
function firstOpenStage() {
  for (let i = 0; i < STAGES.length; i++) if (!save.cleared.includes(STAGES[i].id)) return isOpen(i) ? i : Math.max(0, i - 1);
  return STAGES.length - 1;
}

// Speaker and line with the punctuation of the current language
const quoted = (name, line) => lang === 'en' ? `${name}: “${line}”` : lang === 'ja' ? `${name}「${line}」` : `${name}：「${line}」`;
let menuView = 'title'; // 主選單有兩個畫面：標題（title）與選關（stages）
function showMenu() {
  guestCombat.clear();nightmareBossSkills.clear();
  progressReset.refresh();
  audio.stopCelebration();
  document.getElementById('run-result')?.remove();
  $('ov-run').hidden=menuView!=='title'||Boolean(save.pendingEnding)||!finishedOnce();
  $('ov-run').textContent=tr('計時挑戰','Time attack','タイムアタック');
  const runNote=document.createElement('small');runNote.textContent=tr('全關一次打完','All stages in a row','全ステージ通し');$('ov-run').append(runNote);
  pendingVictory = null;
  opening.cancel();
  audio.stopLoops();
  cinematics.cancel();
  $('ov-replay').textContent = t('重播變身');
  $('overlay').classList.remove('victory-arrive');
  transformArt.hide();
  dialog = null;
  $('ov-replay').hidden = menuView !== 'title' || !save.seenTransform;
  $('ov-opening').hidden = menuView !== 'title';
  $('ov-opening').textContent = lang === 'en' ? 'Replay prologue' : lang === 'ja' ? 'プロローグ再生' : '重播開場';
  game.phase = 'ready';
  game.bgm = null; audio.playBgm(audio.tracks.bgm_title ? 'bgm_title' : null);
  clearField();
  disposeStageScene();
  $('hud').hidden = true;
  $('dialog').hidden = true;
  $('overlay').classList.remove('result');
  $('overlay').classList.add('menu');
  $('overlay').classList.toggle('stages', menuView === 'stages');
  $('ov-logo').hidden = lang !== 'zh-Hant';
  $('ov-local-logo').hidden = lang === 'zh-Hant';
  $('ov-title').hidden = true;
  $('ov-next').hidden = true;
  $('ov-easy').hidden = true;
  $('ov-menu').hidden = false;
  $('ov-menu').textContent = t(menuView === 'stages' ? '← 返回' : '選關');
  $('ov-load').textContent = ''; // 清掉上一個結算畫面留下的說明
  // 主選單的小天使：泡泡隨機講一句，底下的跑馬燈輪播她的吐槽
  const quips = ['又來了？', '今天也要被我笑嗎。', '按開始啊，還要我幫你按？', '還行。', '你的內心在等你。很亂，但在等你。', '選地獄難度的人通常活不久。', '怕成這樣還敢做夢？'];
  $('menu-bubble').textContent = t(quips[Math.floor(Math.random() * quips.length)]);
  // 輪迴標示：第幾次尋找勇氣 / 天下無敵
  $('ov-btn').classList.remove('ghost');
  const startButton = $('ov-btn'), rounds = save.rounds || 0;
  startButton.classList.toggle('god', rounds > 3);
  if (rounds >= 1) startButton.dataset.roundLabel = rounds > 3 ? t('你已經天下無敵了') : tf('你已經第 {0} 次去尋找勇氣', rounds);
  else delete startButton.dataset.roundLabel;
  const tickerQuips = quips.slice();
  if (rounds >= 1 && rounds <= 3) tickerQuips.push('多找幾次勇氣，說不定你就會天下無敵唷，你這個小菜鳥。'); // 輪迴提示
  $('menu-ticker').firstElementChild.textContent = tickerQuips.map((q) => quoted(t('小天使'), t(q))).join('　　★　　');
  $('ov-text').innerHTML = t(coarse
    ? '左下搖桿移動　右下按鍵出拳、閃避、放招<br>勇氣滿了按「變身」（可按住拖延）　變身鍵旁的「鎖」開關自動鎖定'
    : 'WASD 移動　滑鼠左鍵出拳（朝游標方向）　右鍵或 Shift 閃避<br>Q・E・R 小招　F 大招　空白鍵變身（可按住拖延）　T 自動鎖定　Esc 暫停');
  $('ov-text').append(document.createElement('br'), document.createTextNode(t('切換鎖定目標') + (coarse ? ' ↻' : ' · Y / Shift+Y')));
  const next = firstOpenStage();
  game.stage = next;
  const fullyCleared = save.cleared.includes(STAGES.at(-1).id);
  $('ov-btn').textContent = save.pendingEnding ? tr('續看結局','Continue ending','エンディングの続き') : fullyCleared ? t('從序章開始重玩') : save.cleared.length || save.unlocked.length ? tf('繼續　{0}', STAGES[next].id) : t('開始');
  if (!save.pendingEnding && !fullyCleared && (save.cleared.length || save.unlocked.length)) {
    const name = document.createElement('small'); name.textContent = t(STAGES[next].name); $('ov-btn').append(name);
  }
  $('ov-btn').disabled = false;
  const dbox = $('ov-diff');
  dbox.replaceChildren();
  DIFFS.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = `diff ${d.id}`;
    b.textContent = t(d.name);
    b.classList.toggle('on', i === diff);
    b.setAttribute('aria-pressed', String(i === diff));
    b.addEventListener('click', () => { audio.unlock(); audio.sfx('ui'); setDiff(i); showMenu(); });
    dbox.append(b);
  });
  dbox.hidden = false;
  const box = $('ov-stages');
  box.replaceChildren();
  let group = null, map = 0;
  STAGES.forEach((st, i) => {
    if (st.map !== map) {
      map = st.map;
      const h = document.createElement('h4');
      h.textContent = t(MAP_NAMES[map]);
      group = document.createElement('div');
      group.className = 'stage-row';
      box.append(h, group);
    }
    const b = document.createElement('button');
    b.className = 'stage';
    const bossName = st.boss ? (BOSS_GROUPS[st.boss] || [st.boss]).map((k) => t(BOSSES[k].name)).join(t('＋')) : '';
    b.innerHTML = `<i>${st.id}</i><b></b><small></small>${bossName ? '<em></em>' : ''}`;
    b.querySelector('b').textContent = t(st.name);
    b.querySelector('small').textContent = t(st.sub);
    if (bossName) b.querySelector('em').textContent = `BOSS　${bossName}`;
    b.disabled = !isOpen(i);
    b.classList.toggle('done', save.cleared.includes(st.id) || save.unlocked.includes(st.id));
    b.classList.toggle('current', i === next);
    b.addEventListener('click', () => { audio.unlock(); audio.sfx('stage_select'); startStage(i); });
    group.append(b);
  });
  box.hidden = false;
  $('overlay').hidden = false;
}

function playOpening() {
  audio.stopLoops(); cinematics.cancel(); transformArt.hide(); input.takeActions();
  $('overlay').hidden = true; $('hud').hidden = true; $('dialog').hidden = true;
  game.phase = 'opening';
  opening.play(() => {
    input.takeActions();
    if (!save.seenOpening) {
      save.seenOpening = true;
      writeSave();
    }
    showMenu();
  });
}
$('ov-run').addEventListener('click',()=>{audio.unlock();runs.reset();startStage(0);});
$('ov-opening').addEventListener('click', playOpening);
const progressReset=createProgressReset(()=>audio);
const journeyRestart=createJourneyRestart({getAudio:()=>audio,onConfirm:restartJourney});
$('ov-btn').addEventListener('click', () => { audio.unlock(); audio.sfx('ui_confirm');
  if (lastOverlay?.outcome === 'ending' && game.phase === 'over') journeyRestart.open(); // 破關結算：從序章重玩（計一刷）
  else if (game.phase === 'ready' && save.pendingEnding) finishJourney();
  else if (game.phase === 'ready' && save.cleared.includes(STAGES.at(-1).id)) journeyRestart.open(); // 全破後主選單主按鈕＝從序章重玩
  else startStage(game.stage);
});
$('ov-replay').addEventListener('click', () => {
  audio.unlock();
  if (game.phase === 'over' && lastOverlay?.outcome === 'ending') {
    playEnding(() => { game.phase = 'over'; showOverlay(lastOverlay); $('ov-replay').hidden = false; $('ov-replay').textContent = t('重播結局'); }); return;
  }
  if(!gameplayIsReady()){game.phase='loading-assets';waitForArtwork(prepareGameplay,()=>{$('ov-replay').click();});return;}
  $('overlay').hidden = true;
  setBgm('bgm_transform');
  runDialog(FIRST_TRANSFORM, showMenu, 'stars');
});
$('ov-next').addEventListener('click', () => { audio.unlock(); audio.sfx('ui_confirm'); if(pendingVictory)continueVictory(); });
$('ov-menu').addEventListener('click', () => {
  audio.sfx('ui');
  // 在主選單裡是「選關／返回」的切換；結算畫面的「選關」直接進選關
  if (game.phase === 'over') menuView = 'stages';
  else menuView = game.phase === 'ready' && menuView === 'title' ? 'stages' : 'title';
  showMenu();
});
$('ov-easy').addEventListener('click', () => { setDiff(diff - 1); game.fails = 0; audio.unlock(); audio.sfx('ui'); startStage(game.stage); });
$('btn-mute').addEventListener('click', () => { audio.setMuted(!audio.muted); $('btn-mute').classList.toggle('off', audio.muted); });
$('btn-lock').addEventListener('click', () => { audio.sfx('ui'); selectLock(); });
$('btn-cycle-lock').addEventListener('pointerdown', e => {
  if(e.button!==0 || $('btn-cycle-lock').disabled)return;
  e.preventDefault();audio.unlock();cycleLockTarget();
});
// Keyboard/assistive activation has no pointerdown; avoid a second pointer click.
$('btn-cycle-lock').addEventListener('click', e => {if(e.detail===0){audio.unlock();cycleLockTarget();}});
addEventListener('keydown', e => { if (e.code === 'KeyY' && !e.repeat && battleKeysActive()) { e.preventDefault(); cycleLockTarget(e.shiftKey ? -1 : 1); } });
addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !e.repeat && battleKeysActive()) { audio.sfx('ui'); selectLock(); } });
const toggleView = () => { if (game.phase !== 'playing' || game.paused || dialog) return; audio.sfx('ui'); setViewFixed(!viewFixed); };
$('btn-view').addEventListener('click', toggleView);
addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && battleKeysActive()) toggleView(); });
new ResizeObserver(placeViewButton).observe($('minimap')); addEventListener('resize', placeViewButton);
renderViewButton();
$('btn-lock').classList.toggle('on', lockOn);
$('btn-lock').setAttribute('aria-pressed',String(lockOn));
// 暫停：跳出選單，可以繼續、重打這一關，或回標題選關
function setPaused(on) {
  if (secretToggle.opened) return;
  if (on && (game.phase !== 'playing' || dialog)) return;
  game.paused = on;
  if(on){walkVelocity.set(0,0,0);input.resetMovement();input.held.clear();input.takeActions();audio.stopLoops();updatePauseGuide();}
  $('btn-pause').classList.toggle('on', on);
  $('pause-menu').hidden = !on;
  if (!on) focusBattle();
}
const secretToggle = createSecretToggle({
  canUseMenu:()=>DEV_PARAM&&game.phase==='ready'&&menuView==='title'&&!$('overlay').hidden&&!rosterPicker.open&&!unlockNotice.open&&!document.querySelector('dialog[open]')&&!opening.active&&!cinematics.active&&save.secretCharacters.length<2,
  onMenuHold:()=>{
    const id=save.secretCharacters.includes('angel')?'nightmare':'angel';
    save.secretCharacters.push(id);writeSave();input.takeActions();
    const message=id==='angel'
      ?tr('膽小鬼，你又想作弊！\n可以使用小天使了！','Cheating again, scaredy-cat?\nLittle Angel is now playable!','またズルする気、この弱虫！\n小天使が使用可能になった！')
      :tr('就憑你？我阿嬤都比你強。讓開！\n可以使用惡夢超人了！','You? My grandma hits harder. Move aside!\nNightmare Guy is now playable!','お前が？うちのばあちゃんの方が強いぞ。どけ！\nナイトメアガイが使用可能になった！');
    unlockNotice.show(id,message);
  },
  canUse:()=>DEV_PARAM&&game.phase==='playing'&&!game.paused&&!dialog&&!cinematics.active&&!$('hud').hidden,
  pause:()=>{game.paused=true;audio.stopLoops();input.takeActions();},
  resume:()=>{input.takeActions();game.paused=false;},
  onChange:()=>{$('btn-quick-clear').hidden=!secretToggle.enabled;},
  labels:()=>({name:tr('小天使','Little Angel','小天使'),question:tr('要開啟秘技嗎？','Enable cheats?','秘技を有効にする？'),no:tr('取消','Cancel','キャンセル'),yes:tr('開啟','Enable','有効にする')})
});
$('btn-quick-clear').addEventListener('click', () => {
  if (!(secretToggle.enabled||DEV_ALL) || game.phase !== 'playing' || game.paused || dialog || cinematics.active) return;
  audio.unlock();
  runs.invalidate();
  if (beam) endUlt();
  $('btn-quick-clear').hidden = true;
  const st = stage();
  if (st.boss && !game.bossSpawned) {
    audio.stopLoops(); input.takeActions();
    clearField();
    game.queue = []; game.queueT = 0;
    game.wave = game.waves.length - 1; game.waveTimer = 1.4;
    rushRoute?.progress.skip();
    if (hallArt?.progress && maze?.boss) { hero.pos.set(maze.boss.x, 0, maze.boss.z + 7); clampArena(hero.pos, HERO.radius); snapStageCamera(); }
    // Preserve abilities normally restored by the skipped mid-stage event.
    if (st.mid && !game.midDone) {
      st.mid.grant.split('+').forEach(g => game.abilities.add(g));
      angel.visual.root.scale.setScalar(guest()?1:1); hero.readySaid = false;
    }
    game.midDone = true;
    startBossIntro();
  } else if(st.boss==='incubus'&&!game.awakened){
    // Preview must also work immediately after skipping the entrance, while
    // the boss is still in its otherwise untargetable spawn animation.
    const boss=enemies.find(e=>e.def.incubus&&e.state!=='dead'&&!e.gone&&e.hp>0);
    if(boss){boss.shield=false;boss.hp=boss.maxHp*.6;startAwakening(boss);}
  } else {
    clearStage();
  }
});
$('btn-pause').addEventListener('click', () => { audio.sfx('ui'); setPaused(!game.paused); });
// 語系切換：標題畫面與暫停選單各有一顆。切換後立刻重畫目前看得到的文字
function renderPauseBoons() {
  const box = $('pm-boons'), list = boon === NO_BOON ? [] : Object.entries(save.boons.picks); box.hidden = !list.length; if (!list.length) return;
  const label = document.createElement('b'); label.textContent = tr('帶著的強化', 'Carried upgrades', '持っている強化');
  box.replaceChildren(label, list.map(([id, n]) => boonName(id, n, line => tr(...line))).join(lang === 'en' ? ', ' : '、'));
}
function updatePauseGuide(){
  renderPauseBoons();
  renderQuality();
  textIfChanged('pm-guide-label',tr('操作與戰鬥提示','Controls and combat tips','操作と戦闘のヒント'));
  textIfChanged('pm-guide-touch',tr('手機：左手拖搖桿移動；右手點攻擊、閃避與技能；小地圖下的按鈕可固定視角。','Touch: Drag the left stick to move; tap attack, evade and skills on the right. The button under the radar fixes the view.','タッチ：左スティックで移動、右のボタンで攻撃・回避・スキル。レーダー下のボタンで視点を固定。'));
  textIfChanged('pm-guide-pc',tr('電腦：WASD 移動、左鍵攻擊、Q 第一招、右鍵或 Shift 閃避；T 鎖定、Y 切換目標、V 固定視角。','Keyboard: WASD to move. Left click attacks, Q casts skill 1, and right click or Shift dodges. T locks on; Y switches target; V fixes the view.','PC：WASDで移動、左クリックで攻撃、Qで第1スキル、右クリックかShiftで回避。Tでロック、Yで対象切替、Vで視点固定。'));
  $('pm-guide-touch').hidden=!touchUi;$('pm-guide-pc').hidden=touchUi;
  textIfChanged('pm-guide-counter',tr('看到攻擊預警，先閃離範圍。完美閃避後的 3 秒是反擊時機。','Dodge out of marked attacks. A perfect dodge opens a three-second window to counter.','攻撃予告を見たら範囲外へ。ジャスト回避の後、3秒間が反撃のチャンス。'));
}
function refreshLang() {
  warmJapaneseFont();
  renderViewButton();
  updatePauseGuide();
  preloadLanguage(lang); // 切語言後背景補載該語言字藝
  // setLang has already updated static labels. Restore each localized sprite once.
  decorateSystemUI();
  if (game.phase === 'ready') showMenu();
  else if (game.phase === 'over' && lastOverlay) showOverlay(lastOverlay);
  else if (game.phase === 'playing' || game.phase === 'dialog') {
    updateHud();
    for (const el of $('skill-announcements').querySelectorAll('.skill-callout')) renderSkillCallout(el);
    for (const title of $('skill-announcements').querySelectorAll('.character-title-art')) {
      const { character, action } = title.dataset;
      const next = characterSkillTitle(character, action);
      if (next) title.replaceWith(next);
    }
    for (const el of $('skill-announcements').querySelectorAll('.popup-announcement')) {
      setSystemArt(el, el.dataset.sourceLine);
    }
    if (!$('angel-bubble').hidden && angel.sayRaw) renderSupportLine(angel.sayRaw);
    for (const actor of [hero, ...enemies]) if (actor.sayEl) setSystemArt(actor.sayEl, actor.sayRaw);
    const st = stage();
    renderStageTitle(st);
    if (game.bossKinds) {
      // 守關者戰中切語系：名牌與任務字要跟著換語系
      const names = game.bossKinds.map((k) => t(BOSSES[k].name)).join(t('＋'));
      updateBossHealth();
      $('quest-wave').textContent = tf('打倒{0}', names);
    } else if (!game.bossSpawned) {
      $('quest-wave').textContent = rushRoute ? rushObjective() : t(st.sub);
    }
    if (game.phase === 'playing') updateCoach(true);
    placeSkillCallouts($('skill-announcements'));
    if (dialog) showLine();
  }
}
for (const el of document.querySelectorAll('[data-lang-toggle]')) el.addEventListener('click', e => { audio.unlock(); audio.sfx('ui'); const code=e.target.closest('[data-lang]')?.dataset.lang; if(code) setLang(code); else nextLang(); refreshLang(); });
applyStatic();
decorateSystemUI();
// 瀏覽器要等玩家第一次點擊才准播聲音：第一次點擊時啟動音訊，人還在標題畫面就補播標題曲
addEventListener('pointerdown', () => {
  if (audio.ctx) return;
  audio.unlock();
  if (game.phase === 'ready' && audio.tracks.bgm_title) { audio.stopBgm(); audio.bgmName = null; audio.playBgm('bgm_title'); }
}, true);
// 任務欄：點一下收合成一行（關卡、擊倒數、救援次數），再點展開。手機預設收合
const QUEST_KEY = 'braveguy.quest';
{
  const q = document.querySelector('.quest');
  let mini = coarse;
  try { const v = localStorage.getItem(QUEST_KEY); if (v) mini = v === 'mini'; } catch { /* 讀不到就用預設 */ }
  q.classList.toggle('mini', mini);
  q.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = q.classList.toggle('mini');
    positionCoach();
    placeSkillCallouts($('skill-announcements'));
    try { localStorage.setItem(QUEST_KEY, now ? 'mini' : 'full'); } catch { /* 存不了也沒關係 */ }
  });
}
function renderQuality() {
  const box = $('pm-quality'); box.replaceChildren();
  const label = document.createElement('span'); label.textContent = tr('畫質', 'Graphics', '画質'); box.append(label);
  const current = qualityPicked ? quality : null;
  for (const [level, text] of [[null, tr('自動', 'Auto', '自動')], [0, tr('低', 'Low', '低')], [1, tr('中', 'Mid', '中')], [2, tr('高', 'High', '高')]]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
    b.setAttribute('aria-pressed', String(level === current));
    b.addEventListener('click', () => { audio.sfx('ui'); pickQuality(level); renderQuality(); $('pm-quality').querySelector('[aria-pressed="true"]').focus(); });
    box.append(b);
  }
  box.setAttribute('aria-label', label.textContent);
}
$('pm-resume').addEventListener('click', () => { audio.sfx('ui_confirm'); setPaused(false); });
$('pm-restart').addEventListener('click', () => { audio.sfx('ui_confirm'); startStage(game.stage); });
$('pm-menu').addEventListener('click', () => { audio.sfx('ui_back'); setPaused(false); showMenu(); });
addEventListener('keydown', (e) => { if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && !dialog && (game.phase === 'playing')) setPaused(!game.paused); });
$('dialog').addEventListener('pointerdown', (e) => { e.preventDefault(); advanceDialog(e.target.id === 'dlg-skip'); });
addEventListener('keydown', (e) => {
  if (!dialog) return;
  if (['Space', 'Enter', 'KeyJ'].includes(e.code)) { e.preventDefault(); advanceDialog(); }
  else if (e.code === 'Escape') advanceDialog(true);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && game.phase === 'playing') setPaused(true); });

// 供自動化測試與除錯讀取狀態
window.__game = { get foes() { return enemies.filter(alive); }, get shots() { return shots; }, bossNext, routeTarget, camera, renderer, scene, fx, get follow() { return follow; }, updateHud, nightmareBossSkills, COMBO, guestCombat, fieldItems, bond, rosterPicker, partnerAssist, get support(){return {name:supportName(),visual:angel.visual}}, game, hero, save, STAGES, setDiff, get maze() { return maze; }, hurt: (n) => hurtHero(n), get diff() { return diff; }, get quality() { return quality; }, get lockOn() { return lockOn; }, get lockTarget() { return lockTargetEnemy; }, setLock, cycleLockTarget, get audio() { return audio; }, get enemies() { return enemies; }, get dialog() { return dialog; }, get hazards() { return hazards; },
  onHit, addRescues, get lockMarker() { return lockMarker; }, runs, prepareGameplay, startAwakening, endGame, startSkill, startGame, startStage, spawnEnemy, spawnBoss, clearStage, guiltBurst, cinematics, hurtHero, advanceDialog, showMenu, damageEnemy, MOVES, HERO, GAUGE, SKILLS,
  // 測試用：不經過畫面更新直接推進模擬
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) { if (game.phase === 'playing' || game.phase === 'ending') { update(dt); updateAngel(dt); } } } };

enableCameraZoom({camera,game});
enableLook(canvas,{active:()=>!!follow&&game.phase==='playing'&&!game.paused,turn:(dx,w)=>follow.look(dx,w)});
requestAnimationFrame(frame);
boot().then(()=>{
  // A mobile preview opens a real stage in the separate evaluation save.
  const params=new URLSearchParams(location.search),id=params.get('previewStage');
  if(DEV_ALL&&useNewMaterials(location.search)&&id){
    if (id === 'all') {
      // A requested replay returns to the unlocked stage list on finish or skip.
      menuView = 'stages';
      if (!opening.active) showMenu();
      return;
    }
    const index=STAGES.findIndex(s=>s.id===id);
    const requested=params.get('previewCharacter');
    if(index>=0)startStage(index,['angel','nightmare'].includes(requested)?requested:'brave');
  }
}).catch(err=>window.__fail?.(err.message));

if (DEV_ALL) {
  runs.invalidate();
  const badge = document.createElement('div');
  badge.id = 'dev-badge'; badge.dataset.i18n = '評測模式'; badge.textContent = t('評測模式');
  // Vertical tag on the left edge, clear of dialogue boxes, cutscene captions and controls.
  badge.style.cssText = 'position:fixed;left:calc(2px + env(safe-area-inset-left));top:50%;transform:translateY(-50%);writing-mode:vertical-rl;z-index:9999;padding:6px 2px;border-radius:6px;background:rgba(20,10,40,.6);color:#ffe17a;font:700 10px sans-serif;letter-spacing:2px;pointer-events:none';
  document.body.append(badge);
  const index = id => STAGES.findIndex(s => s.id === id);
  window.__dev = Object.freeze({
    stages: () => STAGES.map(s => s.id),
    start: (id, character = 'brave') => { const i = index(id); if (i < 0) throw new Error('Unknown stage ' + id); return startStage(i, character); },
    skipDialog: () => { for (let i = 0; dialog && i < 50; i++) advanceDialog(true); return !dialog; },
    fill: () => { hero.courage = GAUGE.courageMax; hero.guilt = hero.guiltMax; },
    jumpToBoss: () => $('btn-quick-clear').click(),
    gates: () => hallArt?.progress?.debug() ?? null,
    deadEnds: () => deadEnds?.pockets.map(p => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), used: p.used })) ?? null,
    ambushInfo: () => ambush ? { x: +ambush.pos.x.toFixed(2), z: +ambush.pos.z.toFixed(2), done: ambush.done } : null,
    clearWave: () => { game.queue = []; clearField(); return game.wave; },
    walkTest: () => { game.walkTest = true; clearField(); return true; }, // QA: walk the map with gates open and no enemies
    warp: (a, b) => { const p = typeof a === 'string' ? maze?.[a] : { x: a, z: b }; if (!p) return false; hero.pos.set(p.x, 0, p.z); clampArena(hero.pos, HERO.radius); snapStageCamera(); return { x: hero.pos.x, z: hero.pos.z }; },
    // The middle of every fight area, in order; the last one is the boss area.
    spots: () => { const at = k => rushRoute ? rushRoute.objective(k) : hallArt?.objective?.(k), out = []; for (let k = rushRoute ? 0 : 1; k < 5; k++) { const p = at(k); if (p && !out.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 3)) out.push({ x: p.x, z: p.z }); } return out; },
    bossHp: k => { const e = enemies.find(x => x.def.boss && alive(x)); if (e) { e.shield = false; e.hp = Math.max(1, e.maxHp * k); } return !!e; },
    // Starts a stage as the next one of a journey, with every earlier stage cleared.
    journey: (id, boons = null) => { const i = index(id); save.unlocked = []; save.cleared = STAGES.slice(0, i).map(s => s.id); if (BOONS_ON) save.boons = cleanBoons(boons || save.boons); return startStage(i, 'brave'); },
    boon: () => boon,
    ending: () => { save.pendingEnding = { stats: { id: '4-1', name: '董事長室', time: '0', kills: 0 }, creditsOnly: false, credited: true }; finishJourney(); },
    ambush: () => { game.ambushT = 0; game.ambushes = 0; game.ambushForce = true; return !!game.rules.junxiong; },
    hero: () => { const p = screenPos(hero.pos, 1.1); return { x: p.x, y: p.y, wx: hero.pos.x, wz: hero.pos.z, hp: hero.hp, form: hero.form, character: hero.character || 'brave', burst: hero.guestBurstT || 0 }; },
    state: () => ({ phase: game.phase, stage: STAGES[game.stage]?.id, enemies: enemies.filter(e => e.state !== 'dead').length, fighting: enemies.filter(alive).length, time: +game.time.toFixed(2), dialog: !!dialog }),
  });
  if (new URLSearchParams(location.search).has('check')) import('./scene-check.js?v=20261229view2');
  if (new URLSearchParams(location.search).get('boss') === 'next') import('./boss-check.js?v=20261229boss3');
  if (BOONS_ON) import('./pick-check.js?v=20261229pick3');
  if (new URLSearchParams(location.search).get('itemcheck') === 'on') import('./item-check.js?v=20261229stage2');
}
