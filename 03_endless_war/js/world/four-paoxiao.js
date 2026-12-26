// EW-FOUR.2 • 4-2 Paoxiao, after AR-052 and sheet 14 v2.
// y up, +z forward. Geometry is batched once per articulated part.
import * as T from 'three';

const {sin,cos,PI,max,sqrt}=Math, tau=2*PI;
const vec=(...p)=>new T.Vector3(...p);
const ink=0x251925, dark=0x423346, plate=0x695768, edge=0xa98f96, gold=0xe5af68, pale=0xffe9b5,
  hair=0xefe3ea, fur=0xcbb6c4, shade=0x957e91, skin=0xd2a69d, lip=0x90595d,
  inner=0x771838, cloth=0xcc2358, pink=0xff30c6, light=0xffccf7, cyan=0x58ecff;

// A tileable directional pelt, tarnished steel, skin and light in one atlas.
// Ring U runs around the circumference, V runs root to tip.
function surfaces(){
  const w=256,h=256, pixels=new Uint8Array(4*w*h), lit=new Uint8Array(4*w*h);
  let seed=43;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const strands=Array.from({length:w},rand);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const t=j%64/64, a=i*tau/w, k=4*(j*w+i), mode=j>>6;
    const p=i+1.9*sin(6*a+3*t)+2.1*sin(4*a-2*t);
    const v=mode===0 ? 163+73*strands[Math.floor(p)&255]+9*sin(p*.83+t)+12*sin(p*.24-3*t)+rand()*8 :
      mode===1 ? 212+17*sin(5*a+t*8)+13*rand()+(rand()<.025?19:0)+10*cos(17*a+t*9) :
      mode===2 ? 226+16*rand()+6*sin(a*7-t*4) : 255;
    pixels[k]=pixels[k+1]=pixels[k+2]=Math.min(255,v);
    lit[k]=lit[k+1]=lit[k+2]=mode===3?255:0;
    pixels[k+3]=lit[k+3]=255;
  }
  const tex=data=>{
    const m=new T.DataTexture(data,w,h);
    m.wrapS=T.RepeatWrapping; m.magFilter=T.LinearFilter;
    m.minFilter=T.LinearMipmapLinearFilter; m.generateMipmaps=true; m.needsUpdate=true;
    return m;
  };
  // Emission is tinted by the same vertex colors as the diffuse surface.
  const m=new T.MeshStandardMaterial({map:tex(pixels),vertexColors:true,side:T.DoubleSide,
    roughness:.72,metalness:.095,emissiveMap:tex(lit),emissive:0xffffff,emissiveIntensity:.7});
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;');
  };
  return m;
}

export function create(){
  const root=new T.Group(); root.name='Paoxiao';
  const material=surfaces(), parts=[], palette=new Map();
  function joint(parent,name,x=0,y=0,z=0){
    const g=new T.Group(); g.name=name; g.position.set(x,y,z); parent.add(g);
    const xyz=[],uv=[],rgb=[],ix=[];
    function vertex(v,col,q=1,u=.5,t=.5,mode=1){
      xyz.push(v.x,v.y,v.z);
      if(!palette.has(col))palette.set(col,new T.Color(col));
      const c=palette.get(col); rgb.push(c.r*q,c.g*q,c.b*q);
      uv.push(u,(mode+.12+.76*t)*.25);
    }
    // Sections [x,y,z,halfwidth,depth,brightness]. The preferred axis
    // projects onto the plane normal to the centreline at every section.
    function sweep(col,sections,n=9,mode=0,axis=[1,0,0]){
      const base=xyz.length/3,points=sections.map(r=>vec(...r));
      let prior;
      for(let i=0;i<points.length;i++){
        const p=points[i], direction=points[Math.min(i+1,points.length-1)].clone().sub(points[max(i-1,0)]).normalize();
        const normal=vec(...axis), b=vec().crossVectors(direction,normal);
        if(b.lengthSq()<1e-5)b.crossVectors(direction,vec(0,1,0));
        b.normalize();
        if(prior&&prior.dot(b)<0)b.negate();
        prior=b;
        const a=vec().crossVectors(b,direction);
        const [,,,w,h=w,value=1]=sections[i];
        for(let j=0;j<=n;j++){
          const angle=tau*j/n;
          const v=p.clone().addScaledVector(a,w*cos(angle)).addScaledVector(b,h*sin(angle));
          vertex(v,col,value*(mode===0?.93+.085*sin(j*13+i*.6):1),j/n,i/(points.length-1),mode);
          const k=base+i*(n+1)+j;
          if(i&&j)ix.push(k-n-2,k-n-1,k, k-n-2,k,k-1);
        }
      }
    }
    function oval(col,x,y,z,w,h,d,mode=2,n=10){
      const rings=[];
      for(let i=0;i<=6;i++){
        const f=i*PI/6;
        rings.push([x,y-h*cos(f),z,w*sin(f),d*sin(f),.92-.16*cos(f)]);
      }
      sweep(col,rings,n,mode);
    }
    // Convex jewel or hammered plate. Each face gets a distinct tint.
    function facet(col,points,tip,mode=1){
      const a=vec(...tip);
      points.forEach((p,i)=>{
        const b=vec(...p),c=vec(...points[(i+1)%points.length]),k=xyz.length/3;
        const q=.72+.29*cos(i*2.9)+.19*sin(i*1.6);
        vertex(a,col,q*(mode===3?1.68:1.57),.5,.8,mode); vertex(b,col,q*(mode===3?.45:.95),.1,.2,mode); vertex(c,col,q*(mode===3?.27:.72),.92,.2,mode);
        ix.push(k,k+1,k+2);
      });
    }
    function gem(x,y,z,w,h,col=pink){
      for(const [q,off,c] of [[1.38,0,ink],[1.21,.035,gold],[1,.075,col]]){
        const d=z+off;
        facet(c,[[x,y+q*h,d],[x+w*q,y,d],[x,y-h*q,d],[x-w*q,y,d]],[x-w*.21,y+h*.22,d+.13],c===col?3:1);
      }
    }
    // S-shaped taper w/ dark base and silver outer ridge.
    function lock(a,b,c,w,col=fur,axis=[1,0,0]){
      const mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
      sweep(col,[[...a,w*.57,w*.43,.45],[...mix(a,b,.66),w,w*.73,.95],
        [...b,w*.87,w*.58,1.09],[...mix(b,c,.59),w*.35,w*.22,.85],[...c,0,0,.5]],6,0,axis);
    }
    function finish(){
      for(const key of ['sweep','oval','lock','facet','gem'])delete g[key];
      if(!xyz.length)return;
      const geo=new T.BufferGeometry();
      for(const [key,arr,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,size));
      geo.setIndex(ix);geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,material); mesh.name=name+'Surface'; g.add(mesh);
    }
    parts.push(finish);
    return Object.assign(g,{sweep,oval,facet,gem,lock});
  }

  const body=joint(root,'Barrel');
  const {sweep,oval,lock,facet,gem}=body;
  sweep(fur,[[0,3.2,-3.02,0,0],[0,3.02,-2.78,.67,.78],[0,3,-2.24,1.1,1],
    [0,3.1,-1.4,1.13,.98],[0,3.03,-.52,1.04,1],[0,2.95,.48,1.1,1.03],
    [0,2.99,1.4,1.16,1.1],[0,3,2.05,.86,.89],[0,3,2.44,0,0]],22);
  for(let j=0;j<5;j++){
    const z=.32-.63*j,y=4.22-j*.046;
    sweep(dark,[[0,3.04,z+.48,0,0],[0,3.04,z+.2,1.19,1.1],[0,3,z-.23,1.21,1.09],[0,3.03,z-.45,0,0]],14,1);
    for(const s of [-1,1]){
      const pts=[[0,y,z+.48],[s*.86,y-.25,z+.24],[s*1.25,y-.78,z],[s*1.18,y-.77,z-.42],[s*.72,y-.3,z-.54],[0,y,z-.27]];
      facet(j%2?plate:dark,pts,[s*.67,y-.14,z-.03]);
      const Z=[0,0,1];
      sweep(j%2?edge:gold,pts.slice(2,6).map(v=>[...v,.037,.047]),5,1,Z);
      facet(pink,[[s*1.11,y-.53,z+.16],[s*.7,y-.23,z],[s*1.1,y-.52,z-.23],[s*1.23,y-.69,z-.09]],
        [s*1.08,y-.39,z],3);
      for(let k=0;k<3;k++){
        const x=s*(.82+.12*k);
        lock([x,3.35,z],[x*1.06,2.87,z-.28],[s*(1.17+.075*k),2.31-.16*sin(k*4+j),z-.48],.24,k===1?fur:shade);
      }
      if(j===0)for(let k=0;k<3;k++){
        const x=s*(1.22+.07*k);
        lock([x,3.59,z-.21*k],[x,2.66,z-.28*k-.14],[x*1.04,1.76+.11*k,z-.36*k-.28],.28,k%2?cloth:inner,[0,0,1]);
      }
    }
    facet(j===3?cyan:pink,[[0,y,z+.29],[.36,y-.04,z],[0,y+.015,z-.32],[-.36,y-.04,z]],[0,y+.14,z],3);
  }
  for(let i=-3;i<=3;i++){
    const x=i*.175;
    lock([x,3.72,2.1],[x,2.9,2.38-.3*x*x],[x*1.4,2.04+.12*sin(i*3.75),2.14],.24,i%2?fur:shade);
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)lock([s*.9,3.8,1.4-i*.21],[s*1.41,3.36,1.44-i*.21],[s*1.49,2.71+i*.1,1.27-i*.21],.29,i%2?cloth:ink);
    facet(plate,[[s*.4,3.84,2.35],[s*1.08,4,2],[s*1,3.54,2.22],[s*.49,3.19,2.42]],[s*.75,3.6,2.48]);
    facet(pink,[[s*.53,3.55,2.44],[s*.94,3.77,2.38],[s*.76,3.46,2.45],[s*.42,3.15,2.45]],[s*.62,3.43,2.53],3);
  }
  // Belt, buckles and the magenta core vial.
  sweep(ink,[[0,3.62,1.36,1.02,1.03],[0,3.67,1.36,1.16,1.15],[0,3.91,1.36,1.16,1.15],[0,3.95,1.36,.94,.95]],22,1);
  for(let i=-2;i<=2;i++){
    const x=i*.43,z=2.51-.47*x*x;
    sweep(i?edge:gold,[[x-.18,3.89,z,.035],[x-.18,3.68,z,.035],[x+.18,3.68,z,.035],[x+.18,3.89,z,.035],[x-.18,3.89,z,.035]],5,1,[0,0,1]);
  }
  sweep(pink,[[1.27,3.03,1.98,.14],[1.17,3.86,1.94,.14]],10,3);
  for(const y of [3.03,3.79]){
    const x=1.27-(y-3.03)*.13;
    sweep(gold,[[x,y-.08,1.96,0],[x,y-.07,1.96,.18],[x,y+.08,1.96,.18],[x,y+.1,1.96,0]],10,1);
  }

  const tail=joint(body,'Plume',0,3.44,-2.48);
  // Curl in profile, fanning to the beast's left. The crystal spine rides the curl.
  const curl=[[0,0,0,.48],[.4,-.06,-.68,.4],[.79,-.04,-1.33,.33],[1.12,.15,-1.99,.31],
    [1.46,.66,-2.52,.32],[1.72,1.32,-2.55,.34],[1.94,1.81,-2.16,.34],[2.18,1.9,-1.6,.29],
    [2.34,1.65,-1.12,.21],[2.41,1.23,-1.03,.11],[2.4,.98,-1.25,0]];
  tail.sweep(shade,curl,14);
  for(let i=0;i<curl.length-2;i++){
    const [x,y,z,w]=curl[i],q=curl[i+1],r=curl[i+2],a=Math.atan2(q[1]-y,z-q[2]);
    for(let j=0;j<6;j++){
      const b=tau*j/6+.23*i, dx=cos(b)*w,dy=sin(b)*w*cos(a),dz=sin(b)*w*sin(a);
      tail.lock([x+dx*.65,y+dy*.65,z+dz*.65],[q[0]+dx,q[1]+dy,q[2]+dz],
        [r[0]+dx*.62,r[1]+dy*.67-.08*cos(j*5),r[2]+dz*.69],w*.54,i<4?shade:j%2?fur:hair);
    }
    if(i<5){
      const [u,v,h]=q;
      const dy=cos(a),dz=sin(a);
      const p=(b,c,d)=>[x+(u-x)*b+c,y+(v-y)*b+dy*d,z+(h-z)*b+dz*d];
      tail.facet(dark,[p(-.35,0,.53),p(.3,.5,.32),p(1.18,0,.55),p(.3,-.5,.32)],p(.44,0,.68));
      for(const s of [-1,1])tail.sweep(gold,[[...p(.3,.44*s,.38),.048],[...p(1.07,0,.58),.042]],5,1);
      tail.facet(i===2?cyan:pink,[p(-.05,0,.63),p(.42,.27,.56),p(.83,0,.62),p(.42,-.27,.56)],p(.41,0,.79),3);
    }
  }

  // Side-facing gems on the engraved tail harness remain visible in profile.
  for(const s of [-1,1])for(let i=1;i<=4;i++){
    const [x,y,z,w]=curl[i],q=curl[i+1];
    const a=Math.atan2(q[1]-y,z-q[2]),co=cos(a),si=sin(a);
    const p=(b,c,d)=>[x+s*(w+d)+b*.285,y+b*si+c*co,z-b*co+c*si];
    for(const [r,d,col] of [[1,.09,gold],[.73,.122,i===2?cyan:pink]]){
      tail.facet(col,[p(-.39*r,0,d),p(0,.29*r,d),p(.39*r,0,d),p(0,-.29*r,d)],
        p(.053,.01,d+.119),col===gold?1:3);
    }
  }
  const legs=[];
  for(const front of [true,false])for(const s of [-1,1]){
    const name=(front?'Fore':'Hind')+(s>0?'L':'R');
    const x=s*(front?.55:1.56),z=front?1.53:-1.84;
    const upper=joint(root,name+'Thigh'),lower=joint(root,name+'Shin'),foot=joint(root,name+'Hoof');
    const f=front?1:-1;
    upper.sweep(fur,[[0,.48,0,0],[0,.16,0,.55,.69],[0,-.42,.06,.57,.61],
      [.06*s,-.9,.085,.38,.43],[.07*s,-1.31,0,.32,.37],[.07*s,-1.56,0,0]],13);
    for(let i=0;i<10;i++){
      const a=i*tau/10,c=cos(a),d=sin(a);
      upper.lock([.39*c,.24,.4*d],[.55*c,-.48,.63*d],[.4*c+.11*s,-1.16+.15*sin(2.35*i),.43*d-.18],.215,i%3?fur:shade);
      lower.lock([.24*c,.05,.22*d],[.31*c,-.22,.34*d],[.22*c+.04*s,-.65+.1*sin(i*3),.28*d-.04],.119,i%2?fur:shade);
    }
    for(let j=0;j<8;j++){
      const a=j*PI*.25,c=cos(a),d=sin(a);
      upper.lock([.28*c,-.55,.29*d],[.386*c+.08*s,-1.018,.413*d],
        [.301*c+.09*s,-1.56-.078*cos(2*j),.32*d-.12],.143,j%3?fur:shade);
      lower.lock([.19*c,-.2,.23*d],[.23*c,-.578,.259*d],[.25*c,-.87-.087*sin(j*2),.28*d],.083,fur);
    }
    lower.sweep(fur,[[0,.27,0,0],[0,.065,0,.31,.34],[0,-.27,0,.27,.29],
      [0,-.69,-.01*f,.18,.22],[0,-1.24,0,.24,.27],[0,-1.39,0,0]],11);
    foot.sweep(fur,[[0,.25,0,.19],[0,.13,0,.27],[0,-.19,.04,.34,.33],[0,-.24,.04,0]],12);
    for(let i=0;i<8;i++){
      const a=i*PI/4,c=cos(a),d=sin(a);
      foot.lock([.2*c,.12,.21*d],[.3*c,-.07,.3*d],[.34*c,-.31+.08*cos(3*i),.37*d],.12);
    }
    foot.sweep(gold,[[0,.015,0,.23],[0,.043,0,.311],[0,.164,0,.287],[0,.18,0,.23]],12,1);
    foot.sweep(ink,[[0,.066,0,.315],[0,.115,0,.312]],12,1);
    for(const k of [-1,1]){
      foot.sweep(ink,[[.179*k,-.61,.135,0],[.179*k,-.61,.135,.172,.415],
        [.174*k,-.55,.135,.171,.414,1.45],[.14*k,-.28,.079,.147,.342,1.65],[.136*k,-.11,0,.113,.27]],12,1);
      foot.facet(plate,[[.06*k,-.28,.37],[.139*k,-.23,.421],[.184*k,-.54,.544]],[.087*k,-.47,.45]);
    }
    legs.push({upper,lower,foot,x,z,s,f});
  }
  // Shoulder and breast plates wrap around a narrow human waist.
  const torso=joint(body,'Thorax',0,3.75,1.35);
  torso.sweep(fur,[[0,-.16,0,.78,.86],[0,.38,.04,.96,.81],[0,1,.09,1.17,.87],
    [0,1.68,.1,1.39,.84],[0,2.02,.11,1.09,.68],[0,2.14,.09,.41,.46]],18);
  torso.sweep(skin,[[0,1.96,0,.68,.56],[0,2.46,.06,.37,.46],[0,3.36,.246,.411,.43]],14,2);
  torso.sweep(dark,[[0,.04,.14,.8,.79],[0,.97,.11,1.24,.97],[0,1.72,.08,1.46,.95],
    [0,2.06,.07,1.16,.77],[0,2.18,.08,.59,.5]],18,1);
  for(const s of [-1,1]){
    const mirror=([x,...v])=>[x*s,...v];
    const fa=(col,list,tip,m)=>torso.facet(col,list.map(mirror),mirror(tip),m);
    const ridge=(col,list)=>torso.sweep(col,list.map(mirror),6,1,[0,0,1]);
    fa(plate,[[0,1.07,1.15],[.5,1.82,1.13],[1.19,1.83,.74],[1.11,.95,.81],[.31,.32,1.01]],[.68,1.13,1.17]);
    fa(ink,[[.24,1.09,1.24],[.48,1.59,1.21],[1.19,1.78,.85],[1.03,1.18,1],[.54,.99,1.22]],[.64,1.27,1.28]);
    fa(cyan,[[.38,1.13,1.28],[.56,1.4,1.31],[.9,1.49,1.16],[.71,1.22,1.27]],[.657,1.31,1.36],3);
    ridge(gold,[[.17,1.39,1.29,.038],[.44,1.69,1.21,.074],[1.04,1.86,.91,.052],[1.2,1.82,.77,.04]]);
    ridge(gold,[[.27,.27,1.13,.02],[.26,.78,1.24,.062],[.5,1.03,1.29,.065],[.97,1.12,1.06,.046],[1.2,1.25,.87,.039]]);
    for(let j=0;j<3;j++){
      const q=.205*j;
      fa(dark,[[.31,.8-q,1.17],[1.07,1.01-q,.95],[.94,.71-q,.98],[.39,.42-q,1.09]],[.76,.74-q,1.19]);
      if(j===1)ridge(pink,[[.5,.5,1.17,.016],[.71,.685,1.21,.042],[.86,.775,1.13,.027]]);
    }
    torso.lock([s*.13,2.78,.47],[s*.16,2.43,.49],[s*.02,2.12,.72],.1,skin);
    torso.lock([s*.33,2.76,.29],[s*.28,2.58,.47],[s*.09,2.15,.66],.135,skin);
  }
  torso.gem(0,1.035,1.29,.274,.352);
  torso.facet(ink,[[-.53,2.08,1.02],[.53,2.08,1.02],[0,1.41,1.24]],[0,1.86,1.24]);
  torso.facet(edge,[[-.34,2,1.21],[.34,2,1.21],[0,1.55,1.25]],[0,1.87,1.33]);
  torso.facet(pink,[[-.21,1.95,1.29],[.21,1.95,1.29],[0,1.65,1.31]],[0,1.86,1.39],3);

  const arms=[];
  for(const s of [-1,1]){
    const side=s>0?'L':'R', upper=joint(torso,'Shoulder'+side,1.29*s,1.71,.13);
    const lower=joint(upper,'Elbow'+side,1.17*s,-.74,.37);
    const palm=joint(lower,'Palm'+side,.69*s,.44,1.08);
    const sideAxis=[0,0,1];
    const curve=(part,col,points,mode=0,n=10,axis=sideAxis)=>
      part.sweep(col,points.map(([x,...rest])=>[x*s,...rest]),n,mode,axis);
    const fa=(col,points,tip,m)=>upper.facet(col,points.map(([x,...p])=>[x*s,...p]),[tip[0]*s,...tip.slice(1)],m);
    curve(upper,fur,[[-.28,.03,0,0],[.06,.01,0,.43,.56],[.43,-.31,.1,.46,.59],[.91,-.53,.27,.37,.37],
      [1.17,-.74,.37,.3,.32],[1.33,-.91,.4,0]],0,14);
    // Taper the fur over the arm and along the shoulder fold.
    for(let i=0;i<4;i++){
      const d=i*.12;
      upper.lock([s*.106,.19,.25-d],[s*.735,-.145-d,.384],[s*1.16,-.83-.04*i,.515],.143,i%2?shade:fur,[0,0,1]);
      upper.lock([s*.106,.03,.18],[s*.599,-.416,.526],[s*1.29,-.875+.093*i,.469],.126,i%2?fur:shade,[0,0,1]);
    }
    // Amber slit eyes fill the recesses between the shoulder and the chest.
    upper.oval(ink,.21*s,-.32,.51,.397,.24,.092);
    upper.oval(0xe8850e,.21*s,-.32,.59,.31,.156,.09,3);
    upper.oval(0xffcb45,.21*s,-.32,.64,.137,.151,.062,3);
    upper.oval(ink,.21*s,-.318,.697,.042,.15,.021);
    upper.oval(pale,.265*s,-.264,.719,.034,.034,.024,3,6);
    for(const k of [-1,1]){
      curve(upper,shade,[[-.173,-.398,.575,.042],[-.01,-.313+k*.123,.636,.063],
        [.19,-.316+k*.17,.67,.053],[.397,-.331+k*.103,.62,.065],[.64,-.443,.545,.026]]);
      curve(upper,fur,[[-.23,-.49,.51,.05],[-.018,-.342+k*.195,.645,.094],
        [.19,-.31+k*.262,.614,.085],[.433,-.37+k*.19,.57,.132],[.81,-.54,.52,.002]]);
    }
    for(let j=0;j<6;j++){
      const u=.18*j;
      upper.lock([s*(u-.19),-.54,.29],[s*u,-.69,.41],[s*(u+.12),-1.09+.174*sin(1.7*j),.46],.174,j%2?shade:fur);
      upper.lock([s*(u-.19),.02,-.23],[s*u,-.55,-.34],[s*(u+.17),-1.49+.26*sin(1.5*j),-.32],.211,j%2?cloth:inner);
    }
    // Swept shoulder pauldrons with gilded edges and inset pink crystal.
    for(let i=0;i<3;i++){
      const off=i*.19;
      const arch=[[-.37,.16+off,-.02,.52,.29],[.04,.32+off,-.03,.79,.23],
        [.53,.31+off,-.16,.71,.17],[1.04-i*.14,.143+1.22*off,-.14,0,0]];
      curve(upper,i===2?dark:i?inner:plate,arch,1);
      curve(upper,edge,[[-.39,.026+off,.48,.012],[-.07,.284+off,.76,.031],
        [.47,.32+off,.56,.035],[1.04-i*.14,.143+1.22*off,-.14,.003]],1,6);
    }
    fa(ink,[[-.47,.49,.44],[.54,.8,.11],[.33,.24,.67],[-.26,-.11,.77]],[.023,.38,.88]);
    fa(plate,[[-.39,.56,.53],[.47,.8,.24],[.3,.31,.69],[-.24,-.07,.79]],[.018,.344,.95]);
    fa(pink,[[-.23,.42,.83],[.37,.78,.46],[.17,.4,.84],[-.18,.13,.904]],[-.052,.407,.97],3);
    curve(upper,gold,[[-.47,.47,.49,.042],[-.238,-.092,.8,.045],[.36,.236,.69,.024]],1,6);
    curve(lower,skin,[[-.16,-.04,-.11,0],[0,.01,0,.32,.33],[.22,.123,.27,.362,.341],
      [.42,.218,.61,.264,.25],[.67,.44,1.05,.17,.195],[.74,.52,1.14,0]],2,13,[0,1,0]);
    for(let i=-1;i<2;i++){
      const d=i*.137;
      lower.lock([0,d,.03],[s*.2,d-.21,.33],[s*.47,d+.01,.75],.175,i?fur:shade,[0,0,1]);
      curve(lower,skin,[[.15,.19+d,.27,.058],[.45,.197+d,.77,.083],[.61,.345+d*.49,1.094,.038]],2,7,[0,1,0]);
    }
    lower.lock([0,-.06,0],[.08*s,-.31,-.07],[.27*s,-.63,-.09],.128,fur);
    if(s<0){
      // Arm-mounted hunting cannon, with a channel bored through its muzzle.
      const axis=[1,0,0];
      curve(lower,dark,[[.35,.15,-.05,0],[.39,.16,.02,.22],[.57,.25,.34,.244],[.83,.418,.86,.199],
        [.884,.442,.971,.187],[.884,.442,.971,.116],[.8,.39,.799,.104]],1,12,axis);
      for(let j=0;j<3;j++){
        const x=.45+.187*j, y=.19+.101*j, z=.126+j*.366, w=.25-j*.014;
        curve(lower,j===1?pink:gold,[[x,y,z,w],[x+.034,y+.017,z+.07,w]],j===1?3:1,12,axis);
      }
      lower.oval(pink,-.864,.438,.96,.1,.094,.04,3);
    }
    // Four separate knuckled fingers and an opposed thumb. Curl at the wrist.
    curve(palm,skin,[[0,-.114,-.067,.142,.119],[.04,.109,.05,.254,.125],
      [.06,.39,.137,.32,.132],[.042,.551,.216,0,0]],2,12);
    for(let i=0;i<4;i++){
      const z=-.098+.157*i,y=[.85,1.05,1.087,.951][i],x=.018+cos(i*1.7)*.086;
      curve(palm,skin,[[.06,.281,z,.09],[.127,.464,z+.066,.099],[x+.135,y-.207,z+.17,.091],
        [x,y-.037,z+.213,.086],[x-.153,y,z+.266,.064],[x-.264,y-.023,z+.28,0]],2,8);
      curve(palm,ink,[[x-.082,y+.007,z+.251,.065],[x-.209,y+.033,z+.277,.051],
        [x-.326,y-.044,z+.3,0]],1,6);
    }
    curve(palm,skin,[[.018,.09,.17,.104],[-.152,.23,.324,.136],[-.261,.409,.472,.082],
      [-.336,.505,.52,0]],2);
    curve(palm,ink,[[-.258,.419,.491,.074],[-.31,.53,.503,.044],[-.41,.6,.501,0]],1,7);
    arms.push({s,upper,lower,palm});
  }

  const head=joint(torso,'Crown',0,3.37,.31),jaw=joint(head,'Jaw',0,-.204,.21);
  head.sweep(skin,[[0,-.41,.04,.29,.3],[0,-.293,.13,.38,.38],[0,-.104,.147,.405,.451],
    [0,.066,.104,.437,.458],[0,.27,.025,.442,.49],[0,.468,0,.31,.315],[0,.576,-.04,0,0]],18,2);
  head.oval(hair,0,.055,-.223,.568,.601,.585,0,16);
  head.oval(ink,0,-.247,.562,.235,.114,.065);
  jaw.sweep(skin,[[0,-.343,.13,.05,.04],[0,-.27,.19,.231,.219],[0,-.179,.2,.283,.292],
    [0,-.069,.177,.252,.28],[0,-.026,.139,.19,.226]],13,2);
  jaw.oval(lip,0,-.092,.433,.21,.064,.056);
  head.sweep(skin,[[0,-.165,.563,0],[0,-.13,.61,.123,.082],[0,-.078,.632,.104,.119],
    [0,.09,.561,.066,.052],[0,.16,.47,0]],9,2);
  for(const s of [-1,1]){
    const line=(part,col,pts,mode=2,n=7,axis=[0,0,1])=>part.sweep(col,pts.map(([x,...v])=>[x*s,...v]),n,mode,axis);
    // Broad feline cheekbones, severe brows and paired fangs.
    line(head,skin,[[.068,-.06,.535,.053],[.205,-.06,.507,.098],
      [.327,-.134,.412,.116],[.308,-.36,.325,.073],[.213,-.395,.365,0]],2,9,[1,0,0]);
    line(head,ink,[[.06,.006,.555,.016],[.165,.053,.563,.052],[.319,.061,.441,.028],[.393,.095,.36,0]]);
    head.oval(0xffbf48,s*.153,.041,.593,.051,.016,.023,3,6);
    line(head,skin,[[.012,.11,.561,.039],[.127,.119,.541,.084],[.268,.155,.447,.101],
      [.402,.152,.3,.014]]);
    line(head,hair,[[.022,.107,.629,.009],[.118,.134,.602,.035],[.284,.172,.498,.038],[.519,.189,.374,0]],0);
    head.oval(ink,s*.074,-.119,.694,.039,.018,.016);
    line(head,lip,[[0,-.171,.611,.019],[.091,-.174,.609,.033],[.185,-.203,.565,.031],
      [.249,-.293,.459,.017]],2);
    for(let i=0;i<3;i++){
      const x=.027+i*.05;
      line(head,pale,[[x,-.175,.626,.029],[x,-.215,.627,.025],[x,-.248,.621,0]],2,6,[1,0,0]);
    }
    line(head,pale,[[.167,-.193,.616,.042],[.186,-.298,.653,.031],[.25,-.439,.638,0]],2,8,[1,0,0]);
    line(head,skin,[[.323,-.061,.06,.131],[.647,-.116,-.028,.147],[1.04,-.086,-.285,0]],2,9);
    line(head,lip,[[.401,-.04,.175,.062],[.611,-.083,.117,.074],[.969,-.075,-.195,0]]);
    head.oval(gold,.6*s,-.24,.039,.047,.091,.051,1);
  }
  // Segmented ram horns. A narrow dark groove separates each growth ring.
  const mane=joint(head,'SilverMane');
  for(const s of [-1,1]){
    const profile=[[.24,.19,-.09,.208],[.49,.445,-.174,.241],[.72,.593,-.201,.245],
      [.959,.614,-.23,.239],[1.203,.544,-.27,.216],[1.412,.36,-.28,.202],
      [1.537,.076,-.29,.18],[1.686,-.213,-.259,.165],[1.884,-.348,-.145,.14],
      [2.095,-.349,.017,.113],[2.247,-.22,.19,.096],[2.268,-.039,.321,.072],
      [2.183,.157,.431,.047],[2.036,.304,.493,.005]];
    const rings=[];
    profile.forEach(([x,y,z,r],i)=>{
      if(i){
        const [a,b,c,q]=profile[i-1];
        for(const [t,h,val] of [[.11,1,.9],[.87,1,1.22],[.945,1,.5]]){
          const rad=(q+(r-q)*t)*h;
          rings.push([s*(a+(x-a)*t),b+(y-b)*t,c+(z-c)*t,rad,rad,val]);
        }
      }
      rings.push([s*x,y,z,r*.912,r*.912,.23]);
    });
    head.sweep(0x966968,rings,12,1,[0,0,1]);
    for(const sign of [-1,1]){
      for(let i=0;i<2;i++){
        const off=i*.208,side=.18*sign;
        head.sweep(gold,[[s*(1.18+off*.75),.76-off*1.85,-.247+side*.32,.013],
          [s*(1.37+off*.75),.381-off*1.65,-.261+side*1.23,.043],
          [s*(1.54+off*.65),.421-off*1.58,-.27+side*.88,.035],
          [s*(1.69+off*.75),.101-off*1.63,-.27+side*.27,.01]],6,1,[0,0,1]);
      }
    }
    // Tendons and layered undercoat continue all the way down the neck.
    torso.lock([s*.346,3.36,.378],[s*.239,2.83,.52],[s*.05,2.236,.656],.111,skin);
    torso.lock([s*.342,3.26,.225],[s*.406,2.71,.393],[s*.132,2.166,.613],.104,shade);
    for(let j=0;j<=5;j++){
      const d=j*.111;
      mane.lock([s*d*.46,.154,-.582],[s*(.15+d),-.711,-.894-.112*cos(j)],
        [s*(.04+d*1.167),-1.947+.17*sin(j*2.6),-1.257-.07*j],.225,j%2?hair:fur);
      mane.lock([s*.423,-.071,.013],[s*(.25+d),-.861,.102-.131*j],
        [s*(d*1.68+.106),-1.63-.21*sin(j*2.09),.249-.104*j],.187,j%2?fur:shade);
      const x=.49+d;
      torso.lock([s*x,1.5,-.351],[s*x,1.1,-.69+.16*d],[s*(x-.144),.48-.119*sin(j),-.74+.269*d],.196,shade);
    }
    for(let j=0;j<4;j++){
      const x=.048+j*.079;
      head.lock([s*.065,.428,.174],[s*x,.369,.446],[s*(x*1.62+.147),.153-.065*j,.502-.09*j],.081,hair,[0,0,1]);
    }
    for(let j=0;j<3;j++){
      const y=.982+.31*j;
      torso.sweep(j%2?edge:plate,[[s*.21,y,-.886,.03],[s*.716,y-.125,-.77,.105],
        [s*1.061,y+.13,-.589,.13],[s*1.242,y+.286,-.303,.029]],6,1,[0,0,1]);
    }
    // Long, alternating locks from the crown to the back of the gorget.
    for(let i=0;i<8;i++){
      const y=.51-.119*i;
      mane.lock([.153*s,y*.83,.24],[s*(.48+i*.048),y,-.19],
        [s*(.61+i*.081),y-.35-.11*i+.14*sin(i*2),-.92-i*.106],.164,i%2?fur:hair);
      const u=i*.099;
      mane.lock([s*.163,.39-u,-.29],[s*(.214+u),.01-u*.97,-.76+.135*cos(i)],
        [s*(.087+u*1.32),-1.31-u,-1.73-.27*sin(i)],.228,i%3?hair:shade);
      if(i<5){
        mane.lock([s*.317,-.08,.155],[s*(.49+.084*i),-.72,.282-.09*i],
          [s*(.264+.144*i),-1.39-.15*sin(i),.585-.109*i],.14,i%2?fur:hair);
      }
    }
    for(let i=0;i<3;i++){
      const y=.53-i*.105;
      head.lock([s*.03,y,.139],[s*.226,y-.082,.399],[s*(.53+.089*i),y-.132,.257],.097,hair,[0,0,1]);
    }
  }
  head.lock([0,.256,.386],[0,.452,.316],[0,.729,-.03],.141,hair);
  for(const finish of parts)finish();

  function animate(p){
    const {wind=0,hit=0,recover=0,down=0,hurt=0,still=false,id=''}=p;
    const t=still?0:p.t||0, move=still?0:p.move||0, breath=still?0:sin(t*2.46);
    const bite=id.includes('bite'), gulp=id.includes('devour'), shot=id.includes('cannon'),
      feast=id.includes('feast')||id==='big', leap=!bite&&!gulp&&!shot&&!feast;
    const crouch=(leap?.46:bite?.24:.1)*wind+(feast?.47:gulp?.32:.08)*hit+1.29*down;
    const bounce=.027*breath+.131*move*sin(t*12);
    const sway=.042*move*sin(t*6);
    const drop=crouch-bounce+.13*hurt;
    body.position.y=-drop;
    body.rotation.z=sway-.07*hurt;
    const rear=feast?.32*wind:leap?.18*hit:0;
    body.rotation.x=-rear*.36;
    torso.rotation.set(.038*breath+(leap?.2:-.145)*wind+(shot?-.14:gulp?.15:leap?.49:.59)*hit
      -.092*recover-.17*hurt+.85*down-rear,(shot?.55:leap?-.29:.11)*wind+(leap?.415:shot?.206:0)*hit,.184*hurt);
    head.rotation.set(-.16-.19*wind+(shot?.2:gulp?-.48:bite?.445:.16)*hit+.24*hurt+.221*down,
      .077*sin(t*1.45)+.17*recover-.33*hurt-.53*torso.rotation.y,.1*hurt);
    jaw.rotation.x=.077+.023*breath+wind*(bite||feast?.88:.23)+hit*(bite?0:gulp?1.03:.53)+.18*hurt;
    tail.rotation.set(-.325+.089*sin(t*2.33)+.248*wind-.24*hit+.44*down,-.114+.12*sin(t*1.81)-.2*hit,.079*breath);
    mane.rotation.set(.046*breath-.055*wind+.241*hit+.192*hurt,.061*sin(t*1.67),0);
    for(const {s,upper,lower,palm} of arms){
      const gun=shot&&s<0,reach=gun?wind+hit:(gulp?.76:leap?1:feast?.86:.52)*hit;
      upper.rotation.set(.19*wind-.39*reach+.06*move*sin(t*6+s)-.232*hurt,
        s*(.19*wind-.987*reach),s*(.04*breath+(feast?.68:leap?-.32:.12)*wind+.067*reach-.384*down-.219*hurt));
      lower.rotation.set(-.031*breath-.27*wind+.31*reach+.35*down,-s*.314*reach,s*.12*wind);
      palm.rotation.set(.08*breath-.191*wind+1.06*reach+.372*down,s*.162*reach,-s*(.06*breath+.41*hit));
    }
    // Match the two link directions to the intended stance. Short, local
    // scales on each link preserve the wrist/hoof seam during a deep bow.
    for(const {upper,lower,foot,x,z,s,f} of legs){
      const phase=t*6+(f*s>0?PI:0), lift=.37*move*max(0,sin(phase))+(f>0?rear*2.43:0);
      const stride=.52*move*cos(phase)+(f>0?.59*hit-.231*wind:.114*wind);
      const y=3.16-drop+x*sway+rear*z*.36;
      const toeZ=z+.32*f+stride+.29*s;
      const a=.626+lift;
      const bend=sqrt(max(.03,1.349**2-((y-a)*.5)**2));
      const kneeZ=.5*(z+toeZ)+f*bend, kneeY=(y+a)*.5;
      upper.position.set(x,y,z); lower.position.set(x+.074*s,kneeY,kneeZ);
      foot.position.set(x+.074*s,a,toeZ);
      upper.rotation.x=Math.atan2(z-kneeZ,y-kneeY);
      upper.scale.y=Math.hypot(z-kneeZ,y-kneeY)/1.31;
      lower.rotation.x=Math.atan2(kneeZ-toeZ,kneeY-a);
      lower.scale.y=Math.hypot(kneeZ-toeZ,kneeY-a)/1.25;
      foot.rotation.x=.38*lift;
    }
    material.emissiveIntensity=.34+.074*breath+.67*wind+.54*hit+.31*hurt;
  }
  animate({});
  return {root,animate};
}
