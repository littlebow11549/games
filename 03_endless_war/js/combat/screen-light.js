import * as THREE from 'three';

// Screen = dst + (1 - dst) * src * opacity. Built-in materials premultiply
// the fragment automatically. Our ShaderMaterials do it explicitly once.
export const SCREEN = Object.freeze({
  transparent: true, depthWrite: false, premultipliedAlpha: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
  blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
});
