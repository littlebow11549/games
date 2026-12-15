const root = document.querySelector('#gate-codex');
const sheet = root.querySelector('#codex-sheet');
const frame = root.querySelector('.codex-image');
const caption = root.querySelector('#codex-caption');
const status = root.querySelector('.codex-status');
const zoom = root.querySelector('[data-codex-zoom]');
const choices = [...root.querySelectorAll('[data-codex-character]')];
const characters = {
  creator:['厄羅多釋尼','宇宙創世神。皇座主視覺、服裝與角色三視。'],
  saleke:['薩樂克','守門金龍。巨大型與 Q 型共用十二輪紋。'],
  lilins:['LilinS','鏡側創造者。神聖真身三視、捧光的可愛型與 DJ 舞臺。']
};
let selected = 'creator';
let opener;

function setZoom(on) {
  root.dataset.zoom = String(on);
  zoom.setAttribute('aria-pressed',String(on));
  zoom.textContent = on ? '顯示全圖' : '檢視原尺寸';
  frame.scrollTo(0,0);
}

function showCharacter(id) {
  const [name,description] = characters[id];
  selected = id;
  for (const button of choices) button.setAttribute('aria-pressed',String(button.dataset.codexCharacter === id));
  setZoom(false);
  sheet.hidden = true;
  zoom.disabled = true;
  status.textContent = '正在載入'+name+'的設定圖…';
  caption.textContent = description;
  sheet.alt = name+'人物設定圖。'+description;
  sheet.src = new URL('../assets/runtime/pic/gate-codex/'+id+'.webp',import.meta.url).href;
}
sheet.addEventListener('load',() => {
  sheet.hidden = false;
  zoom.disabled = false;
  status.textContent = '';
});
sheet.addEventListener('error',() => {
  sheet.hidden = true;
  zoom.disabled = true;
  status.textContent = '圖片未能載入，請再選一次這位人物。';
});
for (const button of choices) button.addEventListener('click',() => showCharacter(button.dataset.codexCharacter));
for (const button of document.querySelectorAll('[data-codex-open]')) button.addEventListener('click',() => {
  opener = button;
  root.showModal();
  showCharacter(selected);
  choices.find(item => item.dataset.codexCharacter === selected).focus({preventScroll:true});
});
root.querySelector('[data-codex-close]').addEventListener('click',() => root.close());
root.addEventListener('close',() => {setZoom(false); if (opener?.isConnected) opener.focus({preventScroll:true});});
zoom.addEventListener('click',() => {
  const enlarged = root.dataset.zoom !== 'true';
  setZoom(enlarged);
  if (enlarged) frame.focus({preventScroll:true});
});
