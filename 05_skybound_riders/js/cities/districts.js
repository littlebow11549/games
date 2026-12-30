import * as T from '../../vendor/three/three.module.js';
import {block,hash,huangpu,keelung,xinyiCurve,tamsui,tamsuiWidth,la,valleyRoad,parkway} from './profiles.js?v=r52-ar122';
import {globals,glazing,finish} from './materials.js?v=r52-ar122';

const streetVert = /* glsl */`
#include <fog_pars_vertex>
attribute vec2 finishType;
varying vec3 world, vNormal;
varying vec4 spec;
varying vec2 panel;
void main(){
  vec4 site = vec4(instanceMatrix[3].xyz,instanceMatrix[1][1]);
  vec4 scale = vec4(instanceMatrix[0][0],instanceMatrix[2][2],finishType);
  world = (instanceMatrix*vec4(position,1.)).xyz;
  vNormal = normal;
  float span = abs(normal.x)>.01 ? scale.y:scale.x;
  float floors = max(1.,floor(site.w/3.68));
  float cols = max(1.,floor(span/(scale.z>1.5 ? 3.5 : 2.81)));
  panel = uv * vec2(cols,floors);
  if (normal.y>.9) panel = uv * scale.xy;
  spec = vec4(scale.zw,uv.y,site.w);
  vec4 mvPosition = viewMatrix*vec4(world,1.);
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;

const streetFrag = /* glsl */`
#include <fog_pars_fragment>
varying vec3 world, vNormal;
varying vec4 spec;
varying vec2 panel;
${globals}
${glazing}
void main(){
  float kind=spec.x, phase=spec.y, height=spec.w;
  vec3 n = vNormal;
  vec3 paint = mix(vec3(.095,.122,.164),vec3(.68,.60,.48),phase);
  if (phase>.61 && phase<.82) paint=vec3(.51,.55,.60);
  if (phase>.28 && phase<.44) paint=vec3(.29,.16,.12);
  #ifdef TOKYO
    paint = mix(paint,vec3(.68,.65,.63),.22);
  #elif defined(HOLLYWOOD)
    paint = mix(paint,vec3(.58,.37,.19),.18);
  #elif defined(TAIPEI)
    paint = mix(paint,vec3(.22,.28,.34),.18);
  #endif
  vec3 col;
  if(n.y>.9) {
    vec4 q=texture2D(panes,panel/205.);
    col = paint*incident(n)*(.53+.17*q.b);
    float stripe = smoothstep(.85,.92,fract(panel.x/5.));
    col *= .91+.13*stripe;
    if (height>12.) {
      vec2 vents = abs(fract(panel*.115)-.5);
      float rib = step(.33,vents.x)*step(.35,vents.y);
      col *= .81+.54*rib;
      float heli = 1.-smoothstep(.04,.18,abs(length(panel-vec2(12.))-6.96));
      col += vec3(.38,.32,.21)*heli*step(.62,phase);
    }
    #ifdef TOKYO
      col *= mix(vec3(.66,.89,1.1),vec3(1.08,.77,.66),step(.69,phase));
    #endif
  } else if(kind>3.5) {
    col = paint*incident(n);
    col *= .69+.26*texture2D(panes,panel*.041).b;
  } else {
    if(kind<1.5) {
      paint=mix(vec3(.055,.143,.22),vec3(.33,.46,.57),phase);
      if(phase>.79) paint=vec3(.38,.26,.20);
      #ifdef TAIPEI
        if(phase<.42) paint=vec3(.084,.36,.33);
      #elif defined(SHANGHAI)
        paint *= vec3(.91,.86,1.47);
      #elif defined(HOLLYWOOD)
        if(phase>.33) paint=vec3(.52,.33,.18);
      #endif
    }
    col=facade(world,n,panel,paint,kind,phase);
    #ifdef TAIPEI
      float windowLine=step(.969,fract(panel.y*.151));
      col+=windowLine*vec3(.32,.14,.043)*step(.62,phase);
    #endif
    float top=(1.-spec.z)*height;
    float foot=spec.z*height;
    float cornice=1.-smoothstep(.45,1.5,top);
    float base=smoothstep(0.,9.,foot);
    float edge=1.-smoothstep(.012,.029,abs(fract(panel.x*.1)-.5));
    col *= .56+.36*base+.14*spec.z;
    col += cornice*paint*.095;
    if(height>83.) {
      vec3 led = mix(vec3(.07,.53,1.),vec3(1.,.48,.105),phase);
      #ifdef TAIPEI
        led=mix(vec3(1.,.37,.08),vec3(1.,.015,.026),step(.56,phase));
        led*=1.82;
      #endif
      #ifdef SHANGHAI
        if(phase>.7) led=vec3(.96,.07,.51);
        led *= 1.29+.88*fract(phase*7.07);
      #endif
      float mast = edge*step(0.73,phase)*(1.-smoothstep(.12,.45,fwidth(panel.x)));
      col += led*night*(cornice*1.43+mast*.21);
      #ifdef SHANGHAI
        float band=smoothstep(.25,.42,phase)*(1.-smoothstep(.40,.74,phase));
        float chase=.68+.24*sin(world.y*.084-clock*1.7+phase*11.);
        float ribbon = 1.-smoothstep(.024,.07,abs(fract(panel.x*.1667)-.5));
        col += vec3(.18,.29,1.)*chase*band*ribbon;
      #endif
    }
    col += (1.-smoothstep(.0,1.3,abs(foot-3.2)))*vec3(.97,.61,.27)*(.04+.26*night);
    if (kind<1.5 && phase>.833 && phase<.904) {
      vec3 poster=mix(vec3(.12,.86,1.),vec3(1.,.19,.027),phase);
      float banner=step(0.,foot-9.) * step(foot,22.) * step(1.25,panel.x) * step(panel.x,6.75);
      vec2 pattern = abs(fract(panel*vec2(.90,2.))-.5);
      float mark = smoothstep(.25,.4,pattern.y) * step(.11,pattern.x);
      col=mix(col,poster*(.08+mark*1.9+night*.44),banner*.84);
    }
  }
  // Keep the immediate street sharply defined while giving the opposite
  // bank and successive neighbourhoods their own atmospheric depth.
  float distanceBand=smoothstep(170.,2500.,length(world-cameraPosition));
  #ifdef SHANGHAI
    col=mix(col,vec3(.091,.043,.209),.41*distanceBand);
  #elif defined(TOKYO)
    col=mix(col,vec3(.276,.35,.463),.38*distanceBand);
  #elif defined(HOLLYWOOD)
    col=mix(col,vec3(.44,.187,.114),.29*distanceBand);
  #endif
  gl_FragColor=vec4(col,1.);
  ${finish}
}
`;

const shadowVert = /* glsl */`
#include <fog_pars_vertex>
attribute vec4 site, scale;
uniform vec3 sun;
void main() {
  vec2 base = site.xz + position.xz*scale.xy;
  base -= sun.xz*min(140.,site.w/sun.y)*(position.y+.5);
  vec4 mvPosition = viewMatrix*vec4(base.x,5.07,base.y,1.);
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;
const shadowFrag = /* glsl */`
#include <fog_pars_fragment>
uniform float night;
void main(){
  gl_FragColor = vec4(.017,.023,.051,.40-.26*night);
  ${finish}
}
`;

const tileWidth = 8;
const step = block*tileWidth;
const keyOf = (i,j) => i+j*1024;
const towerBase = new T.BoxGeometry(1,1,1);
// District buildings sit on the terrain or a larger terrace. Drop hidden bases.
towerBase.setIndex(Array.from(towerBase.index.array).filter(i=>towerBase.attributes.normal.getY(i)>-.5));
towerBase.clearGroups();
const {abs,min,max,sqrt} = Math;

function reserved(id,x,z) {
  if (id==='taipei') {
    return (abs(x-76)<205 && abs(z-76)<205) ||
      (abs(x-532)<220 && abs(z+228)<225) ||
      (abs(x+1340)<230 && abs(z+228)<238) ||
      (abs(x-912)<85 && abs(z-keelung(x))<610);
  }
  if (id==='shanghai') {
    return (x>-615 && x<764 && z>-310 && z<615) || abs(z-huangpu(x))<510 ||
      (abs(x+1824)<85 && abs(z-huangpu(x))<740) ||
      (abs(x-1672)<85 && abs(z-huangpu(x))<800);
  }
  if (id==='tokyo') {
    return abs(x-76)<385 && abs(z-76)<385 ||
      abs(x-1750)<290 && abs(z+2080)<270 ||
      abs(x-1550)<270 && z>1380 && z<3630 ||
      abs(x+442)<333 && abs(z+855)<311;
  }
  return (abs(x-1368)<242 && abs(z-1368)<242) || (abs(x-la.x)<340 && abs(z-la.z)<320) ||
    (abs(z-1368)<89 && x>-3950 && x<4880) ||
    (abs(x-1368)<89 && z>190 && z<4600);
}

function createBlock(ctx,i,j) {
  const {id,profile,field,seed}=ctx;
  const cx=(i+.5)*block, cz=(j+.5)*block;
  if(reserved(id,cx,cz)) return null;
  if(abs(field.heightAt(cx,cz)-5)>.65) return null;
  const r=hash(i,j,seed);
  const suburban=Math.min(1,Math.hypot(cx,cz)*.000113);
  if(r < .032 + .31*suburban) return null;
  let district = 0;
  for(const [x,z,s] of profile.downtowns) {
    const d = ((x-cx)**2+(z-cz)**2)/(s*s);
    district = max(district,1/(1+2.8*d));
  }
  const residential = r>.46+district*.39;
  const gridX = residential ? 3: r<.24 ? 1:2;
  const gridZ = 2;
  const buildings=[];
  for(let a=0;a<gridX;a++){
    for(let b=0;b<gridZ;b++){
      const u=i*4+a, v=j*4+b;
      const t=hash(u,v,seed+7);
      if(t<.077) continue;
      const phase=hash(u,v,seed+327);
      const w=gridX===1 ? 78+phase*27 : 111/gridX*(.74+t*.29);
      const d=54*(.56+.46*phase);
      const x=cx+126*((a+.5)/gridX-.5)+(t-.5)*4;
      const z=cz+126*((b+.5)/gridZ-.5)+(phase-.5)*5;
      if(ctx.routes.some(p=>abs(x-p.x)<p.rx+w*.5+2 && abs(z-p.z)<p.rz+d*.5+2))continue;
      if(id==='hollywood' && z>-2050 && z<1370 && abs(x-valleyRoad(z))<w*.5+38)continue;
      if(id==='taipei'){
        if(z>-842 && z<1920 && abs(x-xinyiCurve(z))<w*.5+41) continue;
        if(abs(x-tamsui(z))<tamsuiWidth(z)+120+w*.5) continue;
        if(z>198 && z<900 && x<0 && x>-585 && abs(z-320)<61) continue;
      }
      if(id==='tokyo' && z>-816 && z<1330 && abs(x-parkway(z))<w*.5+39) continue;
      const y=field.heightAt(x,z);
      if(abs(y-5)>.15 || abs(field.heightAt(x-.53*w,z-.53*d)-5)>1 ||
        abs(field.heightAt(x+.53*w,z+.53*d)-5)>1 ||
        abs(field.heightAt(x-.53*w,z+.53*d)-5)>1 ||
        abs(field.heightAt(x+.53*w,z-.53*d)-5)>1) continue;
      const elevation=hash(u,v,seed+415);
      const core=(residential ? 50:218)*district*(elevation*elevation+.09);
      const cap=id==='hollywood' ? 18:36;
      let h=8+(cap*phase+core)*(1-.55*suburban);
      if(abs(x)<355 && z>0 && z<1790) h=min(h,id==='tokyo'? 70:121);
      if(id==='taipei'){
        if(z>80 && z<1180 && x<1 && x>-444)h=min(h,18+42*phase);
        if(z>150 && z<1220 && x>7 && x<450)h=min(h,36+71*phase);
        if(z<98 && z>-1600 && x<0 && x>-1800)h*=1.22;
      }
      if(id==='tokyo') {
        if(x<0 && z<0 && abs(x-z*.58)<770) h=min(h,82);
        if(z>-900 && z<340 && abs(x-(658-z)*.56)<226) h=min(h,22+phase*37);
      }
      if(id==='hollywood' && z>-1640 && z<1390 && x<1100 && x>-2200)h=min(h,19+56*phase);
      const style = residential ? (phase>.37 ? 2:3) : (t<.4?3:1);
      const setBack = h>98 && phase>.42;
      const baseH=setBack?h*.79:h;
      const boxes=[x,4,z,w,baseH,d,style,phase];
      if(setBack) boxes.push(x,3.8+baseH,z,w*.8,h-baseH+.2,d*.81,style,phase);
      // Mechanical floors, a second penthouse and narrow antenna change the roof silhouette.
      if(phase<.9) {
        const mechanicalW=min(w*.65,d*(.21+.29*t));
        boxes.push(x-w*.109,3.6+h,z+d*(.18-elevation*.31),mechanicalW,2.7+phase*4,d*.34,4,phase*.65);
        if(phase>.55 && h>26)boxes.push(x+w*.23,3.81+h,z-d*.23,w*.26,2.46,d*.21,4,.17);
        if(h>57 && phase<.6) {
          boxes.push(x+w*.22,3.6+h,z+d*.19,5,5.2,6,4,phase);
          if(h>120) boxes.push(x,7+h,z,.81,13.7,1.2,4,.68);
        }
      }
      buildings.push(boxes);
    }
  }
  return buildings;
}

function shadowGeometry(rows,sun) {
  // The orthogonal projection of an upright box on a level lot has six
  // boundary points. Submit only the hull so each receiver is blended once.
  const sx=sun[0]>0?-.5:.5,sz=sun[2]>0?-.5:.5;
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    -sx,-.5,-sz, -sx,-.5,sz, -sx,.5,sz, sx,.5,sz, sx,.5,-sz, sx,-.5,-sz
  ],3));
  const indices=[0,1,2,0,2,3,0,3,4,0,4,5];
  g.setIndex(sx*sz>0 ? indices:indices.reverse());
  const data=new T.InstancedInterleavedBuffer(new Float32Array(rows),8,1);
  g.setAttribute('site',new T.InterleavedBufferAttribute(data,4,0));
  g.setAttribute('scale',new T.InterleavedBufferAttribute(data,4,4));
  return g;
}

function buildTile(ctx,i,j,mats) {
  const x=(i+.5)*step, z=(j+.5)*step;
  const cells=[], towers=[], medium=[], small=[], close=[], shadows=[];
  const {field,profile}=ctx;
  const dx=profile.sun[0]/profile.sun[1],dz=profile.sun[2]/profile.sun[1];
  for(let b=0;b<tileWidth;b++){
    for(let a=0;a<tileWidth;a++){
      const list=createBlock(ctx,i*tileWidth+a,j*tileWidth+b);
      cells.push(list);
      if (!list) continue;
      for(const boxes of list){
        for(let k=0;k<boxes.length;k+=8){
          const px=boxes[k],py=boxes[k+1],pz=boxes[k+2],w=boxes[k+3],h=boxes[k+4],d=boxes[k+5];
          const body=boxes[k+6]!==4;
          const group=body ? (h>78 || py>10 ? towers : h>32 ? medium:small) : close;
          group.push(px,py+h*.5,pz,h,w,d,boxes[k+6],boxes[k+7]);
          if(k===0 && abs(field.heightAt(px-dx*h,pz-dz*h)-5)<.1){
            shadows.push(px,py+h*.5,pz,h,w,d,0,0);
          }
        }
      }
    }
  }
  if(!towers.length && !medium.length && !small.length) return {x,z,cells};
  const bodies=towers.concat(medium,small,close);
  function add(rows,material,title) {
    const g=shadowGeometry(rows,profile.sun);
    g.boundingSphere=new T.Sphere(new T.Vector3(x,82,z),step*.84);
    const mesh=new T.Mesh(g,material);
    mesh.name=title;
    ctx.root.add(mesh);
    return mesh;
  }
  // Keep true instance transforms so geometry-only QA and standard Three.js
  // raycasts see the same building positions as the custom facade shader.
  const count=bodies.length/8, finishType=new Float32Array(count*2);
  const box=towerBase.clone(), mesh=new T.InstancedMesh(box,mats.buildings,count);
  mesh.name='District '+i+' / '+j;
  mesh.boundingSphere=new T.Sphere(new T.Vector3(x,82,z),step*.84);
  const matrix=mesh.instanceMatrix.array;
  for(let f=0;f<count;f++){
    const u=f*8, m=f*16;
    matrix[m]=bodies[u+4];matrix[m+5]=bodies[u+3];matrix[m+10]=bodies[u+5];
    matrix[m+12]=bodies[u];matrix[m+13]=bodies[u+1];matrix[m+14]=bodies[u+2];
    finishType[2*f]=bodies[u+6];finishType[2*f+1]=bodies[u+7];
  }
  box.setAttribute('finishType',new T.InstancedBufferAttribute(finishType,2));
  ctx.root.add(mesh);
  const shade=shadows.length ? add(shadows,mats.shadows,'Projected shade') : null;
  const counts=[towers.length,towers.length+medium.length,bodies.length-close.length,bodies.length].map(n=>n/8);
  return {x,z,cells,mesh,shade,counts};
}

export function districts(ctx) {
  const {quality,root,mat}=ctx;
  const cache=new Map();
  const detail = {low:.64,medium:.84,high:1}[quality];
  const shadeRange=quality==='low'?1430:2240;
  const reach = 5830*detail;
  const mats={
    buildings:mat.shader('Penthouses and offices',streetVert,streetFrag),
    shadows:mat.shader('Sun projection',shadowVert,shadowFrag,{
      transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1
    })
  };
  function release(tile){
    if(tile.mesh){
      root.remove(tile.mesh);
      tile.mesh.dispose();
      tile.mesh.geometry.dispose();
      if(tile.shade){
        root.remove(tile.shade);
        tile.shade.geometry.dispose();
      }
    }
  }
  function fetch(i,j) {
    const key=keyOf(i,j);
    let tile=cache.get(key);
    if(!tile) {
      tile=buildTile(ctx,i,j,mats);
      cache.set(key,tile);
    }
    return tile;
  }
  let ux=-Infinity,uz=-Infinity;
  const pending=[];
  function show({mesh,shade,counts},d2) {
    if(!mesh)return;
    const d=max(0,sqrt(d2)-step*.63)/detail;
    const level=d<1250?3:d<3440?2:d<4750?1:0;
    mesh.count=counts[level];
    mesh.visible=counts[level]>0;
    if(shade) {
      shade.visible=d<shadeRange;
      shade.geometry.instanceCount=shade.geometry.attributes.site.count;
    }
  }
  function schedule(x,z){
    ux=x;uz=z;
    pending.length=0;
    for(const [key,tile] of cache) {
      const d2=(tile.x-x)**2+(tile.z-z)**2;
      if(d2>(reach+step*2)**2) {
        release(tile);
        cache.delete(key);
      } else if(tile.mesh) {
        tile.mesh.visible=false;
        if(tile.shade) tile.shade.visible=false;
      }
    }
    const range=reach+step*.72;
    for(let j=Math.floor((z-range)/step);j<=Math.floor((z+range)/step);j++){
      for(let i=Math.floor((x-range)/step);i<=Math.floor((x+range)/step);i++){
        const d2=((i+.5)*step-x)**2+((j+.5)*step-z)**2;
        if(d2>range*range) continue;
        const existing=cache.get(keyOf(i,j));
        if(existing) show(existing,d2);
        else pending.push({i,j,d2});
      }
    }
    pending.sort((a,b)=>b.d2-a.d2);
  }
  function construct() {
    const {i,j,d2}=pending.pop();
    show(fetch(i,j),d2);
  }
  async function prime({x,z}) {
    schedule(x,z);
    while(pending.length) {
      construct();
      await ctx.yieldIfBusy();
    }
  }
  function update(x,z) {
    if((x-ux)**2+(z-uz)**2>=90*90) schedule(x,z);
    // Only a teleport can expose unbuilt near tiles. At normal flight speeds
    // a newly streamed block enters far beyond the nearest collision checks.
    if(pending.length) {
      do construct(); while(pending.length && pending[pending.length-1].d2<step*step*5);
    }
  }
  function probe(x,y,z,r=1) {
    if(y-r>350 || y+r<3.3) return null;
    let top=-Infinity;
    for(let j=Math.floor((z-r)/block);j<=Math.floor((z+r)/block);j++){
      for(let i=Math.floor((x-r)/block);i<=Math.floor((x+r)/block);i++){
        const tx=Math.floor(i/tileWidth),tz=Math.floor(j/tileWidth);
        const tile=cache.get(keyOf(tx,tz));
        const list=tile ? tile.cells[(i-tx*tileWidth)+(j-tz*tileWidth)*tileWidth] : createBlock(ctx,i,j);
        if(!list) continue;
        for(const body of list) {
          for(let k=0;k<body.length;k+=8) {
            const high=body[k+1]+body[k+4];
            if(high<=top || high<y-r || body[k+1]>y+r) continue;
            const a=max(0,abs(body[k]-x)-body[k+3]*.5);
            const b=max(0,abs(body[k+2]-z)-body[k+5]*.5);
            if(a*a+b*b<=r*r) top=high;
          }
        }
      }
    }
    return top>-Infinity ? {kind:'building',top} : null;
  }
  function dispose(){
    for(const tile of cache.values()) release(tile);
    cache.clear();
    mats.buildings.dispose();
    mats.shadows.dispose();
  }
  return {prime,update,probe,dispose};
}
