"""Local EW-AUDIT.3.4 skin fit. Requires numpy, scipy and g++.
First capture the r31 bones with beast-r4-frames.cjs. Then from the game root:
OPENBLAS_NUM_THREADS=1 python3 tools/tests/beast-r4-weights.py /tmp/beasts > /tmp/tripo4-weights.js
Pass --contacts82 after the directory to also report all 82 blended poses.
Diagnostics go to stderr. Diff the generated module before installing.
"""

import base64, json, sys, textwrap
from pathlib import Path
import numpy as np
from scipy.optimize import minimize

HEADER = """// EW-AUDIT.3.5. Generated from r31 by tools/tests/beast-r4-weights.py.
// One record = raw vertex index and the last three normalized weights (4x u16 LE).
// Keep the r31 geometry shared and untouched. Ignore unknown/reordered rigs.
const fitted=new WeakMap();
export function localWeights(source,key) {
  if(fitted.has(source))return fitted.get(source);
  const joints=source.attributes.skinIndex;
  const data=patches[key+'_'+joints.count];
  if(!data)return source;
  let signature=2166136261;
  for(const j of joints.array)signature=Math.imul(signature^j,16777619);
  if((signature>>>0)!==data.signature)return source;
  const s=atob(data.vertices);
  const word=i=>s.charCodeAt(i)|(s.charCodeAt(i+1)<<8);
  const copy=source.clone(), w=copy.attributes.skinWeight;
  for(let i=0;i<s.length;i+=8){
    const b=word(i+2),c=word(i+4),d=word(i+6);
    w.setXYZW(word(i),(65535-b-c-d)/65535,b/65535,c/65535,d/65535);
  }
  fitted.set(source,copy);
  return copy;
}

const patches={
"""


import subprocess, tempfile
from ctypes import CDLL, c_void_p


def contact_fit(file, raw, weight, p, joint, bones, poses, f, a, b, lip, risk):
    kui = file.name.startswith("kui")
    work = np.empty((50000, 2), np.int32)
    f = np.ascontiguousarray(f, dtype=np.int32)

    def crossings(q):
        q = np.ascontiguousarray(q, dtype=np.float64)
        n = lib.penetrating(
            c_void_p(q.ctypes.data),
            c_void_p(f.ctypes.data),
            len(f),
            c_void_p(work.ctypes.data),
            len(work),
        )
        assert n >= 0
        return set(map(tuple, work[:n].tolist()))

    base = crossings(p)

    def contacts_for(w, phases=None):
        out = []
        for k in (
            phases
            if phases is not None
            else [
                0,
                5,
                9,
                13,
                17,
                20,
                36,
                37,
                43,
                55,
                69,
                73,
                76,
                80,
                81,
                128,
                160,
                188,
                210,
                254,
                261,
            ]
        ):
            q = np.einsum(
                "nkij,nk,nj->ni", poses[k, joint], w, np.c_[p, np.ones(len(p))]
            )
            out.extend((k, s, t) for s, t in crossings(q) - base)
        return np.array(out, dtype=int).reshape(-1, 3)

    contacts = contacts_for(weight)
    before = len(contacts)
    # Keep Kui's established movement away from the pinched hip/chest seam.
    if kui:
        contacts = contacts[:0]
    mins, maxs, imin, imax = risk.min(0), risk.max(0), risk.argmin(0), risk.argmax(0)
    sel = mins < (0.31 if kui else 0.36)
    V = np.zeros(len(p), bool)
    V[a[sel]] = V[b[sel]] = True

    c0 = f[contacts[:, 1]]
    c1 = f[contacts[:, 2]]
    V[c0] = V[c1] = True
    for _ in range(1):
        mask = V[a] | V[b]
        V[a[mask]] = V[b[mask]] = True
    V &= ~np.any(np.isin(bones[joint], ["mandible", "Jaw"]) & (raw > 0), axis=1)
    V &= ~lip & (p[:, 1] > 0.02) & ((raw > 1.0e-7).sum(1) > 1)
    # Auxiliary segments between the vertices of intersecting triangles.
    pairs = np.unique(
        np.sort(
            np.stack(
                np.broadcast_arrays(c0[:, :, None], c1[:, None, :]), axis=3
            ).reshape(-1, 2)
        ),
        axis=0,
    )
    ca, cb = pairs.T
    good = (np.linalg.norm(p[ca] - p[cb], axis=1) > 0.012) & ~(lip[ca] | lip[cb])
    nmesh = len(a)
    a = np.r_[a, ca[good]]
    b = np.r_[b, cb[good]]
    l = np.linalg.norm(p[a] - p[b], axis=1)
    mask = V[a] | V[b]
    nmesh = mask[:nmesh].sum()
    a1, b1, l1 = a[mask], b[mask], l[mask]
    i = np.flatnonzero(V)
    ai = np.unique(np.r_[a1, b1])
    off = np.full(len(p), -1, int)
    off[ai] = np.arange(len(ai))
    z = off[i]
    A = off[a1]
    B = off[b1]
    old = weight[i].copy()
    mw = weight[ai].copy()
    P = np.c_[p[ai], np.ones(len(ai))]

    samples = np.unique(
        np.r_[
            np.arange(0, 268, 7 if kui else 14),
            contacts[:, 0],
            imin[mins < 0.4],
            imax[maxs > 1.72],
        ]
    ).astype(int)
    coords = np.einsum("fnkij,nj->fnki", poses[samples][:, joint[ai]], P)
    free = raw[i] > 1.0e-7
    iw = np.where(free)
    u0 = old[iw]
    coords0 = np.einsum("fnki,nk->fni", coords, mw)
    orig = coords0[:, A] - coords0[:, B]
    # Project edge vectors onto the resting directions rotated by the two
    # endpoints' bone mixtures. Unsigned lengths alone reward folded triangles.
    direction = np.zeros_like(orig)
    for nodes in (A, B):
        for k in range(4):
            R = poses[samples[:, None], joint[ai[nodes], k], :, :3]
            direction += np.einsum("tnij,nj,n->tni", R, p[a1] - p[b1], mw[nodes, k])
    direction /= np.maximum(1e-9, np.linalg.norm(direction, axis=2))[:, :, None]
    frame = np.arange(len(samples))[:, None]

    def loss(x):
        ow = np.zeros_like(old)
        ow[iw] = x
        total = ow.sum(1, keepdims=True)
        ow /= total
        mw[z] = ow
        q = np.einsum("fnki,nk->fni", coords, mw)
        vec = q[:, A] - q[:, B]
        stretch = (vec[:, :, 0] ** 2 + vec[:, :, 1] ** 2 + vec[:, :, 2] ** 2) / (l1**2)
        top = stretch.argmax(axis=0)
        ids = np.arange(len(top))
        ratio = np.sqrt(stretch[top, ids])
        pen = np.clip(ratio - (1.7 if kui else 1.68), 0, None)
        pen[nmesh:] = 0
        proj = stretch if kui else np.einsum("tni,tni->tn", vec, direction) / l1
        low = proj.argmin(axis=0)
        bottom = np.sqrt(proj[low, ids]) if kui else proj[low, ids]
        shrink = np.minimum(bottom - (0.335 if kui else 0.436), 0)
        shrink[nmesh:] *= 0.25
        BETA = 0.08 if kui else 0.006
        delta = ow - old
        energy = 0.5 * (
            pen @ pen
            + shrink[:nmesh] @ shrink[:nmesh]
            + 4 * shrink[nmesh:] @ shrink[nmesh:]
            + BETA * np.sum(delta**2)
        )
        reg = (0.03 if kui else 0.001) / len(samples)
        dif = vec - orig
        energy += 0.5 * reg * np.sum(np.einsum("fei,fei->e", dif, dif) / l1**2)
        gradVec = dif * (reg / l1**2)[None, :, None]
        gradVec[top, ids] += vec[top, ids] * (pen / (l1**2 * ratio))[:, None]
        gradVec[low, ids] += (
            vec[low, ids] * (shrink / (l1**2 * bottom))[:, None]
            if kui
            else direction[low, ids] * (shrink / l1)[:, None]
        )
        grad = np.zeros_like(mw)
        for axis in range(3):
            u = np.bincount(
                IA,
                weights=gradVec[:, :, axis].ravel(),
                minlength=len(ai) * len(samples),
            ) - np.bincount(
                IB,
                weights=gradVec[:, :, axis].ravel(),
                minlength=len(ai) * len(samples),
            )
            grad += np.einsum(
                "fn,fnk->nk", u.reshape(-1, len(ai)), coords[:, :, :, axis]
            )
        grad = grad[z] + BETA * delta
        return energy, ((grad - np.sum(grad * ow, axis=1, keepdims=True)) / total)[iw]

    IA = (frame * len(ai) + A[None, :]).ravel()
    IB = (frame * len(ai) + B[None, :]).ravel()
    res = minimize(
        loss,
        u0,
        jac=True,
        bounds=[(0.05 if k == 0 else 0, 1) for k in iw[1]],
        method="L-BFGS-B",
        options={"maxiter": 120 if kui else 125, "gtol": 1e-5},
    )
    loss(res.x)
    fw = weight.copy()
    fw[i] = mw[z]

    fw = np.rint(fw * 65535)
    fw[:, 0] = 65535 - fw[:, 1:].sum(axis=1)
    fw = (fw / 65535).astype(np.float32)
    fw[~V] = weight[~V]

    after = len(contacts_for(fw))
    print(
        file.name,
        "21 poses, proper non-adjacent triangle pairs beyond bind:",
        before,
        "->",
        after,
        file=sys.stderr,
    )
    if "--contacts82" in sys.argv:
        totals = [len(contacts_for(w, range(82))) for w in (weight, fw)]
        print(
            file.name,
            "82 blended poses, triangle pairs beyond bind:",
            totals,
            file=sys.stderr,
        )
        assert totals[1] <= totals[0]
    assert after <= before
    return fw


def fit(file):
    d = json.loads(file.read_text())
    p, uniq, back = np.unique(
        np.array(d["p"]), axis=0, return_index=True, return_inverse=True
    )
    back = back.ravel()
    joint = np.array(d["j"])[uniq]
    weight = np.array(d["w"])[uniq]
    bones = np.array(d["bones"])
    poses = np.array(d["poses"]).reshape(len(d["poses"]), len(bones), 3, 4)
    f = back[np.array(d["idx"])].reshape(-1, 3)
    a, b = np.unique(
        np.sort(np.stack([f, f[:, [1, 2, 0]]], axis=2).reshape(-1, 2)), axis=0
    ).T
    # Skip mouth edges, which are supposed to open.
    lip = np.any(np.isin(bones[joint], ["mandible", "Jaw"]) & (weight > 0.01), axis=1)
    ok = (a != b) & ~(lip[a] | lip[b])
    a, b = a[ok], b[ok]
    l = np.linalg.norm(p[a] - p[b], axis=1)

    def ratios(weight):
        out = []
        for frame in poses:
            q = np.einsum(
                "nkij,nk,nj->ni", frame[joint], weight, np.c_[p, np.ones(len(p))]
            )
            out.append(np.linalg.norm(q[a] - q[b], axis=1) / l)
        return np.array(out)

    r = ratios(weight)
    print(
        file.name,
        "r31",
        float(r.max()),
        "compressed",
        int(np.sum(r < 0.3)),
        file=sys.stderr,
    )
    if file.name.startswith("di"):
        return
    if file.name.startswith("kui"):
        fw = weight.copy()
    else:
        # Only vary existing influences near compressed or overstretched edges. Two rings give
        # room to blend the transition. Preserve the pinned foot and lip regions.

        risk = r.max(0)
        sel = (risk > 1.65) | (r.min(0) < 0.4)
        V = np.zeros(len(p), bool)
        V[a[sel]] = V[b[sel]] = True
        for _ in range(2):
            mask = V[a] | V[b]
            V[a[mask]] = V[b[mask]] = True
        V &= ~lip & (p[:, 1] > 0.02) & ((weight > 1.0e-7).sum(1) > 1)
        mask = V[a] | V[b]
        a1, b1, l1 = a[mask], b[mask], l[mask]
        i = np.flatnonzero(V)
        ai = np.unique(np.r_[a1, b1])
        off = np.full(len(p), -1, int)
        off[ai] = np.arange(len(ai))
        z = off[i]
        A = off[a1]
        B = off[b1]
        old = weight[i].copy()
        mw = weight[ai].copy()
        P = np.c_[p[ai], np.ones(len(ai))]
        assert d["labels"][82::31] == [
            "idle0",
            "move0",
            "attack0",
            "skill0",
            "hit0",
            "death0",
        ]
        # Sample 36 poses for the fit, validate all 268 after packing.
        samples = np.unique(
            np.r_[
                0,
                6,
                12,
                18,
                24,
                37,
                77,
                82 + 31 + np.arange(0, 31, 5),
                82 + 62 + np.arange(6, 30, 4),
                82 + 93 + np.arange(6, 30, 4),
                82 + 124 + np.arange(6, 30, 8),
                82 + 155 + np.arange(6, 31, 4),
            ]
        )
        coords = np.einsum("fnkij,nj->fnki", poses[samples][:, joint[ai]], P)
        free = old > 1.0e-7
        iw = np.where(free)
        u0 = old[iw]
        coords0 = np.einsum("fnki,nk->fni", coords, mw)
        orig = coords0[:, A] - coords0[:, B]
        frame = np.arange(len(samples))[:, None]

        # Minimize each edge's peak stretch and compression with soft penalties for
        # departing from r31 weights and changing the edge's animated vector.
        # Joint number, bone assignment and clip curves are never optimized.
        def loss(x):
            ow = np.zeros_like(old)
            ow[iw] = x
            total = ow.sum(1, keepdims=True)
            ow /= total
            mw[z] = ow
            q = np.einsum("fnki,nk->fni", coords, mw)
            vec = q[:, A] - q[:, B]
            stretch = (vec[:, :, 0] ** 2 + vec[:, :, 1] ** 2 + vec[:, :, 2] ** 2) / (
                l1**2
            )
            top = stretch.argmax(axis=0)
            ids = np.arange(len(top))
            ratio = np.sqrt(stretch[top, ids])
            pen = np.clip(ratio - 1.6, 0, None)
            low = stretch.argmin(axis=0)
            bottom = np.sqrt(stretch[low, ids])
            shrink = np.minimum(bottom - 0.53, 0)
            BETA = 0.025
            delta = ow - old
            energy = 0.5 * (pen @ pen + 0.7 * shrink @ shrink + BETA * np.sum(delta**2))
            reg = 0.012 / len(samples)
            dif = vec - orig
            energy += 0.5 * reg * np.sum(np.einsum("fei,fei->e", dif, dif) / l1**2)
            gradVec = dif * (reg / l1**2)[None, :, None]
            gradVec[top, ids] += vec[top, ids] * (pen / (l1**2 * ratio))[:, None]
            gradVec[low, ids] += (
                vec[low, ids] * (0.7 * shrink / (l1**2 * bottom))[:, None]
            )
            grad = np.zeros_like(mw)
            for axis in range(3):
                u = np.bincount(
                    IA,
                    weights=gradVec[:, :, axis].ravel(),
                    minlength=len(ai) * len(samples),
                ) - np.bincount(
                    IB,
                    weights=gradVec[:, :, axis].ravel(),
                    minlength=len(ai) * len(samples),
                )
                grad += np.einsum(
                    "fn,fnk->nk", u.reshape(-1, len(ai)), coords[:, :, :, axis]
                )
            grad = grad[z] + BETA * delta
            return (
                energy,
                ((grad - np.sum(grad * ow, axis=1, keepdims=True)) / total)[iw],
            )

        IA = (frame * len(ai) + A[None, :]).ravel()
        IB = (frame * len(ai) + B[None, :]).ravel()
        res = minimize(
            loss,
            u0,
            jac=True,
            bounds=[(0.05 if k == 0 else 0, 1) for k in iw[1]],
            method="L-BFGS-B",
            options={"maxiter": 165, "gtol": 1e-5},
        )
        loss(res.x)
        fw = weight.copy()
        fw[i] = mw[z]
        assert np.array_equal(joint[back], d["j"]) and np.array_equal(
            weight[back], d["w"]
        )
        keep = np.max(abs(weight - fw), axis=1) > 0.0005
        assert not np.any(
            keep
            & np.any(np.isin(bones[joint], ["mandible", "Jaw"]) & (weight > 0), axis=1)
        )
        raw = np.flatnonzero(keep[back])
        packed = np.rint(fw * 65535).astype(int)
        packed[:, 0] = 65535 - packed[:, 1:].sum(1)
        assert packed.min() >= 0 and len(back) < 65536
        fw[~keep] = weight[~keep]
        fw[keep] = (packed[keep] / 65535.0).astype(np.float32)

    r4 = ratios(fw)
    print(file.name, "r4 <0.3", int((r4 < 0.3).sum()), file=sys.stderr)
    fw = contact_fit(file, weight, fw, p, joint, bones, poses, f, a, b, lip, r4)
    assert np.array_equal(joint[back], d["j"]) and np.array_equal(weight[back], d["w"])
    keep = np.max(abs(weight - fw), axis=1) > 1e-7
    assert not np.any(
        keep & np.any(np.isin(bones[joint], ["mandible", "Jaw"]) & (weight > 0), axis=1)
    )
    raw = np.flatnonzero(keep[back])
    packed = np.rint(fw * 65535).astype(int)
    packed[:, 0] = 65535 - packed[:, 1:].sum(1)
    assert packed.min() >= 0 and len(back) < 65536
    fw[~keep] = weight[~keep]
    fw[keep] = (packed[keep] / 65535.0).astype(np.float32)
    nr = ratios(fw)
    assert nr.min() >= 0.3
    print(file.name, "minimum", float(nr.min()), file=sys.stderr)
    print(
        file.name,
        "adjusted vertices",
        len(raw),
        "max",
        float(nr.max()),
        "compressed",
        int(np.sum(nr < 0.3)),
        "clip peaks",
        {
            d["labels"][k][:-1]: round(float(nr[k : k + 31].max()), 4)
            for k in range(82, len(r), 31)
        },
        file=sys.stderr,
    )
    assert nr.max() < 2, "an edge still exceeds 2x rest length"
    records = np.c_[raw, packed[back[raw], 1:]].astype("<u2")
    signature = 2166136261
    for j in joint[back].ravel().tolist():
        signature = ((signature ^ j) * 16777619) & 0xFFFFFFFF
    chunk = base64.b64encode(records.tobytes()).decode()
    print(
        "  "
        + d["file"].split("-")[0]
        + "_"
        + str(len(back))
        + ":{signature:"
        + str(signature)
        + ",vertices:\n    '"
        + "'+\n    '".join(textwrap.wrap(chunk, 180))
        + "'},"
    )


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        so = Path(tmp) / "crossing.so"
        subprocess.run(
            [
                "g++",
                "-O3",
                "-shared",
                "-fPIC",
                Path(__file__).with_name("beast-r4-crossing.cpp"),
                "-o",
                so,
            ],
            check=True,
        )
        lib = CDLL(str(so))
    print(HEADER, end="")
    for animal in ["mini", "pao", "kui", "di"]:
        for lod in ("", "-far"):
            fit(Path(sys.argv[1]) / (animal + lod + ".json"))
    print("};")
