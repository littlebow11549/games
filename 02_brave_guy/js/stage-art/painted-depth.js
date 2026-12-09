import * as T from '../../vendor/three/three.module.min.js';

export async function loadPaintedDepth(id){
  const file=new URL('../../assets/runtime/stage-art/routes/'+id+'/foreground.png?v=20261208terrain',import.meta.url);
  const texture=await new T.TextureLoader().loadAsync(file.href);
  // Interpolating across a hole would invent an intermediate occluder. Keep cutouts sharp.
  texture.minFilter=texture.magFilter=T.NearestFilter;
  texture.generateMipmaps=false;
  return texture;
}

export function applyPaintedDepth(material,texture,width,depth,originY=.5){
  const original=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-painted-depth-v1';
  material.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    shader.uniforms.foregroundDepth={value:texture};
    shader.uniforms.foregroundMap={value:new T.Vector3(width,depth,originY)};
    shader.vertexShader='varying vec3 foregroundPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      foregroundPoint=vec3((modelMatrix*vec4(position,1.)).xz,projectionMatrix[3][2]);`);
    shader.fragmentShader=`varying vec3 foregroundPoint;
      uniform sampler2D foregroundDepth;
      uniform vec3 foregroundMap;
      `+shader.fragmentShader.replace('#include <dithering_fragment>',`
      #include <dithering_fragment>
      vec2 mapUV=vec2(.5+foregroundPoint.x/foregroundMap.x,1.-foregroundMap.z-foregroundPoint.y/foregroundMap.y);
      float offset=texture2D(foregroundDepth,mapUV).r*.20*foregroundMap.y;
      // Move this painted pixel's depth along its own view ray to the object's footprint.
      // Its screen position and animated tile colour stay exactly as originally rendered.
      float t=clamp(offset/max(.001,cameraPosition.z-foregroundPoint.y),0.,.85);
      gl_FragDepth=gl_FragCoord.z+.5*foregroundPoint.z*gl_FragCoord.w*t/(1.-t);`);
  };
}
