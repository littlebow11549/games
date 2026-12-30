import * as T from '../../vendor/three/three.module.js';
import {hash} from './profiles.js';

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
  vec4 t = texture2D(panes, uv*(1./32.));
  float sheen = max(0.,1.-abs(dot(viewDir,n)));
  float cloud = texture2D(panes,r.xz*.019+r.y*.005).a;
  vec3 sky = mix(horizon,zenith,smoothstep(-.11,.43,r.y));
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
      body=glass*.29+vec3(.008,.026,.034)+(.037+.33*flood)*turquoise*t.b;
      body+=turquoise*(.031*reveal.y+.33*flood+.09*rib)*(.21+.79*t.b);
      body+=vec3(1.,.68,.19)*t.r*.91;
      if(kind>4.5){
        float mullion=smoothstep(.4-aa.x,.5+aa.x,cell.x);
        float shade=smoothstep(.23-aa.y,.35+aa.y,cell.y);
        vec3 jadeGlass=mix(vec3(.011,.058,.068),vec3(.028,.148,.153),t.b);
        jadeGlass+=glass*.51+sky*.06+turquoise*flood*.16;
        jadeGlass+=lights*.86*(1.-shade);
        body=mix(jadeGlass,vec3(.021,.056,.059),.54*shade+.34*mullion);
      }
    } else {
      body*=vec3(.78,.834,.92);
      body+=vec3(1.,.48,.085)*t.r*window*(.12+.69*phase);
    }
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
      body*=vec3(.76,.79,1.08);
      body+=vec3(.022,.038,.083)*t.b;
    }
  #endif
  vec3 haze = horizon*(.048+.16*max(n.y,0.)) + zenith*.157;
  vec3 distant = tint*incident(n)*.72 + haze + lights*night*.53;
  return mix(body,distant,farPlane*.70);
}
`;
