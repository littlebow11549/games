// 疊加發光特效：所有招式都用加色混合，共用一個 InstancedMesh（一次 draw call）。
// 每個元件只是一筆資料（造型、位置、壽命、色盤），造型由片段著色器畫出，不需下載圖檔。
// 輪廓靠「深色暈邊 → 飽和本色 → 白熱芯」的能量階梯撐住；亮色地板會把加色光洗白，
// 因此技能與大招爆發時先壓暗場景（dim），再疊上光。
import * as THREE from 'three';

// EW-AUDIT.3.8C. No new shader path or stage binding for the r34 look.
export const battleLight = typeof location !== 'undefined' &&
  new URLSearchParams(location.search).get('look') === 'film' &&
  new URLSearchParams(location.search).get('battle') === '1';

export const INK = { FLAME: 0, SMOKE: 1, STAR: 2, SHARD: 3, FEATHER: 4, BOLT: 5, RING: 6, CRACK: 7, SLASH: 8, LANCE: 9, SPLASH: 10, TAIL: 11, SIGIL: 12, CREST: 13, BEAM: 14, POOL: 15 };
const MODE = { FACE: 0, FLOOR: 1, AXIS: 2 };
const FLOOR_LOOK = new Set([INK.RING, INK.CRACK, INK.SIGIL, INK.POOL]);
const CAP = 360, TAU = Math.PI * 2;

// 墨線、暗部、中間色、亮部。白芯共用。
const PALETTES = {
  fire: ['#2a0610', '#d81400', '#ff4a00', '#ff9c14'],
  volt: ['#120a40', '#3418f0', '#4a6cff', '#8ccaff'],
  water: ['#03183a', '#0757b4', '#16aee8', '#a8f7ff'],
  jade: ['#032c28', '#0a8a68', '#2ee6a2', '#d0ffdc'],
  light: ['#472208', '#cb8214', '#ffca48', '#fff2b4'],
  earth: ['#23140b', '#7c4a20', '#dc9c3a', '#ffe3a4'],
  rose: ['#2c0318', '#d8125e', '#ff4c94', '#ffc2dc'],
  night: ['#160433', '#6a16d8', '#a04cff', '#e0a8ff'],
  foe: ['#22051a', '#8e0e3e', '#ff2f5c', '#ffb49c'],
  venom: ['#141c02', '#4c7400', '#96cc08', '#ecff96'],
};
const PAL = Object.fromEntries(Object.keys(PALETTES).map((k, i) => [k, i]));
export const heroInk = { weiyan: 'fire', shenting: 'volt', hailan: 'water', baizhi: 'jade', yueli: 'light', shipo: 'earth' };

/** 角色代號或色盤名稱都可以。 */
export const inkPal = (id) => heroInk[id] ?? (id in PALETTES ? id : 'light');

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
    // 立起來的特效越高越往鏡頭提前，才不會被後方高牆切成一條。
    float lift = iForm.z > 1.5 ? max(0., world.y - 1.8)*1.6 : 0.;
    vec4 v = viewMatrix * vec4(world, 1.);
    gl_Position = projectionMatrix * v;
    vec4 near = projectionMatrix * vec4(v.xyz * (1. - min(iForm.w + lift, length(v.xyz)*.6) / max(1., length(v.xyz))), 1.);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }`;

const FRAGMENT = /* glsl */`
  precision highp float;
  uniform sampler2D tex;
  uniform sampler2D art0, art1, art2; // 守護獸法陣（隊伍三人各一張）：R 外圈、G 中圈、B 守護獸
  uniform float gain, calm;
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
  // 細線：d 為距離、w 為半寬；不足一個像素時改以亮度淡出，避免斷線與閃爍。
  float hair(float d, float w, float px) { float k = max(w, px*.7); return (1.-smoothstep(k*.3, k, abs(d))) * min(1., .45 + w/k*.55); }
  // 流線：沿 along 拉長的細絲，across 每單位約 n 條。
  float strands(vec2 st, float n) { float a_ = texture2D(tex, vec2(st.x, st.y*n*.055)).g, b_ = texture2D(tex, vec2(st.x*1.7+.37, st.y*n*.11)).r; return smoothstep(.52, .8, a_*.62+b_*.42); }
  float zig(float u, float n, float s) {
    float k = u*n, i = floor(k), f = k-i;
    return mix(hash(i+s)-.5, hash(i+1.+s)-.5, f);
  }
  vec4 inkArt(vec2 u, float b) { return misc.z < 1.5 ? texture2D(art0, u, b) : misc.z < 2.5 ? texture2D(art1, u, b) : texture2D(art2, u, b); }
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
      ${battleLight ? `
      // The drum starts at the inner boundary, never at the boss's feet.
      if (misc.z > 0.) R = mix(misc.z, .9, ease(p*1.15));
      ` : ''}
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
      ${battleLight ? `
      if (misc.z > 0.) {
        float border = hair(r - misc.z, .007, px) * (1.-p);
        o.rgb = (o.rgb + (.48*c3 + .4*c2)*border) * step(misc.z,r) * step(r,.9);
      }
      ` : ''}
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
      ${battleLight ? `
      // A moving white-hot edge, a feather split and a short ember tail.
      // Reuse the existing texture and calm value instead of drawing another ribbon.
      if (misc.w > .5) {
        float head = .11 + .96*ease(p*1.68), tail = max(0., head - misc.w*(1.-smoothstep(.4,.98,p)));
        float px = fwidth(r);
        if (t > tail && t < head && t < 1. && r > .45) {
          float u = (t-tail)/max(.001,head-tail);
          float taper = u*(1.-smoothstep(.78,1.,u))*smoothstep(.0,.08,1.-t);
          float d = .87 + .04*u - r;
          float streak = texture2D(tex, vec2(t*arc*.52-p*.45+sd,d*4.+sd)).g;
          float w = taper*misc.z;
          float core = hair(d,.004+.025*taper,px);
          float blade = 1.-smoothstep(.0,w*(.7+.5*streak)+.001,abs(d-.32*w));
          float split = hair(d-w*(.95+.18*streak),.012*taper,px)*smoothstep(.25,.73,streak);
          float heat = exp(-abs(d)*18.);
          vec3 ink = c1*.34*heat + (c2*.52+c3*.24)*blade + c3*.86*split + vec3(1.,.92,.7)*core;
          o = vec4(ink*smoothstep(.0,.19,taper)*(1.-smoothstep(.32,.93,p))*(.66+.34*calm),0.);
        }
      } else
      ` : ''}
      {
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
      if (misc.z > .5) { // 三層手繪法陣：外圈順轉、中圈逆轉、守護獸不轉；依序展開後一起收束
        float s = p*misc.x*.9, off = 1.-smoothstep(1.-.34/t, 1., p), solo = 1.-misc.w, o1 = ease(s*3.6), o2 = ease((s-.12)*3.2), o3 = clamp((s-.3)*2.4, 0., 1.);
        float w1 = s*.34 - (1.-o1)*2.2, w2 = -s*.5 + (1.-o2)*2.6; vec2 u = q*1.02;
        vec2 v1 = mat2(cos(w1), sin(w1), -sin(w1), cos(w1))*u/max(.05, o1), u1 = v1*.5+.5, u2 = mat2(cos(w2), sin(w2), -sin(w2), cos(w2))*u/max(.05, o2)*.5+.5, u3 = u*.5+.5;
        float in1 = step(max(abs(v1.x), abs(v1.y)), 1.), in2 = step(max(abs(u2.x-.5), abs(u2.y-.5)), .5)*step(.001, o2)*solo;
        float wipe = (1.-smoothstep(o3*1.2-.16, o3*1.2, r/.6))*solo, spark = exp(-pow((r/.6-o3*1.2+.08)*14., 2.))*step(o3, .99)*solo;
        // 衛星圓：十顆依序點亮，亮齊時整圈閃一次。
        float sn = 6.2831853/misc.y, k = floor(atan(v1.x, v1.y)/sn+.5), kd = length(v1-.875*vec2(sin(k*sn), cos(k*sn))), lit = s*1.9-.42-mod(k+misc.y, misc.y)*.7/misc.y;
        float moon = (1.-smoothstep(.055, .13, kd))*solo, on = smoothstep(0., .06, lit), pop = exp(-pow((lit-.05)*7., 2.));
        vec3 li = vec3(inkArt(u1, -.6).r*in1*mix(1., .3+.7*on, moon), inkArt(u2, -.6).g*in2, inkArt(u3, -.6).b*wipe);
        vec3 gl = vec3(inkArt(u1, 2.6).r*in1, inkArt(u2, 2.6).g*in2, inkArt(u3, 2.6).b*wipe*.7), wide = vec3(inkArt(u1, 4.8).r*in1, inkArt(u2, 4.8).g*in2, inkArt(u3, 4.8).b*wipe*.7);
        float run = .86 + .4*pow(.5+.5*cos(a*2.-s*5.), 5.), flash = 1.+1.2*exp(-pow((s-.74)*9., 2.)), all_ = max(li.x, max(li.y, li.z)), hot = smoothstep(.5, .95, all_);
        vec3 ink = c2*all_*.9 + mix(c3, vec3(1.), .55)*hot*.95 + c1*(gl.x+gl.y+gl.z)*.85 + c1*(wide.x+wide.y+wide.z)*.45 + c3*spark*(li.z+.25) + (c2*.5+c3*.5)*moon*pop*1.3;
        float ring3 = LN(r-.95, .012) + LN(r-.82, .005)*.8 + exp(-abs(r-.95)*26.)*.35; // 上浮光環只留圈線，不重畫整張圖
        ink = mix(ink, (c2*ring3 + mix(c3, vec3(1.), .4)*LN(r-.95, .006))*sin(min(1., p*1.05)*3.14159)*.62, misc.w);
        o = vec4(ink*run*mix(flash, 1., misc.w)*off*edge*calm, 0.);
        if (max(o.r, max(o.g, o.b)) < .008) discard;
        gl_FragColor = vec4(o.rgb*gain, 0.); return;
      }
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
    o *= edge;
    if (max(o.r, max(o.g, o.b)) < .008) discard;
    gl_FragColor = vec4(o.rgb * gain, 0.);
  }`;

/** 疊加特效為預設；網址加 ?fx=old 可切回舊特效對照。 */
export const inkOn = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('fx') !== 'old';
/** 舊呼叫端只給色碼時，挑最接近的色盤。 */
export function inkOfColor(c) {
  const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (hi - lo < 46) return b > r ? 'volt' : 'light';
  if (hi === r) return g > 150 ? 'light' : b > g ? 'foe' : 'fire';
  if (r > 150 && b === hi) return 'night';
  if (hi === g) return b > 190 ? 'water' : 'jade';
  return g > 165 ? 'water' : 'volt';
}

/** 守護獸法陣：每位角色的檔名與衛星圓數量。網址加 ?circle=old 切回程式畫的舊法陣。 */
export const CIRCLES = { weiyan: ['weiyan_v3', 10], shenting: ['shenting', 8], baizhi: ['baizhi', 9], yueli: ['yueli', 12], hailan: ['hailan', 12], shipo: ['shipo', 12] };
export const circleOn = (id) => {
  if (typeof location === 'undefined' || !CIRCLES[id]) return false;
  return new URLSearchParams(location.search).get('circle') !== 'old';
};

const cubic = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class InkFx {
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
      uniforms: { gain: { value: 1 }, tex: { value: noise() }, art0: { value: null }, art1: { value: null }, art2: { value: null }, calm: { value: 1 }, pal: { value: pal } }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
      ...ADD, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
    }));
    this.slots = [];
    this.mesh.name = 'InkFx'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
    scene.add(this.mesh);
    // 場景壓暗：蓋在場景與預警之上、特效之下，只在爆發瞬間出現。
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k; void main(){gl_FragColor=vec4(.012,.02,.05,k);}',
    }));
    this.shade.name = 'InkShade'; this.shade.frustumCulled = false; this.shade.renderOrder = 5; this.shade.visible = false;
    this.dims = []; scene.add(this.shade);
    // 法陣底：只壓暗法陣範圍內的地面，讓亮地面上的線條仍看得清；畫在敵人預警之前，不會蓋住預警。
    this.plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 q; void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 q; uniform float k; void main(){float r=length(q);gl_FragColor=vec4(.05,.012,.02,k*(1.-smoothstep(.86,1.,r)));}',
    }));
    this.plate.name = 'InkPlate'; this.plate.renderOrder = -1; this.plate.visible = false; this.bed = null; scene.add(this.plate);
  }
  /** 預先載入隊伍的法陣圖；三個插槽，滿了就換掉最早的。 */
  warmCircles(ids) { for (const id of ids) if (circleOn(id)) this.circleSlot(id); }
  /** 回傳 1～3；圖還沒載好時回傳 0，由呼叫端改用程式畫的法陣。 */
  circleSlot(id) {
    let i = this.slots.findIndex((s) => s?.id === id);
    if (i < 0) {
      i = this.slots.length < 3 ? this.slots.length : this.slots.reduce((m, s, k, a) => s.used < a[m].used ? k : m, 0);
      this.slots[i]?.map?.dispose(); const slot = this.slots[i] = { id, map: null, used: this.clock }, u = this.mesh.material.uniforms['art' + i]; u.value = null;
      new THREE.TextureLoader().load(new URL(`../../assets/runtime/pic/fx/circle_${CIRCLES[id][0]}.webp`, import.meta.url).href, (map) => {
        if (this.slots[i] !== slot) return map.dispose();
        map.anisotropy = 8; u.value = slot.map = map;
      });
    }
    this.slots[i].used = this.clock; return this.slots[i].map ? i + 1 : 0;
  }
  /** 在 (x, z) 墊一塊半徑 r 的法陣底，life 秒內淡入、維持、淡出。 */
  lay(x, z, r, life, at = 0) { if (!this.reduce()) { this.bed = { age: -at, life }; this.plate.position.set(x, .04, z); this.plate.scale.setScalar(r * 1.06); } }
  /** 壓暗場景：level 為最深程度，hold 秒後淡回。 */
  dim(level, hold = .12, fade = .3) { if (!this.reduce()) this.dims.push({ level, hold, fade, age: 0 }); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  span(a, b) { return a + (b - a) * this.rnd(); }

  /** 加入一個元件。at 為延遲秒數；axis 為軸向向量；grow 為 [起始, 結束] 倍率。 */
  add(type, pal, o) {
    if (this.items.length >= CAP) {
      // 額滿時讓碎光先退場；沒有碎光可退才放棄，投射物因此一定看得見。
      const i = type === INK.SHARD && !o.on ? -1 : this.items.findIndex((e) => e.type === INK.SHARD && !e.on);
      if (i < 0) return null;
      this.items.splice(i, 1);
    }
    const e = {
      type, pal: PAL[pal] ?? 0, mode: o.axis || o.along ? MODE.AXIS : o.face ? MODE.FACE : FLOOR_LOOK.has(type) || o.floor ? MODE.FLOOR : MODE.FACE,
      x: o.x, y: o.y ?? 1, z: o.z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
      dx: o.axis?.[0] ?? o.dir?.x ?? 0, dy: o.axis?.[1] ?? o.pitch ?? 0, dz: o.axis?.[2] ?? o.dir?.z ?? 1, tilt: o.tilt ?? 0,
      w: o.w ?? o.size ?? 1, h: o.h ?? o.size ?? 1, g0: o.grow?.[0] ?? 1, g1: o.grow?.[1] ?? 1, rot: o.rot ?? 0, spin: o.spin ?? 0,
      life: o.life ?? .4, age: -(o.at ?? 0), sd: o.seed ?? this.rnd(), m: o.misc ?? [0, 0, 0, 0], bias: o.bias ?? (FLOOR_LOOK.has(type) ? .05 : .7), step: o.step ?? 0, along: !!o.along,
      on: o.on ?? null, off: o.off ?? 0, hold: o.hold ?? null, orbit: o.orbit ?? null, turn: o.turn ?? 0,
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
    // 敵人預警出現時法陣退到三成，讓紅色範圍保持清楚。
    const cm = this.mesh.material.uniforms.calm; cm.value += ((this.threat?.() ? .3 : 1) - cm.value) * Math.min(1, dt * 14);
    const bed = this.bed, bp = bed ? (bed.age += dt) / bed.life : 1;
    if (bp >= 1) this.bed = null;
    const bk = bp > 0 && bp < 1 ? .72 * Math.min(1, bp * 9) * Math.min(1, (1 - bp) * 5) : 0;
    this.plate.material.uniforms.k.value = bk; this.plate.visible = bk > .01;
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
      const s = e.g0 + (e.g1 - e.g0) * cubic(p * 1.6);
      let { dx, dy, dz } = e, x = e.x, y = e.y, z = e.z;
      if (e.along) { const v = Math.hypot(e.vx, e.vy, e.vz) || 1, l = e.h * s * (1 - p * .5); dx = e.vx / v * l; dy = e.vy / v * l; dz = e.vz / v * l; x -= dx / 2; y -= dy / 2; z -= dz / 2; }
      const look = e.hold !== null ? e.hold + .04 * Math.sin(this.clock * 21 + e.sd * 9) : e.step ? Math.min(.999, Math.floor(e.age * e.step) / e.step / e.life + .5 / e.step / e.life) : p;
      iPos.setXYZW(n, x, y, z, e.rot); iDir.setXYZW(n, dx, dy, dz, e.tilt);
      iForm.setXYZW(n, e.w * s * (e.along ? 1 - p * .6 : 1), e.h * s, e.mode, e.bias); iLook.setXYZW(n, e.type, look, e.sd, e.pal);
      iMisc.setXYZW(n, e.m[0], e.m[1], e.m[2], e.type === INK.BOLT ? Math.floor(e.age * 20) : e.m[3]);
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
  clear() { this.items.length = this.fields.length = 0; this.dims.length = 0; this.bed = null; this.update(0); }

  // ---------- 共用組件 ----------
  sparks(pal, x, y, z, n, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir ? Math.atan2(o.dir.x, o.dir.z) + this.span(-1, 1) * (o.cone ?? .8) : i / n * TAU + this.span(-.3, .3), v = speed * this.span(.55, 1.15);
      this.add(INK.SHARD, pal, { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.span(.12, .7) * speed * (o.up ?? .8), g: o.g ?? 13, drag: 2.2, w: this.span(.05, .1) * (o.scale ?? 1), h: this.span(.6, 1.1) * (o.scale ?? 1), along: true, life: this.span(.26, .46) * (o.time ?? 1), at: o.at });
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
  ring(pal, x, z, r, o = {}) { this.add(INK.RING, pal, { x, y: .07, z, size: r / .9, life: o.life ?? .45, misc: [o.thick ?? .24, pal === 'volt' ? 1 : 0, 0, 0], at: o.at }); }
  puff(pal, x, z, r) { this.star(pal, x, .7, z, Math.min(1.6, r * .7), { life: .22 }); this.ring(pal, x, z, r, { life: .32 }); this.sparks(pal, x, .5, z, 5, 5); }
  crack(pal, x, z, r, o = {}) { this.add(INK.CRACK, pal, { x, y: .06, z, size: r, life: o.life ?? 1.3, misc: [o.n ?? 9, Math.min(.085, .2 / r), 0, 0], at: o.at }); }
  bolt(pal, a, b, o = {}) { this.add(INK.BOLT, pal, { x: a[0], y: a[1], z: a[2], axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: o.w ?? .8, life: o.life ?? .3, misc: [o.n ?? 7, o.thick ?? .2, a[1] > 6 ? 1 : 0, 0], at: o.at, bias: 1 }); }

  // Keep the same hit origin, direction and alternating hand. The outer arc
  // lands at the reach of the strike, with a clear centre for the silhouette.
  fireArc(x, z, face, r, arc, sign, heavy, kick) {
    const life = kick ? .38 : heavy ? .29 : .21;
    this.dim(kick || heavy ? .21 : .12, .045, .15);
    this.add(INK.SLASH, 'fire', {
      floor:true, x, y:kick ? .56 : .92, z, dir:face, size:r/.91, tilt:sign*(kick ? .1 : .21),
      pitch:kick ? 0 : .085, misc:[arc,sign,heavy ? .33 : .235,kick ? .55 : .77], life, bias:.16,
    });
    const a = Math.atan2(face.x,face.z), n = kick ? 6 : heavy ? 4 : 2;
    for (let i=0;i<n;i++) {
      const u=(i+.5)/n, angle=a+sign*(u-.5)*arc, dx=Math.sin(angle), dz=Math.cos(angle);
      const tx=Math.cos(angle)*sign, tz=-Math.sin(angle)*sign;
      this.add(INK.FEATHER,'fire',{
        x:x+dx*r*.85,y:kick ? .43 : .8,z:z+dz*r*.85,
        axis:[(dx*.23-tx*.41)*r,kick ? .6 : .32,(dz*.23-tz*.41)*r],
        vx:tx*1.9,vz:tz*1.9,vy:1.1,w:kick ? .27 : .21,
        life:kick ? .24 : .16,at:u*u*life*.38,misc:[sign*.36,6,0,0],bias:.12,
      });
    }
    if (kick) {
      this.ring('fire',x,z,r,{life:.32,thick:.13});
      this.sparks('fire',x,.18,z,8,7,{scale:.8,time:.75});
    } else if (heavy) this.ring('fire',x+face.x*r*.56,z+face.z*r*.56,r*.5,{life:.23,thick:.14});
  }
  // ---------- 普攻 ----------
  sweep(h, hit) {
    if (this.reduce()) return;
    const hb = hit.hitbox, pal = inkPal(h.id), reach = hb.r ?? hb.len, f = h.face, heavy = !!hit.heavy, side = h.combo % 2 ? -1 : 1;
    if (this.battleStage?.() && h.id === 'weiyan' && hb.shape === 'cone')
      return this.fireArc(h.x,h.z,f,reach,(hb.arc+24)*Math.PI/180,side,heavy,false);
    // Keep the bright part of a thrust on the spear line. Fork only at the tip.
    if (this.battleStage?.() && pal === 'volt' && hb.shape === 'rect') {
      const d = reach - .44, x = h.x + .44*f.x, z = h.z + .44*f.z;
      this.add(INK.LANCE,pal,{x,y:1.06,z,axis:[f.x*d,.04,f.z*d],w:heavy?.49:.34,life:heavy?.27:.19,bias:.35});
      for(const sign of [-1,1]) {
        const spread = sign * hb.w * .4;
        this.bolt(pal,[x+f.x*d*.34,1,z+f.z*d*.34],
          [x+f.x*d+f.z*spread,1.12+.16*sign,z+f.z*d-f.x*spread],
          {w:heavy?.51:.34,thick:.14,life:.17,n:6,at:sign>0?.025:0});
      }
      this.sparks(pal,x+f.x*d,1.1,z+f.z*d,heavy?5:2,6,{dir:f,cone:.5,time:.54,scale:.72});
      return;
    }
    if (this.battleStage?.() && pal === 'earth') {
      if (hb.shape === 'circle') {
        this.ring(pal,h.x,h.z,reach,{life:.28,thick:.15});
        this.crack(pal,h.x,h.z,reach,{n:7,life:.43});
      } else {
        this.add(INK.SLASH,pal,{floor:true,x:h.x,y:.81,z:h.z,dir:f,size:reach/.91,
          tilt:side*.19,misc:[(hb.arc+18)*Math.PI/180,side,.37,.72],life:.27,bias:.14});
      }
      return;
    }
    if (hb.shape === 'rect') {
      const len = reach * 1.16, y = 1.05;
      this.dim(heavy ? .42 : .26, .07, .22);
      this.add(INK.LANCE, pal, { x: h.x + f.x * .3, y, z: h.z + f.z * .3, axis: [f.x * len, .05, f.z * len], w: (heavy ? 1.05 : .72) * (pal === 'volt' ? .45 : 1), life: heavy ? .34 : .26, bias: .9 });
      for (const s of heavy ? [-1, -.4, .4, 1] : [-.8, 0, .8]) this.bolt(pal, [h.x + f.x * .6, y, h.z + f.z * .6], [h.x + f.x * len * .98 + f.z * s * .55, y + .25, h.z + f.z * len * .98 - f.x * s * .55], { w: .75, thick: .16, life: .26, n: 10, at: .015 * Math.abs(s) });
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
    const pal = inkPal(id), y = Math.min(1.25, (f.def?.height ?? 1.6) * .6), s = heavy ? 1.45 : 1;
    if (this.battleStage?.() && id === 'weiyan') {
      this.star(pal,f.x,y,f.z,.82*s,{life:heavy ? .18 : .14,n:heavy ? 11 : 8});
      this.sparks(pal,f.x,y,f.z,heavy ? 6 : 3,7.6*s,{dir,cone:.88,scale:s,time:.65});
      this.flames(pal,f.x,y-.18,f.z,heavy ? 2 : 1,.51*s,{size:.55*s,time:.52});
      return;
    }
    if (this.battleStage?.() && heroInk[id]) {
      // Small, short contact marks leave overlapping enemy tells and the attacker's feet visible.
      this.star(pal,f.x,y,f.z,.74*s,{life:heavy?.18:.14,n:pal==='light'?6:8});
      this.sparks(pal,f.x,y,f.z,heavy?5:3,6.8*s,{dir,cone:pal==='earth'?1.35:.77,scale:s*.87,time:.61});
      if (pal==='earth' && heavy) this.crack(pal,f.x,f.z,.9,{n:5,life:.26});
      return;
    }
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
    const pal = inkPal(id), big = o.big ?? 1;
    this.dim(.46, .2, .34);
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
    if (this.battleStage?.() && id === 'weiyan') {
      this.fireArc(x,z,face,r,TAU,1,true,true);
      return true;
    }
    this.dim(.4, .22, .3);
    const pal = inkPal(id);
    for (let i = 0; i < 2; i++) this.add(INK.SLASH, pal, { floor: true, x, y: .75 + i * .45, z, dir: { x: i ? -face.x : face.x, z: i ? -face.z : face.z }, size: r * (1.06 - i * .16), tilt: i ? -.12 : .12, misc: [6.1, 1, .95, 0], life: .46, at: i * .07, bias: .9 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; this.add(INK.FEATHER, pal, { x: x + Math.sin(a) * r * .5, y: .25, z: z + Math.cos(a) * r * .5, axis: [Math.sin(a + .9) * r * .55, 1.5, Math.cos(a + .9) * r * .55], w: .5, life: .5, at: .04 + i * .022, misc: [.35, 6, 0, 0], step: 18 }); }
    this.ring(pal, x, z, r, { life: .46 }); this.sparks(pal, x, .6, z, 10, 7);
    return true;
  }
  launch(id, x, z, dir) {
    if (this.reduce()) return;
    const pal = inkPal(id);
    this.ring(pal, x, z, 1.7, { life: .34, thick: .28 }); this.haze(pal, x, .25, z, 4, .9, { at: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) this.add(INK.FEATHER, pal, { x, y: .7 + i * .12, z, axis: [-dir.x * (2.3 - i * .4) + dir.z * s * (.55 + i * .55), .55 + i * .5, -dir.z * (2.3 - i * .4) - dir.x * s * (.55 + i * .55)], w: .44, life: .38, at: i * .02, misc: [s * .3, 5, 0, 0], step: 18 });
  }
  trail(id, x, z, dir) {
    if (this.reduce()) return;
    const pal = inkPal(id);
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
    const pal = inkPal(h.id), f = h.face;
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
    const a = inkPal(from), pal = inkPal(to);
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
    const pal = inkPal(id), a = this.rnd() * TAU, r = this.span(2.2, 3.2);
    this.add(INK.SHARD, pal, { x: x + Math.sin(a) * r, y: this.span(.2, 2.2), z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 4.2, vz: -Math.cos(a) * r * 4.2, vy: .4, w: .09, h: .95, along: true, life: .22 });
    if (this.rnd() < .5) this.add(pal === 'water' ? INK.SPLASH : INK.FLAME, pal, { x: x + Math.sin(a) * .7, y: .4, z: z + Math.cos(a) * .7, vy: 2.4 + t * 2, size: .4 + t * .35, life: .32, misc: [5, 0, 0, 0], step: 18 });
  }
  phoenix(x, z, r, wings = true) {
    if (this.reduce()) return false;
    this.blast('weiyan', x, z, r, { big: 1.3 }); this.dim(.68, .42, .5);
    this.crack('fire', x, z, r, { n: 13, life: 1.7 }); this.ring('fire', x, z, r * 1.12, { life: .62, at: .1, thick: .18 });
    // 雙翼：由內而外展開的長羽，尾端上揚。
    if (wings) for (const s of [-1, 1]) for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 8 - layer * 2; i++) {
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
      this.bolt('volt', [s.x + this.span(-1, 1), 9, s.z - 3.2], [s.x, .1, s.z], { w: 1.5 * big, thick: .1, life: .42, at, n: 9 });
      if (s.main) this.bolt('volt', [s.x + this.span(-2, 2), 9, s.z - 3.2], [s.x, .1, s.z], { w: 2, thick: .04, life: .34, at: at + .05, n: 7 });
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
