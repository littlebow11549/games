import { SCREEN } from './screen-light.js';
import { inkOfColor } from './ink-fx.js';
// 地面預警、命中閃光、鏈電線、傷害數字。敵方預警（預警紅）用 assets/runtime/pic/fx/fx_telegraph_* 貼圖（warm() 載入前或載入失敗時退回程式畫的形狀）；
// AR-051 E 的地面貼花可從戰鬥審稿入口檢查。
import * as THREE from 'three';
import { GroundArt } from './ground-art.js';
import { EnemyArt } from './enemy-art.js';
import { COLORS, TELE } from '../core/config.js';
import { teleGeometry, TELE_KIND } from './tele-art.js';

const yawOf = (d) => Math.atan2(d.x, d.z);
const smooth = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
// 預警 v2 在亮青地板偏淡：發動前不透明度爬升 ramp 倍、脈動振幅 amp、頻率 hz（WCAG 閃爍上限每秒 3 次，這裡 1.5）。
export const TELE_PULSE = { hz: 1.5, ramp: 0.45, amp: 0.25 };

function shapeGeometry(s) {
  let g;
  switch (s.shape) {
    case 'circle': g = new THREE.CircleGeometry(s.r, 40); break;
    case 'ring': g = new THREE.RingGeometry(s.rIn, s.rOut, 48); break;
    case 'cone': g = new THREE.CircleGeometry(s.r, 32, -Math.PI / 2 - (s.arc * Math.PI / 180) / 2, s.arc * Math.PI / 180); break;
    default: g = new THREE.PlaneGeometry(s.w, s.len); g.translate(0, -s.len / 2, 0);
  }
  g.rotateX(-Math.PI / 2);
  return g;
}

// The falloff is shared across all contacts. Keep the center brilliant and
// let short incandescent filaments break up the edge of a dissipating hit.
let flareMap;
function flareTexture(){
  if(flareMap) return flareMap;
  const n=128, data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)*2/n-1, y=(Math.floor(i/n)+.5)*2/n-1;
    const r=Math.hypot(x,y), a=Math.atan2(y,x);
    const rays=Math.pow(.5+.5*Math.cos(a*13+Math.sin(a*5)+r*.87),14);
    const v=Math.exp(-5*r*r)*.79+Math.exp(-75*r*r)+rays*(1-r)*.76;
    data.fill(255,i*4,i*4+3);
    data[i*4+3]=Math.round(Math.min(1,v)*255*(1-smooth((r-.66)/.34)));
  }
  flareMap=new THREE.DataTexture(data,n,n);
  flareMap.magFilter=flareMap.minFilter=THREE.LinearFilter;
  flareMap.needsUpdate=true;
  return flareMap;
}

export class Fx {
  constructor(scene, layer, camera, reviewEnemyArt = false, screenSkills = false) {
    this.scene = scene; this.layer = layer; this.camera = camera;
    // Keep one light in the scene, avoiding shader recompilation on every strike.
    this.bounce = new THREE.PointLight(0xff6d19,0,4.5,1.6);
    scene.add(this.bounce);
    this.items = []; this.tels = []; this.heals = new Set(); this.art = null;
    this.groundArt = new GroundArt(scene, () => this.reduce(), screenSkills);
    this.enemyArt = reviewEnemyArt ? new EnemyArt(scene, () => this.reduce()) : null;
    // 減少動態：預警不脈動，只保留接近發動時的不透明度爬升。由 game 指定；未指定時看系統偏好與 ?reduce=1。
    this.reduce = () => (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) || (typeof location !== 'undefined' && /[?&]reduce=1\b/.test(location.search));
  }

  /** 戰鬥開始時載入預警貼圖（首屏不載）。檔名帶版本字串，同名換檔後會重抓。 */
  warm() {
    this.numberArt?.warm();
    this.groundArt?.warm();
    this.enemyArt?.warm();
    if (this.art !== null || typeof Image === 'undefined') return;
    this.art = false;
    const L = new THREE.TextureLoader(), v = globalThis.EW?.VERSION ?? '0', load = (n) => L.loadAsync(`assets/runtime/pic/fx/fx_telegraph_${n}.png?v=${v}`).then((tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx; });
    const names = ['circle', 'ring', 'fan', 'line'];
    Promise.all(names.flatMap((n) => [load(n), load(`${n}_mask`)])).then((a) => { this.art = Object.fromEntries(names.map((n, i) => [n, { art: a[i * 2], mask: a[i * 2 + 1] }])); }).catch(() => { this.art = false; });
  }

  /** 預警：origin()/dir() 每幀取得（可跟隨攻擊者）；dur 秒內填滿，之後由呼叫端 remove。 */
  telegraph(shape, origin, dir, dur, color = COLORS.warn) {
    const tx = color === COLORS.warn && this.art ? this.art[TELE_KIND[shape.shape]] : null;
    const g = tx ? teleGeometry(shape) : shapeGeometry(shape);
    const fo = tx ? TELE.fillOpacity : 0.5;
    const base = new THREE.Mesh(g, tx ? new THREE.MeshBasicMaterial({ map: tx.art, transparent: true, opacity: TELE.artOpacity, depthWrite: false, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }));
    const fill = new THREE.Mesh(g, tx ? new THREE.MeshBasicMaterial({ map: tx.mask, color: TELE.tint, transparent: true, opacity: fo, depthWrite: false, side: THREE.DoubleSide })
      : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }));
    const grp = new THREE.Group();
    base.renderOrder = 2; fill.renderOrder = 3;
    fill.position.y = 0.01;
    grp.add(base, fill);
    // Use the actual danger silhouette as a dark underlay, never the larger art
    // quad. A warm edge survives on bright cyan water even on the first frame.
    const hostile = color === COLORS.warn;
    let contrast = null, rim = null;
    if (hostile) {
      const contour = shapeGeometry(shape);
      contrast = new THREE.Mesh(contour, new THREE.MeshBasicMaterial({
        color: 0x230910, transparent: true, opacity: .46, depthWrite: false,
        side: THREE.DoubleSide, toneMapped: false,
      }));
      rim = new THREE.LineSegments(new THREE.EdgesGeometry(contour), new THREE.LineBasicMaterial({
        color: 0xff7455, transparent: true, opacity: .85, depthWrite: false, toneMapped: false,
      }));
      contrast.position.y = -.003;
      contrast.renderOrder = 1;
      rim.position.y = .016;
      // Keep the true danger contour above additive foreground fire only.
      // Depth testing still clips it behind actors, props and terrain.
      if (this.ink?.battleStage?.() === '1-2') {
        rim.renderOrder = 7;
        rim.material.color.setHex(0xff463c);
      } else rim.renderOrder = 4;
      grp.add(contrast, rim);
    }
    grp.userData.assetId = `fx_telegraph_${TELE_KIND[shape.shape] ?? shape.shape}`;
    this.scene.add(grp);
    const t = { grp, base, fill, shape, origin, dir, dur, age: 0, dead: false, fo, art: !!tx, contrast, rim };
    this.tels.push(t);
    this._place(t);
    return { remove: () => { t.dead = true; } };
  }

  _place(t) {
    const o = t.origin(), d = t.dir();
    t.grp.position.set(o.x, 0.05, o.z);
    t.grp.rotation.y = yawOf(d);
    const p = Math.min(1, t.age / t.dur);
    if (t.shape.shape === 'rect' || t.shape.shape === 'trail') t.fill.scale.set(1, 1, Math.max(0.001, p));
    else t.fill.scale.set(Math.max(0.001, p), 1, Math.max(0.001, p));
    if (t.shape.shape === 'ring') t.fill.scale.set(1, 1, 1);
    // 接近發動（後 45%）不透明度爬升；同段疊一個緩慢正弦脈動（TELE.pulseHz，≤3 次／秒，連續明暗不閃爍）。
    const k = t.art ? smooth((p - 0.55) / 0.45) : 0;
    const pulse = k > 0 && !this.reduce() ? 0.5 - 0.5 * Math.cos(t.age * Math.PI * 2 * TELE_PULSE.hz) : 0;
    const boost = 1 + k * TELE_PULSE.ramp + pulse * k * TELE_PULSE.amp;
    t.fill.material.opacity = Math.min(0.95, (t.shape.shape === 'ring' ? (0.15 + 0.4 * p) * (t.fo / 0.5) : t.fo) * boost);
    if (t.contrast) {
      t.contrast.material.opacity = .46 + .14 * smooth(p);
      t.rim.material.opacity = .82 + .12 * smooth(p);
    }
    if (t.art) t.base.material.opacity = Math.min(1, TELE.artOpacity + k * (1 - TELE.artOpacity));
    t.k = k; t.pulse = pulse;
  }

  // Ribbon in attack space. The white cutting edge, coloured shell,
  // secondary filaments and soft bloom share a single draw call.
  sweep(h, hit) {
    if (this.ink) {
      this.ink.sweep(h, hit);
      if (!this.reduce()) { this.bounce.color.set(hit.hitbox.shape === 'rect' ? 0x6d8cff : h.color); this.bounce.position.set(h.x + 1.1 * h.face.x, 1.3, h.z + 1.1 * h.face.z); this.bounce.intensity = hit.heavy ? 6.5 : 4.2; }
      return;
    }
    if (this.reduce() || this.items.length > 58) return;
    const hb=hit.hitbox, thrust=hb.shape==='rect', reach=hb.r ?? hb.len;
    const sign=h.combo%2 ? -1 : 1, vertices=[], uv=[], index=[];
    // Follow-through is visual only. Preserve the facing and the original reach.
    const arc=Math.min(360,(hb.arc ?? 360)+(hit.heavy?94:65))*Math.PI/180;
    for(let i=0;i<=56;i++){
      const t=i/56, a=(t-.5)*arc, k=i*2;
      for(const v of [-1,1]){
        const r=reach*(.89+v*.56);
        const x=thrust ? v*hb.w*1.04 : r*Math.sin(a);
        const z=thrust ? .2+(reach-.2)*t : r*Math.cos(a);
        vertices.push(sign*x,thrust ? .94+.18*t : .51+.94*t+.19*v+.09*Math.sin(t*6.28),z);
        uv.push(t,v);
      }
      if(i) index.push(k-2,k-1,k,k-1,k,k+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    const mat=new THREE.ShaderMaterial({
      uniforms:{ age:{value:0}, bolt:{value:thrust?1:0}, heavy:{value:hit.heavy?1:0},
        edge:{value:new THREE.Color(h.color).convertLinearToSRGB()} },
      ...SCREEN, side:THREE.DoubleSide, forceSinglePass:true,
      vertexShader:`
        varying vec2 st;
        void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
      `,
      fragmentShader:`
        varying vec2 st;
        uniform float age, bolt, heavy;
        uniform vec3 edge;
        float tri(float x){return abs(fract(x)-.5)*4.-1.;}
        void main(){
          float u=st.x, v=st.y, p=age;
          float head=min(1.,.71+p*2.3), tail=max(0.,p*1.34-.60);
          float t=clamp((u-tail)/max(.01,head-tail),0.,1.);
          float taper=max(0.,sin(t*3.14159));
          float hot=smoothstep(.0,.32,taper);
          float curl=sin(17.*u-8.*p)+.45*sin(37.*u-13.*p)+.26*sin(81.*u-26.*p);
          float w=(.29+.075*heavy)*pow(taper,.65)*(.90+.09*curl)+.002;
          v-=.045*curl*taper*(1.-bolt);
          float d=abs(v)/w;
          float light=1.-smoothstep(.015,.23,d);
          float body=1.-smoothstep(.28,1.5,d);
          float flare=exp(-abs(v)*3.2)*hot;
          float strand=0.;
          if(bolt>.5){
            float zig=.17*tri(5.3*u+p*.6)+.066*tri(16.*u-p)+.042*tri(28.*u);
            float l=abs(v-(.30+zig)*taper), r=abs(v+(.32-.15*tri(6.7*u-p)-.075*tri(16.*u+p))*taper);
            strand=1.-smoothstep(.006,.051,min(l,r));
            flare+=.7*exp(-min(l,r)*13.)*hot;
          }else{
            float l=abs(v+(.51+.075*curl)*taper);
            float r=abs(v-(.32+.09*sin(11.*u-5.*p))*taper);
            strand=(1.-smoothstep(.008,.057,min(l,r)))*(.69+.28*sin(23.*u+7.*p));
            float fire=abs(v+.25*taper+.065*curl);
            body=max(body,.63*(1.-smoothstep(.01,.21,fire)));
            flare+=.36*exp(-fire*6.)*hot;
          }
          float glint=length(vec2((u-head+.115)*5.,v));
          float tip=exp(-glint*4.)*hot;
          vec3 deep=bolt>.5 ? vec3(.42,.075,1.) : mix(edge,vec3(1.,.095,.003),.91);
          vec3 mid=bolt>.5 ? vec3(.70,.48,1.) : vec3(1.,.65,.055);
          vec3 col=mix(deep,mid,clamp(body*body+.66*strand,0.,1.));
          col=mix(col,vec3(1.,.98,.87),min(1.,light+.84*strand+tip));
          float alpha=max(max(body,strand)*hot,1.18*flare+tip);
          float a=clamp(alpha,0.,1.)*(1.-smoothstep(.39,1.,p))*(1.-smoothstep(.80,1.,abs(v)));
          gl_FragColor=vec4(col*a,a);
        }
      `,
    });
    const m=new THREE.Mesh(geo,mat), yaw=yawOf(h.face);
    m.position.set(h.x,0,h.z); m.rotation.y=yaw; m.renderOrder=5;
    this.scene.add(m);
    this.bounce.color.set(thrust ? 0x874cff : 0xff6715);
    this.bounce.position.set(h.x+1.1*h.face.x,1.3,h.z+1.1*h.face.z);
    this.bounce.intensity=hit.heavy ? 5.8 : 4.2;
    this.items.push({m,kind:'sweep',age:0,life:hit.heavy ? .34 : .27,yaw,turn:thrust?0:sign*.76});
  }

  ring(x, z, r, color = COLORS.ally, life = 0.35) {
    if (this.ink && !this.reduce()) { this.ink.ring(inkOfColor(color), x, z, r, { life: Math.max(.3, Math.min(.8, life)) }); return; }
    this._flash(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), x, 0.08, z, r, color, life);
  }
  warmShentingResonance() {
    if (this.reduce() || this.shentingAtlas || typeof Image === 'undefined') return;
    this.shentingAtlas = new THREE.TextureLoader().loadAsync(
      'assets/runtime/pic/fx/maze_shenting_resonance.webp?v=' + (globalThis.EW?.VERSION ?? '0'),
    ).then(map=>{
      map.colorSpace = THREE.SRGBColorSpace;
      map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
      this.shentingMap = map;
    }).catch(()=>{ this.shentingAtlas=null; });
  }

  /** Personal 雷霆萬鈞; default procedural strike also runs if an atlas fails. */
  shentingResonance(x, z) {
    if (this.ink) return;
    if (!this.shentingMap || this.reduce() || this.items.length>58) return;
    const map=this.shentingMap.clone();
    map.repeat.set(.25,.25); map.offset.set(0,.75);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(7.8,4.3875),new THREE.MeshBasicMaterial({
      map,color:0xffffff,...SCREEN,opacity:.83,toneMapped:false,
    }));
    m.position.set(x,1.47,z);
    if (this.camera?.quaternion) m.quaternion.copy(this.camera.quaternion);
    this.scene.add(m);
    this.items.push({m,kind:'shenting-resonance',map,age:0,life:.60});
  }

  /** Ring at the saved fragment's exact pickup coordinate, not on approach. */
  fragmentPickup(x, z) {
    if (this.ink && !this.reduce()) { this.ink.star('volt', x, .8, z, 1.1); this.ink.ring('volt', x, z, 1.16); this.ink.motes('volt', x, z, .8, 8); return; }
    if (this.items.length > 57) return;
    const reduce = this.reduce();
    const life = reduce ? .22 : .5;
    for (const [size, ink] of [[.58,0x9edcff],[1.16,0x386bd8]]) {
      this._flash(new THREE.RingGeometry(.945,1,36).rotateX(-Math.PI / 2), x,.085,z,size,ink,life);
      const ring=this.items.at(-1);
      ring.fixed = reduce;
      if (size>1) ring.m.material.blending = THREE.NormalBlending;
      ring.m.scale.setScalar(size * (reduce ? 1 : .4));
    }
  }

  /** Warm star glints, redrawn as geometry. Only follows a recipient who gained HP. */
  healedSpark(h) {
    if (this.reduce() || this.items.length > 57) return;
    this.healSparkTimes ??= new WeakMap();
    const ms = performance.now();
    if (ms < (this.healSparkTimes.get(h) ?? 0)) return;
    this.healSparkTimes.set(h, ms+680);
    if (this.ink) { this.ink.mended(h); return; }
    for (const [x,y,r] of [[-.39,.64,.15],[.42,1.08,.18],[.06,1.62,.22]]) {
      const shape=new THREE.Shape();
      for(let k=0;k<8;k++) {
        const a=k*Math.PI/4, size=r*(k%2? .23 : 1);
        const px=Math.cos(a)*size, py=Math.sin(a)*size;
        if(k===0)shape.moveTo(px,py);else shape.lineTo(px,py);
      }
      shape.closePath();
      const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({
        color:x<0?0xffdc78:0xffedb0,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,
      }));
      this.scene.add(m);
      this.items.push({m,kind:'baizhi-healed',h,x,y,age:0,life:.56});
    }
  }
  /** Gold tail stars only. No coin tint, sprite, currency or loot logic. */
  rewardClaim(x, z) {
    if (this.ink && !this.reduce()) { this.ink.star('light', x, 1.2, z, 1); this.ink.sparks('light', x, 1, z, 8, 5, { up: 1.4 }); this.ink.motes('light', x, z, .6, 6); return; }
    if (this.items.length > 54) return;
    const reduced = this.reduce();
    for (const [dx,dz,scale] of [[-.38,.12,.21],[.07,.07,.28],[.41,-.13,.16]]) {
      const shape = new THREE.Shape();
      for (let k=0;k<8;k++) {
        const a=Math.PI*k/4, r=(k%2 ? .23 : 1)*scale;
        const u=Math.cos(a)*r, v=Math.sin(a)*r;
        if (k===0) shape.moveTo(u,v); else shape.lineTo(u,v);
      }
      shape.closePath();
      const m=new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({
        color: 0xffd579, side: THREE.DoubleSide, transparent:true, depthWrite:false, opacity:.82, toneMapped:false,
      }));
      m.position.set(x+dx,1.3+dx*.3,z+dz);
      if (this.camera?.quaternion) m.quaternion.copy(this.camera.quaternion);
      this.scene.add(m);
      this.items.push({m,kind:'reward-star', age:0,life:reduced?.22:.46, y:m.position.y, fixed:reduced});
    }
  }

  disc(x, z, r, color = COLORS.ally, life = 0.3) {
    if (this.ink && !this.reduce()) { this.ink.puff(inkOfColor(color), x, z, r); return; }
    this._flash(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), x, 0.07, z, r, color, life, flareTexture());
  }
  _flash(geo, x, y, z, r, color, life, map = null) {
    if (this.items.length > 60) return;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map, ...SCREEN, opacity: 0.8 }));
    m.position.set(x, y, z);
    this.scene.add(m);
    this.items.push({ m, age: 0, life, r, kind: 'flash' });
  }
  bolt(a, b, color = 0xc9c7ff, life = 0.18) {
    if (this.ink && !this.reduce()) { this.ink.bolt(inkOfColor(color), [a.x, 1.1, a.z], [b.x, 1.05, b.z], { w: .9, life: Math.max(.24, life) }); this.ink.star(inkOfColor(color), b.x, 1.05, b.z, 1); return; }
    if (this.items.length > 60) return;
    const pts = [new THREE.Vector3(a.x, 1.0, a.z), new THREE.Vector3((a.x + b.x) / 2 + (Math.random() - 0.5), 1.4, (a.z + b.z) / 2 + (Math.random() - 0.5)), new THREE.Vector3(b.x, 1.0, b.z)];
    const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, ...SCREEN }));
    this.scene.add(m);
    this.items.push({ m, age: 0, life, kind: 'line' });
  }

  /** 白芷的玉光療癒：原畫地印是底層，舞動花瓣與向上生長的光絲不依賴貼圖載入。 */
  healMagic(pos, radius, life, variant = 'mend') {
    if (this.ink && !this.reduce()) return this.ink.heal(pos, radius, life, variant);
    while (this.heals.size >= 6) this._removeHeal(this.heals.values().next().value);
    const group = new THREE.Group();
    group.userData.fx = 'healing-magic';
    group.userData.variant = variant;
    group.position.set(pos.x, 0, pos.z);
    const ground = this.groundArt.show('heal', pos, radius, life, {fade: variant === 'zone' ? .34 : .48});
    const spread = variant === 'storm' ? radius * .82 : radius * .87;
    const still = this.reduce();
    const petal = new THREE.Shape();
    petal.moveTo(0, -.18);
    petal.quadraticCurveTo(-.13, -.02, 0, .18);
    petal.quadraticCurveTo(.13, .02, 0, -.18);
    const leaf = new THREE.ShapeGeometry(petal, 5);
    const small = new THREE.OctahedronGeometry(.07);
    const material = (color, opacity) => new THREE.MeshBasicMaterial({
      color, ...SCREEN, opacity, toneMapped: false, side: THREE.DoubleSide,
    });
    const count = still ? 9 : variant === 'storm' ? 34 : 22;
    const flora = new THREE.InstancedMesh(leaf, material(0x62ffd5, 1), count);
    const glints = new THREE.InstancedMesh(small, material(0xffeda8, .9), still ? 5 : 13);
    flora.frustumCulled = glints.frustumCulled = false;
    flora.renderOrder = glints.renderOrder = 1;
    group.add(flora, glints);
    // Three traveling curved shafts read as rising restorative energy, not a hostile ground telegraph.
    const shafts = [];
    for (let j = 0; j < 3; j++) {
      const a = j * Math.PI * 2 / 3;
      const p = [];
      for (let k = 0; k <= 9; k++) {
        const t = k / 9, theta = a + 1.15 * t, r = (.81 - .45 * t) * radius;
        p.push(new THREE.Vector3(r * Math.cos(theta), .04 + (variant === 'storm' ? 3.8 : 2.5) * t ** 1.8, r * Math.sin(theta)));
      }
      const curve = new THREE.CatmullRomCurve3(p);
      const g = new THREE.TubeGeometry(curve, 24, .048, 5, false);
      const vertices = g.attributes.position, v = new THREE.Vector3();
      for (let k = 0; k <= 24; k++) {
        const t = k / 24, c = curve.getPointAt(t);
        const taper = .095 + .905 * Math.sin(Math.PI * t) ** .9;
        for (let j = 0; j <= 5; j++) {
          const i = k * 6 + j;
          v.fromBufferAttribute(vertices, i).sub(c).multiplyScalar(taper).add(c);
          vertices.setXYZ(i, v.x, v.y, v.z);
        }
      }
      const m = new THREE.Mesh(g, material(j % 2 ? 0xffeeaf : 0x58ffca, .55));
      m.renderOrder = 1;
      shafts.push(m); group.add(m);
    }
    // Public gameplay should still read the zone boundary while its WebP textures finish loading.
    if (variant === 'zone' && !ground) {
      const footprint = new THREE.Mesh(new THREE.RingGeometry(radius * .94, radius, 56).rotateX(-Math.PI / 2), material(0x53f9bf, .36));
      footprint.position.y = .046; group.add(footprint);
    }
    // Soft luminous lift under the target. Unlike a solid disk, the center and edges stay transparent.
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { amount: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying vec2 vUv; uniform float amount; void main(){float r=length(vUv-.5)*2.; float haze=pow(max(0.,1.-r),1.6); float a=clamp(amount*haze,0.,1.); gl_FragColor=vec4(vec3(.28,.93,.72)*a,a);}',
      ...SCREEN, toneMapped: false,
    }));
    const glowSize = Math.min(3.4, radius * 1.25);
    glow.scale.set(glowSize * 2, 1, glowSize * 2);
    glow.position.y = .041;
    group.add(glow);
    this.scene.add(group);
    const e = { group, glow, ground, flora, glints, shafts, spread, pos, variant, life, age: 0, still, dummy: new THREE.Object3D() };
    this.heals.add(e); this._placeHeal(e);
    return { remove: () => this._removeHeal(e) };
  }

  _placeHeal(e) {
    const { age, life, variant, still, spread, dummy, flora, glints } = e;
    const burst = variant !== 'zone';
    const open = Math.min(1, age / (burst ? .12 : .23) + .18);
    const fade = Math.min(open, Math.max(0, (life - age) / (burst ? .31 : .42)));
    e.glow.material.uniforms.amount.value = fade * (variant === 'storm' ? .56 : .31);
    if (variant === 'mend') e.group.position.set(e.pos.x, 0, e.pos.z);
    for (const [layer, gold] of [[flora, false], [glints, true]]) {
      layer.material.opacity = fade * (gold ? .95 : .88);
      for (let j = 0; j < layer.count; j++) {
        const phase = ((j * .381966 + (gold ? .21 : 0)) % 1);
        const t = still ? phase : burst ? Math.min(1, age / life * 1.04 + phase * .32) : (age * (.5 + phase * .27) + phase) % 1;
        const theta = j * 2.399963 + (still ? 0 : age * .55) + t * .9;
        const rr = spread * (.32 + .68 * phase) * (burst ? .55 + .55 * t : 1 - .35 * t);
        dummy.position.set(rr * Math.cos(theta), .16 + t * (variant === 'storm' ? 3.8 : 2.55), rr * Math.sin(theta));
        dummy.rotation.set(-.38 + .75 * Math.sin(theta), -theta, .4 * Math.sin(j + (still ? 0 : age * 3)));
        dummy.scale.setScalar((gold ? 1.25 : .86) * (.26 + .74 * Math.sin(Math.PI * t)) * (.78 + phase * .65));
        dummy.updateMatrix(); layer.setMatrixAt(j, dummy.matrix);
      }
      layer.instanceMatrix.needsUpdate = true;
    }
    for (const [i, s] of e.shafts.entries()) {
      s.rotation.y = still ? 0 : age * (burst ? .95 : .48);
      s.material.opacity = fade * (.43 + .1 * i) * (burst ? Math.max(0, 1 - age * .6) : 1);
    }
  }

  _removeHeal(e) {
    if (!this.heals.delete(e)) return;
    e.ground?.remove();
    this.scene.remove(e.group);
    for (const m of e.group.children) {
      m.geometry.dispose(); m.material.dispose(); m.dispose?.();
    }
  }

  /** 傷害數字：投影到螢幕座標的 DOM。 */
  number(x, y, z, text, cls = '') {
    if (!this.layer || this.layer.childElementCount > 24) return;
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const el = document.createElement('span');
    el.className = `dmg ${cls}`;
    el.textContent = cls === 'dmg-heal' ? '+' + text : text;
    if (this.numberArt) {
      this.numberArt.paint(el, text, cls, document.documentElement.lang);
      if (this.reduce()) el.classList.add('dmg-still');
    }
    el.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
    this.layer.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  update(dt, activeHero) {
    const gained = this.numberArt?.takeHealing(dt, activeHero);
    if (gained) this.number(activeHero.x, 2.4, activeHero.z, String(gained), 'dmg-heal');
    this.ink?.update(dt);
    this.groundArt?.update(dt);
    this.enemyArt?.update(dt);
    for (const e of this.heals) { e.age += dt; if (e.age >= e.life) this._removeHeal(e); else this._placeHeal(e); }
    for (const t of this.tels) { t.age += dt; this._place(t); if (t.age > t.dur + 0.6) t.dead = true; }
    this.tels = this.tels.filter((t) => {
      if (!t.dead) return true;
      this.scene.remove(t.grp); t.base.geometry.dispose(); t.base.material.dispose(); t.fill.material.dispose();
      for (const layer of [t.contrast,t.rim]) if (layer) { layer.geometry.dispose(); layer.material.dispose(); }
      return false;
    });
    this.advanceTrails(dt);
  }

  // A brief follow-through during hitstop, without advancing actors or warnings.
  advanceTrails(dt, stopped = false) {
    this.bounce.intensity=Math.max(0,this.bounce.intensity-dt*22);
    this.items = this.items.filter((i) => {
      if (stopped && i.kind !== 'sweep') return true;
      i.age += dt;
      const p = i.age / i.life;
      if (i.kind === 'flash') { i.m.scale.setScalar(i.r * (i.fixed ? 1 : 0.4 + 0.6 * Math.min(1, p))); i.m.material.opacity = 0.8 * (1 - p); }
      else if (i.kind === 'shenting-resonance') {
        const frame = Math.min(14, Math.floor(i.age * 25));
        i.map.offset.set((frame%4)*.25,.75-Math.floor(frame/4)*.25);
        i.m.material.opacity = this.reduce() ? 0 : .83 * (1-smooth((p-.72)/.28));
      }
      else if (i.kind === 'baizhi-healed') {
        const q=this.camera?.quaternion;
        const local=new THREE.Vector3(i.x,i.y+.3*p,0);
        if(q) {
          const lateral=new THREE.Vector3(i.x,0,0).applyQuaternion(q);
          local.set(lateral.x,i.y+.3*p,lateral.z);
          i.m.quaternion.copy(q);
        }
        i.m.position.set(i.h.x+local.x,local.y,i.h.z+local.z);
        i.m.scale.setScalar(.55+.58*Math.sin(Math.PI*Math.min(1,p)));
        i.m.material.opacity=this.reduce()?0:.82*Math.sin(Math.PI*Math.min(1,p));
      }
      else if (i.kind === 'reward-star') {
        i.m.material.opacity = .82 * (1 - p);
        if (!i.fixed) {
          i.m.position.y = i.y + .42*p;
          i.m.scale.setScalar(.74 + .45*Math.sin(Math.PI*p));
        }
      }
      else if (i.kind === 'sweep') {
        i.m.rotation.y = i.yaw + i.turn * (p - .32);
        i.m.scale.setScalar(.86 + .16 * smooth(p * 2));
        i.m.material.uniforms.age.value=p;
      } else i.m.material.opacity = 1 - p;
      if (p >= 1) { this.scene.remove(i.m); i.m.geometry.dispose(); i.m.material.dispose(); i.map?.dispose(); return false; }
      return true;
    });
  }
  clear() {
    this.bounce.intensity=0;
    this.ultimates?.clear();
    this.ink?.clear();
    if (this.numberArt) {
      this.numberArt.healing = null;
      this.layer?.querySelectorAll('.dmg').forEach(el => el.remove());
    }
    for (const e of this.heals) this._removeHeal(e);
    this.groundArt?.clear();
    this.enemyArt?.clear();
    for (const t of this.tels) t.dead = true;
    for (const i of this.items) i.age = i.life;
    this.update(0);
  }
}
