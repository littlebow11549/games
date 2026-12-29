from pathlib import Path
import ctypes
import numpy as np

FN = ctypes.CDLL(str(Path("libcontacts.so").resolve())).contacts
FN.argtypes = [ctypes.c_int] * 3 + [ctypes.c_void_p] * 5 + [ctypes.c_int]
FN.restype = ctypes.c_int


def contacts(f, p, x, mask):
    a = np.ascontiguousarray(f, np.int32)
    b = np.ascontiguousarray(p, np.float64)
    c = np.ascontiguousarray(x.transpose(1, 0, 2), np.float64)
    d = np.ascontiguousarray(mask, np.int32)
    limit = 250000
    while True:
        out = np.empty((limit, 7))
        count = FN(
            len(p),
            len(f),
            x.shape[1],
            *[k.ctypes.data for k in (a, b, c, d, out)],
            limit
        )
        if count <= limit:
            return out[:count]
        limit = count
