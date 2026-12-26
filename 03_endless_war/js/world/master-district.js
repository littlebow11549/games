// Street fronts, submerged masonry and prismatic windows, built with the
// level. All relief faces the actual deck, with no change to its walk mask.
import * as THREE from 'three';
import { masterOn } from '../core/config.js';

const brass=0xb27641, gold=0xffd78a, iron=0x213349, blue=0x367ca2, pale=0x92c0c9;
const noon=0x98faff, lamp=0xffbb55, ivory=0xf8e6c0;
const families={
  '1-1':{start:'tram',plaza:'tower',shop:'awning',underpass:'arcade',loot:'cargo',canal:'sluice',secret:'tram',tower:'tower',nest:'arcade'},
  '1-2':{start:'vent',street:'boiler',market:'awning',rooftop:'arcade',westplant:'cooler',pipes:'vent',vault:'cargo',valve2:'boiler',cooling:'cooler',secret:'dial',rest:'awning',boss:'dial'},
  '2-1':{start:'sail',harbor:'crane',canal:'sluice',secret:'arcade',sluice:'sluice',roof:'cargo',billboard:'tower',collapse:'cargo',market:'awning',vault:'crane',boathouse:'sail',lighthouse:'beacon'},
  '2-2':{start:'gate',atrium:'coral',coral:'coral',tidehall:'gate',eliteroom:'tower',vault:'gate',village:'arcade',secret:'beacon',drain:'sluice',rest:'coral',boss:'gate'}
};
const vertexShader=`
  attribute vec4 pigment;
  varying vec4 tint;
  varying vec3 p;
  varying vec2 st;
  void main(){
    p=position;
    st=uv;
    tint=pigment;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec4 tint;
  varying vec3 p;
  varying vec2 st;
  #ifdef PRISM
    uniform sampler2D vision;
  #endif
  void main(){
    vec3 N=normalize(cross(dFdx(p),dFdy(p)));
    vec3 V=normalize(cameraPosition-p);
    vec3 L=normalize(vec3(-.58,.78,.43));
    float fres=pow(1.-abs(dot(V,N)),3.);
    float gloss=pow(max(0.,dot(normalize(V+L),N)),19.);
    float patina=fract(52.982*fract(dot(floor((p.xy+p.z*vec2(.31,.98))*34.),vec2(.06711,.00583))));
    vec3 c=tint.rgb*(.41+.8*max(0.,dot(L,N))+.26*patina)*(.53+.47*smoothstep(-.5,2.3,p.y));
    c+=vec3(.85,.74,.54)*gloss*.63+vec3(.22,.65,1.)*fres*.37;
    #ifndef PRISM
      vec2 uvFace=abs(N.y)>.6?p.xz:abs(N.x)>.6?p.zy:p.xy;
      vec2 seam=abs(fract(uvFace*vec2(1.44,2.3))-.5);
      float fissure=smoothstep(.45,.496,max(seam.x,seam.y));
      float scratch=sin(53.*uvFace.y+5.*sin(4.*uvFace.x));
      if(p.y>.05){
        c*=.91-.44*fissure+.095*scratch;
        c+=vec3(.15,.19,.25)*smoothstep(.4,.46,seam.y)*(1.-fissure);
      } else c+=.18*tint.rgb;
    #endif
    if(tint.a>.5)c=tint.rgb*1.38;
    #ifdef PRISM
      if(tint.a>1.5){
        vec2 v=st+.075*V.xy;
        vec3 scene=texture2D(vision,clamp(v,0.,1.)).rgb;
        float glint=smoothstep(.8,1.,sin(18.*v.x-7.*v.y+V.x*5.));
        c=scene*1.43+vec3(.04,.12,.33)*(.41+glint+fres)+vec3(.17,.28,.33)*gloss;
      }
    #endif
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`;

// Emit triangles into one visible batch per room. Fragment normals preserve
// the bevels and avoid allocating thousands of meshes for the fine fittings.
function frontage(root,keep,r,kind,zone,style,material,map){
  const xyz=[],rgb=[],uv=[],tone=new THREE.Color();
  let anchor=0,depth=0,scale=1;
  function face(color,mode,a,b,c,d){
    tone.setHex(color);
    for(const v of d?[a,b,c,a,c,d]:[a,b,c]){
      xyz.push(anchor+v[0]*scale,v[1]*scale,depth+v[2]*scale);
      rgb.push(tone.r,tone.g,tone.b,mode);
      uv.push(v[3]??0,v[4]??0);
    }
  }
  function block(x,y,z,w,h,d,col,lit=0){
    const a=x-w/2,b=x+w/2,t=y+h/2,l=y-h/2,u=z+d/2,v=z-d/2;
    face(col,lit,[a,t,u],[a,l,u],[b,l,u],[b,t,u]);
    face(col,lit,[a,t,v],[a,t,u],[b,t,u],[b,t,v]);
    for(const i of [a,b])face(col,lit,[i,t,u],[i,l,u],[i,l,v],[i,t,v]);
  }
  function rod(a,b,radius,col,lit=0){
    const dir=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
    const axis=new THREE.Vector3(0,0,1);
    if(Math.abs(dir.z)>.95)axis.set(1,0,0);
    const side=axis.cross(dir).normalize().multiplyScalar(radius);
    const up=dir.clone().cross(side);
    const v=(p,x,y)=>[p[0]+x*side.x+y*up.x,p[1]+x*side.y+y*up.y,p[2]+x*side.z+y*up.z];
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let j=0;j<4;j++){
      const n=q[j],m=q[(j+1)%4];
      face(col,lit,v(a,...n),v(b,...n),v(b,...m),v(a,...m));
    }
  }
  function drum(x,y,z,r,h,t,col,lit=0){
    const v=(j,w,a)=>[x+Math.sin(j*Math.PI/6)*w,y+a,z+Math.cos(j*Math.PI/6)*w];
    for(let j=0;j<12;j++){
      face(col,lit,v(j,r,0),v(j+1,r,0),v(j+1,t,h),v(j,t,h));
      face(col,lit,v(j,t,h),v(j+1,t,h),[x,y+h,z]);
    }
  }
  function ring(x,y,z,r,w,col,start=0,end=2,lit=0){
    const v=(i,k)=>[x+Math.cos(i)*k,y+Math.sin(i)*k,z];
    const count=Math.ceil((end-start)*11);
    for(let i=0;i<count;i++){
      const a=(start+(end-start)*i/count)*Math.PI,b=a+(end-start)*Math.PI/count;
      face(col,lit,v(a,r),v(b,r),v(b,r-w),v(a,r-w));
    }
  }
  const ocean=zone[0]==='2',mirror=zone==='6-1',hot=zone==='1-2';
  const glass=ocean?0x2aabb6:hot?0xcc6b36:0x237ea8,light=hot?lamp:noon;
  function coral(x,y,z,s,h){
    const grow=(a,angle,len,n)=>{
      const b=[a[0]+Math.sin(angle)*len,a[1]+Math.cos(angle)*len,a[2]+.08];
      rod(a,b,.016*(n+1)*s,n===0?0xffbf8e:h,n===0?1:0);
      if(n){grow(b,angle-.52,len*.71,n-1);grow(b,angle+.58,len*.77,n-1);}
    };
    grow([x,y,z],Math.sin(x)*.35,s*.54,3);
  }
  function build(side,type){
    const width=3.5;
    if(mirror){
      // Lean the fragments away from the walkable board. Their images use
      // the same preloaded locations as the reflections beneath them.
      const shard=(x,y,z,w,h,turn)=>{
        const poly=[[-1,-.34],[-.76,.45],[.33,.81],[1,.13],[.78,-.73],[-.33,-1]];
        const point=([u,v],k,d)=>[x+turn*w*k*(u+.31*v),y+h*v*k,z-.47*v*k+.21*u+d,.5+.41*u,.55+.38*v];
        for(let j=0;j<poly.length;j++){
          const a=poly[j],b=poly[(j+1)%poly.length];
          face(0xffffff,2,point(a,.89,0),point(b,.89,0),[x,y,z+.07,.5,.55]);
          face(j%2?0x3584dc:0x9de1ff,0,point(a,.89,0),point(b,.89,0),point(b,1,-.14),point(a,1,-.14));
          face(j%3?ivory:noon,1,point(a,.98,-.13),point(b,.98,-.13),point(b,1,-.14),point(a,1,-.14));
          face(0x374b9c,0,point(a,1,-.14),point(b,1,-.14),point(b,1,-.45),point(a,1,-.45));
        }
      };
      shard(0,1.65,.15,1.37,1.8+style*.6,side);
      shard(side*.91,3.62,-.42,.45,.54,-side);
      shard(-side*1.42,.63,.35,.22,.59,side);
      return;
    }
    block(0,.25,0,width,2.12,1.53,iron);
    block(0,1.31,0,width+.18,.2,1.77,brass);
    block(0,1.43,0,width,.11,1.75,pale);
    if(['tram','awning','arcade','cargo'].includes(type)){
      const shop=type==='awning',tram=type==='tram',cargo=type==='cargo';
      block(0,2.23,0,3.32,1.5,1.32,cargo?glass:blue);
      block(0,2.25,.68,3.23,1.03,.1,iron);
      for(let j=-3;j<=3;j++){
        block(j*.444,2.31,.76,cargo?.18:.36,.77,.07,cargo?brass:j%2?glass:0x2b526a);
        if(!cargo)block(j*.444,2.62,.81,.31,.055,.04,shop?lamp:noon,1);
      }
      if(shop){
        for(let j=-4;j<=4;j++) {
          const x=j*.38;
          face(j%2?0xc54037:0xffca87,0,[x-.19,3,.16],[x+.19,3,.16],[x+.19,2.61,1.13],[x-.19,2.61,1.13]);
          block(x,2.53,1.13,.38,.15,.04,j%2?0x9c2929:ivory);
        }
      }else{
        block(0,3,0,3.54,.2,1.61,tram?blue:iron);
        for(let j=-3;j<=3;j++){
          block(j*.48,3.13,0,.09,.08,1.56,brass);
          block(j*.48,3.17,0,.042,.03,1.46,gold);
        }
        block(0,3.14,.71,3.38,.08,.14,iron);
        block(0,3.18,.71,3.26,.04,.052,cargo?lamp:noon,1);
        if(!cargo)for(const z of [-.55,.84]){
          ring(0,2.98,z,1.75,.13,brass,0,1);ring(0,2.98,z+.02,1.61,.04,light,0,1,1);
          for(let j=-1;j<=1;j++)rod([j,3,z],[j,4.62-Math.abs(j)*.39,z],.036,iron);
        }
      }
      block(0,1.68,.77,3.31,.09,.08,lamp,1);
    }else if(['boiler','beacon','tower','cooler','vent'].includes(type)){
      const beacon=type==='beacon'||type==='tower';
      const n=type==='vent'?3:beacon||type==='boiler'?1:2;
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*3.1/n,w=n===1?1.03:1.26/n,h=1.55+style*1.07+Number(beacon)*.84+j*.21;
        drum(x,1.42,0,w,h,w*.72,beacon?pale:iron);
        for(const f of [.12,.28,.8,.98])drum(x,1.42+h*f,0,w*(1.11-.28*f),.065,w*(1.07-.28*f),f===.8?light:brass,f===.8?1:0);
        for(let i=-1;i<=1;i++)rod([x+i*w*.5,1.52,w*.97],[x+i*w*.35,h+1.42,w*.706],.052,brass);
        drum(x,h+1.45,0,w*.82,.44,w*.82,beacon?ivory:light,1);
        drum(x,h+1.89,0,w*.94,.5,w*.12,blue);
        if(beacon)rod([x,h+2,0],[x,h+3.16,0],.046,gold);
      }
    }else if(type==='crane'||type==='sail'){
      const boom=type==='crane';
      rod([0,1.35,0],[0,5.62,0],.104,boom?brass:iron);
      rod([-1.58,3.85,0],[1.58,4.5,0],.074,brass);
      for(const s of [-1,1]){
        rod([0,5.55,0],[s*1.55,4.17+s*.32,0],.023,gold);
        rod([s*1.54,4.18+s*.32,0],[s*1.54,1.7,0],.02,ivory);
        if(!boom)face(s===1?ivory:0xbd6841,0,[s*.1,4.1,0],[s*1.46,4.1+s*.3,0],[s*1.33,1.88,.12],[s*.16,2.08,.56]);
        else block(s*1.07,2.18,0,.88,1.11,.91,s===1?blue:0xbb5332);
      }
      block(0,5.65,0,.23,.22,.25,lamp,1);
    }else{
      const reef=type==='coral',gate=type==='gate';
      block(0,2.16,-.29,3.25,1.4,.89,blue);
      const y=2.45;
      ring(0,y,.3,1.62,.29,pale,0,1);
      ring(0,y,.4,1.41,.15,gold,0,1);
      ring(0,y,.41,1.21,.068,light,0,1,1);
      if(gate||type==='dial'){
        ring(0,y,.25,1.26,1.26,iron);
        for(let j=0;j<3;j++){
          const a=j*2*Math.PI/3;
          ring(Math.cos(a)*.43,y+Math.sin(a)*.43,.45,.64,.055,gold,j*2/3,j*2/3+1.35);
        }
      }
      for(const s of [-1,1]){
        drum(s*1.46,1.41,.26,.27,1.19,.21,pale);
        drum(s*1.46,2.6,.26,.29,.15,.26,gold);
        if(ocean)coral(s*1.4,2.73,.25,reef?1.2:.75,s===1?0xff5664:0xfb9453);
      }
      if(reef)coral(0,1.38,.68,1.55,0xef516f);
    }
  }
  // Consume only unused strips behind a room. Check ALL neighbouring
  // corridors, including sideways entries into an adjacent room.
  const z=r.z0-1.38;
  for(const sign of [-1,1]){
    for(const offset of [3.92,5.36,2.84,6.8,8.4,9.7,11.3,1.77,3]){
      const x=r.cx+sign*offset;
      if(offset>r.w/2-.6)continue;
      scale=Math.min(offset===3?.69:offset<2?.81:1,(r.w/2-offset+.3)/1.88);
      if(scale<.52)continue;
      const margin=scale*1.94;
      if(map.walk.some(b=>x+margin>b.x0&&x-margin<b.x1&&z+1.23*scale>b.z0&&z-1.23*scale<b.z1))continue;
      anchor=x;depth=z;
      build(sign,kind);
      break;
    }
  }
  if(!mirror) {
    // Recessed joinery. The highest face is below the .016 coating and all
    // interactables, so a sluice, gate or combat marker always wins depth.
    anchor=r.cx;depth=r.cz;scale=1;
    const span=Math.min(r.w,r.h),s=Math.min(1,span/16),halfX=r.w*.5,halfZ=r.h*.5;
    const dark=0x0a1d29,steel=0x586677,lip=0xe9cd98,copper=0x9b5d34;
    const pt=(x,z,k)=>[x,.007+k*.0016,z];
    const strip=(x,z,X,Z,w,k,col,glow=0)=>{
      const len=Math.hypot(X-x,Z-z);
      if(len<.001)return;
      const u=(Z-z)*w/(2*len),v=(x-X)*w/(2*len);
      face(col,glow,pt(x-u,z-v,k),pt(x+u,z+v,k),pt(X+u,Z+v,k),pt(X-u,Z-v,k));
    };
    function curve(x,z,radius,a,b,w,k,col,glow=0){
      const n=Math.max(3,Math.ceil(radius*Math.abs(b-a)*2.6));
      const f=(i,R)=>pt(x+Math.cos(a+(b-a)*i/n)*R,z+Math.sin(a+(b-a)*i/n)*R,k);
      for(let j=0;j<n;j++)face(col,glow,f(j,radius-w/2),f(j,radius+w/2),f(j+1,radius+w/2),f(j+1,radius-w/2));
    }
    if(zone==='1-1'){
      // A pair of inset rail switches follows the curb and diverges into
      // the boarding lanes. Keep the room icon and painted tracks intact.
      const hub=r.id==='plaza'||r.id==='nest';
      const X=Math.min(4.27,halfX*.69),bend=Math.min(halfZ*.42,3.51),end=halfZ-.72;
      for(const side of [-1,1]){
        const lane=(z)=>side*(X-Math.max(0,Math.min(1,(Math.abs(z)-bend)/1.68))*(hub?1.82:.84*s));
        for(const sign of [-1,1]){
          const run=[0,bend,bend+Math.min(1.68,end-bend),end];
          for(let j=1;j<run.length;j++){
            const a=sign*run[j-1],b=sign*run[j];
            if(Math.abs(b-a)<.01)continue;
            const rail=(off,w,k,c)=>strip(lane(a)+off,a,lane(b)+off,b,w*s,k,c);
            rail(0,.67,0,dark);rail(0,.48,1,steel);rail(0,.29,2,iron);
            rail(-.23*s,.072,2,gold);rail(.23*s,.076,2,copper);
            rail(.17*s,.044,3,pale);
          }
          for(let t=.23;t<end-.28;t+=.70){
            const z=sign*t,x=lane(z);
            strip(x-.32*s,z,x+.32*s,z,.12,3,brass);
            strip(x-.3*s,z-.03,x+.29*s,z-.03,.037,4,lip);
          }
          for(const t of [bend*.51,Math.min(end-.4,bend+1.99)]){
            const z=sign*t,x=lane(z);
            strip(x,z-.4,x,z+.4,.66*s,3,dark);
            strip(x,z-.34,x,z+.34,.52*s,4,brass);
            strip(x,z-.27,x,z+.27,.32*s,5,sign<0?noon:lamp,1);
          }
        }
      }
      if(hub){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,b=a+.35;
          const radius=3.56;
          curve(0,0,radius,a,b,.22,0,dark);
          curve(0,0,radius,a,b,.14,1,brass);
          curve(0,0,radius-.038,a,b,.044,2,lip);
          curve(0,0,radius,a+.07,a+.14,.067,3,noon,1);
        }
      }
    }else if(hot){
      // Vented radial heat exchangers and twin ceramic return pipes.
      const radius=span*.154;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+.021,b=a+.468;
        curve(0,0,radius,a,b,.38*s,0,dark);
        curve(0,0,radius,a,b,.26*s,1,copper);
        curve(0,0,radius,a+.015,b-.015,.115*s,2,i%4===2?gold:0xff8218,1);
      }
      const across=['market','westplant','valve2','boss'].includes(r.id);
      for(const side of [-1,1]){
        const start=radius*1.42,end=(across?halfX:halfZ)-.87;
        const along=(x,a,b,w,k,c,g=0)=>across?strip(side*a,x,side*b,x,w,k,c,g):strip(x,side*a,x,side*b,w,k,c,g);
        for(const dir of [-1,1]){
          const X=dir*(r.id==='pipes'?2.44:1.6)*s;
          along(X,start,end,.56*s,0,dark);
          along(X,start,end,.41*s,1,copper);
          along(X-.032,start,end,.29*s,2,kind==='cooler'?blue:brass);
          along(X-.084,start,end,.055*s,3,ivory);
          for(let j=start+.13;j<end-.23;j+=1.23){
            along(X,j,j+.23,.59*s,3,iron);
            along(X,j+.03,j+.11,.56*s,4,lip);
            along(X,j+.12,j+.18,.42*s,4,kind==='cooler'?noon:lamp,1);
          }
        }
      }
    }else if(zone==='2-1'){
      // Long timber repairs, paired deck cleats and stranded braided line.
      for(const side of [-1,1]){
        const x=side*Math.min(4.39,halfX*.73),extent=halfZ-.72;
        for(let j=-extent;j<extent-.5;j+=2.28){
          const end=Math.min(extent,j+2.2),a=x+side*.42*Math.sin(style*6+j*.6);
          strip(a,j,a,end,.61*s,0,dark);
          strip(a,j+.04,a,end-.04,.51*s,1,j<0?0x805338:0x996748);
          strip(a-.15*s,j+.07,a-.15*s,end-.07,.037,2,lip);
          for(const v of [j+.16,end-.16])strip(a-.17*s,v,a+.17*s,v,.11,2,brass);
        }
        const knot=side*halfZ*.53;
        for(let n=0;n<3;n++){
          const radius=(.49+.115*n)*s;
          curve(x,knot,radius,0,6.283,.16*s,2,dark);
          curve(x,knot,radius,0,6.283,.098*s,3,0xc79152);
          for(let k=0;k<18;k++)curve(x,knot,radius,k*.349,k*.349+.12,.07*s,4,ivory);
        }
        strip(x,knot-.69*s,x-side*1.46,knot-1.33*s,.14*s,3,dark);
        strip(x,knot-.69*s,x-side*1.46,knot-1.33*s,.08*s,4,lip);
      }
    }else{
      // Porcelain petals and curling brass stems, like the portal in relief.
      for(const dir of [-1,1]){
        const phi=dir===1?0:Math.PI;
        for(let i=-1;i<=1;i++){
          const rot=phi+i*1.04+style*.5,R=span*.211;
          const x=R*Math.cos(rot),z=R*Math.sin(rot);
          for(let j=0;j<3;j++){
            const radius=(1.31-.31*j)*s;
            const a=rot+.25+j*.5,b=a+3.1;
            curve(x,z,radius,a,b,.13*s,0,dark);
            curve(x,z,radius,a,b,.068*s,1,j===2?noon:gold,j===2?1:0);
          }
          for(let j=0;j<7;j++){
            const a=rot+j*.897;
            const petal=(ang,dist)=>pt(x+s*dist*Math.cos(ang),z+s*dist*Math.sin(ang),3);
            face(j%2?0xe27c78:0xffcea0,0,petal(a,.14),petal(a+.28,.36),petal(a,.56),petal(a-.28,.38));
          }
        }
      }
    }
  }
  if(!xyz.length)return;
  const geo=keep(new THREE.BufferGeometry());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('pigment',new THREE.Float32BufferAttribute(rgb,4));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const o=new THREE.Mesh(geo,material);
  o.name='Facade_'+r.id;
  root.add(o);
}

export function masterDistrict(root,stage,keep,memory){
  if(!masterOn())return;
  const zone=stage.id,mirror=zone==='6-1',materials=new Map();
  for(const [i,r] of stage.map.rooms.entries()){
    const index=mirror?(r.id.startsWith('frag')?Number(r.id.slice(4)):i%5+1):0;
    if(!materials.has(index)){
      materials.set(index,keep(new THREE.ShaderMaterial({
        side:THREE.DoubleSide,vertexShader,fragmentShader,
        defines:mirror?{PRISM:1}:{},
        uniforms:mirror?{vision:{value:memory.get(index).map}}:{}
      })));
    }
    frontage(root,keep,r,mirror?'prism':families[zone][r.id],zone,(i*7%11)/11,materials.get(index),stage.map);
  }
}

// Local-space broken glass in the existing reflection pass. The plate is
// deliberately discontinuous across fissures and picks up the camera tilt.
export function refractMemory(material){
  if(!masterOn())return;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 worldPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      worldPt=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader='varying vec3 worldPt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 pane=vMapUv-.5;
      vec3 eye=normalize(cameraPosition-worldPt);
      vec2 fold=mat2(.87,-.495,.495,.87)*pane;
      vec2 seam=fract(fold*vec2(3.,2.7)+.5);
      vec2 bevel=min(seam,1.-seam);
      float edge=min(min(bevel.x,bevel.y),abs(seam.x-.71*seam.y-.15));
      float cut=1.-smoothstep(.001,.009,edge);
      float facet=sin(dot(floor(fold*vec2(3.,2.7)+.5),vec2(2.43,6.9))+step(seam.x,.71*seam.y+.15));
      vec2 projected=clamp(vMapUv+(.11+.17*facet)*eye.xz,.01,.99);
      vec3 reflected=texture2D(map,projected).rgb;
      float focus=smoothstep(.12,.37,length(pane));
      float shine=pow(max(0.,sin(25.*pane.x-13.*pane.y+eye.x*7.+facet)),18.);
      diffuseColor.rgb*=reflected*(.65+1.5*focus)+vec3(.34,.67,1.)*(cut*1.7+shine*.78)*focus;
    `);
  };
  material.customProgramCacheKey=()=> 'ew-master-prism';
}
