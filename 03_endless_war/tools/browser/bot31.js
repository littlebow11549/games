// in-page: virtual clock runner + bot. window.__run(maxVirtualSec, untilExpr)
(()=>{
const real=window.setTimeout.bind(window);let q=[],vt=0,sim=false,vid=1e9;
window.setTimeout=(f,ms=0,...a)=>{if(!sim)return real(f,ms,...a);q.push({at:vt+ms/1000,f:()=>f(...a),id:++vid});return vid};
const rc=window.clearTimeout.bind(window);window.clearTimeout=i=>{if(i>1e9)q=q.filter(x=>x.id!==i);else rc(i)};
const G=()=>window.__G;const S=window.__bot={avoid:.6,sw:true,ult:true,bond:true,log:[],dmgTaken:0,dealt:{},used:{}};
let r=12345;const rnd=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff;S.seed=x=>r=x;
let decided=new WeakMap(),tgt=null;
function think(g){const P=g.party,h=P.active,I={mv:{x:0,y:0},ed:new Set(),hd:new Set()};
 if(S.holding){I.hd.add('interact');return I}
 const st=g.stage;let foes=g.foes.filter(f=>!f.dead&&!f.down&&!f.invuln);
 const near=foes.filter(f=>!f.def.isProp||foes.every(x=>x.def.isProp)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];
 // dodge about-to-land attacks with prob avoid
 for(const f of g.foes){if(f.dead||f.state!=='windup'||!f.atk)continue;if(f.t<.14&&f.t>0){const k=f.atk.id+':'+Math.round((g.time+f.t)*10);if(decided.get(f)!==k){decided.set(f,k);const d=Math.hypot(f.x-h.x,f.z-h.z);if(d<8&&rnd()<S.avoid)I.ed.add('dodge')}}}
 if(st.awakenFoe){const b=st.awakenFoe;const d=Math.hypot(b.x-h.x,b.z-h.z);if(d>b.radius+1.8)I.mv={x:(b.x-h.x)/d,y:-(b.z-h.z)/d};else I.hd.add('interact');return I}
 const T=st.tides,rm=st.activeRoom,c=T&&T.data.controls[rm?.id];
 // storm hazards
 // 5-2: step behind a pillar or roll through the gaze.
 if(T?.beam?.state==='move'&&rm?.id==='midW'&&Math.abs(h.z-T.beam.z)<2.2)I.ed.add('dodge');
 if(T&&T.strikes){const k=T.strikes.find(k=>k.t<.95&&Math.hypot(h.x-k.p.x,h.z-k.p.z)<k.cfg.r+.5);if(k){let dx=h.x-k.p.x,dz=h.z-k.p.z,d=Math.hypot(dx,dz);if(d<.1){dx=1;d=1}I.mv={x:dx/d,y:-dz/d};if(k.t<.25)I.ed.add('dodge');I.hd.add('attack');return I}
  if(rm?.id==='track'&&(T.train.warn>0||T.train.t<2.5)&&Math.abs(h.x-105)<3){I.mv={x:h.x<105?-1:1,y:0};I.hd.add('attack');return I}
  if(rm?.id==='bridge'&&st.sealed&&(T.gust.warn||T.gust.blow)&&Math.abs(h.x-20)>2){I.mv={x:h.x>20?-1:1,y:0};I.hd.add('attack');return I}
  if(rm?.id==='mill'&&T.sweep&&T.sweep.t<.9&&Math.abs(h.z-T.sweep.z)<2.6){I.mv={x:0,y:h.z>T.sweep.z?-1:1};I.hd.add('attack');return I}
  if(rm?.id==='platform'&&st.sealed&&h.z>T.frontZ-1){I.mv={x:0,y:1};I.hd.add('attack');return I}
  if(rm?.id==='secret'&&T.cabin!=null){const t=T.caseOpen&&T.shard.got?{x:16,z:83}:{x:5,z:T.caseOpen?78:79.6};const pts=T.caseOpen&&T.shard.got&&h.x<9.5&&Math.abs(h.z-78)>.4?{x:h.x,z:78}:T.caseOpen&&T.shard.got&&h.x<11.8?{x:12,z:78}:t;const d=Math.hypot(pts.x-h.x,pts.z-h.z);if(d>.5)I.mv={x:(pts.x-h.x)/d,y:-(pts.z-h.z)/d};else if(!T.caseOpen)I.hd.add('interact');return I}
 }
 if(S.nav?.length&&(!st.sealed||S.job)&&!(T&&T.ride>0)){const p=S.nav[0],d=Math.hypot(p.x-h.x,p.z-h.z);if(d<.55){S.nav.shift();return I}
  let mx=(p.x-h.x)/d,mz=(p.z-h.z)/d;const b=T?.blocks?.find(b=>{const bx=b.x-h.x,bz=b.z-h.z,al=bx*mx+bz*mz;return al>0&&al<2.5&&Math.abs(bx*mz-bz*mx)<b.r+.6});if(b){const s=((b.x-h.x)*mz-(b.z-h.z)*mx)>0?1:-1;const nx=mx-s*mz*1.2*1,nz=mz+s*mx*1.2;const n=Math.hypot(nx,nz);mx=nx/n;mz=nz/n}
  I.mv={x:mx,y:-mz};return I}
 if(c&&st.sealed&&T.blocked(rm)&&!T.drainLeft&&(!near||S.t%2<1.9)){const d=Math.hypot(c.x-h.x,c.z-h.z);if(d>1.8)I.mv={x:(c.x-h.x)/d,y:-(c.z-h.z)/d};else I.hd.add('interact');I.hd.add('attack');return I}
 if(T&&rm?.id==='lighthouse'&&st.sealed){const e=T.data.escort,d=Math.hypot(e.x-h.x,e.z-h.z);if(T.hazard&&d>1.5){I.mv={x:(e.x-h.x)/d,y:-(e.z-h.z)/d};I.hd.add('attack');return I}}
 if(near){const d=Math.hypot(near.x-h.x,near.z-h.z)-near.radius,A=h.def.attack.hits[0];const reach=A.projectile?A.projectile.range*.6:(A.hitbox.r??A.hitbox.len)*.8;
  // A raised shield: circle to the flank instead of trading blows with it.
  if(near.parry?.({dir:{x:near.x-h.x,z:near.z-h.z}})&&d<reach+2.2&&S.t%5<3.6){const side=(near.face.x*(h.z-near.z)-near.face.z*(h.x-near.x))>=0?1:-1,ux=(h.x-near.x)/(d+near.radius),uz=(h.z-near.z)/(d+near.radius);I.mv={x:-uz*side-ux*.25*(d>1?1:0),y:-(ux*side-uz*.25*(d>1?1:0))};return I}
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
