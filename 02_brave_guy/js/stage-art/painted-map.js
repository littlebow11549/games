// Plan A trial: a painted concept image laid on the ground and stretched along z so the fixed
// ~46° camera foreshortens it back to the painted proportions. Collision comes from PAINTED_MAPS rows.
export const PAINTED_MAPS = Object.freeze({
  '1-1': Object.freeze({
    src: '../../assets/source/pic/scene/brave_guy_scene02_1-1_corridor_concept.png',
    size: [941, 1672],
    // Painted floor rectangle (image px) that must line up with the walkable rows below.
    floorPx: [120, 420, 840, 1360],
    rows: Object.freeze([
      '###########',
      '###..E..###',
      '###.....###',
      '###.....###',
      '###..B..###',
      '###.....###',
      '###.....###',
      '###.....###',
      '####...####',
      '####.S#####',
      '###########',
    ]),
  }),
});

export function dressPaintedMap(T, scene, { id, maze, quality = {} }) {
  const cfg = PAINTED_MAPS[id];
  const root = new T.Group();
  root.name = 'Painted map | ' + id;
  scene.add(root);
  const cell = maze.cell, centre = Math.floor(maze.n / 2);
  let c0 = Infinity, c1 = -Infinity, r0 = Infinity, r1 = -Infinity;
  cfg.rows.forEach((line, r) => [...line].forEach((ch, c) => {
    if (ch === '#') return;
    c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r);
  }));
  const wx0 = (c0 - centre - .5) * cell, wx1 = (c1 - centre + .5) * cell;
  const wz0 = (r0 - centre - .5) * cell, wz1 = (r1 - centre + .5) * cell;
  const [px0, py0, px1, py1] = cfg.floorPx, [iw, ih] = cfg.size;
  const sx = (wx1 - wx0) / (px1 - px0), sz = (wz1 - wz0) / (py1 - py0);
  const w = iw * sx, h = ih * sz;
  const cx = wx0 + (iw / 2 - px0) * sx, cz = wz0 + (ih / 2 - py0) * sz;
  const geo = new T.PlaneGeometry(w, h);
  geo.rotateX(-Math.PI / 2);
  const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: false });
  const plane = new T.Mesh(geo, mat);
  plane.position.set(cx, .03, cz);
  plane.renderOrder = -1;
  root.add(plane);
  new T.TextureLoader().load(new URL(cfg.src, import.meta.url).href, tex => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    mat.map = tex; mat.needsUpdate = true;
  });
  if (quality.shadows) {
    const shadow = new T.Mesh(geo, new T.ShadowMaterial({ opacity: .28 }));
    shadow.position.set(cx, .05, cz);
    shadow.receiveShadow = true;
    root.add(shadow);
  }
  return {
    group: root,
    update() {},
    dispose() {
      root.removeFromParent();
      geo.dispose(); mat.map?.dispose(); mat.dispose();
    },
  };
}
