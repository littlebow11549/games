// Boss mechanics of the design book that the first version left out (DESIGN.md 10.5). Loaded only with ?boss=next.
//  - pans can be punched back at whoever threw them; the busy manager throws one himself (3-7)
//  - the full dragon's words stay on the ground, and "reply all" splits one insult into a whole row (3-4)
//  - the new hire really copies the hero's last small skill (3-2)
//  - the last fight: both selves on the field, then every hurtful word comes flying and breaks on the hero (4-1)
import * as THREE from '../vendor/three/three.module.min.js';
import {createWordSprite} from './word-sprite.js?v=20261229boss1';

export const BARBS=[['抗壓性低！','Too fragile!','メンタル弱っ！'],['草莓族！','Snowflake!','ゆとりか！'],['不做有的是人做！','You are replaceable!','代わりはいる！'],
 ['這也不會？','You can’t even do this?','こんなのも無理？'],['裝什麼','Who are you kidding?','何様のつもり'],['不合群','Not a team player','協調性ゼロ'],['愛告狀','Snitch','チクリ魔'],
 ['抗壓性真低','So thin-skinned','打たれ弱すぎ'],['你以為你是誰','Who do you think you are?','自分を何だと思ってる'],['廢物','Useless','役立たず'],['想太多','You’re overthinking it','考えすぎ'],['別人都可以','Everyone else can','みんなできるのに']];
const SELVES=[[.8,'boss',['沒有那條圍巾，你什麼都不是。','Without that scarf, you are nothing.','そのマフラーがなければ、お前は何者でもない。']],
 [3.4,'student',['欸，你是幾年後的我？','Hey, how many years from now are you?','ねえ、何年後の僕？']],[5.4,'hero',['……對。','...Yeah.','……そう。']],
 [7.2,'student',['看起來好累。','You look tired.','疲れてるね。']],[9,'hero',['你看起來好吵。','You look loud.','君はうるさそうだ。']],[11,'angel',['兩個都很煩。上。','You’re both annoying. Go.','どっちも面倒。行け。']],
 [14.5,'boss',['會痛的。','It will hurt.','痛いぞ。']],[16.5,'hero',['我知道。','I know.','知ってる。']]];
const SEA=[[.3,'boss',['你擋不完的。他們會一直講。','You can’t block them all. They’ll keep talking.','防ぎきれない。ずっと言われ続けるぞ。']],[2.9,'hero',['我知道。','I know.','知ってる。']],
 [4.9,'boss',['他們不會因為你不在意就閉嘴。','They won’t shut up just because you don’t care.','気にしなくても、奴らは黙らない。']],
 [7.5,'hero',['不用他們閉嘴。我聽得見，我只是不停下來了。','They don’t have to. I hear them. I just won’t stop.','黙らなくていい。聞こえてる。もう止まらないだけだ。']],[9.9,'angel',['……還行。不要回頭看我，往前走。','...Not bad. Don’t look back. Keep walking.','……まあまあ。振り返らないで、進んで。']]];
export const SEA_MIN=6.5; // seconds before he lets the hero reach him
// One lane of the row stays open: never the one the hero is in, always one beside it.
export function openLane(heroLane,count=7,roll=Math.random()){
  const near=[heroLane-1,heroLane+1].filter(i=>i>0&&i<count-1);
  return near.length?near[Math.min(near.length-1,Math.floor(roll*near.length))]:Math.floor(count/2);
}
// Is the hero's own swing out right now, and does it cover this point?
export function swingCovers(hero,p,extra=0){
  const dx=p.x-hero.pos.x,dz=p.z-hero.pos.z,d=Math.hypot(dx,dz),t=hero.t;
  if(hero.state==='skill3')return t>.15&&t<.6&&d<6.5;
  const out=hero.state==='attack'?t<.34:hero.state==='pushPalm'?t<.4:hero.state==='skill1'||hero.state==='guestCast';
  if(!out||d>2.9+extra)return false;
  if(d<1)return true;
  const a=Math.atan2(dx,dz)-hero.yaw;return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.25;
}

export function createBossNext(c){
  const {scene,hero,game,fx,tr,popup,alive}=c;const say3=l=>tr(l[0],l[1],l[2]);
  let words=[],sea=null,lastSkill=null,selvesT=0,told=0,student=false,big=null,bubble=null,bubbleT=0;
  const dropSprite=s=>{s.removeFromParent();s.material.dispose();};
  const speak=(who,line,boss)=>{const text=say3(line);
    if(who==='boss'){if(boss)c.enemySay(boss,text,2.4);}else if(who==='hero')c.heroSay(text,2.2);
    else if(who==='angel')c.angelSay(text);
    else if(student){bubble?.remove();bubble=document.createElement('div');bubble.className='taunt hero student-says';bubble.textContent=text;document.getElementById('world-ui').append(bubble);bubbleT=1.7;}};
  const tell=(script,t,boss)=>{while(told<script.length&&t>=script[told][0]){const [,who,line]=script[told++];speak(who,line,boss);}};

  // --- pans
  function deflect(s){
    if(s.returned||!swingCovers(hero,s.mesh.position,s.radius))return false;
    s.hostile=false;s.returned=true;s.owner=null;s.life=2;
    const foes=c.enemies().filter(e=>alive(e)&&!e.fly&&!e.untouchable);
    const near=list=>list.sort((a,b)=>c.dist(a.pos,s.mesh.position)-c.dist(b.pos,s.mesh.position))[0];
    s.target=s.thrower&&alive(s.thrower)?s.thrower:near(foes.filter(e=>c.dist(e.pos,hero.pos)<16));
    s.hits=new Set();s.speed=24;
    const yaw=s.target?Math.atan2(s.target.pos.x-s.mesh.position.x,s.target.pos.z-s.mesh.position.z):hero.yaw;
    s.vel.set(Math.sin(yaw)*s.speed,0,Math.cos(yaw)*s.speed);
    popup(hero.pos,2.9,tr('還你！','Yours!','返すよ！'),'good');fx.ring(s.mesh.position,.4,2.6,0xffd36b,.28);
    c.audio.sfx('pan_hit');c.addCourage(5);game.hitstop=Math.max(game.hitstop,.07);game.shake=Math.max(game.shake,.3);
    return true;
  }
  function returned(s,dt){
    if(s.target&&alive(s.target)){const p=s.target.pos,dx=p.x-s.mesh.position.x,dz=p.z-s.mesh.position.z,d=Math.hypot(dx,dz)||1,k=Math.min(1,dt*10);
      s.vel.x+=(dx/d*s.speed-s.vel.x)*k;s.vel.z+=(dz/d*s.speed-s.vel.z)*k;}
    s.mesh.rotation.y+=dt*16;
    for(const e of c.enemies()){
      if(!alive(e)||e.fly||s.hits.has(e)||c.dist(e.pos,s.mesh.position)>s.radius+e.def.radius+.2)continue;
      s.hits.add(e);const boss=e.def.boss;
      if(!boss)e.stun=Math.max(e.stun,1.4); // a struck pan-thrower is open, so his guard does not count
      const r=c.damageEnemy(e,boss?4:3,{from:hero.pos,kb:12,launch:6,heavy:true,src:'pan'});c.tally([r],true);
      if(boss&&r?.damaged&&!e.castInvuln&&alive(e)){e.cast=null;e.state='recover';e.t=-.7;e.visual.play('idle');popup(e.pos,e.def.height+.5,tr('這鍋怎麼回來了？！','Why is it back?!','なんで戻ってくるの？！'),'shout',e.kind);}
      fx.burst(s.mesh.position,0xffc46a,12,7,1.2,.22);c.audio.sfx('pan_hit');
      if(e===s.target||boss){s.life=0;break;}
    }
  }
  const pot={minRange:4,cd:6.5,
    start(e,dx,dz){c.bossLine(e,1);e.cast.aim=Math.atan2(dx,dz);e.visual.play('attack',.9);fx.laneTelegraph(e.pos,e.pos.clone().add(new THREE.Vector3(Math.sin(e.cast.aim)*15,0,Math.cos(e.cast.aim)*15)),2,0xff8a3d,.75);},
    update(e){if(e.cast.t<.75)return false;c.shot(e.pos,e.cast.aim,{pan:true,radius:.85,speed:12,dmg:120,life:2.6,thrower:e});return true;}};

  // --- words that stay on the ground
  function dropWord(x,z,line){
    if(words.length>=7)smash(words[0],false);
    const pos=new THREE.Vector3(x,0,z);c.clamp(pos,1);
    const sprite=createWordSprite(say3(line),'fire');sprite.scale.multiplyScalar(.62);sprite.position.set(pos.x,.85,pos.z);
    const mark=new THREE.Mesh(new THREE.RingGeometry(.95,1.2,28),new THREE.MeshBasicMaterial({color:0xff7a3a,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));
    mark.rotation.x=-Math.PI/2;mark.position.set(pos.x,.07,pos.z);scene.add(sprite,mark);
    words.push({pos,sprite,mark,t:0,life:9});
  }
  function smash(w,byHero){
    words=words.filter(x=>x!==w);dropSprite(w.sprite);w.mark.removeFromParent();w.mark.geometry.dispose();w.mark.material.dispose();
    fx.burst(w.pos,byHero?0xfff0a6:0xff8a4a,byHero?12:5,6,.9,.2);
    if(byHero){c.addCourage(3);c.audio.sfx('mask_off');}
  }
  function updateWords(dt){
    for(const w of [...words]){
      w.t+=dt;const grow=Math.min(1,w.t/.35);w.sprite.position.y=.85*grow;w.sprite.material.opacity=w.t>w.life-1?Math.max(0,w.life-w.t):grow;w.sprite.material.transparent=true;
      if(w.t>=w.life){smash(w,false);continue;}
      if(swingCovers(hero,w.pos,.4)||(hero.state==='ult')){smash(w,true);continue;}
      if(c.shots().some(s=>!s.hostile&&c.dist(s.mesh.position,w.pos)<s.radius+1)){smash(w,true);continue;}
      if(w.t>.5&&c.dist(hero.pos,w.pos)<1.15&&hero.invuln<=0&&hero.state!=='transforming'){hero.silenceT=Math.max(hero.silenceT,2);c.hurt(45,{from:w.pos});smash(w,false);}
    }
  }
  const replyAll={minRange:3,cd:10,
    start(e,dx,dz){const k=e.cast;k.aim=Math.atan2(dx,dz);k.line=BARBS[Math.floor(Math.random()*4)];k.step=0;
      e.visual.play(...(c.dragonPose(e)||['attack',1.6]));popup(e.pos,e.def.height+.6,tr('回覆全部！','REPLY ALL!','全員に返信！'),'shout',e.kind);},
    update(e,dt){const k=e.cast,f=new THREE.Vector3(Math.sin(k.aim),0,Math.cos(k.aim)),side=new THREE.Vector3(f.z,0,-f.x);
      if(k.step===0){k.step=1;big=createWordSprite(say3(k.line),'fire');big.scale.multiplyScalar(1.15);big.position.copy(e.pos).addScaledVector(f,2);big.position.y=3;scene.add(big);
        const rel=hero.pos.clone().sub(e.pos),lane=Math.max(0,Math.min(6,Math.round(rel.dot(side)/2.3)+3));k.hole=openLane(lane);
        // the open lane must really be open
        for(const w of [...words]){const q=w.pos.clone().sub(e.pos);if(Math.abs(q.dot(side)-(k.hole-3)*2.3)<1.7)smash(w,false);}
        for(let i=0;i<7;i++)if(i!==k.hole){const a=e.pos.clone().addScaledVector(f,3).addScaledVector(side,(i-3)*2.3);fx.laneTelegraph(a,a.clone().addScaledVector(f,13),1.5,0xff6a3a,1);}}
      if(k.step===1&&big){big.position.addScaledVector(f,1.4*dt);big.position.y=Math.max(1.6,3-k.t*1.4);}
      if(k.step===1&&k.t>=1){k.step=2;dropSprite(big);big=null;c.audio.sfx('shoot');fx.releaseWave(e.pos.clone().addScaledVector(f,3),4,0xff9a5a,.35);
        for(let i=0;i<7;i++)if(i!==k.hole){const p=e.pos.clone().addScaledVector(f,3).addScaledVector(side,(i-3)*2.3);c.shot(p,k.aim,{word:say3(k.line),radius:.5,speed:9.5,life:1.9,dmg:85,silence:2,owner:e});}}
      return k.t>=1.7;}};

  // --- the new hire
  const COPY=0xa9e670;
  const mimic={minRange:2.5,cd:4.5,
    start(e,dx,dz,d){const k=e.cast;k.kind=lastSkill||'skill2';k.dir=new THREE.Vector3(dx/d,0,dz/d);c.bossLine(e,0);e.visual.play(e.visual.actions?.copyCast?'copyCast':'attack',.8);
      if(k.kind==='skill1')fx.laneTelegraph(e.pos,e.pos.clone().addScaledVector(k.dir,10),2.4,COPY,.55);
      else if(k.kind==='skill3'){k.aim=hero.pos.clone();fx.telegraph(k.aim,4.6,.8,COPY,'impact');}
      else fx.telegraph(e.pos,2,.5,COPY);},
    update(e,dt,d){const k=e.cast;
      if(k.kind==='skill1'){if(k.t>.55&&k.t<.8){const from=e.pos.clone();e.pos.addScaledVector(k.dir,40*dt);c.clamp(e.pos,e.def.radius,from);fx.trail(from,e.pos,2,COPY,.22);if(!k.hit&&d<1.9){k.hit=true;c.hurt(110,{from:e.pos});c.knock(e.pos,8);}}return k.t>=.95;}
      if(k.kind==='skill3'){if(k.t<.8)return false;c.boom(k.aim,4.6,COPY);if(c.dist(hero.pos,k.aim)<4.6)c.hurt(120,{from:k.aim});return true;}
      if(k.t<.5)return false;c.shot(e.pos,e.yaw,{dmg:90,speed:14,radius:.9,color:0x9be564});c.audio.sfx('shoot');return true;}};

  // --- the last fight
  function updateSelves(dt){
    const v=hero.vis.student,on=game.final&&!c.guest()&&hero.form!=='brave'&&hero.visual!==v;
    if(!on){if(student){student=false;if(hero.visual!==v)v.root.visible=false;}return;}
    const r=new THREE.Vector3(Math.cos(hero.yaw),0,-Math.sin(hero.yaw)),want=hero.pos.clone().addScaledVector(r,-1.5);
    c.clamp(want,.4,hero.pos);
    if(!student){student=true;v.root.visible=true;v.root.position.copy(want);fx.pillar(want,1,8,0xffd36b,.6);selvesT=0;told=0;}
    const p=v.root.position,before=p.clone();p.lerp(want,1-Math.exp(-9*dt));p.y=0;v.root.rotation.y=hero.yaw;
    const speed=before.distanceTo(p)/Math.max(dt,.001);
    if(hero.state==='dodge')v.play('dodge',.28);else if(hero.state==='attack'){if(hero.t<=dt*1.5)v.play('attack1',.4);}else v.playLocomotion(speed);
    v.update(dt);
    if(bubble){bubbleT-=dt;const q=c.screenPos(p,2.35);bubble.style.left=`${Math.max(70,Math.min(innerWidth-70,q.x))}px`;bubble.style.top=`${q.y}px`;if(bubbleT<=0||sea){bubble.remove();bubble=null;}}
  }
  // Returns true while the boss is still talking him down; the hero may finish it once this is false.
  function seaStep(e,dt,d){
    if(!sea){sea={t:0,next:0,list:[]};told=0;c.banner(tr('往前走','WALK FORWARD','前へ進め'));fx.releaseWave(e.pos,9,0xb06cff,.6);}
    sea.t+=dt;c.hush();hero.courage=c.selfMax;hero.invuln=Math.max(hero.invuln,.1);hero.slowT=Math.max(hero.slowT,.1);e.strideMode='idle';e.yaw=Math.atan2(hero.pos.x-e.pos.x,hero.pos.z-e.pos.z);
    if(sea.t<2.6&&d<12){const from=e.pos.clone();e.pos.x-=Math.sin(e.yaw)*5*dt;e.pos.z-=Math.cos(e.yaw)*5*dt;c.clamp(e.pos,e.def.radius,from);}
    if(!c.guest())tell(SEA,sea.t,e);
    sea.next-=dt;
    if(sea.next<=0&&sea.list.length<(c.lowQuality()?14:24)){sea.next=.13;
      const s=createWordSprite(say3(BARBS[Math.floor(Math.random()*BARBS.length)]),'night'),a=e.yaw+(Math.random()-.5)*1.5,from=5+Math.random()*3;
      s.scale.multiplyScalar(.5+Math.random()*.4);s.position.set(e.pos.x-Math.sin(e.yaw)*2+Math.cos(e.yaw)*(Math.random()-.5)*15,.8+Math.random()*3.2,e.pos.z-Math.cos(e.yaw)*2-Math.sin(e.yaw)*(Math.random()-.5)*15);
      s.material.transparent=true;s.material.opacity=0;scene.add(s);sea.list.push({s,t:0,v:6+Math.random()*4,y:1+Math.random()*.9});}
    return sea.t<SEA_MIN;
  }
  function updateSea(dt){
    if(!sea)return;
    for(const w of sea.list){w.t+=dt;w.s.material.opacity=Math.min(1,w.t*3);const p=w.s.position,dx=hero.pos.x-p.x,dy=w.y-p.y,dz=hero.pos.z-p.z,d=Math.hypot(dx,dz)||1;
      p.x+=dx/d*w.v*dt;p.z+=dz/d*w.v*dt;p.y+=dy*Math.min(1,dt*2);
      if(d<1.25||w.t>5){w.gone=true;fx.burst(p,0xe9d0ff,7,5,p.y,.16);dropSprite(w.s);}}
    sea.list=sea.list.filter(w=>!w.gone);
  }
  function clear(){for(const w of [...words]){dropSprite(w.sprite);w.mark.removeFromParent();w.mark.geometry.dispose();w.mark.material.dispose();}words=[];
    if(sea)for(const w of sea.list)dropSprite(w.s);sea=null;if(big){dropSprite(big);big=null;}lastSkill=null;told=0;bubble?.remove();bubble=null;selvesT=0;
    if(student){student=false;if(hero.visual!==hero.vis.student)hero.vis.student.root.visible=false;}}
  return {word:text=>{const s=createWordSprite(text,'fire');s.scale.multiplyScalar(.5);return s;},pot,replyAll,mimic,deflect,returned,clear,sea:seaStep,
    skill(name){if(['skill1','skill2','skill3'].includes(name))lastSkill=name;},
    // the last three words of a breath stay where they land
    breathEnd(e){for(let i=0;i<3;i++){const a=e.cast.yaw0-.45+i*.45,r=6+i%2*2;dropWord(e.pos.x+Math.sin(a)*r,e.pos.z+Math.cos(a)*r,BARBS[i]);}},
    update(dt){updateWords(dt);updateSelves(dt);updateSea(dt);if(student&&!sea){if(selvesT<18)c.hush();selvesT+=dt;tell(SELVES,selvesT,c.enemies().find(e=>e.untouchable));}},
    get state(){return{words:words.length,sea:sea?{t:sea.t,words:sea.list.length}:null,student,lastSkill,big:!!big};}};
}
