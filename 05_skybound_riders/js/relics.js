// Celestial pickup castings share one material and the original halo batch.
// A broad planar cut catches the key light. Fine bands are reflected by the
// lacquer itself, without a light object, texture upload or additional pass.
import * as T from '../vendor/three/three.module.js';

const vertex=/* glsl */`
#include <clipping_planes_pars_vertex>
attribute float polish;
varying vec3 alloy;
varying vec2 face;
varying float enamel;
void main(){
  vec3 N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vec3 key=vec3(-.47,.64,.606);
  float diffuse=.84+.22*dot(key,N)+.085*N.z;
  float shine=max(0.,dot(N,vec3(-.36,.36,.86)));
  shine*=shine;shine*=shine;shine*=shine;shine*=shine;
  alloy=color*diffuse+vec3(.18,.23,.26)*shine*polish;
  face=position.xy+vec2(.12*N.x,.08*N.y);
  enamel=polish;
  vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const fragment=/* glsl */`
#include <clipping_planes_pars_fragment>
uniform float sweep;
varying vec3 alloy;
varying vec2 face;
varying float enamel;
void main(){
  #include <clipping_planes_fragment>
  float glint=1.-smoothstep(.012,.18,abs(face.x-.61*face.y-sweep));
  float stripe=abs(fract((face.x-.88*face.y)*1.43+.25)*2.-1.);
  float silk=1.-smoothstep(.21,.51,stripe);
  vec3 ink=alloy+(alloy+.09)*enamel*silk*.68;
  ink+=glint*enamel*vec3(.52,.56,.63);
  gl_FragColor=vec4(ink,1.);
  #include <colorspace_fragment>
}`;

export function relicMaterial(sweep){
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,vertexColors:true,
    uniforms:{sweep},clipping:true,toneMapped:false});
}

// Coordinates are hundredths of the existing pickup radius. Separate colour
// samples on either side of a ridge give the gems their sharp split tones.
export function celestialRelic(key){
  const position=[],color=[],polish=[],swatches=new Map();
  function point([x,y],z,c,p=.15){
    if(!swatches.has(c))swatches.set(c,new T.Color(c));
    return [x,y,z,swatches.get(c),p];
  }
  function triangle(a,b,c){
    for(const v of [a,b,c]){
      position.push(v[0]*.01,v[1]*.01,v[2]*.01);
      color.push(v[3].r,v[3].g,v[3].b);
      polish.push(v[4]);
    }
  }
  function facet(a,b,c){
    if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))triangle(b,a,c);
    else triangle(a,b,c);
  }
  const ring=(path,z,c,p)=>path.map(xy=>point(xy,z,c,p));
  function join(a,b){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      triangle(a[i],a[j],b[i]);triangle(b[i],a[j],b[j]);
    }
  }
  // Closed back, coloured sidewall, and a narrow indigo setting. This
  // bevel is real geometry so it is also visible in the ocean reflection.
  function seal(rear){
    const v=rear.map(([x,y])=>new T.Vector2(x,y));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(v,[]))triangle(rear[c],rear[b],rear[a]);
  }
  function mount(outline,gem,side,light,z=0){
    seal(ring(outline,z-18,0x101033,0));
    // Keep the lip close to the face. A steep or off-axis view otherwise
    // hides the dark outline on the upper left against sunlit clouds.
    const back=outline.map(([x,y])=>point([x,y],z-18,x<0?side:light,.08));
    const shoulder=ring(outline,z+14,0x070625,0);
    join(back,shoulder);
    join(shoulder,ring(gem,z+16,0x161141,0));
  }
  function flare(x,y,z,r){
    const tips=[[0,1],[-.21,.21],[-1,0],[-.21,-.21],[0,-1],[.21,-.21],[1,0],[.21,.21]];
    const burst=(k,d,c)=>tips.map(([u,v])=>point([x+k*r*(u+v*.21),y+k*r*v],z+d,c,.1));
    const white=burst(.68,2,0xffffff),sun=point([x,y],z+5,0xfffff2,.2);
    const back=burst(1,0,0xff9821);
    seal(back);join(back,white);
    for(let i=0;i<8;i++)triangle(white[i],white[(i+1)%8],sun);
  }
  const wings=half=>[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];

  if(key==='turbo'){
    // Two folded, swept wings with a citron sunward face and emerald undersides.
    for(const lower of [false,true]){
      const row=([x,y])=>[x,lower?.88*y-84:y];
      const edge=[[0,100],[-39,70],[-72,41],[-90,13],[-98,-18],[-80,-10],[-62,-6],[-44,-5],[0,18]];
      const gem=[[0,94],[-37,65],[-69,36],[-85,10],[-93,-10],[-79,-3],[-62,1],[-44,2],[0,24]];
      mount(wings(edge).map(row),wings(gem).map(row),0x083d38,0x047643);
      for(const left of [true,false]){
        const sample=([x,y],z,l,d,s=.22)=>point(row([left?x:-x,y]),z,left?l:d,s);
        const v=(i,l,d)=>sample(gem[i],16,l,d);
        const a=v(0,0xffffff,0xc4ff3d),b=v(1,0xe1fc67,0x74ec14);
        const c=v(2,0x8afa24,0x70ee0b),d=v(3,0x60ef13,0x47cd0a),e=v(4,0x14d56a,0x20ac2c);
        const knee=sample([-47,32],25,0xabff43,0x50c800);
        const peak=sample([0,62],34,0xffffcc,0xaaff1d);
        facet(a,b,peak);facet(b,c,knee);facet(b,knee,peak);facet(c,d,knee);facet(d,e,knee);
        const heel=v(5,0x00883d,0x005139),curve=v(6,0x007332,0x004832);
        const cut=v(7,0x009027,0x006f25),root=v(8,0x03a327,0x00852d);
        const below=sample([0,62],34,0x62d700,0x006112);
        const dark=sample([-47,32],25,0x068d37,0x00971b);
        facet(e,dark,heel);facet(heel,dark,curve);facet(curve,dark,cut);
        facet(cut,dark,below);facet(cut,below,root);
      }
    }
    flare(-43,63,25,16);
  }else if(key==='slow'){
    // The shaft, arrow tip and two brake vanes have their own crystal cuts.
    const edge=[[-43,33],[-43,5],[-97,5],[0,-102],[97,5],[43,5],[43,33]];
    const gem=[[-37,27],[-37,-1],[-86,-1],[0,-94],[86,-1],[37,-1],[37,27]];
    mount([...edge,[0,33]],[...gem,[0,27]],0x331451,0x7914d5);
    for(const left of [true,false]){
      const sample=([x,y],z,l,d,s=.28)=>point([left?x:-x,y],z,left?l:d,s);
      const top=sample(gem[0],16,0xe289ff,0xc357ff),base=sample(gem[1],16,0xb336ff,0x7b0dcc);
      const side=sample(gem[2],16,0xf794ff,0xd56bff),tip=sample(gem[3],16,0xb329ff,0x63019f);
      const ridge=sample([0,27],16,0xeab6ff,0x7408b5),crease=sample([-22,-32],25,0xe77dff,0x8718be);
      const nose=sample([0,-59],33,0xffffff,0xffadff);
      facet(top,base,crease);facet(base,side,crease);facet(top,crease,ridge);facet(ridge,crease,nose);
      facet(crease,side,nose);
      facet(side,tip,sample([0,-59],33,0xa300d6,0x7d12bd));
    }
    const brakes=[
      [[[-55,100],[-65,69],[55,69],[65,100]],[[-51,95],[-58,74],[51,74],[58,95]]],
      [[[-64,62],[-50,35],[50,35],[64,62]],[[-55,57],[-47,40],[47,40],[55,57]]]
    ];
    for(const [outer,inner] of brakes){
      const split=path=>[path[0],path[1],[0,path[1][1]],path[2],path[3],[0,path[0][1]]];
      mount(split(outer),split(inner),0x361058,0x6b14bb);
      const y=(inner[0][1]+inner[1][1])*.5;
      for(const left of [true,false]){
        const upper=point(inner[left?0:3],16,0xca53ff,.33),lower=point(inner[left?1:2],16,0x7102c9,.23);
        const side=point([left?-46:46,y],22,0xd661ff,.16);
        const mid=point([0,y],22,0xffe7ff,.54),top=point([0,inner[0][1]],16,0xfa94ff,.31);
        const base=point([0,inner[1][1]],16,0xb028e3,.19);
        facet(upper,lower,side);facet(upper,side,top);facet(top,side,mid);
        facet(side,lower,base);facet(side,base,point([0,y],22,0xad25ed,.22));
      }
    }
    flare(-54,91,19,15);
  }else if(key==='energy'){
    // A split shoulder sweeps into the blue spine. The three white cuts
    // follow the zig-zag through the centre, leaving the sapphire side visible.
    const edge=[[84,101],[-52,56],[-88,-19],[-61,-14],[-69,-33],[-35,-26],[-84,-103],[92,26],[33,20]];
    const gem=[[75,94],[-48,51],[-80,-12],[-53,-6],[-61,-27],[-25,-16],[-73,-92],[81,21],[21,14]];
    mount(edge,gem,0x021f66,0x0141bf);
    const [t,h,l,v,a,g,b,r,k]=gem.map((pt,i)=>point(pt,16,
      [0x62deff,0x19cbf6,0x008cfa,0x003dcb,0x68f4ff,0x0323ac,0x20baff,0x009cfe,0x001c97][i],.17));
    const i=point([-12,48],29,0xc5f9ff,.17),j=point([24,64],25,0x2acbff,.17);
    const m=point([-7,8],32,0xffffff,.4),s=point([29,11],30,0x8fffff,.29),d=point([3,-9],27,0x90ffff,.25);
    facet(t,h,j);facet(h,i,j);
    facet(h,l,point(i,29,0x0fbaff));facet(l,v,point(i,29,0x0da7f8));
    facet(t,point(j,25,0x077aff),k);facet(point(j,25,0x0daaed),point(m,32,0x0b91fc),k);
    facet(i,j,m);facet(v,i,m);facet(v,m,a);
    facet(a,g,point(m,32,0x0366ea));facet(g,d,point(m,32,0x2ad6ff));
    facet(d,s,m);facet(s,k,m);facet(s,r,k);
    facet(g,b,point(d,27,0x007ded));
    facet(b,point(s,30,0xf2ffff),point(d,27,0xeeffff));
    const spine=point([8,-26],22,0x16b5ff,.23);
    facet(b,r,spine);facet(r,spine,point(s,30,0x0063df));facet(b,spine,point(s,30,0x0418a6));
    flare(-44,52,22,17);
  }else if(key==='shield'){
    // The amber seat and gold metal border frame a four-sided star jewel.
    const edge=wings([[0,102],[-24,90],[-56,77],[-84,74],[-88,32],[-83,-5],[-71,-39],[-52,-64],[-27,-85],[0,-103]]);
    const gem=wings([[0,96],[-23,84],[-55,72],[-79,68],[-82,32],[-77,-4],[-66,-36],[-48,-60],[-24,-80],[0,-96]]);
    const crest=gem.map(([x,y])=>[.83*x,.83*y]),seat=gem.map(([x,y])=>[.78*x,.78*y]);
    mount(edge,gem,0x612414,0xcb580c);
    const gold=gem.map(([x,y])=>point([x,y],16,y>30?0xffef78:0xffbf09,.36));
    const metal=[0xffffbc,0xffe040,0xfff6b3,0xffa308,0xffda20,0xfd9510,0xffd338,0xffe686,0xffeb8c,0xffcd13,
       0xffc21c,0xff9508,0xe36c06,0xffb400,0xf88b02,0xffbc1d,0xf79603,0xffcf07];
    join(gold,crest.map((p,i)=>point(p,25,metal[i],.55)));
    join(ring(crest,25,0xbb4408,.03),ring(seat,20,0x953003,.03));
    const amber=[0xff9911,0xffd011,0xe96900,0xffbb12,0xf78800,0xffd112,0xe87100,0xffbd0a,0xfc8100,
      0xffd109,0xe57200,0xfc9900,0xe55f04,0xffac0a,0xc64305,0xe57302,0xb53703,0xf69201];
    const bowl=seat.map((pt,i)=>point(pt,20,amber[i],.14));
    const center=point([0,8],27,0xffb300,.12);
    for(let i=0;i<bowl.length;i++)triangle(bowl[i],bowl[(i+1)%bowl.length],center);
    const border=[[0,74],[-13,23],[-61,8],[-13,-5],[0,-71],[13,-5],[61,8],[13,23]];
    const star=border.map(([x,y])=>[x*.90,8+(y-8)*.90]);
    const foot=ring(border,19,0xa23b05,.04),rim=ring(border,27,0x9f2e00,.04);
    seal(foot);join(foot,rim);join(rim,ring(star,32,0xffd122,.14));
    const jewel=point([0,8],46,0xffffff,.25);
    for(let i=0;i<8;i++){
      const j=(i+1)%8,c=i%2?0xffc623:0xffffff;
      triangle(point(star[i],32,c,.18),point(star[j],32,c,.16),jewel);
    }
    flare(-59,70,26,15);
  }else if(key==='magnet'){
    // A ruby horseshoe with an open centre and two silver terminals.
    const arc=(r,t)=>{
      const curve=[[-r,t]];
      for(let i=0;i<=12;i++){
        const a=Math.PI*i/12;
        curve.push([-r*Math.cos(a),-r*Math.sin(a)]);
      }
      curve.push([r,t]);
      return curve;
    };
    const shoe=(ro,ri,t)=>[...arc(ro,t),...arc(ri,t).reverse()];
    const edge=shoe(98,34,50),gem=shoe(92,39,46),crest=shoe(78,48,41);
    mount(edge,gem,0x5e0726,0x960b34);
    const red=gem.map(([x,y],i)=>point([x,y],16,i<15?0x85001e:0xff635b,.21));
    const ruby=crest.map(([x,y],i)=>point([x,y],26,i<15?(x<0?0xf2202a:0xc9001e):0xff6450,.32));
    join(red,ruby);
    const band=crest.map(([x,y],i)=>point([x,y],26,i>=15?0xf9000e:x<0?0xff241d:0xe70022,.28));
    for(let i=0;i<14;i++){
      const j=29-i;
      triangle(band[i],band[i+1],band[j]);triangle(band[j],band[i+1],band[j-1]);
    }
    for(const x of [-65,65]){
      const crown=d=>[[x-33+d,39+d],[x+33-d,39+d],[x+33-d,88-d*.4],
        [x+21-d*.5,100-d],[x-21+d*.5,100-d],[x-33+d,88-d*.4]];
      const pole=crown(5);
      mount(crown(0),pole,0x171744,0x436791,14);
      const silver=pole.map((pt,i)=>point(pt,30,[0x526592,0x34436b,0x8cb7f1,0xffffff,0xd5efff,0xadd5fa][i],.28));
      const front=[[x-19,46],[x+19,46],[x+19,76],[x-19,76]];
      const [a,b,c,d]=front.map((p,i)=>point(p,41,[0xc4d3e9,0x6e7fa1,0xaac3ed,0xe4f4ff][i],.26));
      const [g,h,i,j,k,l]=silver;
      facet(a,b,c);facet(a,c,d);facet(g,h,a);facet(a,h,b);
      facet(h,i,b);facet(i,b,point(c,41,0x435684));facet(g,a,d);facet(g,d,l);
      facet(l,d,k);facet(k,d,j);facet(j,d,point(c,41,0xf2feff));facet(i,j,c);
    }
    flare(-80,90,36,16);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geometry.setAttribute('polish',new T.Float32BufferAttribute(polish,1));
  geometry.computeVertexNormals();
  return geometry;
}
