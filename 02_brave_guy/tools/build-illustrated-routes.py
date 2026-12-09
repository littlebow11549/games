"""Build AR-027 game floors and lossless overlapped tiles. Requires OpenCV, Pillow and numpy."""
import argparse
from base64 import b64encode
import importlib.util
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

TOOLS = Path(__file__).resolve().parent
GAME = TOOLS.parent
spec = importlib.util.spec_from_file_location("campus", TOOLS / "build-campus-hd-tiles.py")
campus = importlib.util.module_from_spec(spec)
spec.loader.exec_module(campus)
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


def atlas_for(source, ident, cols, rows):
    master = campus.read(source)
    H, W = master.shape[:2]
    if rows * cols == 1:
        return master, []
    inputs = []
    scale = float("inf")
    for r in range(rows):
        for c in range(cols):
            x0, x1 = [round(v * W / cols) for v in (c, c + 1)]
            y0, y1 = [round(v * H / rows) for v in (r, r + 1)]
            px, py = round((x1 - x0) * .12), round((y1 - y0) * .12)
            box = (max(0, x0 - px), max(0, y0 - py), min(W, x1 + px), min(H, y1 + py))
            name = source.name.replace("_route-master.png", f"_hd-{r+1}{c+1}.png")
            path = GAME / "assets/source/pic/scene" / ("map_" + ident) / name
            with Image.open(path) as img:
                scale = min(scale, img.width / (box[2] - box[0]), img.height / (box[3] - box[1]))
            inputs.append((box, path))
    # Limit a single decoded texture while keeping the full stage at native paint density.
    scale = min(scale, 1152 * cols / W, 1408 * rows / H)
    atlas = strip = None
    report = []
    for i, (box, path) in enumerate(inputs):
        x0, y0, x1, y1 = box
        X, Y, R, B = [round(v * scale) for v in box]
        raw, crop = campus.read(path), master[y0:y1, x0:x1]
        try:
            piece, landmarks = campus.register(raw, crop, R-X, B-Y)
        except (ValueError, cv2.error):
            # When an architectural feature was redrawn differently, preserve the approved
            # silhouette and restrict new engraving/grain to matching areas of the material.
            base = cv2.resize(crop, (R-X, B-Y), interpolation=cv2.INTER_LANCZOS4).astype("f")
            detail = cv2.resize(raw, (R-X, B-Y), interpolation=cv2.INTER_AREA).astype("f")
            mismatch = cv2.GaussianBlur(abs(base-detail).mean(axis=2), (0, 0), 3)
            gain = np.clip((52-mismatch)/42, 0, .65)[:, :, None]
            piece = np.uint8(np.clip(base + gain*(detail-cv2.GaussianBlur(detail,(0,0),1.5)), 0, 255))
            landmarks = 0
        report.append(landmarks)
        strip = piece if i % cols == 0 else campus.join_horizontal(strip, piece, X)
        if i % cols == cols-1:
            atlas = strip if atlas is None else campus.join_horizontal(atlas.transpose(1,0,2),strip.transpose(1,0,2),Y).transpose(1,0,2)
    return atlas, report


def build(ident, navigation_only=False):
    cv2.setNumThreads(1)
    design = json.loads((GAME / "assets/records/brave_guy_ar026_encounter_layouts.json").read_text())["stages"]
    stage, floor = design[ident], floors[ident]
    source = next((GAME / "assets/source/pic/scene" / ("map_" + ident)).glob("*_" + ident + "_route-master.png"))
    out = GAME / "assets/runtime/stage-art/routes" / ident
    out.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as img:
        meta = navigation(ident, floor, stage, img.size, out)
    if navigation_only:
        scene_file = out / "scene.json"
        current = json.loads(scene_file.read_text())
        current.update(meta)
        scene_file.write_text(json.dumps(current, separators=(",", ":")) + "\n")
        return
    cols, rows = map(int, stage["tiles"].split("×"))
    atlas, report = atlas_for(source, ident, cols, rows)
    H, W = atlas.shape[:2]
    g = 16
    padded = np.pad(atlas, ((g,g),(g,g),(0,0)), mode="edge")
    tiles = []
    for r in range(rows):
        for c in range(cols):
            x, X = [round(v*W/cols) for v in (c,c+1)]
            y, Y = [round(v*H/rows) for v in (r,r+1)]
            tile = padded[y:Y+2*g,x:X+2*g]
            file = source.name.replace("_route-master.png", f"_hd-{r+1}{c+1}.webp")
            Image.fromarray(tile).save(out / file, lossless=True, method=3)
            if not np.array_equal(campus.read(out/file),tile):
                raise ValueError(file)
            tiles.append(dict(file=file,x=x/W,y=y/H,w=(X-x)/W,h=(Y-y)/H,g=g))
    meta.update(id=ident,atlas=[W,H],tiles=tiles,landmarks=report,wind=ident in ("1-2","1-3","1-4","2-1","2-2","3-5"),
                water=ident in ("2-1","2-2"),backdrop="#29332e" if ident.startswith(("1-","2-")) else "#29252a")
    (out/"scene.json").write_text(json.dumps(meta,separators=(",",":"))+"\n")
    print(ident,W,H,len(tiles),report,flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("stages",nargs="*",choices=None)
    parser.add_argument("--navigation-only", action="store_true")
    parser.add_argument("--side-court-polish", action="store_true")
    args = parser.parse_args()
    if args.side_court_polish:
        if args.stages or args.navigation_only:
            parser.error("--side-court-polish builds only opt-in 1-2 navigation")
        side_court_polish()
    else:
        for ident in args.stages or floors:
            build(ident, args.navigation_only)
