import {sprintAmount,blendRotation} from './sprint.js?v=r55-flight';
import {yoke} from './accents.js?v=r55-flight';
import { Quaternion, Vector3 } from '../../vendor/three/three.module.js';
import { paint, sides, clamp, smooth, TAU } from './rig.js?v=r55-flight';
import { human, gold, silver, pearl, reach, lockRotation } from './anatomy.js?v=r55-flight';
import { hairDark, flowChain } from './hair.js?v=r55-flight';
import { ocean, midnight, jade, silk, snow, brass, crest, ribbon, swirl,
  longHair, mantle, waveChain } from './regalia.js?v=r55-flight';

const { sin,cos,PI } = Math;
const bladeGlow = paint(0x70ffef,.24,.22,2.2);
const edge = paint(0xc6faff,.17,.51,.79);
const tint = paint(0x66aec1,.21,.68,.19);

function flyingSword(r,base) {
  const sword = r.bone(base,'Jade sword',0,-1.054,0);
  function point(z,width,height,p) {
    // Diamond section. Its two narrow luminous edges taper to one point.
    const u = p*2-1;
    return [u*width,height*(1-Math.abs(u)),z,.79+Math.abs(u)*.38];
  }
  const cuts = [[-2.328,.001,.001],[-1.867,.137,.048],[-.946,.176,.051],
    [.389,.19,.051],[.74,.189,.051],[.855,.131,.053]];
  for(const s of sides) {
    r.patch(sword,silver,4,cuts.length-1,(u,v,i,j)=>{
      const [z,w,h]=cuts[j];
      return point(z,w,h*s,u);
    },s>0);
    r.patch(sword,jade,2,cuts.length-1,(u,v,i,j)=>{
      const [z,w,h]=cuts[j];
      return [s*w*(.82+.18*u),h*(1-u)*.231,z];
    },s>0);
    r.patch(sword,edge,1,cuts.length-1,(u,v,i,j)=>{
      const [z,w]=cuts[j];
      return [s*w*(.968+.057*u),.009*(1-u),z];
    },s>0);
    r.stroke(sword,bladeGlow,cuts.map(([z,w])=>[s*w,.002,z,.009,.011]),[1,0,0],6,.57);
    r.stroke(sword,tint,[
      [s*.004,.005,-2.255,.002],[s*.065,.029,-1.773,.019,.008],
      [s*.073,.033,.212,.023,.01],[s*.101,.029,.727,.04,.015]
    ],[1,0,0],6,.57);
  }
  // Keep the luminous spine flush with the diamond section under the
  // trailing boot. The bare tip and the handguard still catch the light.
  const spine=r.fitted?[[0,.049,.177,.008,.002],[0,.049,.36,.008,.002]]:
    [[0,.058,-1.512,.008,.009],[0,.056,.471,.008,.009]];
  r.stroke(sword,bladeGlow,[
    [0,.004,-2.309,.001],[0,.057,-1.761,.022,.012],
    ...spine,[0,.061,.781,.03,.012]
  ],[1,0,0],6,.49);
  for(let j=0;j<4;j++) {
    const z=-1.649+j*.194;
    for(const s of sides) {
      r.stroke(sword,gold,[[0,.064,z,.003],[s*.085,.04,z+.15,.009],
        [s*.116,.024,z+.153,.002]],[1,0,0],5);
    }
  }
  r.loft(sword,midnight,[[.752,.067],[.924,.076],[1.395,.049],
    [1.491,.077],[1.538,.058],[1.601,.007]],'z');
  for(let i=0;i<8;i++) {
    const z=.918+i*.059, w=.074-i*.0035;
    r.loft(sword,i===0||i===7?gold:silk,[
      [z,w],[z+.018,w+.004],[z+.031,w]
    ],'z',.92,10);
  }
  r.loft(sword,gold,[[1.377,.044],[1.413,.092],[1.467,.087],[1.498,.063]],'z',.78,10);
  r.form(sword,jade,0,0,1.503,.059,.059,.104,.63,10);
  for(const s of sides) {
    // Curved guards, multilayered bronze leaves and jade cabochons.
    r.stroke(sword,gold,[
      [s*.026,.029,.881,.071,.094],[s*.142,.039,.847,.076,.079],
      [s*.281,.053,.741,.043,.059],[s*.383,.078,.574,.018,.045],
      [s*.459,.138,.323,.001,.002]
    ],[0,1,0],9,.68);
    r.stroke(sword,jade,[
      [s*.076,.112,.879,.014],[s*.146,.119,.846,.018],
      [s*.291,.105,.732,.013],[s*.406,.126,.554,.003]
    ],[0,1,0],6);
    for(let i=0;i<3;i++) {
      const k=i*.08;
      r.panel(sword,i===0?brass:gold,[
        [s*.097,.063,.741+k],[s*.216,.094,.684+k],
        [s*(.363+k*.52),.136,.46+k*2.6],[s*.246,.106,.774+k],
        [s*.141,.088,.826+k]
      ],[0,.046,0]);
    }
    r.socket(sword,s*.173,.031,.828,s<0?'L.Sword wake':'R.Sword wake');
  }
  r.form(sword,gold,0,.054,.813,.127,.082,.174,.64,12);
  r.form(sword,jade,0,.111,.827,.066,.053,.11,.66,12);
  r.socket(sword,0,0,1.581,'Jade core');
  return sword;
}

function lotus(r,head) {
  r.form(head,hairDark[0],0,.171,.055,.061,.076,.061,.83,12);
  r.stroke(head,hairDark[0],[
    [0,.134,.102,.036,.031],[0,.112,.1,.042,.03],[0,.094,.1,.049,.026]
  ],[1,0,0],8);
  r.loft(head,gold,[[.143,.069,.066,0,.057],[.177,.071,.065,0,.057],
    [.188,.056,.061,0,.057]],'y',.93,12);
  for(let i=0;i<7;i++) {
    const a=i/7*TAU;
    const pt=(h,w,a0,radius)=>[sin(a+a0)*radius,h,.056+cos(a+a0)*radius,w,w*.29];
    r.stroke(head,gold,[pt(.153,.025,0,.055),pt(.179,.034,0,.064),
      pt(.21,.024,.097,.061),pt(.246,.012,.109,.071),pt(.267,.001,.125,.091)],
      [cos(a),0,-sin(a)],6);
    r.stroke(head,jade,[pt(.16,.003,0,.068),pt(.182,.004,0,.077),
      pt(.203,.002,.076,.071)],[1,0,0],4);
  }
  r.stroke(head,gold,[[-.157,.181,.049,.002],[-.099,.182,.048,.007],
    [.116,.182,.047,.007],[.147,.183,.046,.002]],[0,1,0]);
  r.form(head,jade,.123,.183,.048,.016,.014,.014,.53,8);
  for(const s of sides) {
    r.stroke(head,gold,[
      [s*.063,.116,.003,.003],[s*.092,.084,.038,.006],
      [s*.074,.114,.107,.007],[s*.045,.141,.136,.003]
    ],[0,1,0]);
  }
}

function robes(r,h) {
  const {hips,chest,head,limbs}=h;
  const hair=longHair(r,head,false);
  lotus(r,head);
  r.loft(chest,snow,[
    [.037,.141,.116,0,.009],[.132,.176,.132,0,.009],[.247,.205,.145],
    [.338,.221,.137],[.377,.2,.115],[.415,.097,.088],[.452,.073,.069]
  ],'y',.86);
  r.loft(chest,gold,[[.411,.104,.092],[.424,.094,.086],[.436,.08,.077]]);
  r.loft(hips,midnight,[[.037,.181,.144,0,.009],[.064,.19,.148,0,.009],
    [.145,.183,.136,0,.009],[.168,.163,.122,0,.009]],'y',.79);
  for(const y of [.053,.146]) {
    r.loft(hips,gold,[[y,.19,.151,0,.009],[y+.009,.192,.151,0,.009]],'y',.79);
  }
  for(const s of sides) crest(r,hips,jade,0,.104,.157*s,.064,s>0);
  crest(r,chest,jade,0,.308,.149,.073,true);
  // Diagonal crossed collar strips and branching embroidery.
  for(const s of sides) {
    const bias=s*.009;
    r.stroke(chest,ocean,[
      [s*.079,.414,.062,.058,.023],[s*.109,.418,-.012,.055,.026],
      [s*.101,.368,-.102,.049,.027],[s*.042,.267,-.149+bias,.052,.023],
      [-s*.047,.169,-.144+bias,.047,.021],[-s*.129,.031,-.086,.032,.016]
    ],[1,0,0],8,.63);
    r.stroke(chest,gold,[
      [s*.063,.396,-.09,.005],[s*.024,.31,-.166+bias,.007],
      [-s*.058,.203,-.168+bias,.006],[-s*.104,.112,-.134+bias,.005]
    ],[1,0,0],6);
    r.stroke(chest,snow,[
      [s*.118,.052,.103,.038,.024],[s*.143,.152,.114,.056,.03],
      [s*.156,.264,.112,.066,.027],[s*.151,.36,.083,.075,.038],
      [s*.15,.395,.019,.069,.029],[s*.158,.369,-.091,.051,.022],
      [s*.141,.268,-.119,.05,.021],[s*.104,.074,-.11,.031,.013]
    ],[1,0,0],10,.76);
    r.stroke(chest,gold,[
      [s*.046,.036,.14,.004],[s*.082,.216,.153,.009],
      [s*.07,.303,.145,.009],[s*.125,.372,.121,.007],
      [s*.179,.391,.059,.005]
    ],[1,0,0]);
  }
  // The untucked lower part follows the leading thigh over the bend of
  // the knee, keeping the embroidered centre panel on top of the leg.
  const lead=limbs[0];
  function tabard(u,t,depth=0) {
    const v=u*2-1;
    const x=-.094*clamp(t*3.5)+v*(.126+.026*t);
    const y=.053-t*(.802-.051*Math.abs(v));
    const z=-.154+.027*t+.037*v*v+.008*sin(v*11)-depth;
    const w=clamp((t-.535)/.245);
    return t<.44 ? [x,y,z,.96+.09*sin(v*11),lead.thigh,clamp(t*3.75)]
      : [x,y,z,.97+.09*sin(v*11),lead.shin,w,lead.thigh];
  }
  r.patch(hips,ocean,10,14,(u,t)=>tabard(u,t));
  for(const s of sides) {
    r.patch(hips,snow,3,14,(u,t)=>tabard(.5+s*(.278+.221*u),t,.004));
    r.patch(hips,gold,1,14,(u,t)=>tabard(.5+s*(.27+.018*u),t,.007));
    r.patch(hips,jade,1,14,(u,t)=>tabard(.5+s*(.314+.037*u),t,.007));
    swirl(r,hips,tabard,s,.773);
  }
  const tails=[];
  for(const {s,id,thigh,shin,foot,arm,fore,hand} of limbs) {
    mantle(r,arm,s,snow,gold,brass);
    // Wide outer sleeves are bound to the upper arm and forearm through
    // a folded elbow, ending in a gold-inlaid fitted bracer.
    r.loft(arm,snow,[
      [-.016,.089,.1],[-.101,.084,.087],[-.18,.091,.108,0,.009],
      [-.257,.092,.122,0,.024,.93,fore,.1],
      [-.303,.09,.123,0,.041,.86,fore,.37],
      [-.345,.098,.142,0,.059,.92,fore,.78],
      [-.399,.12,.184,0,.104,1,fore,.98],
      [-.449,.126,.203,0,.129,1,fore,1],
      [-.476,.107,.179,0,.113,1,fore,1]
    ],'y',.8);
    for (let j=0;j<2;j++) {
      const y=-.094-j*.043;
      r.loft(arm,j===0?ocean:gold,[[y,.09,.097,0,.003],[y-.015,.089,.098,0,.003]]);
    }
    r.loft(fore,ocean,[[-.12,.128,.203,0,.128],[-.161,.126,.201,0,.127],
      [-.173,.12,.187,0,.118],[-.172,.075,.085,0,.035]],'y',.8);
    r.loft(fore,gold,[[-.132,.13,.206,0,.127],[-.142,.13,.206,0,.127]],'y',.8);
    r.loft(fore,brass,[[-.119,.064],[-.153,.061],[-.217,.046],[-.264,.042]],'y',.78);
    for(let j=0;j<3;j++) {
      const y=-.17-j*.042, rad=.062-.007*j;
      r.loft(fore,gold,[[y,rad],[y-.008,rad+.003],[y-.029,rad-.005]],'y',.81,10);
    }
    r.form(fore,jade,s*.055,-.189,0,.011,.026,.017,.71,8);
    r.loft(shin,pearl,[[-.043,.073,.084],[-.106,.075,.086,0,.014],
      [-.172,.071,.084,0,.016],[-.334,.051,.061,0,.008],[-.42,.05,.058]],'y',.88);
    for (const q of sides) {
      r.stroke(shin,gold,[
        [q*.007,-.334,-.056,.001],[q*.033,-.267,-.052,.003],
        [q*.045,-.189,-.05,.005],[q*.072,-.115,-.017,.002]
      ],[1,0,0],5);
    }
    r.loft(shin,gold,[[-.08,.079,.091,0,.012],[-.101,.079,.091,0,.012]]);
    r.stroke(foot,gold,[
      [0,-.032,.059,.012,.009],[s*.054,-.057,.001,.009,.008],
      [s*.046,-.063,-.164,.008,.005],[0,-.061,-.209,.004,.005]
    ],[0,1,0],5);
    // Front fall and double split train start at different points on the
    // sash. Each has its own airborne phase, including a narrow silk streamer.
    const train=flowChain(r,hips,id+'Train',s*.091,.098,.069,1.08);
    const scarf=flowChain(r,hips,id+'Sash',s*.156,.132,.032,1.166);
    const front=flowChain(r,hips,id+'Skirt',s*.117,.069,-.063,.765);
    const surface = ribbon(r,train,{material:snow,trim:gold,shape:(t,q)=>[
      s*(.002+.133*t),-.016-.023*t,.101+.124*t,
      s*(.028-.108*t),t*(1-.138*Math.abs(q+.22*s))
    ]});
    swirl(r,train.a,surface,s,.742);
    ribbon(r,train,{material:ocean,trim:gold,wave:.009,shape:(t,q)=>[
      s*(-.056+.003*t),.014+.014*t,.044+.026*t,
      s*(.017-.106*t),t*(.901-.095*Math.abs(q))
    ]});
    ribbon(r,scarf,{material:silk,trim:gold,wave:.008,folds:1,design:false,shape:(t,q)=>[
      s*(.027+.171*t),.042*sin(PI*t),.023+.014*t,.011*sin(t*5),t*(1-.057*Math.abs(q))
    ]});
    ribbon(r,front,{material:snow,trim:gold,folds:2,shape:(t,q)=>[
      s*(.041+.098*t),-.048-.039*t,.098+.057*t,
      s*.057,t*(1-.18*Math.abs(q))
    ]});
    tails.push({s,train,scarf,front});
  }
  return {hair,tails};
}

export function createBlade(r) {
  const base=r.bone(r.base,'Balance');
  flyingSword(r,base);
  const h=human(r,base,{suit:midnight,boots:pearl,gloves:paint(0xe9af85,.75),
    eye:0x187170,hair:hairDark[0],openHand:true});
  const {hair,tails}=robes(r,h);
  const {hips,chest,head,limbs}=h;
  if(r.fitted)yoke(r,chest);
  const target=new Vector3(),pole=new Vector3();
  const bootGoals=sides.map(s=>new Quaternion().setFromAxisAngle(new Vector3(0,1,0),s<0?.077:-.55));
  return r.build(({time,speed,turn,pitch,hit,boost,takeoff,reduced,
    bankLoad=0,liftLoad=0,thrust=0,pulse=0},power)=>{
    const fly=smooth(takeoff), velocity=clamp(speed/238);
    const wind=clamp(fly*.53+velocity*.39+boost*.26);
    const drift=turn-.78*bankLoad;
    const dash=sprintAmount(boost);
    const kick=hit*(reduced?.25:1);
    const sway=reduced?0:.022*sin(time*2.37);
    base.position.y=(1-fly)*sway-.026*kick;
    base.rotation.set(-.081*boost+.029*fly+.07*kick,turn*.053,-turn*.103+kick*.18);
    hips.position.set(.038*turn,-.126-.071*fly-.083*boost-.063*kick+sway*.39-.042*thrust-.031*pulse,.005);
    chest.rotation.set(-.121-.33*wind-.233*boost+pitch*.084+.304*kick-.106*thrust+.107*liftLoad,
      -.293-.159*turn,-turn*.241+sway-.137*bankLoad,'YXZ');
    head.rotation.set(.051+.285*wind+.123*boost+pitch*.027-.152*kick,
      .288-turn*.29-.23*bankLoad+.037*sin(time),turn*.103-sway,'YXZ');
    if(dash) {
      // Sink into the lead foot before solving both boot contacts.
      base.rotation.x-=.068*dash;
      hips.position.y-=.083*dash;
      hips.position.z-=.069*dash;
      blendRotation(chest,dash,-.968+.061*pitch+.128*kick+.076*liftLoad,
        -.181-.119*turn,.048-.237*turn-.079*bankLoad);
      blendRotation(head,dash,.916+.069*pitch-.105*kick,.177-.245*turn-.164*bankLoad,.116*turn);
    }
    for(let i=0;i<limbs.length;i++) {
      const {s,arm,fore,hand,thigh,shin,foot}=limbs[i];
      target.set(s*.069,r.fitted?(s<0?-.9125:-.9085):-.906,s*.231).sub(hips.position);
      pole.set(s*(.367+(s>0?.219:-.048)*dash),-.141,-1);
      reach(thigh,shin,target,pole);
      lockRotation(foot,null,thigh,shin,bootGoals[i]);
      if(s<0) {
        arm.rotation.set(-.12-.413*wind+.17*pitch+.169*pulse,
          .07-.29*turn,-.236-.534*fly-.29*turn-.41*power+boost*.18-kick*.22,'YXZ');
        fore.rotation.set(.356+.37*fly+.217*boost+.52*power-.231*pulse,.17+.176*turn,-.13-.24*sway);
        hand.rotation.set(.228+.126*pitch,.12,.226+.27*turn);
      } else {
        arm.rotation.set(-.28-.84*wind-.213*boost-.12*pitch,
          -.231+.214*turn,.219+.47*fly-.19*turn+kick*.43+.185*bankLoad,'YXZ');
        fore.rotation.set(.47-.203*fly,.47,.09+.33*turn);
        hand.rotation.set(.24+kick*.27,.227,-.066+.118*turn);
      }
      if(dash&&s<0) {
        // Sword hand points down the course. The rear arm counterbalances
        // the crouch, clear of both the ponytail and the scabbard.
        blendRotation(arm,dash,2.141+.114*pitch+.108*pulse,.156-.086*turn,-.326-.123*turn-.19*power);
        arm.rotation.z-=.368*sin(PI*dash);
        blendRotation(fore,dash,.562-.123*power,.043+.045*turn,.079);
        blendRotation(hand,dash,.118-.097*pitch,.183,.142);
      } else if(dash) {
        blendRotation(arm,dash,-.293-.071*pitch,-.153+.071*turn,.777-.093*turn);
        blendRotation(fore,dash,.173,.25,.074);
        blendRotation(hand,dash,.168,.211,-.088);
      }
      const {train,scarf,front}=tails[i];
      waveChain(train,time,1.346-.985*wind-.14*power+.18*liftLoad+(.113+.08*power)*dash,s*(.073+.16*power),drift,wind,reduced,s*.43);
      waveChain(scarf,time,1.053-.914*wind-.24*power+.24*liftLoad-.078*dash,s*(.197+.24*power),drift,wind,reduced,s*1.55);
      waveChain(front,time,1.571-.806*wind-.095*dash,s*.26,drift,wind,reduced,s*.97);
    }
    waveChain(hair,time,1.018-.862*wind+.156*boost,.055,drift,wind,reduced,.38);
  });
}
