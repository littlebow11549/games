// Original tile masters. Run from 03_endless_war with @napi-rs/canvas and sharp.
// Noise is periodic in both axes. Paint directly at native size, never resample.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const sharp=require('sharp'),fs=require('node:fs'),assert=require('node:assert/strict');
const N=2048,T=2*Math.PI;
let seed, c, canvas;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const mix=(a,b,f)=>a+(b-a)*f, smooth=x=>x*x*(3-2*x);
function field(n) {
  const v=Float32Array.from({length:n*n},()=>2*rand()-1),m=n-1;
  return (u,t)=>{
    const x=u*n,y=t*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
    const p=(j&m)*n,q=((j+1)&m)*n,l=i&m,r=(i+1)&m;
    return mix(mix(v[p+l],v[p+r],a),mix(v[q+l],v[q+r],a),b);
  };
}
function stone(base,kind,h=N) {
  const [cloud,layer,grit,chip,detail,micro]=[4,16,32,64,128,256].map(field);
  const image=c.createImageData(N,h), d=image.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/h,a=cloud(u,v),b=layer(u,v),g=grit(u,v),k=chip(u,v),f=detail(u,v),m=micro(u,v);
    const vein=layer(u+a*.09+b*.012+g*.004+k*.002+f*.0008,v+a*.055+g*.007+k*.002);
    const band=Math.abs(vein+.38*a+.17*g+.08*k+.035*f);
    const minerals=Math.max(0,1-band*16)+Math.max(0,.6-band*2.5);
    let tone=12*a+7*b+6*g+4*k+2*f+m, patina=0;
    if(kind==='cedar') {
      const flow=v+.022*cloud(u,v*3)+.003*b+.0008*k;
      const wood=Math.sin(T*(flow*51+.85*layer(u,flow*5)));
      tone+=15*layer(u,flow*8)+10*grit(u,flow*6)-30*Math.max(0,wood-.48)+10*wood;
    }
    if(kind==='steel') tone+=5*layer(u,v*9)+4*detail(u,v*5)-5*minerals;
    if(kind==='jade'||kind==='night') tone+=4*vein-19*minerals+9*Math.max(0,1-Math.abs(band-.09)*17);
    if(kind==='basalt'||kind==='sand') tone+=10*vein-20*minerals+6*k+3*m;
    if(kind==='sand') tone+=13*grit(u+a*.13,v*3+.1*b);
    if(kind==='gold') {tone+=17*cloud(u,v*7)+m*4;patina=Math.max(0,-a-.24-b*.25-g*.2-m*.06)*120;}
    if(kind==='sea') tone+=10*vein+18*minerals+6*grit(u+a*.12,v+a*.07);
    const step=kind==='sand'||kind==='cedar'?4:2; tone=Math.round(tone/step)*step;
    d[i++]=base[0]+tone-patina;d[i++]=base[1]+tone*.93-patina*.24;d[i++]=base[2]+tone*.84+patina*.18;d[i++]=255;
  }
  c.putImageData(image,0,0);
}
function grad(x,y,X,Y,cols){
  const a=c.createLinearGradient(x,y,X,Y);
  cols.forEach((v,i)=>a.addColorStop(i/(cols.length-1),v));return a;
}
const gold=()=>grad(0,0,512,512,['#915425','#ffdf86','#ad6928','#ffeab3','#c68132','#ffe197']);
function path(s,fill,stroke,w=1){
  const p=new Path2D(s);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function ring(x,y,r,w,col){c.beginPath();c.arc(x,y,r,0,T);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()}
function trim(s,w=9){
  path(s,null,'#231d27',w+5);path(s,null,'#8f582c',w+2);path(s,null,gold(),w);
  c.save();c.translate(-1,-1);path(s,null,'#ffefba',w*.18);c.restore();
}
function cloud(x,y,s=1) {
  c.save();c.translate(x,y);c.scale(s,s);
  trim('M-103 26 Q-78 25 -70 7 C-55 -30 -19 -23 -20 0 C-21 18 -47 12 -39 1 M-66 24 Q-17 29 -6 -5 C10 -60 76 -48 66 -8 C59 17 21 10 29 -9 Q35 -19 42 -9 M5 22 Q21 0 45 19 C79 40 97 14 101 4',6);
  c.restore();
}
function key(x,y,s,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  trim('M0 0 H96 V80 H20 V22 H71 V57 H43 V42',10);c.restore();
}
function gem(x,y,n){
  c.save();c.translate(x,y);c.scale(n,n);
  path('M0 -1.4L1 0 0 1.4 -1 0Z','#082939','#ecca83',.16);
  path('M0 -1.18L.8 0 0 .9 -.78 0Z','#23abab');path('M0 -1.15L0 0 -.75 0Z','#acfbed');c.restore();
}
function split(x,y,len,depth,dir=0) {
  let s='M'+x+' '+y;
  for(let i=0;i<9;i++){
    const a=dir+rand()*1.6-.8, step=len*(.05+rand()*.14);
    x+=Math.cos(a)*step;y+=Math.sin(a)*step;
    s+=' L'+x+' '+y;
    if(depth&&i===4)split(x,y,len*.4,depth-1,dir+1.2);
  }
  c.save();c.translate(1,2);path(s,null,'#fff5c681',depth+1);c.restore();
  path(s,null,'#17141bbe',depth*1.4+1);
}
function streaks(total,steel=false){
  for(let i=0;i<total;i++){
    const x=rand()*N,y=rand()*N,len=rand()**5*92+1;
    c.save();c.translate(x,y);c.rotate(steel?rand()*.07:rand()*T);
    path('M0 0L'+len+' 0L2 '+(1+rand()*3)+'Z',i%3?'#19152030':'#fff2bc5a');c.restore();
  }
}
function plate(type) {
  const steel=type==='storm'||type==='forge',night=type==='night',jade=type==='jade',worn=type==='worn';
  const size=512;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    c.save();c.translate(i*size,j*size);
    c.beginPath();c.rect(0,0,512,512);c.clip();
    rect(0,0,512,512,rand()>.5?'#f7edcc0c':'#07102a0c');
    const edge=steel?24:8;
    for(let n=0;n<4;n++){
      const col=grad(0,0,0,55,['#0a0a1540','#130f1f00']);rect(0,0,512,55,col);
      rect(0,0,512,edge/2,'#191526');
      rect(2,edge/2,510,4,n<2?'#fff7db9c':'#110e22af');
      if(jade||night)rect(0,0,512,2,jade?'#bd8843':'#8f7854');
      if(steel){
        path('M0 0L57 0 0 57Z','#121425');
        path('M6 36L36 6H476L505 36',null,'#c6dcef6e',4);
        dot(50,50,15,'#111a26');dot(50,50,10,type==='storm'?'#758194':'#ab734f');
        path('M43 49 L54 45',null,'#ffe4ab',3);
        path('M42 75V108L24 126V351L43 370V414',null,'#161626b8',5);
        path('M46 75V109L28 127V350L47 369V414',null,'#f4d7be60',2.4);
        if(n%2===0 && (j+i)%3===1){
          for(let k=0;k<6;k++){
            const u=162+k*31;
            path('M'+u+' 34l17 0 -12 29h-17Z',type==='storm'?'#82cada':'#bc8750');
          }
        }
      }
      if((jade||night)&&(i+j)%3===1&&n%2===0)key(18,18,.58);
      if(worn || type==='forge'){
        for(let k=0;k<40;k++){
          const x=rand()*512;
          path('M'+x+' 0l'+rand()*20+' '+(rand()**3*24)+' 18 -3 8 -24Z','#18172192');
          if(worn)dot(x,rand()**4*26,rand()*6,'#6578436a');
        }
      }
      c.translate(size,0);c.rotate(Math.PI/2);
    }
    if(jade||night){
      if(i===1&&j===2)cloud(366,433,.94);
      if(night)for(let n=0;n<36;n++){
        const x=32+rand()*448,y=32+rand()*448;
        dot(x,y,1+rand()*2,'#e0e9ffad');
        if(n===0){path('M'+x+' '+y+'m0 -18l3 14 12 4 -12 3 -3 15 -3 -15 -12 -3 12 -4Z','#ddb879');}
      }
    }
    if(steel && (i*3+j)%5===0){
      for(let v=0;v<6;v++){
        rect(115,125+v*42,282,23,'#151926');
        rect(115,146+v*42,282,3,'#f9e2ba69');
        for(let k=1;k<8;k++)rect(112+k*36,125+v*42,4,22,'#44414b');
      }
    }
    if(worn||(!steel&&rand()<.25))split(rand()*512,0,100+rand()*300,worn?2:1,1.7);
    c.restore();
  }
  streaks(steel?10500:3400,steel);
}
function medallion() {
  c.save();c.translate(1024,1024);
  const line=(r,w,color)=>ring(0,0,r,w,color);
  const g=grad(-930,120,930,-80,['#875330','#ffd785','#d28d3e','#fff2aa','#b46f34','#f4bf67']);
  dot(0,0,997,'#09203993');
  for(const r of [974,905,768,600,372,251,145]){
    line(r,30,'#17132a');line(r,23,g);line(r+5,4,'#ffedbc');line(r-3,3,'#823d19');line(r-24,3,'#b28649');
  }
  for(let i=0;i<240;i++){
    c.rotate(T/240);rect(-2,918,4,i%5?16:36,g);
    if(i%10===0){gem(0,842,22);key(-43,735,.84,Math.PI);}
    if(i%20===0){
      cloud(0,485,1.25);
      path('M0 552Q19 540 100 511L0 584 -100 511Q-19 540 0 552Z',g);
    }
    if(i%30===0){
      path('M0 -385L55 -119 0 -66 -55 -119Z','#19485a','#f7ce76',8);
      path('M0 -380L0 -130 -36 -130Z',g);gem(0,-183,15);
    }
  }
  for(let j=0;j<12;j++){
    c.rotate(T/12);
    const pts=Array.from({length:6},(_,i)=>[-116+i*45,638+rand()*79]);
    path('M'+pts.join('L'),null,'#ffd577aa',3);
    for(const [x,y] of pts)dot(x,y,4+rand()*6,'#fff0bc');
  }
  gem(0,0,62);c.restore();
}
function fret(type) {
  const column=type==='column', strip=type==='frieze';
  const H=strip?512:N;
  for(let row=0;row<H;row+=512){
    c.save();c.translate(0,row);
    if(column){
      for(let x=0;x<N;x+=256){
        rect(x,0,256,512,grad(x,0,x+256,0,['#21142e99','#fff4ca44','#00000000','#21142e44']));
        rect(x,0,8,512,'#835023');rect(x+8,0,4,512,'#ffe3a8');
        cloud(x+128,250,.84);gem(x+128,74,22);gem(x+128,439,22);
      }
    } else {
      rect(0,65,N,382,strip?'#092e42de':'#5c351c98');
      // Close the highlight at the same gold on both ends of the wrap.
      const border=grad(0,0,N,0,['#d79a45','#ffe497','#a56a2f','#ffe6af','#d79a45']);
      for(const y of [12,55,444,488])rect(0,y,N,14,border);
      for(let x=0;x<N;x+=512){
        c.save();c.translate(x,0);
        key(23,100,1.9);key(489,414,1.9,Math.PI);
        trim('M0 300H213L257 255V95H512 M512 212H299L255 257V417H0',16);
        for (const y of [150,365]){const X=y===150?382:127;cloud(X,y,.85);}
        gem(256,256,40);c.restore();
      }
    }
    c.restore();
  }
  streaks(strip?1300:5200);
}
function scales() {
  // The last row contributes the upper half of its outline across the seam.
  for(let j=-2;j<=16;j++)for(let i=-1;i<=8;i++){
    c.save();c.translate(i*256+(j%2?128:0),j*128);
    const p='M-128 0L128 0Q128 144 0 199Q-128 144 -128 0Z';
    path(p,grad(0,0,0,196,['#360c1b','#8d1826','#c93824','#fa7841']),'#3a101b',9);
    path('M-119 60 Q-98 156 0 190 Q69 159 80 132 Q42 162 0 168 Q-68 151 -119 60Z','#ffbf6b');
    path('M0 0L26 111 0 158 -26 111Z','#760c2077');path('M0 0L0 158 -26 111Z','#ff796038');c.restore();
  }
}
function quarry(){
  for(let j=0;j<50;j++) {
    const x=rand()*2048,y=rand()*2048;
    for(const X of [x-2048,x,x+2048]) for(const Y of [y-2048,y,y+2048]){
      const reset=seed;
      split(X,Y,100+rand()*320,2,rand()*T);seed=reset;
    }
    for(let k=0;k<80;k++){
      const a=rand()*T,d=rand()*124,b=(x+d*Math.cos(a)+N)%N,e=(y+d*Math.sin(a)+N)%N;
      const w=2+rand()**3*24;path('M'+b+' '+e+'l'+w+' -4 4 6 -6 4Z',k%3?'#331a1aaa':'#ffca7a87');
    }
  }
  streaks(13000);
}
const plans={
  'ew5_tex_jade-floor':[[191,199,197],'jade',()=>plate('jade')],
  'ew5_tex_worn-floor':[[154,151,143],'basalt',()=>plate('worn')],
  'ew5_tex_night-floor':[[62,74,109],'night',()=>plate('night')],
  'ew5_tex_starchart':[[74,103,125],'sea',medallion],
  'ew5_tex_gilt-bronze':[[204,149,81],'gold',()=>fret('bronze')],
  'ew5_tex_column':[[208,210,200],'jade',()=>fret('column')],
  'ew5_tex_wall-frieze':[[191,133,64],'gold',()=>fret('frieze'),512],
  'ew5_tex_scale-red':[[148,28,26],'steel',scales],
  'ew3_tex_cedar':[[153,120,102],'cedar',()=>streaks(2400)],
  'ew3_tex_sky-steel':[[99,118,150],'steel',()=>plate('storm')],
  'ew3_tex_thunder-jade':[[87,148,151],'sea',()=>streaks(4800)],
  'ew4_tex_mine-schist':[[158,112,81],'sand',quarry],
  'ew4_tex_forge-plate':[[96,86,87],'basalt',()=>plate('forge')],
  'ew6_tex_lake-enamel':[[34,85,105],'sea',()=>streaks(3200)],
};
(async()=>{
  for(const [id,[base,kind,paint,h=N]] of Object.entries(plans)){
    if(process.argv[2]&&!id.includes(process.argv[2]))continue;
    seed=[...id].reduce((s,x)=>s*31%2147483647+x.charCodeAt(0),13);
    canvas=createCanvas(N,h);c=canvas.getContext('2d');
    stone(base,kind,h);paint();
    const png=await canvas.encode('png'), master='assets/source/pic/'+(id.startsWith('ew5')?'level5':'terrain-v1')+'/'+id+'.png';
    fs.writeFileSync(master,png);
    const file='assets/runtime/pic/terrain-v1/'+id+'.webp';
    const runtime=await sharp(png).webp({lossless:true,effort:5}).toBuffer();
    assert.ok((await sharp(png).ensureAlpha().raw().toBuffer()).equals(await sharp(runtime).ensureAlpha().raw().toBuffer()));
    fs.writeFileSync(file,runtime);console.log(id,png.length,runtime.length);
  }
})().catch(e=>{console.error(e);process.exitCode=1});
