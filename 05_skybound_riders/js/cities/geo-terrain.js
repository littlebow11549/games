import {horizonLight} from './horizon-light.js?v=r55-flight';
import * as T from '../../vendor/three/three.module.js';
import {globals,finish} from './materials.js?v=r54-world';
import {terrainSightlines} from './sightlines.js?v=r55-flight';
import {SKY} from '../config.js?v=r55-flight';
import {noise,hash,smooth} from './profiles.js?v=r54-world';

// A single moving mesh uses nested grids at 32 to 1,024 metre spacing. At
// transitions the odd edge samples are constrained to the coarser segment.
let terrainPixels;
function groundAtlas(){
  const n=512;
  if(!terrainPixels){
    terrainPixels=new Uint8Array(n*n*4);
    // Each channel is an independent noise field, band-limited to a
    // different world frequency. Share one filtered texture read per octave.
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(x+y*n);
      terrainPixels[i]=hash(x,y,11961)*255;
      terrainPixels[i+1]=hash(x*7>>3,y*7>>3,92002)*255;
      terrainPixels[i+2]=hash(x*3>>2,y*3>>2,53034)*255;
      terrainPixels[i+3]=hash(x,y,7653)*255;
    }
  }
  const texture=new T.DataTexture(terrainPixels,n,n,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=texture.needsUpdate=true;
  return texture;
}
const vertex=`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
uniform sampler2D relief;
uniform vec2 snapped;
uniform vec3 sun;
attribute vec2 joint;
varying vec3 vPos,grad;
varying vec4 veil;
uniform vec3 shoreline;
#ifdef SHANGHAI
uniform sampler2D cover;
#endif
${horizonLight}
float sampleH(vec2 p){
  return texture2D(relief,(p*(1./32.)+512.5)/1025.).r;
}
float outerH(vec2 p){
  float extent=max(abs(p.x),abs(p.y));
  return sampleH(p)*(1.-smoothstep(SURVEY_SPAN*.5,16384.,extent));
}
void main(){
  // Extra silhouettes represent ridges beyond the playable valley. A small
  // parallax keeps all three layers inside the far clip even at map edges.
  bool backdrop=joint.x<0.;
  if(backdrop){
    vPos=position+vec3(cameraPosition.x*.8,0.,cameraPosition.z*.8);
    grad=vec3(0.);
  }else{
    vec2 p=snapped+position.xz;
    // Only the odd vertices at LOD joins need a second sample.
    float h=outerH(p+joint);
    if(joint.x+joint.y>0.)h=.5*(h+outerH(p-joint));
    vPos=vec3(p.x,h,p.y);
    grad=normalize(vec3(sampleH(p-vec2(32,0))-sampleH(p+vec2(32,0)),64.,sampleH(p-vec2(0,32))-sampleH(p+vec2(0,32))));
  }
  // Colour the air column per vertex. Longer paths through the basin catch
  // amber backlight, while the opposite slopes stay in violet skylight.
  vec2 ray=vPos.xz-cameraPosition.xz;
  float range=length(ray);
  float takeOver=smoothstep(4100.,9300.,range);
  veil=vec4(0.);
  if(takeOver>0.){
    float az=dot(ray/range,sun.xz);
    float glow=smoothstep(.31,1.,az);
    float core=smoothstep(.89,1.,az);
    float depth=smoothstep(5400.,24700.,range);
    float basin=1.-smoothstep(90.,850.,vPos.y);
    float air=.36*depth+.147*basin+.13*smoothstep(4100.,16800.,range);
    vec3 cool=mix(vec3(.070,.071,.146),vec3(.39,.265,.40),air);
    vec3 rose=mix(vec3(.117,.070,.119),vec3(.93,.32,.217),air);
    vec3 gold=vec3(.79,.458,.134)*(.08+.92*air*air);
    veil.rgb=mix(cool,rose,glow)+gold*core;
    #ifdef TOKYO
      vec3 inlet=mix(vec3(.125,.211,.302),vec3(.659,.692,.815),air);
      veil.rgb=inlet+vec3(.19,.11,.065)*glow*air;
    #elif defined(SHANGHAI)
      veil.rgb=mix(vec3(.021,.024,.069),vec3(.059,.033,.136),air)
        +vec3(.055,.018,.048)*glow*(1.-air);
    #elif defined(HOLLYWOOD)
      veil.rgb=mix(vec3(.099,.063,.131),vec3(.71,.259,.105),air)
        +vec3(.41,.21,.082)*core*air;
    #endif
    float layer=-1.-joint.x;
    float upper=smoothstep(70.,860.,vPos.y);
    float remote=smoothstep(9740.,21300.,range);
    vec3 beyond=vec3(0.);
    if(remote>0.)beyond=cityHorizon(normalize(vPos-cameraPosition),sun,shoreline);
    vec3 bank=mix(vec3(.141,.106,.181),vec3(.391,.189,.182),glow);
    bank+=vec3(.271,.126,.057)*core;
    #ifdef SHANGHAI
      bank=mix(vec3(.041,.033,.104),vec3(.064,.054,.142),glow);
    #elif defined(TOKYO)
      bank=mix(vec3(.35,.441,.593),vec3(.617,.587,.545),glow);
    #elif defined(HOLLYWOOD)
      bank=mix(vec3(.393,.184,.158),vec3(.589,.234,.142),glow)
        +vec3(.179,.134,.047)*core;
    #endif
    vec3 basinAir=mix(bank,beyond,remote);
    if(backdrop){
      // Each range is a sloping apron. Low sections sink into local haze
      // and the intervening valleys pick up the colour of the far bank.
      vec3 crest=mix(vec3(.048,.045,.11),vec3(.16,.072,.105),glow);
      vec3 light=vec3(.101,.037,.01)*glow*joint.y;
      #ifdef TOKYO
        crest=vec3(.126,.219,.362);
        light=vec3(.067,.063,.056)*joint.y;
      #elif defined(HOLLYWOOD)
        crest=mix(vec3(.093,.054,.123),vec3(.195,.075,.088),glow);
        light=vec3(.168,.076,.026)*glow*joint.y;
      #elif defined(SHANGHAI)
        crest=vec3(.014,.018,.056);
        upper=smoothstep(0.,165.,vPos.y);
        light=vec3(.015,.017,.027)*joint.y;
      #endif
      float shade=(.87-.253*layer)*(.39+.61*upper);
      #ifdef SHANGHAI
        shade*=.116-.101*smoothstep(0.,1970.,abs(cameraPosition.y));
      #endif
      veil.rgb=mix(basinAir,crest+light,shade*step(.0,vPos.y));
      grad=basinAir;
      veil.a=2.;
    }else{
      float hill=smoothstep(90.,560.,vPos.y);
      veil.rgb=mix(veil.rgb,bank*(1.-.2*hill),smoothstep(6400.,13200.,range));
      #ifndef SHANGHAI
        // Unlike the far cloud bank, the measured foothills receive light
        // on the slope and fall back into the valley tone at their feet.
        float contour=smoothstep(60.,640.,vPos.y);
        vec3 spine=mix(vec3(.066,.053,.122),vec3(.192,.092,.124),glow);
        #ifdef TOKYO
          spine=vec3(.146,.237,.337);
        #elif defined(HOLLYWOOD)
          spine=mix(vec3(.101,.065,.114),vec3(.213,.101,.117),glow);
          contour=smoothstep(166.,540.,vPos.y);
        #endif
        spine*=.97+.43*dot(grad,sun);
        veil.rgb=mix(veil.rgb,spine,contour*smoothstep(4900.,11400.,range));
      #endif
      veil.rgb=mix(veil.rgb,beyond,remote);
      #ifdef SHANGHAI
        // Mip-filter the actual parcel mask at district scale, where
        // neighbouring streets contribute to a shared bank of night light.
        #ifdef LOW_DETAIL
          float footprint=textureLod(cover,vPos.xz/SURVEY_SPAN+.5,6.).g;
        #else
          float footprint=textureLod(cover,vPos.xz/SURVEY_SPAN+.5,7.).g;
        #endif
        float amber=smoothstep(.038,.293,footprint);
        float rim=max(abs(vPos.x),abs(vPos.z));
        amber*=1.-smoothstep(SURVEY_SPAN*.5-1780.,SURVEY_SPAN*.5,rim);
        veil.rgb+=vec3(.037,.010,.008)*amber*(1.-remote);
      #endif
      float bankDepth=takeOver*(.62+.35*depth+.12*basin);
      veil.a=mix(bankDepth,1.,smoothstep(8950.,16900.,range));
    }
  }
  vec4 mvPosition=viewMatrix*vec4(vPos,1.);
  gl_Position=projectionMatrix*mvPosition;
  // Keep the sea plane from winning equal depth at the far estuary.
  // At a 0.22 m near plane the last few metres of relief can round to
  // the same 24-bit value as water. River fragments still discard below.
  gl_Position.z-=gl_Position.w*3.58e-7*smoothstep(10500.,14500.,range);
  #include <clipping_planes_vertex>
  #include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth*=mix(1.13,.77,smoothstep(110.,830.,vPos.y))*(1.-takeOver);
  #endif
}`;
const fragment=`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
uniform sampler2D cover,skyline,streetDetail,groundNoise;
varying vec3 vPos,grad;
varying vec4 veil;
${globals}
float grain(vec2 v){return texture2D(panes,v).a;}
vec3 landColor(){
  vec2 p=vPos.xz;
  float dist=length(cameraPosition-vPos);
  vec2 map=texture2D(cover,p/SURVEY_SPAN+.5).rg;
  float span=max(abs(p.x),abs(p.y));
  float outside=span-SURVEY_SPAN*.5;
  if(outside>-2.){
    // The survey is square. Preserve its last wet pixels and curve into
    // the open South Bay or Pacific beyond the playable coastline.
    #if defined(TOKYO) || defined(HOLLYWOOD)
      float edge=texture2D(groundNoise,p*.0000027).r-.5;
      #ifdef TOKYO
        float offshore=min(p.x-2120.,p.y-5820.);
      #else
        float offshore=dot(p-vec2(-11888.,4466.),vec2(-.834,.552));
      #endif
      float bias=smoothstep(3.,1360.,outside);
      float sea=mix(.097-map.r,(offshore+edge*420.)*.00082,bias);
      if(sea>0.&&vPos.y<36.)discard;
    #endif
    map=vec2(.27,0.);
  }
  if(map.r<.097&&vPos.y<36.)discard;
  if(veil.a>=1.)return veil.rgb;
  vec3 normal=normalize(grad);
  vec4 hills=texture2D(groundNoise,p*.000082);
  vec4 canopy=texture2D(groundNoise,p*.000231);
  vec4 shrubs=texture2D(groundNoise,p*.00076);
  vec4 pebbles=texture2D(groundNoise,p*.002);
  float detail=canopy.b*.52+shrubs.g*.31+pebbles.g*.17;
  float forest=grain(p*.000034)*.57+hills.r*.43;
  float towards=dot(normal,sun);
  vec3 tree=mix(vec3(.024,.063,.06),vec3(.10,.171,.128),forest);
  float crown=hills.a*.31+canopy.r*.52+shrubs.r*.17;
  tree*=.26+.33*detail+.38*normal.y+.46*crown;
  tree=mix(tree,vec3(.127,.199,.151)*(.635+.69*crown),smoothstep(.31,.64,crown)*.72);
  vec3 green=tree*(vec3(.52,.61,.77)+keyLight*1.59*max(0.,towards));
  green+=vec3(.028,.04,.079)*smoothstep(0.,760.,vPos.y);
  green+=vec3(.057,.039,.018)*smoothstep(.3,.63,towards+detail*.13);
  green*=.65+.47*smoothstep(.18,.8,detail);
  green+=vec3(.014,.014,.027)*smoothstep(40.,390.,vPos.y);
  vec3 asphalt=mix(vec3(.086,.111,.16),vec3(.136,.134,.148),forest);
  // Concrete expansion joints and darker tarmac patching disappear at altitude.
  float groundScale=length(fwidth(p));
  vec2 paving=mat2(.998,-.065,.065,.998)*p;
  vec2 tile=paving/vec2(2.4,1.37);
  tile.x+=.5*mod(floor(tile.y+.5),2.);
  vec2 joint=abs(fract(tile)-.5)*vec2(2.4,1.37);
  float seam=1.-smoothstep(.025,.09+groundScale,min(joint.x,joint.y));
  asphalt*=(.56+.32*detail+.18*pebbles.r)*(1.-.25*seam*(1.-smoothstep(.06,.55,groundScale)));
  green*=.78+.42*pebbles.b;
  float road=smoothstep(.615,.788,map.r);
  // Large empty paved areas use the varied stone slabs and planting
  // strips typical of Xinyi's pedestrian forecourts, never over the roads.
  vec2 court=paving/vec2(43.,32.);
  vec4 bed=texture2D(groundNoise,(floor(court)+.5)/512.);
  vec2 shift=(bed.xy-.5)*vec2(.293,.379);
  vec2 slab=abs(fract(court)-.5+shift)*vec2(43.,32.);
  vec2 edge=slab-mix(vec2(9.38,1.56),vec2(1.71,6.64),step(.46,bed.z));
  float island=length(max(edge,0.))+min(0.,max(edge.x,edge.y));
  float bands=1.-smoothstep(.18,.29+groundScale*.48,abs(island-1.28));
  float planters=(1.-smoothstep(.62,1.53+groundScale*.29,island))*smoothstep(.18,.49,bed.w);
  float clear=(1.-road)*(1.-smoothstep(.0,.12,map.g))*(1.-smoothstep(2.,12.,groundScale));
  asphalt*=1.+clear*(.16*bands+.16*bed.x);
  asphalt=mix(asphalt,green*.84,planters*clear*smoothstep(.38,.7,forest)*.66);
  asphalt=mix(asphalt,vec3(.058,.065,.079),road*.79);
  // OSM land use and pedestrian ways are stored as categorical pixels.
  // Read nearest neighbours; linear filtering would invent new classes.
  vec2 st=p/12288.+.5;
  float code=max(abs(p.x),abs(p.y))<6144.?floor(texture2D(streetDetail,st).r*255.+.5):0.;
  float distant=smoothstep(600.,4400.,dist);
  float trace=1.-smoothstep(3300.,6100.,dist);
  #ifdef HOLLYWOOD
    // The basin is already 100 m above sea level. Keep city blocks paved,
    // but carry the same vegetation across the park/unclassified boundary
    // in the mountains. Those 7 m squares are land use, not a trail edge.
    float slope=length(normal.xz);
    float upland=smoothstep(142.,231.,vPos.y);
    float openHill=upland*(.96+.04*smoothstep(.026,.203,slope));
    vec3 c=mix(green,asphalt,smoothstep(.4,.57,map.r));
    if(upland>0.){
      // Northwest-facing gullies carry greyer sage. The warmer shoulders
      // expose tilted sandstone beds at intervals along the contour. Rotate
      // and warp the samples in metres to hide the survey grid in a dive.
      vec2 ridge=mat2(.817,.576,-.576,.817)*p;
      vec4 wash=texture2D(groundNoise,ridge*vec2(.000021,.000038));
      float strata=vPos.y+.074*p.x-.11*p.y+4.2*hills.g+1.65*canopy.r;
      vec4 ledge=texture2D(groundNoise,vec2(ridge.x*.00029,strata*.00117));
      vec4 grit=texture2D(groundNoise,ridge*.0085);
      float scarp=smoothstep(.17,.57,slope);
      float sunward=smoothstep(-.42,.49,towards);
      float band=abs(ledge.g-.49);
      float chips=smoothstep(.55,.83,shrubs.g*.51+pebbles.b*.32+grit.r*.17);
      float seamStone=1.-smoothstep(.01,.08+groundScale*.054,band);
      float quarry=.39*ledge.r+.23*wash.a+.18*canopy.g+.2*shrubs.a;
      float bare=smoothstep(.53,.8,quarry+.24*scarp-.05*wash.b);
      float colony=.32*wash.r+.26*hills.a+.21*canopy.b+.14*shrubs.r+.07*pebbles.r;
      float sage=smoothstep(.404,.58,colony+.035*normal.z-.054*bare);
      vec3 earth=mix(vec3(.246,.124,.05),vec3(.46,.293,.144),wash.g*.45+.55*detail);
      vec3 stoneBed=mix(vec3(.201,.136,.097),vec3(.517,.374,.233),ledge.b);
      stoneBed*=.66+.42*ledge.r+.32*pebbles.a-.33*seamStone;
      earth=mix(earth,stoneBed,bare);
      earth+=vec3(.121,.097,.064)*chips;
      vec3 sagebrush=mix(vec3(.031,.041,.023),vec3(.128,.15,.071),crown);
      sagebrush*=.23+.65*canopy.a+.53*shrubs.b+.48*pebbles.g;
      vec3 chaparral=mix(earth,sagebrush,sage);
      chaparral*=.56+.29*detail+.28*grit.a+.22*shrubs.a;
      chaparral*=mix(vec3(.56,.72,1.),vec3(1.21,1.08,.93),sunward);
      // Vector roads remain in place. Keep narrower raster trails legible
      // as dirt, without turning unclassified parcels into dark asphalt.
      float track=smoothstep(.592,.769,map.r);
      chaparral=mix(chaparral,mix(earth*.95,asphalt,road*.45),track*.48);
      c=mix(c,chaparral,openHill);
      green=mix(green,chaparral,openHill);
      map.r=mix(map.r,min(map.r,.62),upland);
    }
    // Use the actual coastline for contact and the existing surveyed grade
    // for the damp band. The long axis only steers wind ripples and drift.
    vec2 local=p-vec2(-11888.,4466.);
    float inland=dot(local,vec2(.76,-.65));
    float strand=dot(local,vec2(.65,.76));
    float coast=1.-smoothstep(167.,252.,inland+.000024*strand*strand-.056*min(0.,strand)+17.*hills.g);
    float beach=coast*(1.-smoothstep(6.4,13.5,vPos.y))*(1.-road);
    if(beach>0.){
      vec4 drift=texture2D(groundNoise,vec2(inland+7.*hills.g,strand)*vec2(.00081,.00013));
      float wrinkle=sin(inland*3.3-5.*canopy.r+strand*.74+2.1*shrubs.r);
      float ripple=wrinkle*.046*(1.-smoothstep(.15,1.5,groundScale));
      float tint=.41*hills.g+.31*drift.r+.15*canopy.a+.13*shrubs.a;
      vec3 dry=mix(vec3(.376,.226,.118),vec3(.672,.48,.29),tint);
      dry*=.78+.23*detail+.16*pebbles.r+.12*drift.b+ripple;
      float edge=vPos.y+.43*(canopy.r-.5)+.23*(shrubs.g-.5);
      float wet=1.-smoothstep(.48,2.34,edge);
      float tide=1.-smoothstep(.087,.68,edge);
      float skim=1.-smoothstep(.136,.407,map.r);
      vec3 sight=normalize(vPos-cameraPosition);
      float sheen=pow(max(0.,dot(sun,reflect(sight,normal))),14.);
      vec3 soaked=dry*vec3(.38,.46,.61)+vec3(.036,.049,.074);
      soaked=mix(soaked,vec3(.165,.144,.164)+.071*drift.a,tide*.75);
      soaked+=vec3(.41,.272,.136)*sheen*(.28+.64*tide+.32*drift.b);
      vec3 shore=mix(dry,soaked,wet);
      shore+=vec3(.106,.092,.072)*smoothstep(.34,.84,skim+.31*pebbles.g);
      c=mix(c,shore,beach);
      // Keep the damp lip continuous to the unchanged water discard line.
      map.r=max(map.r,.127*beach);
    }
  #else
    vec3 c=mix(green,asphalt,smoothstep(.4,.57,map.r)*(1.-smoothstep(54.,100.,vPos.y)));
  #endif
  vec3 stone=vec3(.176,.169,.154)*(.62+.53*detail);
  // The fine footprint atlas covers only the inner twelve kilometres.
  // Fade its edge into the continuous survey before the last row ends.
  float parcel=1.-smoothstep(6144.-mix(154.,1240.,distant),6144.,span);
  if(code==40.)c=mix(c,green,parcel);
  if(code==80.){
    // The data marks the complex, not individual courts. Paint regulation
    // sized inner lines, a centre stripe and clay runoffs inside the mask.
    vec2 court=abs(fract(paving/vec2(18.,34.))-.5)*vec2(18.,34.);
    float sideline=max(court.x-5.48,court.y-11.89);
    float mark=min(abs(sideline),min(court.y,abs(court.y-6.4)));
    float stripe=1.-smoothstep(.07,.13+groundScale,mark);
    vec3 rubber=mix(vec3(.152,.081,.059),vec3(.042,.125,.096),step(sideline,.0));
    c=mix(c,rubber*(.5+.66*detail)+.21*stripe*(1.-smoothstep(.0,.49,sideline)),trace);
  }
  if(code==100.){
    vec2 lot=fract(paving/vec2(2.65,13.));
    float stalls=step(.94,lot.x)*step(.28,abs(lot.y-.5));
    float parked=step(.20,lot.x)*step(lot.x,.84)*step(.30,abs(lot.y-.5));
    vec3 enamel=mix(vec3(.036,.055,.074),vec3(.28,.29,.31),grain(floor(paving/vec2(2.65,6.5))*.013));
    c=mix(c,mix(vec3(.052,.069,.083)+.32*stalls,enamel,parked),trace);
  }
  if(code==120.)c=mix(c,stone*(.59+.53*detail),(.31+.58*distant)*parcel);
  // Pedestrian plazas have planting beds inset into the stone, not an
  // unlit sheet of concrete. Keep these out of mapped lanes and parking.
  float plaza=(1.-road)*trace*step(.46,map.r)*step(code,20.)*(1.-smoothstep(2.,8.,groundScale));
  #ifdef HOLLYWOOD
    plaza*=(1.-beach)*(1.-upland);
  #endif
  float hedges=planters*smoothstep(.23,.51,forest)*plaza;
  float kerb=(1.-smoothstep(.16,.29+.58*groundScale,abs(island-.97)))*smoothstep(.18,.49,bed.w);
  c=mix(c,green*(.41+.93*detail),hedges);
  c+=plaza*stone*(.33*kerb+.24*bands*smoothstep(.35,.76,detail));
  if(code>=160.){
    float footway=1.;
    if(dist<2200.){
      // Blend the coverage of an existing path, never the categorical
      // values themselves. This avoids stair steps at a diagonal hedge
      // or footpath without promoting the adjacent texel to a new class.
      vec2 f=fract(st*4096.)-.5;
      vec2 adj=st+sign(f)/4096.;
      vec3 sampleCode=vec3(texture2D(streetDetail,vec2(adj.x,st.y)).r,
        texture2D(streetDetail,vec2(st.x,adj.y)).r,texture2D(streetDetail,adj).r);
      vec3 mask=code==160.?step(abs(sampleCode-160./255.),vec3(.004)):step(vec3(.697),sampleCode);
      vec2 w=abs(f);
      float area=mix(mix(1.,mask.x,w.x),mix(mask.y,mask.z,w.x),w.y);
      float coverage=smoothstep(.42,.936,area);
      footway*=mix(coverage,1.,smoothstep(1200.,2200.,dist));
    }
    if(code==160.)c=mix(c,stone*(1.-.24*seam),trace*footway*.84);
    if(code>=180.)c=mix(c,vec3(.048,.054,.064)*(.65+.4*detail),trace*footway);
    if(code==200.)c+=vec3(.22,.092,.037)*(.28+.56*detail)*smoothstep(.51,.705,crown)*footway;
  }
  // Soft atmospheric perspective for outlying neighbourhoods and hills.
  float network=smoothstep(.597,.802,map.r);
  c+=vec3(.19,.081,.026)*network*distant*(.79+.53*canopy.g);
  c*=1.-.53*map.g;
  float shadow=smoothstep(vPos.y+1.,vPos.y+18.,texture2D(skyline,p/SURVEY_SPAN+.5).r*510.);
  // Outside the pack, a clamped texel from the last occupied street
  // would otherwise cast a thin shadow several kilometres out to sea.
  shadow*=1.-smoothstep(0.,112.,outside);
  #ifdef HOLLYWOOD
    // The horizon texture represents structures alone. A downslope facing
    // away from the sun already receives skylight in the terrain pass.
    // Only dim its remaining direct light, otherwise a 14 m shadow texel
    // on the Observatory roof paints a staircase kilometres down the hill.
    shadow*=mix(1.,.018+.18*smoothstep(.015,.39,towards),smoothstep(110.,188.,vPos.y));
  #endif
  // Sky fill in shadow, amber grazing light on exposed ground. Soften the
  // coarse horizon height transition with the original survey shadow mask.
  #ifdef TOKYO
    c*=mix(vec3(1.39,1.64,1.83),vec3(.7,.91,1.23),shadow);
    c+=vec3(.045,.059,.075)*(1.-shadow);
  #elif defined(SHANGHAI)
    c*=mix(vec3(.29,.35,.66),vec3(.116,.185,.416),shadow);
    c+=vec3(.018,.009,.056)*smoothstep(.635,.87,map.r);
  #else
    c*=mix(vec3(1.57,1.11,.74),vec3(.48,.60,.86),shadow);
  #endif
  c+=vec3(.027,.013,.006)*smoothstep(.3,.68,crown)*(1.-shadow);
  c+=vec3(.81,.324,.099)*smoothstep(.659,.816,map.r)*(.02+.04*detail);
  // The footprint shadow stored by the map packer is swept towards
  // (+.66,+1). Its overlap with a shorter displaced copy distinguishes
  // roof-lit streets from open land beyond the detailed building tiers.
  if(dist>990.&&map.g>.028){
    float front=texture2D(cover,(p+vec2(8.58,13.))/SURVEY_SPAN+.5).g;
    float roof=smoothstep(.064,.332,min(map.g,front));
    float low=smoothstep(990.,2690.,dist)*(1.-smoothstep(6780.,10360.,dist));
    float warm=bed.g*.67+canopy.a*.33;
    vec3 tone=mix(vec3(.036,.047,.067),vec3(.173,.132,.088),warm);
    #ifdef SHANGHAI
      tone*=vec3(.16,.26,.71);
      tone+=vec3(.054,.041,.062)*smoothstep(.52,.66,warm);
    #elif defined(TOKYO)
      tone=mix(vec3(.142,.16,.204),vec3(.379,.364,.337),warm);
    #endif
    float mass=low*(1.-road)*smoothstep(.18,.46,map.r);
    c*=1.-.32*mass*max(0.,map.g-front);
    c=mix(c,tone,roof*mass*.82);
  }
  #if defined(TAIPEI) || defined(SHANGHAI)
    // At an oblique angle a main road becomes a fraction of a cover texel.
    // Use its mip-filtered coverage, plus the local density of real parcels,
    // for whole blocks of street light without new road meshes or pin-pricks.
    float uplight=smoothstep(1260.,3360.,dist)*(1.-smoothstep(9100.,14300.,dist));
    uplight*=1.-smoothstep(SURVEY_SPAN*.5-2400.,SURVEY_SPAN*.5,span);
    float centre=mix(.766,.652,smoothstep(5.,30.,groundScale));
    float arteries=.51*smoothstep(centre-.047,centre+.047,map.r)+.49*smoothstep(.593,.794,map.r);
    float lit=arteries*(.46+.39*hills.b+.32*canopy.g);
    float windows=smoothstep(.071,.24,map.g)*smoothstep(.475,.755,canopy.r*.33+hills.b*.67);
    #ifdef SHANGHAI
      vec3 district=mix(vec3(.304,.121,.047),vec3(.046,.126,.258),smoothstep(.41,.74,hills.a));
      c+=uplight*(district*(lit+.31*windows)+vec3(.119,.047,.013)*lit*lit);
    #else
      c+=uplight*vec3(.12,.055,.027)*(lit+.29*windows);
    #endif
  #endif
  float mist=smoothstep(790.,9300.,dist)*.22*(1.-smoothstep(400.,990.,vPos.y));
  #ifdef SHANGHAI
    c=mix(c,vec3(.045,.044,.117),mist);
  #elif defined(TOKYO)
    c=mix(c,vec3(.36,.473,.63),mist);
  #else
    c=mix(c,vec3(.221,.203,.239),mist);
  #endif
  if(map.r<.126)c=vec3(.068,.131,.169);
  return mix(c,veil.rgb,min(1.,veil.a));
}
void main(){
  #include <clipping_planes_fragment>
  if(veil.a>1.5&&vPos.y<=0.)discard;
  vec3 terrain=veil.rgb;
  if(veil.a<1.5)terrain=landColor();
  #ifndef SHANGHAI
    else{
      // The low end of each ridge dissolves into the same mist as the DEM.
      // At this distance a depth bin can cover several metres of hillside.
      // Blending by actual height hides the edge even between samples.
      float elevation=smoothstep(35.,490.,vPos.y);
      vec2 high=vPos.xz-.8*cameraPosition.xz;
      vec4 gullies=texture2D(groundNoise,high*.0000021);
      vec4 veins=texture2D(groundNoise,high*.0000071+gullies.gb*.0039);
      float rock=smoothstep(.23,.68,.53*gullies.r+.29*veins.g+.18*veins.a);
      terrain*=mix(vec3(1.),mix(vec3(.84,.81,.90),vec3(1.081,1.054,1.036),rock),elevation);
      terrain=mix(grad,terrain,elevation);
    }
  #endif
  gl_FragColor=vec4(terrain,1.);
  ${finish}
}`;

// Outside the survey, each ridge rises out of the preceding valley over
// several kilometres. Its crest and foot follow separate broad contours.
// Re-use the two vertices per bearing and bake the crest light into joint.y.
function distantRanges(positions,joints,indices,id){
  const sides=768;
  const sun=SKY[id]?.sun||SKY.taipei.sun;
  for(let layer=0;layer<3;layer++){
    const start=positions.length/3;
    const radius=16700+layer*(id==='hollywood'?3010:3210);
    for(let i=0;i<sides;i++){
      const angle=i*2*Math.PI/sides,x=Math.sin(angle),z=-Math.cos(angle);
      const ripple=(f,k)=>noise(x*f,z*f,73*layer+k)-.5;
      const inlet=Math.max(0,-x*.65-z*.76);
      const hills=.81*ripple(6,1)+.34*ripple(14,2)+.17*ripple(38,3)+.095*ripple(93,4)+.047*ripple(231,5);
      // Shanghai occupies an alluvial plain. Leave the Pacific horizon open
      // in LA and keep distant mountains west of Tokyo Bay.
      let h=(900+layer*372)*(1-.47*inlet**6+hills);
      if(id==='shanghai'){
        const skyline=hash(i>>1,layer,1384);
        h=(42+layer*38)*(1+hills)+skyline**3*(59+21*layer);
      }
      // A zero-height crest along the open sea can still light a row
      // of subpixel MSAA samples. Sink both edges below the discard plane.
      if(id==='hollywood')h=(1.32*h+96)*smooth(-.32,.35,x*.62-z*.79)-96;
      if(id==='tokyo')h=(.82*h+96)*smooth(-.38,.5,-x*.88-z*.47)-96;
      const crest=radius+1170*ripple(5,8)+510*ripple(17,11)+130*ripple(55,9);
      const foot=radius-3470+1630*ripple(6,12)+620*ripple(16,13);
      positions.push(x*foot,-148,z*foot,x*crest,id==='taipei'?Math.max(105,h):h,z*crest);
      joints.push(-1-layer,0,-1-layer,0);
      const a=start+2*i,b=start+2*((i+1)%sides);
      indices.push(a,b,a+1,a+1,b,b+1);
    }
    // The sun sees mostly the crest. Compute its smooth outward slopes
    // once, using the same neighbouring samples on each side of north.
    for(let i=0;i<sides;i++){
      const foot=(start+2*i)*3;
      const a=(start+2*((i+sides-1)%sides)+1)*3;
      const b=(start+2*((i+1)%sides)+1)*3;
      const x=positions[b]-positions[a],y=positions[b+1]-positions[a+1],z=positions[b+2]-positions[a+2];
      const u=positions[foot+3]-positions[foot],v=positions[foot+4]-positions[foot+1],w=positions[foot+5]-positions[foot+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      const cosine=(nx*sun[0]+ny*sun[1]+nz*sun[2])/Math.sqrt(nx*nx+ny*ny+nz*nz);
      joints[(start+2*i)*2+3]=smooth(-.27,.7,cosine);
    }
  }
}

export function mappedTerrain(ctx){
  const {root,field,mat,quality}=ctx;
  const low=quality==='low';
  const positions=[],indices=[],joints=[];
  let inner=0;
  for(let level=0;level<(low?6:5);level++){
    // Keep the basin rim on the finer grid instead of interpolating across
    // kilometre-wide triangles. Match the previous ring at the inner seam.
    const n=low?(level===4?64:48):(level===4?80:64),offset=n/2;
    const base=positions.length/3;
    const step=field.pitch<<level;
    for(let z=-offset;z<=offset;z++)for(let x=-offset;x<=offset;x++){
      positions.push(x*step,0,z*step);
      joints.push(Math.abs(z)===offset&&x%2?step:0,Math.abs(x)===offset&&z%2?step:0);
      if(z===offset||x===offset)continue;
      if(Math.abs(x+.5)<inner&&Math.abs(z+.5)<inner)continue;
      const a=base+(z+offset)*(n+1)+x+offset;
      indices.push(a,a+n+1,a+n+2,a,a+n+2,a+1);
    }
    inner=offset/2;
  }
  const firstRange=indices.length;
  distantRanges(positions,joints,indices,ctx.id);
  const relief=new T.DataTexture(field.heights,field.side,field.side,T.RedFormat,T.FloatType);
  relief.needsUpdate=true;
  ctx.groundTexture=relief;
  const streetDetail=new T.DataTexture(field.walks,4096,4096,T.RedFormat);
  streetDetail.needsUpdate=true;
  const cover=field.atlas(quality),groundNoise=groundAtlas(),snapped=new T.Vector2();
  const material=mat.shader('Survey · land classes',vertex,fragment,{
    uniforms:{shoreline:{value:new T.Color(SKY[ctx.id]?.fog??SKY.taipei.fog)},
      groundNoise:{value:groundNoise},streetDetail:{value:streetDetail},relief:{value:relief},cover:{value:cover},snapped:{value:snapped}}});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('joint',new T.Float32BufferAttribute(joints,2));
  g.setIndex(indices);
  const clip=terrainSightlines(g,field,firstRange,!low);
  const mesh=new T.Mesh(g,material);
  // Shade terrain only after foreground structures have populated depth.
  mesh.renderOrder=40;mesh.name=ctx.id==='taipei'?'Taipei basin · continuous terrain':'Survey · continuous terrain';mesh.frustumCulled=false;
  root.add(mesh);
  return {
    update(x,z,camera){
      snapped.set(Math.round(x/128)*128,Math.round(z/128)*128);
      clip(camera,snapped.x,snapped.y);
    },
    dispose(){groundNoise.dispose();streetDetail.dispose();relief.dispose();cover.dispose();}
  };
}
