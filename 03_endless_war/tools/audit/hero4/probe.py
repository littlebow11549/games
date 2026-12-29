import json
import numpy as np

ids = ["weiyan", "shipo", "hailan", "yueli", "baizhi", "shenting"]
norm = lambda a: np.sqrt((a * a).sum(axis=-1))


def load(id):
    d = json.load(open(id + ".json"))
    attr = d["attrs"]
    p = np.array(attr["position"]).reshape(-1, 3)
    ix = np.array(attr["skinIndex"]).reshape(-1, 4)
    w = np.array(attr["skinWeight"]).reshape(-1, 4)
    f = np.array(d["index"]).reshape(-1, 3)
    e = np.unique(
        np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1), axis=0
    )
    m = np.array([pose["m"] for pose in d["poses"]]).reshape(len(d["poses"]), -1, 4, 4)[
        :, :, :, :3
    ]
    sc = d["poses"][0]["scale"]
    return d, p, ix, w, f, e, m, sc
