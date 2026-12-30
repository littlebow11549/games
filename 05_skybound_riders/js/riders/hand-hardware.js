// Embroidery, wrist instruments and protective pads. A frame maps two
// distances on the pattern, in millimetres, to its fitted sleeve or glove.
import {paint} from './rig.js?v=r55-flight';
import {mix} from '../math.js?v=r54-world';

const {PI,abs,sign,pow,sin,cos,sqrt}=Math;
const glint=paint(0xadeae2,.26,.06,.68);
const visor=paint(0x0d1c28,.23,.13,.19);
const darkSteel=paint(0x242d3b,.369,.52,.049);
const dusk=paint(0x5a3598,.48,.23,.094);

function bevel(t,exponent) {
  return abs(t)<1e-6?0:sign(t)*pow(abs(t),exponent);
}

function tailor(r,bone,s,frame) {
  // Follow the surface even across the crown. Each raised boss returns
  // through the shell at its edge. A sharp power makes a pointed jewel.
  function boss(mat,x,d,w,h,floor,depth,power=1,n=12,slant=0,rays=0) {
    const layers=[[1,-.2,.46],[.973,.58,.8],[.818,.894,1.18]];
    if(!r.low||w>20)layers.push([.47,.966,1.04]);
    if(r.high&&!rays)n+=n/2;
    r.grid(n,layers.length-1,s<0,true);
    for(const [scale,rise,value] of layers)for(let j=0;j<n;j++) {
      const a=j*2*PI/n;
      const u=scale*bevel(cos(a),power)*(rays&&j%2?.425:1);
      const v=scale*bevel(sin(a),power)*(rays&&j%2?.425:1);
      r.vertex(bone,mat,...frame(x+w*u,d+h*v+slant*u,floor+rise*depth,value));
    }
    // A single centre normal keeps a large curved plate from looking like
    // a collection of triangles as the sun moves across it.
    const center=r.vertices;
    if(center===r.size||r.indices+n*3>r.faces.length)r.expand();
    r.vertex(bone,mat,...frame(x,d,floor+depth,1.021));
    for(let i=0;i<n;i++) {
      const a=center-n+i,b=center-n+(i+1)%n;
      r.faces[r.indices++]=s>0?a:b;
      r.faces[r.indices++]=s>0?b:a;
      r.faces[r.indices++]=center;
    }
  }
  // Tapered piping. The raised middle picks up light as the wrist rolls.
  function tape(mat,points,height=.92,arch=.34) {
    r.patch(bone,mat,2,points.length-1,(u,v,i,j)=>{
      const [x,d,radius,rise=height]=points[j];
      const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
      const dx=b[0]-a[0],dy=b[1]-a[1],t=(2*u-1)*radius/sqrt(dx*dx+dy*dy);
      return frame(x+dy*t,d-dx*t,rise+(i===1?arch:0),i===1?1.2:.76);
    },s<0);
  }
  return {boss,tape};
}

function jade({thread,rib,accent,seam},{boss,tape}) {
  for(const side of [-1,1]) {
    const curves=points=>points.map(([x,d,w])=>[side*x,d,w]);
    tape(thread,curves([[69,238,.41],[52,240,1.14],[36,240,1.59],
      [28,237,1.41],[23,233,1.02],[18,233,1.02],[12,237,1.75]]));
    tape(seam,curves([[44,246,.43],[32,245,.837],[25,242,1.21],[19,241,1.56],[13,244,1.77]]));
    boss(thread,side*28.3,235.1,3.76,3.27,0,1.94,1.41,8);
    boss(accent,side*28.3,235.1,2.14,1.92,1.79,1.07,1.31,8);
  }
  boss(rib,0,235,24,17,0,1.75,1.48,16);
  boss(thread,0,235,21.6,16.3,1.51,2.32,1.53,16);
  boss(seam,0,235,14.1,12.4,3.68,1.31,1.284,12);
  boss(accent,0,235,12.1,10.9,4.87,3.18,1.276,12);
  tape(glint,[[-8,233,.13],[-6,231.5,.69],[-3,230,.79],[.7,229,.18]],8.49,.31);
}

function pearls(r,fore,cuff,{thread,accent},bracelet,chain,digits) {
  const points=[];
  for(let j=-9;j<=9;j++)points.push([j*7.4,236.8+1.31*cos(j*.983),1.15]);
  bracelet.tape(thread,points,.83,.382);
  for(let j=-3;j<=3;j++) {
    const x=j*9.66,d=236.8+1.31*cos(j*1.284);
    const radius=(5.28-.582*abs(j))*.001;
    const [px,py,pz]=cuff(x,d,2.1);
    r.form(fore,accent,px,py,pz,radius,radius,radius,1,r.low?8:12,r.low?4:7);
  }
  for(const k of [-1,1]) {
    chain.tape(thread,[[k*18,-29,.736],[k*17,-15,.776],[k*16,-6,.887],[k*13,7,.874],[k*9-2,21,.83],
      [k*6-3,29,.714],[k*3-4,34,.586]],.568,.61);
  }
  chain.tape(thread,[[-5,39,.748],[-6.1,51,.846],[-7.34,61,.755],[-9.24,75,.643]],.576,.47);
  for(const s of [-1,1]) {
    chain.boss(thread,-4+s*5,36,4.73,2.26,.19,1.58,1.32,8,-s*3.46);
    chain.boss(thread,-4+s*3,41,2.82,3.61,.31,1.84,1.44,8,s*2.31);
  }
  chain.boss(thread,-4,37,6.3,8,.68,1.96,1.25,12);
  chain.boss(accent,-4,37,4.44,4.84,2.54,2.58,1.04,12);
  // Terminate the fine chain on an actual ring. The last links follow
  // the flexing proximal joint instead of hanging over the knuckle.
  const {a,s,w,scale}=digits[1],hand=a.parent,rad=.001*w*scale;
  const u=r.low?10:16;
  r.loft(a,thread,[[-.0094,.945*rad],[-.0099,1.092*rad],
    [-.0126,1.092*rad],[-.013,.953*rad]],'y',1,u);
  r.patch(hand,thread,2,6,(u,t,i)=>{
    const x=mix(-9.24,a.position.x*1000*s,t)+1.013*(u*2-1);
    const d=mix(74,-1000*a.position.y+11,t);
    const z=mix(-16.31,1000*a.position.z-w*scale*1.054,t)-1.58*sin(PI*t);
    return [s*x*.001,-d*.001,(z-(i===1?.74:.37))*.001,1, a,t*t];
  },s<0);
}

function varsity({accent,seam,thread},{boss}) {
  boss(seam,1,246,11.6,9.44,.1,1.21,1.53,16,0,8);
  boss(thread,1,246,10.32,8.51,1.45,.93,1.22,16,0,8);
  boss(dusk,1,246,4.01,3.72,2.29,.73,1.15,8);
  boss(accent,1,246,3.57,4.31,2.78,.81,1.27,8);
}

function flightGlove({thread,rib,seam,accent},cuff,palm) {
  cuff.boss(rib,0,231,36,14,0,2.21,.63,16);
  cuff.boss(thread,0,231,31,11.9,2.03,1.87,.684,16);
  cuff.boss(visor,0,231,26,9.56,3.85,1.25,.59,16);
  for(let j=-1;j<=1;j++) {
    cuff.boss(j===1?seam:accent,j*12.32,231,3.73,4.85,5.12,.67,.424,8,-2.27);
  }
  palm.boss(rib,-1,41,30.9,33.2,.1,2.39,.816,16);
  for(const k of [-1,1]) {
    palm.tape(seam,[[k*27,18,.75],[k*29,34,1.76],[k*29,48,1.69],[k*27,62,.664]],2.76);
  }
  palm.tape(thread,[[-20,22,.61],[-12,28,2.88],[-5,32,3.29],[0,34,3.27],
    [5,32,3.29],[12,28,2.88],[20,22,.61]],3.23);
  palm.tape(thread,[[-11,37,.87],[-5,41,1.45],[0,43,1.65],[5,41,1.45],[11,37,.87]],3.23);
  for(let j=0;j<4;j++) {
    const x=-30.2+19.97*j;
    const d=[73,76,73,65][j];
    palm.boss(seam,x,d,8.96,12,1.1,3.56,.779,8);
  }
}

function vectorGauntlet({thread,rib,seam,accent},cuff,palm) {
  cuff.boss(darkSteel,0,191,24,41,.69,2.86,1.32,16);
  cuff.boss(rib,0,191,20,36,3.34,2.5,1.34,16);
  cuff.tape(accent,[[0,164,.29],[0,188,2.1],[0,212,1.14],[0,221,.35]],6);
  for(const k of [-1,1]) {
    cuff.tape(rib,[[k*14,212,1.18],[k*24,221,4.21],[k*38,225,3.47],[k*55,225,1.18]],1.31);
    cuff.tape(seam,[[k*18,224,.32],[k*31,230,1.83],[k*42,232,1.37],[k*64,231,.42]],1.06);
  }
  palm.boss(darkSteel,0,39,32.4,36,.1,3.22,.796,16);
  palm.boss(thread,0,39,31,34,3,1.76,.897,16);
  palm.boss(rib,0,39,28.9,31.69,4.49,2.46,.851,16);
  for(const k of [-1,1]) {
    palm.tape(darkSteel,[[k*13,17,.52],[k*18,31,1.82],[k*17,44,1.76],[k*9,58,.48]],7.5);
  }
  palm.boss(visor,0,37,10,24,7.1,1.68,1.55,12);
  palm.boss(accent,0,37,6.7,20,8.41,1.43,1.55,12);
  for(let j=0;j<4;j++) {
    const d=[76,80,76,68][j];
    palm.boss(seam,-30.2+20.1*j,d,9.43,11.3,1.69,4.74,.536,8);
  }
}

function guardFingers(r,s,digits,uniform) {
  const metal=uniform.name==='armor';
  for(const {a,l,w,thumb,scale} of digits) {
    if(thumb)continue;
    const radius=w*.001*scale;
    const stripe=metal?uniform.rib:uniform.thread;
    const guard=metal?uniform.thread:uniform.seam;
    // Flexible bellows between the finger joints. These patches extend
    // under the base leather at the sides, leaving the pads free to flex.
    function pad(mat,section) {
      r.patch(a,mat,r.low?4:6,section.length-1,(u,v,i,j)=>{
        const [d,width,relief,value]=section[j];
        const t=2*u-1,x=width*t;
        return [s*x*radius,-l*.001*(d+.033*t*t),-radius*(sqrt(1-x*x)+relief-.148*t*t),value];
      },s<0);
    }
    pad(guard,[[.164,.47,-.113,.48],[.274,.814,.142,.95],[.406,.847,.154,1.19]]);
    pad(stripe,[[.406,.847,.154,1.03],[.493,.831,.156,1.02]]);
    pad(guard,[[.493,.831,.156,.88],[.689,.817,.141,1],[.782,.706,.094,1.17],[.812,.53,-.129,.67]]);
  }
}

// Same Ø52 mm rubber grips and collar offsets as the Windrider in
// turbines.js, measured from each handrest. No cockpit load in this view.
function handlebars(r,s,hand) {
  const graphite=paint(0x2c3443,.32,.64);
  const chrome=paint(0xb5cadd,.18,.88);
  const black=paint(0x131827,.27,.53);
  const beacon=paint(0x00ccff,.24,.48,1.36);
  const yellow=paint(0xff9905,.219,.39,.035);
  const rows=r.low?10:r.high?20:14;
  let last;
  function shell(mat,...profile) {
    const ring=last?[last,...profile]:profile;
    last=ring.at(-1);
    r.loft(hand,mat,ring.map(([x,rad,light=1])=>[s*x*.001,rad*.001,rad*.001,-.079,.043,light]),'x',1,rows);
  }
  shell(black,[-101,0,.36],[-101,38,.67],[-98,40]);
  shell(chrome,[-97,43],[-94,43],[-92,40]);
  shell(graphite,[-91,39],[-79,39],[-78,40]);
  shell(chrome,[-76,43],[-72,43],[-68,40,1.09],[-68,26,.61]);
  shell(graphite,[-59,26,.65],[0,26],[56,26,.82],[58,27]);
  shell(black,[58,31],[61,33],[83,33]);
  shell(beacon,[84,37],[91,37],[92,33]);
  shell(black,[94,33]);
  shell(yellow,[96,34],[108,34],[111,30,1.23],[111,0]);
  r.stroke(hand,graphite,[[-s*.085,-.079,.048,.011],[-s*.085,-.075,.082,.016],
    [-s*.081,-.042,.133,.021],[-s*.066,.119,.274,.029],[-s*.024,.237,.378,.034]],
    [1,0,0],r.low?8:12,.76);
  r.stroke(hand,black,[[-s*.085,-.075,.068,.006],[-s*.102,-.061,.108,.006],
    [-s*.112,-.031,.146,.007],[-s*.115,-.013,.181,.007],
    [-s*.101,.108,.29,.007],[-s*.049,.22,.37,.008]],[1,0,0],r.low?5:7);
  r.form(hand,graphite,-s*.085,-.037,.047,.014,.009,.017,.611,8,5);
  r.form(hand,yellow,-s*.085,-.029,.046,.009,.004,.01,.731,8,4);
}

export function accents(r,fore,hand,s,uniform,cuff,back,digits) {
  const wrist=tailor(r,fore,s,cuff);
  const palm=back&&tailor(r,hand,s,back);
  switch(uniform.name) {
    case 'blade':jade(uniform,wrist);break;
    case 'angel':pearls(r,fore,cuff,uniform,wrist,palm,digits);break;
    case 'psy':varsity(uniform,wrist);break;
    case 'pilot':flightGlove(uniform,wrist,palm);handlebars(r,s,hand);break;
    case 'armor':vectorGauntlet(uniform,wrist,palm);break;
  }
  if(uniform.gloved)guardFingers(r,s,digits,uniform);
}
