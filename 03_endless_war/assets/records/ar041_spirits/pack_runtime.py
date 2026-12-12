"""Encode the approved-size review atlases for H5 and verify every decoded RGBA pixel."""
import hashlib
import json
from pathlib import Path

from PIL import Image

record = Path(__file__).resolve().parent
game = record.parents[2]
runtime = game / "assets/runtime/fx/spirits"
runtime.mkdir(parents=True, exist_ok=True)
atlas = json.loads((record / "manifest.json").read_text())
runtime_index = {}
for spirit in atlas["spirits"]:
    variants = {}
    for state, spec in spirit["states"].items():
        pages = []
        for page in spec["pages"]:
            source = game / page["file"]
            target = runtime / (source.stem.removeprefix("endless_war_fx_") + ".webp")
            if hashlib.sha256(source.read_bytes()).hexdigest() != page["sha256"]:
                raise ValueError(f"Rebuild the source manifest before encoding {source.name}")
            with Image.open(source) as png:
                png.save(target, "WEBP", lossless=True, method=3, exact=True)
                with Image.open(target) as webp:
                    if webp.convert("RGBA").tobytes() != png.convert("RGBA").tobytes():
                        raise ValueError(f"Pixel mismatch in {target.name}")
            pages.append(target.name)
        variants[state] = {"frames": spec["frames"], "fps": spec["fps"], "loop": spec["loop"], "pages": pages}
    runtime_index[f'spirit{spirit["id"]:02}'] = variants
(runtime / "index.json").write_text(json.dumps(runtime_index, ensure_ascii=False, separators=(",", ":"))+"\n")
print(f"Verified {sum(len(s['pages']) for sp in runtime_index.values() for s in sp.values())} lossless pages")
