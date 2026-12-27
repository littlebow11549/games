// 疊加發光特效（與無盡之戰 ink-fx.js 同源，多了勇氣色盤與直立面向 WALL）：所有招式都用加色混合，共用一個 InstancedMesh（一次 draw call）。
// 每個元件只是一筆資料（造型、位置、壽命、色盤），造型由片段著色器畫出，不需下載圖檔。
// 輪廓靠「深色暈邊 → 飽和本色 → 白熱芯」的能量階梯撐住；亮色地板會把加色光洗白，
// 因此技能與大招爆發時先壓暗場景（dim），再疊上光。
import * as THREE from '../../vendor/three/three.module.min.js';

export const GLOW = { FLAME: 0, SMOKE: 1, STAR: 2, SHARD: 3, FEATHER: 4, BOLT: 5, RING: 6, CRACK: 7, SLASH: 8, LANCE: 9, SPLASH: 10, TAIL: 11, SIGIL: 12, CREST: 13, BEAM: 14, POOL: 15, HIT: 16 };
const MODE = { FACE: 0, FLOOR: 1, AXIS: 2, WALL: 3 };
const FLOOR_LOOK = new Set([GLOW.RING, GLOW.CRACK, GLOW.SIGIL, GLOW.POOL]);
const CAP = 480, TAU = Math.PI * 2;

// 墨線、暗部、中間色、亮部。白芯共用。
const PALETTES = {
  courage: ['#3a1200', '#e04a00', '#ff9a1c', '#ffe07a'],
  ki: ['#062408', '#159a34', '#74e63c', '#f2ffa8'],
  fire: ['#2a0610', '#d81400', '#ff4a00', '#ff9c14'],
  volt: ['#120a40', '#3418f0', '#4a6cff', '#8ccaff'],
  water: ['#03183a', '#0757b4', '#16aee8', '#a8f7ff'],
  jade: ['#032c28', '#0a8a68', '#2ee6a2', '#d0ffdc'],
  light: ['#472208', '#cb8214', '#ffca48', '#fff2b4'],
  earth: ['#23140b', '#7c4a20', '#dc9c3a', '#ffe3a4'],
  rose: ['#2c0318', '#d8125e', '#ff4c94', '#ffc2dc'],
  night: ['#160433', '#6a16d8', '#a04cff', '#e0a8ff'],
  snow: ['#0c1a52', '#3a74e8', '#9cd2ff', '#ffffff'],
  frost: ['#04163c', '#1668e0', '#4cc4ff', '#dcf8ff'],
  foe: ['#22051a', '#8e0e3e', '#ff2f5c', '#ffb49c'],
  venom: ['#141c02', '#4c7400', '#96cc08', '#ecff96'],
};
const PAL = Object.fromEntries(Object.keys(PALETTES).map((k, i) => [k, i]));
/** 加色混合：畫面 = 背景 + 光。 */
export const ADD = Object.freeze({
  transparent: true, depthWrite: false, premultipliedAlpha: true,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
});

let noiseMap;
/** 128² 可拼接雜訊：R 雲狀、G 脊線、B 細碎。 */
export function noise() {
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

let sheet;
function hitSheet() {
  if (sheet) return sheet;
  sheet = new THREE.Texture(); // 圖檔到齊前是空的，加色下等於看不見
  if (typeof document !== 'undefined') {
    const img = new Image(); img.onload = () => { sheet.image = img; sheet.needsUpdate = true; };
    img.src = new URL('../../assets/runtime/pic/fx/brave_guy_fx02_glow_hits_6x5.webp', import.meta.url).href;
  }
  sheet.minFilter = sheet.magFilter = THREE.LinearFilter; sheet.generateMipmaps = false;
  return sheet;
}

const VERTEX = /* glsl */`
  attribute vec4 iPos;   // xyz、旋轉
  attribute vec4 iDir;   // 方向或軸向、傾斜
  attribute vec4 iForm;  // 寬、高、模式、貼近鏡頭的深度偏移
  attribute vec4 iLook;  // 造型、進度、亂數、色盤
  attribute vec4 iMisc;
  uniform vec3 pal[${Object.keys(PALETTES).length * 4}];
  varying vec2 q; varying float high;
  flat varying vec4 look, misc;
  flat varying vec3 c0, c1, c2, c3;
  void main() {
    q = position.xy; look = iLook; misc = iMisc;
    int k = int(iLook.w + .5) * 4;
    c0 = pal[k]; c1 = pal[k+1]; c2 = pal[k+2]; c3 = pal[k+3];
    // 爆擊貼圖貼近鏡頭時淡掉，才不會整片蓋住主角。
    if (iLook.x > 15.5) misc.y *= smoothstep(4., 10., distance(cameraPosition, iPos.xyz) - iForm.x*.5);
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
    } else if (iForm.z > 2.5) { // 直立圓面，正對 iDir
      vec3 F = normalize(vec3(iDir.x, 0., iDir.z) + vec3(0., 0., 1e-5));
      world = iPos.xyz + vec3(F.z, 0., -F.x)*q.x*iForm.x + vec3(0., q.y*iForm.y, 0.);
    } else {
      vec3 side = cross(iDir.xyz, cameraPosition - iPos.xyz);
      side /= max(1e-4, length(side));
      world = iPos.xyz + iDir.xyz*(q.y*.5+.5) + side*q.x*iForm.x;
    }
    high = world.y;
    // 立起來的特效越高越往鏡頭提前，才不會被後方高牆切成一條。
    float lift = iForm.z > 1.5 && iForm.z < 2.5 ? max(0., world.y - 1.8)*1.6 : 0.;
    vec4 v = viewMatrix * vec4(world, 1.);
    gl_Position = projectionMatrix * v;
    vec4 near = projectionMatrix * vec4(v.xyz * (1. - min(iForm.w + lift, length(v.xyz)*.6) / max(1., length(v.xyz))), 1.);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }`;

const FRAGMENT = /* glsl */`
  precision highp float;
  uniform sampler2D tex, hits;
  uniform float gain;
  varying vec2 q; varying float high;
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
  // 細線：d 為距離、w 為半寬；不足一個像素時改以亮度淡出，避免斷線與閃爍。
  float hair(float d, float w, float px) { float k = max(w, px*.7); return (1.-smoothstep(k*.3, k, abs(d))) * min(1., .45 + w/k*.55); }
  // 流線：沿 along 拉長的細絲，across 每單位約 n 條。
  float strands(vec2 st, float n) { float a_ = texture2D(tex, vec2(st.x, st.y*n*.055)).g, b_ = texture2D(tex, vec2(st.x*1.7+.37, st.y*n*.11)).r; return smoothstep(.52, .8, a_*.62+b_*.42); }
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
      float px = fwidth(h), body = smoothstep(0., .3, h), lick = strands(vec2(q.y*.3 - p*.9 + sd, q.x*1.3 + (n-.5)*1.6 + sd*3.), 5.);
      o = vec4((c1*.42*body + c2*.3*body*(.25+lick) + c3*.5*body*lick*smoothstep(.12, .4, h) + (c2+c3)*.36*hair(h-.03, .035, px) + (c3+.3)*.45*smoothstep(.42, .75, h)*lick + c1*.22*exp(min(0., h)*6.)*step(h, 0.))*(1.-p*.35), 0.);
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
      float id = mod(i, n), len = mix(.35, .98, hash(id+sd*31.))*ease(p*5.), px = fwidth(r), side = f*PI/n*r;
      float w = (.006 + .022*pow(hash(id*3.+sd), 2.))*pow(max(0., 1.-r/max(.02, len)), .7), gap = smoothstep(.3, 1., p)*len;
      float l = r < len ? hair(side, w, px)*smoothstep(gap*.6, gap+.02, r) : 0., core = exp(-r*r*70.)*(1.-smoothstep(.15, .7, p)), g = exp(-r*5.5)*(1.-p);
      o = vec4((c2*.5+c3*.55+.12)*l*(1.-p*.6) + (c3*.6+.55)*core + c1*.55*g + c2*.18*g, 0.);
    } else if (type == 3) { // 碎片
      float u = q.y*.5+.5, w = .3*smoothstep(0., .8, u)*(1.-smoothstep(.86, 1., u)), px = fwidth(q.x);
      o = vec4(((c2*.45+c3*.55+.2)*hair(q.x, w, px) + c1*.5*exp(-abs(q.x)*4.)*u)*(1.-p*p)*smoothstep(0., .25, u), 0.);
    } else if (type == 4) { // 火羽／火舌
      float u = q.y*.5+.5, v = q.x - misc.x*sin(u*PI*.9), px = fwidth(q.x), n = texture2D(tex, vec2(q.x*.22+sd, u*.8 - p*1.1 + sd)).r;
      float W = pow(max(0., sin(PI*pow(u, .62))), .8)*.66 + .001, k = abs(v)/W;
      float b = u*misc.y*1.1 - k*.55*(1.2-u), barb = strands(vec2(k*.12 + sd, b), 9.), split = 1.-smoothstep(.1, .3, k)*step(hash(floor(b*2.6)+sd*9.), .22);
      float h = 1. - k - n*.35, gone = smoothstep(.3, 1., p + (u-.5)*-.35)*1.5, live = smoothstep(gone-.12, gone, 1.2-n-.25*k), in_ = smoothstep(0., .1, h);
      float quill = hair(v, .035*(1.-u)+.008, px)*smoothstep(.0, .08, u)*(1.-smoothstep(.88, 1., u));
      o = vec4((c1*.3*in_*split + (c2*.6+c3*.2)*barb*split*in_ + (c3*.6+.35)*quill + c3*.45*hair(h-.03, .05, fwidth(h)) + c1*.16*exp(min(0., h)*5.)*step(h, 0.))*live*(1.-p*p*.6), 0.);
    } else if (type == 5) { // 電弧：髮絲粗細的主弧、兩條游絲、五根帶折角的分岔
      float u = q.y*.5+.5, fr = floor(misc.w), S = fr*13.+sd*50., N = misc.x, pin = min(1., min(u, 1.-u)*6.);
      float px = fwidth(q.x), W = max(misc.y*.2, px*.75), fade = 1.-smoothstep(.45, 1., p);
      float path = zig(u, N, S)*.78 + zig(u, N*2.6, S+31.)*.3 + zig(u, N*7., S+67.)*.12, X = path*pin;
      float d = abs(q.x-X), core = 1.-smoothstep(W*.35, W, d), thin = 0., halo = exp(-d/(misc.y*.62));
      for (int i = 0; i < 2; i++) {
        float k = float(i), sg = k*2.-1., y = X + sg*(.1+.16*abs(zig(u, 3., S+k*9.)))*pin + zig(u, N*3.2, S+k*17.+5.)*.3*pin;
        float gate = smoothstep(.35, .6, texture2D(tex, vec2(u*1.3+k*.4+sd, fr*.17)).r + .12), e = abs(q.x-y), w = max(W*.42, px*.6);
        thin = max(thin, (1.-smoothstep(w*.3, w, e))*gate*.75); halo += .3*gate*exp(-e/(misc.y*.3));
      }
      for (int i = 0; i < 5; i++) {
        float k = float(i), b = .08 + .17*k + .1*hash(fr+k*3.+sd), L = .16+.16*hash(fr*2.+k+sd), t = (u-b)/L, sg = mod(k, 2.)*2.-1.;
        if (t > 0. && t < 1.) {
          float bp = min(1., min(b, 1.-b)*6.), root = (zig(b, N, S)*.78 + zig(b, N*2.6, S+31.)*.3)*bp;
          float x = root + sg*t*(.35+.4*hash(k+fr)) + zig(t, 5., S+k*7.)*.2 + zig(t, 13., S+k*11.)*.07, w = max(W*.6*(1.-t), px*.55), e = abs(q.x-x);
          thin = max(thin, (1.-smoothstep(w*.3, w, e))*(1.-t*.55)); halo += .3*(1.-t)*exp(-e/(misc.y*.3));
        }
      }
      o = vec4((c1*.62*min(1.3, halo) + (c2*.55+c3*.4)*max(core, thin) + vec3(.8, .88, 1.)*.75*core)*fade, 0.);
      o *= (1.-smoothstep(.8, .98, abs(q.x)))*(misc.z > .5 ? smoothstep(0., .22, u) : 1.); // 從天而降時源頭淡入
    } else if (type == 6) { // 地面衝擊波：毛筆邊
      float R = mix(.2, .9, ease(p*1.15)), n = texture2D(tex, vec2(a/PI*1.5 + sd, r*.5 - p*.6)).r, m = texture2D(tex, vec2(a/PI*4. + sd, .3)).g;
      if (misc.y > .5) { // 電環：細折線繞圈
        float t = a/(2.*PI)+.5, f = floor(p*10.), px = fwidth(r), W = max(.0055, px*.8), seam = min(1., min(t, 1.-t)*18.), l = 0., g = 0.;
        for (int i = 0; i < 3; i++) { float k = float(i), e = abs(r - R - (zig(t, 26.+k*9., f*7.+k*13.+sd*40.)*.13 + zig(t, 71., f*3.+k*5.+sd*9.)*.05)*seam), on = k < .5 ? 1. : smoothstep(.4, .6, texture2D(tex, vec2(t*2.+k*.3, f*.13+sd)).r+.08); l = max(l, (1.-smoothstep(W*.3, W*(k < .5 ? 1. : .7), e))*on*(1.-k*.25)); g += on*exp(-e*(k < .5 ? 22. : 40.))*.6; }
        gl_FragColor = vec4((c1*.55*g + (c2*.55+c3*.4+vec3(.45))*l)*(1.-p*p)*edge*gain, 0.); return;
      }
      // 前緣一條細線，後方拖三到五道被氣流扯開的游絲
      float T = misc.x*(1.7-ease(p)*.9), px = fwidth(r), d = R - r + (n-.5)*.05, back = clamp(d/T, 0., 1.), in_ = step(0., d)*(1.-back);
      float line = hair(d, .009, px)*(.55+.6*m), second = hair(d - T*.22 - (m-.5)*.05, .005, px)*smoothstep(.35, .6, n);
      float st = strands(vec2(a/PI*.9 + sd - p*.15, d/T*1.6 + n*.7), 6.)*in_;
      float keep = 1.-smoothstep(.3, 1., p*(.7+n*.6));
      float gust = smoothstep(.42, .72, n*.6+m*.45);
      o = vec4((c1*.09*in_*in_*gust + (c2*.7+c3*.2)*st*in_*(.12+gust) + (c2*.5+c3*.6+.08)*line*(.35+.65*gust) + c3*.6*second + c1*.28*exp(-abs(d)*20.)*(.4+.6*gust))*keep, 0.);
    } else if (type == 7) { // 裂地：裂縫先亮後冷卻
      float n = misc.x, k = (a/(2.*PI)+.5)*n + texture2D(tex, vec2(r*.7+sd, a*.16)).r*.55, i = floor(k), f = (fract(k)-.5)/n*2.*PI*r;
      float L = mix(.5, .98, hash(mod(i, n)+sd*17.))*ease(p*7.), W = misc.y*.42*(1.-r/max(.02, L))*(.35+.65*smoothstep(0., .25, r));
      float jag = (texture2D(tex, vec2(r*2.3+i*.37, sd)).b-.5)*.13*r;
      float h = r < L ? 1. - abs(f+jag)/max(.004, W) : -1.;
      float pit = (misc.y*.6*ease(p*8.) - r + (texture2D(tex, vec2(a*.32, sd)).b-.5)*.1)*6.;
      h = max(h, pit);
      float heat = 1.-smoothstep(.02, .95, p + r*.18);
      o = vec4((c1*.7*smoothstep(0., .3, h) + c2*.6*smoothstep(.2, .55, h)*heat + (c3+.25)*.7*smoothstep(.45, .85, h)*heat*heat) * heat * (1.-smoothstep(L*.55, L*.9, r)) + c1*heat*.22*exp(-r*2.6), 0.);
    } else if (type == 8) { // 斬擊：外緣最亮，內側沿刀路撕裂
      float arc = misc.x, sg = misc.y, t = (a*sg + arc*.5)/arc;
      float head = ease(p*2.6)*1.04, tail = smoothstep(.3, 1., p)*1.02;
      if (t > -.02 && t < 1.02 && r > .12) {
        float s = clamp((t-tail)/max(.02, head-tail), 0., 1.);
        float taper = pow(s, .85)*smoothstep(0., .09, 1.-s)*step(tail, t)*step(t, head);
        float out_ = .93 - .05*(1.-s), T = (.2+.42*misc.z)*taper + .001;
        float d = out_ - r, v = d/T, px = fwidth(r);
        float st = strands(vec2(t*.32*arc - p*.4 + sd, v*1.5 + sd*4.), 6.5), tear = texture2D(tex, vec2(t*.5*arc + sd, .3+v*.2)).r;
        float in_ = step(0., d)*max(0., 1.-v*(.75+tear*.6))*smoothstep(0., .02, taper);
        float line = hair(d, .011*taper+.002, px), second = hair(d - T*.16 - (tear-.5)*.04, .005, px)*smoothstep(.3, .55, tear), live = 1.-p*p;
        o = vec4((c1*.42*in_*in_ + (c2*.65+c3*.22)*st*in_ + (c3*.75+.15)*line*smoothstep(0., .15, taper) + c3*.7*second*in_ + c1*.4*exp(-abs(d)*24.)*smoothstep(0., .2, taper))*live, 0.);
      }
    } else if (type == 9) { // 突刺：槍形光錐
      float u = q.y*.5+.5, n = texture2D(tex, vec2(q.x*.5+sd, u*.7 - p*1.6)).r;
      float hd = ease(p*3.2), tl = smoothstep(.28, 1., p);
      float s = (u-tl)/max(.02, hd-tl);
      float W = s > 0. && s < 1. ? .8*pow(s, .8)*pow(max(0., 1.-s), .5)*1.55 : 0., px = fwidth(q.x);
      if (W > .01) {
        float v = q.x/W, st = strands(vec2(u*.45 - p*1.1 + sd, v*1.2 + (n-.5)*.7 + sd*5.), 6.), in_ = max(0., 1.-abs(v)-n*.2);
        o = vec4((c1*.42*in_ + (c2*.6+c3*.25)*st*in_ + (c3*.7+.45)*hair(q.x + zig(u, 11., floor(p*14.)+sd*40.)*.07, .045*W+.006, px) + c3*.5*hair(abs(v)-.62-n*.25, .05, fwidth(v))*s)*(1.-p*p), 0.);
      }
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
    } else if (type == 11) { // 狐尾：細根、豐中段、尖梢內捲，毛流順著尾身
      float u = q.y*.5+.5, wag = sin(p*5.+misc.x)*.06, cx = misc.y*(.95*u*u - 1.25*pow(u, 4.) + wag*u*2.) + sin(u*5.+misc.x)*.05*u;
      float W = .56*pow(u, .75)*pow(max(0., 1.-u), .8)*1.7*smoothstep(0., .3, p*4.5-u*.8) + .001, v = (q.x-cx)/W;
      float fur = texture2D(tex, vec2(v*.42 + u*.25 + sd, u*.38 - p*.35)).g, fine = texture2D(tex, vec2(v*1.1 + sd*3., u*.6 - p*.5)).b;
      float h = 1. - abs(v) - (1.-fur)*.5*(.35+u) - fine*.12;
      h -= smoothstep(.5, 1., p)*(1.1*(1.-fur)+.5);
      float body = smoothstep(0., .12, h), rim = hair(h-.03, .04, fwidth(h)), strand = strands(vec2(u*.4 - p*.35 + sd, v*1.3 + u*.5), 6.);
      o = vec4((c1*.24 + (c2*.5+c3*.2)*strand + (c3+.2)*.4*smoothstep(.62, .95, u)*strand)*body + (c2*.3+c3*.6)*rim*(1.-smoothstep(.6, 1., p)) + c1*.2*exp(min(0., h)*4.)*step(h, 0.)*u*(1.-u)*3.*(1.-p), 0.);
    } else if (type == 14) { // 光束：平直光柱，芯細邊柔，內有上行流線
      // misc.x 為頂端消散段佔全長的比例：中央最高、兩側漸低，再被上行氣流扯成細絲。
      float u = q.y*.5+.5, grow = ease(p*5.), tip = misc.x > 0. ? misc.x : .16, e = 1.-u/max(.02, grow);
      float wisp = texture2D(tex, vec2(q.x*1.5+sd*3., u*.16 - p*.55)).r, fine = texture2D(tex, vec2(q.x*3.1+sd, u*.3 - p*.8)).g;
      float top = clamp((e/tip - abs(q.x)*.7 - (wisp*.7+fine*.35)*.55)/.75, 0., 1.), ends = top*top*(3.-2.*top);
      float thin = (1.-smoothstep(.3, 1., p)*.85)*mix(.3, 1., pow(clamp(e/tip, 0., 1.), .7)), fray = smoothstep(.38, .7, wisp*.55+fine*.5)*(1.-top)*smoothstep(0., .3, e/tip)*pow(max(0., 1.-abs(q.x)*1.5), 2.)*smoothstep(.15, .5, u), foot = smoothstep(0., .1, u - q.x*q.x*.25);
      float x = abs(q.x)/thin, st = texture2D(tex, vec2(q.x*.8+sd, u*.22 - p*.9)).g, W = .3;
      float l = (1.-smoothstep(W*.12, W*.34, x)), b = 1.-smoothstep(W*.5, W*1.5, x), g = exp(-x*5.)*(1.-smoothstep(.55, 1., abs(q.x)));
      o = vec4(((c1*.55*g + c2*.4*b*(.4+st) + (c3*.5+.4)*l + c3*.45*smoothstep(.62, .8, st)*g)*ends*foot + (c1*.4+c2*.45)*fray)*(1.-p*p), 0.);
    } else if (type == 12) { // 聖印：misc.y 0 玫瑰窗、1 狐火渦紋、2 夜月、3 火羽、4 雷鼓、5 浪環、6 龜甲
      float t = max(1., misc.x), open = ease(p*3.*t), R = r/max(.05, open), A = a + p*1.1*t, px = fwidth(r)*1.1, l = 0.;
      #define LN(d, w) (1.-smoothstep((w)*.35, max(w, px), abs(d)))
      l = max(LN(R-.92, .013), LN(R-.86, .006)*.6);
      if (misc.y < .5) {
        float k = mod(A, PI/4.)-PI/8., k2 = mod(A+PI/8., PI/4.)-PI/8.;
        l = max(l, LN(length(vec2(R*cos(k)-.6, R*sin(k)))-.235, .009)); l = max(l, LN(length(vec2(R*cos(k2)-.38, R*sin(k2)))-.15, .007)*.8);
        l = max(l, LN(R-.2, .01)); l = max(l, (1.-smoothstep(0., .03, abs(k2)*R+abs(R-.79)*.45-.018)));
        l = max(l, LN(R*sin(mod(A, PI/24.)-PI/48.), .006)*step(.875, R)*step(R, .915)*.8);
      } else if (misc.y < 1.5) {
        for (int i = 0; i < 2; i++) { float sg = float(i)*2.-1., k = mod(A*sg + R*2.7 + float(i)*.3, PI*2./9.)-PI/9.; l = max(l, LN(k*R, .012*(1.-R)+.007)*smoothstep(.26, .34, R)*step(R, .86)*(i == 0 ? 1. : .5)); }
        float f = mod(A+.2, PI*2./9.)-PI/9.; l = max(l, 1.-smoothstep(0., .035, abs(f)*R*(1.+max(0., R-.74)*9.)+abs(R-.75)*.4-.03)); l = max(l, LN(R-.28, .009));
      } else if (misc.y > 5.5) { // 旋龜：甲片與六角環
        float k = mod(A, PI/3.)-PI/6., k2 = mod(A+PI/6., PI/3.)-PI/6., hx = R*cos(k), hx2 = R*cos(k2);
        l = max(l, LN(hx-.26, .012)*step(R, .31)); l = max(l, LN(hx2-.58, .01)*step(R, .68)); l = max(l, LN(R*sin(k2), .009)*step(.29, R)*step(R, .6));
        float t12 = mod(A, PI/6.)-PI/12.; l = max(l, LN(max(abs(R-.76)-.055, abs(t12)*R-.15), .008)); l = max(l, LN(max(abs(R-.76)-.03, abs(t12)*R-.11), .005)*.6);
      } else if (misc.y > 4.5) { // 文鰩：浪頭環與鰭骨
        float u = fract(A/(PI/6.)), w1 = .7+.1*pow(u, 1.6), w2 = .6+.07*pow(fract(u+.5), 1.6);
        l = max(l, LN(R-w1, .01)); l = max(l, LN(R-w2, .007)*.75); l = max(l, LN(length(vec2((u-.93)*.42*R, R-.8))-.022, .007));
        float k = abs(mod(A, PI*2./3.)-PI/3.); for (int i = 0; i < 4; i++) l = max(l, LN(sin(k-.12-float(i)*.17-R*.35)*R, .007)*step(.2, R)*step(R, .5-float(i)*.05)*(1.-float(i)*.15)); l = max(l, LN(R-.2, .009));
      } else if (misc.y > 3.5) { // 夔：雷鼓鼓邊與回折雷紋
        float t8 = fract(A/(PI/4.)), z8 = abs(fract(A/(PI/8.))-.5)*2.; l = max(l, LN(R-.6-.12*step(.5, fract(A/(PI/8.)))*z8-.05*z8, .01)); l = max(l, LN(R-.46-.1*z8, .008)*.8);
        l = max(l, 1.-smoothstep(.018, .026, length(vec2((t8-.5)*PI/4.*R, R-.8)))); l = max(l, LN(length(vec2((t8-.5)*PI/4.*R, R-.8))-.04, .006)); l = max(l, LN(R-.74, .008)); l = max(l, LN(R-.3, .01));
        float k = mod(A, PI/2.)-PI/4.; l = max(l, LN(k*R-.05*sign(fract(R*7.)-.5)*step(.06, abs(fract(R*7.)-.5)), .008)*step(.3, R)*step(R, .46));
      } else if (misc.y > 2.5) { // 畢方：火羽環與雙層翎羽
        for (int i = 0; i < 2; i++) { float n_ = PI/6., k = mod(A + float(i)*n_*.5 + (R-.6)*(i == 0 ? 1.1 : -1.1), n_)-n_*.5, s_ = clamp((R-(i == 0 ? .5 : .28))/(i == 0 ? .33 : .27), 0., 1.), w_ = .085*sin(PI*pow(s_, .7))*(i == 0 ? 1. : .62), on_ = step(.001, s_)*step(s_, .999);
          l = max(l, LN(abs(k*R)-w_, .008)*on_*(i == 0 ? 1. : .8)); l = max(l, LN(k*R, .006)*on_*.9); l = max(l, LN(abs(k*R)-(fract(s_*6.)*.05), .005)*on_*step(abs(k*R), w_)*.55); }
        l = max(l, LN(R-.24, .01));
      } else {
        float k = mod(A, PI/3.)-PI/6.; vec2 m = vec2(R*cos(k)-.62, R*sin(k));
        float M = max(length(m)-.15, .125-length(m-vec2(.055, 0.))); l = max(l, max(LN(M, .008), step(M, 0.)*.16)); l = max(l, LN(R-.4-.035*cos(A*12.), .008)); l = max(l, LN(R-.7-.05*cos(A*6.), .006)*.7);
      }
      #undef LN
      float keep = open*(1.-smoothstep(1.-.35/t, 1., p))*step(R, 1.), sweep = .55+.45*pow(.5+.5*cos(A*2.-p*t*7.), 3.);
      o = vec4(((c1*.5+c2*.5)*l*sweep + (c3*.5+.2)*l*l*sweep*(1.-min(.65, (t-1.)*.3)) + c1*.1*smoothstep(.2, .92, R)*step(R, .92))*keep, 0.);
    } else if (type == 15) { // 毒池：不規則細邊、內側流紋、逐個脹破的泡
      vec2 dir = q/max(r, .001); float px = fwidth(r), n = texture2D(tex, dir*.17 + sd).r, m = texture2D(tex, q*.42 + vec2(sd, p*.5)).g;
      float open = ease(p*7.)*(1.-smoothstep(.7, 1., p)*.35), rim = (.72 + (n-.45)*.42)*open, h = rim - r, in_ = smoothstep(0., .03, h);
      float l = hair(h-.012, .011, px)*(.5+.5*m) + hair(h-.075-(m-.5)*.05, .005, px)*smoothstep(.45, .7, m)*.7, g = 0.;
      for (int i = 0; i < 6; i++) {
        float k = float(i), t = p*(3.+hash(k+sd)*2.) + hash(k*3.+sd*7.), c = floor(t), f = fract(t), s = c*7.+k*3.+sd*11., b = hash(s)*2.*PI, d = length(q - vec2(cos(b), sin(b))*rim*(.15+.62*hash(s+1.)));
        float R = (.03+.075*hash(s+2.))*sqrt(f), pop = 1.-smoothstep(.75, 1., f); l += hair(d-R, .006, px)*pop; g += exp(-d*d*260.)*pop*.5;
      }
      float flow = smoothstep(.62, .8, texture2D(tex, q*.75 + vec2(n*.3 - p*.4, sd)).g);
      o = vec4(((c2*.6+c3*.45)*l + c1*.26*in_*m*m + c2*.2*flow*in_ + c3*.22*g + c1*.3*exp(-abs(h)*14.))*(1.-smoothstep(.65, 1., p)), 0.);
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
    if (type == 16) { // 爆擊貼圖：misc.x 為列，影格之間交疊播放
      float t = min(p*6., 5.999), i = floor(t); vec2 uv = clamp(q*.5+.5, .006, .994);
      vec2 at = vec2(uv.x, 4. - misc.x + uv.y), s = vec2(1./6., .2);
      vec3 a_ = texture2D(hits, (at + vec2(i, 0.))*s).rgb, b_ = texture2D(hits, (at + vec2(min(i+1., 5.), 0.))*s).rgb;
      float misc_ = 1.;
      vec3 e_ = mix(a_, b_, smoothstep(.35, 1., t-i));
      // misc.z 為 1 時依亮度換成色盤顏色，保留白芯與原本的火花細節。
      float l_ = clamp(max(e_.r, e_.g*.9 + e_.b*.3), 0., 1.);
      if (misc.z > .5) e_ = c1*1.1*smoothstep(0., .5, l_)*l_ + c2*.75*l_*l_ + (c3*.5+.12)*smoothstep(.82, 1., l_);
      misc_ = smoothstep(.02, .7, high); // 靠近地面淡掉，才不會被地板切成一條直線
      o = vec4(e_ * misc_ * misc.y * (1.-smoothstep(.82, 1., p)), 0.);
    }
    o *= edge;
    if (max(o.r, max(o.g, o.b)) < .008) discard;
    gl_FragColor = vec4(o.rgb * gain, 0.);
  }`;

const cubic = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class GlowFx {
  constructor(scene, reduce = () => false) {
    this.reduce = reduce; this.items = []; this.fields = []; this.seed = 1; this.clock = 0;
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
      uniforms: { gain: { value: 1 }, tex: { value: noise() }, hits: { value: hitSheet() }, pal: { value: pal } }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      ...ADD, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    }));
    this.mesh.name = 'GlowFx'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    scene.add(this.mesh);
    // 場景壓暗：蓋在場景與預警之上、特效之下，只在爆發瞬間出現。
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k; void main(){gl_FragColor=vec4(.012,.02,.05,k);}',
    }));
    this.shade.name = 'GlowShade'; this.shade.frustumCulled = false; this.shade.renderOrder = 5; this.shade.visible = false;
    this.dims = []; scene.add(this.shade);
    // 速度線：全畫面的放射細線，匯聚到 at 的投影點，每秒換 14 次。
    this.rays = new THREE.Mesh(this.shade.geometry, new THREE.ShaderMaterial({
      uniforms: { at: { value: new THREE.Vector3() }, k: { value: 0 }, beat: { value: 0 }, warm: { value: new THREE.Color() }, inner: { value: .4 }, flash: { value: 0 } }, ...ADD, depthTest: false, toneMapped: false,
      vertexShader: 'uniform vec3 at; varying vec2 d, e; void main(){ e = position.xy; vec4 c = projectionMatrix*viewMatrix*vec4(at,1.); vec2 m = clamp(c.xy/max(.01,c.w), -.7, .7); float asp = projectionMatrix[1][1]/projectionMatrix[0][0]; d = (position.xy - m)*vec2(asp,1.)/max(.62, min(asp,1.)); gl_Position = vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform float k, beat, inner, flash; uniform vec3 warm; varying vec2 d, e;
        float h(float n){ return fract(sin(n*91.7 + beat*13.1)*43758.5453); }
        float fan(float a, float n, float r, float w){ float u = a*n, i = floor(u), f = abs(fract(u)-.5), s = h(i+n), from = inner + s*.55, px = max(w*(.35+.65*h(i+7.)), fwidth(a)*n);
          // 針形：靠近中心收成尖，往畫面外變粗。
          float grow = smoothstep(from, from+.9, r); return step(.42, h(i+3.)) * (1.-smoothstep(px*grow*.5, px*grow+.004, f)) * smoothstep(from, from+.25, r); }
        void main(){ float r = length(d), a = atan(d.y, d.x)/6.2831853 + .5;
          float l = fan(a, 90., r, .16)*.8 + fan(a, 170., r, .12)*.5;
          float rim = pow(clamp(max(abs(e.x), abs(e.y)), 0., 1.), 3.); // 邊緣亮、中央幾乎不蓋人物
          gl_FragColor = vec4((warm*.75 + .2)*l*k + mix(vec3(1.,.36,.06), vec3(1.,.85,.55), flash*.4)*flash*(rim*.55 + .07), 0.); }`,
    }));
    this.rays.name = 'SpeedLines'; this.rays.frustumCulled = false; this.rays.renderOrder = 8; this.rays.visible = false; this.focus = null; this.flash = 0; scene.add(this.rays);
  }
  /** 壓暗場景：level 為最深程度，hold 秒後淡回。 */
  dim(level, hold = .12, fade = .3) { if (!this.reduce()) this.dims.push({ level, hold, fade, age: 0 }); }
  /** 速度線：at 為匯聚點（可為會動的物件），level 為亮度，hold 秒後淡出。 */
  speed(at, level, hold, o = {}) { if (!this.reduce()) this.focus = { at, level, hold, fade: o.fade ?? .22, age: 0, y: o.y ?? 1.2, tint: o.tint ?? '#ff9a1c', inner: o.inner ?? .42 }; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  span(a, b) { return a + (b - a) * this.rnd(); }

  /** 加入一個元件。at 為延遲秒數；axis 為軸向向量；grow 為 [起始, 結束] 倍率。 */
  add(type, pal, o) {
    if (this.items.length >= CAP) {
      // 額滿時讓碎光先退場；沒有碎光可退才放棄，投射物因此一定看得見。
      const i = type === GLOW.SHARD && !o.on ? -1 : this.items.findIndex((e) => e.type === GLOW.SHARD && !e.on);
      if (i < 0) return null;
      this.items.splice(i, 1);
    }
    const e = {
      type, pal: PAL[pal] ?? 0, mode: o.wall ? MODE.WALL : o.axis || o.along ? MODE.AXIS : o.face ? MODE.FACE : FLOOR_LOOK.has(type) || o.floor ? MODE.FLOOR : MODE.FACE,
      x: o.x, y: o.y ?? 1, z: o.z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
      dx: o.axis?.[0] ?? o.dir?.x ?? 0, dy: o.axis?.[1] ?? o.pitch ?? 0, dz: o.axis?.[2] ?? o.dir?.z ?? 1, tilt: o.tilt ?? 0,
      w: o.w ?? o.size ?? 1, h: o.h ?? o.size ?? 1, g0: o.grow?.[0] ?? 1, g1: o.grow?.[1] ?? 1, rot: o.rot ?? 0, spin: o.spin ?? 0,
      life: o.life ?? .4, age: -(o.at ?? 0), sd: o.seed ?? this.rnd(), m: o.misc ?? [0, 0, 0, 0], bias: o.bias ?? (FLOOR_LOOK.has(type) ? .05 : .7), step: o.step ?? 0, along: !!o.along,
      on: o.on ?? null, off: o.off ?? 0, hold: o.hold ?? null, orbit: o.orbit ?? null, turn: o.turn ?? 0,
    };
    // A socket is a live world-space point. Integrate the particle relative to it
    // so delayed charge sparks and short flashes follow turns within their lifetime.
    if (o.socket) {
      e.socket = o.socket;
      e.x -= e.socket.x; e.y -= e.socket.y; e.z -= e.socket.z;
    }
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
    const f0 = this.focus, u = this.rays.material.uniforms;
    if (f0) {
      f0.age += dt; const out = 1 - Math.max(0, f0.age - f0.hold) / f0.fade;
      u.at.value.set(f0.at.x, f0.y, f0.at.z); u.k.value = f0.level * Math.min(1, f0.age / .05) * Math.max(0, out); u.beat.value = Math.floor(this.clock * 14); u.warm.value.set(f0.tint); u.inner.value = f0.inner;
      if (out <= 0) this.focus = null;
    }
    this.flash *= Math.exp(-dt * 12); if (this.flash < .02) this.flash = 0;
    u.flash.value = this.flash; if (!this.focus) u.k.value = 0;
    this.rays.visible = !!this.focus || this.flash > 0;
    let n = 0;
    const { iPos, iDir, iForm, iLook, iMisc } = this.attr;
    this.fields = this.fields.filter((f) => {
      if (f.on?.gone || (f.age += dt) >= f.life) return false;
      for (f.next -= dt; f.next <= 0; f.next += f.every) f.emit(f);
      return true;
    });
    this.items = this.items.filter((e) => (e.age += dt) < e.life && !e.on?.gone);
    // 地面層先畫，其餘依加入順序疊上。
    for (const floor of [true, false]) for (const e of this.items) {
      if ((e.mode === MODE.FLOOR && FLOOR_LOOK.has(e.type)) !== floor || e.age < 0) continue;
      const p = e.age / e.life, k = Math.exp(-e.drag * dt);
      e.vx *= k; e.vz *= k; e.vy = e.vy * k - e.g * dt;
      if (e.on) this.follow(e, dt);
      e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rot += e.spin * dt;
      const s = e.g0 + (e.g1 - e.g0) * cubic(p * 1.6), i = n * 4;
      let { dx, dy, dz } = e, x = e.x, y = e.y, z = e.z;
      if (e.socket) { x += e.socket.x; y += e.socket.y; z += e.socket.z; }
      if (e.along) { const v = Math.hypot(e.vx, e.vy, e.vz) || 1, l = e.h * s * (1 - p * .5); dx = e.vx / v * l; dy = e.vy / v * l; dz = e.vz / v * l; x -= dx / 2; y -= dy / 2; z -= dz / 2; }
      const look = e.hold !== null ? e.hold + .04 * Math.sin(this.clock * 21 + e.sd * 9) : e.step ? Math.min(.999, Math.floor(e.age * e.step) / e.step / e.life + .5 / e.step / e.life) : p;
      iPos.array.set([x, y, z, e.rot], i); iDir.array.set([dx, dy, dz, e.tilt], i);
      iForm.array.set([e.w * s * (e.along ? 1 - p * .6 : 1), e.h * s, e.mode, e.bias], i); iLook.array.set([e.type, look, e.sd, e.pal], i);
      iMisc.array.set([e.m[0], e.m[1], e.m[2], e.type === GLOW.BOLT ? Math.floor(e.age * 20) : e.m[3]], i);
      n++;
    }
    this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n;
    if (n) for (const a of Object.values(this.attr)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  /** 跟著 on（{x,z,vx,vz,gone}）移動；orbit 為繞行，off 為沿行進方向的位移。 */
  follow(e, dt) {
    e.x = e.on.x; e.z = e.on.z;
    if (e.orbit) { const a = e.orbit.a + this.clock * e.orbit.w; e.x += Math.sin(a) * e.orbit.r; e.z += Math.cos(a) * e.orbit.r; }
    if (e.turn) { const c = Math.cos(e.turn * dt), s = Math.sin(e.turn * dt), x = e.dx; e.dx = x * c + e.dz * s; e.dz = e.dz * c - x * s; }
    if (e.off || e.mode === MODE.AXIS && !e.orbit) {
      const l = Math.hypot(e.on.vx, e.on.vz) || 1, fx = e.on.vx / l, fz = e.on.vz / l;
      e.x += fx * e.off; e.z += fz * e.off;
      if (e.mode !== MODE.FACE) { const k = e.mode === MODE.AXIS ? e.h : 1; e.dx = fx * k; e.dz = fz * k; }
    }
  }
  /** 持續特效：每 every 秒呼叫一次 emit，直到 life 結束或 on.gone。 */
  field(o) { const f = { age: 0, next: 0, every: .1, life: 1, on: null, ...o }; if (this.fields.length < 12) this.fields.push(f); return f; }
  clear() { this.items.length = this.fields.length = 0; this.dims.length = 0; this.focus = null; this.flash = 0; this.update(0); }

  // ---------- 共用組件 ----------
  sparks(pal, x, y, z, n, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir ? Math.atan2(o.dir.x, o.dir.z) + this.span(-1, 1) * (o.cone ?? .8) : i / n * TAU + this.span(-.3, .3), v = speed * this.span(.55, 1.15);
      this.add(GLOW.SHARD, pal, { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.12, .7) * speed * (o.up ?? .8), g: o.g ?? 13, drag: 2.2, w: this.span(.05, .1) * (o.scale ?? 1), h: this.span(.6, 1.1) * (o.scale ?? 1), along: true, life: this.span(.26, .46) * (o.time ?? 1), at: o.at });
    }
  }
  flames(pal, x, y, z, n, r, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + this.span(-.25, .25), v = r * this.span(2, 3.4);
      this.add(GLOW.FLAME, pal, { x: x + Math.sin(a) * r * .22, y: y + this.span(0, .35), z: z + Math.cos(a) * r * .22, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.6, 2.2) * (o.rise ?? 1), drag: 4, size: this.span(.62, 1) * (o.size ?? 1), grow: [.55, 1.25], life: this.span(.34, .56) * (o.time ?? 1), rot: this.span(-.35, .35), at: (o.at ?? 0) + this.span(0, .05), step: 18 });
    }
  }
  /** 餘燼光霧。 */
  haze(pal, x, y, z, n, r, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + this.span(-.4, .4), v = r * this.span(1.1, 1.9);
      this.add(GLOW.SMOKE, pal, { x: x + Math.sin(a) * r * .3, y: y + this.span(0, .2), z: z + Math.cos(a) * r * .3, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.5, 1.3), drag: 3.2, size: this.span(.5, .85) * (o.size ?? 1), grow: [.4, 1.2], life: this.span(.5, .8), at: (o.at ?? .05) + this.span(0, .06), step: 15 });
    }
  }
  star(pal, x, y, z, size, o = {}) { this.add(GLOW.STAR, pal, { x, y, z, size, grow: [.45, 1.1], life: o.life ?? .22, misc: [o.n ?? 11, 0, 0, 0], rot: this.span(0, TAU), at: o.at, socket: o.socket, bias: o.socket ? .04 : 1.4 }); }
  ring(pal, x, z, r, o = {}) { this.add(GLOW.RING, pal, { x, y: .07, z, size: r / .9, life: o.life ?? .45, misc: [o.thick ?? .24, pal === 'volt' ? 1 : 0, 0, 0], at: o.at }); }
  puff(pal, x, z, r) { this.star(pal, x, .7, z, Math.min(1.6, r * .7), { life: .22 }); this.ring(pal, x, z, r, { life: .32 }); this.sparks(pal, x, .5, z, 5, 5); }
  crack(pal, x, z, r, o = {}) { this.add(GLOW.CRACK, pal, { x, y: .06, z, size: r, life: o.life ?? 1.3, misc: [o.n ?? 9, Math.min(.085, .2 / r), 0, 0], at: o.at }); }
  bolt(pal, a, b, o = {}) { this.add(GLOW.BOLT, pal, { x: a[0], y: a[1], z: a[2], axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: o.w ?? .8, life: o.life ?? .3, misc: [o.n ?? 7, o.thick ?? .2, a[1] > 6 ? 1 : 0, 0], at: o.at, bias: 1 }); }
}
