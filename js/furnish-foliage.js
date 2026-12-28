// Leaves in a mass, shared by every bush, hedge, small tree, bonsai pad and flower mound: a dark soft core and
// single folded leaves (two triangles each) set all round it, turned outward and up, lit as one round shape.
// F.leafmass(m, {...}) lays into the part already open (m.as); the mass never passes the outline it is given, so
// the far piece can stand for it as before. Loads after js/furnish.js, before the families that use it.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = G.MB, F = MB.furnish, K = MB.meshkit, { unit, cross } = K;
  // c: its middle; r: [rx, ry, rz]; k: its color; size: a leaf's length; n: how many (else as many as cover it);
  // box: 0 an egg, up to 1 nearly a box (a clipped hedge); w: a leaf's width over its length; up: how far leaves turn to the light;
  // floor: nothing under this height; skip(p): true where another mass already covers
  F.leafmass = (m, o) => {
    const { c, r, k, size = 0.05, box = 0, w = 0.5, up = 0.35, floor = -1e9, skip = null, seed = 1, core = 0.84 } = o, R = F.rng((seed * 7919 + 13) >>> 0), [rx, ry, rz] = r;
    const e = 2 + box * 6, sph = (d) => { const q = Math.pow(Math.pow(Math.abs(d[0]), e) + Math.pow(Math.abs(d[1]), e) + Math.pow(Math.abs(d[2]), e), 1 / e) || 1; return [d[0] / q, d[1] / q, d[2] / q]; };
    const at = (d, f) => { const s = sph(d); return [c[0] + s[0] * rx * f, c[1] + s[1] * ry * f, Math.max(floor, c[2] + s[2] * rz * f)]; }, out = (d) => { const s = sph(d); return unit([Math.sign(s[0]) * Math.pow(Math.abs(s[0]), e - 1) / rx, Math.sign(s[1]) * Math.pow(Math.abs(s[1]), e - 1) / ry, Math.sign(s[2]) * Math.pow(Math.abs(s[2]), e - 1) / rz]); };
    // (the core: a low round, dark, seen only between leaves)
    const inside = Math.max(0.4, Math.min(core, 1 - (size * 0.55) / Math.max(0.02, Math.min(rx, ry, rz)))), kd = k.map((v) => v * 0.42), nu = box ? 12 : 8, nv = 5, P = [], N = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const t = -Math.PI / 2 + (Math.PI * j) / nv, a = ((i + 0.5) / nu) * Math.PI * 2, d = [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)]; P.push(at(d, inside)); N.push(out(d)); }
    const tri = (a, b, d) => { const f = cross(K.sub(P[b], P[a]), K.sub(P[d], P[a])), l = Math.hypot(...f); if (l < 1e-9) return; const g = f.map((v) => v / l), s = K.dot(g, N[a]) + K.dot(g, N[b]) + K.dot(g, N[d]) < 0 ? g.map((v) => -v) : g; m.tri(P[a], P[b], P[d], s, kd, N[a], N[b], N[d]); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + ((i + 1) % nu); if (j) tri(a, b, b + nu); if (j < nv - 1) tri(a, b + nu, a + nu); else if (!j) tri(a, b + nu, a + nu); }
    // (a clipped hedge: evenly over its faces, not by the way they look from the middle)
    const FA = [ry * rz, rx * rz, rx * ry], onBox = (R) => { let g = R() * (FA[0] + FA[1] + FA[2]), i = 0; while (i < 2 && g > FA[i]) g -= FA[i++]; const p = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]; p[i] = R() < 0.5 ? -1 : 1; return p; };
    const area = 4 * Math.PI * Math.pow((Math.pow(rx * ry, 1.6) + Math.pow(rx * rz, 1.6) + Math.pow(ry * rz, 1.6)) / 3, 1 / 1.6) * (1 + box * 0.5), n = o.n || Math.max(14, Math.min(900, Math.round((area / (size * size * w)) * 0.95)));
    for (let i = 0; i < n; i++) {
      const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + R() * 0.4, q = Math.sqrt(1 - z * z), d = box > 0.5 ? onBox(R) : [q * Math.cos(a), q * Math.sin(a), z + (R() - 0.5) * 0.08], N0 = out(d), f = [R(), R(), R(), R()], L = size * (0.75 + 0.45 * f[0]), b = at(d, Math.max(inside - 0.03, 1 - (L * 0.62) / Math.max(L, Math.min(rx, ry, rz)) - 0.1 * f[1]));
      if (b[2] <= floor + 0.002 || (skip && skip(b))) continue;
      const tx = unit(cross(Math.abs(N0[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1], N0)), ty = cross(N0, tx), g = f[2] * Math.PI * 2, dir = unit([0, 1, 2].map((j) => N0[j] * 0.5 + (tx[j] * Math.cos(g) + ty[j] * Math.sin(g)) * 0.75 + (j === 2 ? up : 0)));
      let nn = [0, 1, 2].map((j) => N0[j] - dir[j] * K.dot(N0, dir)); if (Math.hypot(...nn) < 0.1) continue; nn = unit(nn); const sd = cross(dir, nn), W = L * w * 0.5, lift = W * 0.35;
      const lim = (p) => { const s = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], v = Math.max(Math.abs(s[0]) / rx, Math.abs(s[1]) / ry, Math.abs(s[2]) / rz), h = v > 1 ? 1 / v : 1; return [c[0] + s[0] * h, c[1] + s[1] * h, Math.max(floor, c[2] + s[2] * h)]; };
      const pt = (l, s, h) => lim([0, 1, 2].map((j) => b[j] + dir[j] * L * l + sd[j] * W * s + nn[j] * h)), A = pt(0, 0, 0), B = pt(0.45, 1, lift), D = pt(0.45, -1, lift), T = pt(1, 0, -lift * 0.6), v = 0.78 + 0.5 * f[3] * (0.55 + 0.45 * Math.max(0, N0[2])), kk = [k[0] * v * (1 + 0.12 * (f[1] - 0.3)), k[1] * v, k[2] * v], ns = (g0) => unit([0, 1, 2].map((j) => g0[j] * 0.55 + N0[j] * 0.65));
      for (const [p, q1, s] of [[B, T, 1], [T, D, -1]]) { const fc = cross(K.sub(p, A), K.sub(q1, A)), l = Math.hypot(...fc), mx = Math.max(Math.hypot(...K.sub(p, A)), Math.hypot(...K.sub(q1, A)), Math.hypot(...K.sub(p, q1))); if (l < 2e-8 || mx * mx / l > 90) continue; let gn = fc.map((x) => x / l); if (K.dot(gn, nn) < 0) gn = gn.map((x) => -x); const ks = kk.map((x) => x * (s > 0 ? 1.06 : 0.94)), nv2 = ns(gn), ok = K.dot(nv2, gn) > 0.15 ? nv2 : gn; m.tri(A, p, q1, gn, ks, ok, ok, ok); }
    }
  };
  // what a mass or a crown covers, for the plain round block that stands for it far off: draw(m) laid and measured
  F.leafblock = (m, name, k, draw) => { const t = new K.Mesh({ measure: true }); draw(t); const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], p = t.pos; for (let i = 0; i < p.length; i += 3) { const q = [p[i], -p[i + 2], p[i + 1]]; for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], q[j]); b[j] = Math.max(b[j], q[j]); } } const h = a.map((v, j) => (b[j] - v) / 2), r = Math.min(...h) * 0.5; m.as(name, 'felt', () => K.rbox(m, a.map((v, j) => v + h[j]), [1, 0, 0], h[0], [0, 1, 0], h[1], [0, 0, 1], h[2], r, k), { joint: true, solid: false }); };
  // a crown of masses round c inside [rx, ry, rz], as a small tree or a full bush has: one part, n round masses
  F.leafcrown = (m, name, mat, o) => {
    const { c, r, k, n = 7, size, seed = 1, floor = -1e9 } = o, R = F.rng((seed * 104729 + 7) >>> 0), L = [];
    const q = o.q || (n > 8 ? 0.46 : 0.54);
    for (let i = 0; i < n; i++) { const z = n === 1 ? 0 : 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + R() * 0.7, s = Math.sqrt(1 - z * z), f = q * (0.88 + 0.24 * R()), p = [s * Math.cos(a), s * Math.sin(a), z]; L.push({ c: p.map((v, j) => c[j] + v * r[j] * (1 - f)), r: r.map((v) => v * f) }); }
    L.forEach((b, i) => { const g = 0.86 + 0.28 * R(); m.as(name, mat, () => F.leafmass(m, { c: b.c, r: b.r, k: k.map((v) => v * g), size, floor, seed: seed + i * 31, w: o.w, up: o.up, skip: (p) => L.some((d, j) => j !== i && Math.hypot((p[0] - d.c[0]) / d.r[0], (p[1] - d.c[1]) / d.r[1], (p[2] - d.c[2]) / d.r[2]) < 0.72) }), { solid: false, joint: true, sharp: true }); });
    return L;
  };
})();
