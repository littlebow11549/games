// Turned stone, chased bronze, lamps and timberwork. Instances never enter the collision map.
import * as THREE from 'three';
import { SCREEN } from '../combat/screen-light.js';
import { randomStream } from './tide-surface.js';

export function ruins(sys,{keep,mesh,root,clock,plane,art,station}) {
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
  const rear=station&&keep(new THREE.MeshBasicMaterial({map:station,transparent:true,depthWrite:false}));
  const upright=keep(new THREE.PlaneGeometry());
  for (const r of map.rooms) {
    if (temple && (r.id==='start'||r.id==='boss'||r.id==='eliteroom'||r.id==='coral')) {
      const length=Math.max(r.w*1.2,21), span=length/3;
      const wall=mesh(upright,rear,r.cx,span*.27-.17,r.z0-span*.45-.7,length,span,1);
      wall.rotation.x=-.79;wall.renderOrder=-6;
    }
    for(const side of [-1,1]) {
      const x=side<0?r.x0-1:r.x1+1;
      for(let z=r.z0+.6;z<r.z1;z+=temple?5.7:9.2) {
        if(walk(x,z,.86))continue;
        pier(x,z,(temple?.76:.32)+rand()*(temple?1:.24),.9+rand()*.22);
      }
    }
    if(!temple) continue;
    for(let x=r.x0+1.5;x<r.x1-.9;x+=5.1) {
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
  // Nine recessed shafts, riveted collars and a moving optical vortex below the lip.
  const wellFace=keep(new THREE.CircleGeometry(.92,40).rotateX(-Math.PI/2));
  const well=keep(new THREE.ShaderMaterial({
    uniforms:{phase:clock},vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float phase;
      void main(){
        float r=length(v)*2.;float a=atan(v.y,v.x)+r*6.+phase;
        float s=pow(.5+.5*cos(a*4.+sin(7.*r-phase)),5.);
        vec3 c=vec3(.002,.016,.033)+vec3(.01,.36,.39)*(s*.6+pow(r,8.))*r;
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
    batch.frustumCulled=false;
    root.add(batch);
    visible.push({batch,items});
  }
  let lastX,lastZ;
  const tint=new THREE.Color();
  function update() {
    for(const [m,p] of signals)m.visible=sys.hazard?.well===p;
    const h=sys.s.g.party.active;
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
