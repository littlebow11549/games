// Garments are articulated in continuous, weighted panels. A short chain
// carries each hem and its trim together, avoiding frame-to-frame lag.
import { paint, sides, TAU } from './rig.js?v=r54-infinity';
import { gold } from './anatomy.js?v=r54-infinity';
import { flowChain, hairline, hairDark, hairGold, waveLock } from './hair.js?v=r54-infinity';

const { sin,cos,PI } = Math;
export const snow = paint(0xf2f7ff,.6,0,.235);
export const ocean = paint(0x0c2b5a,.48,.13,.115);
export const midnight = paint(0x0f162d,.56,.05);
export const silk = paint(0x276899,.39,.17,.118);
export const jade = paint(0x10dccf,.23,.25,.73);
export const brass = paint(0xc08237,.32,.68);

snow.weave=4;
ocean.weave=5;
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
  r.patch(a,material,cols,rows,panelPoint,true,material.weave||3);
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
  // Sweep two overlapping fans back from the centre part. The seam is
  // buried in the scalp and the outer flyaways are independent fine strands.
  for(const s of sides){
    const n=r.low?8:r.high?16:12;
    for(let i=0;i<n;i++){
      const p=i/(n-1),phase=i*4.16+s*1.24, lift=.008*sin(phase);
      const z=p*.125-.081;
      const w=r.low?.013:.011;
      const curve=[
        [-s*.003,.068+.073*p,z+.009,.0003],[s*.026,.091+.061*p+lift,z-.008,w*.74],
        [s*.056,.087+.059*p+lift,z-.016,w*1.07],[s*.08,.055+.071*p+lift,z+.001,w*1.12],
        [s*(.089+lift*.57),.034+.074*p,z+.033,w],
        [s*.086,.032+.08*p,z+.084,w*.9],
        [s*(.066+lift),.029+.054*p,z+.129,w*.61],
        [s*(.042+lift),.09*p,z+.156,w*.02]
      ];
      waveLock(r,head,palette[(i%3===1)?3:1],curve,[0,.5,1],phase);
      if((i%2===1||!r.low)){
        const silk=curve.map(([x,y,z,d],j)=>[x+.004*s,y+.005*cos(j*.43),z-d*.36,.00012+.072*d,.00012+.03*d]);
        r.stroke(head,palette[i%2===0?3:2],silk,[0,0,1],4);
      }
    }
    for(let j=0;j<(r.low?5:9);j++){
      const k=j*.0033,n=j*1.77+s*.38;
      const l=angel?.104:.161;
      const x=(d,q)=>s*(d+k+.006*sin(n+q));
      const curve=[
        [s*(.007+k),.1+.008*sin(n),-.067+k,.0001],
        [x(.04,0),.096,-.103+k,.012],[x(.056,.5),.065,-.09+k,.013],
        [x(.063,1),.021,-.078+k,.011],[x(.072,2),-.026,-.049+k,.009],
        [x(.078,3),-.067,-.022+k,.008],[x(.082,5),-l*.7,.032+k,.005],
        [x(.1,6),-l+.036*sin(n),.091+k+cos(n)*.021,.00012]
      ];
      waveLock(r,head,palette[j%3===0?3:1],curve,[1,0,0],n);
      if(j%2===0)r.stroke(head,palette[j%3===0?2:3],curve.map(([x,y,z,d])=>[x+s*.004,y,z-.004,d*.082,d*.052]),[1,0,0],4);
    }
    for(let i=0;i<5;i++){
      const x=s*(.015+i*.014);
      r.stroke(head,palette[1],[
        [x*.69,.136,.034,.009,.011],[x,.097,.084-i*.003,.026,.02],
        [x,.034,.12-i*.004,.024,.022],[x,.011,.152-i*.001,.001,.001]
      ],[1,0,0],6);
    }
  }
  const chain = flowChain(r,head,angel?'Golden hair':'Ponytail',0,
    angel?.025:.093,angel?.059:.071,angel?.926:1.073);
  const n=r.low?12:r.high?24:18;
  const rows = r.low?14:r.high?28:19;
  for (let i=0;i<n;i++) {
    const p=i/(n-1)*2-1, phase=i*2.39;
    const width=angel?.123:.096;
    const length=chain.length*(.90+.114*sin(phase*1.973)+.053*(1-p*p));
    const lock=[], highlight=[];
    for(let j=0;j<=rows;j++) {
      const t=j/rows;
      const wave=t*TAU*(angel?2.11:1.24) + (angel?.26:.54)*phase;
      const widen=1-Math.exp(-8.5*t);
      const x=p*width*((angel?.38:.16)+widen*(angel?.53:.71)+.22*t)
        +widen*(.64+.36*t)*((angel?.037:.044)*sin(wave)+p*.025);
      const y=.012*sin(phase)+.035*(1-p*p)+.044*cos(wave)*widen+(angel?.013:.032)*sin(t*PI);
      const w=((angel?.023:.016)+.006*(1+sin(phase)))*(.54+.61*widen)*(1-.999*t**2.4);
      lock.push(chain.control(t*length,x,y,w,w*.55,.81+.218*sin(t*3.4+phase)));
      if(!r.low) highlight.push(chain.control(t*length,x-w*.17,y+w*.533,w*.06,w*.052));
    }
    r.stroke(chain.a,palette[i%3===1?3:1],lock,[1,0,0],r.low?4:6);
    if(!r.low) r.stroke(chain.a,palette[i%2===0?2:4],highlight,[1,0,0],4);
  }
  {
    // Dark, broader underlayer below the strands for a solid silhouette.
    ribbon(r,chain,{material:palette[angel?1:0],wave:.006,shape:(t,q)=>[
      .019*sin(7*t),.018-.033*t,(.022+.077*sin(t*2.9))*(1-.71*t**3),.001,t*(.879-.17*Math.abs(q))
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
