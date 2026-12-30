import { lang, setLang, t } from './i18n.js?v=20261227rush1';
import { routeShots } from './route-cinema-art.js';

const resolveArt = 'assets/runtime/pic/cinematics/brave_guy_cinematic58_prologue_resolve.webp';
// 1-0 starts with five ganqiao. The unused third dream panel depicts a different creature.
const [threshold, angel] = routeShots('prologue_dream');
const room = 'assets/runtime/pic/transform/brave_guy_cinematic57_tf_room_tall.webp';
const gang = 'assets/runtime/pic/transform/brave_guy_cinematic34_tf_waiting_1_cutout.webp';
const heckler = routeShots('transform_reactions')[0];
const images = [...routeShots('prologue_home'), threshold, angel, room, resolveArt];
const scenes = [
  ['noise', 'guilt_tick', ['「沒關係。」','“It’s fine.”','「大丈夫。」'],
    ['明明很在意。可每次被嘲笑，他都只說得出這三個字。','It hurt every time they laughed at him. But those were the only words he could get out.','笑われるたびに傷ついた。それでも、口から出るのはいつもこの一言。']],
  ['sleep', 'ui_back', ['再五分鐘……','Five more minutes…','あと五分だけ……'],
    ['期中考前夜，宿舍的燈還亮著。他趴在課本上睡著了。','The night before midterms, he fell asleep over his books. The dorm lights were still on.','中間試験の前夜。寮の明かりをつけたまま、教科書に突っ伏して眠ってしまった。']],
  ['door', 'folaidi_rise', ['「你一定做不到。」','“You’ll never make it.”','「お前には無理だよ。」'],
    ['門外有人在說話。奇怪，怎麼聽起來像我自己的聲音？','Someone was talking outside the door. Wait. Why did that voice sound like mine?','扉の向こうで誰かが話してる。あれ？　これ、僕の声じゃないか？']],
  ['fall', 'beam_start', ['又是這間房？','Back in my room?','また僕の部屋？'],
    ['我明明走出了宿舍。地板上那圈光……好像在呼吸。','I just walked out of here. And that ring of light on the floor… is it breathing?','確かに寮を出たはずなのに。床の光の輪が……息をしてるみたいだ。']],
  ['angel', 'punch_clock', ['「這裡是你的內心！」','“This is your mind!”','「ここは君の心の中！」'],
    ['小天使朝我伸出手。「比我想的還亂呢。來，拉住我！」','Little Angel reached out. “It’s even messier than I thought. Here, take my hand!”','小天使が手を伸ばした。「思ったより散らかってるね。ほら、つかまって！」']],
  ['fear', 'boss_warn', ['那些話，長腳了！','Those words grew legs!','悪口に足が生えた！'],
    ['「牠們叫小幹譙。我能借你力量，但往哪走，得你自己選。」','“They’re Lil’ Cusses. I can lend you my strength, but you choose where to go.”','「悪口チビだよ。力は貸せる。でも、どこへ行くかは君が決めて。」']],
  ['resolve', 'courage_full', ['「其實，我很怕。」','“I’m scared.”','「本当は、怖い。」'],
    ['這次，我終於說出了真心話。「可是……這一步，讓我自己來。」','For once, I said what I really felt. “But this time… let me take the first step.”','やっと本音が言えた。「でも……最初の一歩は、自分で踏み出したい。」']],
];
const duration = 5800;

export function createStoryOpening(audioProvider, blocked, refreshLang) {
  const root = document.createElement('section');
  root.id = 'opening';
  root.className = 'overlay reel';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.innerHTML = `
    <header><b></b><select><option value="zh-Hant">中文</option><option value="en">English</option><option value="ja">日本語</option></select><button class="opening-skip"></button></header>
    <div class="reel-progress" aria-hidden="true"></div>
    <div class="reel-art" aria-hidden="true">
      <div class="reel-close"><img alt=""></div>
      <img class="reel-wide" alt="">
      <div class="reel-mobs" hidden>
        <img class="reel-gang" alt=""><img class="reel-heckler" alt="">
        <span></span>
      </div>
      <div class="reel-petals"></div>
    </div>
    <div class="reel-title"><small></small><strong></strong></div>
    <article class="dialogue-paper" aria-live="polite" aria-atomic="true"><h1></h1><p></p></article>
    <footer><button class="reel-back"></button><button class="reel-play"></button><button class="opening-next"></button></footer>`;
  document.body.append(root);
  const $ = selector => root.querySelector(selector);
  const art = $('.reel-art'), close = $('.reel-close img'), wide = $('.reel-wide');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bars = scenes.map(() => $('.reel-progress').appendChild(document.createElement('i')));
  const petals = Array.from({length:12}, () => $('.reel-petals').appendChild(document.createElement('i')));
  const pick = words => words[lang === 'en' ? 1 : lang === 'ja' ? 2 : 0];
  const next = $('.opening-next'), pause = $('.reel-play'), back = $('.reel-back');
  let index, elapsed, paused, done, last, raf, previousFocus;
  const preload = new Image();
  const mobs = $('.reel-mobs'), lead = $('.reel-heckler'), others = $('.reel-gang');
  for (const image of [close,wide,lead,others]) {
    image.onerror = () => image.classList.add('failed');
    image.onload = () => image.classList.remove('failed');
  }

  function labelPlay() {
    pause.dataset.playing = String(!paused);
    pause.setAttribute('aria-label', paused ? pick(['繼續','Resume','再生']) : pick(['暫停','Pause','一時停止']));
  }
  function localize() {
    const prologue = pick(['序章','PROLOGUE','序章']);
    root.setAttribute('aria-label', prologue);
    $('select').value = lang;
    $('select').setAttribute('aria-label', t('切換語言'));
    $('b').textContent = index < 0 ? 'BRAVE GUY' : prologue + '  0' + (index + 1) + ' / 07';
    $('.opening-skip').textContent = pick(['跳過','Skip','スキップ']);
    back.setAttribute('aria-label', pick(['上一幕','Previous','前へ']));
    labelPlay();
    $('.reel-mobs span').textContent = t('廢物～又在睡～');
    next.textContent = index < 0 ? pick(['開始故事','Play story','物語を始める']) :
      index === scenes.length - 1 ? pick(['進入遊戲','Enter game','ゲームへ']) : pick(['下一幕','Next','次へ']);
    if (index < 0) {
      $('small').textContent = prologue;
      $('strong').textContent = pick(['第一步','The First Step','はじめの一歩']);
    } else {
      $('h1').textContent = pick(scenes[index][2]);
      $('article p').textContent = pick(scenes[index][3]);
    }
  }
  function paint() {
    const progress = elapsed / duration;
    if (index >= 0) bars[index].style.setProperty('--fill', 100*progress + '%');
    if (reduced.matches || index < 0) return;
    const fraction = (1 - Math.cos(progress * Math.PI)) / 2;
    close.style.transform = 'scale(' + (1 + (index % 2 ? 1-fraction : fraction)*.035) + ')';
    if (!mobs.hidden) {
      const leap = Math.sin(Math.min(1,elapsed/550)*Math.PI);
      lead.style.transform = 'translateY(' + (-8*leap) + '%) scale(' + (1+.055*leap) + ')';
      others.style.transform = 'translateY(' + (1.4*Math.sin(progress*14)) + '%)';
    }
    petals.forEach((p,i) => {
      const f = (i*.381 + progress*(.45+i*.025)) % 1;
      const x = (i*29 % 107) + 9*Math.sin(f*5+i);
      p.style.cssText = `left:${x}%;top:${f*110-5}%;transform:rotate(${f*370+i*39}deg) scale(${.4+i*.08},${Math.cos(f*9)});`;
    });
  }
  function show(i) {
    index = i;
    elapsed = 0;
    last = performance.now();
    root.dataset.scene = i < 0 ? 'cover' : scenes[i][0];
    const split = i >= 2 && i <= 4;
    mobs.hidden = i !== 5;
    if (i === 4 || i === 5) {
      others.src = gang;
      lead.src = heckler;
    }
    art.classList.toggle('split', split);
    art.classList.toggle('reel-portrait', i < 0 || i === scenes.length-1);
    $('.reel-title').hidden = i >= 0;
    $('article').hidden = pause.hidden = back.hidden = $('.reel-progress').hidden = i < 0;
    back.disabled = i === 0;
    bars.forEach((bar,n) => bar.style.setProperty('--fill', n < i ? '100%' : '0%'));
    const path = images[i] || resolveArt;
    close.style.transform = '';
    for (const effect of art.getAnimations()) effect.cancel();
    close.src = path;
    wide.hidden = !split;
    if (split) wide.src = path;
    if (i + 1 < images.length) preload.src = images[i+1];
    localize();
    paint();
    if (i >= 0) {
      audioProvider()?.sfx(scenes[i][1], {sampleOnly:true});
      if (!reduced.matches && !paused) art.animate([{clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},
        {clipPath:'polygon(0 0,100% 0,125% 100%,0 100%)'}], {duration:280, easing:'ease-out'});
    }
  }
  function cancel() {
    cancelAnimationFrame(raf);
    for (const effect of art.getAnimations()) effect.cancel();
    root.hidden = true;
    done = null;
    document.body.classList.remove('in-opening');
  }
  function finish() {
    if (root.hidden || blocked()) return;
    const callback = done;
    cancel();
    previousFocus?.focus();
    callback?.();
  }
  function advance() {
    if (root.hidden || blocked()) return;
    if (index === scenes.length-1) return finish();
    if (index < 0) {
      audioProvider()?.unlock();
      audioProvider()?.playBgm('bgm_talk');
    }
    show(index+1);
  }
  function storyTick(now) {
    const dt = Math.max(0,Math.min(100,now-last));
    last = now;
    if (index >= 0 && !paused && !document.hidden && !blocked() && close.complete && (mobs.hidden || (lead.complete && others.complete))) {
      elapsed += dt;
      if (elapsed >= duration) advance();
      else paint();
    }
    if (!root.hidden) raf = requestAnimationFrame(storyTick);
  }
  next.onclick = advance;
  $('.opening-skip').onclick = finish;
  back.onclick = () => { if (!blocked() && index > 0) show(index-1); };
  pause.onclick = () => { if (!blocked()) { paused = !paused; labelPlay(); } };
  $('select').onchange = e => { setLang(e.target.value); refreshLang(); localize(); };
  root.onkeydown = e => {
    if (e.code === 'Tab') {
      const controls = [...root.querySelectorAll('button:enabled:not([hidden]),select')];
      const to = controls.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      controls[(to + controls.length) % controls.length].focus();
    } else if (e.code === 'Escape') finish();
    else if (e.target !== $('select') && e.code === 'ArrowLeft') back.click();
    else if (e.target !== $('select') && e.code === 'ArrowRight') advance();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return {
    play(callback) {
      cancel();
      previousFocus = document.activeElement;
      done = callback;
      paused = false;
      root.hidden = false;
      document.body.classList.add('in-opening');
      show(-1);
      next.focus();
      raf = requestAnimationFrame(storyTick);
    },
    cancel, get active() { return !root.hidden; },
  };
}
