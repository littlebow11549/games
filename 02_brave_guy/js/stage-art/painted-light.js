import * as T from '../../vendor/three/three.module.min.js';

// Multipliers are linear RGB. The painting already contains the fixtures and their shadows.
const looks = {
  '1-3': { ambient:[.97,.82,.71], key:0xffdfb8 }, // late sun at the parade ground
  '1-4': { ambient:[.65,.52,.73], key:0xffc69f, emitter:'amber' },
  '2-1': { ambient:[.23,.40,.48], key:0xc0e5dc, emitter:'cyan' },
  '2-2': { ambient:[.13,.20,.43], key:0xffd6a7, emitter:'amber' },
  '3-0': { ambient:[.72,.76,.88], key:0xffdaaa, emitter:'amber' }, // already painted at night
  '3-1': { ambient:[.59,.66,.79], key:0xffe3bb, emitter:'amber' },
  '3-3': { ambient:[.57,.66,.90], key:0xdce8ff, emitter:'amber' },
  '3-4': { ambient:[.77,.87,.98], key:0xd8f1ff },
  '3-5': { ambient:[.84,.64,.75], key:0xffc7a6, emitter:'amber' },
  '3-6': { ambient:[.80,.70,.57], key:0xffe2ac, emitter:'amber' },
  '3-7': { ambient:[.69,.65,.84], key:0xf3ddfc, emitter:'amber' },
  '4-1': { ambient:[.54,.41,.70], key:0xe8b7ff, emitter:'violet' },
};

const emission = {
  amber:'smoothstep(.56,.82,1.-c.b/max(c.g,.001)) * smoothstep(.22,.50,c.g) * smoothstep(.54,.88,c.r)',
  cyan:'smoothstep(.06,.30,c.b-c.r) * smoothstep(.06,.24,c.g-c.r) * smoothstep(.22,.75,c.b)',
  violet:'smoothstep(.04,.24,min(c.r,c.b)-c.g) * smoothstep(.27,.74,max(c.r,c.b))',
};

// Lamp and crystal positions in the final stitched painting, measured from the top left.
const fixtures = {
  '2-1': { radius:.053, tint:[.10,.34,.58], points:[[.54,.10],[.77,.12],[.29,.32],[.68,.36],[.85,.31],[.28,.49],[.92,.50],[.36,.61],[.30,.85]] },
  '2-2': { radius:.066, tint:[.78,.42,.16], points:[[.06,.16],[.43,.075],[.53,.10],[.70,.10],[.83,.15],[.335,.23],[.51,.25],[.66,.23],[.805,.20],[.305,.375],[.145,.46],[.55,.54],[.78,.46],[.835,.57],[.135,.62],[.215,.685],[.328,.74],[.435,.775],[.59,.775],[.48,.895],[.645,.895]] },
  '3-0': { radius:.125, tint:[.32,.18,.06], points:[[.45,.17],[.48,.875],[.052,.16],[.948,.16]] },
};

// A single bilinear lookup per fragment, shared by all tiles. No lights are attached to the camera.
export function paintedLightMap(m) {
  const f=fixtures[m.id];
  if(!f)return null;
  const width=128,height=Math.max(32,Math.round(width*m.depth/m.width));
  const pixels=new Uint8Array(width*height),radius=f.radius*width;
  for(const [u,v] of f.points){
    const cx=u*width-.5,cy=v*height-.5;
    for(let y=Math.max(0,Math.floor(cy-radius));y<=Math.min(height-1,Math.ceil(cy+radius));y++){
      for(let x=Math.max(0,Math.floor(cx-radius));x<=Math.min(width-1,Math.ceil(cx+radius));x++){
        const fade=Math.max(0,1-((x-cx)**2+(y-cy)**2)/radius**2);
        const i=y*width+x;
        pixels[i]=Math.max(pixels[i],Math.round(255*fade*fade));
      }
    }
  }
  const tex=new T.DataTexture(pixels,width,height,T.RedFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// Tint the painted floor in linear light after both still and moving tile lookups.
// Keep the baked light from lanterns, office lamps and forest crystals at its source colour.
export function lightPaintedTile(material,m,lightMap) {
  const id=m.id;
  const look=looks[id];
  if(!look)return;
  const previous=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-painted-light-'+id;
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    if(lightMap){
      shader.uniforms.paintedPool={value:lightMap};
      shader.vertexShader='varying vec2 poolUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        poolUv=(modelMatrix*vec4(transformed,1.)).xz/vec2(${m.width.toFixed(5)},${m.depth.toFixed(5)})+.5;
      `);
      shader.fragmentShader='uniform sampler2D paintedPool; varying vec2 poolUv;\n'+shader.fragmentShader;
    }
    const pool=lightMap?` + texture2D(paintedPool,poolUv).r * vec3(${fixtures[id].tint.join(',')})`:'';
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 c=diffuseColor.rgb;
      float practical=${emission[look.emitter] || '0.0'};
      diffuseColor.rgb=c*mix(vec3(${look.ambient.join(',')})${pool},vec3(1.),practical);
    `);
  };
}

export function lightPaintedActors(sun,id) {
  const look=looks[id];
  if(!look)return;
  sun.color.setHex(look.key);
  const fill=sun.parent.children.find(o=>o.isHemisphereLight);
  if(fill)fill.groundColor.multiplyScalar(.80);
}
