// AR-103 | The 5-2 encounter in master preview. All pose data is local to
// the visual rig. Cooldowns, telegraphs, movement and hit tests stay in Foe.
import * as T from 'three';
import { Shell, sculpt } from './zhulong-studio.js';
import { atelierCurves, atelierSection, hookBands, atelierMane, flowHair } from './zhulong-atelier.js';

const { sin, cos, PI, min, max, exp } = Math;
const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const smooth = T.MathUtils.smoothstep;
const amber = 0xffce77, dark = 0x281320, red = 0xca222b;
const joints = 42, collar = 38, rise = 28;

// A single sweep from tail to skull. The last fourteen frames are the neck.
// Weight by path position instead of height so stacked coils move independently.
function masterCurves() {
  const points = [];
  for (let i=0;i<=48;i++) {
    const t=i/48, a=2.4-12.7*t, r=2.62-.92*t;
    points.push(v(cos(a)*r,.35+.37*smooth(t,0,.13)+1.63*t,sin(a)*r));
  }
  points.push(v(1.44,2.5,.68),v(1.45,2.56,-.37),v(.69,2.52,-.68),v(.08,2.52,.13),v(0,2.8,.73));
  const coil=new T.CatmullRomCurve3(points);
  const neck=new T.CatmullRomCurve3([points.at(-1),v(0,3.75,1),v(0,5.44,.42),v(0,6.7,.05),v(0,7.88,.29)]);
  return {coil,neck};
}
function spine(keep, mat, atelier) {
  const {coil,neck}=atelier ? atelierCurves() : masterCurves();
  const shell=new Shell(), ids=[], weights=[];
  const frames=[], rows=112, sides=18, bend=92;
  for (let j=0;j<=rows*2;j++) {
    const a=j/2, upper=a>=bend, u=upper?(a-bend)/(rows-bend):a/bend;
    const spline=upper?neck:coil, p=spline.getPointAt(u), d=spline.getTangentAt(u);
    // Parallel transport the underbelly round the inside of the final coil.
    let x,z,r;
    if(atelier){
      ({x,z}=atelierSection(d,u,upper,p.y));
      r=1;
    } else {
    x=v().crossVectors(d,v(0,-1,0)).normalize();
    if (a>bend-5) x.lerp(v(1,0,0),smooth(a,bend-5,bend)).normalize();
    z=v().crossVectors(x,d).normalize();
    x.crossVectors(d,z).normalize();
    r=upper ? .81-.37*u : .79*min(1,u*7+.035)+.042*sin(PI*u);
    }
    const index=upper?rise+u*(joints-rise):rise*u;
    const joint=min(joints-1,Math.floor(index)), b=index-joint;
    const sample=(angle,lift)=>p.clone().addScaledVector(x,sin(angle)*r*lift)
      .addScaledVector(z,cos(angle)*r*lift);
    const frame=(angle,lift,color,position)=>{
      ids.push(joint,joint+1,0,0);
      weights.push(1-b,b,0,0);
      return shell.point(position??sample(angle,lift),color);
    };
    frame.sample=sample;
    frames.push(frame);
  }
  // Bed of lacquer, with an ivory belly and overlapping raised diamond plates.
  const plateStart=atelier ? 168 : bend*2;
  const redBed=new T.Color(atelier ? 0x62132b : 0x821524), bellyBed=new T.Color(0xa15640);
  const tile=new T.Color(0x99182b), bright=new T.Color(0xd6403b);
  const bone=new T.Color(0xffe2c5), copper=new T.Color(0xd48559);
  const gold=new T.Color(0xf6bd58), gleam=new T.Color(0xffe3a6);
  for(let j=0;j<frames.length;j++) for(let i=0;i<sides;i++) {
    const a=i*2*PI/sides, k=frames[j](a,1,cos(a)>.74?bellyBed:redBed);
    const l=j*sides+(i+1)%sides;
    if(j) shell.index.push(k-sides,l-sides,l,l,k,k-sides);
  }
  for (let j=1;j<rows*2;j+=2) for(let i=0;i<sides;i++) {
    const a=2*PI*(i+((j>>1)%2)*.5)/sides, w=PI/sides*1.045;
    const pale=cos(a)>.70;
    if (pale && j>=plateStart-3) continue;
    const tint=pale?bone:tile.clone().lerp(bright,.25+.28*cos(a*.8+j*.43)**2);
    const edge=pale?copper:tile, hi=pale?bone:bright;
    const k=frames[j](a,1.058,tint);
    for(const [row,offset,h,c] of [[j-1,0,1.048,hi],[j,-w,1.037,tint],[j+1,0,1.027,edge],[j,w,1.037,tint]]) {
      frames[row](a+offset,h,c);
    }
    for(let q=1;q<=4;q++)shell.index.push(k,k+q%4+1,k+q);
  }
  // Wide overlapping ventral plates, individually bevelled along the lower edge.
  for(let j=plateStart;j<=rows*2-2;j+=2) {
    for(let i=-6;i<=6;i++) {
      const a=i*.139, shade=bone.clone().lerp(copper,.51*Math.abs(i/6));
      const k=frames[j](a,1.106-.054*cos(a*2),shade);
      frames[j+1](a,1.115-.046*cos(a*2),shade);
      frames[j+2](a,1.059-.024*cos(a*2),copper);
      if(i>-6) shell.index.push(k-3,k,k+1,k+1,k-2,k-3,k-2,k+1,k+2,k+2,k-1,k-2);
    }
  }
  // Fine gold meander set on the outside of the scales. It inherits their skin weights.
  if (atelier) hookBands(shell,frames);
  else for(const start of [37,90,141]) {
    const step=[0,0,0,0,0,1,2,3,4,4,4,4,4,3,2,1,1,1,1,2,3,4,5,5,5,5,5];
    for(let i=0;i<step.length;i++) {
      const a=-PI/2-.19*step[i], j=start+i;
      const k=frames[j](a-.084,1.068,gold);
      frames[j](a+.084,1.068,gleam);
      if(i) shell.index.push(k-2,k-1,k+1,k+1,k,k-2);
    }
  }
  const geo=shell.mesh(keep,mat,'Spine').geometry;
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,mat);
  mesh.name='ZhulongSpine';
  const bones=[], rest=[];
  for(let i=0;i<=joints;i++) {
    const p=i<rise?coil.getPointAt(i/rise):neck.getPointAt((i-rise)/(joints-rise));
    const b=new T.Bone();
    b.position.copy(p); b.name='spine_'+i;
    mesh.add(b); bones.push(b);rest.push(p);
  }
  mesh.bind(keep(new T.Skeleton(bones)));
  mesh.boundingSphere=new T.Sphere(v(0,4,0),9);
  return {mesh,bones,rest};
}

function mane(keep,material) {
  const locks=[];
  for(const side of [-1,1]) for(let layer=0;layer<2;layer++) {
    const batch=new Shell();
    for(let i=0;i<12;i++){
      const a=i*.61+layer*1.2+side*.24;
      const spread=(1.15+.62*sin(a)+.22*layer+.17*side)*side;
      const trail=1.4+.94*sin(1.7*a)+layer*.4;
      const path=[[side*.06,.78+.1*cos(a),.34],[side*.59,1.06+.13*sin(a),.07],
        [side*(.78+.17*sin(a)),.73+.2*sin(a),-.51],
        [spread,.51+.41*cos(a),-1.25],[spread+side*.4,-.2+.45*cos(a),-trail],
        [spread+side*.17,-.91+.33*sin(a),-trail-.43],
        [spread+side*.45,-1.7+.85*sin(a),-trail-.85],
        [spread+side*(.96+.5*cos(a)),-1.36+.72*sin(a),-trail-1.37]];
      if(i>8) path.splice(2,6,[side*.72,.48,.03],[side*.86,-.26,.28],
        [side*(1.02+layer*.17),-.97,.04],[side*1.12,-1.53,-.38],[side*(.74+.2*layer),-2.08,.01]);
      const white=i===4||i===10&&layer===0;
      batch.strand(path,t=>.164*(.83+.38*sin(4.3*t+.22))*(1-t**4)+.002,
        white?0xb99896:layer?0x31141d:0x130e19,white?0xfff5e8:layer?0xff462a:red,23,5,.56);
    }
    const m=batch.mesh(keep,material,'Mane');
    locks.push({m,side,layer});
  }
  return locks;
}

function vestment(keep,mat,light) {
  const cloth=new Shell();
  for(const s of [-1,1]) {
    for(let i=0;i<5;i++) {
      const r=.52+i*.07;
      cloth.strand([[s*r,.96,-.21],[s*(r+.08),.73,.2],[s*(r+.24),.19,.51],
        [s*(r+.11),-.36,.66],[s*(r+.17),-1.13-i*.19,.43]],
        t=>.25*(.46+sin(3*t))*(1-t*t),i%2?0xcd9884:0xefe0cc,0xfff2df,12,6,.48);
    }
    cloth.strand([[s*.78,.54,.29],[s*.63,.07,.69],[s*.22,-.18,.79]],.057,0xbf6931,amber);
    cloth.oval(0x29a7b9,s*.73,-.82,.67,.102,.31,.105);
    cloth.oval(0xffdf90,s*.73,-.51,.67,.084,.10,.09);
  }
  cloth.oval(0x482029,0,-.14,.71,.34,.53,.27);
  for(const y of [.13,-.42])cloth.oval(amber,0,y,.95,.27,.064,.19);
  const lamp=new T.Mesh(keep(new T.OctahedronGeometry(.178,1)),light);
  lamp.position.set(0,-.14,1.0);lamp.scale.y=1.39;
  const group=cloth.mesh(keep,mat,'ZhulongMantle');group.add(lamp);
  return group;
}

export function zhulongMaster(keep, atelier=false) {
  const root=new T.Group(), head=new T.Group();
  root.name=atelier?'ZhulongAtelier':'ZhulongMaster'; head.name='ZhulongHead';
  // The original bust was 1.38x. Leave enough room to read the long neck
  // while keeping the eye line visible above the combat UI.
  head.scale.set(.81,.87,.82);
  const material=(roughness,metalness=0)=>keep(new T.MeshStandardMaterial({
    vertexColors:true,roughness,metalness,side:T.DoubleSide
  }));
  const hide=material(.48,.17), skin=material(.76), metal=material(.34,.36);
  const light=keep(new T.MeshBasicMaterial({color:amber,toneMapped:false}));
  const {mesh,bones,rest}=spine(keep,hide,atelier), cape=vestment(keep,skin,light);
  root.add(mesh,head,cape);
  const face=new Shell(), horns=new Shell();
  sculpt(face,horns,true);
  const hair=atelier ? atelierMane(keep,skin) : mane(keep,skin);
  for(const {m} of hair) head.add(m);
  head.add(face.mesh(keep,skin,'Face'),horns.mesh(keep,metal,'Antlers'));
  const eyes=[], brows=[];
  const iris=keep(new T.SphereGeometry(1,12,6));
  for(const s of [-1,1]){
    const eye=new T.Mesh(iris,light);
    eye.position.set(s*.303,.065,.749);eye.scale.set(.179,.046,.023);
    eye.rotation.order='YXZ';eye.rotation.set(0,s*.46,s*.21);
    eyes.push(eye);
    const line=new Shell();
    line.strand([[s*.066,.18,.818],[s*.332,.28,.734],[s*.61,.29,.508]],
      t=>.054*sin(.25+2.85*t),dark,dark);
    const brow=line.mesh(keep,skin,'Brow');
    brows.push(brow);
    head.add(eye,brow);
  }

  // Wind-up uses the actual telegraph clock. On release the head leads
  // the rib cage, the coiled tail and the loose mane catch up afterwards.
  let elapsed=0, launch=10, drop=0, last='chase', queueSize=0;
  const tangent=v(),axis=v();
  function animate(b,dt,time,night,still) {
    const state=b.state, wind=state==='windup', multi=state==='multi';
    // Foe.update precedes the art update. A single hit enters recovery on
    // contact. Multi-hit moves dequeue each strike, including the first
    // (at zero), and switch to recovery on the very last one.
    const queued=multi ? b.pending?.length ?? 0 : 0;
    const struck=(state==='recover' && (last==='windup'||last==='multi'))
      || (multi && last==='multi' && queued<queueSize);
    launch=struck ? 0 : launch+dt;
    if (b.down || wind || state==='chase') launch=10;
    elapsed+=dt;
    last=state;
    queueSize=queued;
    const amp=still ? .19 : 1, t=still?0:time;
    drop+=((b.down?1:0)-drop)*(1-exp(-dt*6));

    // Travel before the hit. For the second and third ambush strikes the
    // queue uses absolute offsets and b.t counts *down* from zero.
    const remaining=wind ? b.t : queued ? b.pending[0].at+b.t : Infinity;
    const gap=b.atk?.telegraph?.gap ?? .6;
    const span=wind ? b.w||1 : gap;
    const prep=1-smooth(remaining,span*.30,span*(wind ? 1 : .76));
    const thrust=1-smooth(remaining,0,min(.165,span*.25));
    const duration=multi ? gap*.61 : max(.34,(b.atk?.recover||.85)*.93);
    const retreat=1-smooth(launch,.054,duration);
    const charge=prep*(1-thrust)*(1-retreat)*(1-drop);
    const recoil=max(thrust,retreat)*(1-drop);
    const gaze=b.atk?.id==='zhulong_gaze', coil=b.atk?.id==='zhulong_coil';
    const diagonal=b.atk?.id==='zhulong_ambush';
    const side=multi && queued===2 ? 1 : -1;
    const yaw=amp*(.083*sin(t*1.38)+charge*(coil ? .69 : diagonal ? side*.54 : .21));
    const hit=amp*recoil, windup=amp*charge;
    const breath=still?0:sin(t*1.97)*(1-recoil);
    for(let i=0;i<=joints;i++){
      const p=bones[i].position, r=rest[i];
      p.copy(r);
      if(i<rise){
        const wave=sin(i*.69-t*2.37), w=sin(PI*i/rise)**2;
        const squeeze=w*amp*((still?0:wave*.029)-charge*.079+recoil*.088);
        p.x+=r.x*squeeze;
        p.z+=r.z*squeeze;
        p.y+=w*(.047*breath+.07*hit);
        continue;
      }
      const u=(i-rise)/(joints-rise), arc=sin(u*PI);
      const sweep=still?0:sin(t*1.64-u*2.3);
      const bend=smooth(launch+.106*u,0,.29)*(1-smooth(launch,.17,duration));
      p.x+=u*(sweep*.31+windup*(diagonal?side*1.5:coil?1.71:.51)+drop*.56)+arc*.26*breath;
      p.y+=u*(breath*.143+windup*.58-hit*(gaze ? .64 : 1.61)-drop*5.44)+arc*(.34*hit+.61*drop);
      p.z+=u*(.15*breath-windup*1.16+hit*(gaze?1.24:2.54)+drop*3.52)
        +arc*(windup*.79-amp*bend*.99-drop*1.22);
    }
    for(let i=0;i<=joints;i++){
      const lo=max(i-1,0), hi=min(i+1,joints);
      axis.subVectors(rest[hi],rest[lo]).normalize();
      tangent.subVectors(bones[hi].position,bones[lo].position).normalize();
      bones[i].quaternion.setFromUnitVectors(axis,tangent);
    }
    head.position.copy(bones[joints].position);
    head.rotation.set(-.57-.29*windup+.53*hit+.66*drop,yaw,-yaw*.30+drop*.32);
    cape.position.copy(bones[collar].position);
    cape.quaternion.copy(bones[collar].quaternion);
    if(atelier) flowHair(hair,dt,t,yaw,windup,hit,drop,still);
    else for(const {m,side,layer} of hair) {
      const swish=still?0:sin(t*2.45-layer*.84+side*.28);
      m.rotation.set(.044*swish+.14*windup-hit*(.33-layer*.07)-drop*.13,
        side*(swish*.072+.08*windup+.24*hit)-yaw*.21,.065*swish+.05*side*hit);
    }
    const blink=still?0:1-smooth(Math.abs((elapsed%4.1)-3.93),.013,.105);
    for(let i=0;i<eyes.length;i++) {
      const open=(1-blink)*(1-drop)*(1-night);
      eyes[i].scale.y=.003+open*(.05+.041*windup+.024*hit);
      brows[i].position.y=.041*windup-.045*hit-.02*drop;
      brows[i].rotation.z=(i?1:-1)*(.11*hit-.076*windup);
    }
    cape.visible=drop<.73;
  }
  animate({state:'chase'},0,0,0,false);
  return {root,head,eyes,animate};
}
