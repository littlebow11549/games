import { stormHorizon } from './studio-light.js';
// Moving air of the storm city: cloud sea, front, rain, gust markings and lightning.
import * as THREE from 'three';

const flat = 'varying vec3 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';

export function cloudSea(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: { time: clock.time, flash: clock.flash, drift: clock.drift, noise: { value: noise }, cell: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, 0)) } },
    vertexShader: flat,
    fragmentShader: `varying vec3 at; uniform float time,flash,drift; uniform sampler2D noise; uniform vec3 cell[3];
      float height(vec2 p){ vec2 q=p*.0105+vec2(time*.004+drift*.02,time*.0026);
        float w=texture2D(noise,q*.6).r; vec2 k=q+vec2(w*.32,-w*.24);
        return texture2D(noise,k).r*.66+texture2D(noise,k*3.1+time*.004).g*.34; }
      void main(){
        float a=height(at.xz), b=height(at.xz+vec2(-2.4,-3.1));
        float light=clamp((a-b)*4.6+.42,0.,1.), crest=smoothstep(.40,.67,a);
        vec3 c=mix(vec3(.013,.014,.052),vec3(.030,.034,.115),crest);
        c=mix(c,vec3(.085,.115,.30),crest*light*.85);
        c+=vec3(.42,.20,.19)*pow(crest*light,3.)*.16;
        for(int i=0;i<3;i++){ float d=length(at.xz-cell[i].xy); c+=vec3(.50,.34,1.)*cell[i].z*exp(-d*d*.011)*(.25+a*1.25); }
        c+=vec3(.16,.14,.36)*flash*(.2+crest*.7);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  stormHorizon(mat,keep);
  const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(420, 460).rotateX(-Math.PI / 2)), mat);
  sea.position.set(60, -13, 76); sea.name = 'CloudSea';
  // Discharges inside the cloud wander from cell to cell.
  let next = 0, i = 0;
  return { sea, update(dt, focus, still) {
    const cells = mat.uniforms.cell.value;
    for (const c of cells) c.z = Math.max(0, c.z - dt * (1.6 + c.z));
    if (still || (next -= dt) > 0) return;
    next = .8 + ((i * .618) % 1) * 1.9;
    cells[i++ % 3].set(focus.x + ((i * .754) % 1 - .5) * 44, focus.z - 30 + ((i * .569) % 1) * 52, .9);
  } };
}

// Loose scud between the decks and the cloud sea.
export function scud(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: { time: clock.time, flash: clock.flash, noise: { value: noise } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 q; varying float id; uniform float time; void main(){ q=uv-.5; vec4 w=instanceMatrix*vec4(position,1.); id=w.z; w.x+=mod(time*1.5+id*7.,90.)-45.; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 q; varying float id; uniform float time,flash; uniform sampler2D noise;
      void main(){ float n=texture2D(noise,q*.55+vec2(id*.137-time*.006,id*.071)).r; float a=smoothstep(.34,.72,n+.42-length(q)*1.25)*.34;
        if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.085,.07,.20),vec3(.10,.12,.29),smoothstep(.45,.75,n+q.y*-.3))+flash*vec3(.2,.17,.4),a);
        #include <colorspace_fragment>
      }`,
  }));
  const m = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat, 18)), at = new THREE.Matrix4();
  for (let i = 0; i < 18; i++) m.setMatrixAt(i, at.makeScale(26 + i % 4 * 6, 1, 11 + i % 3 * 4).setPosition(60 + ((i * .618) % 1 - .5) * 90, -6.5 - (i % 3), -14 + i * 11));
  m.frustumCulled = false; m.renderOrder = -8; m.name = 'Scud';
  return m;
}

// The front: ragged sheets rolling over whatever lies south of its line.
export function stormFront(keep, clock, noise) {
  const geo = keep(new THREE.BufferGeometry()), p = [], idx = [];
  for (let i = 0; i < 4; i++) { const y = .22 + i * .62, o = i * 1.1; p.push(-32, y, o, 32, y, o, 32, y, 40, -32, y, 40); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx);
  const mat = keep(new THREE.ShaderMaterial({
    uniforms: { time: clock.time, flash: clock.flash, edge: { value: 0 }, noise: { value: noise } }, transparent: true, depthWrite: false,
    vertexShader: flat,
    fragmentShader: `varying vec3 at; uniform float time,flash,edge; uniform sampler2D noise;
      void main(){ float n=texture2D(noise,at.xz*.034+vec2(at.y*.13,time*.055)).r, m=texture2D(noise,at.xz*.093+vec2(-time*.03,time*.1+at.y*.2)).g;
        float d=at.z-edge-(n*9.-4.2); float a=smoothstep(0.,5.,d)*smoothstep(.27,.62,n*.6+m*.5)*(.44-.07*at.y);
        if(a<.012) discard;
        float rim=smoothstep(3.2,0.,d); vec3 c=mix(vec3(.055,.028,.15),vec3(.30,.19,.60),m*m*1.5)+vec3(.55,.30,1.)*rim*.45;
        float spark=smoothstep(.90,.99,texture2D(noise,at.xz*.05+floor(time*3.)*.37).b)*step(.55,fract(sin(floor(time*3.)*91.7)*431.));
        gl_FragColor=vec4(c+flash*vec3(.35,.28,.6)+spark*vec3(.5,.4,1.)*.5,a);
        #include <colorspace_fragment>
      }`,
  }));
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 0; mesh.name = 'StormFront';
  return { mesh, update(edge, x) { mat.uniforms.edge.value = edge; mesh.position.set(x, 0, edge - 4); } };
}

export function rain(keep, clock) {
  const n = 420, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { p.set([(i * .618034) % 1, (i * .754877) % 1, (i * .569840) % 1], (i * 2 + j) * 3); e[i * 2 + j] = j; }
  const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('end', new THREE.BufferAttribute(e, 1));
  const mat = keep(new THREE.ShaderMaterial({ uniforms: { time: clock.time, flash: clock.flash, gust: clock.gust, focus: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float end; uniform float time; uniform vec3 focus; uniform vec2 gust; varying float a;
      void main(){ vec3 box=vec3(34.,15.,36.), q=position*box; vec3 v=vec3(-3.+gust.x*13.,-23.,1.5+gust.y*13.); q=mod(q+v*time-focus,box)-box*.5; vec3 w=focus+q+vec3(0.,6.,-3.)-v*end*.034*(1.+length(gust)*.6);
        a=(1.-end)*.42+.04; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: 'varying float a; uniform float flash; void main(){ gl_FragColor=vec4(vec3(.62,.68,1.)*(1.+flash),a); }' }));
  const lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; lines.renderOrder = 7; lines.name = 'Rain';
  return { lines, update: focus => mat.uniforms.focus.value.copy(focus) };
}

// Gust markings: first thin contour lines crawl along the deck, then ribbons race through.
export function gustField(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({ uniforms: { time: clock.time, noise: { value: noise }, dir: { value: new THREE.Vector2(1, 0) }, warn: { value: 0 }, blow: { value: 0 }, box: { value: new THREE.Vector4() }, lee: { value: Array.from({ length: 4 }, () => new THREE.Vector2(9999, 0)) } },
    transparent: true, depthWrite: false, vertexShader: flat,
    fragmentShader: `varying vec3 at; uniform float time,warn,blow; uniform vec2 dir,lee[4]; uniform vec4 box; uniform sampler2D noise;
      void main(){ vec2 along=dir, side=vec2(-dir.y,dir.x); float u=dot(at.xz,along), v=dot(at.xz,side);
        float bend=(texture2D(noise,at.xz*.035).r-.5)*2.6; v+=bend;
        float speed=mix(5.,21.,blow), lane=floor(v/1.15), k=fract(sin(lane*127.1)*43758.5), x=(u-time*speed)*mix(.115,.07,blow)+k;
        float cell=fract(x), body=smoothstep(.0,.55,cell)*smoothstep(1.,.93,cell), core=abs(fract(v/1.15)-.5);
        float ribbon=smoothstep(mix(.10,.16,blow),.02,core)*body;
        // Chevrons state the direction before anything moves.
        float cu=mod(u-time*2.2,3.4)-1.7, cv=mod(v,3.45)-1.725; float chev=smoothstep(.15,.05,abs(cu+abs(cv)*.9-.35))*step(abs(cv),.72);
        vec2 edge=min(at.xz-box.xy,box.zw-at.xz); float room=smoothstep(0.,.7,min(edge.x,edge.y));
        float calm=1.; for(int i=0;i<4;i++){ vec2 d=at.xz-lee[i]; float a=dot(d,along), b=abs(dot(d,side)); calm*=1.-smoothstep(1.55,1.0,b)*step(-.4,a)*smoothstep(4.2,3.4,a); }
        float a=(ribbon*(.34*warn+.72*blow)+chev*warn*(1.-blow)*.85)*room*calm;
        if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.55,.9,1.),vec3(.93,.98,1.),blow),a); }` }));
  const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat); mesh.visible = false; mesh.renderOrder = 2; mesh.name = 'Gust';
  return { mesh, show(room, dir, warn, blow, lee = []) {
    mesh.visible = warn > 0 || blow > 0; if (!mesh.visible) return;
    const u = mat.uniforms; u.dir.value.set(dir[0], dir[1]); u.warn.value = warn; u.blow.value = blow; u.box.value.set(room.x0, room.z0, room.x1, room.z1);
    u.lee.value.forEach((p, i) => lee[i] ? p.set(lee[i][0], lee[i][1]) : p.set(9999, 0));
    mesh.scale.set(room.w, 1, room.h); mesh.position.set(room.cx, .07, room.cz);
  } };
}

// Forked bolts stand upright and face the fixed camera heading.
export function bolts(keep) {
  const pool = [], mats = [];
  const shape = seed => {
    const p = [], q = []; let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const run = (x, y, steps, len, w, lean) => { for (let i = 0; i < steps; i++) {
      const nx = x + (r() - .5) * 1.5 + lean, ny = y - len, a = w * (1 - i / steps * .35), b = w * (1 - (i + 1) / steps * .35);
      for (const [k, glow] of [[4.6, 0], [1, 1]]) { p.push(x - a * k, y, glow * .02, x + a * k, y, glow * .02, nx + b * k, ny, glow * .02, x - a * k, y, glow * .02, nx + b * k, ny, glow * .02, nx - b * k, ny, glow * .02); for (const e of [-1, 1, 1, -1, 1, -1]) q.push(e, glow); }
      if (w > .06 && r() > .62) run(nx, ny, 4, len * .7, w * .45, r() > .5 ? .55 : -.55);
      x = nx; y = ny; } return x; };
    const end = run(0, 15, 14, 15 / 14, .085, 0); for (let i = 0; i < p.length; i += 3) p[i] -= end * (1 - p[i + 1] / 15);
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('arc', new THREE.Float32BufferAttribute(q, 2)); return g;
  };
  const shapes = [31, 877, 4021, 90001].map(shape);
  for (let i = 0; i < 4; i++) {
    const mat = keep(new THREE.ShaderMaterial({ uniforms: { life: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'attribute vec2 arc; varying vec2 q; void main(){ q=arc; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 q; uniform float life; void main(){ float soft=pow(1.-abs(q.x),2.2); vec3 c=mix(vec3(.50,.26,1.)*soft*.75,vec3(1.5,1.4,1.9)*(1.-abs(q.x)*.4),q.y); gl_FragColor=vec4(c*life,1.); }' }));
    const m = new THREE.Mesh(shapes[i], mat); m.visible = false; m.renderOrder = 8; m.frustumCulled = false; pool.push(m); mats.push(mat);
  }
  let n = 0;
  return { pool, strike(x, z, size = 1) { const i = n++ % 4, m = pool[i]; m.position.set(x, 0, z); m.scale.set((n % 2 ? 1 : -1) * size, size, 1); m.visible = true; mats[i].uniforms.life.value = 1.25; },
    update(dt) { pool.forEach((m, i) => { if (!m.visible) return; const u = mats[i].uniforms.life; u.value -= dt * 3.4; if (u.value <= 0) m.visible = false; }); } };
}

// Cloud banks hide both platforms while the carriage is moving.
export function rushing(keep, clock, noise) {
  const mat = keep(new THREE.ShaderMaterial({ uniforms: { time: clock.time, flash: clock.flash, on: { value: 0 }, noise: { value: noise } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 at; varying vec2 q; void main(){ q=uv; vec4 w=modelMatrix*vec4(position,1.); at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 at; varying vec2 q; uniform float time,flash,on; uniform sampler2D noise;
      void main(){ float n=texture2D(noise,vec2(at.x*.012-time*.62,at.z*.05)).r, s=texture2D(noise,vec2(at.x*.006-time*1.1,at.z*.42)).g;
        vec3 c=mix(vec3(.028,.024,.085),vec3(.10,.10,.27),smoothstep(.35,.75,n))+vec3(.45,.52,.95)*smoothstep(.70,.86,s)*.4+flash*vec3(.2,.17,.4);
        float a=on*smoothstep(0.,.05,q.y); if(a<.01) discard; gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` }));
  const geo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), group = new THREE.Group();
  for (const [x, y, z, w, h, turn] of [[58, 2.9, 6.6, 120, 40, 0], [58, 1.1, 58, 120, 42, Math.PI]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, 1, h); m.rotation.y = turn; m.renderOrder = 5; group.add(m); }
  group.visible = false; group.name = 'Ride';
  return { group, set(v) { mat.uniforms.on.value = v; group.visible = v > 0; } };
}
