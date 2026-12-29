"""Compare two packed weight fields at the same exported r31 poses."""

import base64, json, re, struct, sys
from pathlib import Path
import numpy as np
from contacts import contacts
from probe import load, norm, ids


def measure(id, files):
    _, p, I, w, faces, e, m, sc = load(id)
    p, base, rev = np.unique(p, axis=0, return_index=True, return_inverse=True)
    rev = rev.ravel()
    tr = rev[faces]
    e = np.unique(np.sort(rev[e], axis=1), axis=0)
    records = []
    for path in files:
        raw = re.search(
            r"\n  " + id + r": [^\x60]*\x60([^\x60]*)", Path(path).read_text()
        ).group(1)
        arr = np.array(list(struct.iter_unpack("<H4B4H", base64.b64decode(raw))))
        records.append(arr)
    if not np.array_equal(records[0][:, 0], records[1][:, 0]):
        raise ValueError("vertex coverage changed")
    hot = np.isin(tr, rev[records[0][:, 0]]).any(1)
    e = e[np.isin(e, rev[records[0][:, 0]]).any(1)]
    length = norm(p[e[:, 0]] - p[e[:, 1]]) * sc
    tri = tr[hot]
    cr = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]])
    ok = norm(cr) > 1e-10
    tri = tri[ok]
    cr = cr[ok]
    area = norm(cr) * sc**2
    ref = cr / norm(cr)[:, None]
    collar = (
        (p[tri, 1].mean(1) > 1.53)
        & (p[tri, 1].mean(1) < 1.81)
        & (np.abs(p[tri, 0].mean(1)) < 0.37)
        & (p[tri, 2].mean(1) < 0)
    )
    result = []
    for arr in records:
        ix = I.copy()
        wt = w.copy()
        ix[arr[:, 0]] = arr[:, 1:5]
        wt[arr[:, 0]] = arr[:, 5:] / arr[:, 5:].sum(1)[:, None]
        W = np.zeros((len(p), 65))
        np.add.at(W, (np.arange(len(p))[:, None], ix[base]), wt[base])
        X = np.zeros((len(p), len(m), 3))
        for b in range(65):
            u = np.where(W[:, b] > 0)[0]
            X[u] += (
                np.einsum("tij,ni->ntj", m[:, b], np.c_[p[u], np.ones(len(u))])
                * W[u, b, None, None]
            )
        contact = contacts(tr, p, X, hot)
        basis = (
            W[tri].mean(1) @ m[:, :, :3, :3].transpose(1, 0, 2, 3).reshape(65, -1)
        ).reshape(len(tri), -1, 3, 3)
        r = np.einsum("ntij,ni->ntj", basis, ref) / sc
        a, b, c = X[tri.T]
        C = np.cross(b - a, c - a)
        signed = np.sum(r * C, axis=-1) / area[:, None]
        ratio = norm(C) / area[:, None]
        L = norm(X[e[:, 0]] - X[e[:, 1]])
        counts = dict(
            folded=int(np.sum(signed < 0)),
            collapsed=int(np.sum(ratio < 0.05)),
            compressed=int(np.sum(L < 0.4 * length[:, None])),
            peakCm=round(float(np.max(L - length[:, None])) * 100, 3),
            intersections=len(contact),
            depthSumM=round(float(contact[:, 3].sum()), 3),
        )
        if id == "shipo":
            counts["rearCollarFolded"] = int(np.sum(signed[collar] < 0))
            counts["rearCollarCollapsed"] = int(np.sum(ratio[collar] < 0.05))
            selected = np.flatnonzero(hot)[ok][collar]
            counts["rearCollarIntersections"] = int(
                np.isin(contact[:, :2], selected).any(axis=1).sum()
            )
        result.append(counts)
    return dict(
        id=id,
        frames=len(m),
        editedFaces=int(hot.sum()),
        before=result[0],
        after=result[1],
    )


if __name__ == "__main__":
    print(
        json.dumps([measure(id, sys.argv[1:3]) for id in sys.argv[3:] or ids], indent=2)
    )
