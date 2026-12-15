import {COSMIC_BLUEPRINTS, COSMIC_ELEMENTS, COSMIC_REGIONS, cosmicCommand, cosmicStatus} from './cosmic-mechanics.js';

const $ = id => document.getElementById(id);
const storeName = 'star-journey.cosmic-preview.v1';
const art = {shoal:'story/keys-wave.webp',forge:'expedition-battle/boss.webp',canopy:'expedition-battle/explore.webp'};
const format = cost => cost.dust+' 星塵 · '+cost.cores+' 界核';
const view = {tab:'voyage',sector:'shoal',element:null,blueprint:'beacon'};
const regionIds = Object.keys(COSMIC_REGIONS);
let state = cosmicStatus({});
let database, busy = false, approval;
const sync = typeof BroadcastChannel === 'function' ? new BroadcastChannel(storeName) : null;

function openStore() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open(storeName,1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// The revision check and the write run in one IndexedDB transaction shared by all tabs.
function operation(type, payload) {
  return new Promise((resolve,reject) => {
    const tx = database.transaction('progress',type ? 'readwrite' : 'readonly');
    const store = tx.objectStore('progress'), read = store.get('journey');
    let snapshot, result;
    read.onsuccess = () => {
      const game = read.result ?? {};
      if (type) {
        result = cosmicCommand(game,type,payload);
        if (result.ok) store.put(game,'journey');
      }
      snapshot = cosmicStatus(game);
    };
    tx.oncomplete = () => resolve({snapshot,result});
    tx.onabort = () => reject(tx.error || new Error('storage'));
  });
}

function notify(text) {$('notice').textContent = text;}
function insert(tag,text,cls) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (cls) item.className = cls;
  return item;
}
function makeChoice(id,label,key,cls) {
  const item = insert('button',label,cls);
  item.type = 'button'; item.dataset[key] = id;
  return item;
}
function highlight(container,key,value) {
  for (const item of container.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item.dataset[key]===value));
}
function switchTab(tab) {
  view.tab = tab; $('content-scroll').scrollTop = 0;
  notify(''); render();
}
function mount() {
  for (const [id,region] of Object.entries(COSMIC_REGIONS)) {
    const item = makeChoice(id,region.name,'sector','sector'); item.append(insert('small'));
    item.addEventListener('click',() => {view.sector = id;view.element = null;notify('');render();});
    $('sector-list').append(item);
  }
  for (const [id,element] of Object.entries(COSMIC_ELEMENTS)) {
    const item = makeChoice(id,element.name,'attune','attune');
    item.title = element.description;
    item.addEventListener('click',() => {view.element = id;notify('');render();});
    $('elements').append(item);
  }
  for (const [id,plan] of Object.entries(COSMIC_BLUEPRINTS)) {
    const item = makeChoice(id,'','blueprint','blueprint');
    item.append(insert('strong',plan.name),insert('span',plan.description),insert('small',format(plan.cost)));
    item.addEventListener('click',() => {view.blueprint = id;notify('');render();});
    $('blueprints').append(item);
  }
  for (const tab of document.querySelectorAll('[data-tab]')) tab.addEventListener('click',() => switchTab(tab.dataset.tab));
}

function render() {
  const isVoyage = view.tab === 'voyage';
  $('voyage').hidden = !isVoyage; $('creation').hidden = isVoyage;
  for (const tab of document.querySelectorAll('[data-tab]')) tab.setAttribute('aria-pressed',String(tab.dataset.tab===view.tab));
  $('dust').textContent = state.resources.dust;
  $('cores').textContent = state.resources.cores;
  const run = state.run, active = run?.status === 'active';
  const region = COSMIC_REGIONS[view.sector];
  const locked = region.requires && !state.clears[region.requires];
  const pickedRun = run?.regionId === view.sector ? run : null;
  const blocked = !database || busy;
  const image = $('region-image'), src = 'assets/runtime/pic/'+art[view.sector];
  if (image.getAttribute('src')!==src) image.src=src;
  $('region-title').textContent = region.name; $('region-terrain').textContent = region.terrain;
  $('region-stage').textContent = '星域 '+String(regionIds.indexOf(view.sector)+1).padStart(2,'0')+' ／ '+String(regionIds.length).padStart(2,'0');
  for (const item of $('sector-list').children) {
    const id = item.dataset.sector, before = COSMIC_REGIONS[id].requires;
    item.disabled = Boolean(active && run.regionId !== id);
    item.querySelector('small').textContent = state.clears[id] ? '通關 '+state.clears[id]+' 次' : before && !state.clears[before] ? '未解鎖' : '可挑戰';
  }
  highlight($('sector-list'),'sector',view.sector);
  const content = $('challenge');
  content.replaceChildren();
  $('elements').hidden = !active;
  $('cosmic-leave').hidden = !isVoyage || !active;
  $('cosmic-leave').disabled = blocked;
  $('cosmic-action').hidden = !isVoyage;
  $('cosmic-action').disabled = blocked || Boolean(locked);
  if (active && pickedRun) {
    const node = state.node;
    content.append(insert('h2','第 '+(run.step+1)+' 節 · '+node.name),
      insert('p','穩定 '+run.stability+' / '+run.maxStability+'　共鳴 '+run.resonance+' / '+region.target,'challenge-meter'),
      insert('p',node.hint),insert('p','主相 '+COSMIC_ELEMENTS[node.favored[0]].name+'（+2 共鳴）　副相 '+COSMIC_ELEMENTS[node.favored[1]].name+'（+1）'));
    if (run.shield || run.seed) content.append(insert('p',run.shield ? '岩盾已就緒，可抵擋一次屬性不合。' : '星種已萌芽，本節點增加 1 共鳴。'));
    if (view.element) content.append(insert('p',COSMIC_ELEMENTS[view.element].description));
    else content.append(insert('p','選擇本節點要施放的自然屬性。'));
    highlight($('elements'),'attune',view.element);
    $('cosmic-action').textContent = view.element ? '施放'+COSMIC_ELEMENTS[view.element].name : '請先選擇屬性';
    $('cosmic-action').disabled = blocked || !view.element;
  } else {
    if (pickedRun) {
      const won = pickedRun.status === 'won';
      content.append(insert('h2',won ? '星域通關' : '小隊撤回'),insert('p',pickedRun.last));
      if (won) content.append(insert('p','歸隊收益　'+format(pickedRun.receipt),'challenge-meter'));
    } else {
      content.append(insert('h2',region.boss),insert('p',region.goal),insert('p','通關條件　完成 '+region.nodes.length+' 個節點，保有穩定並達 '+region.target+' 共鳴。'),
        insert('p','基礎收益　'+format(region.reward),'challenge-meter'));
    }
    $('cosmic-action').textContent = locked ? '先通過'+COSMIC_REGIONS[region.requires].name : pickedRun ? '再次挑戰' : '前往挑戰';
  }
  const plan = COSMIC_BLUEPRINTS[view.blueprint];
  const missing = ['dust','cores'].some(key => state.resources[key] < plan.cost[key]);
  const same = state.world === view.blueprint;
  highlight($('blueprints'),'blueprint',view.blueprint);
  const current = state.world ? '目前世界採用'+COSMIC_BLUEPRINTS[state.world].name+'。' : '目前尚未創建世界。';
  const reason = active ? '完成挑戰或撤離後可進行創世。' : same ? '這項構築已生效。' : missing ? '資源不足，通過星域可取得星塵與界核。' : '確認後扣除所列資源，新的構築將於下次挑戰生效。';
  $('creation-result').textContent = current+reason;
  $('create-world').hidden = isVoyage;
  $('create-world').disabled = blocked || active || same || missing;
  $('create-world').textContent = state.world ? '檢視更換構築' : '檢視創世決定';
}

function accept(snapshot) {
  if (snapshot.revision < state.revision) return;
  if (snapshot.revision !== state.revision) {
    view.element = null;
    if ($('confirm-world').open) $('confirm-world').close();
  }
  state = snapshot;
  if (state.run?.status === 'active') view.sector = state.run.regionId;
  render();
}
async function refresh() {
  if (!database) return;
  try { const {snapshot} = await operation(); accept(snapshot); }
  catch {notify('預覽進度暫時無法讀取，請重新載入。');}
}
async function command(type,payload,revision=state.revision) {
  if (busy || !database) return;
  busy = true;render();
  try {
    const {snapshot,result} = await operation(type,{...payload,revision});
    accept(snapshot); notify(result.message);
    if (result.ok) sync?.postMessage(snapshot.revision);
  } catch {notify('這次操作未能保存，請確認瀏覽器允許儲存後重試。');}
  finally {busy=false;render();}
}

$('cosmic-action').addEventListener('click',() => {
  if (state.run?.status==='active') {
    if (view.element) void command('cosmicChoose',{runId:state.run.id,element:view.element});
  } else void command('cosmicStart',{regionId:view.sector});
});
$('cosmic-leave').addEventListener('click',() => {if (state.run) void command('cosmicLeave',{runId:state.run.id});});
$('create-world').addEventListener('click',() => {
  const plan = COSMIC_BLUEPRINTS[view.blueprint];
  approval = {blueprintId:view.blueprint,revision:state.revision};
  $('confirm-summary').textContent = (state.world ? '以'+plan.name+'取代'+COSMIC_BLUEPRINTS[state.world].name : '建成'+plan.name)+'，將扣除 '+format(plan.cost)+'。'+plan.description;
  $('confirm-world').showModal();
});
$('cancel-create').addEventListener('click',() => $('confirm-world').close());
$('confirm-create').addEventListener('click',() => {
  if (!approval) return;
  const {blueprintId,revision} = approval; approval=null;
  $('confirm-world').close(); void command('cosmicBuild',{blueprintId},revision);
});
$('confirm-world').addEventListener('close',() => {approval = null;});
sync?.addEventListener('message',refresh);
window.addEventListener('focus',refresh);
document.addEventListener('visibilitychange',() => {if (!document.hidden) void refresh();});

mount(); render();
try {
  database = await openStore();
  database.onversionchange = () => {database.close();database=null;render();notify('預覽儲存格式已更新，請重新載入。');};
  await refresh();
  if (!$('notice').textContent) notify('預覽進度保存在這個瀏覽器。');
} catch {notify('無法開啟預覽存檔。請在允許網站儲存的瀏覽器重新載入。');}
