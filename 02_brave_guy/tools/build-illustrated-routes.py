"""Build the walkable field and room data of each stage. Requires OpenCV, Pillow and numpy."""
import argparse
from base64 import b64encode
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

TOOLS = Path(__file__).resolve().parent
GAME = TOOLS.parent
floors = json.loads((TOOLS / "illustrated-floors.json").read_text())
seats = json.loads((TOOLS / "seat-footprints.json").read_text())


def clearance_field(ident, floor, width, depth, extra_floors=()):
    w, h = round(width * 16), round(depth * 16)
    mask = np.zeros((h, w), np.uint8)
    holes = list(floor.get("holes", []))
    for footprints in seats.get(ident, {}).values():
        holes.extend(footprints)
    for shape, color in [(s, 255) for s in (floor["outline"], *extra_floors)] + [(s, 0) for s in holes]:
        coords = np.array([[float(v) for v in p.split(",")] for p in shape.split()])
        cv2.fillPoly(mask, [np.int32(coords * [w / 100, h / 100])], color)
    return np.uint8(np.clip(cv2.distanceTransform(mask, cv2.DIST_L2, cv2.DIST_MASK_PRECISE) * 2 - 1, 0, 255))


def grid_samples(field, width, depth, cell):
    h, w = field.shape
    extent = int(np.ceil(max(depth, width) / (2 * cell))) + 1
    axis = np.arange(-extent, extent + 1) * cell
    ix = np.clip(np.int32((axis / width + .5) * w), 0, w - 1)
    iz = np.clip(np.int32((axis / depth + .5) * h), 0, h - 1)
    return field[np.ix_(iz, ix)], axis


def navigation(ident, floor, stage, size, out):
    width = floor["width"]
    depth = width * size[1] / size[0] / .72
    field = clearance_field(ident, floor, width, depth)
    h, w = field.shape
    (out / "walk.bin").write_bytes(field.tobytes())
    cell = max(.45, width / 52)
    grid, axis = grid_samples(field, width, depth, cell)
    rows = np.where(grid > 9, ".", "#")
    for mark, point, radius in [("S", floor.get("start", stage["path"][0]), .6), ("B", stage["arenas_cx_cy_rx_ry"][-1][:2], 1.52), ("E", stage["path"][-1], .6)]:
        z, x = np.where((grid > 32 * radius) & (rows == "."))
        at = np.argmin((axis[x] - width * (point[0] / 100 - .5)) ** 2 + (axis[z] - depth * (point[1] / 100 - .5)) ** 2)
        rows[z[at], x[at]] = mark
    return dict(width=width, depth=depth, span=floor["span"], fieldSize=[w, h], cell=cell,
                rows=["".join(r) for r in rows], arenas=stage["arenas_cx_cy_rx_ry"], doors=stage["enemy_directions_from_to"],
                waveCount=len(stage["waves"]) + bool(stage["rush"]))


def side_court_polish():
    """Build an opt-in 1-2 collision candidate against the shipped art, without rewriting defaults."""
    ident = "1-2"
    cv2.setNumThreads(1)
    out = GAME / "assets/runtime/stage-art/routes" / ident
    scene = json.loads((out / "scene.json").read_text())
    width, depth, cell = (scene[k] for k in ("width", "depth", "cell"))
    floor = floors[ident]
    baseline = clearance_field(ident, floor, width, depth)
    if baseline.tobytes() != (out / "walk.bin").read_bytes():
        raise ValueError("1-2 source and current live clearance differ")
    field = clearance_field(ident, floor, width, depth, (floor["sideCourtPolish"],))
    if field.shape[::-1] != tuple(scene["fieldSize"]) or np.any(field < baseline):
        raise ValueError("Candidate must preserve dimensions and existing clearance")
    grid, _ = grid_samples(field, width, depth, cell)
    rows = []
    for z, old in enumerate(scene["rows"]):
        row = "".join("." if v == "#" and c > 9 else v for v, c in zip(old, grid[z], strict=True))
        if row != old:
            rows.append([z, row])
    if not rows:
        raise ValueError("Expected the side court to add coarse navigation cells")
    flat = field.ravel()
    edges = np.flatnonzero(np.diff(np.r_[False, (field != baseline).ravel(), False])).reshape(-1, 2)
    runs = [[int(start), b64encode(flat[start:end].tobytes()).decode("ascii")] for start, end in edges]
    patch = dict(fieldSize=scene["fieldSize"], rows=rows, runs=runs)
    (out / "walk-polish.json").write_text(json.dumps(patch, separators=(",", ":")) + "\n")


def build(ident):
    design = json.loads((GAME / "assets/records/brave_guy_ar026_encounter_layouts.json").read_text())["stages"]
    stage, floor = design[ident], floors[ident]
    source = next((GAME / "assets/source/pic/scene" / ("map_" + ident)).glob("*_" + ident + "_route-master.png"))
    out = GAME / "assets/runtime/stage-art/routes" / ident
    out.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as img:
        meta = navigation(ident, floor, stage, img.size, out)
    scene_file = out / "scene.json"
    current = json.loads(scene_file.read_text()) if scene_file.exists() else {}
    current.update(meta, id=ident)
    scene_file.write_text(json.dumps(current, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("stages",nargs="*",choices=None)
    parser.add_argument("--side-court-polish", action="store_true")
    args = parser.parse_args()
    if args.side_court_polish:
        if args.stages:
            parser.error("--side-court-polish builds only opt-in 1-2 navigation")
        side_court_polish()
    else:
        for ident in args.stages or floors:
            build(ident)
