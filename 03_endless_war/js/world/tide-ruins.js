import { refineProp } from './prop-detail.js';
// Turned stone, chased bronze, lamps and timberwork. Instances never enter the collision map.
import * as THREE from 'three';
import { SCREEN } from '../combat/screen-light.js';
import { randomStream } from './tide-surface.js';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';

export function ruins(sys,{keep,mesh,root,clock,plane,art,station,waves}) {
  const {map}=sys.s, temple=!!art, rand=randomStream(226);
  const groups=new Map();
  const glow=keep(new THREE.RingGeometry(.57,.615,32).rotateX(-Math.PI/2));
  const locator=mesh(glow,keep(new THREE.MeshBasicMaterial({color:0xffdf8a,...SCREEN,opacity:.76})),0,.094,0);
  const fill=new THREE.PointLight(0xffedc6,5,4);
  root.add(fill);
  const lathe=(points,edges=16)=>keep(new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),edges));
  const base=lathe([[0,0],[1,0],[1,.13],[.91,.18],[.92,.26],[.8,.3],[.77,.5],[.86,.56],[.79,.65],[0,.65]],12);
  const column=lathe([[.82,0],[.82,.12],[.7,.16],[.7,.24],[.75,.27],[.68,.32],[.61,2.5],[.68,2.56],[.72,2.64],[.83,2.71],[.83,2.91],[0,2.91]],12);
  const band=lathe([[.86,0],[.98,.035],[1,.08],[.94,.11],[.94,.21],[1,.23],[.98,.29],[.86,.3]],16);
  const cap=lathe([[0,0],[.16,.01],[.1,.68],[.56,.7],[.5,.91],[.28,1.11],[0,1.16]],7);
  const box=keep(new THREE.BoxGeometry());
  const leaf=keep(new THREE.OctahedronGeometry(1));
  const crystal=keep(new THREE.IcosahedronGeometry(1,0));
  const stone=keep(new THREE.MeshStandardMaterial({roughness:.68,metalness:.15}));
  if(art) {
    const relief=keep(art.clone());
    relief.repeat.set(.15,.23); relief.offset.set(.21,.38);
    stone.map=relief; stone.bumpMap=relief; stone.bumpScale=.038;
    stone.color.setScalar(5);
  }
  const gild=keep(new THREE.MeshStandardMaterial({roughness:.32,metalness:.32}));
  const light=keep(new THREE.MeshBasicMaterial());
  const metal=0xe7b86e, antique=0x966433, slate=temple?0x376067:0x345077;
  function add(geo,mat,color,x,y,z,w,h,d,yaw=0,lean=0) {
    const key=geo.id+'-'+mat.id;
    if(!groups.has(key)) groups.set(key,{geo,mat,items:[]});
    const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,yaw,lean,'YXZ'));
    m.scale(new THREE.Vector3(w,h,d));m.setPosition(x,y,z);
    groups.get(key).items.push([m,color]);
  }
  function trim(x,y,z,r,h=1){
    add(band,gild,metal,x,y,z,r,h,r);
    for(let j=0;j<10;j++) {
      const a=j*Math.PI/5;
      add(box,gild,j%5?antique:0x73cfbe,x+Math.sin(a)*r*.96,y+.16*h,z+Math.cos(a)*r*.96,.11*r,.116*h,.055,a,.785);
    }
  }
  const warm=temple?0x8ffcff:0xffd383;
  function plant(x,y,z,s) {
    for(let i=0;i<5;i++){
      const t=rand()*6.28,k=s*(.21+rand()*.47);
      add(cap,light,i%2?0x42b6c3:warm,x+.42*Math.cos(t),y,z+.46*Math.sin(t),k*.47,k,k*.47,t,rand()*.4);
    }
  }
  function pier(x,z,h,r) {
    add(base,stone,slate,x,-.28,z,r*1.27,1.28,r*1.27);
    add(column,stone,slate,x,.48,z,r,h,r);
    trim(x,.16,z,r*1.16,.6);trim(x,.58,z,r*.85);
    trim(x,.48+2.54*h,z,r*.82);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      add(box,stone,i%2?0x314653:0x527578,x+Math.sin(a)*r*.64,.46+h*1.45,z+Math.cos(a)*r*.64,.082,2.1*h,.056,a);
    }
    if(temple){
      for(let j=0;j<23;j++){
        const a=rand()*6.28,b=rand(),u=x+Math.cos(a)*r*.79,v=z+Math.sin(a)*r*.79;
        add(leaf,stone,j%3?0x9bb167:0xbd3f28,u,.45+2.88*h-b*b*h,v,.09,.12+rand()*.33,.14,a,rand());
      }
      plant(x,.04,z+r,1.1);
    } else {
      add(crystal,light,warm,x,.6+2.91*h,z,.23,.35,.23);
    }
  }
  const walk=(x,z,margin)=>map.walk.some(q=>x>=q.x0-margin&&x<=q.x1+margin&&z>=q.z0-margin&&z<=q.z1+margin);
  // Crossings have fixed bollards and ropes. Link gaps remain open.
  let beacon;
  if(!temple) {
    const spar=lathe([[.86,0],[.96,.08],[.89,.21],[.76,.25],[.72,1.75],[.98,1.81],[1,1.96],[.76,2],[0,2]],12);
    const lens=lathe([[0,0],[.5,.03],[.88,.24],[1,.65],[.84,.94],[.5,1.1],[0,1.1]],12);
    for(const r of map.rooms) {
      if(!['start','harbor','market','boathouse','lighthouse','sluice'].includes(r.id)) continue;
      for(const side of [-1,1]) {
        const z=(side===1?r.z1:r.z0)+.52*side;
        let last=null;
        const count=Math.ceil(r.w/2.55);
        for(let j=0;j<=count;j++) {
          const x=r.x0+.36+(r.w-.72)*j/count;
          if(walk(x,z,.46)){last=null;continue;}
          const height=side>0?1.36:1.84;
          add(spar,stone,0x603d2b,x,-1,z,.28,height/2,.28);
          for(let k=0;k<3;k++) add(band,gild,k===2?metal:antique,x,height-1.4+k*.11,z,.235,.28,.235);
          if(j%2===0 && side<0) {
            add(lens,light,0xffbe61,x,.83,z,.175,.37,.175);
            add(base,gild,antique,x,1.19,z,.23,.24,.23);
            add(base,gild,metal,x,.77,z,.22,.16,.22);
          }
          if(last!==null&&!walk((x+last)/2,z,.45)){
            const dx=(x-last)/7;
            for(let k=0;k<7;k++){
              const u=(k+.5)/7;
              add(box,stone,0xc8965d,last+dx*(k+.5),height-1.23-.27*Math.sin(u*Math.PI),z,dx*1.12,.064,.064,0,-.85*Math.cos(u*Math.PI)/(x-last));
            }
          }
          last=x;
        }
      }
    }
    // Twelve-sided lamp chamber at the actual defence site.
    const r=map.byId.lighthouse;
    const x=r.cx-.96,z=r.z0-2.2;
    const tower=lathe([[1.78,0],[1.66,.8],[1.54,.96],[1.15,4.31],[1.45,4.65],[1.52,4.8],[0,4.8]],18);
    add(tower,stone,0xa4b2af,x,-.94,z,1,1,1);
    for(let j=0;j<3;j++)trim(x,.36+j*1.55,z,1.55-.136*j);
    add(base,gild,antique,x,3.56,z,1.54,.78,1.54);
    add(lens,light,0xffdf94,x,4.02,z,.91,1.41,.91);
    for(let j=0;j<10;j++)add(box,stone,0x142332,x+1.08*Math.sin(.628*j),4.8,z+1.08*Math.cos(.628*j),.11,1.76,.11);
    add(base,gild,metal,x,5.66,z,1.54,.61,1.54);
    const dome=lathe([[1.65,0],[1.39,.19],[.75,.78],[.12,.91],[0,1.42]]);
    add(dome,stone,0x267d7f,x,5.94,z,1,1,1);
    const beam=keep(new THREE.ConeGeometry(1.88,11,24,1,true).rotateZ(Math.PI/2).translate(5.5,0,0));
    const beamMat=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:'varying float fade;void main(){fade=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying float fade;void main(){gl_FragColor=vec4(1.,.81,.43,.3*fade*fade);}'}));
    beacon=mesh(beam,beamMat,x,4.81,z);
  }
  // The boss court lies directly behind the rest stop in plan. The old wide
  // painted backdrop cut through the party there. Recess the image inside
  // its room's width and feather it into the water before the approach.
  const backdrops=[];
  const upright=keep(new THREE.PlaneGeometry(1,1,12,6));
  const tintEdge=[];
  for(let i=0;i<upright.attributes.uv.count;i++){
    const uv=upright.attributes.uv,u=uv.getX(i),v=uv.getY(i);
    tintEdge.push(1,1,1,Math.min(1,5*u,5*(1-u),6*v,5*(1-v)));
  }
  upright.setAttribute('color',new THREE.Float32BufferAttribute(tintEdge,4));
  for (const r of map.rooms) {
    if (temple && (r.id==='start'||r.id==='boss'||r.id==='eliteroom'||r.id==='coral')) {
      const length=r.w-.6, span=length/3;
      const rear=keep(new THREE.MeshBasicMaterial({map:station,transparent:true,vertexColors:true,depthWrite:false}));
      const wall=mesh(upright,rear,r.cx,span*.27-.17,r.z0-span*.45-.7,length,span,1);
      wall.rotation.x=-.79;wall.renderOrder=-6;
      wall.name='CourtBackdrop_'+r.id;
      backdrops.push({wall,r});
    }
    for(const side of [-1,1]) {
      const x=side<0?r.x0-1:r.x1+1;
      for(let z=r.z0+.6;z<r.z1;z+=temple?5.7:9.2) {
        if(walk(x,z,.86))continue;
        pier(x,z,(temple?.76:.32)+rand()*(temple?1:.24),.9+rand()*.22);
      }
    }
    if(!temple) continue;
    // The two reef fans take the place of the north pylons at the altar.
    if(r.id!=='rest') for(let x=r.x0+1.5;x<r.x1-.9;x+=5.1) {
      if(!walk(x,r.z0-1.05,.96))pier(x,r.z0-1.05,.42+rand()*.55,.9);
    }
    for(let i=0;i<Math.floor(r.w*1.5);i++) {
      const a=rand()*Math.PI*2, d=.32+rand()*.163;
      const x=r.cx+r.w*d*Math.cos(a),z=r.cz+r.h*d*Math.sin(a);
      for(let j=-2;j<=2;j++) {
        const yaw=a+j*.67;
        add(leaf,light,j%2?0xbb5236:0x973427,x+.086*Math.sin(yaw),.061,z+.086*Math.cos(yaw),.046,.009,.118,yaw);
      }
    }
  }
  // A few low, distinct silhouettes outside the playable hull. Keep the gold floor
  // language and water shaders. No colliders on the outboard furnishings.
  const landmarks=[];
  root.userData.landmarks=landmarks;
  function roomProp(id, kind, placements, radius, depth) {
    const r=map.byId[id]; if(!r)return;
    let count=0;
    for(const [side,t] of placements){
      const edge=side==='N'||side==='S';
      const x=edge?r.x0+r.w*t:side==='W'?r.x0-radius-.72:r.x1+radius+.72;
      const z=edge?(side==='N'?r.z0-depth-.72:r.z1+depth+.72):r.z0+r.h*t;
      if(map.walk.some(q=>x+radius>q.x0-.52&&x-radius<q.x1+.52&&z+depth>q.z0-.52&&z-depth<q.z1+.52))continue;
      landmarks.push({id,side,x,z,radius,depth});
      kind(x,z,count++);
      if(count===2)break;
    }
  }
  const timber=0x75523d, wetWood=0x443830, iron=0x243844, canvas=0xa78157;
  const block=(col,x,y,z,w,h,d,yaw=0,lean=0)=>add(box,stone,col,x,y,z,w,h,d,yaw,lean);
  function rack(x,z,i){
    block(wetWood,x,-.42,z,2.96,.63,1.94);
    for(const sign of [-1,1]){
      block(timber,x+sign*1.08,1.04,z,.18,2.71,.18);
      block(wetWood,x+sign*.7,-.16,z+.18,.76,.76,.8);
      for(const dx of [-.27,.27])block(canvas,x+sign*.7+dx,-.09,z+.61,.079,.76,.058);
    }
    block(timber,x,2.34,z,2.48,.19,.17);
    const hues=[0x3f6165,0x517977,0x607c72];
    for(let j=0;j<7;j++){
      const dz=-.9+j*.195, height=2.47+(3-Math.abs(3-j))*.075;
      block(hues[(j+i)%3],x,height,z+dz,2.58,.104,.205,0,i?.045:-.045);
      if(j%2===0)for(const e of [-1,1])block(0x927451,x+e*1.18,height+.085,z+dz,.073,.045,.182);
    }
    block(0x7f6545,x,2.35,z+.28,2.6,.23,.28);
    add(crystal,light,0xffc16d,x+1.05,2.14,z+.1,.12,.19,.12);
  }
  // Woven flax on the gathered net, or the longitudinal ridges and pale
  // polyps of a sea fan. Each level owns one small, tileable colour map.
  function detailMaterial(net) {
    const n=128, data=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const k=4*(x+y*n), a=(x+y)%32, b=(x-y+n)%32;
      const knot=a<6&&b<6;
      const c=net ? (knot?255:Math.min(a,b)<3?229:148)
        : (knot?255:181+26*Math.sin(x*Math.PI/8)+17*Math.cos(y*Math.PI/16));
      data[k]=data[k+1]=data[k+2]=c;
      data[k+3]=net&&Math.min(a,b)>5?0:255;
    }
    const tex=keep(new THREE.DataTexture(data,n,n));
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(net?3:1,1);
    tex.generateMipmaps=true; tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.magFilter=THREE.LinearFilter; tex.anisotropy=4; tex.needsUpdate=true;
    return keep(new THREE.MeshStandardMaterial({map:tex, roughness:.74,
      side:net?THREE.DoubleSide:THREE.FrontSide,alphaTest:net ? .3 : 0}));
  }

  // One raised auction stall between the two northern bridge approaches.
  // The long arm leans toward the suspended pan, opposite the sliding weight.
  let cedar;
  function auction(x,z){
    cedar=keep(new THREE.MeshStandardMaterial());
    const plank=(dx,y,dz,w,h,d,tint=0xffdda0,tilt=0)=>add(box,cedar,tint,x+dx,y,z+dz,w,h,d,0,tilt);
    plank(0,-.19,0,3.76,.74,1.98);
    for(const side of [-1,1]){
      plank(1.72*side,.77,-.49,.19,3.15,.21);
      plank(side*1.44,1.88,-.5,.12,.85,.16,0xf1bd82,side*-.8);
      add(band,gild,metal,x+1.72*side,2.27,z-.49,.17,.62,.17);
    }
    plank(0,2.33,-.49,3.75,.16,.2);
    for(let i=-5;i<=5;i++) {
      const dx=i*.34,tint=i%2?0x249497:0xffcc76;
      add(box,gild,tint,x+dx,2.49,z-.6,.342,.1,.76);
      add(box,gild,tint,x+dx,2.34,z-.22,.338,.26,.08);
    }
    const net=lathe([[.08,0],[.36,.13],[.49,.4],[.38,.73],[.16,1.06],[.09,1.28],[.21,1.42]],16);
    add(box,gild,metal,x-1.12,2.235,z-.075,.093,.083,.33);
    add(net,detailMaterial(true),0x96eee1,x-1.12,.83,z+.01,1,1,1);
    for(const [y,r] of [[1.04,.4],[1.9,.19],[2.15,.17]])
      add(band,gild,metal,x-1.12,y,z+.01,r,.32,r);
    for(let j=-2;j<=2;j++)
      add(crystal,light,j%2?0xff722d:0xffdd91,x-1.12+.39*Math.sin(j*.68),1.08,z+.39*Math.cos(j*.68),.075,.088,.075);

    // Bronze steelyard with notches, two hanging cables and a turned dish.
    const brass=(dx,y,w,h,angle=0)=>add(box,gild,0xffda80,x+dx,y,z+.39,w,h,.074,0,angle);
    plank(.49,1.59,.39,.13,2.78,.13);
    brass(.45,2.04,2.44,.115,.18);
    for(let j=0;j<6;j++)add(box,gild,iron,x-.56+.13*j,1.86+.024*j,z+.39,.026,.13,.09,0,.18);
    add(base,gild,antique,x-.48,1.4,z+.39,.22,.68,.22);
    brass(-.48,1.8,.06,.36);
    for(const sign of [-1,1])brass(1.16+.23*sign,1.65,.039,1.12,sign*.42);
    const pan=lathe([[0,0],[.24,.01],[.46,.105],[.52,.19],[.55,.22],[.54,.27],[.47,.24],[.36,.13],[0,.075]]);
    add(pan,gild,0xffca65,x+1.16,.89,z+.39,1,1,1);
    add(band,gild,metal,x+.49,2.89,z+.39,.17,.48,.17);
    for(const dx of [-1.15,-.11]) {
      plank(dx,.25,.54,.98,.14,.78);
      for(const side of [-1,1]) {
        plank(dx,.47,.54+side*.36,.98,.44,.07);
        plank(dx+side*.46,.47,.54,.07,.44,.73);
        add(box,gild,metal,x+dx+side*.39,.48,z+.94,.06,.47,.045);
      }
      for(let j=-1;j<=1;j++) {
        const dz=.54+j*.195;
        add(leaf,light,j?0x93d0db:0xff8b67,x+dx+.08,.66,z+dz,.31,.12,.1,.09);
        add(leaf,light,0xb4f7ed,x+dx-.24,.67,z+dz,.093,.045,.107,.09);
      }
    }
  }

  // A tapered, branching fan on either side of the entrance. Growth runs
  // parallel to the rail so even the tips stay entirely outside the deck.
  let sprays;
  function altar(){
    const twig=keep(new THREE.CylinderGeometry(.62,1,1,7)), enamel=detailMaterial(false);
    const sources=[];
    function fan(x,z,i){
      sources.push([x,z]);
      add(base,stone,slate,x,-.52,z,1.31,1.05,.47);
      const rng=randomStream(121+i*390);
      function branch(dx,y,a,len,w,depth){
        const vx=-Math.sin(a)*len,vy=Math.cos(a)*len;
        const tint=[0xffc680,0xff8756,0xf54939,0xbf3443][depth];
        add(twig,enamel,tint,x+dx+vx*.5,y+vy*.5,z+depth*.028,w,len+w*.5,w,0,a);
        if(depth){
          for(const d of [-1,1])branch(dx+vx,y+vy,.75*a+d*(.25+.16*rng()),len*.73,w*.68,depth-1);
        }else{
          add(crystal,light,0xffb378,x+dx+vx,y+vy,z,.046,.064,.046);
        }
      }
      for(let k=-2;k<=2;k++)branch(k*.082,.04,k*.55+.12*rng(),.83-.087*Math.abs(k),.128,3);
    }
    roomProp('rest',fan,[['N',.19],['N',.81]],1.56,.46);
    if(!sources.length)return;
    const pearl=keep(new THREE.ShaderMaterial({
      ...SCREEN,uniforms:{sea:{value:waves}},
      vertexShader:`varying vec3 v;
        void main(){v=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 v;uniform sampler2D sea;
        void main(){vec3 n=normalize(v);float edge=pow(1.-max(n.z,0.),1.5);
          float glint=pow(max(0.,dot(n,normalize(vec3(-.44,.62,.69)))),17.);
          vec3 tint=vec3(.34,.85,1.)+texture2D(sea,.5+.34*n.xy).rgb*.23;
          gl_FragColor=vec4(tint*(edge*.98+.08)+glint,1.);}`
    }));
    const beads=keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1,10,8)),pearl,12*sources.length));
    beads.name='AltarBubbles';beads.frustumCulled=false;beads.renderOrder=2;root.add(beads);
    const mat=new THREE.Matrix4();
    sprays=()=>{
      const hero=sys.s.g.party.active;
      beads.visible=Math.abs(hero.z-sources[0][1])<25&&Math.abs(hero.x-sources[0][0])<22;
      if(!beads.visible)return;
      for(let j=0;j<beads.count;j++){
        const [x,z]=sources[j%sources.length],t=(j*.38197+clock.value*(.21+.037*(j%4)))%1;
        const size=(.064+.026*(j%5))*Math.max(.01,Math.min(1,6*t,6*(1-t)));
        const dx=Math.sin(j*17)*.98+.15*Math.cos(8*t+j);
        beads.setMatrixAt(j,mat.makeScale(size,size,size).setPosition(x+dx,.32+3.25*t,z+.24));
      }
      beads.instanceMatrix.needsUpdate=true;
    };
  }

  function signFrame(x,z,i){
    block(iron,x,-.43,z,3.7,.63,1.8);
    for(const j of [-1,1])block(iron,x+j*1.26,.7,z,.21,2.1,.26);
    block(iron,x,1.87,z,3.14,.86,.2,0,i?.12:-.12);
    block(wetWood,x-.94,1.83,z+.12,.96,.5,.07,0,i?.12:-.12);
    add(box,light,0x71bbc8,x+.45,1.7,z+.13,1.23,.04,.05,0,i?.12:-.12);
    add(box,light,0xd88957,x+.86,2.06,z+.13,.88,.055,.05,0,i?.12:-.12);
  }
  function rubble(x,z,i){
    const col=temple?0x4c6665:0x52606b;
    block(col,x,-.48,z,3.95,.68,2.3);
    block(col,x-1.17,.49,z-.35,.51,1.81,.51,0,-.18);
    block(col,x+1.04,.23,z-.6,.55,1.38,.58,0,.24);
    block(temple?0x595948:iron,x+.1,.51,z-.52,2.29,.29,.38,0,i?.54:-.51);
    for(let j=0;j<4;j++)block(j%2?iron:col,x-1.24+j*.8,-.01,z+.57,.46,.41+j*.06,.57,j*.51,(j-1)*.1);
    if(temple){plant(x-.78,.06,z+.56,1.06);plant(x+1,.07,z-.57,.81);}
  }
  function coral(x,z,i){
    add(base,stone,0x446363,x,-.54,z,1.4,.83,1.4);
    const tips=[[-.62,.31,-.22,-.56],[-.29,.30,.34,.22],[.03,.52,.05,-.1],[.45,.46,-.32,.51],[.71,.21,.25,.55]];
    for(const [dx,y,dz,angle] of tips){
      const s=1.16+Math.abs(dx)*.32;
      add(cap,gild,i?0x69baa0:0xc57b64,x+dx,y-.37,z+dz,.43,s*1.28,.44,dx*2,angle);
      add(cap,gild,i?0x4f9b8a:0xe68e70,x+dx-.18,y+.04,z+dz,.32,s*.85,.38,dx*2,-angle-.46);
      add(crystal,light,i?0x6dcfc0:0xea9a78,x+dx+.21,y+.6,z+dz,.12,.16,.12);
    }
  }
  if(temple){
    altar();
    roomProp('coral',coral,[['W',.42],['N',.69],['S',.35],['E',.37]],1.46,1.46);
    roomProp('village',rubble,[['N',.22],['E',.61],['W',.59],['S',.29]],2.0,1.23);
  }else{
    roomProp('billboard',signFrame,[['E',.43],['N',.29],['W',.74]],1.9,.96);
    roomProp('collapse',rubble,[['S',.28],['N',.31],['E',.63],['W',.73]],2.01,1.21);
    roomProp('boathouse',rack,[['S',.15],['S',.85],['N',.14],['W',.42],['E',.49]],1.52,1.00);
    roomProp('market',auction,[['N',.5]],1.9,1);
  }

  // One offshore visual landmark, never a collider or a route.
  if (sys.s.id==='2-1') {
    const x=64.04, y=-1.80, z=31.40, yaw=0, scale=7;
    const ext={x0:x-1.40,z0:z-3.50,x1:x+1.40,z1:z+3.50}; // Exact native Tripo XZ bounds scaled to 7 m.
    const clear=map.walk.every(q=>ext.x1<q.x0-.52||ext.x0>q.x1+.52||ext.z1<q.z0-.52||ext.z0>q.z1+.52);
    if (clear) {
      const url=new URL('../../assets/runtime/models/boathouse-fishing-boat-tripo-v2.glb',import.meta.url);
      url.search=new URL(import.meta.url).search;
      new GLTFLoader().loadAsync(url.href).then(({scene})=>{
        if (!root.parent || sys.s.g.stage!==sys.s) {
          scene.traverse(o=>{ if(o.isMesh){o.geometry.dispose();o.material.dispose();} });
          return;
        }
        scene.name='BoathouseFishingBoat';
        scene.position.set(x,y,z);
        scene.rotation.y=yaw;
        scene.scale.setScalar(scale);
        scene.traverse(o=>{ if(o.isMesh) {
          o.receiveShadow=true; o.castShadow=false;
          refineProp(o,'boat');
          keep(o.geometry); keep(o.material);
        } });
        root.add(scene);
      }).catch(e=>console.warn('Optional boathouse boat art:',e));
    }
  }

  // Nine recessed shafts, riveted collars and a moving optical vortex below the lip.
  const wellFace=keep(new THREE.CircleGeometry(.92,40).rotateX(-Math.PI/2));
  const well=keep(new THREE.ShaderMaterial({
    uniforms:{phase:clock,sea:{value:waves}},vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float phase;uniform sampler2D sea;
      void main(){
        float r=length(v)*2.;float a=phase*1.9+2.9*log(.14+r);
        vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*v;
        vec3 flow=texture2D(sea,q+.5).rgb;
        float foam=smoothstep(.075,.24,flow.b+.052*sin(35.*r+phase*4.));
        vec3 c=vec3(.002,.016,.033)+r*(flow*1.8+vec3(.05,.43,.47)*pow(r,6.)
           +vec3(.35,.82,.83)*foam*(.25+pow(r,3.)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}));
  const signals=[];
  const rim=keep(new THREE.RingGeometry(.94,1,48).rotateX(-Math.PI/2));
  const warning=keep(new THREE.MeshBasicMaterial({color:0xaeff55,...SCREEN}));
  for(const p of sys.wells){
    add(base,stone,0x153946,p.x,-.5,p.z,1.28,1,1.28);
    trim(p.x,.06,p.z,1.1,.49);
    mesh(wellFace,well,p.x,.175,p.z);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      add(box,gild,metal,p.x+.99*Math.sin(a),.21,p.z+.99*Math.cos(a),.17,.074,.24,a);
    }
    plant(p.x+.87,.03,p.z-.63,.57);
    const signal=mesh(rim,warning,p.x,.27,p.z,1.25,1,1.25);
    signals.push([signal,p]);
  }
  const bell= sys.data.controls.tidehall;
  if(bell) {
    const {x,z}=bell;
    const shape=lathe([[.84,.65],[.86,.78],[.78,.93],[.69,1.15],[.62,1.95],[.49,2.11],[0,2.11]],32);
    add(shape,gild,0x497a70,x,0,z,1,1,1);
    trim(x,.7,z,.87,.75);trim(x,1.69,z,.68,.88);
    for(let j=0;j<16;j++) {
      const a=j*Math.PI/8;
      add(box,gild,metal,x+.69*Math.sin(a),1.31,z+.69*Math.cos(a),.11,.56,.087,a,.25);
      add(crystal,light,0x75fbe4,x+.757*Math.sin(a),1.23,z+.757*Math.cos(a),.067,.109,.067);
    }
    const handle=keep(new THREE.TorusGeometry(.24,.07,6,24));
    mesh(handle,gild,x,2.31,z);
  }
  const visible=[];
  for (const {geo,mat,items} of groups.values()) {
    const batch=keep(new THREE.InstancedMesh(geo,mat,items.length));
    if(mat!==light) batch.userData.finish = mat===cedar ? 'timber' : mat===gild ? 'bronze' : 'stone';
    batch.frustumCulled=false;
    root.add(batch);
    visible.push({batch,items});
  }
  let lastX,lastZ;
  const tint=new THREE.Color();
  function update() {
    sprays?.();
    if(beacon)beacon.rotation.y=.6*Math.sin(clock.value*.86)-.39;
    for(const [m,p] of signals)m.visible=sys.hazard?.well===p;
    const h=sys.s.g.party.active;
    for(const {wall,r} of backdrops) {
      const inside=Math.min(h.z-r.z0,r.z1-h.z,h.x-r.x0,r.x1-h.x);
      wall.material.opacity=THREE.MathUtils.smoothstep(inside,0,2.4);
      wall.visible=wall.material.opacity>0;
    }
    locator.position.set(h.x,.094,h.z);
    fill.position.set(h.x-.72,2.4,h.z+.45);
    if(Math.abs(h.x-lastX)<3 && Math.abs(h.z-lastZ)<3)return;
    lastX=h.x;lastZ=h.z;
    for (const {batch,items} of visible) {
      let n=0;
      for(const [matrix,color] of items) {
        const e=matrix.elements;
        if(Math.abs(e[12]-lastX)>26 || Math.abs(e[14]-lastZ)>32)continue;
        batch.setMatrixAt(n,matrix);batch.setColorAt(n++,tint.setHex(color));
      }
      batch.visible=n>0;batch.count=n;
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
    }
  }
  update();
  return update;
}
