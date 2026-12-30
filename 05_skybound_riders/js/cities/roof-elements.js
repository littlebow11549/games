// Mechanical penthouses occupy measured rooftop volume. A louvred machine
// room, glazed sawtooth light or cooling bank all use the existing boxes.
// Only the upper edge of a shed is tilted, staying below the survey height.
export const pitchRoof=/* glsl */`
  if(style.x>4.5&&style.x<6.5){
    float roofStyle=fract(style.y*49.37);
    // Phase-stable offsets let the same building use both LOD materials.
    bool across=span.x>span.y;
    float rise=(style.x>5.5?.71:roofStyle>.81?.49:0.)*site.w;
    rise=min(rise,.81*min(span.x,span.y));
    vec2 localAxis=across?vec2(0.,1.):vec2(1.,0.);
    vec2 slope=localAxis*rise/max(span.xy,vec2(.01));
    world.y-=dot(position.xz*flip+.5,localAxis)*rise*(position.y+.5);
    if(normal.y>.5){
      vec2 tilt=rotation*slope;
      vNormal=normalize(vec3(tilt.x,1.,tilt.y));
    }
  }
`;
export const roofEquipment=/* glsl */`
  vec2 roofUv=panel/spanMetres;
  vec2 run=spanMetres.x>spanMetres.y?panel:panel.yx;
  vec2 size=spanMetres.x>spanMetres.y?spanMetres:spanMetres.yx;
  vec2 gap=min(run,size-run);
  float jamb=min(gap.x,gap.y);
  float handrail=1.-smoothstep(.17,.38+fwidth(jamb),jamb);
  float finish=fract(seed*49.37);
  float key=.31+.52*light+.33*blush;
  vec3 steel=mix(vec3(.075,.092,.139),vec3(.29,.316,.334),fract(seed*81.2));
  steel*=key;
  if(kind>5.5){
    // Stagger the reflected strip and lead joints along each northlight.
    float brace=max(seam(run.x,2.35,.069),seam(run.y,3.53,.121));
    float sky=.5+.46*seed+.21*roofUv.y+.36*light;
    vec3 pane=mix(vec3(.011,.044,.074),vec3(.087,.204,.274),sky);
    pane+=vec3(.39,.285,.166)*light*(glint+.16*roofUv.y);
    pane*=.51+.46*texture2D(panes,panel*.00079+seed).a;
    col=mix(pane,steel*.56,brace);
    col+=vec3(.21,.37,.44)*seam(run.x+.09,2.35,.042)*light;
  }else{
    // Frame the plant in service paths. At a shallow angle the slatted
    // faces resolve into a single muted strip before individual fins alias.
    float steps=max(1.,floor(size.x/5.9));
    vec2 box=vec2(size.x/steps,min(8.,size.y));
    vec2 local=vec2(fract(run.x/box.x)-.5,run.y/size.y-.5)*box;
    vec2 p=abs(local);
    float margin=max(p.x-box.x*.377,p.y-box.y*.309);
    float cover=1.-smoothstep(-.047,.119+fwidth(margin),margin);
    float vent=seam(run.x,finish>.52?.395:.666,.128);
    float brace=seam(run.x,box.x,.083);
    vec3 duct=mix(vec3(.015,.024,.042),steel*.91,vent);
    float plate=1.-smoothstep(.08,.17+fwidth(margin),abs(margin));
    if(finish<.35){
      vec2 q=local/box;
      float fan=length(q);
      float ring=1.-smoothstep(.021,.04+fwidth(fan),abs(fan-.22));
      duct=mix(steel*.39,duct,1.-smoothstep(.18,.225,fan));
      duct+=vec3(.153,.165,.176)*(ring+.47*(1.-smoothstep(.035,.086,fan)));
    }else if(finish>.81){
      duct=mix(steel*.18,steel*1.36,seam(run.y,.62,.097));
    }
    col=mix(steel*(.81-.36*brace),duct,cover);
    col+=vec3(.31,.248,.181)*plate*light;
  }
  col=mix(col,steel*(.41+.89*light)+vec3(.069,.063,.059),handrail);
`;
export const plantWall=/* glsl */`
  float up=spec.z;
  float slit=seam(side.x*side.y,3.82,.076);
  float band=1.-smoothstep(.32,.45,abs(up-.51));
  float louvre=seam(up*spec.w,.265,.081);
  float rail=1.-smoothstep(.055,.138,abs(up-.93));
  float steel=mix(.21,.49,fract(seed*81.2));
  col=vec3(.264,.284,.33)*incident(n)*(.43+.72*light);
  if(kind>5.5){
    col=mix(col,vec3(.013,.032,.057)+vec3(.314,.186,.076)*seed*seed,band);
    col*=1.-.69*slit;
  }else{
    col*=mix(1.,steel+.51*louvre,band*(1.-slit));
  }
  col+=vec3(.181,.137,.091)*rail*(.31+light);
`;

// Medium and small decks use shuttered sun rooms, strips of collectors,
// inset courtyards and rain gullies. These are projected details within
// the surveyed footprint. They neither extend a tower nor move a collider.
export const lowDeck=/* glsl */`
  float nearby=1.-smoothstep(180.,563.,d);
  if(nearby>0.){
    float arrangement=fract(seed*211.83);
    vec2 e=uv-.5;
    vec2 offset=vec2((arrangement-.5)*.42,seed>.39?.298:-.285);
    vec2 room=abs(e-offset)*spanMetres;
    vec2 size=vec2(min(7.4,.19*spanMetres.x),min(2.85,.104*spanMetres.y));
    float box=max(room.x-size.x,room.y-size.y);
    float cap=1.-smoothstep(-.04,.11+fwidth(margin),box);
    float border=1.-smoothstep(.09,.26+fwidth(margin),abs(box));
    float service=step(8.,min(spanMetres.x,spanMetres.y))*step(.18,arrangement);
    float wall=1.-smoothstep(.013,.073+fwidth(margin),box-1.);
    vec3 roof=col;
    roof*=1.-.57*wall*service;
    float hatch=seam(panel.x,1.79,.047);
    vec3 rooftop=mix(vec3(.222,.227,.221),vec3(.045,.094,.136),step(.52,arrangement));
    rooftop*=.27+sunlit*(.55+glint*1.14);
    rooftop+=vec3(.234,.207,.193)*(hatch*.39+border*.54)*(.38+sunlit);
    roof=mix(roof,rooftop,cap*service);
    float gutter=1.-smoothstep(.072,.172+fwidth(margin),abs(margin-.51));
    roof*=1.-.42*gutter;
    // Folded ridge caps on smaller painted-metal roofs.
    if(kind>1.5&&seed<.38){
      float peak=1.-smoothstep(.036,.13+fwidth(panel.y),abs(e.y)*spanMetres.y);
      roof*=.59+.53*smoothstep(-.022,.018,e.y);
      roof+=vec3(.069,.082,.098)*peak*(.34+sunlit);
    }
    col=mix(col,roof,nearby);
  }
`;
