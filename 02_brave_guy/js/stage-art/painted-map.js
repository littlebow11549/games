// Plan A: the AR-002 hand-painted map laid on the ground. The texture is stretched along z by
// 1/sin(camera pitch) so the fixed camera shows it in its painted proportions. Collision rows,
// layout and masks are baked by tools/build_painted_map.py.
// Motion layers: foliage sway + travelling gusts, water ripple/flow, lamp breathing (mask driven),
// plus falling petals/leaves and wind streaks during gusts.
const base = new URL('../../assets/runtime/stage-art/', import.meta.url);
const meta = await fetch(new URL('painted_1-1.json', base)).then(r => r.json());

export const PAINTED_MAPS = Object.freeze({ '1-1': Object.freeze({ rows: Object.freeze(meta.rows), cell: meta.cell }) });

const images = {};
const load = name => images[name] ||= new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Painted map failed: ' + name));
  img.src = new URL(name, base).href;
});
['painted_1-1.webp', 'painted_1-1_mask.png', 'painted_1-1_fx.webp'].forEach(load);

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

export function dressPaintedMap(T, scene, { maze, sun, camera, quality = {} }) {
  const root = new T.Group();
  root.name = 'Painted map | 1-1';
  scene.add(root);
  // The theme floor/rim would show around the painted canvas; the painting replaces them.
  for (const o of sun?.parent?.children || []) if (!o.isLight && o !== sun.target) o.visible = false;
  scene.fog = null;

  const [W, H] = meta.size, u = meta.unitsPerPx, s = meta.stretch, pad = meta.pad || 0;
  const off = (Math.floor(maze.n / 2) + .5) * meta.cell;
  const w = (W + 2 * pad) * u, d = (H + 2 * pad) * u * s, cx = W / 2 * u - off, cz = H / 2 * u * s - off;
  const disposables = [];
  const keep = x => (disposables.push(x), x);

  const outside = new T.Mesh(keep(new T.PlaneGeometry(w + 160, d + 160)), keep(new T.MeshBasicMaterial({ color: 0x6f8f3f, toneMapped: false, fog: false })));
  outside.rotation.x = -Math.PI / 2; outside.position.set(cx, -.02, cz);
  root.add(outside);

  const uniforms = { uMask: { value: null }, uTime: { value: 0 }, uWind: { value: .25 }, uPx: { value: new T.Vector2(W + 2 * pad, H + 2 * pad) } };
  let ready = false;
  const geo = keep(new T.PlaneGeometry(w, d));
  geo.rotateX(-Math.PI / 2);
  Promise.all([load('painted_1-1.webp'), load('painted_1-1_mask.png')]).then(([img, maskImg]) => {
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
  load('painted_1-1_fx.webp').then(img => {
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
  const gateTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(235,20,35,.95)'); gr.addColorStop(.5, 'rgba(255,40,60,.6)'); gr.addColorStop(1, 'rgba(255,60,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,170,160,.45)'; g.fillRect(i * 16 + 6, 0, 3, 128); }
    const t = keep(new T.CanvasTexture(c)); t.wrapS = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
  })();
  // Ground glow under a gate: red in the middle of the doorway, fading to both sides.
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,40,50,0)'); gr.addColorStop(.5, 'rgba(255,40,50,.75)'); gr.addColorStop(1, 'rgba(255,40,50,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = keep(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const GATE_H = 2.4; // about the painted wall height, so the gate stands like the walls around it
  const gates = (meta.gates || []).map(gm => {
    const along = gm.axis === 'z' ? [wx(gm.from), wx(gm.to)] : [wz(gm.from), wz(gm.to)];
    const at = gm.axis === 'z' ? wz(gm.at) : wx(gm.at);
    const len = along[1] - along[0], mid = (along[0] + along[1]) / 2;
    const g = new T.Group();
    g.position.set(gm.axis === 'z' ? mid : at, 0, gm.axis === 'z' ? at : mid);
    if (gm.axis === 'x') g.rotation.y = Math.PI / 2;
    const tex = gateTex.clone(); tex.repeat.set(len / 1.2, 1); tex.needsUpdate = true; keep(tex);
    const mats = [];
    const mat = o => { const m = keep(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, ...o })); mats.push([m, m.opacity]); return m; };
    const wallMat = mat({ map: tex, side: T.DoubleSide, opacity: .85 });
    const curtain = keep(new T.PlaneGeometry(len, GATE_H));
    const walls = [-.18, .18].map(dz => { const w = new T.Mesh(curtain, wallMat); w.position.set(0, GATE_H / 2, dz); g.add(w); return w; });
    const edgeMat = mat({ color: 0xff5a5a, opacity: .95 });
    const edge = new T.Mesh(keep(new T.BoxGeometry(len, .07, .42)), edgeMat); edge.position.y = GATE_H; g.add(edge);
    const postMat = mat({ color: 0xd9142a, opacity: .95 });
    const postGeo = keep(new T.BoxGeometry(.22, GATE_H + .25, .5));
    for (const x of [-len / 2, len / 2]) { const p = new T.Mesh(postGeo, postMat); p.position.set(x, (GATE_H + .25) / 2, 0); g.add(p); }
    const glow = new T.Mesh(keep(new T.PlaneGeometry(len + .8, 2.6)), mat({ map: glowTex, opacity: .9 }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = .04; g.add(glow);
    root.add(g);
    return { ...gm, at, lo: along[0], hi: along[1], g, walls, mats, tex, open: false, fade: 1 };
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
  function updateGates(dt) {
    for (const gt of gates) {
      gt.fade = Math.max(0, Math.min(1, gt.fade + (gt.open ? -dt / .6 : dt / .3)));
      gt.g.visible = gt.fade > 0;
      if (!gt.g.visible) continue;
      const pulse = .8 + .2 * Math.sin(time * 6);
      for (const [m, o] of gt.mats) m.opacity = o * gt.fade * pulse;
      gt.g.scale.y = .15 + .85 * gt.fade; // sinks into the floor as it opens
      gt.tex.offset.x = (time * .35) % 1;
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
