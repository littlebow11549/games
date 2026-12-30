// First-person rig, modelled at real scale. A shoulder, two-link arm,
// wrist, and five articulated digits per side, in one skinned draw.
// The main camera and sun light the mesh. It never draws in the HUD.
import {Vector3,Quaternion,Euler,DetachedBindMode} from '../../vendor/three/three.module.js';
import {Atelier,sides} from './rig.js?v=r55-flight';
import {UPPER_ARM,FOREARM,reach,lockRotation} from './anatomy.js?v=r55-flight';
import {sculptHand,poseThumb} from './hand-sculpt.js?v=r55-flight';
import {fitSleeve,uniforms} from './hand-sleeve.js?v=r55-flight';
import {accents} from './hand-hardware.js?v=r55-flight';
import {sprintAmount} from './sprint.js?v=r55-flight';
import {abilities} from '../abilities.js?v=r55-flight';
import {clamp,mix,smooth} from '../math.js?v=r54-world';

const {sin,PI,atan2}=Math;

function buildLimb(r,s,uniform){
  const id=s<0?'L':'R';
  const upper=r.bone(r.base,id+'Arm',s*.188,-.201,.044);
  const fore=r.bone(upper,id+'Forearm',0,-UPPER_ARM,0);
  const hand=r.bone(fore,id+'Hand',0,-FOREARM,0);
  const cuff=fitSleeve(r,upper,fore,hand,s,uniform);
  const {digits,skin,back}=sculptHand(r,fore,hand,s,id,uniform);
  accents(r,fore,hand,s,uniform,cuff,back,digits);
  return {s,upper,fore,hand,digits,skin,stance:stances[uniform.name][s<0?0:1]};
}

const aim=new Vector3(),pole=new Vector3(),goal=new Quaternion(),e=new Euler();
const axis=new Vector3(0,1,0),pronate=new Quaternion();

// Resting curl and deliberate flexion. Stagger the four digits as the
// hand closes, then let the index lead the release. All timing comes from
// the same presented flight sample, including when the tab is redrawn.
const gestures={
  blade:{rest:[.127,.102,.184,.256],effort:[.028,.014,.989,1.06],fan:1.13,turn:.036,tilt:.017},
  angel:{rest:[.083,.123,.189,.221],effort:[.016,.073,.124,.184],fan:.945,turn:-.067,tilt:-.019},
  pilot:{turn:0,tilt:0},
  psy:{rest:[.116,.175,.248,.207],effort:[.091,.181,.362,.465],fan:1.36,turn:.078,tilt:-.029},
  armor:{rest:[.219,.286,.329,.376],effort:[.087,.122,.176,.251],fan:.903,turn:.021,tilt:.008}
};

// Match the action seen from behind. One arm leads on the sword and
// in the mind field. The angel glides on open wrists, the pilot grips
// both throttles, and the armoured rider braces both gauntlets.
const sword={height:.997,lift:-.054,tilt:.312,yaw:.174,roll:.063,turn:.418,fan:.169,fold:.73,curl:[.035,.034,.967,1.068]};
const balance={height:.733,lift:.041,tilt:.102,yaw:.297,roll:.238,turn:.717,fan:.838,fold:.33,curl:[.201,.322,.414,.487]};
const feathers={height:.913,lift:.006,tilt:.145,yaw:.244,roll:.037,turn:.641,fan:.871,fold:.12,curl:[.181,.066,.103,.296]};
const throttleGrip={height:.976,lift:.004};
const field={height:.99,lift:-.042,tilt:.303,yaw:.211,roll:.117,turn:.498,fan:1.652,fold:.231,curl:[.051,.097,.223,.319]};
const drawBack={height:.828,lift:.026,tilt:.135,yaw:.252,roll:.247,turn:.761,fan:1.041,fold:.492,curl:[.351,.442,.603,.648]};
const jets={height:.971,lift:-.008,tilt:.279,yaw:.124,roll:.148,turn:.423,fan:.347,fold:.842,curl:[.843,.954,1.019,1.074]};
const stances={blade:[sword,balance],angel:[feathers,feathers],pilot:[throttleGrip,throttleGrip],psy:[drawBack,field],armor:[jets,jets]};

// Tangents to the throttle cylinder in sagittal section. Keep the last
// fingers in contact as the index presses and releases the boost control.
const gripAngles=[[.88,.821,.566],[.994,.764,.732],[.897,.699,.678],[.622,.624,.5]];
function throttle(digits,s,cast) {
  for(let i=0;i<4;i++) {
    const {a,b,c,spread}=digits[i],angle=gripAngles[i];
    const click=(i===0?.054:i===1?.016:0)*cast;
    a.rotation.set(-angle[0]+click,0,s*spread*.116,'ZXY');
    b.rotation.x=-angle[1]-click*.426;
    c.rotation.x=-angle[2]-click*.8;
  }
  poseThumb(digits[4],-.692,.27,-.995,-.705,.242,.66);
}

function gesture(id,digits,s,t,age,cast,motion,rise,pressure,dash,stance) {
  if(id==='pilot')return throttle(digits,s,cast+.116*dash*(1-cast));
  const {rest,effort,fan}=gestures[id];
  const fist=id==='armor'&&s<0;
  const draw=id==='psy'&&s<0;
  const flare=id==='angel'?.34:id==='psy'?.49:id==='blade'?-.75:fist?-.78:.056;
  const sway=motion*(1-rise)*.061;
  for(let i=0;i<4;i++) {
    const {a,b,c,spread}=digits[i];
    const delay=.017*(3-i)+.011*(s+1);
    const action=motion*smooth(delay,.214+delay,age)*(1-smooth(.438-delay,.817-delay,age));
    const target=fist?1.033+.041*i:draw?.436+.055*i:effort[i];
    const air=motion*(.014+.012*pressure)*sin(4.58*t+.817*i+1.25*s);
    const idle=mix(rest[i]+sway+air,target,action);
    const curl=mix(idle,mix(stance.curl[i]+.411*air,target,.29*action),dash);
    const spacing=stance===sword&&i<2?-.317:stance.fan;
    const width=mix(fan*(.87+.225*rise+action*flare),spacing*(1+.083*action),dash);
    a.rotation.set(.081-.771*curl,0,s*spread*width,'ZXY');
    b.rotation.x=-1.207*curl;
    c.rotation.x=-.696*curl;
  }
  const flutter=.026*motion*sin(t*4.1+2*s);
  const wrap=cast*(fist?.89:draw?.703:id==='blade'?.643:id==='psy'?.32:.121);
  const fold=mix(wrap,stance.fold+.078*cast,dash);
  const base=id==='angel'?-.696:id==='psy'?-.789:-.741;
  poseThumb(digits[4],mix(base+.057*(1-rise)+flutter,-.442,fold),1.07+.34*fold,
    -.186-.119*(1-rise)-.373*fold,-.215-.37*fold,.341+.201*fold,-.174-.394*fold);
}

// The forward reach changes the projection of a wrist as it enters the
// frame. Interpolate at the depth of the proximal joints to keep the screen
// path continuous without stateful filtering or extra input latency.
function elbow(upper,fore,s,half,aspect,narrow,rise,lift,outside,gust,reduced,pilot,height) {
  const home=.314-.019*narrow;
  const full=.426+.024*lift-.017*outside;
  const phase=rise*(home+.128)/(full+.128-rise*(full-home));
  const z=mix(home,full,phase);
  const start=clamp(half*aspect*(home+.155)*.784+.042,.183,.468);
  const reachX=clamp(half*aspect*full*(.785-.126*narrow),pilot?.154:.124,pilot?.413:.462);
  const startY=half*(home+.172)*1.021+.007;
  const endY=Math.min(.38,half*full*(.737-.144*narrow+(reduced?.129:0)+height));
  aim.set(s*mix(start,reachX,phase),-mix(startY,endY,phase)+gust,-z);
  pole.set(s*.73,-1,.36);
  reach(upper,fore,aim,pole);
}

export function makeViewArms(quality,id='blade'){
  const uniform=uniforms[id],pilot=id==='pilot';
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
    const dash=sprintAmount(f.boost);
    const level=Math.max(Math.abs(bank),pull,dash);
    r.root.visible=level>.04;
    if(!r.root.visible)return;
    // A short, clocked gesture, only when the hands are already in view.
    // Cooldown keeps ticking if protection is consumed or boost is cut.
    const age=abilities[id].cooldown-(f.skillCooldown||0);
    const cast=motion*smooth(.018,.251,age)*(1-smooth(.349,.816,age));
    const load=clamp((pull-.044)/.956);
    const lift=load*(.634+load*(.684-.318*load));
    const {turn,tilt}=gestures[id];
    r.root.position.copy(camera.position);
    r.root.quaternion.copy(camera.quaternion);
    for(const {s,upper,fore,hand,digits,stance} of limbs){
      const outside=smooth(.129,.912,-s*bank);
      const inside=.483*smooth(.531,1.04,s*bank);
      const coast=mix(outside+inside,1,lift+.096*s*lift*(1-lift));
      const effort=Math.min(1,stance.height+.037*lift+.052*outside-.045*inside);
      const rise=mix(coast,effort,dash);
      const gust=motion*(.0035*sin(5.8*t+s*1.7)+.0026*sin(t*8.61)+.0017*sin(16.5*t+s)*a.pressure);
      elbow(upper,fore,s,half,camera.aspect,narrow,rise,lift,outside,gust,reduced,pilot,dash*stance.lift);
      const wave=motion*(.019*sin(3.8*t+s)+.014*sin(5.7*t-1.2*s));
      // Palms catch the air. The thumb is medial in both hands.
      let twist;
      if(pilot) {
        e.set(PI/2+mix(-.063,.178,rise)+.018*lift-.053*cast+.43*wave+.071*dash,
          .029*bank,-.115*bank,'YXZ');
        twist=.011*s-.038*bank;
      }else{
        const other=mix(-.041,.218+tilt,rise)+.044*lift;
        e.set(PI/2+mix(other,stance.tilt+.042*lift+.033*cast,dash)+wave,
          s*mix(.197+.118*outside+.014*narrow,stance.yaw+.066*outside,dash),
          s*mix(.205+.193*outside-.103*lift,stance.roll+.109*outside,dash)+bank*.064,'YXZ');
        const roll=.461+turn+.192*outside+.061*lift-.148*narrow+
          cast*(id==='psy'?.243:id==='angel'?.168:-.101);
        twist=s*mix(roll,stance.turn+.093*outside-.066*narrow+.074*cast,dash);
      }
      goal.setFromEuler(e).multiply(pronate.setFromAxisAngle(axis,twist));
      lockRotation(hand,null,upper,fore,goal);
      // Roll the radius with the palm. Taking the whole turn at the wrist
      // would cinch the skin and hide the dorsal cuff on narrow screens.
      const roll=1.56*atan2(hand.quaternion.y,hand.quaternion.w);
      pronate.setFromAxisAngle(axis,roll);
      fore.quaternion.multiply(pronate);
      hand.quaternion.premultiply(pronate.invert());
      gesture(id,digits,s,t,age,cast,motion,rise,a.pressure,dash,stance);
    }
  };
  const asset=r.build(pose);
  // Keep the palette in camera space. Uploading bone translations at
  // a distant world position quantises a moving fingertip by millimetres.
  // The skinned mesh itself still follows the camera under the world sun.
  const mesh=asset.root.children[0];
  mesh.bindMode=DetachedBindMode;
  r.base.matrixWorldAutoUpdate=false;
  asset.root.visible=false;
  return {...asset,limbs};
}
