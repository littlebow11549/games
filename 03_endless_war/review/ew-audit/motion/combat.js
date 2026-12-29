const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),rig=query.get('mode')==='rig';
const videos=[...document.querySelectorAll('video')],canvas=document.querySelector('canvas');
const file=rig?'drills.json':'play/run.json';
const report=await fetch(file).then(r=>r.json());
const labels=['衛焰','沈霆','白芷','月璃','海瀾','石破'];
const rows=rig?report:Object.fromEntries(report.current.map((a,i)=>[a.id,{name:labels[i],current:a,candidate:report.candidate[i]}]));
$('data').href=file;
$(rig?'rig':'live').setAttribute('aria-current','page');
$('notes').textContent=rig?'使用遊戲內的動畫程式與骨架，依同一組事件取樣 192 幀，橫向拖曳可旋轉。此模式只播放姿勢，未重播戰鬥 AI、傷害、特效或裝備材質動畫。':'在 1-1 月台出口用同組輸入跑動、普攻、閃避、施放技能，逐幀計算骨架。影片為遊戲 3D 畫布，每秒取 12 幀。數據取自每秒 60 步模擬，兩者時長因尾幀取整有些微差異。閃避後角色在牆邊短暫被遮住，完整骨架可看單招與原片。';
videos.forEach(v=>{v.hidden=rig;v.muted=true});canvas.hidden=!rig;
const deg=n=>n.toFixed(1)+'°';
let playing=true,loading=true,current=0,duration=rig?3.2:2.6667,swap=false,previous=0,token=0,angle=.38,views=[],dirty=true,active;
const T=rig?await import('three'):null,drills=rig?await import('./drills.js'):null;
const renderer=rig?new T.WebGLRenderer({canvas,antialias:true,alpha:true}):null;
if(rig){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.setScissorTest(true);
  new ResizeObserver(()=>dirty=true).observe(canvas);
  let x;
  canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle-=(e.clientX-x)*.015;x=e.clientX;dirty=true}};
}
function makeView(ar){
  const scene=new T.Scene(),camera=new T.OrthographicCamera();
  scene.add(ar.mesh);
  if(!ar.mesh.isScene){
    const fill=new T.HemisphereLight(0xfff6ee,0xcecdff,2.1),key=new T.DirectionalLight(0xfff3ce,2.3);
    key.position.set(3,5,4);scene.add(fill,key);
  }
  ar.seek(0);ar.mesh.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(ar.mesh,true),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),span=Math.max(...size.toArray(),.1);
  const grid=new T.GridHelper(span*4,26,0x536a7d,0x344756);
  grid.position.y=box.min.y-.001;grid.material.transparent=true;grid.material.opacity=.55;scene.add(grid);
  return {scene,ar,camera,center,size,span};
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w*.5/h;
  if(!w||!h)return;
  if(dirty)renderer.setSize(w,h,false);
  for(let i=0;i<views.length;i++){
    const {scene,ar,camera,center,size,span}=views[i];
    const index=swap?1-i:i;
    $('label').textContent=ar.seek(Math.min(191,Math.floor(current*60)));
    const half=Math.max(size.y*1.42,Math.max(size.x,size.z)*1.26/aspect)*.5;
    camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;camera.near=.001;camera.far=span*18;camera.updateProjectionMatrix();
    camera.position.set(Math.sin(angle),.15,Math.cos(angle)).multiplyScalar(span*5).add(center);camera.lookAt(center);
    renderer.setViewport(index*w/2,0,w/2,h);renderer.setScissor(index*w/2,0,w/2,h);renderer.render(scene,camera);
  }
  dirty=false;
}
function play(on){
  playing=on;$('toggle').textContent=on?'暫停':'播放';
  if(!rig)for(const v of videos){v.playbackRate=+$('rate').value;if(on)v.play().catch(()=>{});else v.pause()}
}
function set(t){current=t;if(!rig)videos.forEach(v=>v.currentTime=t);dirty=true}
function frame(now){
  const dt=Math.max(0,Math.min(.16,(now-previous)/1000));previous=now;
  if(!loading){
    if(rig){
      if(playing)current=(current+dt*Number($('rate').value))%duration;
      if(playing||dirty)draw();
    }else{
      current=videos[0].currentTime;
      if(Math.abs(current-videos[1].currentTime)>.09&&!videos[1].seeking)videos[1].currentTime=current;
      const step=active.current.trace.filter(e=>e[0]<=60*current).at(-1);
      $('label').textContent=step?.[1]||'';
    }
    $('at').textContent=current.toFixed(2)+' s';$('scrub').value=1000*current/duration;
  }
  requestAnimationFrame(frame);
}
async function switchTo(id){
  const req=++token;
  active=rows[id];loading=true;
  const {current:a,candidate:b,name}=active;
  for(const button of $('items').children)button.setAttribute('aria-pressed',button.dataset.id===id);
  $('title').textContent=name;
  $('desc').textContent='數值依序是現行與候選的最大單步轉角。迅速發力也可能出現大角度。';
  $('pending').textContent='載入 '+name+'…';$('label').textContent='';
  $('numbers').innerHTML=[['現行單步',deg(a.peak)],['候選單步',deg(b.peak)],rig?['取樣秒數','3.2 s']:['穿地深度（公分）',(100*a.depth).toFixed(1)+' → '+(100*b.depth).toFixed(1)]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
  try{
    if(rig){
      const scenes=[];
      for(const candidate of [false,true]){
        const ar=await drills.record(id,candidate);
        if(req!==token)return;
        scenes.push(makeView(ar));
      }
      for(const view of views)view.scene.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();for(const m of [o.material].flat())if(m){for(const t of Object.values(m))if(t?.isTexture)t.dispose();m.dispose();}});
      views=scenes;angle=id==='shipo'?-1.95:id==='ape'?Math.PI+.11:.38;
    }else{
      const files=await Promise.all(['current','candidate'].map(async suffix=>{
        const res=await fetch('play/'+id+'-'+suffix+'.mp4');
        if(!res.ok)throw Error('影片未就緒');
        return res.blob();
      }));
      if(req!==token)return;
      await Promise.all(videos.map((v,i)=>new Promise((resolve,reject)=>{
        if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src);
        v.onloadeddata=resolve;v.onerror=()=>reject(Error('影片載入失敗'));
        v.src=URL.createObjectURL(files[i]);v.load();
      })));
      if(req!==token)return;
      duration=videos[0].duration;
    }
    set(0);loading=false;$('pending').textContent='';play(true);
  }catch(e){if(req===token)$('pending').textContent=e.message;console.error(e)}
}
for(const [id,r] of Object.entries(rows)){
  const b=document.createElement('button');b.dataset.id=id;
  b.innerHTML='<span>'+r.name+'</span><small>'+deg(r.current.peak)+' → '+deg(r.candidate.peak)+'</small>';
  b.onclick=()=>switchTo(id);$('items').append(b);
}
$('switch').onclick=()=>{
  swap=!swap;dirty=true;
  document.querySelector('.stamp').textContent=swap?'候選':'現行';document.querySelector('.stamp.r').textContent=swap?'現行':'候選';
  videos[0].style.order=swap?'1':'0';
};
$('rate').onchange=()=>play(playing);$('toggle').onclick=()=>play(!playing);$('replay').onclick=()=>{set(0);play(true)};
$('scrub').oninput=e=>{play(false);set(duration*e.target.value/1000)};
requestAnimationFrame(frame);
await switchTo(Object.hasOwn(rows,query.get('id'))?query.get('id'):Object.keys(rows)[0]);
