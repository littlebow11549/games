// Windrider. Two exposed thrust-vectoring nacelles on a triangulated frame.
// The surrounding fairings, cockpit and grip positions share one body frame.
import { paint, sides, TAU, clamp } from './rig.js?v=r51';
import { ink, steel } from './anatomy.js?v=r51';

const { sin,cos,PI } = Math;
export const yellow = paint(0xffae0d,.235,.45,.035);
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

export const grips = sides.map(s=>({x:s*.397,y:.326,z:-.381}));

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
  if (!r.low) {
    for (let i=0;i<12;i++) {
      const x=(i-5.5)*.022;
      r.stroke(body,i>9?strobe:cyan,[
        [x,.229,-.381,.004],[x,.246+.003*i,-.395-.003*i,.004]
      ],[1,0,0],4);
    }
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
      [s*.139,-.234,.107,.023],[s*.261,-.371,.143,.024],
      [s*.267,-.411,.394,.026],[s*.182,-.153,.682,.028]
    ],[0,0,1]);
    r.form(body,graphite,s*.278,-.404,.292,.093,.03,.192,.36,8);
    r.form(body,yellow,s*.278,-.422,.292,.094,.016,.176,.38,8);
    // Fork supports keep the cockpit open and expose two dampers.
    const fork = (a,b,w,mat) => r.stroke(body,mat,[[...a,w],[...b,w]],[0,1,0],r.high?8:6);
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
      r.loft(body,m,[[s*a,w,w,y,z],[s*b,w,w,y,z],[s*b,0,0,y,z]],'x',1,10);
    }
  }
}

function vane(r,owner,s) {
  // The swept tip is a moving aileron with a counterweighted leading edge.
  const wing = r.bone(owner,s<0?'L.Aileron':'R.Aileron',s*1.093,-.111,.067);
  function panel(mat, coordinates, h) {
    r.panel(wing,mat,coordinates.map(([x,y,z])=>[s*x,y,z]),[0,h,0]);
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
    [s*.371,.145,.225,.01],[s*.761,.177,.298,.02],
    [s*1.293,.218,.37,.014],[s*1.423,.228,.397,.003]
  ],[0,1,0],6,.48);
  r.stroke(wing,cyan,[
    [s*.507,.094,.666,.01],[s*.713,.123,.637,.018],[s*1.289,.169,.52,.012]
  ],[0,1,0],6,.53);
  panel(yellow,[
    [1.295,.206,.341],[1.648,.22,.234],[1.606,.368,.862],[1.494,.351,.949]
  ],.049);
  for (let i=0;i<3;i++) {
    const x=.173+i*.051;
    panel(steel,[[x,.162,-.142],[x+.018,.171,-.13],
      [x+.142,.19,.102],[x+.124,.192,.109]],.013);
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
    shell(mat,[[z-w,rad-.027],[z-w*.6,rad],[z+w*.6,rad],[z+w,rad-.027]]);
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
    r.panel(engine,Math.abs(a-PI*.5)<.57 ? yellow : (i%2 ? graphite : steel),[
      v(-.93,.328,.675),v(.93,.328,.675),v(.731,.29,1.172),
      v(-.336,.278,1.23),v(-.695,.292,1.083)
    ],[cos(a)*.039,sin(a)*.039,.009]);
    if (!r.low) {
      r.stroke(engine,ink,[[...v(-.12,.355,.726),.01],[...v(-.14,.321,1.087),.017]]);
      r.stroke(engine,cyan,[[...v(-.12,.357,.826),.005],[...v(-.14,.325,1.049),.008]]);
      r.form(engine,chrome,...v(0,.358,.365),.019,.019,.019,1,6,3);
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
  // Illuminated afterburner recess with a recessed hot centre.
  shell(graphite,[[.945,.283],[1.197,.274],[1.247,.248],[1.232,.211]]);
  shell(ion,[[1.232,.212],[1.241,.223],[1.229,.235]]);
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
    animate(time,turn,pitch,speed,boost,impact,fly,reduced,power) {
      const wave = reduced ? 0 : sin(time*4.8)*.005;
      const jet = clamp(speed/185);
      body.rotation.set(.087*(1-fly)-boost*.045+wave+impact*.11,
        turn*.046,-turn*(.04+.061*jet)+impact*.137);
      body.position.y = (reduced?0:.032*sin(time*3.42)*(1-fly)) - impact*.052;
      for (const {s,engine,fan,wing} of drives) {
        wing.rotation.z = s*(.087*(1-fly)+boost*.07+wave*.8+.34*power)-turn*.159;
        wing.rotation.x = .12*(1-fly)+.027+.08*boost-.061*pitch-.13*power;
        engine.rotation.x = -.167*(1-fly)-.068*pitch+s*.054*turn+.019*boost;
        engine.rotation.y = -.062*turn+s*(.018*(1-boost)+.056*power);
        fan.rotation.z = s*time*(reduced?3:21);
      }
    }
  };
}
