// 疊加發光特效：所有招式都用加色混合，共用一個 InstancedMesh（一次 draw call）。
// 每個元件只是一筆資料（造型、位置、壽命、色盤），造型由片段著色器畫出，不需下載圖檔。
// 輪廓靠「深色暈邊 → 飽和本色 → 白熱芯」的能量階梯撐住；亮色地板會把加色光洗白，
// 因此技能與大招爆發時先壓暗場景（dim），再疊上光。
import * as THREE from 'three';

export const INK = { FLAME: 0, SMOKE: 1, STAR: 2, SHARD: 3, FEATHER: 4, BOLT: 5, RING: 6, CRACK: 7, SLASH: 8, LANCE: 9, SPLASH: 10, TAIL: 11, SIGIL: 12, CREST: 13 };
const MODE = { FACE: 0, FLOOR: 1, AXIS: 2 };
const FLOOR_LOOK = new Set([INK.RING, INK.CRACK, INK.SIGIL]);
const CAP = 220, TAU = Math.PI * 2;

// 墨線、暗部、中間色、亮部。白芯共用。
const PALETTES = {
  fire: ['#2a0610', '#d81400', '#ff4a00', '#ff9c14'],
  volt: ['#120a40', '#3418f0', '#4a6cff', '#8ccaff'],
  water: ['#03183a', '#0757b4', '#16aee8', '#a8f7ff'],
  jade: ['#032c28', '#0a8a68', '#2ee6a2', '#d0ffdc'],
  light: ['#472208', '#cb8214', '#ffca48', '#fff2b4'],
  earth: ['#23140b', '#7c4a20', '#dc9c3a', '#ffe3a4'],
  foe: ['#22051a', '#8e0e3e', '#ff2f5c', '#ffb49c'],
};
const PAL = Object.fromEntries(Object.keys(PALETTES).map((k, i) => [k, i]));
export const heroInk = { weiyan: 'fire', shenting: 'volt', hailan: 'water', baizhi: 'jade', yueli: 'light', shipo: 'earth' };

/** 加色混合：畫面 = 背景 + 光。 */
export const ADD = Object.freeze({
  transparent: true, depthWrite: false, premultipliedAlpha: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
});

let noiseMap;
/** 128² 可拼接雜訊：R 雲狀、G 脊線、B 細碎。 */
function noise() {
  if (noiseMap) return noiseMap;
  const n = 128, px = new Uint8Array(n * n * 4);
  const lattice = (p, seed) => { const a = new Float32Array(p * p); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; a[i] = s / 0x7fffffff; } return a; };
  const sample = (a, p, x, y) => {
    const fx = x * p, fy = y * p, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
    const s = (t) => t * t * (3 - 2 * t), g = (i, j) => a[((j % p + p) % p) * p + ((i % p + p) % p)];
    return (g(ix, iy) * (1 - s(u)) + g(ix + 1, iy) * s(u)) * (1 - s(v)) + (g(ix, iy + 1) * (1 - s(u)) + g(ix + 1, iy + 1) * s(u)) * s(v);
  };
  const L = [[4, 11], [8, 23], [16, 37], [32, 51]].map(([p, s]) => [p, lattice(p, s)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, o = L.map(([p, a]) => sample(a, p, x, y)), k = 4 * (j * n + i);
    px[k] = 255 * Math.min(1, Math.max(0, (o[0] * .5 + o[1] * .3 + o[2] * .2 - .22) * 1.75));
    px[k + 1] = 255 * (1 - Math.abs(o[1] * .65 + o[2] * .35 - .5) * 2);
    px[k + 2] = 255 * (o[2] * .5 + o[3] * .5);
    px[k + 3] = 255;
  }
  noiseMap = new THREE.DataTexture(px, n, n);
  noiseMap.wrapS = noiseMap.wrapT = THREE.RepeatWrapping;
  noiseMap.magFilter = THREE.LinearFilter; noiseMap.minFilter = THREE.LinearMipmapLinearFilter;
  noiseMap.generateMipmaps = true; noiseMap.needsUpdate = true;
  return noiseMap;
}

const VERTEX = /* glsl */`
  attribute vec4 iPos;   // xyz、旋轉
  attribute vec4 iDir;   // 方向或軸向、傾斜
  attribute vec4 iForm;  // 寬、高、模式、貼近鏡頭的深度偏移
  attribute vec4 iLook;  // 造型、進度、亂數、色盤
  attribute vec4 iMisc;
  uniform vec3 pal[${Object.keys(PALETTES).length * 4}];
  varying vec2 q;
  flat varying vec4 look, misc;
  flat varying vec3 c0, c1, c2, c3;
  void main() {
    q = position.xy; look = iLook; misc = iMisc;
    int k = int(iLook.w + .5) * 4;
    c0 = pal[k]; c1 = pal[k+1]; c2 = pal[k+2]; c3 = pal[k+3];
    vec3 world;
    if (iForm.z < .5) {
      float c = cos(iPos.w), s = sin(iPos.w);
      vec2 r = vec2(c*q.x*iForm.x - s*q.y*iForm.y, s*q.x*iForm.x + c*q.y*iForm.y);
      vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      world = iPos.xyz + R*r.x + U*r.y;
    } else if (iForm.z < 1.5) {
      vec3 F = normalize(vec3(iDir.x, 0., iDir.z) + vec3(0., 0., 1e-5)), R = vec3(F.z, 0., -F.x);
      world = iPos.xyz + R*q.x*iForm.x + F*q.y*iForm.y + vec3(0., (q.x*iDir.w + q.y*iDir.y)*iForm.x, 0.);
    } else {
      vec3 side = cross(iDir.xyz, cameraPosition - iPos.xyz);
      side /= max(1e-4, length(side));
      world = iPos.xyz + iDir.xyz*(q.y*.5+.5) + side*q.x*iForm.x;
    }
    vec4 v = viewMatrix * vec4(world, 1.);
    gl_Position = projectionMatrix * v;
    vec4 near = projectionMatrix * vec4(v.xyz * (1. - iForm.w / max(1., length(v.xyz))), 1.);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }`;

const FRAGMENT = /* glsl */`
  precision highp float;
  uniform sampler2D tex;
  uniform float gain;
  varying vec2 q;
  flat varying vec4 look, misc;
  flat varying vec3 c0, c1, c2, c3;
  #define PI 3.14159265
  float hash(float n) { return fract(sin(n*127.1)*43758.5453); }
  float ease(float t) { t = clamp(t, 0., 1.); return 1. - (1.-t)*(1.-t)*(1.-t); }
  // h：0 為輪廓邊緣，1 為最熱的中心。輸出為要加進畫面的光量。
  vec3 glowRamp(float h, float rim, float glow) {
    float w = clamp(fwidth(h), .004, .12);
    vec3 c = c1 * .62 * smoothstep(-w, rim+w, h);
    c += c2 * .5 * smoothstep(rim-w, rim+.16+w, h);
    c += c3 * .42 * smoothstep(rim+.26-w, rim+.42+w, h);
    c += (c3*.45 + .5) * .5 * smoothstep(rim+.5-w, rim+.72+w, h);
    return c + c1 * glow * exp(min(0., h) * 5.) * step(h, 0.) ;
  }
  vec4 toon(float h, float rim, float glow) { return vec4(glowRamp(h, rim, glow), 0.); }
  float zig(float u, float n, float s) {
    float k = u*n, i = floor(k), f = k-i;
    return mix(hash(i+s)-.5, hash(i+1.+s)-.5, f);
  }
  void main() {
    int type = int(look.x+.5);
    float p = look.y, sd = look.z, r = length(q), a = atan(q.x, q.y);
    vec4 o = vec4(0.);
    float edge = 1. - smoothstep(.9, 1., max(abs(q.x), abs(q.y)));
    if (type == 0) { // 火團：尖端朝上，中心先燒空
      vec2 d = q; d.x *= 1. + .55*max(0., d.y); d.y = d.y*.86 + .1;
      float n = texture2D(tex, q*.34 + vec2(sd, sd*1.7 - p*.75)).r, m = texture2D(tex, q*.62 + vec2(sd*2.3, -p*1.3)).g;
      float h = .98 - length(d)*1.12 - (n*.62 + m*.2) * mix(.5, 1.5, p);
      h -= smoothstep(.45, 1., p) * (.55 + .7*(1.-length(d - vec2(0., -.25))));
      o = toon(h*1.25, .085, .34*(1.-p)) * .74;
    } else if (type == 1) { // 煙團：數個圓球聯集，亮面在上
      float h = -1.;
      for (int i = 0; i < 5; i++) {
        float k = float(i)*1.256 + sd*6.; vec2 c = vec2(cos(k), sin(k))*(i == 0 ? 0. : .4);
        h = max(h, (.36 + .16*hash(float(i)+sd*9.)) - length(q-c));
      }
      float n = texture2D(tex, q*.4 + sd).r;
      h -= smoothstep(.3, 1., p)*(.15 + n*.75);
      float wisp = texture2D(tex, q*.55 + vec2(sd, -p*.5)).g;
      o = vec4((c1*.34 + c2*.2*wisp) * smoothstep(0., .4, h) * (.35+wisp) * (1.-p), 0.);
    } else if (type == 2) { // 爆芒：長短不一的尖刺，淡出時中央鏤空
      float n = misc.x, k = (a/(2.*PI)+.5)*n + sd*7., i = floor(k), f = abs(fract(k)-.5)*2.;
      float len = mix(.42, 1., hash(mod(i, n)+sd*31.));
      float R = mix(.26, len, pow(1.-f, 1.7)) * .97;
      float h = (R - r) / max(.22, R);
      h -= smoothstep(.35, 1., p) * (1.35 - r*.9);
      o = toon(h, .1, .5*(1.-p));
    } else if (type == 3) { // 碎片
      float h = 1. - abs(q.x)*1.15/(1.-.55*q.y*step(0., q.y)) - pow(abs(q.y), 1.6);
      o = toon(h - p*p*.35, .2, .4*(1.-p));
    } else if (type == 4) { // 火羽／火舌
      float u = q.y*.5+.5, bend = misc.x * sin(u*PI*.9) , n = texture2D(tex, vec2(q.x*.22+sd, u*.8 - p*1.1 + sd)).r;
      float barb = abs(fract(u*misc.y + abs(q.x-bend)*1.5)-.5);
      float W = pow(max(0., sin(PI*pow(u, .62))), .8) * (.72 - .2*barb*step(.12, u)) + .001;
      float h = (W - abs(q.x-bend)) / max(.2, W);
      h -= n*.42 + smoothstep(.25, 1., p + (u-.5)*-.35)*1.5*(.45+n);
      o = toon(h, .11, .32*(1.-p));
    } else if (type == 5) { // 落雷：兩段頻率的折線，附分岔
      float u = q.y*.5+.5, fr = floor(misc.w), pin = min(1., min(u, 1.-u)*7.);
      float x = (zig(u, misc.x, fr*13.+sd*50.)*.95 + zig(u, misc.x*2.7, fr*7.+sd*20.)*.35)*pin;
      float W = misc.y*(.7+.5*hash(floor(u*misc.x)+fr))*(1.-smoothstep(.35, 1., p)*.85);
      float h = 1. - abs(q.x-x)/W;
      for (int i = 0; i < 3; i++) {
        float b = .22 + .24*float(i) + .1*hash(fr+float(i)*3.+sd), t = (u-b)/.24, sg = mod(float(i), 2.)*2.-1.;
        if (t > 0. && t < 1.) { float bx = (zig(b, misc.x, fr*13.+sd*50.)*.95 + zig(b, misc.x*2.7, fr*7.+sd*20.)*.35)*pin + sg*t*.62 + zig(t, 4., fr+float(i))*.16; h = max(h, 1. - abs(q.x-bx)/(W*.55*(1.-t)+.001)); }
      }
      h = max(h, -1.);
      o = toon(h*.95, .24, .75*(1.-p)) * (1.-smoothstep(.8, 1., p));
    } else if (type == 6) { // 地面衝擊波：毛筆邊
      float R = mix(.2, .9, ease(p*1.15)), n = texture2D(tex, vec2(a/PI*1.5 + sd, r*.5 - p*.6)).r, m = texture2D(tex, vec2(a/PI*4. + sd, .3)).g;
      float T = misc.x*(1.-ease(p)*.8);
      float d = r - R + (n-.5)*.07 + (m-.5)*.03, h = d > 0. ? 1. - d/(T*.25+.004) : 1. + d/(T*(.35+n*1.1));
      h -= smoothstep(.25, 1., p)*(n*.9+m*.5);
      o = toon(h*.8, .12, .3*(1.-p));
    } else if (type == 7) { // 裂地：裂縫先亮後冷卻
      float n = misc.x, k = (a/(2.*PI)+.5)*n + texture2D(tex, vec2(r*.7+sd, a*.16)).r*.55, i = floor(k), f = (fract(k)-.5)/n*2.*PI*r;
      float L = mix(.5, .98, hash(mod(i, n)+sd*17.))*ease(p*7.), W = misc.y*(1.-r/max(.02, L))*(.35+.65*smoothstep(0., .25, r));
      float jag = (texture2D(tex, vec2(r*2.3+i*.37, sd)).b-.5)*.13*r;
      float h = r < L ? 1. - abs(f+jag)/max(.004, W) : -1.;
      float pit = (misc.y*1.5*ease(p*8.) - r + (texture2D(tex, vec2(a*.32, sd)).b-.5)*.1)*6.;
      h = max(h, pit);
      float heat = 1.-smoothstep(.02, .95, p + r*.18);
      o = vec4((c1*.7*smoothstep(0., .3, h) + c2*.6*smoothstep(.2, .55, h)*heat + (c3+.25)*.7*smoothstep(.45, .85, h)*heat*heat) * heat * (1.-smoothstep(L*.55, L*.9, r)) + c1*heat*.3*exp(-r*2.6), 0.);
    } else if (type == 8) { // 斬擊：外緣最亮，內側沿刀路撕裂
      float arc = misc.x, sg = misc.y, t = (a*sg + arc*.5)/arc;
      float head = ease(p*2.6)*1.04, tail = smoothstep(.3, 1., p)*1.02;
      if (t > -.02 && t < 1.02 && r > .12) {
        float s = clamp((t-tail)/max(.02, head-tail), 0., 1.);
        float taper = pow(s, .85)*smoothstep(0., .09, 1.-s)*step(tail, t)*step(t, head);
        float out_ = .93 - .05*(1.-s), T = (.2+.42*misc.z)*taper + .001;
        float v = (out_ - r)/T;
        float st = texture2D(tex, vec2(t*.55*arc - p*.5 + sd, r*3.2)).r, fine = texture2D(tex, vec2(t*.9*arc + sd, r*7.)).b;
        float h = v < 0. ? 1. + v*T*26. : 1. - v*(.72 + st*.95) - fine*.2*v;
        h -= p*p*.75*(st + .25);
        if (taper <= .001) h = -1.;
        o = toon(h*.92, .1, .26*(1.-p));
      }
    } else if (type == 9) { // 突刺：槍形光錐
      float u = q.y*.5+.5, n = texture2D(tex, vec2(q.x*.5+sd, u*.7 - p*1.6)).r;
      float hd = ease(p*3.2), tl = smoothstep(.28, 1., p);
      float s = (u-tl)/max(.02, hd-tl);
      float W = s > 0. && s < 1. ? .82*pow(s, .7)*pow(max(0., 1.-s), .5)*1.55 : 0.;
      float h = W > .01 ? 1. - abs(q.x + zig(u, 9., floor(p*14.)+sd*40.)*.16)/W : -1.;
      h -= n*.5*(1.-s*.7) + p*p*.3;
      o = toon(h, .13, .5*(1.-p));
    } else if (type == 10) { // 水花：圓頭水柱外翻，頂端離水成珠
      float g = ease(p*2.4), body = 9., drops = -1., n = texture2D(tex, q*.45+vec2(sd, p*.35)).r;
      for (int i = 0; i < 5; i++) {
        float k = float(i), v = k*.5-1., len = (.5+.75*hash(k+sd*19.))*(1.-v*v*.35)*g - p*p*.95;
        vec2 tip = vec2(v*(.2+.5*g), -.8 + len), root = vec2(v*.26, -.98), e = tip-root;
        float u = clamp(dot(q-root, e)/max(.001, dot(e, e)), 0., 1.);
        vec2 m = root + e*u; m.x += v*.2*u*u;
        float d = length(q-m) - (.22*(1.-u*.6)+.03)*(1.-p*.35), t = clamp(.5+.5*(body-d)/.13, 0., 1.);
        body = mix(body, d, t) - .13*t*(1.-t);
        vec2 dr = tip + vec2(v*(.12+p*.35), .2 + .3*hash(k+sd*7.)); drops = max(drops, (.06+.07*hash(k+3.+sd))*g*(1.-p*.6) - length((q-dr)*vec2(1.15, .85)));
      }
      float h = max(-body, drops);
      h -= smoothstep(.4, 1., p)*(n*.2+.03) + (n-.5)*.05;
      float w = clamp(fwidth(h), .003, .05), s = smoothstep(-w, w, h), lip = s*(1.-smoothstep(.03, .075, h));
      o = vec4(c2*.38*s + c1*.35*s + vec3(.75, .95, 1.)*.8*lip + c1*.2*exp(min(0., h)*16.)*(1.-s), 0.) * (1.-p*p);
    } else if (type == 11) { // 狐尾：S 形、尖端白
      float u = q.y*.5+.5, cx = (sin(u*3.6 + misc.x*1.2)-sin(misc.x*1.2))*.42*misc.y*u;
      float n = texture2D(tex, vec2(q.x*.3+sd, u*.7 - p*1.2)).r;
      float W = .5*pow(u, .55)*pow(max(0., 1.-u), .42)*1.5*smoothstep(0., .25, p*4.-u*.6) + .001;
      float h = 1. - abs(q.x-cx)/W; h -= n*.45*(1.-u*.4) + smoothstep(.5, 1., p)*(1.2*n+.6);
      h += smoothstep(.55, .95, u)*.3*step(.05, h);
      o = toon(h, .12, .3*(1.-p));
    } else if (type == 12) { // 聖印：幾何線條
      float open = ease(p*3.), R = r/max(.05, open), th = .022, h = -1.;
      float A = a + p*1.1;
      h = max(h, 1.-abs(R-.9)/.04); h = max(h, 1.-abs(R-.62)/.022);
      float k = PI/3.; for (int i = 0; i < 2; i++) { float b = mod(A + float(i)*k, k*2.) - k; h = max(h, 1.-abs(R*cos(b)-.445)/th * step(R, .93)-step(.9, R)); }
      float pt = mod(A, PI/6.)-PI/12.; h = max(h, (1.-abs(R*sin(pt))/.05*1.-abs(R-.76)/.11));
      h -= smoothstep(.65, 1., p)*(texture2D(tex, q*.6+sd).r*1.4+.4);
      o = toon(h, .2, .22*(1.-p));
    } else { // 整道大浪：浪脊捲出浪爪，浪身帶流線，浪腳翻白沫
      float x = q.x, y = q.y*.5+.5, rise = ease(p*3.) * (1.-smoothstep(.5, 1., p)*.75), N = misc.x;
      float n = texture2D(tex, vec2(x*N*.12+sd, y*.45-p*.9)).r, m = texture2D(tex, vec2(x*N*.3-p*.4, y*.8+sd)).g;
      float arch = (1.-pow(abs(x), 3.))*(.5+.05*sin(x*N*1.7+sd*20.+p*6.))*rise;
      float h = arch - y;
      for (int i = 0; i < 7; i++) {
        float k = float(i); if (k >= N) break;
        float cx = ((k+.5)/N*2.-1.)*.86 + (hash(k+sd)-.5)*.08, side = cx < 0. ? -1. : 1.;
        float R = (.19 + .1*hash(k*2.+sd))*rise*(1.-abs(cx)*.35), top = (1.-pow(abs(cx), 3.))*.5*rise;
        vec2 d = vec2((x-cx)*misc.y*side, y-top-R*.35);
        float claw = min(R - length(d), length(d-vec2(-R*.42, -R*.12)) - R*.66);
        float ang = atan(d.y, d.x); claw -= (.5+.5*sin(ang*9.+k*2.))*.028*smoothstep(-.1, R, d.y);
        h = max(h, claw);
        vec2 dr = d - vec2(-R*(.75+p*.8), R*(.55+.7*hash(k+5.)) - p*p*.2); h = max(h, .03*rise - length(dr)); h = max(h, .02*rise - length(dr-vec2(R*.5, R*.35)));
      }
      h = min(h, (1.-abs(x))*.6);
      h -= smoothstep(.55, 1., p)*n*.45;
      float w = clamp(fwidth(h), .002, .03), foot = smoothstep(.02, .3 + .2*n, y), s = smoothstep(-w, w, h) * foot;
      float flow = texture2D(tex, vec2(x*N*.55 + y*.35*sign(x) + sd, y*.16 - p*.5)).r, lip = 1.-smoothstep(.018, .06 + .03*m, h);
      vec3 c = c1*.55 + c2*.3*smoothstep(.45, .7, flow) + c3*.34*smoothstep(.66, .74, flow) + vec3(.8, .97, 1.)*.85*lip;
      o = vec4((c*s + c1*.32*exp(min(0., h)*15.)*(1.-smoothstep(-w, w, h))*foot) * (1.-smoothstep(.6, 1., p)), 0.);
    }
    o *= edge;
    if (max(o.r, max(o.g, o.b)) < .008) discard;
    gl_FragColor = vec4(o.rgb * gain, 0.);
  }`;

/** 新特效目前由網址 ?fx=new 開啟，供新舊對照。 */
export const inkOn = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('fx') === 'new';
/** 舊呼叫端只給色碼時，挑最接近的色盤。 */
export function inkOfColor(c) {
  const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (hi - lo < 46) return b > r ? 'volt' : 'light';
  if (hi === r) return g > 150 ? 'light' : b > g ? 'foe' : 'fire';
  if (hi === g) return b > 190 ? 'water' : 'jade';
  return g > 165 ? 'water' : 'volt';
}

const cubic = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class InkFx {
  constructor(scene, reduce = () => false) {
    this.reduce = reduce; this.items = []; this.seed = 1; this.clock = 0;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.attr = Object.fromEntries(['iPos', 'iDir', 'iForm', 'iLook', 'iMisc'].map((k) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(k, a); return [k, a];
    }));
    geo.instanceCount = 0;
    const pal = Object.values(PALETTES).flat().map((c) => { const n = parseInt(c.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { gain: { value: 1 }, tex: { value: noise() }, pal: { value: pal } }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      ...ADD, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    }));
    this.mesh.name = 'InkFx'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    scene.add(this.mesh);
    // 場景壓暗：蓋在場景與預警之上、特效之下，只在爆發瞬間出現。
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k; void main(){gl_FragColor=vec4(.012,.02,.05,k);}',
    }));
    this.shade.name = 'InkShade'; this.shade.frustumCulled = false; this.shade.renderOrder = 5; this.shade.visible = false;
    this.dims = []; scene.add(this.shade);
  }
  /** 壓暗場景：level 為最深程度，hold 秒後淡回。 */
  dim(level, hold = .12, fade = .3) { if (!this.reduce()) this.dims.push({ level, hold, fade, age: 0 }); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  span(a, b) { return a + (b - a) * this.rnd(); }

  /** 加入一個元件。at 為延遲秒數；axis 為軸向向量；grow 為 [起始, 結束] 倍率。 */
  add(type, pal, o) {
    if (this.items.length >= CAP) return null;
    const e = {
      type, pal: PAL[pal] ?? 0, mode: o.axis || o.along ? MODE.AXIS : FLOOR_LOOK.has(type) || o.floor ? MODE.FLOOR : MODE.FACE,
      x: o.x, y: o.y ?? 1, z: o.z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
      dx: o.axis?.[0] ?? o.dir?.x ?? 0, dy: o.axis?.[1] ?? o.pitch ?? 0, dz: o.axis?.[2] ?? o.dir?.z ?? 1, tilt: o.tilt ?? 0,
      w: o.w ?? o.size ?? 1, h: o.h ?? o.size ?? 1, g0: o.grow?.[0] ?? 1, g1: o.grow?.[1] ?? 1, rot: o.rot ?? 0, spin: o.spin ?? 0,
      life: o.life ?? .4, age: -(o.at ?? 0), sd: o.seed ?? this.rnd(), m: o.misc ?? [0, 0, 0, 0], bias: o.bias ?? (FLOOR_LOOK.has(type) ? .05 : .7), step: o.step ?? 0, along: !!o.along,
    };
    this.items.push(e); return e;
  }

  update(dt) {
    this.clock += dt;
    let dark = 0;
    this.dims = this.dims.filter((d) => {
      d.age += dt; const t = (d.age - .05 - d.hold) / d.fade;
      dark = Math.max(dark, d.level * Math.min(1, d.age / .05) * (1 - Math.min(1, Math.max(0, t)) ** 2)); return t < 1;
    });
    this.shade.material.uniforms.k.value = dark; this.shade.visible = dark > .01;
    let n = 0;
    const { iPos, iDir, iForm, iLook, iMisc } = this.attr;
    this.items = this.items.filter((e) => (e.age += dt) < e.life);
    // 地面層先畫，其餘依加入順序疊上。
    for (const floor of [true, false]) for (const e of this.items) {
      if ((e.mode === MODE.FLOOR && FLOOR_LOOK.has(e.type)) !== floor || e.age < 0) continue;
      const p = e.age / e.life, k = Math.exp(-e.drag * dt);
      e.vx *= k; e.vz *= k; e.vy = e.vy * k - e.g * dt;
      e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rot += e.spin * dt;
      const s = e.g0 + (e.g1 - e.g0) * cubic(p * 1.6), i = n * 4;
      let { dx, dy, dz } = e, x = e.x, y = e.y, z = e.z;
      if (e.along) { const v = Math.hypot(e.vx, e.vy, e.vz) || 1, l = e.h * s * (1 - p * .5); dx = e.vx / v * l; dy = e.vy / v * l; dz = e.vz / v * l; x -= dx / 2; y -= dy / 2; z -= dz / 2; }
      const look = e.step ? Math.min(.999, Math.floor(e.age * e.step) / e.step / e.life + .5 / e.step / e.life) : p;
      iPos.array.set([x, y, z, e.rot], i); iDir.array.set([dx, dy, dz, e.tilt], i);
      iForm.array.set([e.w * s * (e.along ? 1 - p * .6 : 1), e.h * s, e.mode, e.bias], i); iLook.array.set([e.type, look, e.sd, e.pal], i);
      iMisc.array.set([e.m[0], e.m[1], e.m[2], e.type === INK.BOLT ? Math.floor(e.age * 20) : e.m[3]], i);
      n++;
    }
    this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n;
    if (n) for (const a of Object.values(this.attr)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  clear() { this.items.length = 0; this.dims.length = 0; this.update(0); }

  // ---------- 共用組件 ----------
  sparks(pal, x, y, z, n, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir ? Math.atan2(o.dir.x, o.dir.z) + this.span(-1, 1) * (o.cone ?? .8) : i / n * TAU + this.span(-.3, .3), v = speed * this.span(.55, 1.15);
      this.add(INK.SHARD, pal, { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.12, .7) * speed * (o.up ?? .8), g: o.g ?? 13, drag: 2.2, w: this.span(.07, .13) * (o.scale ?? 1), h: this.span(.6, 1.1) * (o.scale ?? 1), along: true, life: this.span(.26, .46) * (o.time ?? 1), at: o.at });
    }
  }
  flames(pal, x, y, z, n, r, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + this.span(-.25, .25), v = r * this.span(2, 3.4);
      this.add(INK.FLAME, pal, { x: x + Math.sin(a) * r * .22, y: y + this.span(0, .35), z: z + Math.cos(a) * r * .22, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.6, 2.2) * (o.rise ?? 1), drag: 4, size: this.span(.62, 1) * (o.size ?? 1), grow: [.55, 1.25], life: this.span(.34, .56) * (o.time ?? 1), rot: this.span(-.35, .35), at: (o.at ?? 0) + this.span(0, .05), step: 18 });
    }
  }
  /** 餘燼光霧。 */
  haze(pal, x, y, z, n, r, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + this.span(-.4, .4), v = r * this.span(1.1, 1.9);
      this.add(INK.SMOKE, pal, { x: x + Math.sin(a) * r * .3, y: y + this.span(0, .2), z: z + Math.cos(a) * r * .3, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.5, 1.3), drag: 3.2, size: this.span(.5, .85) * (o.size ?? 1), grow: [.4, 1.2], life: this.span(.5, .8), at: (o.at ?? .05) + this.span(0, .06), step: 15 });
    }
  }
  star(pal, x, y, z, size, o = {}) { this.add(INK.STAR, pal, { x, y, z, size, grow: [.45, 1.1], life: o.life ?? .22, misc: [o.n ?? 11, 0, 0, 0], rot: this.span(0, TAU), at: o.at, bias: 1.4 }); }
  ring(pal, x, z, r, o = {}) { this.add(INK.RING, pal, { x, y: .07, z, size: r / .9, life: o.life ?? .45, misc: [o.thick ?? .24, 0, 0, 0], at: o.at }); }
  puff(pal, x, z, r) { this.star(pal, x, .7, z, Math.min(1.6, r * .7), { life: .22 }); this.ring(pal, x, z, r, { life: .32 }); this.sparks(pal, x, .5, z, 5, 5); }
  crack(pal, x, z, r, o = {}) { this.add(INK.CRACK, pal, { x, y: .06, z, size: r, life: o.life ?? 1.3, misc: [o.n ?? 9, Math.min(.085, .2 / r), 0, 0], at: o.at }); }
  bolt(pal, a, b, o = {}) { this.add(INK.BOLT, pal, { x: a[0], y: a[1], z: a[2], axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: o.w ?? .8, life: o.life ?? .3, misc: [o.n ?? 7, o.thick ?? .2, 0, 0], at: o.at, bias: 1 }); }

  // ---------- 普攻 ----------
  sweep(h, hit) {
    if (this.reduce()) return;
    const hb = hit.hitbox, pal = heroInk[h.id] ?? 'light', reach = hb.r ?? hb.len, f = h.face, heavy = !!hit.heavy, side = h.combo % 2 ? -1 : 1;
    if (hb.shape === 'rect') {
      const len = reach * 1.16, y = 1.05;
      this.dim(heavy ? .42 : .26, .07, .22);
      this.add(INK.LANCE, pal, { x: h.x + f.x * .3, y, z: h.z + f.z * .3, axis: [f.x * len, .05, f.z * len], w: heavy ? 1.05 : .72, life: heavy ? .34 : .26, bias: .9 });
      for (const s of heavy ? [-1, 0, 1] : [-1, 1]) this.bolt(pal, [h.x + f.x * .6, y, h.z + f.z * .6], [h.x + f.x * len * .98 + f.z * s * .55, y + .25, h.z + f.z * len * .98 - f.x * s * .55], { w: .5, thick: .16, life: .24, n: 8, at: .03 });
      this.sparks(pal, h.x + f.x * len, y, h.z + f.z * len, heavy ? 6 : 3, 7, { dir: f, cone: 1, at: .05 });
      return;
    }
    const arc = Math.min(5.6, ((hb.arc ?? 360) + (heavy ? 95 : 60)) * Math.PI / 180), R = reach * (heavy ? 1.3 : 1.16);
    this.add(INK.SLASH, pal, { floor: true, x: h.x, y: .95, z: h.z, dir: f, size: R, tilt: side * .3, pitch: .1, misc: [arc, side, heavy ? .95 : .62, 0], life: heavy ? .36 : .29, bias: .9 });
    if (heavy) this.add(INK.SLASH, pal, { floor: true, x: h.x, y: .6, z: h.z, dir: f, size: R * .78, tilt: -side * .22, misc: [arc * .9, side, .4, 0], life: .32, at: .05, bias: .6 });
    if (pal === 'fire') for (let i = 0; i < (heavy ? 6 : 3); i++) {
      const a = Math.atan2(f.x, f.z) + side * (-.5 + (i + .8) / (heavy ? 6.4 : 3.6)) * arc * .8;
      this.add(INK.FLAME, pal, { x: h.x + Math.sin(a) * R * .8, y: .85, z: h.z + Math.cos(a) * R * .8, vx: Math.sin(a) * 2.4, vz: Math.cos(a) * 2.4, vy: 1.6, drag: 3, size: this.span(.4, .62) * (heavy ? 1.25 : 1), grow: [.6, 1.1], life: .36, at: .05 + i * .022, step: 18 });
    }
    this.dim(heavy ? .42 : .26, .07, .22);
    if (heavy) this.ring(pal, h.x + f.x * reach * .35, h.z + f.z * reach * .35, reach * .95, { life: .34, thick: .18 });
  }
  hit(id, f, dir, heavy = false) {
    if (this.reduce()) return;
    const pal = heroInk[id] ?? 'light', y = Math.min(1.25, (f.def?.height ?? 1.6) * .6), s = heavy ? 1.45 : 1;
    this.star(pal, f.x, y, f.z, 1.15 * s, { life: heavy ? .26 : .2 });
    this.sparks(pal, f.x, y, f.z, heavy ? 9 : 5, 8.5 * s, { dir, cone: 1.05, scale: s });
    if (pal === 'fire') this.flames(pal, f.x, y - .2, f.z, heavy ? 5 : 2, .7 * s, { size: .7 * s });
    if (pal === 'volt') for (let i = 0; i < (heavy ? 4 : 2); i++) { const a = this.span(0, TAU); this.bolt(pal, [f.x, y, f.z], [f.x + Math.sin(a) * 1.4 * s, y + this.span(-.7, .9), f.z + Math.cos(a) * 1.4 * s], { w: .42, thick: .2, life: .22, n: 5 }); }
    if (pal === 'water') this.add(INK.SPLASH, pal, { x: f.x, y: y - .1, z: f.z, w: 1 * s, h: 1 * s, life: .4, misc: [6, 0, 0, 0] });
    if (heavy) this.haze(pal, f.x, y * .5, f.z, 3, .8);
  }

  // ---------- 範圍技 ----------
  /** 落地爆發：沿用實際傷害半徑。 */
  blast(id, x, z, r, o = {}) {
    if (this.reduce()) return false;
    const pal = heroInk[id] ?? 'light', big = o.big ?? 1;
    this.dim(.4, .1, .32);
    this.star(pal, x, .9, z, r * .62 * big, { life: .24, n: 15 });
    this.ring(pal, x, z, r, { life: .5 }); this.ring(pal, x, z, r * .62, { life: .38, thick: .3, at: .05 });
    if (pal === 'water') {
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3; this.add(INK.SPLASH, pal, { x: x + Math.sin(a) * r * .62, y: .75, z: z + Math.cos(a) * r * .62, vx: Math.sin(a) * 1.8, vz: Math.cos(a) * 1.8, w: .85, h: 1.05, life: this.span(.5, .66), at: .03 + this.rnd() * .06, misc: [5, 0, 0, 0] }); }
      this.sparks(pal, x, .6, z, 12, 7, { scale: .9, up: 1.2 });
      return true;
    }
    this.crack(pal, x, z, r * .86);
    if (pal === 'fire') this.flames(pal, x, .55, z, Math.round(11 * big), r * .72, { size: 1.12 * big, time: 1.1 });
    if (pal === 'volt') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + this.span(-.2, .2); this.bolt(pal, [x, .5, z], [x + Math.sin(a) * r, this.span(.2, 1.3), z + Math.cos(a) * r], { w: .6, thick: .18, life: this.span(.24, .4), n: 6 }); }
    this.haze(pal, x, .3, z, 6, r * .8, { at: .1, size: 1.05 * big });
    this.sparks(pal, x, .5, z, 14, 5 + r * 1.7, { scale: 1.2, up: 1.1 });
    return true;
  }
  spin(id, x, z, r, face) {
    if (this.reduce()) return false;
    const pal = heroInk[id] ?? 'light';
    for (let i = 0; i < 2; i++) this.add(INK.SLASH, pal, { floor: true, x, y: .75 + i * .45, z, dir: { x: i ? -face.x : face.x, z: i ? -face.z : face.z }, size: r * (1.06 - i * .16), tilt: i ? -.12 : .12, misc: [6.1, 1, .95, 0], life: .46, at: i * .07, bias: .9 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; this.add(INK.FEATHER, pal, { x: x + Math.sin(a) * r * .5, y: .25, z: z + Math.cos(a) * r * .5, axis: [Math.sin(a + .9) * r * .55, 1.5, Math.cos(a + .9) * r * .55], w: .5, life: .5, at: .04 + i * .022, misc: [.35, 6, 0, 0], step: 18 }); }
    this.ring(pal, x, z, r, { life: .46 }); this.sparks(pal, x, .6, z, 10, 7);
    return true;
  }
  launch(id, x, z, dir) {
    if (this.reduce()) return;
    const pal = heroInk[id] ?? 'light';
    this.ring(pal, x, z, 1.7, { life: .34, thick: .28 }); this.haze(pal, x, .25, z, 4, .9, { at: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) this.add(INK.FEATHER, pal, { x, y: .7 + i * .12, z, axis: [-dir.x * (2.3 - i * .4) + dir.z * s * (.55 + i * .55), .55 + i * .5, -dir.z * (2.3 - i * .4) - dir.x * s * (.55 + i * .55)], w: .44, life: .38, at: i * .02, misc: [s * .3, 5, 0, 0], step: 18 });
  }
  trail(id, x, z, dir) {
    if (this.reduce()) return;
    const pal = heroInk[id] ?? 'light';
    if (pal === 'water') { this.add(INK.SPLASH, pal, { x, y: .65, z, w: .8, h: .95, life: .42, misc: [5, 0, 0, 0] }); return; }
    this.add(INK.FLAME, pal, { x: x - dir.x * .4 + this.span(-.25, .25), y: this.span(.55, 1.05), z: z - dir.z * .4 + this.span(-.25, .25), vy: 1.2, vx: -dir.x * 1.2, vz: -dir.z * 1.2, size: this.span(.72, 1.02), grow: [1, .7], life: .36, step: 18 });
  }
  arcLink(from, to, hop) {
    if (this.reduce()) return false;
    const at = hop * .045;
    if (!hop) this.dim(.42, .16, .26);
    this.bolt('volt', [from.x, 1.15, from.z], [to.x, 1.05, to.z], { w: hop ? .85 : 1.05, thick: .17, life: .36, at, n: 9 });
    this.bolt('volt', [from.x, 1.15, from.z], [to.x, 1.05, to.z], { w: 1.25, thick: .07, life: .28, at: at + .04, n: 7 });
    this.star('volt', to.x, 1.05, to.z, 1.25, { at, life: .24 }); this.sparks('volt', to.x, 1, to.z, 6, 7.5, { at });
    this.ring('volt', to.x, to.z, 1.2, { at, life: .34 });
    return true;
  }

  /** 其餘技能的起手與落點；回傳 true 表示已由墨線特效處理。 */
  skill(h, { kind, params: p }) {
    if (this.reduce()) return false;
    const pal = heroInk[h.id] ?? 'light', f = h.face;
    switch (kind) {
      case 'dash_burst': case 'dash_wave': case 'glide_volley': this.launch(h.id, h.x, h.z, f); return true;
      case 'chain': this.star(pal, h.x + f.x * .8, 1.15, h.z + f.z * .8, .95); this.sparks(pal, h.x + f.x * .8, 1.1, h.z + f.z * .8, 5, 7, { dir: f }); return true;
      case 'spin_aoe': case 'stomp': return true;
      case 'push_wave': case 'landing_aoe': this.blast(h.id, h.x, h.z, p.r); return true;
      default: return false;
    }
  }

  // ---------- 大招 ----------
  arrive(from, to, x, z, r) {
    const a = heroInk[from] ?? 'light', pal = heroInk[to] ?? 'light';
    this.ring(a, x, z, r * .8, { life: .3, thick: .24 });
    if (['weiyan', 'shenting', 'hailan', 'shipo'].includes(to)) { this.blast(to, x, z, r); return; }
    this.star(pal, x, .9, z, r * .5, { n: 9 }); this.ring(pal, x, z, r, { at: .03 }); this.sparks(pal, x, .6, z, 10, 6, { at: .03 });
  }
  /** 個人大招的爆發段；合力技仍走原本編排。 */
  ultimate({ ids, x, z, fx, fz, params: p }, foes) {
    if (ids.length !== 1) return false;
    switch (ids[0]) {
      case 'weiyan': return this.phoenix(x, z, p.r);
      case 'shenting': return this.thunder(x, z, foes.filter((f) => !f.dead && Math.hypot(f.x - x, f.z - z) <= p.range).slice(0, p.bolts), p.range);
      case 'hailan': return this.tide(x, z, { x: fx, z: fz }, p.len, p.w);
      default: return false;
    }
  }
  charge(id, x, z, t) {
    if (this.reduce() || this.clock - (this.lastCharge ?? -1) < .035) return;
    this.lastCharge = this.clock;
    const pal = heroInk[id] ?? 'light', a = this.rnd() * TAU, r = this.span(2.2, 3.2);
    this.add(INK.SHARD, pal, { x: x + Math.sin(a) * r, y: this.span(.2, 2.2), z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 4.2, vz: -Math.cos(a) * r * 4.2, vy: .4, w: .09, h: .95, along: true, life: .22 });
    if (this.rnd() < .5) this.add(pal === 'water' ? INK.SPLASH : INK.FLAME, pal, { x: x + Math.sin(a) * .7, y: .4, z: z + Math.cos(a) * .7, vy: 2.4 + t * 2, size: .4 + t * .35, life: .32, misc: [5, 0, 0, 0], step: 18 });
  }
  phoenix(x, z, r) {
    if (this.reduce()) return false;
    this.blast('weiyan', x, z, r, { big: 1.3 }); this.dim(.68, .42, .5);
    this.crack('fire', x, z, r, { n: 13, life: 1.7 }); this.ring('fire', x, z, r * 1.12, { life: .62, at: .1, thick: .18 });
    // 雙翼：由內而外展開的長羽，尾端上揚。
    for (const s of [-1, 1]) for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 8 - layer * 2; i++) {
      const k = i / (7 - layer * 2), a = .02 + k * 1.02, len = (5.3 - k * 2.5) * (layer ? .6 : 1);
      this.add(INK.FEATHER, 'fire', { x: x + s * .35, y: 1 + k * .25, z: z - .55 + layer * .12, axis: [s * Math.cos(a) * len, Math.sin(a) * len * .8 + .2, -Math.sin(a) * len * .5], w: layer ? .5 : .66, life: .82 - k * .12, at: .05 + (1 - k) * .07 + layer * .03, misc: [-s * .42, 7, 0, 0], step: 20, bias: .5 });
    }
    for (let i = 0; i < 5; i++) this.add(INK.FLAME, 'fire', { x: x + this.span(-.35, .35), y: .8 + i * .75, z: z - .3, vy: 3.4, size: 1.45 - i * .16, grow: [.6, 1.15], life: .5 + i * .05, at: i * .025, step: 18 });
    for (let i = 0; i < 16; i++) { const a = this.rnd() * TAU, d = r * this.span(.2, .95); this.add(INK.SHARD, 'fire', { x: x + Math.sin(a) * d, y: this.span(.1, .6), z: z + Math.cos(a) * d, vy: this.span(2.2, 4.4), vx: this.span(-.7, .7), vz: this.span(-.7, .7), w: .07, h: .5, along: true, life: this.span(.6, 1.05), at: .22 + this.rnd() * .3 }); }
    return true;
  }
  thunder(x, z, targets, range) {
    if (this.reduce()) return false;
    this.dim(.68, .5, .5);
    this.ring('volt', x, z, range * .5, { life: .5 }); this.crack('volt', x, z, 2.4, { n: 8 });
    const spots = targets.map((t) => ({ x: t.x, z: t.z, main: true }));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4, d = range * this.span(.3, .55), s = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (this.open?.(s.x, s.z) ?? true) spots.push(s); }
    spots.slice(0, 11).forEach((s, i) => {
      const at = s.main ? i * .055 : .1 + (i - targets.length) * .05, big = s.main ? 1.25 : .8;
      this.bolt('volt', [s.x + this.span(-1, 1), 9, s.z - 3.2], [s.x, .1, s.z], { w: 1.5 * big, thick: .2, life: .42, at, n: 9 });
      if (s.main) this.bolt('volt', [s.x + this.span(-2, 2), 9, s.z - 3.2], [s.x, .1, s.z], { w: 2, thick: .07, life: .34, at: at + .05, n: 7 });
      this.star('volt', s.x, .7, s.z, 1.7 * big, { at, life: .26, n: 13 }); this.ring('volt', s.x, s.z, 1.7 * big, { at, life: .42 }); this.crack('volt', s.x, s.z, 1.7 * big, { at, n: 7 });
      this.sparks('volt', s.x, .5, s.z, s.main ? 8 : 4, 8, { at }); if (s.main) this.haze('volt', s.x, .3, s.z, 3, 1, { at: at + .08 });
    });
    return true;
  }
  tide(x, z, dir, len, w) {
    if (this.reduce()) return false;
    this.dim(.6, .5, .45);
    const R = { x: dir.z, z: -dir.x }, v = len * 1.7;
    // 後浪先畫、主浪在前；兩道寬度都貼合實際傷害寬度。
    for (const [d0, wide, tall, at, n] of [[1.5, .86, 3.1, 0, 4], [.7, 1.08, 3.9, .05, 5]]) {
      const W = w * wide / 2 * 1.12;
      this.add(INK.CREST, 'water', { x: x + dir.x * d0, y: tall / 2 - .1, z: z + dir.z * d0, vx: dir.x * v, vz: dir.z * v, drag: 1.5, w: W, h: tall / 2, life: .95, at, misc: [n, W / (tall / 2) / 2, 0, 0], bias: 1.2 });
    }
    for (let i = 0; i < 9; i++) { const d = len * this.span(.15, 1), u = this.span(-.55, .55) * w; this.add(INK.SPLASH, 'water', { x: x + dir.x * d + R.x * u, y: .7, z: z + dir.z * d + R.z * u, w: this.span(.7, 1), h: this.span(.7, 1), life: .55, at: .12 + d / len * .4, misc: [5, 0, 0, 0], bias: 1.1 }); }
    for (let i = 0; i < 3; i++) this.ring('water', x + dir.x * len * (.25 + i * .3), z + dir.z * len * (.25 + i * .3), w * .6, { at: .08 + i * .13, life: .6, thick: .18 });
    this.sparks('water', x + dir.x * 2, 1, z + dir.z * 2, 14, 9, { dir, cone: .9, up: 1.2, at: .1 });
    return true;
  }
}
