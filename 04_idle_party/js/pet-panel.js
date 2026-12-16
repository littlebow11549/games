(() => {
 const dlg=document.getElementById('pet-dialog'), opener=document.querySelector('[data-pet-open]');
 if(!dlg||!opener)return;
 const tabs=[...dlg.querySelectorAll('[role=tab]')], button=document.getElementById('pet-alert-toggle'),
       alert=document.getElementById('pet-combat-alert');
 let index=0, warning=false, enabled=true;
 const key='idle_party.pet.windup.v1';
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 function update(){
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent='自動示警：'+(enabled?'開':'關');
  const hidden=!enabled||!warning;
  if(alert.hidden!==hidden)alert.hidden=hidden;
 }
 function select(i,focus=true){
  index=i;
  tabs.forEach((tab,j)=>{
   tab.tabIndex=j===i?0:-1;
   tab.setAttribute('aria-selected',String(j===i));
   document.getElementById(tab.getAttribute('aria-controls')).hidden=j!==i;
  });
  if(focus)tabs[i].focus({preventScroll:true});
 }
 opener.addEventListener('click',()=>{if(!dlg.open){dlg.showModal();select(index,false);dlg.querySelector('#pet-title').focus({preventScroll:true})}});
 dlg.querySelector('[data-pet-close]').addEventListener('click',()=>dlg.close());
 dlg.addEventListener('close',()=>{if(opener.getClientRects().length)opener.focus({preventScroll:true})});
 for(const [i,tab] of tabs.entries()){
  tab.addEventListener('click',()=>select(i));
  tab.addEventListener('keydown',e=>{
   const target=e.key==='Home'?0:e.key==='End'?tabs.length-1:
     e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:-1;
   if(target>=0){e.preventDefault();select(target)}
  });
 }
 button.addEventListener('click',()=>{
  enabled=!enabled;
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  update();
 });
 document.addEventListener('sj:pet-windup',e=>{warning=e.detail===true;update()});
 update();
})();
