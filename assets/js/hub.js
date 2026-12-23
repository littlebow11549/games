/* Homepage only. Game languages are maintained separately. */
'use strict';
const COPY = {
 'zh-Hant': {
  lucky:'抽獎','lucky-wheel':'幸運轉盤','survival-spin':'生存轉盤','card-pack':'魔幻卡包','christmas-star':'聖誕星願','porter':'狗狗波特的驚喜',
  'lucky-wheel-description':'轉動金色大轉盤，看看今天的好運停在哪一格。','survival-spin-description':'走進粉綠迷宮，讓轉盤決定你的下一步。','card-pack-description':'撕開宇宙卡包，等待隱藏卡現身。','christmas-star-description':'從聖誕樹上挑一份禮物，揭曉你的節日驚喜。','porter-description':'陪波特在花園戳泡泡，找出藏起來的寶物。',
  'star-journey':'星之旅途',idle:'放置冒險',tryDemo:'立即試玩',demo:'試玩版',starDescription:'循著熄滅的星燈，帶領四人小隊穿過五座副本，尋回失聯的車隊。',
  brand:'遊戲中心',skip:'跳至主要內容',home:'遊戲中心首頁',nav:'主要導覽',collection:'遊戲收藏',play:'立即遊玩',featured:'本期精選',headline1:'記住光芒。',headline2:'突破極限。',intro:'跟隨寶石的閃耀，重現光的順序。用一場小挑戰，喚醒你的專注力。',start:'開始挑戰',explore:'探索遊戲',noDownload:'免下載，打開就能玩',bannerCaption:'記憶 × 專注 × 挑戰',devices:'手機・電腦皆適用',collectionIntro:'找到你的下一場小挑戰。',filterLabel:'依遊戲類型篩選',favorites:'最愛',all:'全部',puzzle:'益智',memory:'記憶',action:'動作',casual:'休閒',footer:'為每一個想玩一下的時刻。',description:'記住寶石的發光順序，重現你的完美記憶。',description2:'在夢裡闖進內心的黑暗迷宮，化身勇氣超人，打倒心魔。','memory-crash':'記憶水晶','brave-guy':'勇氣超人','endless-war':'無盡之戰',endlessDescription:'跟著破曉小隊衝進中央車站，喚醒山海獸魂，迎戰失控的巨獸。',addFavorite:'加入最愛',removeFavorite:'移除最愛',emptyFavorites:'還沒有收藏。點選遊戲卡片上的愛心，將喜歡的遊戲加入最愛。',emptyCategory:'這個類型的新遊戲準備中，敬請期待。',favoriteAdded:'已加入最愛：',favoriteRemoved:'已移除最愛：',title:'遊戲中心',meta:'免下載的小遊戲收藏。挑戰 Memory Crash，探索你的記憶極限。',storageUnavailable:'瀏覽器無法儲存設定，本次選擇仍然有效。'
 },
 en: {
  lucky:'Lucky draw','lucky-wheel':'Lucky Wheel','survival-spin':'Survival Spin','card-pack':'Cosmic Card Pack','christmas-star':'Christmas Star','porter':'Porter’s Surprise',
  'lucky-wheel-description':'Spin the golden wheel and see where your luck lands.','survival-spin-description':'Step into the pink and green maze and let the wheel decide.','card-pack-description':'Tear open cosmic packs and look out for the hidden card.','christmas-star-description':'Pick a gift from the tree and reveal a festive surprise.','porter-description':'Pop bubbles in the garden with Porter and dig up hidden treasure.',
  'star-journey':'Star Journey',idle:'Idle adventure',tryDemo:'Play demo',demo:'Demo',starDescription:'Follow the fading starlamps through five dungeons with your party of four to find the missing caravan.',
  brand:'Game Center',skip:'Skip to content',home:'Game Center home',nav:'Main navigation',collection:'Game collection',play:'Play now',featured:'FEATURED GAME',headline1:'Follow the light.',headline2:'Beat your limits.',intro:'Watch the gems glow. Repeat the sequence. Give your focus a little challenge and make your next move count.',start:'Start playing',explore:'Explore games',noDownload:'No downloads. Just play.',bannerCaption:'MEMORY × FOCUS × CHALLENGE',devices:'MOBILE & DESKTOP',collectionIntro:'Find your next little challenge.',filterLabel:'Filter games by category',favorites:'Favorites',all:'All games',puzzle:'Puzzle',memory:'Memory',action:'Action',casual:'Casual',footer:'For every “just one more game” moment.',description:'Remember the glowing gems. Repeat the sequence and test your memory.',description2:'Enter the dark maze inside your own heart, become Brave Guy and beat your inner demons.','memory-crash':'Memory Crash','brave-guy':'Brave Guy','endless-war':'Endless War',endlessDescription:'Rush into Central Station with the Dawn Squad. Awaken mythical beast spirits and face the rampaging giants.',addFavorite:'Add to favorites',removeFavorite:'Remove from favorites',emptyFavorites:'No favorites yet. Tap the heart on a game card to save it here.',emptyCategory:'New games in this category are on the way. Stay tuned.',favoriteAdded:'Added to favorites: ',favoriteRemoved:'Removed from favorites: ',title:'Game Center',meta:'A little collection of no-download games. Play Memory Crash and challenge your memory.',storageUnavailable:'Your browser cannot save settings. Your choices still work for this visit.'
 },
 ja: {
  lucky:'運試し','lucky-wheel':'ラッキーホイール','survival-spin':'サバイバルスピン','card-pack':'マジックカードパック','christmas-star':'クリスマススター','porter':'ポーターのサプライズ',
  'lucky-wheel-description':'黄金のホイールを回して、今日の運を試そう。','survival-spin-description':'ピンクと緑の迷宮で、運命のホイールを回そう。','card-pack-description':'宇宙のカードパックを開けて、隠しカードを見つけよう。','christmas-star-description':'ツリーのギフトを選んで、聖夜のサプライズを開けよう。','porter-description':'ポーターと庭でバブルを割って、隠れた宝物を探そう。',
  'star-journey':'星の旅路',idle:'放置冒険',tryDemo:'体験版を遊ぶ',demo:'体験版',starDescription:'消えた星灯りを追い、四人の仲間と五つのダンジョンを巡って行方不明の隊商を捜そう。',
  brand:'ゲームセンター',skip:'本文へスキップ',home:'ゲームセンター ホーム',nav:'メインナビゲーション',collection:'ゲーム一覧',play:'今すぐプレイ',featured:'注目のゲーム',headline1:'光を覚えて。',headline2:'限界を超えよう。',intro:'宝石が光る順番を覚えて、同じ順番でタップ。小さな挑戦で、あなたの集中力を目覚めさせよう。',start:'挑戦する',explore:'ゲームを探す',noDownload:'ダウンロード不要ですぐ遊べる',bannerCaption:'記憶 × 集中 × 挑戦',devices:'スマートフォン・PC 対応',collectionIntro:'次の小さな挑戦を見つけよう。',filterLabel:'ゲームのジャンルで絞り込む',favorites:'お気に入り',all:'すべて',puzzle:'パズル',memory:'記憶',action:'アクション',casual:'カジュアル',footer:'「ちょっと遊びたい」すべての瞬間に。',description:'光る宝石の順番を覚えて再現。あなたの記憶力に挑戦しよう。',description2:'夢の中で心の闇の迷宮へ。勇気超人に変身して、心の魔物を倒そう。','memory-crash':'メモリークラッシュ','brave-guy':'ブレイブガイ','endless-war':'終わりなき戦い',endlessDescription:'破暁小隊と中央駅へ。山海の獣魂を呼び覚まし、暴走する巨獣に挑もう。',addFavorite:'お気に入りに追加',removeFavorite:'お気に入りから削除',emptyFavorites:'お気に入りはまだありません。ゲームのハートを押して追加しましょう。',emptyCategory:'このジャンルの新しいゲームを準備中です。お楽しみに。',favoriteAdded:'お気に入りに追加しました：',favoriteRemoved:'お気に入りから削除しました：',title:'ゲームセンター',meta:'ダウンロード不要のミニゲーム。Memory Crash で記憶力に挑戦しよう。',storageUnavailable:'ブラウザに設定を保存できません。この画面では引き続き利用できます。'
 },
};
const LANGUAGE_KEY='gamehub_language';
const FAVORITES_KEY='gamehub_favorites';
// Event games are served by the CMS repository, so there is one copy to maintain. They have no Japanese copy yet and open in English.
const EVENT_ROOT='https://mootech-asia.github.io/cms_system/event/';
const GAMES=[{id:'memory-crash',folder:'01_memory_crash',descriptionKey:'description',icon:'01_memory_crash/assets/runtime/pic/branding/memory_crash_branding04_icon_02.webp',categories:['puzzle','memory'],status:'ready'},{id:'brave-guy',folder:'02_brave_guy',descriptionKey:'description2',icon:'02_brave_guy/assets/runtime/pic/branding/brave_guy_branding04_icon_01.webp',categories:['action'],status:'ready'},
 {id:'endless-war',folder:'03_endless_war',descriptionKey:'endlessDescription',icon:'03_endless_war/assets/runtime/ui/bifang-180.png',categories:['action'],status:'ready'},
 {id:'star-journey',folder:'04_idle_party',descriptionKey:'starDescription',icon:'04_idle_party/assets/runtime/pic/branding/star-journey-crest-icon-420.webp',categories:['idle'],status:'ready'},
 {id:'lucky-wheel',url:EVENT_ROOT+'20261111_lucky_wheel/',descriptionKey:'lucky-wheel-description',icon:'assets/runtime/pic/events/game_center_event01_lucky_wheel_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'survival-spin',url:EVENT_ROOT+'20261111_survival_spin/',descriptionKey:'survival-spin-description',icon:'assets/runtime/pic/events/game_center_event02_survival_spin_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'card-pack',url:EVENT_ROOT+'20261118_card_pack/',descriptionKey:'card-pack-description',icon:'assets/runtime/pic/events/game_center_event03_card_pack_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'christmas-star',url:EVENT_ROOT+'20261204_christmas_star/',descriptionKey:'christmas-star-description',icon:'assets/runtime/pic/events/game_center_event04_christmas_star_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true},
 {id:'porter',url:EVENT_ROOT+'20261222_porters_surprise/',descriptionKey:'porter-description',icon:'assets/runtime/pic/events/game_center_event05_porter_icon_420.webp?v=ar063c',categories:['lucky','casual'],status:'ready',isNew:true}];
const listedGames = GAMES.filter(game => game.status === 'ready' || game.status === 'preview');
const grid=document.getElementById('grid');
const status=document.getElementById('result-status');
const select=document.getElementById('language');
let activeFilter='all';
let storageFailed=false;
function readStorage(key){try{return localStorage.getItem(key);}catch{return null;}}
function saveStorage(key,value){try{localStorage.setItem(key,value);return true;}catch{storageFailed=true;return false;}}
function initialLanguage(){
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
// Same art map for the feature slide and the collection; legacy tile emblems are a load-error fallback.
const GAME_LOGOS = {
 "memory-crash": {
  "zh-Hant": "assets/runtime/pic/game_center_memory_crash_logo_tc_v2.webp",
  "en": "01_memory_crash/assets/source/pic/branding/memory_crash_branding05_logo_01.webp",
  "ja": "assets/runtime/pic/game_center_memory_crash_logo_ja_v2.webp"
 },
 "brave-guy": {
  "zh-Hant": "02_brave_guy/assets/runtime/pic/branding/brave_guy_branding08_logo_01.webp",
  "en": "assets/runtime/pic/game_center_brave_guy_logo_en_v2.webp",
  "ja": "02_brave_guy/assets/runtime/lossless/pic/branding/brave_guy_branding10_logo_ja.webp"
 },
 "endless-war": {
  "zh-Hant": "03_endless_war/assets/runtime/ui/ui_logo_title.webp",
  "en": "03_endless_war/assets/runtime/ui/ui_logo_title_en.webp",
  "ja": "03_endless_war/assets/runtime/ui/ui_logo_title_ja.webp"
 }
};
const HUB_UI = {
 'zh-Hant': {previous:'上一款遊戲',next:'下一款遊戲',slides:'精選遊戲',language:'語言'},
 en: {previous:'Previous game',next:'Next game',slides:'Featured games',language:'Language'},
 ja: {previous:'前のゲーム',next:'次のゲーム',slides:'注目のゲーム',language:'言語'}
};
function setLogo(image, game, decorative = false) {
 const next = GAME_LOGOS[game.id][language];
 if(image.getAttribute('src')!==next) image.src = next;
 image.alt = decorative ? '' : text(game.id);
 image.onerror = () => {
  image.onerror = null;
  image.src = game.icon;
 };
}
// Event icons share one textless scene; the title is a separate layer that follows the page language.
const LAYERED_ICON = /_icon_420\.webp.*$/;
const LOGO_SUFFIX = {'zh-Hant':'zh', en:'en', ja:'ja'};
function layeredIcon(game) {
 const icon = document.createElement('span');
 icon.className = 'game-icon layered-icon';
 [game.icon, game.icon.replace(LAYERED_ICON, '_logo_' + LOGO_SUFFIX[language] + '_360.webp')].forEach((src, layer) => {
  const image = document.createElement('img');
  image.className = layer ? 'icon-logo' : 'icon-scene';
  image.alt = ''; image.loading = 'lazy'; image.decoding = 'async'; image.src = src;
  icon.append(image);
 });
 return icon;
}
function collectionIcon(game) {
 if (LAYERED_ICON.test(game.icon) && game.url) return layeredIcon(game);
 const image = document.createElement('img');
 image.className = 'game-icon'; image.alt = '';
 if (game.id === 'endless-war') {
  const variant = new URLSearchParams(location.search).get('ewIcon');
  image.classList.add(['dawn', 'energy', 'wave', 'mountain'].includes(variant) ? 'ew-' + variant : 'ew-weiyan');
 }
 // The Endless War collection badge uses the original illustrated title in each locale.
 image.src = game.id === 'endless-war' ? GAME_LOGOS[game.id][language] : game.icon;
 image.width = 140; image.height = 140; image.loading = 'lazy'; image.decoding = 'async';
 return image;
}
function renderGames(message=''){
 grid.replaceChildren();
 const ready=listedGames;
 const visible=ready.filter(game=>activeFilter==='all'||(activeFilter==='favorites'?favorites.has(game.id):game.categories.includes(activeFilter)));
 document.getElementById('game-count').textContent=String(visible.length).padStart(2,'0');
 document.getElementById('favorite-count').textContent=String(ready.filter(game=>favorites.has(game.id)).length);
 status.textContent=message||(visible.length?'':text(activeFilter==='favorites'?'emptyFavorites':'emptyCategory'));
 if(storageFailed)status.textContent+=' '+text('storageUnavailable');
 visible.forEach(game=>{
  const name=text(game.id);
  const url=game.url ? game.url+'?from=game-center&lang='+(language==='zh-Hant'?'zh':'en') : game.folder+'/' + (game.status==='preview' ? '?preview=1' : '');
  const card=document.createElement('article');card.className='game-card';card.dataset.gameId=game.id;
  const cover=document.createElement('a');cover.className='game-cover';cover.href=url;cover.target='_blank';cover.rel='noopener noreferrer';cover.tabIndex=-1;cover.setAttribute('aria-hidden','true');
  cover.append(collectionIcon(game));
  const favorite=document.createElement('button');favorite.className='favorite-button';favorite.type='button';favorite.dataset.favoriteId=game.id;
  const isFavorite=favorites.has(game.id);favorite.setAttribute('aria-pressed',String(isFavorite));favorite.setAttribute('aria-label',`${text(isFavorite?'removeFavorite':'addFavorite')} — ${name}`);
  favorite.innerHTML='<span class="heart"></span>';
  favorite.addEventListener('click',()=>{
   try {
    const current = storageFailed ? null : JSON.parse(readStorage(FAVORITES_KEY));
    if (Array.isArray(current)) favorites = new Set(current.filter(id=>GAMES.some(g=>g.id===id)));
   } catch { /* Keep the in-memory favorites when storage is unavailable. */ }
   const adding=!favorites.has(game.id);if(adding)favorites.add(game.id);else favorites.delete(game.id);
   saveStorage(FAVORITES_KEY,JSON.stringify([...favorites]));
   renderGames(text(adding?'favoriteAdded':'favoriteRemoved')+name);
   const replacement=grid.querySelector(`[data-favorite-id="${game.id}"]`);
   (replacement||document.querySelector('[data-filter="favorites"]')).focus({preventScroll:true});
  });
  const body=document.createElement('div');body.className='game-body';
  const tags=document.createElement('div');tags.className='tags';
  const cardLabels = game.status === 'preview' ? [...game.categories, 'demo'] : game.categories;
  cardLabels.forEach(category=>{const tag=document.createElement('span');tag.className='tag';tag.textContent=text(category);tags.append(tag);});
  const heading=document.createElement('div');heading.className='game-title';
  const title=document.createElement('h3');const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=name;link.setAttribute('aria-label',`${text('play')} — ${name}`);title.append(link);
  heading.append(title);
  const description=document.createElement('p');description.textContent=text(game.descriptionKey);body.append(tags,heading,description);card.append(cover,favorite,body);
  if(game.isNew){const badge=document.createElement('span');badge.className='new-badge';badge.textContent='NEW';card.append(badge);}grid.append(card);
 });
 // Keep one complete desktop row. Empty slots represent unbuilt games, never playable links.
 const slots=Math.max(4,Math.ceil(visible.length/4)*4);
 for(let i=visible.length;i<slots;i++){const empty=document.createElement('div');empty.className='empty-slot';empty.setAttribute('aria-hidden','true');grid.append(empty);}
}
function applyLanguage(){
 const labels=HUB_UI[language];
 select.setAttribute('aria-label',labels.language);
 document.querySelector('.featured-carousel').setAttribute('aria-label',labels.slides);
 listedGames.forEach((game,i)=>{
  const image=document.querySelector(`[data-game-logo="${game.id}"]`);
  if (image) setLogo(image,game);
  const slide=image ? image.closest('section') : document.querySelector('[data-game="'+game.id+'"]');
  if (!slide) return; // Collection-only games have no feature slide.
  if (!slide.hasAttribute('aria-labelledby')) slide.setAttribute('aria-label',text(game.id));
  document.querySelector(`[data-slide="${i}"]`).setAttribute('aria-label',text(game.id));
 });
 document.getElementById('brand-logo').src='assets/runtime/pic/hub/game_center_hub03_logo_'+LOGO_SUFFIX[language]+'_400.webp';
 document.documentElement.lang=language;select.value=language;document.title=text('title');
 document.querySelector('meta[name="description"]').content=text('meta');
 document.querySelectorAll('[data-i18n]').forEach(node=>{node.textContent=text(node.dataset.i18n);});
 document.querySelectorAll('[data-i18n-aria]').forEach(node=>{node.setAttribute('aria-label',text(node.dataset.i18nAria));});
 renderGames();
}
select.addEventListener('change',()=>{language=Object.hasOwn(COPY,select.value)?select.value:'zh-Hant';saveStorage(LANGUAGE_KEY,language);applyLanguage();});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
 activeFilter=button.dataset.filter;
 document.querySelectorAll('[data-filter]').forEach(item=>{const selected=item===button;item.classList.toggle('selected',selected);item.setAttribute('aria-pressed',String(selected));});
 renderGames();
}));
applyLanguage();
