// Soft things that look soft. The shapes upholstery and hanging cloth are built from have dead flat faces; this
// goes over a finished near mesh and fixes that by rule, so no piece needs its own:
//   plump  each big flat face of a cushion, arm or back is laid out anew and filled: it swells from its seams,
//          a few soft creases across it, a little darker where it meets the seam
//   hang   a towel, quilt or flag ripples, more toward its hem; everything drawn on it moves with it
// Which pieces: the two lists below. F.pleats is a curtain in one piece, for families that draw their own.
// Loads after js/furnish.js, before anything is built.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const F = G.MB.furnish, K = G.MB.meshkit;
  const CLOTH = /^cloth\.|^(fabric|leather|velvet|vinyl)$/;

  // plump: how much (1 is a sofa's cushion). not: parts of it that are taut or hard
  const PLUMP = {
    homesofa: { a: 1, not: /^(skirt|throw|pillow)/, skip: (s, part, n) => s.kind === 'futon' && part === 'back' && n[2] < 0 }, homechair: { a: 1, not: /^(skirt|throw|pillow)/ }, lounge: { a: 1 }, booth: { a: 0.6, up: 0, not: /^back\.panel/ }, banquette: { a: 0.6, up: 0 },
    gamefix: { a: 1, only: /^couch/ }, crewfix: { a: 0.42, only: /^(chair|recliner|seat|back|arm|cushion)/ }, clubfix: { a: 0.6, only: /^bench|^pad/ }, coffeetable: { a: 0.7 }, barberchair: { a: 0.7 }, shampoobowl: { a: 0.7 }, examtable: { a: 0.45, top: false },
    spafix: { a: 0.6 }, gymfix: { a: 0.5, only: /^(seat|back|pad)/ }, bed: { a: 0.7, not: /^pillow/ }, homebed: { a: 0.7, not: /^(mattress|pillow|sham|cushion)/ }, kidbed: { a: 0.6 }, oldward: { a: 0.6, only: /mattress|pillow|bed|blanket/ }, firefix: { a: 0.6, only: /mattress|cot|seat|cushion/ },
    bedgoods: { a: 0.6 }, boxfix: { a: 0.6, only: /^set\.sofa/ }, shoeshine: { a: 0.6 }, policefix: { a: 0.5, only: /seat|back|pad/ }, surplusfix: { a: 0.7, only: /^(pack|bed)/ }, homedesk: { a: 0.6 },
  };
  // (up: how much a seat's top swells, where its height is set to the millimeter)
  // hang: how far the hem swings, in meters. by: each part on its own (two towels), else all of it as one
  const HANG = {
    bathgoods: { a: 0.02, only: /^towel/, by: true, kinds: ['towelbar', 'towelring', 'towelrack'] }, quiltrack: { a: 0.034, l: 0.12, k: 8, only: /^quilt/, key: 'look', kinds: ['hung', 'ladder', 'chest', 'tiers'] },
    casegoods: { a: 0.018, only: /^quilt/, by: /^quilt\.\d+/, kinds: ['quiltrack'] }, bedgoods: { a: 0.018, only: /^(blanket|quilt|throw)/, by: true, kinds: ['blanketrack'] }, 
    sailfix: { a: 0.07, l: 0.24, k: 11, only: /sail|cloth/, kinds: ['drying'] }, oldward: { a: 0.02, l: 0.17, k: 16, only: /cloth|panel|curtain/, by: true, kinds: ['screen'] },
  };
  F.softLists = { PLUMP, HANG };
  const add3 = (a, b, c) => [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]];

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const pt = (m, t, i) => { const o = t * 9 + i * 3; return [m.pos[o], m.pos[o + 1], m.pos[o + 2]]; };

  // points in the plane into triangles (Delaunay, a point at a time)
  function delaunay(P) {
    const n = P.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const s = Math.max(x1 - x0, y1 - y0) * 20, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, V = P.concat([[cx - s, cy - s * 0.6], [cx + s, cy - s * 0.6], [cx, cy + s]]);
    const mk = (a, b, c) => { const [ax, ay] = V[a], bx = V[b][0] - ax, by = V[b][1] - ay, qx = V[c][0] - ax, qy = V[c][1] - ay, d = 2 * (bx * qy - by * qx), b2 = bx * bx + by * by, c2 = qx * qx + qy * qy, ux = (qy * b2 - by * c2) / d, uy = (bx * c2 - qx * b2) / d; return [a, b, c, ax + ux, ay + uy, ux * ux + uy * uy]; };
    let T = [mk(n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) {
      const [x, y] = V[i], keep = [], E = new Map();
      for (const t of T) { const dx = x - t[3], dy = y - t[4]; if (dx * dx + dy * dy < t[5] * (1 + 1e-12)) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = b * 4096 + a; if (E.has(k)) E.delete(k); else E.set(a * 4096 + b, [a, b]); } else keep.push(t); }
      for (const [a, b] of E.values()) { const c = (V[b][0] - V[a][0]) * (y - V[a][1]) - (V[b][1] - V[a][1]) * (x - V[a][0]); if (Math.abs(c) > 1e-13) keep.push(mk(a, b, i)); }
      T = keep;
    }
    return T.filter((t) => t[0] < n && t[1] < n && t[2] < n);
  }

  const gone = (m, dead) => { for (const [k, w] of [['pos', 9], ['nrm', 9], ['col', 9], ['grn', 9], ['uv', 6], ['mats', 1], ['parts', 1]]) { const A = m[k], n = dead.length; if (!A || !A.length) continue; let o = 0; for (let t = 0; t < n; t++) if (!dead[t]) { if (o !== t) for (let i = 0; i < w; i++) A[o * w + i] = A[t * w + i]; o++; } A.length = o * w; } };

  function plump(m, R, seed, spec) {
    const N = m.count, fn = new Array(N), on = [];
    for (let t = 0; t < N; t++) { if (!CLOTH.test(m.mats[t]) || (R.not && R.not.test(m.parts[t])) || (R.only && !R.only.test(m.parts[t]))) continue; const a = pt(m, t, 0), c = cross(sub(pt(m, t, 1), a), sub(pt(m, t, 2), a)), l = Math.hypot(...c); if (l < 2e-8) continue; fn[t] = [c[0] / l, c[1] / l, c[2] / l, l / 2]; on.push(t); }
    const E = new Map(), K3 = new Array(N), VI = new Map(), PI = new Map(), vid = (t, i) => { let p = PI.get(m.parts[t]); if (p === undefined) PI.set(m.parts[t], (p = PI.size)); const o = t * 9 + i * 3, a = Math.round(m.pos[o] * 1e4 + 0.013) + 1e5, b = Math.round(m.pos[o + 1] * 1e4 + 0.013) + 1e5, c = Math.round(m.pos[o + 2] * 1e4 + 0.013) + 1e5, q = a * 262144 + b; let A = VI.get(q); if (!A) VI.set(q, (A = new Map())); const w = c * 512 + p; let v = A.get(w); if (v === undefined) A.set(w, (v = VN++)); return v; }; let VN = 0; const ek = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
    for (const t of on) { const k = (K3[t] = [vid(t, 0), vid(t, 1), vid(t, 2)]); for (let i = 0; i < 3; i++) { const e = ek(k[i], k[(i + 1) % 3]), L = E.get(e); if (L) L.push(t); else E.set(e, [t]); } }
    const ALL = [...m.parts.reduce((M, p, t) => { let b = M.get(p); if (!b) M.set(p, (b = { part: p, lo: [9, 9, 9], hi: [-9, -9, -9] })); for (let i = 0; i < 9; i++) { const v = m.pos[t * 9 + i], q = i % 3; if (v < b.lo[q]) b.lo[q] = v; if (v > b.hi[q]) b.hi[q] = v; } return M; }, new Map()).values()], BT = ALL.filter((b) => /button|tuft/.test(b.part) && b.hi.every((v, q) => v - b.lo[q] < 0.05)).map((b) => b.hi.map((v, q) => (v + b.lo[q]) / 2)), BX = ALL.filter((b) => !/button|tuft|piping|welt|trim/.test(b.part));
    const seen = new Uint8Array(N), dead = new Uint8Array(N), add = [];
    for (const t0 of on) {
      if (seen[t0]) continue; seen[t0] = 1; let n = fn[t0]; const S = [t0], p0 = pt(m, t0, 0), c0 = t0 * 9; let area = 0;
      for (let q = 0; q < S.length; q++) { const t = S[q], k = K3[t]; area += fn[t][3]; for (let i = 0; i < 3; i++) { const L = E.get(ek(k[i], k[(i + 1) % 3])); if (L.length !== 2) continue; const u = L[0] === t ? L[1] : L[0]; if (seen[u] || dot(fn[u], fn[t]) < 0.978 || dot(fn[u], n) < 0.93 || m.mats[u] !== m.mats[t0] || Math.abs(m.col[u * 9] - m.col[c0]) + Math.abs(m.col[u * 9 + 1] - m.col[c0 + 1]) > 1e-4) continue; seen[u] = 1; S.push(u); } }
      if (area < 0.018 || n[1] < -0.7 || (R.top === false && n[1] > 0.7) || (R.skip && R.skip(spec, m.parts[t0], n))) continue; // (small, or its underside)
      const crowned = S.some((t) => dot(fn[t], n) < 0.99995); if (crowned) { n = unit(S.reduce((a, t) => [0, 1, 2].map((i) => a[i] + fn[t][i] * fn[t][3]), [0, 0, 0])); area = S.reduce((a, t) => a + fn[t][3] * dot(fn[t], n), 0); }
      // its outline: the edges only one of its triangles has, end to end
      const D = new Map(); for (const t of S) { const k = K3[t]; for (let i = 0; i < 3; i++) { const a = k[i], b = k[(i + 1) % 3]; if (D.has(b * 1048576 + a)) D.delete(b * 1048576 + a); else D.set(a * 1048576 + b, [a, b, pt(m, t, i)]); } }
      const nx = new Map(); let ok = true; for (const [a, b, p] of D.values()) { if (nx.has(a)) ok = false; nx.set(a, [b, p]); } const rim = new Map(); if (crowned) for (const t of S) { const k = K3[t]; for (let i = 0; i < 3; i++) rim.set(k[i], [m.nrm[t * 9 + i * 3], m.nrm[t * 9 + i * 3 + 1], m.nrm[t * 9 + i * 3 + 2]]); } if (!ok || nx.size < 3 || nx.size > 160) continue;
      const loop = [], ids = []; { const s = nx.keys().next().value; let k = s; do { const v = nx.get(k); if (!v) { ok = false; break; } loop.push(v[1]); ids.push(k); k = v[0]; } while (k !== s && loop.length <= nx.size); } if (!ok || loop.length !== nx.size) continue;
      const U = unit(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([0, 0, 1], n)), V = cross(n, U), B = loop.map((p) => { const d = sub(p, p0); return [dot(d, U), dot(d, V)]; });
      const NB = B.length, SX = new Float64Array(NB * 5); for (let i = 0; i < NB; i++) { const [ax, ay] = B[i], [bx, by] = B[(i + 1) % NB], ex = bx - ax, ey = by - ay; SX.set([ax, ay, ex, ey, 1 / (ex * ex + ey * ey || 1)], i * 5); }
      const dist = (x, y) => { let d = 1e9; for (let i = 0; i < NB * 5; i += 5) { const px = x - SX[i], py = y - SX[i + 1], ex = SX[i + 2], ey = SX[i + 3]; let f = (px * ex + py * ey) * SX[i + 4]; f = f < 0 ? 0 : f > 1 ? 1 : f; const u = px - ex * f, v = py - ey * f, q = u * u + v * v; if (q < d) d = q; } return Math.sqrt(d); };
      const inside = (x, y) => { let c = false; for (let i = 0, j = B.length - 1; i < B.length; j = i++) if (B[i][1] > y !== B[j][1] > y && x < ((B[j][0] - B[i][0]) * (y - B[i][1])) / (B[j][1] - B[i][1]) + B[i][0]) c = !c; return c; };
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of B) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const sh = Math.min(x1 - x0, y1 - y0); if (sh < 0.1) continue; const g = Math.max(0.055, Math.min(0.14, Math.sqrt(area) / 6.5, sh / 2.6)), cols = Math.max(2, Math.round((x1 - x0) / g)), rows = Math.max(2, Math.round((y1 - y0) / g)), P = B.slice(), tuft = crowned ? [] : BT.map((b) => { const d = sub(b, p0); return [dot(d, U), dot(d, V), dot(d, n)]; }).filter((d) => Math.abs(d[2]) < 0.03 && inside(d[0], d[1]) && dist(d[0], d[1]) > 0.012); let deep = 0; for (const d of tuft) P.push([d[0], d[1]]);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = x0 + ((i + 0.5 + (j % 2 ? 0.13 : -0.13)) * (x1 - x0)) / cols, y = y0 + ((j + 0.5) * (y1 - y0)) / rows; if (!inside(x, y)) continue; const d = dist(x, y); if (d < g * 0.32 || tuft.some((q) => Math.hypot(q[0] - x, q[1] - y) < g * 0.35)) continue; deep = Math.max(deep, d); P.push([x, y]); }
      if (P.length < B.length + 2 || deep < 0.02) continue;
      const T = delaunay(P).filter(([a, b, c]) => { const ar = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); return Math.abs(ar) > 4e-8 && inside((P[a][0] + P[b][0] + P[c][0]) / 3, (P[a][1] + P[b][1] + P[c][1]) / 3); });
      // (whole and watertight, or the face stays as it was)
      let sum = 0; const Q = new Set(); for (const [a, b, c] of T) { sum += Math.abs((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])) / 2; for (const [i, j] of [[a, b], [b, c], [c, a]]) Q.add(Math.min(i, j) + ',' + Math.max(i, j)); }
      if (Math.abs(sum - area) > area * 1e-4 || B.some((_, i) => { const j = (i + 1) % B.length; return !Q.has(Math.min(i, j) + ',' + Math.max(i, j)); })) continue;
      const TR = crowned ? S.map((t) => [0, 1, 2].map((i) => { const d = sub(pt(m, t, i), p0); return [dot(d, U), dot(d, V), dot(d, n)]; })) : null;
      const base = (x, y) => { if (!TR) return 0; let best = -1e9, z = 0; for (const [a, b, c] of TR) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(d) < 1e-10) continue; const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, q = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d, e = Math.min(s, q, 1 - s - q); if (e > best) { best = e; z = a[2] + s * (b[2] - a[2]) + q * (c[2] - a[2]); if (e >= 0) break; } } return z; };
      const spot = (x, y, z) => [0, 1, 2].map((q) => p0[q] + U[q] * x + V[q] * y + n[q] * z), zb = P.map(([x, y]) => base(x, y)), hid = P.map(([x, y], i) => { if (i < B.length) return false; const A = spot(x, y, zb[i] - 0.012), Z = spot(x, y, zb[i] + 0.014), into = (w, b) => w[0] > b.lo[0] + 0.001 && w[0] < b.hi[0] - 0.001 && w[1] > b.lo[1] + 0.001 && w[1] < b.hi[1] - 0.001 && w[2] > b.lo[2] + 0.001 && w[2] < b.hi[2] - 0.001; for (const b of BX) if (b.part !== m.parts[t0] && (into(A, b) || into(Z, b))) return true; return false; });
      if (hid.filter(Boolean).length > (P.length - B.length) * 0.5) continue; // (another part lies against it)
      const up = n[1] > 0.7, amp = crowned ? 0 : R.a * (up && R.up !== undefined ? R.up : 1) * Math.min(up ? 0.008 : 0.011, deep * 0.08), W = Math.min(deep, 0.17), f1 = seed * 0.7 + p0[0] * 5 + p0[1] * 3, cr = R.a * (m.mats[t0] === 'leather' ? 0.0026 : 0.002) * (crowned ? 1.5 : 1);
      const h = (x, y) => { const e = 1 - Math.min(1, dist(x, y) / W), f = 1 - e * e; let pull = 1; for (const [u, v] of tuft) { const q = Math.hypot(x - u, y - v); if (q < 0.085) { const s = q / 0.085; pull = Math.min(pull, s * s * (3 - 2 * s)); } } return f * (pull - 1) * 0.0012 + f * pull * (amp + cr * (Math.sin(x * 19 + y * 9 + f1 + 1.4 * Math.sin(y * 11 + f1)) + 0.7 * Math.sin(y * 23 - x * 12 + f1 * 2))); };
      const o = t0 * 9, a2 = B.length, uvAt = (() => { let b = t0; for (const t of S) if (fn[t][3] > fn[b][3]) b = t; const q = [0, 1, 2].map((i) => { const d = sub(pt(m, b, i), p0); return [dot(d, U), dot(d, V), m.uv[b * 6 + i * 2], m.uv[b * 6 + i * 2 + 1]]; }), dt = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); return (x, y) => { const s = ((x - q[0][0]) * (q[2][1] - q[0][1]) - (y - q[0][1]) * (q[2][0] - q[0][0])) / dt, r = ((q[1][0] - q[0][0]) * (y - q[0][1]) - (q[1][1] - q[0][1]) * (x - q[0][0])) / dt; return [q[0][2] + s * (q[1][2] - q[0][2]) + r * (q[2][2] - q[0][2]), q[0][3] + s * (q[1][3] - q[0][3]) + r * (q[2][3] - q[0][3])]; }; })();
      const Y = P.map(([x, y], i) => { if (i < a2) return { p: loop[i], n: (crowned && rim.get(ids[i])) || [n[0], n[1], n[2]], s: 0.86, uv: uvAt(x, y) }; const e = crowned ? 0.03 : 0.004, hh = hid[i] ? () => 0 : h, z = zb[i] + hh(x, y), g2 = (f, w) => [(f(x + w, y) - f(x - w, y)) / (2 * w), (f(x, y + w) - f(x, y - w)) / (2 * w)], [ax, ay] = g2(hh, 0.004), [bx, by] = crowned ? g2(base, e) : [0, 0], dx = ax + bx, dy = ay + by; return { p: [0, 1, 2].map((q) => p0[q] + U[q] * x + V[q] * y + n[q] * z), n: unit([0, 1, 2].map((q) => n[q] - U[q] * dx - V[q] * dy)), s: 1, uv: uvAt(x, y) }; });
      for (const t of S) dead[t] = 1;
      add.push({ T: T.map(([a, b, c]) => ((P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]) > 0 ? [a, b, c] : [a, c, b])), Y, k: [m.col[o], m.col[o + 1], m.col[o + 2]], g: [m.grn[o], m.grn[o + 1], m.grn[o + 2]], mat: m.mats[t0], part: m.parts[t0] });
    }
    if (!add.length) return; gone(m, dead);
    for (const A of add) for (const t of A.T) { for (const i of t) { const v = A.Y[i]; m.pos.push(...v.p); m.nrm.push(...v.n); m.col.push(A.k[0] * v.s, A.k[1] * v.s, A.k[2] * v.s); m.grn.push(...A.g); m.uv.push(...v.uv); } m.mats.push(A.mat); m.parts.push(A.part); }
  }

  // every edge longer than L cut in half, again and again, the same from both sides
  function finer(m, on, L) {
    for (let pass = 0; pass < 6; pass++) {
      const N = m.count, dead = new Uint8Array(N), mid = [['pos', 3], ['nrm', 3], ['col', 3], ['grn', 3], ['uv', 2]]; let any = false;
      for (let t = 0; t < N; t++) {
        if (!on(t)) continue; const P = [0, 1, 2].map((i) => pt(m, t, i)), cut = [0, 1, 2].map((i) => Math.hypot(...sub(P[i], P[(i + 1) % 3])) > L); const c = cut.filter(Boolean).length; if (!c) continue; any = true; dead[t] = 1;
        const get = (i) => mid.map(([k, w]) => m[k].slice((t * 3 + i) * w, (t * 3 + i + 1) * w)), A = [0, 1, 2].map(get), M = [0, 1, 2].map((i) => A[i].map((v, q) => v.map((x, j) => (x + A[(i + 1) % 3][q][j]) / 2)));
        const put = (...v) => { for (const a of v) mid.forEach(([k], q) => m[k].push(...a[q])); m.mats.push(m.mats[t]); m.parts.push(m.parts[t]); };
        if (c === 3) { put(A[0], M[0], M[2]); put(M[0], A[1], M[1]); put(M[2], M[1], A[2]); put(M[0], M[1], M[2]); }
        else if (c === 1) { const i = cut.indexOf(true); put(A[i], M[i], A[(i + 2) % 3]); put(M[i], A[(i + 1) % 3], A[(i + 2) % 3]); }
        else { const i = cut.indexOf(false), a = A[i], b = A[(i + 1) % 3], d = A[(i + 2) % 3], p = M[(i + 1) % 3], q = M[(i + 2) % 3]; put(d, q, p); put(a, b, p); put(a, p, q); }
      }
      if (!any) return; const D = new Uint8Array(m.count); D.set(dead); gone(m, D);
    }
  }
  function hang(m, R, seed) {
    const on = (t) => R.only.test(m.parts[t]), groups = new Map(), id = (p) => (R.by === true ? p : R.by ? (p.match(R.by) || [p])[0] : 'all'); finer(m, on, R.l || 0.09);
    for (let t = 0; t < m.count; t++) if (on(t)) { const k = id(m.parts[t]); let g = groups.get(k); if (!g) groups.set(k, (g = { T: [], lo: 1e9, hi: -1e9, i: groups.size })); g.T.push(t); for (let i = 0; i < 3; i++) { const y = m.pos[t * 9 + i * 3 + 1]; g.lo = Math.min(g.lo, y); g.hi = Math.max(g.hi, y); } }
    for (const g of groups.values()) {
      const H = g.hi - g.lo || 1, f = seed * 0.9 + g.i * 2.1, w = (x, y) => { const t = Math.max(0, (g.hi - y) / H); return R.a * Math.pow(t, 0.8) * (0.5 + 0.34 * Math.sin(x * (R.k || 26) + f + (R.k ? 0.4 * Math.sin(y * 3 + f) : 0.9 * Math.sin(y * 5 + f))) + (R.k ? 0 : 0.16) * Math.sin(x * 57 + f * 2 + y * 6)); };
      const C = new Map(), at = (x, y) => { const k = Math.round(x * 1e5) * 4194304 + Math.round(y * 1e5); let v = C.get(k); if (!v) { const e = 0.003, z = w(x, y); C.set(k, (v = [z, (w(x + e, y) - z) / e, (w(x, y + e) - z) / e])); } return v; };
      for (const t of g.T) for (let i = 0; i < 3; i++) { const o = t * 9 + i * 3, x = m.pos[o], y = m.pos[o + 1], [dz, wx, wy] = at(x, y), nz = m.nrm[o + 2], q = unit([m.nrm[o] - nz * wx, m.nrm[o + 1] - nz * wy, nz]); m.pos[o + 2] += dz; m.nrm[o] = q[0]; m.nrm[o + 1] = q[1]; m.nrm[o + 2] = q[2]; }
    }
  }

  // backs: what people see who walk behind a piece (tests/plain-check.mjs judges it). Its widest bare stretches of flat
  // back, clear of whatever hangs there, get one of:
  //   panel  rails and stiles, a bay about every 60 cm      doors  a counter's staff side: framed doors, pulls, a kick plate
  //   vent   louvers over a service plate, its screws       boards battens under two rails (crates, sheds, sets)
  //   cloth  upholstery: welted seams, a kick rail
  // { as: which, min: the least width and height worth dressing, k: how dark its trim is }
  const BACKS = {
    booth: { as: 'cloth' }, 'popfix:halfwall': { as: 'panel' }, 'museumfix:crates': { as: 'boards' }, 'museumfix:audio': { as: 'vent' }, 'navyfix:watchrow': { as: 'panel' },
    'jazzfix:piano': { as: 'panel' }, 'jazzfix:listen': { as: 'doors', min: [0.5, 0.5] }, 'kitchen:prepfridge': { as: 'vent' }, 'policefix:console': { as: 'panel' }, 'squadfix:guns': { as: 'panel' }, 'station:steam': { as: 'doors' }, 'dollhouse:townhouse': { as: 'panel' },
    // (counters: the staff side; cold and powered things: a service panel; cases, walls and stands: panels; props and signs: battens)
    'banquet:bar': { as: 'doors', min: [0.4, 0.4] }, 'boxfix:bar': { as: 'doors', min: [0.4, 0.4] }, 'cafefix:pickup': { as: 'doors', min: [0.4, 0.4] }, 'cafefix:till': { as: 'doors', min: [0.4, 0.4] }, 'cellfix:booking': { as: 'doors', min: [0.4, 0.4] }, 'checkout:checkstand': { as: 'doors', min: [0.4, 0.4] }, 'checkstand:slab': { as: 'panel', min: [0.4, 0.4] }, 'costumefix:desk': { as: 'doors', min: [0.4, 0.4] }, 'gamefix:handheld': { as: 'doors', min: [0.4, 0.4] }, 'gamefix:rare': { as: 'doors', min: [0.4, 0.4] }, 'golffix:counter': { as: 'doors', min: [0.4, 0.4] }, 'gymfix:serve': { as: 'doors', min: [0.4, 0.4] }, 'jokefix:counter': { as: 'doors', min: [0.4, 0.4] }, 'magicfix:counter': { as: 'doors', min: [0.4, 0.4] }, 'market:rawbar': { as: 'doors', min: [0.4, 0.4] }, 'market:rawboards': { as: 'doors', min: [0.4, 0.4] }, 'market:rawmarble': { as: 'doors', min: [0.4, 0.4] }, 'market:rawtile': { as: 'doors', min: [0.4, 0.4] }, 'museumfix:admit': { as: 'doors', min: [0.4, 0.4] }, 'navyfix:issue': { as: 'doors', min: [0.4, 0.4] }, 'pachinko:prize': { as: 'doors', min: [0.4, 0.4] }, 'phonefix:repairbar': { as: 'doors', min: [0.4, 0.4] }, 'policefix:drop': { as: 'vent' }, 'policefix:front': { as: 'doors', min: [0.4, 0.4] }, 'popfix:case': { as: 'doors', min: [0.4, 0.4] }, 'rangefix:rounds': { as: 'panel', min: [0.3, 0.2] }, 'sodafountain:chrome': { as: 'doors', min: [0.4, 0.4] }, 'sodafountain:tile': { as: 'doors', min: [0.4, 0.4] }, 'sportgear:hirecounter': { as: 'doors', min: [0.4, 0.4] }, 'sportgear:sharpcounter': { as: 'doors', min: [0.4, 0.4] }, 'sportgear:teamcounter': { as: 'doors', min: [0.4, 0.4] }, 'surplusfix:knives': { as: 'doors', min: [0.4, 0.4] }, 'tastingbar:tiled': { as: 'doors', min: [0.4, 0.4] }, 'tellerline:arcade': { as: 'doors', min: [0.4, 0.4] }, 'tellerline:cage': { as: 'doors', min: [0.4, 0.4] }, 'tellerline:glass': { as: 'doors', min: [0.4, 0.4] }, 'tellerline:open': { as: 'doors', min: [0.4, 0.4] }, 'showfront:ticket': { as: 'doors', min: [0.4, 0.4] }, 'gamecase:cards': { as: 'doors', min: [0.4, 0.4] }, 'gamecase:dice': { as: 'doors', min: [0.4, 0.4] }, 'comicfix:bin': { as: 'doors', min: [0.4, 0.4] },
    'cooler:chest': { as: 'vent' }, 'cooler:dipping': { as: 'vent' }, 'dipping:curved': { as: 'vent' }, 'dipping:square': { as: 'vent' }, 'dipping:striped': { as: 'vent' }, 'serverfix:racks': { as: 'vent' }, 'arcadecab:table': { as: 'vent' }, 'arcadecab:upright': { as: 'vent' }, 'forecourt:air': { as: 'vent' }, 'forecourt:vacuum': { as: 'vent' }, 'forecourt:kerosene': { as: 'vent' }, 'plantfix:boiler': { as: 'vent' }, 'artshelf:canvases': { as: 'panel' }, 'arcade:driving': { as: 'vent' }, 'arcade:rhythm': { as: 'vent' }, 'arcade:pinball': { as: 'vent' }, 'arcade:pusher': { as: 'vent' }, 'arcade:jukebox': { as: 'vent' }, 'arcade:purikura': { as: 'panel' }, 'arcade:crane': { as: 'vent' }, 'arcadecab:wide': { as: 'vent' }, 'laundry:drycleaner': { as: 'vent' },
    'booktable:cabinet': { as: 'panel' }, 'groomtable:cabinet': { as: 'panel' }, 'museumfix:floorplan': { as: 'panel' }, 'navyfix:chartglow': { as: 'panel' }, 'pharmacy:medcounter': { as: 'panel' }, 'photofix:zoetrope': { as: 'panel' }, 'photofix:booth': { as: 'vent' }, 'artpanel:posts': { as: 'panel' }, 'artpanel:slab': { as: 'panel' }, 'magicfix:cabinet': { as: 'panel' }, 'showcase:tower': { as: 'panel' }, 'reception:boards': { as: 'panel' }, 'reception:panelled': { as: 'panel' }, 'showgear:host': { as: 'panel' }, 'museumfix:pedestal': { as: 'panel' }, 'artfix:bust': { as: 'panel' }, 'artfix:cat': { as: 'panel' }, 'pavertable:steps': { as: 'doors' }, 'bayshelf:lockup': { as: 'panel' },
    'printrack:tiers': { as: 'panel' }, 'cardfix:packbar': { as: 'doors', min: [0.4, 0.4] },
    'jokefix:cutout': { as: 'boards' }, 'carvedsigns:posts': { as: 'boards' }, 'bigsigns:leaning': { as: 'boards' },
  };
  F.softLists.BACKS = BACKS;
  const dressBack = (m, o) => {
    // the flat faces that look straight back, by the plane they lie in (in map space: x right, y back, z up)
    const C = 0.02, PL = new Map(), lo = [9, 9, 9], hi = [-9, -9, -9], at = (t, i) => [m.pos[t * 9 + i * 3], -m.pos[t * 9 + i * 3 + 2], m.pos[t * 9 + i * 3 + 1]], n0 = m.count;
    const T = []; for (let t = 0; t < n0; t++) { const p = [at(t, 0), at(t, 1), at(t, 2)]; T.push(p); for (const v of p) for (let i = 0; i < 3; i++) { if (v[i] < lo[i]) lo[i] = v[i]; if (v[i] > hi[i]) hi[i] = v[i]; } }
    for (let t = 0; t < n0; t++) { if (/^(glass|voile|mirror|screen|lamp|print)/.test(m.mats[t]) || -m.nrm[t * 9 + 2] < 0.995 || Math.max(...T[t].map((v) => v[1])) - Math.min(...T[t].map((v) => v[1])) > 0.0004) continue; const k = m.parts[t] + '|' + m.mats[t] + '|' + Math.round(T[t][0][1] * 2000); let g = PL.get(k); if (!g) PL.set(k, (g = { y: T[t][0][1], part: m.parts[t], mat: m.mats[t], t: [], area: 0 })); g.t.push(t); const [a, b, c] = T[t]; g.area += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / 2; }
    const W = Math.ceil((hi[0] - lo[0]) / C), H = Math.ceil((hi[2] - lo[2]) / C), in3 = (p, x, z) => { const s = (i, j) => (p[j][0] - p[i][0]) * (z - p[i][2]) - (p[j][2] - p[i][2]) * (x - p[i][0]), a = s(0, 1), b = s(1, 2), c = s(2, 0); return (a >= -1e-9 && b >= -1e-9 && c >= -1e-9) || (a <= 1e-9 && b <= 1e-9 && c <= 1e-9); };
    // (each triangle's cells, how far back it reaches and whether it is too small to test cell by cell: worked out once, asked for every plane)
    const R4 = new Int32Array(n0 * 4), far = new Float64Array(n0), whole = new Uint8Array(n0); for (let t = 0; t < n0; t++) { const [p, q, r] = T[t], a = Math.min(p[0], q[0], r[0]), b = Math.max(p[0], q[0], r[0]), c = Math.min(p[2], q[2], r[2]), d = Math.max(p[2], q[2], r[2]); far[t] = Math.max(p[1], q[1], r[1]); whole[t] = b - a < C * 2 || d - c < C * 2 || (b - a) * (d - c) < 0.004 ? 1 : 0; R4[t * 4] = Math.max(0, Math.floor((a - lo[0]) / C)); R4[t * 4 + 1] = Math.min(W - 1, Math.floor((b - lo[0]) / C)); R4[t * 4 + 2] = Math.max(0, Math.floor((c - lo[2]) / C)); R4[t * 4 + 3] = Math.min(H - 1, Math.floor((d - lo[2]) / C)); }
    const mark = (free, t, v, all) => { const x0 = R4[t * 4], x1 = R4[t * 4 + 1], z1 = R4[t * 4 + 3]; for (let z = R4[t * 4 + 2]; z <= z1; z++) for (let x = x0; x <= x1; x++) if (free[z * W + x] !== v && (all || in3(T[t], lo[0] + (x + 0.5) * C, lo[2] + (z + 0.5) * C))) free[z * W + x] = v; };
    const [mw, mh] = o.min || [0.34, 0.26], jobs = [];
    for (const g of [...PL.values()].filter((q) => q.area > mw * mh * 0.8).sort((a, b) => b.area - a.area).slice(0, 8)) {
      const free = new Uint8Array(W * H); for (const t of g.t) mark(free, t, 1, false);
      for (let t = 0; t < n0; t++) if (far[t] >= g.y + 0.0006) mark(free, t, 0, whole[t]);
      // its widest clear oblongs, one after the other
      for (let r = 0; r < 4; r++) {
        const up = new Int32Array(W); let best = null; for (let z = 0; z < H; z++) { const st = []; for (let x = 0; x <= W; x++) { if (x < W) up[x] = free[z * W + x] ? up[x] + 1 : 0; const h = x < W ? up[x] : 0; let s = x; while (st.length && st[st.length - 1][1] >= h) { const [x2, h2] = st.pop(), w = x - x2; if (h2 * C >= mh && w * C >= mw && (!best || w * h2 > best.a)) best = { a: w * h2, x: x2, w, z: z - h2 + 1, h: h2 }; s = x2; } if (h) st.push([s, h]); } }
        if (!best) break; for (let z = best.z; z < best.z + best.h; z++) for (let x = best.x; x < best.x + best.w; x++) free[z * W + x] = 0;
        // (the cells are 2 cm: stay clear of what is beside it, and inside the face's own edge)
        const a = lo[0] + best.x * C + 0.012, b = lo[0] + (best.x + best.w) * C - 0.012, e = lo[2] + best.z * C + 0.012, f = lo[2] + (best.z + best.h) * C - 0.012, t = g.t[0]; jobs.push({ a, b, e, f, y: g.y, mat: g.mat, part: g.part, k: [m.col[t * 9], m.col[t * 9 + 1], m.col[t * 9 + 2]] });
      }
    }
    for (const j of jobs) { const c = o.as === 'vent' ? Math.max(1, Math.round((j.b - j.a) / 0.85)) : 1, w = (j.b - j.a) / c; for (let i = 0; i < c; i++) back1(m, o, Object.assign({}, j, { a: j.a + i * w + (i ? 0.003 : 0), b: j.a + (i + 1) * w - (i < c - 1 ? 0.003 : 0) })); } // (a long service side: a panel a bay)
  };
  const back1 = (m, o, { a, b, e, f, y, mat, part, k }) => {
    const wood = /^(oak|walnut|maple|cherry|pine|beech|hinoki)$/.test(mat), lum = (k[0] + k[1] + k[2]) / 3, q = o.k || (lum < 0.02 ? 2.6 : lum < 0.07 ? 0.42 : 0.68), kt = k.map((v) => Math.min(1, v * q + (lum < 0.02 ? 0.012 : 0))), W = b - a, H = f - e, nm = 'back', steel = [0.62, 0.64, 0.66];
    const put = (n, mt, x0, x1, z0, z1, d, kk, d0 = -0.0006) => { if (x1 - x0 < 0.0035 || z1 - z0 < 0.0035) return; const L = Math.max(x1 - x0, z1 - z0), cut = Math.ceil(L / (180 * Math.min(d - d0, x1 - x0, z1 - z0))); if (cut > 1) { /* (a long thin strip in lengths, so it makes no slivers) */ const w = x1 - x0 > z1 - z0; for (let i = 0; i < cut; i++) w ? put(n, mt, x0 + (L * i) / cut, x0 + (L * (i + 1)) / cut, z0, z1, d, kk, d0) : put(n, mt, x0, x1, z0 + (L * i) / cut, z0 + (L * (i + 1)) / cut, d, kk, d0); return; } const box = () => K.rbox(m, [(x0 + x1) / 2, y + (d + d0) / 2, (z0 + z1) / 2], [1, 0, 0], (x1 - x0) / 2, [0, 1, 0], (d - d0) / 2, [0, 0, 1], (z1 - z0) / 2, 0, kk); m.as(nm + '.' + n, mt, () => (wood && mt === mat ? K.wood(m, x1 - x0 > z1 - z0 ? [1, 0, 0] : [0, 0, 1], box) : box()), { joint: true, sharp: true }); };
    const turned = (n, mt, x, z, pts, kk, s) => F.kitTools(m, true).lathe(nm + '.' + n, mt, [x, y, z], [0, 1, 0], pts, s, kk);
    const frame = (n, x0, x1, z0, z1, t, d, kk = kt, mt = mat) => F.rim((p, r, g, h) => put(n, mt, p, r, g, h, d, kk), x0, x1, z0, z1, t);
    const bays = (w, fn) => { const c = Math.max(1, Math.round(W / w)), s = W / c; for (let i = 0; i < c; i++) fn(a + i * s, a + (i + 1) * s, i, c); };
    void part;
    if (o.as === 'cloth') { // (a welt round it and down every seam, a rail to take the kicks)
      put('kick', 'powder', a, b, e, e + Math.min(0.1, H * 0.2), 0.0055, [0.03, 0.03, 0.032]); const z = e + Math.min(0.1, H * 0.2) + 0.012; for (const zz of [z, f - 0.008]) put('welt', mat, a, b, zz, zz + 0.008, 0.0052, kt); bays(0.5, (p, r, i) => { if (i) put('welt', mat, p - 0.004, p + 0.004, z + 0.0084, f - 0.0084, 0.005, kt); }); return;
    }
    if (o.as === 'boards') { const t = Math.min(0.085, H * 0.16); for (const z of [e, f - t]) put('batten', mat, a, b, z, z + t, 0.018, kt); const c = Math.max(1, Math.round(W / 0.55)); for (let i = 0; i <= c; i++) { const x = Math.min(b - 0.075, Math.max(a, a + (W * i) / c - 0.0375)); put('batten', mat, x, x + 0.075, e + t + 0.0005, f - t - 0.0005, 0.0175, kt); } return; }
    if (o.as === 'vent') { // (a service panel: louvers above, a plate with its number and a switched outlet below)
      frame('trim', a, b, e, f, 0.018, 0.0052); const t = 0.03, zv = f - t - Math.min(0.34, H * 0.42), g = kt.map((v) => v * 0.45), x0 = a + t, x1 = b - t; for (let z = zv; z < f - t - 0.01; z += 0.024) put('louver', 'powder', x0, x1, z, z + 0.011, 0.0068, g); for (const x of [a + 0.0275, b - 0.0275]) for (const z of [e + 0.0275, zv - 0.02]) turned('screw', 'chrome', x, z, [[-0.0005, 0.007], [0.0034, 0.0045]], steel, 8);
      if (zv - e > 0.5) put('rail', mat, x0, x1, zv - 0.026, zv - 0.0005, 0.0046, kt); if (zv - e > 0.5 && W > 0.7) { const zm = e + (zv - e) * 0.62; put('rail', mat, x0, x1, zm, zm + 0.018, 0.0046, kt); put('seam', mat, (a + b) / 2 - 0.009, (a + b) / 2 + 0.009, zm + 0.0184, zv - 0.0264, 0.0046, kt); }
      if (zv - e > 0.16) { const pw = Math.min(0.2, W * 0.35), xp = b - t - pw - 0.02, zp = e + (zv - e) * 0.42; put('plate', 'aluminum', xp, xp + pw, zp, zp + 0.075, 0.0042, steel); F.words(m, 'back.word', 'gloss', 'SERVICE', xp + pw / 2, zp + 0.025, 0.026, y + 0.0036, y + 0.0078, [0.03, 0.03, 0.03], { back: true, wide: pw * 0.8 }); const xo = a + t + 0.03; put('outlet', 'plastic', xo, xo + 0.075, zp - 0.015, zp + 0.1, 0.006, [0.04, 0.04, 0.045]); for (const z of [zp + 0.018, zp + 0.062]) turned('outlet', 'plastic', xo + 0.0375, z, [[0.0055, 0.018], [0.0095, 0.018]], [0.75, 0.74, 0.7], 14); }
      return;
    }
    if (o.as === 'doors') { // (a door a bay, its pull by the edge that opens, plates to kick)
      const kz = Math.min(0.09, H * 0.14); put('kick', 'stainless', a, b, e, e + kz, 0.0045, steel); bays(0.52, (p, r, i) => { const g = 0.005, x0 = p + g, x1 = r - g, z0 = e + kz + 0.008; frame('door', x0, x1, z0, f, 0.05, 0.0068); const x = i % 2 ? x0 + 0.018 : x1 - 0.03; put('pull', 'chrome', x, x + 0.012, f - 0.26 > z0 ? f - 0.24 : z0 + 0.02, f - 0.09, 0.0172, steel, 0.0058); for (const z of [z0 + 0.09, f - 0.12]) { const h = i % 2 ? x1 - 0.0135 : x0 + 0.0015; put('hinge', 'chrome', h, h + 0.012, z, z + 0.045, 0.0098, steel, 0.0058); } }); return;
    }
    // panel
    const t = Math.min(0.055, H * 0.12, W * 0.12), kz = Math.min(0.1, H * 0.16); put('rail', mat, a, b, e, e + kz, 0.0066, kt); put('rail', mat, a, b, f - t, f, 0.0066, kt); const c = Math.max(1, Math.round(W / 0.6)); for (let i = 0; i <= c; i++) { const x = Math.min(b - t, Math.max(a, a + (W * i) / c - t / 2)); put('stile', mat, x, x + t, e + kz + 0.0004, f - t - 0.0004, 0.0062, kt); }
    for (let i = 0; i < c; i++) { const x0 = Math.max(a, a + (W * i) / c - t / 2) + t + 0.022, x1 = Math.min(b - t, a + (W * (i + 1)) / c - t / 2) - 0.022, z0 = e + kz + 0.022, z1 = f - t - 0.022; if (x1 - x0 > 0.1 && z1 - z0 > 0.1) frame('bead', x0, x1, z0, z1, 0.009, 0.0045); }
  };

  // F.build's last step on a near mesh
  F.soften = (spec, m) => {
    const h = HANG[spec.family], p = PLUMP[spec.family], seed = ((spec.seed || (spec.colors && spec.colors.seed) || 0) % 97) / 10;
    if (h && h.kinds.includes(spec[h.key || 'kind'])) hang(m, h, seed);
    if (p) plump(m, p, seed, spec);
    const b = BACKS[spec.family + ':' + (spec.kind || spec.look || '')] || BACKS[spec.family]; if (b) dressBack(m, b);
  };

  // one piece of draped cloth of any shape: at(u, v) gives a point of its middle, u across and v down it, 0..1 each;
  // o.nu and o.nv how many steps, o.t how thick, o.k2 its other side's color (the side cross(du, dv) points away from)
  F.sheet = (m, hi, name, mat, at, k, o = {}) => m.as(name, mat, () => {
    const nu = hi ? o.nu || 24 : 5, nv = hi ? o.nv || 8 : 3, t = (o.t || 0.006) / 2, e = 1e-3, C = new Map(), V = (i, j) => { const q = i * 999 + j; let r = C.get(q); if (r) return r; const u = i / nu, v = j / nv, p = at(u, v), a = sub(at(Math.min(1, u + e), v), at(Math.max(0, u - e), v)), b = sub(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e))); C.set(q, (r = [p, unit(cross(a, b))])); return r; };
    const P = (i, j, s) => { const [p, n] = V(i, j); return { p: p.map((x, q) => x + n[q] * t * s), n: n.map((x) => x * s) }; }, tri = (a, b, c, kk) => { const f = unit(add3(a.n, b.n, c.n)), g = unit(cross(sub(b.p, a.p), sub(c.p, a.p))), h = dot(f, g) < 0 ? g.map((x) => -x) : g; m.tri(a.p, b.p, c.p, h, kk, ...[a, b, c].map((v) => (dot(v.n, h) > 0.05 ? v.n : h))); };
    for (const s of [1, -1]) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = P(i, j, s), b = P(i + 1, j, s), c = P(i + 1, j + 1, s), d = P(i, j + 1, s), kk = s < 0 && o.k2 ? o.k2 : o.paint ? o.paint(i, j) : k; tri(a, b, c, kk); tri(a, c, d, kk); }
    const edge = (i, j, i2, j2, out) => { const a = P(i, j, 1).p, b = P(i2, j2, 1).p, c = P(i2, j2, -1).p, d = P(i, j, -1).p; let n = unit(cross(sub(b, a), sub(d, a))); if (dot(n, sub(V(i, j)[0], V(...out)[0])) < 0) n = n.map((x) => -x); m.tri(a, b, c, n, k); m.tri(a, c, d, n, k); };
    for (let i = 0; i < nu; i++) { edge(i, 0, i + 1, 0, [i, 1]); edge(i, nv, i + 1, nv, [i, nv - 1]); } for (let j = 0; j < nv; j++) { edge(0, j, 0, j + 1, [1, j]); edge(nu, j, nu, j + 1, [nu - 1, j]); }
  }, Object.assign({ joint: true, sharp: true }, o.as || {}));

  // Anything carved, molded or alive in its shape (a stone lion, a clay figure), one smooth closed skin over a list of
  // lumps S: { c, r: a radius or [rx, ry, rz] } a ball, or { a, b, ra, rb } a limb from a to b. Each melts into those
  // before it over a width `w` (0.03 of a meter unless told; o.w), `sub` cuts it out instead, `k` is its color where it
  // is the nearest. o.n: how many cells the longest side is cut in (30; twice that is four times the triangles),
  // o.z0: a flat underside. Do not stack balls for a figure: use this.
  F.sculpt = (m, name, mat, S, k, o = {}) => m.as(name, mat, () => {
    let P9; const w0 = o.w == null ? 0.03 : o.w, P = S.map((s) => { if (s.c) { const r = Array.isArray(s.r) ? s.r : [s.r, s.r, s.r]; return { ...s, r, q: r.map((v) => 1 / v), w: s.w == null ? w0 : s.w }; } const d = sub(s.b, s.a); return { ...s, d, l: dot(d, d), rb: s.rb == null ? s.ra : s.rb, w: s.w == null ? w0 : s.w }; });
    const one = (s, x, y, z) => { if (s.c) { const a = (x - s.c[0]) * s.q[0], b = (y - s.c[1]) * s.q[1], c = (z - s.c[2]) * s.q[2], k0 = Math.sqrt(a * a + b * b + c * c), A9 = a * s.q[0], B9 = b * s.q[1], C9 = c * s.q[2], k1 = Math.sqrt(A9 * A9 + B9 * B9 + C9 * C9); return k1 < 1e-9 ? -Math.min(...s.r) : (k0 * (k0 - 1)) / k1; } const X9 = x - s.a[0], Y9 = y - s.a[1], Z9 = z - s.a[2], t = Math.min(1, Math.max(0, (X9 * s.d[0] + Y9 * s.d[1] + Z9 * s.d[2]) / s.l)); const u = X9 - s.d[0] * t, v = Y9 - s.d[1] * t, w = Z9 - s.d[2] * t; return Math.sqrt(u * u + v * v + w * w) - (s.ra + (s.rb - s.ra) * t); };
    const melt = (a, b, w) => { const h = w > 0 ? Math.max(w - Math.abs(a - b), 0) / w : 0; return Math.min(a, b) - (h * h * w) / 4; }, D = (x, y, z) => { let d = 9; for (let i = 0; i < P9.length; i++) { const s = P9[i]; const e = one(s, x, y, z); d = s.sub ? -melt(-d, e, s.w) : melt(d, e, s.w); } return o.z0 == null ? d : Math.max(d, o.z0 - z); };
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of P) if (!s.sub) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.c ? s.c[i] - s.r[i] : Math.min(s.a[i] - s.ra, s.b[i] - s.rb)); hi[i] = Math.max(hi[i], s.c ? s.c[i] + s.r[i] : Math.max(s.a[i] + s.ra, s.b[i] + s.rb)); } if (o.z0 != null) lo[2] = o.z0;
    const h = Math.max(...hi.map((v, i) => v - lo[i])) / (o.n || 30), O = lo.map((v) => v - h * 1.37), n = hi.map((v, i) => Math.ceil((v - O[i]) / h) + 3), [nx, ny, nz] = n, at = (i, j, l) => (l * ny + j) * nx + i, V = new Float64Array(nx * ny * nz), G = new Map();
    // (blocks of 4: one well away from the skin is all in or all out; the others by the lumps near them only)
    const bl = new Map(), key = (i, j, l) => ((l >> 2) * 512 + (j >> 2)) * 512 + (i >> 2), use = (i, j, l) => { P9 = bl.get(key(i, j, l)) || P; }; for (let L = 0; L < nz; L += 4) for (let J = 0; J < ny; J += 4) for (let I = 0; I < nx; I += 4) { const c = [O[0] + (I + 1.5) * h, O[1] + (J + 1.5) * h, O[2] + (L + 1.5) * h]; P9 = P; const d = D(...c), far = Math.abs(d) > h * 7; if (!far) bl.set(key(I, J, L), (P9 = P.filter((s) => one(s, ...c) < h * 7 + s.w * 2 + w0))); for (let l = L; l < Math.min(nz, L + 4); l++) for (let j = J; j < Math.min(ny, J + 4); j++) for (let i = I; i < Math.min(nx, I + 4); i++) V[at(i, j, l)] = far ? d : D(O[0] + i * h, O[1] + j * h, O[2] + l * h); }
    const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], grad = (p) => { const e = h * 0.2; return unit([D(p[0] + e, p[1], p[2]) - D(p[0] - e, p[1], p[2]), D(p[0], p[1] + e, p[2]) - D(p[0], p[1] - e, p[2]), D(p[0], p[1], p[2] + e) - D(p[0], p[1], p[2] - e)]); };
    // (one point to a cell the skin goes through, pulled onto it)
    const pt = (i, j, l) => { const q = at(i, j, l); let r = G.get(q); if (r) return r; use(i, j, l); const v = Array.from({ length: 8 }, (_, c) => V[at(i + (c & 1), j + ((c >> 1) & 1), l + (c >> 2))]); let s = [0, 0, 0], c = 0; for (const [a, b] of EDGE) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let e = 0; e < 3; e++) { const A = (a >> e) & 1, B = (b >> e) & 1; s[e] += A + (B - A) * t; } c++; } let u = s.map((e) => Math.min(0.88, Math.max(0.12, e / c))), p = [O[0] + (i + u[0]) * h, O[1] + (j + u[1]) * h, O[2] + (l + u[2]) * h]; const g = grad(p), d = D(...p); p = p.map((e, a) => Math.min(O[a] + ([i, j, l][a] + 0.92) * h, Math.max(O[a] + ([i, j, l][a] + 0.08) * h, e - g[a] * d))); if (o.z0 != null && p[2] < o.z0 + h * 0.3) p[2] = o.z0; G.set(q, (r = { p, n: grad(p) })); return r; };
    const hue = (p) => { let b = 9, c = k; for (const s of P9) { if (s.sub && !s.k) continue; const d = s.sub ? Math.abs(one(s, ...p)) - h * 0.1 : one(s, ...p); if (d < b) { b = d; c = s.k || k; } } return c; }, tri = (a, b, c) => { const f = cross(sub(b.p, a.p), sub(c.p, a.p)), l = Math.hypot(...f); if (l < 2.4e-8) return; const g = f.map((e) => e / l), N = [a, b, c].map((e) => (dot(e.n, g) > 0.35 ? e.n : g)); m.tri(a.p, b.p, c.p, g, hue([0, 1, 2].map((e) => (a.p[e] + b.p[e] + c.p[e]) / 3)), ...N); };
    const quad = (a, b, c, d) => { const e = (u, v) => Math.hypot(...sub(u.p, v.p)); if (e(a, c) <= e(b, d)) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } };
    for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[at(i, j, l)] < 0; for (const [e, q] of [[0, V[at(i + 1, j, l)] < 0], [1, V[at(i, j + 1, l)] < 0], [2, V[at(i, j, l + 1)] < 0]]) { if (a === q) continue; const c = e === 0 ? [[i, j - 1, l - 1], [i, j, l - 1], [i, j, l], [i, j - 1, l]] : e === 1 ? [[i - 1, j, l - 1], [i - 1, j, l], [i, j, l], [i, j, l - 1]] : [[i - 1, j - 1, l], [i, j - 1, l], [i, j, l], [i - 1, j, l]], v = c.map((r) => pt(...r)); use(i, j, l); if (a) quad(...v); else quad(v[3], v[2], v[1], v[0]); } }
  }, Object.assign({ joint: true, sharp: true }, o.as || {}));

  // a curtain hung in pleats over x0..x1 at y, one closed cloth: o.fold (a pleat's width), o.amp (how deep), o.t
  // (its thickness), o.gather (pinched at the top), o.k2 (the hem's color, o.hem high), o.even (every pleat alike, its front crest a quarter from its end), o.turn (run along y at x = turn, x0..x1 being its y), o.rows (where it is cut across; more rows for a tall one)
  F.pleats = (m, hi, name, mat, x0, x1, y, z0, z1, k, o = {}) => m.as(name, mat, () => {
    const amp = o.amp || 0.026, t = (o.t || 0.006) / 2, W = x1 - x0;
    if (!hi) { K.rbox(m, [(x0 + x1) / 2, y, (z0 + z1) / 2], [1, 0, 0], W / 2, [0, 1, 0], Math.max(amp + t, W / 390), [0, 0, 1], (z1 - z0) / 2, 0, k); return; }
    const folds = Math.max(2, Math.round(W / (o.fold || 0.13))), per = o.per || 6, n = folds * per, zs = [0, ...(o.hem ? [o.hem / (z1 - z0)] : []), ...(o.rows || [0.35, 0.72]), 1], f = (o.seed || 0) * 1.7 + x0 * 3;
    const turn = o.turn, spin = (v) => (turn === undefined ? v : [-v[1], v[0], v[2]]), off = (u, v) => { const a = u * folds * Math.PI * 2, pin = o.gather ? 1 - 0.45 * v * v : 1; return o.even ? amp * Math.sin(a) : Math.max(-amp, Math.min(amp, amp * pin * (0.8 * Math.sin(a) + 0.13 * Math.sin(a * 2 + f + v) + 0.12 * (1 - v) * Math.sin(u * folds * 2.3 + f)))); };
    const P = (i, j, s) => { const u = i / n, e = 1e-3, d = ((off(Math.min(1, u + e), zs[j]) - off(Math.max(0, u - e), zs[j])) / (2 * e * W)), nn = unit([-d, 1, 0]), q = i === 0 || i === n ? [0, 1, 0] : nn; const at = spin([x0 + u * W + (i === 0 || i === n ? 0 : q[0] * t * s), y + off(u, zs[j]) + q[1] * t * s, z0 + (z1 - z0) * zs[j]]); if (turn !== undefined) at[0] += turn; return { p: at, n: spin([nn[0] * s, nn[1] * s, 0]), uv: [u * W * 1.5, (z1 - z0) * zs[j]] }; };
    const quad = (a, b, c, d, nn, kk) => { const ok = (A, B, C) => { const f = unit(cross(sub(B.p, A.p), sub(C.p, A.p))), g = dot(f, nn) < 0 ? [-f[0], -f[1], -f[2]] : f; return [A, B, C].map((v) => (dot(v.n, g) > 0.05 ? v.n : g)); }, q1 = ok(a, b, c), q2 = ok(a, c, d); m.triUV(a.p, b.p, c.p, nn, kk, q1[0], q1[1], q1[2], a.uv, b.uv, c.uv); m.triUV(a.p, c.p, d.p, nn, kk, q2[0], q2[1], q2[2], a.uv, c.uv, d.uv); };
    for (const s of [-1, 1]) for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i < n; i++) { const a = P(i, j, s), b = P(i + 1, j, s), c = P(i + 1, j + 1, s), d = P(i, j + 1, s); quad(a, b, c, d, spin([0, s, 0]), o.hem && j === 0 ? o.k2 || k : k); }
    const flat = (a, b, c, d, nn, kk) => { m.tri(a.p, b.p, c.p, nn, kk); m.tri(a.p, c.p, d.p, nn, kk); };
    for (const [j, z] of [[0, -1], [zs.length - 1, 1]]) for (let i = 0; i < n; i++) flat(P(i, j, -1), P(i + 1, j, -1), P(i + 1, j, 1), P(i, j, 1), [0, 0, z], o.hem && !j ? o.k2 || k : k);
    for (const [i, x] of [[0, -1], [n, 1]]) for (let j = 0; j + 1 < zs.length; j++) flat(P(i, j, -1), P(i, j, 1), P(i, j + 1, 1), P(i, j + 1, -1), spin([x, 0, 0]), o.hem && !j ? o.k2 || k : k);
  }, Object.assign({ joint: true, sharp: true }, o.as || {}));
})();
