/* What a museum wears outside (a design's features, js/civic-designs.js):
 *   museum-banners   tall banners down its front, between the windows
 *   museum-front     its four letters large over the door, a banner each side of it, its name in full, a canopy
 *   glass-vault      a curved roof of glass and white ribs over the whole of that part
 * museum3d.draw(K, f, has)   K: js/view3d.js's own tools; f: the front wall (its middle, along it, out of it), the
 * part's footprint, low: the plain copy for far off; has(feature)
 */
(function () {
  const MB = window.MB, M3 = (MB.museum3d = {}), PI = Math.PI;
  // each letter's strokes in a box 5 wide and 7 high: [x0, x1, z0, z1]
  const S5 = {
    S: [[0, 5, 6, 7], [0, 1, 3, 6], [1, 5, 3, 4], [4, 5, 1, 3], [0, 5, 0, 1]], H: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 4, 3, 4]], i: [[2, 3, 0, 4.4], [2, 3, 5.4, 6.7]], T: [[0, 5, 6, 7], [2, 3, 0, 6]], A: [[0, 1, 0, 6], [4, 5, 0, 6], [1, 4, 6, 7], [1, 4, 3, 4]], L: [[0, 1, 0, 7], [1, 5, 0, 1]], E: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4], [1, 5, 0, 1]],
    M: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 5, 6.4], [3, 4, 5, 6.4], [2, 3, 3.6, 5.2]], I: [[1, 4, 6, 7], [2, 3, 1, 6], [1, 4, 0, 1]], O: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], R: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [3, 4, 1.5, 3], [4, 5, 0, 1.5]], Y: [[0, 1, 4, 7], [4, 5, 4, 7], [1, 4, 3, 4], [2, 3, 0, 3]], N: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 4.4, 6], [2, 3, 2.8, 4.6], [3, 4, 1, 3]], D: [[0, 1, 0, 7], [1, 4, 6, 7], [1, 4, 0, 1], [4, 5, 1, 6]], U: [[0, 1, 1, 7], [4, 5, 1, 7], [1, 4, 0, 1]],
  };
  const CLOTH = [0x1f4a63, 0x7a2434, 0x2f554a, 0x35383d];
  M3.draw = (K, f, has) => {
    const { geo, col } = K, { mx, my, tx, ty, nx, ny, len, z0, top, fh, low } = f, ang = Math.atan2(-ty, tx);
    // u along the wall from its middle, o out of it
    const at = (u, o) => [mx + tx * u + nx * o, my + ty * u + ny * o], box = (u0, u1, o0, o1, a, c, k) => { const p = at((u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], (u1 - u0) / 2, (c - a) / 2, (o1 - o0) / 2, ang, k); };
    // (which way along the wall reads left to right from the street)
    const sd = tx * -ny + ty * nx > 0 ? 1 : -1, letter = (ch, u, z, w, h, o, k) => { for (const [a, b, c, e] of S5[ch] || []) { const p = u + sd * ((a / 5) * w - w / 2), q = u + sd * ((b / 5) * w - w / 2); box(Math.min(p, q), Math.max(p, q), o, o + 0.03, z + (c / 7) * h, z + (e / 7) * h, k); } };
    const word = (s, u, z, h, o, k) => { const w = h * 0.62, g = h * 0.2, L = s.length * (w + g) - g; for (let i = 0; i < s.length; i++) if (s[i] !== ' ') letter(s[i], u + sd * (-L / 2 + w / 2 + i * (w + g)), z, w, h, o, k); return L; };
    const cream = col(0xf2ecdc), gold = col(0xd2a94e), steel = col(0x3a3e42);
    // a banner: its cloth on two rods out from the wall, the four letters down it
    const banner = (u, a, c, w, i) => { const k = col(CLOTH[i % CLOTH.length]); box(u - w / 2, u + w / 2, 0.16, 0.2, a, c, k); if (low) return; for (const z of [a - 0.02, c - 0.03]) box(u - w / 2 - 0.08, u + w / 2 + 0.08, 0.15, 0.21, z, z + 0.05, steel); for (const g of [-1, 1]) for (const z of [a, c - 0.02]) box(u + g * w * 0.42 - 0.02, u + g * w * 0.42 + 0.02, 0, 0.16, z, z + 0.04, steel); const h = (c - a - 0.5) / 4; box(u - w / 2, u + w / 2, 0.2, 0.215, c - 0.2, c - 0.1, gold); box(u - w / 2, u + w / 2, 0.2, 0.215, a + 0.1, a + 0.2, gold); [...'SHiT'].forEach((ch, j) => letter(ch, u, c - 0.3 - (j + 1) * h + h * 0.12, Math.min(w * 0.68, h * 0.78), h * 0.76, 0.2, cream)); };
    if (has('museum-banners')) {
      // (one in every other clear stretch of wall between its openings, the two nearest the ends)
      const B = 1.25, ops = (f.ops || []).map((q) => [q.x - q.w / 2 - len / 2, q.x + q.w / 2 - len / 2]).sort((p, q) => p[0] - q[0]), gaps = []; let u = -len / 2; for (const [p, q] of ops.concat([[len / 2, len / 2]])) { if (p - u > B + 0.35) gaps.push((u + p) / 2); u = Math.max(u, q); }
      const l = !ops.length ? [-0.25 * len, 0.25 * len] : gaps.length > 1 ? [gaps[0], gaps[gaps.length - 1]] : gaps, k0 = Math.round(mx + my) & 1, hi = Math.min(top - 0.7, z0 + fh * 2 - 0.6);
      l.forEach((t, i) => banner(t, z0 + 2.0, hi, B, i * 2 + k0));
    }
    if (has('museum-front')) {
      // (a slab out over the doors, its name along the edge of it and the four letters standing on it)
      box(-len / 2, len / 2, 0, 3, z0 - 0.3, z0 - 0.002, col(0xb9b3a6)); // (paved up to the doors)
      const zc = z0 + 3.05; box(-len * 0.34, len * 0.34, 0, 2.6, zc, zc + 0.42, steel); for (const g of [-1, 1]) box(g * len * 0.31 - 0.11, g * len * 0.31 + 0.11, 2.2, 2.42, z0, zc + 0.01, steel); if (!low) word('SALEM HISTORY AND TRADITION MUSEUM', 0, zc + 0.09, 0.25, 2.6, cream);
      const h = 1.5, w = h * 0.7, L = 4 * w + 3 * 0.35; [...'SHiT'].forEach((ch, i) => { for (const [a, b, c, e] of S5[ch]) { const u = sd * (-L / 2 + w / 2 + i * (w + 0.35)), p = u + sd * ((a / 5) * w - w / 2), q = u + sd * ((b / 5) * w - w / 2); box(Math.min(p, q), Math.max(p, q), 2.05, 2.3, zc + 0.42 + (c / 7) * h, zc + 0.42 + (e / 7) * h, col(0xc8382e)); } });
      for (const g of [-1, 1]) banner(g * (len / 2 - 0.8), z0 + 2.4, Math.min(top - 0.5, z0 + 2 * fh - 0.4), 1.3, g > 0 ? 0 : 2);
    }
    if (has('glass-vault') && f.poly) {
      let u0 = 1e9, u1 = -1e9, o0 = 1e9; for (const p of f.poly) { const x = p[0] !== undefined ? p[0] : p.x, y = p[1] !== undefined ? p[1] : p.y, u = (x - mx) * tx + (y - my) * ty, o = (x - mx) * nx + (y - my) * ny; u0 = Math.min(u0, u); u1 = Math.max(u1, u); o0 = Math.min(o0, o); }
      const e = 0.35, a = u0 + e, c = u1 - e, W = c - a, rise = Math.min(3.6, W * 0.2), zb = top + 0.35, n = low ? 6 : 14, P = (i) => { const t = i / n; return [a + W * t, zb + rise * Math.sin(PI * t) ** 0.8]; }, w3 = K.w3, V = (u, o, z) => { const p = at(u, o); return w3(p[0], p[1], z); }, both = (A, B, C, D, k) => geo.quad(A, B, C, D, k), G = [col(0x9cc0cc), col(0x86aebd)], of = -e, ob = o0 + e;
      // (a low curb round it, the panes, then the ribs)
      for (const [p, q, r, s] of [[u0, u1, -0.3, 0], [u0, u1, o0, o0 + 0.3], [u0, u0 + 0.3, o0, 0], [u1 - 0.3, u1, o0, 0]]) box(p, q, r, s, top - 0.1, zb + 0.1, col(0xe6e4dc));
      const flip = sd > 0; for (let i = 0; i < n; i++) { const [p, z] = P(i), [q, y] = P(i + 1), k = G[i % 2], l = [V(p, of, z), V(q, of, y), V(q, ob, y), V(p, ob, z)]; both(...(flip ? l : l.reverse()), k); for (const [o, s] of [[of, 1], [ob, -1]]) { const m = [V(p, o, zb - 0.05), V(q, o, zb - 0.05), V(q, o, y), V(p, o, z)]; both(...(flip === s > 0 ? m : m.reverse()), G[0]); } }
      if (!low) { const bays = Math.round((of - ob) / 2.1), rib = col(0xf2f1ec), bar = (A, B, t) => { const [p, o, z] = A, [q, r, y] = B; if (Math.abs(o - r) > 0.01) box(p - t, p + t, Math.min(o, r), Math.max(o, r), z - 0.02, z + 0.07, rib); else { const l = Math.hypot(q - p, y - z), d = [-(y - z) / l, (q - p) / l], v = (u, h, w) => V(u + d[0] * h, o + w, h * d[1] + (u === p ? z : y)); for (const s of [-1, 1]) { const m = [v(p, -0.02, s * t), v(q, -0.02, s * t), v(q, 0.09, s * t), v(p, 0.09, s * t)]; both(...(flip === s > 0 ? m : m.reverse()), rib); } const m = [v(p, 0.09, t), v(q, 0.09, t), v(q, 0.09, -t), v(p, 0.09, -t)]; both(...(flip ? m : m.reverse()), rib); } };
        for (let i = 0; i <= n; i += 2) { const [p, z] = P(i); bar([p, of, z], [p, ob, z], 0.035); } for (let j = 0; j <= bays; j++) { const o = of + ((ob - of) * j) / bays; for (let i = 0; i < n; i++) { const [p, z] = P(i), [q, y] = P(i + 1); bar([p, o, z], [q, o, y], j % 3 ? 0.035 : 0.07); } } }
    }
  };
})();
