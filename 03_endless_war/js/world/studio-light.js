// Optional review lighting. Reuse the current district's resident noise and sky maps.
import * as THREE from 'three';
import { surface } from './terrain-art.js';
import { studioOn } from '../core/config.js';

export function stormHorizon(mat, keep) {
  if (!studioOn() || !surface('heavens')) return;
  const clouds = keep(new THREE.CanvasTexture(surface('heavens')));
  clouds.flipY = false;
  mat.uniforms.bank = {value:clouds};
  mat.fragmentShader = 'uniform sampler2D bank;\n' + mat.fragmentShader.replace('gl_FragColor=vec4(c,1.);', `
    // Plane much farther away than the real deck, with a small amount of parallax.
    vec2 direction = normalize(at-cameraPosition).xz;
    vec2 p = vec2(.54,.72) + direction*vec2(.49,.72)
           + .045*sin(cameraPosition.xz*.065+time*.014) + .021*vec2(a,b);
    vec3 bankColor = texture2D(bank,vec2(clamp(p.x,.01,.99),(1.+clamp(p.y,.07,.96))/3.)).rgb;
    vec3 storm = bankColor*bankColor*vec3(.82,.78,1.1);
    c = mix(c,storm,.63) + (.08+.22*flash)*bankColor;
    gl_FragColor=vec4(c,1.);`);
}

// Screen-space slopes of the albedo catch the raised rims of plates. Weathering
// follows world coordinates so the stone does not slide as the camera moves.
export function studioDeck() {
  if (!studioOn()) return '';
  const storm=surface('sky-steel'), tower=!storm && surface('thunder-jade');
  const mine=surface('mine-schist'), forge=!mine && surface('forge-plate');
  if (!storm && !tower && !mine && !forge) return '';
  const metal = storm || tower;
  return `
    vec4 grit=texture2D(noise,deck.xz*.64);
    float level=dot(diffuseColor.rgb,vec3(.26,.61,.13));
    float relief=clamp((dFdx(level)*.73+dFdy(level)) * 2.6,-.34,.52);
    float seam=abs(.52-broad.r+.18*(fine.g-.5)+.07*(grit.r-.5));
    float stipple=clamp((grit.g-.5)*1.85+(fine.g-.5)*.92+.45,.0,1.);
    outgoingLight*=.77+.31*stipple+relief;
    ${metal ? `
      // Split blue skylight and amber window reflections on damp, beaten metal.
      float poolMask=smoothstep(.40,.55,broad.g+.13*(fine.b-.5)+.055*grit.g);
      float lane=abs(ray.x+.22-.46*(ray.z-.64)+.054*(grit.r-.5));
      float wetLight=exp(-lane*9.)*.23+exp(-lane*82.)*.48;
      float strip=pow(max(0.,sin(${tower?'length((vMapUv-.5)*23.)*5.':'deck.x*3.1'}+fine.g*.84+ray.z*4.)),12.);
      outgoingLight+=poolMask*(vec3(${tower?'0.4,.95,.81':'.37,.64,1.'})*wetLight*(.17+.58*stipple)
        +vec3(.4,.21,.06)*strip*${tower?'.13':'.30'}*smoothstep(.28,.77,col));
      outgoingLight+=vec3(.31,.51,.71)*exp(-seam*155.)*stipple*.09;
    ` : `
      // Baked seams, small bright inclusions and reflected light near the rim.
      float edgeHeat=pow(max(abs(vMapUv.x-.5),abs(vMapUv.y-.5))*2.,4.);
      float crack=exp(-seam*148.)*smoothstep(.43,.69,fine.r);
      float footing=smoothstep(.04,.37,length(vMapUv-.5));
      float rivet=smoothstep(.033,.14,level);
      float pocket=footing*(1.-.82*rivet);
      float grate=pow(abs(sin(deck.x*4.2+.17*fine.g)),12.);
      vec3 hot=vec3(${mine?'1.,.55,.18':'1.,.25,.036'});
      outgoingLight+=hot*(edgeHeat*(.036+.12*stipple)+crack*pocket*${mine?'.24':'.41'}+stipple*stipple*.011+${mine?'0.':'grate*pocket*.034'});
      outgoingLight*=.84+.32*smoothstep(.27,.73,fine.r+stipple*.07);
    `}
  `;
}

export function mirrorGlaze(mat,abyss) {
  if (!studioOn()) return;
  mat.customProgramCacheKey=()=> 'studio-reflect';
  mat.onBeforeCompile=s=>{
    s.uniforms.mirrorSky={value:abyss};
    s.fragmentShader='uniform sampler2D mirrorSky;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 v=normalize(vViewPosition);
      vec3 r=reflect(-v,normal);
      vec3 lake=texture2D(mirrorSky,clamp(.5+r.xy*.49+diffuseColor.rb*.024,.02,.98)).rgb;
      float gleam=exp(-abs(r.x+.08-r.y*.24)*18.);
      float rim=pow(1.-abs(dot(v,normal)),2.);
      float clasp=smoothstep(.17,.7,diffuseColor.b);
      outgoingLight=outgoingLight*(.73+.31*clasp)+lake*(.31+rim*.46)
        +vec3(.29,.67,.94)*gleam*(.086+.32*clasp);
      #include <opaque_fragment>`);
  };
}
