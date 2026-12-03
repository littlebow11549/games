// Opt-in visual edition. Collision remains exclusively owned by dream-dorm.DREAM_ROWS.
export function dressAtelierDorm(T, scene, { maze, sun, quality }) {
  const root = new T.Group(); root.name = '1-0 Atelier Dorm'; scene.add(root);
  const cell=4.6, edge=cell*3.5, back=-cell*3.5, front=cell*4.5, mid=(front+back)/2;
  const { x:exitX, z:exitZ } = maze.exit;
  const tray=new T.Group(); root.add(tray);
  const owned=new Set(), keep=a=>(owned.add(a),a);
  const steel=0x966b68, mauve=0x98719d, lilac=0xb998bc, rose=0xbb7591, peach=0xe0a2a5;
  const honey=0xca915f, maple=0xdcb17d, biscuit=0xf1ce9f, gold=0xf2c072, cream=0xffecd7;
  const ink=0x543951, mint=0x9db89e, navy=0x382a53;
  const hasShadows=Boolean(quality?.shadows);
  const materials=new Map(), geometries=new Map();
  function mat(color,roughness=.77){const k=color+':'+roughness;if(!materials.has(k))materials.set(k,keep(new T.MeshStandardMaterial({color,roughness})));return materials.get(k);}
  function texture(w,h,draw){const c=document.createElement('canvas'); c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
  let seed=73091; const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function wood(g,w,h){
    const shades=['#d2a477','#dcb284','#d0a074','#d8ac7e','#d6a97a'];
    for(let j=0;j<49;j++){
      const y=j*h/49, step=h/49, offset=Math.floor(rand()*250)-250;
      for(let x=offset;x<w;x+=236){
        g.fillStyle=shades[(rand()*5)|0];g.fillRect(x,y,236,step);
        const q=g.createLinearGradient(0,y,0,y+step);q.addColorStop(0,'#fff0d35e');q.addColorStop(.16,'#fff0d300');q.addColorStop(.9,'#72483600');q.addColorStop(1,'#72483663');g.fillStyle=q;g.fillRect(x,y,236,step);
        g.fillStyle='#80533855';g.fillRect(x,y,2,step);
        for(let l=0;l<13;l++){const a=x+rand()*230,b=y+rand()*step;g.strokeStyle=l%2?'#85553b13':'#fff2d229';g.lineWidth=.5+rand();g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a+32,b+(rand()-.5)*10,Math.min(a+95,x+235),b+(rand()-.5)*3);g.stroke();}
      }
      g.fillStyle='#88593e58';g.fillRect(0,y,w,1.3);
    }
  }
  const floor=keep(new T.MeshStandardMaterial({map:texture(1024,1024,wood),roughness:.82,color:0xffe4d1}));
  const textile=new Map();
  function fabric(tone){
    if(!textile.has(tone))textile.set(tone,keep(new T.MeshStandardMaterial({map:texture(64,64,(c,w,h)=>{
      c.fillStyle='#fff';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){c.fillStyle=`rgba(88,55,75,${rand()*.14})`;c.fillRect(x,y,1+(y%4?1:0),1);}
    }),color:tone,roughness:1})));return textile.get(tone);
  }
  function place(geo,m,x,y,z,p=root){
    const mesh=new T.Mesh(geo,typeof m==='number'?mat(m):m);mesh.position.set(x,y,z);mesh.castShadow=hasShadows&&!mesh.material.transparent;mesh.receiveShadow=!mesh.material.transparent;p.add(mesh);return mesh;
  }
  function bevel(w,h,d,r){
    const k=[w,h,d,r].join(':');if(geometries.has(k))return geometries.get(k);
    const s=new T.Shape(),x=w/2-r,y=h/2-r;
    s.moveTo(-x,-y-r);s.lineTo(x,-y-r);s.quadraticCurveTo(x+r,-y-r,x+r,-y);s.lineTo(x+r,y);s.quadraticCurveTo(x+r,y+r,x,y+r);s.lineTo(-x,y+r);s.quadraticCurveTo(-x-r,y+r,-x-r,y);s.lineTo(-x-r,-y);s.quadraticCurveTo(-x-r,-y-r,-x,-y-r);
    const geo=keep(new T.ExtrudeGeometry(s,{depth:Math.max(.012,d-r*.9),bevelThickness:r*.45,bevelSize:r*.31,bevelSegments:2,curveSegments:5}));geo.center();geometries.set(k,geo);return geo;
  }
  function box(w,h,d,r,m,x,y,z,p=root){return place(bevel(w,h,d,Math.min(r,w*.42,h*.42,d*.5)),m,x,y,z,p);}
  const sphere=keep(new T.SphereGeometry(1,14,10));
  const ell=(x,y,z,w,h,d,m,p=root)=>{const o=place(sphere,m,x,y,z,p);o.scale.set(w,h,d);return o;};
  function group(x,y,z,p=root){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
  const archShape=(w,h)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w*.45);s.quadraticCurveTo(w*.4,h,0,h);s.quadraticCurveTo(-w*.4,h,-w/2,h-w*.45);s.closePath();return s;};
  const arch=(w,h,depth,m,x,y,z,p=root)=>place(keep(new T.ExtrudeGeometry(archShape(w,h),{depth,bevelEnabled:true,bevelThickness:.08,bevelSize:.09,bevelSegments:2,curveSegments:14})),m,x,y,z,p);
  const ring=(r,t,m,x,y,z,p=root)=>place(keep(new T.TorusGeometry(r,t,8,40)),m,x,y,z,p);
  function plane(w,h,m,x,y,z,p=root){const o=place(keep(new T.PlaneGeometry(w,h)),m,x,y,z,p);o.rotation.x=-Math.PI/2;return o;}
  const basic=(map,opacity=1)=>keep(new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const noDecor=[];
  sun.parent?.children.forEach(o=>{if(!o.isLight&&o.visible){o.visible=false;noDecor.push(o);}});
  scene.background=new T.Color(navy);scene.fog=new T.Fog(navy,67,125);
  const hemi=sun.parent?.children.find(o=>o.isHemisphereLight);
  if(hemi){hemi.color.set(0xe6dffb);hemi.groundColor.set(0x9a688b);hemi.intensity=1.72;}
  sun.color.set(0xffe4cf);sun.intensity=1.35;
  // Continuous floating cutaway shell; the four solid gameplay alcoves hold the giant props.
  box(2*edge+.35,.8,front-back+.32,.4,steel,0,-.62,mid,tray);
  box(2*edge+.45,.24,front-back+.42,.1,maple,0,-.19,mid,tray);
  plane(2*edge,front-back,floor,0,.012,mid,tray);
  plane(cell,cell*1.04,floor,exitX,.014,exitZ,tray);
  box(cell+.3,.74,cell+.36,.2,steel,exitX,-.48,exitZ);
  function segment(x1,z1,x2,z2,h){
    const length=Math.hypot(x2-x1,z2-z1),x=(x1+x2)/2,z=(z1+z2)/2;
    const g=group(x,0,z);g.rotation.y=-Math.atan2(z2-z1,x2-x1);
    box(length,h,.42,.14,lilac,0,h/2,0,g);
    box(length,.22,.62,.11,maple,0,h+.02,0,g);
    box(length,Math.min(h*.34,.68),.57,.14,mauve,0,.37,0,g);
    if(h>2.4)for(let i=1;i<Math.ceil(length/1.26);i++)box(.07,h*.58,.045,.018,0xceaccc,-length/2+i*(length/Math.ceil(length/1.26)),h*.65,.242,g);
  }
  segment(-edge,back,-cell/2,back,4.75);segment(cell/2,back,edge,back,4.75);
  segment(-edge,back,-edge,-7,3.5);segment(edge,back,edge,-7,3.5);
  segment(-edge,-7,-edge,front,1.03);segment(edge,-7,edge,front,1.03);
  segment(-edge,front,edge,front,.76);
  segment(-cell/2,back,-cell/2,exitZ-cell/2,2.9);segment(cell/2,back,cell/2,exitZ-cell/2,2.9);
  segment(-cell/2,exitZ-cell/2,cell/2,exitZ-cell/2,5.2);
  function flower(x,y,z,m,p=root){
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ell(x+Math.cos(a)*.155,y+Math.sin(a)*.155,z,.143,.143,.07,m,p);}
    ell(x,y,z+.06,.115,.115,.065,gold,p);
  }
  for(const [x,z,h] of [[-edge,back,4.8],[edge,back,4.8],[-edge,front,.85],[edge,front,.85],[-cell/2,back,4.8],[cell/2,back,4.8]]){
    const g=group(x,0,z);box(.77,h,.77,.15,honey,0,h/2,0,g);box(1.13,.27,1.09,.13,maple,0,h,0,g);
    if(h>1)flower(0,h-.24,.42,biscuit,g);
  }
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.48:1;starShape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}starShape.closePath();
  const starGeo=keep(new T.ExtrudeGeometry(starShape,{depth:.16,bevelEnabled:true,bevelSegments:2,bevelSize:.10,bevelThickness:.06,curveSegments:4}));
  function star(x,y,z,s,m,p=root,flat=false){const o=place(starGeo,m,x,y,z,p);o.scale.setScalar(s);if(flat)o.rotation.x=-Math.PI/2;return o;}
  // Pattens and a tiny bunting strand echo the handmade details in the style frame.
  const bunting=group(-edge+.34,3.14,-12.6);bunting.rotation.y=Math.PI/2;
  for(let i=0;i<4;i++){
    const a=new T.Shape();a.moveTo(-.26,0);a.lineTo(.26,0);a.lineTo(.035,-.55);a.closePath();
    const f=place(keep(new T.ExtrudeGeometry(a,{depth:.035,bevelEnabled:true,bevelSize:.021,bevelThickness:.018,bevelSegments:2})),fabric([rose,mint,gold,lilac][i]),(i-1.5)*.62,-.16*Math.sin(i*Math.PI/3),0,bunting);f.rotation.z=(i-1.5)*.08;
  }
  // Round window seated into the partition. Open drapes use a rounded, scalloped silhouette.
  const windowG=group(-7.2,2.75,back+.31);
  const nightWindow=texture(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#392756');g.addColorStop(1,'#a885bd');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<32;i++){const x=rand()*w,y=rand()*h;c.fillStyle=i%5===0?'#ffe5bd':'#fff6edb8';c.beginPath();c.arc(x,y,i%5===0?2.3:1,0,7);c.fill();}
    c.fillStyle='#fee6c3';c.beginPath();c.arc(153,86,27,0,7);c.fill();
  });
  place(keep(new T.CircleGeometry(1.45,48)),keep(new T.MeshBasicMaterial({map:nightWindow,toneMapped:false})),0,0,0,windowG);
  ring(1.51,.15,maple,0,0,.13,windowG);ring(1.36,.045,biscuit,0,0,.15,windowG);
  box(.11,2.83,.12,.05,honey,0,0,.14,windowG);box(2.82,.11,.12,.05,honey,0,0,.14,windowG);
  box(4.4,.15,.25,.07,maple,0,1.79,.35,windowG);
  for(const side of [-1,1]){
    const s=new T.Shape();s.moveTo(.5,1.75);s.lineTo(1.98,1.75);s.bezierCurveTo(1.83,.85,1.72,.34,1.61,-.2);s.quadraticCurveTo(1.72,-.97,1.98,-1.44);s.bezierCurveTo(1.58,-1.67,1.13,-1.64,.94,-1.44);s.quadraticCurveTo(1.26,-.84,1.26,-.28);s.quadraticCurveTo(.84,.42,.5,1.75);s.closePath();
    const d=place(keep(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:3,curveSegments:12})),fabric(rose),0,0,.33,windowG);d.scale.x=side;
    ell(side*1.43,-.37,.62,.29,.08,.09,gold,windowG);
    ell(side*2.16,1.79,.37,.14,.13,.13,gold,windowG);
  }
  // Arched exit with graduated trim and a restrained warm opening.
  const door=group(exitX,0,exitZ-cell/2+.33);
  arch(3.65,4.6,.33,0x956040,0,.06,0,door);
  arch(3.18,4.26,.27,maple,0,.12,.26,door);
  arch(2.84,3.99,.18,0xba8151,0,.18,.47,door);
  arch(2.59,3.76,.10,honey,0,.25,.58,door);
  box(2.82,.14,.86,.07,0xffd883,0,.07,.68,door);
  for(const x of [-.85,-.43,0,.43,.85])box(.045,2.8,.05,.017,0xa96d46,x,1.62,.72,door);
  box(2.27,.12,.12,.045,maple,0,1.08,.77,door);
  flower(0,2.93,.74,biscuit,door);
  ell(.93,1.7,.81,.16,.16,.14,gold,door);
  // Bed: puffed patchwork, piping, legs and cloud pillow.
  const bed=group(-3*cell,0,-3*cell+.02);
  for(const x of [-1.73,1.73])for(const z of [-1.83,1.83]){box(.28,1.28,.28,.11,honey,x,.64,z,bed);ell(x,1.31,z,.22,.23,.22,maple,bed);}
  box(3.45,.54,3.82,.24,honey,0,.52,0,bed);
  arch(3.1,1.37,.22,maple,0,.63,-1.88,bed);
  flower(0,1.55,-1.58,biscuit,bed);
  box(3.23,.46,3.56,.26,fabric(cream),0,.98,.02,bed);
  const patch=[0xd9a1b0,0xac89b5,0xe3b997,0xc597bb,0xf1c6b5,0xbb98bf];
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)box(1.1,.33,.81,.15,fabric(patch[(x+2*y)%patch.length]),(x-1)*1.06,1.29,.08+y*.77,bed);
  box(3.18,.30,.37,.14,fabric(cream),0,1.43,-.34,bed);
  star(-1.05,1.50,1.44,.33,gold,bed,true);
  for(const [x,y,w,h] of [[-.87,1.45,.49,.34],[-.36,1.52,.59,.43],[.28,1.51,.62,.40],[.84,1.45,.47,.33]])ell(x,y,-1.06,w,h,.49,fabric(cream),bed);
  for(const side of [-1,1]){ell(side*.32,1.58,-.63,.11,.025,.025,ink,bed);ell(side*.55,1.47,-.66,.12,.055,.025,peach,bed);}
  // Wardrobe: carved crown, visible recess and hinged doors.
  const ward=group(3*cell,0,-3*cell-.38);ward.rotation.y=-.19;
  arch(3.66,4.42,2.02,lilac,0,.25,-1.05,ward);arch(3.55,4.24,.15,mauve,0,.34,1.02,ward);
  arch(3.15,3.90,.12,0x4c3053,0,.43,1.19,ward);
  for(const side of [-1,1]){
    const panel=group(side*1.48,.42,1.34,ward);panel.rotation.y=side*.18;
    arch(1.39,3.62,.16,peach,-side*.66,0,0,panel);arch(1.03,3.21,.06,0xc595ad,-side*.66,.17,.22,panel);
    ell(-side*1.12,1.61,.24,.105,.105,.11,gold,panel);
    ell(side*1.35,.16,.72,.22,.24,.24,maple,ward);
  }
  const blushGlow=keep(new T.MeshBasicMaterial({color:0xffc870,toneMapped:false}));
  ell(-.12,2.57,1.42,.08,.072,.035,blushGlow,ward);ell(.13,2.59,1.42,.072,.068,.035,blushGlow,ward);
  flower(0,4.24,1.25,biscuit,ward);
  // Bookcase and small desk in the two side alcoves. Both faces point softly toward play.
  const bookcase=group(-3*cell-.12,0,cell);bookcase.rotation.y=.74;
  arch(3.45,4.57,1.5,honey,0,.21,-.73,bookcase);
  arch(2.98,4.18,.1,0x9e6b57,0,.33,.86,bookcase);
  for(const y of [.41,1.42,2.45,3.39])box(3.02,.13,1.03,.07,maple,0,y,1.00,bookcase);
  const volumes=[mint,rose,lilac,maple,peach];
  for(let i=0;i<8;i++){const x=-1.19+i*.324, h=.64+(i%3)*.11;const v=box(.23,h,.51,.058,volumes[i%5],x,1.5+h/2,1.19,bookcase);v.rotation.z=(i%4===0)?.1:0;box(.15,.07,.054,.019,biscuit,x,1.67,1.47,bookcase);}
  for(const [x,c] of [[-.7,peach],[.59,mint]]){box(.81,.59,.62,.18,c,x,.78,1.23,bookcase);box(.86,.15,.66,.08,biscuit,x,1.035,1.23,bookcase);}
  ell(-.51,2.80,1.26,.37,.35,.28,fabric(peach),bookcase);ell(-.51,3.17,1.28,.27,.25,.22,fabric(peach),bookcase);
  for(const k of [-1,1]){ell(-.51+k*.12,3.47,1.25,.1,.24,.095,fabric(peach),bookcase);ell(-.51+k*.09,3.20,1.48,.037,.043,.022,ink,bookcase);}
  ell(.60,2.83,1.23,.38,.39,.32,fabric(lilac),bookcase);ell(.6,2.78,1.46,.24,.27,.12,fabric(cream),bookcase);ell(.60,2.98,1.54,.10,.055,.07,gold,bookcase);
  star(.25,3.79,1.27,.34,gold,bookcase);
  for(let i=0;i<10;i++){const x=-1.49+Math.sin(i*1.8)*.19;const v=ell(x,4.25-i*.25,1.18,.235,.125,.068,i%2?mint:0x718b5b,bookcase);v.rotation.z=i%2?.52:-.55;}
  const desk=group(3*cell+.14,0,cell);desk.rotation.y=-.77;
  box(3.61,.22,1.86,.12,maple,0,1.65,0,desk);
  box(3.50,.38,1.70,.13,honey,0,1.43,0,desk);
  for(const x of [-1.53,1.53])for(const z of [-.66,.66])box(.21,1.45,.23,.1,0xac754b,x,.72,z,desk);
  for(const x of [-1.04,.98]){box(1.15,.23,.08,.04,maple,x,1.47,.91,desk);ell(x,1.47,1,.08,.065,.045,gold,desk);}
  box(3.55,1.04,.13,.07,lilac,0,2.10,-.87,desk);
  for(let i=0;i<3;i++){const p=box(.41,.46,.045,.02,[gold,peach,mint][i],-.1+.54*i,2.26,-.79,desk);p.rotation.z=(i-1)*.13;}
  for(let i=0;i<4;i++){const c=box(1.02,.17,.64,.07,volumes[i],.86,1.86+i*.17,.14,desk);c.rotation.y=(i-1)*.06; box(.82,.07,.04,.016,cream,.86,1.86+i*.17,.47,desk);}
  const moonShape=new T.Shape();moonShape.moveTo(.21,.55);moonShape.bezierCurveTo(-.50,.70,-.74,-.43,-.08,-.56);moonShape.bezierCurveTo(.27,-.65,.53,-.46,.61,-.22);moonShape.bezierCurveTo(.14,-.37,-.13,-.06,.21,.55);moonShape.closePath();
  box(.65,.14,.6,.08,rose,-1.10,1.82,-.12,desk);
  box(.11,.54,.12,.05,gold,-1.10,2.13,-.12,desk);
  place(keep(new T.ExtrudeGeometry(moonShape,{depth:.16,bevelEnabled:true,bevelThickness:.075,bevelSize:.075,bevelSegments:3,curveSegments:16})),blushGlow,-1.03,2.71,-.17,desk);
  const chair=group(-.23,0,1.22,desk);chair.rotation.y=.1;
  arch(1.12,1.60,.14,maple,0,.45,.49,chair);flower(0,1.75,.69,peach,chair);
  box(1.17,.23,.9,.12,fabric(lilac),0,.9,0,chair);
  for(const x of [-.42,.42])for(const z of [-.28,.30])box(.11,.79,.12,.05,honey,x,.39,z,chair);
  // Felt rug is physically on the floor and large enough to read above combat texture.
  const felt=texture(512,512,(c,w)=>{
    const m=w/2; c.clearRect(0,0,w,w);c.save();c.beginPath();c.arc(m,m,247,0,7);c.clip();
    c.fillStyle='#a883b2';c.fillRect(0,0,w,w);
    for(let i=0;i<4700;i++){c.fillStyle=i%2?'#5b3b781f':'#f0d9ee27';c.fillRect(rand()*w,rand()*w,2+rand()*5,1+rand()*3);}
    c.lineWidth=5;c.strokeStyle='#edca9a';c.setLineDash([13,9]);c.beginPath();c.arc(m,m,222,0,7);c.stroke();c.setLineDash([]);
    c.fillStyle='#edc679';c.strokeStyle='#bd864b';c.lineWidth=4;c.beginPath();c.moveTo(281,153);c.bezierCurveTo(184,131,143,239,184,309);c.bezierCurveTo(226,372,320,356,349,294);c.bezierCurveTo(273,313,232,233,281,153); c.fill();c.stroke();
    c.strokeStyle='#674351';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(198,262);c.quadraticCurveTo(206,274,218,262);c.stroke();
    c.fillStyle='#dd8f9b';c.beginPath();c.ellipse(213,289,12,7,-.3,0,7);c.fill();c.restore();
  });
  plane(11.7,11.7,basic(felt),0,.057,1.8).renderOrder=3;
  const blot=(color)=>texture(96,96,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,color);q.addColorStop(.32,color);q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,w,w);});
  const shadow=basic(blot('#42284b91'));
  for(const [obj,w,l] of [[bed,5,5.1],[ward,5,4.8],[bookcase,4.9,4.0],[desk,5.4,5.2]])plane(w,l,shadow,obj.position.x,.030,obj.position.z).renderOrder=1;
  const wallShade=basic(texture(96,32,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5b39554f');g.addColorStop(1,'#5b395500');c.fillStyle=g;c.fillRect(0,0,w,h);}));
  for(const x of [-edge+.55,edge-.55]){const a=plane(front-back,1.1,wallShade,x,.028,mid);a.rotation.z=x<0?-Math.PI/2:Math.PI/2;a.renderOrder=1;}
  const wash=basic(blot('#ffc7777b'));plane(8.5,10.5,wash,0,.038,exitZ+3.8).renderOrder=2;plane(6.7,6.7,wash,desk.position.x-1.3,.036,desk.position.z).renderOrder=2;
  if(hasShadows)for(const [x,y,z,k] of [[0,2.1,exitZ+1.7,25],[desk.position.x-.6,2.85,desk.position.z,16]]){
    const l=new T.PointLight(0xffba76,k,12,1.6);l.position.set(x,y,z);root.add(l);
  }
  // Background points are batched; cloud sprites drift slowly under a reduced-motion guard.
  const positions=[], colors=[];
  for(let i=0;i<680;i++){const a=rand()*6.283,r=24+rand()*65;positions.push(r*Math.cos(a),-5.2+rand()*4.8,r*Math.sin(a)+3);const c=new T.Color(i%9===0?0xffdca8:i%2?0xe3c5f4:0x8a69ab);colors.push(c.r,c.g,c.b);}
  const st=keep(new T.BufferGeometry());st.setAttribute('position',new T.Float32BufferAttribute(positions,3));st.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  root.add(new T.Points(st,keep(new T.PointsMaterial({vertexColors:true,size:.12,transparent:true,opacity:.82,fog:false,depthWrite:false}))));
  const cloudMat=keep(new T.SpriteMaterial({map:blot('#c592c867'),transparent:true,depthWrite:false,opacity:.52,fog:false}));
  const clouds=[];
  for(const [x,z,w,h] of [[-24,10,21,11],[20,21,22,14],[4,-27,29,11],[-28,-19,24,12],[29,-15,29,13],[-19,30,32,10]]){
    const s=new T.Sprite(cloudMat);s.position.set(x,-5,z);s.scale.set(w,h,1);root.add(s);clouds.push([s,x]);
  }
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;let elapsed=0;
  return {group:root,update(dt=0){if(calm)return;elapsed+=dt;clouds.forEach(([s,x],i)=>{s.position.x=x+Math.sin(elapsed*.11+i)*1.1;});},dispose(){root.removeFromParent();owned.forEach(o=>o.dispose());noDecor.forEach(o=>{o.visible=true;});}};
}
