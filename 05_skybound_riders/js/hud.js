import {Radar} from './atlas/radar.js?v=r55-flight';
import {artPreview} from './emblem-mode.js?v=r56-art';
import {abilities,alternates} from './abilities.js?v=r55-flight';
import {icon} from './icons.js?v=r56-art';
import {translate} from './i18n.js?v=r55-flight';
import {duration} from './views.js?v=r56-art';
import {items,nextView} from './config.js?v=r55-flight';
import {clamp} from './math.js?v=r54-world';
import {bearing} from './goals.js?v=r55-flight';

// A 94-degree sweep leaves the forward sightline clear. One moving stroke,
// one pointer and fixed sub-divisions. All units remain selectable live text.
function gauge(){
  const point=(deg,r)=>{
    const a=deg*Math.PI/180;
    return (188+r*Math.cos(a)).toFixed(2)+' '+(169+r*Math.sin(a)).toFixed(2);
  };
  const arc=r=>'M'+point(180,r)+' A'+r+' '+r+' 0 0 1 '+point(274,r);
  let ticks='';
  for(let i=0;i<=40;i++){
    const deg=180+i*94/40;
    ticks+='M'+point(deg,i%5?159:155)+'L'+point(deg,i%5?163:166);
  }
  return `<div class="dial" aria-label="km/h">
    <svg viewBox="0 0 232 178" fill="none" stroke="currentColor" aria-hidden="true">
      <defs><linearGradient id="amber"><stop stop-color="#ff8343"/><stop offset=".72" stop-color="#ffb562"/><stop offset="1" stop-color="#fff2bf"/></linearGradient></defs>
      <path d="${arc(170)}" stroke-width="1.3" stroke-opacity=".58"/>
      <path d="${arc(147)}" stroke="#090e18" stroke-opacity=".36" stroke-width="7.5"/>
      <path d="${arc(147)}" stroke-width="2.6" opacity=".66"/>
      <path d="${ticks}" stroke-width="1.9" opacity=".86"/>
      <path data-ref="arc" d="${arc(147)}" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="100" stroke="url(#amber)" stroke-width="6.8"/>
      <path data-ref="needle" d="M30 169 55 163 55 175 Z" fill="#ffb263" stroke="#fff6e8" stroke-width="1.4"/>
    </svg>
    <div class="read-speed"><b data-ref="speed">0</b><small>km/h</small></div>
    <span data-ref="mach"></span>
  </div>`;
}
function body(t,touch,mode){
  const ability=(key,ref,shortcut)=>`<button type="button" data-do="${key}" data-ref="${key}" class="skill-key ${key}">
    <svg class="recharge" viewBox="0 0 52 52" fill="none" aria-hidden="true"><circle cx="26" cy="26" r="24" stroke="currentColor" stroke-width="2" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" data-ref="${ref}cool"></circle></svg>
    <span data-ref="${ref}glyph"></span><b data-ref="${ref}wait"></b>${touch?'':'<kbd>'+shortcut+'</kbd>'}
  </button>`;
  const stat=(id,unit)=>`<div class="stat">${icon(id)}<span>${t(id)}</span><b data-ref="${id}">0</b><small>${unit}</small></div>`;
  const key=(a,b)=>'<span><kbd>'+a+'</kbd>'+t(b)+'</span>';
  const control=(k,art)=>`<button aria-label="${t(k)}" class="touch-key ${k}" data-key="${k}">${icon(art)}<span>${t(k)}</span></button>`;
  return `<div class="winds" data-view></div>
    <div class="pulse" data-ref="pulse"></div>
    <div class="instruments">
      <div class="trip">${stat('distance','km')}${stat('altitude','m')}</div>
      <div class="goal" ${mode==='free'?'hidden':''}>${icon(mode)}<span data-ref="task"></span><b data-ref="timer"></b></div>
      <div class="sky-mission" data-ref="skyMission" hidden>
        <b data-ref="skyTask"></b><em data-ref="skyLeft"></em>
        <small data-ref="skyPrize"></small><i data-ref="skyBar"></i>
      </div>
      <div class="power-ups" data-ref="buffs"></div>
    </div>
    <button class="tool hold" aria-label="${t('pause')}" data-do="pause">${icon('pause')}</button>
    <button type="button" class="tool camera-key" data-do="view" data-ref="camera"></button>
    ${ability('skill','','F')}${ability('alt','alt','G')}
    <button type="button" class="radar" data-do="chart" title="${t('chart')} (M)" aria-label="${t('chart')}">
      <canvas width="176" height="176" data-ref="radar" aria-hidden="true"></canvas><span aria-hidden="true">N</span><i>${icon('map')}</i>
    </button>
    <div class="aim" aria-hidden="true">${icon('sight')}</div>
    <div class="signals">
      <div class="warning" data-ref="warning" hidden>${icon('caution')}<b>${t('warn')}</b><span data-ref="threat"></span><strong data-ref="near"></strong></div>
      <div class="event" data-ref="event" hidden></div>
      <span class="view-toast" data-ref="viewName" hidden></span>
    </div>
    <div data-ref="nav" class="vector" hidden><div data-ref="angle">${icon('up')}</div><span data-ref="navText"></span><b data-ref="navMeter"></b></div>
    <div class="fuel">
      <div class="fuel-state">${icon('boost')}<span data-ref="level">${t('energyBar')}</span><b data-ref="percent"></b></div>
      <div class="blocks"><div data-ref="blocks"></div></div>
      ${touch?'':`<div class="key-help">
       ${key('W','accelerate')}${key('S','brake')}${key('A D','steer')}${key('E','up')}${key('Shift','down')}${key('Space','boost')}
      </div>`}
    </div>
    ${gauge()}
    ${touch?`<div aria-label="${t('steer')}" data-stick><i></i></div>
      <div class="touch-buttons">
       ${control('accelerate','turbo')}${control('brake','slow')}
       ${control('up','up')}${control('down','down')}${control('boost','boost')}
      </div>`:''}
  `;
}
function put(el,str){if(el.textContent!==str)el.textContent=str;}
function hide(el,value){if(el.hidden!==value)el.hidden=value;}
const meters=v=>v>=1200?(v/1000).toFixed(1)+' km':Math.round(v)+' m';

export class Hud{
  constructor(root,settings,mode){
    this.root=root;
    this.settings=settings;
    this.t=k=>translate(settings.lang,k);
    this.touch=matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>1;
    root.className=this.touch?'touch':'';
    root.innerHTML=body(this.t,this.touch,mode);
    this.ui=Object.fromEntries([...root.querySelectorAll('[data-ref]')].map(el=>[el.dataset.ref,el]));
    this.flash=0;this.until=0;this.lastBuffs='';
    this.speed=-1;
    this.radar=new Radar(this.ui.radar);
    this.setView(settings.view||'third');
  }
  setView(view,announce=false){
    const {camera,viewName}=this.ui;
    const next=nextView(view);
    this.root.dataset.camera=view;
    camera.setAttribute('aria-label',this.t('viewKey')+' · '+this.t(next));
    camera.title=this.t('viewKey')+' · '+this.t(next)+' (V)';
    camera.dataset.next=next;
    camera.innerHTML=icon(next==='first'?'sight':next)+(this.touch?'':'<kbd>V</kbd>');
    viewName.textContent=this.t(view);
    viewName.hidden=!announce;
    this.viewUntil=announce?performance.now()+1360:0;
    if(announce)document.getElementById('announce').textContent=viewName.textContent;
  }
  cue(event,key,f){
    if(!['seal','skill','alt','absorb','skyWin','collect','arrival','gate','hit','blocked','edge','sonic'].includes(event))return;
    const {ui,t}=this;
    this.until=f.time+(event==='edge'?3:event==='gate'?.7:1.32);
    const color=event==='hit'?'#ff6961':event==='skyWin'?'#99ffdf':items[key]?.color||'#ffdf80';
    const msg=event==='seal'?t('sealWon')+' · '+t(key):event==='skill'?t(key+'Skill'):
      event==='alt'?t(key+'Alt'):event==='absorb'?t(f.id==='psy'?'phasePass':'absorb'):
      event==='skyWin'?t('skyWin')+' · '+t(key):
      event==='arrival'?t(key)+' · '+t(event):event==='collect'?t(key):event==='gate'?t('gate')+' ✓':t(event);
    ui.event.textContent=msg;
    ui.event.style.color=color;
    if(event==='collect'||event==='skill'||event==='alt'){
      this.flash=f.time+.42;
      ui.pulse.style.setProperty('--flash',color);
    }
    document.getElementById('announce').textContent=msg;
  }
  updateAbility(f,button,timer,ring,active,cooldown,total,slot){
    const locked=f.takeoff<1||active>0||cooldown>0;
    if(button.disabled!==locked)button.disabled=locked;
    button.classList.toggle('live',active>0);
    put(timer,cooldown>0?Math.ceil(cooldown)+'s':'');
    const step=Math.round(200*clamp(cooldown/total))*.5;
    if(this[slot]!==step){
      ring.setAttribute('stroke-dashoffset',step);
      this[slot]=step;
    }
  }
  render(session){
    const {f,goals,encounters}=session;
    const {ui,t}=this;
    this.radar.draw(session);
    if(this.viewUntil&&performance.now()>=this.viewUntil){ui.viewName.hidden=true;this.viewUntil=0;}
    if(this.skillId!==f.id){
      this.skillId=f.id;
      const label=t(f.id+'Skill');
      ui.glyph.innerHTML=icon(f.id+'Skill');
      ui.skill.setAttribute('aria-label',label);
      ui.skill.title=label+' · '+t(f.id+'Tip')+(this.touch?'':' (F)');
      const tint='#'+f.stats.color.toString(16).padStart(6,'0');
      ui.skill.style.setProperty('--tint',tint);
      const second=t(f.id+'Alt');
      ui.altglyph.innerHTML=icon(f.id+'Alt');
      ui.alt.setAttribute('aria-label',second);
      ui.alt.title=second+' · '+t(f.id+'AltTip')+(this.touch?'':' (G)');
      ui.alt.style.setProperty('--tint',tint);
    }
    this.updateAbility(f,ui.skill,ui.wait,ui.cool,f.skillTime,f.skillCooldown,abilities[f.id].cooldown,'recharging');
    this.updateAbility(f,ui.alt,ui.altwait,ui.altcool,f.altTime,f.altCooldown,alternates[f.id].cooldown,'refreshing');
    const speed=Math.round(f.speed*3.6);
    if(this.speed!==speed){
      put(ui.speed,String(speed));
      const frac=clamp(f.speed/(f.stats.max*1.09));
      ui.arc.setAttribute('stroke-dashoffset',100-frac*100);
      ui.needle.setAttribute('transform','rotate('+(frac*94)+' 188 169)');
      put(ui.mach,'MACH '+(f.speed/343).toFixed(2));
      this.speed=speed;
    }
    put(ui.distance,(f.distance/1000).toFixed(2));
    put(ui.altitude,String(Math.round(f.alt)));
    const energy=Math.ceil(f.energy);
    if(this.energy!==energy||this.unlimited!==f.unlimited){
      this.unlimited=f.unlimited;
      this.root.classList.toggle('infinite',!!f.unlimited);
      put(ui.percent,f.unlimited?'∞':energy+'%');
      ui.blocks.style.transform='scaleX('+(energy*.01)+')';
      this.energy=energy;
    }
    put(ui.level,t(f.unlimited?'unlimited':f.burn?'boost':energy<100?'charge':'energyBar'));
    this.root.classList.toggle('burning',!!f.burn);
    this.root.classList.toggle('empty',!!f.dry);
    // Keep the SVG nodes intact when only a countdown changes.
    let buffs='';
    for(const k in f.effects)buffs+=k+' ';
    if(buffs!==this.lastBuffs){
      ui.buffs.innerHTML=Object.keys(f.effects).map(k=>
        `<div style="--c:${items[k].color}">${icon(k)}<span>${t(k)}</span><b></b></div>`).join('');
      this.lastBuffs=buffs;
      this.timers=ui.buffs.querySelectorAll('b');
    }
    let timer=0;
    for(const k in f.effects)put(this.timers[timer++],Math.ceil(f.effects[k])+'s');
    hide(ui.event,f.time>=this.until);
    const danger=encounters.warning;
    const goal=session.events?.active;
    const available=!!goal&&!danger&&!f.edgeWarning&&!f.hit;
    hide(ui.skyMission,!available);
    if(available){
      if(artPreview&&this.skyKind!==goal.kind){
        this.skyKind=goal.kind;
        ui.skyTask.classList.toggle('comet-cue',goal.kind==='comet');
      }
      put(ui.skyTask,t(goal.label));put(ui.skyPrize,t(goal.reward));
      put(ui.skyLeft,(Math.ceil(goal.left*10)*.1).toFixed(1)+'s');
      const progress=Math.round(200*(goal.targets.length?goal.left/goal.duration:goal.progress));
      if(this.progress!==progress){
        this.progress=progress;
        ui.skyBar.style.transform='scaleX('+(progress/200)+')';
      }
    }
    hide(ui.warning,!danger);
    if(danger){
      put(ui.threat,t(danger.kind)+' · '+t(danger.direction));
      put(ui.near,meters(danger.distance));
    }
    if(goals.feat){
      const m=goals.feat;
      hide(ui.task.parentElement,!!m.won||!m.time);
      if(m.time&&!m.won){
        put(ui.task,t('seal'));
        // Don't announce 4.0 / 4 s on a 3.994 s low pass that can still fail.
        const tenths=Math.floor(m.time*10+1e-8);
        put(ui.timer,(tenths/10).toFixed(1)+' / '+m.duration+'s');
      }
    }
    if(goals.mode!=='free'){
      const task=goals.mode==='mission'?t('pickup')+' '+Math.min(5,f.collected)+'/5 · '+(goals.sonic?'✓ ':'')+t('sonic'):
        goals.mode==='race'?t('gate')+' '+goals.index+'/8':t('lives')+' '+Math.max(0,3-f.hits)+'/3';
      put(ui.task,task);
      put(ui.timer,duration(goals.mode==='mission'?Math.ceil(Math.max(0,90-goals.time)):goals.time));
    }
    const target=goals.target;
    hide(ui.nav,!target);
    if(target){
      const {yaw,elevation,direction,distance}=bearing(f,target);
      ui.angle.style.transform='rotate('+yaw+'rad)';
      const dir=Math.abs(yaw)<.55&&Math.abs(elevation)>.062?elevation>0?'upDir':'downDir':direction;
      put(ui.navText,t(target.key)+(target.key==='gate'?' '+(goals.index+1):'')+' · '+t(dir));
      put(ui.navMeter,meters(distance));
    }
    const glow=clamp((this.flash-f.time)*2.45);
    const opacity=(this.settings.reduced?.095:.48)*Math.max(glow,f.hit,f.boom);
    if(!glow&&opacity>0)ui.pulse.style.setProperty('--flash',f.hit?'#ff4e2e':'#9cdfff');
    if(this.opacity!==opacity){
      ui.pulse.style.opacity=opacity;
      this.opacity=opacity;
    }
  }
}
