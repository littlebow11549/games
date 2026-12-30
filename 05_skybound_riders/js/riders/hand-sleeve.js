// The sleeves are cut from a single set of cross sections. Two adjacent
// materials share the same edge, including its two skeleton weights.
import {paint} from './rig.js?v=r55-flight';
import {clamp,mix,smooth} from '../math.js?v=r54-world';
import {gold,steel,carbon,ink} from './anatomy.js?v=r55-flight';

const {sin,cos,PI,abs,pow,sign}=Math;
const pearl=paint(0xfff8e9,.291,.085,.252);
const cyan=paint(0x63ddff,.23,.13,1.75);
const gloves=paint(0x344158,.527,.089,.058);
const alloy=paint(0xbdcedf,.32,.62,.069);
export const uniforms={
  blade:{shell:paint(0xeff5ff,.628,0,.211),rib:paint(0x093064,.516,.094,.155),
    thread:gold,seam:paint(0xb8772e,.351,.45,.081),accent:paint(0x02b6a7,.255,.291,.502),
    skin:paint(0xe9af85,.66)},
  angel:{shell:paint(0xffebdb,.55,0,.231),rib:paint(0xfff7ef,.441,.037,.235),
    thread:paint(0xf3bd78,.347,.41,.173),seam:paint(0xd99857,.42,.28,.083),accent:pearl,
    skin:paint(0xffcab1,.71)},
  pilot:{shell:paint(0x252736,.59,.043,.024),rib:ink,thread:paint(0xffa60a,.36,.24,.123),
    seam:gloves,accent:cyan,skin:carbon,gloved:true},
  psy:{shell:paint(0xfaf4e4,.502,.061,.174),rib:paint(0x451284,.677,.015,.204),thread:pearl,
    seam:paint(0x27103b,.663,.038,.15),accent:paint(0xb449ff,.27,.22,1.17),
    skin:paint(0xb3755d,.67,0,.076)},
  armor:{shell:paint(0x36485e,.31,.679,.056),rib:paint(0x1752a7,.281,.504,.168),thread:alloy,
    seam:steel,accent:cyan,skin:paint(0x1a2433,.439,.343,.054),gloved:true}
};
for(const [name,uniform] of Object.entries(uniforms))uniform.name=name;

// Distances from the elbow, radii and local values, in millimetres.
// The final row of each strip is also the first of the next strip.
const profiles={
  blade:[
    ['shell',3,[99,67,63],[134,69,67],[159,63,61],[179,68,64],
      [195,67,66],[206,60,58],[212,50,48,.64],[213,46,42,.46]],
    ['rib',0,[214,47,43,.71],[215,48,44]],
    ['seam',0,[217,50,45]],
    ['thread',0,[219,51,46,1.22],[223,51,46],[225,49,45,.84]],
    ['rib',0,[226,48,44,.71],[233,47,43,1.17],[246,45,41,.92],[248,45,41,.72]],
    ['thread',0,[249,46,42],[252,46,42,1.25],[253,45,41]],
    ['rib',0,[254,44,40,.84],[259,43,39],[263,41,35],[266,37,30,.87]],
  ],
  angel:[
    ['shell',3,[97,66,63],[136,66,61],[163,72,67],[188,71,66],
      [201,63,60],[209,59,54],[215,50,46,.73],[218,45,41,.57]],
    ['rib',0,[219,44,41],[222,46,41,1.138],[225,44,39],[227,41,36,.657]],
    ['thread',0,[228,42,37],[229,43,38,1.23],[231,42,37]],
    ['rib',0,[232,41,36,.761],[236,42,37],[241,41,36,.91],[243,40,35,.779]],
    ['thread',0,[244,41,36],[246,41,36,1.3],[247,40,35]],
    ['rib',3,[249,39,34],[253,40,33,1.14],[257,39,32],[260,35,29,.78]],
  ],
  pilot:[
    ['shell',3,[101,62,60],[151,60,57],[178,61,60],[189,57,55,.76],[193,53,51,.54]],
    ['rib',0,[195,55,52],[197,56,53]],
    ['thread',0,[199,56,53,1.15],[211,54,51],[213,53,50,.85]],
    ['rib',0,[215,52,49,.67],[217,53,51],[219,54,51]],
    ['seam',0,[223,54,51,1.1],[242,49,45],[244,48,44,.8]],
    ['rib',0,[246,46,42,.78],[248,46,42,1.12]],
    ['thread',0,[249,46,42],[252,46,42,1.14]],
    ['rib',0,[254,45,41],[258,44,39,.81],[264,42,35],[268,39,31,.91]],
  ],
  psy:[
    ['shell',0,[102,72,67],[133,73,69],[153,68,63,.98],[163,65,60,.779],
      [173,68,63,.98],[185,71,67,1.05],[195,66,61,.93],[202,55,50,.63],[204,50,46,.46]],
    ['seam',0,[205,51,47],[206,52,48,1.15]],
    ['rib',1,[208,53,49,.84],[211,54,50],[217,54,50,1.09]],
    ['thread',1,[222,54,50]],
    ['rib',1,[225,54,50,.93],[230,53,49]],
    ['thread',1,[235,52,48,1.13]],
    ['rib',1,[241,51,47],[249,49,44,1.05],[254,47,41],[257,43,37,.82]],
    ['seam',0,[258,40,34,.82],[259,38,31]],
    ['accent',0,[261,37,30,.71]],
  ],
  armor:[
    ['shell',0,[84,63,60],[109,63,61,.8],[116,61,58,.51]],
    ['seam',0,[117,65,62],[121,68,65,1.16]],
    ['rib',0,[131,68,65],[169,62,59,.92],[177,61,58,.72]],
    ['thread',0,[180,63,60,1.15],[191,61,58],[195,57,54,.78]],
    ['shell',0,[197,55,52,.57],[200,54,51],[205,54,51,1.11]],
    ['seam',0,[209,57,54],[214,56,53,1.15]],
    ['thread',0,[231,53,50,1.07],[237,52,49],[241,49,46,.83]],
    ['shell',0,[243,47,44,.75],[245,47,44]],
    ['accent',0,[246,47,44],[249,47,44,.881]],
    ['shell',0,[251,46,43],[254,46,42,1.14],[259,44,39],[262,43,37,.674]],
    ['seam',0,[264,43,35],[267,40,32]],
  ]
};

function round(t,p) {
  return abs(t)<1e-8?0:sign(t)*pow(abs(t),p);
}

function drape(name,theta,d) {
  const taper=smooth(-27,134,d)*(1-smooth(164,215,d));
  const gather=(1-smooth(193,216,d))*smooth(115,173,d);
  const crease=cos(5*theta-.032*d+.53*sin(3*theta));
  const twist=sin(3*theta+.057*d+.28);
  const puff=cos(.156*d+1.86*sin(2*theta+.34)+.89*sin(theta));
  const pleat=cos(6*theta+.021*d-.61*sin(2*theta+.83));
  if(name==='psy')return [
    taper*(3.24*puff+1.75*twist)+gather*(2.47*pleat+1.64*crease),
    taper*6.24*sin(2*theta+1.64)+gather*3.12*crease,
    1+taper*(.337*puff+.089*twist)+gather*(.12*pleat+.04*crease)
  ];
  if(name==='pilot')return [
    taper*(2.21*twist+1.22*crease),taper*3.15*twist,1+taper*(.157*twist+.099*crease)
  ];
  return [
    taper*(3.19*crease+1.86*twist)+gather*(2.09*pleat+1.39*puff),
    taper*6.74*sin(2*theta+.022*d)+gather*3.36*crease,
    1+taper*(.336*crease+.122*twist)+gather*(.163*pleat+.11*puff)
  ];
}

function hemline(name,a,d) {
  // Rolled edges run around the same warp as the shell. The decoration
  // inherits the exact displacement, so pull-up and twist cannot unseat it.
  if(name==='armor')return smooth(91,142,d)*(1-smooth(235,269,d))*(4.3*cos(3*a)-2.1*cos(5*a));
  if(name==='blade')return smooth(213,228,d)*(1-smooth(252,267,d))*(3.48*cos(3*a)+1.29*cos(6*a));
  if(name==='angel')return smooth(196,217,d)*1.02*cos(5*a+.2)+smooth(247,260,d)*.559*cos(6*a);
  if(name==='pilot')return smooth(156,196,d)*(1-smooth(218,243,d))*(7.25*cos(a)+2.75*cos(4*a));
  return smooth(174,211,d)*1.69*cos(a+.52);
}

export function fitSleeve(r,upper,fore,hand,s,uniform) {
  const {name}=uniform,armored=name==='armor';
  const n=r.low?(uniform.gloved?20:22):r.high?36:28;
  const first=[[-348,71,69],[-222,72,68],[-81,64,61],[-24,57,56],
    [5,56,55],[31,59,58],[58,63,61]];
  const last=name==='angel'?[259,23,16,.42]:[256,27,17,.49];
  let tail;
  const sample=(a,[d,rx,rz,value=1],lift=0)=>{
    const theta=a-.305;
    let dx=0,dy=hemline(name,a,d);
    if(!armored&&d<216) {
      const [depth,drift,light]=drape(name,a+.233*s,d);
      dx=depth;dy+=drift;value*=light;
    }
    if(name==='angel')dx+=1.05*cos(5*a+.2)*smooth(242,261,d);
    const x=armored?round(sin(theta),.817):sin(theta);
    const z=armored?round(cos(theta),.817):cos(theta);
    const distal=d>162;
    const weight=distal?.482*smooth(248,269,d):1-smooth(-70,61,d);
    return [s*x*(rx+dx+lift)*.001,-(d+dy)*.001,-z*(rz+dx+lift)*.001,
      value,distal?hand:upper,weight];
  };
  const rows=[];
  function strip(key,weave,ring) {
    const section=tail?[tail,...ring]:[...first,...ring];
    tail=section.at(-1);
    rows.push(...ring);
    r.patch(fore,uniform[key],n,section.length-1,(u,v,i,j)=>{
      // Put the extra segments on the face seen over a bent elbow.
      const t=2*PI*u-PI;
      const a=t-.197*sin(t);
      const xyz=sample(a,section[j]);
      if(weave) {
        const distance=section[j][0];
        xyz[7]=a*(weave===1?1.016:.357);
        xyz[8]=distance*(weave===1?.0042:.0037);
      }
      return xyz;
    },s<0,weave);
  }
  for(const [key,weave,...ring] of profiles[name])strip(key,weave,ring);
  strip('rib',0,[last]);
  // Fit badges, pearls and pipings to the cuff in the same coordinates.
  return (x,d,rise=0,light=1)=>{
    let k=1;
    while(k<rows.length-2&&rows[k][0]<d)k++;
    const lo=rows[k-1],hi=rows[k],t=clamp((d-lo[0])/(hi[0]-lo[0]));
    return sample(x/46,[d,mix(lo[1],hi[1],t),mix(lo[2],hi[2],t),light],rise);
  };
}
