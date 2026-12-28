// AR-075 2B-1: the painted night-village layers laid over a finished stage. Marks and the moon stone lie on the
// paving, mist hangs behind the kerbs, smoke leaves the chimney. Nothing here collides or covers the route.
import * as T from '../../vendor/three/three.module.min.js';
import {shared} from './campus-material.js?v=20261228sceneart2';
import {rng} from './stage-kit.js?v=20261226duo';

const FILES={pool:'lamp_pool',mist:'mist_ground',smoke:'haze_smoke',marks:'decal_village',stone:'medallion_forest'};
const PI=Math.PI,COLOURS=new Set(['marks','stone']);

export async function loadNightAtmo(art,o={}){
  const loader=new T.TextureLoader(),names=Object.keys(FILES).filter(k=>k!=='stone'||o.stone),got=await Promise.allSettled(names.map(k=>loader.loadAsync(new URL('atmo/'+FILES[k]+'.webp',art).href)));
  // The stage is complete without these layers, so a missing file never blocks it.
  if(got.some(l=>l.status==='rejected')){for(const l of got)l.value?.dispose();console.warn('Night layers unavailable');return null;}
  return Object.fromEntries(names.map((k,i)=>{const t=got[i].value;if(COLOURS.has(k)){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;}if(k==='mist')t.wrapS=T.RepeatWrapping;return [k,t];}));
}

/** Spots just inside the kerb, spread along every outline: [x, z, heading, distance walked]. */
export function edgeSpots(rings,solid,{step=2.6,inset=.85,clear=.55}={}){
  const out=[];
  for(const ring of rings){
    const P=ring.points;let run=0,next=step*.5;
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);if(len<1e-6)continue;
      while(run+len>=next){
        const k=(next-run)/len,x=a.x+dx*k,z=a.y+dz*k,nx=-dz/len,nz=dx/len;
        for(const s of[1,-1]){const px=x+nx*s*inset,pz=z+nz*s*inset;
          if([[0,0],[clear,0],[-clear,0],[0,clear],[0,-clear]].every(([u,v])=>!solid(px+u,pz+v))){out.push([px,pz,Math.atan2(dx,dz),next]);break;}}
        next+=step;
      }
      run+=len;
    }
  }
  return out;
}

/** Every lamp of the stage as Vector4(x, y, z, reach): stone lanterns, street lamps, then the hung practicals. */
export function nightLamps(theme,props,practicals=[]){
  const at=[];
  for(const p of props)if(/lantern|lamp/.test(p.glb||''))at.push([p.x,(p.y??0)+(p.h||1.4)*.8+.2,p.z,4.2]);
  for(const [,part,list] of theme.buildings||[])if(part==='lamp')for(const [x,z] of list)at.push([x,3.5,z,6]);
  for(const l of practicals)if(!at.some(a=>Math.hypot(a[0]-l.x,a[2]-l.z)<1.6))at.push([l.x,Math.max(1.6,l.y),l.z,5]);
  return at.slice(0,14).map(a=>new T.Vector4(...a));
}

/** Lit rooms of the two village houses nearest each arena, as low wide glows the wet paving can mirror. */
export function litWindows(houses,arenas){
  const near=[...houses].sort((a,b)=>Math.min(...arenas.map(q=>Math.hypot(a[0]-q.x,a[1]-q.z)))-Math.min(...arenas.map(q=>Math.hypot(b[0]-q.x,b[1]-q.z)))).slice(0,3);
  return near.flatMap(([x,z,yaw=0,k=1])=>[-5.2,5.2].map(u=>new T.Vector4(x+u*k*Math.cos(yaw),3.4,z-u*k*Math.sin(yaw),0)));
}

/** Rain-dark stone: warm lamps draw broken streaks toward the eye and the moonlit sky sits on the stone tops. */
export function wetFloor(material,lamps,windows,o){
  const lights=[...lamps.map(l=>new T.Vector4(l.x,l.y,l.z,1)),...windows.map(l=>new T.Vector4(l.x,l.y,l.z,o.window??.8))],before=material.onBeforeCompile,key=material.customProgramCacheKey?.();
  material.onBeforeCompile=(s,r)=>{
    before?.call(material,s,r);
    Object.assign(s.uniforms,{wetLights:{value:lights},wetTone:{value:new T.Color(o.tone).multiplyScalar(o.power)},wetSky:{value:new T.Color(o.sky).multiplyScalar(o.skyPower)}});
    s.vertexShader='varying vec3 wetAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n wetAt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 wetAt;uniform vec4 wetLights[${lights.length}];uniform vec3 wetTone,wetSky;\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
 { vec3 V=normalize(wetAt-cameraPosition),N=normalize((vec4(normal,0.)*viewMatrix).xyz);
  #ifdef USE_BUMPMAP
  float h=texture2D(bumpMap,vBumpMapUv).x;
  #else
  float h=.5;
  #endif
  vec3 R=reflect(V,normalize(mix(vec3(0.,1.,0.),N,.55)));R.y=max(R.y,.02);
  float top=smoothstep(.28,.62,h),flatR=max(length(R.xz),.001),eR=R.y/flatR,sum=0.;vec2 hR=R.xz/flatR;
  for(int i=0;i<${lights.length};i++){vec3 d=wetLights[i].xyz-wetAt;float l=length(d.xz)+.001;vec2 hd=d.xz/l;float across=(hd.x*hR.y-hd.y*hR.x),up=d.y/l-eR;
   sum+=wetLights[i].w*step(0.,dot(hd,hR))*exp(-across*across*${(o.narrow??150).toFixed(1)}-up*up*${(o.stretch??5).toFixed(1)})*exp(-l*${(o.fade??.085).toFixed(3)});}
  float patchy=.55+.45*sin(wetAt.x*.9+sin(wetAt.z*.7)*1.7)*sin(wetAt.z*1.1+sin(wetAt.x*.6)*1.3),grazing=pow(1.-max(-V.y,0.),2.);
  outgoingLight+=wetTone*sum*(.18+.82*top)*(.45+.55*grazing);
  outgoingLight+=wetSky*top*patchy*(.25+1.1*grazing)*smoothstep(.30,.85,h);
 }
 #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'wet-'+lights.length+'|'+(key||'');material.needsUpdate=true;
}

export function dressNight(maps,o,{root,own,keep,rings,solid,arenas,houses=[],lamps=[],DAIS,low,calm}){
  Object.values(maps).forEach(keep);
  const r=rng(2207),add=(g,m,name,order)=>{const mesh=new T.Mesh(keep(g),keep(m));mesh.name=name;mesh.renderOrder=order;root.add(mesh);return mesh;};
  const laid=(map,color,gain=1,opacity=1)=>new T.MeshStandardMaterial({map,color:new T.Color(color).multiplyScalar(gain),opacity,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const boss=arenas.at(-1);

  // Worn marks along the kerbs, all in one mesh.
  const pos=[],uv=[],nor=[],idx=[],CELLS=o.cells||[4,5,6,7,7,8,8,9,10,11,12,13,14,15]; // no mud: at night it reads as a stain
  let last=-1;
  for(const [x,z,yaw] of edgeSpots(rings,solid,o.marks)){
    if(boss&&Math.hypot(x-boss.x,z-boss.z)<Math.min(boss.rx,boss.rz)*.9||r()<.28)continue;
    let c=CELLS[Math.floor(r()*CELLS.length)];if(c===last)c=CELLS[(CELLS.indexOf(c)+3)%CELLS.length];last=c;
    const s=(c>6&&c<11?.75:.95)+r()*.45,t=yaw+(r()-.5)*.9,cs=Math.cos(t)*s,sn=Math.sin(t)*s,at=pos.length/3,u=(c%4)/4,v=1-Math.floor(c/4)/4;
    for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x+a*cs+b*sn,.011,z-a*sn+b*cs);nor.push(0,1,0);uv.push(u+(a+1)/8,v-(b+1)/8);}
    idx.push(at,at+2,at+1,at,at+3,at+2);
  }
  if(idx.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);add(g,laid(maps.marks,o.markTone,o.markGain,.85),'Night marks',1).receiveShadow=true;}

  // Optional: the approved view keeps the painted ring, so the moon stone stays off unless a stage asks for it.
  if(boss&&o.stone){const R=Math.min(boss.rx,boss.rz)*(o.stoneSize??.85)+.06;add(new T.PlaneGeometry(R*2,R*2).rotateX(-PI/2).translate(boss.x,.013,boss.z),laid(maps.stone,o.stoneTone,o.stoneGain),'Moon stone',1).receiveShadow=true;}

  const time=calm?{value:0}:shared.time;
  const vapour=(name,map,frag,tone,power)=>new T.ShaderMaterial({name,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,
    uniforms:{map:{value:map},time,tone:{value:new T.Color(tone)},power:{value:power}},
    vertexShader:`attribute vec3 seed;varying vec2 u;varying vec3 s;varying float near;void main(){u=uv;s=seed;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 to=cameraPosition-c.xyz;vec2 f=normalize(to.xz+vec2(1e-5));
 float w=length(vec3(instanceMatrix[0])),h=length(vec3(instanceMatrix[1]));vec3 p=c.xyz+vec3(f.y,0.,-f.x)*position.x*w+vec3(0.,position.y*h,0.);near=length(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float time,power;uniform vec3 tone;varying vec2 u;varying vec3 s;varying float near;void main(){${frag} gl_FragColor=vec4(tone,a*power);}`});
  const sheets=(list,mat,name,order)=>{ // each entry: x, y, z, width, height
    const g=keep(new T.PlaneGeometry(1,1,1,1).translate(0,.5,0));g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(()=>[r(),r(),r()])),3));
    const batch=new T.InstancedMesh(g,keep(mat),list.length),p=new T.Object3D();list.forEach(([x,y,z,w,h],i)=>{p.position.set(x,y,z);p.scale.set(w,h,1);p.updateMatrix();batch.setMatrixAt(i,p.matrix);});
    batch.name=name;batch.renderOrder=order;batch.frustumCulled=false;root.add(batch);own.push(batch);
  };
  const plumes=(o.smoke||[]).map(([x,y,z,k=1])=>[x,y-.15*k,z,2*k,3.8*k]);
  // One lit chimney on every village house in the distance.
  houses.forEach(([x,z,yaw=0,k=1],i)=>{const u=(i%2?-5.4:5.4)*k,v=-.6*k,c=Math.cos(yaw),q=Math.sin(yaw);plumes.push([x+u*c+v*q,11.45*k,z-u*q+v*c,3.4,6.6]);});
  if(plumes.length)sheets(plumes,vapour('Chimney smoke',maps.smoke,`float v=1.-u.y,bend=sin(u.y*5.-time*.9+s.x*6.)*.055*u.y;vec2 q=vec2(clamp(u.x+bend,.02,.98)*.5,.5+clamp(v+.02*sin(time*.5),.02,.98)*.5);
 float a=mix(texture2D(map,q).r,texture2D(map,q+vec2(.5,0.)).r,.5+.5*sin(time*.35+s.y*6.))*smoothstep(0.,.10,u.y)*smoothstep(1.,.55,u.y)*smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x);`,o.smokeTone,o.smokePower??.8),'Chimney smoke',4);
  // A soft bloom around every flame.
  if(o.bloom&&lamps.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(l=>[l.x,l.y,l.z]),3));
    const m=new T.ShaderMaterial({name:'Lamp bloom',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{tone:{value:new T.Color(o.lamps.tone).multiplyScalar(o.bloom)},high:shared.view},
      vertexShader:'uniform float high;void main(){vec4 m=modelViewMatrix*vec4(position,1.);m.z+=.5;gl_Position=projectionMatrix*m;gl_PointSize=clamp(high*1.5*projectionMatrix[1][1]/max(1.,-m.z),8.,420.);}',
      fragmentShader:'uniform vec3 tone;void main(){float r=length(gl_PointCoord*2.-1.),k=max(0.,1.-r);gl_FragColor=vec4(tone*(.55*k*k+.9*pow(k,7.)),1.);}'});
    const p=new T.Points(keep(g),keep(m));p.name='Lamp bloom';p.frustumCulled=false;p.renderOrder=5;root.add(p);}
  if(low)return;

  // Mist sits on the far side of the kerbs, never on the paving where warnings are read.
  const banks=[];for(const [x,z] of edgeSpots(rings.filter(k=>!k.hole),(a,b)=>!solid(a,b),{step:o.mistStep??7,inset:2.2,clear:.9}))banks.push([x,DAIS+.05,z,10+r()*4,2.5+r()*.9]);
  if(banks.length)sheets(banks,vapour('Ground mist',maps.mist,`vec2 q=vec2(u.x*.6+s.x+time*(.006+.006*s.y),u.y);float a=(texture2D(map,q).r*.7+texture2D(map,vec2(q.x*1.7-time*.009,u.y*.9)).r*.5)*smoothstep(0.,.28,u.x)*smoothstep(1.,.72,u.x)*smoothstep(3.,7.,near);`,o.mistTone,o.mistPower??.5),'Ground mist',3);

  // A few fireflies over the beds.
  const n=o.fireflies??0;if(!n||!banks.length)return;
  const at=[],seed=[];for(let i=0;i<n;i++){const b=banks[i%banks.length];at.push(b[0]+(r()-.5)*5,DAIS+.7+r()*1.1,b[2]+(r()-.5)*5);seed.push(r(),r(),r());}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,3));
  const flies=new T.Points(keep(g),keep(new T.ShaderMaterial({name:'Fireflies',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{time,tone:{value:new T.Color(o.flyTone)}},
    vertexShader:'attribute vec3 seed;uniform float time;varying float k;void main(){vec3 p=position+vec3(sin(time*.5+seed.x*40.)*.7,sin(time*.8+seed.y*40.)*.3,cos(time*.4+seed.z*40.)*.7);k=.25+.75*pow(.5+.5*sin(time*1.3+seed.y*50.),2.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(200./-m.z,3.,22.);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 tone;varying float k;void main(){float d=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(tone*k*pow(max(0.,1.-d),2.),1.);}'})));
  flies.name='Fireflies';flies.frustumCulled=false;flies.renderOrder=4;root.add(flies);
}
