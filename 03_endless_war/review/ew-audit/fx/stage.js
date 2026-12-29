// 隔離遊戲模組，提供固定的角色／靶位，不啟動戰鬥、音效、計分或存檔。
import * as THREE from 'three';
import {Fx} from '../../../js/combat/fx.js';
import {KaijuInk} from '../../../js/kaiju/ink-stage.js';
import {BeastForm} from '../../../js/combat/beast-form.js';
import {RockGuard} from '../../../js/combat/rock-guard.js';
import {CIRCLES, inkPal} from '../../../js/combat/ink-fx.js';
import {TELE_KIND} from '../../../js/combat/tele-art.js';

const root=new URL('../../../assets/runtime/pic/fx/',import.meta.url);
const maps=new Map();
function texture(file,srgb=true){
 if(!maps.has(file))maps.set(file,new THREE.TextureLoader().loadAsync(new URL(file,root).href).then(tex=>{
  tex.anisotropy=4;
  if(srgb)tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
 }).catch(e=>{maps.delete(file);throw e}));
 return maps.get(file);
}
const decals={heal:'ally_healzone',quake:'ally_quake',summon:'ally_summon',spawn:'foe_spawn'};
const sheets={spit:'spit',pool:'spit_pool',tracer:'tracer',muzzle:'tracer',charge:'selfdestruct',burst:'selfdestruct'};
async function prepare(row,fx,ink){
 const {type,key}=row;
 // 自行載入相對於遊戲根目錄的紋理，不修改整頁的 Three 載入器。
 if(type==='enemy'){
  const id=TELE_KIND[row.q.shape], name='fx_telegraph_'+id;
  const [art,mask]=await Promise.all([texture(name+'.png'),texture(name+'_mask.png')]);
  fx.art={[id]:{art,mask}};
 }
 if(type==='ground'){
  const name='ground_'+decals[key];
  const [paint,mask]=await Promise.all([texture(name+'.webp'),texture(name+'_mask.webp',false)]);
  fx.groundArt.textures.set(key,{paint,mask});
 }
 if(type==='sheet'){
  if(key==='shenting'){
   fx.shentingMap=await texture('maze_shenting_resonance.webp');
   return;
  }
  const sheet=sheets[key], rows={spit:2,spit_pool:2,selfdestruct:3,tracer:4}[sheet];
  const tex=await texture('enemy_'+sheet+'.webp');
  fx.enemyArt.frames[sheet]=Array.from({length:rows*4},(_,i)=>{
   const t=tex.clone();
   t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
   t.repeat.set(.25,1/rows);t.offset.set(i%4/4,1-(Math.floor(i/4)+1)/rows);
   return t;
  });
 }
 const ids=row.ids??(row.p?.kind==='storm'?['shenting']:[]);
 await Promise.all(ids.map(async (id,i)=>{
  const map=await texture('circle_'+CIRCLES[id][0]+'.webp',false);
  ink.slots[i]={id,map,used:0};
  ink.mesh.material.uniforms['art'+i].value=map;
 }));
}

const point=(x=0,z=0)=>({x,z,y:1,radius:.5,def:{height:1.6},vx:0,vz:0});
const dir={x:1,z:0};
function plan(row,fx,ink,camera){
 const {type,p,hero,slot,key}=row;
 const h={...point(),id:hero,face:dir,combo:row.j,color:row.color,alive:true,maxHp:100,mesh:{}};
 const foes=[[-2.5,.5],[-1,-2],[1,1.6],[2.6,-.6],[4,-2.3],[4,2.3],[5.9,0],[6,2]].map(v=>point(...v));
 const party={active:h,heroes:[h],dealDamage:()=>1,heal:()=>{},nearest:()=>null};
 const g=party.g={party,fx,foes,evaluating:true,shake:()=>{},bless:{has:()=>false,healMul:()=>1}};
 const rock=new RockGuard(party);
 const calls=[],ticks=[];
 let duration=1;
 function at(t,run){calls.push({t,run})}
 function frame(width=10,height=.6,pitch=.61){
  const d=width/1.6*.5/Math.tan(camera.fov*Math.PI/360);
  camera.position.set(0,height+Math.sin(pitch)*d,Math.cos(pitch)*d);
  camera.lookAt(0,height,0);
 }
 function volley(x,count,len,speed,r,arc=35,team='hero'){
  for(let i=0;i<count;i++){
   const a=count>1?arc*Math.PI/180*(i/(count-1)-.5):0;
   const shot={...point(x),hero:h,vx:speed*Math.cos(a),vz:speed*Math.sin(a),team,r};
   ink.shot(shot);
   ticks.push((t,dt)=>{
    if(shot.gone)return;
    shot.x+=shot.vx*dt;shot.z+=shot.vz*dt;
    if(shot.x>=x+len){shot.gone=true;if(team==='hero')ink.hit(hero,shot,dir)}
   });
  }
 }
 function warn(q,pos,dur,delay,finish,color){
  at(delay,()=>{
   const marker=fx.telegraph(q,()=>pos,()=>dir,dur,color);
   at(delay+dur,()=>{marker.remove();finish?.()});
  });
 }
 frame();
 switch(type){
 case 'kaiju':
  frame(13,2.9,.2);duration=row.move.endsWith('big')?1.85:1.38;
  ink.strikeMove(row.move,{x:-3.6,y:3.15},{x:3.2,y:2.65},1);
  break;
 case 'ult':{
  const x=p.len?-p.len*.44:0;
  frame(p.len?Math.max(19,p.len+9):Math.max(15,(p.r||7)*2.55),1.15,.68);
  h.x=x;
  ink.ultimate({ids:row.ids,x,z:0,fx:1,fz:0,params:p,auditReview:row.auditReview},foes);
  if(hero==='shipo')rock.fortress(h,p);
  if(hero==='baizhi')ink.heal(h,6,1.28,'storm');
  duration=2.65;break;
 }
 case 'circle':frame(14,.45,.84);ink.guardian(hero,0,0);duration=2.6;break;
 case 'form':{
  frame(9,1);
  const pal=inkPal(hero);
  ink.star(pal,0,1.4,0,2.2);ink.ring(pal,0,0,3);ink.motes(pal,0,0,2.4,14,{rise:2});
  duration=1.46;break;
 }
 case 'attack':{
  const b=row.hit, shot=b.projectile, reach=b.hitbox?.len??b.hitbox?.r;
  if(shot){
   const len=Math.min(shot.range,9);h.x=-len/2;frame(len+4,1);
   volley(h.x,b.count??1,len,shot.speed,shot.r,shot.fanArc);
   duration=len/shot.speed+.62;
  }else{
   h.x=b.hitbox.shape==='rect'?-reach/2:-reach*.18;
   frame(Math.max(7,reach+4),.95);
   if(hero==='yueli')ink.daylight(h,b,reach);else ink.sweep(h,b);
   at(.09,()=>ink.hit(hero,point(h.x+reach*.81),dir,b.heavy));
   duration=.8;
  }
  break;
 }
 case 'dodge':frame(4,.15,.83);fx.disc(0,0,.9,h.color,.2);duration=.49;break;
 case 'skill':{
  duration=1.24;
  if(row.from)ink.arrive(row.from,hero,0,0,p.r??1.9);
  if(hero==='shipo'){
   if(slot==='ground_line')h.x=-p.len/2;
   if(slot==='taunt')frame(14);
   rock.cast({kind:slot,id:row.id,params:p},h);
   if(slot==='guard'){at(.35,()=>rock.takes({shot:true,dir:{x:-1,z:0}}));at(.7,()=>rock.slam());duration=1.7}
   break;
  }
  if(slot.startsWith('dash')||slot==='glide_volley'){
   const len=p.dist??p.glideDist, time=p.time??p.iframe??.28;
   h.x=-len/2-(p.blades?2:0);
   frame(14);
   const start=h.x;
   ink.launch(hero,start,0,dir);
   for(let t=.02;t<time;t+=.025)at(t,()=>ink.trail(hero,start+len*t/time,0,dir));
   if(p.burstR)at(time,()=>ink.blast(hero,start+len,0,p.burstR));
   if(p.blades)at(time,()=>volley(start+len,p.blades,5,17,.25,52));
   break;
  }
  switch(slot){
   case 'spin_aoe':ink.spin(hero,0,0,p.r,dir);break;
   case 'chain':frame(13,1);foes.slice(0,p.jumps).forEach((to,i)=>ink.arcLink(foes[i-1]??point(-4),to,i));break;
   case 'stomp':ink.blast(hero,0,0,p.r);break;
   case 'strike_nearest':fx.bolt(point(0,-4),h,0xffffff);break;
   case 'homing_orbs':frame(12);volley(-4,p.orbs,8,15,.29);break;
   case 'party_barrier':frame(7);ink.shield(h);duration=3;break;
   case 'debuff_dome':frame(12);ink.veil(h,p.r);duration=3;break;
   case 'blind_burst':ink.blast(hero,0,0,p.r);break;
   case 'heal_zone':frame(10);ink.heal(h,p.r,p.sec,'zone');duration=2.75;break;
   case 'self_heal':ink.mended(h);break;
   case 'landing_aoe':case 'push_wave':break; // 入場技已由 arrive 處理
   default:throw Error('未指定技能 '+slot);
  }
  break;
 }
 case 'beast':{
  const beast=new BeastForm(g);
  Object.assign(beast,{hero:h,age:0,left:8,busy:0});
  duration=p.kind==='storm'?2.55:p.cd?2:1.32;
  if(p.len){h.x=-p.len*.52;frame(p.len+6,1.2,.57)}
  else if(['chain','foxfire'].includes(p.kind)){h.x=-4.8;frame(16,1)}
  else frame(({storm:22,sweep:37,night:19,quake:row.heavy?16:12})[p.kind]??18,1,.73);
  if(p.cd)beast[p.kind](p,h);
  else beast[p.kind](p,row.heavy,foes[0]);
  ticks.push((t,dt)=>beast.update(dt));
  break;
 }
 case 'enemy':{
  const {q,windup,projectile,selfDestruct,speed}=row;
  const n=q.count??1;
  const spread=n>1?(q.spread??2.4):0;
  const span=q.len??(q.rOut??q.r)*2;
  const width=Math.max(5.6,(span+(q.len?2:0)+2*spread)*(q.len?1.28:1.54));
  frame(width,.45,.83);
  if(selfDestruct)ink.fuse(h,windup);
  for(let i=0;i<n;i++){
   const pos=point(q.len?-q.len/2:q.shape==='cone'?-q.r*.42:Math.cos(i*6.283/n)*spread,Math.sin(i*6.283/n)*spread);
   const delay=i*(q.gap??0);
   warn(q,pos,windup,delay,()=>{
    if(projectile){
     for(let j=0;j<(row.count??1);j++)at(delay+windup+j*(row.gap??0),()=>volley(pos.x,1,q.len,projectile.speed,projectile.r??.2,0,'foe'));
    }else if(selfDestruct)ink.blast('foe',pos.x,pos.z,q.r);
    else if(!speed)ink.strike(pos,dir,q,row.boss);
   });
  }
  duration=windup+(n-1)*(q.gap??0)+(projectile?q.len/projectile.speed+(row.count-1||0)*(row.gap??0)+.48:speed?.2:1);
  break;
 }
 case 'common':{
  frame(9);duration=1.3;
  switch(key){
   case 'hit':case 'heavy':frame(5,1,.38);ink.hit('weiyan',h,dir,key==='heavy');duration=.68;break;
   case 'charge':for(let t=0;t<.85;t+=.04)at(t,()=>ink.charge('weiyan',0,0,t));break;
   case 'wings':frame(8,1.7,.23);ink.wings(h);duration=2;break;
   case 'prayer':ink.prayer(0,0,1);duration=1.72;break;
   case 'mended':frame(4,.95);ink.mended(h);break;
   case 'heal':ink.heal(h,2,.82,'mend');break;
   case 'storm':frame(15);ink.heal(h,6,1.28,'storm');break;
   case 'pickup':frame(5);fx.fragmentPickup(0,0);break;
   case 'reward':frame(6);fx.rewardClaim(0,0);break;
   case 'perish':frame(6);ink.perish('weiyan',0,0,.65);break;
   case 'fuse':ink.fuse(h,1);break;
   case 'burst':ink.blast('foe',0,0,2.6);break;
   case 'pool':ink.pool(0,0,2.5,1.9);duration=2.1;break;
   case 'bolt':fx.bolt(point(-3),point(3));duration=.68;break;
   case 'disc':fx.disc(0,0,2);duration=.63;break;
   case 'ring':fx.ring(0,0,2.4);duration=.65;break;
   case 'aim':frame(5);ink.aim(h);duration=.84;break;
   case 'hoof':ink.hoof('light',0,0,2);break;
   case 'meteor':frame(12,2,.44);ink.meteor(0,0,2,.38);break;
   case 'stones':ink.stones(point(-3),point(3));break;
   case 'ridge':ink.ridge(point(-3),point(3),2);duration=2.3;break;
   case 'plumes':ink.plumes(h);break;
   case 'rebirth':ink.rebirth('light',h);duration=1.68;break;
   case 'quake':ink.quake(0,0,3,false);break;
   case 'launch':ink.launch('weiyan',0,0,dir);duration=.82;break;
   default:throw Error(key);
  }
  break;
 }
 case 'world':{
  const radius=Math.max(...row.events.map(([type,r])=>type==='rect'||type==='bolt'?r/2:r));
  frame(Math.max(radius*2.7,6),.36,.79);
  for(const [type,r,color,life,delay=0,x=0] of row.events){
   if(type==='rect')warn({shape:'rect',len:r,w:1.5},point(-r/2),life,delay,null,color);
   else if(type==='circle')warn({shape:'circle',r},point(),life,delay,null,color);
   else if(type==='bolt')at(delay,()=>fx.bolt(point(-r*.72,-1),point(x),color,life));
   else at(delay,()=>fx[type](x,0,r,color,life));
  }
  duration=Math.max(...row.events.map(e=>(e[4]??0)+e[3]))+.22;
  break;
 }
 case 'ground':frame(8,.15,.94);fx.groundArt.show(key,h,2.6,1);duration=1.19;break;
 case 'sheet':
  frame(8,.57,.96);
  if(key==='shenting'){frame(10,1.47,.4);fx.shentingResonance(0,0)}
  else fx.enemyArt.play(key,0,.1,0,4.2,.62,dir);
  duration=.86;break;
 default:throw Error(type);
 }
 return {duration,advance(t,dt){
  for(const e of calls)if(!e.done&&t>=e.t){e.done=true;e.run()}
  for(const run of ticks)run(t,dt);
  fx.update(dt,h);
 }};
}

export async function createStage(row){
 if(row.type==="environment")return (await import("./environment.js")).environment(row);
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(27,1.6,.1,180);
 scene.background=new THREE.Color(0x0a1223);
 const ink=new KaijuInk(scene);
 const fx=new Fx(scene,null,camera,row.type==='sheet');
 if(row.type!=='sheet')fx.ink=ink;
 fx.reduce=()=>false;
 await prepare(row,fx,ink);
 let cue,age=0;
 return {
  frame(dt,gl){
   if(!cue||age>=cue.duration){
    fx.clear();age=0;ink.seed=1;ink.clock=0;ink.lastCharge=-1;
    cue=plan(row,fx,ink,camera);
   }
   const n=Math.max(1,Math.ceil(dt*60));
   for(let j=0;j<n;j++){age+=dt/n;cue.advance(age,dt/n)}
   gl.render(scene,camera);
   return age/cue.duration;
  },
  reset(){cue=null},
  close(){
   fx.clear();
   for(const frames of Object.values(fx.enemyArt?.frames??{})) for(const t of frames)t.dispose();
   fx.groundArt.plane.dispose();
   for(const m of [ink.mesh,ink.shade,ink.plate]){m.geometry.dispose();m.material.dispose()}
  }
 };
}
