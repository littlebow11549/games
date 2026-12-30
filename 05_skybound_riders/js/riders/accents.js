import {paint} from './rig.js?v=r54-infinity';
const pearl=paint(0xf2f6ed,.49,.12,.07),navy=paint(0x17324b,.47,.24,.02);
const gold=paint(0xeaa342,.28,.76,.13),light=paint(0xffebae,.32,.4,1.54);
const jade=paint(0x50eedf,.24,.22,.76);

// One continuous jewel-thread ring. Low-detail decimation can otherwise
// leave thin broken arcs floating just above the original curls.
export function nimbus(r,head){
  const b=r.bone(head,'Halo'),n=r.low?42:72,loop=[];
  for(let j=0;j<=n;j++){
    const t=j/n*Math.PI*2;
    loop.push([.113*Math.cos(t),.294-.012*Math.sin(t),.017+.101*Math.sin(t),.0035]);
  }
  r.stroke(b,light,loop,[0,1,0],6);
  for(let j=0;j<8;j++){
    const t=j*Math.PI/4;
    r.form(b,gold,.113*Math.cos(t),.294-.012*Math.sin(t),.017+.101*Math.sin(t),.004,.006,.004,1,6,4);
  }
}

// A short under-collar covers the back seam when the independent
// ponytail swings out. Draw it in the same call as the jade sword.
export function yoke(r,chest){
  const b=r.bone(chest,'Court collar');
  const panel=(u,t,offset=0)=>{
    const x=u*2-1,ax=Math.abs(x);
    const width=.09+.143*Math.sin(Math.pow(t,.674)*2.83)-.044*t;
    const y=.488-.561*t+.021*ax+.144*t*t*ax;
    const z=.098+.051*Math.sin(t*2.53)+.043*Math.exp(-(((t-.18)*6.5)**2))
      +.012*Math.cos(x*10)*t-.048*x*x+.014*t+offset;
    return [x*width,y,z,.93-.14*ax];
  };
  r.patch(b,pearl,20,16,(u,t)=>panel(u,t),true,5);
  for(const s of [-1,1]){
    for(const [lo,hi,color,offset] of [[.29,.484,navy,.003],[.46,.481,gold,.006],[.288,.307,gold,.006]]){
      r.patch(b,color,6,14,(u,t)=>panel(.5+s*(lo+(hi-lo)*u),t,offset),s>0);
    }
    for(let k=0;k<2;k++){
      const curve=[];
      for(let j=0;j<=18;j++){
        const t=j/18*.73+.18;
        const u=.5+s*(.27-.229*(t-.18)/.73+.029*k+.043*Math.sin(10*t+k*.8));
        const [x,y,z]=panel(u,t,.011);
        curve.push([x,y,z,.001+.003*Math.sin(j*Math.PI/18)]);
      }
      r.stroke(b,gold,curve,[0,0,1],5);
    }
  }
  for(const [w,h,z,c] of [[.039,.068,.177,navy],[.031,.056,.186,gold],[.020,.036,.195,jade]]){
    r.form(b,c,0,.317,z,w,h,.011,.56,8,6);
  }
}
