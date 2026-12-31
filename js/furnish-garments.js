// Clothes, shared by every rack, rail, hook and shelf that shows them: F.garments.
// hang(): one garment on its hanger, a soft shell with sloped shoulders, sleeves down its sides, a neck, folds
// that deepen toward the hem, and what its cut has (collar, hood, lapels, buttons, pockets, a print, a number).
// drape(): one hung from a peg or a hook by its neck, gathered at the top. folded(): a pile of folded clothes,
// each with its rolled front edge, the neck showing on the top one. Near shapes only: a rack's far shape is its own.
// Loads after js/furnish.js (needs MB.meshkit), before every fixture file that hangs clothes.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, PI = Math.PI;
  const mul = (k, v) => k.map((q) => Math.min(1, q * v)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => t * t * (3 - 2 * t);

  // ---- what clothes are made of: tinted, so a garment's color shows through ----
  const FM = MB.furnishMaterials, cloth = (id, size, fin, v, relief) => { FM.lib[id] = { id, tint: true, size, px: 256, group: 'fabric',
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, v(x / P.px, y / P.px, P, x, y)); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, relief(x / P.px, y / P.px, P, x, y)); },
    finish: Object.assign({ rough: 0.9, metal: 0, env: 0.12, normal: 0.4 }, fin) }; };
  // (cotton, close and soft, with the odd slub; wool in ribs of stitches; denim's twill; a checked flannel; a nylon shell)
  // (camouflage: four tones of whatever color it is dyed, in blots that run into each other)
  cloth('cloth.camo', 0.5, {}, (u, v, P, x, y) => { const a = P.noise(x, y, 5, 7), b = P.noise(x + 37, y + 91, 7, 5), c = P.noise(x + 11, y + 53, 9, 11); return (a > 0.6 ? 0.42 : b > 0.6 ? 0.62 : c > 0.62 ? 0.3 : 0.95) * (0.96 + 0.08 * P.noise(x, y, 90, 90)); }, (u, v, P, x, y) => 0.5 + (P.noise(x, y, 128, 128) - 0.5) * 0.05);
  cloth('cloth.jersey', 0.12, {}, (u, v, P, x, y) => 0.93 + (P.noise(x, y, 9, 9) - 0.5) * 0.1 + (P.noise(x, y, 40, 90) - 0.5) * 0.08, (u, v, P, x, y) => 0.5 + (P.noise(x, y, 6, 7) - 0.5) * 0.08 + (P.noise(x, y, 60, 90) - 0.5) * 0.12);
  cloth('cloth.knit', 0.1, { normal: 0.9 }, (u, v) => { const c = (u * 12) % 1, s = Math.abs(((v * 16 + Math.abs(c - 0.5) * 1.2) % 1) - 0.5) * 2; return 0.7 + 0.24 * Math.sin(c * PI) * (0.65 + 0.35 * s); }, (u, v) => { const c = (u * 12) % 1, s = Math.abs(((v * 16 + Math.abs(c - 0.5) * 1.2) % 1) - 0.5) * 2; return 0.2 + 0.6 * Math.sin(c * PI) * (0.6 + 0.4 * s); });
  cloth('cloth.denim', 0.1, { normal: 0.35 }, (u, v, P, x, y) => 0.8 + 0.14 * Math.sin((u * 48 + v * 48) * 2 * PI) + (P.noise(x, y, 24, 5) - 0.5) * 0.16, (u, v) => 0.5 + 0.18 * Math.sin((u * 48 + v * 48) * 2 * PI));
  const chk = (q) => { const f = q % 1; return f < 0.34 ? 0.55 : f < 0.4 ? 0.98 : f < 0.46 ? 0.55 : f > 0.7 && f < 0.75 ? 0.66 : 1; };
  cloth('cloth.flannel', 0.11, {}, (u, v, P, x, y) => (0.1 + 0.85 * chk(u) * chk(v)) * (0.94 + 0.1 * P.noise(x, y, 60, 60)), (u, v, P, x, y) => 0.5 + (P.noise(x, y, 6, 7) - 0.5) * 0.08 + (P.noise(x, y, 80, 80) - 0.5) * 0.06);
  cloth('cloth.shell', 0.2, { rough: 0.42, env: 0.4, normal: 0.5 }, (u, v, P, x, y) => 0.92 + (P.noise(x, y, 12, 12) - 0.5) * 0.08, (u, v, P, x, y) => 0.5 + (P.noise(x, y, 7, 13) - 0.5) * 0.09);

  // skin(): a smooth surface from a formula, P(u, v) for u and v from 0 to 1, colored k(u, v) cell by cell; its
  // faces look along dP/du x dP/dv (flip: the other way). A closed one shuts on itself; an open one lies on something.
  F.skin = (m, name, mat, nu, nv, P, k, o = {}) => m.as(name, mat, () => {
    const g = o.flip ? -1 : 1, e = 1e-3, f = typeof k === 'function' ? k : () => k, w = o.uv || 1, cl = (t) => clamp(t, 0, 1), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], un = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l * g, a[1] / l * g, a[2] / l * g]; };
    const cx3 = (d) => d[0] * d[0] + d[1] * d[1] + d[2] * d[2], nr = (u, v) => { for (const s of [0, 0.004, 0.02]) { const a = clamp(u, s, 1 - s), b = clamp(v, s, 1 - s), c = cr(sb(P(cl(a + e), b), P(cl(a - e), b)), sb(P(a, cl(b + e)), P(a, cl(b - e)))); if (Math.hypot(...c) > 1e-13) return un(c); } return [0, 0, 1]; };
    const V = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; V.push([P(u, o.wrap && j === nv ? 0 : v), nr(u, v), [u * w, v * w]]); }
    const T = (a, b, c, q) => { const n = cr(sb(b[0], a[0]), sb(c[0], a[0])); const ar = Math.hypot(...n), q0 = sb(b[0], a[0]), q1 = sb(c[0], b[0]), q2 = sb(a[0], c[0]), e2 = Math.max(cx3(q0), cx3(q1), cx3(q2)); if (ar < 2.4e-8 || e2 / ar > 180) return; const l = Math.hypot(...n), fn = [n[0] / l, n[1] / l, n[2] / l], w = (p) => (p[0] * fn[0] + p[1] * fn[1] + p[2] * fn[2] > 0.08 ? p : fn); m.triUV(a[0], b[0], c[0], fn, q, w(a[1]), w(b[1]), w(c[1]), a[2], b[2], c[2]); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = V[i * (nv + 1) + j], b = V[(i + 1) * (nv + 1) + j], c = V[(i + 1) * (nv + 1) + j + 1], d = V[i * (nv + 1) + j + 1], q = f((i + 0.5) / nu, (j + 0.5) / nv); if (o.flip) { T(a, c, b, q); T(a, d, c, q); } else { T(a, b, c, q); T(a, c, d, q); } }
  }, Object.assign({ joint: true }, o.wrap ? {} : { solid: false }, o.as || {}));

  // tub(): a molded thing standing up: outlines [z, half width, half depth] from the bottom up, squared off by e
  // (2 round, 5 a soft box), about (x, y); a first or last outline of 0 shuts the end.
  F.tub = (m, name, mat, x, y, rows, n, k, o = {}) => {
    const e = o.e || 5, sq = (a) => { const c = Math.cos(a), q = Math.sin(a), r = 1 / Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(q), e), 1 / e); return [c * r, q * r]; }, L = rows.length - 1;
    const turned = (g) => { const i = Math.floor(g + 1e-9), at = (j) => o.turn[((j % n) + n) % n] + Math.floor(j / n) * 2 * PI; return at(i) + (at(i + 1) - at(i)) * (g - i); }; // (o.turn: n angles of its own, more where it bends)
    F.skin(m, name, mat, L, n, (u, v) => { const t = Math.min(L - 1e-9, u * L), i = Math.floor(t), f = t - i, A = rows[i], B = rows[i + 1], [a, b] = sq(o.turn ? turned(v * n) : (v + 0.5 / n) * 2 * PI); return [x + (A[3] || 0) + ((B[3] || 0) - (A[3] || 0)) * f + a * (A[1] + (B[1] - A[1]) * f), y + (A[4] || 0) + ((B[4] || 0) - (A[4] || 0)) * f + b * (A[2] + (B[2] - A[2]) * f), A[0] + (B[0] - A[0]) * f]; }, k, Object.assign({ wrap: true, flip: true }, o));
  };

  // cut: length, half width at the hem, sleeve (s short, l long, n none), thickness, folds, neck, and its extras
  const CUTS = {
    tee: { L: 0.7, hem: 0.18, sl: 's', t: 0.013, f: 0.7, neck: 'crew' },
    polo: { L: 0.7, hem: 0.18, sl: 's', t: 0.014, f: 0.6, neck: 'shirt', placket: 0.17 },
    longtee: { L: 0.7, hem: 0.18, sl: 'l', t: 0.013, f: 0.7, neck: 'crew' },
    stripe: { L: 0.68, hem: 0.18, sl: 'l', t: 0.013, f: 0.6, neck: 'crew', bands: true },
    tank: { L: 0.66, hem: 0.17, sl: 'n', t: 0.011, f: 0.8, neck: 'deep', sh: 0.115 },
    shirt: { L: 0.78, hem: 0.185, sl: 'l', t: 0.015, f: 0.7, neck: 'shirt', placket: 1, pocket: true, cuff: true },
    plaid: { L: 0.78, hem: 0.185, sl: 'l', t: 0.016, f: 0.6, neck: 'shirt', placket: 1, pocket: true, cuff: true, mat: 'cloth.flannel' },
    blouse: { L: 0.66, hem: 0.19, sl: 'l', t: 0.014, f: 1, neck: 'v', cuff: true },
    sweater: { L: 0.68, hem: 0.18, sl: 'l', t: 0.02, f: 0.5, neck: 'rib', rib: true, mat: 'cloth.knit' },
    cardigan: { L: 0.7, hem: 0.185, sl: 'l', t: 0.018, f: 0.6, neck: 'v', placket: 1, rib: true, mat: 'cloth.knit' },
    hoodie: { L: 0.72, hem: 0.185, sl: 'l', t: 0.021, f: 0.5, neck: 'hood', rib: true, pouch: true },
    jacket: { L: 0.76, hem: 0.19, sl: 'l', t: 0.022, f: 0.35, neck: 'shirt', placket: 1, flaps: true, cuff: true },
    suit: { L: 0.78, hem: 0.19, sl: 'l', t: 0.021, f: 0.2, neck: 'lapel', flaps: true, two: true },
    coat: { L: 1.06, hem: 0.215, sl: 'l', t: 0.024, f: 0.5, neck: 'lapel', flaps: true, two: true },
    slicker: { L: 0.9, hem: 0.215, sl: 'l', t: 0.023, f: 0.35, neck: 'hood', placket: 1, flaps: true, mat: 'cloth.shell' },
    puffer: { L: 0.7, hem: 0.185, sl: 'l', t: 0.027, f: 0.1, neck: 'rib', zip: true, quilt: true, mat: 'cloth.shell' },
    vest: { L: 0.52, hem: 0.17, sl: 'n', t: 0.03, f: 0, neck: 'v', zip: true, straps: true, sh: 0.15 },
    snowcoat: { L: 0.78, hem: 0.2, sl: 'l', t: 0.034, f: 0.2, neck: 'hood', zip: true, block: true, flaps: true, cuff: true, mat: 'cloth.shell' },
    bibs: { L: 1.04, hem: 0.095, sl: 'p', t: 0.026, f: 0.25, mat: 'cloth.shell' },
    field: { L: 0.8, hem: 0.2, sl: 'l', t: 0.024, f: 0.45, neck: 'shirt', placket: 1, pocket: true, flaps: true, cuff: true },
    parka: { L: 0.98, hem: 0.215, sl: 'l', t: 0.032, f: 0.4, neck: 'hood', placket: 1, flaps: true },
    frock: { L: 1.0, hem: 0.235, sl: 'l', t: 0.024, f: 1.1, neck: 'lapel', two: true, cuff: true, waist: [0.4, 0.15], braid: true, hemmed: true },
    cape: { L: 1.2, hem: 0.25, sl: 'n', t: 0.024, f: 1.7, neck: 'rib', sh: 0.13, mat: 'cloth.shell', hemmed: true, clasp: true },
    tunic: { L: 0.88, hem: 0.21, sl: 'l', t: 0.018, f: 1, neck: 'v', cuff: true, block: true, waist: [0.44, 0.15], belt: true, hemmed: true },
    jersey: { L: 0.76, hem: 0.195, sl: 's', t: 0.013, f: 0.75, neck: 'v', number: true, block: true },
    dress: { L: 1.02, hem: 0.21, sl: 'n', t: 0.013, f: 1.5, neck: 'deep', waist: [0.42, 0.125], sh: 0.12, belt: true },
    gown: { L: 1.28, hem: 0.215, sl: 'n', t: 0.015, f: 1.6, neck: 'deep', waist: [0.44, 0.12], sh: 0.1, belt: true, mat: 'cloth.shell', hemmed: true, laced: true },
    turnout: { L: 0.72, hem: 0.2, sl: 'l', t: 0.06, f: 0.25, neck: 'rib', zip: true, straps: true, flaps: true, cuff: true },
    robe: { L: 1.15, hem: 0.2, sl: 'l', t: 0.022, f: 0.6, neck: 'shawl', sash: true },
    gi: { L: 0.8, hem: 0.2, sl: 'l', t: 0.019, f: 0.4, neck: 'shawl', sash: true },
    leotard: { L: 0.62, hem: 0.045, sl: 'n', t: 0.011, f: 0.2, neck: 'deep', waist: [0.33, 0.1], hip: 0.115, sh: 0.1 },
    tutu: { L: 0.5, hem: 0.06, sl: 'n', t: 0.011, f: 0.2, neck: 'deep', waist: [0.33, 0.1], hip: 0.11, sh: 0.1, net: true },
    skirt: { L: 0.66, hem: 0.2, sl: 'x', t: 0.013, f: 1.7, top: 0.13 },
    trousers: { L: 1.02, hem: 0.075, sl: 'p', t: 0.014, f: 0.3 },
    jeans: { L: 1.0, hem: 0.08, sl: 'p', t: 0.015, f: 0.25, denim: true, mat: 'cloth.denim' },
    shorts: { L: 0.48, hem: 0.105, sl: 'p', t: 0.014, f: 0.6, draw: true },
  };
  const matOf = (id) => id || 'cloth.jersey';

  // the space a garment is drawn in: a across the body, b up from the rail's middle, c the way it faces
  const spaceOf = (at, u) => { const n = K.cross(u, [0, 0, 1]), P = (a, b, c) => [at[0] + u[0] * a + n[0] * c, at[1] + u[1] * a + n[1] * c, at[2] + b], V = (a, b, c) => K.unit([u[0] * a + n[0] * c, u[1] * a + n[1] * c, b]); return { P, V }; };
  // one triangle in it, its corner normals kept only where they agree with the face
  const layTri = (m, S, A, B, C, k, nA, nB, nC, ua, ub, uc, want, kb, kc) => {
    const pa = S.P(...A), pb = S.P(...B), pc = S.P(...C), f = K.cross(K.sub(pb, pa), K.sub(pc, pa)), l = Math.hypot(...f); const e2 = Math.max(...[[pa, pb], [pb, pc], [pc, pa]].map(([p, q]) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2)); if (l < 6e-8 || e2 / l > 185) return;
    let fn = f.map((v) => v / l); const w = want ? S.V(...want) : nA ? S.V(nA[0] + nB[0] + nC[0], nA[1] + nB[1] + nC[1], nA[2] + nB[2] + nC[2]) : fn; if (K.dot(fn, w) < 0) fn = fn.map((v) => -v);
    const fix = (q) => { if (!q) return fn; const v = S.V(...q); return K.dot(v, fn) > 0.02 ? v : fn; };
    m.triUV(pa, pb, pc, fn, k, fix(nA), fix(nB), fix(nC), ua, ub, uc, kb || k, kc || k);
  };
  // a shell over rings of points (each [a, b, c], all the same count, top to bottom), smooth both ways; kOf(j, i)
  // its color between rings j and j + 1; caps: [top color, bottom color], null leaves an end open
  const shell = (m, S, rings, kOf, caps) => {
    const J = rings.length, n = rings[0].length, nr = rings.map((r, j) => r.map((p, i) => {
      const d1 = K.sub(r[(i + 1) % n], r[(i + n - 1) % n]), d2 = K.sub(rings[Math.min(J - 1, j + 1)][i], rings[Math.max(0, j - 1)][i]); const q = K.cross(d1, d2), l = Math.hypot(...q); void p; return l < 1e-12 ? [0, 0, 0] : q.map((v) => v / l);
    }));
    // (the rings all wind one way: outward is one choice for the whole shell)
    { let s = 0; rings.forEach((r, j) => { const c = [0, 1, 2].map((x) => r.reduce((t, p) => t + p[x], 0) / n); r.forEach((p, i) => { s += Math.sign((p[0] - c[0]) * nr[j][i][0] + (p[2] - c[2]) * nr[j][i][2]); }); }); if (s < 0) for (const r of nr) for (const v of r) for (let x = 0; x < 3; x++) v[x] = -v[x]; }
    const sd = (k, p) => (p[3] ? mul(k, p[3]) : k);
    const us = [0]; for (let i = 0; i < n; i++) us.push(us[i] + Math.hypot(...K.sub(rings[J >> 1][(i + 1) % n], rings[J >> 1][i])));
    for (let j = 0; j + 1 < J; j++) for (let i = 0; i < n; i++) {
      const h = (i + 1) % n, A = rings[j][i], B = rings[j][h], C = rings[j + 1][h], D = rings[j + 1][i], k = kOf(j, i), va = [us[i], A[1]], vb = [us[i + 1], B[1]], vc = [us[i + 1], C[1]], vd = [us[i], D[1]];
      layTri(m, S, A, B, C, sd(k, A), nr[j][i], nr[j][h], nr[j + 1][h], va, vb, vc, null, sd(k, B), sd(k, C)); layTri(m, S, A, C, D, sd(k, A), nr[j][i], nr[j + 1][h], nr[j + 1][i], va, vc, vd, null, sd(k, C), sd(k, D));
    }
    if (caps) for (const [j, k, d] of [[0, caps[0], 1], [J - 1, caps[1], -1]]) if (k) { const r = rings[j], c = [0, 1, 2].map((q) => r.reduce((s, p) => s + p[q], 0) / n); for (let i = 0; i < n; i++) layTri(m, S, c, r[i], r[(i + 1) % n], k, null, null, null, [0, 0], [r[i][0], r[i][2]], [r[(i + 1) % n][0], r[(i + 1) % n][2]], [0, d, 0]); }
  };
  const PW = 2.7;
  const oval = (n, a0, b, c0, w, t, o = {}) => Array.from({ length: n }, (_, i) => { const th = (2 * PI * (i + 0.5)) / n, x = Math.cos(th), y = Math.sin(th), a = Math.sign(x) * Math.pow(Math.abs(x), 2 / PW), c = Math.sign(y) * Math.pow(Math.abs(y), 2 / PW); return [a0 + a * w, b + (o.db ? o.db(a * w) : 0), c0 + c * t + (o.sway ? o.sway(a0 + a * w) : 0), o.dim ? o.dim(a0 + a * w, Math.sign(y)) : 0]; });
  // the hook over the rail and the hanger's neck; bar: a clip hanger's bar at that height
  const hook = (m, S, rr, down, kH) => { const q = rr + 0.0028, pts = [[0, down, 0], [0, -rr - 0.02, 0], [0, -rr * 0.4, -q], [0, rr * 0.8, -q * 0.75], [0, q, 0], [0, rr * 0.7, q * 0.8]], r = 0.0022;
    for (let i = 0; i + 1 < pts.length; i++) { const A = pts[i], B = pts[i + 1], d = K.unit(K.sub(B, A)), s = [1, 0, 0], v = K.cross(d, s), C = [0, 1, 2].map((j) => { const t = (2 * PI * j) / 3 + 0.5; return s.map((e, x) => (e * Math.cos(t) + v[x] * Math.sin(t)) * r); }); for (let j = 0; j < 3; j++) { const p = C[j], g = C[(j + 1) % 3], nn = K.unit(K.add(p, g)), a = K.add(A, p), b = K.add(A, g), c = K.add(B, g), e = K.add(B, p), z = [0, 0]; layTri(m, S, a, b, c, kH, null, null, null, z, z, z, nn); layTri(m, S, a, c, e, kH, null, null, null, z, z, z, nn); } } };

  // one garment on its hanger. at: the rail's middle over its neck; u: across its body (level, a unit vector);
  // o: { rr the rail's radius, k2 its second color, len its length, hw how far it may reach to a side, t half
  // its thickness at most, seed, near: false for one mostly hidden by its neighbors, tag: a price tag on it,
  // face: 1 or -1, which way its front looks, flat: shown facing out, hardly a fold in it, bare: no hook (it hangs from something else) }
  const hang = (m, name, at, u, cut, k, o = {}) => {
    const C = CUTS[cut] || CUTS.tee, R = F.rng((o.seed | 0) * 7919 + 13), near = o.near !== false, rr = o.rr ?? 0.0125, fc = o.face || 1, S = spaceOf(at, fc > 0 ? u : u.map((v) => -v)), L = o.len || C.L, T = Math.min(C.t, o.t || 1), sx = (o.hw || 0.22) / 0.22, mat = o.mat || matOf(C.mat), k2 = o.k2 || mul(k, 0.72), dk = mul(k, 0.8), pit = mul(k, 0.22), z0 = -(rr + 0.046), ph = [R() * 6.3, R() * 6.3, R() * 6.3], K1 = 24 + 10 * R(), K2 = 47 + 14 * R(), A0 = Math.min(0.014, T * 0.95) * C.f * (o.flat === 2 ? 0 : o.flat ? 0.2 : 1), lean = (R() - 0.5) * 0.016;
    const sway = (f) => (a) => A0 * f * (0.65 * Math.sin(a * K1 + ph[0]) + 0.45 * Math.sin(a * K2 + ph[1])) + lean * f, dimmed = (f) => (a, s) => 1 + s * 0.3 * f * Math.min(1.25, C.f) * (0.65 * Math.sin(a * K1 + ph[0]) + 0.45 * Math.sin(a * K2 + ph[1])), as = (mt, fn) => m.as(name, mt, fn, { joint: true, solid: false, sharp: true });
    if (!o.bare) as('chrome', () => hook(m, S, rr, z0 - 0.012, lin(0xb4b8bc)));
    // the body's rings, top to bottom: [b, half width, half thickness, how deep its folds]
    const n = near ? 20 : 10, rows = [], body = { w: [], b: [], t: [], f: [] }, put = (b, w, t, f) => { body.b.push(b); body.w.push(w * sx); body.t.push(t); body.f.push(f); rows.push(oval(n, 0, b, 0, w * sx, t, { sway: sway(f), dim: dimmed(f), db: f > 0.95 ? (a) => 0.006 * Math.sin(a * 21 + ph[2]) : null })); };
    const at9 = (b) => { const q = body.b; let i = 0; while (i + 2 < q.length && b < q[i + 1]) i++; const s = clamp((b - q[i]) / (q[i + 1] - q[i]), 0, 1), l = (v) => v[i] + (v[i + 1] - v[i]) * s; return { w: l(body.w), t: l(body.t), f: l(body.f) }; };
    const onto = (a, b, up) => { const g = at9(b), x = Math.min(0.999, Math.abs(a) / g.w); return [a, b, g.t * Math.pow(1 - Math.pow(x, PW), 1 / PW) + sway(g.f)(a) + up]; };
    // a patch lying on its front (side -1: its back): a grid between two edges, following the cloth
    const patch = (L0, L1, kk, up = 0.002, side = 1, mt = mat, nx = 2) => as(mt, () => { for (let j = 0; j + 1 < L0.length; j++) for (let i = 0; i < nx; i++) { const e = (q, s) => { const a = L0[q][0] + (L1[q][0] - L0[q][0]) * s, b = L0[q][1] + (L1[q][1] - L0[q][1]) * s, g = at9(b), x = Math.min(0.999, Math.abs(a) / g.w), h = g.t * Math.pow(1 - Math.pow(x, PW), 1 / PW); return [a, b, side * (h + up) + sway(g.f)(a)]; }, A = e(j, i / nx), B = e(j, (i + 1) / nx), D = e(j + 1, i / nx), E = e(j + 1, (i + 1) / nx), w = [0, 0, side], q = (p) => [p[0], p[1]]; layTri(m, S, A, B, E, kk, null, null, null, q(A), q(B), q(E), w); layTri(m, S, A, E, D, kk, null, null, null, q(A), q(E), q(D), w); } });
    const strip = (a0, a1, b0, b1, kk, up, side, seg = 5, mt = mat) => patch(Array.from({ length: seg + 1 }, (_, i) => [a0, b0 + ((b1 - b0) * i) / seg]), Array.from({ length: seg + 1 }, (_, i) => [a1, b0 + ((b1 - b0) * i) / seg]), kk, up, side, mt, 1);
    const studs = (a, b0, b1, q, kk) => { if (near) for (let i = 0; i < q; i++) { const b = b0 + ((b1 - b0) * i) / Math.max(1, q - 1), r = 0.0062, c = onto(a, b, 0.0052), P = Array.from({ length: 6 }, (_, j) => [c[0] + r * Math.cos(j * PI / 3), c[1] + r * Math.sin(j * PI / 3), c[2]]); as('gloss', () => { for (let j = 0; j < 6; j++) layTri(m, S, c, P[j], P[(j + 1) % 6], kk, null, null, null, [0, 0], [0, 0], [0, 0], [0, 0, 1]); }); } };

    // from the cleaner's: a paper cover over its shoulders, a clear film bag over it all (a little larger than what
    // is in it, open and uneven at its foot), the order's ticket stapled to its edge where the aisle sees it
    const cleaned = (wide) => {
      const W9 = wide * sx, q9 = near ? 12 : 8, keep = (r) => (near ? r : r.filter((_, i) => i !== 1));
      if (o.cape && C.sl !== 'x' && C.sl !== 'p') as('paper', () => shell(m, S, [oval(q9, 0, z0 + 0.004, 0, 0.062, T * 0.7), oval(q9, 0, z0 - 0.03, 0, 0.15 * sx, T + 0.001), oval(q9, 0, z0 - 0.062, 0, 0.205 * sx, T + 0.003), oval(q9, 0, z0 - 0.15, 0, W9 - 0.007, T + 0.004), oval(q9, 0, z0 - 0.178, 0, W9 - 0.006, T + 0.004), oval(q9, 0, z0 - 0.2, 0, W9 - 0.006, T + 0.004)], (j) => (j === 3 ? o.cape : lin(0xf2f0ea)), null));
      if (o.bag) as('glass', () => shell(m, S, keep([oval(q9, 0, z0 + 0.012, 0, 0.022, T * 0.5), oval(q9, 0, z0 - 0.03, 0, 0.158 * sx, T + 0.004), oval(q9, 0, z0 - 0.068, 0, W9 - 0.004, T + 0.0065), oval(q9, 0, -L * 0.55, 0, W9, T + 0.0065), oval(q9, 0, -L - 0.014, 0, W9 + 0.002, T + 0.007, { db: (a) => 0.005 * Math.sin(a * 31 + ph[0]) })]), () => lin(0xf4f8fa), null));
      if (o.ticket) for (const g of [-1, 1]) {
        const a = g * (W9 + 0.0022), b = z0 - 0.15, n9 = [g, 0, 0], bit = (c0, c1, b0, b1, kk) => { const e = a + g * 0.0014, A = [e, b0, c0], B = [e, b0, c1], D = [e, b1, c1], E = [e, b1, c0], z = [0, 0]; layTri(m, S, A, B, D, kk, null, null, null, z, z, z, n9); layTri(m, S, A, D, E, kk, null, null, null, z, z, z, n9); };
        as('paper', () => { K.rbox(m, S.P(a, b - 0.041, 0), S.V(0, 0, 1), 0.017, S.V(g, 0, 0), 0.0008, [0, 0, 1], 0.041, 0, lin(0xf6f3e6)); bit(-0.017, 0.017, b - 0.02, b, o.ticket); for (let i = 0; i < 3; i++) bit(-0.013, 0.004 + 0.004 * ((i * 2 + (o.seed | 0)) % 3), b - 0.036 - i * 0.014, b - 0.032 - i * 0.014, lin(0x4a4c54)); });
      }
    };
    if (C.sl === 'x' || C.sl === 'p') {
      // clipped by the waist to a bar: a skirt, or trousers with their two legs
      const zt = z0 - 0.018, wt = C.top || 0.165;
      if (!o.bare) as('plastic', () => { K.rbox(m, S.P(0, z0 - 0.008, 0), S.V(1, 0, 0), wt * sx + 0.006, S.V(0, 0, 1), 0.004, [0, 0, 1], 0.005, 0, lin(0x2a2c30)); for (const g of [-1, 1]) K.rbox(m, S.P(g * wt * sx * 0.78, z0 - 0.02, 0), S.V(1, 0, 0), 0.012, S.V(0, 0, 1), T * 0.62 + 0.004, [0, 0, 1], 0.014, 0, lin(0x2a2c30)); });
      if (C.sl === 'x') { const q = near ? 7 : 5; put(zt, wt, T * 0.6, 0.05); put(zt - 0.035, wt + 0.004, T * 0.75, 0.12); for (let i = 1; i <= q; i++) { const s = i / q; put(zt - 0.035 - (L + zt - 0.035) * s, wt + (C.hem - wt) * Math.pow(s, 0.7), T * (0.75 + 0.25 * s), 0.12 + 0.88 * s); } as(mat, () => shell(m, S, rows, (j) => (j === 0 ? k2 : k), [pit, pit])); }
      else {
        const cr = Math.max(-0.31, -L * 0.62), hw = 0.185; put(zt, wt, T * 0.62, 0); put(zt - 0.036, wt + 0.002, T * 0.8, 0); put(-0.2, hw - 0.004, T, 0.2); put(cr - 0.006, hw, T, 0.3); as(mat, () => shell(m, S, rows, (j) => (j === 0 ? dk : k), [pit, k]));
        for (const g of [-1, 1]) { const q = near ? 5 : 3, rs = []; for (let i = 0; i <= q; i++) { const s = i / q, w = 0.0925 + (C.hem - 0.0925) * s; rs.push(oval(near ? 10 : 8, g * (0.0925 + 0.004 * s) * sx, cr + 0.02 - (L + cr + 0.02) * s, 0.003 * g * s, w * sx, T * (1 - 0.1 * s), { sway: sway(0.3 + 0.6 * s), dim: dimmed(0.6) })); } as(mat, () => { shell(m, S, rs, (j) => (j === q - 1 && C.denim ? k : k), [null, pit]); }); }
        if (near) { const st = C.denim ? lin(0xc8923a) : dk; strip(-0.003, 0.003, zt - 0.036, cr + 0.03, C.denim ? st : dk, 0.0012, 1, 3); for (const g of [-1, 1]) { const p = [[0.07, zt - 0.04], [0.085, zt - 0.085], [0.12, zt - 0.115], [0.16, zt - 0.12]].map(([a, b]) => [g * a * sx, b]); patch(p, p.map(([a, b]) => [a, b - 0.006]), st, 0.0012, 1, mat, 1); const e = (a) => [[a, zt - 0.075], [a, zt - 0.16], [(a + g * 0.125) / 2, zt - 0.185]], f = [[g * 0.125, zt - 0.075], [g * 0.125, zt - 0.16], [(g * 0.03 + g * 0.125) / 2, zt - 0.185]]; patch(e(g * 0.03), f, dk, 0.0022, -1); } if (C.denim) { as('gloss', () => K.rbox(m, S.P(0, zt - 0.018, T * 0.62 + 0.003), S.V(1, 0, 0), 0.007, S.V(0, 0, 1), 0.002, [0, 0, 1], 0.007, 0, lin(0xb87a3a))); strip(0.06, 0.12, zt - 0.004, zt - 0.034, lin(0x8a5a34), 0.002, -1, 1); } if (C.draw) for (const g of [-1, 1]) strip(g * 0.012 - 0.003, g * 0.012 + 0.003, zt - 0.02, zt - 0.15, k2, 0.003, 1, 3); }
      }
      cleaned(C.sl === 'x' ? 0.215 : 0.2);
      return;
    }

    // ---- what goes over the shoulders ----
    const sh = C.sh || 0.162, ch = Math.max(sh, C.sl === 'n' ? sh + 0.03 : 0.166), wn = C.neck === 'deep' ? sh * 0.62 : 0.05, q = near ? 7 : 3, q0 = -0.15, wv = (b) => { const s = clamp((q0 - b) / (L + q0), 0, 1); if (!C.waist) return ch + (C.hem - ch) * Math.pow(s, 0.8); const zw = -C.waist[0] * (L / C.L); if (b >= zw) return ch + (C.waist[1] - ch) * smooth(clamp((q0 - b) / (q0 - zw), 0, 1)); const e = clamp((zw - b) / (L + zw), 0, 1); return C.hip ? (e < 0.55 ? C.waist[1] + (C.hip - C.waist[1]) * smooth(e / 0.55) : C.hip + (C.hem - C.hip) * ((e - 0.55) / 0.45)) : C.waist[1] + (C.hem - C.waist[1]) * Math.pow(e, 0.62); };
    if (C.neck === 'deep') { put(z0 - 0.02, wn, T * 0.45, 0); put(z0 - 0.05, sh * 0.96, T * 0.7, 0); }
    else { put(z0 + 0.004, wn + 0.004, T * 0.5, 0); put(z0 - 0.014, 0.085, T * 0.62, 0); put(z0 - 0.036, sh * 0.86, T * 0.78, 0); put(z0 - 0.062, sh, T * 0.9, 0.02); }
    put(q0, ch, T, 0.12);
    const fat = C.quilt ? 8 : C.bands ? 9 : q; for (let i = 1; i <= fat; i++) { const s = i / fat, b = q0 - (L + q0) * s; if (C.quilt && i < fat) { put(b + 0.018, wv(b + 0.018), T, 0.1); put(b + 0.006, wv(b) - 0.004, T * 0.8, 0.1); put(b, wv(b) - 0.01, T * 0.56, 0.1); } else { if (C.rib && i === fat) put(b + 0.05, wv(b + 0.05), T, 0.7); put(b, wv(b) - (C.rib && i === fat ? 0.014 : 0), T * (C.rib && i === fat ? 0.8 : 1), 0.15 + 0.85 * s); } }
    const J = rows.length; as(mat, () => shell(m, S, rows, (j) => (C.bands ? (j > 3 && j % 2 ? k2 : k) : C.rib && j === J - 2 ? dk : C.block && j < 3 ? k2 : k), [pit, pit]));
    // sleeves, falling from the shoulder down each side
    if (C.sl !== 'n') for (const g of [-1, 1]) {
      const long = C.sl === 'l', Ls = long ? Math.min(0.62 * (L < 0.6 ? L / 0.72 : 1), L - 0.04) : 0.27, e = long ? [[z0 - 0.038, 0.118, 0.024, 0.7], [z0 - 0.064, 0.152, 0.028, 0.88], [-0.15, 0.176, 0.034, 0.95], [-0.15 - (Ls - 0.15) * 0.42, 0.183, 0.034, 0.9], [-0.15 - (Ls - 0.15) * 0.8, 0.184, 0.031, 0.85], [-Ls, 0.183, 0.029, 0.78]] : [[z0 - 0.038, 0.118, 0.024, 0.7], [z0 - 0.064, 0.152, 0.028, 0.88], [-0.15, 0.173, 0.038, 0.95], [-Ls, 0.182, 0.038, 0.95]];
      if (!near) e.splice(long ? 3 : 1, 1); const w9 = near ? 0.006 : 0.003, bend = (R() - 0.3) * 0.012, rs = []; e.forEach(([b, a, w, t], i) => { const s = i / (e.length - 1); if (C.quilt && i > 2 && near) rs.push(oval(8, g * a * sx, b + 0.02, bend * s, (w + 0.002) * sx, T * t)); rs.push(oval(near ? 9 : 6, g * a * sx, b, bend * Math.sin(s * PI) + lean * 0.4 * s + w9 * Math.sin(i * 2.2 + ph[2]) * (i > 1 ? 1 : 0), w * sx * (1 + (i > 1 && i % 2 ? 0.08 : 0)), T * t + 0.0015)); });
      const same = rs.map((r) => (r.length === rs[0].length ? r : null)).filter(Boolean); if (long && (C.cuff || C.rib)) same.push(oval(near ? 9 : 6, g * 0.183 * sx, -Ls - 0.045, lean * 0.4, 0.0265 * sx, T * 0.7)); const kS = C.block ? k2 : mul(k, 0.95), last = same.length - 2;
      as(mat, () => shell(m, S, same, (j) => (C.bands && j > 1 && j % 2 ? k2 : j === last && (C.cuff || C.rib) ? dk : kS), [null, pit]));
    }
    // ---- its neck ----
    const cup = (z, h, w0, w1, t0, t1, kk, dark = pit, c0 = 0) => as(mat, () => shell(m, S, [oval(near ? 12 : 8, 0, z + h, c0, w1, t1), oval(near ? 12 : 8, 0, z, 0, w0, t0)], () => kk, [dark, null]));
    const vee = (d, w, kk, kr) => { const a = [[-w, z0 - 0.002], [-w * 0.72, z0 - d * 0.45], [-0.002, z0 - d]], b = a.map(([p, r]) => [-p, r]); patch(a, b, pit, 0.0018, 1, mat, 2); for (const g of [-1, 1]) { const p = [[g * w, z0 - 0.002], [g * w * 0.74, z0 - d * 0.45], [0, z0 - d - 0.004]]; patch(p, p.map(([x, y], i) => [x + g * 0.011, y - (i === 2 ? 0.012 : 0.004)]), kr, 0.003, 1, mat, 1); } void kk; };
    if (C.neck === 'crew' || C.neck === 'rib') { const h = C.neck === 'rib' ? 0.02 : 0.009; cup(z0 - 0.002, h, wn + 0.007, wn + 0.002, T * 0.6, T * 0.55 + 0.002, C.neck === 'rib' ? dk : k2); const w = wn + 0.004; if (near) { const p = [[-w, z0 - 0.004], [-w * 0.7, z0 - 0.026], [0, z0 - 0.034]]; patch(p, p.map(([a, b]) => [a * 0.82, b + 0.011]), k2, 0.0026, 1, mat, 1); const e = p.map(([a, b]) => [-a, b]); patch(e, e.map(([a, b]) => [a * 0.82, b + 0.011]), k2, 0.0026, 1, mat, 1); patch(p.map(([a, b]) => [a * 0.82, b + 0.011]), e.map(([a, b]) => [a * 0.82, b + 0.011]), pit, 0.0016, 1, mat, 2); } }
    else if (C.neck === 'v') vee(0.13, 0.05, pit, C.block ? k : dk);
    else if (C.neck === 'shirt') { cup(z0 - 0.004, 0.03, wn + 0.014, wn + 0.004, T * 0.72 + 0.002, T * 0.6 + 0.004, mul(k, 1.08)); for (const g of [-1, 1]) patch([[g * 0.004, z0 + 0.002], [g * 0.026, z0 - 0.058]], [[g * 0.062, z0 - 0.002], [g * 0.07, z0 - 0.034]], mul(k, 0.84), 0.0045, 1, mat, 1); }
    else if (C.neck === 'lapel' || C.neck === 'shawl') { cup(z0 - 0.004, 0.024, wn + 0.014, wn + 0.004, T * 0.72 + 0.002, T * 0.6 + 0.004, C.neck === 'lapel' ? dk : mul(k, 0.9)); const d = C.neck === 'lapel' ? 0.24 : 0.34; patch([[-0.05, z0 - 0.002], [-0.03, z0 - d * 0.55], [-0.002, z0 - d]], [[0.05, z0 - 0.002], [0.03, z0 - d * 0.55], [0.004, z0 - d]], pit, 0.0014, 1); for (const g of [-1, 1]) patch([[g * 0.042, z0], [g * 0.03, z0 - d * 0.5], [g * 0.001, z0 - d]], C.neck === 'lapel' ? [[g * 0.078, z0 - 0.012], [g * 0.1, z0 - d * 0.42], [g * 0.008, z0 - d - 0.006]] : [[g * 0.075, z0 - 0.008], [g * 0.066, z0 - d * 0.5], [g * 0.035, z0 - d - 0.01]], C.neck === 'lapel' ? dk : mul(k, 0.9), 0.0042, 1, mat, 1); }
    else if (C.neck === 'hood') { cup(z0 - 0.02, 0.034, wn + 0.03, wn + 0.012, T * 0.85, T * 0.8, mul(k, 0.92)); const e = [[z0 + 0.012, 0.045, 0.2], [z0 - 0.03, 0.085, 0.55], [z0 - 0.09, 0.09, 0.75], [z0 - 0.15, 0.062, 0.5], [z0 - 0.175, 0.02, 0.15]]; as(mat, () => shell(m, S, e.map(([b, w, t]) => oval(near ? 10 : 7, 0, b, -T * 0.72, w * sx, T * t)), () => mul(k, 0.9), [dk, dk])); vee(0.07, 0.045, pit, mul(k, 0.92)); if (near) for (const g of [-1, 1]) strip(g * 0.03 - 0.0025, g * 0.03 + 0.0025, z0 - 0.045, z0 - 0.17, k2, 0.004, 1, 3); }
    else if (C.neck === 'deep') { for (const g of [-1, 1]) as(mat, () => shell(m, S, [oval(6, g * wn * 0.82, z0 + 0.004, 0, 0.012, T * 0.3), oval(6, g * wn * 0.86, z0 - 0.03, 0, 0.016, T * 0.42)], () => k, [k, null])); vee(0.1, wn * 0.7, pit, dk); }
    // ---- its front ----
    const btn = o.kb || (C.denim ? lin(0xb8924a) : mul(k2, 0.9)), bz = -L + 0.03;
    if (C.placket && near) { const d = C.placket === 1 ? bz : z0 - C.placket, a = C.neck === 'v' ? z0 - 0.13 : z0 - 0.03; strip(-0.013, 0.013, a, d, mul(k, 0.9), 0.0024, 1, C.placket === 1 ? 6 : 2); studs(0, a - 0.02, d + (C.placket === 1 ? 0.08 : 0.02), C.placket === 1 ? 6 : 2, btn); }
    if (C.zip) strip(-0.005, 0.005, z0 - 0.004, bz - 0.028, lin(0x3a3c40), 0.0062, 1, near ? 12 : 4, 'chrome');
    if (C.two && near) { strip(-0.002, 0.003, z0 - 0.26, bz - 0.02, pit, 0.0018, 1, 4); studs(0.014, z0 - 0.3, z0 - 0.42, 2, btn); }
    // (costumes: a band round the hem, braid across the chest with a button at each end, a clasp, lacing)
    if (C.hemmed && near) { const g = at9(-L + 0.022), h = at9(-L + 0.05); as(mat, () => shell(m, S, [oval(n, 0, -L + 0.05, 0, h.w + 0.0015, h.t + 0.0016, { sway: sway(h.f) }), oval(n, 0, -L + 0.018, 0, g.w + 0.0015, g.t + 0.0016, { sway: sway(g.f) })], () => k2, [k2, k2])); }
    if (C.braid && near) for (let i = 0; i < 4; i++) { const b = z0 - 0.2 - i * 0.052, a = 0.082 - i * 0.008; for (const g of [-1, 1]) { patch([[g * 0.006, b], [g * a, b + 0.018]], [[g * 0.006, b - 0.012], [g * a, b + 0.007]], k2, 0.0034, 1, mat, 1); studs(g * a, b + 0.012, b + 0.012, 1, btn); } }
    if (C.clasp && near) { studs(-0.03, z0 - 0.05, z0 - 0.05, 1, lin(0xd8a838)); studs(0.03, z0 - 0.05, z0 - 0.05, 1, lin(0xd8a838)); strip(-0.03, 0.03, z0 - 0.045, z0 - 0.055, lin(0xd8a838), 0.004, 1, 1); strip(-0.003, 0.003, z0 - 0.06, bz, pit, 0.0018, 1, 6); }
    if (C.laced && near) for (let i = 0; i < 4; i++) { const b = z0 - 0.17 - i * 0.045; for (const g of [-1, 1]) patch([[g * 0.03, b], [-g * 0.03, b - 0.036]], [[g * 0.03, b - 0.007], [-g * 0.03, b - 0.043]], k2, 0.0028 + (g > 0 ? 0.001 : 0), 1, mat, 2); }
    if (C.pocket && near) strip(0.055, 0.12, -0.215, -0.29, mul(k, 0.88), 0.0024, 1, 2);
    if (C.flaps && near) for (const g of [-1, 1]) { const b = -Math.min(0.46, L * 0.62); strip(g > 0 ? 0.055 : -0.14, g > 0 ? 0.14 : -0.055, b, b - 0.045, dk, 0.0034, 1, 1); }
    if (C.pouch && near) { const b = -L + 0.075; patch([[-0.075, b + 0.17], [-0.12, b + 0.06], [-0.12, b]], [[0.075, b + 0.17], [0.12, b + 0.06], [0.12, b]], mul(k, 0.88), 0.0034, 1, mat, 4); }
    if (C.belt) { const zw = -C.waist[0] * (L / C.L), g = at9(zw); as(mat, () => shell(m, S, [oval(n, 0, zw + 0.016, 0, g.w + 0.002, g.t + 0.002, { sway: sway(g.f) }), oval(n, 0, zw - 0.016, 0, g.w + 0.002, g.t + 0.002, { sway: sway(g.f) })], () => k2, [k2, k2])); }
    if (C.sash) { const zw = -0.5 * (L / C.L) * (cut === 'gi' ? 1 : 1.05), g = at9(zw); as(mat, () => shell(m, S, [oval(n, 0, zw + 0.02, 0, g.w + 0.003, g.t + 0.0025, { sway: sway(g.f) }), oval(n, 0, zw - 0.02, 0, g.w + 0.003, g.t + 0.0025, { sway: sway(g.f) })], () => k2, [k2, k2])); for (const g2 of [-1, 1]) strip(g2 * 0.02 - 0.013, g2 * 0.02 + 0.013, zw - 0.018, zw - 0.2 - 0.03 * g2, k2, 0.006, 1, 2); }
    if (C.straps) for (const b of cut === 'turnout' ? [-0.3, -0.6] : [-0.24, -0.38]) { const g = at9(b); as('fabric', () => shell(m, S, [oval(n, 0, b + 0.014, 0, g.w + 0.0015, g.t + 0.002), oval(n, 0, b - 0.014, 0, g.w + 0.0015, g.t + 0.002)], () => k2, [k2, k2])); }
    if (C.net) { const zw = -0.36 * (L / C.L); for (const [d, w, v] of [[0, 0.215, 1.15], [0.03, 0.2, 1.0]]) as('voile', () => shell(m, S, [oval(16, 0, zw - d, 0, 0.1, T), oval(16, 0, zw - 0.045 - d, 0, w * sx, T * 1.5, { db: (a) => 0.008 * Math.sin(a * 60) }), oval(16, 0, zw - 0.09 - d, 0, w * 0.99 * sx, T * 1.4, { db: (a) => 0.012 * Math.sin(a * 60 + 1) })], () => mul(k, v), null)); }
    cleaned(0.234);
    // a print on the chest, or a number on the front and back
    if (C.number) { const D = [[1, 1, 1, 0, 1, 1, 1], [0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 1], [1, 0, 1, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 1], [1, 1, 0, 1, 1, 1, 1], [1, 0, 1, 0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]], num = [1 + Math.floor(R() * 8), Math.floor(R() * 10)]; for (const side of near ? [1, -1] : [1]) num.forEach((d, i) => { const w = o.flat ? 0.078 : 0.05, h = side > 0 ? (o.flat ? 0.22 : 0.13) : 0.18, x0 = side * (i ? 0.012 : -0.012 - w), x1 = x0 + side * w, a = Math.min(x0, x1), b = Math.max(x0, x1), zt = side > 0 ? (o.flat ? -0.235 : -0.26) : -0.22, e = o.flat ? 0.024 : 0.013, sg = D[d], hz = (z) => strip(a, b, z, z - e, k2, 0.0026, side, 1), vt = (l, z) => { const p = (side > 0 ? l : !l) ? a : b - e; strip(p, p + e, z, z - h / 2 - e / 2, k2, 0.0028, side, 1); }; if (sg[0]) hz(zt); if (sg[1]) vt(true, zt); if (sg[2]) vt(false, zt); if (sg[3]) hz(zt - h / 2 + e / 2); if (sg[4]) vt(true, zt - h / 2); if (sg[5]) vt(false, zt - h / 2); if (sg[6]) hz(zt - h + e); }); }
    // a drawing of its own, as [a0, a1, b0, b1] blocks measured from the hook
    if (o.decal && near) for (const [a0, a1, b0, b1] of o.decal) strip(a0, a1, b0, b1, o.decalK || k2, 0.0024, 1, 1);
    if (o.print && near) print(patch, o.print, k2, o.k3 || mul(k, 1.4), -0.27);
    if (o.tag) { const b = C.sl === 'n' ? -0.2 : C.sl === 'l' ? -0.52 : -0.24, a = (C.sl === 'n' ? ch : 0.216) * sx * (o.tagSide || -1); as('paper', () => K.rbox(m, S.P(a, b, 0.004), S.V(1, 0, 0), 0.0014, S.V(0, 0, 1), 0.011, [0, 0, 1], 0.019, 0, lin(0xf6f4ec))); }
  };
  // what a tee is printed with, round (0, z): j picks one of six
  const print = (patch, j, k, k3, z) => {
    const ring = (r0, r1, n, kk, up = 0.0024, cx = 0, cz = 0) => { const p = (r) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.sin((2 * PI * i) / n), z + cz + r * Math.cos((2 * PI * i) / n)]); patch(p(r0), p(r1), kk, up, 1, 'cloth.jersey', 1); }, bar = (a, b, y0, y1, kk, up = 0.0026) => patch([[a, z + y0], [a, z + y1]], [[b, z + y0], [b, z + y1]], kk, up, 1, 'cloth.jersey', 3);
    switch (j % 6) {
      case 0: ring(0.0005, 0.045, 16, k); bar(-0.06, 0.06, 0.006, -0.012, k3, 0.0034); break;
      case 1: for (let i = 0; i < 3; i++) bar(-0.075 + i * 0.012, 0.075 - i * 0.012, 0.035 - i * 0.03, 0.018 - i * 0.03, i === 1 ? k3 : k); break;
      case 2: patch([[-0.075, z - 0.04], [0, z + 0.05]], [[0.0, z - 0.04], [0.004, z + 0.05]], k, 0.0024, 1, 'cloth.jersey', 2); patch([[-0.01, z - 0.04], [0.036, z + 0.02]], [[0.08, z - 0.04], [0.04, z + 0.02]], k3, 0.0032, 1, 'cloth.jersey', 2); break;
      case 3: ring(0.03, 0.044, 16, k); ring(0.0005, 0.016, 10, k3); break;
      case 4: { const p = Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 0.02 : 0.05; return [r * Math.sin((PI * i) / 5), z + r * Math.cos((PI * i) / 5)]; }); patch(p.map(() => [0, z]), p, k, 0.0024, 1, 'cloth.jersey', 1); break; }
      default: bar(-0.065, 0.065, 0.045, -0.02, k); bar(-0.05, 0.05, 0.03, 0.02, k3, 0.0036); bar(-0.05, 0.02, 0.008, 0.0, k3, 0.0036); bar(-0.055, 0.055, -0.03, -0.038, k); }
  };

  // one hung by its neck from a peg: at the peg's top; n the way out from the wall; cut a coat, robe, jacket,
  // hoodie, apron or bag of cloth. Gathered at the top, falling in deep folds, its sleeves down at the sides.
  const drape = (m, name, at, n, cut, k, o = {}) => {
    const C = CUTS[cut] || CUTS.coat, R = F.rng((o.seed | 0) * 6151 + 29), u = K.cross([0, 0, 1], n), S = spaceOf(at, u), L = o.len || C.L, W = o.hw || 0.17, T = o.t || 0.05, mat = o.mat || matOf(C.mat), pit = mul(k, 0.3), dk = mul(k, 0.8), ph = R() * 6.3, nf = 5 + Math.floor(R() * 2), N = 26, J = 8, as = (mt, fn) => m.as(name, mt, fn, { joint: true, solid: false, sharp: true });
    // (its middle stands off the wall: c runs from 0 at the wall outward; spaceOf's c is the way it faces)
    const g = K.dot(K.cross(u, [0, 0, 1]), n) > 0 ? 1 : -1, wd = (s) => W * (0.22 + 0.78 * Math.pow(s, 0.42)), th = (s) => T * (0.42 + 0.58 * Math.pow(s, 0.6));
    const rows = Array.from({ length: J + 1 }, (_, j) => { const s = Math.pow(j / J, 1.25), w = wd(s), t = th(s) / 2; return Array.from({ length: N }, (_, i) => { const a = (2 * PI * (i + 0.5)) / N, x = Math.cos(a), y = Math.sin(a), fr = Math.max(0, y * 1), rp = 1 + (y > -0.2 ? 0.2 * (0.35 + 0.65 * s) * Math.sin(a * nf * 2 + ph) : 0); void fr; return [x * w * (1 - 0.05 * Math.sin(a * nf + ph)), 0.012 - (L + 0.012) * s + (j === J ? 0.01 * Math.sin(a * 5 + ph) : 0), g * (t * 1.02 + 0.002 + Math.sign(y) * Math.pow(Math.abs(y), 0.7) * t * rp * 0.98)]; }); });
    as(mat, () => shell(m, S, rows, (j) => (j === 0 ? dk : k), [pit, pit]));
    if (C.sl === 'l') for (const q of [-1, 1]) { const Ls = Math.min(0.62, L * 0.8), rs = [[0.04, 0.26, 0.6], [0.1, 0.5, 0.85], [0.22, 0.72, 1], [0.5, 0.84, 1], [0.82, 0.9, 0.95], [1, 0.9, 0.85]].map(([s, a, e], i) => oval(8, q * W * a, -Ls * s, g * (th(Math.max(0.1, s * 0.6)) * 0.55 + 0.008 + 0.006 * Math.sin(i * 2 + ph)), (0.036 - 0.006 * s) * e, T * 0.42 * e)); as(mat, () => shell(m, S, rs, (j) => (j === 4 ? dk : mul(k, 0.93)), [k, pit])); }
    if (C.neck === 'lapel' || C.neck === 'shirt' || C.neck === 'hood' || C.neck === 'shawl') { const rs = [[0.018, 0.024, 0.45], [0.004, 0.04, 0.55], [-0.032, 0.054, 0.62], [-0.052, 0.042, 0.4]].map(([b, w, t]) => oval(10, 0, b * (C.neck === 'hood' ? 1.7 : 1), g * (th(0.05) * 0.62), w * Math.min(1, W / 0.15) * (C.neck === 'hood' ? 1.4 : 1), T * t * 0.6)); as(mat, () => shell(m, S, rs, () => (C.neck === 'shawl' ? mul(k, 0.92) : dk), [pit, dk])); }
    if (C.sash || C.belt) for (const q of [-1, 1]) as(mat, () => K.rbox(m, S.P(q * 0.03, -L * 0.62, g * (T * 1.04)), S.V(1, 0, 0), 0.013, S.V(0, 0, 1), 0.004, [0, 0, 1], L * 0.16, 0, o.k2 || dk));
  };

  // a pile of folded clothes, its rolled edges to the front (-y, or +y with back: true): layers of h9 each up to
  // height h; colors: one per layer, or one for all; top: what the top one shows (crew, shirt, none, waist)
  const folded = (m, name, cx, cy, z, hw, hd, h, colors, o = {}) => {
    const R = F.rng((o.seed | 0) * 4801 + 7), n = o.n || Math.max(1, Math.round(h / 0.034)), lh = h / n, g = o.back ? -1 : 1, list = Array.isArray(colors[0]) ? colors : [colors], X = [1, 0, 0];
    for (let i = 0; i < n; i++) {
      const k = list[Math.floor((i * list.length) / n) % list.length], dx = (R() - 0.5) * 0.012, sy = g * (R() * 0.008), z0 = z + i * lh, t = lh - (i < n - 1 ? 0.0004 : 0), w = hw - 0.002 - 0.004 * R(), yF = cy - g * hd + sy + (g > 0 ? 0 : 0), yB = cy + g * (hd - 0.004 - R() * 0.004), r = Math.min(t / 4, 0.01), f = (d, q) => [yF + g * d, z0 + t * q];
      // (its side view: two folds one on the other, rolled at the front, square at the back)
      const pr = [f(0.012, 0), f(0.002, 0.1), f(0, 0.24), f(0.002, 0.4), f(0.009, 0.5), f(0.003, 0.6), f(0.001, 0.76), f(0.003, 0.9), f(0.014, 1), [yB, z0 + t * 0.97], [yB + g * 0.003, z0 + t * 0.5], [yB, z0]], M = pr.length, cy9 = (yF + yB) / 2, cz9 = z0 + t / 2, kk = i % 2 && list.length === 1 ? mul(k, 0.95) : k; void r;
      const nr = pr.map((p, j) => { const a = pr[(j + M - 1) % M], b = pr[(j + 1) % M]; let q = [b[1] - a[1], -(b[0] - a[0])]; const l = Math.hypot(...q); q = [q[0] / l, q[1] / l]; if ((p[0] - cy9) * q[0] * 0.15 + (p[1] - cz9) * q[1] < 0) q = [-q[0], -q[1]]; return [0, q[0], q[1]]; });
      m.as(name, o.mat || 'cloth.jersey', () => { for (let j = 0; j < M; j++) { const e = (j + 1) % M, A = [cx + dx - w, ...pr[j]], B = [cx + dx + w, ...pr[j]], C2 = [cx + dx + w, ...pr[e]], D = [cx + dx - w, ...pr[e]], fn0 = K.unit(K.cross(K.sub(B, A), K.sub(C2, A))), mid = [0, (pr[j][0] + pr[e][0]) / 2 - cy9, (pr[j][1] + pr[e][1]) / 2 - cz9], fl = j === 8 || j === 11 ? [0, 0, j === 8 ? 1 : -1] : j > 8 ? [0, g, 0] : null, want = fl || K.unit(K.add(nr[j], nr[e])), fn = K.dot(fn0, want) < 0 ? fn0.map((v) => -v) : fn0, c = (q) => (fl || K.dot(q, fn) < 0.05 ? fn : q), kj = j === 3 || j === 4 ? mul(kk, 0.62) : kk; void mid; m.triUV(A, B, C2, fn, kj, c(nr[j]), c(nr[j]), c(nr[e])); m.triUV(A, C2, D, fn, kj, c(nr[j]), c(nr[e]), c(nr[e])); }
        for (const s of [-1, 1]) { const x = cx + dx + s * w, o9 = [x, cy9, cz9]; for (let j = 0; j < M; j++) { const e = (j + 1) % M; m.triUV(o9, [x, ...pr[j]], [x, ...pr[e]], [s, 0, 0], mul(kk, 0.9)); } } }, { joint: true });
      if (i === n - 1 && o.top !== 'none') {
        // the top one's neck, near the back of the pile, lying on it: thin and one with it
        const zt = z0 + t * 0.985, yn = cy + g * (hd * 0.42), up = 0.0012, flat = (pts, k9, dz) => m.as(name, o.mat || 'cloth.jersey', () => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]), q = ([a, b]) => [cx + dx + a, yn + g * b, zt + 0.0006 + dz]; pts.forEach((p, j) => m.triUV(q(c), q(p), q(pts[(j + 1) % pts.length]), [0, 0, 1], k9)); }, { joint: true, solid: false, sharp: true }), k2 = o.k2 || mul(k, 0.8), arc = (rx, ry, a0, a1, q) => Array.from({ length: q + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / q; return [rx * Math.cos(a), ry * Math.sin(a)]; });
        const t9 = o.top || 'crew'; if (t9 === 'crew') { flat(arc(0.062, 0.05, 0, 2 * PI, 14).slice(0, -1), k2, up); flat(arc(0.05, 0.038, 0, 2 * PI, 14).slice(0, -1), mul(k, 0.35), up + 0.0008); }
        else if (t9 === 'shirt') { flat(arc(0.05, 0.03, 0, 2 * PI, 12).slice(0, -1), mul(k, 0.4), up); for (const s of [-1, 1]) { const p = [[0.002, -0.03], [0.05, -0.06], [0.072, -0.01], [0.05, 0.034]].map(([a, b]) => [s * a, b]); flat(s > 0 ? p : p.reverse(), mul(k, 1.12), 0.005); } flat([[-0.011, -hd * 1.2], [0.011, -hd * 1.2], [0.011, -0.03], [-0.011, -0.03]], mul(k, 0.9), 0.0016); }
        else if (t9 === 'waist') { flat([[-hw * 0.8, 0.02], [hw * 0.8, 0.02], [hw * 0.8, 0.05], [-hw * 0.8, 0.05]], mul(k, 0.75), up); flat([[-hw * 0.5, -hd * 0.9], [-0.01, -hd * 0.9], [-0.01, -hd * 0.3], [-hw * 0.5, -hd * 0.3]], mul(k, 0.85), up); }
        if (o.print != null) flat(arc(0.045, 0.04, 0, 2 * PI, 12).slice(0, -1).map(([a, b]) => [a, b - hd * 0.85]), o.k3 || k2, up);
      }
    }
  };

  // what a shop's clothes are, by line: colors and cuts, worn together on one rack
  const LINES = {
    casual: { of: ['tee', 'shirt', 'plaid', 'hoodie', 'sweater', 'jeans', 'longtee', 'polo'], k: [0x2a3a5a, 0x3a3a3e, 0x8a8c90, 0xece6d8, 0x9a4a2c, 0x5a6034, 0x1e2a44, 0x6a2a3a, 0xd0a098, 0xb8b0a0, 0x3a6a8a] },
    women: { of: ['blouse', 'dress', 'cardigan', 'tank', 'skirt', 'dress'], k: [0xf0e8dc, 0xd8a898, 0x8aa8b4, 0x2e3e58, 0xc86a58, 0x9aa88a, 0xe0c080, 0x34343a, 0xb8a8c4] },
    work: { of: ['shirt', 'suit', 'trousers', 'shirt', 'dress', 'coat'], k: [0xf0eeea, 0x2a2c34, 0x3a4a6a, 0x8aa0b8, 0x6a6058, 0xc8b89a, 0x5a2a34] },
    outdoor: { of: ['jacket', 'puffer', 'plaid', 'hoodie', 'vest', 'slicker'], k: [0xc0582a, 0x3a5a3a, 0x24405a, 0xd8a030, 0x7a2a2a, 0x5a5e58, 0x2a2c30] },
  };
  const JEANS = [0x2a3a5a, 0x3a5272, 0x5a7898, 0x24262c, 0x1e2a44];
  // a rack's stock, run by run: n garments in a row as runs of one cut and color, sizes together
  const run = (line, n, R, o = {}) => { const S = LINES[line] || LINES.casual, out = [], of = S.of.filter((c) => (!o.drop || CUTS[c].L <= o.drop) && (!o.not || !o.not.includes(c))), list = of.length ? of : ['tee']; let last = null; while (out.length < n) { let cut = F.pick(list, R); if (cut === last) cut = F.pick(list, R); last = cut; const k = lin(CUTS[cut].denim ? F.pick(JEANS, R) : F.pick(S.k, R)), k2 = lin(F.pick([0xf0ece2, 0x2a2c34, 0xc8503a, 0xd8a83a, 0x3a5a7a], R)), pr = cut === 'tee' && R() < 0.6 ? 1 + Math.floor(R() * 6) : 0, q = 3 + Math.floor(R() * 4); for (let i = 0; i < q && out.length < n; i++) out.push({ cut, k, k2, print: pr, tag: R() < 0.4, seed: Math.floor(R() * 1e6) }); } return out; };

  // sheet(): a dust sheet over whatever stands under it. top(x, y) is the height of what is hidden; the cloth lies on it
  // softly, breaks over its edge and hangs to the floor in folds that deepen on the way down. Reaches 0.03 past its box.
  function sheet(m, hi, name, { x0, x1, y0, y1, top, k, seed = 0, soft = 0.07, round = 0.32 }) {
    const n = hi ? 104 : 20, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = (x1 - x0) / 2 - 0.035, b = (y1 - y0) / 2 - 0.035, r = Math.min(a, b) * round, per = 2 * (2 * (a - r) + 2 * (b - r)) + 2 * PI * r;
    const smoothTop = (x, y) => { let s = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) s += top(clamp(x + i * soft * 0.6, x0, x1), clamp(y + j * soft * 0.6, y0, y1)) * (3 - Math.abs(i)) * (3 - Math.abs(j)); return s / 81; };
    // (points evenly round a rounded box, each with its way out)
    const P = Array.from({ length: n }, (_, i) => { let d = ((i + 0.5) / n) * per; const q = [[a, -(b - r), 0, 1, 2 * (b - r)], [a - r, b, -1, 0, 2 * (a - r)], [-a, b - r, 0, -1, 2 * (b - r)], [-(a - r), -b, 1, 0, 2 * (a - r)]]; for (let e = 0; e < 4; e++) { const [px, py, ux, uy, l] = q[e], ox = uy, oy = -ux; if (d <= l) return [px + ux * d, py + uy * d, ox, oy, i]; d -= l; const c = (PI / 2) * r; if (d <= c) { const t = d / r + (e * PI) / 2, sx = [1, -1, -1, 1][e], sy = [1, 1, -1, -1][e]; return [sx * (a - r) + r * Math.cos(t), sy * (b - r) + r * Math.sin(t), Math.cos(t), Math.sin(t), i]; } d -= c; } return [a, -(b - r), 1, 0, i]; });
    const fold = (i) => { const t = (i / n) * per; return Math.sin(t * 19 + seed + Math.sin(t * 5) * 1.6) * 0.62 + Math.sin(t * 31 + seed * 2.3 + Math.sin(t * 7 + 1)) * 0.38; }, rings = [];
    for (const v of hi ? [0, 0.12, 0.3, 0.5, 0.7, 0.86] : [0, 0.86]) rings.push(P.map(([x, y, ox, oy, i]) => { const h = smoothTop(cx + x, cy + y) - 0.03, dn = 1 - v, o = 0.034 * dn + (hi ? 0.025 * fold(i) * Math.pow(dn, 0.7) : 0.006 * dn); return [cx + x + ox * o, cy + y + oy * o, h * v]; }));
    for (const t of hi ? [0.985, 0.95, 0.88, 0.78, 0.66, 0.54, 0.42, 0.3, 0.18, 0.07] : [0.95, 0.75, 0.58, 0.42, 0.28, 0.12]) rings.push(P.map(([x, y]) => { const u = cx + x * t, w = cy + y * t; return [u, w, smoothTop(u, w) - (t > 0.98 ? 0.012 : 0)]; }));
    F.homeTools(m, hi).loft(name, 'cloth.jersey', rings, k, { as: { solid: false } });
  }

  F.garments = { sheet, hang, drape, folded, run, CUTS, LINES };
})();
