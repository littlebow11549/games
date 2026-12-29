"""Refit only vertices touching pinched or overstretched measured edges.
Run from an other-rig4.cjs pose dump. Never add distant bone influences.
"""

import json, sys, re, base64, struct
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from scipy.sparse import csr_matrix


def norm(p):
    return np.sqrt((p * p).sum(-1))


def fit(d, name):
    p = np.array(d["pos"]).reshape(-1, 3)
    h = norm(np.ptp(p, axis=0))
    f = np.array(d["ix"]).reshape(-1, 3)
    I = np.array(d["j"]).reshape(-1, 4)
    w = np.array(d["w"]).reshape(-1, 4)
    m = np.array(d["mats"]).reshape(len(d["mats"]), -1, 4, 4)[:, :, :, :3]
    nframes, nj = m.shape[:2]
    # ActorCore and AR-114 unit transforms are kept exact for quantization.
    if name.startswith("ar112_") or re.fullmatch("enemy0[1-6]", name):
        m = m / np.cbrt(np.median(np.linalg.det(m[:, :, :3, :3])))
    if len(p) < 500:
        return
    pts, base, rev = np.unique(p, axis=0, return_index=True, return_inverse=True)
    rev = rev.ravel()
    n = len(pts)
    W = np.zeros((n, nj))
    np.add.at(W, (np.arange(n)[:, None], I[base]), w[base])
    x = np.zeros((n, nframes, 3))
    for b in range(nj):
        group = np.where(W[:, b] > 0)[0]
        x[group] += (
            np.einsum("tij,ni->ntj", m[:, b], np.c_[pts[group], np.ones(len(group))])
            * W[group, b, None, None]
        )
    E = rev[f]
    edges = np.unique(
        np.sort(np.vstack([E[:, [0, 1]], E[:, [1, 2]], E[:, [2, 0]]]), axis=1), axis=0
    )
    L = norm(pts[edges[:, 0]] - pts[edges[:, 1]]) / h
    e = edges[L > 0.0001]
    L = L[L > 0.0001]
    pre = norm(x[e[:, 0]] - x[e[:, 1]]) / h
    hi = (pre.max(1) > 1.75 * L) & (pre.max(1) - L > 0.0016)
    lo = (pre.min(1) < 0.61 * L) & (L > 0.003)
    hot = np.unique(e[hi | lo])
    # Preserve existing mouth and lid actuation and digit articulation.
    fixed = [
        i
        for i, b in enumerate(d["names"])
        if re.search(r"jaw|eyelid|tongue|Pinky|Thumb|Index|Ring|Mid[123]", b, re.I)
    ]
    hot = hot[W[hot][:, fixed].sum(1) < 1e-6]
    print(
        name,
        len(p),
        "hot",
        len(hot),
        "growth",
        np.count_nonzero(hi),
        "pinch",
        np.count_nonzero(lo),
        flush=True,
    )
    if not len(hot):
        return
    # Preserve current supports. A zero weight may only use a neighbouring joint.
    pool = np.zeros_like(W)
    np.add.at(pool, e[:, 0], W[e[:, 1]])
    np.add.at(pool, e[:, 1], W[e[:, 0]])
    pool[:, fixed] = 0
    score = W + 0.0001 * pool
    B = np.argsort(-score[hot], axis=1)[:, :4]
    prior = np.take_along_axis(W[hot], B, axis=1)
    ok = np.take_along_axis(score[hot], B, axis=1) > 0
    active = np.isin(e, hot).any(1)
    edges = e[active]
    v = L[active, None]
    op = csr_matrix(
        (
            np.tile([1.0, -1.0], len(edges)),
            (np.repeat(np.arange(len(edges)), 2), edges.ravel()),
        ),
        shape=(len(edges), n),
    )
    rest = (op @ x.reshape(n, -1)).reshape(-1, nframes, 3) / h
    op = op[:, hot]
    adj = op.T
    basis = np.einsum("tnkij,ni->nktj", m[:, B], np.c_[pts[hot], np.ones(len(hot))])
    basis = (basis - x[hot, None]) / h
    high = v + np.minimum(0.006, 0.4 * v)
    low = 0.75 * v
    scale = 1 / np.maximum(v, 0.005)

    def loss(z):
        z = z.reshape(-1, 4)
        s = z.sum(1, keepdims=True)
        t = z / s
        dx = np.einsum("nktj,nk->ntj", basis, t)
        delta = (op @ dx.reshape(len(hot), -1)).reshape(rest.shape) + rest
        r = np.maximum(norm(delta), 1e-10)
        over = np.maximum(r - high, 0)
        under = np.minimum(r - low, 0)
        g = (over + 40 * over**2 + 2 * under) * scale / r
        grad = (adj @ (g[:, :, None] * delta).reshape(len(edges), -1)).reshape(dx.shape)
        diff = t - prior
        g = np.einsum("nktj,ntj->nk", basis, grad + 1.5 * dx) + 0.002 * diff
        gradz = (g - (g * t).sum(1, keepdims=True)) / s + 0.1 * (s - 1)
        total = (
            ((0.5 * over**2 + 40 / 3 * over**3 + under**2) * scale).sum()
            + 0.75 * (dx**2).sum()
            + 0.001 * (diff**2).sum()
            + 0.05 * ((s - 1) ** 2).sum()
        )
        return total, gradz.ravel()

    lim = 0.16
    lower = np.maximum(0, prior - lim)
    upper = np.where(ok, np.minimum(1, prior + lim), 0)
    res = minimize(
        loss,
        prior.ravel(),
        jac=True,
        method="L-BFGS-B",
        bounds=list(zip(lower.ravel(), upper.ravel())),
        options={"maxiter": 40, "maxcor": 6},
    )
    t = res.x.reshape(-1, 4)
    t /= t.sum(1, keepdims=True)
    dx = np.einsum("nktj,nk->ntj", basis, t)
    new = norm((op @ dx.reshape(len(hot), -1)).reshape(rest.shape) + rest)
    keep = norm(dx).max(1) > 0.00002
    print(
        name,
        "worst",
        np.max(pre - L[:, None]),
        np.max(new - v),
        "moves",
        norm(dx).max(),
        "points",
        keep.sum(),
        flush=True,
    )
    table = {}
    for i, b, a in zip(hot[keep], B[keep], t[keep]):
        order = np.argsort(-a)
        table[i] = [*b[order].astype(int), *np.rint(a[order] * 65535).astype(int)]
    buffer = bytearray()
    for i, k in enumerate(rev):
        if k in table:
            buffer.extend(struct.pack("<H4B4H", i, *table[k]))
    return base64.b64encode(buffer).decode()


for file in sys.argv[1:]:
    name = file.split(".")[0]
    if name == "beast02":
        continue
    for data in [d for d in json.load(open(file)) if len(d["pos"]) > 1500][-1:]:
        out = fit(data, name)
        if out:
            Path(name + ".b64").write_text(out)
