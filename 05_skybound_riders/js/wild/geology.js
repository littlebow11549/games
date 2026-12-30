// Local lithology fed by the existing packed relief and wind maps. All
// projections use world-space lengths, never terrain-ring UVs.
export const snowfield=/* glsl */`
  if(alpine>.001&&littoral<.999){
    // Dark, inclined rock faces shed snow, leaving bright cornices and
    // channels. Keep the snowline consistent over the terrain LOD rings.
    vec2 ridge=vec2(.8*tc.x+.6*tc.y,.6*tc.x-.8*tc.y);
    vec4 ribs=texture2D(rockRelief,tc*.000574+vec2(vLand.y*.00014,-vLand.y*.000072)+weather.gb*.017);
    vec4 vein=texture2D(rockRelief,ridge*vec2(.00231,.00118)+vLand.y*.000185);
    vec2 fallLine=vec2(ridge.x-.19*vLand.y,vLand.y+.45*ridge.y);
    vec4 fissure=texture2D(rockRelief,fallLine*vec2(.00181,.00053)+ribs.gb*.026);
    float flake=ribs.b*.66+vein.b*.49+fissure.b*.35-.23+(.12*detail.r-.06);
    vec3 reliefAxis=vec3(ribs.r+vein.r-1.,.0,ribs.g+vein.g-1.);
    stoneNormal+=reliefAxis*.74;
    float line=vLand.y+(upness-.64)*890.+(weather.g-.5)*590.+(flake-.52)*670.;
    float cling=smoothstep(.23,.56,flake+.27*upness-.09-.62*(1.-upness));
    snow=alpine*smoothstep(1110.,1370.,line)*cling;
    float glint=smoothstep(-.19,.3,lit+.18*(flake-.52));
    vec3 ice=mix(vec3(.522,.672,.98),vec3(1.14,1.05,1.05),glint);
    float powder=.73+.19*detail.g+.37*flake+.17*(ground.g-.5);
    if(eyeDistance<300.){
      // Close, wind-carved sastrugi. The same anisotropic projection
      // drives both colour and the normal perturbation.
      vec2 drift=ridge*vec2(.011,.082)+.053*ground.gb;
      vec3 snowDust=texture2D(windMap,drift).rgb;
      float gust=(snowDust.g-.51+.56*(grain.r-.5))*(1.-smoothstep(52.,300.,eyeDistance));
      powder+=.46*gust;
      stoneNormal+=vec3(.6,.0,-.8)*gust*.92*snow;
    }
    stone*=vec3(.8,.88,1.04)*(.18+.72*flake+.26*fissure.a);
    stone=mix(stone,ice*powder,snow);
  }
`;

export const seaCliff=/* glsl */`
  if(littoral>.001){
    // Columnar, salt-bleached volcanic rock. Run-off stains and growth
    // extend down the narrow gullies instead of crossing the whole face.
    vec2 q=vec2(.81*tc.x-.58*tc.y-.08*vLand.y,vLand.y+.32*tc.y);
    vec4 joints=texture2D(rockRelief,q*vec2(.0044,.000817)+weather.bg*.047);
    vec4 cliff=texture2D(rockRelief,vec2(.6*tc.y+.49*tc.x,.4*tc.x+.81*vLand.y)*vec2(.0011,.00069)+joints.bg*.018);
    float vein=.58*joints.b+.54*cliff.b+.47*detail.r-.276;
    float cut=smoothstep(.27,.854,vein);
    vec3 basalt=mix(vec3(.019,.025,.041),vec3(.492,.39,.29),cut);
    float moss=smoothstep(.529,.797,upness*.57+cliff.b*.34+weather.g*.47+.16*joints.b-.289);
    float ledge=smoothstep(6.,49.,vLand.y+11.*(ground.g-.5));
    vec3 lichen=mix(vec3(.014,.039,.021),vec3(.116,.199,.041),smoothstep(.28,.81,cut*.47+.69*ground.g));
    vec3 lava=mix(basalt,lichen,moss*ledge);
    if(eyeDistance<340.){
      // Thin bands left by receding waves, and old tide-pool ledges.
      vec4 shell=texture2D(rockRelief,(tc+vLand.y*vec2(.17,.37))*.041+ground.gb*.082);
      float wetShelf=(1.-smoothstep(1.84,6.,vLand.y+.73*(ground.b-.59)));
      float rail=sin(vLand.y*1.94+1.68*ground.g+2.23*shell.b);
      float crust=smoothstep(.19,.77,shell.b*.62+detail.r*.58+rail*.16-.11);
      vec3 shale=mix(vec3(.044,.039,.033),vec3(.623,.49,.31),crust);
      shale*=.51+.69*shell.a-.31*wetShelf;
      float tide=(1.-smoothstep(3.,38.,vLand.y))*(1.-smoothstep(120.,340.,eyeDistance));
      lava=mix(lava,shale,.81*tide);
      stoneNormal+=tide*vec3(shell.r-.5,.0,shell.g-.5)*.71;
      wet=max(wet,littoral*tide*wetShelf);
    }
    float reliefAO=(.31+.82*joints.a)*(.57+.55*cliff.a);
    stone=mix(stone,lava*detail.g*reliefAO,littoral);
    stoneNormal+=vec3(joints.r-.5,joints.g-.5,.5-joints.r)*littoral;
  }
`;

export const bankMaterial=/* glsl */`
  vec2 bank=tc-plunge;
  float nearFalls=(1.-smoothstep(180.,455.,abs(bank.x)))*(1.-smoothstep(367.,640.,abs(bank.y)));
  float channel=vLand.y-115.6*smoothstep(-7.,15.,bank.y);
  float highWater=channel+.96*(ground.g-.5)+.31*(grain.b-.5);
  float bankWall=nearFalls*(1.-smoothstep(11.,43.,highWater))*
    smoothstep(.02,.118,1.-upness+.066*(weather.g-.48)+.075);
  shelf=max(shelf,bankWall);
  float bare=littoral*smoothstep(.024,.181,1.-upness+.095*(weather.g-.55));
  shelf=max(shelf,bare);
  float wet=0.;
`;

export const strand=/* glsl */`
  if(littoral>.01&&beach>.001){
    // Tide marks depend on both elevation and the slope of the strand.
    float h=vLand.y+(ground.b-.5)*.54+(weather.g-.5)*1.08;
    float drift=sin(9.82*h+2.1*grain.g);
    float rows=drift*(1.-smoothstep(.39,2.5,fwidth(h)*10.));
    float seaweed=smoothstep(.53,.88,.55*ground.g+.45*grain.b)*smoothstep(.9,1.44,h)*(1.-smoothstep(1.94,2.53,h));
    float dark=1.-smoothstep(.31,2.33,h);
    vec3 sandTint=mix(vec3(1.063,.727,.366),vec3(.291,.162,.081),dark);
    sandTint*=.53+.82*ground.g+.42*(grain.r-.5)+.164*rows;
    sandTint=mix(sandTint,vec3(.082,.11,.065),seaweed);
    diffuseColor.rgb=mix(diffuseColor.rgb,sandTint,beach*littoral);
    relief+=vec3(grain.g-.5,.0,grain.b-.5)*beach*littoral*.28;
    wet=dark*littoral*beach;
  }
`;

export const cascadeRock=/* glsl */`
  if(nearFalls>.001){
    // Fractured basalt with a slick waterline, moss on shelves and dark
    // vertical seep lines. Hide gaps around the top of the plunge ledge.
    vec2 q=vec2(.73*bank.x+.68*bank.y,vLand.y-.36*bank.x+.17*bank.y);
    vec4 cut=texture2D(rockRelief,q*vec2(.041,.083)+ground.gb*.038);
    vec4 block=texture2D(rockRelief,q*vec2(.013,.034)+weather.gb*.031);
    float ledges=smoothstep(.26,.84,cut.b*.41+block.b*.54+detail.r*.31-.107);
    float seam=.087+.54*cut.a+.47*block.a;
    float glaze=1.-smoothstep(1.2,9.+12.*ground.g,highWater);
    float moss=smoothstep(.46,.84,.57*block.b+.46*ground.g+.38*upness-.147)*(1.-glaze*.9);
    vec3 wall=mix(vec3(.031,.039,.054),vec3(.437,.351,.286),ledges);
    vec3 green=mix(vec3(.024,.067,.013),vec3(.211,.274,.057),grain.g);
    vec3 damp=mix(wall,green,moss)*mix(1.,.391,glaze);
    stone=mix(stone,damp*seam*(.43+.63*detail.g),nearFalls);
    stoneNormal+=vec3(cut.r+block.r-1.,cut.g-.5,block.g-.5)*nearFalls*.88;
    wet=nearFalls*glaze*exposure;
  }
`;

export const wetGlint=/* glsl */`
  if(wet>.001){
    vec3 n=normalize(face+relief*.47);
    vec3 bounce=reflect(direction,n);
    float high=pow(max(.0,dot(bounce,sunDir)),71.);
    float sky=pow(1.-clamp(dot(n,-direction),.0,1.),3.);
    vec3 sheen=vec3(.027,.049,.067)*(.17+sky)+vec3(.51,.312,.194)*high;
    outgoingLight+=sheen*wet*(1.-sheltered*.79);
    if(littoral>.01&&vLand.y<1.){
      // Remnants of the last wave cling to the bottom of the wet strand.
      // They affect only the sand's response; the water plane stays at 0 m.
      float surge=.5+.5*cos(2.48*windClock+ground.g*1.4+grain.b*.25-1.21);
      float tide=vLand.y+.12*(grain.g-.5)+.12*(ground.g-.5);
      float rim=1.-smoothstep(.0,.13+.27*surge,tide);
      float lace=smoothstep(.21,.75,grain.b*.59+grain.g*.47+grain.r*.13-.11);
      vec3 froth=vec3(.602,.82,.844)*(.67+.32*surge);
      float edge=1.-smoothstep(.0,.067,vLand.y);
      outgoingLight=mix(outgoingLight,froth,littoral*max(.91*edge,rim*(.29+.69*lace)));
    }
  }
`;

// Apply the same pitted rock relief to the small stones and the larger
// waterfall shingle. A single oblique projection is enough at their size.
export function wornRock(shader,stone,instanced){
  if(!stone)return;
  shader.uniforms.shale={value:stone};
  shader.vertexShader='varying vec3 chipSite;\n'+shader.vertexShader.replace('#include <project_vertex>',
    `#include <project_vertex>
      chipSite=(modelMatrix*${instanced?'instanceMatrix*':''}vec4(transformed,1.)).xyz;`);
  shader.fragmentShader='varying vec3 chipSite; uniform sampler2D shale;\n'+shader.fragmentShader.replace(
    '#include <color_fragment>',`
    #include <color_fragment>
    vec2 vein=vec2(.67*chipSite.x+.74*chipSite.z,.76*chipSite.y-.43*chipSite.x+.39*chipSite.z);
    vec4 layer=texture2D(shale,vein*vec2(.069,.122));
    vec3 tint=mix(vec3(.52,.57,.63),vec3(1.49,1.41,1.21),smoothstep(.18,.82,layer.b));
    diffuseColor.rgb*=tint*(.37+.77*layer.a);
    vec3 facet=vec3(.67*(layer.r-.5),layer.g-.5,.74*(layer.r-.5));
    `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*facet*.93);
    `);
}
