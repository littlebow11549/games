import {cloudCoordinates} from './sky-projection.js?v=r55-flight';

// Illumination is in scene-linear RGB. The same atmospheric light is seen
// through the mirror camera. Its observer altitude is the player's.
export const skyFragment=/* glsl */`
uniform sampler2D weather;
uniform sampler2D cirrus;
uniform float morning;
uniform float dusk;
uniform vec3 sun;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunset;
uniform float time;
uniform float night;
uniform float desert;
uniform float wild;
uniform float marine;
uniform float elevation;
varying vec3 direction;
${cloudCoordinates}
float skyLuma(vec3 c){
  return dot(c,vec3(.23,.69,.08));
}
// An inclined ring, its shadow cast on the planet and the planet's shadow
// on the far ring. Project before testing planet coverage, never on the
// other side of the celestial sphere.
vec3 satellite(vec3 c,vec3 d,float height,float cover){
  const vec3 axis=vec3(.213,.348,-1.);
  vec3 moon=normalize(axis);
  if(dot(moon,d)<.902)return c;
  vec3 u=normalize(cross(moon,vec3(.2,1.,0.)));
  vec2 disk=vec2(dot(d,u),dot(d,cross(u,moon)));
  disk=mat2(.974,.226,-.226,.974)*disk;
  float radius=length(disk);
  float belt=length(disk*vec2(1.,5.9));
  float a=smoothstep(.223,.246,belt)*(1.-smoothstep(.387,.407,belt));
  float shade=clamp((.4-belt)*4.,0.,1.);
  if(radius>.19&&a<=.001)return c;
  float z=sqrt(max(0.,1.-dot(disk,disk)/.02993));
  vec3 sphere=vec3(disk/.173,z);
  vec3 lightDir=normalize(vec3(-.95,-.25,.43));
  float lit=max(0.,dot(sphere,lightDir));
  vec2 p=vec2(disk.x-.075*z,disk.y+.012*disk.x+.008*z);
  vec2 n=texture2D(weather,p*vec2(.75,4.)).gb;
  float detail=n.x+.17*sin(p.y*299.+n.y*3.)+.27*sin(p.y*121.+n.x*2.);
  float edge=1.-z;
  float penumbra=1.-.29*(1.-smoothstep(.016,.023,abs(disk.y+.031*z-.015)));
  vec3 ice=mix(vec3(.022,.031,.084),vec3(.96,.586,.335),lit)*penumbra;
  ice*=.745+.33*detail;
  ice+=vec3(.39,.201,.13)*edge*edge*edge;
  float planet=1.-smoothstep(.1715,.1737,radius);
  float stria=.55+.18*sin(belt*532.)+.09*sin(78.*belt);
  stria*=1.-.62*(1.-smoothstep(.001,.004,abs(belt-.318)));
  float eclipsed=smoothstep(.08,.24,disk.x)*smoothstep(-.01,.029,disk.y);
  vec3 ring=mix(vec3(.84,.59,.47),vec3(1.,.83,.74),shade)*stria*(1.-.84*eclipsed);
  float mask=desert*(1.-.54*cover)*smoothstep(.015,.341,height);
  c=mix(c,ice,mask*planet);
  return mix(c,ring,mask*a*mix(1.-planet,1.,step(disk.y,0.))*.79);
}
void main(){
  vec3 d=normalize(direction);
  float v=clamp(d.y,0.,1.);
  float toward=clamp(dot(d,sun),0.,1.);
  float s=length(d-sun);
  vec2 az=normalize(sun.xz),ray=normalize(d.xz+vec2(.000001));
  float along=dot(az,ray),side=ray.x*az.y-ray.y*az.x;
  vec2 uv=weatherUV(side,along,v,wild,time);
  vec3 photo=readWeather(cirrus,uv,side,along);
  float l=skyLuma(photo);
  float warmth=photo.r-photo.b;
  float f=clamp(1.15*warmth+.75*l,0.,1.);
  float facing=smoothstep(-.77,.91,along);
  float rim=smoothstep(.107,.69,l)*(1.-smoothstep(.68,.96,l));
  float key=exp(-s*3.);
  float air=exp(-v*8.);
  float height=smoothstep(350.,5800.,elevation);
  float high=smoothstep(.46,.96,v);
  vec3 horizonLight=horizon;
  vec3 zen=zenith;
  vec3 beam=mix(vec3(1.,.66,.28),vec3(.57,.75,1.),night);
  vec3 col;
  if(wild>.5){
    vec3 valley=photo*vec3(.95,.733,.909);
    // The offshore deck is lit from below. The upper blue stays saturated
    // even where the underlying sunset plate contains a warm gradient.
    vec3 airBlue=vec3(.005,.203,.538)*(.99-.77*v)+vec3(.26,.104,.058)*air;
    vec3 marineSky=mix(airBlue,vec3(1.,.888,.849)*(.305+1.06*l),smoothstep(.126,.632,l));
    marineSky+=vec3(.29,.165,.11)*rim*facing;
    vec3 coast=mix(valley,marineSky,.86);
    vec3 ash=mix(vec3(.019,.024,.077),vec3(.297,.166,.139),l);
    ash+=vec3(.311,.199,.106)*l*l+vec3(.729,.238,.05)*f*key;
    col=mix(mix(valley,coast,marine),ash,desert);
    horizonLight=mix(horizon,vec3(.583,.279,.144),desert);
    zen=mix(vec3(.008,.043,.183),vec3(.004,.008,.043),desert);
  }else if(night>.5){
    vec3 abyss=vec3(.002,.005,.034);
    vec3 cloud=vec3(.018,.021,.084)+vec3(.084,.043,.187)*l;
    col=mix(abyss,cloud,smoothstep(.008,.373,l));
    col+=vec3(.06,.02,.088)*rim+vec3(.023,.063,.139)*key;
  }else if(morning>.5){
    vec3 blue=vec3(.007,.139,.433)*(.98-.64*v)+air*vec3(.201,.169,.132);
    vec3 pearl=vec3(.994,.979,1.)*(.319+.97*l)+vec3(.34,.113,.074)*rim;
    col=mix(blue,pearl,smoothstep(.104,.66,l));
    col+=vec3(.21,.157,.12)*l*key;
  }else{
    vec3 hue=mix(vec3(1.07,.589,.416),vec3(.236,.347,.759),smoothstep(.04,.49,v));
    col=photo*mix(vec3(.978,.881,1.12),hue,dusk);
    col+=vec3(.17,.063,.039)*f*rim;
    col+=vec3(.03,.044,.107)*(1.-f)*(.5+.5*dusk);
    zen=mix(zen,vec3(.028,.029,.126),dusk);
  }
  col=mix(col,zen*(1.18-.69*height),high);
  // Fade to a cooler far bank. Ground fog and sky agree below the horizon.
  col*=mix(vec3(.60,.67,.872),vec3(1.),facing);
  col*=1.-.32*height*smoothstep(.07,.69,v);
  col=mix(horizonLight,col,smoothstep(-.029,.123-.053*height,d.y));
  // A high observer sees the lower, sunlit strata below eye level too.
  // Between 4 and 6 km they separate the horizon from the opaque terrain.
  if(d.y<.098&&height>.001){
    float a=clamp(-d.y*.87,0.,.21);
    vec2 shelf=weatherUV(side,along,a+.084,wild,time);
    vec3 deck=readWeather(cirrus,shelf,side,along);
    vec2 vwp=d.xz/(.13+a);
    float split=texture2D(weather,vwp*vec2(.19,.363)+time*.001).g;
    vec3 pearl=mix(horizonLight,deck*vec3(1.08,.827,.76),.55);
    if(night>.5)pearl=vec3(.071,.042,.152)+.093*deck.bgr;
    float layer=(1.-smoothstep(-.04,.098,d.y))*smoothstep(-.28,-.177,d.y);
    col=mix(col,pearl,layer*height*(.375+.506*split));
  }
  float field=0.;
  if(v>.001){
    vec2 p=d.xz/(v+.064);
    vec2 uvw=p*vec2(.071,.094)+vec2(time*.0012,.03);
    vec2 n=texture2D(weather,uvw).gb;
    float w=texture2D(weather,uvw*2.4+vec2(n.y*.029,time*.00093)).g;
    field=.74*n.x+.26*w;
    float mask=smoothstep(.43,.68,field)*smoothstep(.014,.17,v);
    vec3 highVeil=mix(zen+.124*horizonLight,horizonLight*(1.+.35*toward),w);
    col=mix(col,highVeil,mask*(.123+.071*morning-.06*night-.06*desert));
    if(night>.5||desert>.01){
      // Two oblique planes avoid an angular seam in the star field.
      float star=texture2D(weather,d.xy*vec2(1.3,1.87)+d.z*.43).r;
      float ribbon=exp(-abs(v-.253-d.x*.34)*13.);
      col+=vec3(.153,.058,.255)*ribbon*night*smoothstep(.0,.32,v)*(n.x*.46+pow(star,12.)*2.3);
      col+=vec3(.82,.89,1.)*smoothstep(.923,1.,star)*smoothstep(.032,.37,v)*(night+desert*.26)*(1.-.9*l);
      if(desert>.01)col=satellite(col,d,v,mask);
    }
  }
  // Sample a radial cloud occlusion field in the tangent plane of the sun,
  // not in screen space. Shafts run through moving vapor during a bank.
  float solar=toward*toward;
  solar*=solar;
  solar*=solar;
  if(toward>.55){
    vec3 relative=d-sun;
    vec2 offset=vec2(dot(relative.xz,vec2(-az.y,az.x)),relative.y);
    vec2 dir=offset*inversesqrt(max(.00001,dot(offset,offset)));
    vec2 rays=texture2D(weather,dir*.362+time*.00049).gb;
    float cut=smoothstep(.016,.139,s)*smoothstep(.55,.879,toward)*smoothstep(-.092,.043,d.y);
    float shafts=(.28+.91*rays.x+.23*rays.y)*cut*(.38+.62*field);
    vec3 tint=mix(vec3(1.,.435,.205),vec3(.93,.832,.71),morning+.74*marine);
    float fade=1.-night*.835;
    col+=tint*fade*solar*(.094+.176*shafts+.107*desert+.051*dusk)*(.99-.45*morning-.27*marine)*(1.-.49*height);
    col+=beam*solar*solar*shafts*fade*(.141+.166*desert-.075*marine-.046*morning);
    col+=sunset*key*(.115+.126*wild-.054*morning)*(1.-night*.55);
  }
  float halo=exp(-s*6.4);
  col+=vec3(.035,.066,.128)*key*night;
  col+=vec3(1.,.453,.18)*halo*dusk*(.25+.41*l);
  float glow=(.011/(s+.008)+1.04*exp(-s*19.))*(1.-night*.83)*(1.-dusk*.46)*(1.-wild*.24);
  float size=mix(.0138,.019,night);
  float sunDisc=1.-smoothstep(size-.002,size+.002,s);
  col+=beam*(glow+6.4*sunDisc*(1.-night));
  // Blue-hour moon. A pale terminator stays readable over the cloud deck.
  if(night>.5&&s<.031){
    vec2 lunar=vec2(dot(d.xz,vec2(-az.y,az.x)),d.y-sun.y)/size;
    float edge=sqrt(max(0.,1.-dot(lunar,lunar)));
    float relief=texture2D(weather,lunar*.21).g;
    float lit=smoothstep(-.08,.48,.67*edge-lunar.x*.79+lunar.y*.27);
    vec3 cooled=beam*(.42+(1.58+2.13*relief)*lit);
    col=mix(col,cooled,sunDisc);
  }
  col+=beam*(.091+.11*dusk+.074*desert)*exp(-abs(d.y-sun.y)*142.)*halo;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
