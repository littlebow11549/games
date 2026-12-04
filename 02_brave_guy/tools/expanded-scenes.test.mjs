import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../vendor/three/three.module.min.js';
import {STAGES} from '../js/story.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {prepareBatch, preparedBatch, dressBatch} from '../js/stage-art/mesh-batch.js';

const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const key = (col, row) => col + ',' + row;

function crossesGate(a, b, gate) {
  if (!gate || a[gate.axis] === b[gate.axis]) return false;
  const t = (gate.at - a[gate.axis]) / (b[gate.axis] - a[gate.axis]);
  const cross = gate.axis === 'z' ? a.x : a.z;
  return t >= 0 && t <= 1 && cross >= gate.lo && cross <= gate.hi;
}

// Colour each connected region while a single battle gate is sealed.
function components(maze, gate) {
  const cells = new Map(maze.walkCells.map(c => [key(c.col, c.row), c]));
  const regions = new Map();
  for (const [id, start] of cells) {
    if (regions.has(id)) continue;
    const queue = [start];
    regions.set(id, id);
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      for (const [dx, dz] of directions) {
        const k = key(cell.col + dx, cell.row + dz), next = cells.get(k);
        if (!next || regions.has(k) || crossesGate(cell, next, gate)) continue;
        if (!maze.lineClear(cell, next, .5)) continue;
        regions.set(k, id);
        queue.push(next);
      }
    }
  }
  return regions;
}

const landmarks = {
  '1-1': ['glass', 'leaf', 'wall'], '1-2': ['ball', 'wood', 'ball'],
  '2-1': ['water', 'wood', 'cap'], '2-2': ['accent', 'roof'],
};

test('released campaign scene packages load, render and maintain the original battle routes', async t => {
  let original;
  t.mock.method(globalThis, 'fetch', async url => {
    const bytes = readFileSync(url);
    original = JSON.parse(gunzipSync(bytes));
    return new Response(bytes);
  });
  const originalImage = globalThis.Image;
  globalThis.Image = class {
    set src(url) {
      assert.equal(readFileSync(new URL(url)).toString('ascii', 8, 12), 'WEBP');
      this.onload();
    }
  };
  t.after(() => {
    if (originalImage) globalThis.Image = originalImage;
    else delete globalThis.Image;
  });

  let annexes = 0;
  for (const {id} of STAGES) await t.test(id, async () => {
    const pack = await prepareBatch(id);
    assert.equal(preparedBatch(id), pack);
    const {meta, spec, report} = pack;
    const previous = JSON.parse(readFileSync(new URL('../assets/runtime/stage-art/painted_' + id + '.json', import.meta.url)));
    for (const marker of ['S', 'B', 'E']) {
      const locations = rows => rows.flatMap((row, z) => [...row].flatMap((v, x) => v === marker ? [[x, z]] : []));
      assert.deepEqual(locations(original.meta.rows), locations(previous.rows));
    }
    const maze = makeStoryMaze(THREE, meta.rows, meta.cell);
    const old = makeStoryMaze(THREE, original.meta.rows, original.meta.cell);
    const scene = new THREE.Scene(), world = new THREE.Group(), sun = new THREE.DirectionalLight();
    scene.add(world);
    world.add(sun);
    const art = dressBatch(THREE, scene, {maze, sun, data: pack});
    assert.equal(meta.rows.length, old.n + 2 * report.pad);
    assert(meta.rows.every(row => row.length === maze.n));
    for (const mark of ['start', 'boss', 'exit']) assert.deepEqual(maze[mark], old[mark]);
    assert.equal(maze.walkCells.length, report.after);
    assert(report.after > report.before);
    const floor = new Set(spec.floor.map(([x, z]) => key(x + spec.origin[0], z + spec.origin[1])));
    assert.equal(floor.size, maze.walkCells.length);
    assert(maze.walkCells.every(c => floor.has(key(c.col, c.row))));
    assert.equal(new Set(components(maze).values()).size, 1);
    assert.equal(art.wings.length, report.wings.length);
    annexes += art.wings.length;
    for (const wing of art.wings) {
      assert(!maze.blocked(wing, .5), wing.name);
      assert(!maze.blocked(wing.entry, .5), wing.name);
    }
    if (landmarks[id]) report.wings.forEach((wing, i) => {
      const x = wing.walk[0] + wing.p.dir * (wing.reach - 1) / 2, z = wing.walk[1];
      assert(spec.faces.some(([mat,, corners]) => mat === landmarks[id][i] &&
        corners.every(([a, y, b]) => Math.abs(a - x) < 2.4 && Math.abs(b - z) < 1.26 && y > .32)), wing.name);
    });
    if (id === '2-2') assert(art.wellPoint && !maze.blocked(art.wellPoint, .5));
    const gates = art.progress.debug();
    assert.equal(gates.length, previous.gates.length);
    for (const [i, gate] of gates.entries()) {
      const oldGate = previous.gates[i];
      const worldCoord = (px, axis) => px * previous.unitsPerPx * (axis === 'z' ? previous.stretch : 1) -
        (Math.floor(previous.rows.length / 2) + .5) * previous.cell;
      assert.equal(gate.axis, oldGate.axis);
      assert.equal(meta.gates[i].after, oldGate.after);
      assert(Math.abs(gate.at - worldCoord(oldGate.at, gate.axis)) < 1e-8);
      const cross = gate.axis === 'z' ? 'x' : 'z';
      assert(Math.abs(gate.lo - worldCoord(oldGate.from, cross)) < 1e-8);
      assert(Math.abs(gate.hi - worldCoord(oldGate.to, cross)) < 1e-8);
      const before = components(old, gate), after = components(maze, gate), origins = new Map();
      for (const c of old.walkCells) {
        const region = after.get(key(c.col + report.pad, c.row + report.pad));
        const previous = before.get(key(c.col, c.row));
        if (origins.has(region)) assert.equal(origins.get(region), previous, 'closed gate bypass');
        origins.set(region, previous);
      }
    }
    art.update(.016);
    art.dispose();
    assert.deepEqual(scene.children, [world]);
    maze.dispose();
    old.dispose();
  });
  assert.equal(annexes, 40);
});
