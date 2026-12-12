// Run in a normal checkout with Node.js, sharp and @napi-rs/canvas.
// node assets/records/ar041_spirits/build.cjs [optional folder of exported spirit sheets]
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
const {createCanvas, ImageData} = require('@napi-rs/canvas');
const species = require('./motion.cjs');
const root = path.resolve(__dirname, '../../..');
const source = path.join(root, 'assets/source/pic/sheet');
const output = path.join(root, 'assets/source/pic/fx/ar041_spirits');
const input = process.argv[2] || source;
const unit = 512, center=unit/2, size=344, tau=2*Math.PI;
const limit=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const hex2=n=>String(n).padStart(2,'0');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const rel=f=>path.relative(root,f).split(path.sep).join('/');
const alphaBox=(data,w,h,threshold)=>{
  let l=w,t=h,r=-1,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>threshold){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
  if(r<l)throw Error('Empty sprite');
  return {left:l,top:t,width:r-l+1,height:b-t+1};
};
async function material(sp) {
  let file,sourceCrop;
  if(sp.id===12||sp.id===17) {
    file=path.join(output,'endless_war_spirit12_17_contour-study_v1.png');
    const left=sp.id===12?0:756;
    sourceCrop={left,top:0,width:sp.id===12?756:1536-left,height:1024};
  } else {
    const prefix='endless_war_spirit'+hex2(sp.id)+'_'+sp.slug;
    const filename=fs.existsSync(path.join(input,prefix+'_v2.png'))?prefix+'_v2.png':prefix+'.png';
    file=path.join(input,filename);
  }
  const original=fs.readFileSync(file);
  let image=sharp(original);
  if(sourceCrop)image=image.extract(sourceCrop);
  const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const box=alphaBox(data,info.width,info.height,10);
  const body=await sharp(data,{raw:info}).extract(box).resize({width:size,height:size,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=body.info,ox=Math.floor((unit-w)/2),oy=Math.floor((unit-h)/2);
  const color=Buffer.alloc(unit*unit*4),weights=new Float32Array(unit*unit*3);
  const [shadow,emission,highlight]=[sp.shadow,sp.emission,sp.highlight].map(rgb);
  const px=body.data;
  const intensity=i=>(.24*px[i]+.55*px[i+1]+.21*px[i+2])/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,p=((oy+y)*unit+x+ox)*4, a=px[i+3]/255;
    if(a<.005)continue;
    const v=intensity(i), left=(y*w+Math.max(0,x-2))*4, up=(Math.max(0,y-2)*w+x)*4;
    const edge=Math.min(1,Math.abs(v-intensity(left))*2.5+Math.abs(v-intensity(up))*2);
    const structural=limit(.92*v+.45*edge);
    const m=structural<.56?structural/.56:(structural-.56)/.44;
    const low=structural<.56?shadow:emission, high=structural<.56?emission:highlight;
    // A band of original hue preserves e.g. Luan's multicolour feathers. The
    // reserved lightning and jade-snake palettes use only their material colours.
    const originalHue=[2,17].includes(sp.id)?0:sp.id===26?.53:sp.id===4?.47:.30;
    for(let c=0;c<3;c++)color[p+c]=mix(mix(low[c],high[c],limit(m)),px[i+c],originalHue);
    color[p+3]=Math.round(255*a*limit(.19+1.15*Math.sqrt(v)+.28*edge,.18,1));
  }
  // Wider than the visible sprite so the inverse deformation also samples outside its rest bounds.
  for(let y=Math.max(0,oy-60);y<Math.min(unit,oy+h+60);y++)for(let x=Math.max(0,ox-60);x<Math.min(unit,ox+w+60);x++){
    const u=(x-ox)/w,v=(y-oy)/h,j=(y*unit+x)*3;
    for(let k=0;k<3;k++){const [cx,cy,r]=sp.controls[k];weights[j+k]=Math.exp(-((u-cx)**2+(v-cy)**2)/(r*r));}
  }
  const canonical=sourceCrop?rel(file):rel(path.join(source,path.basename(file)));
  return {color,weights,w,h,canonical,sourceCrop:sourceCrop||null,sourceSha256:hash(original)};
}
function pose(sp,mat,state,k,n) {
  const phase=k/n, turn=tau*phase, t=k/(n-1);
  // Anticipation, contact, extension and return. Trails lag one exposure.
  const curve=[0,-.26,-.42,.32,1,.83,.31,.05];
  const gain=(offset)=>curve[Math.max(0,k-offset)]||0;
  const summ=state==='appear',idle=state==='idle',rage=state==='overdrive';
  let extent=summ?.60:idle?.18:rage?.84:1;
  const displacements=sp.controls.map(([u,v,r,dx,dy],i)=>{
    let beat;
    if(idle)beat=Math.sin(turn-.6*i);
    else if(rage)beat=.67+.38*Math.sin(turn-.72*i);
    else if(summ)beat=.25+.78*Math.sin(Math.PI*t-.3*i);
    else beat=gain(i===2?1:0);
    return [dx*mat.w*extent*beat,dy*mat.h*extent*beat];
  });
  let lean=idle?.016*Math.sin(turn):rage?.045*Math.sin(turn):summ?-.07*(1-t):-.085*gain(0);
  let scale=idle?1+.012*Math.sin(turn-.5):rage?1.115+.035*Math.cos(turn):summ?.76+.23*Math.sin(t*Math.PI*.55):1+.04*gain(0);
  let dy=idle?-4.7*Math.sin(turn):summ?38*(1-t)**2-4:rage?-5*Math.sin(turn+.4):-6*gain(0);
  let dx=0;
  if(['charge','fire','lightning','echo','tracks'].includes(sp.effect)&&state==='cast')dx=-22*gain(0);
  const opacity=summ?(.10+.90*Math.sin(t*Math.PI*.50)):1;
  return {displacements,lean,scale,dx,dy,opacity,phase,t,turn,strength:gain(0)};
}
function deform(mat,pose) {
  const out=new Uint8ClampedArray(unit*unit*4),src=mat.color,weights=mat.weights;
  const [a,b,c]=pose.displacements;
  for(let y=35;y<unit-35;y++)for(let x=35;x<unit-35;x++){
    const p=y*unit+x,j=p*3;
    const sx=x-weights[j]*a[0]-weights[j+1]*b[0]-weights[j+2]*c[0];
    const sy=y-weights[j]*a[1]-weights[j+1]*b[1]-weights[j+2]*c[1];
    const xx=Math.floor(sx),yy=Math.floor(sy);
    if(xx<0||xx>=unit-1||yy<0||yy>=unit-1)continue;
    const q=(yy*unit+xx)*4, q2=q+unit*4;
    if(!(src[q+3]|src[q+7]|src[q2+3]|src[q2+7]))continue;
    const tx=sx-xx,ty=sy-yy;
    // Premultiplied interpolation keeps the swept, narrow feather tips free of black fringes.
    const w0=(1-tx)*(1-ty)*src[q+3],w1=tx*(1-ty)*src[q+7],w2=(1-tx)*ty*src[q2+3],w3=tx*ty*src[q2+7];
    const alpha=w0+w1+w2+w3;if(alpha<1)continue;
    for(let ch=0;ch<3;ch++)out[p*4+ch]=(src[q+ch]*w0+src[q+4+ch]*w1+src[q2+ch]*w2+src[q2+4+ch]*w3)/alpha;
    out[p*4+3]=alpha;
  }
  const canvas=createCanvas(unit,unit);canvas.getContext('2d').putImageData(new ImageData(out,unit,unit),0,0);
  return canvas;
}
function ribbon(ctx,a,m,b,width,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*width,ny=dx/l*width;
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(m[0]+nx,m[1]+ny,...b);ctx.quadraticCurveTo(m[0]-nx,m[1]-ny,...a);ctx.fill();
}
function arc(ctx,cx,cy,rx,ry,a,b,width,color){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,-.11,a,b);ctx.stroke();
}
function spark(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.12,y-r*.12,x+r*.53,y);
  ctx.quadraticCurveTo(x+r*.1,y+r*.07,x,y+r);ctx.quadraticCurveTo(x-r*.13,y+r*.06,x-r*.53,y);ctx.quadraticCurveTo(x-r*.12,y-r*.1,x,y-r);ctx.fill();
}
function blessingPillar(ctx,sp,P){
  const t=P.t,s=.29+.68*Math.sin(t*Math.PI*.87);
  ctx.save();ctx.globalAlpha=s;
  const gloss=ctx.createLinearGradient(0,72,0,428);gloss.addColorStop(0,sp.emission+'00');gloss.addColorStop(.6,sp.emission+'10');gloss.addColorStop(.96,sp.emission+'40');gloss.addColorStop(1,sp.emission+'07');
  ctx.fillStyle=gloss;ctx.beginPath();ctx.moveTo(167-12*t,59);ctx.lineTo(345+16*t,59);ctx.lineTo(313,424);ctx.quadraticCurveTo(254,440,203,424);ctx.closePath();ctx.fill();
  for(let i=0;i<7;i++){
    const h=(t*.7+i/7)%1,x=188+i*22+5*Math.sin(i);
    ribbon(ctx,[x,421-42*h],[x+4,372-135*h],[x+8,323-238*h],1.1+1.4*(1-h),sp.emission+'a0');
  }
  for(let i=0;i<2;i++)arc(ctx,256,420,40+56*t+i*13,7+7*t+i*2,.15,6,2.5-i,sp.highlight+(i?'77':'c8'));
  ctx.restore();
}
function signature(ctx,sp,P,state){
  const rage=state==='overdrive',k=rage?.54+.08*Math.sin(P.turn):Math.max(0,Math.sin(Math.PI*P.t));
  if(k<=0)return;
  const stretch=rage?.70:P.t;
  ctx.save();ctx.globalAlpha=k*.88;
  const e=sp.emission,h=sp.highlight;
  switch(sp.effect){
    case 'fire':case 'solar':case 'foxfire':
      for(let i=0;i<5;i++){
        const a=.48+i*.78+.21*stretch, r=141+32*stretch;
        const x=256+r*Math.cos(a),y=255+.78*r*Math.sin(a);
        ribbon(ctx,[x,y],[x-12,y-29],[x+8+i*2,y-47-i*2],5+i%3,e+'bd');
        ribbon(ctx,[x,y-7],[x-5,y-20],[x+4,y-34],2,h+'df');
      }break;
    case 'lightning':
      for(let i=0;i<3;i++){const x=343+i*16,y=166+i*51,b=28*stretch;
        ctx.strokeStyle=e;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+19+b,y-21);ctx.lineTo(x+7+b,y-18);ctx.lineTo(x+31+b,y-45);ctx.stroke();
        ribbon(ctx,[x,y],[x+8,y-12],[x+18+b,y-21],1.7,h);}
      break;
    case 'water':case 'coil':case 'eclipse':case 'voices':case 'echo':case 'sonar':case 'chime':
      for(let i=0;i<3;i++){
        const rr=97+i*25+21*stretch;
        const cx=sp.effect==='echo'?200:252,cy=sp.effect==='chime'?270:303;
        const flat=['water','coil','chime'].includes(sp.effect)?.35:.67;
        arc(ctx,cx,cy,rr,rr*flat,1.05+i*.31+stretch*.25,2.88+i*.36+stretch*.2,4.5-i,e);
        arc(ctx,cx,cy,rr,rr*flat,4.3+i*.35,5+i*.42,2,h);
      }break;
    case 'stone':case 'spines':
      for(let i=0;i<6;i++){
        const x=126+i*50,y=352-27*Math.sin(i),l=(18+17*(i%3))*(.65+.43*stretch);
        ctx.fillStyle=e+'d8';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+6,y-l);ctx.lineTo(x+14,y-5);ctx.lineTo(x+6,y+2);ctx.closePath();ctx.fill();
        ribbon(ctx,[x+6,y-l],[x+7,y-15],[x+8,y],2,h);
      }break;
    default:
      for(let i=0;i<5;i++){const x=108+i*44,y=358-i*26+(i%2)*9;
        ribbon(ctx,[x,y],[x+25,y-12],[x+57+30*stretch,y-29],3+(i%2)*2,e);
      }
  }ctx.restore();
}
function render(sp,mat,state,k,n){
  const P=pose(sp,mat,state,k,n),sprite=deform(mat,P);
  const out=createCanvas(unit,unit),ctx=out.getContext('2d');
  if(state==='appear')blessingPillar(ctx,sp,P);
  if(state==='cast'||state==='overdrive')signature(ctx,sp,P,state);
  ctx.save();ctx.translate(center+P.dx,center+P.dy);ctx.rotate(P.lean);ctx.scale(P.scale,P.scale);
  ctx.globalAlpha=P.opacity;
  ctx.drawImage(sprite,-center,-center);ctx.restore();
  // Stable orbital motes, with subpixel trails. Never alternate full-screen exposures.
  const count=state==='overdrive'?7:state==='appear'?6:4;
  for(let j=0;j<count;j++){
    const drift=state==='idle'||state==='overdrive'?.05*Math.sin(P.turn):.19*P.phase;
    const a=tau*(j/count+drift)+sp.id*.18, r=148+11*Math.sin(2*a+sp.id);
    const x=center+r*Math.cos(a),y=center+5*Math.sin(P.turn-j)+.75*r*Math.sin(a);
    ctx.globalAlpha=(.37+.21*Math.sin(a+P.turn))*(state==='appear'?P.opacity:1);
    spark(ctx,x,y,3.3+2*(j%2),sp.highlight);
  }
  ctx.globalAlpha=1;
  return out;
}
const stateDef={idle:[8,8,true],cast:[8,12,false],overdrive:[4,6,true],appear:[8,10,false]};
async function build(){
  fs.mkdirSync(output,{recursive:true});
  const manifest={request:'AR-041',format:'RGBA PNG',frameSize:[512,512],pageSize:[1024,1024],grid:[2,2],anchor:[.5,.5],
    frameOrder:'row-major; upper-left origin',blend:'normal alpha on dark scene; additive is optional for emission passes',status:'art-review',spirits:[]};
  for(const sp of species){
    const mat=await material(sp), states=sp.id<10?['idle','cast','overdrive']:sp.id<=18?['idle','cast']:['appear'];
    const item={id:sp.id,slug:sp.slug,name:sp.name,source:mat.canonical,sourceCrop:mat.sourceCrop,sourceSha256:mat.sourceSha256,states:{}};
    for(const state of states){
      const [frames,fps,loop]=stateDef[state];
      const record={frames,fps,loop,pages:[]};item.states[state]=record;
      const name='endless_war_fx_spirit'+hex2(sp.id)+'_'+sp.slug+'_'+state;
      for(let start=0;start<frames;start+=4){
        const page=createCanvas(unit*2,unit*2),ctx=page.getContext('2d');
        for(let i=0;i<4;i++){
          const frame=render(sp,mat,state,start+i,frames);
          ctx.drawImage(frame,(i%2)*unit,Math.floor(i/2)*unit);
        }
        const filename=name+'_p'+hex2(start/4+1)+'.png',p=path.join(output,filename);
        const rgba=ctx.getImageData(0,0,1024,1024);
        const png=await sharp(Buffer.from(rgba.data.buffer),{raw:{width:1024,height:1024,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
        fs.writeFileSync(p,png);record.pages.push({file:rel(p),start,sha256:hash(png)});
      }
    }
    manifest.spirits.push(item);
    console.log(sp.id,sp.name,Object.keys(item.states).join('/'));
  }
  fs.writeFileSync(path.join(__dirname,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
}
build().catch(e=>{console.error(e);process.exitCode=1;});
