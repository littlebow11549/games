// Tiled material maps, painted once per dungeon. No screen capture or per-frame canvas uploads.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
function canvas(n) {
  const el = document.createElement('canvas');
  el.width = el.height = n;
  return el.getContext('2d');
}
function texture(ctx) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function randomStream(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// R and G carry tileable turbulence, B carries curved cellular ridges for refracted light.
export function makeCurrent() {
  const n = 256, data = new Uint8Array(4*n*n), rand = randomStream(123);
  const seeds = Float32Array.from({ length: 256 }, rand);
  const noise = (x,y,size) => {
    const a = Math.floor(x), b = Math.floor(y);
    const k = (i,j) => seeds[((a+i)&(size-1)) + ((b+j)&(size-1))*size];
    const u = (x-a)**2*(3-2*(x-a)), v = (y-b)**2*(3-2*(y-b));
    return ((1-u)*k(0,0)+u*k(1,0))*(1-v)+((1-u)*k(0,1)+u*k(1,1))*v;
  };
  for (let i=0; i<n*n; i++) {
    const x = i%n/n, y = Math.floor(i/n)/n;
    const a = noise(x*8,y*8,8)*.7+noise(x*16,y*16,16)*.3;
    const b = noise(y*8,x*8,8)*.7+noise(y*16,x*16,16)*.3;
    const u = x*8+a*.69, v = y*8+b*.69;
    let first = 9, second = 9;
    for (let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++) {
      for (let k=Math.floor(u)-1;k<=Math.floor(u)+1;k++) {
        const p = ((k&7)+(j&7)*8)*2;
        const r = (k+.14+seeds[p]*.72-u)**2+(j+.14+seeds[p+1]*.72-v)**2;
        if (r<first) { second=first; first=r; } else if (r<second) second=r;
      }
    }
    const d = Math.sqrt(second)-Math.sqrt(first);
    data.set([255*a,255*b,255/(1+500*d*d),255],i*4);
  }
  const map = new THREE.DataTexture(data,n,n);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true; map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter; map.needsUpdate=true;
  return map;
}

function paving(temple) {
  const c=canvas(512), rand=randomStream(719);
  c.fillStyle='#0a2329'; c.fillRect(0,0,512,512);
  const w=256,h=temple?128:64;
  for(let y=0;y<512;y+=h) for(let x=-(y/h%2)*w/2;x<512;x+=w) {
    const d=rand()*9;
    const grad=c.createLinearGradient(x,y,x+w,y+h);
    grad.addColorStop(0,temple?'#486b6c':'#364455');
    grad.addColorStop(.68,temple?'#36515a':'#58616b');
    grad.addColorStop(1,temple?'#273941':'#253649');
    c.fillStyle=grad;
    c.beginPath(); c.moveTo(x+3,y+1);c.lineTo(x+w-d,y+1);
    c.lineTo(x+w-1,y+d);c.lineTo(x+w-1,y+h-2);c.lineTo(x+2,y+h-1);c.closePath();
    c.fill(); c.strokeStyle='#a2c3b77a';c.lineWidth=.9;c.stroke();
    c.fillStyle='rgba(0,17,23,'+rand()*.32+')';c.fill();
    if (!temple) {
      for(const dx of [7,w-7]) for(const dy of [8,h-8]){
        c.fillStyle='#101922';c.fillRect(x+dx-2,y+dy-2,5,5);
        c.fillStyle='#c0a576';c.fillRect(x+dx-1,y+dy-1,3,2);
      }
      c.fillStyle='#142630aa';
      for(let j=0;j<16;j++) c.fillRect(x+91+5*j,y+24,2,16);
    } else {
      c.beginPath();c.moveTo(x+d,y);
      for(let j=0;j<9;j++) c.lineTo(x+d+j*5+rand()*8,y+j*4+rand()*9);
      c.strokeStyle='#0c252fa0';c.stroke();
    }
  }
  const img=c.getImageData(0,0,512,512);
  for(let p=0;p<img.data.length;p+=4){
    const l=(rand()-.5)*22;
    for(let j=0;j<3;j++)img.data[p+j]+=l;
  }
  c.putImageData(img,0,0);
  return texture(c);
}

// Double inlaid brass lines and curling cloud heads, following the concentric floor of plate 48.
export function medallion(temple) {
  const c=canvas(1024);
  c.translate(512,512);
  const gold=c.createLinearGradient(-340,-280,330,330);
  ['#976338','#f8d790','#986633','#b78b51','#ffe2a7','#735635'].forEach((s,i)=>gold.addColorStop(i/5,s));
  function line(width,ink=gold) {
    c.strokeStyle='#071f28';c.lineWidth=width+3;c.stroke();
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  function arc(r,w,a=0,b=TAU,color) {c.beginPath();c.arc(0,0,r,a,b);line(w,color);}
  const n=temple?9:8;
  arc(349,3);arc(361,2);arc(98,2);arc(109,1.6);
  for(let i=0;i<n;i++) {
    c.save();c.rotate(TAU*i/n);
    arc(369,4,-.078,.078,'#65cbca');
    arc(473,2,.1,TAU/n-.1);arc(479,1.7,.128,TAU/n-.128);
    if(temple) {
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);c.beginPath();
        c.moveTo(367,0); c.bezierCurveTo(408,25,387,77,423,78);
        c.bezierCurveTo(460,78,445,30,427,46);c.bezierCurveTo(415,57,435,67,432,54);
        c.moveTo(375,0);c.bezierCurveTo(409,17,401,52,411,38);
        c.bezierCurveTo(438,0,477,47,451,78);c.bezierCurveTo(435,102,410,93,403,76);
        c.moveTo(348,0);c.bezierCurveTo(313,19,319,48,293,40);
        c.bezierCurveTo(266,31,296,3,301,24);
        line(2.5); c.restore();
      }
      c.beginPath(); c.moveTo(307,0); c.lineTo(336,-12);c.lineTo(355,0);c.lineTo(336,12);c.closePath();
      c.fillStyle='#20424b';c.fill();line(3);
      c.fillStyle='#8df1d9';c.beginPath();c.arc(336,0,4,0,TAU);c.fill();
      c.beginPath(); c.moveTo(0,0);c.quadraticCurveTo(102,14,146,0);c.quadraticCurveTo(41,44,0,0);line(2.4);
    } else {
      for(let j=0;j<9;j++) {
        c.fillStyle=j===0?'#7ee9eb':'#dba953';c.fillRect(373,-2,j===0?49:14,5);
        c.rotate(TAU/n/9);
      }
    }
    c.restore();
  }
  return texture(c);
}

const flow = `
  uniform sampler2D current;
  uniform float seaTime;
  vec3 seaLight(vec2 p) {
    float t=seaTime;
    vec2 warp=texture2D(current,p*.042+vec2(.009,-.012)*t).rg-.5;
    vec2 q=p*.102+warp*.082;
    vec3 a=texture2D(current,q+vec2(-.013,.009)*t).rgb;
    vec3 b=texture2D(current,q.yx*1.26+vec2(.014,.005)*t).rgb;
    float web=(a.b*b.b*1.6+.23*(a.b+b.b))*(.21+1.18*warp.x+warp.y*.56);
    float shafts=sin(p.x*.83-p.y*.54+warp.y*2.0+t*.28)*.5+.5;
    float light=.17+.7*shafts*shafts+.35*warp.y;
    return vec3(light,max(0.,web),warp.x);
  }`;
export function floorMaterial(keep,clock,current,temple) {
  const mat=new THREE.MeshStandardMaterial({map:keep(paving(temple)),roughness:.49,metalness:.13});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.current={value:current};shader.uniforms.seaTime=clock;
    shader.fragmentShader=flow+'\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 xz=vMapUv*9.;
      vec3 caustic=seaLight(xz);
      float wet=${temple?'1.0':'.38'};
      diffuseColor.rgb*=.59+caustic.x*.79+caustic.z*.52;
      vec3 hue=mix(vec3(.15,.86,.82),vec3(.99,.91,.48),smoothstep(.09,.28,caustic.z));
      diffuseColor.rgb+=wet*(hue*caustic.y*.53+vec3(.008,.073,.081)*pow(caustic.x,3.));
    `);
  };
  mat.userData.courtFinish='continuous';
  mat.customProgramCacheKey=()=>temple?'temple-stone':'dock-steel';
  return keep(mat);
}

export function water(clock,current,waves,tint,depth) {
  return new THREE.ShaderMaterial({
    uniforms:{seaTime:clock,current:{value:current},waves:{value:waves},
      wakes:{value:Array.from({length:4},()=>new THREE.Vector3(0,0,-10))},tint:{value:new THREE.Color(tint)},depth:{value:depth}},
    transparent:depth<1,depthWrite:depth===1,
    vertexShader:`varying vec2 ground,local;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ground=p.xz; local=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:flow+`
      varying vec2 ground,local;
      uniform sampler2D waves;
      uniform float depth;
      uniform vec3 wakes[4], tint;
      void main(){
        float t=seaTime;
        vec2 wind=vec2(.061,.022);
        vec2 swell=texture2D(current,ground*.038-wind*t*.19).rg-.5;
        vec2 crosswind=texture2D(current,ground.yx*.13+wind.yx*t*.72).gr-.5;
        vec2 p=ground+swell*.71+crosswind*.11;
        // Separate long swells and capillary waves; neither scrolls with the camera.
        vec3 a=texture2D(waves,p*.072-t*wind*.28).rgb;
        vec3 b=texture2D(waves,mat2(.81,-.58,.58,.81)*p*.116+t*wind.yx*.48).rgb;
        float crest=max(a.g,b.g*.81);
        vec3 c=(a*.85+b*.54)*(.78+.7*swell.y)+tint*(.18+.24*swell.x);
        float glitter=smoothstep(.13,.62,crest+crosswind.x*.19);
        float lantern=pow(max(0.,cos(p.x*.88+crosswind.x*3.+swell.y*2.)),14.);
        c+=glitter*vec3(.37,.73,.83)+vec3(1.,.44,.115)*lantern*(.014+crest*.78);
        float alpha=depth;
        if(depth<1.) {
          vec2 edge=min(local,1.-local);
          float distanceToBank=min(edge.x,edge.y);
          float coast=distanceToBank+.108*swell.y+.079*crosswind.x+.048*sin(p.x*2.1+p.y+t*.54);
          float foam=1.-smoothstep(.004,.042,abs(coast-.052));
          float plunge=step(.8,depth);
          float shallows=1.-smoothstep(.05,.22,coast);
          c+=vec3(.003,.073,.072)*(.53+shallows);
          c*=1.-.79*plunge*(1.-shallows);
          float spindrift=foam*(.12+min(1.,crest*5.)+crosswind.y*.37);
          c+=vec3(.59,.96,1.)*spindrift*(.21+.88*plunge);
          alpha=smoothstep(.0,.116,coast+.071*plunge)*min(.99,depth+.32*foam+glitter);
          if(plunge<.5) {
            float ripple=0.;
            for(int i=0;i<4;++i) {
              float age=t-wakes[i].z;
              float d=length(ground-wakes[i].xy+crosswind*.24);
              float dr=d-.13-age*1.63;
              ripple+=(1.-smoothstep(.01,.135,abs(dr)))*(1.-smoothstep(.08,.74,age));
            }
            c+=vec3(.32,.85,1.)*ripple;
            alpha=min(1.,alpha+.45*ripple);
          }
        }
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`,
  });
}

// Match artbook 48. The authored albedo is sampled in room coordinates while light moves in world space.
export function courtMaterial(keep,clock,current,art) {
  const material=keep(new THREE.MeshBasicMaterial({map:art}));
  material.userData.courtFinish='panel';
  material.onBeforeCompile=shader=>{
    shader.uniforms.current={value:current};shader.uniforms.seaTime=clock;
    shader.fragmentShader=flow+'\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 caustic=seaLight(vMapUv*25.);
      diffuseColor.rgb*=.89+.33*caustic.x;
      diffuseColor.rgb+=vec3(.14,.56,.48)*caustic.y*.32;
    `);
  };
  return material;
}
