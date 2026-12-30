// All layers share one program. Positions of the shell are fully 3D, while
// the trailing plasma and glints are ribbons along the moving object's wake.
export const vertexShader=/* glsl */`
attribute vec4 layer;
attribute vec4 cut;
uniform float uTime,uTail,uImpact,uCalm;
varying vec4 paint;
varying vec3 local;
varying vec3 surface;
const float TAU=6.2831853;
mat2 turn(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  float mode=layer.x,a=layer.y,b=layer.z,c=layer.w;
  float t=position.x,y=position.y;
  vec2 uv=vec2(t*2.-1.,y);
  float r=length(modelViewMatrix[0].xyz);
  vec3 origin=modelViewMatrix[3].xyz;
  mat3 frame=mat3(modelViewMatrix)/r;
  vec3 rear=frame[0],eye=normalize(-origin);
  vec3 right=normalize(vec3(eye.z,0.,-eye.x)),up=cross(eye,right);
  vec3 pos=vec3(0.);
  paint=layer;
  local=vec3(uv,1.);
  surface=vec3(0.);
  if(mode==0.){
    pos=(right*uv.x+up*uv.y)*3.05;
  }else if(mode==4.){
    mat2 spin=turn(.44+uTime*1.78),wobble=turn(.20*sin(uTime*1.63));
    vec3 p=position,n=cut.xyz;
    p.yz=spin*p.yz;n.yz=spin*n.yz;
    p.xy=wobble*p.xy;n.xy=wobble*n.xy;
    pos=frame*p;
    surface=frame*n;
    local=vec3(dot(eye,surface),cut.w,dot(pos,eye));
  }else if(mode==5.){
    vec2 d=a==0.?vec2(-.10,.09):a==1.?vec2(-.58,.51):vec2(.68,-.36);
    float scale=a==0.?1.06:a==1.?.99:.73;
    if(uImpact>=0.){d=vec2(0.);scale*=1.55;}
    pos=right*d.x+up*d.y+(right*uv.x+up*uv.y)*scale+eye*.86;
  }else if(mode==3.&&uImpact>=0.){
    float angle=TAU*a+uImpact*.31;
    float k=uImpact*(2.-uImpact);
    float dist=.57+c*.46+k*(1.5+4.3*b)*(1.-.74*uCalm);
    vec3 radial=cos(angle)*right+sin(angle)*up;
    vec3 crossray=cross(eye,radial);
    float size=c>.81?.40:.072+.092*b;
    pos=radial*(dist+uv.x*(.22+.94*c)*(1.-k)*(1.-.66*uCalm))
       +crossray*uv.y*size+eye*(c-.5)*k*3.-up*k*k*.60;
    local.z=1.-smoothstep(.42+c*.28,1.,uImpact);
  }else{
    // Actual inverse world velocity. Compress the component pointing at the
    // pilot at very close range so the tapered tail stays in front of the lens.
    float depth=dot(rear,eye);
    vec3 trail=(rear-eye*depth)*9.46+eye*clamp(depth*9.46,-4.,-origin.z/r*.30);
    trail*=uTail;
    float width=1.49*(1.-t*.92),sway=0.;
    if(mode==2.){
      t*=.44+a*.62;
      float fade=1.-t*.84;
      sway=(.36+c*.61+.18*sin(t*8.-uTime*5.+a*TAU))*b*fade;
      width=(.032+.085*a)*fade;
    }else if(mode==3.){
      t=fract(a+uTime*(.47+.22*c));
      float pulse=sin(t*3.14159);
      sway=(b-.5)*(1.9+t*3.4)+.12*sin(t*9.+a*TAU);
      local.z=pulse*pulse*(1.-uCalm*.82);
      width=0.;
    }else{
      local=vec3(t,y,1.);
    }
    // Parallel to the local wake, even when looking straight down its
    // axis. A single cross product against velocity pinches on approach.
    vec3 side=cross(eye,trail+up*(1.24+6.16*t)*uTail);
    side=dot(side,side)<.0001?right:normalize(side);
    if(mode==3.){
      float size=.033+.093*c;
      if(c>.81)pos=(right*uv.x+up*uv.y)*(.24+c*.25);
      else pos=cross(side,eye)*uv.x*size*(1.14+4.5*b)+side*uv.y*size;
    }
    float curl=1.24*t+3.08*t*t+.16*t*sin(t*12.-uTime*6.);
    pos+=trail*t+side*(sway+y*width)+up*curl*uTail;
  }
  gl_Position=projectionMatrix*vec4(origin+pos*r,1.);
}
`;

export const fragmentShader=/* glsl */`
uniform float uTime,uTail,uOpacity,uImpact;
varying vec4 paint;
varying vec3 local;
varying vec3 surface;

float sq(float x){return x*x;}
float star(vec2 uv){
  vec2 d=abs(uv);
  vec2 beam=max(vec2(0.),1.-d*vec2(.99,1.32));
  return sq(max(0.,1.-length(d)*4.))+
    sq(beam.x)*max(0.,1.-d.y*19.)+sq(beam.y)*max(0.,1.-d.x*24.);
}
void main(){
  float mode=paint.x;
  vec2 uv=local.xy;
  vec3 white=vec3(1.,1.,.87),amber=vec3(1.,.63,.074),honey=vec3(1.,.846,.27);
  vec3 tint=white;
  float alpha=1.;
  if(mode<.5){
    float h=max(0.,1.-length(uv));
    tint=vec3(1.,.46,.02);
    alpha=1.42*h*h*h*(uImpact<0.?1.:.65);
  }else if(mode<1.5){
    float t=uv.x,y=uv.y;
    float tongue=y+.069*sin(21.*t-6.3*uTime+5.*y)+.04*sin(13.*y+12.*t-uTime*9.);
    float heat=(1.-smoothstep(.0,.99,abs(tongue)))*(1.-smoothstep(.09,1.,t));
    float ripple=.5+.5*sin(y*34.+9.*t+5.*tongue-4.*uTime);
    float flame=heat*(.89+.13*ripple+.06*sin(25.*t-11.*uTime+7.*y));
    tint=mix(vec3(.96,.19,.018),amber,smoothstep(.23,.59,flame));
    tint=mix(tint,white,smoothstep(.53,1.,flame));
    alpha=smoothstep(0.,.076,t)*clamp(flame*1.22,0.,1.)*(.56+.44*uTail);
  }else if(mode<2.5){
    float t=uv.x*.5+.5;
    float l=max(0.,1.-abs(uv.y));
    tint=mix(amber,white,.67+.33*sin(paint.y*12.+t*3.));
    alpha=smoothstep(0.,.085,t)*l*(1.-t*t)*(.76+.24*cos(21.*t-uTime*11.+paint.y*6.))*uTail;
  }else if(mode<3.5){
    float h=max(0.,1.-length(uv));
    if(paint.w>.81){
      // Broad, warm penumbra and a tiny white-hot diffraction cross.
      float glint=star(uv);
      tint=mix(vec3(1.,.49,.018),white,smoothstep(.008,.27,glint));
      alpha=local.z*min(1.,glint*1.91+h*h*.57);
    }else{
      // Two-tone tapered flakes, with a glancing reflection on one bevel.
      float tip=max(0.,1.-abs(uv.x)-abs(uv.y+uv.x*.19));
      float shine=smoothstep(-.30,.25,uv.y+uv.x*.28);
      tint=mix(vec3(.96,.34,.025),honey,shine);
      tint=mix(tint,white,smoothstep(.24,.78,tip+.16*shine));
      alpha=local.z*min(1.,tip*2.6+h*.29);
    }
  }else if(mode<4.5){
    if(!gl_FrontFacing)discard;
    // Dark copper rims, luminous internal reflections and polished ridges.
    float facing=clamp(local.x,0.,1.);
    float sparkle=dot(surface,vec3(-.44,.71,.54));
    float light=clamp(.24*facing+.57*paint.y+sparkle*.36,0.,1.);
    tint=mix(vec3(.32,.042,.028),vec3(.98,.30,.016),smoothstep(.06,.49,light));
    tint=mix(tint,honey,smoothstep(.45,.74,light));
    tint=mix(tint,white,smoothstep(.76,.98,light));
    tint=mix(tint,white,.90*smoothstep(.880,.99,sparkle));
    float caustic=1.-smoothstep(.05,.26,abs(sparkle+.23));
    tint=mix(tint,amber,.72*caustic);
    tint=mix(tint,mix(honey,white,paint.y),.93*local.y);
    tint+=vec3(.18,.11,.015)*smoothstep(.66,1.31,local.z);
  }else{
    float v=paint.y;
    if(v<.5){
      float hot=max(0.,1.-length(uv));
      tint=mix(honey,white,smoothstep(.39,.88,hot));
      alpha=clamp(hot*hot*1.24,0.,1.);
    }else{
      if(uImpact>0.&&v>1.5)discard;
      uv=mat2(.98,-.199,.199,.98)*uv;
      alpha=min(1.,star(uv)*1.65)*(.84+.16*cos(uTime*7.+v*3.));
    }
  }
  gl_FragColor=vec4(tint,alpha*uOpacity);
}
`;
