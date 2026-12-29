// Offline broad phase: bind-space median BVH, refitted at each sampled pose.
// Narrow phase: SAT for non-coplanar triangle interiors. Distances are metres.
#include <algorithm>
#include <array>
#include <cmath>
#include <numeric>
#include <vector>

struct Vec {
  double x, y, z;
  double at(int i) const { return i == 0 ? x : i == 1 ? y : z; }
  Vec operator-(Vec b) const { return {x - b.x, y - b.y, z - b.z}; }
  Vec operator*(double t) const { return {x * t, y * t, z * t}; }
  Vec cross(Vec b) const {
    return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x};
  }
  double dot(Vec b) const { return x * b.x + y * b.y + z * b.z; }
};
struct Box {
  Vec lo, hi;
  void add(Vec v) {
    lo = {std::min(lo.x, v.x), std::min(lo.y, v.y), std::min(lo.z, v.z)};
    hi = {std::max(hi.x, v.x), std::max(hi.y, v.y), std::max(hi.z, v.z)};
  }
  bool meets(const Box &b) const {
    return hi.x > b.lo.x && hi.y > b.lo.y && hi.z > b.lo.z && lo.x < b.hi.x &&
           lo.y < b.hi.y && lo.z < b.hi.z;
  }
};
using Face = std::array<int, 3>;
struct Node {
  Box box;
  int l = -1, r = -1, idx = -1;
};
struct Tree {
  const Face *tri;
  const Vec *pos;
  const int *mask;
  std::vector<int> order;
  std::vector<Node> nodes;
  int hits = 0, cap;
  double *out;
  int build(int a, int b) {
    int i = nodes.size();
    nodes.emplace_back();
    if (b == a + 1) {
      nodes[i].idx = order[a];
      return i;
    }
    auto p = pos[tri[order[a]][0]];
    Box box{p, p};
    for (int j = a; j < b; ++j)
      box.add(pos[tri[order[j]][0]]);
    auto size = box.hi - box.lo;
    int k = size.x > size.y ? 0 : 1;
    if (size.at(k) < size.z)
      k = 2;
    int m = (a + b) / 2;
    std::nth_element(order.begin() + a, order.begin() + m, order.begin() + b,
                     [&](int x, int y) {
                       return pos[tri[x][0]].at(k) < pos[tri[y][0]].at(k);
                     });
    nodes[i].l = build(a, m);
    nodes[i].r = build(m, b);
    return i;
  }
  void refit() {
    for (int i = nodes.size() - 1; i >= 0; --i) {
      auto &n = nodes[i];
      if (n.idx >= 0) {
        auto f = tri[n.idx];
        n.box = {pos[f[0]], pos[f[0]]};
        n.box.add(pos[f[1]]);
        n.box.add(pos[f[2]]);
      } else {
        n.box = nodes[n.l].box;
        n.box.add(nodes[n.r].box.lo);
        n.box.add(nodes[n.r].box.hi);
      }
    }
  }
  void check(int a, int b, int t) {
    auto f = tri[a], g = tri[b];
    for (auto i : f)
      for (auto j : g)
        if (i == j)
          return; // include duplicated UVs in topology
    double depth = 1e6;
    Vec axis{};
    auto overlap = [&](Vec d) {
      double l = d.dot(d);
      if (l < 1e-22)
        return true;
      double x0 = pos[f[0]].dot(d), x1 = pos[f[1]].dot(d),
             x2 = pos[f[2]].dot(d);
      double y0 = pos[g[0]].dot(d), y1 = pos[g[1]].dot(d),
             y2 = pos[g[2]].dot(d);
      double p = std::max({x0, x1, x2}) - std::min({y0, y1, y2});
      double q = std::max({y0, y1, y2}) - std::min({x0, x1, x2});
      if (std::min(p, q) <= 0)
        return false;
      double sep = std::min(p, q) / std::sqrt(l);
      if (sep < depth) {
        depth = sep;
        axis = d * ((p < q ? -1. : 1.) / std::sqrt(l));
      }
      return true;
    };
    Vec e[3], h[3];
    for (int i = 0; i < 3; i++) {
      e[i] = pos[f[(i + 1) % 3]] - pos[f[i]];
      h[i] = pos[g[(i + 1) % 3]] - pos[g[i]];
    }
    if (!overlap(e[0].cross(e[1])) || !overlap(h[0].cross(h[1])))
      return;
    for (auto u : e)
      for (auto v : h)
        if (!overlap(u.cross(v)))
          return;
    if (depth <= 1e-6 || depth >= 1e6)
      return;
    if (hits < cap) {
      double rec[] = {double(a), double(b), double(t), depth,
                      axis.x,    axis.y,    axis.z};
      std::copy(rec, rec + 7, out + hits * 7);
    }
    ++hits;
  }
  void visit(int i, int j, int t) {
    auto &a = nodes[i];
    auto &b = nodes[j];
    if (!a.box.meets(b.box))
      return;
    if (b.idx < 0) {
      visit(i, b.l, t);
      visit(i, b.r, t);
    } else if (a.idx < b.idx || !mask[b.idx])
      check(a.idx, b.idx, t);
  }
};
extern "C" int contacts(int n, int nf, int nt, const Face *tri, const Vec *bind,
                        const Vec *anim, const int *mask, double *result,
                        int cap) {
  Tree tree;
  tree.tri = tri;
  tree.pos = bind;
  tree.mask = mask;
  tree.out = result;
  tree.cap = cap;
  tree.order.resize(nf);
  std::iota(tree.order.begin(), tree.order.end(), 0);
  tree.build(0, nf);
  for (int t = 0; t < nt; t++) {
    tree.pos = anim + t * n;
    tree.refit();
    for (int i = 0; i < int(tree.nodes.size()); i++)
      if (tree.nodes[i].idx >= 0 && mask[tree.nodes[i].idx])
        tree.visit(i, 0, t);
  }
  return tree.hits;
}
