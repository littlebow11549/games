// Two advected material layers, short ripples and broken shore foam. No extra draw pass.
export const WATER_DETAIL=`
uniform sampler2D shoreMap,waterArt;uniform vec4 shoreArea;uniform vec3 deep;uniform float wind,waterReady;
float waveHeight(vec2 p,float t){
 return sin(dot(p,vec2(1.8,1.1))-t*.85)*.022
       +sin(dot(p,vec2(-4.1,3.7))-t*1.2)*.014
       +sin(dot(p,vec2(9.2,6.8))-t*1.7)*.007
       +sin(dot(p,vec2(-17.4,12.6))-t*2.0)*.003;
}
void main(){
 float t=time*mix(.12,1.,clamp(wind,0.,1.));vec2 p=vW.xz;
 vec2 flow=p*.24+vec2(t*.007,-t*.025);
 #ifndef POOL
 flow=vec2(vUv.x*1.5,vUv.y*.36-t*.045);
 #endif
 vec3 texA=texture2D(waterArt,flow).rgb,texB=texture2D(waterArt,flow*1.37+vec2(-t*.016,t*.011)+.31).rgb;
 vec3 detail=mix(texA,texB,.32);
 float h=waveHeight(p,t),e=.018;
 vec3 N=normalize(vec3((h-waveHeight(p+vec2(e,0.),t))/e,1.,(h-waveHeight(p+vec2(0.,e),t))/e));
 vec3 V=normalize(cameraPosition-vW),H=normalize(V+sunDir);
 float fresnel=.035+.62*pow(1.-max(dot(N,V),0.),4.);
 float shade=mix(.30,1.,sunlight(vW,3.));
 float bank=(1.-abs(vUv.x*2.-1.))*2.5;
 #ifdef POOL
 bank=texture2D(shoreMap,(p-shoreArea.xy)*shoreArea.zw).r*2.;
 #endif
 float depth=smoothstep(.02,1.6,bank);
 vec3 base=mix(vec3(.055,.24,.20),vec3(.012,.065,.09),depth);
 #ifdef POOL
 base=mix(deep*1.05,deep*.34,depth);
 #endif
 float value=dot(detail,vec3(.2126,.7152,.0722));
 #if defined(POOL)&&defined(DUSK)
 detail=deep*(.35+2.4*value); // night ponds keep the stage's own water colour
 #endif
 // Source is actual native material detail, not a magnified low-resolution normal mask.
 vec3 body=mix(base,base*.48+detail*.63,waterReady*.80);
 float caustic=pow(max(0.,sin(p.x*7.+sin(p.y*5.-t))*sin(p.y*8.+sin(p.x*4.+t*.7))),7.);
 body+=vec3(.08,.19,.14)*caustic*(1.-depth*.72)*shade;
 vec3 reflected=mix(sky*.45,key*.52,smoothstep(.1,.95,reflect(-V,N).y));
 vec3 col=mix(body,reflected,fresnel);
 float spec=pow(max(dot(N,H),0.),128.)*.72+pow(max(dot(N,H),0.),24.)*.06;
 col+=key*spec*shade;
 float broken=sin(p.x*11.+p.y*7.+sin(p.y*3.-t))*sin(p.y*13.-t*.7);
 float shoreWave=sin(bank*24.-t*1.4+broken*1.8)*.5+.5;
 float edge=(1.-smoothstep(.035,.42,bank))*smoothstep(.53,.87,shoreWave)*smoothstep(-.65,.45,broken);
 float ripple=pow(max(0.,sin(p.x*15.+p.y*19.+sin(p.x*4.-t))),18.);
 col+=vec3(.10,.20,.21)*ripple*.12*shade;
 col=mix(col,vec3(.55,.78,.74),edge*.72);
 gl_FragColor=vec4(haze(col),1.);
 #include <colorspace_fragment>
}`;
