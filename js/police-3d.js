/* What a police station wears outside (a design's features, js/civic-designs.js):
 *   police-front   a slab over the doors with its word on the edge, the shield over it, a blue lamp each side of the
 *                  doors (the flag, the gate and the yard: js/station-carve.js)
 *   radio-mast     a lattice mast on the roof, its dishes and aerials
 * police3d.draw(K, f, has)   as js/museum-3d.js
 */
(function () {
  const MB = window.MB, P3 = (MB.police3d = {});
  // each letter's strokes in a box 5 wide and 7 high: [x0, x1, z0, z1]
  const S5 = { P: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4]], O: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], L: [[0, 1, 0, 7], [1, 5, 0, 1]], I: [[1, 4, 6, 7], [2, 3, 1, 6], [1, 4, 0, 1]], C: [[0, 1, 1, 6], [1, 5, 6, 7], [1, 5, 0, 1]], E: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4], [1, 5, 0, 1]] };
  P3.draw = (K, f, has) => {
    const { geo, col } = K, { mx, my, tx, ty, nx, ny, len, z0, top, low } = f, ang = Math.atan2(-ty, tx);
    // u along the wall from its middle, o out of it
    const at = (u, o) => [mx + tx * u + nx * o, my + ty * u + ny * o], box = (u0, u1, o0, o1, a, c, k) => { const p = at((u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], (u1 - u0) / 2, (c - a) / 2, (o1 - o0) / 2, ang, k); };
    const sd = tx * -ny + ty * nx > 0 ? 1 : -1, steel = col(0x3a3e42), navy = col(0x24385f), gold = col(0xd2a94e), white = col(0xf2f0ea);
    if (has('police-front')) {
      // (the doors: the glass one nearest the middle of the wall)
      const op = (f.ops || []).filter((q) => /door/.test(q.kind || '')).sort((p, q) => Math.abs(p.x - len / 2) - Math.abs(q.x - len / 2))[0], u = op ? op.x - len / 2 : 0, zc = z0 + 2.95, W = 5.4;
      box(u - W / 2, u + W / 2, 0, 2.7, zc, zc + 0.75, navy); box(u - W / 2 - 0.03, u + W / 2 + 0.03, 0, 2.73, zc + 0.75, zc + 0.83, steel); for (const g of [-1, 1]) box(u + g * (W / 2 - 0.35) - 0.09, u + g * (W / 2 - 0.35) + 0.09, 2.3, 2.48, z0 - 0.05, zc + 0.01, steel);
      box(u - W / 2, u + W / 2, 0, 2.9, z0 - 0.3, z0 - 0.002, col(0xb9b3a6)); // (paved up to the doors)
      const h = 0.46, w = 0.36, g = 0.16, L = 6 * w + 5 * g; [...'POLICE'].forEach((ch, i) => { for (const [a, b, c, e] of S5[ch]) { const m = u + sd * (-L / 2 + w / 2 + i * (w + g)), p = m + sd * ((a / 5) * w - w / 2), q = m + sd * ((b / 5) * w - w / 2); box(Math.min(p, q), Math.max(p, q), 2.7, 2.74, zc + 0.15 + (c / 7) * h, zc + 0.15 + (e / 7) * h, white); } });
      // (the shield, narrowing to its point, a star on it)
      const zs = zc + 1.35, H = Math.min(2.3, top - zs - 0.9), n = low ? 4 : 26; if (H > 0.6) for (const [s, o, k] of [[1, 0.06, gold], [0.86, 0.09, navy]]) for (let i = 0; i < n; i++) { const a = i / n, v = (i + 0.5) / n, hw = 0.52 * H * s * (v > 0.55 ? 1 : Math.sqrt(1 - ((0.55 - v) / 0.55) ** 2) * 0.98 + 0.02), zm = zs + H / 2; box(u - hw / 1.25, u + hw / 1.25, 0, o, zm + (a - 0.5) * H * s, zm + (a + 1 / n - 0.5) * H * s, k); }
      if (!low && H > 0.6) { const zm = zs + H * 0.55, N = 7, R = H * 0.27, pt = (t, r, o) => { const p = at(u + Math.sin(t) * r, o); return K.w3(p[0], p[1], zm + Math.cos(t) * r); }, c = pt(0, 0, 0.15); for (let i = 0; i < N * 2; i++) { const a = pt((i * Math.PI) / N, i % 2 ? R * 0.55 : R, 0.1), b = pt(((i + 1) * Math.PI) / N, i % 2 ? R : R * 0.55, 0.1), k = i % 2 ? gold : K.shade(gold, 0.82); geo.tri(c, a, b, k); geo.tri(c, b, a, k); } }
      for (const s of [-1, 1]) { const x = u + s * (W / 2 + 0.05); box(x - 0.05, x + 0.05, 0, 0.2, z0 + 2.5, z0 + 2.56, steel); box(x - 0.13, x + 0.13, 0.12, 0.38, z0 + 2.12, z0 + 2.5, col(0x3f7fe0)); if (!low) box(x - 0.16, x + 0.16, 0.09, 0.41, z0 + 2.5, z0 + 2.55, steel); }
    }
    if (has('radio-mast') && f.poly) {
      // (at the back corner of the roof away from the street, three legs braced to a point)
      let u0 = 1e9, u1 = -1e9, o0 = 1e9; for (const p of f.poly) { const x = p[0] !== undefined ? p[0] : p.x, y = p[1] !== undefined ? p[1] : p.y, u = (x - mx) * tx + (y - my) * ty, o = (x - mx) * nx + (y - my) * ny; u0 = Math.min(u0, u); u1 = Math.max(u1, u); o0 = Math.min(o0, o); }
      const cu = sd > 0 ? u1 - 6 : u0 + 6, co = o0 + 3.4, H = 11, z = top - 0.05, red = col(0xc8483a), pale = col(0xe6e4dc), w = (t) => 0.62 * (1 - t) + 0.12, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], n = low ? 3 : 11;
      box(cu - 1, cu + 1, co - 1, co + 1, z, z + 0.25, col(0x9a9a96)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, k = Math.floor((i * 5) / n) % 2 ? pale : red, m = w((a + b) / 2), za = z + 0.25 + a * H, zb = z + 0.25 + b * H; for (const [p, q] of legs) box(cu + p * m - 0.035, cu + p * m + 0.035, co + q * m - 0.035, co + q * m + 0.035, za, zb + 0.01, k); if (low) continue; const m2 = w(b); for (const g of [-1, 1]) { box(cu - m2, cu + m2, co + g * m2 - 0.02, co + g * m2 + 0.02, zb - 0.04, zb, k); box(cu + g * m2 - 0.02, cu + g * m2 + 0.02, co - m2, co + m2, zb - 0.04, zb, k); } }
      const zt = z + 0.25 + H; box(cu - 0.03, cu + 0.03, co - 0.03, co + 0.03, zt, zt + 2.4, pale); box(cu - 0.09, cu + 0.09, co - 0.09, co + 0.09, zt + 2.4, zt + 2.6, col(0xe0402e)); if (!low) { for (const [t, g] of [[0.62, 1], [0.8, -1]]) { const zz = z + t * H, m = w(t); box(cu + g * m, cu + g * (m + 0.5), co - 0.03, co + 0.03, zz, zz + 0.05, steel); const e = cu + g * (m + 0.5); box(e - 0.05, e + 0.05, co - 0.42, co + 0.42, zz - 0.42, zz + 0.42, white); } for (const g of [-1, 1]) box(cu + g * 0.7 - 0.02, cu + g * 0.7 + 0.02, co - 0.02, co + 0.02, zt - 1.1, zt + 0.6, pale), box(Math.min(cu, cu + g * 0.72), Math.max(cu, cu + g * 0.72), co - 0.02, co + 0.02, zt - 0.7, zt - 0.66, pale); }
    }
  };
})();
