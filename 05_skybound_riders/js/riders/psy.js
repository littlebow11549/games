import {sprintAmount,blendRotation} from './sprint.js?v=r55-flight';
// Psyonic Master. Cropped varsity jacket, silver curls, loose cargo pants,
// high-tops and a grounded, athletic stance that opens into levitation.
import { paint, sides, TAU, smooth, clamp } from './rig.js?v=r55-flight';
import { human, ink, silver } from './anatomy.js?v=r55-flight';
import { hairSilver, flowChain, smoothPath } from './hair.js?v=r55-flight';
import { ribbon, waveChain } from './regalia.js?v=r55-flight';

const { sin,cos,PI,abs,sqrt }=Math;
const roots=paint(0x211925,.61);
const platinum=[
  paint(0x5a5366,.61,.12,.121),paint(0x9b98a8,.57,.09,.17),
  paint(0x7a7787,.58,.05,.17),paint(0xb6b3bd,.53,.12,.22)
];
for(const pigment of platinum)pigment.weave=1;
const wool=paint(0x28233e,.74,.06,.11);
wool.weave=7;
const rib=paint(0x15131d,.78,.01);
const seam=paint(0x413e4d,.63,.08);
const leather=paint(0xf5efdf,.48,.07,.148);
const ivory=paint(0xfff9ef,.71,.01,.211);
const shadow=paint(0xc9c1c5,.58,.04);
const purple=paint(0x6818c1,.72,.02,.156);
const lilac=paint(0xb98eff,.42,.14,.42);
const plum=paint(0x3a1579,.65,.04,.27);
const denim=paint(0x242331,.83,.02,.112);
const pocket=paint(0x33323e,.76,.03,.086);
const outsole=paint(0x191827,.69,.02);
const glow=paint(0x992bff,.31,.28,1.41);
const flare=paint(0xde97ff,.31,.07,2.06);

function curls(r,head) {
  // The hairline drops behind the ears. Fade from exposed dark roots at the
  // temples through cool grey undercuts to closely curled silver tips.
  const trim=paint(0x524756,.77);
  trim.weave=1;
  r.patch(head,trim,r.n*2,9,(u,v)=>{
    const a=u*TAU, front=cos(a);
    const dip=front>0 ? -.206+.46*front : -.216+.642*front+.021*sin(15*a);
    const b=dip+(PI/2-dip)*v;
    return [.086*cos(b)*sin(a),.039+.119*sin(b),.012-.109*cos(b)*cos(a),
      .29+.52*(1-v)**4+.08*cos(42*a+v*21)];
  },true);
  r.patch(head,hairSilver[0],r.n*2,7,(u,v)=>{
    const a=u*TAU;
    const b=-.109+.236*cos(a);
    const h=b+(PI/2-b)*v;
    return [.089*cos(h)*sin(a),.065+.106*sin(h),.011-.11*cos(h)*cos(a),
      .31+.69*v];
  },true);
  const count=r.low?33:r.high?70:49;
  const steps=r.low?8:r.high?15:12;
  for (let i=0;i<count;i++) {
    // Equal-area spiral over the scalp. Each lock grows out of the root
    // shadow and bends into a closed hook, with a tapered silver ridge.
    const t=(i+.5)/count;
    const a=i*2.3999632, wave=sin(17.6*i);
    const y=1-t*1.169;
    const d=sqrt(1-y*y);
    const x=d*sin(a), z=-d*cos(a);
    const size=(.0158+.0031*wave)*(r.low?1.3:r.high?1:1.11);
    const height=.061+.092*y+.005*z+.004*wave;
    const path=[];
    for(let j=0;j<=steps;j++) {
      const u=j/steps, arc=(.071+(.656+.371*wave)*u)*TAU+i*.719;
      const offset=sin(PI*u)*(.02+.009*cos(51*i))+.01*u-.006*(1-u)**6;
      const twist=size*(1-.337*u);
      const tangent=cos(arc)*twist+(.02+.01*wave)*(u-.4);
      const radial=sin(arc)*twist+.009*(u-.5);
      const w=size*(.34+.584*sin(PI*u))*(1-.975*(1-u)**9)*(1-.986*u**2.56);
      path.push([
        x*(.085+offset)+cos(a)*tangent+sin(a)*radial*y,
        height+offset*y-radial*d,
        .013+z*(.101+offset)+sin(a)*tangent-cos(a)*radial*y,
        w,w*.677,.22+.85*sin(PI*.856*u)+.161*y
      ]);
    }
    r.stroke(head,platinum[(i*11)%4],path,[0,1,0],r.low?4:6);
    if(!r.low && i%2===0) {
      const detail=path.map(([cx,cy,cz,w])=>[cx+x*w*.633,cy+y*w*.633,cz+z*w*.633,w*.162]);
      r.stroke(head,hairSilver[1],detail,[1,0,0],4);
    }
  }
  // The short sides darken into a close fade above the nape. Low, flat
  // hooks soften the silhouette behind the ears without hiding the jaw.
  const sidesCount=r.low?11:17;
  for(let i=0;i<sidesCount;i++) {
    const a=i/(sidesCount-1)*3.65-.26, t=sin(i*5.31), w=.013+.003*t;
    const o=sin(a), q=cos(a);
    const at=(d,y,shift,size)=>[q*d+o*shift,y,.012+o*d*1.15-q*shift,size,size*.59,.56+y*3.9];
    r.stroke(head,platinum[i%3===0?1:2],[
      at(.067,.079,0,.0001),at(.084,.082+.009*t,.013,w),
      at(.097,.069+.011*t,.017,w*1.21),at(.098,.047+.013*t,.006,w*.92),
      at(.095,.045+.012*t,-.011,w*.49),at(.094,.051+.014*t,-.015,.0001)
    ],[q,0,o],r.low?4:5);
  }
  // Larger S-shaped curls fall across one side of the forehead.
  for(let i=0;i<(r.low?4:8);i++) {
    const t=i/(r.low?3:7), side=i%3===0?-1:1;
    const x=-.069+.149*t;
    const y=.018*sin(i*5.11);
    const z=x*x*4;
    const path=[
      [x,.139+y,-.054+z,.009,.009,.51],
      [x+.022*side,.122+y,-.091+z,.016,.011,.89],
      [x+.019*side,.093+y,-.11+z,.018,.011,.97],
      [x-.004*side,.077+y,-.119+z,.015,.009,.96],
      [x-.009*side,.061+y,-.123+z,.009,.006,.86],
      [x+.005*side,.052+y,-.119+z,.005,.003],
      [x+.012*side,.051+y,-.111+z,.0001,.0002]
    ];
    const wave=r.high?smoothPath(path):path;
    r.stroke(head,platinum[i%2===0?1:2],wave,[1,0,0],r.low?5:7);
    if(!r.low) r.stroke(head,hairSilver[3],wave.map(([x,y,z,w,d])=>
      [x,y,z-d*.916,w*.173,w*.092]),[1,0,0],4);
  }
  for(const s of sides) {
    r.form(head,silver,s*.089,-.026,-.001,.006,.0057,.0057,.66,8);
    r.form(head,ivory,s*.093,-.026,-.004,.0034,.0039,.0039,.71,7);
  }
}

function hoodie(r,chest) {
  r.loft(chest,purple,[
    [-.108,.174,.142,0,.004,.78],[-.025,.188,.141],
    [.121,.192,.143,0,-.004],[.179,.204,.153,0,-.005],
    [.279,.22,.163,0,-.007],[.343,.212,.137,0,0,.94],
    [.393,.167,.134,0,.006,.86],[.417,.097,.093,0,.009,.91],
    [.409,.057,.059,0,.008,.61]
  ],'y',.81);
  // Open hood draped over the shoulder blades. A recessed lining and two
  // folded seams give its silhouette volume from the chase camera.
  const edge=[];
  for(let j=0;j<=30;j++) {
    const t=j/30, a=TAU*t;
    const fall=(1+cos(a))*.5;
    edge.push([.135*sin(a),.452-.169*fall**2-.081*(1-fall)**4,.047+.163*cos(a),.022+.012*fall,.021+.016*fall]);
  }
  r.stroke(chest,purple,edge,[0,1,0],8);
  r.loft(chest,purple,[
    [.226,.018,.025,0,.171,.47],[.236,.059,.044,0,.169,.64],
    [.254,.118,.059,0,.162,.82],[.268,.132,.053,0,.156,1.04],
    [.286,.147,.052,0,.141,.94],[.344,.145,.077,0,.11],
    [.375,.159,.086,0,.081,1.07],[.401,.152,.104,0,.029],
    [.433,.121,.098,0,.017,1.08],[.449,.103,.093,0,.012,.94],
    [.441,.071,.069,0,.011,.66]
  ],'y',.739);
  for(const s of sides) {
    r.stroke(chest,plum,[
      [s*.019,.23,.192,.002],[s*.06,.261,.206,.004],
      [s*.11,.301,.194,.005],[s*.129,.349,.156,.004],
      [s*.137,.395,.078,.002]
    ],[0,1,0],5);
    r.stroke(chest,lilac,[
      [s*.007,.226,.193,.002],[s*.013,.243,.217,.002],
      [s*.01,.266,.224,.002],[s*.014,.288,.239,.002]
    ],[1,0,0],4);
    // Hood cords, rolled aglets and the silver curb chain lie on the chest.
    r.stroke(chest,plum,[
      [s*.049,.427,-.111,.006],[s*.04,.383,-.141,.005],
      [s*.036,.301,-.174,.005],[s*.026,.221,-.17,.004],
      [s*.028,.137+s*.014,-.16,.0044]
    ]);
    r.form(chest,silver,s*.028,.13+s*.014,-.161,.0058,.016,.0058,.5,6);
    const links=[];
    for(let i=0;i<=12;i++) {
      const t=i/12;
      const p=[s*.084*t,.314+.086*t**1.73,-.181+.043*t*t];
      links.push([...p,.0044,.0036]);
      if(!r.low)r.form(chest,silver,...p,.0066,.0051,.0051,.71,5,3);
    }
    r.stroke(chest,silver,links,[1,0,0],5);
  }
}

function varsity(r,h) {
  const {chest,hips}=h;
  // The lower knit transitions to the pelvis below the jacket. This
  // keeps the stripe level at the upper seam while the torso twists.
  r.loft(hips,purple,[
    [-.058,.196,.167,0,.004,.69,chest,.35],
    [-.049,.208,.178,0,.004,.81,chest,.49],
    [-.034,.207,.175,0,.004,.98,chest,.76],
    [-.017,.195,.161,0,.004,.96,chest,.96],
    [.012,.187,.147,0,.004,.79,chest,1],
    [.049,.178,.134,0,.008,.74,chest,1]
  ],'y',.74);
  // A shaped open front leaves the purple sweatshirt exposed. Sample
  // seams, embroidered trim, snaps and the star patch on the same shell.
  const rows=[
    [-.084,.198,.156,.21],[-.052,.209,.17,.22],[-.029,.221,.181,.23],
    [.008,.211,.175,.236],[.037,.217,.178,.23],[.097,.211,.169,.22],
    [.173,.222,.173,.234],[.24,.24,.186,.29],[.314,.243,.177,.35],
    [.351,.236,.161,.388],[.381,.212,.139,.491],
    [.407,.168,.121,.53],[.429,.105,.091,.581]
  ];
  for(const s of sides) {
    function point(u,t,offset=0) {
      const v=t*(rows.length-1),j=Math.min(rows.length-2,Math.floor(v));
      const q=v-j;
      const [y,rx,rz,angle]=rows[j].map((a,k)=>a+(rows[j+1][k]-a)*q);
      const a=angle+(PI-angle)*u;
      const folds=.004*sin(12*a+2*t)*(.82-.47*t);
      const x=s*(rx+folds+offset)*sin(a);
      const z=(offset+rz+folds)*-cos(a);
      return [x,y,z];
    }
    r.patch(chest,wool,r.low?10:18,rows.length-1,(u,t)=>[
      ...point(u,t),.91+.098*cos(5*u*PI-3*t)-.15*(1-t)**4,null,0,chest,
      .5+.5*s*Math.sin((1-u)*PI),1-t
    ],s>0);
    for(const [a,b,mat] of [[0,.042,rib],[.038,.046,seam]]) {
      r.patch(chest,mat,1,rows.length-1,(u,t)=>point(a+(b-a)*u,t,.0026),s>0);
    }
    const piping=rows.map((_,i)=>[...point(0,i/(rows.length-1),.002),.0033]);
    r.stroke(chest,seam,piping,[1,0,0],5);
    for(let i=0;i<6;i++) {
      const p=point(.021,.106+i*.149,.005);
      r.form(chest,silver,...p,.008,.008,.0037,.84,7,4);
      if(s<0)r.form(chest,ink,p[0],p[1],p[2]-.0032,.0049,.0049,.0023,1,6,3);
    }
    const welt=[];
    for(let i=0;i<8;i++) {
      const t=i/7;
      welt.push([...point(.141+.084*t,.431-.26*t,.003),.013,.005]);
    }
    r.stroke(chest,rib,welt,[1,0,0],6,.56);
    const collar=[];
    for(let i=0;i<=12;i++) {
      const p=i/12;
      const a=.376+p*2.775;
      collar.push([s*.132*sin(a),.339+.068*sin(p*PI*.71)-.042*p,-.144*cos(a),.019,.012]);
    }
    r.stroke(chest,rib,collar,[0,1,0],7,.71);
  }
  insignia(r,chest,rows,true);
  insignia(r,chest,rows,false);
  r.loft(chest,rib,[[-.121,.183,.149],[-.107,.195,.156],
    [-.062,.208,.167],[-.049,.208,.17]],'y',.89);
  for(const [y,mat] of [[-.103,ivory],[-.092,purple],[-.081,ivory],[-.069,purple]]) {
    const d=(y+.11)*.28;
    r.loft(chest,mat,[[y,.197+d,.159+d],[y+.006,.199+d,.161+d]],'y',.89);
  }
}

function sleeves(r,{s,arm,fore}) {
  // A single weighted sleeve crumples across the elbow. The puffed outer
  // contour and two rib-knit bands remain attached when the wrist turns.
  const rows=[
    [.091,.007,.008],[.081,.06,.066],[.062,.091,.097],
    [.028,.108,.11],[-.003,.117,.112],[-.028,.109,.118],
    [-.041,.105,.109,0,0,.89],[-.053,.113,.119,0,.004,.972],
    [-.116,.105,.108,0,.005],[-.15,.096,.108,0,.005,.92],
    [-.165,.098,.109,0,.007,.87],[-.178,.106,.112],[-.214,.094,.102],
    [-.224,.09,.099,0,.005,.83],[-.239,.103,.106,0,.009,.91],
    [-.267,.102,.106,0,.012,.97,fore,.07],
    [-.296,.092,.092,0,.016,.77,fore,.23],
    [-.32,.094,.098,0,.014,.95,fore,.48],
    [-.342,.099,.104,0,.008,1,fore,.71],
    [-.355,.095,.099,0,.009,.81,fore,.834],
    [-.363,.104,.11,0,.01,.97,fore,.977],
    [-.394,.102,.107,0,.006,1,fore,1],
    [-.437,.092,.097,0,.003,.97,fore,1],
    [-.467,.084,.087,0,.01,.84,fore,1],
    [-.479,.091,.098,0,.01,.93,fore,1],
    [-.519,.085,.091,0,.007,.99,fore,1],[-.538,.066,.071,0,0,.9,fore,1],
    [-.55,.045,.051,0,0,.69,fore,1]
  ];
  r.loft(arm,leather,rows,'y',.933);
  const piping=rows.slice(3,-1).map(([y,w,d,x=0,z=0,tone=1,joint,bias])=>
    [s*w*.67,y,z+d*.797,.0028,.0019,tone,joint,bias]);
  r.stroke(arm,shadow,piping,[1,0,0],5);
  r.loft(arm,plum,[[.056,.095,.101],[.02,.114,.117],[-.018,.122,.124],
    [-.043,.122,.125],[-.064,.119,.124]],'y',.97);
  r.loft(arm,ivory,[[-.035,.123,.127],[-.025,.123,.126]],'y',.97);
  r.loft(arm,ivory,[[.002,.12,.123],[-.009,.122,.124]],'y',.97);
  const cuff=[
    [-.207,.059,.068],[-.223,.068,.072],[-.26,.054,.058],
    [-.275,.052,.055],[-.28,.036,.04]
  ];
  r.loft(fore,plum,cuff,'y',.821);
  for(const y of [-.257,-.237]) {
    const d=(y+.257)*.33;
    r.loft(fore,ivory,[[y,.057+d,.061+d],[y+.008,.06+d,.064+d]],'y',.823);
  }
}

function cargos(r,{s,thigh,shin}) {
  const rows=[
    [.064,.044,.055],[.041,.091,.111,0,.007],
    [-.002,.104,.128,0,.007],[-.049,.106,.134,0,.008],
    [-.11,.112,.137,0,.003],[-.166,.109,.132],[-.24,.107,.12,0,-.004],
    [-.315,.1,.111,0,-.013,.97],[-.347,.095,.101,0,-.009,.84],
    [-.359,.104,.106,0,-.012,.97],[-.385,.103,.117,0,-.014,.91,shin,.06],
    [-.407,.093,.098,0,-.014,.85,shin,.18],[-.43,.107,.112,0,-.014,.91,shin,.35],
    [-.465,.098,.102,0,-.009,1,shin,.59],[-.479,.091,.095,0,-.004,.77,shin,.643],
    [-.496,.101,.105,0,.01,.98,shin,.91],[-.54,.103,.115,0,.014,1,shin,1],
    [-.61,.096,.114,0,.021,.96,shin,1],[-.684,.09,.1,0,.019,.89,shin,1],
    [-.712,.086,.087,0,.007,.74,shin,1],[-.727,.091,.096,0,.016,.89,shin,1],
    [-.745,.095,.109,0,.016,1,shin,1],[-.771,.081,.088,0,.009,.83,shin,1],
    [-.791,.071,.073,0,.012,.8,shin,1],[-.812,.057,.064,0,.003,.53,shin,1]
  ];
  r.loft(thigh,denim,rows,'y',.827);
  if (!r.low) r.stroke(thigh,seam,rows.slice(1,-1).map(([y,w,d,x=0,z=0,value=1,joint,bias])=>
    [s*(w+.0009),y,z,.0018,.0025,value,joint,bias]),[0,0,1],4);
  // Pleated cargo pocket, piped edges and reinforced flap.
  r.form(thigh,ink,s*.094,-.232,.012,.03,.104,.086,.331,10);
  r.form(thigh,pocket,s*.109,-.234,.009,.027,.097,.082,.276,10);
  r.panel(thigh,denim,[
    [s*.138,-.124,-.083],[s*.133,-.126,.101],[s*.142,-.179,.097],
    [s*.147,-.196,.009],[s*.142,-.182,-.083]
  ],[s*.01,0,0],.081);
  r.form(thigh,silver,s*.151,-.176,.011,.005,.008,.008,.746,7);
  for(const b of sides) r.stroke(thigh,seam,[
    [s*.139,-.18,.009+b*.053,.002],[s*.138,-.237,.009+b*.052,.0023],
    [s*.134,-.301,.009+b*.051,.002]
  ],[1,0,0],4);
  r.form(thigh,ink,0,-.117,.131,.069,.072,.016,.56,8);
  r.panel(thigh,pocket,[
    [-.059,-.049,.149],[.059,-.049,.149],[.061,-.091,.147],
    [0,-.114,.151],[-.061,-.091,.147]
  ],[0,0,.009]);
  r.form(thigh,seam,0,-.085,.154,.007,.007,.003,1,6,3);
  r.loft(shin,rib,[[-.311,.068,.076,0,.009],[-.372,.059,.064,0,.007]]);
}

function highTops(r,{foot}) {
  r.loft(foot,ivory,[
    [.129,.052,.059],[.121,.066,.073],[.067,.068,.079],
    [.029,.063,.081,0,-.019],[-.021,.065,.114,0,-.04],
    [-.04,.071,.142,0,-.077],[-.076,.072,.149,0,-.08],[-.091,.068,.144,0,-.079]
  ],'y',.736);
  r.loft(foot,plum,[[.13,.056,.061],[.12,.07,.079],[.091,.071,.082]],'y',.776);
  r.loft(foot,leather,[[.109,.072,.083],[.101,.072,.084]],'y',.775);
  r.loft(foot,purple,[
    [-.033,.063,.133,0,-.089],[-.051,.072,.145,0,-.081],[-.078,.074,.151,0,-.078]
  ],'y',.678);
  r.loft(foot,ivory,[[-.073,.075,.153,0,-.079],[-.089,.078,.155,0,-.08],
    [-.099,.076,.154,0,-.081]],'y',.64);
  r.loft(foot,outsole,[[-.098,.077,.155,0,-.08],[-.108,.076,.154,0,-.08],
    [-.112,.067,.148,0,-.08],[-.112,0,0,0,-.08]],'y',.65);
  r.stroke(foot,purple,[[0,.127,-.072,.046,.017],[0,.083,-.071,.043,.018],
    [0,.032,-.095,.047,.016],[0,-.019,-.161,.049,.014]], [1,0,0],6,.61);
  for(let i=0;i<(r.low?3:5);i++) {
    const t=i/(r.low?2:4);
    const y=.089-.099*t, z=-.085-.073*t*t;
    r.stroke(foot,ink,[[-.047,y+.006,z+.009,.004],[0,y,z-.012,.005],
      [.047,y-.007,z+.009,.004]],[0,1,0],5);
  }
  for(const b of sides) {
    const x=b*.068;
    r.panel(foot,plum,[[x,.096,.034],[x,.084,.061],[x,-.039,.041],
      [x,-.058,-.047],[x,-.017,-.092]], [b*.008,0,0]);
    r.panel(foot,lilac,[[x,.077,-.023],[x,.049,-.019],[x,-.038,-.112],
      [x,-.037,-.138]], [b*.007,0,0]);
  }
  r.form(foot,purple,0,-.011,.061,.061,.042,.016,.443,8);
  for(let i=0;i<(r.low?3:6);i++) {
    const z=-.193+i*(r.low?.097:.042);
    r.stroke(foot,plum,[[-.041,-.112,z,.006],[0,-.113,z-.009,.007],
      [.041,-.112,z,.006]],[0,0,1],5,.43);
  }
}

function waistLoop(r,hips) {
  const x=.199;
  const ring=[];
  for(let i=0;i<=14;i++) {
    const a=TAU*i/14;
    ring.push([x,-.041+.031*cos(a),-.017+.034*sin(a),.004]);
  }
  r.stroke(hips,silver,ring,[1,0,0],6);
  r.form(hips,rib,x,-.019,-.017,.01,.031,.019,.473,7);
  const chain=flowChain(r,hips,'Violet strap',x,-.064,-.017,.317);
  for(const s of sides) {
    ribbon(r,chain,{material:purple,trim:lilac,design:false,wave:.003,folds:1,
      shape:t=>[
        .022+.036*t+.032*sin(t*PI),s*.047*sin(t*PI)+.014*cos(t*PI*2),.017,
        .011*cos(t*PI),.956*t+.035*sin(PI*t)
      ]
    });
  }
  return chain;
}

function insignia(r,chest,rows,front) {
  const size=front?.057:.159;
  const cx=front?-.149:0, cy=front?.257:.097;
  function point(x,y,lift=.005) {
    x=cx+x*size; y=cy+y*size;
    const i=rows.findIndex(([height])=>height>y);
    const [y0,w0,d0]=rows[i-1],[y1,w1,d1]=rows[i];
    const t=(y-y0)/(y1-y0);
    const width=w0+(w1-w0)*t, depth=d0+(d1-d0)*t;
    const z=(front?-1:1)*(sqrt(Math.max(0,1-(x/width)**2))*depth+lift);
    return [x,y,z];
  }
  for(const [mat,radius,spread,lift] of [[purple,1.023,.218,.006],[lilac,.961,.157,.008],
    [flare,.723,.098,.01],[ivory,.574,.057,.012]]) {
    r.patch(chest,mat,16,5,(u,t,i)=>{
      const a=u*TAU;
      const d=(i%2?spread:radius*(i%4?.79:1))*t;
      return point(d*sin(a),d*cos(a),lift);
    },front);
  }
  if (r.low) return;
  for(let i=0;i<8;i++) {
    const a=i/8*TAU;
    for(const s of sides) {
      const path=[];
      for(const [t,k,w] of [[.887,.009,.003],[.619,.089,.018],[.675,.038,.017],
        [.518,.049,.007],[.311,.211,.003]]) {
        path.push([...point(t*sin(a)+s*k*cos(a),t*cos(a)-s*k*sin(a),.009),size*w]);
      }
      r.stroke(chest,s<0?lilac:glow,path,[0,0,1],4);
    }
  }
}

function aura(r,{s,id,hand}) {
  const core=r.bone(hand,id+'Mind field',-s*.073,-.091,0);
  r.socket(core,0,0,0,id+'Mind trail');
  r.form(core,flare,0,0,0,.019,.019,.019,1,8);
  for(let i=0;i<3;i++) {
    const path=[];
    const n=r.low?8:14;
    for(let j=0;j<=n;j++) {
      const t=j/n,a=TAU*(t*.613+i/3);
      const radius=.023+.054*t;
      const w=.0043*Math.max(.026,sin(PI*t));
      path.push([.011*(t-.5),radius*sin(a),radius*cos(a),w,w*.7]);
    }
    r.stroke(core,i===0?flare:glow,path,[1,0,0],4);
  }
  return core;
}

export function createPsy(r) {
  const h=human(r,r.base,{suit:rib,boots:outsole,gloves:null,bronze:true,
    eye:0xb03bff,hair:roots,openHand:true});
  const {hips,chest,head,limbs}=h;
  curls(r,head);
  hoodie(r,chest);
  varsity(r,h);
  const strap=waistLoop(r,hips);
  const hands=[];
  for(const limb of limbs) {
    sleeves(r,limb);
    cargos(r,limb);
    highTops(r,limb);
    hands.push(aura(r,limb));
  }
  return r.build(({time,speed,turn,pitch,hit,boost,takeoff,reduced,
    bankLoad=0,liftLoad=0,thrust=0,pulse=0},power)=>{
    const fly=smooth(takeoff);
    const energy=clamp(speed/261);
    const wind=clamp(fly*.586+energy*.371+boost*.17);
    const wake=sin(fly*PI);
    const motion=reduced?.126:1;
    const wave=sin(time*2.93)*motion;
    const impact=hit*(reduced?.26:1);
    const dash=sprintAmount(boost);
    const tilt=-.037-.339*wind-.401*boost-.141*clamp(-pitch)-.153*thrust+.099*pulse;
    hips.position.set(turn*.073+.018*wave,.087*wave*(1-.56*fly)+wake*.169,0);
    hips.rotation.set(tilt+impact*.213,-turn*.313-.14*fly,-turn*.237+.17*impact,'YXZ');
    chest.rotation.set(-.143*wind+.078*pitch-.041*wave,.171+.234*fly-.273*turn,
      -.202*turn+.091*impact-.151*bankLoad);
    head.rotation.set(-tilt*.811-.062+.161*pitch-.169*impact,
      -.165-.089*fly-turn*.224-.174*bankLoad+.067*wave,turn*.17-.039,'YXZ');
    if(dash) {
      blendRotation(hips,dash,-1.161-.074*clamp(-pitch)+.068*liftLoad+.138*impact,
        -.113-.204*turn,.116-.208*turn);
      blendRotation(chest,dash,-.118+.055*pitch,.175-.145*turn,-.14-.109*turn);
      blendRotation(head,dash,1.029+.091*pitch-.121*impact,-.165-.213*turn,.124*turn+.057);
    }
    waveChain(strap,time*.792,1.33-.976*wind+.486*dash,.136,(turn-.78*bankLoad)*.748,wind,reduced,.7);
    for(let i=0;i<limbs.length;i++) {
      const {s,arm,fore,hand,thigh,shin,foot}=limbs[i];
      const sideLift=.056*motion*cos(time*3.81+s*.793);
      const reach=s>0?1:0;
      // His right hand leads the lift, while his left arm trails behind.
      arm.rotation.set(.071-.741*wind+reach*(.29+1.131*fly+.491*wake)
        -.211*boost+.242*impact+reach*.277*pulse+s*.191*liftLoad,-.144*s-turn*.199,
        s*(.311+(.192+.251*reach)*fly+.231*wake+.199*turn*s+sideLift+.46*power),'YXZ');
      fore.rotation.set(.302+reach*(.379+.149*fly-.32*power+.256*pulse)+.089*wave+impact*.19,-.321*s,s*.178);
      hand.rotation.set(-.159+.125*wave+.177*pitch,-s*(.693+.137*wave+.147*reach),.184*s);
      hands[i].rotation.x=s*time*4.11*motion;
      hands[i].scale.setScalar(.831+.209*fly+.148*boost+sideLift+power*(.56+.23*reach));
      thigh.rotation.set(.135+s*(.167+.319*fly)+reach*.294*fly+wave*.063*s+.269*wake-.204*liftLoad,
        -.091*s,s*(.074+.067*wind)+turn*.097-.191*bankLoad);
      shin.rotation.set(-.177-reach*(.27+.308*fly)-.267*wake-impact*.31+sideLift,0,0);
      foot.rotation.set(-.377-.408*wind-.07*wave,0,.069*s);
      if(dash&&s>0) {
        // A high lead palm pulls against the field while the knees drive
        // like a runner leaving the ground.
        blendRotation(arm,dash,2.554+.083*pitch+.111*pulse,-.115-.093*turn,
          .229+.184*power+.053*wave+.062*turn);
        arm.rotation.z+=.293*sin(PI*dash);
        blendRotation(fore,dash,.416-.172*power+.063*wave,-.071,.067);
        blendRotation(hand,dash,-.079+.048*pitch,-.726,.116);
        blendRotation(thigh,dash,.622-.12*liftLoad,-.087,.16+.091*turn);
        blendRotation(shin,dash,-.887+sideLift,0,0);
      } else if(dash) {
        blendRotation(arm,dash,-.43+.069*pitch,.21,-.514+.077*turn-.187*power);
        blendRotation(fore,dash,.18,.167,-.101);
        blendRotation(hand,dash,-.118,.613,-.116);
        blendRotation(thigh,dash,-.118-.071*liftLoad,.072,-.109+.068*turn);
        blendRotation(shin,dash,-.139-.035*wave,0,0);
      }
    }
  });
}
