// Detailed elements of the maintenance tier below the walkable deck.
// Coordinates follow each room boundary. No colliders, no change to the nav mesh.
import * as THREE from 'three';
export function serviceTier(group,map,reactor,owned,scene) {
  const box=new THREE.BoxGeometry();
  const tube=new THREE.CylinderGeometry(1,1,1,18).rotateZ(Math.PI/2);
  const enamel=new THREE.MeshStandardMaterial({roughness:.51,metalness:.24});
  const glass=new THREE.MeshBasicMaterial();
  const batches=new Map();
  owned.push(box,tube,enamel,glass);
  function add(geo,mat,hex,x,y,z,w,h,d,roll=0,yaw=0) {
    const key=geo.id+'-'+mat.id;
    if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
    const m=new THREE.Matrix4().makeRotationY(yaw);
    if(roll)m.multiply(new THREE.Matrix4().makeRotationX(roll));
    m.scale(new THREE.Vector3(w,h,d)); m.setPosition(x,y,z);
    batches.get(key).items.push([m,hex]);
  }
  const brass=0xb88949,steel=0x223442,roof=0x8b958c;
  for(const r of map.rooms){
    const x=r.cx,z=r.z0-3.8;
    const width=Math.min(18,r.w+2);
    if(reactor) {
      // Jacketed return and feed lines with inspection collars and hot seams.
      for(const j of [-1,0,1]) {
        const v=z+j*1.19, y=-1.5-(j? .45:0), radius=j?.39:.69;
        add(tube,enamel,j?steel:0x873f25,x,y,v,width,radius,radius);
        for(let i=-width*.45;i<width*.5;i+=2.6) {
          add(tube,enamel,brass,x+i,y,v,.33,radius+.08,radius+.08);
          add(tube,glass,j?0x46bfce:0xff8734,x+i,y,v,.106,radius+.093,radius+.093);
          add(box,enamel,steel,x+i,-3,v,.36,1.8,.58);
        }
      }
    } else {
      // A stalled train beneath the skywalk, with independently glazed clerestory and carriage windows.
      for(const k of [-1,1])add(box,enamel,brass,x,-3.68,z+k*.78,width+4,.22,.12);
      add(box,enamel,steel,x,-2.46,z,width,2.28,2.57);
      add(box,enamel,0x125c64,x,-2.91,z,width,1.13,2.65);
      add(box,enamel,brass,x,-2.36,z,width,.105,2.72);
      add(tube,enamel,roof,x,-1.41,z,width,.55,1.38);
      for(let u=-width*.5+.7;u<width*.5;u+=1.44) {
        add(tube,enamel,steel,x+u,-1.41,z,.073,.58,1.41);
        for(const k of [-1,1]){
          add(box,glass,Math.sin(x+u)>.1?0xffca76:0x6dacc0,x+u-.42,-1.88,z+k*1.302,.81,.55,.048);
          add(box,enamel,steel,x+u-.42,-1.84,z+k*1.342,.049,.6,.056);
          add(box,enamel,steel,x+u-.42,-.943,z+k*.61,.84,.074,.53,-k*.25);
          add(box,glass,0x7eb6bf,x+u-.42,-.91,z+k*.61,.75,.067,.38,-k*.25);
        }
      }
      for(let k=-4;k<=4;k++)add(box,enamel,steel,x,-.813,z+k*.052,width-.22,.09,.03);
    }
  }
  if(reactor) {
    const bay=map.byId.westplant, valve=scene?.getObjectByName('AR046__release_valve_a');
    if(bay && valve) returnPipe(bay,valve.position,group,owned,add,tube,box,enamel,glass);
  } else {
    // Use the existing instance batches for the extruded trim and illuminated
    // panels. The recessed rails never rise above the platform lip.
    const plate=(...args)=>add(box,enamel,...args), lit=(...args)=>add(box,glass,...args);
    platform(map.byId.start,plate,lit);
    arcade(map.byId.shop,plate,lit);
  }
  for(const {geo,mat,items} of batches.values()){
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c));});
    mesh.userData.staticCityBatch=true;
    group.add(mesh);owned.push(mesh);
  }
}

function platform(r,plate,lit){
  const x=r.cx,z=r.z1-2.18,w=r.w-2;
  // Tactile amber waiting line with a chipped double rail beyond it.
  plate(0x182636,x,.028,z,w,.046,.48);
  lit(0xffb840,x,.056,z-.12,w,.012,.082);
  for(let i=-7;i<=7;i++){
    const u=x+i*.65;
    lit(0xffc864,u,.06,z+.07,.56,.02,.18);
    if(i===1 || i===2)continue;
    plate(0x3e302a,u,.025,z+1.18,.2,.055,1.34,0,i===0?-.22:0);
    for(const s of [-1,1])plate(0xc39962,u,.065,z+1.18+s*.415,.23,.05,.24);
  }
  for(const s of [-1,1]){
    const v=z+1.18+s*.415;
    for(const [a,b,yaw] of [[-w/2,-.3,0],[-.31,.63+s*.19,.23*s],[1.48-s*.18,w/2,0]]){
      const u=x+(a+b)/2, dz=yaw?-s*.105:0;
      plate(0x253443,u,.093,v+dz,b-a,.116,.185,0,yaw);
      plate(0xcedeec,u,.159,v+dz,b-a,.022,.09,0,yaw);
    }
  }
}

function arcade(r,plate,lit){
  // Two shop fronts either side of the north door. Lit lozenges and stripes
  // read in all languages, including when the shutter is half down.
  const z=r.z0+.16;
  for(const side of [-1,1]){
    const x=r.cx+side*4.12, neon=side<0?0x60ffed:0xff9773;
    plate(0x0d1a26,x,1.54,z,3.8,3.08,.48);
    for(const dx of [-1.78,1.78]){
      plate(0x9f7144,x+dx,1.47,z+.29,.19,2.94,.18);
      lit(neon,x+dx,1.64,z+.39,.06,1.84,.04);
    }
    // Warm displays behind blue steel slats; a raised lip casts a hard edge.
    for(const h of [.42,.88,1.34]){
      plate(0x9a6537,x,h,z+.31,3.33,.088,.23);
      for(let i=-3;i<=3;i++)lit((i+side)%3?0xffbb65:neon,x+i*.424,h+.17,z+.27,.29,.2,.045);
    }
    const count=side<0?7:5;
    for(let i=0;i<count;i++){
      const y=2.23-i*.157;
      plate(0x346173,x,y,z+.42,3.33,.143,.09);
      plate(0xc2b498,x,y+.05,z+.472,3.31,.026,.036);
    }
    plate(0xb88645,x,2.23-count*.157,z+.47,3.42,.126,.16);
    plate(0xbb8344,x,2.72,z+.47,3.92,.86,.86);
    plate(0x122239,x,2.72,z+.91,3.7,.72,.08);
    lit(neon,x,2.72,z+.967,3.55,.47,.06,.13);
    for(const dx of [-1,0,1]){
      const u=x+dx*.88;
      plate(0x193448,u,2.72,z+1.013,.58,.32,.056);
      lit(dx?neon:0xffdf9b,u,2.72,z+1.06,dx?.4:.18,.12,.054);
    }
    for(let i=-4;i<=4;i++)plate(i%2?0x214659:0x93623e,x+i*.421,3.18,z+.5,.41,.11,1.13,.23);
    lit(neon,x,3.043,z+1.067,3.82,.071,.061);
  }
}

function returnPipe(r,seat,group,owned,add,tube,box,enamel,glass){
  // The valve is an authored GLB fixed to the southern apron. Route the
  // insulated line around the east entry and follow the wall to its flange.
  const x=r.x1-.71,z=r.z1-.38,y=.72;
  const route=[[x,r.cz+2.24],[x,z-1.34],[x-.37,z-.37],[x-1.34,z],
    [seat.x+3,z],[seat.x+2.28,z+.26],[seat.x+1.98,seat.z-.35],[seat.x+1.53,seat.z],[seat.x+.72,seat.z]];
  const spine=new THREE.CatmullRomCurve3(route.map(([u,v])=>new THREE.Vector3(u,y,v)));
  const geo=new THREE.TubeGeometry(spine,84,.356,16,false);
  const jacket=new THREE.MeshStandardMaterial({color:0xb2e7ef,roughness:.67,metalness:.16,emissive:0x193741});
  const mesh=new THREE.Mesh(geo,jacket);
  mesh.name='CondensateJacket';
  mesh.userData.finish='frost';
  owned.push(geo,jacket);
  group.add(mesh);
  // Parallel collars at fixed distances on the curve, each normal to the bend.
  for(const u of [0,.14,.3,.41,.56,.72,.88,.99]){
    const p=spine.getPointAt(u),t=spine.getTangentAt(u),a=Math.atan2(-t.z,t.x);
    add(tube,enamel,0xa47b49,p.x,y,p.z,.28,.46,.46,0,a);
    add(tube,glass,0x96f3fc,p.x,y,p.z,.087,.47,.47,0,a);
  }
  // Valve-yellow inlays point along the exposed pipe from the east door.
  // Follow the tangent, including the last turn into the release valve.
  for(const u of [.045,.076,.105,.193,.224,.255,.925,.953]){
    const p=spine.getPointAt(u),t=spine.getTangentAt(u);
    for(const sign of [-1,1]){
      const ax=p.x+sign*.126*t.z,az=p.z-sign*.126*t.x;
      const heading=Math.atan2(-t.z-sign*t.x,t.x-sign*t.z);
      add(box,enamel,0x143244,ax,y+.346,az,.47,.041,.195,0,heading);
      add(box,glass,0xffdc65,ax,y+.372,az,.401,.03,.111,0,heading);
    }
  }
}

// Horizontal silhouette in local XZ, centred vertically. A bevel catches the key
// light even on the narrow edges at phone scale.
function relief(points, bevelEnabled=true) {
  const profile=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  return new THREE.ExtrudeGeometry(profile,{
    depth:.94,bevelEnabled,bevelThickness:.03,bevelSize:.013,bevelSegments:1,
  }).translate(0,0,-.47).rotateX(-Math.PI/2);
}

// Imported scenery shares its geometry with the asset cache. Replace only the
// local instance, keeping each model's position, cast flags and material slot.
export function dressFoundations(scene,keep) {
  const ledge=keep(relief([[-.49,-.22],[-.32,-.47],[.21,-.47],[.46,-.32],[.49,.16],
    [.4,.32],[.14,.48],[-.27,.44],[-.49,.19]]));
  const pier=keep(relief([[-.45,-.34],[-.18,-.49],[.4,-.32],[.48,.08],
    [.28,.29],[.31,.46],[-.21,.44],[-.31,.24],[-.49,.08]]));
  for(const node of scene.children) {
    // These unlit rectangles predate the moving, continuous water layer.
    if(/^Water(surface|_surface|_reservoir|Current)/.test(node.name)) node.visible=false;
    if(!node.isMesh || !node.name.startsWith('Exterior_Substrate_'))continue;
    const bounds=new THREE.Box3().setFromObject(node);
    const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    const broken=node.name.includes('canal_broken_bank');
    const layer=Number(node.name.slice(-1));
    node.geometry=broken?pier:ledge;
    node.rotation.set(0,0,0);
    node.position.copy(scene.worldToLocal(center));
    node.scale.copy(size);
    if (broken) {
      // Two separate abutments with exposed water between them and a fallen
      // third section. Their tops stay below the fractured Tripo road surface.
      const side=[-1,1,-.59][layer];
      node.position.x+=side*1.23;
      node.position.z+=layer===2?1.26:0;
      node.scale.set(1.83,5.9,layer===2?1.52:2.73);
      node.position.y=layer===2?-3.53:-2.98;
      node.rotation.y=side*.17;
    } else if (layer===2) {
      // Continue the footing below the waterline instead of floating in air.
      node.position.y-=2.6;
      node.scale.y+=5.2;
    }
    node.userData.finish=(!broken&&layer===1)?'bronze':'stone';
  }
}

// Outside the gameplay wall only. The panel footprint never straddles an
// entrance, intersects a neighbouring walk surface or offers a false path.
const profiles={
  // Scalloped ends of the station's platform canopies.
  '1-1':[[-.48,0],[.48,0],[.48,.3],[.4,.65],[.24,.89],[.05,1],[-.16,.96],[-.38,.77],[-.48,.42]],
  // Stepped, splayed heat sinks.
  '1-2':[[-.48,0],[.48,0],[.47,.38],[.32,.74],[.19,.74],[.14,1],[-.2,1],[-.24,.68],[-.36,.68],[-.48,.39]],
  // Waterlogged, uneven ends of dock timbers.
  '2-1':[[-.48,0],[.48,0],[.48,.79],[.22,.86],[.21,.69],[.14,.69],[.13,1],[-.13,.95],[-.14,.71],[-.21,.7],[-.22,.8],[-.48,.75]],
  // Paired lotus scrolls flaring out from the sea wall.
  '2-2':[[-.48,0],[.48,0],[.42,.42],[.29,.64],[.22,.5],[0,1],[-.2,.52],[-.28,.68],[-.45,.39]],
  // Broken mirror teeth.
  '6-1':[[-.48,0],[.48,0],[.31,.7],[.14,.47],[-.28,1],[-.23,.53],[-.46,.61]],
};
export function shoreRelief(root,map,keep) {
  const profile=profiles[map.stage];
  if(!profile)return;
  const layers=[[],[]],kind=map.stage,port=kind==='2-1',mirror=kind==='6-1';
  const width=port?1.36:mirror?2.84:3.62;
  for(const wall of map.walls) {
    const w=wall.x1-wall.x0,d=wall.z1-wall.z0,len=Math.max(w,d);
    if(len<1.7)continue;
    const n=Math.ceil(len/width);
    for(let i=0;i<n;i++) {
      const along=(i+.5)/n-.5;
      const x=(wall.x0+wall.x1)/2+(w>d?w*along:0);
      const z=(wall.z0+wall.z1)/2+(w>d?0:d*along);
      const wave=.5+.5*Math.sin(31*x+21*z);
      const radius=(port?.48:mirror?.36:.44)+wave*(mirror?1.7:.73);
      for(const sign of [-1,1]) {
        const ox=w>d?0:sign,oz=w>d?sign:0;
        const margin=radius/2+.02;
        const cx=x+ox*(margin+.11),cz=z+oz*(margin+.11);
        const rx=w>d?len/(2*n):margin,rz=w>d?margin:len/(2*n);
        if(map.walk.some(s=>cx+rx>s.x0 && cx-rx<s.x1 && cz+rz>s.z0 && cz-rz<s.z1))continue;
        const height=mirror?1.6+wave*3:port?1:.85+wave*.92;
        const top=(mirror?-.47:port?-.23:-.18)-wave*(mirror?.71:.19);
        const trim=new THREE.Matrix4().makeRotationY(Math.atan2(ox,oz));
        trim.scale(new THREE.Vector3(len/n*(mirror?.86:1),.08,radius));
        trim.setPosition(x+.13*ox,top,z+.13*oz);
        layers[1].push(trim.clone().scale(new THREE.Vector3(.93,1,.95)).setPosition(x+.13*ox,top-.19,z+.13*oz));
        layers[0].push(trim.clone().scale(new THREE.Vector3(.91,height/.08,.91))
          .setPosition(x+.13*ox,top-height/2,z+.13*oz));
      }
    }
  }
  const shape=keep(relief(profile,false));
  const roles={ '1-1':'shell','1-2':'iron','2-1':'timber','2-2':'stone','6-1':'mirror' };
  layers.forEach((list,i)=>{
    if(!list.length)return;
    const mat=keep(new THREE.MeshStandardMaterial({color:mirror?0x3d7791:0xb5c9c9}));
    const batch=keep(new THREE.InstancedMesh(shape,mat,list.length));
    batch.userData.staticCityBatch=true;
    batch.name='ShoreRelief_'+kind+'_'+i;
    batch.castShadow=false;
    batch.userData.finish=i?(mirror?'crystal':port?'timber':'bronze'):roles[kind];
    list.forEach((m,k)=>batch.setMatrixAt(k,m));
    root.add(batch);
  });
}

// Static, non-shadow-casting pipes, train trim and shore pieces span the whole map.
// Three culls each InstancedMesh as a single object. Compact its visible members
// instead, retaining the original order, colours and a small margin at screen edges.
export function prepareCityView(root, staticMeshes = null, liftRange = 0) {
  const matrix=new THREE.Matrix4(), view=new THREE.Matrix4(), frustum=new THREE.Frustum();
  const batches=[];
  // Outside the station, known static props can sit inside translated floor
  // groups. Resolve their ancestors once without touching any actor matrices.
  for (const mesh of staticMeshes ?? root.children) {
    if (!mesh.isInstancedMesh || (!staticMeshes && !mesh.userData.staticCityBatch) || mesh.castShadow) continue;
    mesh.updateWorldMatrix(true,false);
    const {geometry,instanceMatrix,instanceColor}=mesh;
    geometry.computeBoundingBox();
    const bounds=Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,matrix);
      matrix.premultiply(mesh.matrixWorld);
      const box=geometry.boundingBox.clone().applyMatrix4(matrix).expandByScalar(.15);
      // During a tower ride, each rail remains fixed to a vertically moving
      // parent. Include the entire travel even when the camera is stationary.
      box.min.y-=liftRange;
      box.max.y+=liftRange;
      return box;
    });
    // The compacted prefix can be empty on one frame and full on the next.
    mesh.frustumCulled=false;
    const matrices=instanceMatrix.array.slice(), colors=instanceColor?.array.slice();
    instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instanceColor?.setUsage(THREE.DynamicDrawUsage);
    const ids=Int32Array.from(bounds.keys());
    batches.push(()=>{
      let count=0,changed=false;
      for(let i=0;i<bounds.length;i++){
        if(!frustum.intersectsBox(bounds[i])) continue;
        const slot=count++;
        if(ids[slot]===i) continue;
        ids[slot]=i;
        changed=true;
        for(let k=0;k<16;k++) instanceMatrix.array[slot*16+k]=matrices[i*16+k];
        if(colors) for(let k=0;k<3;k++) instanceColor.array[slot*3+k]=colors[i*3+k];
      }
      mesh.count=count;
      if(!changed) return;
      for(const attr of [instanceMatrix,instanceColor]){
        if(!attr) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,count*attr.itemSize);
        attr.needsUpdate=true;
      }
    });
  }
  const previous=new THREE.Matrix4().multiplyScalar(0);
  return camera=>{
    camera.updateMatrixWorld();
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(view.equals(previous))return;
    previous.copy(view);
    frustum.setFromProjectionMatrix(view);
    for(const update of batches) update();
  };
}
