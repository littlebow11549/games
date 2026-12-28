// AR-075 2B-2: what turns 3-6 into the approved treasury. Polished stone that mirrors the ceiling lamps, light
// leaking round the vault door, brass kerbs, teller counters, strongboxes, potted plants, coins and gold dust.
// Nothing here collides, moves the route or uses the red and orange of the warnings.
import * as T from '../../vendor/three/three.module.min.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import {shared} from './campus-material.js?v=20261228light1';
import {rng} from './stage-kit.js?v=20261226duo';
import {edgeSpots} from './night-atmo.js?v=20261228light1';

const PI=Math.PI,FILES={marks:'decal_lobby',plants:'plants_office'};
export const BUILT_COUNTER='built/teller-counter',BUILT_STRONGBOX='built/strongbox';

export async function loadTreasury(art){
  const loader=new T.TextureLoader(),names=Object.keys(FILES),got=await Promise.allSettled(names.map(k=>loader.loadAsync(new URL('atmo/'+FILES[k]+'.webp',art).href)));
  // The room is complete without these layers, so a missing file never blocks it.
  if(got.some(l=>l.status==='rejected')){for(const l of got)l.value?.dispose();console.warn('Treasury layers unavailable');return null;}
  return Object.fromEntries(names.map((k,i)=>{const t=got[i].value;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return [k,t];}));
}

/** The delivered brass, calmed down: at full contrast it reads as wood and drifts to orange. */
export function calmBrass(image,color='#c79c4a',amount=.30){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,256,256);g.globalAlpha=amount;g.drawImage(image,0,0,256,256);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}

/** Cast brass seen face on: `edge` lights the rim of a trough, otherwise the sheet follows the kerb profile. */
export function brassTrim(image,edge=false){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#b78f47';g.fillRect(0,0,256,256);g.globalAlpha=.22;g.drawImage(image,0,0,256,256);g.globalAlpha=1;
  const band=(y,h,col,a)=>{g.globalAlpha=a;g.fillStyle=col;g.fillRect(0,y,256,h);g.globalAlpha=1;};
  if(edge){band(0,26,'#ffe6a0',.55);band(26,5,'#3c2a10',.45);band(222,34,'#2e2210',.40);band(222,4,'#ffe6a0',.35);for(const x of[126]){g.fillStyle='#3a2a12';g.globalAlpha=.4;g.fillRect(x,31,4,191);}}
  else{ // v: .60 foot, .42 top of the face, .36 front edge, .04 back edge
    const y=v=>256*(1-v);const face=g.createLinearGradient(0,y(.42),0,y(.60));face.addColorStop(0,'#2a1d0a20');face.addColorStop(1,'#2a1d0a90');g.fillStyle=face;g.fillRect(0,y(.60),256,y(.42)-y(.60));
    band(y(.42),y(.30)-y(.42),'#ffe9ac',.62);band(y(.09),y(.02)-y(.09),'#3a2a12',.35);
    g.fillStyle='#3a2a12';g.globalAlpha=.5;g.fillRect(0,0,3,256);g.fillStyle='#ffe9ac';g.globalAlpha=.4;g.fillRect(3,0,2,256);
    // Slow sheen along the length, as if the lamps ran over it.
    g.globalAlpha=1;for(const [x,w] of[[64,46],[176,30]]){const s=g.createLinearGradient(x-w,0,x+w,0);s.addColorStop(0,'#fff0c000');s.addColorStop(.5,'#fff0c066');s.addColorStop(1,'#fff0c000');g.fillStyle=s;g.fillRect(x-w,0,w*2,256);}
  }
  g.globalAlpha=1;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}

// ---- furniture: bevelled boxes in three materials, front and back alike so a counter may stand either way round
function kit(){
  const parts={gold:[],green:[],stone:[]};
  const put=(kind,g,color,uv=1.6)=>{
    g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color),col=new Float32Array(p.count*3),map=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),bevel=Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz))<.95?.22:0,k=(.86+.22*ny+bevel*(ny>=0?1:-.6))*(.78+.22*Math.min(1,p.getY(i)/.7));
      col.set([c.r*k,c.g*k,c.b*k],i*3);map.set(Math.abs(ny)>.7?[p.getX(i)/uv,p.getZ(i)/uv]:[(p.getX(i)+p.getZ(i))/uv,p.getY(i)/uv],i*2);
    }
    const o=new T.BufferGeometry();o.setAttribute('position',p);o.setAttribute('normal',n);o.setAttribute('color',new T.BufferAttribute(col,3));o.setAttribute('uv',new T.BufferAttribute(map,2));parts[kind].push(o);
  };
  const box=(kind,x0,x1,y0,y1,z0,z1,color='#ffffff',b=.018)=>{
    const w=x1-x0,h=y1-y0,d=z1-z0;b=Math.min(b,w/3,h/3,d/3);const s=new T.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);s.closePath();
    put(kind,new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1}).translate((x0+x1)/2,(y0+y1)/2,z0+b),color);
  };
  const build=(name,maps)=>{
    const scene=new T.Group();scene.name=name;
    for(const k of Object.keys(parts))if(parts[k].length){
      const map=maps[k](),m=new T.MeshStandardMaterial({name:'treasury '+k,map,vertexColors:true,roughness:.7,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.10});m.userData.eye=true;
      scene.add(new T.Mesh(mergeGeometries(parts[k]),m));parts[k].forEach(g=>g.dispose());
    }
    return {scene};
  };
  return {box,put,build};
}
const INK='#5c7a72';

/** 2.4 x 1.1 x 1.42 m: green panels in brass frames, a pale stone top, a low brass grille with a pass-through. */
export function buildCounter(maps){
  const {box,build,put}=kit();
  box('gold',-1.2,1.2,0,.12,-.50,.50);box('green',-1.16,1.16,.12,.98,-.46,.46,INK);box('gold',-1.19,1.19,.95,1.0,-.50,.50);
  box('stone',-1.24,1.24,1.0,1.09,-.55,.55,'#ffffff',.03);
  for(const s of[-1,1]){
    const z=(a,b)=>s>0?[a,b]:[-b,-a];
    for(const x of[-1.17,-.39,.39,1.17])box('gold',x-.045,x+.045,.12,.95,...z(.45,.50));
    for(const x of[-.78,0,.78]){box('gold',x-.29,x+.29,.22,.86,...z(.455,.475));box('green',x-.25,x+.25,.26,.82,...z(.46,.485),'#ffffff');
      box('gold',x-.09,x+.09,.51,.57,...z(.48,.50));}
  }
  // The grille: posts, two rails, bars, an opening in the middle.
  box('gold',-1.0,1.0,1.36,1.42,-.05,.05);for(const x of[-1.0,-.32,.32,1.0])box('gold',x-.035,x+.035,1.09,1.40,-.04,.04);
  for(const s of[-1,1])for(let i=1;i<6;i++){const x=s*(.32+i*.113);put('gold',new T.CylinderGeometry(.012,.012,.27,6).translate(x,1.225,0),'#ffffff');}
  // A tray of coins beside the opening.
  for(let i=0;i<3;i++)for(let k=0;k<2+i%2;k++)put('gold',new T.CylinderGeometry(.055,.055,.028,10).translate(-.16+i*.15,1.105+k*.030,.27),k%2?'#ffe9b0':'#ffffff');
  return build('Teller counter',maps);
}

/** 2.4 x 1.0 x 1.15 m: a low steel strongbox with two doors and a stack of bars on top. */
export function buildStrongbox(maps){
  const {box,build,put}=kit();
  box('gold',-1.2,1.2,0,.10,-.50,.50);box('green',-1.17,1.17,.10,.80,-.47,.47,INK);box('gold',-1.2,1.2,.78,.86,-.50,.50);
  for(const s of[-1,1]){const x=s*.58;box('gold',x-.52,x+.52,.15,.75,.46,.49);box('green',x-.46,x+.46,.20,.70,.47,.505,'#ffffff');
    put('gold',new T.CylinderGeometry(.13,.13,.05,16).rotateX(PI/2).translate(x,.45,.52),'#ffffff');for(let i=0;i<3;i++)put('gold',new T.BoxGeometry(.34,.035,.035).rotateZ(i*PI/3).translate(x,.45,.55),'#ffe9b0');}
  for(const x of[-1.15,1.15])box('gold',x-.05,x+.05,.10,.80,-.50,.50);
  const bar=(x,y,z)=>{const g=new T.CylinderGeometry(.085,.12,.10,4,1).rotateY(PI/4).scale(1.9,1,.92);put('gold',g.translate(x,y,z),'#fff0c0');};
  for(let i=0;i<4;i++)bar(-.60+i*.34,.91,.02);for(let i=0;i<3;i++)bar(-.43+i*.34,1.01,.02);for(let i=0;i<2;i++)bar(-.26+i*.34,1.10,.02);
  return build('Strongbox',maps);
}

/** Polished stone. The lamp grid of the ceiling and the lit vault are mirrored analytically: no second render. */
export function mirrorFloor(material,o,{rect,height,vault}){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey?.(),[x0,z0,x1,z1]=rect,nx=Math.max(1,Math.round((x1-x0)/4.6)),nz=Math.max(1,Math.round((z1-z0)/4.6));
  material.onBeforeCompile=(s,r)=>{
    before?.call(material,s,r);
    Object.assign(s.uniforms,{lampGrid:{value:new T.Vector4(x0,z0,(x1-x0)/nx,(z1-z0)/nz)},lampTone:{value:new T.Color(o.lamp).multiplyScalar(o.power)},vaultAt:{value:new T.Vector3(vault?.x??0,2.9,vault?.z??-999)},vaultTone:{value:new T.Color(o.vault).multiplyScalar(vault?o.vaultPower:0)},roomHigh:{value:height}});
    s.vertexShader='varying vec3 polishAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n polishAt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 polishAt;uniform vec4 lampGrid;uniform vec3 lampTone,vaultAt,vaultTone;uniform float roomHigh;
 // Lamps near the mirrored spot, each a soft streak that runs toward the eye.
 float lampStreaks(vec2 p,vec2 dir,float reach){vec2 q=floor((p-lampGrid.xy)/lampGrid.zw);float sum=0.;
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 i=q+vec2(float(a),float(b));if(mod(i.x+i.y+40.,2.)>.5)continue;
   vec2 d=lampGrid.xy+(i+.5)*lampGrid.zw-p;float across=d.x*dir.y-d.y*dir.x,along=dot(d,dir)/(1.3+.10*reach),cut=smoothstep(6.6,4.2,length(d));sum+=cut*(1.5*exp(-across*across*5.-along*along*1.3)+.26*exp(-across*across*.6-along*along*.8));}
  return mix(.12,sum,exp(-reach*reach*.0016));}
`+s.fragmentShader.replace('#include <opaque_fragment>',`
 { vec3 V=normalize(polishAt-cameraPosition),N=normalize((vec4(normal,0.)*viewMatrix).xyz);
  #ifdef USE_BUMPMAP
  float h=texture2D(bumpMap,vBumpMapUv).x;
  #else
  float h=.5;
  #endif
  vec3 R=reflect(V,normalize(mix(vec3(0.,1.,0.),N,.22)));R.y=max(R.y,.03);
  // Honed, not a mirror: every lamp is drawn out into a streak.
  vec2 flatR=R.xz/R.y*roomHigh;float reach=length(flatR),sum=lampStreaks(polishAt.xz+flatR,flatR/max(reach,.01),reach);
  float worn=.80+.20*sin(polishAt.x*.83+sin(polishAt.z*.61)*1.9)*sin(polishAt.z*.97+sin(polishAt.x*.53)*1.4),joint=smoothstep(.10,.34,h),fresnel=.30+.70*pow(1.-max(-V.y,0.),1.6);
  outgoingLight*=mix(.38,1.,smoothstep(.30,.58,h));
  outgoingLight+=lampTone*sum*worn*joint*fresnel*(.03+1.5*diffuseColor.rgb);
  float run=(vaultAt.z-polishAt.z)/min(R.z,-.02);vec2 hit=polishAt.xy+R.xy*run-vaultAt.xy,side=vec2(polishAt.x-vaultAt.x,polishAt.z-vaultAt.z);
  float face=step(0.,run)*exp(-hit.x*hit.x*.10-hit.y*hit.y*.035)*exp(-side.y*.045);
  float spill=exp(-side.x*side.x/(5.+side.y*1.1))*exp(-side.y*.20)*step(0.,side.y);
  outgoingLight+=vaultTone*(face*fresnel*joint*.75+spill*(diffuseColor.rgb*1.9+.03)*joint);
 }
 #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'treasury|'+(key||'');material.needsUpdate=true;
}

/** Warm light a sconce throws up and down its wall. */
export const haloMaterial=o=>new T.ShaderMaterial({name:'Sconce light',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{tone:{value:new T.Color(o.lamp).multiplyScalar(o.sconce)}},
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform vec3 tone;void main(){float edge=(1.-smoothstep(.6,1.,abs(p.x)))*(1.-smoothstep(.6,1.,abs(p.y))),spread=.10+.34*abs(p.y);float k=exp(-p.x*p.x/(spread*.8))*exp(-p.y*p.y*1.7)*.75+.6*exp(-dot(p,p)*14.);gl_FragColor=vec4(tone*k*edge,1.);}'});

export function dressTreasury(maps,o,{root,own,keep,rings,solid,rect,arenas,vault,free=[],DAIS,low,calm}){
  Object.values(maps||{}).forEach(keep);
  const r=rng(3606),time=calm?{value:0}:shared.time,add=(g,m,name,order)=>{const mesh=new T.Mesh(keep(g),keep(m));mesh.name=name;mesh.renderOrder=order;root.add(mesh);return mesh;};

  if(vault){
    // Light leaking past the round door: a thin ring on the mounting plate and a wide wash on the wall behind.
    const back=vault.z-vault.d/2;
    const leak=(name,frag,tone,power)=>new T.ShaderMaterial({name,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{time,tone:{value:new T.Color(tone).multiplyScalar(power)}},
      vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 p;uniform vec3 tone;uniform float time;void main(){float breathe=.93+.07*sin(time*.9),r=length(p);${frag}gl_FragColor=vec4(tone*k*breathe,1.);}`});
    const wash=add(new T.PlaneGeometry(17,vault.wall??7.2),leak('Vault wash','vec2 q=max(abs(p-vec2(0.,-.7))-vec2(2.75),0.);float k=exp(-dot(q,q)*.55)*(1.-smoothstep(6.5,8.4,abs(p.x)))*.8+.20*exp(-dot(p,p)*.035)*(1.-smoothstep(6.5,8.4,abs(p.x)));',o.vault,o.wash),'Vault wash',2);
    wash.position.set(vault.x,(vault.wall??7.2)/2,rect[1]+.40);
    const seam=add(new T.RingGeometry(2.30,2.86,64),leak('Vault seam','float k=pow(1.-smoothstep(2.36,2.86,r),2.2)*(.70+.30*sin(atan(p.y,p.x)*3.+.6));',o.seamTone,o.seam),'Vault seam',3);
    seam.position.set(vault.x,2.9,back+.40);
  }
  if(!maps)return;

  // Wear, cracks and coins lie on the floor in one mesh. Row by row: polish wear, scratches, cracks, coins, brass veins.
  const pos=[],uv=[],nor=[],idx=[],lay=(c,x,z,yaw,s,y=.011)=>{const cs=Math.cos(yaw)*s,sn=Math.sin(yaw)*s,at=pos.length/3,u=(c%4)/4,v=1-Math.floor(c/4)/4;
    for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x+a*cs+b*sn,y,z-a*sn+b*cs);nor.push(0,1,0);uv.push(u+(a+1)/8,v-(b+1)/8);}idx.push(at,at+2,at+1,at,at+3,at+2);};
  const boss=arenas.at(-1);let k=0;
  for(const [x,z,yaw] of edgeSpots(rings,solid,{step:3.1,inset:.72,clear:.5})){
    if(boss&&Math.hypot(x-boss.x,z-boss.z)<Math.min(boss.rx,boss.rz)*.8||r()<.34)continue;
    const c=[4,8,12,6,9,13,5,10,12,7][k++%10];lay(c,x,z,yaw+(r()-.5)*1.1,c>11?.34+r()*.08:c>7?.45+r()*.2:.75+r()*.35);
  }
  for(const [x,z,c,s,yaw] of o.scatter||[])if(!solid(x,z))lay(c,x,z,yaw??r()*6,s);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  add(g,new T.MeshStandardMaterial({map:maps.marks,color:new T.Color(o.markTone),transparent:true,opacity:.9,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),'Treasury marks',1).receiveShadow=true;

  // Potted plants turn with the camera, stand on their pot and thin out right in front of the lens.
  if(free.length){
    const card=keep(new T.PlaneGeometry(1,1).translate(0,.5,0));card.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(free.flatMap((p,i)=>{const c=[0,2,7,5,6,1,3][i%7];return [c%3,Math.floor(c/3),i];})),3));
    const m=keep(new T.ShaderMaterial({name:'Potted plants',side:T.DoubleSide,toneMapped:false,uniforms:{map:{value:maps.plants},time,tone:{value:new T.Color(o.plantTone)},glow:{value:new T.Color(o.lamp)},hero:shared.heroAt},
      vertexShader:`attribute vec3 cell;varying vec2 u,q;varying float near,clearing;uniform float time;uniform vec3 hero;void main(){q=uv;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 to=cameraPosition-c.xyz;vec2 f=normalize(to.xz+vec2(1e-5));float s=length(vec3(instanceMatrix[0]));
 float sway=sin(time*.8+cell.z*2.3)*.012*uv.y*uv.y;vec3 p=c.xyz+vec3(f.y,0.,-f.x)*(position.x+sway)*s+vec3(0.,position.y*s,0.);u=vec2((cell.x+uv.x)/3.,1.-(cell.y+1.-uv.y)/3.);near=length(cameraPosition-p);
 vec3 d=hero-cameraPosition;float k=clamp(dot(p-cameraPosition,d)/dot(d,d),0.,1.);clearing=k<.88?length(p-cameraPosition-d*k):9.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 u,q;varying float near,clearing;uniform sampler2D map;uniform vec3 tone,glow;void main(){vec4 t=texture2D(map,u);if(t.a<.5)discard;vec2 b=floor(mod(gl_FragCoord.xy,4.));if(min(smoothstep(1.6,3.2,near),smoothstep(.55,1.55,clearing))<fract(dot(b,vec2(.5,.8125))+.03))discard;
 gl_FragColor=vec4(t.rgb*(tone*(.62+.50*q.y)+glow*.16*q.y),1.);
 #include <colorspace_fragment>
 }`}));
    const batch=new T.InstancedMesh(card,m,free.length),p=new T.Object3D();free.forEach((f,i)=>{p.position.set(f.x,f.y??DAIS,f.z);p.scale.setScalar(f.s);p.updateMatrix();batch.setMatrixAt(i,p.matrix);});
    batch.name='Potted plants';batch.frustumCulled=false;root.add(batch);own.push(batch);
  }
  if(low)return;

  // Gold dust: thick near the vault, a few grains along the hall.
  const n=o.dust??90,at=[],seed=[];for(let i=0;i<n;i++){const near=vault&&i<n*.55;at.push(near?vault.x+(r()-.5)*9:rect[0]+(rect[2]-rect[0])*(.2+.6*r()),.5+r()*(near?4.4:3.6),near?vault.z+1+r()*8:rect[1]+(rect[3]-rect[1])*r());seed.push(r(),r(),r());}
  const d=new T.BufferGeometry();d.setAttribute('position',new T.Float32BufferAttribute(at,3));d.setAttribute('seed',new T.Float32BufferAttribute(seed,3));
  const motes=new T.Points(keep(d),keep(new T.ShaderMaterial({name:'Gold dust',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{time,tone:{value:new T.Color(o.dustTone)}},
    vertexShader:'attribute vec3 seed;uniform float time;varying float k;void main(){vec3 p=position+vec3(sin(time*.21+seed.x*40.)*.8,sin(time*.17+seed.y*40.)*.5,cos(time*.19+seed.z*40.)*.8);k=.20+.80*pow(.5+.5*sin(time*(.5+seed.x)+seed.y*50.),3.);vec4 m=modelViewMatrix*vec4(p,1.);k*=smoothstep(1.5,4.,-m.z);gl_PointSize=clamp((50.+60.*seed.z)/-m.z,2.,11.);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 tone;varying float k;void main(){float d=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(tone*k*pow(max(0.,1.-d),1.6),1.);}'})));
  motes.name='Gold dust';motes.frustumCulled=false;motes.renderOrder=5;root.add(motes);
}
