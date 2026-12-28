"""Restore an original GLB by manifest without changing its content.

Usage: python reassemble_original.py path/to/asset/manifest.json path/to/restored.glb
Output location must not already exist. Requires Python standard library only.
"""
import hashlib
import json
import pathlib
import sys

manifest = pathlib.Path(sys.argv[1]).resolve()
target = pathlib.Path(sys.argv[2]).resolve()
m = json.loads(manifest.read_text(encoding="utf-8"))
if target.exists():
    raise FileExistsError(target)
target.parent.mkdir(parents=True, exist_ok=True)
total = 0
combined = hashlib.sha256()
with target.open("xb") as out:
    for part in m["parts"]:
        source = manifest.parent / part["file"]
        h = hashlib.sha256()
        n = 0
        with source.open("rb") as inp:
            for block in iter(lambda: inp.read(4 * 1024 * 1024), b""):
                h.update(block)
                combined.update(block)
                out.write(block)
                n += len(block)
        if n != part["bytes"] or h.hexdigest() != part["sha256"]:
            raise ValueError(f"Part mismatch: {source.name}; do not use incomplete output")
        total += n
if total != m["bytes"] or combined.hexdigest() != m["sha256"]:
    raise ValueError("Original SHA or length mismatch; do not use output")
print(f"VERIFIED: {target}; {total} bytes; SHA-256 {combined.hexdigest()}")
