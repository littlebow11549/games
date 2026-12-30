import {neutral} from './flight.js?v=r54-infinity';
import {clamp} from './math.js?v=r54-world';

export const controls = new Set(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyE',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ']);
export class Controller{
  constructor(root,active,pause){
    this.root=root;
    this.active=active;
    this.keys=new Set();
    this.buttons=new Map();
    this.clear();
    const signal=(this.abort=new AbortController()).signal;
    const on=(target,key,handler)=>target.addEventListener(key,handler,{signal,passive:false});
    on(window,'keydown',e=>{
      if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return;}
      if(controls.has(e.code)){
        e.preventDefault();
        this.keys.add(e.code);
      }
    });
    on(window,'keyup',e=>this.keys.delete(e.code));
    on(window,'blur',()=>{this.clear();if(active())pause();});
    on(document,'visibilitychange',()=>{if(document.hidden){this.clear();if(active())pause();}});
    on(root,'pointerdown',e=>{
      if(!active())return;
      const el=e.target.closest('[data-key], [data-stick], .winds[data-view]');
      if(!el||!root.contains(el))return;
      const id=e.pointerId;
      const key=el.dataset.key;
      if(key){
        el.classList.add('held');
        this.buttons.set(id,el);
      } else if(el.hasAttribute('data-stick') && !this.stick){
        const r=el.getBoundingClientRect();
        this.stick={id,el,cx:r.x+r.width/2,cy:r.y+r.height/2,r:r.width*.36};
        this.aim(this.stick,e);
      } else if(el.hasAttribute('data-view')&&!this.drag){
        const area=root.getBoundingClientRect();
        this.drag={id,el,cx:e.clientX,cy:e.clientY,r:Math.min(area.width,area.height)*.14};
        el.classList.add('grabbing');
      } else return;
      // A native iOS gesture may already have cancelled this contact.
      try{el.setPointerCapture(id);}catch{if(e.isTrusted){release(e);return;}}
      e.preventDefault();
    });
    on(root,'pointermove',e=>{
      if(!active())return;
      const aim=this.stick?.id===e.pointerId?this.stick:this.drag?.id===e.pointerId?this.drag:null;
      if(aim){this.aim(aim,e);e.preventDefault();}
    });
    const release=e=>{
      const b=this.buttons.get(e.pointerId);
      if(b){this.buttons.delete(e.pointerId);if(![...this.buttons.values()].includes(b))b.classList.remove('held');}
      if(this.stick?.id===e.pointerId){
        this.stick.el.firstElementChild.style.transform='';
        this.stick=null;
      }
      if(this.drag?.id===e.pointerId){this.drag.el.classList.remove('grabbing');this.drag=null;}
    };
    for(const key of ['pointerup','pointercancel','lostpointercapture']) on(root,key,release);
    on(root,'contextmenu',e=>{if(active())e.preventDefault();});
  }
  aim(s,e){
    const x=(e.clientX-s.cx)/s.r,y=(e.clientY-s.cy)/s.r;
    const length=Math.max(1,Math.hypot(x,y));
    const deadzone=v=>Math.sign(v)*clamp((Math.abs(v)-.08)/.92);
    s.x=deadzone(x/length);s.y=-deadzone(y/length);
    if(s===this.stick)s.el.firstElementChild.style.transform='translate('+s.x*s.r+'px,'+(-s.y*s.r)+'px)';
  }
  read(){
    const value=neutral();
    const has=key=>this.keys.has(key);
    const aim=this.stick||this.drag;
    let left=has('KeyA')||has('ArrowLeft'),right=has('KeyD')||has('ArrowRight');
    let up=has('KeyE')||has('ArrowUp'),down=has('ShiftLeft')||has('ShiftRight')||has('ArrowDown');
    value.burst=has('Space');
    value.brake=has('KeyS');
    value.throttle=has('KeyW')?1:0;
    for(const b of this.buttons.values()){
      switch(b.dataset.key){
        case 'up':up=true;break;
        case 'down':down=true;break;
        case 'accelerate':value.throttle=1;break;
        case 'brake':value.brake=true;break;
        case 'boost':value.burst=true;break;
      }
    }
    value.turn=clamp(Number(right)-Number(left)+(aim?.x||0),-1,1);
    value.pitch=clamp(Number(up)-Number(down)+(aim?.y||0),-1,1);
    value.look=has('KeyQ')?Math.PI:0;
    return value;
  }
  clear(){
    this.keys.clear();
    this.buttons.forEach(el=>el.classList.remove('held'));
    this.buttons.clear();
    if(this.stick)this.stick.el.firstElementChild.style.transform='';
    if(this.drag)this.drag.el.classList.remove('grabbing');
    this.stick=this.drag=null;
  }
  dispose(){this.abort.abort();this.clear();}
}
