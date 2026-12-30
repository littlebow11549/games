// First-person rig, modelled at real scale. A shoulder, two-link arm,
// wrist, and five articulated digits per side, in one skinned draw.
// The main camera and sun light the mesh. It never draws in the HUD.
import {Vector3,Quaternion,Euler} from '../../vendor/three/three.module.js';
import {Atelier,paint,sides} from './rig.js?v=r54-infinity';
import {UPPER_ARM,FOREARM,reach,lockRotation,gold,steel,carbon,ink} from './anatomy.js?v=r54-infinity';
import {abilities} from '../abilities.js?v=r54-world';
import {clamp,mix,smooth} from '../math.js?v=r54-world';

// Match the third-person outfits without loading a second full character rig.
const goldTrim=paint(0xe6af65,.35,.41,.23), pearl=paint(0xfff8e9,.28,.17,.31);
const cyan=paint(0x67deff,.23,.13,2.1), violet=paint(0x992bff,.31,.28,1.41);
const uniforms={
  blade:{shell:paint(0xf2f7ff,.6,0,.235),rib:paint(0x0c2b5a,.48,.13,.115),thread:gold,
    skin:paint(0xe9af85,.66),tip:paint(0xe99a80,.51),accent:paint(0x10dccf,.23,.25,.73)},
  angel:{shell:paint(0xffeee0,.65,0,.26),rib:pearl,thread:goldTrim,
    skin:paint(0xffcab1,.71),tip:paint(0xffbba6,.61),accent:pearl},
  pilot:{shell:paint(0x272631,.61,.07),rib:ink,thread:paint(0xff9904,.29,.41,.035),
    skin:carbon,tip:ink,accent:cyan,gloved:true},
  psy:{shell:paint(0xf5efdf,.48,.07,.148),rib:paint(0x3a1579,.65,.04,.27),thread:pearl,
    skin:paint(0xb3755d,.67,0,.076),tip:paint(0xc9826a,.58),accent:violet},
  armor:{shell:paint(0x414f63,.27,.74),rib:paint(0x164fb2,.26,.54),thread:steel,
    skin:paint(0x222a38,.37,.51),tip:steel,accent:cyan,gloved:true}
};
const nail=paint(0xf0b49a,.36,0,.04),fold=paint(0xce8968,.66,0,.04);
const {sin,cos,PI}=Math;

function sleeve(r,upper,fore,hand,s,uniform){
  const {shell,rib,thread,skin}=uniform;
  const n=r.low?12:20;
  r.loft(upper,shell,[[.033,.071],[-.118,.069],[-.242,.06],[-UPPER_ARM,.052,.055,0,0,.73,fore,.6]]);
  // Directional folds in the shell compress toward the elastic cuff.
  const rows=r.low?14:24;
  r.grid(n,rows,false,true);
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    const rad=.058+.007*sin(PI*v)-.008*v*v;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      const drape=.0044*sin(16*v+3*a)+.0034*sin(6*a-9*v)+.0033*cos(21*v-2*a);
      const roll=.012*sin(2*a+4*v)*sin(PI*v);
      r.vertex(fore,shell,(rad+drape)*cos(a),.026-v*.263+roll,(rad+drape)*sin(a),
        (.93+.25*sin(16*v+3*a)+.055*cos(21*v-2*a))*(.83+.17*v),upper,Math.max(0,.66-4.7*v));
    }
  }
  r.loft(fore,shell,[[-.208,.047],[-.224,.055,.055,0,0,1.08],[-.235,.056],[-.241,.046,.046,0,0,.57],[-.241,.033]]);
  r.loft(fore,rib,[[-.225,.044],[-.241,.045],[-.26,.0425],[-.264,.04],[-.264,.028]]);
  r.loft(fore,thread,[[-.248,.0442],[-.2495,.0445],[-.251,.0442]],'y',1,n);
  // The far edge follows the wrist to keep the shirt closed at full extension.
  r.loft(fore,rib,[[-.258,.041,.041,0,0,.76,hand,.08],[-.265,.041,.037,0,0,1.06,hand,.34],
    [-.268,.039,.033,0,0,.98,hand,.47],[-.268,.03,.022,0,0,.62,hand,.52]],'y',.93,n);
  if(!r.low){
    for(const k of [0,1])r.stroke(fore,k?thread:rib,[
      [s*.06,-.075,.004,.0017],[s*.057,-.117,.007,.0018],
      [s*.056,-.161,.009,.0016],[s*.051,-.211,.006,.0015],
      [s*.052,-.232,.007,.0008]
    ].map(p=>[p[0],p[1],p[2]+.0045*k,p[3]*(k?.52:1)]),[0,0,1],5);
  }
  r.loft(fore,skin,[[-.231,.039,.035,0,0,.58],[-.252,.035,.03,0,0,.72,hand,.14],
    [-.27,.034,.025,0,0,.92,hand,.46],[-FOREARM-.018,.033,.021,0,0,1,hand,.87]],'y',.88,n);
}

// All ornamentation is bound to the same hand and forearm bones as the gloves.
function trim(r,fore,hand,uniform){
  const {thread,accent,rib}=uniform;
  const band=(y,width,radius,mat)=>r.loft(fore,mat,[
    [y,radius-.004],[y-.001,radius],[y-width,radius],[y-width-.001,radius-.004]
  ],'y',1,r.low?12:20);
  if(uniform===uniforms.blade){
    band(-.236,.007,.052,thread);
    band(-.256,.004,.045,thread);
    r.form(fore,thread,0,-.247,-.045,.015,.016,.004,.77,10,6);
    r.form(fore,accent,0,-.247,-.049,.009,.012,.003,.83,8,5);
  }else if(uniform===uniforms.angel){
    band(-.252,.002,.045,thread);
    for(let i=-2;i<=2;i++){
      const a=i*.37;
      r.form(fore,pearl,.045*sin(a),-.251,-.045*cos(a),.005,.005,.005,1,8,5);
    }
    // A fine gold chain tapers into the middle finger.
    r.stroke(hand,thread,[[0,-.002,-.023,.0008],[0,-.036,-.023,.0011],[-.005,-.075,-.019,.0006]],[0,0,1],4);
  }else if(uniform===uniforms.psy){
    band(-.229,.035,.057,rib);
    for(const y of [-.236,-.248])band(y,.004,.058,thread);
    r.loft(hand,accent,[[-.004,.035,.023],[-.007,.035,.023]],'y',.83,14);
  }else if(uniform===uniforms.pilot){
    band(-.219,.018,.056,thread);
    for(const x of [-.025,0,.025]){
      r.form(hand,rib,x,-.069,-.016,.011,.012,.005,.74,8,4);
      r.form(hand,thread,x,-.068,-.021,.007,.003,.002,.74,8,4);
    }
    r.form(hand,accent,0,-.026,-.022,.012,.0018,.0013,.67,8,4);
  }else{
    r.loft(fore,thread,[[-.13,.068],[-.153,.072],[-.211,.06],[-.242,.056],[-.249,.044]],'y',.73,10);
    band(-.252,.005,.046,accent);
    r.panel(hand,rib,[[0,-.003,-.024],[-.032,-.027,-.021],[-.03,-.059,-.019],
      [0,-.075,-.02],[.03,-.059,-.019],[.032,-.027,-.021]],[0,0,-.008]);
    r.panel(hand,accent,[[0,-.014,-.029],[-.008,-.048,-.026],[0,-.064,-.025],[.008,-.048,-.026]],[0,0,-.003]);
  }
}

function finger(r,hand,s,id,i,uniform){
  const {skin,tip,gloved,accent}=uniform;
  const thumb=i===4;
  const [dx,offset,len,mid,end,width,spread]=[
    [-.0305,.09,.039,.0245,.0195,.0109,-.124],
    [-.0093,.093,.042,.028,.0205,.0106,-.03],
    [.0112,.089,.039,.026,.0186,.0101,.082],
    [.0301,.081,.032,.019,.0168,.0091,.205],
    [-.026,.031,.034,.023,.021,.014,-.81]
  ][i];
  const bone=id+['Index','Middle','Ring','Little','Thumb'][i];
  const a=r.bone(hand,bone,dx*s,-offset,thumb?.006:-.0008);
  const b=r.bone(a,bone+'2',0,-len,0);
  const c=r.bone(b,bone+'3',0,-mid,0);
  const w=width,l=len+mid,t=l+end;
  const section=(d,radius,z,light,secondary,influence,first)=>
    [-d,radius*w,radius*w*.974,0,z,light,secondary,influence,first];
  r.loft(a,skin,[
    section(-.013,1.03,.001,.7,hand,.88),
    section(.0003,1.02,0,.91,hand,.55),
    section(.006,1,.0003,1.03,hand,.15),
    section(len*.64,.887,.001,.989),
    section(len-.004,.927,.0002,.96,b,.19),
    section(len,.941,-.0006,1.05,b,.52),
    section(len+.004,.885,0,.93,b,.84),
    section(l-.006,.793,.0002,.97,c,.07,b),
    section(l-.0014,.798,0,1,c,.39,b),
    section(l+.0008,.776,-.0001,.935,c,.66,b),
    section(l+.003,.751,0,1.03,c,.92,b)
  ],'y',.94,r.low?7:10);
  r.loft(c,tip,[
    [.002,w*.756,w*.765],[-.004,w*.758,w*.77],
    [-end*.63,w*.732,w*.743,0,.0005],[-end*.86,w*.59,w*.61,0,.0005,.98],
    [-end*.96,w*.403,w*.467,0,.0004,.95],[-end,0,0,0,0,.91]
  ],'y',.9,r.low?7:10);
  if(gloved){
    // A hard knuckle and a seam on the flexible, padded glove.
    r.form(a,uniform.rib,0,-len*.45,-w*.84,w*.78,len*.39,w*.34,.64,8,4);
    if(!thumb&&uniform===uniforms.armor)
      r.form(a,accent,0,-len*.5,-w*1.16,w*.43,.0016,.0008,.75,8,4);
    return {a,b,c,spread,thumb,i};
  }
  // A curved nail bed follows the distal joint.
  r.form(c,nail,0,-end*.60,-w*.667,w*(thumb?.57:.515),end*.31,w*.08,.81,r.low?6:10,5);
  if(!r.low&&!thumb){
    r.stroke(a,fold,[[-.005,-len+.0021,-w*.71,.00017,.00026,.85,b,.3],
      [0,-len+.002,-w*.955,.00024,.00041,.98,b,.38],
      [.005,-len+.0024,-w*.73,.00014,.00021,.91,b,.38]],[0,0,1],5);
    r.stroke(hand,skin,[
      [dx*s*.43,-.014,-.019,.0007,.0012,.86],[dx*s*.78,-.055,-.0192,.0026,.0021,.98],
      [dx*s,-offset+.006,-.013,.0024,.0012,1.06,a,.22],
      [dx*s,-offset-.002,-.011,.001,.0008,.93,a,.61]
    ],[1,0,0],6);
  }
  return {a,b,c,spread,thumb,i};
}

function buildLimb(r,s,uniform){
  const {skin}=uniform;
  const id=s<0?'L':'R';
  const upper=r.bone(r.base,id+'Arm',s*.188,-.201,.044);
  const fore=r.bone(upper,id+'Forearm',0,-UPPER_ARM,0);
  const hand=r.bone(fore,id+'Hand',0,-FOREARM,0);
  sleeve(r,upper,fore,hand,s,uniform);
  trim(r,fore,hand,uniform);
  // In bind space -Y is toward the finger tips and -Z is the back of the hand.
  r.loft(hand,skin,[
    [.017,.032,.022,0,0,.74,fore,.78],[.002,.034,.022,0,0,.89,fore,.41],
    [-.012,.034,.022,0,0,1.01,fore,.15],[-.029,.037,.0215,-s*.002,0,.94],
    [-.049,.042,.021,-s*.0034,.001,1.01],[-.069,.043,.0185,-s*.001,.0003,1.01],
    [-.084,.0415,.0145,-s*.001,0,1.04],[-.094,.034,.012,-s*.006,.0002,.9],
    [-.098,.031,.005,-s*.007,0,.79],[-.098,0,0]
  ],'y',.757,r.low?14:22);
  r.form(hand,skin,-s*.027,-.045,.009,.017,.028,.015,1,12);
  const digits=[0,1,2,3,4].map(i=>finger(r,hand,s,id,i,uniform));
  return {s,upper,fore,hand,digits};
}

const aim=new Vector3(),pole=new Vector3(),goal=new Quaternion(),e=new Euler();
const axis=new Vector3(0,1,0),pronate=new Quaternion();

export function makeViewArms(quality,id='blade'){
  const uniform=uniforms[id];
  const r=new Atelier('viewArms',quality);
  const limbs=sides.map(s=>buildLimb(r,s,uniform));
  r.root.name='First-person • '+id;
  const pose=({f,camera,reduced})=>{
    const a=f.flow||f.breeze,motion=reduced?0:1,t=f.time;
    // Settle out of frame *before* hiding the mesh. Keep the path ahead
    // open in portrait by bringing the elbows in, never scaling the bones.
    const bank=a.bankArm,pull=a.liftArm;
    const half=Math.tan(camera.fov*PI/360);
    const narrow=1-smooth(.5,1.58,camera.aspect);
    const level=Math.max(Math.abs(bank),pull);
    r.root.visible=level>.04;
    if(!r.root.visible)return;
    // A short, clocked gesture, only when the hands are already in view.
    // Cooldown keeps ticking if protection is consumed or boost is cut.
    const age=abilities[id].cooldown-(f.skillCooldown||0);
    const cast=motion*smooth(0,.18,age)*(1-smooth(.39,.84,age));
    r.root.position.copy(camera.position);
    r.root.quaternion.copy(camera.quaternion);
    for(const {s,upper,fore,hand,digits} of limbs){
      const outside=smooth(.035,.775,-s*bank);
      const inside=smooth(.525,.98,s*bank);
      const push=clamp(pull*(.967+.033*s)+outside*.97+inside*.43);
      const active=smooth(.015,.88,push);
      const gust=motion*(.0035*sin(5.8*t+s*1.7)+.0026*sin(t*8.61)+.0017*sin(16.5*t+s)*a.pressure);
      const z=mix(.097,.423,active)+.027*pull-.012*outside;
      const width=half*camera.aspect*z;
      const reachX=clamp(width*(.80-.162*narrow+.056*(1-push)),.124,.489);
      const lift=.814-.096*push-.128*narrow+.13*(1-motion);
      const edgeY=Math.min(.373,half*z*lift);
      aim.set(s*mix(.379,reachX,active),mix(-.541,-edgeY,active)+gust-.018*(1-push),-z);
      pole.set(s*.73,-1,.36);
      reach(upper,fore,aim,pole);
      const wave=(.015*sin(3.8*t+s)+.011*sin(5.7*t-1.2*s))*motion;
      // Palms catch the air. The thumb is medial in both hands.
      e.set(PI/2+mix(-.32,.173,active)+.078*pull+wave,
        s*(.22+.103*outside+.009*narrow),s*(.207+.20*outside-.105*pull)+bank*.064,'YXZ');
      const twist=s*(.49+.215*outside+.066*pull-.166*narrow+
        cast*(id==='psy'?.39:id==='angel'?.25:id==='pilot'?-.09:-.16));
      goal.setFromEuler(e).multiply(pronate.setFromAxisAngle(axis,twist));
      lockRotation(hand,null,upper,fore,goal);
      for(const {a,b,c,spread,thumb,i} of digits){
        // Open palms for gliding, a firmer closed grip for the pilot.
        // Two extended sword fingers, open palms, throttle grip,
        // asymmetric telekinetic grasp and a leading armoured fist.
        const grip=id==='blade'?(i<2?-.082:.70):id==='angel'?-.098:
          id==='pilot'?.18:id==='psy'?(s>0?.084*i:.32):s<0?.67:.2;
        const curl=cast*grip+(id==='pilot'?.69:id==='armor'?.23:.093)+.084*(1-push)+.036*i+.016*motion*sin(t*4.58+i+s);
        if(thumb){
          a.rotation.set(-.13-.18*(1-active),s*1.03,s*(spread+.12*(1-push)),'ZXY');
          b.rotation.set(-.23,-s*.13,s*.365);
          c.rotation.set(-.19,s*.044,s*.159);
        }else{
          a.rotation.set(.089-curl*.69,0,s*spread*(id==='pilot'?.56:.96+.73*push+cast*(id==='psy'?.62:id==='angel'?.33:-.71)),'ZXY');
          b.rotation.x=-curl*1.18;
          c.rotation.x=-curl*.74;
        }
      }
    }
  };
  const asset=r.build(pose);
  asset.root.visible=false;
  return {...asset,limbs};
}
