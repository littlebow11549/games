// Garments are articulated in continuous, weighted panels. A short chain
// carries each hem and its trim together, avoiding frame-to-frame lag.
import { paint, sides, TAU } from './rig.js?v=r51';
import { gold } from './anatomy.js?v=r51';
import { flowChain, hairline, hairDark, hairGold, smoothPath } from './hair.js?v=r51';

const { sin,cos,PI } = Math;
export const snow = paint(0xf2f7ff,.6,0,.235);
export const ocean = paint(0x0c2b5a,.48,.13,.115);
export const midnight = paint(0x0f162d,.56,.05);
export const silk = paint(0x276899,.39,.17,.118);
export const jade = paint(0x10dccf,.23,.25,.73);
export const brass = paint(0xc08237,.32,.68);

export function ribbon(r,chain,{material,trim,shape,folds=3,wave=.017,design=true}) {
  const {a,length,control}=chain;
  const cols = r.low ? 6 : r.high ? 14 : 10;
  const rows = r.low ? 8 : r.high ? 18 : 13;
  function panel(u,t,yOffset=0) {
    const q = u*2-1;
    const [x,y,width,drop=0,len=t] = shape(t,q);
    const p = (q*folds+t*.37)*PI;
    const rise = wave*sin(p) * (.45+t*.63);
    const z = len * length;
    const [px,py,pz,,,tone,second,w,first] = control(z,x+q*width,
      y+rise+q*drop+yOffset,0,0,.8+.28*cos(p+.39)+.07*t);
    return [px,py,pz,tone,second,w,first];
  }
  r.patch(a,material,cols,rows,panelPoint,true);
  function panelPoint(u,t) { return panel(u,t); }
  if (!trim) return panel;
  for (const s of sides) {
    r.patch(a,trim,1,rows,(u,t)=>panel(.5+s*(.46+u*.04),t,.0017),true);
    if (!r.low) {
      r.patch(a,trim,1,rows,(u,t)=>panel(.5+s*(.417+u*.011),t,.0021),true);
    }
    if (design) {
      // Matching arrowheads embroidered onto the two halves of each pleat.
      const top = s>0;
      r.patch(a,trim,1,6,(u,t)=>panel(.5+s*t*.39,
        .934-.137*t+u*.034*(1-t*.79),.0028),top);
      if (!r.low) {
        r.patch(a,trim,1,6,(u,t)=>panel(.5+s*t*.224,
          .878-.111*t+u*.017,.003),top);
      }
    }
  }
  return panel;
}

export function swirl(r,bone,panel,side,offset=.67) {
  if (r.low) return;
  const n = r.high ? 24 : 14;
  r.patch(bone,gold,1,n,(u,t)=>{
    const a = t*TAU*1.4-1.36;
    const rad = (.205+.031*u)*(1-.826*t);
    return panel(.5+side*(.131+rad*cos(a)),offset+rad*.44*sin(a),.0041);
  },side<0);
  r.patch(bone,gold,1,7,(u,t)=>panel(.5+side*(.179-t*.315),
    offset-.091+.017*u-.119*t+.021*sin(TAU*t),.0043),side<0);
}

// Radial starburst or faceted jewel on a front / back mount.
export function crest(r,bone,mat,x,y,z,size,back=true) {
  const s=back?1:-1;
  const edges = [[0,1],[.49,.174],[.395,-.262],[0,-1],[-.395,-.262],[-.49,.174]];
  for (const [m,h,scale] of [[brass,0,1],[gold,.094,.894],[mat,.171,.63]]) {
    r.panel(bone,m,edges.map(([u,v])=>[x+u*size*scale,y+v*size*scale,z+h*size*s]),
      [0,0,.15*size*s],.33);
  }
}

export function longHair(r,head,angel) {
  const palette=angel?hairGold:hairDark;
  hairline(r,head,palette);
  for (const s of sides) {
    const n=r.low?5:8;
    for (let i=0;i<n;i++) {
      const p=i/(n-1),z=-.071+p*.122;
      const path=[
        [0,.104+.056*p,z-.009,.016,.012,.78],
        [s*.025,.124+.039*p,z-.024,.022,.017,.95],
        [s*.062,.103+.041*p,z-.024,.027,.018,1.22],
        [s*.084,.089+.037*p,z-.012,.021,.013],
        [s*.094,.053+.071*p,z+.006,.022,.013],
        [s*.088,.021+.096*p,z+.037,.018,.011],
        [s*.074,.015+.106*p,z+.075,.017,.009],
        [s*.046,.022+.091*p,z+.121,.007,.003]
      ];
      r.stroke(head,palette[i%3===1?3:1],r.high?smoothPath(path):path,[0,0,1],r.low?5:7);
      if (!r.low) {
        const stripe=path.map(([x,y,z,w],j)=>[x+s*.014*sin(j*.39),y+.016*cos(j*.39),z-w*.21,.0017,.0013]);
        r.stroke(head,palette[i%2===0?2:4],stripe,[0,0,1],4);
      }
    }
    for (let i=0;i<(r.low?1:3);i++) {
      const shift=i*.009;
      const sweep=s*(.092+shift);
      r.stroke(head,palette[i===1?3:1],[
        [s*.04,.097,-.087,.009,.01],
        [s*.07,.047,-.076,.013,.014],
        [s*.085,.009,-.046,.009,.012],
        [sweep,-.044,-.029,.011,.01],
        [sweep,-.081,-.021+shift,.008,.007],
        [sweep*1.14,-.104,.018+shift,.005,.005],
        [sweep*1.36,-.13-shift,.064+shift,.0004,.001]
      ],[1,0,0],6);
    }
  }
  for (const s of sides) {
    for(let i=0;i<3;i++) {
      const a=.014*i;
      const contour=[
        [s*.018,.128,-.074,.006,.007],
        [s*(.044+a),.107,-.086+.48*a,.012,.011],
        [s*(.064+a),.073,-.084+.6*a,.013,.009],
        [s*(.071+a),.038,-.069+.61*a,.009,.006],
        [s*(.079+a),-.006,-.052+.67*a,.006,.005],
        [s*(.069+a),-.033,-.043+.53*a,.0005,.0003]
      ];
      r.stroke(head,palette[i===0?3:1],contour,[1,0,0],5);
    }
  }
  // Fine locks soften the hairline at the part and meet over the nape.
  for (const s of sides) {
    for (let i=0;i<(r.low?2:5);i++) {
      const p=i*.009;
      const fringe=[
        [0,.093+p,-.095+p*.39,.004,.006],
        [s*.022,.098+p,-.099+p*.42,.012,.01],
        [s*.049,.086+p,-.09+p*.44,.014,.014],
        [s*.069,.059+p,-.077+p*.56,.011,.009],
        [s*.087,.025+p,-.049+p*.33,.008,.007],
        [s*.093,-.017+p,-.025+p*.65,.001,.001]
      ];
      r.stroke(head,palette[i%2===1?3:1],r.high?smoothPath(fringe):fringe,[0,1,0],5);
      r.stroke(head,palette[i%2===1?3:1],[
        [s*.02,.153-p*.28,.034,.012,.014],
        [s*(.014+p),.131-p*.28,.076,.021,.014],
        [s*(.007+p),.089,.121,.021,.016],
        [s*(.012+p),.034,.139,.019,.013],
        [s*(.009+p),-.014,.147,.01,.009]
      ],[1,0,0],6);
    }
  }
  const chain = flowChain(r,head,angel?'Golden hair':'Ponytail',0,
    angel?.003:.087,angel?.06:.094,angel?.889:1.035);
  const n=r.low?9:r.high?23:15;
  const rows = r.low?8:r.high?16:11;
  for (let i=0;i<n;i++) {
    const p=i/(n-1)*2-1, phase=i*2.39;
    const width=angel?.1:.088;
    const length=chain.length*(.82+.125*sin(phase*1.973)+.066*(1-p*p));
    const lock=[], highlight=[];
    for(let j=0;j<=rows;j++) {
      const t=j/rows;
      const wave=t*TAU*(angel?2.11:1.24) + (angel?.26:.54)*phase;
      const x=p*width*(1+.38*t)+(.47+.53*t)*(.037*sin(wave)+p*.018);
      const y=.016*sin(phase)+.039*(1-p*p) + t*.036*cos(wave) + (angel?-.01:.032)*sin(t*PI);
      const w=((angel?.019:.012)+.006*(1+sin(phase)))*(1.07-.99*t**2);
      lock.push(chain.control(t*length,x,y,w,w*.76,.73+.318*sin(t*3.4+phase)));
      if(!r.low) highlight.push(chain.control(t*length,x-w*.17,y+w*.758,w*.101,w*.073));
    }
    r.stroke(chain.a,palette[i%3===1?3:1],lock,[1,0,0],r.low?4:6);
    if(!r.low) r.stroke(chain.a,palette[i%2===0?2:4],highlight,[1,0,0],4);
  }
  {
    // Dark, broader underlayer below the strands for a solid silhouette.
    ribbon(r,chain,{material:palette[angel?1:0],wave:.006,shape:(t,q)=>[
      .012*sin(7*t),.021-.023*t,.059+.026*sin(t*3.1),.001,t*(.879-.17*Math.abs(q))
    ]});
  }
  return chain;
}

// Pleated wing-shaped shoulder caps over the upper arms.
export function mantle(r,arm,s,primary,edge,light) {
  r.loft(arm,primary,[
    [.088,.001,.001],[.079,.046,.064],[.047,.086,.096],
    [-.029,.094,.103],[-.057,.081,.092]
  ],'y',.84);
  r.loft(arm,edge,[
    [-.034,.096,.105],[-.047,.094,.104],[-.059,.083,.094]
  ],'y',.83);
  for(let i=0;i<3;i++) {
    const k=i*.034;
    const shape=[
      [s*.013,.064-k,-.076],[s*.067,.068-k,-.081],
      [s*.146,.12-k*1.47,.013],[s*(.178-i*.024),.146-k*1.8,.172-i*.016],
      [s*.104,.016-k,.131],[s*.057,.019-k,.043]
    ];
    r.panel(arm,i===0?edge:primary,shape,[s*.017,.016,-.002],.18);
    r.stroke(arm,i===0?light:edge,[
      [s*.057,.018-k,.047,.002],
      [s*.106,.02-k,.133,.006],[s*(.178-i*.024),.148-k*1.8,.173-i*.016,.002]
    ],[1,0,0],5);
  }
}

// Isolated three-bone motion for loose hair and garments. The bend is
// evaluated from simulation time so pausing and deterministic replays agree.
export function waveChain(chain,time,angle,side,turn,speed,reduced,phase=0) {
  const wave = reduced ? .12 : 1;
  const t = time*5.2+phase;
  chain.a.rotation.set(angle+.051*sin(t)*wave,side-turn*.26,
    .091*turn+.064*cos(t*.63)*wave,'YXZ');
  chain.b.rotation.set(.13*wave*sin(t-1.17)-.073*speed,
    .089*wave*sin(t*.65-1.4)-turn*.164,.09*wave*cos(t*.71));
  chain.c.rotation.set(.21*wave*sin(t-2.27)-.048*speed,
    .12*wave*sin(t*.65-2.3)-turn*.107,.13*wave*cos(t*.71-1));
}
