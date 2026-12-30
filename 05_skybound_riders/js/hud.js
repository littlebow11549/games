import {icon} from './icons.js?v=r51';
import {translate} from './i18n.js?v=r51';
import {duration} from './views.js?v=r51';
import {items,nextView} from './config.js?v=r51';
import {clamp,randomSeed,TAU} from './math.js';
import {bearing} from './goals.js?v=r51';

function gauge(){
  const pt=(deg,r)=>{
    const a=deg*Math.PI/180;
    return (116+r*Math.cos(a)).toFixed(2)+' '+(112+r*Math.sin(a)).toFixed(2);
  };
  const arc=r=>'M'+pt(148,r)+' A'+r+' '+r+' 0 1 1 '+pt(392,r);
  let ticks='';
  for(let i=0;i<=60;i++){
    const a=148+i*244/60;
    ticks+='M'+pt(a,i%5?82:77)+'L'+pt(a,87);
  }
  return `<div class="dial" aria-label="km/h">
    <svg viewBox="0 0 232 178" fill="none" stroke="#ffd67c" aria-hidden="true">
      <defs>
       <linearGradient id="amber"><stop stop-color="#ffdd68"/><stop offset=".51" stop-color="#ffb13d"/><stop offset="1" stop-color="#ff642a"/></linearGradient>
      </defs>
      <path d="${arc(102)}" stroke-width="1" stroke-opacity=".62"/>
      <path d="${arc(95)}" stroke="#140f1d" stroke-opacity=".65" stroke-width="10"/>
      <path d="${arc(95)}" stroke="url(#amber)" stroke-width="7" opacity=".37"/>
      <path d="${ticks}" stroke-width="2.1" opacity=".95"/>
      <path data-ref="arc" d="${arc(95)}" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="100" stroke="url(#amber)" stroke-width="8"/>
      <path data-ref="needle" d="M116 38 L110 7 L122 7 Z" fill="#ffeb8e" stroke="white"/>
      <path d="M14 163h19m166 0h19" stroke-width="2"/>
    </svg>
    <div class="read-speed"><b data-ref="speed">0</b><small>km/h</small></div>
    <span data-ref="mach"></span>
  </div>`;
}
function body(t,touch,mode){
  const stat=(id,unit)=>`<div class="stat">${icon(id)}<span>${t(id)}</span><b data-ref="${id}">0</b><small>${unit}</small></div>`;
  const key=(a,b)=>'<span><kbd>'+a+'</kbd>'+t(b)+'</span>';
  const control=(k,art)=>`<button aria-label="${t(k)}" class="touch-key ${k}" data-key="${k}">${icon(art)}<span>${t(k)}</span></button>`;
  return `<div class="winds" data-view></div>
    <canvas class="pressure" data-ref="pressure" aria-hidden="true"></canvas>
    <div class="pulse" data-ref="pulse"></div>
    <div class="instruments">
      <div class="trip">${stat('distance','km')}${stat('altitude','m')}</div>
      <div class="goal" ${mode==='free'?'hidden':''}>${icon(mode)}<span data-ref="task"></span><b data-ref="timer"></b></div>
      <div class="power-ups" data-ref="buffs"></div>
    </div>
    <button class="tool hold" aria-label="${t('pause')}" data-do="pause">${icon('pause')}</button>
    <button type="button" class="tool camera-key" data-do="view" data-ref="camera"></button>
    <button type="button" data-do="skill" data-ref="skill" class="skill-key">
      <span data-ref="glyph"></span><b data-ref="wait"></b>${touch?'':'<kbd>F</kbd>'}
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
    this.drag=this.ui.pressure.getContext('2d');
    this.flash=0;this.until=0;this.lastBuffs='';
    this.speed=-1;
    const rand=randomSeed(152);
    this.lines=Array.from({length:62},()=>{
      const a=rand()*TAU;
      return [Math.cos(a),Math.sin(a),rand(),rand()*.5+.55,rand()];
    });
    this.setView(settings.view||'third');
    this.resize();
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
  resize(){
    const canvas=this.ui.pressure,w=Math.min(innerWidth,1280),h=Math.round(w*innerHeight/innerWidth);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
  }
  cue(event,key,f){
    if(!['seal','skill','collect','arrival','gate','hit','blocked','edge','sonic'].includes(event))return;
    const {ui,t}=this;
    this.until=f.time+(event==='edge'?3:event==='gate'?.7:1.32);
    const color=event==='hit'?'#ff6961':items[key]?.color||'#ffdf80';
    const msg=event==='seal'?t('sealWon')+' · '+t(key):event==='skill'?t(key+'Skill'):event==='arrival'?t(key)+' · '+t(event):event==='collect'?t(key):event==='gate'?t('gate')+' ✓':t(event);
    ui.event.textContent=msg;
    ui.event.style.color=color;
    if(event==='collect'||event==='skill'){
      this.flash=f.time+.42;
      ui.pulse.style.setProperty('--flash',color);
    }
    document.getElementById('announce').textContent=msg;
  }
  render(session){
    const {f,goals,encounters}=session;
    const {ui,t}=this;
    if(this.viewUntil&&performance.now()>=this.viewUntil){ui.viewName.hidden=true;this.viewUntil=0;}
    if(this.skillId!==f.id){
      this.skillId=f.id;
      const label=t(f.id+'Skill');
      ui.glyph.innerHTML=icon(f.id+'Skill');
      ui.skill.setAttribute('aria-label',label);
      ui.skill.title=label+' · '+t(f.id+'Tip')+(this.touch?'':' (F)');
      ui.skill.style.setProperty('--tint','#'+f.stats.color.toString(16).padStart(6,'0'));
    }
    const locked=f.takeoff<1||f.skillCooldown>0;
    if(ui.skill.disabled!==locked)ui.skill.disabled=locked;
    ui.skill.classList.toggle('live',f.skillTime>0);
    put(ui.wait,f.skillCooldown>0?Math.ceil(f.skillCooldown)+'s':'');
    const speed=Math.round(f.speed*3.6);
    if(this.speed!==speed){
      put(ui.speed,String(speed));
      const frac=clamp(f.speed/(f.stats.max*1.09));
      ui.arc.setAttribute('stroke-dashoffset',100-frac*100);
      ui.needle.setAttribute('transform','rotate('+(frac*244-122)+' 116 112)');
      put(ui.mach,'MACH '+(f.speed/343).toFixed(2));
      this.speed=speed;
    }
    put(ui.distance,(f.distance/1000).toFixed(2));
    put(ui.altitude,String(Math.round(f.alt)));
    const energy=Math.ceil(f.energy);
    put(ui.percent,energy+'%');
    ui.blocks.style.transform='scaleX('+(energy*.01)+')';
    put(ui.level,t(f.burn?'boost':energy<100?'charge':'energyBar'));
    this.root.classList.toggle('burning',!!f.burn);
    this.root.classList.toggle('empty',!!f.dry);
    const buffs=Object.entries(f.effects).map(([k,left])=>
      `<div style="--c:${items[k].color}">${icon(k)}<span>${t(k)}</span><b>${Math.ceil(left)}s</b></div>`).join('');
    if(buffs!==this.lastBuffs){ui.buffs.innerHTML=buffs;this.lastBuffs=buffs;}
    ui.event.hidden=f.time>=this.until;
    const danger=encounters.warning;
    ui.warning.hidden=!danger;
    if(danger){
      put(ui.threat,t(danger.kind)+' · '+t(danger.direction));
      put(ui.near,meters(danger.distance));
    }
    if(goals.feat){
      const m=goals.feat;
      ui.task.parentElement.hidden=m.won||!m.time;
      if(m.time&&!m.won){
        put(ui.task,t('seal'));
        put(ui.timer,m.time.toFixed(1)+' / '+m.duration+'s');
      }
    }
    if(goals.mode!=='free'){
      const task=goals.mode==='mission'?t('pickup')+' '+Math.min(5,f.collected)+'/5 · '+(goals.sonic?'✓ ':'')+t('sonic'):
        goals.mode==='race'?t('gate')+' '+goals.index+'/8':t('lives')+' '+Math.max(0,3-f.hits)+'/3';
      put(ui.task,task);
      put(ui.timer,duration(goals.mode==='mission'?Math.ceil(Math.max(0,90-goals.time)):goals.time));
    }
    const target=goals.target;
    ui.nav.hidden=!target;
    if(target){
      const {yaw,elevation,direction,distance}=bearing(f,target);
      ui.angle.style.transform='rotate('+yaw+'rad)';
      const dir=Math.abs(yaw)<.55&&Math.abs(elevation)>.062?elevation>0?'upDir':'downDir':direction;
      put(ui.navText,t(target.key)+(target.key==='gate'?' '+(goals.index+1):'')+' · '+t(dir));
      put(ui.navMeter,meters(distance));
    }
    this.rush(f,session.chase.wind);
  }
  rush(f,wind=0){
    const {ui,drag:c}=this;
    const reduced=this.settings.reduced;
    const glow=clamp((this.flash-f.time)*2.45);
    if(!glow)ui.pulse.style.setProperty('--flash',f.hit?'#ff4e2e':'#9cdfff');
    ui.pulse.style.opacity=(reduced?.095:.48)*Math.max(glow,f.hit,f.boom);
    const force=reduced?0:clamp(f.boost*.77+(f.speed-93)*.0022+.56*wind);
    if(!force&&!this.active)return;
    this.active=!!force;
    const {width:w,height:h}=c.canvas;
    c.clearRect(0,0,w,h);
    if(!force)return;
    c.save();c.translate(w*(.5+f.turn*.045),h*(.49-f.pitch*.06));
    for(const [x,y,o,s,l] of this.lines){
      const r=.32+.43*((o+f.time*s*2.6)%1);
      const end=r+(.04+l*.21)*force;
      const dx=x*w,dy=y*h;
      c.beginPath();c.moveTo(dx*r,dy*r);c.lineTo(dx*end,dy*end);
      c.strokeStyle='rgba(205,233,255,'+(.47*force*(1-s*.3)*(r-.21))+')';
      c.lineWidth=(.76+l*.86)*h/620;c.stroke();
    }
    c.restore();
  }
}
