// Articulated humanoid with independent rigid accessories, continuous fabric
// around elbows and knees, and a two-link solver for grips / boot contact.
import { Quaternion, Vector3 } from '../../vendor/three/three.module.js';
import { clamp, paint, sides } from './rig.js?v=r54-infinity';

export const carbon = paint(0x101722,.56,.08);
export const ink = paint(0x060913,.67);
export const steel = paint(0x8399aa,.26,.74);
export const pearl = paint(0xe9f3ff,.32,.24);
export const silver = paint(0xc6d9e9,.26,.69);
export const gold = paint(0xf6b858,.26,.68);
const maleSkin = paint(0xe4ac91,.73);
const bronzeSkin = paint(0xc78970,.67,0,.034);
const femaleSkin = paint(0xffcabc,.71);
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
  face(r,head,skin);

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

// Measurements across the neutral atlas, in native pixels. Separate skull
// profiles align the painted brow, canthus, nasal wings, mouth and chin.
const heads={
  // centre, eye line, half eye spacing, mouth line, chin, width, jaw, length, nose
  blade:[234,369,68,515,597,.979,.941,1,1],
  angel:[666,367,70,506,592,.953,.83,.948,.818],
  pilot:[1090,363,70,509,599,1.011,1.041,1.024,1.116],
  psy:[1529,356,70,498,591,1,.993,.987,1.022],
  armor:[1966,364,70,512,597,1.017,1.045,1.023,1.09]
};
const bell=x=>Math.exp(-x*x);
const fade=x=>{x=clamp(x);return x*x*(3-2*x);};
function face(r,head,skin){
  const [cx,cy,spacing,mouth,chin,width,jaw,length,bridge]=heads[r.root.name];
  const female=r.root.name==='angel';
  // Midline depth and transverse radii form the actual forehead, eye sockets,
  // cheek planes, muzzle and jaw. Denser arc sampling around the nose and lips.
  const rings=[
    [-.104,.002,.005,-.057],[-.100,.023,.024,-.052],[-.094,.034,.043,-.038],
    [-.087,.043,.053,-.03],[-.078,.054,.065,-.017],[-.071,.058,.071,-.011],
    [-.066,.06,.075,-.008],[-.062,.061,.077,-.006],[-.059,.062,.078,-.005],
    [-.055,.063,.079,-.004],[-.05,.064,.08,-.003],[-.045,.066,.081,-.003],
    [-.042,.067,.082,-.002,.002],[-.039,.069,.083,-.002,.008],
    [-.035,.071,.084,-.001,.016],[-.031,.072,.085,0,.018],
    [-.026,.074,.086,.001,.015],[-.02,.076,.088,.002,.012],
    [-.012,.078,.09,.003,.009],[-.007,.079,.09,.004,.007],
    [0,.079,.091,.005,.005],[.007,.079,.092,.005,.004],
    [.014,.079,.093,.006,.002],[.021,.08,.094,.006,.001],
    [.029,.081,.094,.006],[.041,.082,.095,.006],[.058,.082,.095,.008],
    [.081,.08,.091,.009],[.1,.073,.084,.011],[.12,.059,.069,.012],
    [.138,.031,.037,.013],[.143,0,0,.015]
  ];
  const n=r.low?30:r.high?66:48;
  r.patch(head,skin,n,rings.length-1,(u,v,i,j)=>{
    const [y,rx,rz,cz,tip=0]=rings[j];
    const q=u*2-1, phi=Math.PI*(.245*q+.755*q*q*q);
    const front=Math.cos(phi), s=Math.sin(phi), px=Math.abs(s);
    const w=width+(jaw-width)*fade((-y-.024)/.058);
    const x=rx*s*w, side=Math.abs(x);
    let z=cz-Math.sign(front)*rz*Math.max(0,1-px**2.35)**(1/2.35);
    const nose=bell(x/(.0097*bridge))*tip*bridge;
    const ala=bell((side-.0096*bridge)/.0048)*bell((y+.037)/.0042);
    const orbit=bell((side-.033*width)/.0215)*bell(y/.0105);
    const brow=bell((side-.029)/.024)*bell((y-.015)/.008);
    const cheek=bell((side-.047)/.022)*bell((y+.019)/.015);
    const upper=bell(x/.022)*bell((y+.058+.0018*bell(x/.003))/.0038);
    const lower=bell(x/.02)*bell((y+.064)/.0038);
    const lip=(.0035*upper+.0045*lower-.0018*bell(x/.022)*bell((y+.061)/.0015));
    if(front>0)z+=.0042*orbit-.0029*cheek-nose-.0059*ala-.0024*brow-lip;
    const vertical=y>0?cy-y*2220:y>-.061?cy-y*(mouth-cy)/.061:mouth-(y+.061)*(chin-mouth)/.043;
    // Walk the UV toward the centre beneath the chin to keep hair and costume
    // out of the painted skin. The side profile rolls into the ear material.
    const sx=-x*spacing/(.0331*width)*(1-.155*px**3-.14*fade((-y-.048)/.056));
    const t=fade((front-.21)/.39)*fade((.139-y)/.035)*fade((y+.104)/.009);
    return [x,y*length,z,.98-.07*orbit,undefined,0,head,
      (cx+sx)/2172,1-vertical/724,-t];
  },true,-1);
  for(const s of sides){
    r.form(head,skin,s*.078*width,-.007,.006,.012,.029,.016,1,10,6);
    r.form(head,warmSkin,s*.087*width,-.006,.003,.004,.018,.009,1,8,5);
    // Tapered ear rim, tragus and lobe.
    r.stroke(head,skin,[
      [s*.078*width,.009,-.004,.002],[s*.085*width,.017,.001,.0037],
      [s*.091*width,.011,.006,.0038],[s*.091*width,-.004,.01,.0034],
      [s*.086*width,-.022,.006,.0026],[s*.081*width,-.03,.003,.0015]
    ],[0,0,1],5);
    if(female){
      r.form(head,gold,s*.082,-.035,-.001,.005,.005,.005,1,7,4);
      r.stroke(head,gold,[[s*.082,-.035,-.001,.001],[s*.081,-.052,.001,.001]],[1,0,0],4);
      r.form(head,pearl,s*.081,-.057,.001,.0047,.008,.0047,.84,7,4);
    }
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
