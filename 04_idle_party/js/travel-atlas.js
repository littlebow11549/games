import {DUNGEONS, getDungeon} from './dungeons.js';

const shortNames = ['霧嶺','渡口','礦廊','星井','觀星臺'];
const seals = [
  '<path d="m4 17 10-12 5 7 4-4 9 9M7 23h22m-16-6 3-3 2 2"/>',
  '<path d="M7 18h23l-5 6H11zm8-2V5l10 11zm-9 12q3-3 6 0t6 0 6 0 6 0"/>',
  '<path d="m6 13 12-7 12 7-12 7zm0 6 12 7 12-7m-17-4 5-3 5 3"/>',
  '<path d="m18 4 7 10-7 10-7-10zm-12 10a12 12 0 0 0 24 0M15 29h6"/>',
  '<circle cx="18" cy="17" r="10"/><path d="M18 3v28M4 17h28m-14-6 2 6-2 6-2-6z"/>'
];
const routeBackdrop = `<svg class="route-backdrop" aria-hidden="true" viewBox="0 0 340 170" preserveAspectRatio="xMidYMid slice">
  <defs><pattern id="travel-graticule" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M0 17V0h17" fill="none" stroke="#c5a5ee" stroke-opacity=".18"/></pattern></defs>
  <path fill="url(#travel-graticule)" d="M0 0h340v170H0z"/>
  <g fill="none" stroke="#d2aeea" opacity=".36"><path d="M-20 108Q75 34 190 100T372 40M-14 119Q87 42 195 108T366 53M0 130Q93 56 204 117T355 73M-5 148Q94 65 220 128T375 91M308 2q-50 26-20 37 39 16 70-7M327-2q-44 22-24 31 23 8 58-10"/><circle cx="276" cy="31" r="24"/><path d="M246 31h60m-30-30v60m-9-21 9-22 8 22-8-4z"/></g>
  <g fill="#f5bbda"><path d="M207 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM93 88l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><circle cx="229" cy="43" r="1.5"/><circle cx="62" cy="54" r="2"/><circle cx="150" cy="78" r="1"/></g>
</svg>`;
const glyph = i => '<svg viewBox="0 0 36 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+seals[i]+'</svg>';
export function renderRouteAtlas(view, selectedIndex, dev) {
  const now = getDungeon(view.stage);
  const active = DUNGEONS[selectedIndex] || now;
  const status = (i) => i === now.index ? '目前所在' : view.bestDistance >= (i+1)*300 ? '已通過' : view.bestDistance >= i*300 ? '已開放' : '未抵達';
  const marks = DUNGEONS.map((d, i) => {
    const state = status(i);
    return '<button type="button" data-atlas-map="'+i+'" data-route-status="'+state+'" aria-pressed="'+(i===active.index)+'" aria-label="'+d.name+'，'+state+'">'+glyph(i)+'<span>'+shortNames[i]+'</span></button>';
  }).join('');
  const base = active.index*300;
  const stages = [1,2,3].map(n => {
    const done = view.bestDistance >= (base+n*100);
    const here = now.index === active.index && now.stageInDungeon === n;
    return '<li data-node="'+(here?'here':done?'done':'next')+'"><span>'+ (n===3?'首領':'路碑 '+n) + '</span><b>'+ (base+n*100).toLocaleString('zh-TW') +' m</b></li>';
  }).join('');
  return '<div class="travel-atlas"><header class="route-board">'+routeBackdrop+
    '<div class="folio-label">星圖路線 <span>第 '+now.cycle+' 輪</span></div><h3>'+now.name+'</h3><p>目前所在 · 第 '+now.stageInDungeon+' 路段</p>'+
    '<nav class="route-stops" aria-label="選擇地圖">'+marks+'</nav></header>'+
    '<article class="route-dossier"><header><div>'+glyph(active.index)+'</div><p><small>第 '+(active.index+1)+' 站 · 首輪里程</small><strong>'+active.name+'</strong></p><b class="route-stamp">'+status(active.index)+'</b></header>'+
    '<ol class="route-tracks" aria-label="首輪里程碑">'+stages+'</ol>'+
    '<section class="route-boss"><small>首領情報</small><h4>'+active.bossName+'</h4><p>'+active.hint+'</p></section>'+
    (dev?'<button type="button" class="route-dev" data-visit="'+active.index+'" '+(view.readOnly?'disabled':'')+'>評測：試打首領</button>':'')+
    '</article></div>';
}
