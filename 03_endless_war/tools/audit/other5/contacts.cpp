#include <algorithm>
#include <cstdint>
#include <vector>
using namespace std;
struct V {
  double x, y, z;
  V operator-(V v) const { return {x - v.x, y - v.y, z - v.z}; }
  double dot(V v) const { return x * v.x + y * v.y + z * v.z; }
  V cross(V v) const {
    return {y * v.z - z * v.y, z * v.x - x * v.z, x * v.y - y * v.x};
  }
};
struct T {
  int i, j, k, id;
  double x, y, z, X, Y, Z;
};
bool cross(V a, V b, V x, V y, V z) {
  V d = b - a, e = y - x, f = z - x, p = d.cross(f);
  double det = e.dot(p);
  if (det == 0)
    return false;
  double q = 1. / det;
  V m = a - x;
  double u = m.dot(p) * q;
  if (u < 0 || u > 1)
    return false;
  V n = m.cross(e);
  double v = d.dot(n) * q;
  if (v < 0 || v + u > 1)
    return false;
  double t = f.dot(n) * q;
  return t > .0001 && t < .999899995;
}
bool test(T a, T b, V *p) {
  return cross(p[a.i], p[a.j], p[b.i], p[b.j], p[b.k]) ||
         cross(p[a.j], p[a.k], p[b.i], p[b.j], p[b.k]) ||
         cross(p[a.k], p[a.i], p[b.i], p[b.j], p[b.k]);
}
extern "C" int scan(V *p, int *ix, int nt, unsigned char *dirty,
                    long long *out) {
  vector<T> t(nt);
  vector<int> changed;
  for (int i = 0; i < nt; i++) {
    int a = ix[i * 3], b = ix[i * 3 + 1], c = ix[i * 3 + 2];
    t[i] = {a,
            b,
            c,
            i,
            min({p[a].x, p[b].x, p[c].x}),
            min({p[a].y, p[b].y, p[c].y}),
            min({p[a].z, p[b].z, p[c].z}),
            max({p[a].x, p[b].x, p[c].x}),
            max({p[a].y, p[b].y, p[c].y}),
            max({p[a].z, p[b].z, p[c].z})};
    if (dirty[a] || dirty[b] || dirty[c])
      changed.push_back(i);
  }
  int cnt = 0;
  vector<T> ts = t;
  sort(ts.begin(), ts.end(), [](T a, T b) { return a.x < b.x; });
  for (auto k : changed) {
    auto a = t[k];
    for (auto &b : ts) {
      if (b.x > a.X)
        break;
      if (a.x > b.X || a.X < b.x || a.y > b.Y || a.Y < b.y || a.z > b.Z ||
          a.Z < b.z)
        continue;
      if (b.id < k && (dirty[b.i] || dirty[b.j] || dirty[b.k]))
        continue;
      if (a.i == b.i || a.i == b.j || a.i == b.k || a.j == b.i || a.j == b.j ||
          a.j == b.k || a.k == b.i || a.k == b.j || a.k == b.k)
        continue;
      if (test(a, b, p) || test(b, a, p))
        out[cnt++] = 1LL * min(a.id, b.id) * nt + max(a.id, b.id);
      if (cnt >= 99999)
        return cnt;
    }
  }
  return cnt;
}
