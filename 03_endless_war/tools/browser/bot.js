// in-page: virtual clock runner + bot. window.__run(maxVirtualSec, untilExpr)
(()=>{
const real=window.setTimeout.bind(window);let q=[],vt=0,sim=false,vid=1e9;
window.setTimeout=(f,ms=0,...a)=>{if(!sim)return real(f,ms,...a);q.push({at:vt+ms/1000,f:()=>f(...a),id:++vid});return vid};
const rc=window.clearTimeout.bind(window);window.clearTimeout=i=>{if(i>1e9)q=q.filter(x=>x.id!==i);else rc(i)};
const G=()=>window.__G;const S=window.__bot={avoid:.6,sw:true,ult:true,bond:true,log:[],dmgTaken:0,dealt:{},used:{}};
let r=12345;const rnd=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff;S.seed=x=>r=x;
let decided=new WeakMap(),tgt=null;
function think(g){const P=g.party,h=P.active,I={mv:{x:0,y:0},ed:new Set(),hd:new Set()};
 const st=g.stage;let foes=g.foes.filter(f=>!f.dead&&!f.down&&!f.invuln);
 const near=foes.filter(f=>!f.def.isProp||foes.every(x=>x.def.isProp)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];
 // dodge about-to-land attacks with prob avoid
 for(const f of g.foes){if(f.dead||f.state!=='windup'||!f.atk)continue;if(f.t<.14&&f.t>0){const k=f.atk.id+':'+Math.round((g.time+f.t)*10);if(decided.get(f)!==k){decided.set(f,k);const d=Math.hypot(f.x-h.x,f.z-h.z);if(d<8&&rnd()<S.avoid)I.ed.add('dodge')}}}
 if(st.awakenFoe){const b=st.awakenFoe;const d=Math.hypot(b.x-h.x,b.z-h.z);if(d>b.radius+1.8)I.mv={x:(b.x-h.x)/d,y:-(b.z-h.z)/d};else I.hd.add('interact');return I}
 const T=st.tides,rm=st.activeRoom,c=T&&T.data.controls[rm?.id];
 if(c&&st.sealed&&T.blocked(rm)&&!T.drainLeft&&(!near||S.t%2<1.9)){const d=Math.hypot(c.x-h.x,c.z-h.z);if(d>1.8)I.mv={x:(c.x-h.x)/d,y:-(c.z-h.z)/d};else I.hd.add('interact');I.hd.add('attack');return I}
 if(T&&rm?.id==='lighthouse'&&st.sealed){const e=T.data.escort,d=Math.hypot(e.x-h.x,e.z-h.z);if(T.hazard&&d>1.5){I.mv={x:(e.x-h.x)/d,y:-(e.z-h.z)/d};I.hd.add('attack');return I}}
 if(near){const d=Math.hypot(near.x-h.x,near.z-h.z)-near.radius,A=h.def.attack.hits[0];const reach=A.projectile?A.projectile.range*.6:(A.hitbox.r??A.hitbox.len)*.8;
  if(d>reach)I.mv={x:(near.x-h.x)/(d+near.radius),y:-(near.z-h.z)/(d+near.radius)};
  if(d<reach+.4){I.hd.add('attack');if(!P.cast&&S.ult&&g.meter>=100)I.ed.add('ult');
   if(P.bondFor()&&g.meter>=100&&S.bond){I.ed.delete('ult');I.ed.add('bond')}
   const s=P.skillOf('tap');if((h.cds[s.id]??0)<=0&&P.atkLock<=0)I.ed.add('skill')}
  if(P.dodgeWin>0||P.dodge){const s=P.skillOf('dodge');if(s&&(h.cds[s.id]??0)<=0)I.ed.add('skill')}
  if(S.sw&&P.switchCd<=0){if(h.hp/h.maxHp<.3){const b=P.heroes.map((x,i)=>[x.alive&&i!==P.idx?x.hp/x.maxHp:-1,i]).sort((a,b)=>b[0]-a[0])[0];if(b[0]>h.hp/h.maxHp+.1)I.ed.add('switch'+b[1])}
   else if(g.time-(S.lastSw??-99)>6){S.lastSw=g.time;I.ed.add('switch')}}
 }
 return I}
let I=null;
S.install=()=>{const g=G(),inp=g.input;Object.defineProperty(inp,'move',{configurable:true,get:()=>I?I.mv:{x:0,y:0}});inp.pressed=a=>I?I.ed.delete(a):false;inp.held=a=>I?I.hd.has(a):false;
 if(!S.hk){S.hk=1;const P=g.party,ah=P.applyHurt.bind(P);P.applyHurt=(d,o)=>{S.dmgTaken+=d;return ah(d,o)};const tu=P.tryUlt.bind(P);P.tryUlt=(b)=>{const c=P.cast;tu(b);if(P.cast&&P.cast!==c){const k=(P.cast.bond?'bond:':'ult:')+P.cast.ult.id;S.used[k]=(S.used[k]??0)+1}};const rs=P.runSkill.bind(P);P.runSkill=(s,h,e)=>{S.used[s.id]=(S.used[s.id]??0)+1;return rs(s,h,e)};
 g.renderer.render=()=>{}}};
S.t=0;S.idle=false;
window.__run=(sec,until)=>{const g=G();S.install();sim=true;const dt=1/60,end=vt+sec;let n=0;
 try{while(vt<end){vt+=dt;S.t=vt;n++;for(const x of q.filter(x=>x.at<=vt)){q.splice(q.indexOf(x),1);x.f()}
  g.pres.update(dt);if(g.phase!=='combat'||!g.stage){break}if(g.storyOn||g.paused||g.kaijuOn)break;
  let d=dt;if(g.pres.cutActive)d=0;else if(g.pres.hitstop>0){g.pres.hitstop-=dt;d=0}else if(g.slow.t>0){g.slow.t-=dt;d=dt*g.slow.scale}
  if(d>0){I=S.idle?{mv:{x:0,y:0},ed:new Set(),hd:new Set()}:think(g);g.step(d);I=null}
  if(until&&until(g))break;}}
 finally{sim=false;for(const x of q){real(x.f,0)}q=[]}
 return vt};
S.vt=()=>vt;
})();
