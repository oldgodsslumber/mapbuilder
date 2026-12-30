// Helpers of tests/yard-pieces.mjs: a piece of js/trade-3d.js, js/factory-3d.js or js/utility-3d.js built by itself in Node, its shapes,
// and what is wrong with how they stand: in the air, through each other, two surfaces in one place.
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
export const col = (h) => { if (Array.isArray(h)) return h; const n = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }, shade = (k, f) => k.map((v) => Math.min(1, v * f));
const w3 = (x, y, z) => [x, z, -y];
// the mesh builder of js/view3d.js, as far as these pieces use it: nine numbers and a color a triangle
export function geo() {
  const t = [], g = { t, inside: 0, tri(a, b, c, k) { t.push(...a, ...b, ...c, ...k); }, quad(a, b, c, d, k) { g.tri(a, b, c, k); g.tri(a, c, d, k); }, outQuad(a, b, c, d, k, inn) { const u = V.sub(b, a), w = V.sub(d, a), e = V.sub(c, a); let n = V.cross(u, e); if (Math.hypot(...n) < 1e-9) n = V.cross(e, w); const m = a.map((v, i) => (v + b[i] + c[i] + d[i]) / 4 - inn[i]); if (V.dot(n, m) < 0) g.quad(a, d, c, b, k); else g.quad(a, b, c, d, k); },
    box(x, y, z, hx, hy, hz, ang, k) { if (hx < 0 || hy < -1e-6 || hz < 0) g.inside++; const c = Math.cos(ang), s = Math.sin(ang), p = (i, j, l) => [x + i * hx * c + l * hz * s, y + j * hy, z - i * hx * s + l * hz * c], I = [x, y, z]; for (const q of [[[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) g.outQuad(...q.map((a) => p(...a)), k, I); } };
  return g;
}
export const cyl = (g, x, y, z0, z1, r, n, k, top) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, P = (t, z) => w3(x + Math.cos(t) * r, y + Math.sin(t) * r, z); g.outQuad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), k, w3(x, y, (z0 + z1) / 2)); g.outQuad(P(a, z1), P(b, z1), w3(x, y, z1), w3(x, y, z1), top || k, w3(x, y, z0 - 1)); } };
// one piece, near the camera, its middle at 0 and its front to the front; `other`: drawing tools it asked for that this has not
export function build(MB, o) {
  const G = geo(), N = geo(), other = new Set(), len = o.len, K = new Proxy({ solid: G, col, shade, cyl, w3 }, { get: (t, k) => t[k] || (typeof k === 'string' ? (other.add(k), () => {}) : undefined) });
  const box = (g, u0, u1, v0, v1, za, zb, k) => g.box((u0 + u1) / 2, (za + zb) / 2, -(v0 + v1) / 2, Math.abs(u1 - u0) / 2, (zb - za) / 2, Math.abs(v1 - v0) / 2, 0, k), skin = (g, a, b, c, d, k, inn) => g.outQuad(a, b, c, d, k, inn), Q = { box: (g, s0, s1, a0, a1, za, zb, k) => box(g, s0, s1, a0 - len / 2, a1 - len / 2, za, zb, k), P: (s, a, z) => w3(s, a - len / 2, z) };
  const C = { at: () => 0, lod: () => ({ near: N, far: geo() }), steel: col(0x8b8e94), yellow: col(0xc9a227), black: col(0x1e1f21), white: col(0xdcdad0) };
  MB.trade3d.thing(K, { world: (u, v) => [u, v] }, {}, { box, P: w3, skin }, Object.assign({}, o, { u: 0, v: 0 }), C, { n: [0, 1], z: 0, k: col(o.color || '#8a9296'), Q });
  const m = mesh([G, N], o.t); m.other = [...other]; m.inside = G.inside + N.inside; return m;
}
export function mesh(geos, name) { // (for tests/plain-check.mjs: x right, y up, z to the front; it reads its colors squared)
  const t = geos.flatMap((g) => g.t), pos = [], nrm = [], c2 = [];
  for (let i = 0; i < t.length; i += 12) { const P = [0, 1, 2].map((j) => [t[i + j * 3], t[i + j * 3 + 1], t[i + j * 3 + 2]]).map((p) => [-p[0], p[1], -p[2]]), n = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), l = Math.hypot(...n); if (l < 1e-9 || !(l < 1e9)) continue; for (const p of P) { pos.push(...p); nrm.push(n[0] / l, n[1] / l, n[2] / l); c2.push(t[i + 9] ** 2, t[i + 10] ** 2, t[i + 11] ** 2); } }
  const count = pos.length / 9; return { count, pos, nrm, col: c2, mats: new Array(count).fill('paint'), parts: new Array(count).fill(name) };
}

// ---- how its shapes stand ------------------------------------------------------------------------------------------------------
const clampT = (t) => Math.max(0, Math.min(1, t));
function segSeg(p, q, a, b) { const d = V.sub(q, p), e = V.sub(b, a), r = V.sub(p, a), A = V.dot(d, d), E = V.dot(e, e), f = V.dot(e, r), c = V.dot(d, r), B = V.dot(d, e), den = A * E - B * B; let s = den > 1e-12 ? clampT((B * f - c * E) / den) : 0, t = E > 1e-12 ? (B * s + f) / E : 0; if (t < 0) { t = 0; s = A > 1e-12 ? clampT(-c / A) : 0; } else if (t > 1) { t = 1; s = A > 1e-12 ? clampT((B - c) / A) : 0; } return Math.hypot(...[0, 1, 2].map((i) => r[i] + d[i] * s - e[i] * t)); }
function pointTri(p, T, n) { const h = V.dot(V.sub(p, T[0]), n), q = p.map((v, i) => v - n[i] * h); for (let i = 0; i < 3; i++) if (V.dot(V.cross(V.sub(T[(i + 1) % 3], T[i]), V.sub(q, T[i])), n) < 0) return 9; return Math.abs(h); }
function pierce(p, q, T, n) { const a = V.dot(V.sub(p, T[0]), n), b = V.dot(V.sub(q, T[0]), n); if (a * b > 0 || a === b) return false; const t = a / (a - b), x = p.map((v, i) => v + (q[i] - v) * t); for (let i = 0; i < 3; i++) if (V.dot(V.cross(V.sub(T[(i + 1) % 3], T[i]), V.sub(x, T[i])), n) < 0) return false; return true; }
function close(a, b, tol) { for (let i = 0; i < 3; i++) if (pointTri(a.P[i], b.P, b.n) <= tol || pointTri(b.P[i], a.P, a.n) <= tol || pierce(a.P[i], a.P[(i + 1) % 3], b.P, b.n) || pierce(b.P[i], b.P[(i + 1) % 3], a.P, a.n)) return true; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (segSeg(a.P[i], a.P[(i + 1) % 3], b.P[j], b.P[(j + 1) % 3]) <= tol) return true; return false; }
const near = (a, b, e) => a.lo[0] <= b.hi[0] + e && b.lo[0] <= a.hi[0] + e && a.lo[1] <= b.hi[1] + e && b.lo[1] <= a.hi[1] + e && a.lo[2] <= b.hi[2] + e && b.lo[2] <= a.hi[2] + e;
function overlap(t, u) { // (two faces in one plane: does more than a sliver of them lie on each other?)
  const n = t.n, ax = [0, 1, 2].reduce((a, i) => (Math.abs(n[i]) > Math.abs(n[a]) ? i : a), 0), pr = (p) => p.filter((v, i) => i !== ax), sh = (Q) => { const c = [0, 1].map((i) => (Q[0][i] + Q[1][i] + Q[2][i]) / 3); return Q.map((q) => q.map((v, i) => c[i] + (v - c[i]) * 0.94)); }, a = sh(t.P.map(pr)), b = sh(u.P.map(pr));
  for (const Q of [a, b]) for (let i = 0; i < 3; i++) { const p = Q[i], q = Q[(i + 1) % 3], x = q[1] - p[1], y = p[0] - q[0], A = a.map((v) => v[0] * x + v[1] * y), B = b.map((v) => v[0] * x + v[1] * y); if (Math.max(...A) <= Math.min(...B) || Math.max(...B) <= Math.min(...A)) return false; } return true;
}
// m: a mesh; S: tests/plain-check.mjs's shapes(m). -> [what is wrong, in words]
export function faults(m, S) {
  const sh = S.L.map((s) => ({ s, tris: [], lo: s.lo, hi: s.hi })), T = []; for (let i = 0; i < m.count; i++) { const o = i * 9, P = [0, 3, 6].map((j) => [m.pos[o + j], m.pos[o + j + 1], m.pos[o + j + 2]]), t = { P, n: [m.nrm[o], m.nrm[o + 1], m.nrm[o + 2]], c: [m.col[o], m.col[o + 1], m.col[o + 2]].map(Math.sqrt), lo: [0, 1, 2].map((k) => Math.min(P[0][k], P[1][k], P[2][k])), hi: [0, 1, 2].map((k) => Math.max(P[0][k], P[1][k], P[2][k])), of: S.of[i], i }; T.push(t); sh[t.of].tris.push(t); }
  const say = [], size = (a) => a.s.d.map((v) => v.toFixed(2)).join(' x '), at = (a) => a.lo.map((v, i) => ((v + a.hi[i]) / 2).toFixed(1)).join(', ');
  const inside = (p, b) => { if (p.some((v, i) => v < b.lo[i] || v > b.hi[i])) return false; const d = [0.83, 0.0137, 0.557]; let n = 0; const q = p.map((v, i) => v + d[i] * 400); for (const t of b.tris) if (pierce(p, q, t.P, t.n)) n++; return n % 2 === 1; };
  // hanging in the air: not the ground, nor held by anything that is (15 mm: the width of a weld)
  const up = sh.map((_, i) => i), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, GROUND = sh.length; up.push(GROUND); sh.forEach((a, i) => { if (a.lo[1] <= 0.03) up[find(i)] = find(GROUND); });
  const by = sh.map((a, i) => i).sort((a, b) => sh[b].s.d[0] - sh[a].s.d[0]), TOL = 0.015;
  for (let i = 0; i < by.length; i++) for (let j = i + 1; j < by.length; j++) { const a = sh[by[i]], b = sh[by[j]]; if (!near(a, b, TOL) || find(by[i]) === find(by[j])) continue; const A = a.tris.filter((t) => near(t, b, TOL)), B = b.tris.filter((t) => near(t, a, TOL)); if (A.some((t) => B.some((u) => near(t, u, TOL) && close(t, u, TOL))) || inside(b.tris[0].P[0], a)) up[find(by[i])] = find(by[j]); }
  const air = sh.filter((a, i) => find(i) !== find(GROUND)); if (air.length) say.push(['air', `${air.length} shapes in the air: ${size(air[0])} at ${at(air[0])}`]);
  // one thing right through another: both its ends out, its middle in (a rung through its rails, a bolt, is made that way)
  let thr = null, nt = 0; for (const a of sh) { const k = [0, 1, 2].sort((x, y) => a.hi[y] - a.lo[y] - (a.hi[x] - a.lo[x]))[0], c = a.lo.map((v, i) => (v + a.hi[i]) / 2), pt = (f) => c.map((v, i) => (i === k ? a.lo[k] + (a.hi[k] - a.lo[k]) * f : v)); if (a.s.d[0] < 0.3) continue; for (const b of sh) { if (a === b || b.s.d[2] < 0.3 || !near(a, b, 0) || a.lo[k] > b.lo[k] - 0.04 || a.hi[k] < b.hi[k] + 0.04) continue; if ([0, 1, 2].filter((x) => a.lo[x] < b.lo[x] - 0.01 && a.hi[x] > b.hi[x] + 0.01).length > 1) continue; /* (a collar, a band, a footing: round it, not through it) */ if ([0, 1].every((e) => !inside(pt(e), b)) && [0.3, 0.5, 0.7].some((e) => inside(pt(e), b))) { nt++; if (!thr || a.s.d[1] > thr[0].s.d[1]) thr = [a, b]; } } }
  if (thr) say.push(['through', `${nt} go right through another: ${size(thr[0])} through ${size(thr[1])} at ${at(thr[0])}`]);
  // two faces in one place, looking the same way and not the same color: they flicker (2 mm: what the depth buffer tells apart from two meters)
  const H = new Map(), C = 0.5, D = 0.002, key = (n, d) => n.map((v) => Math.round(v * 50)).join() + ':' + d; let fl = 0, ex = null;
  for (const t of T) { t.d = V.dot(t.P[0], t.n); if (Math.hypot(...V.cross(V.sub(t.P[1], t.P[0]), V.sub(t.P[2], t.P[0]))) < 2e-3 || (t.n[1] < -0.9 && t.lo[1] < 0.3)) continue; const k = key(t.n, Math.round(t.d / 0.01)); if (!H.has(k)) H.set(k, []); H.get(k).push(t); }
  void C; for (const [k, l] of H) { const [n, d] = k.split(':'), m2 = l.concat(H.get(n + ':' + (+d + 1)) || []); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < m2.length; j++) { const t = l[i], u = m2[j]; if (t.of === u.of || Math.abs(t.d - u.d) > D || V.dot(t.n, u.n) < 0.9995 || Math.abs(t.c[0] - u.c[0]) + Math.abs(t.c[1] - u.c[1]) + Math.abs(t.c[2] - u.c[2]) < 0.04 || !near(t, u, 0) || !overlap(t, u)) continue;
    const q = [0, 1, 2].map((e) => (Math.max(t.lo[e], u.lo[e]) + Math.min(t.hi[e], u.hi[e])) / 2 + t.n[e] * 0.006); if (sh.some((s) => inside(q, s))) continue; /* (covered by something: nobody sees it) */ fl++; if (!ex) ex = [sh[t.of], sh[u.of], q]; } }
  if (ex) say.push(['flicker', `${fl} pairs of faces in one place: ${size(ex[0])} and ${size(ex[1])} at ${ex[2].map((v) => v.toFixed(1)).join(', ')}`]);
  return say;
}
