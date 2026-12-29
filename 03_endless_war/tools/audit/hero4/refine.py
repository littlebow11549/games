"""EW-AUDIT.3.5. Dense, constrained refinement of packed fourth-pass weights."""

import sys
import numpy as np
from scipy.sparse import csr_matrix, vstack
from scipy.optimize import minimize
from probe import load, norm


def run(id):
    from contacts import contacts

    _, p, I, w, faces, e, m, sc = load(id)
    rows = np.load("base/" + id + ".npy")
    # Thin layered outfits need less contact pressure. Keep the short edges
    # from collapsing when nearby, disconnected surfaces move past each other.
    soft = id in ("yueli", "hailan", "baizhi")
    pressure, finish = (0.12, 0.04) if soft else (0.53, 0.20)
    p, base, rev = np.unique(p, axis=0, return_index=True, return_inverse=True)
    rev = rev.ravel()
    tr = rev[faces]
    idx = rev[rows[:, 0].astype(int)]
    n = len(idx)
    active = np.full(len(p), n)
    active[idx] = np.arange(n)
    tr = tr[(active[tr] < n).any(1)]
    e = rev[e]
    e = np.unique(np.sort(e[(active[e] < n).any(1)], axis=1), axis=0)
    c = np.cross(p[tr[:, 1]] - p[tr[:, 0]], p[tr[:, 2]] - p[tr[:, 0]])
    ok = norm(c) > 1e-10
    tr = tr[ok]
    c = c[ok]
    area = norm(c) * sc**2
    ref = c / norm(c)[:, None]
    length = norm(p[e[:, 0]] - p[e[:, 1]]) * sc
    B = rows[:, 1:5].astype(int)
    weights = np.rint(rows[:, 5:] * 65535)
    weights /= weights.sum(1)[:, None]
    order = (-weights).argsort(1)
    B = np.take_along_axis(B, order, axis=1)
    weights = np.take_along_axis(weights, order, axis=1)
    # Use the largest existing weight as dependent variable so the total stays one.
    W = np.zeros((len(p), 65))
    np.add.at(W, (np.arange(len(p))[:, None], I[base]), w[base])
    W[idx] = 0
    W[idx[:, None], B] = weights
    X = np.zeros((len(p), len(m), 3))
    for b in range(65):
        u = np.where(W[:, b] > 0)[0]
        X[u] += (
            np.einsum("tij,ni->ntj", m[:, b], np.c_[p[u], np.ones(len(u))])
            * W[u, b, None, None]
        )
    P = np.einsum("tnkij,ni->ntkj", m[:, B], np.c_[p[idx], np.ones(n)])
    A = P[:, :, 1:] - P[:, :, :1]
    scale = 0.005 / np.maximum(norm(A).max(1), 0.05)
    scale[weights[:, 1:] == 0] = 0
    A *= scale[:, None, :, None]
    A = np.concatenate((A, np.zeros_like(A[:1])))

    def evaluate(X, W):
        basis = (
            W[tr].mean(1) @ m[:, :, :3, :3].transpose(1, 0, 2, 3).reshape(65, -1)
        ).reshape(len(tr), -1, 3, 3)
        r = np.einsum("ntij,ni->ntj", basis, ref) / sc
        a, b, c = X[tr.T]
        E = b - a
        F = c - a
        C = np.cross(E, F)
        signed = np.sum(r * C, axis=-1) / area[:, None]
        ratio = norm(C) / area[:, None]
        edge = X[e[:, 0]] - X[e[:, 1]]
        L = norm(edge)
        print(
            id,
            "inverted",
            np.sum(signed < 0),
            "flat",
            np.sum(ratio < 0.05),
            "compressed",
            np.sum(L < 0.4 * length[:, None]),
            "peak",
            np.max(L - length[:, None]),
            flush=True,
        )
        return r, E, F, C, signed, ratio, edge, L

    x = np.zeros((n, 3))
    peak = None
    for rep in range(12):
        Y = X.copy()
        Y[idx] += np.einsum("ntij,ni->ntj", A[:-1], x)
        w1 = weights[:, 1:] + scale * x
        w0 = 1 - w1.sum(1)
        W[idx[:, None], B] = np.c_[w0, w1]
        r, E, F, C, signed, ratio, edge, L = evaluate(Y, W)
        if peak is None:
            peak = np.max(L - length[:, None])
        mats = []
        targets = []

        def add(vert, time, gradient, miss, penalty):
            q = active[vert]
            J = np.einsum("nikj,nij->nik", A[q, time[:, None]], gradient)
            col = (3 * q[:, :, None] + np.arange(3)).reshape(len(q), -1)
            J = J.reshape(col.shape)
            J[col >= 3 * n] = 0
            # Normalize constraints by the local sensitivity to bone weights.
            s = penalty / np.maximum(norm(J), 0.15)
            mat = csr_matrix(
                (
                    (J * s[:, None]).ravel(),
                    np.minimum(col, 3 * n - 1).ravel(),
                    np.arange(len(q) + 1) * col.shape[1],
                ),
                shape=(len(q), 3 * n),
            )
            mats.append(mat)
            targets.append(miss * s + mat @ x.ravel())

        # Separate signed fold and unsigned collapse constraints.
        for mode in (0, 1):
            metric = ratio if mode else signed
            i, j = np.where(metric < (0.32 if mode else 0.38))
            normal = C[i, j] / (norm(C[i, j])[:, None] + 1e-16) if mode else r[i, j]
            g1 = np.cross(F[i, j], normal) / area[i, None]
            g2 = np.cross(normal, E[i, j]) / area[i, None]
            add(
                tr[i],
                j,
                np.stack((-g1 - g2, g1, g2), 1),
                (0.185 if mode else 0.13) - metric[i, j],
                (3.5 if mode else 1),
            )
        # Limit both crushing and excessive extension within the r4 peak.
        for mode in (0, 1):
            metric = L - length[:, None]
            i, j = np.where(
                (metric > 0.8 * peak) if mode else (L < 0.68 * length[:, None])
            )
            u = edge[i, j] / (L[i, j, None] + 1e-15)
            sign = -1 if mode else 1
            goal = (
                (metric[i, j] - 0.94 * peak) if mode else (0.52 * length[i] - L[i, j])
            )
            add(
                e[i],
                j,
                sign * np.stack((u, -u), 1) * 100,
                goal * 100,
                (7.0 if mode else 0.9),
            )
        if rep in (0, 4, 8) or rep == 11:
            FACES = rev[faces]
            records = contacts(FACES, p, Y, (active[FACES] < n).any(1))
            print(id, "contacts", len(records), records[:, 3].sum(), flush=True)
            if rep == 11:
                break
            left, right, time = records[:, :3].astype(int).T
            axis = records[:, 4:]
        # For each actual penetration, separate the two support vertices along
        # the shortest separating axis; re-evaluate contacts between iterations.
        if len(time):
            f = FACES[left]
            g = FACES[right]
            u = (Y[f, time[:, None]] * axis[:, None]).sum(2)
            v = (Y[g, time[:, None]] * axis[:, None]).sum(2)
            at = np.arange(len(time))
            a = f[at, u.argmin(1)]
            b = g[at, v.argmax(1)]
            add(
                np.stack([a, b], 1),
                time,
                np.stack([axis, -axis], 1) * 100,
                100 * (0.00045 + v.max(1) - u.min(1)),
                pressure if rep < 9 else finish,
            )
        M = vstack(mats).tocsr()
        MT = M.T
        rhs = np.concatenate(targets)

        def fun(t):
            h = np.minimum(M @ t - rhs, 0)
            exceed = np.maximum((t.reshape(n, 3) * scale).sum(1) - weights[:, 0], 0)
            delta = t - x.ravel()
            return (
                0.5
                * (
                    h @ h
                    + 0.18 * (t @ t)
                    + 0.36 * (delta @ delta)
                    + 400 * exceed @ exceed
                ),
                MT @ h
                + 0.18 * t
                + 0.36 * delta
                + 400 * (exceed[:, None] * scale).ravel(),
            )

        low = np.maximum(-2.0, -weights[:, 1:] / np.maximum(scale, 1e-8))
        t = minimize(
            fun,
            x.ravel(),
            jac=True,
            method="L-BFGS-B",
            bounds=list(zip(low.ravel(), np.full(n * 3, 2.0))),
            options={"maxiter": 35, "maxcor": 6},
        ).x.reshape(n, 3)
        # Under-relax, project to the simplex, then cap motion at 19 mm.
        x += 0.61 * (t - x)
        x *= np.minimum(1, weights[:, 0] / np.maximum((x * scale).sum(1), 1e-12))[
            :, None
        ]
        x *= np.minimum(
            1,
            0.019
            / np.maximum(norm(np.einsum("ntij,ni->ntj", A[:-1], x)).max(1), 1e-10),
        )[:, None]
    np.save(id + ".npy", np.c_[rows[:, 0], B, np.maximum(0, w0), w1])


if __name__ == "__main__":
    for id in sys.argv[1:]:
        run(id)
