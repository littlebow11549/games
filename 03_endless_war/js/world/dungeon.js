// dungeon.json -> 灰盒地圖。純資料運算（不依賴 THREE），測試可直接在 node 執行。
// 世界座標：x 向東、z 向南（dungeon 的 y）。房間 x、z 是西北角。
import { WORLD } from '../core/config.js';

// 關卡檔 doors[].side 的方位字（北南東西）。以 Unicode 跳脫寫出。
const SIDE = { '\u5317': 'N', '\u5357': 'S', '\u6771': 'E', '\u897f': 'W' };
const OUT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
export { SIDE };

const overlaps = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
const rectOf = (x0, z0, x1, z1) => ({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
const inRect = (r, x, z, pad = 0) => x >= r.x0 + pad && x <= r.x1 - pad && z >= r.z0 + pad && z <= r.z1 - pad;
export { inRect };

function sideFor(a, b) {
  const dx = b.cx - a.cx, dz = b.cz - a.cz;
  const sx = Math.abs(dx) / ((a.w + b.w) / 2), sz = Math.abs(dz) / ((a.h + b.h) / 2);
  return sx > sz ? (dx > 0 ? 'E' : 'W') : (dz > 0 ? 'S' : 'N');
}

function doorPoint(room, side, t) {
  switch (side) {
    case 'N': return { x: room.x0 + room.w * t, z: room.z0 };
    case 'S': return { x: room.x0 + room.w * t, z: room.z0 + room.h };
    case 'W': return { x: room.x0, z: room.z0 + room.h * t };
    default: return { x: room.x0 + room.w, z: room.z0 + room.h * t };
  }
}

function pathRects(points, hw) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i], q = points[i + 1];
    // 先取兩端的最小／最大值再向外加寬；之前直接用 p-hw、q+hw，往負方向的走廊會縮成細條甚至斷開
    out.push({ x0: Math.min(p.x, q.x) - hw, z0: Math.min(p.z, q.z) - hw, x1: Math.max(p.x, q.x) + hw, z1: Math.max(p.z, q.z) + hw });
  }
  return out;
}

export function buildMap(d) {
  const { corridorW, doorW, corridorOut } = WORLD;
  const rooms = d.rooms.map((r) => ({
    id: r.id, label: r.label, name: r.name, type: r.type, x0: r.x, z0: r.y, w: r.w, h: r.h,
    x1: r.x + r.w, z1: r.y + r.h, cx: r.x + r.w / 2, cz: r.y + r.h / 2,
    fight: r.fight ?? null, bless: r.bless ?? null, grants: r.grants ?? null, boss: r.boss ?? null,
    shard: r.shard ?? null, elite: r.elite ?? null, minutes: r.minutes ?? 0, hardCheckpoint: !!r.hardCheckpoint, open: r.open ?? [],
  }));
  const byId = Object.fromEntries(rooms.map((r) => [r.id, r]));
  const links = d.links.map((l, i) => {
    const a = byId[l.a], b = byId[l.b];
    return { i, a: l.a, b: l.b, needs: l.needs ?? null, oneWay: !!l.oneWay, sideA: sideFor(a, b), sideB: null, pa: null, pb: null, segs: [] };
  });
  for (const l of links) l.sideB = OPP[l.sideA];

  // 每面牆上的門依對向房間座標排序，平均分布
  const slots = {};
  for (const l of links) {
    for (const [rid, side, other] of [[l.a, l.sideA, l.b], [l.b, l.sideB, l.a]]) {
      const k = `${rid}:${side}`;
      (slots[k] ??= []).push({ l, end: rid === l.a ? 'a' : 'b', key: side === 'N' || side === 'S' ? byId[other].cx : byId[other].cz });
    }
  }
  const doors = [];
  for (const [k, arr] of Object.entries(slots)) {
    const [rid, side] = k.split(':');
    arr.sort((p, q) => p.key - q.key);
    arr.forEach((s, idx) => {
      const pt = doorPoint(byId[rid], side, (idx + 1) / (arr.length + 1));
      s.l[s.end === 'a' ? 'pa' : 'pb'] = pt;
      doors.push({ room: rid, side, ...pt, link: s.l.i });
    });
  }

  const hw = corridorW / 2;
  for (const l of links) {
    const oa = OUT[l.sideA], ob = OUT[l.sideB];
    const e1 = { x: l.pa.x + oa[0] * corridorOut, z: l.pa.z + oa[1] * corridorOut };
    const e2 = { x: l.pb.x + ob[0] * corridorOut, z: l.pb.z + ob[1] * corridorOut };
    const vert = oa[0] === 0;
    // 轉折點依序嘗試（先中點，再往兩端掃），取第一條不穿過其他房間的路線；都不行才用中點
    const others = rooms.filter((r) => r.id !== l.a && r.id !== l.b);
    // 也不能和已鋪好的走廊交叉（交叉口會讓玩家繞過鎖門或單向門）；共用同一房間的走廊不算
    const placed = links.filter((k) => k.segs.length && ![k.a, k.b].some((id) => id === l.a || id === l.b)).flatMap((k) => k.segs);
    const clear = (path) => pathRects(path, hw).every((sg) => others.every((r) => !overlaps(sg, r, 0.3)) && placed.every((q) => !overlaps(sg, q, 0.3)));
    const cands = [];
    const ts = [0.5]; for (let k = 1; k < 20; k++) ts.push(0.5 - k * 0.025, 0.5 + k * 0.025);
    if (vert && ob[0] === 0) for (const t of ts) { const mz = e1.z + (e2.z - e1.z) * t; cands.push([{ x: e1.x, z: mz }, { x: e2.x, z: mz }]); }
    else if (!vert && ob[1] === 0) for (const t of ts) { const mx = e1.x + (e2.x - e1.x) * t; cands.push([{ x: mx, z: e1.z }, { x: mx, z: e2.z }]); }
    // 直線被房間整個擋住時，從擋路房間的左右（或上下）外側繞過去
    const sideX = others.flatMap((r) => [r.x0 - hw - 1, r.x1 + hw + 1]), sideZ = others.flatMap((r) => [r.z0 - hw - 1, r.z1 + hw + 1]);
    if (vert && ob[0] === 0) for (const x of sideX) cands.push([{ x: e1.x, z: e1.z }, { x, z: e1.z }, { x, z: e2.z }, { x: e2.x, z: e2.z }]);
    else if (!vert && ob[1] === 0) for (const z of sideZ) cands.push([{ x: e1.x, z: e1.z }, { x: e1.x, z }, { x: e2.x, z }, { x: e2.x, z: e2.z }]);
    else {
      cands.push([vert ? { x: e1.x, z: e2.z } : { x: e2.x, z: e1.z }]);
      // L 形走不通時改走兩個轉折的繞道
      for (const t of [...ts.slice(1), -0.15, 1.15, -0.3, 1.3]) {
        if (vert) { const mz = e1.z + (e2.z - e1.z) * t; cands.push([{ x: e1.x, z: mz }, { x: e2.x, z: mz }]); }
        else { const mx = e1.x + (e2.x - e1.x) * t; cands.push([{ x: mx, z: e1.z }, { x: mx, z: e2.z }]); }
      }
    }
    const len = (m) => [e1, ...m, e2].reduce((a, p, i, arr) => a + (i ? Math.abs(p.x - arr[i - 1].x) + Math.abs(p.z - arr[i - 1].z) : 0), 0);
    const mid = cands.find((m) => m.length <= 2 && clear([l.pa, e1, ...m, e2, l.pb]))
      ?? cands.filter((m) => clear([l.pa, e1, ...m, e2, l.pb])).sort((p, q) => len(p) - len(q))[0] ?? cands[0];
    l.path = [l.pa, e1, ...mid, e2, l.pb];
    l.segs = pathRects(l.path, hw);
    // 鎖門：擋在 a 端門口；單向門：擋住從 b 端房間走進走廊
    if (l.needs) {
      const p = { x: l.pa.x + oa[0] * 1.2, z: l.pa.z + oa[1] * 1.2 };
      l.lock = { key: l.needs[0], rect: rectOf(p.x - doorW / 2 - 0.2, p.z - doorW / 2 - 0.2, p.x + doorW / 2 + 0.2, p.z + doorW / 2 + 0.2), at: p };
    }
    if (l.oneWay) {
      const p = { x: l.pb.x + ob[0] * 0.7, z: l.pb.z + ob[1] * 0.7 };
      const vertOut = ob[0] === 0;
      l.gate = { room: l.b, rect: vertOut ? rectOf(p.x - doorW / 2, p.z - 0.4, p.x + doorW / 2, p.z + 0.4) : rectOf(p.x - 0.4, p.z - doorW / 2, p.x + 0.4, p.z + doorW / 2), at: p };
    }
  }

  // 牆：每個房間四邊，在門口留缺口
  // 開放邊（open）不建牆，另列 edges 供強風判定墜落。
  const walls = [], edges = [];
  for (const r of rooms) {
    for (const side of ['N', 'S', 'W', 'E']) {
      const horizontal = side === 'N' || side === 'S';
      const len = horizontal ? r.w : r.h;
      const origin = horizontal ? r.x0 : r.z0;
      const fixed = side === 'N' ? r.z0 : side === 'S' ? r.z1 : side === 'W' ? r.x0 : r.x1;
      const gaps = doors.filter((dd) => dd.room === r.id && dd.side === side).map((dd) => (horizontal ? dd.x : dd.z)).sort((p, q) => p - q);
      let cur = origin;
      const emit = (from, to) => {
        if (to - from < 0.1) return;
        if (r.open.includes(side)) { edges.push({ room: r.id, side, at: fixed, from, to }); return; }
        walls.push(horizontal ? { x0: from, z0: fixed - 0.25, x1: to, z1: fixed + 0.25 } : { x0: fixed - 0.25, z0: from, x1: fixed + 0.25, z1: to });
      };
      for (const g of gaps) { emit(cur, g - doorW / 2); cur = g + doorW / 2; }
      emit(cur, origin + len);
    }
  }

  shapeRooms(rooms,doors,d.stage);
  const walk = [...rooms.map((r) => ({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, room: r.id })), ...links.flatMap((l) => l.segs.map((s) => ({ ...s, link: l.i })))];
  const bounds = walk.reduce((b, s) => ({ x0: Math.min(b.x0, s.x0), z0: Math.min(b.z0, s.z0), x1: Math.max(b.x1, s.x1), z1: Math.max(b.z1, s.z1) }), { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 });
  return { stage: d.stage, title: d.title, start: d.start, goal: d.goal, blessingCap: d.blessingCap ?? 2, rooms, byId, links, doors, walls, edges, walk, bounds };
}

/** 圓形（半徑 r）是否完全站在可走區內：以四個方向的取樣點判斷 */
export function isWalkable(map, x, z, r = 0.4) {
  const room=roomAt(map,x,z);
  if(room && outsideRim(room,x,z,r)) return false;
  const pts = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]];
  return pts.every(([dx, dz]) => map.walk.some((s) => inRect(s, x + dx, z + dz)));
}

/** 圓形（半徑 r）是否碰到任何一段牆（牆是實心的，門口缺口才可通過） */
export function hitsWall(map, x, z, r = 0.4) {
  return map.walls.some((w) => {
    const cx = Math.max(w.x0, Math.min(x, w.x1)), cz = Math.max(w.z0, Math.min(z, w.z1));
    return (x - cx) ** 2 + (z - cz) ** 2 < r * r;
  });
}

export function roomAt(map, x, z) {
  return map.rooms.find((r) => inRect(r, x, z)) ?? null;
}

/** 關卡內所有鑰匙是否可從起點取得（用鑰匙與鎖逐步展開，確認不會死鎖） */
export function reachability(map) {
  const keys = new Set();
  const seen = new Set([map.start]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const l of map.links) {
      const tryGo = (from, to, allowed) => {
        if (!seen.has(from) || seen.has(to) || !allowed) return;
        if (l.needs && !l.needs.every((k) => keys.has(k))) return;
        seen.add(to); grew = true;
        const g = map.byId[to].grants; if (g) keys.add(g);
      };
      tryGo(l.a, l.b, true);
      tryGo(l.b, l.a, !l.oneWay);
    }
  }
  return { reached: [...seen], keys: [...keys], all: seen.size === map.rooms.length };
}

// Counter-clockwise corner cuts in local coordinates. Keep door landing
// strips open for the whole party, including a diagonal approach.
function shapeRooms(rooms,doors,stage) {
  const widths = WORLD.doorW/2 + 1.15;
  for(const r of rooms) {
    const seed=[...stage+r.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17);
    const openings=doors.filter(d=>d.room===r.id);
    r.rim=[];r.outline=[];
    for(let i=0;i<4;i++){
      const sx=[1,-1,-1,1][i],sz=i<2?1:-1;
      const x=sx===1?r.x0:r.x1, z=sz===1?r.z0:r.z1;
      const code=(seed>>>(i*5))&31;
      let u=r.w*(.17+.035*(code%7)),v=r.h*(.16+.04*((code+3*i)%6));
      for (const p of openings) {
        if (p.z===z) u=Math.min(u,Math.abs(p.x-x)-widths);
        if (p.x===x) v=Math.min(v,Math.abs(p.z-z)-widths);
      }
      if(Math.min(u,v)<.45) { r.outline.push([x,z]); continue; }
      const curve=stage==='2-2'||(stage==='1-1' && code%2===0);
      const steps=curve?6:stage==='6-1'?3:2;
      const points=[];
      for(let j=0;j<=steps;j++) {
        const t=j/steps;
        const cut=curve ? 0 : j===0||j===steps ? 0 : stage==='6-1' ? (j===1?.15:-.055) : ((code%3)-1)*.105;
        const a=curve?1-Math.sin(t*Math.PI/2):1-t+cut;
        const b=curve?1-Math.cos(t*Math.PI/2):t+cut;
        points.push([x+sx*u*a,z+sz*v*b]);
      }
      r.rim.push({x,z,sx,sz,u,v,points});
      r.outline.push(...(i%2?points:[...points].reverse()));
    }
  }
}

// Distance to each finite edge also keeps a large foe out of a notched corner.
export function outsideRim(room,x,z,r=0) {
  for(const c of room.rim??[]) {
    const dx=(x-c.x)*c.sx, dz=(z-c.z)*c.sz;
    if(dx>c.u+r || dz>c.v+r || dx < -r || dz < -r) continue;
    for(let i=1;i<c.points.length;i++) {
      const [ax,az]=c.points[i-1], [bx,bz]=c.points[i];
      const vx=bx-ax,vz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)));
      if ((x-ax-t*vx)**2+(z-az-t*vz)**2 < r*r) return true;
      if ((x-ax)*c.sx<=0 && (x-bx)*c.sx>=0 && (z-az-vz*(x-ax)/vx)*c.sz<0) return true;
    }
  }
  return false;
}
