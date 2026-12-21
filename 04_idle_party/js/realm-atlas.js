const worlds = [
  {id:'populove',kicker:'populove',name:'啪普樂宇宙',place:'目前所在'},
  {id:'stelove',kicker:'stelove',name:'時代熱',place:'光之次元',title:'時代熱・光之次元',
    note:'星路尚未開放',story:'曙星天門的第一道晨光，落在了一座倒懸的島上。島上的人用稜鏡接住它，把光折成一座橋。只要轉動其中一面鏡子，橋的另一端就會通往不同的季節。',
    gate:'薩樂克說「別急著過橋。光走得比你快，先讓它去探路。」'},
  {id:'Aphason',kicker:'最終之地',name:'Aphason',place:'神所在的領域',title:'Aphason・最終之地',
    note:'神所在的領域，尚未開放',story:'神殿前有一池靜水。低頭看去，水裡映著的竟是霧嶺古道。當年出發時落在泥裡的第一枚腳印，至今還留在這裡。',
    gate:'薩樂克說「你走過的路，祂都看見了。尤其是那幾次迷路。」'}
];

function el(tag,text='') {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
}

export function mountRealmAtlas(onRoad) {
  const root=el('section');
  root.className='realm-atlas';
  root.hidden=true;
  root.setAttribute('aria-label','世界地圖');
  const header=el('header'),title=el('h3','世界地圖');
  const back=el('button','返回遠征地圖');
  back.type='button';
  back.dataset.realmBack='';
  back.onclick=onRoad;
  header.append(title,back);

  const map=el('div');
  map.className='realm-chart';
  const img=el('img');
  img.width=1024;
  img.height=1536;
  img.alt='金色星路從海陸星球，經過光之浮島，通往雲上的神殿。';
  map.append(img);
  const info=el('footer'),copy=el('div'),name=el('h4'),detail=el('p'),inspect=el('button');
  copy.setAttribute('aria-live','polite');
  copy.append(name,detail);
  inspect.type='button';
  inspect.dataset.realmInspect='';
  const progress=el('progress');
  progress.setAttribute('aria-label','目前主線難度通關進度');
  info.append(copy,inspect,progress);

  const lore=el('section'),loreTitle=el('h4'),story=el('p'),gate=el('p');
  lore.className='realm-lore';
  lore.hidden=true;
  const closeLore=el('button','返回世界地圖');
  closeLore.type='button';
  closeLore.dataset.realmLoreBack='';
  loreTitle.tabIndex=-1;
  lore.append(loreTitle,story,gate,closeLore);
  root.append(header,map,info,lore);

  let selected=worlds[0], snapshot=null;
  const markers=worlds.map(world=>{
    const button=el('button');
    button.type='button';
    button.dataset.realm=world.id;
    const plate=el('span');
    plate.className='realm-plate';
    const note=el('em',world.place);
    if (world.story) {
      const lock=el('i');
      lock.className='realm-lock';
      lock.setAttribute('aria-hidden','true');
      note.prepend(lock);
    }
    plate.append(el('small',world.kicker),el('strong',world.name),note);
    button.append(plate);
    button.onclick=()=>{selected=world;render();};
    map.append(button);
    return button;
  });
  function render() {
    if (!snapshot || root.hidden) return;
    for (const marker of markers) marker.setAttribute('aria-pressed',String(marker.dataset.realm===selected.id));
    const {campaign,region,node}=snapshot;
    const mode=campaign.modes.find(item=>item.id===campaign.active);
    const away=Boolean(selected.story);
    name.textContent=away?selected.title:campaign.worldCompleted?'已經環繞世界一週':region.name;
    detail.textContent=away?selected.note:campaign.worldCompleted?'四種難度全通・2,000 關':
      mode.label+' · '+(node?node.code+' 關 · ':'')+mode.cleared+' / '+mode.total;
    progress.hidden=away;
    progress.max=mode.total;
    progress.value=mode.cleared;
    inspect.textContent=away?'查看傳聞':'遠征地圖';
  }
  function showChart() {
    map.hidden=false;
    info.hidden=false;
    lore.hidden=true;
  }
  inspect.onclick=()=>{
    if (!selected.story) {onRoad();return;}
    loreTitle.textContent=selected.title;
    story.textContent=selected.story;
    gate.textContent=selected.gate;
    lore.hidden=false;
    info.hidden=true;
    map.hidden=true;
    loreTitle.focus({preventScroll:true});
  };
  closeLore.onclick=()=>{showChart();inspect.focus({preventScroll:true});};
  root.addEventListener('keydown',event=>{
    if (event.key!=='Escape') return;
    event.preventDefault();
    if (lore.hidden) onRoad();
    else closeLore.click();
  });
  return {root,open(){
    selected=worlds[0];
    if(!img.hasAttribute('src'))img.src='assets/runtime/pic/world-map/three-realms.webp';
    root.hidden=false;
    showChart();
    render();
    back.focus({preventScroll:true});
  },update(campaign,region,node){
    snapshot={campaign,region,node};
    render();
  }};
}
