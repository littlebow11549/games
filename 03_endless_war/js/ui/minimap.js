// Navigation is read-only: use the same room and corridor geometry that drives collision.
const NS = 'http://www.w3.org/2000/svg';
const W = 164, H = 105, INSET = 9;
const labels = {
  'zh-Hant': ['小地圖','展開小地圖','縮小小地圖','目前位置','通道','北'],
  'zh-Hans': ['小地图','展开小地图','缩小小地图','当前位置','通道','北'],
  'ja': ['ミニマップ','ミニマップを拡大','ミニマップを縮小','現在地','通路','北'],
  'ko': ['미니맵','미니맵 확대','미니맵 축소','현재 위치','통로','북'],
  'es': ['Minimapa','Ampliar minimapa','Reducir minimapa','Posición actual','Pasillo','N'],
  'en': ['Minimap','Expand minimap','Shrink minimap','Current position','Corridor','N'],
};
const locale = lang => labels[lang] ?? labels[lang?.split('-')[0]] ?? labels.en;
const pointInside = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const svg = (doc, tag, props) => {
  const el = doc.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, String(v));
  return el;
};
export function createProjection(map) {
  const rects = [...map.rooms, ...map.links.flatMap(l => l.segs)];
  const x0 = Math.min(...rects.map(r => r.x0)), z0 = Math.min(...rects.map(r => r.z0));
  const x1 = Math.max(...rects.map(r => r.x1)), z1 = Math.max(...rects.map(r => r.z1));
  const spanX = Math.max(1, x1 - x0), spanZ = Math.max(1, z1 - z0);
  const scale = Math.min((W - 2 * INSET) / spanX, (H - 2 * INSET) / spanZ);
  const left = (W - scale * spanX) / 2, top = (H - scale * spanZ) / 2;
  return { scale, point: (x, z) => [left + (x - x0) * scale, top + (z - z0) * scale] };
}
export function discover(map, visited, x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const room = map.rooms.find(r => pointInside(r, x, z));
  if (room) visited.add(room.id);
  return room?.id ?? null;
}
export function visibleLinks(map, visited, unlocked, sealed) {
  return map.links.flatMap(l => {
    const a = visited.has(l.a), b = visited.has(l.b);
    if (!a && !b) return [];
    const path = a ? l.path : [...l.path].reverse();
    const [p, q] = path;
    const approach = { x: p.x + .8 * (q.x - p.x), z: p.z + .8 * (q.z - p.z) };
    return [{
      points: a && b ? path : [p, approach],
      stub: !a || !b,
      barricade: l.lock && !unlocked?.has(l.i) && a ? l.lock.at : null,
      combat: l.a === sealed ? l.pa : l.b === sealed ? l.pb : null,
    }];
  });
}

export class Minimap {
  constructor(root) {
    this.doc = root.ownerDocument;
    const dock = root.querySelector('#hud');
    if (!dock) return;
    const d = this.doc;
    this.panel = d.createElement('section'); this.panel.className = 'ew-minimap'; this.panel.hidden = true;
    this.toggle = d.createElement('button'); this.toggle.type = 'button'; this.toggle.className = 'ew-mm-toggle';
    this.toggle.setAttribute('aria-expanded', 'false');
    this.toggle.setAttribute('aria-controls', 'ew-minimap-svg');
    this.title = d.createElement('b'); this.title.className = 'ew-mm-title';
    this.zoom = d.createElement('span'); this.zoom.className = 'ew-mm-zoom'; this.zoom.textContent = '＋';
    this.zoom.setAttribute('aria-hidden', 'true'); this.toggle.append(this.title, this.zoom);
    const face = d.createElement('div'); face.className = 'ew-mm-face';
    this.surface = svg(d, 'svg', { id: 'ew-minimap-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', focusable: 'false' });
    this.geometry = svg(d, 'g', {});
    this.marker = svg(d, 'g', { class: 'ew-mm-player' });
    this.marker.append(svg(d, 'circle', { r: 6.5 }), svg(d, 'path', { d: 'M0 -5 L4 4 L0 2.5 L-4 4 Z' }));
    this.surface.append(this.geometry, this.marker);
    this.north = d.createElement('i'); this.north.className = 'ew-mm-north'; this.north.setAttribute('aria-hidden', 'true');
    face.append(this.surface, this.north);
    this.location = d.createElement('div'); this.location.className = 'ew-mm-location';
    this.panel.append(this.toggle, face, this.location); dock.append(this.panel);

    this.toggle.addEventListener('click', () => this.expand(!this.expanded));
    this.expanded = false;
  }
  expand(on) {
    this.expanded = on;
    this.panel.toggleAttribute('data-expanded', on);
    this.toggle.setAttribute('aria-expanded', String(on));
    this.zoom.textContent = on ? '−' : '＋';
    if (this.language) this.toggle.setAttribute('aria-label', this.language[on ? 2 : 1]);
  }
  draw(stage, current) {
    const d = this.doc, map = stage.map, { point, scale } = this.projection, fragment = d.createDocumentFragment();
    const links = visibleLinks(map, this.visited, stage.openLocks, stage.sealed);
    for (const l of links) {
      fragment.append(svg(d, 'polyline', {
        points: l.points.map(p => point(p.x, p.z).map(n => n.toFixed(1)).join(',')).join(' '),
        class: l.stub ? 'ew-mm-link ew-mm-stub' : 'ew-mm-link',
        'stroke-width': Math.max(2, 3.4 * scale),
      }));
    }
    for (const room of map.rooms) {
      if (!this.visited.has(room.id)) continue;
      const [x, y] = point(room.x0, room.z0), state = stage.rooms?.[room.id];
      fragment.append(svg(d, 'rect', { x, y, width: room.w * scale, height: room.h * scale, rx: 1,
        class: 'ew-mm-room' + (room.id === current ? ' ew-mm-current' : '') +
          (room.id === stage.sealed ? ' ew-mm-sealed' : '') + (state?.cleared ? ' ew-mm-cleared' : ''),
      }));
    }
    for (const l of links) {
      for (const [p, kind] of [[l.barricade, 'locked'], [l.combat, 'combat']]) {
        if (!p) continue;
        const [x, y] = point(p.x, p.z);
        fragment.append(svg(d, 'rect', { x: -2.15, y: -2.15, width: 4.3, height: 4.3, rx: .6,
          class: 'ew-mm-' + kind, transform: `translate(${x} ${y}) rotate(45)` }));
      }
    }
    this.geometry.replaceChildren(fragment);
  }
  update(g) {
    if (!this.panel) return;
    const stage = g.stage, h = g.party?.active;
    const visible = g.phase === 'combat' && !g.paused && !g.storyOn && Boolean(stage?.map?.rooms?.length && h);
    if (this.panel.hidden === visible) this.panel.hidden = !visible;
    if (!stage || !stage.map?.rooms?.length) { this.stage = null; return; }
    if (!h) return;
    if (stage !== this.stage) {
      this.stage = stage; this.visited = new Set();
      if (stage.map.start) this.visited.add(stage.map.start);
      this.projection = createProjection(stage.map); this.key = ''; this.lastLocation = '';
      this.expand(false);
    }
    if (!visible) return;
    const language = locale(this.doc.documentElement.lang);
    if (language !== this.language) {
      this.language = language; this.title.textContent = language[0]; this.north.textContent = language[5];
      this.toggle.setAttribute('aria-label', language[this.expanded ? 2 : 1]); this.lastLocation = '';
    }
    const current = discover(stage.map, this.visited, h.x, h.z);
    const room = stage.map.byId[current];
    const name = room ? (room.name || room.label || language[3]) : language[4];
    if (name !== this.lastLocation) {
      this.lastLocation = name; this.location.textContent = name;
      this.surface.setAttribute('aria-label', `${language[0]} · ${language[3]}: ${name}`);
    }
    const key = [current, stage.sealed, ...this.visited, ...[...(stage.openLocks ?? [])].map(i => 'l' + i),
      ...[...this.visited].filter(id => stage.rooms?.[id]?.cleared).map(id => 'c' + id)].join('|');
    if (key !== this.key) { this.key = key; this.draw(stage, current); }
    const [x, y] = this.projection.point(h.x, h.z);
    const fx = h.face?.x ?? 0, fz = h.face?.z ?? -1;
    const angle = Math.atan2(fx, -fz) * 180 / Math.PI;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const pose = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)})`;
      if (this.marker.getAttribute('transform') !== pose) this.marker.setAttribute('transform', pose);
    }
  }
}
