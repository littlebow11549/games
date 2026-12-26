// EW-FOUR.3 • 帝江真身. Shape and colour reference: endless_war_duel_dijiang.
// Swept volumes share an indexed buffer per joint. No camera-facing geometry.
import * as T from 'three';

const {PI, sin, cos, pow, abs, min, max} = Math;
const tau = PI * 2, V = (x,y,z) => new T.Vector3(x,y,z);
const c = n => new T.Color(n);
const pale=0xffe7a5, gold=0xffbe4d, dark=0x944622;

// Tileable filaments: two crossing sets of incandescent fissures on finer fibres.
function plasma() {
  const n=256, data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=tau*(i%n)/n,y=tau*(i>>8)/n;
    const s=x+.18*sin(y+2*x)+.04*sin(7*y-9*x)+.015*sin(31*y+7*x);
    const a=pow(abs(cos(3*s+2*y)),12), b=pow(abs(cos(4*s-3*y)),21);
    const f=min(1,.16+.81*(a+b)+.11*sin(s*34+y*2)+.09*sin(61*s-9*y)+.055*sin(x*57+y*29));
    data.set([255*f**.65,255*f,255*(f*.89+.11),255],i*4);
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
class Surface {
  constructor() {this.v=[]; this.uv=[]; this.colors=[]; this.tris=[];}
  point(x,y,z,col,u=0,v=0){
    const a=col.isColor?col:c(col);
    this.colors.push(a.r,a.g,a.b);this.uv.push(u,v);
    return this.v.push(x,y,z)/3-1;
  }
  finish(target,material){
    if(!this.v.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.v,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.tris);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.name=target.name+' / '+material.name;
    target.add(mesh);
  }
  grid(m,n,fn) {
    const k=this.v.length/3;
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      fn(i/m,j/n,i,j);
      const a=k+i*(n+1)+j,b=a+n+1;
      if(i<m&&j<n)this.tris.push(a,a+1,b,b,a+1,b+1);
    }
  }
  sweep(path,width,color,steps=9,sides=7,flatten=1,twist=0){
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
    let p,normal,binormal,r;
    this.grid(steps,sides,(t,u,i,j)=>{
      if(!j){
        const tangent=curve.getTangent(t);
        p=curve.getPoint(t);
        normal=V(-tangent.y,tangent.x,0).normalize();
        if(normal.lengthSq()<.0001)normal.set(1,0,0);
        binormal=tangent.cross(normal).normalize();
        r=typeof width==='number'?width:width(t);
      }
      const a=tau*u+twist*t;
      const v=p.clone().addScaledVector(normal,cos(a)*r).addScaledVector(binormal,sin(a)*r*flatten);
      this.point(v.x,v.y,v.z,typeof color==='function'?color(t,u):color,u,t);
    });
  }
  line(a,b,r,color=gold,n=5) {this.sweep([a,b],r,color,1,n);}
  // Faceted closed jewel with an alternating dark/light pavilion.
  gem(origin,axis,h,w,d,colors){
    const [x,y,z]=origin, a=sin(axis), b=cos(axis);
    const pt=(i,r,p)=>[x+r*(a*h*cos(i)+b*w*sin(i)),y+r*(b*h*cos(i)-a*w*sin(i)),z+p*d];
    const face=(a,b,c,col)=>this.tris.push(this.point(...a,col),this.point(...b,col),this.point(...c,col));
    for(let j=0;j<8;j++){
      const i=j*PI/4,p=pt(i,1,0),q=pt(i+PI/4,1,0),m=pt(i,.52,.77),n=pt(i+PI/4,.52,.77);
      const color=k=>colors[(j+k)%colors.length];
      face(m,p,q,color(2)); face(m,q,n,color(4)); face(m,n,pt(0,0,1),color(1));
      face(q,p,pt(0,0,-1),color(0));
    }
  }
}
const azur=[0xb8fdff,0x1e4ed4,0xd6b6ff,0x402488,0x111342,0x36ccff,0x3e54c4,0x211651];
const sun=[gold,pale,dark,0xd18538,0x652903,0xffedba];
function gradient(stops,t) {
  const x=min(.9999,max(0,t))*(stops.length-1),i=Math.floor(x);
  return c(stops[i]).lerp(c(stops[i+1]),x-i);
}
const ember=[0x110824,0x200936,0x580d56,0x9b094e,0xd41534,0xff4105,0xff9504,0xfffb9f];
const ice=[0x071133,0x171041,0x411a90,0x6725a7,0x294cff,0x189eff,0x81ffff];

// Curved fins over a thicker vortex. Positive chill introduces an icy tip.
function plume(mesh,path,r,heat,chill=0,steps=11,flat=.74,swirl=.17){
  const tint=(t,u)=>{
    const bar=.5+.5*cos(tau*(2*u-.49+swirl*1.5*t));
    const f=heat*(.23+.74*bar+.09*sin(t*8))+.24*pow(t,4);
    return gradient(ember,f).lerp(gradient(ice,f+.206*t),T.MathUtils.smoothstep(t*chill,.36,.74)).multiplyScalar(1.52);
  };
  const thick=t=>r*(.56*(1-t)+.65*pow(max(0,sin(PI*t)),1.02))*(1-.22*t);
  mesh.sweep(path,thick,tint,steps,8,flat,swirl);
}

function dial(m,gem){
  // A shattered clock. The divisions and open sections are intentional.
  const polar=(a,r,z=0)=>[r*sin(a),r*cos(a),z];
  const symbols=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  const rims=[[2.13,.038,dark],[2.17,.02,pale],[2.74,.038,gold],[2.81,.083,dark],[2.89,.025,gold],[3.30,.072,dark],[3.39,.027,pale]];
  for(let i=0;i<12;i++){
    if(i>=5 && i<=7) continue;
    const a=i*tau/12,z=.07*sin(9*i);
    for(const [r,w,col] of rims){
      const arc=Array.from({length:5},(_,j)=>polar(a+(j-2)*(.12-.009*cos(i*4)),r,z));
      m.sweep(arc,w,col,4,5);
    }
    // Split hour markers in gilded Roman capitals.
    const sym=symbols[i];
    for(let j=0;j<sym.length;j++){
      const u=a+(j-(sym.length-1)/2)*.067;
      const serif=(r,sign)=>polar(u+sign*.026,r,z+.025);
      for(const r of [2.89,3.3])m.line(serif(r,-1),serif(r,1),.018,pale,4);
      if(sym[j]==='I')m.line(serif(2.9,0),serif(3.3,0),.03,gold);
      else {
        m.line(serif(2.9,sym[j]==='V'?0:-1),serif(3.3,1),.026,pale);
        m.line(serif(2.9,sym[j]==='V'?0:1),serif(3.3,-1),.026,gold);
      }
    }
    m.line(polar(a+.245,2.1),polar(a+.245,3.43),.027,gold);
    m.gem(polar(a+.245,3.48),a+.245,.27,.083,.08,sun);
    if(i%3!==0)gem.gem(polar(a-.25,3.50,.23),a-.18,.65,.153,.13,azur);
    if(i%3===0){
      m.gem(polar(a,3.48,.04),a,.44,.09,.12,sun);
      m.gem(polar(a,3.42,.09),a+PI/2,.22,.053,.058,sun);
    }
    gem.gem(polar(a+.18,2.25,.11),a+.09,.23,.057,.08,azur);
  }
}
function collar(m){
  const polar=(a,r,y)=>[r*sin(a),y,r*cos(a)];
  for(const [r,y,w,col] of [[1.37,0,.131,dark],[1.47,-.09,.026,pale],[1.47,.09,.026,gold],[1.43,0,.048,0xff7d25]]){
    const a=Array.from({length:49},(_,j)=>polar(tau*j/48,r,y));
    m.sweep(a,w,col,48,6);
  }
  for(let j=0;j<32;j++){
    const a=j*tau/32;
    m.sweep([polar(a,1.471,0),polar(a+.05,1.465,.056),polar(a+.1,1.471,0),polar(a+.15,1.465,-.056),polar(a+.20,1.471,0)],.017,pale,4,4);
    if(j%4===0){
      const o=polar(a,1.5,0);
      m.gem(o,0,.30,.10,.106,sun);m.gem(o,PI/2,.2,.06,.16,sun);
    }
  }
}
function chime(m){
  m.line([0,0,0],[0,-.24,0],.023,pale);
  const profile=[[.00,-.105,dark],[.065,-.12,gold],[.086,-.165,dark],[.10,-.178,pale],[.098,-.2,gold],[.15,-.363,dark],[.168,-.38,pale],[.183,-.421,dark],[.188,-.441,gold],[.165,-.442,pale],[.145,-.394,0x441913],[.02,-.18,0x2c1018]];
  m.grid(profile.length-1,12,(_,u,i,j)=>{
    const [r,y,col]=profile[i];m.point(r*sin(tau*u),y,r*cos(tau*u),i===5&&j%2?gold:col);
  });
  m.gem([0,-.46,0],0,.065,.043,.054,sun);
}

function wing(m,f,s,upper){
  // Leading edge, then primary flight feathers and two layers of shorter coverts.
  const q=upper?1:-1;
  const to=(x,y,z)=>[s*x,q*y*(upper?1:.91),z];
  for(let i=0;i<11;i++){
    const u=i/10;
    const x=2.37+1.06*sin(.14+u*3.34)-.24*u+.16*sin(i*4.3),y=3.12-2.82*u+.15*sin(i*5.3);
    const z=-.92+.51*sin(PI*u);
    const path=[
      to(.33*u,-.16*u,.08),
      to(.48+x*.19,.36+y*.12-.81*u,z*.4),
      to(x*.81,y*.58-.44*u,z+.22*sin(i*2.21)),
      to(x-.08+.21*sin(PI*u),y*.83,z+.08),
      to(x-.47+.82*u,y,z+.62)
    ];
    plume(f,path,.314-.116*u,.611+.21*sin(u*18),1.16,12,.63,.22);
    if(i%2===0){
      const ray=path.map(([x,y,z],k)=>[x+s*.12*sin(k*1.7),y+.092*q*sin(k*1.82+i),z+.151]);
      f.sweep(ray,t=>.031*sin(t*PI),t=>gradient([0xff8233,0xffeda3,0xff3059,0x8766ff,0x2fcdff,0xdffaff],t).multiplyScalar(3.2),12,3);
    }
    const covert=(t,j)=>path.map(([x,y,z],k)=>[
      x*t+s*(.046*j+.38*(k===4)),y*t+.092*q*sin(k+j)-.1*q*j,z*t+.104+.097*j+.06*sin(j+k)]);
    plume(f,covert(.694+.086*sin(i*4),1),.185,.622+.21*sin(i*1.82),.21,9,.68,-.34);
    plume(f,covert(.47+.097*sin(i*2),2),.108+.063*cos(u*2),1.09-.47*u,0,7,.53,.07);
  }
  const bend=[to(-.07,0,.27),to(.30,.18,.37),to(.67,.28,.36),to(1,.72,.25),to(1.35,1.06,.16)];
  plume(f,bend,.23,1.08,0,9,.74,-.36);
  m.sweep([to(-.26,.13,.22),to(.21,-.23,.52),to(.58,.14,.65),to(.97,.22,.58)],t=>.1*(1-t),gold,9);
  m.gem(to(.16,-.16,.55),s*q*.6,.18,.088,.132,sun);
}
function crown(f,s){
  const S=(x,y,z)=>[s*x,y,z];
  const tips=s===1?
    [[.74,2.04,-.15],[1.01,1.62,.14],[1.4,1.24,.28],[1.91,.67,.18],[1.79,-.04,.13],[1.39,-.42,-.06]]:
    [[.35,2.14,-.18],[.76,1.77,.08],[1.44,1.21,.15],[1.79,.6,.17],[1.66,-.06,.17],[1.50,-.38,.01]];
  for(let i=0;i<tips.length;i++){
    const [x,y,z]=tips[i],h=i/5;
    const path=[S(.21,-.96,.27),S(.67,-.07-h*.96,.61),S(x*.66,y*.67,.23),S(x+.21-.38*h,y-.23,z),S(x-.2*sin(i+1),y+.171,z+.19)];
    const fringe=path.map(([a,b,z],k)=>[a+.12*s*sin(k+i),b+.08*k,z+.31]);
    f.sweep(fringe,t=>.028*sin(PI*t),t=>gradient([0xe70731,0xffce4c,0xff2d66,0xff8dee],t).multiplyScalar(2.43),12,3);
    plume(f,path,.363-.092*h,.68-.23*cos(i*2),0,12,.89,.42);
    plume(f,path.map(([a,b,z])=>[.78*a,b*.83,z+.208]),.155,.76+.21*cos(i*5),0,10,.8,-.18);
  }
}
function torso(f){
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    const path=[[.3,-2.44,-.38],[.92,-1.38,.12],[1.03,-.94,.62],[1.07,.05,1.21],[.65,.94,1.72],[.42,1.52,1.17]].map(([r,y,o])=>[sin(a+o)*r,y,cos(a+o)*r*.83]);
    plume(f,path,.45,.533+.21*cos(i*5),0,14,.92);
  }
  plume(f,[[.34,-1,.04],[-.32,-.52,.03],[0,.32,-.01],[.24,1.3,.03],[-.04,1.97,.11],[.43,2.13,.03]],.48,1.1,0,16);
  plume(f,[[.61,-2.37,.48],[-.03,-1.81,1.09],[-.42,-1.35,1.02],[.31,-.93,1],[1.38,-.25,.67],[1.94,-.32,0]],.29,1.0,0,15,.78,-.32);
  plume(f,[[.36,-1.98,.71],[-.04,-1.6,1.26],[-.52,-.76,1.21],[-1.56,-.29,.72],[-1.9,.1,.16]],.112,1.14,0,10,.71,.2);
}
function mirror(m,g){
  // A double-ended faceted lozenge. Pillars of the clock show as streaks
  // broken up by the different cuts of the crystal.
  const ring=[[0,1.14],[.36,.55],[.574,.05],[.34,-.54],[0,-1.14],[-.37,-.52],[-.58,0],[-.34,.61]];
  const at=(i,r,z)=>[r*ring[i%8][0],r*ring[i%8][1],z];
  const colors=[0x152964,0x71c4ff,0xede6ff,0x151036,0x3c78cd,0x958ed7,0x383e94,0x2c1555,0xa6f5ff];
  for(let i=0;i<8;i++){
    m.line(at(i,1,.02),at(i+1,1,.02),.033,pale);
    for(const s of [-1,1]){
      const pt=(v,u)=>g.point(...v,colors[(u+i*3)%colors.length]);
      const a=at(i,1,0),b=at(i+1,1,0),c=at(i,.77,s*.16),d=at(i+1,.77,s*.16),e=at(i,.42,s*.31),k=at(i+1,.42,s*.31),o=[0,0,s*.39];
      g.tris.push(pt(a,0),pt(b,1),pt(c,5),pt(b,5),pt(c,2),pt(d,7),pt(c,3),pt(d,1),pt(e,7),pt(e,2),pt(k,8),pt(d,2),pt(k,3),pt(e,5),g.point(...o,0xc5ffff));
      if(s>0){
        g.sweep([o,e,a],t=>.022*(1-t),0x8cf8ff,4,4);
        g.line(c,d,.007,0xd4f5ff,3);
      }
    }
  }
}
function leg(f,j,s){
  const end=[1.26,2.41,3.37][j],y=[-2.68,-2.32,-1.84][j];
  const z=[1.18,.37,-.8][j],l=.27-.006*j;
  const points=Array.from({length:19},(_,i)=>{
    const t=i/18,beat=sin(t*PI*3.65-.12)*sin(t*PI)**.45;
    return [s*(end*t+.15*j+beat*l), y*t+.13*j*beat,z*t+.12*sin(t*PI*2.1)];
  });
  f.sweep(points,t=>.362-.246*t,(t,u)=>gradient(ember,.22+.78*pow(.5+.5*cos(tau*(2*u+.25*t-.45)),1.6)),24,10);
  for(let k=0;k<4;k++){
    const a=k*PI/2;
    const path=points.map(([x,y,z],i)=>{
      const r=(.307-.012*i);
      return [x+r*sin(a+i*.18),y+.058*cos(a+i*.17),z+r*cos(a+i*.18)];
    });
    plume(f,path,.114,.58+.35*sin(a+.42),0,18,.76,-.52);
  }
  for(let a=-1;a<=1;a+=2){
    const trail=points.map(([x,y,z],i)=>[x+.12*a*sin(.56*i+1),y+.06*a*cos(.63*i),z+.35-.0128*i]);
    f.sweep(trail,t=>.007+.008*sin(PI*t),t=>gradient([0xdf1009,0xff5406,0xffba65,0xff271d],t).multiplyScalar(2.1),22,3);
  }
  return points[18];
}
function talons(m){
  m.sweep([[0,.16,0],[0,.04,.023],[0,-.082,.082],[0,-.19,.17]],t=>.129+.033*sin(t*PI),t=>t>.68?pale:dark,7,9);
  for(let i=-1;i<=1;i++){
    const a=[.121*i,-.107+.02*abs(i),.13];
    m.gem(a,.39*i,.262,.104,.158,sun);
    const bend=[[.082*i,-.166,.21],[.179*i,-.262,.33],[.217*i,-.442,.4],[.252*i,-.590+.042*abs(i),.302]];
    m.sweep(bend,t=>.096*pow(1-t,.69),t=>gradient([dark,gold,pale,dark,gold],t),7,7);
  }
}

export function create(){
  const root=new T.Group();
  root.name='Dijiang / 帝江真身';
  const fibres=plasma();
  const side=T.DoubleSide,vertexColors=true;
  const gilt=new T.MeshPhongMaterial({name:'Engraved brass',vertexColors,side,shininess:41,specular:0xe6cb98,emissive:0x291100});
  const heat=new T.MeshBasicMaterial({name:'Phoenix fire',vertexColors,side,map:fibres,toneMapped:false});
  const glaze=new T.MeshBasicMaterial({name:'Cut sapphire',vertexColors,side,toneMapped:false});
  const limb=(parent,name,x,y,z,shape)=>{
    const a=new T.Group();a.name=name;
    a.position.set(x,y,z); parent.add(a);
    if(shape){
      const metal=new Surface(),fire=new Surface(),jewels=new Surface();
      shape(metal,fire,jewels);
      metal.finish(a,gilt);fire.finish(a,heat);jewels.finish(a,glaze);
    }
    return a;
  };
  const frame=limb(root,'Float',0,0,0);
  frame.scale.setScalar(.96);
  const clock=limb(frame,'Broken zodiac',0,5.67,-1.36,(m,_,g)=>dial(m,g));
  const core=limb(frame,'Vortex',0,5.79,0,(_,f)=>torso(f));
  limb(core,'Coronet',0,0,.76,(m,f)=>{
    for(const s of [-1,1]){
      const path=[[0,-1.09,.32],[s*.366,-.53,.36],[s*.67,.28,.26],[s*.52,.84,.21],[s*.18,1.32,.02]];
      plume(f,path,.266,.76,0,10,1.13);
      for(let i=0;i<4;i++){
        const y=-.83+i*.39;
        const x=.21+.3*sin(i*.72);
        plume(f,[[s*x,y,.42],[s*(x+.21),y+.3,.5],[s*(x+.4),y+.45,.431],[s*(x+.33),y+.94,.29]],.111,1,0,8);
      }
    }
  });
  const face=limb(core,'Mirror',0,.057,1.32,(m,_,g)=>mirror(m,g));
  const nova=limb(face,'Mirror / heart',0,0,.396,(_,f,g)=>{
    for(let i=0;i<6;i++)g.gem([0,0,.008*i],i*PI/6,.33+.21*(i%2),.024,.009,[0xcbffff,0x41dfff,0xeeffff]);
    g.gem([0,0,.039],0,.099,.114,.07,[0xe3ffff,0xffffff]);
  });
  const belt=limb(frame,'Girdle',0,4.17,0,collar);
  const chimes=[],wings=[],feet=[],crests=[];
  for(let i=0;i<10;i++){
    const a=(i+.5)*tau/10;
    const bell=limb(belt,'Chime '+i,sin(a)*1.49,-.06,cos(a)*1.49,chime);
    chimes.push(bell);
  }
  for(const s of [-1,1]){
    const crest=limb(core,'Plume '+s,0,-.05,-.08,(_,f)=>crown(f,s));
    crests.push({s,crest});
    for(const top of [false,true]){
      const arm=limb(frame,(top?'Primary ':'Secondary ')+s,1.17*s,top?6.12:5.08,top?-.45:-.18,(m,f)=>wing(m,f,s,top));
      wings.push({arm,top,s});
    }
    for(let i=0;i<3;i++){
      let tip;
      const thigh=limb(frame,'Limb '+s+' '+i,.142*i*s,3.58+.06*i,-.13*i,(_,f)=>{ tip=leg(f,i,s); });
      const hand=limb(thigh,'Claws',...tip,talons);
      hand.scale.setScalar(1.18);
      feet.push({thigh,hand,i,s});
    }
  }
  function animate({t=0,move=0,wind=0,hit=0,recover=0,hurt=0,down=0,still=false,id=''}={}){
    // Direct pose weights keep all effects seekable, including multi-strike cues.
    const live=still?0:1-down;
    const phase=still?0:t;
    const wave=sin(phase*2.51)*live;
    const flare=/wings|chaos|ult|big/.test(id);
    const stomp=/small|trample/.test(id);
    const strike=/bell/.test(id);
    const rewind=/rewind|mirror/.test(id);
    const surge=flare?hit:hit*.42;
    const charge=wind*(flare?1:.61);
    const lunge=hit*(stomp?.49:flare?.23:.17);
    frame.position.set(.039*wave, .355+.12*wave+.42*charge-.155*hit+.13*recover+down*.18,lunge-.22*wind-.19*hurt);
    frame.rotation.y=.04*wave+.14*hurt-.064*charge;
    clock.rotation.z=phase*.123+charge*.24-hit*.26+down*.62+(rewind?wind*1.1-hit*1.7:0);
    clock.position.z=-1.36-.34*charge+.21*hit;
    clock.scale.setScalar(1+.09*surge-.055*charge-.29*down);
    core.position.y=5.79+.036*wave-.16*hit-.29*down;
    core.rotation.set(-.086*wind+.094*hit-.17*hurt+.51*down,.063*wave+.06*hit,.104*hurt-.04*wave);
    core.scale.setScalar(1+.057*surge+.02*wave-.025*charge-.28*down);
    face.rotation.set(-.08-.10*charge+.19*hit,.068*wave,-.205+.013*wave+.10*hurt+(rewind?.49*wind-.36*hit:0));
    face.position.z=1.32+.032*wave+.15*charge+.13*hit;
    nova.scale.setScalar(max(.04,.91+.13*wave+.62*wind+1.54*hit-.81*down));
    nova.rotation.z=.33*phase+2*hit;
    for(const {s,crest} of crests){
      crest.rotation.set(.05*wave,s*(.062*wave-.18*hit),s*(.083*wave-.175*surge+.16*charge));
    }
    belt.rotation.set(.182+.032*wave+.13*wind-.084*hit,.119*live*sin(phase*1.13)+wind*.23-hit*.246,.041*wave+.26*hurt);
    for(let i=0;i<chimes.length;i++){
      const a=(i+.5)*tau/10, b=.12+.06*live*sin(phase*3.1+i)+.21*wind+(strike?.95:.43)*hit-.28*recover;
      chimes[i].rotation.set(-b,a+.07*wave,0,'YXZ');
    }
    for(const {arm,s,top} of wings){
      const q=top?1:-1;
      const beat=sin(phase*3.46+(top?0:-.86))*live;
      arm.rotation.set(-q*(.076*beat+.18*charge-.22*surge),s*(.17*beat+.33*charge-.63*surge+.18*recover+.13*hurt-.99*down),s*(q*(.05*beat+.106*charge-.14*surge)-.12*move-.176*hurt-(top?.84:.10)*down),'YXZ');
      arm.scale.setScalar(1-.34*down+.07*surge);
    }
    for(const {thigh,hand,i,s} of feet){
      const pulse=live*sin(phase*3.56+i*.81+s*.46),step=move*live*sin(phase*6+i*1.72+s*1.57);
      const lift=wind*(stomp?.32:.14)+.32*down+.044*pulse+.075*step;
      thigh.rotation.set(-lift-(stomp?.27:.06)*hit+.076*recover,s*(.054*pulse+.091*step-.09*hit),s*(lift*.67-.071*hurt+.06*hit));
      hand.rotation.set(-.08+.2*step-.44*wind+.25*hit,s*(.16+i*.13),s*(.07*pulse+.225*i+.14*charge));
    }
    fibres.offset.y=-(.36*phase)*live-.08*wind-.23*hit;
    heat.color.setScalar((1+.14*wave+.19*wind+.61*hit+.48*hurt)*(1-.69*down));
    glaze.color.setScalar((1+.36*wind+.81*hit)*(1-.72*down));
  }
  animate({});
  return {root,animate};
}
