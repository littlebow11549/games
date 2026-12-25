import { SCREEN } from './screen-light.js';
// 投射物：我方狐火與敵方吐息、點射。命中判定走 hitShape 之外的簡單圓形。
import * as THREE from 'three';

const geo = new THREE.SphereGeometry(1, 8, 6);

const FLIGHT_ART = { enemy02_spit: 'spit', enemy07_burst: 'tracer' };

// 白芷狐火：浮空的白芯、青藍球殼、兩道淡出的火尾。
const foxSphere = new THREE.SphereGeometry(1, 16, 12);
const foxVertex = `
  varying vec3 vP, vN, vEye;
  varying vec2 vUv;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    vP = position; vN = normalize(normalMatrix * normal); vEye = -eye.xyz; vUv = uv;
    gl_Position = projectionMatrix * eye;
  }
`;
const foxHeader = `
  varying vec3 vP, vN, vEye;
  varying vec2 vUv;
  uniform float uTime;
`;
function foxMaterial(body) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: foxVertex,
    fragmentShader: foxHeader + body,
    ...SCREEN,
  });
}
const foxTrail = new THREE.BufferGeometry();
{
  const positions = [], normals = [], uv = [], indices = [];
  const steps = 12, sides = 7;
  for (let branch = 0; branch < 2; branch++) {
    const side = branch ? -1 : 1, offset = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, rx = Math.sin(t * 3.8) * 0.41 * side, ry = t * t * (branch ? -0.30 : 0.40);
      const r = (1 - t) * (branch ? 0.28 : 0.47) + 0.003;
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * 2 * Math.PI, nx = Math.cos(a), ny = Math.sin(a);
        positions.push(rx + nx * r, ry + ny * r, -0.26 - t * (branch ? 2.6 : 3.3));
        normals.push(nx, ny, 0); uv.push(t, j / sides);
        if (i && j) {
          const k = offset + i * (sides + 1) + j, b = k - sides - 1;
          indices.push(b - 1, k, b, b - 1, k - 1, k);
        }
      }
    }
  }
  foxTrail.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  foxTrail.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  foxTrail.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  foxTrail.setIndex(indices);
}

function createFoxOrb(r, dir, reduced) {
  const group = new THREE.Group();
  group.userData.foxOrb = true;
  group.rotation.y = Math.atan2(dir.x, dir.z);
  const core = new THREE.Mesh(foxSphere, foxMaterial(`
    void main() {
      float facing = max(dot(normalize(vN), normalize(vEye)), 0.);
      float flame = sin(10. * vP.x + 5. * vP.z - 18. * uTime + 1.4 * sin(8. * vP.y));
      float pearl = smoothstep(.12, .94, facing + .15 * flame);
      vec3 body = mix(vec3(.02, .43, .78), vec3(.27, 1., .9), smoothstep(.05, .41, facing));
      gl_FragColor = vec4(mix(body, vec3(.97, 1., .99), pearl), 1.);
    }
  `));
  const aura = new THREE.Mesh(foxSphere, foxMaterial(`
    void main() {
      float f = clamp(dot(normalize(vN), normalize(vEye)), 0., 1.);
      float a = pow(f, 3.2) * .66;
      gl_FragColor = vec4(vec3(.15, .85, 1.) * a, a);
    }
  `));
  const tail = new THREE.Mesh(foxTrail, foxMaterial(`
    void main() {
      float t = vUv.x;
      float f = abs(dot(normalize(vN), normalize(vEye)));
      float pulse = .70 + .30 * sin(t * 15. - uTime * 20.);
      float edge = pow(f, .62);
      vec3 col = mix(vec3(.86, 1., .99), vec3(.03, .78, .66), smoothstep(.04,.79,t));
      float a = pow(1.-t, 1.6) * pulse * (.24+.63*edge);
      gl_FragColor = vec4(col * a, a);
    }
  `));
  const size = Math.max(.26, r * 1.45);
  core.scale.setScalar(size);
  aura.scale.setScalar(size * 2.35);
  tail.scale.set(size * .74, size * .65, size * 1.40);
  tail.visible = !reduced;
  group.add(core, aura, tail);
  return group;
}

function disposeFlight(mesh) {
  if (mesh.userData.foxOrb) for (const layer of mesh.children) layer.material.dispose();
  else mesh.material.dispose();
}

export class Projectiles {
  constructor(g) { this.g = g; this.list = []; }

  spawn({ team, attackId, x, z, dir, speed, range, r = 0.25, dmg, knock = 0, homing = false, pierce = 0, dot = null, from = null, color = 0xffffff, hero = null, meta = {} }) {
    const art = this.g.fx.enemyArt, kind = FLIGHT_ART[attackId];
    const painted = kind && art?.mesh(kind, kind === 'spit' ? 1.8 : 2.2, dir);
    const fox = team === 'hero' && hero?.id === 'baizhi' && (meta.attackId === 'baizhi_atk' || meta.skill === true);
    const m = fox ? createFoxOrb(r, dir, this.g.reduceMotion) : painted || new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, ...SCREEN }));
    if (!painted && !fox) m.scale.setScalar(r);
    m.position.set(x, 1.0, z);
    this.g.scene.add(m);
    const p = { team, age: 0, x, z, vx: dir.x * speed, vz: dir.z * speed, speed, left: range, r, dmg, knock, homing, pierce, dot, from, m, hero, hit: new Set(), meta: kind === 'spit' ? { ...meta, pool: true } : meta };
    if (this.g.fx.ink?.shot?.(p)) { p.inked = true; m.visible = false; if (kind === 'tracer') this.g.fx.ink.star('foe', x, 1, z, .8, { life: .16, n: 9 }); }
    else if (kind === 'tracer') art?.play('muzzle', x, 1, z, 1.1, 0.12, dir);
    this.list.push(p);
  }

  update(dt) {
    const g = this.g;
    this.list = this.list.filter((p) => {
      let dead = false;
      if (p.homing && p.team === 'hero') {
        const t = g.nearestFoe(p.x, p.z, 8);
        if (t) {
          const dx = t.x - p.x, dz = t.z - p.z, l = Math.hypot(dx, dz) || 1;
          const k = Math.min(1, 8 * dt);
          p.vx += ((dx / l) * p.speed - p.vx) * k; p.vz += ((dz / l) * p.speed - p.vz) * k;
        }
      }
      const sx = p.vx * dt, sz = p.vz * dt;
      p.x += sx; p.z += sz; p.left -= Math.hypot(sx, sz);
      p.m.position.set(p.x, 1.0, p.z);
      if (p.m.userData.enemyFx) {
        p.age += dt;
        g.fx.enemyArt.setFrame(p.m, p.age);
      } else if (p.m.userData.foxOrb) {
        p.age += dt;
        p.m.rotation.y = Math.atan2(p.vx, p.vz);
        p.m.children[2].visible = !g.reduceMotion;
        for (const layer of p.m.children) layer.material.uniforms.uTime.value = g.reduceMotion ? 0 : p.age;
      }
      if (p.left <= 0 || !g.canWalk(p.x, p.z, 0.05)) {
        dead = true;
        if (p.meta.pool && !g.fx.ink?.pool?.(p.x - sx, p.z - sz, 1.05, 1.15)) g.fx.enemyArt?.play('pool', p.x - sx, 0.035, p.z - sz, 2.3, 1.15);
      }
      if (!dead && p.team === 'hero') {
        for (const f of g.foes) {
          if (f.dead || p.hit.has(f)) continue;
          if (Math.hypot(f.x - p.x, f.z - p.z) <= f.radius + p.r) {
            p.hit.add(f);
            const dealt = g.party.dealDamage(f, p.dmg, { knock: p.knock, dir: { x: p.vx, z: p.vz }, hero: p.hero, ...p.meta });
            if (dealt > 0 && g.fx.ink) g.fx.ink.hit(p.hero?.id, f, { x: p.vx, z: p.vz });
            else if (dealt > 0 && p.meta?.attackId === 'hailan_atk') g.reviewFx?.play('hailan_arc', {x:p.x,z:p.z}, {dir:{x:p.vx,z:p.vz}});
            if (p.hit.size > p.pierce) { dead = true; break; }
          }
        }
      } else if (!dead && p.team === 'foe') {
        const h = g.party.active;
        const miner = p.from?.target;
        if (g.party.bf.absorbs(p)) dead = true;
        else if (miner?.alive && Math.hypot(miner.x - p.x, miner.z - p.z) <= miner.radius + p.r) { miner.hurt(p.dmg); dead = true; }
        else if (h && Math.hypot(h.x - p.x, h.z - p.z) <= h.radius + p.r) {
          g.damageHero(p.dmg, { from: p.from, knock: p.knock, dir: { x: p.vx, z: p.vz }, dot: p.dot, shot: true });
          dead = true;
        }
      }
      if (dead) { p.gone = true; g.scene.remove(p.m); disposeFlight(p.m); }
      return !dead;
    });
  }
  clear() { for (const p of this.list) { p.gone = true; this.g.scene.remove(p.m); disposeFlight(p.m); } this.list = []; }
}
