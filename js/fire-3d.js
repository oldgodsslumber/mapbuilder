/* What a fire station wears outside (a design's features, js/civic-designs.js):
 *   fire-front    a slab over the crew's door with FIRE STATION on its edge, the old eight-pointed cross over it, a red
 *                 lamp each side
 *   engine-front  a pale band over the engines' doors, each door's number on it, a lamp over each
 *   hose-tower    louvers near the top of the tower the hose dries in, the old bell under a little roof
 * fire3d.draw(K, f, has)   as js/museum-3d.js
 */
(function () {
  const MB = window.MB, F3 = (MB.fire3d = {}), PI = Math.PI;
  // each letter's strokes in a box 5 wide and 7 high: [x0, x1, z0, z1]
  const S5 = {
    F: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4]], I: [[1, 4, 6, 7], [2, 3, 1, 6], [1, 4, 0, 1]], R: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [3, 4, 1.5, 3], [4, 5, 0, 1.5]], E: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4], [1, 5, 0, 1]],
    S: [[1, 5, 6, 7], [0, 1, 4, 6], [1, 4, 3, 4], [4, 5, 1, 3], [0, 4, 0, 1]], T: [[0, 5, 6, 7], [2, 3, 0, 6]], A: [[0, 1, 0, 6], [4, 5, 0, 6], [1, 4, 6, 7], [1, 4, 3, 4]], O: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], N: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 4, 6], [2, 3, 3, 5], [3, 4, 1, 4]],
    1: [[2, 3, 1, 7], [1, 2, 5, 6], [1, 4, 0, 1]], 2: [[0, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [0, 1, 1, 3], [0, 5, 0, 1]], 3: [[0, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [4, 5, 1, 3], [0, 4, 0, 1]],
  };
  F3.draw = (K, f, has) => {
    const { geo, col, shade } = K, { mx, my, tx, ty, nx, ny, len, z0, top, low } = f, ang = Math.atan2(-ty, tx);
    // u along the wall from its middle, o out of it
    const at = (u, o) => [mx + tx * u + nx * o, my + ty * u + ny * o], box = (u0, u1, o0, o1, a, c, k) => { const p = at((u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], (u1 - u0) / 2, (c - a) / 2, (o1 - o0) / 2, ang, k); }, P = (u, o, z) => { const p = at(u, o); return K.w3(p[0], p[1], z); };
    const sd = tx * -ny + ty * nx > 0 ? 1 : -1, steel = col(0x3a3e42), red = col(0xa3201f), gold = col(0xd2a94e), white = col(0xf2f0ea), stone = col(0xe4ddcc);
    const words = (t, mid, z, h, o, k) => { const w = h * 0.72, g = h * 0.3, L = t.length * w + (t.length - 1) * g; [...t].forEach((ch, i) => { for (const [a, b, c, e] of S5[ch] || []) { const m = mid + sd * (-L / 2 + w / 2 + i * (w + g)), p = m + sd * ((a / 5) * w - w / 2), q = m + sd * ((b / 5) * w - w / 2); box(Math.min(p, q), Math.max(p, q), o, o + 0.04, z + (c / 7) * h, z + (e / 7) * h, k); } }); };
    if (has('fire-front')) {
      const op = (f.ops || []).filter((q) => /door/.test(q.kind || '')).sort((p, q) => Math.abs(p.x - len / 2) - Math.abs(q.x - len / 2))[0], u = op ? op.x - len / 2 : 0, zc = z0 + 2.95, W = 6.4;
      box(u - W / 2, u + W / 2, 0, 2.3, zc, zc + 0.75, red); box(u - W / 2 - 0.03, u + W / 2 + 0.03, 0, 2.33, zc + 0.75, zc + 0.83, stone); for (const g of [-1, 1]) box(u + g * (W / 2 - 0.35) - 0.09, u + g * (W / 2 - 0.35) + 0.09, 1.95, 2.13, z0 - 0.05, zc + 0.01, steel);
      words('FIRE STATION', u, zc + 0.17, 0.42, 2.3, white);
      // (the cross: four arms that widen outward, each end a blunt point, a round face in the middle)
      const R = 1.0, zm = zc + 0.98 + R; if (zm + R < top - 0.1) {
        const shape = (r, i) => [[-0.13, 0], [-0.17, 0.4], [-0.5, 0.83], [0, 1], [0.5, 0.83], [0.17, 0.4], [0.13, 0]].map(([a, b]) => [a * r, b * r]).map(([a, b]) => [a * Math.cos(i) - b * Math.sin(i), a * Math.sin(i) + b * Math.cos(i)]);
        for (const [r, o, k] of [[R, 0.06, gold], [R * 0.88, 0.1, red]]) for (let q = 0; q < 4; q++) { const l = shape(r, (q * PI) / 2), c = P(u, o, zm); for (let i = 0; i + 1 < l.length; i++) { const a = P(u + l[i][0], o, zm + l[i][1]), b = P(u + l[i + 1][0], o, zm + l[i + 1][1]); geo.tri(c, a, b, k); geo.tri(c, b, a, k); } }
        for (const [r, o, k] of [[0.3, 0.13, gold], [0.24, 0.15, white]]) { const N = low ? 8 : 20, c = P(u, o, zm); for (let i = 0; i < N; i++) { const a = P(u + Math.sin((i / N) * 2 * PI) * r, o, zm + Math.cos((i / N) * 2 * PI) * r), b = P(u + Math.sin(((i + 1) / N) * 2 * PI) * r, o, zm + Math.cos(((i + 1) / N) * 2 * PI) * r); geo.tri(c, a, b, k); geo.tri(c, b, a, k); } }
      }
      for (const s of [-1, 1]) { const x = u + s * 1.75; box(x - 0.05, x + 0.05, 0, 0.2, z0 + 2.36, z0 + 2.42, steel); box(x - 0.12, x + 0.12, 0.1, 0.34, z0 + 1.98, z0 + 2.36, col(0xd8332a)); if (!low) box(x - 0.15, x + 0.15, 0.07, 0.37, z0 + 2.36, z0 + 2.41, steel); }
    }
    if (has('engine-front')) {
      const ops = (f.ops || []).filter((q) => q.kind === 'door').sort((p, q) => p.x - q.x), z = z0 + Math.max(4.27, ...ops.map((q) => q.h || 0)) + 0.18;
      box(-len / 2, len / 2, 0, 0.06, z, z + 0.72, stone); box(-len / 2, len / 2, 0, 0.12, z + 0.72, z + 0.82, shade(stone, 0.92));
      ops.forEach((q, i) => {
        const u = q.x - len / 2, no = sd > 0 ? i + 1 : ops.length - i; words(String(no), u, z + 0.12, 0.48, 0.06, red); for (const s of [-1, 1]) { const x = u + s * (q.w / 2 + 0.24); box(x - 0.16, x + 0.16, 0, 0.1, z0 - 0.1, z, shade(stone, 0.97)); box(x - 0.13, x + 0.13, 0.1, 0.4, z0 - 0.1, z0 + 0.95, col(0xe0b83a)); }
        if (!low) for (const s of [-1, 1]) { const x = u + s * 0.95; box(x - 0.02, x + 0.02, 0.05, 0.62, z + 0.58, z + 0.62, steel); box(x - 0.16, x + 0.16, 0.45, 0.77, z + 0.46, z + 0.58, steel); box(x - 0.1, x + 0.1, 0.51, 0.71, z + 0.43, z + 0.46, white); }
      });
    }
    if (has('hose-tower') && f.poly) {
      // (on the top of all four walls: slats the damp goes out by, a band of stone under them)
      const n = f.poly.length, xy = (p) => (p[0] !== undefined ? p : [p.x, p.y]);
      for (let i = 0; i < n; i++) {
        const a = xy(f.poly[i]), b = xy(f.poly[(i + 1) % n]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2) continue; const x = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [x[1], -x[0]], g = Math.atan2(-x[1], x[0]), w = l * 0.5;
        const slab = (d0, d1, hw, za, zb, k) => geo.box((a[0] + b[0]) / 2 + o[0] * (d0 + d1) / 2, (za + zb) / 2, -((a[1] + b[1]) / 2 + o[1] * (d0 + d1) / 2), hw, (zb - za) / 2, (d1 - d0) / 2, g, k);
        slab(0, 0.09, l / 2 + 0.09, top - 2.42, top - 2.2, stone); slab(0, 0.05, w / 2 + 0.12, top - 2.0, top - 0.5, stone); slab(0.05, 0.06, w / 2, top - 1.9, top - 0.6, col(0x23282b)); const m = low ? 3 : 9; for (let j = 0; j < m; j++) slab(0.06, 0.13, w / 2, top - 1.88 + (1.28 * j) / m, top - 1.88 + (1.28 * (j + 0.55)) / m, shade(stone, 0.85));
      }
    }
  };
})();
