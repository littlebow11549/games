// View-dependent traffic in the existing road batch. Work in the local
// (across, forward) frame. Intersect the eye ray with a tapered cabin and
// a rounded hull only over the car footprint. No meshes or physics objects.
// At distance each pair resolves into a single filtered light and lane.
export const trafficFinish=/* glsl */`
      float period=25.+36.*phase;
      float drive=sign(v);
      #ifdef TOKYO
        drive=-drive;
      #endif
      float travel=(u*drive-clock*(7.+type*2.1))/period;
      float x=(fract(travel)-.5)*period;
      float width=min(.94,h*.28),lane=v-sign(v)*center;
      float pixel=max(dx,dy);
      float fineCar=1.-smoothstep(1.1,5.3,pixel);
      float run=abs(x);
      vec3 rear=vec3(1.,.056,.009),front=vec3(.807,.917,1.);
      vec3 haze=mix(rear,front,smoothstep(-.92,1.66,x));
      if(fineCar>0.&&run<6.4+dx&&abs(lane)<2.4+dy){
        vec2 base=vec2(lane,x);
        vec3 eye=cameraPosition-world;
        vec2 shift=vec2(dot(eye.xz,vec2(-axisRoad.y,axisRoad.x)),drive*dot(eye.xz,axisRoad));
        shift=clamp(shift/max(3.,eye.y),vec2(-.81,-2.38),vec2(.81,2.38));
        vec2 body=base+shift*.819;
        float tint=fract(floor(travel)*.618+phase);
        float longBody=step(tint,.24);
        float extent=2.061+.339*longBody;
        // Broad ambient occlusion and a sharper patch under the chassis.
        float shade=ink(abs(lane),width+.176,dy+.38)*ink(run,extent+.12,dx+.492);
        float contact=ink(abs(lane),width-.037,dy+.076)*ink(run,extent-.025,dx+.118);
        col*=1.-(.48*shade+.466*contact)*fineCar;
        vec2 b=abs(body);
        vec2 mid=abs(base+shift*.41);
        float top=ink(b.y,extent,dx)*ink(b.x,width-.232*smoothstep(extent-.52,extent,b.y),dy);
        float flank=ink(mid.y,extent,dx)*ink(mid.x,width-.166*smoothstep(extent-.41,extent,mid.y),dy);
        vec3 paint=tint<.22?vec3(.11,.134,.175):tint<.41?vec3(.46,.065,.026):
          tint<.58?vec3(.038,.164,.32):tint<.89?vec3(.74,.728,.681):vec3(.942,.46,.055);
        vec3 shell=paint*(.136+.48*top+.15*smoothstep(.43,.91,b.x));
        float ridge=ink(abs(b.x-width*.81),.048,dy)*ink(b.y,extent-.16,dx);
        shell+=vec3(.251,.288,.312)*ridge;
        float hull=max(top,flank);
        if(pixel<.82){
          // Two axles, dark wheel wells, a narrow polished inner rim.
          vec2 w=abs(abs(base+shift*.286)-vec2(.91*width,extent*.654));
          float tyre=ink(w.x,.156,dy)*ink(w.y,.363,dx);
          float hub=ink(w.x,.081,dy)*ink(w.y,.15,dx);
          shell=mix(shell,vec3(.006,.009,.013)+.099*hub,tyre*(1.-.53*top));
          hull=max(hull,tyre);
          // The four glass faces converge towards a narrower metal roof.
          // Clip the ray against each sloping plane in normalised height.
          vec2 windowBase=body+vec2(0.,.147);
          vec2 delta=shift*(.514+.114*longBody);
          vec2 pane=vec2(.944*width,1.48+.23*longBody);
          vec2 slope=vec2(.172*width,.79-.21*longBody);
          vec4 denom=slope.xyxy+vec4(delta,-delta);
          vec4 side=step(vec4(0.),denom);
          vec4 t=(pane.xyxy-vec4(windowBase,-windowBase))/max(abs(denom),vec4(.0001));
          vec4 upper=mix(vec4(8.),t,side),lower=mix(-t,vec4(0.),side);
          float entry=max(max(lower.x,lower.y),max(lower.z,lower.w));
          float exitT=min(min(upper.x,upper.y),min(upper.z,upper.w));
          float glass=smoothstep(-pixel,pixel,min(exitT,1.)-entry);
          float heightCell=clamp(exitT,0.,1.);
          vec2 p=windowBase+heightCell*delta;
          vec2 sideDist=pane-heightCell*slope-abs(p);
          float windshield=step(sideDist.y,sideDist.x);
          float pillar=ink(abs(p.y+.089),.068,dx)*(1.-windshield);
          float frame=ink(max(sideDist.x,sideDist.y),.094,max(dx,dy));
          vec3 windowColor=mix(vec3(.006,.016,.033),vec3(.067,.148,.218),heightCell);
          windowColor+=vec3(.106,.132,.151)*windshield*smoothstep(-.31,.83,p.y);
          windowColor+=vec3(.119,.132,.152)*ink(abs(p.x+.496-p.y*.17),.079,dy);
          windowColor=mix(windowColor,paint*.399,max(pillar,frame));
          float lid=smoothstep(1.-pixel,1.+pixel,exitT);
          vec3 enamel=paint*(.937-.41*night)+vec3(.036,.046,.059);
          enamel+=vec3(.39,.41,.423)*ink(abs(abs(p.y)-pane.y+slope.y),.047,dx);
          shell=mix(shell,mix(windowColor,enamel,lid),glass);
          hull=max(hull,glass);
        }else{
          float pane=ink(abs(body.y+.13),1.48,dx)*ink(b.x,width*.93,dy);
          shell=mix(shell,vec3(.018,.061,.106),pane);
          vec2 cover=abs(body+shift*.517+vec2(0.,.14));
          float lid=ink(cover.y,.731,dx)*ink(cover.x,width*.766,dy);
          hull=max(hull,lid);
          shell=mix(shell,paint*(.91-.37*night),lid);
        }
        vec2 lamps=abs(base+shift*.54);
        float bumper=ink(abs(lamps.y-extent+.087),.113,dx);
        shell*=1.-.63*bumper*ink(lamps.x,.47,dy);
        col=mix(col,shell,hull*fineCar);
        float lamp=ink(abs(lamps.x-width*.68),.183,dy)*ink(abs(lamps.y-extent+.14),.153,dx);
        // The far pair sits behind the cabin at shallow viewing angles.
        float exposed=.14+.86*smoothstep(-.93,-.17,shift.y*sign(x));
        col+=haze*lamp*(2.3+intensity)*fineCar*exposed;
      }
      float beam=exp(-.192*(run-2.34)*(run-2.34)-.71*lane*lane);
      float fade=1.-smoothstep(4.,13.,pixel);
      col+=haze*beam*(.13+.53*(1.-fineCar))*fade*(.38+intensity);
      col+=head*.043*intensity*(1.-fine);
`;
