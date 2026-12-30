import {sprintAmount,blendRotation} from './sprint.js?v=r55-flight';
import { Matrix4, Quaternion, Vector3 } from '../../vendor/three/three.module.js';
// Aurora Striker. Six independent plasma outlets remain on the animated
// shoulder blades, gauntlets and soles. The armour is a powered suit.
import { paint, sides, smooth, clamp } from './rig.js?v=r55-flight';
import { human, carbon, ink, silver, steel } from './anatomy.js?v=r55-flight';
import { hairSilver, hairline, waveLock } from './hair.js?v=r55-flight';

const {sin,cos,PI}=Math;
const titanium=paint(0xa2b5d0,.24,.82);
const alloy=paint(0x414f63,.27,.74);
const dark=paint(0x222a38,.37,.51);
const cobalt=paint(0x123b9c,.20,.61,.047);
const azure=paint(0x2658c0,.21,.57,.052);
const seam=paint(0x04caff,.31,.13,1.54);
const plasma=paint(0x67deff,.23,.13,3.17);
const core=paint(0xccfaff,.26,.13,3.6);

for(const mat of [titanium,alloy,cobalt,azure])mat.weave=8;
dark.weave=6;

function crestHair(r,head) {
  hairline(r,head,hairSilver,1.054);
  // A broken widow’s peak. Taper the temple roots tightly to the skull and
  // let the light catch the alternating crests as they rake back in flight.
  for(let row=0;row<3;row++) {
    const n=(r.low?11:r.high?18:15)-2*row;
    for(let i=0;i<n;i++) {
      const p=(i/(n-1)-.5)*2, a=Math.abs(p);
      const phase=i*4.19+row*1.37;
      const x=p*.077+.002*sin(phase);
      const z=-.087+row*.055+a*a*.045;
      const base=.049+.018*row+.016*sin(PI*a)-.014*a*a;
      const h=Math.max(base+.067,.175-.047*a+.012*cos(phase)-.01*row);
      const dx=.044*p+.018*cos(phase*1.37);
      const path=[
        [x*.96,base,z,.005,.005,.34],
        [x,base+.012,z-.003,.013,.007,.67],
        [x+.18*dx,base+.04,z-.006,.016,.012,.95],
        [x+.51*dx,h-.031,z+.013,.015,.014,1.13],
        [x+.83*dx,h-.013,z+.042,.009,.009,.99],
        [x+dx,h+.002,z+.068+.014*row,.003,.004],
        [x+dx*1.31,h+.026,z+.096+.018*row,.0002,.0002]
      ];
      const mat=hairSilver[i%4===1?3:1];
      waveLock(r,head,mat,path,[1,0,0],phase);
      if(!r.low && row===0)waveLock(r,head,hairSilver[3],
        path.map(([x,y,z,w],k)=>[x-.006,y+w*.22,z-.009,w*.62]),[1,0,0],phase+1);

      if(!r.low || row===0) {
        const stripe=path.map(([x,y,z,w,d],j)=>[
          x+w*.42,y+d*sin(j*.41),z-d*cos(j*.41),w*.069,d*.072
        ]);
        r.stroke(head,hairSilver[i%3===1?2:4],stripe,[1,0,0],3);
      }
    }
  }
  for(const s of sides) {
    const n=r.low?8:r.high?17:12;
    for(let i=0;i<n;i++) {
      const p=i/n, t=p*PI*.52;
      const x=s*.093*cos(t), z=.113*sin(t);
      const a=.017*sin(i*4.67);
      waveLock(r,head,hairSilver[i%3===1?3:1],[
        [x*.74,.139,z*.62,.015],[x,.104+a,z+.009,.028],
        [x*1.08,.048,z+.025,.024],[x*.96,.005,z+.031,.022],
        [x*.87,-.022,z+.037,.011],[x*.77,-.06+a,z+.029,.0001]
      ],[sin(t),0,-s*cos(t)],i*.77);
      waveLock(r,head,hairSilver[i%2?1:3],[
        [x*.92,.016,z+.017,.01],[x*1.08,.044+a,z+.037,.021],
        [x*1.09,.079+a,z+.058,.014],[x*1.09,.117+a,z+.078,.001]
      ],[sin(t),0,-s*cos(t)],i*3.71);
      waveLock(r,head,hairSilver[i%2?3:1],[
        [x*.86,.064,z+.01,.011],[x*1.06,.085+a,z+.032,.019],
        [x*1.14,.121+a,z+.054,.016],[x*1.18,.151+a,z+.089,.001]
      ],[sin(t),0,-s*cos(t)],i*3.14);
    }
  }
  // A few locks spring from the hairline and break up the silhouette.
  for (const s of sides) {
    for(let i=0;i<4;i++) {
      const k=.015*i;
      const p=[
        [s*k,.058+k*.34,-.088+k*.29,.009,.009],
        [s*(.021+k),.096+k*.16,-.089+k*.39,.013,.014],
        [s*(.034+k),.128-k*.1,-.077+k*.57,.011,.012],
        [s*(.056+k),.153-k*.41,-.052+k*.97,.007,.006],
        [s*(.081+k),.15-k*.37,-.02+k*1.27,.0003,.0003]
      ];
      waveLock(r,head,hairSilver[i%2===1?3:1],p,[1,0,0],i*1.63);
    }
  }
  waveLock(r,head,hairSilver[1],[
    [-.033,.116,-.094,.011],[-.015,.082,-.103,.011],[.005,.061,-.104,.007],
    [.011,.045,-.099,.003],[.022,.039,-.09,.0001]
  ],[1,0,0],3);
}

function torso(r,{hips,chest,head}) {
  crestHair(r,head);
  r.loft(hips,dark,[
    [-.109,.079,.076],[-.042,.173,.14,0,.012],[.026,.183,.143,0,.012],
    [.103,.161,.12,0,.011],[.119,.154,.109,0,.011]
  ],'y',.73);
  r.loft(hips,alloy,[
    [.056,.184,.144,0,.009],[.045,.19,.148,0,.009],
    [-.011,.191,.147,0,.01],[-.028,.169,.136,0,.012]
  ],'y',.63);
  r.loft(chest,dark,[
    [-.013,.16,.114,0,.009],[.091,.163,.116,0,.007],
    [.208,.196,.134,0,.004],[.285,.223,.144,0,.003],
    [.364,.207,.133,0,.003],[.401,.15,.114],[.423,.08,.08]
  ],'y',.78);
  r.loft(chest,carbon,[
    [.365,.115,.094],[.426,.099,.079],[.461,.084,.077],
    [.464,.073,.069],[.463,.068,.063]
  ],'y',.72);
  // The abdominal plates overlap when the suit curls into a hard climb.
  for(const s of sides) {
    for(let i=0;i<3;i++) {
      const y=.023+i*.063;
      const z=-.12-.012*i;
      r.panel(chest,alloy,[
        [s*.005,y-.012,z],[s*.054,y-.007,z+.003],[s*.093,y+.056,z+.005],
        [s*.065,y+.068,z],[s*.017,y+.053,z-.004]
      ],[0,.005,-.021],.22);
      r.panel(chest,dark,[
        [s*.07,y,z+.004],[s*.134,y+.024,z+.017],
        [s*.16,y+.067,z+.029],[s*.103,y+.052,z+.016]
      ],[s*.016,0,-.017]);
      r.panel(chest,alloy,[
        [s*.016,y-.016,-z],[s*.139,y+.02,-z-.018],
        [s*.117,y+.057,-z-.017],[s*.012,y+.049,-z+.012]
      ],[0,0,.022]);
    }
    // Armoured clavicle locks surround the neck, continued into the
    // two side rails of the spine around a stack of articulated louvres.
    r.panel(chest,alloy,[
      [s*.039,.351,-.144],[s*.094,.398,-.109],[s*.102,.463,-.057],
      [s*.065,.448,-.069]
    ],[0,0,-.018]);
    r.panel(chest,dark,[
      [s*.062,.427,-.085],[s*.109,.463,-.053],[s*.098,.472,.04],
      [s*.065,.452,.067]
    ],[s*.021,.002,0]);
    r.stroke(chest,alloy,[
      [s*.079,.013,.148,.009,.012],[s*.123,.09,.138,.018,.017],
      [s*.16,.148,.119,.023,.018],[s*.189,.211,.081,.011,.012]
    ],[1,0,0],5);
    r.stroke(chest,seam,[
      [s*.085,.017,.159,.003],[s*.127,.093,.154,.005],
      [s*.165,.147,.139,.005],[s*.189,.206,.098,.002]
    ],[1,0,0],4);
    for(let k=0;k<(r.low?4:7);k++) {
      const y=.105+k*(r.low?.057:.035);
      const z=.185+.026*sin(k*(r.low?.78:.51));
      r.panel(chest,alloy,[
        [0,y-.014,z],[s*.049,y+.008,z-.025],[s*.046,y+.037,z-.034],
        [0,y+.014,z]
      ],[0,0,.019]);
    }
    // The two deep blue pectoral shells meet at a fine light-emitting keel.
    r.panel(chest,alloy,[
      [s*.019,.191,-.157],[s*.121,.176,-.153],[s*.203,.239,-.116],
      [s*.192,.357,-.109],[s*.117,.382,-.127],[s*.021,.323,-.163]
    ],[0,0,-.048]);
    r.panel(chest,cobalt,[
      [s*.023,.219,-.191],[s*.093,.219,-.181],[s*.172,.278,-.158],
      [s*.174,.354,-.146],[s*.125,.363,-.151],[s*.035,.31,-.185]
    ],[0,0,-.017],.18);
    r.panel(chest,titanium,[
      [s*.05,.194,-.182],[s*.121,.18,-.169],[s*.181,.215,-.145],
      [s*.194,.283,-.129],[s*.116,.244,-.171]
    ],[s*.009,-.007,-.027]);
    r.stroke(chest,seam,[
      [s*.066,.009,-.132,.004],[s*.076,.054,-.142,.005],
      [s*.074,.079,-.144,.004],[s*.097,.133,-.144,.006],
      [s*.141,.151,-.144,.004],[s*.176,.173,-.121,.003]
    ],[1,0,0],6);
    r.stroke(chest,silver,[
      [s*.006,.281,-.181,.011,.017],[s*.046,.345,-.159,.014,.017],
      [s*.123,.389,-.125,.015,.018],[s*.161,.396,-.096,.009,.016]
    ],[1,0,0],7,.64);
    r.stroke(chest,seam,[
      [s*.006,.302,-.187,.007],[s*.049,.403,-.121,.006],
      [s*.069,.437,-.093,.004],[s*.094,.461,-.066,.002]
    ],[1,0,0],6);
    r.stroke(chest,seam,[
      [s*.046,.031,.141,.005],[s*.09,.104,.138,.006],
      [s*.161,.161,.1,.004],[s*.186,.196,.081,.003]
    ],[1,0,0],6);
    for(const t of sides) {
      r.panel(hips,titanium,[
        [s*.051,.05,t*.149+.006],[s*.099,-.018,t*.142+.006],
        [s*.18,-.009,t*.089+.008],[s*.164,.048,t*.089+.007]
      ],[s*.007,.016,t*.027]);
      r.stroke(hips,silver,[
        [s*.004,-.038,t*.154+.007,.019],[s*.034,-.007,t*.157+.012,.021],
        [s*.062,.031,t*.155+.01,.017]
      ],[0,1,0],7,.67);
      r.form(hips,seam,0,-.004,t*.159+.012,.009,.021,.007,.64,8);
    }
  }
  // Floating locking tongues between the segmented spine and the belt.
  for(let i=0;i<3;i++) {
    const y=.004+i*.065;
    r.panel(chest,i===1?steel:alloy,[
      [0,y-.031,.159],[-.044,y+.031,.154],[0,y+.049,.163],[.044,y+.031,.154]
    ],[0,0,.026]);
  }
  r.stroke(chest,seam,[
    [0,.173,-.161,.004,.006],[0,.243,-.196,.008,.009],
    [0,.302,-.193,.006,.007],[0,.333,-.178,.017,.009],
    [0,.351,-.164,.004,.008]
  ],[1,0,0],6);
  r.stroke(chest,steel,[
    [0,.098,.145,.026,.02],[0,.248,.174,.044,.029],
    [0,.319,.166,.034,.033],[0,.417,.101,.024,.021]
  ],[1,0,0],7,.74);
  r.stroke(chest,seam,[
    [0,-.005,.145,.004,.006],[0,.126,.176,.006,.007],
    [0,.232,.205,.006,.008],[0,.279,.206,.014,.007],[0,.339,.202,.002,.003]
  ],[1,0,0],6);
}

// Recess the hot core inside a cold ceramic throat. The slotted back
// drives and circular sole drives share the same central thrust axis.
function outlet(r,bone,x,y,z,radius,drive=false) {
  const n=r.low?8:r.high?16:12;
  const w=drive?.95:1, d=drive?1.28:1;
  const rings=(mat,sequence)=>r.loft(bone,mat,sequence.map(([h,q])=>
    [y+h*radius,w*q*radius,d*q*radius,x,z]),'y',drive?.62:1,n);
  rings(ink,[[.55,1],[.19,1.1],[.02,.98],[0,.67],[.39,.65]]);
  rings(alloy,[[.26,1.1],[.084,1.11],[-.052,.964],[-.05,.78]]);
  rings(cobalt,[[-.038,.77],[.12,.69],[.21,.43]]);
  rings(seam,[[-.048,.798],[-.049,.72]]);
  rings(azure,[[.146,.67],[.185,.41]]);
  rings(plasma,[[.193,.466],[.104,.343],[.088,0]]);
  if(!drive)return;
  for(const sign of sides) {
    for(let i=-1;i<=1;i++) {
      const h=z+i*.038;
      r.panel(bone,i===0?titanium:steel,[
        [sign*.047,y,h-.014],[sign*.056,y+.043,h-.016],
        [sign*.056,y+.041,h+.018],[sign*.048,y,h+.015]
      ],[sign*.009,-.008,0],.22);
    }
  }
}

function thrusters(r,{s,id},chest) {
  const pack=r.bone(chest,id+'Vector drive',s*.147,.277,.165);
  r.loft(pack,carbon,[
    [-.141,.059,.061,0,.046],[-.111,.074,.081,0,.043],
    [-.066,.084,.091,0,.038],[.059,.089,.094,0,.017],
    [.113,.079,.076,0,.011],[.205,.009,.01,0,-.013]
  ],'y',.68);
  for(const t of sides) {
    r.panel(pack,steel,[
      [t*.052,-.121,.084],[t*.084,-.066,.083],
      [t*.084,.077,.064],[t*.057,.109,.041],[t*.041,.026,.108]
    ],[t*.019,0,.012]);
    r.panel(pack,cobalt,[
      [t*.068,-.097,.061],[t*.084,-.057,.052],[t*.077,.066,.013],
      [t*.05,.039,-.039],[t*.058,-.059,-.028]
    ],[t*.021,0,.006]);
  }
  r.panel(pack,titanium,[
    [-.052,.083,.084],[-.066,.111,.024],[-.027,.163,.001],
    [0,.255,-.016],[.044,.156,.013],[.049,.096,.092]
  ],[0,.009,.031]);
  r.stroke(pack,azure,[
    [0,-.121,.119,.027,.012],[0,-.087,.138,.042,.018],
    [0,.023,.121,.047,.021],[0,.08,.106,.029,.014],
    [0,.098,.092,.009,.004]
  ],[1,0,0],7,.56);
  r.stroke(pack,seam,[
    [0,-.103,.15,.009,.009],[0,-.069,.16,.035,.009],
    [0,.019,.142,.029,.007],[0,.062,.128,.006,.005]
  ],[1,0,0],6,.51);
  r.stroke(pack,core,[
    [0,-.082,.168,.006],[0,-.049,.164,.008],
    [0,.013,.15,.007],[0,.034,.146,.003]
  ],[1,0,0]);
  // Canted vanes continue the shoulder line out past the drive housings.
  // The long luminous cutout remains visible from above the rider.
  const fan=(mat,points,thickness)=>r.panel(pack,mat,
    points.map(([x,y,z])=>[x*s,y,z]),[s*thickness,0,.006],.13);
  fan(dark,[[.042,-.1,.086],[.107,-.057,.086],[.124,.153,.078],
    [.104,.285,.018],[.048,.172,.009]],.033);
  fan(titanium,[[.082,-.065,.097],[.129,.033,.104],[.132,.142,.082],
    [.106,.29,.023],[.092,.114,.086]],.019);
  fan(cobalt,[[.081,-.052,.107],[.121,.057,.112],[.125,.129,.098],
    [.109,.192,.071],[.081,.084,.116]],.013);
  r.stroke(pack,seam,[
    [s*.055,-.1,.102,.004],[s*.081,-.018,.119,.011],
    [s*.095,.084,.119,.009],[s*.108,.143,.098,.002]
  ],[1,0,0],4);
  for (let i=0;i<(r.low?3:5);i++) {
    const y=-.096+i*(r.low?.052:.031);
    r.panel(pack,alloy,[[s*.084,y,.046],[s*.137,y+.018,.076],
      [s*.138,y+.041,.078],[s*.082,y+.024,.039]],[0,-.004,.012]);
  }
  outlet(r,pack,0,-.146,.045,.053,true);
  r.socket(pack,0,-.15,.045,id+'Back plasma');
  return pack;
}

// Embossed, bevel-edged panels follow the underlying limb taper. Their
// black gaskets keep the overlaps readable under a bright horizon.
function inlay(r,bone,s,rows,colour) {
  const cols = r.low ? 4 : 8;
  function point(t,j,lift) {
    const [y,rx,rz,offset,half]=rows[j];
    const a=t*half;
    return [s*(rx+lift)*sin(a),y-.011*absCurve(t),
      offset+(rz+lift)*cos(a),1-.27*absCurve(t)];
  }
  const absCurve=t=>Math.abs(t);
  r.patch(bone,carbon,cols,rows.length-1,(u,v,i,j)=>point(u*2-1,j,0),s>0);
  r.patch(bone,colour,cols,rows.length-1,(u,v,i,j)=>point(u*1.76-.88,j,.004),s>0);
  for (const q of sides) {
    r.patch(bone,q===1?steel:alloy,1,rows.length-1,
      (u,v,i,j)=>point(q*(.83+u*.1),j,.005),s*q>0);
  }
}

function suitArm(r,{s,id,arm,fore,hand}) {
  r.loft(arm,alloy,[
    [.108,.018,.019],[.081,.082,.089],[.031,.113,.109],[-.033,.112,.101],
    [-.076,.093,.099],[-.091,.076,.086]
  ],'y',.81);
  r.loft(arm,titanium,[
    [.123,.003,.003],[.113,.051,.052],[.098,.078,.089],[.062,.111,.116],
    [.021,.123,.122],[-.024,.12,.114],[-.031,.109,.104]
  ],'y',.83);
  r.loft(arm,silver,[[-.033,.121,.114],[-.041,.12,.113],[-.053,.105,.106]],'y',.8);
  r.stroke(arm,alloy,[
    [s*.07,.04,-.103,.01],[s*.068,.086,-.081,.006],
    [s*.073,.101,.003,.007],[s*.075,.077,.083,.006],
    [s*.081,.022,.111,.013]
  ],[1,0,0]);
  inlay(r,arm,s,[
    [.114,.063,.063,0,.45],[.088,.101,.106,0,.76],
    [.049,.125,.127,0,.97],[.006,.131,.136,0,.877],
    [-.031,.127,.129,0,.56],[-.069,.104,.107,0,.053]
  ],steel);
  // Split shoulder canopy. Dark return, raised bevel, and outside trim
  // bridge the moving deltoid and the independent upper arm actuator.
  for(const t of sides){
    const shell=(mat,points,d)=>r.panel(arm,mat,
      points.map(([x,y,z])=>[s*x,y,t*z]),[.004*s,.006,d*t],.18);
    shell(dark,[[.003,.062,.104],[.028,.097,.072],[.096,.083,.052],
      [.122,.012,.081],[.086,-.053,.103],[.018,-.029,.118]],.021);
    shell(titanium,[[.005,.063,.112],[.036,.097,.085],[.094,.082,.073],
      [.124,.011,.094],[.085,-.032,.122],[.016,-.009,.126]],.017);
    r.stroke(arm,alloy,[
      [s*.029,.003,t*.136,.004],[s*.081,-.018,t*.132,.005],
      [s*.115,.016,t*.109,.003]
    ],[0,1,0],4);
    r.panel(arm,alloy,[
      [s*.016,-.126,t*.082],[s*.072,-.115,t*.061],[s*.077,-.184,t*.048],
      [s*.042,-.262,t*.059],[s*.018,-.242,t*.071]
    ],[s*.007,0,t*.013]);
    r.stroke(arm,steel,[
      [s*.028,-.149,t*.088,.006],[s*.04,-.213,t*.075,.009],
      [s*.035,-.27,t*.055,.005]
    ],[1,0,0],5);
  }
  r.loft(arm,cobalt,[[-.083,.087,.096],[-.101,.086,.091],
    [-.136,.076,.086],[-.161,.061,.077]],'y',.89);
  r.panel(arm,alloy,[
    [s*.062,-.131,-.049],[s*.071,-.151,.022],[s*.051,-.266,.054],
    [s*.043,-.264,-.047]
  ],[s*.018,0,0]);
  r.form(fore,dark,0,0,0,.061,.068,.064,.8,r.low?8:10);
  r.form(fore,alloy,s*.056,.003,0,.016,.034,.034,1,8);
  r.form(fore,titanium,s*.068,.003,0,.01,.025,.025,1,8);
  r.loft(fore,cobalt,[
    [-.036,.073,.077],[-.053,.084,.086],[-.11,.078,.079],
    [-.182,.057,.064],[-.223,.05,.048]
  ],'y',.77);
  inlay(r,fore,s,[
    [-.023,.081,.082,0,.114],[-.057,.092,.096,0,.811],
    [-.108,.083,.089,0,.924],[-.157,.077,.081,0,.821],
    [-.201,.062,.069,0,.18]
  ],azure);
  r.panel(fore,azure,[
    [s*.067,-.059,-.043],[s*.084,-.077,.018],[s*.054,-.194,.023],
    [s*.042,-.219,-.016]
  ],[s*.013,.004,0]);
  r.stroke(fore,seam,[
    [s*.056,-.077,.062,.003],[s*.052,-.13,.056,.005],
    [s*.037,-.204,.039,.003]
  ],[1,0,0],5);
  r.loft(fore,titanium,[[-.199,.058],[-.209,.062],[-.229,.058],[-.242,.046]],'y',.84);
  r.loft(fore,alloy,[[-.234,.051],[-.259,.049],[-.271,.039]],'y',.82);
  r.panel(fore,alloy,[[s*.042,-.054,-.078],[s*.065,-.093,-.063],
    [s*.049,-.186,-.059],[s*.013,-.226,-.063],[s*.004,-.141,-.077]],
    [s*.004,0,-.017]);
  r.stroke(fore,seam,[
    [s*.034,-.094,-.082,.003],[s*.031,-.149,-.078,.004],[s*.02,-.194,-.068,.002]
  ],[1,0,0],4);
  r.form(hand,alloy,s*.013,-.069,0,.034,.051,.051,.64,r.low?8:10);
  r.form(hand,steel,s*.029,-.073,0,.024,.042,.041,.63,r.low?8:10);
  r.form(hand,plasma,s*.052,-.074,0,.007,.024,.024,.82,r.low?8:10);
  r.form(hand,core,s*.056,-.074,0,.007,.018,.018,.88,8);
  for(let i=0;i<4;i++) {
    const z=(i-1.5)*.021;
    r.form(hand,i%2===0?alloy:cobalt,s*.016,-.106,z,.014,.02,.011,.54,r.low?6:7);
  }
  r.socket(hand,s*.063,-.074,0,id+'Palm plasma');
}

function suitLeg(r,{s,id,thigh,shin,foot}) {
  r.loft(thigh,alloy,[
    [-.051,.096,.126,0,.018],[-.107,.103,.124,0,.011],[-.166,.1,.119],
    [-.211,.095,.103],[-.269,.084,.093]
  ],'y',.8);
  r.loft(thigh,cobalt,[
    [-.172,.094,.103],[-.193,.102,.117],[-.257,.097,.113],
    [-.327,.085,.095],[-.411,.065,.071]
  ],'y',.79);
  for (const t of sides) {
    r.panel(thigh,alloy,[
      [s*.078,-.186,t*.086],[s*.113,-.16,t*.018],
      [s*.105,-.279,t*.023],[s*.066,-.376,t*.066],[s*.062,-.296,t*.096]
    ],[s*.009,0,t*.012]);
    r.panel(shin,alloy,[
      [s*.067,-.062,t*.049],[s*.091,-.114,t*.029],[s*.08,-.226,t*.037],
      [s*.045,-.334,t*.063],[s*.054,-.227,t*.079]
    ],[s*.01,0,t*.01]);
    r.stroke(shin,seam,[
      [s*.087,-.133,t*.043,.002],[s*.069,-.224,t*.064,.004],
      [s*.048,-.322,t*.069,.001]
    ],[1,0,0],4);
    r.panel(thigh,titanium,[
      [s*.067,-.056,t*.093],[s*.097,-.084,t*.023],
      [s*.104,-.142,t*.027],[s*.067,-.227,t*.093],[s*.024,-.16,t*.116]
    ],[s*.021,.009,t*.006]);
    r.stroke(thigh,seam,[
      [s*.078,-.227,t*.071,.003],[s*.067,-.283,t*.085,.004],
      [s*.052,-.351,t*.069,.004],[s*.046,-.388,t*.057,.002]
    ],[1,0,0],5);
  }
  inlay(r,thigh,s,[
    [-.074,.111,.131,.015,.111],[-.124,.109,.129,.011,.717],
    [-.184,.11,.124,.009,1.121],[-.268,.106,.12,.005,1.103],
    [-.332,.09,.097,.002,.741],[-.394,.076,.079,0,.132]
  ],cobalt);
  r.stroke(thigh,alloy,[
    [s*.017,-.088,.14,.014,.024],[s*.038,-.131,.139,.013,.024],
    [s*.089,-.171,.087,.012,.021],[s*.101,-.185,.048,.01,.016]
  ],[0,1,0],6,.51);
  r.stroke(thigh,seam,[
    [s*.014,-.204,.139,.002],[s*.013,-.229,.131,.004],
    [s*.021,-.314,.116,.004],[s*.037,-.371,.083,.002]
  ],[1,0,0],5);
  r.form(shin,dark,0,-.003,-.012,.077,.084,.087,.75,r.low?8:10);
  r.panel(shin,titanium,[
    [-.048,.048,-.083],[0,.069,-.08],[.048,.049,-.083],
    [.042,-.038,-.089],[0,-.102,-.081],[-.043,-.038,-.089]
  ],[0,0,-.024]);
  r.form(shin,steel,s*.066,-.009,-.007,.017,.042,.042,.69,r.low?8:10);
  r.loft(shin,cobalt,[
    [-.058,.057,.067],[-.079,.078,.086],[-.164,.084,.094,0,.011],
    [-.223,.079,.081,0,.009],[-.342,.056,.064],[-.392,.051,.057]
  ],'y',.8);
  inlay(r,shin,s,[
    [-.064,.071,.087,0,.73],[-.113,.091,.099,.014,1.01],
    [-.163,.091,.107,.011,1.12],[-.217,.086,.096,.009,.79],
    [-.303,.068,.078,0,.168]
  ],azure);
  r.stroke(shin,alloy,[
    [0,-.073,.076,.041,.017],[0,-.159,.109,.043,.016],
    [0,-.237,.094,.032,.018],[0,-.372,.063,.017,.012]
  ],[1,0,0],6,.51);
  r.stroke(shin,seam,[
    [0,-.104,.106,.004],[0,-.165,.127,.008],
    [0,-.243,.107,.007],[0,-.354,.078,.003]
  ],[1,0,0],5);
  r.loft(shin,titanium,[[-.337,.058,.067],[-.37,.061,.071],[-.398,.054,.064]]);
  r.form(foot,alloy,0,-.023,-.025,.059,.059,.103,.66,r.low?8:10);
  r.form(foot,titanium,0,-.06,-.148,.058,.037,.072,.64,r.low?8:10);
  r.form(foot,cobalt,0,-.049,.044,.059,.048,.041,.72,r.low?8:10);
  r.form(foot,seam,0,-.065,.077,.033,.012,.008,.54,8);
  for (let i=0;i<3;i++) {
    const z=-.119-i*.028;
    r.stroke(foot,alloy,[[-.036,-.099,z,.006],[0,-.101,z-.01,.006],[.036,-.099,z,.006]],
      [0,1,0],5,.42);
  }
  outlet(r,foot,0,-.107,-.037,.049);
  r.socket(foot,0,-.112,-.037,id+'Sole plasma');
}

export function createArmor(r) {
  const h=human(r,r.base,{suit:carbon,boots:dark,gloves:dark,
    eye:0x30728f,hair:ink});
  const {hips,chest,head,limbs}=h;
  torso(r,h);
  const jets=limbs.map(limb=>thrusters(r,limb,chest));
  if(r.fitted)for(const {s,id,hand,foot} of limbs){
    const palm=r.bone(hand,id+'Palm nozzle'),sole=r.bone(foot,id+'Sole nozzle');
    for(const [d,rad,mat] of [[.032,.046,alloy],[.043,.037,cobalt],[.052,.030,plasma],[.059,.019,core]]){
      r.form(palm,mat,s*d,-.074,0,.013,rad,rad,.75,8,6);
    }
    outlet(r,sole,0,-.107,-.037,.049);
  }
  for(const limb of limbs) suitArm(r,limb);
  for(const limb of limbs) suitLeg(r,limb);
  // Orient the gauntlet jets down the slipstream. Projecting the forearm
  // direction into the glove plane avoids a wrist flip during deployment.
  const upstream=new Quaternion(), basis=new Matrix4();
  const x=new Vector3(), y=new Vector3(), z=new Vector3();
  function vectorPalm(s,arm,fore,hand,fly,dash) {
    upstream.copy(hips.quaternion).multiply(chest.quaternion)
      .multiply(arm.quaternion).multiply(fore.quaternion);
    x.set(-.183*fly,0,s).normalize();
    y.set(0,1,0).applyQuaternion(upstream);
    y.x-=s*.183;
    y.y+=.063+.237*dash;
    z.crossVectors(x,y).normalize();
    y.crossVectors(z,x).normalize();
    hand.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
      .premultiply(upstream.invert());
  }
  return r.build(({time,speed,turn,pitch,hit,boost,takeoff,reduced,
    bankLoad=0,liftLoad=0,thrust=0,pulse=0},power)=>{
    const fly=smooth(takeoff);
    const load=clamp(speed/265);
    const tuck=clamp(.66*fly+.24*load+.19*boost);
    const impact=hit*(reduced?.23:1);
    const motion=reduced?.1:1;
    const wake=sin(fly*PI);
    const idle=sin(time*3.47)*motion;
    const dash=sprintAmount(boost);
    const lean=-.029-.76*fly-.29*tuck-.143*boost+.109*pitch+.274*impact-.109*thrust+.127*liftLoad;
    hips.position.set(turn*.071,.039*idle*(1-.83*fly)+.096*wake,.028*impact);
    hips.rotation.set(lean,-turn*.211,-turn*.157+.13*impact,'YXZ');
    chest.rotation.set(.327*fly+.015*boost+.071*impact+.018*idle,
      -turn*.148-.145*power-.176*pulse,-turn*.116-.131*power);
    head.rotation.set(-lean*.679-.043+.127*pitch-.187*impact,
      -turn*.268-.24*bankLoad+.029*idle+.125*power,turn*.147+.077*impact,'YXZ');
    if(dash) {
      blendRotation(hips,dash,-1.426+.079*pitch+.196*impact+.085*liftLoad,-.148*turn,-.108*turn+.086*impact);
      blendRotation(chest,dash,.078+.071*impact,-.087*turn-.112*power,-.072*turn-.096*power);
      blendRotation(head,dash,1.036+.115*pitch-.15*impact,-.183*turn-.152*bankLoad,.098*turn);
    }
    for(let i=0;i<limbs.length;i++) {
      const {s,arm,fore,hand,thigh,shin,foot}=limbs[i];
      jets[i].rotation.set(-.062-.57*fly+.095*boost-.336*impact-.081*pitch*fly-.146*liftLoad,
        s*(.083-.068*power)-.086*turn-.08*bankLoad,
        .271*turn+.178*power-s*(.255+.127*wake+.057*load+.058*boost+.141*power-.142*impact));
      // Lead with a bent gauntlet on ignition, then flare the other arm
      // into the turn. Keep the opposite leg flexed for counterbalance.
      const lead=s<0?power:0;
      arm.rotation.set(-.213-.491*fly-.177*tuck+.13*impact+.097*s*turn+1.27*lead+(s<0?-.32:.16)*pulse,
        -.234*s-turn*.103,s*(.227+.447*fly-.193*boost+.119*wake+.416*power-.349*lead)+turn*.137,'YXZ');
      fore.rotation.set(.61-.109*fly-.241*boost+.113*impact+.237*power+.401*lead+(s<0?.46:0)*pulse,-.123*s,.191*s);
      if(dash) {
        // Flight pack, glove and boot nozzles share one thrust line.
        blendRotation(jets[i],dash,-.205-.069*pitch-.117*liftLoad,
          .039*s-.056*turn,-.171*s+.174*turn+.079*power);
        blendRotation(arm,dash,-.38+.389*lead+.053*turn*s,
          -.117*s-.059*turn,s*(.213+.136*power)+.043*turn);
        blendRotation(fore,dash,.195+.142*lead,-.078*s,.047*s);
      }
      vectorPalm(s,arm,fore,hand,fly,dash);
      thigh.rotation.set(.146+s*(.193+.082*fly-.071*tuck)+.217*wake-.123*boost+.051*idle*s+.31*(power-lead)-.147*liftLoad,
        -.077*s,s*(.084+.084*tuck-.079*boost)+turn*.094);
      shin.rotation.set(-.293-.261*s*(1-tuck)-.073*fly+.234*boost-.24*impact-.344*(power-lead),0,0);
      foot.rotation.set(-.148+.152*tuck+.053*boost-.08*pitch,.042*s,.039*s);
      if(dash) {
        blendRotation(thigh,dash,.012+.052*s+.13*(power-lead)-.095*liftLoad,-.036*s,.052*s+.046*turn);
        blendRotation(shin,dash,-.094-.024*s-.11*(power-lead),0,0);
        blendRotation(foot,dash,-.047-.063*pitch,.023*s,.021*s);
      }
    }
  });
}
