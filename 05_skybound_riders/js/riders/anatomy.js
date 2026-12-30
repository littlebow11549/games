// Articulated humanoid with independent rigid accessories, continuous fabric
// around elbows and knees, and a two-link solver for grips / boot contact.
import { Quaternion, Vector3 } from '../../vendor/three/three.module.js';
import { clamp, paint, sides } from './rig.js?v=r51';

export const carbon = paint(0x101722,.56,.08);
export const ink = paint(0x060913,.67);
export const steel = paint(0x8399aa,.26,.74);
export const pearl = paint(0xe9f3ff,.32,.24);
export const silver = paint(0xc6d9e9,.26,.69);
export const gold = paint(0xf6b858,.26,.68);
const sclera = paint(0xfff2de,.35);
const maleSkin = paint(0xe9af85,.75);
const bronzeSkin = paint(0xb3755d,.67,0,.076);
const femaleSkin = paint(0xffcab1,.71);
const lips = paint(0xd97774,.58);
const nose = paint(0xa76551,.65);
const warmSkin = paint(0xce8a65,.7);

export const UPPER_ARM = .317, FOREARM = .276, THIGH = .455, SHIN = .429, SOLE = .098;

export function human(r, base, { female = false, suit, boots = suit, gloves = boots,
  eye = 0x328baa, hair = ink, bronze = false, openHand = false }) {
  const skin = female ? femaleSkin : bronze ? bronzeSkin : maleSkin;
  const hips = r.bone(base, 'Hips');
  const chest = r.bone(hips, 'Spine',0,.102,0);
  const head = r.bone(chest, 'Head',0,.538,-.021);
  const limbs = [];
  const w = female ? .825 : 1;
  const shoulder = .205 * w;

  // Hip and spine share the lumbar support. Outer costumes can be armoured
  // independently without pulling the belt through a leaning torso.
  r.loft(hips,female?skin:suit,[
    [-.105,.064,.06,0,0,.4],[-.078,.14,.101,0,.003,.78],
    [-.017,.167,.126,0,.012,.88],[.057,.151,.116,0,.014,.97,chest,.18],
    [.117,.129*w,.098,0,.015,.88,chest,.61],
    [.193,.139*w,.099,0,.011,1,chest,.92],
    [.286,.171*w,.126,0,.004,1,chest,1],
    [.365,.195*w,.136,0,-.004,1,chest,1],
    [.449,.217*w,.116,0,.001,.88,chest,1],
    [.483,.203*w,.096,0,.002,1,chest,1],
    [.501,.142*w,.084,0,.002,1,chest,1],
    [.533,.06,.054,0,0,.84,chest,1]
  ],'y',.84);
  r.loft(chest,skin,[
    [.386,.071*w,.064,0,0,.48],[.433,.064*w,.06,0,0,.74],
    [.498,.052*w,.055,0,-.004,.87,head,.36],
    [.546,.065*w,.064,0,-.007,.87,head,.75]
  ]);
  face(r,head,skin,hair,female,eye);

  for (const s of sides) {
    const id = s < 0 ? 'L.' : 'R.';
    const arm = r.bone(chest,id+'UpperArm',s*shoulder,.353,0);
    const fore = r.bone(arm,id+'Forearm',0,-UPPER_ARM,0);
    const hand = r.bone(fore,id+'Hand',0,-FOREARM,0);
    const thigh = r.bone(hips,id+'Thigh',s*.093,0,0);
    const shin = r.bone(thigh,id+'Shin',0,-THIGH,0);
    const foot = r.bone(shin,id+'Foot',0,-SHIN,0);
    limbs.push({s,id,arm,fore,hand,thigh,shin,foot});
    r.loft(arm,female?skin:suit,[
      [.079,.005,.005,0,0,.84],[.059,.052*w,.059*w,0,0,.97],
      [.014,.081*w,.088*w],[-.053,.084*w,.085*w],
      [-.102,.068*w,.072*w],[-.18,.066*w,.076*w,0,-.008],
      [-.225,.061*w,.067*w],[-.273,.052*w,.055*w,0,.004,.84,fore,.08],
      [-.314,.054*w,.056*w,0,.003,.79,fore,.47],
      [-.36,.061*w,.062*w,0,0,.91,fore,.88],
      [-.392,.061*w,.063*w,0,-.005,1,fore,1],
      [-.454,.054*w,.056*w,0,0,.98,fore,1],
      [-.574,.032*w,.034*w,0,0,.95,fore,1],[-.61,.032*w,.033*w,0,0,.85,fore,1]
    ]);
    r.loft(thigh,suit,[
      [.073,.025,.02],[.03,.085,.097,0,.008],[-.061,.09,.116,0,.018],
      [-.138,.091,.108,0,-.002],[-.242,.083,.095,0,-.005],
      [-.34,.071,.08,0,-.004],[-.398,.062,.067,0,0,.98,shin,.05],
      [-.45,.061,.069,0,-.004,.92,shin,.4],
      [-.51,.059,.064,0,.003,.87,shin,.95],[-.569,.068,.074,0,.009,1,shin,1],
      [-.652,.067,.078,0,.018,1,shin,1],
      [-.759,.05,.06,0,.012,.94,shin,1],[-.892,.044,.052,0,0,.88,shin,1]
    ]);
    articulatedHand(r,hand,gloves ?? skin,s,w,!openHand);
    if (female) bareFoot(r,foot,s,skin);
    else boot(r,foot,boots,w);
  }
  return {hips,chest,head,limbs,skin};
}

function articulatedHand(r,hand,mat,s,w,fist) {
  r.loft(hand,mat,[
    [.021,.028*w,.03*w],[0,.032*w,.035*w],[-.059,.026*w,.047*w],
    [-.095,.025*w,.044*w],[-.104,.014*w,.028*w,0,0,.67]
  ],'y',.78,r.low?6:10);
  for (let i=0;i<4;i++) {
    const z = (i-1.5)*.021*w;
    const drop = (i===1?.187:i===0?.177:i===2?.178:.159)*w;
    const contour = fist ? [
      [.005*s,-.081,z,.012,.011,.87],[.009*s,-.114,z,.013,.011],
      [-.007*s,-.132,z,.013,.011],[-.045*s,-.132,z,.012,.011],
      [-.062*s,-.105,z,.011,.01],[-.048*s,-.094,z,.004,.005,.8]
    ] : [
      [.004*s,-.089,z,.013,.011],[.001*s,-.12,z*1.09,.011,.01],
      [-.011*s,-(drop+.125)*.5,z*1.2,.009,.009],
      [-.018*s,-drop,z*1.32,.007,.007],[-.02*s,-drop-.005,z*1.33,.002,.002]
    ];
    r.stroke(hand,mat,contour,[0,0,1],r.high?7:4);
  }
  r.stroke(hand,mat,[
    [0,-.02,-.021,.018],[-.021*s,-.045,-.042,.017],
    [-.042*s,-.07,-.054,.014],[-.051*s,-.105,fist?-.025:-.065,.01]
  ],[1,0,0],6);
}

function bareFoot(r,foot,s,skin) {
  r.loft(foot,skin,[
    [.066,.037,.041],[.028,.04,.046,0,.003],[-.011,.042,.051,0,.001],
    [-.036,.041,.085,0,-.029],[-.048,.043,.107,0,-.051],
    [-.063,.044,.106,0,-.053],[-.071,.038,.101,0,-.052],[-.075,.014,.037,0,-.039]
  ],'y',.83);
  for (let i=0;i<5;i++) {
    const t=i/4, radius=.0117-.004*t;
    r.form(foot,skin,s*(.0168*i-.031),-.059,-.156+.027*t*t,
      radius,radius*1.19,.034-.013*t,.84,7,4);
  }
}

function boot(r,foot,mat,w) {
  r.loft(foot,mat,[
    [.064,.042*w,.051],
    [.009,.046*w,.058,0,-.001,.95],
    [-.034,.054*w,.088,0,-.032,.87],
    [-.061,.056*w,.135,0,-.069],[-.087,.059*w,.139,0,-.073],
    [-.089,0,0,0,-.074,.45]
  ],'y',.6);
  r.loft(foot,ink,[
    [-.081,.057*w,.138,0,-.073],[-.087,.06*w,.141,0,-.073],
    [-SOLE,.058*w,.139,0,-.074],[-SOLE,0,0,0,-.074,.78]
  ],'y',.55);
}

function face(r,head,skin,hair,female,eyeColor) {
  const w = female ? .93 : 1;
  const jaw = female ? .826 : 1;
  const n = r.high ? 44 : r.low ? 16 : 32;
  // Continuous sculpt from the chin to the crown. Concentrating more
  // samples around the central meridian defines the bridge and nasal tip
  // without a hard seam. Width/depth follow the orbital and jaw contours.
  const rows = [
    [female?-.094:-.1,.008,.008,-.062],
    [female?-.088:-.094,.028*jaw,.028,-.051],
    [-.075,.052*jaw,.061,-.022],
    [-.065,.059*w,.073,-.012],
    [-.059,.062*w,.078,-.009],
    [-.05,.066*w,.081,-.006],
    [-.043,.069*w,.082,-.004,.001],
    [-.039,.07*w,.083,-.003,.006],
    [-.036,.071*w,.084,-.003,.013],
    [-.033,.072*w,.085,-.002,.015],
    [-.03,.073*w,.087,0,.014],
    [-.021,.077*w,.091,.004,.011],
    [-.01,.078*w,.092,.005,.007],
    [.003,.079*w,.092,.007,.005],
    [.013,.079*w,.093,.006,.0025],
    [.021,.08*w,.094,.006,.0013],
    [.036,.081*w,.094,.007],[.055,.083*w,.095,.009],
    [.092,.077*w,.086,.009],[.121,.059*w,.069,.012],
    [.139,.029*w,.034,.013],[.143,0,0,.015]
  ];
  if (skin===bronzeSkin) {
    // A stronger jaw line on the varsity rider, with a smooth cheek
    // transition into the smile and a broader nasal bridge.
    for (const row of rows) {
      if (row[0]<=-.059 || row[0]>=-.021) continue;
      const t=(row[0]+.059)/.038;
      row[1]=.062+.015*t+.0018*Math.sin(Math.PI*t);
      row[2]=.078+.013*t;
      row[3]=-.009+.013*t;
    }
  }
  const complexion=skin.slice();
  const bell=t=>Math.exp(-t*t);
  r.patch(head,complexion,n,rows.length-1,(u,v,i,j)=>{
    const [y,rx,rz,center,bridge=0]=rows[j];
    const q = u*2-1;
    const a = Math.PI * (.35*q+.65*q*q*q);
    const x=rx*Math.sin(a);
    const radius=Math.max(0,1-Math.abs(Math.sin(a))**(2/.86))**.43;
    const front=Math.cos(a)>0;
    let z=center+(front?-1:1)*rz*radius;
    const side=Math.abs(x);
    const cheek=front ? bell((side-.043)/.023)*bell((y+.022)/.016) : 0;
    const eye=front ? bell((side-.033)/.022)*bell(y/.011) : 0;
    const tip=front ? bell(x/(female?.0085:skin===bronzeSkin?.012:.011))*bridge : 0;
    const nostril=front ? bell((side-(female?.008:.01))/.005)*bell((y+.037)/.004) : 0;
    z+=.0011*eye-.0014*cheek-tip*(female?.89:1.14)-nostril*.0056;
    const flush=(female?.317:.146)*cheek+tip*8;
    complexion[1]=skin[1]*(1-flush);
    complexion[2]=skin[2]*(1-flush*.69);
    const shadow=front ? .23*bell(x/.014)*bell((y+.04)/.004)+.13*eye : 0;
    return [x,y,z,.97-.14*bell((y+.091)/.012)-shadow+.029*cheek];
  },true);
  for (const s of sides) {
    r.form(head,skin,s*.078*w,-.009,.01,.014,.031,.017,1,r.low?6:10);
    if (!r.low) r.form(head,warmSkin,s*.088*w,-.009,.011,.005,.02,.009,1,8);
  }
  const lipsLength = female?.021:.024;
  const smile = female || skin===bronzeSkin ? -.055 : -.059;
  for (const s of sides) {
    if(!r.low) r.form(head,nose,s*(female?.006:.008),-.0386,
      female?-.093:-.094,.0024,.001,.0017,1,7,3);
    r.stroke(head,female?lips:nose,[
      [0,-.059,-.088,.0014,.0022],[s*.004,-.0584,-.088,.0016,.0022],
      [s*.007,-.058,-.0876,.0019,.0022],[s*.012,-.058,-.087,.0016,.0021],
      [s*.016,-.058,-.0857,.0012,.0018],
      [s*lipsLength,smile,-.083,.0003,.0008]
    ],[0,1,0],5);
  }
  r.stroke(head,female?lips:warmSkin,[
    [-lipsLength,smile,-.083,.0003],
    [-.014,-.0594,-.0857,.0011,.0018],[-.009,-.0605,-.087,.0018,.0021],
    [0,-.061,-.0874,.0023,.0026],[.009,-.0605,-.087,.0018,.0021],
    [.014,-.0594,-.0857,.0011,.0018],[lipsLength,smile,-.083,.0003]
  ],[0,1,0],6);
  // Eyes remain visible through the driver’s amber visor.
  const iris = paint(eyeColor,.35,.05,.31);
  const brow = female ? paint(0xa96a43,.74) : hair[0] > .4 ? paint(0x865741,.67) : hair;
  for (const s of sides) {
    const eyeY = -.001, eyeH = female ? .0074 : .0063;
    const contour = (u,t,o=0) => [
      s*w*(.015+u*.04), eyeY + (u-.5)*(female?.002:.005) + Math.sin(u*Math.PI)*eyeH*t,
      -.0877 + u*u*.016 + .004*u + o
    ];
    r.patch(head,sclera,r.low?6:10,r.low?2:3,(u,v)=>contour(u,2*v-1),s>0);
    for (const [mat,rad,offset] of [[ink,eyeH,-.00056],[iris,eyeH*.915,-.001],[ink,eyeH*.536,-.0014]]) {
      r.patch(head,mat,r.low?6:14,r.low?1:2,(u,v)=>{
        const a=u*Math.PI*2;
        return [...contour(.46+rad*Math.cos(a)*v/.04,v*rad*Math.sin(a)/eyeH,offset),1-.45*Math.sin(a)*v];
      });
    }
    r.form(head,sclera,...contour(.388,.346,-.00187),.00154,.00154,.00154,1,6,3);
    if (!r.low) r.form(head,sclera,...contour(.538,-.27,-.00187),.0007,.0007,.0007,1,6,3);
    const lid = Array.from({length:12},(_,i)=>[
      ...contour(i/11,1,-.0009),.00052+.00098*i/11,.00087
    ]);
    if(female) lid.push([s*.058*w,.002,-.066,.00012,.00024]);
    r.stroke(head,ink,lid,[0,1,0],5);
    if(!r.low && female) {
      const lower=Array.from({length:8},(_,i)=>[
        ...contour(.167+.821*i/7,-1,-.0003),.00016+.0004*i/7
      ]);
      r.stroke(head,warmSkin,lower,[0,1,0],4);
      for(let i=0;i<3;i++) {
        const a=.84+i*.048;
        const [x,y,z]=contour(a,1,-.0006);
        r.stroke(head,ink,[[x,y,z,.00062],[x+s*.003,y+.001,z-.0004,.00045],
          [x+s*.005,y+.003,z-.001,.00005]],[0,1,0],4);
      }
    }
    r.stroke(head,brow,[
      [s*.012*w,female?.017:.012,-.088,.0014],
      [s*.026*w,female?.02:.016,-.085,female?.0019:.004],
      [s*.039*w,.021,-.081,female?.002:.003],
      [s*.047*w,.021,-.078,female?.0015:.0025],[s*.065*w,.016,-.064,.0003]
    ],[0,1,0],5);
  }
}

const down = new Vector3(0,-1,0);
const axis = new Vector3(), normal = new Vector3();
const elbow = new Vector3(), local = new Vector3();
const inverse = new Quaternion(), lower = new Quaternion();

// Anchor and pole are in the parent space of the upper link. Solver uses
// squared lengths before applying the inverse upper rotation to the forearm.
export function reach(upper, fore, target, pole) {
  const a = -fore.position.y;
  const b = upper.name.includes('Thigh') ? SHIN : FOREARM;
  axis.copy(target).sub(upper.position);
  const distance = clamp(axis.length(), Math.abs(a-b) + .0001, a+b-.0001);
  axis.normalize();
  normal.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
  const t = (a*a - b*b + distance*distance) / (2*distance);
  elbow.copy(axis).multiplyScalar(t).addScaledVector(normal, Math.sqrt(Math.max(0,a*a-t*t)));
  local.copy(elbow).normalize();
  upper.quaternion.setFromUnitVectors(down,local);
  inverse.copy(upper.quaternion).invert();
  local.copy(axis).multiplyScalar(distance).sub(elbow).normalize();
  lower.setFromUnitVectors(down,local);
  fore.quaternion.copy(inverse).multiply(lower);
}

export function lockRotation(end, parent, upper, fore, goal) {
  const q = end.quaternion.copy(upper.quaternion).multiply(fore.quaternion);
  if (parent) q.premultiply(parent.quaternion);
  q.invert().multiply(goal);
}
