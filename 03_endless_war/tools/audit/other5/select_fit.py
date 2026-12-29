"""Prune local fits that worsen the triangle intersection count.
Use the same contact samples as other-rig4.cjs. The native scanner checks
all potential neighbours of edited triangles, including the miner's other
mesh. Untouched triangle pairs are constant. Full QA still checks all pairs.
"""

import ctypes as C, json, numpy as np, sys, base64, struct
from pathlib import Path
from collections import Counter

lib = C.CDLL("./cross.so")
scan = lib.scan
scan.argtypes = [C.c_void_p, C.c_void_p, C.c_int, C.c_void_p, C.c_void_p]
Path("chosen2").mkdir(exist_ok=True)
# Validated weight mix and number of contact-removal iterations per mesh.
profiles = {
    "beast01": (1.0, 1),
    "beast01-maze": (0.33, 2),
    "ar114_xuangui": (1.0, 1),
    "ar114_wenyao": (1.0, 1),
    "ar112_guard": (0.8, 1),
    "ar112_miner": (0.5, 1),
    "ar112_yanlie": (1.0, 1),
    "enemy03": (1.0, 1),
    "enemy06": (0.9, 1),
    "ar112_zhulong": (1.0, 2),
    "ar112_zhulong-far": (1.0, 1),
}
for file, (alpha, steps) in profiles.items():
    data = json.load(open(file + ".glb.json"))
    r = [d for d in data if len(d["pos"]) > 1500][-1]
    p = np.array(r["pos"]).reshape(-1, 3)
    j = np.array(r["j"]).reshape(-1, 4)
    w = np.array(r["w"]).reshape(-1, 4)
    m = np.array(r["mats"]).reshape(len(r["mats"]), -1, 4, 4)[:, :, :, :3]
    t = [
        k
        for k in range(len(m))
        if k % 16
        in (
            [3, 6, 8, 10, 12]
            if file.startswith("beast01") and k // 16 in [2, 3]
            else [4, 8, 12]
        )
    ]
    scale = np.cbrt(np.median(np.linalg.det(m[:, :, :3, :3])))
    P, b, q = np.unique(p, axis=0, return_index=True, return_inverse=True)
    q = q.ravel()
    F = np.ascontiguousarray(q[np.array(r["ix"])].reshape(-1, 3), np.int32)

    def transform(j, w):
        return np.einsum(
            "tnkij,ni,nk->tnj", m[:, j[b]], np.c_[P, np.ones(len(P))], w[b]
        )

    X = np.ascontiguousarray(transform(j, w))
    tab = list(
        struct.iter_unpack("<H4B4H", base64.b64decode(Path(file + ".b64").read_text()))
    )
    mask = np.zeros(len(P), np.uint8)
    for a in tab:
        j[a[0]] = a[1:5]
        w[a[0]] = np.array(a[5:]) / sum(a[5:])
        mask[q[a[0]]] = 1
    Y = np.ascontiguousarray(transform(j, w))
    buf = np.empty(100000, np.int64)

    def solve(x):
        x = np.ascontiguousarray(x)
        k = scan(
            x.ctypes.data, F.ctypes.data, len(F), mask.ctypes.data, buf.ctypes.data
        )
        assert k < 99999
        return set(buf[:k])

    edges = np.sort(q[np.array(r["ix"])].reshape(-1, 3), axis=1)
    edges = np.unique(
        np.vstack([edges[:, [0, 1]], edges[:, [1, 2]], edges[:, [0, 2]]]), axis=0
    )
    edges = edges[np.any(mask[edges], axis=1)]
    h = np.linalg.norm(np.ptp(P, axis=0))
    L = np.linalg.norm(P[edges[:, 0]] - P[edges[:, 1]], axis=-1) / h
    take = L > 0.0001
    edges, L = edges[take], L[take]

    def pressure(z):
        v = np.linalg.norm(z[:, edges[:, 0]] - z[:, edges[:, 1]], axis=-1) / (scale * h)
        hi = ((v > 2 * L) & (v > L + 0.002)).sum(0)
        lo = ((v < 0.5 * L) & (L > 0.004)).sum(0)
        return hi, lo, (v - L).max()

    high, low, peak = pressure(X)
    if file == "ar112_miner":
        other = data[0]
        pm = np.array(other["pos"]).reshape(-1, 3)
        mm = np.array(other["mats"]).reshape(len(other["mats"]), -1, 4, 4)[:, :, :, :3]
        jj = np.array(other["j"]).reshape(-1, 4)
        ww = np.array(other["w"]).reshape(-1, 4)
        pv, ii, inv = np.unique(pm, axis=0, return_index=True, return_inverse=True)
        Z = np.einsum(
            "tnkij,ni,nk->tnj", mm[:, jj[ii]], np.c_[pv, np.ones(len(pv))], ww[ii]
        )
        F = np.ascontiguousarray(
            np.vstack([F, len(P) + inv.ravel()[np.array(other["ix"])].reshape(-1, 3)]),
            np.int32,
        )
        mask = np.concatenate([mask, np.zeros(len(pv), np.uint8)])
        X = np.concatenate([X, Z], axis=1)
        Y = np.concatenate([Y, Z], axis=1)
    prior = [solve(X[k]) for k in t]
    win = None
    base = sum(map(len, prior))
    initial = Y.copy()

    oldj = np.array(r["j"]).reshape(-1, 4)
    oldw = np.array(r["w"]).reshape(-1, 4)
    Y = X + alpha * (initial - X)
    for step in range(steps + 1):
        delta = Counter()
        new = 0
        for a, k in zip(prior, t):
            c = solve(Y[k])
            new += len(c)
            for group, weight in [(c - a, 1), (a - c, -1)]:
                for code in group:
                    for v in F[list(divmod(code, len(F)))].ravel():
                        if mask[v]:
                            delta[v] += weight
        hi, lo, top = pressure(Y)
        print(
            file,
            alpha,
            step,
            base,
            new,
            high.sum(),
            hi.sum(),
            low.sum(),
            lo.sum(),
            round(peak, 4),
            round(top, 4),
            flush=True,
        )
        cost = (
            (new - base) * 3
            + (hi.sum() - high.sum())
            + (lo.sum() - low.sum())
            + 100 * (top - peak)
        )
        if (
            new <= base
            and hi.sum() <= high.sum()
            and lo.sum() <= low.sum()
            and top <= peak + 0.00005
        ):
            if win is None or cost < win[0]:
                win = (cost, Y.copy(), alpha)
        dirty = [v for v, d in delta.items() if d > 0]
        if not dirty:
            break
        Y[:, dirty] = X[:, dirty]
    if win is None:
        raise ValueError("Contact checks failed: " + file)
    ok = np.linalg.norm(X - win[1], axis=-1).max(0) > 0
    out = bytearray()
    alpha = win[2]
    for a in tab:
        if not ok[q[a[0]]]:
            continue
        if alpha == 1:
            out.extend(struct.pack("<H4B4H", *a))
            continue
        i = a[0]
        prior = np.array([sum(oldw[i][oldj[i] == b]) for b in a[1:5]])
        z = np.array(a[5:]) / sum(a[5:])
        updated = prior * (1 - alpha) + alpha * z
        out.extend(
            struct.pack(
                "<H4B4H",
                i,
                *a[1:5],
                *np.rint(updated / updated.sum() * 65535).astype(int)
            )
        )
    print(file, "choice", win[0], alpha, flush=True)
    Path("chosen2/" + file + ".b64").write_text(base64.b64encode(out).decode())
