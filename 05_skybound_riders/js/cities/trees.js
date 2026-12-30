import * as T from '../../vendor/three/three.module.js';
import {block,hash,tamsui,tamsuiWidth,keelung,huangpu,pacific,signal,valleyRoad,parkway,inlet} from './profiles.js?v=r54-world';
import {colliders} from './colliders.js?v=r54-world';
import {globals,finish} from './materials.js?v=r54-world';

const {PI,sin,cos,abs,floor,min}=Math;
const vert=/* glsl */`
#include <fog_pars_vertex>
attribute vec4 grove;
attribute vec4 species;
attribute vec4 data;
attribute vec2 card;
varying vec3 pigment;
varying vec2 corner;
varying float kind;
varying float phase;
${globals}

void main(){
  phase=species.w;
  kind=data.x;
  corner=card;
  float a=phase*6.283185;
  mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 offset=position;
  offset.xz=spin*offset.xz;
  // A still trunk supports a wind-driven crown. Each cutout is fixed to a
  // different 3D branch, preserving parallax during banking and flyovers.
  float breeze=sin(clock*1.86+phase*16.+grove.x*.037)*.016;
  offset.xz+=vec2(1.,.35)*breeze*max(0.,offset.y-.31);
  vec3 p=grove.xyz+offset*grove.w;
  vec4 mvPosition=viewMatrix*vec4(p,1.);
  if(kind>.5 && kind<1.5) mvPosition.xy+=card*grove.w*data.y;
  vec3 n=normal;
  n.xz=spin*n.xz;
  pigment=species.rgb*incident(n)*data.z;
  if(kind<.5) pigment=vec3(.12,.067,.037)*incident(n);
  // Warm translucent crowns and cooler lower branches. The rim follows
  // the key light as the camera turns; trunk and collision stay planted.
  if(kind>.5){
    vec3 look=normalize(p-cameraPosition);
    float veil=max(0.,dot(look,sun));
    float rim=max(0.,dot(n,sun)*.56+.41)*smoothstep(.39,.97,position.y);
    pigment+=keyLight*(.087+.63*veil*veil)*rim*(.47+.53*phase);
    pigment+=species.rgb*vec3(.055,.069,.083);
  }
  if(kind>.5) pigment*=mix(vec3(.45,.42,.48),vec3(1.),smoothstep(.41,.89,position.y));
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;

const frag=/* glsl */`
#include <fog_pars_fragment>
varying vec3 pigment;
varying vec2 corner;
varying float kind;
varying float phase;
${globals}

void main() {
  vec3 col=pigment;
  if (kind>.5 && kind<1.5) {
    vec2 uv=corner*.053+phase;
    float coarse=texture2D(panes,uv*.18).a;
    float fine=texture2D(panes,uv).a;
    float d=dot(corner,corner);
    if(d>.24+.73*coarse+.38*fine) discard;
    col*=(.87+.47*corner.y-.17*d)*(.41+.73*fine+.41*coarse);
    #ifdef TAIPEI_SURVEY
      vec3 rainlight=mix(vec3(.014,.04,.047),vec3(.07,.118,.063),phase);
      col=col*1.49+rainlight*(.25+.61*fine+.49*max(0.,corner.y));
    #elif defined(TOKYO)
      float bud=.41*fine+.59*coarse;
      col*=vec3(.91,.76,.84)*(.61+.78*bud);
      col+=vec3(.35,.168,.083)*smoothstep(.29,.94,corner.y)*(.39+.56*bud);
    #elif defined(HOLLYWOOD)
      col+=vec3(.079,.074,.037)*(.38+.55*coarse+.24*corner.y);
    #endif
  } else if(kind>1.5 && kind<2.5) {
    // Taper each leaflet away from the rachis. Resolve the silhouette to
    // a smooth frond when the leaflet gaps become thinner than a pixel.
    float across=abs(corner.x),t=corner.y;
    float rib=t*17.3-across*1.37+phase;
    float fine=1.-smoothstep(.22,.86,fwidth(rib));
    float notch=1.-smoothstep(.053,.279,abs(fract(rib)-.5));
    float fringe=.86+.14*sin(3.14159*t)-.54*fine*notch;
    if(across>fringe)discard;
    float stem=1.-smoothstep(.04,.13,across);
    col=col*vec3(.57,.86,.51)*(.77+.28*t-.31*notch*fine);
    col+=vec3(.031,.052,.017)*(.38+.72*phase)+stem*vec3(.091,.067,.023);
  } else if(kind<.5) {
    #ifdef HOLLYWOOD
      float grain=corner.y*31.+phase*7.;
      float bark=1.-smoothstep(.17,.38,abs(fract(grain)-.5));
      col+=vec3(.036,.021,.016)*(.75+.49*bark*(1.-smoothstep(.08,.8,fwidth(grain))));
    #endif
  }
  gl_FragColor=vec4(col,1.);
  ${finish}
}
`;

// Trunks and foliage share one instanced draw for each species.
function treeGeometry(palm,quality) {
  const pos=[],uv=[],data=[],normals=[],indices=[];
  const high=quality==='high', far=quality==='far', low=quality==='low'||far;
  function vertex(p,u,v,n,kind,r=0,brightness=1){
    pos.push(...p); uv.push(u,v); normals.push(...n); data.push(kind,r,brightness,0);
  }
  function quad(){
    const i=pos.length/3-4;
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const ground=[0,1,0];
  const n=far?2:low?3:4;
  const top=palm ? .89:.57,r=palm ? .021:.026;
  for(let i=0;i<n;i++) {
    const t=2*PI*i/n,s=2*PI*(i+1)/n;
    const norm=[sin(t),0,cos(t)],next=[sin(s),0,cos(s)];
    const root=(t)=>[sin(t)*r,-.043,cos(t)*r];
    const crown=(t)=>[sin(t)*r*.57+.04,top,cos(t)*r*.57];
    vertex(root(t),0,0,norm,0);vertex(root(s),1,0,next,0);
    vertex(crown(s),1,1,next,0);vertex(crown(t),0,1,norm,0);
    quad();
  }
  if(palm) {
    const count=low?7:high?14:10, strips=3;
    for(let i=0;i<count;i++){
      const phi=i*2.39996, lift=.1+.27*(i/count);
      const length=.38-.17*i/count;
      const point=(t,side)=>{
        const span=(.018+.057*sin(t*PI))*(1.-t*.48)*side;
        const h=lift*t-.27*t*t;
        const u=length*t;
        const p=[.04+sin(phi)*u+cos(phi)*span,.88+h,cos(phi)*u-sin(phi)*span];
        vertex(p,side,t,[.58*sin(phi),.8,.58*cos(phi)],2,0,.87+.29*i/count);
      };
      for(let j=0;j<strips;j++){
        point(j/strips,-1); point(j/strips,1);
        point((j+1)/strips,1); point((j+1)/strips,-1);
        quad();
      }
    }
  } else {
    if(!low) {
      for(let i=0;i<3;i++) {
        const phi=i*2.39996;
        const dx=.29*sin(phi), dz=.29*cos(phi);
        const offset=(k,t)=>[.034+dx*t+cos(phi)*k,.31+.33*t,dz*t-sin(phi)*k];
        vertex(offset(-.022,0),0,0,ground,0);
        vertex(offset(.022,0),1,0,ground,0);
        vertex(offset(.008,1),1,1,ground,0);
        vertex(offset(-.008,1),0,1,ground,0);
        quad();
      }
    }
    const count=far?4:low?5:high?11:8;
    for(let i=0;i<count;i++) {
      const f=i/(count-1),phi=i*2.39996;
      const span=.37*Math.sqrt(1.-f);
      const n=[sin(phi)*.62,.72,cos(phi)*.62];
      const p=[.042+sin(phi)*span,.53+f*.31+.066*cos(phi*4),cos(phi)*span];
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        vertex(p,u,v,n,1,(far ? .29:.216)+.071*(1.-f)+.026*sin(i*27.45),.72+.44*f);
      }
      quad();
    }
  }
  const g=new T.InstancedBufferGeometry();
  for(const [k,a,s] of [['position',pos,3],['normal',normals,3],['card',uv,2],['data',data,4]]){
    g.setAttribute(k,new T.Float32BufferAttribute(a,s));
  }
  g.setIndex(indices);
  return g;
}
// A separate translucent pass avoids depth writes and checkerboard shadows.
function shadeBatch(ctx,sites) {
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1, 1,0,-1, 1,0,1, -1,0,1],3));
  g.setAttribute('grove',sites);
  g.setIndex([0,2,1,0,3,2]);
  g.instanceCount=0;
  const material=ctx.mat.shader('Crown shade',`
    attribute vec4 grove;
    varying vec2 uvShadow;
    varying float contact;
    uniform vec3 sun;
    #ifdef PROJECT_TERRAIN
      uniform sampler2D groundTexture;
      // Match geo-field's SW/NE diagonal exactly. The tilted contact
      // patch uses the terrain's existing texture, never a second atlas.
      float groundAt(vec2 p){
        vec2 tile=p/32.+512.;
        vec2 base=(floor(tile)+.5)/1025.;
        vec2 f=fract(tile);
        float a=texture2D(groundTexture,base).r;
        float c=texture2D(groundTexture,base+1./1025.).r;
        vec2 stepTo=f.x>f.y?vec2(1.,0.):vec2(0.,1.);
        float b=texture2D(groundTexture,base+stepTo/1025.).r;
        return a*(1.-max(f.x,f.y))+b*abs(f.x-f.y)+c*min(f.x,f.y);
      }
    #endif
    void main(){
      uvShadow=position.xz;
      vec3 p=grove.xyz;
      vec2 back=-normalize(sun.xz);
      float stretch=mix(1.76,1.03,smoothstep(.05,.38,sun.y));
      vec2 offset=back*((position.z+.59)*stretch)+vec2(back.y,-back.x)*position.x*.68;
      contact=1.;
      float plainGround=step(abs(p.y-5.),.12);
      #ifdef PROJECT_TERRAIN
        p.xz+=offset*grove.w*mix(.318,1.,plainGround);
        if(plainGround<.5){
          float rise=groundAt(p.xz)-p.y;
          contact=1.-smoothstep(.092,.157,abs(rise)/grove.w);
          p.y+=clamp(rise,-.16*grove.w,.16*grove.w);
        }
      #else
        p.xz+=offset*grove.w*plainGround;
      #endif
      p.y+=.052;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,`
    varying vec2 uvShadow;
    varying float contact;
    uniform float night;
    void main() {
      float shade=1.-smoothstep(.06,.98,dot(uvShadow,uvShadow));
      float root=1.-smoothstep(.0,.26,length(uvShadow-vec2(0.,-.59)));
      float a=max(shade,root)*(.65-.33*night)*contact;
      gl_FragColor=vec4(.014,.023,.033,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1,fog:false,
    defines:ctx.groundTexture?{PROJECT_TERRAIN:1}:{},
    uniforms:ctx.groundTexture?{groundTexture:{value:ctx.groundTexture}}:{}});
  const shade=new T.Mesh(g,material);
  shade.name='Soft foliage contact';
  shade.frustumCulled=false;
  ctx.root.add(shade);
  return shade;
}

// Every tree and shade box is proportional to its height. Fold the
// frustum support terms into two sets of six linear equations, once
// per camera. All seed sites have positive y, including reflected tests.
function canopyPlanes(low){
  const matrix=new T.Matrix4(),frustum=new T.Frustum();
  const basin=new Float64Array(30),slope=new Float64Array(30);
  let enabled=false;
  function set(camera){
    enabled=!!camera;
    if(!enabled)return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let i=0,k=0;i<6;i++,k+=5){
      const p=frustum.planes[i],n=p.normal;
      const ny=low?n.y:abs(n.y);
      const sides=abs(n.x)+abs(n.z),rise=.65*ny+.86*abs(n.y);
      basin[k]=slope[k]=n.x;
      basin[k+1]=slope[k+1]=ny;
      basin[k+2]=slope[k+2]=n.z;
      basin[k+3]=rise+2.93*sides;slope[k+3]=rise+1.05*sides;
      basin[k+4]=slope[k+4]=p.constant+1;
    }
  }
  function visible(x,y,z,h){
    if(!enabled)return true;
    const plane=abs(y-5)<.13?basin:slope;
    for(let k=0;k<30;k+=5){
      if(plane[k]*x+plane[k+1]*y+plane[k+2]*z+plane[k+3]*h+plane[k+4]<0)return false;
    }
    return true;
  }
  return {set,visible};
}

function forestBatch(ctx,palm,limit,quality=ctx.quality) {
  const geo=treeGeometry(palm,quality);
  const buf=new T.InstancedInterleavedBuffer(new Float32Array(limit*8),8).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('grove',new T.InterleavedBufferAttribute(buf,4,0));
  geo.setAttribute('species',new T.InterleavedBufferAttribute(buf,4,4));
  geo.instanceCount=0;
  const shade=shadeBatch(ctx,geo.attributes.grove);
  const paint=ctx.mat.shader('Street canopy',vert,frag,{side:T.DoubleSide,alphaTest:.5,
    defines:ctx.mapped&&ctx.id==='taipei'?{TAIPEI_SURVEY:1}:{}});
  const mesh=new T.Mesh(geo,paint);
  mesh.name=palm?'Fan palms':'Boulevard, blossom and hillside groves';
  mesh.frustumCulled=false;
  ctx.root.add(mesh);
  const source=new Float32Array(limit*8),shown=new Uint16Array(limit);
  let count=0,changed=false;
  function upload(records,hit) {
    if(records.length>limit)records.sort(quality==='far'?spread:byDistance);
    const n=min(limit,records.length);
    for(let i=0;i<n;i++){
      const {x,y,z,h,phase,colour}=records[i];
      const k=i*8, a=source;
      a[k]=x;a[k+1]=y;a[k+2]=z;a[k+3]=h;
      a[k+4]=colour.r;a[k+5]=colour.g;a[k+6]=colour.b;a[k+7]=phase;
      if(records[i].dist<360*360) {
        hit.disc(x,y,z,h*.023,y+h*.88,'tree');
        hit.disc(x,y+h*(palm ? .78:.46),z,h*(palm ? .21:.29),y+h,'tree');
      }
    }
    count=n;changed=true;
  }
  // Keep collision and species selection independent of view. The shade
  // and the crown share one buffer, so take their union, including the
  // full billboard diagonal, wind and the longest low-sun shadow at y=5.
  function submit(visible){
    const src=source,dst=buf.array;
    let n=0;
    for(let i=0,k=0;i<count;i++,k+=8){
      if(!visible(src[k],src[k+1],src[k+2],src[k+3]))continue;
      if(shown[n]!==k){shown[n]=k;changed=true;}
      n++;
    }
    if(!changed&&n===geo.instanceCount)return;
    changed=false;
    let end=0;
    for(let i=0;i<n;i++){
      const k=shown[i];
      dst[end++]=src[k];dst[end++]=src[k+1];dst[end++]=src[k+2];dst[end++]=src[k+3];
      dst[end++]=src[k+4];dst[end++]=src[k+5];dst[end++]=src[k+6];dst[end++]=src[k+7];
    }
    geo.instanceCount=shade.geometry.instanceCount=end/8;
    mesh.visible=shade.visible=end>0;
    if(!end)return;
    buf.clearUpdateRanges();
    buf.addUpdateRange(0,end);
    buf.needsUpdate=true;
  }
  return {upload,submit};
}
const palette={
  blossom:[0xffb7d5,0xff9abc,0xffdaeb,0xf985b2,0xffebf1],
  maple:[0xc74222,0xa5552b,0xce3024,0xff845c],
  oak:[0x46713b,0x345938,0x648a42,0x56612c,0x2d5535],
  brush:[0x776a2c,0x5b633c,0x6b7935,0x717044,0x3d543b],
  palm:[0x537633,0x5b7f36,0x506434,0x465e29]
};
for(const key in palette) palette[key]=palette[key].map(rgb=>new T.Color(rgb));
function parks(ctx,plant) {
  const {id}=ctx;
  if(ctx.mapped)return;
  if(id==='tokyo'){
    // A clear walk along the three gates with flowering branches above both sides.
    for(let i=-10;i<=20;i++) for(const side of [-1,1]){
      plant(-190+side*(24+5*sin(i*3.2)),i*19,17+4*sin(i*1.2),'blossom');
    }
    for(let i=0;i<665;i++){
      const x=hash(i,4,18)*735-326,z=hash(i,5,17)*726-298;
      if((abs(x-76)<88 && abs(z-76)<88) || abs(x+190)<28 || abs(x)<16 || abs(z)<11) continue;
      const pond=(x-221)**2*.36+(z+125)**2;
      if(pond<54**2 || Math.abs(x-parkway(z))<17)continue;
      plant(x,z,13+18*hash(i,1,18),i%3?'blossom':i%27?'oak':'maple');
    }
    for(let i=-25;i<=21;i++) {
      const z=i*21;
      for(const side of [-1,1]){
        plant(parkway(z)+side*(24+7*cos(z*.14)),z,16+8*sin(i*2),'blossom');
      }
    }
    for(let i=-96;i<=78;i++) {
      const z=i*17;
      for(const side of [-1,1]) {
        plant(inlet(z)+side*(305+18*sin(i*2.5)),z,17+5*cos(i*.29),i%5?'blossom':'oak');
      }
    }
    for(let i=-40;i<=40;i++) {
      const z=i*21+413;
      for (const s of [-1,1]) plant(s*17,z,13.2+sin(i*4)*3,'blossom');
    }
  } else if(id==='taipei'){
    for(let i=0;i<238;i++){
      const x=hash(i,17,513)*408-134,z=hash(i,13,724)*408-134;
      if((abs(x-110)<94 && abs(z-75)<87) || abs(x)<12 || abs(z)<12) continue;
      plant(x,z,9+11*hash(i,1,89),i%13?'oak':'maple');
    }
    for(let t=-2500;t<2800;t+=28) {
      for(const s of [-1,1]){
        plant(tamsui(t)+s*(tamsuiWidth(t)+105+18*sin(t)),t,14+sin(t*.081)*5,'oak');
        plant(tamsui(t)+s*(tamsuiWidth(t)+47+6*sin(t)),t,15+5*sin(t*.074),'oak');
        const v=t+13;
        plant(tamsui(v)+s*(tamsuiWidth(v)+52+5*cos(v)),v,9+5*sin(v*.075),'oak');
        plant(t,keelung(t)+s*(211+19*sin(t)),14+sin(t*.062)*5,'oak');
      }
    }
  } else if(id==='shanghai'){
    for(let x=-1250;x<1280;x+=18) for(const d of [-1,1]){
      plant(x,huangpu(x)+398*d,13+sin(x)*4,'oak');
    }
    for(let i=0;i<304;i++){
      const x=hash(i,5,19)*1160-537,z=hash(i,1,20)*530-62;
      if (z>huangpu(x)-402 || abs(x)<15) continue;
      plant(x,z,11+8*hash(i,3,12),'oak');
    }
  } else {
    for(let i=0;i<570;i++){
      const x=hash(i,33,85)*2560-1120,z=hash(i,15,80)*1620-1370;
      if(abs(x-signal.x)<272 && abs(z-signal.z)<56)continue;
      plant(x,z,9+16*hash(i,52,98),'brush');
    }
    for(let i=0;i<12;i++){
      const x=-88+i*64;
      plant(x,62+41*cos(i),22+7*sin(i*3.27),'palm');
      plant(x,179+7*cos(i),21+5*sin(i*7.62),'palm');
    }
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        plant(side*(135+20*i),517-24*i,58-3.2*i,'palm');
      }
    }
    for(let i=0;i<40;i++) {
      const z=287+12*i;
      for(const side of [-1,1]) {
        const x=side*(128+46*sin(i*.72)+137*hash(i,123,5));
        plant(x,z,25+24*hash(i,13,84),'palm');
      }
    }
    for(let z=-1710;z<1220;z+=46){
      for(const side of [-1,1])plant(valleyRoad(z)+42*side,z,21+6*cos(z*.037),'palm');
    }
    for(let i=-156;i<=185;i++){
      const z=3200+i*34;
      plant(pacific(z)+72+9*sin(i),z,16+5*cos(i*3.8),'palm');
    }
    for(let i=0;i<94;i++){
      for(const side of [-1,1]) plant(side*18,251+i*31,23+6*cos(i*5),'palm');
    }
  }
}

// A stable, seeded thinning avoids a hard cut through a dense park when the
// far canopy reaches its instance budget. Nearby trunks always get priority.
const byDistance=(a,b)=>a.dist-b.dist;
const spread=(a,b)=>a.dist*(.12+a.phase)-b.dist*(.12+b.phase);
export function trees(ctx) {
  const {quality,field,collision,id,seed}=ctx;
  if(id==='tokyo')fallingBlossom(ctx);
  const detail={high:1,medium:.77,low:.53}[quality];
  const hero=[];
  const detailLimit=Math.round((ctx.mapped?910:618)*detail);
  // Bucket curbside planting by street segment. All lanes remain flyable,
  // including the gaps at intersections, bridge openings and underpasses.
  const avenues=new Map();
  if(ctx.mapped){
    const {lines}=field;
    for(let k=0;k<field.routes*10;k+=10){
      const flags=lines.getUint8(k+9);
      if(flags<2||flags>5)continue;
      const x=lines.getInt16(k,true)*.5,z=lines.getInt16(k+2,true)*.5;
      const u=lines.getInt16(k+4,true)*.5-x,v=lines.getInt16(k+6,true)*.5-z;
      const len=Math.hypot(u,v);
      if(len<42)continue;
      const key=floor((x+u*.5)/512)+64*floor((z+v*.5)/512);
      if(!avenues.has(key))avenues.set(key,[]);
      avenues.get(key).push({x,z,u:u/len,v:v/len,len,width:lines.getUint8(k+8)*.125+3.5});
    }
  }
  const maxRange=1850*detail;
  const broad=forestBatch(ctx,false,detailLimit);
  const distant=forestBatch(ctx,false,Math.round((ctx.mapped?2300:936)*detail),'far');
  const palm=id==='hollywood' ? forestBatch(ctx,true,Math.round(219*detail)) : null;
  const hit=colliders();
  // Geometry, clearance, and colour of each planted grove are deterministic.
  // Resolve these once instead of re-querying the tower girders every refresh.
  function seedTree(x,z,h,kind) {
    if(ctx.custom?.paved(x,z,h*.27))return null;
    const y=field.heightAt(x,z);
    // The broad sandy foreshore of Santa Monica is open to the pier.
    if(id==='hollywood'&&ctx.mapped&&y<12&&-x*.76+z*.65>11660&&
       (x+11888)*.76-(z-4466)*.65<205)return null;
    if(ctx.mapped&&(field.land(x,z)>175||field.surface(x,z)>=80||
      // Avoid canopies on top of low roofs and across elevated decks.
      collision.probe(x,y+2.25,z,1.2)||collision.probe(x,y+h*.55,z,1.35)))return null;
    if(y<(id==='taipei'?1:2) || collision.probe(x,y+h*.7,z,1.1))return null;
    if(collision.probe(x,y+h,z,1.6))return null;
    const phase=hash(floor(x),floor(z),seed+106),options=palette[kind];
    const colour=options[floor(phase*options.length)];
    return {x,z,h,kind,dist:0,y,phase,colour};
  }
  parks(ctx,(x,z,h,kind)=>{
    const record=seedTree(x,z,h,kind);
    if(record)hero.push(record);
  });
  function blockSites(i,j,px,pz) {
    const sites=[];
    function plant(x,z,h,kind) {
      const site=seedTree(x,z,h,kind);
      if(site)sites.push(site);
    }
    const y=field.heightAt(px,pz);
    if(y<1 || y>1460)return sites;
    const hilly=y>5.2;
    const groups=ctx.mapped?(field.land(px,pz)<110?66:hilly?30:11):hilly?8:6;
    for(let k=0;k<groups;k++) {
      const row=i*(ctx.mapped?74:8)+k;
      const u=hash(row,j,seed+7),v=hash(row,j,seed+13);
      if(u<.19&&!ctx.mapped)continue;
      const offset=15+v*(block-30);
      const s=u>.56?12:-12;
      const h=ctx.mapped?6+9*hash(row,j,seed+47):8+10*u;
      const woody=id==='hollywood'&& !hilly ? 'palm' : id==='tokyo'&&k<3?'blossom':'oak';
      if(hilly||ctx.mapped){
        const blossom=id==='tokyo'&&field.land(px,pz)<120&&k%4===1;
        const dry=id==='hollywood';
        const avenue=dry&&y<100&&k%4===0;
        plant(px+u*block,pz+v*block,dry&&y>215?h*(.32+.38*v):h,
          dry?(avenue?'palm':'brush'):blossom?'blossom':'oak');
      }
      else if(k%2)plant(px+offset,pz+s,h,woody);
      else plant(px+s,pz+offset,h,woody);
    }
    return sites;
  }
  // The authored collision and ground are static. Retain only the previous
  // neighbourhood, keyed by road object or integer cell, never the full city.
  let previous=new Map(),active=new Map();
  const rows=[],palms=[],far=[];
  let ox=-Infinity,oz=-Infinity,revision=0;
  const planes=canopyPlanes(quality==='low');
  function refresh(x,z) {
    if((x-ox)**2+(z-oz)**2<128**2)return;
    ox=x;oz=z;
    rows.length=palms.length=far.length=0;
    function assign(p) {
      if(!p)return;
      const distance=(p.x-x)**2+(p.z-z)**2;
      if(distance>maxRange**2)return;
      p.dist=distance;
      if(p.kind==='palm')palms.push(p);
      else if(distance<440*440)rows.push(p);
      else far.push(p);
    }
    for(const p of hero)assign(p);
    if(ctx.mapped){
      const i0=floor(x/512),j0=floor(z/512);
      for(let i=i0-2;i<=i0+2;i++)for(let j=j0-2;j<=j0+2;j++){
        const segments=avenues.get(i+j*64);
        if(!segments)continue;
        for(const r of segments){
          if((r.x+.5*r.len*r.u-x)**2+(r.z+.5*r.len*r.v-z)**2>1050**2)continue;
          const sites=previous.get(r)||[];
          active.set(r,sites);
          // Preserve both per-site clipping and insertion order for tied distances.
          // undefined means outside the radius so far, null a failed clearance.
          let slot=-1;
          for(let t=12;t<r.len-10;t+=14)for(let side=-1;side<=1;side+=2){
            const site=sites[++slot];
            if(site===null)continue;
            if(site!==undefined){
              if((site.x-x)**2+(site.z-z)**2<=810**2)assign(site);
              continue;
            }
            const xx=r.x+t*r.u+side*r.v*r.width,zz=r.z+t*r.v-side*r.u*r.width;
            if((xx-x)**2+(zz-z)**2>810**2)continue;
            const tree=id==='hollywood'&&r.width>=8?'palm':
              id==='tokyo'&&Math.abs(xx+1420)<660&&Math.abs(zz+1480)<600?'blossom':'oak';
            sites[slot]=seedTree(xx,zz,(tree==='palm'?15:8)+4*hash(floor(xx),floor(zz),seed),tree);
            assign(sites[slot]);
          }
        }
      }
    }
    const range=900*detail, n=Math.ceil(range/block);
    const a=floor(x/block), b=floor(z/block);
    for(let j=b-n;j<=b+n;j++){
      for(let i=a-n;i<=a+n;i++){
        const px=i*block,pz=j*block;
        if((px-x)**2+(pz-z)**2>range**2)continue;
        const key=i+j*1024;
        const sites=previous.get(key)||blockSites(i,j,px,pz);
        active.set(key,sites);
        for(const site of sites)assign(site);
      }
    }
    previous.clear();
    const spare=previous;previous=active;active=spare;
    hit.clear();
    if(rows.length>detailLimit) {
      rows.sort(byDistance);
      for(let i=detailLimit;i<rows.length;i++)far.push(rows[i]);
      rows.length=detailLimit;
    }
    broad.upload(rows,hit);
    distant.upload(far,hit);
    if(palm)palm.upload(palms,hit);
    revision++;
  }
  let hadCamera=false;
  function update(x,z,camera){
    const before=revision;
    refresh(x,z);
    if(!camera&&!hadCamera&&before===revision)return;
    hadCamera=!!camera;
    planes.set(camera);
    broad.submit(planes.visible);
    distant.submit(planes.visible);
    palm?.submit(planes.visible);
  }
  function dispose(){
    previous.clear();
    rows.length=palms.length=far.length=0;
    hit.clear();
  }
  function nearTrunks(visit){
    for(const p of rows)if(p.dist<360*360)visit(p);
    // Upload sorts the overflow by priority. Only the leading entries
    // are actually drawn, including trees in the wider canopy batch.
    for(let i=0,n=min(far.length,Math.round((ctx.mapped?2300:936)*detail));i<n;i++){
      if(far[i].dist<360*360)visit(far[i]);
    }
    for(let i=0,n=min(palms.length,Math.round(219*detail));i<n;i++){
      if(palms[i].dist<360*360)visit(palms[i]);
    }
  }
  return {update,probe:hit.probe,dispose,nearTrunks,get revision(){return revision;}};
}

function fallingBlossom({root,mat,quality}) {
  const count={high:1350,medium:810,low:432}[quality];
  const pos=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    pos[3*i]=-190+55*(hash(i,9,23)-.5);
    pos[3*i+1]=hash(i,11,45);
    pos[3*i+2]=624*hash(i,4,48)-152;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  const shader=mat.shader('Sakura petals',`
    uniform float clock;
    varying float depth;
    varying float hue;
    void main() {
      vec3 p=position;
      float t=clock*.121+p.y+sin(p.z)*.35;
      hue=fract(p.z*.017);
      p.y=6.+18.*(1.-fract(t));
      p.x+=sin(t*8.+p.z)*3.5+17.*fract(t);
      p.z+=cos(t*7.+p.x)*4.;
      vec4 mvPosition=viewMatrix*vec4(p,1.);
      depth=-mvPosition.z;
      gl_Position=projectionMatrix*mvPosition;
      gl_PointSize=clamp(162./max(1.,depth),1.,9.);
    }
  `,`
    varying float depth;
    varying float hue;
    void main() {
      vec2 p=gl_PointCoord-.5;
      p.x+=p.y*(hue-.5);
      if(p.x*p.x*2.42+p.y*p.y>.24)discard;
      gl_FragColor=vec4(1.,.51+hue*.37,.67+hue*.24,.83*(1.-smoothstep(90.,240.,depth)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,{transparent:true,depthWrite:false,fog:false});
  const petals=new T.Points(geometry,shader);
  petals.name='Wind along the shrine path';
  root.add(petals);
}
