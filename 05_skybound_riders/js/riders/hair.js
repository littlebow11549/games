import { paint, TAU, sides, clamp } from './rig.js?v=r54-infinity';

export const hairDark = [
  paint(0x0b0a11,.43), paint(0x1d1c27,.36), paint(0x493c3e,.32),
  paint(0x282735,.38), paint(0x73564b,.39)
];
export const hairSilver = [
  paint(0x68758a,.51,0,.19), paint(0xb6bdd5,.34,0,.27), paint(0xf5fafb,.35,0,.35),
  paint(0xc9d9e8,.36,0,.29), paint(0xe0f6ff,.33,0,.32)
];
export const hairGold = [
  paint(0xb88152,.57,0,.23), paint(0xd99c64,.5,0,.17), paint(0xffe8bf,.44,0,.5),
  paint(0xf3c588,.45,0,.21), paint(0xfff4db,.44,0,.5)
];

for(const pigment of [...hairDark,...hairGold,...hairSilver])pigment.weave=1;

// An underlying hairline fills the spaces between tapered, curving locks.
export function hairline(r,head,palette,volume=1) {
  const id=r.root.name;
  const cols=r.low?32:r.high?58:44;
  const atlas={blade:[234,369,1755],angel:[666,367,1740],pilot:[1090,363,1675],armor:[1966,364,1720]}[id];
  // Grow the cap out of the actual forehead instead of laying a hard band
  // across it. Project the painted roots over the curved upper skull.
  r.patch(head,palette[1],cols,r.high?17:13,(u,v)=>{
    const a=TAU*u,front=Math.cos(a),scallop=Math.sin(8*a+.83);
    const base=-.45+front*.63+.043*scallop;
    const b=base+v*(Math.PI/2-base);
    const volumeAt=volume*(1+.025*Math.sin(15*a+v*3)*Math.sin(Math.PI*v));
    const radius=Math.cos(b)*volumeAt;
    const x=.093*radius*Math.sin(a);
    const y=.037+.133*Math.sin(b);
    const z=.01-(.089+.031*clamp(v*3.6))*radius*front;
    const m=clamp((front-.04)*2)*clamp((.992-v)*3.4);
    const shade=.75+.19*v+.15*Math.sin(a*13.-3*v);
    return [x,y,z,shade,null,0,head,(atlas[0]-x*atlas[2])/2172,1-Math.max(70,atlas[1]-1980*y)/724,-m];
  },true,-1);
}

// A curved lock uses a thin convex ribbon rather than a cylindrical cable.
// Width is measured in the local comb direction, with a tapered tip + edge.
export function waveLock(r,bone,mat,knots,guide,seed=0){
  const path=smoothPath(knots);
  let side=guide.slice();
  const frames=[];
  for(let i=0;i<path.length;i++){
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],s=side;
    let nx=y*s[2]-z*s[1],ny=z*s[0]-x*s[2],nz=x*s[1]-y*s[0];
    const length=Math.hypot(nx,ny,nz)||1;
    nx/=length;ny/=length;nz/=length;
    const inv=1/(Math.hypot(x,y,z)||1);
    side=[(ny*z-nz*y)*inv,(nz*x-nx*z)*inv,(nx*y-ny*x)*inv];
    frames.push([...side,nx,ny,nz]);
  }
  r.patch(bone,mat,r.low?3:5,path.length-1,(u,v,i,j)=>{
    const [x,y,z,w]=path[j];
    const [tx,ty,tz,nx,ny,nz]=frames[j];
    const q=2*u-1,taper=w*(1-.7*v**6);
    const ridge=(.42*(1-q*q)+q*.27*Math.sin(seed+5*v))*taper;
    return [x+q*tx*taper+nx*ridge,y+q*ty*taper+ny*ridge,z+q*tz*taper+nz*ridge,
      (.64+.37*Math.sin(v*2.7)+.12*Math.cos(seed))*(1.07-.25*q*q),null,0,bone,u+seed*.13,v];
  },false,1);
}

export function sweptHair(r,head,palette,{lift=1}={}){
  hairline(r,head,palette);
  const n=r.low?11:r.high?23:17;
  for(let j=0;j<n;j++){
    const q=2*j/(n-1)-1, seed=j*2.39996, a=Math.abs(q), wave=Math.sin(seed);
    const x=.083*q,offset=.038*a*a;
    const rise=(.182-.056*a+.013*wave)*lift;
    const w=.004+(1.27/n)*.091;
    const path=[
      [x,.066-.019*a,-.057+offset,.0001],
      [x+.012,.087-.026*a,-.089+offset,w*.81],
      [x-.004,.141-.045*a,-.092+offset+.013*wave,w*.971],
      [x-.003+.023*wave,rise-.012,-.064+offset,w*.89],
      [x-.027,rise,-.004+offset,w*.84],
      [x-.034,rise-.022,.059+offset+.018*wave,w*.65],
      [x-.062-.019*wave,rise-.032,.117+offset+.026*wave,.0001]
    ];
    waveLock(r,head,palette[j%3===0?3:1],path,[1,0,0],seed);
    if(j%2)r.stroke(head,palette[3],path.map(([x,y,z,b])=>[x+b*.68,y+.009,z-.005,b*.084,b*.039]),[1,0,0],3);
  }
  for(const s of sides){
    for(let i=0;i<(r.low?6:10);i++){
      const q=i/(r.low?6:10),d=.067*q,seed=i*4.2;
      waveLock(r,head,palette[i%2===1?0:1],[
        [s*.062,.09-d,-.03,.0004],[s*.092,.111-d*1.4,-.026,.019],
        [s*.11,.093-d*1.31,.023,.011],[s*.097,.127-d*2.3,.091,.016],
        [s*(.09+.027*Math.sin(seed)),.122-d*1.96,.137+.037*Math.sin(seed*3),.0003]
      ],[0,1,0],seed);
    }
    for(let j=0;j<(r.low?3:5);j++){
      const k=j*.019,slope=s>0?.016:.047;
      waveLock(r,head,palette[j%2===0?3:1],[
        [-.012+s*k*.66,.144,-.066+k*.46,.009],[-.03+s*k*.84,.128,-.108+k*.49,.013],
        [-.021+s*k,.088,-.115+k*.47,.01],[-.007+s*k,.075-slope,-.108+k*.48,.004],
        [.006+s*k,.053-slope,-.104+k*.46,.0001]
      ],[1,0,0],s*j*.13);
    }
  }
  // Stagger the curls over the occiput. These follow the volume of the
  // underlying skull even when the camera looks down on the cockpit.
  const locks=r.low?13:r.high?23:17;
  for(let i=0;i<locks;i++){
    const u=i/(locks-1)*2-1,seed=2.4*i;
    const dx=.089*u,rad=Math.sqrt(1-.82*u*u);
    const wave=Math.sin(seed),tip=.031*wave;
    const width=.004+.151/locks;
    const path=[
      [dx*.61-.013,.119,-.038,.0008,.001,.56],
      [dx*.82-.023,.129+.047*rad+.01*wave,.028,width,.014,.79],
      [dx*.88-.018,.104+.029*rad+.012*wave,.048+.057*rad,width*1.17,.019,.93],
      [dx-.016,.081+.01*wave,.032+.103*rad,width*1.04,.016,.83],
      [dx-.012,.041+.014*wave,.026+.112*rad,width*.88,.014,.76],
      [dx+.003,.014+.004*wave,.023+.111*rad,width*.7,.013,.67],
      [dx+.004,-.021+.009*wave,.019+.099*rad,width*.45,.011,.54],
      [dx+.011+tip*.52,-.057+.009*wave+.027*Math.abs(u),.026+.087*rad+tip*.45,.0002,.0002,.5]
    ];
    r.stroke(head,palette[i%3===1?3:1],path,[1,0,0],r.low?4:6);
  }
}

// Centred tangents for smoothly curved locks, preserving the designed taper.
export function smoothPath(path) {
  const contour = [];
  for (let i=0;i<path.length-1;i++) {
    const prev = path[Math.max(0,i-1)], a = path[i], b = path[i+1];
    const next = path[Math.min(path.length-1,i+2)];
    contour.push(a,a.map((x,k) => (9*(x+(b[k]??1))-(prev[k]??1)-(next[k]??1))/16));
  }
  contour.push(path.at(-1));
  return contour;
}

// A three-joint chain for loose ribbons and long hair. The root bends with
// the head or belt and the two outer segments follow with a phase delay.
export function flowChain(r,parent,name,x,y,z,length) {
  const a = r.bone(parent,name+'.A',x,y,z);
  const b = r.bone(a,name+'.B',0,0,length*.36);
  const c = r.bone(b,name+'.C',0,0,length*.34);
  function control(distance,x,y,width,thickness,shade=1) {
    const t = distance/length;
    return t < .5
      ? [x,y,distance,width,thickness,shade,b,clamp((t-.23)*3.71)]
      : [x,y,distance,width,thickness,shade,c,clamp((t-.52)*3.58),b];
  }
  return {a,b,c,length,control};
}
