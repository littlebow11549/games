'use strict';
(()=>{
 const root=document.querySelector('.featured-carousel');if(!root)return;
 const slides=[...root.querySelectorAll(':scope > section')], dots=[...root.querySelectorAll('[data-slide]')];
 const controls=root.querySelector('.carousel-controls');
 const pager=controls.querySelector('.carousel-pager'), live=controls.querySelector('[role=status]');
 const labels={
  'zh-Hant':['選擇遊戲','上一款遊戲','下一款遊戲',['記憶水晶','勇氣超人','無盡之戰','星之旅途']],
  en:['Choose game','Previous game','Next game',['Memory Crash','Brave Guy','Endless War','Star Journey']],
  ja:['ゲームを選択','前のゲーム','次のゲーム',['メモリークラッシュ','ブレイブガイ','終わりなき戦い','星の旅路']],
 };
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const stepTime=6000, fmt=n=>String(n).padStart(2,'0');
 let index=0,elapsed=0,last=performance.now(),touch=null,manual=false;
 const playing=()=>!manual&&!reduce.matches;
 function translateControls(){
  const [select,prev,next,titles]=labels[document.documentElement.lang]??labels['zh-Hant'];
  pager.setAttribute('aria-label',select);
  root.querySelector('[data-carousel=prev]').setAttribute('aria-label',prev);
  root.querySelector('[data-carousel=next]').setAttribute('aria-label',next);
  dots.forEach((button,i)=>{button.setAttribute('aria-label',titles[i]);});
 }
 function show(n,announce=false){
  if(announce)manual=true;
  index=(n+slides.length)%slides.length;elapsed=0;
  slides.forEach((el,i)=>el.hidden=i!==index);
  dots.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  if(announce)live.textContent=dots[index].getAttribute('aria-label')+' · '+fmt(index+1)+' / '+fmt(slides.length);
 }
 function tick(now){
  const dt=Math.max(0,Math.min(now-last,100));last=now;
  const focused=root.querySelector(':focus-visible');
  if(!document.hidden&&playing()&&!touch&&!focused&&!slides[index].matches(':hover')){
   elapsed+=dt;if(elapsed>=stepTime)show(index+1);
  }
  if(!manual)requestAnimationFrame(tick);
 }
 root.querySelector('[data-carousel=prev]').onclick=()=>show(index-1,true);
 root.querySelector('[data-carousel=next]').onclick=()=>show(index+1,true);
 dots.forEach((el,i)=>el.onclick=()=>show(i,true));
 root.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();
   if(slides[index].contains(document.activeElement))dots[index].focus();
   show(index+(e.key==='ArrowRight'?1:-1),true);
  }
 });
 root.addEventListener('touchstart',e=>{
  touch=e.touches.length===1&&slides[index].contains(e.target)?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
 },{passive:true});
 root.addEventListener('touchend',e=>{
  if(touch&&e.changedTouches.length){
   const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))show(index+(dx<0?1:-1),true);
  }
  touch=null;
 },{passive:true});
 root.addEventListener('touchcancel',()=>{touch=null},{passive:true});
 new MutationObserver(translateControls).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const requested=new URLSearchParams(location.search).get('game');
 show(Math.max(0,slides.findIndex(slide=>slide.dataset.game===requested)));
 translateControls();requestAnimationFrame(tick);
})();
