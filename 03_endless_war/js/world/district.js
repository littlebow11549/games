import { atelierDistrict } from './atelier-district.js';
import { masterDistrict } from './master-district.js';
import { studioDistrict } from './studio-district.js';
import * as THREE from 'three';
import { terrainMap } from './terrain-maps.js';
import { WORLD } from '../core/config.js';

// AR-056. Coordinates are in the same world as the rooms, below the playable deck.
// A local landmark at a bend reads differently to a repeated floor texture.
const views = {
  '1-1': [[38,83,17],[49,67,23],[17,36,25],[63,37,23],[35,1,28]],
  '1-2': [[61,105,17],[40,73,22],[78,51,18],[73,16,19],[60,33,15]],
  '2-1': [[58,165,15],[49,148,14],[39,104,19],[69,81,18],[49,40,14],[66,22,15]],
  '2-2': [[49,12,17],[36,-4,20],[45,36,23],[20,56,17],[53,88,19],[66,128,27],[47,169,22]],
};
export const districtKey=id=>Object.hasOwn(views,id) ? '_district_'+Object.keys(views).indexOf(id) : null;

function scenery(root,map,keep,time) {
  const chapter=map.stage[0],index=Object.keys(views).indexOf(map.stage);
  const art=keep(terrainMap(districtKey(map.stage)));
  const geo=keep(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const material=keep(new THREE.ShaderMaterial({
    uniforms:{chart:{value:art},time},defines:{ZONE:index},depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D chart; uniform float time;
      varying vec2 st;
      void main(){
        vec2 shore=min(st,1.-st);
        float rim=smoothstep(.01,.17,shore.x)*smoothstep(.012,.21,shore.y);
        vec3 c=texture2D(chart,st).rgb;
        #if ZONE==0
          c*=.85;
          c+=vec3(.18,.071,.014)*smoothstep(.29,.84,c.r)*(.6+.4*sin(3.*time-18.*st.x));
        #elif ZONE==1
          float pulse=.5+.5*cos(time*2.5-length((st-vec2(.205,.56))*vec2(2.,1.))*17.);
          c*=vec3(.75+.38*pulse,.71+.28*pulse,.75);
        #elif ZONE==2
          c+=vec3(.16,.071,.022)*smoothstep(.38,.72,c.r)*(.72+.28*sin(3.6*time));
        #else
          float ray=sin(58.*st.x-14.*st.y+sin(time*.8+8.*st.y));
          c=c*vec3(.54,.88,.96)+vec3(.014,.12,.14)*max(c.g,.04)*pow(.5+.5*ray,3.);
        #endif
        gl_FragColor=vec4(c,rim*.97);
        #include <colorspace_fragment>
      }`
  }));
  const items=views[map.stage];
  const layer=keep(new THREE.InstancedMesh(geo,material,items.length));
  layer.name='DistrictVista';
  items.forEach(([x,z,w],i)=>{
    const m=new THREE.Matrix4().makeScale(w,1,w*.56);
    layer.setMatrixAt(i,m.setPosition(x,chapter==='1'?-1.15:-.62,z));
  });
  layer.renderOrder=-7;
  root.add(layer);
  return art;
}

// A continuous run of treads follows each straight span. Only the elbows overlap.
// Keep the passage at the authored width and stop at the original doorway planes.
export function bridgeSpans(map) {
  const spans=[];
  for (const link of map.links) {
    const path=[];
    for(const p of link.path) {
      const b=path.at(-1),a=path.at(-2);
      if(b && b.x===p.x && b.z===p.z)continue;
      if(a && ((a.x===b.x&&b.x===p.x)||(a.z===b.z&&b.z===p.z))) path.pop();
      path.push(p);
    }
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      const length=Math.hypot(b.x-a.x,b.z-a.z);
      if(length===0)continue;
      spans.push({a,b,length,first:i===1,last:i===path.length-1,link:link.i});
    }
  }
  return spans;
}
function treads(root,map,keep) {
  const width=WORLD.corridorW-.13, half=width/2;
  const positions=[],uv=[],indices=[];
  for(const {a,b,length,first,last} of bridgeSpans(map)){
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
    const start=first?0:-half,end=last?length:length+half;
    const depth=dx?.019:.014;
    const n=positions.length/3;
    for(const [across,t] of [[-half,start],[-half,end],[half,end],[half,start]]){
      positions.push(a.x+dx*t+dz*across,depth,a.z+dz*t-dx*across);
      uv.push(across/width+.5,(t-start)/(end-start)*Math.max(1,Math.round((end-start)/width)));
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const art=keep(terrainMap(districtKey(map.stage).replace('district','walk')));
  art.wrapT=THREE.MirroredRepeatWrapping;
  const mat=keep(new THREE.MeshBasicMaterial({map:art,color:0xd6dae0}));
  const deck=new THREE.Mesh(geo,mat);
  deck.name='BridgeTreads';deck.visible=false;
  root.add(deck);
  return deck;
}

// Test both sides of a point against the union of ALL corridors. At an elbow,
// never allow the side rails to extend across a traversable turn.
export function bridgeEdges(map) {
  const half=WORLD.corridorW*.5;
  const edges=[];
  const inside=(x,z)=>map.walk.some(a=>x>a.x0&&x<a.x1&&z>a.z0&&z<a.z1);
  for(const {a,b,link} of bridgeSpans(map)){
    const len=Math.hypot(b.x-a.x,b.z-a.z);
    if(len<.01)continue;
    const ux=(b.x-a.x)/len, uz=(b.z-a.z)/len;
    const n=Math.ceil(len/1.15);
    for(let j=0;j<n;j++) for(const sign of [-1,1]){
      const x=a.x+ux*(j+.5)*len/n+sign*uz*half;
      const z=a.z+uz*(j+.5)*len/n-sign*ux*half;
      const free=[-.47,0,.47].every(t=>!inside(x+ux*t*len/n+.05*sign*uz,z+uz*t*len/n-.05*sign*ux));
      if(free) edges.push({x,z,len:len/n,ux,uz,sign,link});
    }
  }
  return edges;
}

export function district(root,stage,keep,time) {
  const {map}=stage;
  if (!views[map.stage]) return;
  studioDistrict(root,stage,keep,time);
  masterDistrict(root,stage,keep);
  const chart=scenery(root,map,keep,time);
  atelierDistrict(root,stage,keep,time,chart);
  const deck=treads(root,map,keep);
  const zone=map.stage, port=zone==='2-1',temple=zone==='2-2',reactor=zone==='1-2';
  const casing=temple?0x15443f:port?0x593b28:0x203547;
  const bronze=temple?0xcaa46a:0x95653a;
  const body=[],glass=[];
  const block=keep(new THREE.BoxGeometry());
  const steel=keep(new THREE.MeshStandardMaterial({metalness:.36,roughness:.52}));
  const lens=keep(new THREE.MeshBasicMaterial({toneMapped:false}));
  for(const e of bridgeEdges(map)){
    const {x,z,len,ux,uz,sign}=e;
    function bar(along,out,y,w,h,d,tint,list=body) {
      const m=new THREE.Matrix4().makeRotationY(-Math.atan2(uz,ux));
      m.scale(new THREE.Vector3(w,h,d));
      list.push([m.setPosition(x+along*ux+out*sign*uz,y,z+along*uz-out*sign*ux),tint,e.link]);
    }
    bar(0,.08,-.24,len+.015,.57,.32,casing);
    bar(0,.05,.06,len+.02,.054,.24,bronze);
    bar(0,.13,.32,len+.01,.085,.09,casing);
    bar(0,.13,.39,len+.01,.036,.13,bronze);
    bar(-len*.42,.11,.15,.115,.77,.21,casing);
    bar(-len*.42,.11,.54,.18,.058,.26,bronze);
    bar(0,.09,.21,len*.69,.052,.12,0xffffff,glass);
    if (temple)bar(0,.1,.135,len*.28,.038,.15,bronze);
    if (port) {
      bar(-len*.42,.115,.62,.12,.1,.16,0xffffff,glass);
      bar(-len*.42,.115,.7,.17,.062,.22,bronze);
    }
  }
  function batch(items,mat,name){
    const b=keep(new THREE.InstancedMesh(block,mat,items.length));
    b.name=name;
    b.frustumCulled=false;
    for(const item of items)item[1]=new THREE.Color(item[1]);
    root.add(b);return b;
  }
  const rail=batch(body,steel,'BridgeRail');
  const light=batch(glass,lens,'BridgeLight');
  const open=new THREE.Color(reactor?0xffac48:port?0xffd38c:temple?0x8bffdc:0x56eaff);
  const closed=new THREE.Color(0xeb5733);
  // Compact the visible instance ranges only after the camera changes cells.
  let last='';
  function update(){
    if(!deck.visible && deck.material.map.image)deck.visible=true;
    const rig=stage.g.camRig;
    const x=Math.round(rig.focus.x/5)*5,z=Math.round(rig.focus.z/5)*5;
    const cell=[x,z,rig.portrait,rig.boss,stage.openLocks.size].join('/');
    if(last===cell)return;
    last=cell;
    const dx=rig.boss?48:rig.portrait?14:27,dz=rig.boss?43:rig.portrait?25:16;
    for(const [mesh,items] of [[rail,body],[light,glass]]){
      let n=0;
      for(const [matrix,tint,link] of items){
        const p=matrix.elements;
        if(Math.abs(x-p[12])>dx||Math.abs(z-p[14])>dz) continue;
        const locked=map.links[link].lock&&!stage.openLocks.has(link);
        mesh.setMatrixAt(n,matrix);
        mesh.setColorAt(n++,mesh===rail ? tint : locked ? closed : open);
      }
      mesh.count=n;
      if(n) {
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
      }
    }
  }
  update();
  return update;
}
