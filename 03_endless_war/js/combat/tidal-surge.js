// EW-AUDIT.4.3. Local +Z is attack direction, local X spans the hit corridor.
// Two breaking surfaces share one draw. Their motion follows simulation time
// rather than RAF, so pause, scrubbing and a slowed battle stay phase locked.
import * as T from 'three';

const waveVertex = /* glsl */`
uniform float clock, reach, width, bond;
varying vec2 st;
varying float energy, thin, depth, high, layer;
varying vec3 loc;

void main(){
  float u=position.x, v=position.y;
  layer=position.z;
  float time=clock-.126*layer;
  float travel=clamp(time/.78,0.,1.);
  float tip=.6+(reach-.85)*travel*(1.46-.46*travel);
  float rise=smoothstep(.0,.155,time)*(1.-smoothstep(.58,.94,time));
  float bend=.49*u*u+.13*sin(8.*u+3.*time)+.071*sin(19.*u-7.*time);
  float wing=1.-smoothstep(.58,1.,abs(u));
  float crest=sin(u*10.+time*5.1+layer*3.)*.19+sin(u*18.-time*6.1)*.09+sin(52.*u+time*9.)*.043;
  float peak=(.53+.47*wing+crest)*rise*(1.-.48*bond*exp(-u*u*16.));
  float lift=(3.25+bond*.43)*peak*(1.-layer*.42);
  float h=smoothstep(.24,.88,v);
  float curl=smoothstep(.785,1.,v);
  float slip=sin(6.*u+time*9.+layer)*.22;
  float x=u*width*.5*(.85+.15*rise)*(1.-.13*layer)*(.87+.13*v)
      +(.15*sin(v*8.-u*4.+time*4.)+slip)*h;
  float run=(1.-v)*(1.-v)*min(10.,reach*.71);
  float z=tip-run-1.86*bend-.72+.12*h+1.02*curl+.25*crest;
  float folds=.12*sin(v*35.+u*6.-time*19.)+.08*cos(v*21.-u*8.+time*9.);
  float y=.11+.11*layer+lift*h*(1.-curl*curl*(.24+.16*sin(time*7.+u*3.)))+folds*rise*(.45+.5*h);
  z-=layer*.45;
  energy=rise;
  thin=1.-smoothstep(.77,.99,abs(u));
  depth=z;
  high=h;
  st=vec2(u*.5+.5,v);
  loc=vec3(x,y,z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(loc,1.);
}
`;

const waveFragment = /* glsl */`
uniform float clock, bond;
uniform sampler2D pattern;
varying vec2 st;
varying float energy, thin, depth, high, layer;
varying vec3 loc;
void main(){
  float t=clock-.126*layer;
  vec2 q=st+vec2(.25*layer,-t*.56);
  vec3 m=texture2D(pattern,vec2(q.x*1.24,q.y*.44)).rgb;
  vec2 uv=q+vec2(.06,-.09)*(m.r-.5);
  vec3 streak=texture2D(pattern,uv*vec2(3.58,.46)+vec2(0.,-.39*t)).rgb;
  vec3 bubble=texture2D(pattern,uv*vec2(2.2,1.56)+vec2(.04*t,.14*t)).rgb;
  float v=st.y, u=st.x*2.-1.;
  float veil=smoothstep(.02,1.25+streak.r*1.3,depth)*smoothstep(.0,.29,v);
  float edge=smoothstep(.1,.72,thin+.57*(m.b-.5));
  float fade=smoothstep(.0,.23,energy-(1.-m.r)*.16);
  if(veil*edge*fade<.01) discard;

  // Cel bands scroll into the breaker and fold around the lip.
  float flank=streak.r*.58+.42*m.r;
  float l=.17+high*.34+flank*.47-.125*layer;
  vec3 col=mix(vec3(.012,.056,.28),vec3(.024,.26,.73),smoothstep(.34,.52,l));
  col=mix(col,vec3(.025,.58,.97),smoothstep(.565,.605,l));
  col=mix(col,vec3(.12,.85,1.),smoothstep(.77,.823,l));
  float flow=smoothstep(.885,.993,streak.g)*smoothstep(.38,.72,flank);
  col+=vec3(.25,.47,.42)*flow;
  vec3 n=normalize(cross(dFdx(loc),dFdy(loc))+vec3(.000001));
  float mirror=pow(abs(dot(n,normalize(vec3(.33,.92,.28)))),14.);
  col+=vec3(.02,.18,.23)*mirror;

  // Foam breaks into patches where the surface overturns. Side wakes travel
  // back along the direction of the cast and then dissipate at the origin.
  float roller=v+.22*(bubble.b-.5)+.25*(m.r-.5);
  float surf=1.-smoothstep(.013,.057,abs(roller-.90))+smoothstep(.65,.76,roller)*smoothstep(.86,.98,bubble.g)*.68;
  float cut=smoothstep(.73,.775,abs(u)+streak.r*.19)*smoothstep(.69,.9,bubble.g);
  float wake=smoothstep(.58,.86,streak.r)*smoothstep(.72,.96,streak.g);
  float foam=clamp(surf+cut*.66+wake*.53,0.,1.);
  col=mix(col,vec3(.34,.89,1.),smoothstep(.19,.46,foam));
  col=mix(col,vec3(.97,1.,1.),smoothstep(.63,.89,foam-.14*streak.b));
  // A warm reflection on either side of the fissure in the dual cast.
  float gold=bond*(1.-smoothstep(.008,.08,abs(abs(u)-.215-.12*(m.r-.5))))*streak.g;
  col=mix(col,vec3(1.,.85,.42),gold);
  float body=mix(.23,.86,high+(.7-high)*flank);
  float alpha=min(1.,body+foam*.78+flow*.16)*veil*edge*fade;
  gl_FragColor=vec4(col,alpha);
}
`;

// Position stores cross-section, ramp coordinate and breaker index. The
// trailing breaker draws first, followed by the primary crest and spray.
function sheet(){
  const w=86, h=32, xyz=[], index=[];
  for(const layer of [1,0]) {
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const k=xyz.length/3;
      xyz.push(i/w*2-1,j/h,layer);
      if(j<h&&i<w)index.push(k,k+1,k+w+1,k+w+1,k+1,k+w+2);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setIndex(index);
  return geometry;
}

function spray(w,len,bond) {
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false,toneMapped:false}),166);
  // Seed the spray separately from the combat VFX stream.
  let seed=813;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const streaks=Array.from({length:drops.count},(_,i)=>{
    const u=rand()*2-1,time=.11+rand()*.625, travel=time/.78;
    const start=.6+(len-.85)*travel*(1.46-.46*travel);
    const color=new T.Color(i%5===0?0x37dbff:i%3===0?0x9bffff:0xffffff);
    drops.setColorAt(i,color);
    return {time,x:u*w*.47,y:(2.08+.31*bond)*(1.02-u*u*.53)*(.8+rand()*.45),
      z:start-u*u-.35, vx:u*3.3+rand()-.5,vy:rand()*6+1.2,vz:3+rand()*7,
      radius:.018+Math.pow(rand(),2)*.09,span:.18+rand()*.31};
  });
  const marker=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3();
  drops.frustumCulled=false;
  drops.renderOrder=5.8;
  drops.name='TidalSpray';
  return {drops,update(t){
    let n=0;
    for(const p of streaks){
      const age=t-p.time;
      if(age<=0 || age>=p.span)continue;
      const y=p.y+age*(p.vy-17*age);
      if(y<.04)continue;
      const radius=p.radius*Math.sin(Math.PI*age/p.span)**.53;
      marker.position.set(p.x+p.vx*age,y,p.z+p.vz*age);
      marker.quaternion.setFromUnitVectors(up,v.set(p.vx,p.vy-34*age,p.vz).normalize());
      marker.scale.set(radius,radius*2.2,radius);
      marker.updateMatrix();
      drops.setMatrixAt(n++,marker.matrix);
    }
    drops.count=n;
    drops.instanceMatrix.needsUpdate=true;
  }};
}

export function tidalSurge(ink,x,z,dir,len,width,bond) {
  const root=new T.Group(), clock={value:0};
  const water=new T.Mesh(sheet(),new T.ShaderMaterial({
    uniforms:{clock,reach:{value:len},width:{value:width},bond:{value:Number(bond)},
      pattern:ink.mesh.material.uniforms.tex},
    vertexShader:waveVertex,fragmentShader:waveFragment,depthWrite:false,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false
  }));
  const {drops,update}=spray(width,len,Number(bond));
  water.name='TidalBreaker';
  water.renderOrder=5.6;
  water.frustumCulled=false;
  root.name='TidalSurge';
  root.rotation.y=Math.atan2(dir.x,dir.z);
  root.position.set(x,0,z);
  root.add(water,drops);
  update(0);
  ink.mesh.parent.add(root);
  return {
    step(dt){
      clock.value+=dt;
      update(clock.value);
      return clock.value<1.25 && !ink.reduce();
    },
    dispose(){
      root.removeFromParent();
      drops.dispose();
      for(const m of [water,drops]){m.geometry.dispose();m.material.dispose();}
    }
  };
}
