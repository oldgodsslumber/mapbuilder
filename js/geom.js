// Geometry helpers. Points are [x, y] arrays in meters; polylines are arrays of points.
(function () {
  const MB = window.MB;
  const G = (MB.geom = {});

  G.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  // Point on a Bezier given all its points (2 = line, 3 = quadratic, 4 = cubic).
  G.bez = function (P, t) {
    const n = P.length;
    const u = 1 - t;
    if (n === 2) return [P[0][0] * u + P[1][0] * t, P[0][1] * u + P[1][1] * t];
    if (n === 3) {
      const a = u * u, b = 2 * u * t, c = t * t;
      return [P[0][0] * a + P[1][0] * b + P[2][0] * c, P[0][1] * a + P[1][1] * b + P[2][1] * c];
    }
    const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [
      P[0][0] * a + P[1][0] * b + P[2][0] * c + P[3][0] * d,
      P[0][1] * a + P[1][1] * b + P[2][1] * c + P[3][1] * d,
    ];
  };

  // de Casteljau split: returns [left, right] point lists of the same degree.
  G.splitBez = function (P, t) {
    let pts = P.map((p) => [p[0], p[1]]);
    const L = [pts[0]];
    const R = [pts[pts.length - 1]];
    while (pts.length > 1) {
      const nx = [];
      for (let i = 0; i < pts.length - 1; i++) {
        nx.push([
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t,
        ]);
      }
      L.push(nx[0]);
      R.unshift(nx[nx.length - 1]);
      pts = nx;
    }
    return [L, R];
  };

  // Flatten to a polyline with uniform parameter steps, so curve t = (i + f) / (poly.length - 1).
  G.flatten = function (P, n) {
    if (P.length === 2) return [[P[0][0], P[0][1]], [P[1][0], P[1][1]]];
    const out = [];
    for (let i = 0; i <= n; i++) out.push(G.bez(P, i / n));
    return out;
  };

  G.cum = function (poly) {
    const c = [0];
    for (let i = 1; i < poly.length; i++) {
      c.push(c[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
    }
    return c;
  };

  G.polyLen = function (poly) {
    let l = 0;
    for (let i = 1; i < poly.length; i++) l += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
    return l;
  };

  // Point and unit tangent at distance s along a polyline.
  G.polyAt = function (poly, cum, s) {
    const total = cum[cum.length - 1];
    s = Math.max(0, Math.min(total, s));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const a = poly[i - 1], b = poly[i];
    const seg = cum[i] - cum[i - 1] || 1;
    const f = (s - cum[i - 1]) / seg;
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx: (b[0] - a[0]) / seg, ty: (b[1] - a[1]) / seg, i: i - 1, f };
  };

  // Nearest point on a polyline: distance, point, sub-segment index and fraction.
  G.nearestOnPoly = function (poly, px, py) {
    let best = { d: Infinity, x: 0, y: 0, i: 0, f: 0 };
    for (let i = 0; i < poly.length - 1; i++) {
      const ax = poly[i][0], ay = poly[i][1];
      const dx = poly[i + 1][0] - ax, dy = poly[i + 1][1] - ay;
      const l2 = dx * dx + dy * dy;
      let f = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
      f = Math.max(0, Math.min(1, f));
      const x = ax + dx * f, y = ay + dy * f;
      const d = Math.hypot(px - x, py - y);
      if (d < best.d) best = { d, x, y, i, f };
    }
    return best;
  };

  // Segment/segment intersection: fractions along each, or null.
  G.segInt = function (a, b, c, d) {
    const rx = b[0] - a[0], ry = b[1] - a[1];
    const sx = d[0] - c[0], sy = d[1] - c[1];
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den;
    const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { t, u, x: a[0] + rx * t, y: a[1] + ry * t };
  };

  // Offset a polyline sideways by d meters (positive = left of the direction of travel).
  G.offsetPoly = function (poly, d) {
    const n = poly.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = poly[Math.max(0, i - 1)], b = poly[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      out[i] = [poly[i][0] - (dy / l) * d, poly[i][1] + (dx / l) * d];
    }
    return out;
  };

  // The part of a polyline between distances s0 and s1.
  G.subPoly = function (poly, cum, s0, s1) {
    const total = cum[cum.length - 1];
    s0 = Math.max(0, s0);
    s1 = Math.min(total, s1);
    if (s1 <= s0) return null;
    const a = G.polyAt(poly, cum, s0), b = G.polyAt(poly, cum, s1);
    const out = [[a.x, a.y]];
    for (let i = a.i + 1; i <= b.i; i++) out.push(poly[i]);
    out.push([b.x, b.y]);
    return out;
  };

  G.bbox = function (poly, pad) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of poly) {
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
    }
    pad = pad || 0;
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  };

  // A ring's bbox, worked out once per ring array (edits replace rings, never change them in place);
  // `pad` widens a copy. The cached box is shared: read only.
  const BOXES = new WeakMap();
  G.boxOf = function (ring, pad) {
    let b = BOXES.get(ring);
    if (!b) BOXES.set(ring, (b = G.bbox(ring)));
    return pad ? [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad] : b;
  };
  G.boxOverlap = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

  G.pointInPoly = function (poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
})();
