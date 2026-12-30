/* Homepage only. Game languages are maintained separately. */
'use strict';
const hubParams=new URLSearchParams(location.search);
const flightSample=hubParams.get('art')!=='classic';
const COPY = {
 'zh-Hant': {
  'summit-limit':'巔峰極限','summit-limit-description':'用冰鎬找出裂冰，和雪豹一起收集七顆寶石，挑戰雪山之巔！',
  'shark-rush':'巨鯊狂襲',sharkDescription:'駕著快艇閃過鯊 B 的突襲，穿越 30 片海域。集滿 10 枚金幣，解鎖獎金模式。',
  'skybound-riders':'天際行者',skyboundDescription:'駕馭五種飛行姿態，掠過台北夜色、林海和沙丘，在雲端突破音障。',
  lucky:'抽獎','lucky-wheel':'幸運轉盤','survival-spin':'生存轉盤','card-pack':'魔幻卡包','christmas-star':'聖誕星願','porter':'狗狗波特的驚喜','meow-palm':'喵來神掌',
  'meow-palm-description':'60 秒內用肉球拍碎木箱，搶下金箱，別誤打老鼠。','lucky-wheel-description':'轉動金色大轉盤，看看今天的好運停在哪一格。','survival-spin-description':'走進粉綠迷宮，讓轉盤決定你的下一步。','card-pack-description':'撕開宇宙卡包，等待隱藏卡現身。','christmas-star-description':'從聖誕樹上挑一份禮物，揭曉你的節日驚喜。','porter-description':'陪波特在花園戳泡泡，找出藏起來的寶物。',
  'star-journey':'星之旅途',idle:'放置冒險',tryDemo:'立即試玩',demo:'試玩版',starDescription:'循著熄滅的星燈，帶領四人小隊穿過五座副本，尋回失聯的車隊。',
  brand:'遊戲中心',skip:'跳至主要內容',home:'遊戲中心首頁',nav:'主要導覽',collection:'遊戲收藏',play:'立即遊玩',pauseSlides:'暫停自動輪播',playSlides:'開始自動輪播',featured:'本期精選',headline1:'記住光芒。',headline2:'突破極限。',intro:'跟隨寶石的閃耀，重現光的順序。用一場小挑戰，喚醒你的專注力。',start:'開始挑戰',explore:'探索遊戲',noDownload:'免下載，打開就能玩',bannerCaption:'記憶 × 專注 × 挑戰',devices:'手機・電腦皆適用',collectionIntro:'找到你的下一場小挑戰。',filterLabel:'依遊戲類型篩選',favorites:'最愛',all:'全部',puzzle:'益智',memory:'記憶',action:'動作',casual:'休閒',footer:'為每一個想玩一下的時刻。',description:'陪小巴隊長出發！記憶、點擊抵銷、滑動抵銷三種玩法，闖過五座星球六十關。',description2:'在夢裡闖進內心的黑暗迷宮，化身勇氣超人，打倒心魔。','memory-crash':'衝啊小巴隊長','brave-guy':'勇氣超人','endless-war':'無盡之戰',endlessDescription:'跟著破曉小隊衝進中央車站，喚醒山海獸魂，迎戰失控的巨獸。',addFavorite:'加入最愛',removeFavorite:'移除最愛',emptyFavorites:'還沒有收藏。點選遊戲卡片上的愛心，將喜歡的遊戲加入最愛。',emptyCategory:'這個類型的新遊戲準備中，敬請期待。',favoriteAdded:'已加入最愛：',favoriteRemoved:'已移除最愛：',title:'遊戲中心',meta:'免下載的小遊戲收藏。陪小巴隊長闖過六十關宇宙水晶冒險。',storageUnavailable:'瀏覽器無法儲存設定，本次選擇仍然有效。'
 },
 en: {
  'summit-limit':'Summit Limit','summit-limit-description':'Scout the ice with your axe and pick a safe path. Help the snow leopard collect seven gems and reach the summit.',
  'shark-rush':'Shark Rush',sharkDescription:'Dodge Shark B and race through 30 seascapes. Earn 10 coins in Chase to unlock Bonus mode.',
  'skybound-riders':'Skybound Riders',skyboundDescription:'Choose one of five riders. Skim the dunes, weave between towers and break the sound barrier.',
  lucky:'Lucky draw','lucky-wheel':'Lucky Wheel','survival-spin':'Survival Spin','card-pack':'Cosmic Card Pack','christmas-star':'Christmas Star','porter':'Porter’s Surprise','meow-palm':'Meow Fu Master',
  'meow-palm-description':'Smash crates with your paw for 60 seconds. Go for gold, and spare the mice.','lucky-wheel-description':'Spin the golden wheel and see where your luck lands.','survival-spin-description':'Step into the pink and green maze and let the wheel decide.','card-pack-description':'Tear open cosmic packs and look out for the hidden card.','christmas-star-description':'Pick a gift from the tree and reveal a festive surprise.','porter-description':'Pop bubbles in the garden with Porter and dig up hidden treasure.',
  'star-journey':'Star Journey',idle:'Idle adventure',tryDemo:'Play demo',demo:'Demo',starDescription:'Follow the fading starlamps through five dungeons with your party of four to find the missing caravan.',
  brand:'Game Center',skip:'Skip to content',home:'Game Center home',nav:'Main navigation',collection:'Game collection',play:'Play now',pauseSlides:'Pause slideshow',playSlides:'Start slideshow',featured:'FEATURED GAME',headline1:'Follow the light.',headline2:'Beat your limits.',intro:'Watch the gems glow. Repeat the sequence. Give your focus a little challenge and make your next move count.',start:'Start playing',explore:'Explore games',noDownload:'No downloads. Just play.',bannerCaption:'MEMORY × FOCUS × CHALLENGE',devices:'MOBILE & DESKTOP',collectionIntro:'Find your next little challenge.',filterLabel:'Filter games by category',favorites:'Favorites',all:'All games',puzzle:'Puzzle',memory:'Memory',action:'Action',casual:'Casual',footer:'For every “just one more game” moment.',description:'Blast off with Captain Pug! Recall, tap and swipe your way through sixty levels on five planets.',description2:'Enter the dark maze inside your own heart, become Brave Guy and beat your inner demons.','memory-crash':'Captain Pug!','brave-guy':'Brave Guy','endless-war':'Endless War',endlessDescription:'Rush into Central Station with the Dawn Squad. Awaken mythical beast spirits and face the rampaging giants.',addFavorite:'Add to favorites',removeFavorite:'Remove from favorites',emptyFavorites:'No favorites yet. Tap the heart on a game card to save it here.',emptyCategory:'New games in this category are on the way. Stay tuned.',favoriteAdded:'Added to favorites: ',favoriteRemoved:'Removed from favorites: ',title:'Game Center',meta:'A little collection of no-download games. Join Captain Pug for sixty levels of space crystals.',storageUnavailable:'Your browser cannot save settings. Your choices still work for this visit.'
 },
 ja: {
  'summit-limit':'限界登頂','summit-limit-description':'ユキヒョウと氷の階段を登ろう。ピッケルで割れる氷を見破り、宝石を7個集めて頂上へ！',
  'shark-rush':'シャークラッシュ',sharkDescription:'サメのビーをかわして30の海を駆け抜けよう。チェイスでコインを10枚集めるとボーナス解放！',
  'skybound-riders':'スカイバウンド ライダーズ',skyboundDescription:'5人のライダーと大空へ。台北のビル街や砂丘を駆け抜け、音速の壁を越えよう。',
  lucky:'運試し','lucky-wheel':'ラッキーホイール','survival-spin':'サバイバルスピン','card-pack':'マジックカードパック','christmas-star':'クリスマススター','porter':'ポーターのサプライズ','meow-palm':'にゃんこ神掌',
  'meow-palm-description':'60秒間、肉球で木箱を叩き割ろう。金の箱を狙い、ネズミは叩かないで。','lucky-wheel-description':'黄金のホイールを回して、今日の運を試そう。','survival-spin-description':'ピンクと緑の迷宮で、運命のホイールを回そう。','card-pack-description':'宇宙のカードパックを開けて、隠しカードを見つけよう。','christmas-star-description':'ツリーのギフトを選んで、聖夜のサプライズを開けよう。','porter-description':'ポーターと庭でバブルを割って、隠れた宝物を探そう。',
  'star-journey':'星の旅路',idle:'放置冒険',tryDemo:'体験版を遊ぶ',demo:'体験版',starDescription:'消えた星灯りを追い、四人の仲間と五つのダンジョンを巡って行方不明の隊商を捜そう。',
  brand:'ゲームセンター',skip:'本文へスキップ',home:'ゲームセンター ホーム',nav:'メインナビゲーション',collection:'ゲーム一覧',play:'今すぐプレイ',pauseSlides:'自動再生を一時停止',playSlides:'自動再生を開始',featured:'注目のゲーム',headline1:'光を覚えて。',headline2:'限界を超えよう。',intro:'宝石が光る順番を覚えて、同じ順番でタップ。小さな挑戦で、あなたの集中力を目覚めさせよう。',start:'挑戦する',explore:'ゲームを探す',noDownload:'ダウンロード不要ですぐ遊べる',bannerCaption:'記憶 × 集中 × 挑戦',devices:'スマートフォン・PC 対応',collectionIntro:'次の小さな挑戦を見つけよう。',filterLabel:'ゲームのジャンルで絞り込む',favorites:'お気に入り',all:'すべて',puzzle:'パズル',memory:'記憶',action:'アクション',casual:'カジュアル',footer:'「ちょっと遊びたい」すべての瞬間に。',description:'パグ隊長と出発！記憶・タップ・スワイプの3つの遊びで、5つの星の60ステージに挑もう。',description2:'夢の中で心の闇の迷宮へ。勇気超人に変身して、心の魔物を倒そう。','memory-crash':'突撃！パグ隊長','brave-guy':'ブレイブガイ','endless-war':'終わりなき戦い',endlessDescription:'破暁小隊と中央駅へ。山海の獣魂を呼び覚まし、暴走する巨獣に挑もう。',addFavorite:'お気に入りに追加',removeFavorite:'お気に入りから削除',emptyFavorites:'お気に入りはまだありません。ゲームのハートを押して追加しましょう。',emptyCategory:'このジャンルの新しいゲームを準備中です。お楽しみに。',favoriteAdded:'お気に入りに追加しました：',favoriteRemoved:'お気に入りから削除しました：',title:'ゲームセンター',meta:'ダウンロード不要のミニゲーム。パグ隊長と60ステージのクリスタル冒険へ。',storageUnavailable:'ブラウザに設定を保存できません。この画面では引き続き利用できます。'
 },
};
const LANGUAGE_KEY='gamehub_language';
const FAVORITES_KEY='gamehub_favorites';
// Summit Limit launches from CMS directly. Older event links use the existing mootech mirror.
const SUMMIT_URL='https://mootech-asia.github.io/cms_system/event/20261230_summit_limit/';
const EVENT_ROOT='https://littlebow11549.github.io/mootech/cms_system/event/';
// Captain Pug replaces Memory Crash and keeps its id, so saved favorites still work.
const GAMES=[{id:'memory-crash',folder:'01_memory_crash/crew',descriptionKey:'description',icon:'01_memory_crash/assets/runtime/pic/branding/memory_crash_branding04_icon_02.webp',categories:['puzzle','memory'],status:'ready'},{id:'brave-guy',folder:'02_brave_guy',descriptionKey:'description2',icon:'02_brave_guy/assets/runtime/pic/branding/brave_guy_branding04_icon_01.webp',categories:['action'],status:'ready'},
 {id:'endless-war',folder:'03_endless_war',descriptionKey:'endlessDescription',icon:'03_endless_war/assets/runtime/pic/ui/bifang-180.png',categories:['action'],status:'ready'},
 {id:'star-journey',folder:'04_idle_party',descriptionKey:'starDescription',icon:'04_idle_party/assets/runtime/pic/branding/star-journey-crest-icon-420.webp',categories:['idle'],status:'ready'},
 {id:'lucky-wheel',url:EVENT_ROOT+'20261111_lucky_wheel/',descriptionKey:'lucky-wheel-description',icon:'assets/runtime/pic/events/game_center_event01_lucky_wheel_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'survival-spin',url:EVENT_ROOT+'20261111_survival_spin/',descriptionKey:'survival-spin-description',icon:'assets/runtime/pic/events/game_center_event02_survival_spin_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'card-pack',url:EVENT_ROOT+'20261118_card_pack/',descriptionKey:'card-pack-description',icon:'assets/runtime/pic/events/game_center_event03_card_pack_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'christmas-star',url:EVENT_ROOT+'20261204_christmas_star/',descriptionKey:'christmas-star-description',icon:'assets/runtime/pic/events/game_center_event04_christmas_star_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'porter',url:EVENT_ROOT+'20261222_porters_surprise/',descriptionKey:'porter-description',icon:'assets/runtime/pic/events/game_center_event05_porter_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'summit-limit',url:SUMMIT_URL,descriptionKey:'summit-limit-description',icon:'assets/runtime/pic/stage/summit-limit_icon.webp',categories:['action','casual'],status:'ready',isNew:true},
 {id:'meow-palm',url:EVENT_ROOT+'20261223_meow_palm/',descriptionKey:'meow-palm-description',categories:['action','casual'],status:'ready',isNew:true}];
GAMES.push({id:'skybound-riders',folder:'05_skybound_riders',descriptionKey:'skyboundDescription',icon:'assets/runtime/pic/stage/skybound-riders_icon.webp',categories:['action'],status:'preview',isNew:true});
const sharkArt='assets/runtime/pic/stage/shark-rush_';
GAMES.push({id:'shark-rush',url:EVENT_ROOT+'20261229_shark_attack/play.html',descriptionKey:'sharkDescription',icon:sharkArt+'icon.jpg',categories:['action','casual'],status:'ready',isNew:true});
const listedGames = GAMES.filter(game => game.status === 'ready' || game.status === 'preview');
let storageFailed=false;
function readStorage(key){try{return localStorage.getItem(key);}catch{return null;}}
function saveStorage(key,value){try{localStorage.setItem(key,value);return true;}catch{storageFailed=true;return false;}}
function initialLanguage(){
 if((flightSample||['shark-rush','summit-limit'].includes(hubParams.get('game'))) && Object.hasOwn(COPY,hubParams.get('lang')))return hubParams.get('lang');
 const saved=readStorage(LANGUAGE_KEY);
 if(Object.hasOwn(COPY,saved))return saved;
 if(saved==='zh-Hans')return 'zh-Hant';
 for(const requested of navigator.languages||[navigator.language]){
  const code=(requested||'').toLowerCase();
  if(code.startsWith('zh'))return 'zh-Hant';
  const base=code.split('-')[0];if(Object.hasOwn(COPY,base))return base;
 }
 return 'zh-Hant';
}
let language=initialLanguage();
let favorites=new Set();
try{const stored=JSON.parse(readStorage(FAVORITES_KEY)||'[]');if(Array.isArray(stored))favorites=new Set(stored.filter(id=>GAMES.some(game=>game.id===id)));}catch{/* Corrupt storage falls back to no favorites. */}
function text(key){return COPY[language][key]||COPY['zh-Hant'][key]||key;}
const GAME_LOGOS = {
 "memory-crash": {
  "zh-Hant": "01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_zh-Hant.webp",
  "en": "01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_en.webp",
  "ja": "01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_ja.webp"
 },
 "brave-guy": {
  "zh-Hant": "02_brave_guy/assets/runtime/pic/branding/brave_guy_branding08_logo_01.webp",
  "en": "assets/runtime/pic/game_center_brave_guy_logo_en_v2.webp",
  "ja": "02_brave_guy/assets/runtime/pic/branding/brave_guy_branding10_logo_ja.webp"
 },
 "endless-war": {
  "zh-Hant": "03_endless_war/assets/runtime/pic/ui/ui_logo_title.webp",
  "en": "03_endless_war/assets/runtime/pic/ui/ui_logo_title_en.webp",
  "ja": "03_endless_war/assets/runtime/pic/ui/ui_logo_title_ja.webp"
 }
};

// Each game supplies its own world: a backdrop, an optional cut-out in front, and a dark tint for the page.
const PIC='assets/runtime/pic/';
const WORLD={
 'summit-limit':{tint:'#041630'},
 'shark-rush':{bg:sharkArt+'desktop.jpg',portrait:sharkArt+'mobile.jpg',tint:'#031a39'},
 'skybound-riders':{tint:'#041127'},
 'memory-crash':{bg:PIC+'game_center_branding01_banner_01.webp',pos:'82% 50%',fg:PIC+'stage/memory-crash_pug.webp',tint:'#04101f'},
 'brave-guy':{tint:'#041208'},
 'endless-war':{bg:PIC+'endless-war-feature-stage.webp',pos:'70% 50%',fg:PIC+'endless-war-feature-weiyan.webp',tint:'#0d0b14'},
 'star-journey':{bg:PIC+'star-journey-banner.webp',pos:'78% 40%',tint:'#150d24'},
 'lucky-wheel':{tint:'#170503'},'survival-spin':{tint:'#03130f'},'card-pack':{tint:'#070418'},'christmas-star':{tint:'#04110d'},'porter':{tint:'#030a1c'},'meow-palm':{tint:'#050a1c'}
};
// SR-05.1e and SR-05.2c. Keep the previous artwork available for comparisons.
const trialPic=PIC+'stage/skybound-riders_flight_';
if(flightSample){
 document.documentElement.dataset.sample='flight';
 Object.assign(WORLD['skybound-riders'],{
  bg:trialPic+'desktop.webp',portrait:trialPic+'mobile.webp',tint:'#06172b'
 });
 listedGames.find(g=>g.id==='skybound-riders').icon=trialPic+'icon.webp';
 COPY['zh-Hant'].skyboundDescription='選擇五位飛行者之一，從台北 101 飛向五大空域。';
 COPY.en.skyboundDescription='Pick one of five riders and explore five skies, starting with Taipei.';
 COPY.ja.skyboundDescription='5人のライダーから選び、台北をはじめとする5つの空を飛ぼう。';
}
const SUFFIX={'zh-Hant':'zh',en:'en',ja:'ja'};
// Newest first, by the date each game was started. New games go at the front.
const ORDER=['summit-limit','skybound-riders','shark-rush','memory-crash','meow-palm','porter','star-journey','endless-war','christmas-star','card-pack','survival-spin','lucky-wheel','brave-guy'];
const FILTERS=['all','favorites','lucky','action','puzzle','memory','casual','idle'];
// AR-082 is an evaluation-only skin. Existing URLs, ids and storage stay authoritative.
const ar082=new URLSearchParams(location.search).get('gui')==='ar082';
const guiArt=PIC+'gui/ar082-v1/gc_gui_';
if(ar082)document.documentElement.dataset.gui='ar082';
const games=ORDER.map(id=>listedGames.find(g=>g.id===id));
games.forEach(g=>{const w=WORLD[g.id];if(!w.bg){w.bg=PIC+'stage/'+g.id+'_desktop.webp';w.portrait=PIC+'stage/'+g.id+'_mobile.webp';}});
const $=id=>document.getElementById(id);
const el=(tag,cls,props)=>Object.assign(document.createElement(tag),cls?{className:cls}:{},props);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,filter='all';
// 只有讀得懂 lang 的站內遊戲才帶參數
const READS_LANG=['05_skybound_riders','01_memory_crash/crew','02_brave_guy','03_endless_war','04_idle_party'];
function href(g){
 if(g.id==='summit-limit')return g.url+'?from=game-center&lang='+SUFFIX[language]+'&hub_lang='+language;
 if(g.id==='shark-rush')return g.url+'?from=game-center&standalone=1&lang='+SUFFIX[language]+'&hub_lang='+language;
 if(flightSample&&g.id==='skybound-riders')return g.folder+'/?map=streets&from=game-center&v=r52-upright&lang='+language;
 return g.url?g.url+'?from=game-center&lang='+(language==='zh-Hant'?'zh':'en')+'&hub_lang='+language:g.folder+'/'+(READS_LANG.includes(g.folder)?'?from=game-center&lang='+language:'');}
function logoSrc(g){
 if(g.id==='shark-rush')return sharkArt+'logo_'+SUFFIX[language]+(language==='ja'?'.png':'.webp');
 if(flightSample && g.id==='skybound-riders')return trialPic+'logo_'+SUFFIX[language]+'.webp';
 if(g.url||g.id==='skybound-riders')return PIC+'stage/'+g.id+'_logo_'+SUFFIX[language]+'.webp';
 if(g.id==='star-journey'&&language!=='zh-Hant')return PIC+'stage/star-journey_logo_'+SUFFIX[language]+'.webp';
 return g.id==='star-journey'?'04_idle_party/assets/runtime/pic/branding/star-journey-crest-768.webp':GAME_LOGOS[g.id][language];
}
// Transparent margins baked into some logo files, in pixels: width, left, right, top, bottom.
const LOGO_TRIM={
 'summit-limit':{'zh-Hant':[1536,30,36,92,105],en:[1536,18,13,173,181],ja:[1536,22,16,79,89]},
 'shark-rush':{en:[1024,23,21,35,19],ja:[840,17,22,24,23]},
 'skybound-riders':flightSample?
   {'zh-Hant':[1536,0,0,287,249],en:[1536,0,0,287,249],ja:[1536,0,0,287,249]}:
   {'zh-Hant':[1536,0,0,341,309],en:[1536,0,0,241,170],ja:[1536,0,0,244,164]},
 'brave-guy':{'zh-Hant':[768,8,8,18,15],en:[768,9,9,16,14],ja:[1536,16,17,34,28]},
 'star-journey':{'zh-Hant':[768,47,48,0,0]}
};
function fitLogo(img,g){
 const [w,l,r,t,b]=LOGO_TRIM[g.id]?.[language]||[1,0,0,0,0],pct=v=>v/(w-l-r)*100+'%';
 img.style.width=pct(w);img.style.margin=`${pct(-t)} 0 ${pct(-b)} ${pct(-l)}`;
}
// Games with a portrait version use it for tiles and for the stage on narrow screens.
function art(g,eager){
 const w=WORLD[g.id],box=el('span','art'+(w.fg?' layered':''));
 box.dataset.art=g.id;
 const src=!eager&&g.id==='shark-rush'?g.icon:!eager&&w.portrait?w.portrait:w.bg;
 const bg=el('img','art-bg',{alt:'',src,loading:eager?'eager':'lazy',decoding:'async'});
 if(w.pos)bg.style.objectPosition=w.pos;
 if(w.portrait&&eager){const pic=el('picture');pic.append(el('source','',{media:'(max-width:760px)',srcset:w.portrait}),bg);box.append(pic);}else box.append(bg);
 if(w.fg)box.append(el('img','art-fg',{alt:'',src:w.fg,loading:eager?'eager':'lazy',decoding:'async'}));
 return box;
}
const layers=new Map();
function layer(i){
 if(!layers.has(i)){const box=art(games[i],true);$('world').append(box);layers.set(i,box);}
 return layers.get(i);
}
function labels(g){return g.categories.map(text).join(' · ');}
function show(i,announce){
 current=(i+games.length)%games.length;const g=games[current],on=layer(current);
 requestAnimationFrame(()=>layers.forEach(box=>box.classList.toggle('on',box===on)));
 document.documentElement.style.setProperty('--tint',WORLD[g.id].tint);
 const copy=$('copy');copy.classList.remove('in');void copy.offsetWidth;copy.classList.add('in');
 $('hero-logo').src=logoSrc(g);$('hero-logo').alt=text(g.id);$('hero-logo').dataset.game=g.id;fitLogo($('hero-logo'),g);
 $('hero-kind').textContent=labels(g);
 $('hero-text').textContent=text(g.descriptionKey);$('hero-play').href=href(g);
 $('hero-play').setAttribute('aria-label',text('play')+' — '+text(g.id));
 [...$('rail').children].forEach((b,n)=>{b.setAttribute('aria-pressed',String(n===current));});
 const active=$('rail').children[current],rail=$('rail');
 rail.scrollTo({left:active.offsetLeft-(rail.clientWidth-active.clientWidth)/2,behavior:reduce.matches?'auto':'smooth'});
 if(announce){$('live').textContent=text(g.id);setPaused(true);}else arm();
}
// Slideshow: picking a game by hand stops it; pointing at, focusing or touching the controls only holds it.
const SLIDE_MS=6000,held=new Set();
let paused=reduce.matches,timer=0,preload=0;
function arm(){
 clearTimeout(timer);clearTimeout(preload);
 if(paused||held.size)return;
 const from=current;
 preload=setTimeout(()=>layer((from+1)%games.length),SLIDE_MS/3);
 timer=setTimeout(()=>{
  layer((from+1)%games.length).querySelector('.art-bg').decode().catch(()=>{}).then(()=>{if(!paused&&!held.size&&current===from)show(from+1);});
 },SLIDE_MS);
}
function hold(why,on){if(held.has(why)===on)return;if(on)held.add(why);else held.delete(why);arm();}
function setPaused(value){
 paused=value;const b=$('slides');b.dataset.i18nAria=paused?'playSlides':'pauseSlides';
 b.setAttribute('aria-label',text(b.dataset.i18nAria));b.classList.toggle('paused',paused);arm();
}
function renderRail(){
 $('rail').replaceChildren(...games.map((g,i)=>{
  const b=el('button','pick',{type:'button'});b.setAttribute('aria-label',text(g.id));
  if(['summit-limit','shark-rush','skybound-riders'].includes(g.id)){
    const thumb=el('span','art');
    thumb.dataset.art=g.id;
    const newIcon=g.id==='skybound-riders'&&!flightSample?g.icon:PIC+'stage/'+(
      g.id==='skybound-riders'?'skybound-riders_flight_icon_v2.webp':g.id+'_icon_v2.webp');
    thumb.append(el('img','art-bg',{alt:'',src:newIcon,decoding:'async'}));
    b.append(thumb);
  }else b.append(art(g));
  b.addEventListener('click',()=>show(i,true));b.addEventListener('pointerenter',()=>layer(i));return b;
 }));
}
function toggleFavorite(g){
 const adding=!favorites.has(g.id);if(adding)favorites.add(g.id);else favorites.delete(g.id);
 saveStorage(FAVORITES_KEY,JSON.stringify([...favorites]));
 renderGrid();$('live').textContent=text(adding?'favoriteAdded':'favoriteRemoved')+text(g.id);
 ($('grid').querySelector(`[data-favorite-id="${g.id}"]`)||document.querySelector('[data-filter=favorites]')).focus({preventScroll:true});
}
// GC-14: the collection below is dealt in a new order on every visit. It holds still while filtering, saving or changing language;
// the featured rail above keeps ORDER.
function shuffled(list,random=Math.random){
 const deck=[...list];
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
let shelf=shuffled(games);
// Coming back with the browser's Back button can restore the old page without running this file again.
addEventListener('pageshow',e=>{if(e.persisted){shelf=shuffled(games);renderGrid();}});
function matches(key){return shelf.filter(g=>key==='all'||(key==='favorites'?favorites.has(g.id):g.categories.includes(key)));}
// GC-13.2: keep the dealt order and allocate exactly one full row at a time.
function collectionSpans(count,cols){
 const pattern=cols===4?[3,3,4]:cols===3?[2,3,3]:[1,2,2];
 const spans=[];let row=0,remaining=count;
 while(remaining>0){
  let n=Math.min(remaining,pattern[row%pattern.length]);
  if(cols>2&&remaining-n===1)n=n<cols?n+1:n-1;
  const line=Array(n).fill(1);
  if(cols===4&&n===2){line[0]=2;line[1]=2;}
  else line[row%2===0?0:n-1]+=cols-n;
  spans.push(...line);remaining-=n;row++;
 }
 return spans;
}
function renderGrid(){
 const filterRow=$('filters'),savedScroll=filterRow.scrollLeft;
 filterRow.replaceChildren(...FILTERS.map(key=>{
  const b=el('button','kind',{type:'button'});b.dataset.filter=key;b.setAttribute('aria-pressed',String(key===filter));
  if(ar082)b.append(el('img','kind-icon',{src:guiArt+'icon_'+key+'.png',alt:'',width:24,height:24}));
  b.append(el('span','',{textContent:text(key)}),el('sup','',{textContent:matches(key).length}));
  b.addEventListener('click',()=>{filter=key;renderGrid();const active=document.querySelector(`[data-filter="${key}"]`);active.focus({preventScroll:true});if(ar082){const c=filterRow.getBoundingClientRect(),a=active.getBoundingClientRect();if(a.left<c.left+4)filterRow.scrollLeft+=a.left-c.left-4;else if(a.right>c.right-4)filterRow.scrollLeft+=a.right-c.right+4;}});return b;
 }));
 if(ar082)filterRow.scrollLeft=savedScroll;
 const list=matches(filter);
 $('grid').className=ar082?'grid'+(filter==='all'?' mosaic':' few-'+Math.min(list.length,3)):'grid grid-packed';
 const emptyMessage=(list.length?'':text(filter==='favorites'?'emptyFavorites':'emptyCategory'))+(storageFailed?' '+text('storageUnavailable'):'');
 $('empty').textContent=emptyMessage;
 if(ar082&&filter==='favorites'&&!list.length)$('empty').prepend(el('img','empty-favorites-art',{src:guiArt+'empty_favorites.png',alt:'',width:720,height:480}));
 const desktopSpans=collectionSpans(list.length,4),tabletSpans=collectionSpans(list.length,3),mobileSpans=collectionSpans(list.length,2);
 $('grid').replaceChildren(...list.map((g,i)=>{
  const card=el('article','game-card');card.dataset.gameId=g.id;
  const link=el('a','tile',{href:href(g),target:'_blank',rel:'noopener noreferrer'});link.setAttribute('aria-label',text('play')+' — '+text(g.id));
  const info=el('span','tile-info');info.append(el('strong','',{textContent:text(g.id)}),el('span','',{textContent:text(g.descriptionKey)}));
  const scene=art(g);
  if(!ar082){
    const layouts=[['desktop',desktopSpans[i],'(min-width:1280px)'],['tablet',tabletSpans[i],'(min-width:761px) and (max-width:1279px)'],['mobile',mobileSpans[i],'(max-width:760px)']];
    const image=scene.querySelector('.art-bg'),pic=el('picture');
    for(const [size,span,media] of layouts){
      card.style.setProperty('--gc-'+size+'-span',String(span));
      if(span>1){card.dataset['wide'+size[0].toUpperCase()+size.slice(1)]='true';pic.append(el('source','',{media,srcset:WORLD[g.id].bg}));}
    }
    if(pic.childElementCount){pic.append(image);scene.prepend(pic);} // backdrop stays behind the cut-out character
  }else if(g.id==='summit-limit'){
    const image=scene.querySelector('.art-bg'),pic=el('picture');
    pic.append(el('source','',{media:'(min-width:1001px)',srcset:WORLD[g.id].bg}),image);
    scene.append(pic);
  }
  link.append(scene,el('img','tile-logo',{alt:'',src:logoSrc(g),loading:'lazy'}),info);
  if(ar082)info.append(el('span','tile-kind',{textContent:labels(g)}));
  const fav=el('button','fav',{type:'button'}),saved=favorites.has(g.id);fav.dataset.favoriteId=g.id;fav.setAttribute('aria-pressed',String(saved));
  fav.setAttribute('aria-label',text(saved?'removeFavorite':'addFavorite')+' — '+text(g.id));
  if(ar082)fav.append(el('img','fav-icon',{src:guiArt+'heart_'+(saved?'on':'off')+'.png',alt:'',width:24,height:24}));
  else fav.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  fav.addEventListener('click',()=>toggleFavorite(g));card.append(link,fav);return card;
 }));
}
function applyLanguage(){
 document.documentElement.lang=language;$('language').value=language;document.title=text('title');
 document.querySelector('meta[name=description]').content=text('meta');
 document.querySelectorAll('[data-i18n]').forEach(n=>{n.textContent=text(n.dataset.i18n);});
 document.querySelectorAll('[data-i18n-aria]').forEach(n=>n.setAttribute('aria-label',text(n.dataset.i18nAria)));
 renderRail();renderGrid();show(current);
}
$('language').addEventListener('change',e=>{
 language=e.target.value;saveStorage(LANGUAGE_KEY,language);
 if(['shark-rush','summit-limit'].includes(hubParams.get('game'))&&globalThis.history?.replaceState){
  const url=new URL(location.href);
  url.searchParams.set('lang',language);
  history.replaceState(history.state,'',url);
 }
 applyLanguage();
});
$('stage').addEventListener('keydown',e=>{if(e.target.closest('#rail')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1),true);$('rail').children[current].focus({preventScroll:true});}});
$('slides').addEventListener('click',()=>setPaused(!paused));
[$('copy'),$('rail')].forEach(n=>{
 n.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold('hover',true);});
 n.addEventListener('pointerleave',()=>hold('hover',false));
});
$('stage').addEventListener('focusin',e=>hold('focus',e.target.matches(':focus-visible')));
$('stage').addEventListener('focusout',()=>hold('focus',false));
$('stage').addEventListener('touchstart',()=>hold('touch',true),{passive:true});
['touchend','touchcancel'].forEach(t=>$('stage').addEventListener(t,()=>hold('touch',false),{passive:true}));
document.addEventListener('visibilitychange',()=>hold('hidden',document.hidden));
new IntersectionObserver(([e])=>hold('offscreen',e.intersectionRatio<.5),{threshold:.5}).observe($('stage'));
let start=null;
$('stage').addEventListener('touchstart',e=>{start=e.target.closest('#rail')||e.touches.length>1?null:[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});
$('stage').addEventListener('touchend',e=>{if(!start)return;const x=e.changedTouches[0].clientX-start[0],y=e.changedTouches[0].clientY-start[1];start=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.5)show(current+(x<0?1:-1),true);},{passive:true});
$('stage').addEventListener('pointermove',e=>{if(reduce.matches||e.pointerType!=='mouse')return;$('world').style.setProperty('--px',(e.clientX/innerWidth-.5).toFixed(3));$('world').style.setProperty('--py',(e.clientY/innerHeight-.5).toFixed(3));},{passive:true});
const requested=hubParams.get('game')||(hubParams.has('art')?'skybound-riders':null);
const asked=games.findIndex(g=>g.id===requested);
if(asked>=0){current=asked;paused=true;}
setPaused(paused);applyLanguage();
