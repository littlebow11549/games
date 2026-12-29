"""Regenerate the LE sparse table, keeping the runtime implementation intact."""

import json, numpy as np, textwrap, sys
from pathlib import Path

w = Path.cwd()
fn = Path(__file__).resolve().parents[3] / "js/world/rig4-weights.js"
src = fn.read_text().split("const pressure={")[0] + "const pressure={\n"
for f in sorted(w.glob("*.b64")):
    name = f.stem
    if name in ["beast02"]:
        continue
    if (w / "chosen2" / f.name).exists():
        f = w / "chosen2" / f.name
    data = json.loads((w / (name + ".glb.json")).read_text())
    pos = np.array([d for d in data if len(d["pos"]) > 1500][-1]["pos"], dtype="<f4")
    h = 2166136261
    for a in pos.tobytes():
        h = ((h ^ a) * 16777619) & 0xFFFFFFFF
    key = (
        name.replace("_", "/").replace("zhulong-far", "zhulong")
        + "#"
        + str(len(pos) // 3)
    )
    src += (
        f"  '{key}':[{h},\x60\n"
        + "\n".join(textwrap.wrap(f.read_text(), 360))
        + "\n\x60],\n"
    )
Path(sys.argv[1]).write_text(src + "};\n")
