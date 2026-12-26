// District-specific details use independent seeds. Painted below the interaction marks.
const TAU=Math.PI*2;
function dice(start) {
  let seed=start;
  return ()=>(seed=seed*16807%2147483647)/2147483647;
}
function fillet(c,x,y,r,w,color,start=0,end=TAU) {
  c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
export function turbine(c,x,y) {
  c.save();c.translate(x,y);
  const g=c.createRadialGradient(-1.3,-1.6,.1,0,0,3.5);
  g.addColorStop(0,'#49547b');g.addColorStop(.58,'#222c52');g.addColorStop(.88,'#111932');g.addColorStop(1,'#556492');
  c.fillStyle=g;c.beginPath();c.arc(0,0,3.5,0,TAU);c.fill();
  for(let i=0;i<24;i++) {
    c.rotate(TAU/24);
    c.fillStyle='#0d122fa6';c.fillRect(1.25,0,2.22,.035);
    c.fillStyle='#abbfff53';c.fillRect(1.25,.035,2.22,.021);
    for (let k=0;k<3;k++) {
      c.fillStyle=k?'#80c5dfaa':'#fff0c2';
      c.fillRect(k?2.48:2.42,0,k?.13:.19,.028);c.rotate(TAU/72);
    }
    c.rotate(-TAU/24);
    if(i%2===0) {
      for(const [radius,color] of [[.103,'#090e21'],[.071,'#856041'],[.04,'#ffe6a4']]){
        c.fillStyle=color;c.beginPath();c.arc(3.2,.37,radius,0,TAU);c.fill();
      }
    }
  }
  for(const d of [1.23,1.34,2.17,2.96,3.43])fillet(c,0,0,d,.028,'#8bb8da70');
  c.restore();
}
export function beatenBronze(c,x,z,rad) {
  const r=dice(131+Math.floor(rad*10));
  c.save(); c.translate(x,z); c.scale(rad,rad);
  for(let i=0;i<780;i++) {
    const a=TAU*r(),d=.96*Math.sqrt(r());
    c.fillStyle=i%2?'#562f2260':'#ffefab4d';c.beginPath();
    c.ellipse(d*Math.cos(a),d*Math.sin(a),.01+.025*r(),.009,a,0,TAU);c.fill();
  }
  for(const radius of [.62,.68,.79,.96]) {
    fillet(c,0,0,radius,.021,'#381f1bc9');
    fillet(c,0,0,radius-.008,.009,'#ffffcea1');
  }
  for(let j=0;j<36;j++) {
    c.rotate(TAU/36);
    c.strokeStyle='#5d391f';c.lineWidth=.015;
    c.beginPath();c.moveTo(.70,-.044);c.lineTo(.768,.0);c.lineTo(.70,.044);c.stroke();
  }
  c.restore();
}
export function schist(c,w,h) {
  const r=dice(3047+w*19+h);
  c.save();
  for(let i=0;i<Math.floor(w*h*.28);i++){
    const x=r()*w,y=r()*h, dist=Math.abs(x-w/2)/(w/2);
    const s=.28+r()**2*1.8, a=-.45+.35*r();
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    c.globalAlpha=.43+dist*.47;
    const p=new Path2D();
    p.moveTo(-1,.1);p.lineTo(-.42,-.17);p.lineTo(.29,-.25);p.lineTo(1,-.13);
    p.lineTo(.27,.12);p.lineTo(-.29,.21);p.closePath();
    const g=c.createLinearGradient(0,-.2,0,.2);
    g.addColorStop(0,'#e8b379aa');g.addColorStop(.15,'#8e644d88');g.addColorStop(1,'#573d3999');
    c.translate(.05,.063);c.fillStyle='#2b17166e';c.fill(p);c.translate(-.05,-.063);
    c.fillStyle=g;c.fill(p);
    c.strokeStyle='#e1a565aa';c.lineWidth=.019;c.beginPath();c.moveTo(-1,.1);c.lineTo(-.42,-.17);c.lineTo(.29,-.25);c.stroke();
    if(i%9===0){
      c.strokeStyle='#ffc55cba';c.lineWidth=.035;
      c.beginPath();c.moveTo(-.69,.05);c.lineTo(-.24,-.058);c.lineTo(-.1,-.02);c.lineTo(.77,-.11);c.stroke();
    }
    c.restore();
  }
  c.restore();
}
export function scoring(c,w,h) {
  const r=dice(7091+w*11+h);
  c.save();
  const g=c.createLinearGradient(0,0,w,h*.65);
  ['#1b182f55','#e88f4312','#1c152050','#fdaf6740','#2e283488'].forEach((v,i)=>g.addColorStop(i*.25,v));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h*.75;i++){
    const x=r()*w,y=r()*h;
    c.save();c.translate(x,y);c.rotate(-.15+r()*.3);
    c.fillStyle='#170e175b';c.fillRect(0,0,r()*1.35,.032);
    c.fillStyle='#fbc59260';c.fillRect(0,.032,r()*.5,.016);
    c.restore();
  }
  c.restore();
}
export function silverDial(c) {
  c.save();
  for(const [d,t,col] of [[148,4,'#e5faff'],[178,3,'#7fbbd7'],[270,3,'#85b7c9'],[292,5,'#ffcf7f'],[391,2,'#ace6ef']]) fillet(c,0,0,d,t,col);
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    c.beginPath();c.moveTo(0,-145);c.quadraticCurveTo(44,-238,0,-297);c.quadraticCurveTo(-39,-222,0,-145);
    c.fillStyle=i%2?'#75e3ff33':'#18446e88';c.fill();c.strokeStyle='#c2fbff9e';c.lineWidth=3;c.stroke();
    c.fillStyle='#8be8f3';c.beginPath();c.arc(0,-169,5,0,TAU);c.fill();
  }
  const g=c.createLinearGradient(-490,-320,490,320);
  ['#2844b410','#89cde530','#c8edff05','#a8ebff65','#a8eef831','#14257f06'].forEach((v,i)=>g.addColorStop(i/5,v));
  c.fillStyle=g;c.fillRect(-512,-512,1024,1024);c.restore();
}
