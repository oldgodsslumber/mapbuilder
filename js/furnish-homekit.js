// Shapes and materials shared by the home furniture (HOME_FURNITURE_LIST.md): F.homeTools(m, hi) is
// F.kitTools with a loft (one skin through a stack of outlines: a basin's outside, over its rim and down
// its inside), cloth (a curtain, a hung towel), faucets, and outlines to loft through. The tastes a home
// rolls (F.TASTES) and wall tile. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, FM = MB.furnishMaterials;
  const { add, sub, scl, cross, unit } = K;

  F.TASTES = ['colonial', 'farmhouse', 'midcentury', 'modern', 'dated'];

  // ---- wall tile: tinted, grout between; w, h in metres, every other course shifted by `bond` ----------
  const tileMat = (id, size, nx, ny, bond, g) => {
    const cell = (x, y, px) => {
      const cw = px / nx, ch = px / ny, j = Math.floor(y / ch), sx = x + (j % 2 ? bond * cw : 0), i = Math.floor(sx / cw) % nx, fx = (sx / cw - Math.floor(sx / cw)) * cw, fy = y - j * ch;
      return { d: Math.min(fx, cw - fx, fy, ch - fy), key: i * 31 + j * 57 };
    };
    const jit = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    FM.lib[id] = { id, tint: true, size, px: 512, group: 'stone',
      paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = cell(x, y, P.px); P.set(x, y, c.d < g ? 0.66 : 0.9 + (jit(c.key) - 0.5) * 0.05); } },
      relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = cell(x, y, P.px); P.set(x, y, 0.25 + 0.5 * Math.max(0, Math.min(1, (c.d - g) / 3))); } },
      finish: { rough: 0.16, metal: 0, env: 0.55, normal: 0.5 } };
  };
  tileMat('walltile.subway', 0.6, 4, 8, 0.5, 1.5); // (150 x 75 mm)
  tileMat('walltile.square', 0.6, 6, 6, 0, 1.8); // (100 mm)
  tileMat('walltile.large', 1.2, 2, 4, 0.5, 1); // (600 x 300 mm)

  F.homeTools = function (m, hi) {
    const T = F.kitTools(m, hi), N = (a, b) => (hi ? a : b), { lathe, rod } = T;

    // ---- outlines, counter-clockwise from above, [x, y] ---------------------------------------------------
    const ellipse = (cx, cy, rx, ry, n = N(36, 8)) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    // a rounded rectangle, its sides cut in sx and sy lengths (the same count of points at any size)
    const rrect = (x0, x1, y0, y1, r, { nc = N(5, 1), sx = N(8, 1), sy = N(4, 1) } = {}) => {
      const p = [];
      r = Math.min(r, (x1 - x0) * 0.499, (y1 - y0) * 0.499);
      [[x1 - r, y1 - r, 0, sx, -1, 0], [x0 + r, y1 - r, 1, sy, 0, -1], [x0 + r, y0 + r, 2, sx, 1, 0], [x1 - r, y0 + r, 3, sy, 0, 1]].forEach(([cx, cy, q, ns, dx, dy]) => {
        for (let i = 0; i <= nc; i++) { const a = ((q + i / nc) * Math.PI) / 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
        const L = (dx ? x1 - x0 : y1 - y0) - 2 * r, e = p[p.length - 1];
        for (let i = 1; i < ns; i++) p.push([e[0] + (dx * L * i) / ns, e[1] + (dy * L * i) / ns]);
      });
      return p;
    };
    // a toilet's outline: round at the front (yF), squarer at the back (yB), hw half its width
    const egg = (yF, yB, hw, n = N(36, 8), sq = 2.7) => {
      const yc = yB - (yB - yF) * 0.42;
      return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = s > 0 ? 2 / sq : 1, sg = (v) => Math.sign(v) * Math.pow(Math.abs(v), e); return [hw * (Math.abs(c) < 1e-9 ? 0 : sg(c)), yc + (s > 0 ? (yB - yc) * sg(s) : (yc - yF) * s)]; });
    };
    // an outline seen from (cx, cy) at the angles `at` takes them (a counter's edge matched to its bowl's)
    const rayRect = (cx, cy, x0, x1, y0, y1, angles) => angles.map((a) => {
      const c = Math.cos(a), s = Math.sin(a), tx = c > 1e-9 ? (x1 - cx) / c : c < -1e-9 ? (x0 - cx) / c : Infinity, ty = s > 1e-9 ? (y1 - cy) / s : s < -1e-9 ? (y0 - cy) / s : Infinity, t = Math.min(tx, ty);
      return [cx + c * t, cy + s * t];
    });

    // ---- the loft: a skin through rings [[x, y, z], ...], all of one count, from the first (capped) to the
    // last (capped); up the outside, over and down the inside makes a bowl. Smooth, but for the rings
    // listed in o.crease. o.loop: the last ring joins the first (a seat, a counter with a hole). k: a color
    // or k(j) for the band from ring j
    // (a flat convex outline into triangles, the worst-shaped as good as can be: no slivers)
    const capTris = (R) => {
      const n = R.length, V = Array.from({ length: n }, () => new Float64Array(n).fill(9)), C = Array.from({ length: n }, () => new Int16Array(n)), out = [];
      const q = (a, b, c) => { const A = (R[b][0] - R[a][0]) * (R[c][1] - R[a][1]) - (R[b][1] - R[a][1]) * (R[c][0] - R[a][0]), l = Math.max(Math.hypot(R[b][0] - R[a][0], R[b][1] - R[a][1]), Math.hypot(R[c][0] - R[b][0], R[c][1] - R[b][1]), Math.hypot(R[a][0] - R[c][0], R[a][1] - R[c][1])); return A / (l * l); };
      for (let g = 2; g < n; g++) for (let i = 0; i + g < n; i++) { let bv = -Infinity, bk = i + 1; for (let k = i + 1; k < i + g; k++) { const v = Math.min(V[i][k], V[k][i + g], q(i, k, i + g)); if (v > bv + 1e-12) { bv = v; bk = k; } } V[i][i + g] = bv; C[i][i + g] = bk; }
      const go = (i, j) => { if (j - i < 2) return; const k = C[i][j]; out.push([i, k, j]); go(i, k); go(k, j); };
      go(0, n - 1);
      return out;
    };
    const facing = (n, f) => (n[0] * f[0] + n[1] * f[1] + n[2] * f[2] > 0.02 ? n : f);
    const loft = (name, mat, rings0, k, o = {}) => m.as(name, mat, () => {
      const rings = !hi && o.lo ? o.lo.map((i) => rings0.at(i)) : rings0;
      const J = rings.length, L = rings[0].length, loop = !!o.loop, cr = new Set((!hi && o.lo) ? [] : o.crease || []), col = typeof k === 'function' ? k : () => k;
      const at = (j) => rings[((j % J) + J) % J], dir = (j, i) => unit(sub(at(j + 1)[i], at(j)[i])), ringT = (j, i) => unit(sub(at(j)[(i + 1) % L], at(j)[(i - 1 + L) % L]));
      const nrm = (j, i, seg) => {
        const has = (q) => loop || (q >= 0 && q < J - 1), other = seg === j ? j - 1 : j;
        let tp = dir(seg, i);
        if (!cr.has(((j % J) + J) % J) && has(other)) { const t2 = unit(add(tp, dir(other, i))); if (Math.hypot(...t2) > 0.5) tp = t2; }
        return unit(cross(ringT(j, i), tp));
      };
      for (let j = 0; j < (loop ? J : J - 1); j++) for (let i = 0; i < L; i++) {
        const i1 = (i + 1) % L, A = at(j)[i], B = at(j)[i1], C = at(j + 1)[i1], D = at(j + 1)[i], kj = col(j);
        const na = nrm(j, i, j), nb = nrm(j, i1, j), nc = nrm(j + 1, i1, j), nd = nrm(j + 1, i, j);
        const f1 = cross(sub(B, A), sub(C, A)), f2 = cross(sub(C, A), sub(D, A));
        if (Math.hypot(...f1) > 2e-8) { const f = unit(f1); m.tri(A, B, C, f, kj, facing(na, f), facing(nb, f), facing(nc, f)); }
        if (Math.hypot(...f2) > 2e-8) { const f = unit(f2); m.tri(A, C, D, f, kj, facing(na, f), facing(nc, f), facing(nd, f)); }
      }
      if (!loop) for (const [R, s, j] of [[rings[0], -1, 0], [rings[J - 1], 1, J - 2]]) {
        for (const [a, b, c] of capTris(R)) m.tri(R[a], R[b], R[c], [0, 0, s], col(j));
      }
    }, Object.assign({ joint: true }, o.as || {}));
    const lift = (pts, z) => pts.map((p) => [p[0], p[1], z]);

    // ---- cloth: a sheet t thick, its cross-section along pts [[a, b], ...] (or pts(v), v 0..1 along its
    // length), run out from c0 to c1 in nc rows. axis 'z': a and b are x, y and it hangs; 'x': a and b are
    // y, z (a towel over its bar). color(i, j): each cell's own
    const sheet = (name, mat, axis, pts, c0, c1, nc, t, color, as) => m.as(name, mat, () => {
      const put = axis === 'z' ? (a, b, c) => [a, b, c] : (a, b, c) => [c, a, b], pf = typeof pts === 'function' ? pts : () => pts, A = [], B = [], Nn = [];
      for (let j = 0; j <= nc; j++) {
        const p = pf(j / nc), n = p.length, c = c0 + ((c1 - c0) * j) / nc, ra = [], rb = [], rn = [];
        for (let i = 0; i < n; i++) {
          const q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(n - 1, i + 1)], l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, nx = -(q1[1] - q0[1]) / l, ny = (q1[0] - q0[0]) / l;
          ra.push(put(p[i][0] + (nx * t) / 2, p[i][1] + (ny * t) / 2, c)); rb.push(put(p[i][0] - (nx * t) / 2, p[i][1] - (ny * t) / 2, c)); rn.push(put(nx, ny, 0));
        }
        A.push(ra); B.push(rb); Nn.push(rn);
      }
      const n = A[0].length, col = typeof color === 'function' ? color : () => color, one = (a, b, c, na, nb, nc2, k) => { let f = unit(cross(sub(b, a), sub(c, a))); if (f[0] * na[0] + f[1] * na[1] + f[2] * na[2] + f[0] * nb[0] + f[1] * nb[1] + f[2] * nb[2] + f[0] * nc2[0] + f[1] * nc2[1] + f[2] * nc2[2] < 0) f = scl(f, -1); m.tri(a, b, c, f, k, facing(na, f), facing(nb, f), facing(nc2, f)); }, four = (a, b, c, d, na, nb, nc2, nd, k) => { one(a, b, c, na, nb, nc2, k); one(a, c, d, na, nc2, nd, k); };
      const flat = (a, b, c, d, nn, k) => { m.tri(a, b, c, nn, k); m.tri(a, c, d, nn, k); }, neg = (v) => scl(v, -1);
      for (let j = 0; j < nc; j++) for (let i = 0; i + 1 < n; i++) {
        const k = col(i, j), q = Nn[j];
        four(A[j][i], A[j][i + 1], A[j + 1][i + 1], A[j + 1][i], q[i], q[i + 1], Nn[j + 1][i + 1], Nn[j + 1][i], k);
        four(B[j][i], B[j][i + 1], B[j + 1][i + 1], B[j + 1][i], neg(q[i]), neg(q[i + 1]), neg(Nn[j + 1][i + 1]), neg(Nn[j + 1][i]), k);
      }
      const e = put(0, 0, 1);
      for (let i = 0; i + 1 < n; i++) { flat(A[0][i], A[0][i + 1], B[0][i + 1], B[0][i], neg(e), col(i, 0)); flat(A[nc][i], A[nc][i + 1], B[nc][i + 1], B[nc][i], e, col(i, nc - 1)); }
      for (let j = 0; j < nc; j++) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const o = i ? n - 2 : 1, d = unit(sub(A[j][i], A[j][o])); flat(A[j][i], A[j + 1][i], B[j + 1][i], B[j][i], d, col(i ? n - 2 : 0, j)); void s; }
    }, Object.assign({ joint: true }, as || {}));
    // a hanging curtain from (xa, y) to (xb, y): folds deep `amp`, one every `fold` m, top z1 to z0. Along an
    // arc or any line: line(u) -> [x, y, nx, ny]
    const curtain = (name, mat, line, len, z0, z1, amp, fold, color, as) => {
      const waves = Math.max(2, Math.round(len / fold));
      if (!hi) { const n = 4, pts = Array.from({ length: n + 1 }, (_, i) => { const q = line(i / n); return [q[0], q[1]]; }); sheet(name, mat, 'z', pts, z0, z1, 1, 2 * amp, typeof color === 'function' ? color(0, 0) : color, as); return; }
      const per = 6, n = waves * per;
      sheet(name, mat, 'z', (v) => Array.from({ length: n + 1 }, (_, i) => { const q = line(i / n), w = Math.sin((i / per) * Math.PI * 2) * amp * (1 - 0.35 * v) + Math.sin(i * 0.9 + v * 2) * amp * 0.12 * (1 - v); return [q[0] + q[2] * w, q[1] + q[3] * w]; }), z0, z1, 6, 0.004, color, as);
    };

    // ---- faucets: at (x, y, z) on a deck, the spout toward -y ------------------------------------------------
    // kind: 'low' (one lever), 'goose' (a tall bend, one lever), 'cross' (a low spout between two handles)
    const faucet = (name, kind, x, y, z, reach, mat, k) => {
      const bend = (h, r, drop) => { const pts = [[x, y, z + 0.004]], R = reach / 2, n = N(8, 3); for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([x, y - R - R * Math.cos(a), z + h + R * Math.sin(a) * 0.9]); } pts.push([x, y - reach, z + h - drop]); m.as(name + '.spout', mat, () => K.sweepPath(m, pts, K.circle(r, N(10, 4)), k, [1, 0, 0]), { joint: true }); };
      const base = (q, bx, r, h) => lathe(q, mat, [bx, y, z], [0, 0, 1], [[0, r * 1.35], [0.008, r * 1.3], [0.014, r], [h, r * 0.85]], N(14, 6), k);
      const lever = (q, a, b, r = 0.005) => rod(q, mat, a, b, r, k, { n: N(8, 4) });
      if (kind === 'goose') { base(name, x, 0.02, 0.05); bend(0.14, 0.011, 0.03); lever(name + '.lever', [x + 0.012, y, z + 0.035], [x + 0.075, y, z + 0.055]); return; }
      if (kind === 'cross') {
        base(name, x, 0.02, 0.05); bend(0.05, 0.012, 0.02);
        for (const s of [-1, 1]) { const q = name + '.handle.' + (s > 0 ? 1 : 0), hx = x + s * 0.1; base(q, hx, 0.017, 0.045); if (hi) { lever(q + '.x', [hx - 0.03, y, z + 0.048], [hx + 0.03, y, z + 0.048], 0.006); lever(q + '.y', [hx, y - 0.03, z + 0.048], [hx, y + 0.03, z + 0.048], 0.006); } }
        return;
      }
      base(name, x, 0.024, 0.1);
      rod(name + '.spout', mat, [x, y - 0.013, z + 0.08], [x, y - reach, z + 0.07], 0.012, k, { n: N(10, 4) });
      lathe(name + '.tip', mat, [x, y - reach, z + 0.074], [0, 0, -1], [[0, 0.0135], [0.02, 0.012]], N(10, 4), k);
      lever(name + '.lever', [x, y, z + 0.098], [x, y + 0.045, z + 0.125], 0.006);
    };
    return Object.assign(T, { N, ellipse, rrect, egg, rayRect, loft, lift, sheet, curtain, faucet });
  };
})();
