// Run the shipping pose controllers under deterministic state changes.
// Store real sampled node transforms for interactive scrubbing, including props.
import * as T from 'three';
import {GLTFLoader} from '../../../vendor/three/loaders/GLTFLoader.js';
import {enableEnemy,tickEnemy} from '../../../js/world/stage11-art.js';
import {attachKaijuModel} from '../../../js/kaiju/model.js';
import {BeastForm} from '../../../js/combat/beast-form.js';
import * as four from '../../../js/world/tripo4.js';
import * as cast from '../../../js/world/ar112.js';
import {createXiangliuMotion} from '../../../js/world/xiangliu-motion.js';
const root=new URL('../../../',import.meta.url),loader=new GLTFLoader();
globalThis.EW??={VERSION:'motion-audit'};
const json=name=>fetch(new URL('data/combat/'+name+'.json',root)).then(r=>r.json());
const {enemies}=await json('enemies'),{beastForm}=await json('resonance');
export const drills={
  bird:'巨靈戰 · 畢方',ape:'巨靈戰 · 朱厭',snake:'迷宮 · 相柳',dragon:'迷宮 · 燭龍',guard:'核心守衛',miner:'礦工',yanlie:'嚴烈',
  ...Object.fromEntries(enemies.filter(h=>/^enemy0[1-79]$/.test(h.id)).map(h=>[h.id,h.nameZh])),beast01:'迷宮 · 朱厭',
  kui:'夔',pao:'狍鴞',mini:'小型巨獸',di:'帝江',
  weiyan:'變身 · 畢方',shenting:'變身 · 夔',baizhi:'變身 · 九尾狐',yueli:'變身 · 燭龍',hailan:'變身 · 文鰩',shipo:'變身 · 旋龜'
};
const wait=()=>new Promise(r=>setTimeout(r,25));
async function until(test){for(let i=0;i<400;i++){if(test())return;await wait()}throw Error('模型未載入')}
function foe(id){
  const mesh=new T.Group(),scene=new T.Group();scene.add(mesh);
  return {x:0,z:0,def:{model:id,height:enemies.find(e=>e.id===id)?.stats.height??8},id,mesh,bar:new T.Group(),face:{x:0,z:1},g:{stage:{id:id==='beast01'?'1-2':'1-1'},scene},state:'idle',flash:0};
}
function act(f,i,id){
  const attack=(i>=24&&i<76)||(i>=86&&i<135),j=i<86?i-24:i-86;
  f.x+=(i>7&&i<24||i>=76&&i<86)?.055:0;
  f.down=i>=160;
  f.flash=i>=77&&i<81?.12:0;f.stun=(i>=77&&i<83||i>=135&&i<144)?.12:0;
  f.atk={id,projectile:i>=86,recover:.52};
  f.state=attack?(j<24?'windup':'recover'):(f.stun?'stun':'chase');
  f.w=.4;f.t=j<24?(24-j)/60:.52-(j-24)/60;
  return f.down?'倒地':f.stun?'受擊':f.state==='windup'?'蓄力':attack?'出招':'移動';
}
async function setup(id,candidate){
  if(['bird','ape'].includes(id)){
    const classes=new Set(),slot={clientWidth:375,clientHeight:315,dataset:{},appendChild(){},classList:{add:k=>classes.add(k),contains:k=>classes.has(k),remove:k=>classes.delete(k)}};
    let mesh;
    const kaiju=attachKaijuModel('zhuyan',slot,false,{side:id==='bird'?'player':'enemy',candidate,
      makeRenderer:()=>({domElement:document.createElement('canvas'),dispose(){},setPixelRatio(){},setSize(){},render(scene){mesh=scene;}})});
    if(!await kaiju.ready)throw Error('無法載入巨靈模型');
    return {mesh,step(i){
      if(i===9||i===147)kaiju.playSignature('small');
      if(i===39)kaiju.playSignature('big');
      if(i===108)classes.add('hit');if(i===111)classes.delete('hit');
      if(i===113)classes.add('lunge-p');if(i===116)classes.delete('lunge-p');
      kaiju.tick(1000/60);
      return ({big:'大招',small:'小招'})[slot.dataset.signature]||slot.dataset.modelClip;
    }};
  }
  if(id in beastForm.kits){
    const scene=new T.Scene(),bf=new BeastForm({scene},{candidate,loadModel:url=>loader.loadAsync(new URL(url,root).href)});
    bf.hero={id,vx:0,vz:0};bf.warm(id);
    const body=bf.bodies.get(id);
    await until(()=>body.ready);
    body.root.visible=true;
    const kit=beastForm.kits[id];
    return {mesh:body.root,step(i){
      bf.hero.vx=i>5&&i<32?5:0;
      if(i===30||i===40)bf.pose('wave',kit.attack.sec);
      if(i===56)bf.pose('heavy',kit.attack.heavySec);
      if(i===77)bf.pose('sweep',kit.skill.sec);
      bf.animate(body,1/60);
      return body.now;
    }};
  }
  if(id==='snake'){
    const loaded=await loader.loadAsync(new URL('assets/runtime/models/beast02.glb',root).href),mesh=loaded.scene;
    const pose=createXiangliuMotion(mesh,candidate),f=foe(id);
    f.def.phases=[{heads:3},{heads:6},{heads:9}];
    return {mesh,step(i){
      const state=act(f,i,i<86?'xiangliu_headstrike':'xiangliu_tail');
      f.phase=i<30?0:i<68?1:2;
      pose(f,1/60,true,false,false);return [3,6,9][f.phase]+' 首 · '+state;
    }};
  }
  if(['pao','di','mini','kui'].includes(id)){
    await four.prepare(id,false);
    const {root:mesh,animate}=four.make(id,()=>null,candidate);
    return {mesh,step(i){
      const t=i<80?i-20:i-80;
      const hit=t>=30?Math.max(0,1-(t-30)/15):0,down=T.MathUtils.clamp((i-150)/40,0,1);
      const hurt=i>=66&&i<79?(79-i)/13:0;
      animate({id:i<80?'attack':'skill',dt:1/60,wind:t>=0&&t<30?Math.min(1,t/30*1.16):0,hit,hurt,down,move:i<18?1:0});
      return down?'倒地':hurt?'受擊':hit?'命中':i<80?'普攻':'技能';
    }};
  }
  if(['dragon','guard','miner','yanlie'].includes(id)){
    await cast.prepare(({dragon:'5-2',guard:'5-1',miner:'4-1',yanlie:'4-2'})[id]);
    const f=foe(id);
    if(id==='dragon'){
      const d=cast.zhulong(candidate);
      return {mesh:d.root,step(i){
        const label=act(f,i,i<86?'attack':'gaze');d.animate(f,1/60,i/60,i/192,false);return label;
      }};
    }
    if(id==='guard'){
      const random=Math.random;
      let guard;
      try {Math.random=()=>.325;guard=cast.guard(f,f.g.stage,candidate);} finally {Math.random=random;}
      return {mesh:f.mesh,step(i){const label=act(f,i,i<86?'attack':'enemy10_pulse'); f.down=false;guard.tick(1/60,false);return i<160?label:'回防'}};
    }
    const mesh=new T.Group();
    if(id==='yanlie'){
      const npc=cast.yanlie(mesh);npc.root.visible=true;
      return {mesh,step(i){npc.draw(i*.67/192);return i<89?'取核':'跪下'}};
    }
    const m={x:0,z:0,alive:true},group=cast.miners([m],mesh,x=>x,candidate);
    return {mesh,step(i){
      if(i%2)return '跟隨';
      m.x=i<30?0:(Math.min(i,116)-30)/17;m.alive=i<124;
      group.draw(1/30,[0],{following:i>=18,looking:false,home:false},true);
      mesh.position.x=-m.x;
      return m.alive?'起身與跟隨':'倒地';
    }};
  }
  const f=foe(id);await enableEnemy(f,candidate);
  const art=f.mesh.userData.enemyArt3D;
  if(!art)throw Error('缺少 '+id+' 播放器');
  return {mesh:f.mesh,step(i){
    const state=act(f,i,i<86?'slash':id==='beast01'?'roar':'shoot');
    tickEnemy(f,1/60);return state+' · '+art.name;
  }};
}
export async function record(id,candidate){
  const {mesh,step}=await setup(id,candidate);
  const nodes=[],frames=[],labels=[];
  mesh.traverse(o=>{if(!o.isLight)nodes.push(o)});
  const q=new T.Quaternion();
  let peak=0,at=0,bone='',sum=0;
  for(let i=0;i<192;i++){
    labels.push(step(i));
    const buf=new Float32Array(nodes.length*11);
    let max=0;
    for(let j=0;j<nodes.length;j++){
      const o=nodes[j],k=j*11;
      o.position.toArray(buf,k);o.quaternion.toArray(buf,k+3);o.scale.toArray(buf,k+7);buf[k+10]=o.visible?1:0;
      if(!i||!o.isBone)continue;
      const d=q.fromArray(frames[i-1],k+3).normalize().angleTo(o.quaternion)*180/Math.PI;
      if(!Number.isFinite(d))throw Error(id+' nonfinite');
      max=Math.max(max,d);
      if(d>peak){peak=d;bone=o.name;at=i}
    }
    sum+=max;frames.push(buf);
  }
  const seek=i=>{
    const buf=frames[i];
    nodes.forEach((o,j)=>{
      const k=j*11;
      o.position.fromArray(buf,k);o.quaternion.fromArray(buf,k+3);o.scale.fromArray(buf,k+7);o.visible=!!buf[k+10];
    });
    return labels[i];
  };
  seek(0);
  return {mesh,seek,report:{peak:+peak.toFixed(2),frame:at,bone,travel:+sum.toFixed(2),count:frames.length}};
}
