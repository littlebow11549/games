// Check proper edge/face penetrations, not tangencies, welded neighbours or
// coplanar overlaps.
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>
using namespace std;
using V = array<double, 3>;
using F = array<int, 3>;
V operator-(V a, const V &b) {
  for (int i = 0; i < 3; i++)
    a[i] -= b[i];
  return a;
}
double dot(V a, V b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
V cross(V a, V b) {
  return {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]};
}
bool piercing(const V *p, F a, F b) {
  V o = p[b[0]], u = p[b[1]] - o, v = p[b[2]] - o;
  for (int i = 0; i < 3; i++) {
    V r = p[a[i]] - o, d = p[a[(i + 1) % 3]] - p[a[i]];
    V h = cross(d, v);
    double det = dot(u, h);
    if (abs(det) < 1.e-14)
      continue;
    double x = dot(r, h) / det;
    if (x <= 1.e-7 || x >= 1. - 1.e-7)
      continue;
    V k = cross(r, u);
    double y = dot(d, k) / det;
    if (y <= 1.e-7 || x + y >= 1. - 1.e-7)
      continue;
    double t = dot(v, k) / det;
    if (t > 1.e-7 && t < 1. - 1.e-7)
      return true;
  }
  return false;
}
struct Box {
  V lo, hi;
  int id;
};
extern "C" int penetrating(const V *p, const F *f, int n, int *out, int cap) {
  vector<Box> boxes(n);
  for (int i = 0; i < n; i++) {
    Box &b = boxes[i];
    b.id = i;
    b.lo = b.hi = p[f[i][0]];
    for (int j = 1; j < 3; j++)
      for (int k = 0; k < 3; k++) {
        b.lo[k] = min(b.lo[k], p[f[i][j]][k]);
        b.hi[k] = max(b.hi[k], p[f[i][j]][k]);
      }
  }
  sort(boxes.begin(), boxes.end(),
       [](Box a, Box b) { return a.lo[1] < b.lo[1]; });
  int count = 0;
  for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++) {
      auto &a = boxes[i], &b = boxes[j];
      if (a.hi[1] < b.lo[1])
        break;
      if (a.lo[0] > b.hi[0] || b.lo[0] > a.hi[0] || a.lo[2] > b.hi[2] ||
          b.lo[2] > a.hi[2])
        continue;
      bool share = false;
      for (int l : f[a.id])
        for (int r : f[b.id])
          share |= l == r;
      if (share)
        continue;
      if (piercing(p, f[a.id], f[b.id]) || piercing(p, f[b.id], f[a.id])) {
        if (count >= cap)
          return -1;
        out[2 * count] = min(a.id, b.id);
        out[2 * count + 1] = max(a.id, b.id);
        count++;
      }
    }
  return count;
}
