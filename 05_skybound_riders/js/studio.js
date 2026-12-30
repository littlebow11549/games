// Inspect the same skinned rider, joints and material used by the flight scene.
// Render only while this screen owns the main canvas. No extra WebGL context.
import * as T from '../vendor/three/three.module.js';
import {frame as clipFrame,durationOf} from './riders/motions.js?v=r54-world';
import { createRider } from './riders/index.js?v=r54-infinity';
import { translate } from './i18n.js?v=r54-infinity';

function backdrop(){
  const panel=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{aspect:{value:1}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform float aspect;
      void main(){
        vec2 p=st-vec2(.5,.5);
        p.x*=clamp(aspect,.58,1.75);
        vec3 base=vec3(.017,.043,.085)+vec3(.040,.087,.137)*st.y;
        float haze=exp(-4.4*dot(p,p)-5.*abs(p.y+.06));
        float rim=exp(-16.*dot(p-vec2(.21,.02),p-vec2(.21,.02)));
        base+=vec3(.17,.27,.32)*haze+vec3(.092,.09,.087)*rim;
        float line=abs(p.y+.07+.022*p.x);
        base+=vec3(.035,.088,.108)*exp(-370.*line);
        base+=vec3(.22,.094,.042)*pow(max(0.,1.-distance(vec2(-.31,.11),p)),4.);
        float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor=vec4(base+(dust-.5)/130.,1.);
      }`
  }));
  panel.frustumCulled=false;panel.renderOrder=-100;
  return panel;
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function openStudio(renderer,room,id,settings,fitted=false){
  const active=new AbortController(), {signal}=active;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.012,80);
  const sky=backdrop(),key=new T.DirectionalLight(0xffe6ca,2.23);
  const rim=new T.DirectionalLight(0xa6d3ff,3.18);
  const actor=createRider(id,settings.quality,fitted);
  const head=actor.root.getObjectByName('Head'),body=actor.root.children.find(o=>o.isSkinnedMesh);
  const zone=room.querySelector('.orbit-space'),message=room.querySelector('.studio-wait');
  const closer=room.querySelector('.inspect');
  const reduced=settings.reduced;
  let pose='idle',zoomed=false,pan=null,visible=false,frame=0,last=0,time=1.7;
  let yaw=id==='pilot'?.67:id==='angel'?-.27:.36,pitch=id==='pilot'?.376:.112;
  let instant=true,refresh=true,fit=true,distance=0,radius=0;
  const focus=new T.Vector3(),center=new T.Vector3(),dir=new T.Vector3();
  const screenX=new T.Vector3(),screenY=new T.Vector3(),v=new T.Vector3();
  const box=new T.Box3(), hull=[];
  let portion=1,elapsed=0,frameWidth=1,frameHeight=1;
  const selector=room.querySelector('#motion');
  scene.add(sky,new T.HemisphereLight(0xd3e4ff,0xffd3ab,1.49),key,rim,actor.root);
  renderer.shadowMap.enabled=false;
  function resize(){
    const {width:w,height:h,top}=renderer.domElement.getBoundingClientRect(),rect=zone.getBoundingClientRect();
    frameWidth=w;frameHeight=h;
    if(!w||!h||rect.height<1)return;
    const pixelRatio=Math.min(devicePixelRatio,2,Math.sqrt(1620000/(w*h)));
    renderer.setDrawingBufferSize(w,h,pixelRatio);
    cam.aspect=w/h;
    portion=Math.min(.86,rect.height/h);
    cam.setViewOffset(w,h,0,(h+2*top-rect.bottom-rect.top)*.5,w,h);
    sky.material.uniforms.aspect.value=w/h;
    instant=fit=true;pan=null;
    request();
  }
  // Regenerate a small, posed hull only when the player changes pose.
  // This accounts for long wings, swept sword tips and the wide aircraft.
  function sample(count){
    for(const mesh of (actor.body?[body,actor.body]:[body])){
      const indices=actor.body?mesh.geometry.index:null;
      const n=indices?indices.count:mesh.geometry.attributes.position.count;
      const stride=Math.max(2,Math.floor(n/2150));
      for(let i=0;i<n;i+=stride){
        const p=hull[count]??=new T.Vector3();
        mesh.getVertexPosition(indices?indices.getX(i):i,p);
        box.expandByPoint(p);
        count++;
      }
    }
    return count;
  }
  function present(progress,dt=0){
    const idle=pose==='idle',skill=pose==='special';
    const input=idle||skill?
      {time,dt,idle,skill:+skill,takeoff:+!idle,speed:idle?0:366,
        turn:skill?.42:0,pitch:skill?-.21:0,boost:+skill,hit:0,reduced}:
      {...clipFrame(pose,progress,durationOf(pose)),time,dt,reduced};
    actor.update(input);
    actor.root.updateMatrixWorld(true);
  }
  function bounds(){
    box.makeEmpty();
    let count=0;
    // Frame both extremes of a bank, a flap or a take-off, so the camera
    // doesn't pump in and out with the animation on a narrow phone.
    for(const u of pose==='idle'||pose==='special'?[0]:[0,pose==='Impact'?.056:.5,1]){
      present(u);count=sample(count);
    }
    hull.length=count;
    box.getCenter(center);
    refresh=false;fit=true;
  }
  function render(stamp){
    frame=0;
    if(signal.aborted||!visible||document.hidden)return;
    if(!instant&&!reduced&&stamp-last<1000/30-1.5){request();return;}
    const dt=last?clamp((stamp-last)/1000,0,.066):0;
    last=stamp;
    if(!reduced)time+=dt;
    if(refresh)bounds();
    const duration=durationOf(pose);
    if(!reduced)elapsed+=dt;
    let u=reduced?(pose==='Impact'?.056:pose==='Launch'?.67:.5):(elapsed%duration)/duration;
    if(pose==='Launch'&&!reduced){
      const phase=elapsed%(duration+1.65);
      u=phase<duration?phase/duration:clamp(1-(phase-duration-.5)/.91,0,1);
    }
    present(u,dt);
    const j=Math.sin(yaw),k=Math.cos(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
    dir.set(j*a,b,-k*a);
    screenX.set(-k,0,-j);
    screenY.crossVectors(dir,screenX);
    if(fit){
      const tan=Math.tan(cam.fov*Math.PI/360);
      const fy=1/(tan*portion*.90),fx=1/(tan*cam.aspect*.902);
      radius=0;
      for(const point of hull){
        v.subVectors(point,center);
        radius=Math.max(radius,v.dot(dir)+Math.max(Math.abs(v.dot(screenX))*fx,Math.abs(v.dot(screenY))*fy));
      }
      if(zoomed)radius=Math.max(.82/tan/portion*.5,.548/tan/cam.aspect*.5);
      fit=false;
    }
    if(zoomed){
      head.getWorldPosition(v);v.y-=fitted?.005:.083;
    }else v.copy(center);
    const n=instant||reduced||pan?1:1-Math.exp(-14*dt);
    // Stay outside the silhouette on fast turns, ease back on the way in.
    distance=radius>distance&&!zoomed&&pan?radius:T.MathUtils.lerp(distance,radius,n);
    focus.lerp(v,n);
    cam.position.copy(focus).addScaledVector(dir,distance);
    cam.lookAt(focus);
    key.position.set(4*j-3*k,3.86,-4*k-3*j);
    rim.position.set(-4*j+3*k,3.14,4*k+3*j);
    renderer.info.reset();
    renderer.render(scene,cam);
    if(instant){instant=false;message.hidden=true;room.dataset.loaded='yes';}
    if(!reduced)request();
  }
  function request(){
    if(!signal.aborted&&visible&&!frame&&!document.hidden)frame=requestAnimationFrame(render);
  }
  function orbit(x,y){
    yaw+=x;pitch=clamp(pitch+y,-.43,.71);fit=true;request();
  }
  zone.addEventListener('pointerdown',e=>{
    if(pan||e.button!==0)return;
    pan={id:e.pointerId,x:e.clientX,y:e.clientY};
    zone.setPointerCapture(e.pointerId);
  },{signal});
  zone.addEventListener('pointermove',e=>{
    if(e.pointerId!==pan?.id)return;
    orbit((e.clientX-pan.x)*5.45/Math.min(frameWidth,frameHeight*1.21),(e.clientY-pan.y)*2/frameHeight);
    pan.x=e.clientX;pan.y=e.clientY;
  },{signal});
  zone.addEventListener('lostpointercapture',e=>{if(pan?.id===e.pointerId)pan=null;},{signal});
  room.addEventListener('keydown',e=>{
    if(e.target===selector)return;
    const sign={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.key];
    if(!sign)return;
    e.preventDefault();
    e.key==='ArrowUp'||e.key==='ArrowDown'?orbit(0,sign*.12):orbit(sign*.26,0);
  },{signal});
  document.addEventListener('visibilitychange',()=>{last=0;request()},{signal});
  window.addEventListener('resize',resize,{signal});
  const observer=new ResizeObserver(resize);observer.observe(zone);
  const ready=actor.ready.then(()=>{
    if(signal.aborted)return;
    visible=true;resize();
  });
  return {ready,pose(value){
    pose=value;refresh=true;elapsed=0;
    selector.value=value==='idle'||value==='special'?'':value;
    room.querySelector('.motions').classList.toggle('active',!!selector.value);
    room.dataset.pose=value;
    room.querySelectorAll('[data-do=pose]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===value)));
    request();
  },inspect(){
    zoomed=!zoomed;
    closer.title=translate(settings.lang,zoomed?'bodyView':'detailView');
    closer.setAttribute('aria-label',closer.title);
    closer.setAttribute('aria-pressed',String(zoomed));
    fit=true;request();
  },dispose(){
    active.abort();cancelAnimationFrame(frame);observer.disconnect();
    actor.dispose();sky.geometry.dispose();sky.material.dispose();scene.clear();
    renderer.renderLists.dispose();
  }};
}
