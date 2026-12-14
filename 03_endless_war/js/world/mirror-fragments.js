// The five broken memories hang over the original dial. None adds a wall.
// Artwork is in room coordinates: +z runs down the screen, towards the player.
import * as THREE from 'three';

const tau=Math.PI*2, gold='#ffc76f', ice='#acfaff';
function paint(name,w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const c=canvas.getContext('2d');
  c.translate(w/2,h/2);
  draw(c);
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  tex.name='Mirror_'+name;
  return tex;
}
function line(c,color,width,...xy) {
  c.beginPath();
  for(let i=0;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1]);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function halo(c,color,size){
  const fade=c.createRadialGradient(0,0,0,0,0,size);
  fade.addColorStop(0,color); fade.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=fade; c.fillRect(-size,-size,size*2,size*2);
}
function ring(c,r,color,width=2) {
  c.strokeStyle=color; c.lineWidth=width;
  c.beginPath(); c.arc(0,0,r,0,tau); c.stroke();
}

// A shard of sky below the street. The roof ridges point down into the chasm.
function city(c) {
  halo(c,'#70eaff88',300);
  c.rotate(-.18);
  const edge=[-370,30,-210,-29,-245,-68,-60,-97,-105,-154,142,-92,213,-145,188,-70,359,-112,222,3,274,57,123,125,147,163,71,156,16,222,-70,171,-186,154,-142,76,-260,102,-207,38];
  const crack=new Path2D();
  for(let i=0;i<edge.length;i+=2) crack.lineTo(edge[i],edge[i+1]);
  crack.closePath();
  c.save(); c.clip(crack);
  const sky=c.createLinearGradient(0,-150,0,154);
  ['#111631','#274677','#e28057','#ffcd91','#559dd5'].forEach((color,i)=>sky.addColorStop(i/4,color));
  c.fillStyle=sky; c.fillRect(-380,-160,760,320);
  for(let i=-12;i<=12;i++) {
    const x=i*29,h=24+Math.sin(i*19)*36;
    c.fillStyle='#283556'; c.fillRect(x,-160,24,h+160);
    line(c,'#e79a59',3,x+22,-150,x+22,h,x,h);
    for(let y=-80;y<h;y+=10) line(c,ice,2,x+6,y,x+12,y);
  }
  c.rotate(.18);
  for (const [x,y,s] of [[-162,12,.62],[159,-26,.67],[0,75,1]]) {
    c.save(); c.translate(x,y); c.scale(s,s);
    for(let j=0;j<3;j++) {
      c.fillStyle='#231b36'; c.fillRect(-65,7,130,42);
      for(let k=-4;k<=4;k++){
        c.fillStyle=k%2?'#f08b39':'#ffdd98'; c.fillRect(k*14-4,17,8,23);
        line(c,'#422431',2,k*14-4,29,k*14+4,29);
      }
      c.beginPath(); c.moveTo(-118,59); c.quadraticCurveTo(-74,39,-38,86);
      c.lineTo(38,86); c.quadraticCurveTo(74,39,118,59);
      c.quadraticCurveTo(0,23,-118,59); c.fillStyle='#113753';c.fill();
      for(let k=-9;k<=9;k++)line(c,'#548eaa',2,k*4,84,k*10,44+k*k*.14);
      c.strokeStyle=gold; c.lineWidth=6; c.beginPath(); c.moveTo(-118,59);
      c.quadraticCurveTo(0,23,118,59); c.stroke();
      c.translate(0,-55); c.scale(1.14,1.14);
    }
    c.restore();
    line(c,gold,5,x,y+83*s,x,y+119*s);
    line(c,ice,3,x-6*s,y+104*s,x,y+126*s,x+6*s,y+104*s);
  }
  c.restore();
  for(const [w,col] of [[13,'#112740'],[7,'#55b2d5'],[3,'#eaffff']]) {
    c.lineWidth=w; c.strokeStyle=col; c.stroke(crack);
  }
  for(const side of [-1,1]){
    c.scale(-1,-1);
    line(c,ice,2,135,92,179,136,193,133,259,196);
    line(c,'#85dff9',2,-163,102,-205,164,-215,150,-304,191);
  }
}

function tide(c) {
  c.rotate(.24); c.scale(1,.61);
  halo(c,'#041c32',365);
  for(let i=0;i<34;i++) {
    const r=112+i*6, a=i*3.72;
    c.beginPath();c.arc(0,0,r,a,a+.55+i%4*.5);
    c.strokeStyle=i%4?'#48d4e68f':ice; c.lineWidth=i%4?2:4; c.stroke();
  }
}
function track(c) {
  c.scale(.8,1);
  c.rotate(.38); halo(c,'#261645ec',242);
  for(let i=-8;i<=4;i++) {
    const y=i*26;
    line(c,'#171526',16,-104,y,104,y);
    line(c,'#97603f',6,-102,y-4,102,y-4);
  }
  for(const side of [-1,1]) {
    const x=side*70,bend=side*23;
    for(const [w,col] of [[19,'#181931'],[13,'#827694'],[4,'#f7deff']]) {
      line(c,col,w,x,-250,x,92,x+bend,143+bend);
      line(c,col,w,x,231,x,178+bend);
    }
    for(let i=0;i<3;i++)line(c,'#e0b6ff',6,x*1.9-15,36*i,x*1.9,36*i+17,x*1.9+15,36*i);
  }
  for(let i=0;i<3;i++)line(c,gold,7,-33,122+i*31,0,145+i*31,33,122+i*31);
}
function quarry(c) {
  halo(c,'#120b21',228);
  for(let j=0;j<3;j++){
    const r=196-j*49;
    ring(c,r,'#3a2035',30); ring(c,r+8,'#b36536',7);ring(c,r-13,'#ffa552',3);
    for(let i=0;i<18;i++){
      c.rotate(tau/18);line(c,gold,4,r-10,0,r+8,0);
    }
  }
  halo(c,'#ff842ecc',126);
  for(let i=0;i<42;i++){
    c.rotate(3.81);
    const s=i*53%142;
    line(c,'#ffd37e',2,s,0,s+14,-5,s+28,3,s+42,-6);
  }
}
function lens(c) {
  halo(c,'#73b4ff99',250);
  for(const r of [110,129,186,205])ring(c,r,gold,4);
  for(let i=0;i<48;i++) {
    c.rotate(tau/48);
    line(c,i%4?gold:ice,3,189,0,i%4?198:222,0);
  }
  halo(c,'#c5faff',134);
  ring(c,68,ice,9); ring(c,47,'#286ee9',34);ring(c,33,ice,3);
  c.fillStyle='#050f2d';c.beginPath();c.ellipse(0,0,15,43,0,0,tau);c.fill();
  halo(c,'#ffffff',19);
}

// Baked vertex tints and one chased metal map allow the carriage, hull and
// hanging skip to each render in one draw, including rods, wheels and rivets.
const brass=0xfebb61, ink=0x223459, steel=0x7298bb, teal=0x168999, lamp=0xadffff, rust=0xd04423;
function casting(keep,texture,build) {
  const p=[],n=[],uv=[],rgb=[];
  const cube=new THREE.BoxGeometry(), barrel=new THREE.CylinderGeometry(.5,.5,1,24);
  const part=new THREE.Object3D(), normal=new THREE.Matrix3(), v=new THREE.Vector3();
  function piece(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const tint=new THREE.Color(color);
    if(color===lamp||color===0xffedb4)tint.multiplyScalar(4);
    else if(color===brass||color===teal)tint.multiplyScalar(1.65);
    part.position.set(x,y,z); part.rotation.set(rx,ry,rz); part.scale.set(w,h,d);
    part.updateMatrix(); normal.getNormalMatrix(part.matrix);
    const a=geo.attributes;
    for(let i=0;i<(geo.index?.count??a.position.count);i++) {
      const j=geo.index?geo.index.getX(i):i;
      v.fromBufferAttribute(a.position,j).applyMatrix4(part.matrix);p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();n.push(v.x,v.y,v.z);
      uv.push(a.uv.getX(j),a.uv.getY(j));
      rgb.push(tint.r,tint.g,tint.b);
    }
  }
  const box=(...args)=>piece(cube,...args), tube=(...args)=>piece(barrel,...args);
  build(box,tube,piece);
  cube.dispose(); barrel.dispose();
  const geo=keep(new THREE.BufferGeometry());
  for (const [key,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  const mat=keep(new THREE.MeshStandardMaterial({vertexColors:true,map:texture,roughness:.54,metalness:.15,transparent:true}));
  return new THREE.Mesh(geo,mat);
}

function ship(box,tube,piece) {
  // Upturned planks wrap around a tapered keel. The bow curves up to starboard.
  const profile=[[-3,.42],[-2.73,.72],[-2.1,.98],[-1.32,1.05],[0,1.08],[1.42,.92],[2.26,.56],[2.85,.19],[3.28,.01]];
  // Planks share their end rings so there are no gaps between tapering sections.
  // The lathe's +Y is the ship's +X, so its negative X half becomes the bottom.
  const curve=profile.map(([x,r])=>new THREE.Vector2(r,x));
  const bands=[brass,ink,teal,0x26bbc0,ink,0x884622,0x884622,ink,0x26bbc0,teal,ink,brass];
  for(const [j,col] of bands.entries()){
    const plank=new THREE.LatheGeometry(curve,3,Math.PI+j*Math.PI/12,Math.PI/12);
    piece(plank,col,0,0,0,1,1,1,0,0,-Math.PI/2);plank.dispose();
  }
  for(let i=1;i<profile.length;i++){
    const [a,ra]=profile[i-1],[b,rb]=profile[i];
    const length=Math.hypot(b-a,rb-ra),slope=Math.atan2(rb-ra,b-a);
    for(const [height,width,col] of [[.06,.29,ink],[.17,.15,brass]]){
      box(col,(a+b)*.5,(ra+rb)*.5+height,0,length+.04,.16,width,0,0,slope);
    }
    if(i===profile.length-1)continue;
    const rib=new THREE.TorusGeometry(rb,.039,6,24,Math.PI);
    piece(rib,brass,b,0,0,1,1,1,0,Math.PI/2);rib.dispose();
    if(i>1&&i<7)for(const side of [-1,1]){
      tube(brass,b,.41*rb,side*.92*rb,.21,.12,.21,Math.PI/2);
      tube(lamp,b,.41*rb,side*(.92*rb+.068),.13,.04,.13,Math.PI/2);
    }
  }
  tube(ink,-3,0,0,.84,.06,.84,0,0,Math.PI/2);
  for(const x of [-3.58,3.4]){
    tube(brass,x,-.6,0,.065,1.9,.065);
    for(const [j,col] of [rust,0xffefd6,rust].entries())tube(col,x,-.82+j*.22,0,.63,.23,.63);
    tube(brass,x,-.26,0,.71,.08,.71);tube(lamp,x,-.1,0,.28,.27,.28);
  }
}

function train(box,tube){
  const end=Math.PI/2;
  box(ink,0,.13,0,2,.32,4.9);
  box(0x694487,0,1,-1.68,2.06,1.8,1.5);
  box(brass,0,1.95,-1.68,2.28,.1,1.82);
  box(ink,0,2,-1.68,2.18,.1,1.72);
  for(let i=-3;i<=3;i++)box(steel,i*.28,2.058,-1.68,.034,.035,1.69);
  tube(brass,0,1.68,-.14,.56,.17,.56);
  tube(steel,0,1.85,-.14,.4,.24,.4);
  tube(brass,0,1.99,-.14,.47,.06,.47);
  for(const side of [-1,1]){
    box(lamp,.54*side,1.45,-.9,.62,.59,.07);
    box(lamp,side*1.035,1.38,-1.68,.05,.6,.72);
    box(brass,side*.54,1.45,-.85,.04,.58,.04);
    box(brass,side*1.07,1.38,-1.68,.04,.61,.04);
    box(rust,side*.95,.43,.2,.18,.1,4.25);
    tube(brass,side*.8,.44,2.48,.32,.18,.32,end);
    tube(lamp,side*.8,.44,2.59,.22,.06,.22,end);
    for(const z of [-1.6,-.45,.7,1.7]){
      tube(brass,side*1.02,.28,z,.95,.21,.95,0,0,end);
      tube(ink,side*1.15,.28,z,.74,.1,.74,0,0,end);
      tube(brass,side*1.22,.28,z,.24,.1,.24,0,0,end);
      for(let i=0;i<4;i++)box(steel,side*1.206,.28,z,.035,.71,.044,i*Math.PI/4);
    }
    box(brass,side*1.22,.32,.03,.08,.09,3.81);
    box(steel,side*.8,1,.57,.09,.10,3);
  }
  tube(0x394375,0,.95,.58,1.54,3.08,1.54,end);
  for(const z of [-.75,.04,1.1,2.12])tube(brass,0,.95,z,1.62,.106,1.62,end);
  tube(ink,0,.95,2.2,1.43,.12,1.43,end);
  tube(brass,0,1,2.3,.94,.12,.94,end);tube(0xffedb4,0,1,2.4,.64,.09,.64,end);
  tube(ink,0,1.9,1.46,.56,.86,.56);tube(brass,0,2.33,1.46,.76,.16,.76);tube(ink,0,2.43,1.46,.57,.06,.57);
  for(let i=-4;i<=4;i++)box(brass,i*.21,.08,2.55-Math.abs(i)*.06,.11,.61,.16,-.47);
}

function skip(box,tube,piece){
  const body=new THREE.CylinderGeometry(.92,1.36,1.56,12,1,true);
  piece(body,rust,0,.04,0,1,1,1); body.dispose();
  for(const [y,r,col] of [[-.76,1.4,brass],[-.59,1.33,ink],[.67,1,brass],[.83,.94,ink]]){
    tube(col,0,y,0,2*r,.13,2*r);
  }
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    box(j%2?ink:brass,Math.sin(a)*1.16,0,Math.cos(a)*1.16,.09,1.54,.09,.28*Math.cos(a),0,-.28*Math.sin(a));
  }
  for(const side of [-1,1]){
    tube(steel,side*1.22,0,0,.48,.26,.48,0,0,Math.PI/2);
    box(brass,side*1.26,1.16,0,.105,2.48,.11,0,0,side*.1);
    box(steel,side*1.12,3.43,0,.05,2.18,.05);
  }
  box(ink,0,2.4,0,2.51,.24,.24);
  tube(brass,0,2.55,0,.63,.31,.63,Math.PI/2);
}

function plate(c) {
  const gradient=c.createLinearGradient(0,-128,0,128);
  ['#626583','#fff1bb','#d2ddd8','#fbfbff','#9facc2','#f2f6fe','#74708c'].forEach((color,i)=>gradient.addColorStop(i/6,color));
  c.fillStyle=gradient;c.fillRect(-128,-128,256,256);
  for(let i=0;i<256;i++){
    const y=i-128, x=112*Math.sin(i*331);
    line(c,i%3?'#331c172d':'#ffffff8c',1,x-53,y,x+38,y+.4);
  }
  for(const side of [-1,1]){
    line(c,'#443538',4,-128,116*side,128,116*side);
    line(c,'#fff7c5',3,-128,111*side,128,111*side);
    for(let i=0;i<6;i++){
      c.fillStyle='#565167';c.beginPath();c.arc(i*42-106,97*side,5,0,tau);c.fill();
      c.fillStyle='#fffbd0';c.beginPath();c.arc(i*42-107,97*side-1,3,0,tau);c.fill();
    }
  }
}

// Aperture blades share their anchor points; the tips eclipse the reflected sun.
function iris(keep,parent,metal){
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.58,0,.34,2.8,0,-.58,2.05,0,-1.2,.14,0,-.85],3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,.7,.18,1,1,.37,.75,0,.05,.2],2));
  geo.setIndex([0,1,4,1,2,3,1,3,4]);geo.computeVertexNormals();
  const mat=keep(new THREE.MeshStandardMaterial({map:metal,side:THREE.DoubleSide,metalness:.24,roughness:.23}));
  const blades=keep(new THREE.InstancedMesh(geo,mat,12)), stamp=new THREE.Object3D();
  parent.add(blades);blades.name='MirrorIris';
  for(let i=0;i<12;i++)blades.setColorAt(i,new THREE.Color(i%2?0x79abdc:0x57739f));
  return time=>{
    // The tip lies off-axis. Point its centre across the hub, and let it
    // rest there for half a second before the shutter opens again.
    const phase=Math.acos(Math.cos(time*.85));
    const travel=Math.min(1,phase/(Math.PI-.25*.85));
    const angle=.4+.62*Math.cos(Math.PI*travel);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      stamp.position.set(-2.64*Math.cos(a),.086+i*.002,2.64*Math.sin(a));
      stamp.rotation.y=a+angle;
      stamp.updateMatrix(); blades.setMatrixAt(i,stamp.matrix);
    }
    blades.instanceMatrix.needsUpdate=true;
  };
}

export function installFragments(stage,group,keep) {
  const metal=keep(paint('etched',256,256,plate));
  const updates=[];
  for(const [i,draw] of [city,tide,track,quarry,lens].entries()){
    const room=stage.map.byId['frag'+(i+1)];
    const root=new THREE.Group();
    root.name='Memory_'+room.id;
    root.position.set(room.cx,0,room.cz-4);
    group.add(root);
    const texture=keep(paint(root.name,768,512,draw));
    const art=new THREE.Mesh(keep(new THREE.PlaneGeometry(11.4,7.6)),keep(new THREE.MeshBasicMaterial({
      map:texture,transparent:true,opacity:.95,depthWrite:false,
    })));
    art.rotation.x=-Math.PI/2;art.position.y=.038;
    art.renderOrder=1;root.add(art);
    if(i===0) continue;
    if(i===4) {
      const close=iris(keep,root,metal);
      updates.push(time=>close(stage.g.reduceMotion?1.5:time));
      continue;
    }
    const landmark=casting(keep,metal,[null,ship,train,skip][i]);
    landmark.name=['','SuspendedHull','ReverseEngine','InvertedOreSkip'][i];
    landmark.renderOrder=2; root.add(landmark);
    if(i===1) landmark.rotation.y=-.24;
    if(i===2) landmark.rotation.y=-.32;
    if(i===3) landmark.rotation.z=.22;
    let ore;
    const stamp=new THREE.Object3D();
    if(i===3){
      ore=keep(new THREE.InstancedMesh(keep(new THREE.DodecahedronGeometry(.24)),
        keep(new THREE.MeshStandardMaterial({map:metal,transparent:true,emissiveMap:metal,emissive:0x8a300b})),18));
      ore.name='RisingOre';root.add(ore);ore.renderOrder=3;
      for(let j=0;j<ore.count;j++)ore.setColorAt(j,new THREE.Color([gold,'#c84012','#874e47'][j%3]));
    }
    updates.push((time,hero)=>{
      const moving=i===1?Math.sin(time*1.2)*.19:i===2?Math.sin(time*1.2)*.12:0;
      landmark.position.y=[0,1.85,.56,2.37][i]+moving;
      if(ore){
        for(let j=0;j<ore.count;j++){
          const t=(j*.617+time*.23)%1, a=3.4*j;
          const radius=2.42-1.46*t;
          stamp.position.set(Math.cos(a)*radius,.19+t*2.53,Math.sin(a)*radius+.48);
          stamp.scale.setScalar((.65+j%3*.32)*Math.sin(t*Math.PI));
          stamp.rotation.set(t*5,a,t*4);stamp.updateMatrix();
          ore.setMatrixAt(j,stamp.matrix);
        }
        ore.instanceMatrix.needsUpdate=true;
      }
      // Fade the floating props instead of hiding a fighter behind them.
      const x=root.position.x,z=root.position.z;
      const clear=actor=>Math.max(Math.abs(actor.x-x)-(i===1?4:2.3),Math.abs(actor.z-z+1)-3.5);
      let distance=clear(hero);
      for(const enemy of stage.g.foes) if(!enemy.dead)distance=Math.min(distance,clear(enemy));
      landmark.material.opacity=.16+.84*THREE.MathUtils.smoothstep(distance,0,2);
      if(ore)ore.material.opacity=landmark.material.opacity;
    });
  }
  return time=>{for(const update of updates)update(time,stage.g.party.active);};
}
