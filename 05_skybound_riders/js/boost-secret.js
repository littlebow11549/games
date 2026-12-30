// The long press belongs to the player, not to a status icon. Read only
// a single stationary pointer. Steering, controls and two-finger play win.
export function bindBoostSecret({canHold,active,t,pause,resume,change}){
  let pointer=null,timer=0,returnToFlight=false;
  const card=document.createElement('dialog');
  card.className='boost-pass';
  card.setAttribute('aria-labelledby','boost-name');
  card.setAttribute('aria-describedby','boost-hint boost-save');
  card.innerHTML=`<div class="boost-cut"></div>
    <div class="boost-stamp" aria-hidden="true">
      <svg viewBox="0 0 100 60" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 21H3m20 18H10m81-18h-9M31 49h13m-1-38h24" stroke-width="2" opacity=".65"/>
        <path d="M49 30C57 20 63 14 73 14c17 0 17 32-2 32C52 46 48 14 29 14c-19 0-21 32-2 32 6 0 10-4 14-7" stroke-width="6"/>
        <path d="m48 18-9 12h8l-6 15 19-19H49l8-13Z" fill="white" stroke="#124c6f" stroke-width="1.5"/>
      </svg>
    </div>
    <div class="boost-word" aria-hidden="true">SKYBOUND <span> / </span> BOOST</div>
    <h2 id="boost-name"></h2><p id="boost-hint"></p><p id="boost-save"></p>
    <div class="boost-choices">
      <button type="button" id="boost-no" autofocus></button><button type="button" id="boost-yes"></button>
    </div>`;
  const cue=document.createElement('div');
  cue.className='boost-hold';cue.hidden=true;cue.setAttribute('aria-hidden','true');
  cue.innerHTML='<b>∞</b><span></span>';
  const notice=document.createElement('div');
  notice.className='boost-note';
  notice.setAttribute('role','status');
  document.body.append(card,cue,notice);
  let dismiss=0,choice=null;
  function endHold(){
    if(!pointer)return;
    clearTimeout(timer);pointer=null;cue.hidden=true;
  }
  function cancel(){
    choice=null;
    endHold();
  }
  function toggle(on){
    change(on);
    notice.textContent=t(on?'unlimitedOn':'unlimitedOff');
    clearTimeout(dismiss);dismiss=setTimeout(()=>notice.textContent='',1960);
  }
  function finish(accept){
    if(!card.open)return;
    card.close();
    if(accept)toggle(true);
    if(returnToFlight&&!document.hidden)resume();
    returnToFlight=false;
  }
  function reveal(){
    if(!pointer)return;
    const {target}=pointer;
    cancel();
    if(!target.isConnected||!canHold(target)||document.hidden||card.open)return;
    if(active()){toggle(false);return;}
    returnToFlight=pause();
    for(const [id,key] of [['name','unlimitedTitle'],['hint','unlimitedHow'],['save','unlimitedRule'],['no','unlimitedNo'],['yes','unlimitedYes']]){
      card.querySelector('#boost-'+id).textContent=t(key);
    }
    card.showModal();
    card.querySelector('#boost-no').focus({preventScroll:true});
  }
  const excluded='button,a,input,select,textarea,label,dialog,[role=button],[data-stick],[data-do],[data-action],[data-key],[data-spot],[contenteditable]';
  const listen=(event,fn)=>window.addEventListener(event,fn,true);
  listen('pointerdown',e=>{
    if(card.open){
      const button=e.target.closest?.('.boost-choices button');
      choice=button&&e.isPrimary&&e.button===0?{button,id:e.pointerId,released:false}:null;
      return;
    }
    if(pointer){cancel();return;}
    if(!e.isPrimary||e.button!==0||e.target.closest(excluded)||!canHold(e.target))return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,target:e.target};
    cue.hidden=false;
    timer=setTimeout(reveal,5000);
  });
  listen('pointermove',e=>{
    if(pointer&&pointer.id===e.pointerId&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>16)cancel();
  });
  listen('contextmenu',e=>{if(pointer)e.preventDefault()});
  listen('pointerup',e=>{
    endHold();
    if(choice)choice.released=e.pointerId===choice.id&&e.target.closest?.('.boost-choices button')===choice.button;
  });
  listen('lostpointercapture',endHold);
  for(const type of ['pointercancel','orientationchange','pagehide','keydown'])listen(type,cancel);
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',cancel);
  window.screen.orientation?.addEventListener?.('change',cancel);
  // A touch held on the logo can be released over a newly opened button.
  // Mobile browsers can then synthesize a click on that button. Accept a
  // fresh press on the choice itself, or a keyboard / assistive activation.
  for(const button of card.querySelectorAll('.boost-choices button')){
    button.addEventListener('click',e=>{
      const confirmed=choice?.released&&choice.button===button;
      choice=null;
      if((e.detail||e.pointerType)&&!confirmed)return;
      finish(button.id==='boost-yes');
    });
  }
  card.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  card.addEventListener('keydown',e=>e.stopPropagation());
  return {cancel,get opened(){return card.open}};
}
