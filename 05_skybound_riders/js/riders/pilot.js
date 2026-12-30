import {sprintAmount} from './sprint.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import { paint, sides, smooth, clamp } from './rig.js?v=r55-flight';
import { human, reach, lockRotation, ink, carbon, steel, silver, gold } from './anatomy.js?v=r55-flight';
import { hairDark, sweptHair } from './hair.js?v=r55-flight';
import { bike, cyan, yellow, graphite, grips } from './turbines.js?v=r55-flight';

const { cos,sin } = Math;
const leather = paint(0x272631,.61,.07);
const webbing = paint(0x272e3d,.49,.22);
const carbonSuit = carbon.slice();
webbing.weave = carbonSuit.weave = 6;
const visorEdge = paint(0xffbe32,.25,.69,.19);

function goggles(r,head) {
  // One continuous wraparound visor. The nose recess is cut into its lower
  // edge and both temples are anchored in a rigid titanium ear frame.
  const point = (u,v) => {
    const t = u*2-1;
    const arch = Math.max(0,1-Math.abs(t)*6);
    const curve = t*1.27;
    const bottom = -.027 + arch*.02 + t*t*.022;
    const top = .018 + Math.abs(t)*.012;
    return [.092*sin(curve),bottom+(top-bottom)*v,.003 - (.111-.003*v)*cos(curve)];
  };
  const n = r.low ? 16 : 28;
  const vertices = [], faces = [];
  for (let j=0;j<=3;j++) {
    for (let i=0;i<=n;i++) {
      vertices.push(...point(i/n,j/3));
      if (i<n && j<3) {
        const a=j*(n+1)+i;
        faces.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);
      }
    }
  }
  const geom = new T.BufferGeometry();
  geom.setIndex(faces);
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geom.computeVertexNormals();
  const lens = new T.Mesh(geom,new T.MeshStandardMaterial({
    color: 0xff9e13, emissive: 0xff9600, emissiveIntensity:.27,
    transparent:true, opacity:.56, metalness:.23, roughness:.17, depthWrite:false
  }));
  lens.name = 'Polarized amber lens';
  head.add(lens);
  for (const v of [0,1]) {
    const path = Array.from({length:n+1},(_,i) => [...point(i/n,v),v ? .0026:.0016]);
    r.stroke(head,visorEdge,path,[0,1,0],5);
  }
  for (const s of sides) {
    const end = s===1?1:0;
    r.stroke(head,visorEdge,[[...point(end,0),.002],[...point(end,1),.002]],[1,0,0],5);
    r.stroke(head,carbon,[
      [...point(end,.74),.006,.003],[s*.089,.018,.006,.006,.004],
      [s*.082,.014,.022,.004,.003]
    ],[0,1,0],6);
    r.form(head,graphite,s*.089,-.005,.007,.008,.014,.009,1,8);
    r.form(head,cyan,s*.096,-.006,.007,.0015,.008,.004,1,6);
  }
}

function flightSuit(r,h) {
  const {hips,chest,head,limbs} = h;
  const trim=r.low?6:8;
  sweptHair(r,head,hairDark,{lift:1.035});
  goggles(r,head);
  r.loft(hips,ink,[
    [.015,.166,.133,0,.011],[.03,.17,.132,0,.012],
    [.08,.163,.125,0,.012],[.092,.147,.111,0,.012]
  ],'y',.72);
  r.form(hips,steel,0,.054,-.119,.038,.028,.008,.38,trim);
  r.loft(chest,leather,[
    [.39,.126,.079],[.404,.128,.082],[.439,.11,.083,0,.003],
    [.46,.097,.079,0,.004],[.454,.077,.068,0,.003]
  ],'y',.83);
  // Spine protector and three staggered lumbar plates.
  r.stroke(chest,graphite,[
    [0,.036,.113,.055,.022],[0,.134,.121,.078,.026],
    [0,.219,.133,.094,.028],[0,.314,.117,.11,.029],
    [0,.375,.089,.081,.02],[0,.4,.08,.046,.012]
  ],[1,0,0],8,.55);
  for (let i=0;i<3;i++) {
    const y = .115 + i*.061, z = .149 + i*.006;
    r.panel(chest,i===2?yellow:leather,[
      [-.069,y+.027,z],[-.036,y-.016,z],[0,y-.024,z],
      [.036,y-.016,z],[.069,y+.027,z],[0,y+.013,z]
    ],[0,0,.015]);
  }
  for (const {s,arm,fore,hand,thigh,shin,foot} of limbs) {
    // Raised cool collar, sewn harness and paired belt tensioners.
    r.stroke(chest,cyan,[
      [s*.005,.398,-.082,.002],[s*.061,.432,-.071,.003],
      [s*.105,.445,-.026,.003],[s*.093,.441,.061,.003],[s*.011,.446,.087,.002]
    ],[0,1,0],4);
    r.panel(chest,webbing,[
      [s*.023,.258,-.149],[s*.119,.213,-.132],[s*.144,.301,-.119],
      [s*.071,.34,-.129],[s*.026,.319,-.139]
    ],[0,0,-.016]);
    r.stroke(chest,leather,[
      [s*.022,.267,-.161,.003],[s*.069,.253,-.154,.004],[s*.101,.256,-.144,.003]
    ],[0,1,0],4);
    r.panel(chest,webbing,[
      [s*.025,.249,.163],[s*.087,.198,.155],[s*.139,.218,.131],
      [s*.124,.294,.125],[s*.071,.327,.138]
    ],[0,0,.017]);
    // The two lower anchors follow the belt instead of lifting off with
    // the shoulder section as the rider tucks against the handlebar.
    r.stroke(chest,webbing,[
      [s*.091,-.052,.131,.019,.009,1,hips,1],
      [s*.097,-.02,.137,.019,.011,1,hips,.8],
      [s*.109,.017,.139,.021,.013,1,hips,.47],
      [s*.133,.065,.112,.021,.014,1,hips,.12],
      [s*.156,.152,.088,.023,.014],[s*.14,.259,.114,.024,.011],
      [s*.148,.356,.077,.026,.013]
    ],[1,0,0],6,.52);
    for(const t of sides){
      r.panel(chest,gold,[
        [s*.102,.238,t*.137],[s*.158,.245,t*.129],[s*.161,.285,t*.129],
        [s*.109,.278,t*.137]
      ],[0,0,t*.009]);
      r.panel(chest,ink,[
        [s*.112,.245,t*.143],[s*.15,.25,t*.137],[s*.152,.277,t*.137],
        [s*.116,.273,t*.143]
      ],[0,0,t*.007]);
      if(!r.low) r.stroke(chest,steel,[
        [s*.111,.258,t*.149,.003],[s*.155,.264,t*.142,.003]
      ],[0,1,0],4);
    }
    // Reflective zipper piping and webbing with a shoulder pass-through.
    r.stroke(chest,cyan,[
      [s*.006,.255,-.145,.002],[s*.012,.35,-.116,.003],
      [s*.065,.407,-.071,.003],[s*.094,.443,-.037,.003],
      [s*.098,.454,.016,.002]
    ],[1,0,0],5);
    r.stroke(chest,ink,[
      [s*.102,.003,.108,.027,.011,1,hips,.52],[s*.128,.167,.105,.029,.017],
      [s*.145,.313,.084,.032,.016],[s*.153,.39,.044,.029,.017],
      [s*.152,.404,0,.028,.014],[s*.15,.389,-.064,.029,.015],
      [s*.13,.307,-.122,.029,.012],[s*.111,.215,-.126,.028,.014],
      [s*.121,.07,-.077,.023,.016]
    ],[1,0,0],8,.72);
    // Reflective piping follows both lumbar seams. Buckles sit on the
    // webbing rather than on the shoulder shells.
    r.stroke(chest,graphite,[
      [s*.094,-.019,.116,.018,.009,1,hips,.8],[s*.111,.074,.106,.018,.011],
      [s*.125,.159,.099,.021,.011],[s*.14,.202,.094,.015,.012]
    ],[1,0,0],6,.57);
    r.stroke(chest,cyan,[
      [s*.094,-.016,.146,.003,undefined,1,hips,.71],[s*.107,.024,.151,.004,undefined,1,hips,.44],[s*.116,.094,.122,.004],
      [s*.125,.134,.119,.004],[s*.138,.164,.111,.002]
    ],[1,0,0],5);
    r.form(hips,graphite,s*.091,.049,.125,.026,.031,.015,.45,trim);
    r.form(hips,gold,s*.091,.049,.141,.016,.018,.004,.33,trim);
    r.form(hips,ink,s*.091,.049,.145,.011,.012,.002,.35,trim);
    r.stroke(chest,yellow,[
      [s*.006,.283,.164,.015,.009],
      [s*.048,.317,.154,.016,.008],[s*.1,.351,.119,.011,.006],
      [s*.116,.356,.106,.002,.002]
    ],[0,1,0],5);
    r.stroke(chest,cyan,[
      [s*.003,.262,.164,.006],[s*.055,.296,.158,.006],
      [s*.096,.32,.13,.0025]
    ],[0,1,0],5);
    // Separate upper shell and sliding deltoid cap. The lower edge
    // follows the shoulder when the driver reaches for the controls.
    r.loft(arm,graphite,[
      [.103,.024,.027],[.08,.078,.085],[.022,.098,.108],
      [-.052,.096,.101],[-.075,.08,.093]
    ],'y',.72);
    r.loft(arm,yellow,[
      [.11,.001,.001],[.105,.042,.057],[.084,.083,.087],[.065,.093,.096],
      [.036,.101,.108],[.014,.1,.109],[.009,.092,.105]
    ],'y',.71);
    r.loft(arm,yellow,[
      [.002,.099,.109],[-.014,.103,.111],[-.058,.099,.104],
      [-.073,.086,.094],[-.081,.077,.089]
    ],'y',.76);
    r.panel(arm,graphite,[
      [s*.046,.068,.081],[s*.084,.038,.075],[s*.083,.022,.074],
      [s*.048,.041,.094]
    ],[0,.007,.012]);
    r.panel(arm,webbing,[
      [s*.089,.075,-.043],[s*.093,.056,-.042],
      [s*.102,.037,.027],[s*.095,.055,.037]
    ],[s*.009,.008,.003]);
    for(let i=0;i<(r.low?2:4);i++){
      const y=-.132-i*(r.low?.094:.041);
      r.loft(arm,webbing,[[y+.013,.067,.077],[y,.073,.081],[y-.012,.069,.076]],'y',.84,8);
    }
    r.panel(fore,webbing,[
      [s*.032,-.032,.063],[s*.052,-.078,.055],[s*.033,-.172,.041],
      [-s*.017,-.193,.039],[-s*.039,-.106,.052],[-s*.021,-.033,.068]
    ],[0,0,.014]);
    r.stroke(fore,yellow,[
      [s*.018,-.048,.072,.004],[s*.027,-.079,.071,.006],[s*.009,-.161,.059,.003]
    ],[1,0,0],4);
    r.form(arm,graphite,s*.1,-.039,0,.007,.013,.035,.38,trim);
    r.form(arm,cyan,s*.106,-.039,0,.003,.004,.027,.46,trim);
    for (const t of sides) {
      r.stroke(arm,yellow,[
        [s*.081,-.05,t*.019,.013,.006],
        [s*.076,-.101,t*.018,.012,.006],
        [s*.064,-.179,t*.017,.012,.006],
        [s*.062,-.215,t*.017,.012,.005],
        [s*.053,-.289,t*.016,.012,.006,.95,fore,.19],
        [s*.051,-.322,t*.016,.011,.005,.91,fore,.51],
        [s*.061,-.381,t*.014,.011,.006,1,fore,1],
        [s*.054,-.454,t*.013,.01,.005,1,fore,1],
        [s*.047,-.507,t*.013,.01,.005,1,fore,1]
      ],[0,0,1],r.low?4:6,.49);
      if (!r.low) r.form(arm,silver,s*.066,-.045,t*.085,.006,.006,.006,1,6);
    }
    r.loft(fore,graphite,[[-.184,.053],[-.193,.056],[-.24,.051],[-.249,.044],
      [-.251,.033],[-.252,.03]],'y',.86);
    r.loft(fore,leather,[[-.151,.051],[-.16,.055],[-.166,.054],[-.171,.042]],'y',.88);
    r.loft(fore,cyan,[[-.204,.055],[-.21,.055]]);
    r.form(hand,graphite,s*.025,-.067,0,.011,.034,.044,.52,trim);
    r.stroke(hand,cyan,[
      [s*.032,-.055,-.036,.0025],[s*.037,-.075,-.015,.003],
      [s*.037,-.075,.015,.003],[s*.032,-.055,.036,.0025]
    ],[0,1,0],5);
    if(!r.low)for(let i=0;i<4;i++){
      const z=(i-1.5)*.021;
      r.form(hand,ink,s*.022,-.104,z,.013,.024,.011,.59,6);
      r.form(hand,cyan,s*.035,-.098,z,.002,.007,.003,.7,5);
    }
    r.stroke(thigh,webbing,[
      [s*.039,-.036,.093,.018,.007],[s*.097,-.154,.064,.022,.009],
      [s*.095,-.173,0,.021,.009],[s*.063,-.157,-.066,.018,.007]
    ],[0,1,0],6,.53);
    for (const stripe of sides) {
      const z=stripe*.019;
      r.stroke(thigh,yellow,[
        [s*.091,-.04,z,.013,.006],[s*.093,-.14,z,.012,.005],
        [s*.085,-.242,z,.011,.005],[s*.074,-.34,z,.011,.005],
        [s*.064,-.396,z,.009,.004]
      ],[0,0,1],r.low?4:6,.49);
      r.stroke(shin,yellow,[
        [s*.067,-.064,z+.008,.011,.005],[s*.069,-.139,z+.011,.011,.006],
        [s*.067,-.191,z+.009,.011,.005],[s*.063,-.235,z+.01,.009,.005]
      ],[0,0,1],r.low?4:6,.54);
    }
    r.form(shin,graphite,0,-.017,-.05,.072,.095,.052,.68,10);
    r.form(shin,carbon,0,-.013,-.093,.046,.059,.018,.7,10);
    r.form(shin,cyan,s*.062,-.018,-.068,.008,.039,.012,.68,trim);
    r.loft(shin,leather,[[-.21,.072,.077,0,.014],[-.234,.076,.081,0,.013],
      [-.376,.061,.067],[-.434,.054,.059]],'y',.78);
    r.loft(shin,yellow,[[-.223,.077,.087,0,.012],[-.245,.077,.083,0,.012]]);
    r.form(foot,steel,0,-.052,.058,.055,.03,.012,.65,trim);
  }
}

export function createPilot(r) {
  const vehicle = bike(r);
  const h=human(r,vehicle.body,{suit:carbonSuit,boots:ink,gloves:carbonSuit,
    eye:0x623f28,hair:hairDark[0]});
  flightSuit(r,h);
  const {hips,chest,head,limbs} = h;
  const target = new T.Vector3(), pole = new T.Vector3(), inverse = new T.Quaternion();
  const footGoal = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.1);
  const handGoals = sides.map(s => new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().set(0,0,s,0, s,0,0,0, 0,1,0,0, 0,0,0,1)
  ));
  return r.build(({time,turn,pitch,speed,boost,hit,takeoff,reduced,
    bankLoad=0,liftLoad=0,thrust=0,pulse=0},power) => {
    const fly=smooth(takeoff);
    const impact=hit*(reduced?.33:1);
    const energy=clamp(speed/220);
    const breath=sin(time*2.4)*.011;
    // Keep the far shoulder within reach at the start of a bank. The
    // rider braces forward on impact at low speed, then recoils in cruise.
    const brace=.134*Math.abs(turn)+.108*impact;
    const lean=.49+.37*fly+energy*.16+boost*.155-pitch*.102*fly+breath
      +(brace+(r.fitted?.112:0))*(1-fly)-impact*.052*fly+.098*power+.072*thrust+.064*pulse-.06*liftLoad;
    const dash=sprintAmount(boost);
    const tuck=lean+dash*(1.315-.071*pitch+.037*power+.033*thrust-.028*liftLoad-lean);
    vehicle.animate(time,turn,pitch,speed,boost,impact,fly,reduced,power,bankLoad,liftLoad,thrust,pulse);
    hips.position.set(0,.211+.013*boost+.012*impact-.014*dash,.318+.022*impact-.041*dash);
    chest.rotation.set(-tuck,-turn*(.14-.046*dash),-turn*(.28-.12*dash)+impact*.11-.087*bankLoad,'YXZ');
    head.rotation.set(tuck*.944-.082-.082*dash+pitch*.16-impact*.22,
      -turn*.33-.246*bankLoad+.034*sin(time*1.44),turn*.093-.07*impact,'YXZ');
    inverse.copy(chest.quaternion).invert();
    for (let i=0;i<limbs.length;i++) {
      const {s,arm,fore,hand,thigh,shin,foot}=limbs[i];
      const grip=grips[i];
      target.set(grip.x,grip.y+(r.fitted?.048:.026),grip.z+(r.fitted?.045:.107)).sub(hips.position)
        .sub(chest.position).applyQuaternion(inverse);
      pole.set(s*(.85-.426*dash),-.245+.187*power-.142*dash,.84+.079*dash).applyQuaternion(inverse);
      reach(arm,fore,target,pole);
      lockRotation(hand,chest,arm,fore,handGoals[i]);
      target.set(s*.284,-.306,.353).sub(hips.position);
      pole.set(s*.42,.12,-1);
      reach(thigh,shin,target,pole);
      lockRotation(foot,null,thigh,shin,footGoal);
    }
  });
}
