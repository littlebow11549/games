import {discovery,launchNames,detailFor,mapFile} from './atlas/catalog.js?v=r54-world';
import {clips} from './riders/motions.js?v=r54-world';
import {VERSION,VIEWS,RIDERS,MAPS,MODES,BIOMES,craft,items} from './config.js?v=r55-flight';
import {sealsKey,region} from './feats.js?v=r54-world';
import {abilities,alternates} from './abilities.js?v=r55-flight';
import {icon} from './icons.js?v=r56-art';
import {artPreview} from './emblem-mode.js?v=r56-art';
import {translate,langs} from './i18n.js?v=r55-flight';

const logo=lang=>'../assets/runtime/pic/stage/skybound-riders_flight_logo_'+(lang==='zh-Hant'?'zh':lang)+'.webp';
const portrait=id=>'assets/runtime/pic/menu/skybound_riders_charactor0'+(RIDERS.indexOf(id)+1)+'_'+id+'_portrait'+(id==='psy'?'_v3':'')+'.webp';
const sceneArt=id=>'assets/runtime/pic/menu/skybound_riders_map0'+(MAPS.indexOf(id)+1)+'_'+id+'.webp';
export const pad=n=>String(n).padStart(2,'0');
export function duration(time){
  const seconds=Math.floor(time);
  return pad(Math.floor(seconds/60))+':'+pad(seconds%60);
}
const nice=n=>Math.round(n).toLocaleString('en-US');
const button=(action,label,symbol,primary=false,attr='')=>`
<button type="button" class="button ${primary?'gold':''}" data-do="${action}" ${attr}>
  <i></i>${symbol?icon(symbol):''}<b>${label}</b>${primary?icon('next','edge'):''}
</button>`;
const tool=(action,iconName,label,cls='')=>`<button type="button" class="tool ${cls}" data-do="${action}" title="${label}" aria-label="${label}">${icon(iconName)}</button>`;
const ctrl=(text,id,content)=>`<label><span>${text}</span><div class="field"><select id="${id==='view'?'camera-mode':id}" data-pref="${id}">${content}</select>${icon('down')}</div></label>`;
const option=(v,txt,active)=>`<option value="${v}" ${v===active?'selected':''}>${txt}</option>`;
const range=(name,v)=>`<div class="meter"><span>${name}</span><div><i style="width:${Math.round(v*100)}%"></i></div></div>`;
const dicts=['繁體中文','English','日本語'];
const signs={free:'01',race:'02',mission:'03',survive:'04',rank:'05'};
const modeArt={free:'taipei',race:'hollywood',mission:'tokyo',survive:'shanghai'};
const brand=lang=>`<div class="logo" data-locale="${lang}"><img src="${logo(lang)}" alt="${translate(lang,'title')}"></div>`;
function flightReport(m,t){
  const ms=n=>Number.isFinite(n)?n.toFixed(1)+' ms':'>1000 ms';
  const stat=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`;
  return `<section class="meter-details">
    <div class="readout"><strong>${m.frames?m.fps.toFixed(1):'—'} <small>FPS</small></strong>
     <span>${t('fps')} ${m.target}<br>${t('graphics')} ${t(m.quality)} · ${m.width}×${m.height}</span></div>
    ${m.frames?`<dl>
      ${stat(t('perfFlight'),duration(m.seconds))}${stat('P95',ms(m.p95))}
      ${stat(t('perfLate'),m.late.toFixed(1)+'%')}${stat('P99',ms(m.p99))}
      ${stat(t('perfLong'),m.freezes)}${stat('MAX',ms(m.max))}
      ${m.seconds>=30?stat(t('perfFirst'),m.start.toFixed(1)+' FPS')+stat(t('perfRecent'),m.recent.toFixed(1)+' FPS'):''}
    </dl>`:''}
    <p>${t(m.frames?'perfNote':'perfWait')}</p>
  </section>`;
}
export function screen(state) {
  const {page,settings,pick,session,result,board,tab,dev,storage}=state;
  const {lang}=settings;
  const t=k=>translate(lang,k);
  const tools=tool('sound',settings.audio?'audio':'mute',t('audio'))+
    tool('controls','help',t('controls'))+
    (document.fullscreenEnabled?tool('full',document.fullscreenElement?'shrink':'expand',t('fullscreen')):'');
  const row=(title,seq='')=>`
    <header class="titlebar">
     ${tool('back','back',t('back'),'return')}
     <div class="heading">${['01','02','03'].includes(seq)?`<span class="kicker progress" aria-hidden="true">${seq} <i></i><i></i><i></i></span>`:''}
       <h1>${t(title)}</h1></div>
     <div class="rule"></div>
     <div class="tools">${tools}</div>
    </header>`;
  const dialog=(key,content,close=true)=>`
    <section class="veil" data-dialog="${key}">
     <article class="panel" role="dialog" aria-modal="true" aria-label="${t(key)}">
       <header><i></i><h2>${t(key)}</h2>
        ${key==='paused'&&state.perf?`<button type="button" data-do="performance" aria-label="${t('performance')}" title="${t('performance')}">
         ${state.perf.frames?state.perf.fps.toFixed(1):'—'} FPS ${icon('next')}</button>`:''}
        ${close?tool('back','close',t('back')):''}</header>
       ${content}
     </article>
    </section>`;
  switch(page){
    case 'intro':return `<section class="intro" data-do="skip">${brand(lang)}<div class="loader"></div></section>`;
    case 'main':return `
      <section class="intro-page">
       <div class="home-top">
         <a class="hub-link" href="../?game=skybound-riders&amp;lang=${lang}${artPreview?'&amp;art=celestial':''}">${icon('back')}${t('center')}</a>
         <div class="tools">${tools}</div>
       </div>
       <section class="title-stack">
         ${brand(lang)}
         ${lang!=='en'?'<div class="tagline"><i></i>SKYBOUND RIDERS<i></i></div>':''}
         <div class="actions">
           ${button('modes',t('play'),'play',true)}
           <div class="home-utilities">
             ${button('settings',t('options'),'options')}
             ${button('ranking',t('rank'),'rank')}
           </div>
         </div>
       </section>
       <div class="version">${state.unlimited?'∞ '+t('unlimited')+'　':''}v${VERSION}${artPreview?' · R56':''}${dev?' &nbsp; · &nbsp; '+t('training'):''}</div>
      </section>`;
    case 'modes':return `
      <section class="page modes">${row('modeTitle','01')}
        <div class="mode-grid">${[...MODES,'rank'].map((m,i)=>`
          <button type="button" class="mode-cell ${m===pick.mode?'picked':''}" data-do="mode" data-id="${m}" style="--i:${i}">
            ${m!=='rank'?`<img class="route-photo" src="${sceneArt(modeArt[m])}" decoding="async" alt=""><span class="mode-number">${signs[m]}</span>`:''}
            <div class="crest">${icon(m)}</div>
            <b>${t(m)}</b><small>${t(m+'Desc')}</small>
            ${icon('next','jump')}
          </button>`).join('')}
        </div>
      </section>`;
    case 'riders':
    case 'maps':{
      const person=page==='riders',choice=person?pick.id:pick.map;
      const choices=person?RIDERS:MAPS;
      const spec=craft[pick.id];
      const free=!person&&pick.mode==='free',area=region(pick);
      return `<section class="page ${page}">
        ${row(person?'riderTitle':'mapTitle',person?'02':'03')}
        <aside class="feature" data-focus="${choice}">
          <img alt="" src="${person?portrait(choice):sceneArt(choice)}">
          <div class="focus-label" aria-live="polite"><span class="focus-num" aria-hidden="true">${pad(choices.indexOf(choice)+1)}</span>
            <div><b>${t(choice)}</b><small>${t(choice+(person?'Style':'Desc'))}</small></div>
            ${person?`<button type="button" class="studio-open" data-do="studio" aria-label="${t('studio')}">${icon('orbit')} 3D</button>`:`<button type="button" class="open-chart" data-do="chart" aria-label="${t('chart')}" title="${t('chart')} (M)">
              <img src="${mapFile(detailFor(pick),true)}" alt="" decoding="async"><span>${icon('map')}${t('mapShort')}</span>
            </button>`}
          </div>
        </aside>
        <section class="choices" role="group" aria-label="${t(person?'riderTitle':'mapTitle')}">
          ${choices.map((id,i)=>`
          <button type="button" class="card ${choice===id?'selected':''}" aria-label="${t(id)}" aria-pressed="${choice===id}" data-do="select" data-id="${id}" style="--i:${i}">
            <img alt="" src="${person?portrait(id):sceneArt(id)}" decoding="async">
            <div class="fade"></div>
            <span class="ordinal">${pad(i+1)}</span>
            <div class="name"><b>${t(id)}</b></div>
            ${choice===id?'<em>'+icon('check')+'</em>':''}
          </button>`).join('')}
        </section>
        ${person?`<div class="skill-brief duo">
          ${['Skill','Alt'].map((suffix,i)=>{
            const key=choice+suffix;
            const skill=(i?alternates:abilities)[choice];
            return `<button type="button" data-do="skillInfo" data-id="${suffix}" aria-pressed="${!i}">
             ${icon(key)}<b>${t(key)}</b><small>${skill.duration}s · ${t('cooldown')} ${skill.cooldown}s</small>
            </button>`;
          }).join('')}
          <span data-tip="Skill">${t(choice+'Tip')}</span>
          <span data-tip="Alt" hidden>${t(choice+'AltTip')}</span>
        </div>`:''}
        ${!person?`<div class="skill-brief zone-brief">
          <b>${icon(pick.mode)}${free&&state.plan?t('planned'):free?t('optional'):t(area+'Run')}</b>
          <span>${free&&state.plan?t(state.plan):free?t(area+'Feat'):t(pick.mode+'Desc')}</span>
          ${free&&storage.read(sealsKey,{})[area]?`<small>✓ ${t('sealWon')}</small>`:''}
        </div>`:''}
        <footer class="picker-foot">
          ${person?`<div class="stats">${range(t('velocity'),spec.max/465)}${range(t('handling'),spec.yaw/1.89)}${range(t('stamina'),12/spec.cost)}</div>`:
            `<div class="departure-prefs">
              ${pick.map!=='wild'&&pick.mode==='free'?ctrl(t('choosePoint'),'departure',launchNames[pick.map].map((k,i)=>option(i,t(k),pick.departure)).join('')):
                pick.map==='wild'?ctrl(t('choosePoint'),'zone',BIOMES.map(k=>option(k,t(k),pick.zone)).join('')):''}
              ${ctrl(t('view'),'view',VIEWS.map(k=>option(k,t(k),settings.view)).join(''))}
            </div>`}
          ${button(person?'maps':'launch',t(person?'next':'start'),person?'map':'free',true)}
        </footer>
      </section>`;
    }
    case 'studio':return `<section class="page studio" aria-label="${t('studio')}">
      <header>${tool('back','back',t('back'),'return')}<div class="heading"><h1>${t(pick.id)}</h1></div>
        <div class="rule"></div>${tool('inspect','lens',t('detailView'),'inspect')}</header>
      <div class="orbit-space" tabindex="0" role="group" aria-label="${t('rotateHint')}">
        <p role="status" class="studio-wait">${t('studioWait')}…</p>
      </div>
      <footer><span>${icon('orbit')}${t('rotateHint')}</span>
        <div class="poses">
          <button type="button" data-do="pose" data-id="idle" aria-pressed="true">${t('idleView')}</button>
          <label class="motions"><select id="motion" aria-label="${t('flyingView')}">
            <option disabled selected value="">${t('flyingView')}</option>
            ${clips.slice(1).map(k=>option(k,t('clip'+k))).join('')}
          </select>${icon('down')}</label>
          <button type="button" data-do="pose" data-id="special" aria-pressed="false">${t('specialView')}</button>
        </div>
      </footer>
    </section>`;
    case 'loading':return `<section class="load-screen">
      ${tool('back','back',t('sceneBack'),'load-back')}
      <div class="load-text"><span class="kicker">SKYBOUND RIDERS &nbsp; / &nbsp; ${t(pick.mode)}</span>
      <h2>${t(pick.map==='wild'?pick.zone:pick.map)}</h2><p>${t('loadingHelp')}</p>
      <progress max="6" value="0" aria-label="${t('loading')}"></progress><small>${t('loading')}…</small></div>
      <img alt="" src="${sceneArt(pick.map)}">
    </section>`;
    case 'error':return dialog('title',`<p>${t('failed')}</p><div class="actions">${button('launch',t('retry'),'retry',true)}${button('main',t('home'),'home')}</div>`,false);
    case 'settings':{
      const qtys=['low','medium','high'];
      const switchButton=(id,key,val)=>`<button class="switch ${val?'on':''}" data-do="${id}" type="button" role="switch" aria-checked="${val}" aria-label="${t(key)}"><i></i>${t(val?'on':'off')}</button>`;
      const toggle=(id,key,val)=>`<label>${t(key)}${switchButton(id,key,val)}</label>`;
      const locked=session?'disabled':'';
      return dialog('options',`<div class="settings">
        ${ctrl(t('language'),'lang',langs.map((k,i)=>option(k,dicts[i],lang)).join(''))}
        ${!locked?ctrl(t('graphics'),'quality',qtys.map(k=>option(k,t(k),settings.quality)).join('')):''}
        ${ctrl(t('view'),'view',VIEWS.map(k=>option(k,t(k),settings.view)).join(''))}
        ${ctrl(t('fps'),'fps',[30,60].map(k=>option(k,k+' FPS',settings.fps)).join(''))}
        ${toggle('motion','motion',settings.reduced)}
        ${state.canVibrate?`<div class="impact-pref">
          <span>${t('vibration')}</span>
          <button type="button" data-do="test-impact" ${settings.vibration?'':'disabled'}>${t('testImpact')}</button>
          ${switchButton('vibration','vibration',settings.vibration)}
          <span class="impact-note" role="status" hidden>${t('noImpact')}</span>
        </div>`:''}
        ${toggle('sound','audio',settings.audio)}
        ${toggle('voice','pilotVoice',settings.voice)}
        <label>${t('volume')}<input aria-label="${t('volume')}" type="range" min="0" max="100" data-pref="volume" value="${Math.round(settings.volume*100)}"></label>
      </div>${button('back',t('apply'),'check',true)}`);
    }
    case 'help':return dialog('controls',`
      <div class="guide"><p class="keymap">${t('keys')}</p><p>${icon("course")}${t('drag')} · ${t('pad')}</p>
      <p>${icon(artPreview?pick.id+'Skill':'psySkill')}${t('skillHelp')}</p><p>${icon('course')}${t('skyHelp')}</p><p>${icon('rank')}${t('sealHelp')}</p><p>${icon('camera')}${t('viewHelp')}</p><p>${icon('pin')}${t('tips')}</p><p>${icon('boost')}${t('loadingHelp')}</p>
      <div class="perks">${Object.keys(items).map(k=>`<span style="--c:${items[k].color}">${icon(k)}${t(k)} &nbsp;${items[k].duration}s</span>`).join('')}</div>
      </div>${button('back',t('apply'),'check',true)}`);
    case 'performance':return dialog('performance',flightReport(state.perf,t));
    case 'pause':return dialog('paused',`
      ${state.frameStats?`<output class="flight-timing">${state.frameStats}</output>`:''}
      <div class="brief flight-location"><span>${state.unlimited?'∞ ':''}${t(pick.map==='wild'?pick.zone:pick.map)} · ${(session.f.distance/1000).toFixed(2)} km</span>
        <button type="button" data-do="chart">${icon('map')}${t('mapShort')}</button></div>
      ${session.goals.feat?`<div class="brief"><span>${t(session.goals.feat.key+'Feat')}</span><b>${session.goals.feat.won?'✓':Math.floor(session.goals.feat.time)+' / '+session.goals.feat.duration+'s'}</b></div>`:''}
      ${pick.mode==='free'?ctrl(t('waypoint'),'waypoint',option('',t('none'),state.waypoint)+discovery[pick.map].map(p=>option(p.key,t(p.key),state.waypoint)).join('')):''}
      <div class="actions">
        ${button('resume',t('continue'),'play',true)}
        <div class="pair">${button('settings',t('options'),'options')}${button('controls',t('controls'),'help')}</div>
        ${button('finish',t('finish'),'race')}
      </div>`);
    case 'result':return `<section class="page results">
      <header><div class="heading"><span class="kicker">${result.assisted?'∞ '+t('assisted'):'SKYBOUND RIDERS'} &nbsp; / &nbsp; ${t(pick.mode)}</span><h1>${t('summary')}</h1></div>
      <div class="rule"></div><span class="outcome">${result.seal?'✓ '+t('sealWon'):t(result.end)}</span></header>
      <div class="summary">
        <button type="button" class="stamp" data-do="riders"><img alt="" src="${portrait(pick.id)}">
          <strong>${t(pick.id)}<small>${t('riderTitle')} ›</small></strong></button>
        <div class="readout">
         <h3>${icon('pin')}${t(pick.map)}<span>${duration(result.time)}</span></h3>
         <div class="result-row">${t('distance')}<b>${(result.distance/1000).toFixed(2)} <small>km</small></b></div>
         <div class="result-row">${t('peak')}<b>${nice(result.peak*3.6)} <small>km/h</small></b></div>
         <div class="result-row">${t('pickup')}<b>${result.collected}</b></div>
         <div class="result-row score">${t('score')}<b>${nice(result.score)}</b></div>
        </div>
        <div class="badge"><span>${t('rating')}</span><b>${result.grade}</b>${state.best?'<strong>'+t('record')+'</strong>':''}</div>
      </div>
      <div class="choices-row">${button('main',t('home'),'home')}${button('changeScene',t('sceneBack'),'map')}${button('launch',t('restart'),'retry',true)}</div>
    </section>`;
    case 'board':{
      const rows=board.filter(r=>r.mode===tab);
      return `<section class="page board">${row('rank','05')}
       <div class="tabs">${MODES.map(k=>`<button type="button" class="${tab===k?'active':''}" data-do="tab" data-id="${k}">${t(k)}</button>`).join('')}</div>
       <h3>${t(storage.ok?'local':'unsaved')}</h3>
       <div class="ranks">${rows.length?`<table><thead><tr>${['ranked','rider','location','time','score'].map(k=>'<th>'+t(k)+'</th>').join('')}</tr></thead>
       <tbody>${rows.map((r,i)=>`<tr><td>${pad(i+1)}</td><td>${t(r.id)}</td><td>${t(r.map)}</td><td>${duration(r.time)}</td><td>${nice(r.score)}</td></tr>`).join('')}</tbody></table>`:
       '<p class="no-scores">'+icon('rank')+t('empty')+'</p>'}</div>
      </section>`;
    }
    default:return '';
  }
}
