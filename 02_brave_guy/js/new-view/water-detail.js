// Animated surface, no extra render target or draw call. Uses the stage's shared clock.
export const WATER_DETAIL=`
uniform sampler2D shoreMap;uniform vec4 shoreArea;uniform vec3 deep;uniform float wind;
float waves(vec2 p,float t){
 return sin(p.x*2.2+p.y*1.4-t*1.3)*.045
       +sin(p.x*-3.1+p.y*2.6-t*.85)*.028
       +sin(p.x*7.2+p.y*4.8-t*2.1)*.008;
}
void main(){
 float t=time*mix(.18,1.,clamp(wind,0.,1.));
 vec2 p=vW.xz;float h=waves(p,t);
 vec3 N=normalize(vec3((h-waves(p+vec2(.04,0.),t))/.04,1.,(h-waves(p+vec2(0.,.04),t))/.04));
 vec3 V=normalize(cameraPosition-vW),L=normalize(sunDir),H=normalize(V+L);
 float fresnel=.06+.70*pow(1.-max(dot(N,V),0.),4.);
 float shade=mix(.35,1.,sunlight(vW,3.));
 float distanceToBank=(1.-abs(vUv.x*2.-1.))*1.25;
 #ifdef POOL
 distanceToBank=texture2D(shoreMap,(p-shoreArea.xy)*shoreArea.zw).r*2.;
 #endif
 float depth=smoothstep(.03,1.4,distanceToBank);
 vec3 base=mix(vec3(.10,.36,.30),vec3(.025,.15,.21),depth);
 #ifdef POOL
 base=deep*mix(1.25,.70,depth);
 #endif
 float caustic=pow(max(0.,sin(p.x*6.+sin(p.y*4.-t)*1.7+t*.5)*sin(p.y*5.-t*.7+sin(p.x*3.))),8.);
 base+=vec3(.15,.25,.15)*caustic*(1.-depth*.75)*shade;
 vec3 reflection=mix(sky*.65,key*.65,smoothstep(-.2,.8,reflect(-V,N).y));
 vec3 col=mix(base,reflection,fresnel);
 float spec=pow(max(dot(N,H),0.),96.)*.9+pow(max(dot(N,H),0.),16.)*.07;
 col+=key*spec*shade;
 float line=sin(distanceToBank*20.-t*1.6+sin(p.x*2.+p.y*3.)*.8)*.5+.5;
 float foam=(1.-smoothstep(.08,.62,distanceToBank))*smoothstep(.48,.85,line);
 #ifndef POOL
 float streak=pow(max(0.,sin(vUv.x*53.+sin(vUv.y*2.-t*1.4)*1.6)),12.);
 streak*=smoothstep(.55,.92,sin(vUv.y*4.-t*2.)*.5+.5);
 foam=max(foam,streak*.24);
 #endif
 col=mix(col,vec3(.70,.87,.84),foam*.78);
 gl_FragColor=vec4(haze(col),1.);
 #include <colorspace_fragment>
}`;
