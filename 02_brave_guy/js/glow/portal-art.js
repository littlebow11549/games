// 王之嘴炮的門：細絲光環與暗紫旋渦，取代實心圓環。貼圖只畫一次、全部的門共用。
import * as THREE from '../../vendor/three/three.module.min.js';
import { ADD, noise } from './glow-fx.js?v=20261226items';

const FRAG = /* glsl */`
  uniform sampler2D tex; uniform float clock; varying vec2 st;
  float hair(float d, float w) { float px = fwidth(d); w = max(w, px*.8); return 1. - smoothstep(w*.3, w, abs(d)); }
  void main() {
    vec2 q = st*2. - 1.; float r = length(q), a = atan(q.y, q.x)/6.2831853;
    float n = texture2D(tex, vec2(a*3. + clock*.12, r*.5)).r, m = texture2D(tex, vec2(a*2. - clock*.2 + r*1.2, r*1.4 - clock*.25)).g;
    float l = hair(r - .86 + (n-.5)*.05, .012) + hair(r - .80 - (n-.5)*.07, .007)*.8 + hair(r - .92 + (m-.5)*.05, .005)*.6 + hair(r - .66, .006)*step(.35, fract(a*12. + clock*.1));
    float swirl = smoothstep(.62, .9, m*.75 + n*.3)*(1. - smoothstep(.5, .82, r))*r*1.6;
    vec3 c = vec3(1., .78, .42)*l*(.45 + .7*n) + vec3(.62, .25, 1.)*(swirl*.8 + .30*exp(-abs(r-.84)*13.));
    gl_FragColor = vec4(c*(1. - smoothstep(.93, 1., r)), 0.);
  }`;
export function dressPortal(node) {
  for (const o of node.children.slice(0, 3)) o.visible = false;
  const mat = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, toneMapped: false, uniforms: { tex: { value: noise() }, clock: { value: node.position.x } }, vertexShader: 'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: FRAG });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), mat); m.name = 'Glow portal'; m.onBeforeRender = () => { mat.uniforms.clock.value = node.position.x + node.children[1].rotation.z; };
  node.add(m); return m;
}
