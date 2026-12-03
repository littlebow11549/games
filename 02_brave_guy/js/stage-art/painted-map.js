// Plan A: the AR-002 hand-painted map laid on the ground. The texture is stretched along z by
// 1/sin(camera pitch) so the fixed camera shows it in its painted proportions. Collision rows,
// layout and masks are baked by tools/build_painted_map.py.
// Motion layers: foliage sway + travelling gusts, water ripple/flow, lamp breathing (mask driven),
// plus falling petals/leaves and wind streaks during gusts.
const base = new URL('../../assets/runtime/stage-art/', import.meta.url);
const IDS = ['1-0', '1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '3-0', '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '4-1'];
const METAS = Object.fromEntries(await Promise.all(IDS.map(id =>
  fetch(new URL(`painted_${id}.json${new URL(import.meta.url).search}`, base)).then(r => r.ok ? r.json() : null).catch(() => null).then(m => [id, m]))));

export const PAINTED_MAPS = Object.freeze(Object.fromEntries(Object.entries(METAS).filter(([, m]) => m)
  .map(([id, m]) => [id, Object.freeze({ rows: Object.freeze(m.rows), cell: m.cell })])));

const images = {};
const load = name => images[name] ||= new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Painted map failed: ' + name));
  img.src = new URL(name, base).href;
});

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

export function dressPaintedMap(T, scene, { id = '1-1', maze, sun, camera, quality = {} }) {
  const meta = METAS[id], file = `painted_${id}`, fxFile = meta.fx || `${file}_fx.webp`;
  const root = new T.Group();
  root.name = `Painted map | ${id}`;
  scene.add(root);
  // The theme floor/rim would show around the painted canvas; the painting replaces them.
  for (const o of sun?.parent?.children || []) if (!o.isLight && o !== sun.target) o.visible = false;
  scene.fog = null;

  const [W, H] = meta.size, u = meta.unitsPerPx, s = meta.stretch, pad = meta.pad || 0;
  const off = (Math.floor(maze.n / 2) + .5) * meta.cell;
  const w = (W + 2 * pad) * u, d = (H + 2 * pad) * u * s, cx = W / 2 * u - off, cz = H / 2 * u * s - off;
  const disposables = [];
  const keep = x => (disposables.push(x), x);

  const outside = new T.Mesh(keep(new T.PlaneGeometry(w + 160, d + 160)), keep(new T.MeshBasicMaterial({ color: meta.outside ?? 0x6f8f3f, toneMapped: false, fog: false })));
  outside.rotation.x = -Math.PI / 2; outside.position.set(cx, -.02, cz);
  root.add(outside);

  const uniforms = { uMask: { value: null }, uTime: { value: 0 }, uWind: { value: .25 }, uPx: { value: new T.Vector2(W + 2 * pad, H + 2 * pad) } };
  let ready = false;
  const geo = keep(new T.PlaneGeometry(w, d));
  geo.rotateX(-Math.PI / 2);
  Promise.all([load(`${file}.webp`), load(`${file}_mask.png`)]).then(([img, maskImg]) => {
    if (!root.parent) return;
    const map = keep(new T.Texture(img)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
    const mask = keep(new T.Texture(maskImg)); mask.needsUpdate = true;
    uniforms.uMask.value = mask;
    const mat = keep(new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uniforms);
      sh.fragmentShader = 'uniform sampler2D uMask; uniform float uTime, uWind; uniform vec2 uPx;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 uvB = vMapUv;
        vec3 mk = texture2D(uMask, uvB).rgb;
        float t = uTime, leaf = mk.g, wet = mk.r, lamp = mk.b;
        vec2 o = vec2(0.0);
        float wave = 0.0;
        // Most floor pixels have no mask: skip all motion maths there.
        if (leaf > .004) {
          wave = sin((uvB.x * 3.0 - uvB.y * 2.0) * 6.2832 - t * 2.1) * .5 + .5;
          o = vec2(sin(t * 1.7 + uvB.y * 90.0 + uvB.x * 40.0), .5 * cos(t * 1.3 + uvB.x * 70.0)) * (.0009 + uWind * .0016) * leaf;
          o.x += leaf * uWind * wave * .0022;
        }
        vec2 q = uvB * uPx / 34.0;
        if (wet > .004) o += wet * vec2(sin(q.y * 3.1 + t * 2.6), cos(q.x * 4.6 - t * 2.1)) * .0008;
        vec4 sampledDiffuseColor = texture2D(map, uvB + o);
        if (wet > .004) {
          float c1 = sin(q.x + t * 1.1 + sin(q.y * 1.3 + t * .7)) * sin(q.y * 1.1 - t * 1.6 + sin(q.x * .8 - t * .5));
          float fall = sin(q.y * 2.2 - t * 8.0 + sin(q.x * 3.0) * 1.5) * .5 + .5;
          sampledDiffuseColor.rgb += wet * (smoothstep(.55, .95, c1) * .22 + fall * fall * .07) * vec3(.85, .95, 1.0);
        }
        if (leaf > .004) sampledDiffuseColor.rgb *= 1.0 + leaf * (.05 * sin(t * 1.1 + uvB.x * 60.0 + uvB.y * 50.0) + .07 * uWind * wave);
        if (lamp > .004) sampledDiffuseColor.rgb += lamp * sampledDiffuseColor.rgb * (.16 + .14 * sin(t * 2.3 + uvB.x * 40.0));
        diffuseColor *= sampledDiffuseColor;`);
    };
    const plane = new T.Mesh(geo, mat);
    plane.position.set(cx, 0, cz);
    root.add(plane);
    if (quality.shadows) {
      const sh = new T.Mesh(geo, keep(new T.ShadowMaterial({ opacity: .26 })));
      sh.position.set(cx, .02, cz); sh.receiveShadow = true;
      root.add(sh);
    }
    ready = true;
  }).catch(e => console.warn(e));

  // Falling petals (top row of the atlas) and leaves (bottom row).
  const perKind = Math.round((quality.shadows ? 9 : 5) * (reduced ? .35 : 1));
  const kinds = [];
  const leafGeo = keep(new T.PlaneGeometry(.34, .34));
  load(fxFile).then(img => {
    if (!root.parent) return;
    for (let k = 0; k < 8; k++) {
      const tex = keep(new T.Texture(img)); tex.colorSpace = T.SRGBColorSpace;
      tex.repeat.set(.25, .5); tex.offset.set((k % 4) * .25, k < 4 ? .5 : 0); tex.needsUpdate = true;
      const mat = keep(new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .25, side: T.DoubleSide, depthWrite: false, toneMapped: false, fog: false }));
      const mesh = new T.InstancedMesh(leafGeo, mat, perKind);
      mesh.frustumCulled = false;
      root.add(mesh);
      kinds.push({ mesh, petal: k < 4, items: Array.from({ length: perKind }, () => ({ p: new T.Vector3(), rest: 0, life: -1 })) });
    }
  }).catch(e => console.warn(e));

  // Wind streaks shown only during gusts.
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 8;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 2, 128, 4);
    return keep(new T.CanvasTexture(c));
  })();
  const streakMat = keep(new T.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, blending: T.AdditiveBlending }));
  const streaks = new T.InstancedMesh(keep(new T.PlaneGeometry(3.2, .08)), streakMat, reduced ? 0 : 7);
  streaks.frustumCulled = false;
  root.add(streaks);
  const streakState = Array.from({ length: streaks.count }, () => new T.Vector3(1e3, 0, 0));


  // ---- Room-by-room progression: red light gates block the next room until the wave is cleared.
  const wx = px => px * u - off, wz = py => py * u * s - off;
  const toPx = p => ({ x: (p.x + off) / u, y: (p.z + off) / (u * s) });
  const rooms = meta.rooms || {};
  const roomOf = p => {
    const q = toPx(p);
    for (const [k, [x0, y0, x1, y1]] of Object.entries(rooms)) if (k !== 'D' && q.x >= x0 && q.x < x1 && q.y >= y0 && q.y < y1) return k;
    for (const [k, [x0, y0, x1, y1]] of Object.entries(rooms)) if (q.x >= x0 && q.x < x1 && q.y >= y0 && q.y < y1) return k;
    return null;
  };
  // Inside a room by at least `inset` world units (so a wave starts once you have walked in).
  const deepIn = (p, k, inset = 3) => {
    const r = rooms[k]; if (!r) return false;
    const q = toPx(p), ix = inset / u, iy = inset / (u * s);
    return q.x >= r[0] + ix && q.x < r[2] - ix && q.y >= r[1] + iy && q.y < r[3] - iy;
  };
  // White light gate. Additive, so it reads as light over the painted floor; the curtain shader
  // carries rising flame streaks, sparks and a fluorescent flicker like the burst aura.
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.55, 'rgba(255,250,240,.35)'); gr.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const curtainFrag = `
    varying vec2 vUv; uniform float uTime, uLen, uFade, uSeed, uFlick;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      float x = vUv.x * uLen, y = vUv.y, t = uTime;
      float rise = n(vec2(x * 2.4 + uSeed, y * 2.2 - t * 1.6)) * .65 + n(vec2(x * 5.1 - uSeed, y * 4. - t * 2.7)) * .35;
      float tongue = smoothstep(.25, .95, rise + (1. - y) * .55 - y * .25);
      float streak = pow(max(0., sin(x * 9. + n(vec2(x * 1.3, t * .7)) * 6.)), 14.) * (1. - y);
      vec2 sc = vec2(x * 3., y * 6. - t * 2.2 + uSeed); vec2 id = floor(sc), f = fract(sc) - .5;
      float spark = step(.82, h(id)) * smoothstep(.12, .0, length(f * vec2(1., .55))) * (1. - y);
      float base = pow(1. - y, 1.6) * .3 + smoothstep(.1, 0., y) * .35;
      float ends = smoothstep(0., .03, vUv.x) * smoothstep(1., .97, vUv.x);
      float a = (base + tongue * tongue * .32 * (1. - y * .6) + streak * .55 + spark * .9) * ends * uFade * uFlick;
      vec3 col = mix(vec3(1., .93, .86), vec3(1.), clamp(tongue + streak + spark, 0., 1.));
      gl_FragColor = vec4(col * a, a);
      #include <colorspace_fragment>
    }`;
  const curtainVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const LEAN = .18;
  const GATE_H = 2.4; // about the painted wall height, so the gate stands like the walls around it
  const gates = (meta.gates || []).map((gm, gi) => {
    const along = gm.axis === 'z' ? [wx(gm.from), wx(gm.to)] : [wz(gm.from), wz(gm.to)];
    const at = gm.axis === 'z' ? wz(gm.at) : wx(gm.at);
    const len = along[1] - along[0], mid = (along[0] + along[1]) / 2;
    const g = new T.Group();
    g.position.set(gm.axis === 'z' ? mid : at, 0, gm.axis === 'z' ? at : mid);
    if (gm.axis === 'x') g.rotation.y = Math.PI / 2;
    const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false };
    const mats = [];
    const mat = o => { const m = keep(new T.MeshBasicMaterial({ ...add, ...o })); mats.push([m, m.opacity]); return m; };
    // Three curtain layers give the barrier thickness when the camera looks down at it.
    const curtain = keep(new T.PlaneGeometry(len, GATE_H));
    const shaders = [-.22, 0, .22].map((dz, k) => {
      const m = keep(new T.ShaderMaterial({ ...add, side: T.DoubleSide, vertexShader: curtainVert, fragmentShader: curtainFrag,
        uniforms: { uTime: { value: 0 }, uLen: { value: len }, uFade: { value: 1 }, uSeed: { value: gi * 7.3 + k * 3.1 }, uFlick: { value: 1 } } }));
      const w = new T.Mesh(curtain, m); w.position.set(0, GATE_H / 2, dz); w.scale.y = k === 1 ? 1 : .9; w.position.y = GATE_H * w.scale.y / 2; g.add(w);
      return m;
    });
    const edge = new T.Mesh(keep(new T.BoxGeometry(len, .06, .28)), mat({ color: 0xffffff, opacity: .65 })); edge.position.y = GATE_H; g.add(edge);
    const postGeo = keep(new T.BoxGeometry(.2, GATE_H + .3, .56));
    const postMat = mat({ color: 0xffffff, opacity: .9 });
    for (const x of [-len / 2, len / 2]) { const p = new T.Mesh(postGeo, postMat); p.position.set(x, (GATE_H + .3) / 2, 0); g.add(p); }
    const strip = new T.Mesh(keep(new T.PlaneGeometry(len, .5)), mat({ color: 0xffffff, opacity: .4 }));
    strip.rotation.x = -Math.PI / 2; strip.position.y = .05; g.add(strip);
    const glow = new T.Mesh(keep(new T.PlaneGeometry(len + 1.4, 3.2)), mat({ map: glowTex, opacity: .35 }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = .04; g.add(glow);
    // Painted perspective: verticals lean toward the room centre as they rise (measured from the
    // painted gate pillars, about 18% narrower at wall height). Bake the gate into world space and
    // pull every vertex above the floor toward the centre line.
    const cx = meta.rooms?.A ? wx((meta.rooms.A[0] + meta.rooms.A[2]) / 2) : mid;
    g.updateMatrix();
    for (const m of g.children) {
      m.updateMatrix();
      const geo = keep(m.geometry.clone()); geo.applyMatrix4(new T.Matrix4().multiplyMatrices(g.matrix, m.matrix));
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > .1) pos.setX(i, pos.getX(i) + Math.max(-.7, Math.min(.7, (cx - pos.getX(i)) * LEAN)) * y / GATE_H); }
      m.geometry = geo; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    }
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
    root.add(g);
    return { ...gm, at, lo: along[0], hi: along[1], g, mats, shaders, seed: gi * 1.7, open: false, fade: 1 };
  });
  const progress = {
    roomOf,
    debug: () => gates.map(g => ({ axis: g.axis, at: +g.at.toFixed(2), lo: +g.lo.toFixed(2), hi: +g.hi.toFixed(2), open: g.open })),
    waveRoom: k => meta.waveRooms?.[Math.min(k, meta.waveRooms.length - 1)] ?? null,
    bossRoom: meta.bossRoom,
    // May wave k start? (wave 0 starts where you spawn; later waves wait until you walk in.)
    ready(k, heroPos) { const r = progress.waveRoom(k); return !r || k === 0 || deepIn(heroPos, r); },
    readyBoss(heroPos) { return !meta.bossRoom || deepIn(heroPos, meta.bossRoom); },
    // Spawns only inside the room the current wave belongs to.
    allows(cell, k) { const r = progress.waveRoom(Math.max(0, k)); return !r || roomOf(cell) === r; },
    clamp(p, r) {
      for (const gt of gates) {
        if (gt.open) continue;
        const a = gt.axis === 'z' ? p.x : p.z, b = gt.axis === 'z' ? p.z : p.x;
        if (a < gt.lo - r || a > gt.hi + r) continue;
        const min = gt.at + r + .05;
        if (b < min && b > gt.at - 2.6) { if (gt.axis === 'z') p.z = min; else p.x = min; }
      }
    },
    // state: { wave, cleared } → returns gates that just opened.
    sync({ wave, cleared }) {
      const opened = [];
      for (const gt of gates) {
        const open = wave > gt.after || (wave === gt.after && cleared);
        if (open && !gt.open) opened.push(gt.g.position);
        gt.open = open;
      }
      return opened;
    },
  };
  // Fluorescent flicker: a fast shimmer plus an occasional short dip, like the burst aura.
  const flicker = (t, k) => {
    const dip = Math.sin(t * 1.3 + k * 4) > .93 ? .55 + .45 * Math.abs(Math.sin(t * 47 + k)) : 1;
    return (.82 + .1 * Math.sin(t * 23 + k) + .08 * Math.sin(t * 37.7 + k * 2)) * dip;
  };
  function updateGates(dt) {
    for (const gt of gates) {
      gt.fade = Math.max(0, Math.min(1, gt.fade + (gt.open ? -dt / .6 : dt / .3)));
      gt.g.visible = gt.fade > 0;
      if (!gt.g.visible) continue;
      const f = flicker(time, gt.seed);
      for (const [m, o] of gt.mats) m.opacity = o * gt.fade * f;
      for (const m of gt.shaders) { m.uniforms.uTime.value = time; m.uniforms.uFade.value = gt.fade; m.uniforms.uFlick.value = f; }
      gt.g.scale.y = .15 + .85 * gt.fade; // sinks into the floor as it opens
    }
  }


  const focus = new T.Vector3(), dir = new T.Vector3(), dummy = new T.Object3D();
  const findFocus = () => {
    camera.getWorldDirection(dir);
    const k = dir.y < -1e-3 ? -camera.position.y / dir.y : 20;
    focus.copy(camera.position).addScaledVector(dir, k);
  };
  let time = 0, gust = 0, gustT = rand(4, 8), gustAge = -1;

  function respawn(it, wind, top) {
    it.p.set(focus.x + rand(-9, 9) - wind * 3, top ? rand(4, 8) : rand(.3, 7), focus.z + rand(-13, 9));
    it.vy = rand(.45, .85); it.phase = rand(0, 6.28); it.spin = rand(.8, 2.4) * (Math.random() < .5 ? -1 : 1);
    it.rest = 0; it.life = 1; it.scale = rand(.75, 1.25);
  }

  function update(dt) {
    if (!dt) return;
    time += dt;
    // Gust envelope: rise .8s, hold 1.2s, fade 2.5s, then wait 7–13s.
    if (gustAge < 0) { gustT -= dt; if (gustT <= 0) gustAge = 0; }
    else {
      gustAge += dt;
      gust = gustAge < .8 ? gustAge / .8 : gustAge < 2 ? 1 : Math.max(0, 1 - (gustAge - 2) / 2.5);
      if (gustAge > 4.5) { gustAge = -1; gust = 0; gustT = rand(7, 13); }
    }
    const wind = (.25 + gust * 1.15) * (reduced ? .4 : 1);
    uniforms.uTime.value = time; uniforms.uWind.value = wind;
    updateGates(dt);
    if (!ready && !kinds.length) return;
    findFocus();
    for (const kind of kinds) {
      kind.items.forEach((it, i) => {
        if (it.life < 0) respawn(it, wind, false);
        if (it.p.y > .04) {
          it.p.x += (wind * 2.2 + Math.sin(time * 1.3 + it.phase) * .5) * dt;
          it.p.z += Math.cos(time * .9 + it.phase) * .35 * dt;
          it.p.y -= it.vy * (kind.petal ? .8 : 1) * dt;
        } else {
          it.p.y = .04; it.rest += dt;
          if (gust > .6) it.p.x += wind * 1.6 * dt;
          if (it.rest > 1.6) it.life -= dt * 1.4;
        }
        const far = Math.abs(it.p.x - focus.x) > 14 || Math.abs(it.p.z - focus.z) > 16;
        if (it.life <= 0 || far) respawn(it, wind, true);
        const a = time * it.spin + it.phase, grounded = it.p.y <= .04;
        dummy.position.copy(it.p);
        dummy.rotation.set(grounded ? -Math.PI / 2 : Math.sin(a) * 1.2, a * .6, grounded ? it.phase : Math.cos(a) * .9);
        dummy.scale.setScalar(it.scale * Math.max(0, Math.min(1, it.life)));
        dummy.updateMatrix();
        kind.mesh.setMatrixAt(i, dummy.matrix);
      });
      kind.mesh.instanceMatrix.needsUpdate = true;
    }
    streakMat.opacity = gust * .32;
    streakState.forEach((p, i) => {
      if (gust <= .05) { p.x = 1e3; }
      else {
        if (p.x > focus.x + 12 || p.x > 900) p.set(focus.x - rand(10, 16), rand(.6, 2.6), focus.z + rand(-10, 8));
        p.x += 14 * dt;
      }
      dummy.position.copy(p); dummy.rotation.set(-Math.PI / 4, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
    });
    streaks.instanceMatrix.needsUpdate = true;
  }

  return {
    group: root,
    update,
    progress,
    dispose() {
      root.removeFromParent();
      for (const x of disposables) x.dispose?.();
      for (const k of kinds) k.mesh.dispose();
      streaks.dispose();
    },
  };
}
