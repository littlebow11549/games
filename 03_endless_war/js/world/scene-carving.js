// Architectural fixtures use the built collision boundaries, not an extra map.
// No door, bridge, moving obstacle, actor, pickup or collision geometry is changed.
import * as T from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';

export function carvedScene() {
  if(typeof location==='undefined')return false;
  const q=new URLSearchParams(location.search);
  return q.get('look')==='film' && q.get('battle')==='1';
}

// Lower casing, binding, lamp, facing, detail tile. Values are sRGB.
const districts={
  '1-1':[0x214556,0xffc077,0x68faff,0x557588,'steel'],
  '1-2':[0x313443,0xd58749,0xff923a,0x8d5346,'steel'],
  '2-1':[0x312c35,0xd79e55,0xffcc65,0x995c3f,'wood'],
  '2-2':[0x143448,0xffc176,0x51ffe8,0x357d79,'jade'],
  '3-1':[0x1b2647,0xd09556,0x64e8ff,0x52648a,'steel'],
  '3-2':[0x24345e,0xfeba65,0x88fcff,0x446472,'ceramic'],
  '4-1':[0x2c2025,0xf69939,0xffcc56,0x624d44,'steel'],
  '4-2':[0x241e30,0xd4884d,0xff7023,0x704339,'bronze'],
  '5-1':[0x36515c,0xe2a447,0x6ceee0,0xd3d9c8,'jade'],
  '5-2':[0x332947,0xffcc71,0xe1adff,0x9a88b4,'ceramic'],
  '6-1':[0x20253c,0xcaa16c,0x73cdff,0x485a8b,'jade'],
};

// Eight mitred sides and a raised lip. One shared, flat-shaded indexed solid
// instead of overlapping boxes, including true inclined shoulder faces.
export function casing(w,h,d,cut=.16) {
  const x=w/2,z=d/2,y=h/2,b=Math.min(w,d)*cut,lip=Math.min(h*.18,b*.55);
  const positions=[],uv=[],tri=[];
  const rect=(a,v)=>[
    [-x+b,v,-z+a],[x-b,v,-z+a],[x-a,v,-z+b],[x-a,v,z-b],
    [x-b,v,z-a],[-x+b,v,z-a],[-x+a,v,z-b],[-x+a,v,-z+b]];
  const rings=[rect(0,-y),rect(0,y-lip),rect(lip,y)];
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const k=(i+1)%8,base=positions.length/3;
    positions.push(...rings[j][i],...rings[j+1][i],...rings[j+1][k],...rings[j][k]);
    uv.push(0,0,0,1,1,1,1,0);
    tri.push(base,base+1,base+2,base,base+2,base+3);
  }
  for(const layer of [0,2]){
    const base=positions.length/3;
    for(const p of rings[layer]){positions.push(...p);uv.push(p[0]/w+.5,p[2]/d+.5);}
    for(let k=1;k<7;k++)tri.push(base,base+k+(layer?1:0),base+k+(layer?0:1));
  }
  const g=new T.BufferGeometry();
  g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  return g;
}

// One shared mesh per district, with an inset coloured light mask carried by
// the vertex colour. All baked positions are in metres; positive Z faces in.
export function pier(id){
  const [base,gold,lit,tile]=districts[id],parts=[];
  function add(geo,c,x,y,z,rz=0){
    const g=geo.index?geo.toNonIndexed():geo;
    if(g!==geo)geo.dispose();
    g.rotateZ(rz).translate(x,y,z);
    const col=new T.Color(c).multiplyScalar(c===lit?2.8:1);
    const colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,col.r,col.g,col.b);
    g.setAttribute('color',colors);parts.push(g);
  }
  const band=(c,w,h,d,y)=>add(casing(w,h,d),c,0,y,0);
  const bar=(c,x,y,z,w,h,d,a)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,a);
  const cap=(c,rt,rb,h,y)=>add(new T.CylinderGeometry(rt,rb,h,8),c,0,y,0);
  const gem=(c,x,y,z,s)=>add(new T.OctahedronGeometry(s),c,x,y,z);
  band(base,.93,.32,.80,.07);
  band(gold,.91,.07,.765,.254);
  band(tile,.74,.77,.64,.65);
  for(const s of [-1,1])bar(gold,s*.24,.65,.331,.046,.69,.036);
  bar(base,0,.66,.34,.36,.55,.042);
  if(id[0]==='1'){
    // Station timetable grille and reactor stack with twin coolant risers.
    const tower=id==='1-2';
    for(let i=0;i<4;i++)bar(i===3?lit:gold,0,.49+i*.115,.371,.26,.047,.045);
    band(base,.86,.16,.74,1.05);
    band(lit,.71,.057,.6,1.15);
    band(gold,.83,.095,.72,1.223);
    if(tower){
      cap(base,.23,.29,.29,1.4);cap(gold,.27,.27,.06,1.565);cap(lit,.22,.2,.035,1.61);
    }else for(const s of [-1,1])bar(tile,s*.17,1.30,0,.38,.066,.57,.25*-s);
  }else if(id[0]==='2'){
    // Harbour cleats use a through pin. The temple finial carries a jade pearl.
    band(base,.84,.125,.71,1.03);
    if(id==='2-1'){
      cap(gold,.12,.21,.35,1.235);
      bar(base,0,1.36,0,.82,.11,.16);
      for(const s of [-1,1])bar(gold,s*.35,1.405,0,.18,.165,.18,.32*s);
      bar(lit,0,.69,.368,.17,.25,.04);
    }else{
      cap(gold,.32,.22,.14,1.16);gem(lit,0,1.41,0,.214);
      for(const s of [-1,1])bar(gold,s*.267,1.36,0,.068,.48,.085,s*.39);
      gem(lit,0,.66,.35,.126);
    }
  }else if(id[0]==='3'){
    // Conductor coils and a flared drumhead with brass rivets.
    bar(lit,0,.65,.37,.079,.42,.04);
    cap(gold,.42,.37,.12,1.04);
    if(id==='3-1'){
      cap(lit,.10,.16,.55,1.35);
      for(let i=0;i<3;i++)cap(tile,.26-i*.04,.25-i*.04,.07,1.16+i*.15);
      gem(gold,0,1.63,0,.102);
    }else{
      cap(base,.30,.35,.37,1.27);cap(gold,.4,.34,.09,1.48);cap(lit,.30,.30,.027,1.54);
      for(let i=-2;i<=2;i++)gem(gold,Math.sin(i*.54)*.34,1.32,Math.cos(i*.54)*.34,.049);
    }
  }else if(id[0]==='4'){
    // Braced ore support or crucible with fire visible between cooling fins.
    for(const s of [-1,1])bar(gold,s*.082,.64,.376,.065,.29,.052,s*.60);
    band(base,.9,.16,.69,1.055);band(gold,.82,.055,.64,1.16);
    if(id==='4-1'){
      band(lit,.53,.135,.4,1.25);band(base,.66,.055,.48,1.345);
      for(const s of [-1,1])bar(tile,s*.38,.69,.14,.11,.79,.38,s*.14);
    }else{
      cap(lit,.3,.19,.35,1.36);cap(gold,.35,.31,.06,1.56);
      for(let i=0;i<6;i++)bar(base,Math.sin(i*1.047)*.273,1.37,Math.cos(i*1.047)*.273,.065,.37,.06);
    }
  }else{
    // Carved eaves on the sky terrace, split crown on the mirror parapet.
    gem(lit,0,.67,.38,.142);band(gold,.86,.09,.72,1.07);
    cap(lit,.14,.22,.26,1.24);
    if(id==='6-1'){
      for(const s of [-1,1])bar(gold,s*.23,1.42,.03,.065,.75,.092,-s*.26);
      gem(lit,0,1.65,0,.182);
    }else{
      cap(base,.13,.49,.19,1.455);cap(gold,.085,.15,.12,1.58);
      for(const s of [-1,1])bar(gold,s*.38,1.42,0,.42,.06,.075,s*.33);
      if(id==='5-2')gem(lit,0,1.74,0,.133);
    }
  }
  const joined=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  return joined;
}

// Position each bracket on a closed edge. The centre remains outside the
// walkable hull, with at least .75 m clearance to either end of the wall.
export function bracketSites(map) {
  const sites=[];
  for(const wall of map.walls) {
    const {x0,z0,x1,z1}=wall;
    const horizontal=x1-x0>z1-z0, span=horizontal?x1-x0:z1-z0;
    if(span<1.9)continue;
    const x=(x0+x1)/2,z=(z0+z1)/2;
    const room=map.rooms.find(r=>horizontal ?
      x>=r.x0&&x<=r.x1&&(z===r.z0||z===r.z1) :
      z>=r.z0&&z<=r.z1&&(x===r.x0||x===r.x1));
    if(!room)continue;
    const side=horizontal?(z===room.z0?1:-1):(x===room.x0?1:-1);
    const count=Math.max(1,Math.ceil(span/5.4));
    for(let i=0;i<count;i++){
      const t=((i+.5)/count-.5)*span;
      sites.push({room:room.id,x:x+(horizontal?t:-.08*side),z:z+(horizontal?-.08*side:t),
        yaw:horizontal?(side>0?0:Math.PI):side*Math.PI/2,
        height:horizontal&&side<0?.59:1});
    }
  }
  return sites;
}

export function dressArchitecture(stage,group,keep) {
  const id=stage.id;
  if(!districts[id]||!carvedScene())return;
  const profile=districts[id];
  const sites=bracketSites(stage.map);
  const shape=keep(pier(id));
  const enamel=keep(new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.41}));
  const placements=new Map();
  for(const site of sites){
    // Tower hardware rides on the correct floor; hidden floors stay hidden.
    const floor=id==='3-2'?stage.tides?.floorOf?.[site.room]:null;
    const parent=floor?stage.g.scene.getObjectByName('Floor'+floor):group;
    if(!parent) continue;
    if(!placements.has(parent))placements.set(parent,[]);
    const scale=id[0]==='5'?1.12:id==='6-1'?.97:id[0]==='1'?1.09:1;
    const m=new T.Matrix4().makeRotationY(site.yaw);
    // Railway coping stands above the other districts. Seat its bracket
    // under the existing top edge, not inside the inner wall.
    const offset=id[0]==='1'?.61*site.height:0;
    m.scale(new T.Vector3(scale,site.height*scale,scale)).setPosition(site.x,offset,site.z);
    placements.get(parent).push(m);
  }
  for(const [owner,poses] of placements){
    const batch=keep(new T.InstancedMesh(shape,enamel,poses.length));
    batch.name='Pier_'+id;batch.userData.auditRole=profile[4];
    batch.userData.staticCityBatch=true;batch.receiveShadow=true;
    poses.forEach((m,i)=>batch.setMatrixAt(i,m));
    owner.add(batch);
    batch.addEventListener('dispose',()=>batch.removeFromParent());
  }
  // Existing transforms, draw ordering, belt timing and gameplay bounds remain
  // authoritative. Replace only stationary masonry / machinery and mine slats.
  const shapes=new Map();
  stage.g.scene.traverse(mesh=>{
    if(!mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry'||!mesh.material?.isMeshStandardMaterial)return;
    if(!/^(Belt|Gantries|Causeways|Parapets|ParapetCaps|Walks|Rails_steel|Rails_brass)$/.test(mesh.name)
      && !(mesh.userData.staticCityBatch && (id[0]==='2'||id[0]==='6')))return;
    if(mesh.geometry.attributes.color||mesh.material.transparent)return;
    const cut=mesh.name==='Belt'?.118:.056;
    if(!shapes.has(cut))shapes.set(cut,keep(casing(1,1,1,cut)));
    mesh.geometry=shapes.get(cut);
  });
}
