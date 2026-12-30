// EW-FOUR. No object in this module owns a timer, collision or damage.
import * as T from 'three';
import { useBattleFoe } from './rig-policy.js';
import {create as mini} from './four-mini.js';
import {create as paoxiao} from './four-paoxiao.js';
import {create as kui} from './four-kui.js';
import {create as dijiang} from './four-dijiang.js';

import {fourKeys,fourMode} from '../core/config.js';

let tripo;
const pending=new Map();
export function prepareStage(id){
  const key=fourKeys[id],mode=fourMode();
  if(!key || !['tripo','tripo-far'].includes(mode))return;
  if(!pending.has(key)){
    const work=import('./tripo4.js').then(async module=>{
      await module.prepare(key,mode==='tripo-far');
      tripo=module;
    }).catch(error=>{
      pending.delete(key);
      console.warn('EW-TRIPO-4',key,error);
    });
    pending.set(key,work);
  }
  return pending.get(key);
}
const spawn=(key,fallback)=>tripo?tripo.make(key,fallback):fallback();

const clamp=x=>Math.max(0,Math.min(1,x));
const neutral=()=>({t:0,dt:0,id:'',move:0,wind:0,hit:0,recover:0,hurt:0,down:0,still:false});

export function release(root){
  const parts=new Set();
  root.traverse(o=>{
    if(o.geometry) parts.add(o.geometry);
    if(o.skeleton) parts.add(o.skeleton);
    for(const mat of [].concat(o.material||[])){
      parts.add(mat);
      for(const v of Object.values(mat)) if(v?.isTexture) parts.add(v);
    }
  });
  root.removeFromParent();
  parts.forEach(p=>p.dispose());
}

// Drive the wind-up from the scaled attack clock; recoil starts on the
// exact frame the simulation leaves windup, including zero-duration moves.
export function reserve(id){
  if(id==='1-1')return spawn('mini',mini);
  if(id==='4-2')return spawn('pao',paoxiao);
  return null;
}

export function mazeModel(f){
  const make=f.id==='miniboss01'?mini:f.id==='beast04'?paoxiao:null;
  if(!make) return null;
  const stage=f.g.stage;
  const rig=stage?.fourReady || spawn(f.id==='miniboss01'?'mini':'pao',make);
  if(stage)stage.fourReady=null;
  const root=new T.Group(),p=neutral();
  root.name='EW-FOUR-'+f.id;
  root.add(rig.root);
  rig.animate(p);
  rig.root.scale.multiplyScalar(f.def.height/new T.Box3().setFromObject(rig.root,true).max.y);
  let x=f.x,z=f.z;
  f.mesh.add(root);
  f.mesh.addEventListener('removed',function unload(){
    f.mesh.removeEventListener('removed',unload);
    release(root);
  });
  return {root,tick(dt){
    p.dt=dt;p.still=!!f.g.reduceMotion;
    p.t+=dt;
    p.id=f.atk?.id||'';
    const wind=f.state==='windup',dash=f.state==='dash',recover=f.state==='recover';
    const k=recover?clamp(1-f.t/Math.max(.01,f.atk?.recover??.5)):0;
    p.wind=wind?clamp((1-f.t/Math.max(.001,f.w))*1.16):0;
    p.hit=dash||f.state==='multi'?1:recover?clamp(1-2.5*k):0;
    p.recover=recover?Math.sin(Math.PI*k):0;
    p.hurt=clamp(f.flash/.08);
    p.down=f.down?clamp(p.down+dt*2):0;
    if(dt>0)p.move=clamp(Math.hypot(x-f.x,z-f.z)/(dt*2));
    x=f.x;z=f.z;
    f.mesh.scale.y=1; // The driving animation supersedes generic squash.
    rig.animate(p);
  }};
}

// The original painting stays in the same slot until the first visible
// frame. Mirror is a separate human encounter and never uses a beast.
export function arenaModel(stage){
  const {v,k,form}=stage, make={kui,paoxiao,dijiang}[k.slug];
  if(!make||form==='mirror'||!stage.alive||!v.el.classList.contains('painted'))return null;
  const slot=v.fc,plate=slot.firstElementChild;
  if(!plate)return null;
  const r=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,90);
  let rig,dead=false;
  function dispose(){
    if(dead)return;
    dead=true;
    if(r.domElement.parentNode)r.domElement.replaceWith(plate);
    if(rig)release(rig.root);
    r.dispose();r.forceContextLoss();
  }
  try {
    rig=spawn(({kui:'kui',paoxiao:'pao',dijiang:'di'})[k.slug],make);
    const p=neutral();
    rig.animate(p);
    const pivot=new T.Group();
    pivot.add(rig.root);
    pivot.rotation.y={kui:-1.02,paoxiao:-.85,dijiang:-.26}[k.slug];
    scene.add(pivot,new T.HemisphereLight(0xfff5eb,0xb7b5ea,1.55));
    for(const [color,power,x,y,z] of [[0xffe6ce,2.1,-3,6,6],[0x989bff,2.7,3,4,-5],[0xff9361,.6,2,1,3]]){
      const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
    }
    const box=new T.Box3().setFromObject(pivot,true),size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3());
    if(rig.frame)centre.set(rig.frame[0],rig.frame[1],0);
    camera.position.copy(centre);camera.position.z+=30;
    const aspect=1.29,half=rig.frame?.[2]??Math.max(size.y,size.x/aspect)*.57;
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
    camera.updateProjectionMatrix();r.setSize(720,558,false);
    const battle=useBattleFoe();
    let recoil=0,charge=false,fallen=false,stagger=0,elapsed=0;
    const canvas=r.domElement;canvas.dataset.beast=k.slug;
    if(rig.frame)canvas.dataset.model=rig.root.name;
    canvas.addEventListener('webglcontextlost',()=>{if(!dead)dispose()});
    function draw(){rig.animate(p);r.render(scene,camera)}
    draw(); plate.replaceWith(canvas);
    return {dispose,setDefeated(){fallen=true},wind(id){charge=true;p.id=id},
      strike(id){charge=false;p.id=id;recoil=1},
      hurt(){stagger=1},
      tick(ms){
        if(dead)return;
        p.still=!!stage.reduce||v.el.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches;
        elapsed+=ms;
        // Follow the same presentation cadence as the arena during normal
        // movement, including windup. Keep the reduced-motion skip.
        if(elapsed<32&&(!battle||p.still)&&!recoil&&!stagger)return;
        const dt=p.dt=elapsed*.001;elapsed=0;
        p.t+=dt;
        if(p.still&&!fallen&&!p.wind&&!p.hurt&&!p.hit&&!charge&&!recoil&&!stagger)return;
        p.wind=charge?clamp(p.wind+dt*2.7):0;
        p.hit=recoil;p.recover=4*recoil*(1-recoil);p.hurt=stagger;
        recoil=clamp(recoil-dt*2.2);stagger=clamp(stagger-dt*3.8);
        if(fallen)p.down=clamp(p.down+dt*1.8);
        draw();
      }};
  }catch(e){dispose();throw e}
}
