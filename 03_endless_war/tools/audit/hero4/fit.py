import sys
import numpy as np
from probe import load, norm
from scipy.optimize import minimize
from scipy.sparse import csr_matrix


def solve(id):
    _, p, I, w, f, e, m, sc = load(id)
    # Align all split UV points by bind position.
    p, base, rev = np.unique(p, axis=0, return_index=True, return_inverse=True)
    rev = rev.ravel()
    e = np.unique(np.sort(rev[e], axis=1), axis=0)
    n = len(p)
    W = np.zeros((n, 65))
    np.add.at(W, (np.arange(n)[:, None], I[base]), w[base])
    X = np.zeros((len(p), len(m), 3))
    for b in range(65):
        u = np.where(W[:, b] > 0)[0]
        X[u] += (
            np.einsum("tij,ni->ntj", m[:, b], np.c_[p[u], np.ones(len(u))])
            * W[u, b, None, None]
        )
    d0 = norm(p[e[:, 0]] - p[e[:, 1]]) * sc
    before = norm(X[e[:, 0]] - X[e[:, 1]]) - d0[:, None]
    # local solve region where growth exceeded 2.5cm. Include entire 1-edge ring.
    hot = np.unique(e[before.max(1) > 0.025])

    def near(u):
        return np.isin(e, u).any(1)

    inds = np.unique(e[near(hot)])
    if id == "weiyan":
        inds = np.unique(e[near(inds)])
    zone = near(inds)
    ed = e[zone]
    L = d0[zone]
    # Keep max four influences and avoid replacing groups by distant ones.
    pool = np.zeros_like(W)
    np.add.at(pool, e[:, 0], W[e[:, 1]])
    np.add.at(pool, e[:, 1], W[e[:, 0]])
    options = W + pool / (pool.sum(1)[:, None] + 1e-9) * 0.001
    B = np.argsort(-options[inds], axis=1)[:, :4]
    orig = np.take_along_axis(W[inds], B, axis=1)
    valid = np.take_along_axis(options[inds], B, axis=1) > 0
    if id == "weiyan":
        # Spine allowed in the shirt below armpits
        select = (p[inds, 1] < 0.656) & (np.abs(p[inds, 0]) < 0.105)
        for i in np.where(select)[0]:
            if 11 not in B[i] and orig[i, 3] < 0.05:
                B[i, 3] = 11
                valid[i, 3] = True
    if id == "weiyan":
        # Keep hands/arm unbound in torso below the identified waist.
        banned = (p[inds, 1] <= 0.56) & (~(W[inds][:, [15, 16, 42, 43]].sum(1) > 0.05))
        valid[banned] &= ~np.isin(B[banned], [15, 16, 42, 43])
    A = np.einsum("tnkij,ni->nktj", m[:, B], np.c_[p[inds], np.ones(len(inds))])
    A -= X[inds, None]
    D = csr_matrix(
        (np.tile([1.0, -1.0], len(ed)), (np.repeat(np.arange(len(ed)), 2), ed.ravel())),
        shape=(len(ed), n),
    )
    fixed = (D @ X.reshape(n, -1)).reshape(-1, len(m), 3)
    D = D[:, inds]
    DT = D.T
    damp = 1.5
    if id == "weiyan":
        damp = 0.55

    def fun(z):
        z = z.reshape(-1, 4)
        s = z.sum(1)[:, None]
        t = z / s
        dx = np.einsum("nktj,nk->ntj", A, t)
        E = (D @ dx.reshape(len(inds), -1)).reshape(fixed.shape) + fixed
        r = np.sqrt((E * E).sum(-1) + 1.0e-14)
        g = r - L[:, None]
        hi = np.maximum(g - np.minimum(0.018, 0.38 * L[:, None]), 0)
        lo = np.minimum(g + 0.35 * L[:, None], 0)
        grad = (hi + hi**2 * 105 + lo * 1.5) / r
        gradx = DT @ (grad[:, :, None] * E).reshape(len(ed), -1)
        gradx = gradx.reshape(dx.shape) + damp * dx / len(m)
        gradt = np.einsum("nktj,ntj->nk", A, gradx) + 0.001 * (t - orig)
        gradz = (gradt - (gradt * t).sum(1)[:, None]) / s + 0.015 * (s - 1)
        f = (
            (0.5 * hi**2 + 105 / 3 * hi**3 + 0.75 * lo**2).sum()
            + 0.5 * damp * (dx**2).sum() / len(m)
            + 0.0005 * ((t - orig) ** 2).sum()
            + 0.0075 * ((s - 1) ** 2).sum()
        )
        return f, gradz.ravel()

    print(id, "solve", len(hot), len(inds), len(ed), flush=True)
    result = minimize(
        fun,
        orig.ravel(),
        jac=True,
        method="L-BFGS-B",
        bounds=[(0, 1 if k else 0) for k in valid.ravel()],
        options={"maxiter": 60, "maxcor": 5},
    )
    t = result.x.reshape(-1, 4)
    t /= t.sum(1)[:, None]
    # Optimize the signed area in local tangent planes, limiting deviations
    # from the first pass and retaining the same four-bone palette.
    tr = rev[f]
    tr = tr[np.isin(tr, inds).any(1)]
    cr = np.cross(p[tr[:, 1]] - p[tr[:, 0]], p[tr[:, 2]] - p[tr[:, 0]])
    good = norm(cr) > 1e-10
    tr = tr[good]
    cr = cr[good]
    area = norm(cr) * sc**2
    normal = cr / norm(cr)[:, None]

    def ref(t):
        bind = W.copy()
        bind[inds] = 0
        bind[inds[:, None], B] = t
        # transformed normal using the local three-vertex averaged bone matrix
        basis = (
            bind[tr].mean(1) @ m[:, :, :3, :3].transpose(1, 0, 2, 3).reshape(65, -1)
        ).reshape(len(tr), -1, 3, 3)
        return np.einsum("ntij,ni->ntj", basis, normal) / sc

    def signed(z, r):
        abc = X.copy()
        abc[inds] += np.einsum("nktj,nk->ntj", A, z)
        a, b, c = abc[tr.T]
        return (np.cross(b - a, c - a) * r).sum(2) / area[:, None]

    r = ref(t)
    scores = signed(t, r)
    print(id, "before", sum((scores < 0).ravel()), flush=True)
    prior = t.copy()
    for repeat in range(2):
        fi, ti = np.where(scores < 0.21)
        q0 = tr[fi]
        q = np.full(n, len(inds))
        q[inds] = np.arange(len(inds))
        q = q[q0]
        tf = r[fi, ti]
        magn = 0.0003 / np.maximum(area[fi], 0.00003)
        qA = np.vstack([A, np.zeros_like(A[:1])])[q, :, ti[:, None]]
        qX = X[q0, ti[:, None]]

        def adjust(z):
            z = z.reshape(-1, 4)
            s = z.sum(1)[:, None]
            w = z / s
            points = qX + np.einsum(
                "nikj,nik->nij", qA, np.vstack([w, np.zeros((1, 4))])[q]
            )
            a, b, c = points.transpose(1, 0, 2)
            E = b - a
            F = c - a
            delta = np.minimum(
                0, (np.cross(E, F) * tf).sum(1) * magn - 0.14 * area[fi] * magn
            )
            gb = np.cross(F, tf)
            gc = np.cross(tf, E)
            gpos = np.stack([-gb - gc, gb, gc], 1) * (delta * magn)[:, None, None]
            derivatives = np.einsum("nikj,nij->nik", qA, gpos)
            grad = np.zeros((len(inds) + 1, 4))
            np.add.at(grad, q, derivatives)
            diff = w - prior
            damp = 0.000008
            g = grad[:-1] + damp * diff
            total = 0.5 * (
                (delta**2).sum()
                + damp * (diff**2).sum()
                + 0.00015 * ((s - 1) ** 2).sum()
            )
            return (
                total,
                ((g - (w * g).sum(1)[:, None]) / s + 0.00015 * (s - 1)).ravel(),
            )

        result = minimize(
            adjust,
            t.ravel(),
            jac=True,
            method="L-BFGS-B",
            bounds=[(0, 1 if k else 0) for k in valid.ravel()],
            options={"maxiter": 25, "maxcor": 5},
        )
        t = result.x.reshape(-1, 4)
        t /= t.sum(1)[:, None]
        r = ref(t)
        scores = signed(t, r)
        print(id, "after", sum((scores < 0).ravel()), flush=True)
    initial = np.einsum("nktj,nk->ntj", A, prior)
    extra = np.einsum("nktj,nk->ntj", A, t - prior)
    lengths = (
        norm((D @ initial.reshape(len(inds), -1)).reshape(fixed.shape) + fixed)
        - L[:, None]
    )
    peak = np.zeros(n)
    np.maximum.at(peak, ed, lengths.max(1)[:, None])
    limit = np.minimum(0.012, 0.46 * (lengths.max() - peak[inds]))
    t = (
        prior
        + (t - prior) * np.minimum(1, limit / (norm(extra).max(1) + 1e-12))[:, None]
    )
    print(id, "limited", sum((signed(t, ref(t)) < 0).ravel()), flush=True)
    dx = np.einsum("nktj,nk->ntj", A, t)
    shift = norm(dx).max(1)
    keep = shift > 0.0007
    dx[~keep] = 0
    after = (
        norm((D @ dx.reshape(len(inds), -1)).reshape(fixed.shape) + fixed) - L[:, None]
    )
    print(
        id,
        "max before/after",
        before.max(),
        after.max(),
        "normshift",
        shift.max(),
        "counts",
        sum(keep),
        "sum",
        np.sum(t, axis=1).min(),
        "orig",
        orig.sum(1).min(),
        flush=True,
    )
    ids = inds[keep]
    rows = np.c_[base[ids], B[keep], t[keep]]
    np.save(id + ".npy", rows)
    print(
        id,
        "worst idx",
        ed[after.max(1).argmax()],
        p[ed[after.max(1).argmax()]],
        flush=True,
    )


if __name__ == "__main__":
    for id in sys.argv[1:]:
        solve(id)
