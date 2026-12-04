// The prologue uses the illustrated dorm before the 3D battle scene loads.
import { lang, setLang } from './i18n.js?v=20261120assets';
import {routeShots} from './route-cinema-art.js';
const home=routeShots('prologue_home'),dream=routeShots('prologue_dream');
const scenes=[home[0],home[1],home[2],dream[0],dream[1],dream[2],dream[0]];
export const OPENING_SHOTS = [
 ['noise', ['總是說「沒關係」','Always saying “It’s fine”','いつも「大丈夫」'], ['被嘲笑、被責怪時，他總把想說的話吞回去。','When people mocked or blamed him, he swallowed every reply.','笑われても、責められても、言いたいことを飲み込んだ。']],
 ['sleep', ['期中考前夜','The night before midterms','中間試験の前夜'], ['宿舍的燈還亮著。他趴在課本上睡著了，連夢裡都在說：「再五分鐘……」','His dorm light stayed on. He fell asleep over his books. “Five more minutes…”','寮の明かりはついたまま。教科書に突っ伏して眠った。「あと五分……」']],
 ['door', ['半開的房門','The half-open door','半開きの扉'], ['他醒了。房門開了一條縫，木地板另一頭傳來熟悉的聲音。','He woke. His door stood ajar. Familiar voices called from across the wooden floor.','目を覚ますと、扉が少し開いていた。板張りの床の向こうから、聞き覚えのある声がする。']],
 ['fall', ['走進自己的內心','Inside his own mind','自分の心の中へ'], ['他踏出一步，暗影掠過床腳。一直壓住的恐懼，在這裡都有了形狀。','He took a step. A shadow slipped past the foot of the bed. Every buried fear had taken a shape.','一歩踏み出すと、ベッドの足元を影がよぎった。押し込めた恐怖が、ここでは姿を持っていた。']],
 ['angel', ['「這裡是你的內心。」','“This is your inner world.”','「ここは、あんたの心の中。」'], ['小天使：「恭喜，比我想的還亂。我可以給你力量，路要你自己走。」','Little Angel: “Messier than I expected. I can give you power. You have to walk the path.”','小天使：「思った以上に散らかってるね。力はあげる。でも歩くのは、あんた。」']],
 ['fear', ['惡言，長出了爪子','Cruel words grew claws','悪口に、爪が生えた'], ['那些「你不行」和「都是你的錯」，變成了心魔。要離開，就得面對牠們。','“You can’t.” “It’s your fault.” Those voices became monsters. To leave, he must face them.','「お前には無理」「全部お前のせい」。その声が心の魔物になった。帰るには、向き合うしかない。']],
 ['resolve', ['這次，不再退後','This time, no retreat','今度は、逃げない'], ['主角：「我還是會怕。但這一次，我想自己往前走。」他的第一場戰鬥，從這裡開始。','“I’m still scared. But this time, I choose to move forward.” His first battle begins here.','「まだ怖い。でも今度は、自分で前に進みたい。」最初の戦いが、ここから始まる。']],
];
export function createOpening(audioProvider, blocked = () => false) {
 const root=document.createElement('section');root.id='opening';root.className='overlay';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
 root.innerHTML='<header><b>BRAVE GUY</b><select aria-label="Language"><option value="zh-Hant">中文</option><option value="en">English</option><option value="ja">日本語</option></select><button class="opening-skip"></button></header><div class="opening-art" aria-hidden="true"><img class="route-prologue" alt=""><div class="opening-words"></div></div><article class="dialogue-paper"><small></small><h1></h1><p></p></article><footer><div class="opening-progress"></div><button class="opening-next"></button></footer>';
 document.body.append(root);let index=0,elapsed=0,running=false,done=null,last=0,raf=0,previousFocus;
 const $=s=>root.querySelector(s),pick=a=>a[lang==='en'?1:lang==='ja'?2:0];
 const cues=['guilt_tick','ui_back','folaidi_rise','beam_start','punch_clock','boss_warn','courage_full'];
 function draw(sound=false){const shot=OPENING_SHOTS[index];
 const art=$('.route-prologue');if(art.getAttribute('src')!==scenes[index]){art.src=scenes[index];$('.opening-art').style.setProperty('--scene-art',`url("${scenes[index]}")`);}
 root.dataset.scene=shot[0];root.dataset.running=String(running);$('select').value=lang;root.setAttribute('aria-label',pick(['故事開場','Prologue','プロローグ']));$('small').textContent=`${pick(['序章','PROLOGUE','序章'])} · ${index+1} / ${OPENING_SHOTS.length}`;$('h1').textContent=shot[1][lang==='en'?1:lang==='ja'?2:0];$('article p').textContent=pick(shot[2]);$('.opening-skip').textContent=pick(['跳過','Skip','スキップ']);$('.opening-next').textContent=!running?pick(['開始故事','Play story','物語を始める']):index===6?pick(['進入遊戲','Enter game','ゲームへ']):pick(['下一幕','Next','次へ']);$('.opening-words').textContent=pick(['你不行　都是你的錯　沒關係','You can’t.　Your fault.　It’s fine.','お前には無理　お前のせい　大丈夫']);$('.opening-progress').style.setProperty('--progress',`${(index+elapsed/6)/7*100}%`);if(sound)audioProvider()?.sfx(cues[index],{sampleOnly:true});}
 function cancel(){cancelAnimationFrame(raf);root.hidden=true;done=null;running=false;document.body.classList.remove('in-opening');}
 function finish(){if(root.hidden||blocked())return;const callback=done;cancel();previousFocus?.focus?.();callback?.();}
 function next(){if(blocked())return;if(!running){running=true;audioProvider()?.unlock();audioProvider()?.playBgm('bgm_talk');draw(true);return;}if(index===6){finish();return;}index++;elapsed=0;draw(true);}
 function tick(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(!document.hidden&&!blocked()&&running){elapsed+=dt;if(elapsed>=6)next();else $('.opening-progress').style.setProperty('--progress',`${(index+elapsed/6)/7*100}%`);}if(!root.hidden)raf=requestAnimationFrame(tick);}
 $('.opening-next').addEventListener('click',next);$('.opening-skip').addEventListener('click',finish);$('select').addEventListener('change',e=>{setLang(e.target.value);draw();});
 root.addEventListener('keydown',e=>{if(e.code==='Escape'){e.preventDefault();e.stopPropagation();finish();}else if(e.code==='Tab'){const controls=[...root.querySelectorAll('button,select')],i=controls.indexOf(document.activeElement);e.preventDefault();controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();}});
 return {play(callback){cancel();previousFocus=document.activeElement;done=callback;index=0;elapsed=0;running=false;root.hidden=false;document.body.classList.add('in-opening');draw();$('.opening-next').focus();last=performance.now();raf=requestAnimationFrame(tick);},cancel,get active(){return !root.hidden;}};
}
