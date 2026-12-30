import * as T from '../../vendor/three/three.module.js';
import {hash} from './profiles.js?v=r54-world';

// A deterministic data atlas, measured in facade panels rather than screen pixels.
// R and G are lit offices of different temperatures, B is the reflected sky,
// A breaks up the land and foliage. Sampling mip levels stabilizes supersonic passes.
let paneData;
async function populateAtlas(yieldIfBusy) {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  for (let y=0;y<size;y++) {
    if (!(y%32)) await yieldIfBusy();
    const floor = y >> 4, b = y & 15;
    const lobby = hash(floor, 2, 19);
    for (let x=0;x<size;x++) {
      const i = (y*size+x) * 4, col = x >> 4, a = x & 15;
      const office = hash(col >> 2, floor, 37);
      const room = hash(col, floor, 829);
      const active = office*.35 + lobby*.45 + room*.20 > .575;
      const warm = hash(col>>1,floor, 994) > .3;
      const frame = !a || b<2 || b===15;
      const blind = b>=9+room*6 && room<.65;
      const desk = b<5 && (a>6 || room<.3);
      const strip = b>11 && b<14 && a>2 && a<14;
      const l = frame ? 0 : desk ? .07 : blind ? .13 : .18 + .27*room + .44*strip + .06*(a===7);
      data[i] = warm && active ? l*255 : 0;
      data[i+1] = !warm && active ? l*255 : 0;
      data[i+2] = (frame ? .19 : blind ? .42 : desk ? .62 : .74 + room*.22)*255;
      data[i+3] = hash(x, y, 11961)*255;
    }
  }
  return data;
}
async function windows(yieldIfBusy) {
  paneData ??= await populateAtlas(yieldIfBusy);
  const t = new T.DataTexture(paneData,512,512,T.RGBAFormat);
  t.name = 'City · fenestration and grain';
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export async function cityMaterials(id, profile, quality, yieldIfBusy) {
  const sceneData = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    sun: {value: new T.Vector3(...profile.sun).normalize()},
    keyLight: {value: new T.Color(profile.key)},
    fill: {value: new T.Color(profile.fill)},
    zenith: {value: new T.Color(profile.zenith)},
    horizon: {value: new T.Color(profile.horizon)},
    night: {value: profile.night},
    panes: {value: await windows(yieldIfBusy)},
    clock: {value: 0}
  };
  function shader(name, vertexShader, fragmentShader, options={}) {
    const {uniforms, defines, ...extra} = options;
    return new T.ShaderMaterial({
      name: 'SR · '+name,
      uniforms: {...sceneData,...uniforms},
      defines: { [id.toUpperCase()]: 1, [quality.toUpperCase()+'_DETAIL']: 1, ...defines},
      fog: true,
      vertexShader, fragmentShader, ...extra
    });
  }
  return {shader, clock:sceneData.clock, atlas:sceneData.panes.value};
}

export const globals = /* glsl */`
uniform sampler2D panes;
uniform vec3 sun, keyLight, fill, zenith, horizon;
uniform float night, clock;

vec3 incident(vec3 n) {
  float warmth = max(0., dot(n,sun));
  vec3 ambient = (vec3(0.145)+fill*0.52)*(0.8+0.22*n.y);
  return (ambient + keyLight*warmth*1.05) * (1.-0.63*night);
}
`;

export const finish = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
`;

// Used for both the authored landmark cladding and the procedural residential fabric.
export const glazing = /* glsl */`
vec3 facade(vec3 p, vec3 n, vec2 panel, vec3 tint, float kind, float phase) {
  vec3 viewDir = normalize(cameraPosition-p);
  float farPlane = smoothstep(780.,2540.,length(cameraPosition-p));
  vec3 r = reflect(-viewDir,n);
  vec2 uv = panel + floor(phase * vec2(39.,61.));
  #ifdef TAIPEI
    // Stagger office tenants between the eight bamboo modules.
    if(kind>4.5)uv+=floor((p.y-105.)/40.1)*vec2(11.,7.);
  #endif
  vec4 t = texture2D(panes, uv*(1./32.));
  float sheen = max(0.,1.-abs(dot(viewDir,n)));
  float cloud = texture2D(panes,r.xz*.019+r.y*.005).a;
  vec3 sky = mix(horizon,zenith,smoothstep(-.11,.43,r.y));
  // Folded window bays catch stripes of skylight on alternate panels.
  // Perspective narrows the variation to the horizon at grazing angles.
  float bay=fract(floor(panel.x*.5)*.618+phase);
  float exposure=smoothstep(.0,.39,abs(dot(n,viewDir)));
  sky*=.75+.26*exposure+.18*bay;
  sky *= .86+cloud*.24;
  float hot = max(0.,dot(r,sun));
  float soft = hot*hot; soft *= soft; soft *= soft; soft *= soft;
  sky += keyLight * (.84*soft + 3.8*pow(soft,5.0));
  float ambient = smoothstep(-28.,141.,p.y);
  vec3 ground = mix(fill*.084,zenith*.27,ambient);
  float slice = floor((r.x*.94-r.z*.77)*15.)+.5;
  float skyline = .14*texture2D(panes,vec2(slice,phase*64.)/512.).a;
  sky = mix(ground, sky, smoothstep(-.02,.045,r.y + p.y*.00125-skyline));
  vec3 diffuse = tint*incident(n);
  float skyTint = .21+.72*t.b;
  vec3 glass = sky * (.54+sheen*sheen*.61) * skyTint * (.15+1.38*tint);
  vec3 pane = mix(glass,diffuse*.48, (1.-t.b)*.53);
  // Different spans, spandrels, louvres, and stone surrounds for each district.
  vec2 cell = abs(fract(panel)-.5);
  vec2 aa = min(vec2(.45),max(vec2(.01),fwidth(panel)*.5));
  vec2 reveal = 1.-smoothstep(vec2(.37,.27)-aa,vec2(.41,.31)+aa,cell);
  float recess = .86 + .14*reveal.y;
  float strip = smoothstep(.16-aa.y,.21+aa.y,cell.y);
  float divider = 1.-smoothstep(.026,.055+aa.x*.14,abs(fract(panel.x*.3333)-.5));
  float window = 1.;
  vec3 body = pane;
  if (kind>2.5) {
    window = mix(1.-strip,reveal.x*reveal.y,step(.53,phase));
    body = mix(diffuse*.88,pane*.58,window);
    body *= 1.-divider*.36;
  } else if (kind>1.5) {
    window = max(.13, reveal.x*reveal.y);
    body = mix(diffuse,pane*.62,window);
    body *= .76+.24*recess;
  } else {
    float spandrel = (1.-reveal.y)*(.32+.44*step(.63,phase));
    if(phase<.28) spandrel = max(spandrel,divider*.93);
    body = mix(pane,diffuse*.67,spandrel);
    window = 1.-spandrel;
  }
  body *= (.56+.48*ambient);
  vec3 lights = vec3(1.,.54+.16*phase,.16+.11*phase)*t.r + vec3(.39,.72,1.)*t.g;
  float strength = night*night*(.55+2.34*night);
  body += lights * strength * (.29+.98*phase) * window;
  #ifdef TAIPEI
    if(kind>3.5) {
      float rise=fract((p.y-105.)/40.1);
      float flood=exp(-rise*4.6);
      float rib=1.-smoothstep(.035,.094,abs(fract(panel.x*.25)-.5));
      vec3 turquoise=vec3(.025,.71,.63);
      body=glass*.43+vec3(.014,.029,.04)+(.018+.108*flood)*turquoise*t.b;
      body+=turquoise*(.036*reveal.y+.103*flood+.067*rib)*(.21+.79*t.b);
      body+=vec3(1.,.68,.19)*t.r*.66;
      if(kind>4.5){
        float mullion=smoothstep(.4-aa.x,.5+aa.x,cell.x);
        float shade=smoothstep(.23-aa.y,.35+aa.y,cell.y);
        // The sloping curtain wall reflects the city below a moving skyline
        // and pale blue sky above it. Both track the actual eye and tower
        // normal, so the wraparound glazing changes as the rider banks.
        float cap=smoothstep(.63,.87,rise);
        float crest=texture2D(panes,vec2(floor((r.x-r.z)*36.)+.5,86.5)/512.).a;
        float opening=smoothstep(-.12,.105,r.y+p.y*.00191-.25*crest);
        float facet=.5+.5*dot(n,vec3(-.92,0.,.39));
        vec3 tintSky=mix(vec3(.058,.211,.269),vec3(.28,.382,.418),facet);
        vec3 reflected=mix(vec3(.008,.028,.046)+vec3(.039,.064,.062)*crest,tintSky,opening);
        float skyBand=1.-smoothstep(.016,.119,abs(r.y+.00158*p.y-.22*crest));
        reflected+=vec3(.38,.191,.051)*skyBand*(.19+.76*facet);
        vec3 jadeGlass=reflected*(.35+.59*t.b+.13*bay)+min(glass,vec3(.67,.79,.83))*.34;
        jadeGlass+=vec3(.012,.115,.099)*(.12+.42*flood+.53*facet);
        jadeGlass*=1.-.59*cap;
        jadeGlass+=lights*(.57+.41*facet)*(1.-shade);
        vec3 steel=mix(vec3(.012,.03,.043),vec3(.17,.22,.199),.47*facet+.17*opening);
        body=mix(jadeGlass,steel,.61*shade+.31*mullion);
        body+=vec3(.11,.078,.031)*flood*(.4+facet);
      }
    } else {
      body*=vec3(.78,.834,.92);
      body+=vec3(1.,.48,.085)*t.r*window*(.12+.69*phase);
    }
  #endif
  #ifdef TOKYO
    // Light from the bay reflects across the upper storeys, leaving the
    // street in cooler shade. Occasional ceramic piers break up the glass.
    float blueTop=smoothstep(16.,162.,p.y);
    vec3 ceramic=mix(vec3(.213,.19,.17),vec3(.26,.34,.43),phase);
    float pier=(1.-smoothstep(.028,.063+.09*aa.x,abs(fract(panel.x*.2)-.5)))*step(.46,phase);
    body=mix(body,ceramic*(.34+.53*blueTop),pier*.82);
    body+=vec3(.035,.079,.119)*blueTop*t.b+vec3(.069,.038,.026)*ambient;
  #endif
  #ifdef HOLLYWOOD
    body+=vec3(.094,.065,.069)*ambient*t.b;
    body+=vec3(.13,.066,.028)*max(0.,dot(sun,n))*reveal.y;
  #endif
  #ifdef SHANGHAI
    if(kind>4.5) {
      float h=(p.y-5.)/632.;
      vec2 radial=normalize(p.xz-vec2(596.,46.));
      float phase=atan(radial.x,radial.y)-h*2.094;
      float seam=pow(abs(cos(phase*1.5)),37.);
      float band=1.-smoothstep(.016,.089,abs(fract(h*9.)-.5));
      vec3 skyLED=mix(vec3(.016,.18,.87),vec3(.43,.033,.74),smoothstep(.79,.94,h));
      body=pane*.77+vec3(.007,.013,.045)+lights*.87;
      body+=vec3(.07,.54,1.2)*seam*.93;
      body+=skyLED*(.12+.14*t.b+.63*smoothstep(.90,.95,h))*reveal.y;
      body+=vec3(1.,.42,.07)*band*.34;
    } else {
      // Patchy occupancy, unlit mechanical belts and cool skylight make
      // individual office towers read as different depths along the Bund.
      float floorBand=abs(fract((panel.y+phase*15.)/10.)-.5);
      float tenancy=.18+.52*fract(phase*13.77)+.2*smoothstep(.04,.21,floorBand);
      vec3 wash=mix(vec3(.069,.017,.126),vec3(.005,.067,.144),phase);
      body*=vec3(.69,.75,.98)*tenancy;
      body+=wash*t.b*(.22+.64*ambient);
      body*=.53+.47*smoothstep(.024,.085,floorBand);
    }
  #endif
  vec3 haze = horizon*(.048+.16*max(n.y,0.)) + zenith*.157;
  vec3 distant = tint*incident(n)*.72 + haze + lights*night*.53;
  return mix(body,distant,farPlane*.70);
}
`;
