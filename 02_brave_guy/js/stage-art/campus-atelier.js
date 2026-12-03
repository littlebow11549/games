// Art-direction variant only. No maze, collision, spawn or combat data lives here.
export const CAMPUS_ATELIER = Object.freeze({
  '1-1': {type:'corridor', floor1:0xe2bd99,floor2:0xc29878, wall:0xe6ccb2, rail:0xb27162,post:0xdfb889,accent:0x839c7c,sky:0xc79883,fill:0xffe1c8,key:0xffd4a8,ground:0x9d7c72,glow:0xffce8f,omit:['pond','clock','locker']},
  '1-2': {type:'court', floor1:0x55867d,floor2:0x47736c, wall:0x93969b, rail:0xb49274,post:0xbba18b,accent:0xe6a167,sky:0x303955,fill:0xcac9eb,key:0xc4c8e5,ground:0x7f728c,glow:0xffca86,omit:['hoop','scoreboard','lamp','fence']},
  '1-3': {type:'discipline', floor1:0x9d9ca4,floor2:0x7c7786, wall:0xaaa0a1, rail:0x876759,post:0xb9afb1,accent:0xae434c,sky:0x676b84,fill:0xddd8eb,key:0xf4dfcc,ground:0x8b7789,glow:0xffd6aa,omit:['podium','flagpole','desk','banner']},
  '1-4': {type:'gate', floor1:0xad959d,floor2:0x8b7485, wall:0xcba9a2, rail:0x9d6861,post:0xc49b98,accent:0xb9564d,sky:0x7f536e,fill:0xe5b6bd,key:0xffc88b,ground:0x8c627b,glow:0xffb46f,omit:['booth','globe','lamp'],},
});
function meshLine(k,a,b,r,c,parent){
  const T=k.T, start=new T.Vector3(...a), end=new T.Vector3(...b), delta=end.clone().sub(start), p=start.clone().lerp(end,.5);
  const g=k.cyl(r,r,delta.length(),c,p.x,p.y,p.z,{parent,seg:8,line:0});
  g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return g;
}
function archBlock(k,width,h,depth,color,x,y,z,parent){
  const T=k.T,s=new T.Shape();
  s.moveTo(-width/2,0);s.lineTo(width/2,0);s.lineTo(width/2,h-width*.33);
  s.quadraticCurveTo(width*.45,h,0,h);s.quadraticCurveTo(-width*.45,h,-width/2,h-width*.33);s.closePath();
  return k.put(new T.ExtrudeGeometry(s,{depth,bevelThickness:.08,bevelSize:.08,bevelSegments:2,curveSegments:11}),color,x,y,z,{parent,line:0});
}
function sash(k,g,x,y,z,w,h,c){
  k.box(w,h,.09,c,x,y,z,{parent:g,r:.035,emissive:c,ei:.42,line:0});
  for(const side of [-1,1]){
    k.box(.13,h+.25,.16,0xf4d9af,x+side*(w+.1)/2,y,z+.11,{parent:g,r:.035,line:0});
    k.box(w+.3,.14,.16,0xf4d9af,x,y+side*(h+.11)/2,z+.11,{parent:g,r:.04,line:0});
  }
  k.box(.08,h,.15,0xf4d9af,x,y,z+.12,{parent:g,line:0,r:.022});
  k.box(w,.08,.15,0xf4d9af,x,y,z+.12,{parent:g,line:0,r:.022});
}
function planter(k,g,width=2.7){
  k.box(width,.28,1.1,0xd8b69a,0,.22,0,{parent:g,r:.16,line:0});
  k.box(width+.1,.13,1.17,0xf0d4b3,0,.39,0,{parent:g,r:.05,line:0});
  for(let j=0;j<5;j++){
    const x=(j-2)*width/5;
    k.ball(.36,j%2?0x7f9c6a:0x6a865c,x,.62+(j%2)*.07,0,{parent:g,sx:1.12,sy:.8,line:0});
    if(j%2===0)k.ball(.11,j%4?0xeab28e:0xfce5be,x,.91,.16,{parent:g,sy:.68,line:0});
  }
}
function pulseFloor(k,root,x,z,color,w,d,dir=0,alpha=.5){
  const T=k.T,c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d'),q=ctx.createRadialGradient(48,48,0,48,48,48);
  q.addColorStop(0,`rgba(${(color>>16)&255},${(color>>8)&255},${color&255},${alpha})`);q.addColorStop(1,'#0000');
  ctx.fillStyle=q;ctx.fillRect(0,0,96,96);
  const map=k.keep(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;
  const m=k.keep(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  const mesh=k.flat(new T.PlaneGeometry(w,d),m,x,.053,z,dir,root);mesh.renderOrder=2;
}
function pillar(k,g,x,h,c,cap){
  k.box(.92,h,.89,c,x,h/2,.04,{parent:g,r:.18,line:0});
  k.box(1.24,.30,1.12,cap,x,.2,.07,{parent:g,r:.09,line:0});
  k.box(1.10,.22,1.02,cap,x,h-.13,.07,{parent:g,r:.09,line:0});
}
function meshGate(k,g,w,h,dark=0x47394d){
  const T=k.T;
  for(let i=-7;i<=7;i++){
    const x=i*w/15, hh=h-.98*Math.pow(Math.abs(i/7),1.15);
    k.box(.11,hh,.11,dark,x,hh/2,.66,{parent:g,r:.04,line:0});
    k.cone(.095,.32,0xd9a36f,x,hh+.09,.66,{parent:g,seg:5,line:0});
  }
  for(const y of [.42,1.85,3.18])k.box(w,.13,.17,dark,0,y,.68,{parent:g,line:0});
  for(const x of [-w*.33,w*.33])k.put(new T.TorusGeometry(.57,.044,7,24),0xd39f70,x,2.53,.77,{parent:g,line:0});
}
function tiles(k,g,roof,w,y,z){
  k.box(w,.32,1.6,roof,0,y,z,{parent:g,r:.08,line:0,rx:-.22});
  for(let i=0;i<=Math.floor(w/.57);i++)k.box(.29,.18,1.47,i%3?roof:0xc88372,-w/2+.14+i*.56,y+.19,z,{parent:g,rx:-.22,r:.08,line:0});
}
function clock(k,g,x,y,z){
  const T=k.T,a=k.group(0,0);g.add(a);a.position.set(x,y,z);
  const s=new T.Shape();s.moveTo(0,1.24);s.bezierCurveTo(1.16,1.22,1.28,.15,1.0,-.36);s.bezierCurveTo(.8,-.75,.49,-.68,.30,-1.14);s.quadraticCurveTo(.08,-1.42,-.18,-1.01);s.bezierCurveTo(-.35,-.56,-1.05,-.83,-1.15,-.23);s.bezierCurveTo(-1.4,.42,-.85,1.32,0,1.24);
  k.put(new T.ExtrudeGeometry(s,{depth:.12,bevelSize:.065,bevelThickness:.07,bevelSegments:2,curveSegments:17}),0xb85456,0,0,0,{parent:a,line:0});
  k.cyl(.86,.86,.11,0xf5deb3,0,.19,.18,{parent:a,rx:Math.PI/2,seg:30,line:0});
  for(let i=0;i<8;i++){const v=i*Math.PI/4;k.box(.048,.11,.03,0x875c55,Math.cos(v)*.65,.19+Math.sin(v)*.65,.25,{parent:a,rz:v-Math.PI/2,r:.01,line:0});}
  meshLine(k,[0,.19,.27],[-.11,.65,.27],.038,0x674759,a);meshLine(k,[0,.19,.27],[.40,.33,.27],.035,0x674759,a);
}
// Scenic platforms visually connect the northern props to the level. They sit behind
// the real collision boundary and below the walkable floor, with a raised outer rail.
function rimTerrace(k,root,x,z,w,d,stone,cap){
  const p=k.group(x,z);
  k.box(w,.65,d,stone,0,-.40,0,{parent:p,r:.22,line:0});
  k.box(w+.12,.18,d+.13,cap,0,-.135,0,{parent:p,r:.13,line:0});
  k.box(w,.63,.25,stone,0,.21,-d/2,{parent:p,r:.085,line:0});
  k.box(w,.10,.35,cap,0,.57,-d/2,{parent:p,r:.045,line:0});
  for(const side of [-1,1]){
    k.box(.26,.64,d,stone,side*w/2,.21,0,{parent:p,r:.08,line:0});
    k.box(.31,.10,d,cap,side*w/2,.57,0,{parent:p,r:.045,line:0});
  }
  return p;
}
function corridor(k,root,ex,z,p){
  const g=k.group(ex,z-.7);const cream=0xeed0a7,sand=0xc69a75,terracotta=0xb86d59;
  archBlock(k,7.75,7.65,.52,sand,0,0,-.65,g);
  archBlock(k,7.24,7.19,.6,cream,0,.06,-.34,g);
  archBlock(k,4.62,5.58,.28,0x925f4d,0,.07,.39,g);
  archBlock(k,4.15,5.31,.12,0xb98258,0,.13,.68,g);
  for(const a of [-1,1]){sash(k,g,a*1.06,3.34,.88,1.55,2.27,0xffc686);
    k.box(.24,.57,.16,0xd7a66a,a*.31,1.41,.96,{parent:g,r:.07,line:0});}
  k.box(.19,4.15,.14,sand,0,2.27,1,{parent:g,r:.05,line:0});
  tiles(k,g,8.7,6.94,-.2);
  for(const side of [-1,1]){
    rimTerrace(k,root,side*12.4,z+3.36,10.8,6.4,0xb58c74,0xe4c29c);
    const b=k.group(side*7.45,z+CELL_N);b.rotation.y=side*-.07;
    archBlock(k,6.65,5.50,.42,cream,0,.08,-1,b);tiles(k,b,7,5.27,-.55);
    sash(k,b,0,3.42,-.34,2.63,1.56,0xd1be9a);
    clock(k,b,side*1.98,3.40,-.12);
    const L=k.group(side*16.05,z+.32,side*-.35);
    for(let i=0;i<3;i++){const x=(i-1)*1.36;
      k.box(1.30,2.71,.86,0x829477,x,1.35,0,{parent:L,r:.11,line:0});
      k.box(1.08,2.31,.08,i%2?0x9db38b:0x93a987,x,1.40,.46,{parent:L,r:.09,line:0});
      for(let t=0;t<3;t++)k.box(.55,.052,.05,0x687f6a,x,1.94-.14*t,.52,{parent:L,r:.017,line:0});
      k.box(.19,.39,.035,0xd5574e,x+.36,1.12,.55,{parent:L,rz:.11,r:.014,line:0});
    }
    planter(k,k.group(side*9.3,z+2.7),3.1);
  }
  const stonePond=k.group(13.21,z+3.85,.1);
  k.cyl(1.94,2.08,.32,0x9f9389,0,.18,0,{parent:stonePond,seg:28,line:0});
  k.cyl(1.67,1.67,.06,0x79a9a4,0,.38,0,{parent:stonePond,seg:32,line:0,emissive:0x50877f,ei:.23});
  for(let i=0;i<7;i++)k.ball(.57,i%2?0xa7a38c:0x827e73,Math.sin(i*.71)*1.31,.41+(i%3)*.27,-1.00+Math.cos(i*.71)*.32,{parent:stonePond,sy:.72,line:0});
  const animateWater=fallingWater(k,stonePond);
  pulseFloor(k,root,0,z+3.7,p.glow,7.5,10);
  return animateWater;
}
const CELL_N=3.9;
function court(k,root,ex,z,p){
  const g=k.group(ex,z-.24);
  for(const a of [-1,1])pillar(k,g,a*2.43,5.23,0xae8d78,0xd7b98d);
  meshGate(k,g,4.05,4.78,0x55606e);
  k.box(5.86,.36,.71,0xcfaa80,0,4.88,.18,{parent:g,r:.13,line:0});
  const sides=[-1,1];
  for(const a of sides){
    const f=k.group(a*8.4,z+4.25);
    for(const x of [-2.35,0,2.35])k.box(.13,3.50,.13,0x918a83,x,1.75,0,{parent:f,r:.04,line:0});
    for(let l=-4;l<=4;l++){const st=l*.54;
      meshLine(k,[Math.max(-2.38,st-1.65),.37,.02],[Math.min(2.38,st+1.65),3.06,.02],.028,0x819191,f);
      meshLine(k,[Math.min(2.38,st+1.65),.37,.045],[Math.max(-2.38,st-1.65),3.06,.045],.028,0x819191,f);
    }
    for(const y of [.33,3.10])k.box(4.82,.11,.14,0xa7a091,0,y,0,{parent:f,r:.043,line:0});
    const l=k.group(a*11.9,z+5.8);
    k.cyl(.12,.19,6.55,0x857869,0,3.28,0,{parent:l,seg:11,line:0});
    k.box(2.0,.88,.56,0x6a5e5a,0,6.61,0,{parent:l,r:.12,line:0});
    for(let n=0;n<3;n++)k.box(.48,.52,.16,0xffd494,(n-1)*.59,6.60,.32,{parent:l,r:.09,line:0,emissive:0xffc575,ei:1.2});
    pulseFloor(k,root,a*10.5,z+10.0,p.glow,10,16,a*.27,.34);
    const hoop=k.group(a*20.92,-1.85,-a*Math.PI/2);
    k.box(.23,4.1,.22,0xb7b7a9,0,2.05,-.2,{parent:hoop,r:.08,line:0});
    k.box(2.20,1.27,.21,0xe7d2ad,0,3.78,.13,{parent:hoop,r:.13,line:0});
    k.box(1.96,1.06,.04,0xc7d5cc,0,3.81,.27,{parent:hoop,r:.06,line:0});
    k.put(new k.T.TorusGeometry(.50,.057,8,26),0xd98256,0,3.34,.73,{parent:hoop,rx:Math.PI/2,line:0});
    for(let j=0;j<10;j++){const th=j*Math.PI/5;meshLine(k,[Math.cos(th)*.49,3.30,.73+Math.sin(th)*.49],[Math.cos(th+.25)*.27,2.81,.73+Math.sin(th+.25)*.27],.018,0xeaddca,hoop);}
  }
  const board=k.group(8.9,z+5.9,-.09);
  k.box(4.5,2.24,.55,0xcaa37a,0,3.0,0,{parent:board,r:.19,line:0});
  k.box(3.87,1.68,.08,0x435a5a,0,3.0,.30,{parent:board,r:.08,line:0});
  for(const a of sides)k.box(.14,2.02,.22,0xc49b7b,a*1.67,1.01,-.14,{parent:board,r:.05,line:0});
  const seats=k.group(0,24.8,Math.PI);
  for(let i=0;i<3;i++){const h=.42+i*.5;k.box(9,h,1.10,0xa87a5d,0,h/2,-i*.99,{parent:seats,r:.10,line:0});k.box(9.13,.11,1.18,0xd4af83,0,h+.05,-i*.99,{parent:seats,r:.06,line:0});}
}
function discipline(k,root,ex,z,p){
  const g=k.group(ex,z-.72);
  archBlock(k,7.05,6.35,.52,0x9b8988,0,.08,-.32,g);
  archBlock(k,5.6,5.98,.32,0xb7a8a2,0,.08,.13,g);
  archBlock(k,3.81,4.83,.25,0x715958,0,.04,.49,g);
  archBlock(k,3.45,4.50,.13,0x9c7364,0,.02,.75,g);
  for(const a of [-1,1]){pillar(k,g,a*3.06,5.72,0xab9a9a,0xd1c3bb);sash(k,g,a*.86,2.7,.91,1.22,1.68,0xe5bb8a);}
  for(let n=0;n<3;n++)k.box(5.0-n*.43,.23,.70,0xbab0b5,0,.10+n*.2,1.87-n*.55,{parent:g,r:.052,line:0});
  for(const side of [-1,1])rimTerrace(k,root,side*8.4,z+2.9,10.8,5.8,0x9b8f98,0xbab0b5);
  const platform=k.group(-7.35,z+2.55);
  for(let j=0;j<3;j++)k.box(4.75-j*.46,.24,2.28-j*.34,0x9993a1,0,.13+j*.24,-j*.28,{parent:platform,r:.14,line:0});
  k.box(1.7,1.37,.89,0x745348,.23,1.39,-.47,{parent:platform,r:.12,line:0});
  k.box(1.87,.20,1.16,0xa77c62,.23,2.08,-.46,{parent:platform,r:.09,line:0});
  k.box(1.15,.60,.10,0x976a61,.22,1.57,.036,{parent:platform,r:.092,line:0});
  k.cyl(.08,.1,5.62,0xbda486,-1.82,3.21,-.67,{parent:platform,seg:9,line:0});
  k.ball(.15,0xf2c48b,-1.82,6.07,-.67,{parent:platform,line:0});
  const s=new k.T.Shape();s.moveTo(0,0);s.bezierCurveTo(.59,.15,1.10,-.21,1.78,-.15);s.lineTo(1.68,-1.01);s.bezierCurveTo(1.00,-1.21,.55,-.86,0,-.96);s.closePath();
  k.put(new k.T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:10}),0xad4852,-1.80,5.64,-.64,{parent:platform,line:0});
  const desk=k.group(7.35,z+2.55,-.12);
  k.box(3.91,1.42,1.40,0x7b584d,0,.71,0,{parent:desk,r:.18,line:0});
  k.box(4.12,.24,1.68,0xa17c66,0,1.45,.01,{parent:desk,r:.12,line:0});
  for(let n=0;n<4;n++)k.box(.72,.04,.49,0xf6e6ce,.69,1.6+n*.04,.31,{parent:desk,r:.012,ry:n*.04,line:0});
  k.box(.26,.19,.35,0xa66960,-.58,1.69,.11,{parent:desk,r:.035,line:0});
  k.box(.18,.21,.14,0x775b51,-.58,1.86,.11,{parent:desk,r:.033,line:0});
  for(const a of [-1,1])for(let j=0;j<3;j++)planter(k,k.group(a*18.95,5.2+j*5.1,Math.PI/2),2.4);
  pulseFloor(k,root,-6.2,z+6.25,0xffd2ab,8,9,0,.30);
}
function gate(k,root,ex,z,p){
  const g=k.group(ex,z-.72);
  for(const a of [-1,1]){
    pillar(k,g,a*3.04,7.0,0xc89991,0xe9bb9c);
    k.box(1.36,.31,1.12,0xdcab8e,a*3.04,6.91,.26,{parent:g,r:.10,line:0});
    k.ball(.38,0xd39477,a*3.04,7.42,.32,{parent:g,sy:.85,line:0});
    k.box(.64,.68,.36,0xf2be7d,a*3.02,4.88,.63,{parent:g,r:.09,line:0,emissive:0xffae6a,ei:.75});
  }
  meshGate(k,g,5.81,6.58,0x52394b);
  for(const a of [-1,1]){const f=k.group(a*7.08,z+3.45);
    k.box(5.70,2.72,.54,0xb98c87,0,1.36,-.42,{parent:f,r:.12,line:0});
    for(let i=-2;i<=2;i++)k.box(.12,2.3,.13,0xd7a7a0,i*1.03,1.3,-.07,{parent:f,r:.04,line:0});
    k.box(5.82,.22,.71,0xe0a89a,0,2.73,-.36,{parent:f,r:.05,line:0});
  }
  rimTerrace(k,root,13.6,z+3.6,8.5,6.0,0xaf837e,0xdca894);
  const booth=k.group(14.15,z+3.6,-.20);
  archBlock(k,4.02,4.0,2.21,0xe0b7a4,0,.06,-1.0,booth);
  tiles(k,booth,4.62,3.66,.28);
  sash(k,booth,-.42,2.28,1.47,2.40,1.44,0xffc276);
  k.box(3.52,.23,.45,0xc89177,0,1.52,1.65,{parent:booth,r:.10,line:0});
  for(const a of [-1,1]){
    const t=k.group(a*16.9,z+8.2+a*.8);
    k.cyl(.37,.52,3.4,0x815353,0,1.7,0,{parent:t,seg:10,line:0});
    for(let i=0;i<7;i++){const th=i*2.39996;
      k.ball(.85+(i%3)*.31,[0xc06b59,0xd88b65,0xaa565d][i%3],Math.cos(th)*(i%3)*.64,3.16+(i%4)*.44,Math.sin(th)*1.02,{parent:t,sy:.80,line:0});}
  }
  pulseFloor(k,root,0,z+6.2,p.glow,11,15,0,.50);
  for(let i=0;i<6;i++){const x=(i-2.5)*1.13;
    pulseFloor(k,root,x*1.9,z+10.0,0x523b65,1.20,16,(i-2.5)*-.075,.38);}
}
// Two small custom shaders: gravity-driven streams in the falls, radial ripples in the pond.
// They render flat/tinted even on the lowest tier. Time is advanced by the game loop, not a new RAF.
function fallingWater(k,pond){
  const T=k.T;
  const time={value:0};
  const shader=(isFall)=>k.keep(new T.ShaderMaterial({
    uniforms:{t:time},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 flowUV;
      void main(){flowUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:isFall?`uniform float t;varying vec2 flowUV;
      void main(){
        vec2 uv=flowUV;
        float fringe=smoothstep(0.0,.13,uv.x)*smoothstep(0.0,.13,1.0-uv.x);
        float stripe=.44+.21*sin(uv.x*43.+sin(uv.y*9.+t*.8))+ .21*sin(uv.y*34.+t*9.+uv.x*4.);
        float glint=smoothstep(.50,.81,stripe);
        vec3 c=mix(vec3(.40,.68,.72),vec3(.89,.97,.88),glint+.1);
        gl_FragColor=vec4(c,fringe*(.48+glint*.39));
      }`:`uniform float t;varying vec2 flowUV;
      void main(){
        vec2 v=(flowUV-.5)*2.;
        float inside=1.-smoothstep(.92,.99,length(v));
        float origin=length(v-vec2(-.18,.28));
        float band=sin(origin*41.-t*6.8);
        float ripples=smoothstep(.65,.98,band)*exp(-origin*1.10)*.82;
        float skim=.5+.5*sin((v.x+v.y*.62)*25.0+t*1.4+sin(v.y*9.0-t*1.5));
        vec3 c=mix(vec3(.26,.56,.56),vec3(.76,.91,.80),clamp(ripples+skim*.18,0.,1.));
        gl_FragColor=vec4(c,inside*.86);
      }`
  }));
  const falls=new T.Mesh(k.keep(new T.PlaneGeometry(.88,1.16)),shader(true));
  falls.position.set(-.32,.97,-.68);falls.rotation.x=-.14;pond.add(falls);falls.renderOrder=4;
  const surface=k.flat(new T.PlaneGeometry(3.24,3.24),shader(false),0,.424,0,0,pond);surface.renderOrder=3;
  const foamMat=k.keep(new T.MeshBasicMaterial({color:0xffedc9,transparent:true,opacity:.53,depthWrite:false}));
  const foam=k.flat(new T.RingGeometry(.36,.41,30),foamMat,-.32,.434,-.58,0,pond);foam.renderOrder=4;
  return (t)=>{time.value=t;const a=1.0+(t*.68%1)*.64;foam.scale.set(a*.84,a,1);foamMat.opacity=.54*(1.0-t*.68%1);};
}

// A low-cost, single-draw layer. Dust in the sunset, cold haze over the court,
// and slow leaves across the school gate, with no opaque overlay on telegraphs.
function ambience(k,root,id){
  const T=k.T,count=id==='1-3'?10:22;
  const positions=new Float32Array(count*3), offset=[];
  for(let i=0;i<count;i++){const f=(i*.6180339)%1;offset.push([(f-.5)*39,1.1+(i%5)*.44,((i*.37786)%1)*41-19]);positions.set(offset[i],i*3);}
  const geo=k.keep(new T.BufferGeometry());
  const attr=new T.BufferAttribute(positions,3);attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr);
  const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');
  if(id==='1-4'){
    g.fillStyle='#f2b595';g.beginPath();g.ellipse(15,16,11,5,Math.PI/3,0,7);g.fill();
    g.fillStyle='#ab6a68';g.fillRect(14,9,1,15);
  }else{
    const grad=g.createRadialGradient(16,16,1,16,16,15);grad.addColorStop(0,'#ffefd9b9');grad.addColorStop(1,'#fff0');g.fillStyle=grad;g.fillRect(0,0,32,32);
  }
  const m=k.keep(new T.PointsMaterial({map:k.keep(new T.CanvasTexture(c)),transparent:true,depthWrite:false,color:id==='1-2'?0xaeb3e5:0xe4aa76,opacity:id==='1-2'?.36:.62,size:id==='1-4'?.33:.24}));
  const p=new T.Points(geo,m);p.frustumCulled=false;root.add(p);
  return (t)=>{offset.forEach(([x,y,z],i)=>{
    positions[i*3]=x+Math.sin(t*.29+i)*1.1;
    positions[i*3+1]=y+Math.sin(t*.62+i*.81)*.33;
    positions[i*3+2]=z+Math.cos(t*.23+i*1.1)*1.2;
  });attr.needsUpdate=true;};
}
export function dressCampusAtelier({id,k,root,exit,settings}){
  const z=exit.z-1.96;
  const f={corridor,court,discipline,gate}[settings.type];
  const step=f?.(k,root,exit.x,z,settings);
  const air=ambience(k,root,id);
  return t=>{step?.(t);air(t);};
}
