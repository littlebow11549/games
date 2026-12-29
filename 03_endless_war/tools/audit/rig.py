"""EW-AUDIT.3.3 QA. Run python3 tools/audit/rig.py > rig.json (Python 3 + NumPy).
LIB-01: E14/E30/E51, QA52. Independently inspect the actual runtime skin buffers.
No model edits. All measurements precede player-specific retiming or IK.
"""
import json
import struct
from pathlib import Path

import numpy as np

GAME = Path(__file__).resolve().parents[2]
MODELS = GAME / "assets/runtime/models"
LOOPS = {"idle", "move", "walk", "run", "fly", "scuttle", "guard_hold"}
NAMES = dict(beast01="朱厭", beast02="相柳", model08="畢方", guard="守衛",
             miner="礦工", yanlie="嚴烈", zhulong="燭龍", jiuwei="九尾",
             wenyao="文鰩", xuangui="旋龜", kui="夔", pao="狍鴞", mini="小型巨獸", di="帝江")
NAMES["beast01-maze"] = "朱厭・迷宮"
for table, key in [("heroes", "model"), ("enemies", "id")]:
    data = json.loads((GAME / ("data/combat/" + table + ".json")).read_text())
    NAMES.update({h[key]: h["nameZh"] for h in data[table]})


def read_glb(path):
    with path.open("rb") as f:
        magic, version, size, n, tag = struct.unpack("<4sIII4s", f.read(20))
        assert magic == b"glTF" and version == 2 and size == path.stat().st_size and tag == b"JSON"
        g = json.loads(f.read(n))
        if not g.get("skins"):
            return g, None
        length, tag = struct.unpack("<I4s", f.read(8))
        assert tag == b"BIN\x00"
        buf = f.read(length)

    def read(idx):
        a = g["accessors"][idx]
        view = g["bufferViews"][a["bufferView"]]
        assert not a.get("sparse") and view["buffer"] == 0
        width = dict(SCALAR=1, VEC3=3, VEC4=4, MAT4=16)[a["type"]]
        dt = np.dtype({5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]])
        offset = view.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = view.get("byteStride", width * dt.itemsize)
        result = np.ndarray((a["count"], width), dt, buf, offset, (stride, dt.itemsize))
        if a.get("normalized"):
            return result / np.iinfo(dt).max
        return result
    return g, read


def rotations(t, q, end, discrete):
    """Resample at 30 Hz with glTF shortest-arc quaternion SLERP and endpoint clamp."""
    q = q.astype(float)
    norms = np.linalg.norm(q, axis=1, keepdims=True)
    if (norms < 1e-7).any():
        raise ValueError("零四元數")
    q /= norms
    if len(t) < 2:
        return 0., 0., 0., 0.
    times = np.linspace(0., end, int(np.ceil(end * 30)) + 1)
    left = np.searchsorted(t, times, side="right").clip(1, len(t)) - 1
    a = q[left]
    if not discrete:
        right = (left + 1).clip(max=len(t) - 1)
        u = ((times - t[left]) / np.maximum(t[right] - t[left], 1e-10)).clip(0, 1)[:, None]
        b = q[right]
        dot = (a * b).sum(1, keepdims=True)
        b = np.where(dot < 0, -b, b)
        theta = np.arccos(abs(dot).clip(max=1))
        mix = np.sin(theta * (1-u)) * a + np.sin(theta * u) * b
        a = np.where(theta < 1e-6, a, mix / np.maximum(np.sin(theta), 1e-10))

    def degrees(x, y):
        return np.degrees(2 * np.arccos(abs((x*y).sum(-1)).clip(max=1)))

    steps = degrees(a[1:], a[:-1])
    i = int(np.argmax(steps))
    return degrees(q, q[0]).max(), degrees(q[0], q[-1]), steps[i], times[i]


def inspect(path):
    g, read = read_glb(path)
    if read is None:
        return None
    nodes = g["nodes"]
    joints, active, mass = set(), set(), np.zeros(len(nodes))
    parent, structural = {}, set()
    count = invalid = rigid = overweight = 0
    for i, node in enumerate(nodes):
        for child in node.get("children", []):
            if child in parent:
                structural.add("骨架節點重複掛載")
            parent[child] = i
    for skin in g["skins"]:
        ids = skin["joints"]
        joints.update(ids)
        if len(set(ids)) != len(ids):
            structural.add("骨架有重複關節")
        if "inverseBindMatrices" in skin:
            ibm = read(skin["inverseBindMatrices"]).reshape(-1, 4, 4)
            if len(ibm) < len(ids) or not np.isfinite(ibm).all() or (np.linalg.det(ibm) == 0).any():
                structural.add("逆綁定矩陣缺失或奇異")
    for node in nodes:
        if "skin" not in node:
            continue
        ids = np.asarray(g["skins"][node["skin"]]["joints"])
        for prim in g["meshes"][node["mesh"]]["primitives"]:
            attrs = prim["attributes"]
            n = g["accessors"][attrs["POSITION"]]["count"]
            count += n
            groups = [k[8:] for k in attrs if k.startswith("WEIGHTS_")]
            if not groups or any("JOINTS_" + k not in attrs for k in groups):
                invalid += n
                continue
            j, w = [np.hstack([read(attrs[tag + k]) for k in groups]) for tag in ("JOINTS_", "WEIGHTS_")]
            assert len(j) == len(w) == n
            valid = np.isfinite(w) & (w >= 0) & (j < len(ids))
            bad = ~valid.all(1) | (np.abs(w.sum(1) - 1.) > .001)
            invalid += int(bad.sum())
            influences = (w > 1e-6).sum(1)
            rigid += int(((influences == 1) & ~bad).sum())
            overweight += int((influences > 4).sum())
            np.add.at(mass, ids[j[~bad]], w[~bad])
    if not count or mass.sum() == 0:
        structural.add("無有效蒙皮")
    if invalid:
        structural.add(f"{invalid} 頂點權重或關節索引異常")
    if overweight:
        structural.add(f"{overweight} 頂點超過四骨影響")
    chains = {}
    for j in joints:
        i, chain = j, set()
        while i is not None:
            if i in chain:
                structural.add("關節階層成環")
                break
            chain.add(i)
            i = parent.get(i)
        chains[j] = chain
    weighted = set(np.flatnonzero(mass > 1.e-6))
    affects = set().union(*(chains[j] for j in weighted))
    roots = sum(not ((chains[j] - {j}) & joints) for j in joints)
    loops, spikes = [], []
    local = g.get("animations", [])
    usable = [a for a in local if not a["name"].startswith("QA_")]

    def check(name, node, prop, t, values, interp):
        if node not in affects or prop == "weights":
            return
        assert interp in ("LINEAR", "STEP"), interp
        if not (np.diff(t) > 0).all() or not np.isfinite(values).all() or not np.isfinite(t).all():
            structural.add(name + " 動畫鍵異常")
            return
        if prop != "rotation":
            if np.ptp(values, axis=0).max() > 1e-4:
                active.add(node)
            return
        try:
            excursion, gap, step, at = rotations(t, values, end, interp == "STEP")
        except ValueError as e:
            structural.add(name + str(e))
            return
        if excursion > .1:
            active.add(node)
        bone = nodes[node].get("name", str(node)).split(":")[-1]
        if name in LOOPS:
            loops.append((gap, name, bone))
        spikes.append((step, name, bone, at))

    for clip in usable:
        samplers = clip["samplers"]
        end = max(float(read(s["input"])[-1, 0]) for s in samplers)
        for c in clip["channels"]:
            s = samplers[c["sampler"]]
            check(clip["name"], c["target"].get("node"), c["target"]["path"],
                  read(s["input"]).ravel(), read(s["output"]), s.get("interpolation", "LINEAR"))

    # Moon and Hailan: these files contain rotation tracks separate from their GLB bodies.
    extra = 0
    lookup = {nodes[j].get("name", "").split(":")[-1]: j for j in joints}
    for source in sorted(path.parent.glob(path.stem + "-*.json")):
        if path.stem not in {"model04", "model05"}:
            continue
        for clip in json.loads(source.read_text())["clips"]:
            extra += 1
            t = np.asarray(clip["times"])
            end = t[-1]
            for tr in clip["tracks"]:
                if tr["joint"] not in lookup:
                    structural.add("外掛關節缺失 " + tr["joint"])
                    continue
                check(clip["name"], lookup[tr["joint"]], "rotation", t,
                      np.asarray(tr["values"]).reshape(-1, 4), "LINEAR")
    driven = {j for j in weighted if chains[j] & active}
    observed = bool(usable or extra)
    coverage = round(float(sum(mass[j] for j in driven) / max(mass.sum(), 1)) * 100, 2) if observed else None
    seam, loop, loop_bone = max(loops, default=(0., "", ""))
    step = max((v[0] for v in spikes), default=0.)
    issues = sorted(structural)
    if seam > 5:
        issues.append(f"{loop} 首尾 {loop_bone} 相差 {seam:.1f}°")
    # Report one strongest joint per suspect clip; fingers and wrists are included.
    named = set()
    for peak, name, joint, start in sorted(spikes, reverse=True):
        if peak > 60 and name not in named:
            named.add(name)
            issues.append(f"{name} {start:.2f} 秒 {joint} 單步 {peak:.1f}°")
    if observed and coverage < 95:
        still = sorted(weighted - driven, key=lambda j: -mass[j])
        anchors = "、".join(nodes[j].get("name", str(j)) for j in still[:3])
        issues.append(f"{anchors} 等未受驅動權重 {100-coverage:.1f}%，檢查固定部位")
    if observed and len(weighted) >= 25 and len(active & weighted) < .15 * len(weighted):
        issues.append(f"僅 {len(active & weighted)}/{len(weighted)} 有權重骨直接活動，複查整段跟隨父骨的部位")
    if not observed:
        issues.append({"beast01-maze":"朱厭由原模型重定向，需實機檢查", "beast02":"九頭由程式驅動，內嵌 QA 片不當作實戰"}.get(path.stem,"無可量測片段"))
    risk = ("high" if structural or seam > 30 or step > 90 else "external" if not observed else
            "review" if issues else "ok")
    label = NAMES.get(path.stem.removesuffix("-far"), path.stem) + ("・遠景" if path.stem.endswith("-far") else "")
    detail = "；".join(issues) or "未超過篩查門檻"
    return dict(file=path.relative_to(MODELS).as_posix(), name=label, risk=risk, bones=len(joints),
                weighted=len(weighted), roots=roots, driven=len(driven), direct=len(active & weighted),
                vertices=count, badWeights=invalid, rigidPct=round(100*rigid/max(count,1), 2),
                coverage=coverage, clips=len(local), extra=extra, seam=round(float(seam), 2),
                step=round(float(step), 2), detail=detail, issues=issues)


def report():
    paths = sorted((GAME / "assets/runtime").rglob("*.glb"))
    rows = [r for p in paths if (r := inspect(p))]
    ranks = ["high", "review", "external", "ok"]
    rows.sort(key=lambda r: (ranks.index(r["risk"]), -r["badWeights"], -max(r["step"], r["seam"])))
    summary = dict(files=len(paths), static=len(paths)-len(rows), rigs=len(rows))
    for key in ("clips", "extra", "vertices", "badWeights"):
        summary[key] = sum(r[key] for r in rows)
    for key in ranks:
        summary[key] = sum(r["risk"] == key for r in rows)
    return dict(summary=summary, rows=rows,
                method="原 GLB 及月璃、海瀾外掛，排除 QA 片。蒙皮權重和容差 0.001。覆蓋含祖先驅動。驅動權重 <95% 或至少 25 根有權重骨而直接活動 <15% 列複查。循環首尾 >5° 或約 30 Hz 局部旋轉 >60° 列複查，>30° 或 >90° 列優先。未計入實機混合、程序骨架、IK、動作修正。")


if __name__ == "__main__":
    print(json.dumps(report(), ensure_ascii=False, separators=(",", ":"), allow_nan=False))
