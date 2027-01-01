// Shapes and materials shared by the home furniture (HOME_FURNITURE_LIST.md): F.homeTools(m, hi) is
// F.kitTools with a loft (one skin through a stack of outlines: a basin's outside, over its rim and down
// its inside), cloth (a curtain, a hung towel), faucets, and outlines to loft through. The tastes a home
// rolls (F.TASTES) and wall tile. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, FM = MB.furnishMaterials;
  const { add, sub, scl, cross, unit, dot } = K;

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
    // a deep case (two sides past 0.25 m, the third past 0.06): six flat faces and beveled edges. (The shared
    // box makes a slab of it, whose sides take the corners' slanted normals and look bowed.)
    const plainBox = T.box;
    T.box = (name, mat, x0, x1, y0, y1, z0, z1, r, k, opts = {}) => {
      const lo = [x0, y0, z0], up = [x1, y1, z1], S = [0, 1, 2].map((i) => up[i] - lo[i]);
      if (S.filter((v) => v > 0.25).length < 2 || Math.min(...S) <= 0.06 || r > 0.0125) return plainBox(name, mat, x0, x1, y0, y1, z0, z1, r, k, opts);
      const q = hi ? r : 0, cuts = S.map((v) => (hi ? Math.ceil((v - 2 * q) / 0.3) : 1)), E = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0)));
      const run = () => {
        // a point on the face of axis a at end s: b and c its places along the other two, inside the bevel
        const at = (a, s, b, i, c, j) => { const p = [0, 0, 0]; p[a] = s > 0 ? up[a] : lo[a]; p[b] = lo[b] + q + ((S[b] - 2 * q) * i) / cuts[b]; p[c] = lo[c] + q + ((S[c] - 2 * q) * j) / cuts[c]; return p; };
        const tri = (P, n, ns) => { const w = K.dot(K.cross(K.sub(P[1], P[0]), K.sub(P[2], P[0])), n) > 0, [i, j, l] = w ? [0, 1, 2] : [0, 2, 1]; m.tri(P[i], P[j], P[l], n, k, ns ? ns[i] : n, ns ? ns[j] : n, ns ? ns[l] : n); };
        for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
          const b = (a + 1) % 3, c = (a + 2) % 3, n = E[a].map((v) => v * s), rim = [];
          for (let i = 0; i < cuts[b]; i++) rim.push(at(a, s, b, i, c, 0)); for (let j = 0; j < cuts[c]; j++) rim.push(at(a, s, b, cuts[b], c, j));
          for (let i = cuts[b]; i > 0; i--) rim.push(at(a, s, b, i, c, cuts[c])); for (let j = cuts[c]; j > 0; j--) rim.push(at(a, s, b, 0, c, j));
          if (rim.length === 4) { tri([rim[0], rim[1], rim[2]], n); tri([rim[0], rim[2], rim[3]], n); } else { const mid = [0, 0, 0]; mid[a] = rim[0][a]; mid[b] = (lo[b] + up[b]) / 2; mid[c] = (lo[c] + up[c]) / 2; rim.forEach((p, i) => tri([p, rim[(i + 1) % rim.length], mid], n)); }
          // the bevels between this face and the next axis's two
          if (q) for (const t of [-1, 1]) for (let j = 0; j < cuts[c]; j++) {
            const n2 = E[b].map((v) => v * t), i = t > 0 ? cuts[b] : 0, e = s > 0 ? cuts[a] : 0, A = at(a, s, b, i, c, j), A1 = at(a, s, b, i, c, j + 1), B = at(b, t, c, j, a, e), B1 = at(b, t, c, j + 1, a, e), f = K.unit(K.add(n, n2));
            tri([A, A1, B1], f, [n, n, n2]); tri([A, B1, B], f, [n, n2, n2]);
          }
        }
        if (q) for (const s of [-1, 1]) for (const t of [-1, 1]) for (const v of [-1, 1]) { const e = [s, t, v], i = e.map((g, a) => (g > 0 ? cuts[a] : 0)), n = e.map((g, a) => E[a].map((x) => x * g)); tri([0, 1, 2].map((a) => at(a, e[a], (a + 1) % 3, i[(a + 1) % 3], (a + 2) % 3, i[(a + 2) % 3])), K.unit(e), n); }
      };
      m.as(name, mat, () => (opts.grain ? K.wood(m, opts.grain, run) : run()), Object.assign({ joint: true }, opts.as || {}));
    };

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
        // (a leaning ring's cap faces the way it leans, away from the next ring)
        let w = [0, 0, 0], g = [0, 0, 0]; const Q = rings[j === 0 && s < 0 ? 1 : J - 2]; R.forEach((p, i) => { const q = R[(i + 1) % L]; w = add(w, cross(p, q)); g = add(g, sub(p, Q[i])); }); w = unit(w); if (o.wound) w = scl(w, s); /* (a bowl: its middle lies lower than the ring round it, so it goes by the way the rings run) */ else if (Math.abs(w[2]) > 0.999 || !(Math.hypot(...w) > 0.5)) w = [0, 0, s]; else { const d = w[0] * g[0] + w[1] * g[1] + w[2] * g[2]; if (d < 0) w = scl(w, -1); }
        for (const [a, b, c] of capTris(R)) m.tri(R[a], R[b], R[c], w, col(j));
      }
    }, Object.assign({ joint: true }, o.as || {}));
    const lift = (pts, z) => pts.map((p) => [p[0], p[1], z]);

    // ---- cloth: a sheet t thick, its cross-section along pts [[a, b], ...] (or pts(v), v 0..1 along its
    // length), run out from c0 to c1 in nc rows. axis 'z': a and b are x, y and it hangs; 'x': a and b are
    // y, z (a towel over its bar); 'y': a and b are z, x (a throw over a sofa's arm). color(i, j): each cell's own
    const sheet = (name, mat, axis, pts, c0, c1, nc, t, color, as) => m.as(name, mat, () => {
      const put = axis === 'z' ? (a, b, c) => [a, b, c] : axis === 'y' ? (a, b, c) => [b, c, a] : (a, b, c) => [c, a, b], pf = typeof pts === 'function' ? pts : () => pts, A = [], B = [], Nn = [];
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
      const e = put(0, 0, c1 < c0 ? -1 : 1); // (either way up)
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
    // ---- bedding: a cloth t thick laid on a flat top and hanging over its sides and foot. It lies on z,
    // hangs just outside half-width hw and foot y1 (its head edge at y0, the foot the smaller y), falls
    // ds at the sides and df at the foot (0: it ends there; or both the same). o: R the bend's radius,
    // wave the folds' depth in what hangs, puff(x, y) added to the top's height, nx and ny its cells,
    // color(i, j, x, v): x across, v from the head edge (past the bed's edge both go on down the fall)
    const drape = (name, mat, o) => {
      const { hw, y0, y1, z, t = 0.012, ds = 0, df = 0, R = 0.03, wave = 0, puff, color, xc = 0 } = o;
      const Rm = R + t / 2, arc = (Rm * Math.PI) / 2, nA = N(3, 1), fall = (d) => { if (d <= 0) return []; const u = []; for (let i = 1; i <= nA; i++) u.push((arc * i) / nA); const nd = N(o.nd || 3, 1), rest = Math.max(0.004, d - Rm); for (let i = 1; i <= nd; i++) u.push(arc + (rest * i) / nd); return u; };
      const US = fall(ds), UF = fall(df), flat = hw - (ds > 0 ? R : 0), L = y0 - y1 - (df > 0 ? R : 0), nx = N(o.nx || 12, 3), ny = N(o.ny || 14, 3);
      const S = [...US.map((u) => -flat - u).reverse(), ...Array.from({ length: nx + 1 }, (_, i) => -flat + (2 * flat * i) / nx), ...US.map((u) => flat + u)], V = [...Array.from({ length: ny + 1 }, (_, j) => (L * j) / ny), ...UF.map((u) => L + u)];
      const at = (s, v, off) => {
        const a = Math.max(0, Math.abs(s) - flat), b = Math.max(0, v - L), sg = Math.sign(s), u = Math.max(a, b), bx = Math.max(-flat, Math.min(flat, s)), by = y0 - Math.min(v, L);
        if (u < 1e-9) return [xc + bx, by, z + off + (hi && off && puff ? puff(bx, by) : 0)];
        // (round a corner the cloth fans out evenly, by its cells, not by its lengths: no slivers at the hem)
        const step = (q, d) => (q <= arc ? (q / arc) * nA : nA + ((q - arc) / Math.max(0.004, d - Rm)) * N(o.nd || 3, 1)), an = a > 0 ? step(a, ds) : 0, bn = b > 0 ? step(b, df) : 0, h = Math.hypot(an, bn), dx = (sg * an) / h, dy = -bn / h, r = R + off, q = Math.min(u, arc) / Rm, ex = Math.max(0, u - arc);
        const along = a > 0 && b > 0 ? L + (Math.atan2(bn, an) / (Math.PI / 2)) * 0.2 : a > 0 ? v : L + 0.2 + (flat - Math.abs(s));
        const w = !hi ? wave * Math.min(1, ex / 0.12) : wave ? wave * Math.min(1, ex / 0.12) * (1 + Math.sin(along * 21 + sg) * 0.7 + Math.sin(along * 47) * 0.3) : 0;
        return [xc + bx + dx * (r * Math.sin(q) + w), by + dy * (r * Math.sin(q) + w), z - R + r * Math.cos(q) - ex];
      };
      m.as(name, mat, () => {
        const I = S.length, J = V.length, A = S.map((s) => V.map((v) => at(s, v, t))), B = S.map((s) => V.map((v) => at(s, v, 0)));
        const col = typeof color === 'function' ? color : () => color, nrm = (P, i, j, sg) => { const n = cross(sub(P[i][Math.min(J - 1, j + 1)], P[i][Math.max(0, j - 1)]), sub(P[Math.min(I - 1, i + 1)][j], P[Math.max(0, i - 1)][j])); const l = Math.hypot(...n) || 1; return scl(n, sg / l); };
        const NA = A.map((r, i) => r.map((_, j) => nrm(A, i, j, 1))), NB = B.map((r, i) => r.map((_, j) => nrm(B, i, j, -1)));
        const tri = (a, b, c, na, nb, nc, k) => { const f = cross(sub(b, a), sub(c, a)); if (Math.hypot(...f) < 2.2e-8) return; const g = unit(f); m.tri(a, b, c, g, k, na ? facing(na, g) : g, nb ? facing(nb, g) : g, nc ? facing(nc, g) : g); };
        const quad = (a, b, c, d, k, n = []) => { tri(a, b, c, n[0], n[1], n[2], k); tri(a, c, d, n[0], n[2], n[3], k); };
        for (let i = 0; i + 1 < I; i++) for (let j = 0; j + 1 < J; j++) {
          const k = col(i, j, (S[i] + S[i + 1]) / 2, (V[j] + V[j + 1]) / 2), i1 = i + 1, j1 = j + 1;
          if (i < US.length && j >= ny) { // (the left corner: cut from its middle outward, as the right one is)
            quad(A[i][j1], A[i1][j1], A[i1][j], A[i][j], k, [NA[i][j1], NA[i1][j1], NA[i1][j], NA[i][j]]);
            quad(B[i1][j], B[i1][j1], B[i][j1], B[i][j], k, [NB[i1][j], NB[i1][j1], NB[i][j1], NB[i][j]]);
            continue;
          }
          quad(A[i][j], A[i][j1], A[i1][j1], A[i1][j], k, [NA[i][j], NA[i][j1], NA[i1][j1], NA[i1][j]]);
          quad(B[i][j], B[i1][j], B[i1][j1], B[i][j1], k, [NB[i][j], NB[i1][j], NB[i1][j1], NB[i][j1]]);
        }
        for (let j = 0; j + 1 < J; j++) { quad(A[0][j + 1], A[0][j], B[0][j], B[0][j + 1], col(0, j, S[0], V[j])); quad(A[I - 1][j], A[I - 1][j + 1], B[I - 1][j + 1], B[I - 1][j], col(I - 2, j, S[I - 1], V[j])); }
        for (let i = 0; i + 1 < I; i++) { quad(A[i + 1][J - 1], A[i][J - 1], B[i][J - 1], B[i + 1][J - 1], col(i, J - 2, S[i], V[J - 1])); quad(A[i][0], A[i + 1][0], B[i + 1][0], B[i][0], col(i, 0, S[i], 0)); }
      }, Object.assign({ joint: true }, o.as || {}));
    };
    // a pillow: middle c, its axes u (across, half a) and v (half b), T half its thickness; plump, the
    // corners drawn out a little. k: a color or k(i, j) over n x n cells
    const pillow = (name, mat, c, u, v, a, b, T, k, o = {}) => m.as(name, mat, () => {
      const n = hi ? o.n || 8 : 2, w = cross(u, v), col = typeof k === 'function' ? k : () => k, g = Array.from({ length: n + 1 }, (_, i) => Math.sin(((i / n) * 2 - 1) * Math.PI / 2 * 0.94) / Math.sin(Math.PI / 2 * 0.94));
      const P = (i, j, s) => { const p = g[i], q = g[j], x = a * p * (1 - 0.07 * (1 - q * q)), y = b * q * (1 - 0.07 * (1 - p * p)), h = s * T * Math.pow(Math.max(0, (1 - p * p) * (1 - q * q)), 0.42); return [0, 1, 2].map((d) => c[d] + u[d] * x + v[d] * y + w[d] * h); };
      for (const s of [1, -1]) {
        const G = g.map((_, i) => g.map((_2, j) => P(i, j, s))), Nn = G.map((r, i) => r.map((_, j) => { const f = cross(sub(G[Math.min(n, i + 1)][j], G[Math.max(0, i - 1)][j]), sub(G[i][Math.min(n, j + 1)], G[i][Math.max(0, j - 1)])); return scl(unit(f), s); }));
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const q = s > 0 ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] : [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
          // (each corner cell cut from its corner inward: the two skins never share an edge but the rim)
          const Q = q, kk = col(i, j);
          for (const t of (i < n / 2) === (j < n / 2) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const p = t.map((e) => G[Q[e][0]][Q[e][1]]), f = cross(sub(p[1], p[0]), sub(p[2], p[0])); if (Math.hypot(...f) < 2.2e-8) continue; const fn = unit(f); m.tri(p[0], p[1], p[2], fn, kk, ...t.map((e) => facing(Nn[Q[e][0]][Q[e][1]], fn))); }
        }
      }
    }, Object.assign({ joint: true }, o.as || {}));

    // ---- case furniture: fronts, their pulls, legs, a row of books ---------------------------------------------
    // front(name, a, b, c, d, y, { drawer, hx, hz }): a drawer or a door over x a..b, z c..d, its back at y; face:
    // flat, shaker (a frame proud of it), lip (a thin raised panel), plank (boards). pull: knob, bar, bail
    // (a hung brass handle), cup, wood, mixed (every knob its own), none
    const caseTools = ({ mat, k, face, pull, kP, turn }) => {
      // (turn: the fronts look toward -x instead: (x, y) here is (y, -x) in the room)
      const P3 = ([x, y, z]) => (turn ? [y, -x, z] : [x, y, z]), box = !turn ? T.box : (nm, mt, a, b, c, d, e, f, r, kk, o = {}) => T.box(nm, mt, c, d, -b, -a, e, f, r, kk, o.grain && o.grain[0] ? { ...o, grain: [0, 1, 0] } : o), barPull = !turn ? T.barPull : (nm, a, b, s, ...o) => T.barPull(nm, P3(a), P3(b), P3(s), ...o);
      const UP = { grain: [0, 0, 1] }, AL = { grain: [1, 0, 0] }, MIX = [0x2a6a8a, 0xc84a3a, 0xe8c050, 0xf0ece4, 0x4a7a5a, 0xc9a14a];
      let nth = 0;
      const pullAt = (name, x, y, z, drawer, w) => {
        nth++;
        if (pull === 'none' || !hi) return;
        if (pull === 'bar') { const L = Math.min(0.08, w * 0.25); if (drawer) barPull('pull.' + name, [x - L, y - 0.019, z], [x + L, y - 0.019, z], [0, 0.02, 0], 0.005, 0.004, kP); else barPull('pull.' + name, [x, y - 0.019, z - 0.07], [x, y - 0.019, z + 0.07], [0, 0.02, 0], 0.005, 0.004, kP); return; }
        if (pull === 'bail' && drawer) {
          for (const e of [-1, 1]) lathe(`pull.${name}.${e > 0 ? 1 : 0}`, 'brass', [x + e * 0.038, y + 0.001, z], [0, -1, 0], [[0, 0.013], [0.004, 0.012], [0.014, 0.006], [0.018, 0.006]], N(12, 4), kP);
          if (hi) m.as(`pull.${name}.bail`, 'brass', () => K.sweepPath(m, [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((e) => [x + e * 0.038, y - 0.015 - (1 - e * e) * 0.004, z - (1 - e * e * e * e) * 0.026]), K.circle(0.0032, 6), kP, [0, 1, 0]), { joint: true });
          return;
        }
        if (pull === 'cup' && drawer) { if (hi) loft('pull.' + name, 'brass', [0, 0.35, 0.7, 1].map((f) => { const r = 0.036 * Math.sqrt(1 - f * f * 0.98); return Array.from({ length: 14 }, (_, i) => { const a = Math.PI + (i / 13) * Math.PI; return [x + Math.cos(a) * r, y + 0.001 + Math.sin(a) * r * 0.62, z - 0.012 + f * 0.028]; }); }), kP); else box('pull.' + name, 'brass', x - 0.036, x + 0.036, y - 0.022, y + 0.001, z - 0.012, z + 0.016, 0, kP); return; }
        const wood = pull === 'wood', c = pull === 'mixed' ? K.lin(MIX[(nth * 5 + (nth >> 1)) % MIX.length]) : kP;
        lathe('pull.' + name, wood ? mat : pull === 'mixed' ? 'china' : 'brass', P3([x, y + 0.001, z]), P3([0, -1, 0]), !hi ? [[0, 0.007], [0.015, 0.014], [0.022, 0.011]] : wood ? [[0, 0.0085], [0.006, 0.0068], [0.0105, 0.0095], [0.0135, 0.0158], [0.0165, 0.0172], [0.0195, 0.0158], [0.022, 0.0095]] : [[0, 0.0125], [0.0018, 0.0122], [0.003, 0.0076], [0.0085, 0.0056], [0.0115, 0.0085], [0.0145, 0.0135], [0.0178, 0.0138], [0.0205, 0.0112], [0.022, 0.006]], N(20, 4), c);
      };
      const front = (name, a, b, c, d, y, o = {}) => {
        const t = 0.019, dr = !!o.drawer, w = b - a, h = d - c, f = Math.min(0.055, w * 0.22, h * 0.28), framed = hi && ((face === 'shaker' && w > 0.16 && h > 0.12) || (face === 'lip' && w > 0.1 && h > 0.08));
        if (face === 'plank' && !dr && hi) { const n = Math.max(2, Math.round(w / 0.11)), pw = w / n; for (let i = 0; i < n; i++) box(`${name}.${i}`, mat, a + i * pw + (i ? 0.001 : 0), a + (i + 1) * pw - (i < n - 1 ? 0.001 : 0), y - t, y, c, d, 0.0025, k, UP); for (const z of [c + h * 0.12, d - h * 0.12]) box(`${name}.batten.${z > (c + d) / 2 ? 1 : 0}`, mat, a + 0.012, b - 0.012, y - t - 0.012, y - t, z - 0.04, z + 0.04, 0.003, k, AL); }
        else if (o.glass) { // a frame round a pane, a bar across
          const q = Math.min(0.05, w * 0.2); for (const [n, a2, b2, c2, d2] of [['t', a, b, d - q, d], ['b', a, b, c, c + q], ['l', a, a + q, c + q, d - q], ['r', b - q, b, c + q, d - q]]) box(`${name}.${n}`, mat, a2, b2, y - t, y - 0.0005, c2, d2, N(0.002, 0), k, n === 't' || n === 'b' ? AL : UP);
          box(name + '.pane', 'glass', a + q - 0.004, b - q + 0.004, y - 0.011, y - 0.007, c + q - 0.004, d - q + 0.004, 0, K.lin(0xdce8e8), { as: { sharp: true, solid: false } }); if (hi) for (const f2 of [1, 2]) { const z = c + (h * f2) / 3; box(`${name}.bar.${f2}`, mat, a + q - 0.002, b - q + 0.002, y - t + 0.002, y - 0.004, z - 0.008, z + 0.008, 0.002, k, AL); }
        } else if (o.mirror && hi) { box(name, mat, a, b, y - t + 0.006, y, c, d, 0.002, k, UP); box(name + '.glass', 'mirror', a + 0.03, b - 0.03, y - t + 0.002, y - t + 0.0062, c + 0.03, d - 0.03, 0, K.lin(0xe8ecee), F.SHARP); }
        else box(name, o.mirror ? 'mirror' : mat, a, b, y - t, y, c, d, N(0.003, 0), o.mirror ? K.lin(0xe8ecee) : k, dr ? AL : UP);
        let yy = y - t - (face === 'plank' && !dr && hi && Math.abs((o.hz == null ? (c + d) / 2 : o.hz) - (c + h * 0.12)) < 0.04 ? 0.012 : 0);
        if (framed && !o.mirror) {
          if (face === 'lip') { box(name + '.panel', mat, a + f * 0.5, b - f * 0.5, y - t - 0.007, y - t, c + f * 0.5, d - f * 0.5, 0.0022, k, dr ? AL : UP); yy -= 0.007; } else {
            for (const [q, a2, b2, c2, d2] of [['t', a + 0.003, b - 0.003, d - f, d - 0.003], ['b', a + 0.003, b - 0.003, c + 0.003, c + f], ['l', a + 0.003, a + f, c + f, d - f], ['r', b - f, b - 0.003, c + f, d - f]]) box(name + '.frame.' + q, mat, a2, b2, y - t - 0.006, y - t, c2, d2, 0.002, k, q === 't' || q === 'b' ? AL : UP);
            if (!dr) yy -= 0.006;
          }
        }
        if (hi && !o.glass && !o.mirror && w > 0.16 && h > 0.12 && (face === 'bead' || face === 'arch')) {
          const q = Math.min(0.055, w * 0.2, h * 0.28); if (face === 'bead') {
            for (const [n, a2, b2, c2, d2] of [['t', a + 0.003, b - 0.003, d - q, d - 0.003], ['b', a + 0.003, b - 0.003, c + 0.003, c + q], ['l', a + 0.003, a + q, c + q, d - q], ['r', b - q, b - 0.003, c + q, d - q]]) box(name + '.frame.' + n, mat, a2, b2, y - t - 0.006, y - t, c2, d2, 0.002, k, n === 't' || n === 'b' ? AL : UP);
            const n = Math.max(2, Math.round((w - 2 * q) / 0.042)), pw = (w - 2 * q) / n; for (let i = 0; i < n; i++) box(name + '.bead', mat, a + q + i * pw + 0.0012, a + q + (i + 1) * pw - 0.0012, y - t - 0.0032, y - t + 0.004, c + q - 0.002, d - q + 0.002, 0.0018, k, UP); if (!dr) yy -= 0.006;
          } else { // a raised panel, its top a cathedral arch
            const a2 = a + q, b2 = b - q, c2 = c + q, d2 = d - q, rise = dr ? 0 : Math.min(0.055, h * 0.12), p = [[a2, c2], [b2, c2], [b2, d2 - rise]]; if (rise) for (let i = 1; i < 10; i++) { const u = 1 - i / 5; p.push([(a2 + b2) / 2 + ((b2 - a2) / 2) * u, d2 - rise + rise * Math.pow(Math.max(0, Math.cos((u * Math.PI) / 2)), 0.8)]); } p.push([a2, d2 - rise]);
            m.as(name + '.panel', mat, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: P3([0, y - t + 0.002, 0]), u: P3([1, 0, 0]), v: [0, 0, 1], w: P3([0, -1, 0]) }, F.densify(p, 0.2), 0, 0.009, 0.0035, k, { nE: 1, nT: 1 })), { joint: true });
          }
        }
        const z = o.hz == null ? (c + d) / 2 : o.hz;
        if (o.nopull) return;
        if (dr && w > 0.62) { pullAt(name + '.a', a + w * 0.24, yy, z, true, w * 0.5); pullAt(name + '.b', b - w * 0.24, yy, z, true, w * 0.5); } else if (dr) pullAt(name, (a + b) / 2, yy, z, true, w);
        else pullAt(name, o.hx > (a + b) / 2 ? b - Math.min(0.026, w * 0.2) : a + Math.min(0.026, w * 0.2), yy, z, false, w);
      };
      // rows of drawers: rows from the top [[how many across, height share], ...] over x a..b, z c..d
      const drawers = (name, a, b, c, d, y, rows, g = 0.004) => {
        if (!hi) { box(name, mat, a, b, y - 0.019, y, c, d, 0, k, AL); return; } // (far off, one front)
        const tot = rows.reduce((q, r) => q + r[1], 0), H = d - c - g * (rows.length - 1); let z = d;
        rows.forEach(([n, share], j) => { const h = (H * share) / tot, w = (b - a - g * (n - 1)) / n; for (let i = 0; i < n; i++) front(`${name}.${j}.${i}`, a + i * (w + g), a + i * (w + g) + w, z - h, z, y, { drawer: true }); z -= h + g; });
      };
      return { front, drawers, pullAt };
    };
    // legs at the corners of x a..b, y c..d up to z: taper (splayed, thin at the foot), turned, block, bun
    const legs = (name, mat, kind, a, b, c, d, z, k) => T.corners(a, b, c, d).forEach(([x, y, i]) => {
      const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1, nm = name + '.' + i;
      if (kind === 'taper') { const s = Math.min(0.03, z * 0.18); m.as(nm, mat, () => K.wood(m, [0, 0, 1], () => { const rg = (hi ? [[0, 0.011], [z * 0.5, 0.0155], [z, 0.02]] : [[0, 0.011], [z, 0.02]]).map(([q, r]) => Array.from({ length: N(10, 4) }, (_, e) => { const t = (e / N(10, 4)) * Math.PI * 2 + 0.3, f = q / z; return [x + sx * (0.03 + s * f - s) + Math.cos(t) * r, y + sy * (0.03 + s * f - s) + Math.sin(t) * r, q]; })); for (let j = 0; j + 1 < rg.length; j++) for (let e = 0, n = rg[0].length; e < n; e++) { const p = [rg[j][e], rg[j][(e + 1) % n], rg[j + 1][(e + 1) % n], rg[j + 1][e]], f = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), nn = (v, J) => { const cx = rg[J].reduce((q, w) => q + w[0], 0) / n, cy = rg[J].reduce((q, w) => q + w[1], 0) / n; return facing(unit([v[0] - cx, v[1] - cy, 0]), f); }; m.tri(p[0], p[1], p[2], f, k, nn(p[0], j), nn(p[1], j), nn(p[2], j + 1)); m.tri(p[0], p[2], p[3], unit(cross(sub(p[2], p[0]), sub(p[3], p[0]))), k, nn(p[0], j), nn(p[2], j + 1), nn(p[3], j + 1)); } for (const [r, s2] of [[rg[0], -1], [rg[rg.length - 1], 1]]) for (let e = 1; e + 1 < r.length; e++) m.tri(r[0], s2 > 0 ? r[e] : r[e + 1], s2 > 0 ? r[e + 1] : r[e], [0, 0, s2], k); }), { joint: true }); }
      else if (kind === 'turned') lathe(nm, mat, [x + sx * 0.026, y + sy * 0.026, 0], [0, 0, 1], [[0, 0.013], [z * 0.08, 0.018], [z * 0.16, 0.013], [z * 0.5, 0.021], [z * 0.7, 0.024], [z * 0.78, 0.016], [z * 0.84, 0.025], [z, 0.025]], N(14, 4), k);
      else if (kind === 'bun') lathe(nm, mat, [x + sx * 0.036, y + sy * 0.036, 0], [0, 0, 1], [[0, 0.02], [z * 0.2, 0.031], [z * 0.55, 0.035], [z * 0.85, 0.026], [z, 0.022]], N(16, 4), k);
      else T.box(nm, mat, x + (sx > 0 ? 0 : -0.045), x + (sx > 0 ? 0.045 : 0), y + (sy > 0 ? 0 : -0.045), y + (sy > 0 ? 0.045 : 0), 0, z, N(0.003, 0), k, { grain: [0, 0, 1] });
    });
    const BOOK = [0x7a2a26, 0x2a4a6a, 0x3a5a3e, 0xc8a050, 0xe4ddcc, 0x4a3a5a, 0x2a2c30, 0xb86a3a, 0x5a7a86, 0x8a8478];
    // books standing on z from x a to b, their backs at y (toward -y the spines); fewer and blockier far off
    const books = (name, a, b, y, z, room, rnd, dep = 0.15) => {
      let x = a, i = 0;
      while (x < b - 0.02 && i < 40) { const w = hi ? 0.02 + rnd() * 0.026 : 0.09, h = Math.min(room, 0.17 + rnd() * 0.09), w1 = Math.min(w, b - x); const yf = y - dep * (0.8 + rnd() * 0.2), r = rnd(), id = r < 0.7 && w1 > 0.012 ? F.prints.pick('all', r / 0.7) : -1; T.box(`${name}.${i}`, 'gloss', x, x + w1 - 0.0008, yf, y, z, z + h, N(0.002, 0), id < 0 ? K.lin(F.pick(BOOK, () => (r * 37) % 1)) : F.prints.color(id)); if (hi && id >= 0) F.prints.spine(m, `${name}.${i}`, id, x + 0.001, x + w1 - 0.0018, z + 0.001, z + h - 0.001, yf); x += w1; i++; }
      return x;
    };
    // a turned outline [[along, radius]...] eased into a curve (off close-ups, left as it is)
    const ease = (p, n = 3) => { if (!hi) return p; const q = (i) => p[Math.max(0, Math.min(p.length - 1, i))], o = []; for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; o.push([b[0] + (c[0] - b[0]) * t, Math.max(0.001, Math.min(Math.max(b[1], c[1]) * 1.06, b[1] + 0.5 * t * (c[1] - a[1] + t * (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1] + t * (3 * (b[1] - c[1]) + d[1] - a[1])))))]); } o.push(p[p.length - 1]); return o; };
    // a bent sheet t thick: P(u, v) with u, v 0..1
    const skin = (nm, mat, P, nu, nv, t, k, o = {}) => m.as(nm, mat, () => {
      const at = [], nr = [], h = 0.004;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = sub(P(Math.min(1, u + h), v), P(Math.max(0, u - h), v)), b = sub(P(u, Math.min(1, v + h)), P(u, Math.max(0, v - h))), n = unit(cross(a, b)), p = P(u, v); at.push([add(p, scl(n, t / 2)), sub(p, scl(n, t / 2))]); nr.push(n); }
      const I = (i, j) => j * (nu + 1) + i, tri = (a, b, c, n, na, nb, nc) => { let f = unit(cross(sub(b, a), sub(c, a))); const fl = dot(f, n) < 0; if (fl) f = scl(f, -1); const [A, B, C] = [na, nb, nc].map((v) => (v && dot(v, f) > 0.1 ? v : f)); if (fl) m.tri(a, c, b, f, k, A, C, B); else m.tri(a, b, c, f, k, A, B, C); };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)]; for (const L of [0, 1]) { const p = q.map((x) => at[x][L]), n = q.map((x) => scl(nr[x], L ? -1 : 1)); tri(p[0], p[1], p[2], n[0], n[0], n[1], n[2]); tri(p[0], p[2], p[3], n[0], n[0], n[2], n[3]); } }
      const edge = (a, b, c) => { const p = at[a], q = at[b], n = unit(sub(scl(add(p[0], p[1]), 0.5), scl(add(at[c][0], at[c][1]), 0.5))); tri(p[0], p[1], q[1], n); tri(p[0], q[1], q[0], n); };
      for (let i = 0; i < nu; i++) { edge(I(i, 0), I(i + 1, 0), I(i, 1)); edge(I(i, nv), I(i + 1, nv), I(i, nv - 1)); }
      for (let j = 0; j < nv; j++) { edge(I(0, j), I(0, j + 1), I(1, j)); edge(I(nu, j), I(nu, j + 1), I(nu - 1, j)); }
    }, { joint: true, ...o });
    return Object.assign(T, { skin, ease, N, ellipse, rrect, egg, rayRect, loft, lift, sheet, curtain, faucet, drape, pillow, caseTools, legs, books });
  };
})();
