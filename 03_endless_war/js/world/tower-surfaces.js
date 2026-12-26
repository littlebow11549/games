import { stormHorizon } from './studio-light.js';
import { artOn } from '../core/config.js';
import { beatenBronze } from './terrace-detail.js';
import { grain } from './terrain-art.js';
// Thunder tower surfaces: every floor is a drumhead. Ring-laid stone, leather skins and bronze tacks,
// plus the brighter cloud sea whose eye tightens as the party climbs.
import * as THREE from 'three';
import { line, ring, inlay, charge, hazard, scroll, crack } from './storm-surfaces.js';

const TAU = Math.PI * 2;

/** Stone laid in concentric courses around the middle of the room. */
function courses(c, w, h, r, base, vary = 18, step = 1.35) {
  const x = w / 2, z = h / 2, reach = Math.hypot(x, z) + step;
  c.fillStyle = '#10242c'; c.fillRect(0, 0, w, h);
  for (let a = 0, row = 0; a < reach; a += step, row++) {
    const n = Math.max(6, Math.round(TAU * (a + step / 2) / 2.1));
    for (let k = 0; k < n; k++) {
      const from = (k + row % 2 * .5) / n * TAU, to = from + TAU / n - .045 / (a + 1), d = (r() - .5) * vary;
      c.fillStyle = `rgb(${base[0] + d | 0},${base[1] + d | 0},${base[2] + d | 0})`;
      c.beginPath(); c.arc(x, z, a + step - .045, from, to); c.arc(x, z, a + .045, to, from, true); c.fill();
      ring(c, x, z, a + step - .08, .035, '#e8fbf855', from, to);
      if (r() > .9) crack(c, x + Math.cos(from) * (a + .6), z + Math.sin(from) * (a + .6), r, .5);
    }
  }
  grain(c, 'thunder-jade', w, h, 8, .46);
}
/** A leather skin held by a bronze hoop and tacks, with the triple thunder swirl. */
function skin(c, x, z, rad, tone = '#b59a72') {
  const g = c.createRadialGradient(x, z, rad * .1, x, z, rad);
  g.addColorStop(0, '#d9c49a'); g.addColorStop(.7, tone); g.addColorStop(1, '#5d4632');
  c.fillStyle = g; c.beginPath(); c.arc(x, z, rad, 0, TAU); c.fill();
  inlay((k, col) => ring(c, x, z, rad, .09 * k, col));
  if(artOn())beatenBronze(c,x,z,rad);
  const tacks = Math.round(rad * 9);
  for (let i = 0; i < tacks; i++) {
    const a = i / tacks * TAU, px = x + Math.cos(a) * (rad - .27), pz = z + Math.sin(a) * (rad - .27);
    c.fillStyle = '#2c2018'; c.beginPath(); c.arc(px, pz, .11, 0, TAU); c.fill();
    c.fillStyle = '#f2cd86'; c.beginPath(); c.arc(px - .02, pz - .025, .065, 0, TAU); c.fill();
  }
  for (let arm = 0; arm < 3; arm++) {
    const pts = [];
    for (let i = 0; i <= 22; i++) { const q = i / 22, a = arm * TAU / 3 + q * 4.1, d = rad * (.1 + q * .52); pts.push([x + Math.cos(a) * d, z + Math.sin(a) * d]); }
    line(c, pts, rad * .09, '#5a3a2a99'); charge((k, col) => line(c, pts, .028 * k, col));
  }
}
function spokes(c, x, z, from, to, n, wide = .05) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU; charge((k, col) => line(c, [[x + Math.cos(a) * from, z + Math.sin(a) * from], [x + Math.cos(a) * to, z + Math.sin(a) * to]], wide * k, col)); }
}
function planks(c, w, h, r, base, th = .42) {
  for (let z = 0; z < h; z += th) for (let x = -r() * 2.6; x < w; x += 2.6) {
    const d = r() * 24 - 12; c.fillStyle = `rgb(${base[0] + d | 0},${base[1] + d | 0},${base[2] + d | 0})`; c.fillRect(x, z, 2.57, th - .025);
    c.fillStyle = '#f6dcae2e'; c.fillRect(x, z, 2.57, .03); c.fillStyle = '#0c161a88'; c.fillRect(x, z + th - .035, 2.57, .035);
  }
  grain(c, 'cedar', w, h, 10, .77, 'overlay');
}

const pale = [104, 130, 134], deep = [72, 106, 112], lilac = [128, 128, 160];
export const towerDecks = {
  start(c, w, h, r) {
    courses(c, w, h, r, deep);
    skin(c, w / 2, h / 2 - 1, 2.5);
    for (const x of [2.6, w - 2.6]) { inlay((k, col) => ring(c, x, 3, 1.35, .06 * k, col)); charge((k, col) => line(c, [[x, 3], [w / 2, h / 2 - 1]], .04 * k, col)); }
  },
  drumhall(c, w, h, r) {
    courses(c, w, h, r, pale);
    const x = w / 2, z = h / 2;
    skin(c, x, z, 3.4);
    for (const q of [5.4, 9.2]) inlay((k, col) => ring(c, x, z, q, .07 * k, col));
    for (const [a, b] of [[5.5, 6], [18.5, 6], [17.5, 15.5]]) { charge((k, col) => line(c, [[x, z], [a, b]], .09 * k, col)); skin(c, a, b, 1.7, '#8f7a5c'); }
  },
  barracks(c, w, h, r) {
    planks(c, w, h, r, [112, 92, 76]);
    for (const x of [1.2, w - 1.2]) line(c, [[x, 0], [x, h]], .5, '#22353c');
    inlay((k, col) => ring(c, w / 2 + 4, h / 2, 3, .07 * k, col)); scroll(c, w / 2 + 4, h / 2, 1.1);
  },
  balcony(c, w, h, r) {
    courses(c, w, h, r, pale, 24, 1.1);
    for (const [a, b] of [[4.6, 8.2], [16.6, 20], [21.6, 23.6]]) {
      hazard(c, w - .75, a, .75, b - a);
      for (let z = a + .5; z < b; z += 1.3) for (const x of [w - 3.2, w - 2.3]) line(c, [[x, z - .45], [x + .5, z], [x, z + .45]], .13, '#ffd27acc');
    }
    for (const x of [1.4, w - 3.8]) charge((k, col) => line(c, [[x, 0], [x, h]], .05 * k, col));
    for (let z = 4; z < h; z += 7) scroll(c, w / 2 - 1, z, .8, z % 14 < 7 ? 1 : -1);
  },
  archive(c, w, h, r) {
    planks(c, w, h, r, [86, 72, 78], .5);
    c.fillStyle = '#163c45'; c.fillRect(w / 2 - 2.6, 0, 5.2, h);
    for (const s of [-1, 1]) inlay((k, col) => line(c, [[w / 2 + s * 2.35, 0], [w / 2 + s * 2.35, h]], .06 * k, col));
    for (let z = 2.4; z < h; z += 3.6) scroll(c, w / 2, z, .85, z % 7.2 < 3.6 ? 1 : -1);
    skin(c, w / 2, h / 2, 1.9);
  },
  secret(c, w, h, r) {
    courses(c, w, h, r, [96, 98, 100], 12, .9);
    for (let q = .9; q < 4; q += .65) inlay((k, col) => ring(c, w / 2, h / 2, q, .035 * k, col));
    hazard(c, w - .32, 0, .32, h); hazard(c, 0, 0, w, .32); hazard(c, 0, h - .32, w, .32);
  },
  armory(c, w, h, r) {
    for (let x = 0; x < w; x += 2.2) for (let z = 0; z < h; z += 2.2) {
      const d = r() * 20 - 10; c.fillStyle = `rgb(${82 + d | 0},${96 + d | 0},${110 + d | 0})`; c.fillRect(x + .04, z + .04, 2.12, 2.12);
      c.fillStyle = '#d6eeff44'; c.fillRect(x + .06, z + .06, 2.08, .04);
      for (const [a, b] of [[.2, .2], [2, .2], [.2, 2], [2, 2]]) { c.fillStyle = '#152028'; c.beginPath(); c.arc(x + a, z + b, .07, 0, TAU); c.fill(); }
    }
    grain(c, 'thunder-jade', w, h, 7, .53, 'overlay');
    for (let i = 0; i < 22; i++) { const x = r() * w, z = r() * h, s = .5 + r() * 1.4, g = c.createRadialGradient(x, z, 0, x, z, s); g.addColorStop(0, '#0b0d14bb'); g.addColorStop(1, '#0b0d1400'); c.fillStyle = g; c.fillRect(x - s, z - s, s * 2, s * 2); }
    const x = w / 2, z = h / 2;
    for (const q of [3, 6.4]) inlay((k, col) => ring(c, x, z, q, .08 * k, col));
    spokes(c, x, z, 3, 8.8, 8, .06); skin(c, x, z, 2.2, '#77695c');
    hazard(c, 0, 0, w, .35); hazard(c, 0, h - .35, w, .35);
  },
  vault(c, w, h, r) {
    planks(c, w, h, r, [78, 92, 106], 1);
    hazard(c, .4, .4, w - .8, .32); hazard(c, .4, h - .72, w - .8, .32);
    for (const q of [1.4, 2.4]) charge((k, col) => ring(c, w / 2, h / 2, q, .04 * k, col));
  },
  lookout(c, w, h, r) {
    courses(c, w, h, r, lilac, 16, 1);
    skin(c, w / 2, h / 2 + .4, 2.3);
    spokes(c, w / 2, h / 2 + .4, 2.7, 4.6, 12, .035);
  },
  summit(c, w, h, r) {
    courses(c, w, h, r, lilac, 22, 1.5);
    const x = w / 2, z = 12;
    skin(c, x, z, 4.6, '#a98f78');
    for (const q of [6.6, 9.4, 12.6]) { inlay((k, col) => ring(c, x, z, q, .1 * k, col)); charge((k, col) => ring(c, x, z, q + .45, .045 * k, col)); }
    spokes(c, x, z, 4.9, 12.6, 9, .09);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; scroll(c, x + Math.cos(a) * 8, z + Math.sin(a) * 8, .62, i % 2 ? 1 : -1); }
    charge((k, col) => line(c, [[x, h], [x, z + 4.8]], .12 * k, col));
  },
};

/** Lavender cloud deck lit from the upper left, with the storm's eye north of the party. */
export function towerSky(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: { time: clock.time, flash: clock.flash, noise: { value: noise }, rise: { value: 0 }, eye: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec3 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 at; uniform float time,flash,rise; uniform sampler2D noise; uniform vec2 eye;
      float height(vec2 p){ vec2 q=p*.012+vec2(time*.006,time*.002);
        float w=texture2D(noise,q*.7).r; return texture2D(noise,q+vec2(w*.4,-w*.3)).r*.68+texture2D(noise,q*3.3-time*.005).g*.32; }
      void main(){
        vec2 d=at.xz-eye; float len=length(d), turn=atan(d.y,d.x)+len*.085-time*.11;
        float arm=texture2D(noise,vec2(turn*.3183,len*.018-time*.02)).r;
        float a=height(at.xz), b=height(at.xz+vec2(-3.,-2.6));
        float crest=smoothstep(.38,.68,a), light=clamp((a-b)*5.+.45,0.,1.);
        vec3 low=mix(vec3(.010,.055,.075),vec3(.072,.064,.175),rise), mid=mix(vec3(.038,.165,.205),vec3(.235,.195,.45),rise);
        vec3 c=mix(low,mid,crest); c=mix(c,mix(vec3(.17,.42,.45),vec3(.72,.62,.86),rise),crest*light*.8);
        c+=vec3(1.,.66,.36)*pow(crest*light,4.)*.22*rise;
        float pull=exp(-len*len/(380.+rise*900.));
        c=mix(c,vec3(.035,.02,.11),pull*.8); c+=vec3(.45,.36,1.)*smoothstep(.52,.74,arm)*pull*(.35+rise*.75);
        c+=vec3(.20,.24,.50)*flash*(.15+crest*.8);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  stormHorizon(mat,keep);
  const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2)), mat);
  sea.position.y = -17; sea.name = 'TowerSky';
  return { sea, update(focus, rise) { sea.position.x = focus.x; sea.position.z = focus.z; mat.uniforms.rise.value = rise; mat.uniforms.eye.value.set(45, focus.z - 34 + rise * 8); } };
}

/** The eye overhead on the summit: a slow additive spiral. */
export function vortex(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: { time: clock.time, flash: clock.flash, noise: { value: noise } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float time,flash; uniform sampler2D noise;
      void main(){ float len=length(q)*2., turn=atan(q.y,q.x)*.3183+len*.9-time*.07;
        float a=texture2D(noise,vec2(turn,len*.55-time*.05)).r;
        float body=smoothstep(.48,.78,a)*smoothstep(1.,.45,len)*smoothstep(.06,.3,len);
        vec3 c=mix(vec3(.30,.20,.85),vec3(.75,.85,1.),smoothstep(.62,.8,a))*body*(.55+flash)+vec3(.55,.42,1.)*exp(-len*len*22.)*.5;
        gl_FragColor=vec4(c,1.);
      }`,
  }));
  const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat);
  m.renderOrder = 7; m.name = 'Vortex';
  return m;
}
