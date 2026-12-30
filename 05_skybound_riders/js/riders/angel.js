import {sprintAmount,blendRotation} from './sprint.js?v=r55-flight';
import {nimbus} from './accents.js?v=r55-flight';
import { Vector3 } from '../../vendor/three/three.module.js';
import { paint, sides, smooth, clamp, TAU } from './rig.js?v=r55-flight';
import { human } from './anatomy.js?v=r55-flight';
import { hairGold, flowChain, smoothPath } from './hair.js?v=r55-flight';
import { longHair, ribbon, waveChain } from './regalia.js?v=r55-flight';
import { wings } from './feathers.js?v=r55-flight';

const {sin,cos,PI,abs}=Math;
const blush=paint(0xffdcce,.71,0,.23);
const silk=paint(0xffeddf,.56,0,.21);
const satin=paint(0xfffbef,.53,0,.32);
const pearl=paint(0xfff8e9,.28,.17,.31);
const gold=paint(0xd89b55,.35,.41,.23);
const dew=paint(0xffdfa6,.3,.17,.59);
const halo=paint(0xffdeb0,.35,.07,2.47);
const skin=paint(0xffcab1,.71);

function blossom(r,bone,x,y,z,scale) {
  for(let i=0;i<5;i++) {
    const a=TAU*i/5,dx=sin(a)*scale,dy=cos(a)*scale;
    r.stroke(bone,pearl,[
      [x,y,z,.003,.002],[x+dx*.56,y+dy*.56,z-.004,scale*.39,scale*.18],
      [x+dx*.86,y+dy*.86,z-.003,scale*.27,scale*.12],
      [x+dx,y+dy,z+.001,.0004,.0004]
    ],[cos(a),-sin(a),0],5);
  }
  r.form(bone,dew,x,y,z-.006,scale*.24,scale*.25,scale*.24,1,7);
}

function flowers(r,head) {
  // A fine tilted luminous hoop is independent of the flower pins.
  const n=r.low?28:56;
  const circlet=[];
  for(let i=0;i<=n;i++) {
    const a=i/n*TAU;
    circlet.push([.101*sin(a),.207-.009*cos(a),.023+.098*cos(a),.0027]);
  }
  r.stroke(head,halo,circlet,[0,1,0],6);
  for(const s of sides) {
    r.stroke(head,gold,[
      [s*.077,.022,-.041,.0017],[s*.104,.045,-.021,.003],
      [s*.091,.033,.054,.0025],[s*.072,.027,.099,.0024],
      [0,.019,.139,.002]
    ],[0,1,0],5);
    for(let i=0;i<5;i++) {
      const a=i*.68-.94;
      const x=s*.106,y=.051,z=-.032;
      const u=s*sin(a),v=cos(a);
      r.stroke(head,gold,[
        [x,y,z,.0019,.002],[x+u*.029,y+v*.034,z-.003,.007,.004],
        [x+u*.059,y+v*.059,z-.006,.0002,.001]
      ],[0,0,1],5);
    }
    blossom(r,head,s*.105,.054,-.067,.027);
    if(!r.low) blossom(r,head,s*.12,.029,-.018,.014);
    r.stroke(head,gold,[
      [s*.083,-.022,.003,.0024],[s*.093,-.047,.012,.0016],
      [s*.096,-.074,.008,.0015]
    ],[1,0,0],5);
    r.form(head,pearl,s*.096,-.075,.008,.006,.011,.006,1,8);
    // Shorter locks frame the cheeks and curl over the shoulders.
    for(let i=0;i<(r.low?1:3);i++) {
      const shift=i*.009;
      const wave=[
        [s*(.084+shift),.044,-.027,.012,.011],
        [s*(.09+shift),-.046,-.016,.017,.013],
        [s*(.081+shift),-.09,-.011,.016,.011],
        [s*(.096+shift),-.139,.036,.015,.011],
        [s*(.129+shift),-.172,.029,.012,.008],
        [s*(.146+shift),-.18,.061,.006,.005],
        [s*(.138+shift),-.186,.101,.0006,.001]
      ];
      r.stroke(head,hairGold[i===0?3:1],r.high?smoothPath(wave):wave,[1,0,0],6);
    }
  }
  blossom(r,head,0,.024,.144,.021);
}

function bodice(r,h) {
  const {hips,chest,limbs}=h;
  // Cap the ends of the articulated arm sections and ease the hollow at the
  // base of the neck. The outer sleeve follows the arm, never the wing.
  r.loft(chest,h.skin,[
    [.242,.168,.144,0,-.004,.94],[.281,.172,.142,0,-.003,.95],
    [.316,.183,.135,0,-.001,.97],[.349,.188,.123,0,.001,.99],
    [.371,.186,.11,0,.002,1.02],[.389,.166,.101,0,.002,1.02],
    [.404,.128,.088,0,.001,.96],[.421,.09,.077,0,.001,.87],
    [.434,.062,.066,0,-.001,.85],[.449,.053,.061,0,-.002,.89],
    [.463,.045,.054,0,-.003,.95]
  ],'y',.878,r.low?16:24);
  // Drape a single strand over the collarbones and suspend a pearl at the dip.
  for(const s of sides){
    r.stroke(chest,gold,[
      [s*.062,.435,.009,.001],[s*.064,.428,-.043,.0015],
      [s*.07,.408,-.08,.00155],[s*.061,.39,-.104,.00142],
      [s*.032,.372,-.115,.00142],[0,.356,-.124,.00152]
    ],[0,0,1],4);
  }
  r.stroke(chest,dew,[[0,.358,-.124,.002],[0,.348,-.129,.003]], [1,0,0],5);
  r.form(chest,pearl,0,.342,-.131,.0056,.009,.006,1,7);
  // Swept pleats cross the torso on the bias. Embroidery is evaluated on the
  // same surface as the gown, including the dip at the front of the neckline.
  const n=r.low?32:r.high?64:48;
  const rows=r.low?8:12;
  function silkAt(a,t,extra=0) {
    const u=sin(a),v=cos(a);
    const neckline=.325-.035*Math.max(0,v)**12+.011*sin(a*2)**2;
    const y=-.023+(neckline+.023)*t;
    const waist=1-smooth(clamp((y+.023)/.11));
    const upper=smooth(clamp((y-.066)/.218));
    const ridge=sin(a*11+2.13*t+.66*sin(a*3+4*t));
    const drape=.003*ridge+.0035*ridge*upper+extra;
    const w=.14+.042*waist+.043*upper+drape;
    const d=.113+.022*waist+.04*upper-.018*smooth(clamp((y-.264)/.08))+drape;
    const x=Math.sign(u)*abs(u)**.825*w;
    const z=-Math.sign(v)*abs(v)**.825*d+.012-.021*upper;
    return [x,y,z,.87+.104*ridge+.056*t];
  }
  r.patch(chest,satin,n,rows,(u,t)=>silkAt(u*TAU,t),true,3);
  // The folded ivory edge turns over just inside the skin. Small rolled gold
  // seams sit proud of it, rather than floating over the bust on an arc.
  r.patch(chest,silk,n,2,(u,t)=>silkAt(u*TAU,.902+.102*t,.006+.006*sin(t*PI)),true,3);
  r.patch(chest,satin,n,1,(u,t)=>silkAt(u*TAU,1.004-.014*t,.007-.038*t),true,3);
  r.patch(chest,gold,n,1,(u,t)=>silkAt(u*TAU,.991+t*.014,.01),true);
  r.patch(chest,dew,n,1,(u,t)=>silkAt(u*TAU,.908+t*.009,.011),true);
  for(const s of sides){
    const folds=r.low?4:6;
    for(let i=0;i<folds;i++) {
      const start=.12+i*(1.15/folds);
      r.patch(chest,i%2?satin:silk,3,rows,(u,v)=>{
        const q=u*2-1;
        const a=s*start-.6*(1-v)+.102*q;
        const [x,y,z]=silkAt(a,.25+.67*v,.003+.011*(1-q*q)*sin(PI*v));
        return [x,y,z,.87+.106*sin(PI*u)];
      },s>0,3);
    }
    const [x,y,z]=silkAt(s*.77,1,.013);
    blossom(r,chest,x,y,z,.017);
    for(let i=0;i<(r.low?4:7);i++){
      const arc=.097+i*(.93/(r.low?4:7));
      for(const side of sides){
        r.patch(chest,side<0?gold:dew,2,3,(u,v)=>{
          const a=s*(arc+.132*v);
          const t=.946+side*(.047*v+.024*(u-.5)*2*sin(PI*v));
          return silkAt(a,t,.014+.002*sin(u*PI));
        },s*side>0);
      }
    }
  }
  blossom(r,chest,0,.289,-.174,.015);
  for(const {s,arm,fore} of limbs) {
    r.loft(arm,h.skin,[
      [-.048,.071,.074],[-.014,.073,.078],[.024,.068,.073],
      [.05,.058,.061],[.071,.04,.043],[.081,.022,.022],[.084,0,0]
    ],'y',1,r.low?12:16);
    const edge=(u,t,d=0)=>{
      const a=TAU*u,fold=.003*cos(10*a+1.3*t);
      const rad=.078+fold+.009*sin(t*PI)+d;
      return [rad*sin(a),-.031-.062*t-.011*s*sin(a)+.004*cos(5*a),-rad*cos(a),.93+fold*24];
    };
    const cuts=r.low?16:24;
    r.patch(arm,satin,cuts,4,(u,t)=>edge(u,t),false,3);
    r.patch(arm,gold,cuts,1,(u,v)=>edge(u,.01+.082*v,.004));
    r.patch(arm,dew,cuts,1,(u,v)=>edge(u,.88+.054*v,.004));
    // A vine of satin leaves follows the moving sleeve seam.
    for(let i=0;i<(r.low?3:5);i++){
      const angle=.036+i*(r.low?.056:.037);
      r.patch(arm,i%2?pearl:gold,2,3,(u,v)=>
        edge(s*(angle+.044*v),.41-.28*v+.16*sin(PI*v)*(u*2-1),.003+.003*sin(PI*u)),s<0);
    }
    blossom(r,arm,s*.013,-.053,-.089,.017);
    r.loft(fore,dew,[[-.211,.037,.039],[-.217,.037,.04]],'y',.94);
    r.form(fore,pearl,s*.032,-.22,0,.006,.007,.006,1,7);
  }
  const sash=(u,v,d=0)=>{
    const a=u*TAU;
    const low=.205+.021*sin(a+.41);
    const [x,y,z]=silkAt(a,low+.058*v,.01+d+.003*sin(PI*v));
    return [x,y,z,.83+.17*sin(TAU*9*u+v*3)];
  };
  r.patch(chest,gold,n,2,(u,v)=>sash(u,v),true);
  r.patch(chest,dew,n,1,(u,v)=>sash(u,.39+.17*v,.002),true);
  for(const s of sides) {
    // Folded satin loops cross at a pearl knot. The two cord ends lie on
    // the skirt front and stop short of the animated outer panels.
    const bow=[];
    for(let i=0;i<=10;i++){
      const a=PI*i/10;
      bow.push([s*.063*sin(a),.156-.026*sin(a)+.012*sin(a*2),
        -.128-.021*sin(a)-.006*sin(a*2),.004,.0025]);
    }
    r.stroke(hips,gold,bow,[0,1,0],4);
    r.stroke(hips,dew,[
      [0,.157,-.126,.0032],[s*.016,.137,-.136,.0031],
      [s*.027,.111,-.151,.0024],[s*.026,.089,-.167,.0021],
      [s*.03,.067,-.181,.0017],[s*.04,.053,-.188,.0011]
    ],[1,0,0],4);
  }
  blossom(r,hips,0,.157,-.13,.021);
}

function skirts(r,hips) {
  const chain=flowChain(r,hips,'Long silk skirt',0,.16,.008,1.068);
  const {a,control,length}=chain;
  const cols=r.low?32:r.high?64:48;
  const rows=r.low?9:r.high?16:13;
  function pleat(u,t,offset=0) {
    const angle=u*TAU;
    const wave=sin(9*angle-1.28*t+.43*sin(3*angle))+ .43*sin(14*angle+1.19*t);
    const gathering=1+.071*t*wave+.036*wave;
    const spread=sin(t*PI*.63);
    const rx=(.141+.211*spread+.058*t*t+offset)*gathering;
    const ry=(.114+.169*spread+.07*t*t+offset)*gathering;
    const fold=t*(1+.024*cos(angle)+.009*wave+.038*sin(3*angle+.82)*t);
    const [x,y,z,,,shade,b,w,first]=control(length*fold,rx*sin(angle),ry*cos(angle),
      0,0,.8+.142*wave+.035*sin(41*angle));
    return [x,y,z,shade,b,w,first];
  }
  r.patch(a,silk,cols,rows,(u,t)=>pleat(u,t),true,3);
  r.patch(a,gold,cols,1,(u,t)=>pleat(u,.973+.012*t,.0033),true);
  for(const s of sides) {
    // Each overlapping layer has its own hemline and embroidered border.
    const panel=(u,t,offset=0)=>{
      const v=(u-.5)*.518;
      const arc=.249+v+.078*sin(t*PI)+.038*t;
      return pleat(arc*s,t*(.971-.198*(v*3.85)**2-.027*s*sin(11*v)),
        offset+.006+.022*t+.023*t*sin(12*v+3*t));
    };
    r.patch(a,satin,cols/2,rows,(u,t)=>panel(u,t),s>0,3);
    r.patch(a,dew,cols/2,1,(u,t)=>panel(u,.935+.009*t,.005),s>0);
    r.patch(a,gold,cols/2,1,(u,t)=>panel(u,.972+t*.015,.003),s>0);
    r.patch(a,gold,1,rows,(u,t)=>panel(.116+u*.007+.017*sin(12*t),t,.004),s>0);
    if (!r.low) {
      for(let i=0;i<6;i++) {
        const t=.146+i*.113;
        r.patch(a,dew,3,3,(u,v)=>panel(.12+.017*sin(12*t)+v*.023+.021*u*sin(v*PI),
          t+v*.032,.006),s>0);
      }
    }
  }
  return {chain,pleat,cols,rows};
}

// Tulle is one transparent pass over the silk. Sleeve anchors are evaluated
// from the elbow chain in body space, so they stay on the arms during turns.
function drapes(r,h,skirt) {
  r.startVeil();
  const {pleat,cols,rows}=skirt;
  for(const s of sides) {
    r.patch(skirt.chain.a,cols===32?silk:blush,cols/2,rows,(u,t)=>
      pleat(s*(.051+.387*u),t*(.673+.417*u),
        .014+.066*t+.024*t*sin(u*21+t*4)),s>0);
  }
  const sleeves=[];
  for(const {s,id,arm,fore} of h.limbs) {
    r.loft(arm,satin,[
      [-.031,.077,.079],[-.069,.078,.089],
      [-.154,.072,.081,0,.009],[-.231,.084,.092,0,.023,.943,fore,.047],
      [-.304,.081,.094,0,.033,.89,fore,.429],
      [-.393,.087,.109,0,.044,.927,fore,.975],[-.433,.061,.091,0,.038,1,fore,1]
    ]);
    const chain=flowChain(r,r.base,id+'Veil',0,0,0,1.019);
    ribbon(r,chain,{material:satin,trim:dew,design:false,wave:.028,
      shape:(t,q)=>[s*.07*sin(4*t),-.039*sin(PI*t),.091+.071*t,
        s*.047,t*(1-.251*abs(q))]
    });
    ribbon(r,chain,{material:blush,trim:dew,design:false,wave:.021,folds:2,
      shape:(t,q)=>[-s*(.041+.086*sin(3*t)),.034*sin(5*t),.046+.061*t,
        -s*.074,t*(.818-.18*abs(q))]
    });
    sleeves.push(chain);
  }
  return sleeves;
}

export function createAngel(r) {
  const h=human(r,r.base,{female:true,suit:silk,gloves:skin,
    hair:hairGold[0],eye:0x6fa8ae,openHand:true});
  const {hips,chest,head,limbs}=h;
  const hair=longHair(r,head,true);
  flowers(r,head);
  if(r.fitted)nimbus(r,head);
  bodice(r,h);
  const skirt=skirts(r,hips);
  const flap=wings(r,h);
  const veils=drapes(r,h,skirt);
  const anchor=new Vector3();
  return r.build(({time,speed,turn,pitch,hit,boost,takeoff,reduced,
    bankLoad=0,liftLoad=0,thrust=0,pulse=0},power)=>{
    const fly=smooth(takeoff);
    const wind=clamp(fly*.57+clamp(speed/244)*.346+boost*.18);
    const open=smooth(clamp(takeoff*1.21));
    const dive=clamp(-pitch);
    const impact=hit*(reduced?.27:1);
    const motion=reduced?.17:1;
    const breath=.034*sin(time*1.94)*motion;
    const step=sin(time*2.13)*motion;
    const dash=sprintAmount(boost);
    const tilt=-.018-.302*fly-.263*boost+.21*power-.084*dive+.131*impact-.124*thrust+.09*liftLoad;
    hips.position.set(.027*turn,-.037+breath+.059*fly-.041*impact,0);
    hips.rotation.set(tilt,-turn*.114,-turn*.117+impact*.094,'YXZ');
    chest.rotation.set(-.079*wind+.041*pitch-.12*impact+breath*.56,-turn*.113,
      -.079*turn+.051*impact);
    head.rotation.set(-tilt*.751+.018+.06*pitch-.15*impact,
      -turn*.237-.209*bankLoad+.048*sin(time*1.21),turn*.134+.073*cos(time*.936),'YXZ');
    if(dash) {
      // Lower her chest into the current with a long neck and relaxed
      // shoulders. The wing roots and veils bind to this new pose.
      blendRotation(hips,dash,-1.093-.085*dive+.08*power+.067*liftLoad+.121*impact,
        -.101*turn,-.131*turn+.064*impact);
      blendRotation(chest,dash,-.137+.043*pitch+.014*step,-.08*turn,-.056*turn);
      blendRotation(head,dash,.993+.067*pitch-.128*impact,-.184*turn-.147*bankLoad,.09*turn);
    }
    flap(time,turn,pitch,boost,wind,open,impact,reduced,power,bankLoad,liftLoad,thrust,pulse);
    for(let i=0;i<limbs.length;i++) {
      const {s,arm,fore,hand,thigh,shin,foot}=limbs[i];
      const glide=open*(1-boost*.49-dive*.29);
      arm.rotation.set(-.111-.359*wind-.116*boost+impact*.311,
        -.074*s-turn*.227,s*(.417+.562*glide+.057*step+.46*power-.172*pulse)+turn*.187-.16*bankLoad,'YXZ');
      fore.rotation.set(.183+.101*glide+.171*impact,.333*s,s*.091);
      hand.rotation.set(-.146-.111*glide+.101*step,-s*.184,s*.137+turn*.122);
      thigh.rotation.set(.089-.16*wind-s*(.079+.068*fly)+step*.042*s-.15*liftLoad,
        -.054*s,s*(.03+.031*wind)+turn*.041);
      shin.rotation.set(-.124-(s<0?.266*fly:.076*fly)-impact*.171+step*.049*s,0,0);
      foot.rotation.set(-.182-.784*wind-step*.114*s,0,.06*s);
      if(dash) {
        blendRotation(arm,dash,-.294+.106*power+.041*step,-.091*s,
          s*(.497+.174*power)+.127*turn-.083*bankLoad);
        blendRotation(fore,dash,.134+.021*step,.307*s,.081*s);
        blendRotation(hand,dash,-.102+.071*step,-.178*s,.123*s);
        blendRotation(thigh,dash,.022-.076*s-.079*liftLoad,-.04*s,.049*s+.063*turn);
        blendRotation(shin,dash,-.202+.061*s+.036*step*s,0,0);
        blendRotation(foot,dash,-1.03-.054*step*s,0,.048*s);
      }
      anchor.set(0,-.293,0).applyQuaternion(arm.quaternion).add(arm.position)
        .applyQuaternion(chest.quaternion).add(chest.position)
        .applyQuaternion(hips.quaternion).add(hips.position);
      veils[i].a.position.copy(anchor);
      waveChain(veils[i],time*.627,1.331-.952*wind-.118*dash,
        s*.344,turn-.61*bankLoad,wind,reduced,s*.86);
    }
    waveChain(skirt.chain,time*.614,1.527-.314*wind+.128*liftLoad+.181*dash,.023*sin(time*1.73)*motion,(turn-.69*bankLoad)*.316,wind,reduced,.29);
    waveChain(hair,time*.68,1.171-.739*wind,.016,(turn-.66*bankLoad)*.574,wind,reduced,.58);
  });
}
