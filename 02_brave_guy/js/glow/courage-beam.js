// 超勇氣波的立體光束：芯、流絲外鞘、螺旋細絲三層圓管加地面氣流，全部加色混合。
// 本地 +Z 為前方。front 為光束前端、tail 為離手後的尾端（0–1，沿長度）。
import * as THREE from '../../vendor/three/three.module.min.js';
import { ADD, noise } from './glow-fx.js?v=20261227rush1';

// The rig exposes wrists. Place the light just beyond the gloves, between the
// palms. Read the current pose after movement and turning, never the hit volume.
const rightHand = new THREE.Vector3();
export function placeCourageBeam(beam, hero, length) {
  const {pos, yaw, visual} = hero, at = beam.position;
  const x = Math.sin(yaw), z = Math.cos(yaw);
  const hands = visual.fists;
  if (hands?.[0] && hands[1]) {
    hands[0].getWorldPosition(at);
    hands[1].getWorldPosition(rightHand);
    at.lerp(rightHand, .5);
    at.x += x * .1;
    at.z += z * .1;
  } else {
    at.set(pos.x + x * .7, pos.y + 1.3, pos.z + z * .7);
  }
  beam.rotation.y = yaw;
  // Keep the original far plane and ground wash as the arms move up and out.
  beam.scale.z = 1 - ((at.x - pos.x) * x + (at.z - pos.z) * z) / length;
  if (beam.floor) beam.floor.position.y = pos.y + .18 - at.y;
}

const VERT = /* glsl */`
  uniform float radius, len, clock, swell;
  varying vec2 st; varying vec3 nrm, eye;
  void main() {
    st = vec2(uv.x, uv.y);
    float z = uv.y, mouth = mix(.42, 1., smoothstep(0., .07, z));
    float r = radius * mouth * swell * (1. + .03*sin(z*70. - clock*40.) + .55*z);
    vec3 at = vec3(position.x*r, position.y*r, z*len);
    vec4 v = modelViewMatrix * vec4(at, 1.);
    nrm = normalize(normalMatrix * vec3(position.xy, 0.)); eye = normalize(-v.xyz);
    gl_Position = projectionMatrix * v;
  }`;
const HEAD = /* glsl */`
  uniform sampler2D tex; uniform float len, clock, front, tail;
  varying vec2 st; varying vec3 nrm, eye;
  // 前端是尖的、尾端與遠端漸淡，沒有平切面。
  // 貼近鏡頭的部分淡掉：光束朝鏡頭射時才不會把畫面蓋成一片白。
  float near(){ return .12 + .88*smoothstep(4., 13., 1./gl_FragCoord.w); }
  float span(float z) { return smoothstep(front, front - .07, z) * smoothstep(tail - .001, tail + .10, z) * (1. - smoothstep(.55, .98, z)); }
  float line(float d, float w, float p) { return (1. - smoothstep(w, w + p*1.6, abs(d))); }`;
const LAYERS = {
  core: /* glsl */`
    float f = abs(dot(normalize(nrm), normalize(eye)));
    float n = texture2D(tex, vec2(st.y*1.1 - clock*2.2, st.x*3.)).r;
    vec3 c = mix(vec3(.75, .95, .16), vec3(1., 1., .9), smoothstep(.12, .5, f + n*.2)) * smoothstep(.0, .4, f);
    gl_FragColor = vec4(c * span(st.y) * near() * .95, 0.);`,
  sheath: /* glsl */`
    float f = abs(dot(normalize(nrm), normalize(eye)));
    float u = st.x*2. + st.y*.5, a = texture2D(tex, vec2(st.y*.45 - clock*1.5, u*2.)).g, b = texture2D(tex, vec2(st.y*.8 - clock*2.3, u*4. + .4)).g;
    float s = smoothstep(.70, .93, a*.6 + b*.45);
    vec3 c = vec3(.46, .95, .16)*s*.8 + vec3(1., .95, .55)*smoothstep(.88, 1.02, a*.6 + b*.45) + vec3(.10, .46, .09)*(.18 + .5*f);
    gl_FragColor = vec4(c * span(st.y) * near() * smoothstep(0., .3, f) * .62, 0.);`,
  helix: /* glsl */`
    float f = abs(dot(normalize(nrm), normalize(eye)));
    float wob = (texture2D(tex, vec2(st.y*1.3 - clock*.7, st.x)).r - .5)*.10;
    // 像素寬度要在取小數之前量，接縫處才不會變成色塊。
    float t = st.x*3. + st.y*4.2 - clock*2.4 + wob*3., t2 = st.x*2. - st.y*6.3 - clock*1.7 + .3 + wob*2.;
    float k = fract(t) - .5, k2 = fract(t2) - .5, p1 = min(.12, fwidth(t)), p2 = min(.12, fwidth(t2));
    float gap = smoothstep(.38, .62, texture2D(tex, vec2(st.y*2. - clock*1.5, floor(t)*.31)).r);
    vec3 c = vec3(1., .93, .5)*line(k, .012, p1)*gap + vec3(.3, .95, .25)*(line(k, .05, p1)*.28*gap + line(k2, .010, p2)*.7);
    gl_FragColor = vec4(c * span(st.y) * near() * smoothstep(.0, .3, f) * smoothstep(.03, .14, st.y), 0.);`,
};
const FLOOR_VERT = 'uniform float len, half_; varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4((uv.x*2.-1.)*half_, 0., uv.y*len, 1.); }';
const FLOOR = /* glsl */`
  float open_ = smoothstep(-.03, .26, st.y), w0 = st.x*2. - 1., x = w0/max(.02, open_), ax = abs(x), n = texture2D(tex, vec2(st.y*.6 - clock*1.5, w0*3.1)).g, m = texture2D(tex, vec2(st.y*.4 - clock*2.1, w0*7.3 + .2)).g;
  float s = smoothstep(.76, .95, n*.62 + m*.42), rim = line(ax - .8 + .012*sin(st.y*60. - clock*20.), .006, fwidth(ax));
  vec3 c = vec3(.35, .8, .18)*s*(1. - ax*.55) + vec3(.9, 1., .5)*rim*.4*smoothstep(.1, .3, st.y) + vec3(.30, .34, .06)*exp(-ax*ax*9.);
  gl_FragColor = vec4(c * span(st.y) * near() * smoothstep(1., .55, ax) * smoothstep(.02, .16, st.y) * .8, 0.);`;

export class CourageBeam extends THREE.Group {
  constructor(width, length) {
    super(); this.name = 'Attack | Courage beam';
    this.shared = { tex: { value: noise() }, len: { value: length }, clock: { value: 0 }, front: { value: 0 }, tail: { value: 0 }, swell: { value: .3 }, half_: { value: width / 2 } };
    const tube = new THREE.CylinderGeometry(1, 1, 1, 28, 40, true);
    // 圓管改成繞 Z 軸；沿長度的位置由 uv.y 決定。
    const p = tube.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getZ(i), 0);
    const mat = (vertexShader, body, extra) => new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, uniforms: { ...this.shared, ...extra }, vertexShader, fragmentShader: `${HEAD}\nvoid main() {${body}}` });
    for (const [k, r] of [['core', .8], ['sheath', 2], ['helix', 3]]) this.add(new THREE.Mesh(tube, mat(VERT, LAYERS[k], { radius: { value: r } })));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(FLOOR_VERT, FLOOR)); floor.position.y = -1.02; this.floor = floor; this.add(floor);
    for (const m of this.children) { m.frustumCulled = false; m.renderOrder = 7; }
  }
  /** t 為施放秒數，dur 為總長；calm 時不流動、不脈動。 */
  update(t, dur, calm = false) {
    const u = this.shared, out = Math.max(0, (t - dur * .88) / (dur * .12));
    u.clock.value = calm ? .4 : t; u.front.value = Math.min(1.1, t / .2 * 1.1); u.tail.value = out * out * 1.05 - (out ? 0 : .11);
    const grow = Math.min(1, t / .3), punch = 1 + .35 * Math.exp(-(((t - .3) / .09) ** 2));
    u.swell.value = (.22 + .78 * grow * grow) * (calm ? 1 : punch * (1 + .5 * (t / dur) ** 1.5) * (1 + .03 * Math.sin(t * 43)));
  }
}
