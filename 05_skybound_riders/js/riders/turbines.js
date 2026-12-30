import {sprintAmount} from './sprint.js?v=r55-flight';
// Windrider. Two exposed thrust-vectoring nacelles on a triangulated frame.
// The surrounding fairings, cockpit and grip positions share one body frame.
import { paint, sides, TAU, clamp } from './rig.js?v=r55-flight';
import { ink, steel } from './anatomy.js?v=r55-flight';

const { sin,cos,PI } = Math;
export const yellow = paint(0xff9905,.219,.39,.035);
export const graphite = paint(0x2c3443,.32,.64);
export const cyan = paint(0x00ccff,.24,.48,1.36);
const glass = paint(0x163350,.115,.74);
const enamel = paint(0x131827,.27,.53);
const shadow = paint(0x080c16,.64,.23);
const chrome = paint(0xb5cadd,.18,.88);
const bronze = paint(0x7f5e44,.33,.81);
const blue = paint(0x001cb0,.36,.38,.7);
const ion = paint(0x0067ff,.34,.25,1.35);
const core = paint(0x63dbff,.25,.03,2.86);
const strobe = paint(0xff611a,.17,.05,2.7);

const amber = paint(0xf77809,.24,.54);
const titanium = paint(0x7788a0,.19,.77);
graphite.weave=enamel.weave=6;
yellow.weave=amber.weave=titanium.weave=8;

export const grips = sides.map(s=>({x:s*.397,y:.326,z:-.381}));

// The native flight boot slopes from the toe to the heel. Keep the
// ankle target fixed and fit the two skins of the step to that sole.
function footplate(r,body,s) {
  const x=s*.278;
  if(!r.fitted){
    r.form(body,graphite,x,-.404,.292,.093,.03,.192,.36,8);
    r.form(body,yellow,x,-.422,.292,.094,.016,.176,.38,8);
    return;
  }
  const layer=(paint,w,h,d,offset)=>{
    r.loft(body,paint,[
      [.292-d,0,0,x,-.418+offset],
      [.148,w*.934,h,x,-.4177+offset],
      [.268,w,h,x,-.4095+offset],
      [.446,w*.964,h,x,-.3937+offset],
      [.292+d,0,0,x,-.395+offset]
    ],'z',.284,8);
  };
  layer(graphite,.093,.025,.192,-.025);
  layer(yellow,.094,.011,.176,-.042);
}

function fuselage(r,body) {
  // Continuous keel, recessed bodywork and painted prow.
  r.loft(body,graphite,[
    [-2.41,.004,.004,0,-.177],[-2.08,.102,.059,0,-.173],
    [-1.55,.217,.137,0,-.129],[-.84,.275,.241,0,-.108],
    [-.29,.194,.218,0,-.118],[.37,.155,.252,0,-.149],
    [.83,.222,.238,0,-.123],[1.19,.191,.159,0,-.098],
    [1.62,.085,.091,0,-.077],[1.81,0,0,0,-.061]
  ],'z',.58);
  r.loft(body,yellow,[
    [-2.42,0,0,0,-.156],[-2.337,.045,.021,0,-.141],[-1.87,.155,.089,0,-.089],
    [-1.467,.245,.154,0,-.044],[-1.15,.269,.174,0,.006],
    [-.774,.282,.173,0,.047],[-.56,.249,.147,0,.078],
    [-.42,.194,.132,0,.06],[-.26,.151,.091,0,.032],
    [-.19,.106,.073,0,.015]
  ],'z',.75);
  r.loft(body,enamel,[
    [-1.72,.005,.005,0,.027],[-1.47,.106,.048,0,.074],
    [-1.11,.157,.087,0,.135],[-.752,.212,.116,0,.179],
    [-.54,.197,.084,0,.207],[-.403,.155,.065,0,.167],
    [-.382,.072,.054,0,.135]
  ],'z',.68);
  r.loft(body,glass,[
    [-1.252,.008,.008,0,.201],[-1.083,.116,.049,0,.213],
    [-.71,.156,.074,0,.257],[-.538,.158,.057,0,.257],
    [-.48,.151,.033,0,.208]
  ],'z',.62);
  // White-blue ignition window, HUD binnacle and control readouts.
  r.stroke(body,cyan,[[0,.215,-1.218,.01,.005],[0,.264,-1.081,.022,.008],
    [0,.319,-.853,.016,.008],[0,.315,-.839,.009,.005]],[1,0,0],6,.48);
  r.panel(body,enamel,[[-.158,.194,-.383],[.158,.194,-.383],
    [.164,.31,-.495],[-.164,.31,-.495]],[0,.011,.023]);
  r.panel(body,glass,[[-.144,.207,-.37],[.144,.207,-.37],
    [.144,.304,-.461],[-.144,.304,-.461]],[0,.005,.009]);
  const ticks=r.low?6:12;
  for (let i=0;i<ticks;i++) {
    const x=((i+.5)/ticks-.5)*.264;
    r.stroke(body,i>=ticks-2?strobe:cyan,[
      [x,.229,-.381,.004],[x,.246+.003*i,-.395-.003*i,.004]
    ],[1,0,0],4);
  }
  // Saddle and faired tail. Its central slot is a position lamp, not a nozzle.
  r.loft(body,ink,[
    [-.313,.183,.093,0,.069],[-.081,.124,.072,0,.054],
    [.263,.119,.055,0,.056],[.441,.136,.063,0,.064],
    [.598,.191,.099,0,.103],[.706,.183,.089,0,.117],
    [.753,.13,.069,0,.095]
  ],'z',.7);
  r.loft(body,enamel,[
    [.441,.172,.079,0,-.014],[.671,.229,.154,0,.05],[.83,.241,.146,0,.055],
    [1.172,.216,.125,0,.036],[1.631,.142,.068,0,.029],
    [1.772,.098,.041,0,.024],[1.81,0,0,0,.024]
  ],'z',.52);
  r.loft(body,yellow,[
    [.622,.014,.008,0,.176],[.756,.157,.051,0,.167],
    [1.229,.189,.063,0,.111],[1.632,.114,.044,0,.068],
    [1.796,.079,.009,0,.053]
  ],'z',.66);
  r.stroke(body,graphite,[
    [0,.221,.819,.093,.021],[0,.194,1.125,.102,.021],
    [0,.122,1.608,.054,.015],[0,.099,1.697,.023,.012]
  ],[1,0,0],8,.4);
  for (let i=0;i<5;i++) {
    const z=1.028+i*.099, y=.23-(z-1.019)*.139;
    const w=.078-i*.006;
    r.stroke(body,i===4?cyan:steel,[[-w,y,z,.01,.019],
      [0,y+.005,z+.015,.011,.019],[w,y,z,.01,.019]],[0,1,0],6,.45);
  }
  for (const s of sides) {
    r.stroke(body,strobe,[
      [s*.012,.044,1.78,.013],[s*.102,.041,1.734,.013],[s*.155,.029,1.565,.008]
    ],[0,1,0],6,.5);
    // Two hull chines slice back from the nose to the cockpit elbows.
    r.panel(body,amber,[
      [s*.043,-.112,-2.299],[s*.171,-.061,-1.86],[s*.281,.046,-1.319],
      [s*.255,.123,-1.037],[s*.121,.067,-1.593]
    ],[s*.013,.011,0]);
    r.stroke(body,enamel,[
      [s*.011,-.103,-2.253,.002],[s*.131,.064,-1.574,.009],
      [s*.222,.161,-1.049,.014],[s*.225,.212,-.686,.008]
    ],[1,0,0],4);
    r.panel(body,yellow,[
      [s*.227,.153,-1.108],[s*.305,.11,-.968],[s*.324,.103,-.663],
      [s*.254,.161,-.472],[s*.219,.229,-.682]
    ],[s*.012,.018,0]);
    // Saddle side catches and two swept motor cradles. A central
    // load path connects the long forks to the rear shock mounts.
    r.panel(body,graphite,[
      [s*.161,.132,.603],[s*.267,.087,.543],[s*.667,.023,.741],
      [s*.694,-.024,1.283],[s*.248,.028,1.194]
    ],[0,.041,0]);
    r.panel(body,yellow,[
      [s*.213,.152,.689],[s*.654,.041,.762],[s*.775,.024,1.032],
      [s*.467,.061,1.104],[s*.269,.104,.988]
    ],[0,.03,0]);
    r.panel(body,enamel,[
      [s*.255,.139,.778],[s*.597,.073,.859],[s*.651,.06,1.012],
      [s*.467,.087,.996],[s*.337,.12,.919]
    ],[0,.027,0]);
    r.stroke(body,cyan,[
      [s*.256,.113,1.052,.005],[s*.45,.092,1.172,.011],
      [s*.68,.036,1.194,.007]
    ],[0,1,0],4);
    for(let i=0;i<(r.low?3:5);i++){
      const x=.339+i*(r.low?.094:.054), y=.222-x*.206;
      r.stroke(body,titanium,[
        [s*x,y,.826,.007,.013],[s*(x+.036),y-.009,.907,.009,.014],
        [s*(x+.066),y-.021,.976,.005,.01]
      ],[0,1,0],4);
    }
    r.stroke(body,strobe,[
      [s*.009,.071,1.806,.01],[s*.086,.067,1.775,.021],
      [s*.133,.063,1.675,.013],[s*.167,.048,1.493,.006]
    ],[0,1,0],6,.67);
    // Paired cheek fairings and emissive knife edge.
    r.panel(body,graphite,[
      [s*.131,-.103,-1.996],[s*.219,-.226,-1.629],
      [s*.303,-.137,-.681],[s*.298,.071,-.645],[s*.261,.059,-1.175]
    ],[s*.055,.018,0]);
    r.stroke(body,cyan,[
      [s*.17,-.136,-1.921,.002],[s*.249,-.108,-1.621,.014,.008],
      [s*.297,-.023,-1.13,.019,.012],[s*.326,.004,-.908,.004,.003]
    ],[0,1,0],6,.38);
    r.panel(body,chrome,[
      [s*.253,-.195,-1.424],[s*.288,-.171,-1.117],
      [s*.333,-.113,-.742],[s*.278,-.129,-1.34]
    ],[s*.012,.005,0]);
    // Cockpit ribs and entry rails.
    r.stroke(body,steel,[
      [s*.107,.081,-1.609,.007],[s*.177,.163,-1.223,.014],
      [s*.221,.202,-.869,.018],[s*.202,.248,-.589,.017],
      [s*.183,.221,-.442,.014]
    ],[1,0,0]);
    r.stroke(body,graphite,[
      [s*.195,-.047,-.411,.039],[s*.193,-.219,-.082,.038],
      [s*.197,-.252,.298,.036],[s*.193,-.177,.74,.051]
    ],[1,0,0]);
    r.stroke(body,steel,[
      [s*.139,-.234,.107,.023],[s*.261,r.fitted?-.444:-.371,.143,.024],
      [s*.267,r.fitted?-.432:-.411,r.fitted?.447:.394,.026],[s*.182,-.153,.682,.028]
    ],[0,0,1]);
    footplate(r,body,s);
    // Fork supports keep the cockpit open and expose two dampers.
    const fork = (a,b,w,mat) => r.stroke(body,mat,[[...a,w],[...b,w]],[0,1,0],r.high?8:r.low?4:6);
    fork([s*.238,-.207,-.796],[s*.684,-.228,-.481],.044,steel);
    fork([s*.173,-.267,.596],[s*.793,-.309,1.073],.04,chrome);
    fork([s*.19,-.206,1.082],[s*.847,-.274,.349],.029,graphite);
    fork([s*.141,-.201,1.298],[s*.789,-.318,1.298],.038,graphite);
    fork([s*.229,-.111,1.16],[s*.733,-.127,.772],.048,bronze);
    for (let j=0;j<(r.low?3:7);j++) {
      const step = r.low?.095:.044;
      const a=s*(.287+j*step), b=1.113-j*step*.77;
      fork([a,-.11,b],[a+s*.027,-.11,b-.021],.061,steel);
    }
    r.panel(body,graphite,[
      [s*.166,-.038,.47],[s*.662,-.098,.481],[s*.799,-.111,1.103],[s*.195,-.042,.907]
    ],[0,.073,0]);
    r.panel(body,yellow,[
      [s*.215,.008,.517],[s*.635,-.046,.523],[s*.689,-.052,.705],[s*.218,.014,.631]
    ],[0,.028,0]);
    r.panel(body,enamel,[
      [s*.201,-.014,-.487],[s*.702,-.044,-.773],[s*.723,-.093,-.321],[s*.237,-.083,-.214]
    ],[0,.059,0]);
    // Exposed handlebar, stops and throttle cable.
    const {x,y,z}=grips[s>0?1:0];
    r.stroke(body,graphite,[
      [s*.182,.131,-.476,.044,.052],[s*.25,.252,-.429,.038,.047],
      [s*.323,y,z,.036,.032],[x,y,z,.026,.026],[s*.492,y,z,.028,.028]
    ],[0,1,0],8,.62);
    r.stroke(body,steel,[
      [s*.184,.049,-.568,.011],[s*.274,.143,-.417,.009],
      [s*.307,.205,-.357,.009],[s*.316,.284,-.357,.012]
    ],[0,1,0]);
    for (const [a,b,w,m] of [[.296,.329,.043,chrome],[.455,.489,.033,enamel],
      [.48,.489,.037,cyan],[.491,.508,.034,yellow]]) {
      r.loft(body,m,[[s*a,w,w,y,z],[s*b,w,w,y,z],[s*b,0,0,y,z]],'x',1,r.low?7:10);
    }
  }
}

function vane(r,owner,s) {
  // The swept tip is a moving aileron with a counterweighted leading edge.
  const wing = r.bone(owner,s<0?'L.Aileron':'R.Aileron',s*1.093,-.111,.067);
  const span=s*.851;
  function panel(mat, coordinates, h) {
    r.panel(wing,mat,coordinates.map(([x,y,z])=>[span*x,y,z]),[0,h,0]);
  }
  panel(enamel,[
    [-.076,.01,-.594],[.28,.002,-.289],[1.519,.137,.294],
    [1.562,.174,.487],[.526,.094,.664],[-.058,.038,.508]
  ],.095);
  panel(yellow,[
    [.111,.066,-.504],[.38,.081,-.302],[1.645,.216,.252],
    [1.473,.204,.384],[.441,.125,.242],[.119,.094,.06]
  ],.049);
  panel(chrome,[
    [.384,.091,-.296],[1.621,.214,.235],[1.681,.21,.282],[.668,.13,-.09]
  ],.036);
  panel(yellow,[
    [.167,.107,.264],[.603,.155,.371],[1.471,.219,.441],
    [1.324,.206,.518],[.507,.152,.665],[.134,.081,.556]
  ],.038);
  panel(graphite,[
    [.136,.128,-.331],[.317,.137,-.208],[.504,.152,.109],
    [.389,.149,.373],[.113,.122,.301]
  ],.064);
  r.stroke(wing,cyan,[
    [span*.371,.145,.225,.01],[span*.761,.177,.298,.02],
    [span*1.293,.218,.37,.014],[span*1.423,.228,.397,.003]
  ],[0,1,0],6,.48);
  r.stroke(wing,cyan,[
    [span*.507,.094,.666,.01],[span*.713,.123,.637,.018],[span*1.289,.169,.52,.012]
  ],[0,1,0],6,.53);
  panel(yellow,[
    [1.295,.206,.341],[1.648,.22,.234],[1.606,.368,.862],[1.494,.351,.949]
  ],.049);
  for (let i=0;i<3;i++) {
    const x=.173+i*.051;
    panel(steel,[[x,.162,-.142],[x+.018,.171,-.13],
      [x+.142,.19,.102],[x+.124,.192,.109]],.013);
  }
  // Angled control surfaces leave a black undercut on the trailing
  // edge. The two raised rails describe the roll of the wing at speed.
  panel(amber,[
    [.501,.15,.635],[1.311,.211,.498],[1.452,.217,.502],
    [1.199,.182,.637],[.689,.146,.717]
  ],.034);
  panel(graphite,[
    [.556,.122,.648],[1.243,.18,.55],[1.205,.149,.631],[.673,.102,.735]
  ],.042);
  panel(enamel,[
    [1.377,.255,.383],[1.608,.244,.277],[1.572,.385,.837],[1.536,.375,.892]
  ],.022);
  r.stroke(wing,cyan,[
    [span*.662,.126,.735,.012],[span*.789,.136,.718,.018],[span*1.225,.172,.627,.007]
  ],[0,1,0],4);
  r.stroke(wing,strobe,[
    [span*1.494,.364,.933,.013],[span*1.576,.386,.881,.019],
    [span*1.6,.343,.728,.008]
  ],[0,1,0],4);
  for(let i=0;i<3;i++){
    const x=.707+.111*i,y=.18+.012*i;
    panel(i===2?chrome:enamel,[
      [x,y,-.121+.051*i],[x+.069,y+.008,-.096+.051*i],
      [x+.205,y+.036,.266+.014*i],[x+.143,y+.028,.243+.014*i]
    ],.011);
  }
  // Fixed outboard rudder. Its silhouette remains legible from directly aft.
  function fin(mat, rows, width) {
    r.panel(owner,mat,rows.map(([x,y,z])=>[s*x,y,z]),[s*width,-width*.36,0]);
  }
  fin(graphite,[
    [1.066,.012,.62],[1.22,.31,.925],[1.575,.949,1.957],
    [1.592,.95,2.074],[1.21,.171,1.731],[1.116,-.023,1.39]
  ],.074);
  fin(yellow,[
    [1.105,.08,.685],[1.232,.334,.865],[1.593,1.01,1.982],
    [1.569,.938,2.05],[1.183,.215,1.083]
  ],.097);
  fin(steel,[
    [1.212,.191,1.316],[1.276,.317,1.345],[1.51,.794,1.931],
    [1.438,.675,1.949],[1.288,.384,1.694]
  ],.092);
  fin(enamel,[
    [1.284,.273,1.67],[1.623,.914,1.956],[1.616,.913,2.062],
    [1.371,.428,1.858]
  ],.028);
  fin(amber,[
    [1.295,.303,1.608],[1.428,.573,1.509],[1.577,.824,1.829],
    [1.486,.67,1.84]
  ],.028);
  for (let i=0;i<3;i++){
    const x=1.291+i*.104,y=.312+i*.198,z=1.78+i*.102;
    r.stroke(owner,i===2?chrome:graphite,[
      [s*x,y,z,.018],[s*(x+.054),y+.094,z+.062,.024]
    ],[0,0,1],5);
  }
  r.stroke(owner,cyan,[
    [s*1.239,.247,1.743,.012],[s*1.386,.562,1.936,.022],
    [s*1.57,.938,2.084,.015]
  ],[1,0,0],6,.61);
  r.form(owner,strobe,s*1.59,.963,2.048,.039,.038,.046,.69,8);
  return wing;
}

function motor(r,body,s) {
  const engine = r.bone(body,s<0?'L.Nacelle':'R.Nacelle',s*.935,-.17,.649);
  const n = r.low ? 12 : r.high ? 28 : 20;
  const shell = (mat,rows) => r.loft(engine,mat,rows,'z',1,n);
  shell(enamel,[
    [-1.667,.203],[-1.641,.257],[-1.42,.299],[-1.175,.316],
    [-.311,.304],[.403,.326],[.719,.317],[1.022,.295],[1.161,.241]
  ]);
  // Intake lip, conical spinner and recessed compressor.
  shell(shadow,[[-1.65,.215],[-1.573,.19],[-1.542,0]]);
  shell(chrome,[[-1.626,.261],[-1.671,.259],[-1.692,.245],[-1.687,.215],[-1.662,.202]]);
  shell(cyan,[[-1.666,.204],[-1.624,.199]]);
  shell(graphite,[[-1.58,.085],[-1.63,.082],[-1.734,.036],[-1.758,0]]);
  const fan = r.bone(engine,s<0?'L.Fan':'R.Fan',0,0,-1.607);
  for (let i=0;i<n;i++) {
    const a=i/n*TAU;
    const v=(t,rad,z)=>[cos(a+t)*rad,sin(a+t)*rad,z];
    r.panel(fan,i%3===0?steel:graphite,[
      v(-.14,.078,-.013),v(.06,.083,-.013),v(.182,.199,.025),v(.124,.198,-.009)
    ],[0,0,.011]);
  }
  const ring = (mat,z,rad,w) =>
    shell(mat,r.low ? [[z-w,rad-.023],[z,rad],[z+w,rad-.023]]
      : [[z-w,rad-.027],[z-w*.6,rad],[z+w*.6,rad],[z+w,rad-.027]]);
  ring(steel,-1.467,.307,.055);
  ring(yellow,-1.302,.319,.035);
  ring(graphite,-.86,.337,.127);
  ring(steel,.161,.349,.053);
  ring(graphite,.341,.357,.142);
  ring(ion,.518,.333,.037);
  ring(chrome,.615,.342,.063);
  ring(bronze,.757,.327,.046);
  // Articulated segmented casing. Each vent panel has a separate bevel.
  const count = r.low ? 8 : 12;
  for (let i=0;i<count;i++) {
    const a=(i+.5)/count*TAU;
    const v=(k,rad,z)=>[cos(a+k/count*PI)*rad,sin(a+k/count*PI)*rad,z];
    r.panel(engine, i===count/2?steel:graphite,[
      v(-.88,.322,-1.523),v(.87,.322,-1.432),v(.83,.335,-.66),
      v(.374,.332,-.277),v(-.85,.327,-.413)
    ],[cos(a)*.028,sin(a)*.028,0]);
    // On the mobile model the moving petals themselves close the aft
    // casing. Retain the separate inner heat shields in the hero mesh.
    if(!r.low)r.panel(engine,Math.abs(a-PI*.5)<.57 ? yellow : (i%2 ? graphite : steel),[
      v(-.93,.328,.675),v(.93,.328,.675),v(.731,.29,1.172),
      v(-.336,.278,1.23),v(-.695,.292,1.083)
    ],[cos(a)*.039,sin(a)*.039,.009]);
    if (!r.low) {
      r.stroke(engine,ink,[[...v(-.12,.355,.726),.01],[...v(-.14,.321,1.087),.017]]);
      r.stroke(engine,cyan,[[...v(-.12,.357,.826),.005],[...v(-.14,.325,1.049),.008]]);
      r.form(engine,chrome,...v(0,.358,.365),.019,.019,.019,1,6,3);
    }
  }
  // Layered outer petals, then heat-blue actuator channels. The dark
  // gaps follow the nacelle taper, keeping each vane separate in silhouette.
  const petals=r.low?8:r.high?16:12;
  for(let i=0;i<petals;i++){
    const angle=(i+.5)*TAU/petals;
    const radial=(mat,rows)=>r.patch(engine,mat,r.low?2:4,rows.length-1,(u,v,j,k)=>{
      const [z,rad,width,shade=1]=rows[k];
      const q=2*u-1, edge=Math.abs(q);
      const a=angle+q*width*PI/petals;
      const radius=rad-.013*edge*edge;
      return [cos(a)*radius,sin(a)*radius,z-.022*edge,shade*(1-.36*edge)];
    });
    radial(Math.abs(angle-PI*.5)<.57?yellow:(i%2?titanium:graphite),[
      [.655,.333,.8,.42],[.782,.372,.96],[1.079,.332,.82],
      [1.258,.29,.65],[1.289,.264,.6,.72],[1.262,.237,.51,.3]
    ]);
    radial(shadow,[[.756,.371,.45],[.839,.373,.47],[1.205,.31,.289],[1.245,.292,.09]]);
    radial(i%2?ion:cyan,[[.789,.376,.21],[.984,.351,.19],[1.192,.317,.084]]);
    if(!r.low) radial(chrome,[[1.215,.303,.591],[1.24,.298,.58]]);
  }
  for(const sign of sides){
    // Tapered painted cheek and inspection plate at each intake.
    const guard=(mat,points,d)=>r.panel(engine,mat,
      points.map(([x,y,z])=>[x*sign,y,z]),[sign*d,.003,0],.09);
    guard(yellow,[[.237,.099,-1.627],[.311,.116,-1.391],[.365,.091,-.655],
      [.338,-.042,-.298],[.325,-.12,-1.273],[.263,-.092,-1.534]],.042);
    guard(enamel,[[.319,.071,-1.357],[.355,.068,-1.002],[.381,.014,-.664],
      [.364,-.034,-.781],[.331,-.046,-1.264]],.028);
    r.stroke(engine,cyan,[
      [sign*.332,.062,-1.342,.004],[sign*.371,.038,-1.034,.009],
      [sign*.396,.007,-.745,.006]
    ],[0,1,0],4);
    if(!r.low)for(let i=0;i<5;i++){
      const x=.342+i*.008,z=-1.288+i*.079;
      guard(titanium,[[x,.009,z],[x+.003,.013,z+.026],
        [x+.005,-.058,z+.081],[x,-.062,z+.052]],.012);
    }
  }
  // Painted dorsal shell and sky-blue piping.
  r.loft(engine,yellow,[
    [-1.72,.006,.003,0,.221],[-1.588,.138,.039,0,.245],
    [-1.321,.251,.095,0,.262],[-1.014,.29,.119,0,.231],
    [-.663,.292,.097,0,.234],[-.346,.208,.089,0,.253],
    [-.147,.176,.039,0,.291],[.117,.001,.001,0,.321]
  ],'z',.6);
  r.panel(engine,graphite,[
    [-.074,.334,-1.448],[.074,.334,-1.448],[.144,.352,-.927],
    [.041,.349,-.522],[-.041,.349,-.522],[-.144,.352,-.927]
  ],[0,.033,0]);
  for (let i=0;i<4;i++) {
    const z=-1.248+i*.133,w=.088+.007*i;
    r.stroke(engine,i===3?cyan:steel,[[-w,.364,z,.017,.023],[0,.374,z+.021,.015,.023],
      [w,.364,z,.017,.023]],[0,1,0],6,.47);
  }
  // Dorsal intake and spine over the moving nacelle bell.
  r.panel(engine,enamel,[
    [-.116,.329,-.604],[.116,.329,-.604],[.151,.347,.531],
    [.095,.327,1.072],[-.095,.327,1.072],[-.151,.347,.531]
  ],[0,.067,0]);
  for(const side of sides){
    r.panel(engine,yellow,[
      [side*.137,.335,-.617],[side*.228,.268,.276],[side*.177,.287,.831],
      [side*.086,.315,1.228],[side*.063,.395,.692],[side*.071,.391,.151]
    ],[side*.015,.033,0]);
    r.stroke(engine,cyan,[
      [side*.051,.376,-.457,.003],[side*.063,.401,.354,.011],
      [side*.052,.391,.781,.011],[side*.07,.344,1.121,.003]
    ],[1,0,0],4);
  }
  for(let i=0;i<(r.low?5:8);i++){
    const z=-.207+i*(r.low?.21:.14);
    r.stroke(engine,i===0?amber:titanium,[
      [-.058,.373,z,.008],[0,.41,z+.064,.016],[.058,.373,z,.008]
    ],[0,1,0],4);
  }
  // Illuminated afterburner recess with a recessed hot centre.
  shell(graphite,[[.945,.283],[1.197,.274],[1.247,.248],[1.232,.211]]);
  shell(ion,[[1.232,.212],[1.241,.223],[1.229,.235]]);
  shell(cyan,[[1.236,.215],[1.246,.221]]);
  shell(chrome,[[1.24,.241],[1.249,.249],[1.243,.259]]);
  shell(blue,[[1.235,.219],[1.171,.171],[1.135,.086]]);
  shell(core,[[1.148,.118],[1.163,.095],[1.198,.061,.061,0,0,1.35],
    [1.219,.035,.035,0,0,1.8],[1.228,0,0,0,0,2]]);
  shell(ion,[[1.171,.138],[1.163,.113],[1.191,.074]]);
  for (let i=0;i<n;i++) {
    const a=i/n*TAU;
    r.stroke(engine,cyan,[[.199*cos(a),.199*sin(a),1.227,.009],
      [.131*cos(a+.148),.131*sin(a+.148),1.181,.004]],[0,0,1],4);
  }
  r.socket(engine,0,0,1.23,s<0?'L.Thrust':'R.Thrust');
  return {s,engine,fan,wing:vane(r,body,s)};
}

export function bike(r) {
  const body = r.bone(r.base,'Windrider');
  fuselage(r,body);
  const drives = sides.map(s=>motor(r,body,s));
  return {
    body,
    animate(time,turn,pitch,speed,boost,impact,fly,reduced,power,bankLoad,liftLoad,thrust,pulse) {
      const wave = reduced ? 0 : sin(time*4.8)*.005;
      const jet = clamp(speed/185);
      const dash=sprintAmount(boost);
      body.rotation.set(.087*(1-fly)-boost*.045-.067*dash+wave+impact*.11,
        turn*.046,-turn*(.04+.061*jet)+impact*.137);
      body.position.y = (reduced?0:.032*sin(time*3.42)*(1-fly)) - impact*.052;
      for (const {s,engine,fan,wing} of drives) {
        // Sweep both hinged outer panels back into a dihedral while
        // the nacelles trim to keep the exhaust close to the travel axis.
        wing.rotation.y = -s*.474*dash;
        wing.rotation.z = s*(dash*(.263-.094*power)+.087*(1-fly)+boost*.07+wave*.8+.34*power+.18*pulse)-turn*.159-.167*bankLoad;
        wing.rotation.x = .12*(1-fly)+.027+.08*boost-.061*pitch-.13*power-.19*liftLoad;
        engine.rotation.x = -.167*(1-fly)-.068*pitch+s*.054*turn+.019*boost-.063*dash+s*.071*bankLoad+.073*thrust;
        engine.rotation.y = -.062*turn+s*(.018*(1-boost)+.056*power-.033*dash);
        fan.rotation.z = s*time*(reduced?3:21);
      }
    }
  };
}
