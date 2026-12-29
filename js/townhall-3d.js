/* What a town hall wears outside (a design's features, js/civic-designs.js):
 *   town-front   the porch over its doors, its name across it: one story high with a railing on top on a small hall, two
 *                stories of columns under a pediment on a larger one; a lamp each side of the doors
 *   town-clock   a clock tower up through the middle of the roof: four faces, a belfry, a cap and a weathervane
 * townhall3d.draw(K, f, has)   as js/museum-3d.js, and: f.peak how high the roof goes. Returns how high it all goes
 * townhall3d.grounds(T, L, low)   the hedges, the benches, the lamps and the memorial on its lawns; T: js/campus-3d.js's own tools
 */
(function () {
  const MB = window.MB, T3 = (MB.townhall3d = {}), PI = Math.PI;
  // each letter's strokes in a box 5 wide and 7 high: [x0, x1, z0, z1]
  const S5 = {
    T: [[0, 5, 6, 7], [2, 3, 0, 6]], O: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], W: [[0, 1, 0, 7], [4, 5, 0, 7], [2, 3, 0.8, 4], [1, 2, 0, 1.2], [3, 4, 0, 1.2]], N: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 4, 6], [2, 3, 2.5, 4.5], [3, 4, 1, 3]],
    H: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 4, 3, 4]], A: [[0, 1, 0, 6], [4, 5, 0, 6], [1, 4, 6, 7], [1, 4, 3, 4]], L: [[0, 1, 0, 7], [1, 5, 0, 1]],
  };
  T3.draw = (K, f, has) => {
    const { geo, col, w3 } = K, { mx, my, tx, ty, nx, ny, len, z0, top, low, trim, wall, roof } = f, ang = Math.atan2(-ty, tx); let high = f.peak || top;
    // u along the wall from its middle, o out of it
    const at = (u, o) => [mx + tx * u + nx * o, my + ty * u + ny * o], V = (u, o, z) => { const p = at(u, o); return w3(p[0], p[1], z); }, box = (u0, u1, o0, o1, a, c, k) => { const p = at((u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], Math.abs(u1 - u0) / 2, (c - a) / 2, Math.abs(o1 - o0) / 2, ang, k); };
    const sd = tx * -ny + ty * nx > 0 ? 1 : -1, both = (a, b, c, d, k) => { geo.quad(a, b, c, d, k); geo.quad(d, c, b, a, k); }, tri = (a, b, c, k) => { geo.tri(a, b, c, k); geo.tri(c, b, a, k); };
    // a flat piece seen from one side only: the one away from the point m
    const out = (m, a, b, c, d, k) => { const q = V(...m), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; if (n[0] * (a[0] - q[0]) + n[1] * (a[1] - q[1]) + n[2] * (a[2] - q[2]) > 0) geo.quad(a, b, c, d, k); else geo.quad(d, c, b, a, k); };
    const iron = col(0x34383c), gold = col(0xcaa14a), pale = col(0xf4f0e4), dark = col(0x2b2f33), stone = col(0xbdb7a9), base = col(0x9d978a);
    // a round thing of rings [radius, z], from below up
    const turned = (u, o, rings, k, n = low ? 6 : 14) => { for (let j = 0; j + 1 < rings.length; j++) { const [r, z] = rings[j], [s, y] = rings[j + 1]; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, c = K.shade(k, 0.9 + 0.1 * Math.cos(a - 0.6)); out([u, o, (z + y) / 2], V(u + Math.sin(a) * r, o + Math.cos(a) * r, z), V(u + Math.sin(b) * r, o + Math.cos(b) * r, z), V(u + Math.sin(b) * s, o + Math.cos(b) * s, y), V(u + Math.sin(a) * s, o + Math.cos(a) * s, y), c); } } };
    if (has('town-front')) {
      const op = (f.ops || []).filter((q) => /door/.test(q.kind || '')).sort((p, q) => Math.abs(p.x - len / 2) - Math.abs(q.x - len / 2))[0], u = op ? op.x - len / 2 : 0, grand = len > 27, W = grand ? Math.min(11, len * 0.27) : 6, O = grand ? 3 : 2.4, cols = len > 33 ? 6 : 4, zc = grand ? top - 1.15 : z0 + 3.15, eh = grand ? 0.95 : 0.7, half = W / 2;
      // (its floor, two steps down from it to the walk)
      box(u - half - 0.3, u + half + 0.3, 0, O + 0.25, z0 - 0.5, z0 - 0.002, stone); for (const [i, h] of [[1, 0.15], [2, 0.3]]) box(u - half - 0.3, u + half + 0.3, O + 0.25 + (i - 1) * 0.34, O + 0.25 + i * 0.34, z0 - 0.6, z0 - h, K.shade(stone, 1 - i * 0.05));
      // (the columns: a square foot, the shaft drawn in a little toward the top, a cap; flat ones on the wall behind)
      const r = grand ? 0.3 : 0.17, gap = (W - 0.9) / (cols - 1), xs = Array.from({ length: cols }, (_, i) => u - half + 0.45 + i * gap + (cols > 2 && i === cols / 2 - 1 ? -Math.max(0, 1.25 - gap / 2) : cols > 2 && i === cols / 2 ? Math.max(0, 1.25 - gap / 2) : 0));
      for (const x of xs) { box(x - r * 1.35, x + r * 1.35, O - 0.42 - r * 1.35, O - 0.42 + r * 1.35, z0 - 0.01, z0 + 0.18, trim); turned(x, O - 0.42, [[r * 1.2, z0 + 0.18], [r * 1.2, z0 + 0.27], [r, z0 + 0.3], [r, z0 + (zc - z0) * 0.4], [r * 0.84, zc - 0.3], [r * 1.02, zc - 0.26], [r * 1.02, zc - 0.2], [r * 1.25, zc - 0.13]], trim); box(x - r * 1.4, x + r * 1.4, O - 0.42 - r * 1.4, O - 0.42 + r * 1.4, zc - 0.13, zc + 0.01, trim); }
      if (!low) for (const g of [-1, 1]) box(u + g * (half - 0.45) - r, u + g * (half - 0.45) + r, 0, 0.12, z0, zc, trim);
      // (the beam over them, its name cut in gold)
      box(u - half, u + half, 0, O, zc, zc + eh, trim); box(u - half - 0.12, u + half + 0.12, 0, O + 0.12, zc + eh - 0.16, zc + eh, trim); box(u - half - 0.2, u + half + 0.2, 0, O + 0.2, zc + eh, zc + eh + 0.09, trim);
      const h = grand ? 0.5 : 0.34, w = h * 0.68, g = h * 0.3, s = 'TOWN HALL', L = s.length * (w + g) - g, zl = zc + (eh - 0.16 - h) / 2; [...s].forEach((ch, i) => { if (ch === ' ') return; for (const [a, b, c, e] of S5[ch]) { const m = u + sd * (-L / 2 + w / 2 + i * (w + g)), p = m + sd * ((a / 5) * w - w / 2), q = m + sd * ((b / 5) * w - w / 2); box(Math.min(p, q), Math.max(p, q), O, O + 0.035, zl + (c / 7) * h, zl + (e / 7) * h, dark); } });
      const zt = zc + eh + 0.09;
      if (grand) {
        // (the pediment: a board along each slope, the round seal in the middle; its roof back into the main one)
        const e = half + 0.2, rise = e * 0.42, back = -e * 0.95, P = (x, o, z) => V(u + x, o, z); tri(P(-e, O, zt), P(e, O, zt), P(0, O, zt + rise), K.shade(trim, 0.93));
        for (const t of [-1, 1]) { both(P(t * (e + 0.12), O + 0.22, zt - 0.02), P(0, O + 0.22, zt + rise + 0.14), P(0, back, zt + rise + 0.14), P(t * (e + 0.12), back, zt - 0.02), roof); both(P(t * (e + 0.12), O + 0.2, zt - 0.03), P(0, O + 0.2, zt + rise + 0.12), P(0, O + 0.2, zt + rise - 0.13), P(t * (e - 0.45), O + 0.2, zt - 0.03), trim); if (!low) both(P(t * (e + 0.12), O + 0.2, zt - 0.03), P(0, O + 0.2, zt + rise + 0.12), P(0, O, zt + rise + 0.12), P(t * (e + 0.12), O, zt - 0.03), trim); }
        const R = rise * 0.3, zm = zt + rise * 0.4, n = low ? 8 : 24, disc = (q, o, k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; tri(P(0, o, zm), P(Math.sin(a) * q, o, zm + Math.cos(a) * q), P(Math.sin(b) * q, o, zm + Math.cos(b) * q), k); } }; disc(R, O + 0.03, gold); disc(R * 0.86, O + 0.05, col(0x24385f)); if (!low) { disc(R * 0.5, O + 0.07, gold); disc(R * 0.4, O + 0.09, pale); }
      } else {
        // (a railing round the top of it)
        const zr = zt + 0.75; for (const x of [u - half + 0.1, u + half - 0.1]) { box(x - 0.09, x + 0.09, O - 0.19, O - 0.01, zt, zr + 0.1, trim); box(x - 0.045, x + 0.045, 0, O - 0.1, zr - 0.07, zr, trim); if (!low) for (let o = 0.25; o < O - 0.25; o += 0.16) box(x - 0.02, x + 0.02, o - 0.02, o + 0.02, zt, zr - 0.05, trim); }
        box(u - half + 0.1, u + half - 0.1, O - 0.145, O - 0.055, zr - 0.07, zr, trim); if (!low) for (let x = u - half + 0.3; x < u + half - 0.2; x += 0.16) box(x - 0.02, x + 0.02, O - 0.12, O - 0.08, zt, zr - 0.05, trim);
      }
      if (!low) for (const g of [-1, 1]) { const x = u + g * 1.45; box(x - 0.04, x + 0.04, 0, 0.16, z0 + 2.32, z0 + 2.38, iron); box(x - 0.09, x + 0.09, 0.1, 0.28, z0 + 1.98, z0 + 2.3, col(0xf6e6b8)); for (const p of [-1, 1]) for (const q of [0.1, 0.28]) box(x + p * 0.09 - 0.012, x + p * 0.09 + 0.012, q - 0.012, q + 0.012, z0 + 1.96, z0 + 2.32, iron); box(x - 0.12, x + 0.12, 0.07, 0.31, z0 + 2.3, z0 + 2.34, iron); }
    }
    if (has('town-clock') && f.poly) {
      const xs = f.poly.map((p) => (p[0] - mx) * tx + (p[1] - my) * ty), os = f.poly.map((p) => (p[0] - mx) * nx + (p[1] - my) * ny), u = (Math.min(...xs) + Math.max(...xs)) / 2, o = (Math.min(...os) + Math.max(...os)) / 2, s = len > 33 ? 2.05 : len > 27 ? 1.75 : 1.45, pk = f.peak || top;
      const sq = (m, a, c, k) => box(u - m, u + m, o - m, o + m, a, c, k), za = pk - s * 1.3, zb = pk + s * 0.5, zc = zb + s * 2.1, zd = zc + s * 1.75;
      sq(s, za, zb, wall); sq(s + 0.12, zb, zb + 0.16, trim); sq(s * 0.92, zb + 0.16, zc, wall); if (!low) for (const g of [-1, 1]) for (const q of [-1, 1]) box(u + g * s * 0.92 - 0.14, u + g * s * 0.92 + 0.05 * g + 0.14, o + q * s * 0.92 - 0.14, o + q * s * 0.92 + 0.14, zb + 0.16, zc, trim); sq(s * 1.1, zc, zc + 0.2, trim); sq(s * 1.02, zc + 0.2, zc + 0.3, trim);
      // (a clock on each side: a gold ring, a white face, twelve marks, its hands at ten past ten)
      const R = s * 0.62, zm = (zb + 0.16 + zc) / 2, n = low ? 10 : 28, e = s * 0.92; for (let q = 0; q < 4; q++) {
        const a0 = (q * PI) / 2, dx = Math.sin(a0), dy = Math.cos(a0), p = (x, z, out) => V(u + dx * (e + out) + dy * x, o + dy * (e + out) - dx * x, zm + z), ring = (r, r1, out, k) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; both(p(Math.sin(a) * r, Math.cos(a) * r, out), p(Math.sin(b) * r, Math.cos(b) * r, out), p(Math.sin(b) * r1, Math.cos(b) * r1, out), p(Math.sin(a) * r1, Math.cos(a) * r1, out), k); } };
        // (which way round it reads: x to the right as one stands before it)
        const rt = p(1, 0, 0), c0 = p(0, 0, 0), fw = p(0, 0, 1), cross = (rt[0] - c0[0]) * (fw[2] - c0[2]) - (rt[2] - c0[2]) * (fw[0] - c0[0]), m = cross > 0 ? 1 : -1, hand = (t, l, w, out, k) => { const c = Math.cos(t), d = Math.sin(t) * m, x = d * l, z = c * l; both(p(-c * w - d * 0.12, d * w - c * 0.12, out), p(c * w - d * 0.12, -d * w - c * 0.12, out), p(x + c * w * 0.5, z - d * w * 0.5, out), p(x - c * w * 0.5, z + d * w * 0.5, out), k); };
        ring(0, R, 0.06, pale); ring(R, R * 1.13, 0.09, gold); if (low) continue; for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI, c = Math.cos(t), d = Math.sin(t), w = i % 3 ? 0.022 : 0.04, r1 = R * (i % 3 ? 0.8 : 0.72), r2 = R * 0.93; both(p(d * r1 - c * w, c * r1 + d * w, 0.075), p(d * r1 + c * w, c * r1 - d * w, 0.075), p(d * r2 + c * w, c * r2 - d * w, 0.075), p(d * r2 - c * w, c * r2 + d * w, 0.075), dark); }
        hand(((10 + 1 / 6) / 12) * 2 * PI, R * 0.52, 0.055, 0.09, dark); hand((1 / 6) * 2 * PI, R * 0.8, 0.038, 0.1, dark);
      }
      // (the belfry: posts at its corners, slats between them, a rail round its foot)
      const b = s * 0.78; for (const g of [-1, 1]) for (const q of [-1, 1]) box(u + g * b - 0.15, u + g * b + 0.15, o + q * b - 0.15, o + q * b + 0.15, zc + 0.3, zd, trim); sq(b - 0.13, zc + 0.3, zd, dark); if (!low) for (let z = zc + 0.55; z < zd - 0.1; z += 0.22) sq(b - 0.06, z, z + 0.05, K.shade(trim, 0.86)); sq(b + 0.27, zd, zd + 0.17, trim); sq(b + 0.17, zd + 0.17, zd + 0.24, trim);
      // (its cap, drawn in to a point, a ball and an arrow that turns with the wind)
      const q = b + 0.14, zr = zd + 0.24, rows = [[q, 0], [q * 0.94, s * 0.35], [q * 0.74, s * 0.75], [q * 0.4, s * 1.08], [q * 0.17, s * 1.35], [0.05, s * 1.95]]; for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 8) * 2 * PI, y = ((i + 1.5) / 8) * 2 * PI, [r, h] = rows[j], [r1, h1] = rows[j + 1], c = 1 / Math.cos(PI / 8); both(V(u + Math.sin(t) * r * c, o + Math.cos(t) * r * c, zr + h), V(u + Math.sin(y) * r * c, o + Math.cos(y) * r * c, zr + h), V(u + Math.sin(y) * r1 * c, o + Math.cos(y) * r1 * c, zr + h1), V(u + Math.sin(t) * r1 * c, o + Math.cos(t) * r1 * c, zr + h1), K.shade(roof, 0.88 + (i % 4) * 0.06)); }
      const zt = zr + s * 1.95; turned(u, o, [[0.03, zt - 0.05], [0.13, zt + 0.1], [0.03, zt + 0.25], [0.02, zt + 1.15]], gold, 8); box(u - 0.55, u + 0.55, o - 0.018, o + 0.018, zt + 0.78, zt + 0.83, gold); if (!low) { tri(V(u + 0.5, o, zt + 0.66), V(u + 0.85, o, zt + 0.805), V(u + 0.5, o, zt + 0.95), gold); tri(V(u - 0.72, o, zt + 1.0), V(u - 0.28, o, zt + 0.805), V(u - 0.72, o, zt + 0.6), gold); } high = Math.max(high, zt + 1.15);
    }
    return high;
  };

  T3.grounds = (T, L, low) => {
    const { box, post, prism, geo, world, col, shade, Z0 } = T, of = (k) => L.areas.filter((a) => a.kind === k), bl = of('building').map((a) => a.rect), u0 = Math.min(...bl.map((r) => r[0])), u1 = Math.max(...bl.map((r) => r[2])), v1 = Math.min(...bl.map((r) => r[1])), fw = of('front walk')[0].rect, d = (fw[0] + fw[2]) / 2;
    const hedge = col(0x4b6a38), wood = col(0x9a7a56), iron = col(0x2c3033), granite = col(0x9b9a97), bronze = col(0x6f5a3a), glow = col(0xfbeec6), G = (u, v) => T.G(u, v);
    // (clipped hedges under the windows)
    for (let u = u0 + 0.9; u + 0.8 < u1; u += 1.25) { if (u > fw[0] - 0.8 && u < fw[2] + 0.8) continue; const n = Math.abs(Math.round(u * 37)) % 7, k = 0.92 + (n / 7) * 0.16, h = 0.72 + (n % 5) * 0.03, p = world(u, v1 - 0.8); prism(geo, p[0], p[1], Z0 - 0.1, Z0 + h * 0.6, 0.52, 0.62, low ? 6 : 9, shade(hedge, k)); prism(geo, p[0], p[1], Z0 + h * 0.6, Z0 + h, 0.62, 0.32, low ? 6 : 9, shade(hedge, k * 1.08)); }
    // (a lamp each side of the walk where it leaves the paving: a post, four panes, a cap)
    for (const g of [-1, 1]) { const u = d + g * 1.75, v = fw[1] - 0.45, z = G(u, v); post(u, v, z - 0.2, z + 0.25, 0.13, iron, 8); post(u, v, z + 0.25, z + 2.5, 0.05, iron, low ? 5 : 8); box(u - 0.17, v - 0.17, u + 0.17, v + 0.17, z + 2.5, z + 2.55, iron); box(u - 0.13, v - 0.13, u + 0.13, v + 0.13, z + 2.55, z + 2.9, glow); if (!low) for (const a of [-1, 1]) for (const b of [-1, 1]) box(u + a * 0.14 - 0.018, v + b * 0.14 - 0.018, u + a * 0.14 + 0.018, v + b * 0.14 + 0.018, z + 2.55, z + 2.9, iron); box(u - 0.2, v - 0.2, u + 0.2, v + 0.2, z + 2.9, z + 2.95, iron); box(u - 0.11, v - 0.11, u + 0.11, v + 0.11, z + 2.95, z + 3.03, iron); }
    // (a bench each side of the paving, its back to the hedge)
    if (!low) for (const g of [-1, 1]) { const u = g < 0 ? fw[0] - 1.35 : fw[2] + 1.35, b0 = v1 - 2.35; if (u - 0.9 < u0 || u + 0.9 > u1) continue; for (let i = 0; i < 3; i++) box(u - 0.8, b0 + i * 0.15, u + 0.8, b0 + i * 0.15 + 0.12, Z0 + 0.42, Z0 + 0.46, wood); for (let i = 0; i < 2; i++) box(u - 0.8, b0 + 0.45, u + 0.8, b0 + 0.49, Z0 + 0.58 + i * 0.17, Z0 + 0.7 + i * 0.17, wood); for (const q of [-0.65, 0.65]) { box(u + q - 0.03, b0, u + q + 0.03, b0 + 0.42, Z0 - 0.1, Z0 + 0.42, iron); box(u + q - 0.03, b0 + 0.42, u + q + 0.03, b0 + 0.46, Z0 - 0.1, Z0 + 0.88, iron); } }
    // (the memorial: a granite block on two steps, a bronze plate of names toward the street, a wreath against its foot)
    for (const a of of('memorial')) {
      const r = a.rect, u = (r[0] + r[2]) / 2, v = (r[1] + r[3]) / 2, z = G(u, v); box(r[0], r[1], r[2], r[3], z - 0.3, z + 0.12, shade(granite, 0.92)); box(u - 0.85, v - 0.42, u + 0.85, v + 0.42, z + 0.12, z + 0.3, granite); box(u - 0.62, v - 0.2, u + 0.62, v + 0.2, z + 0.3, z + 1.72, shade(granite, 1.05)); box(u - 0.68, v - 0.26, u + 0.68, v + 0.26, z + 1.72, z + 1.84, granite); box(u - 0.42, v - 0.16, u + 0.42, v + 0.16, z + 1.84, z + 1.94, shade(granite, 1.05));
      box(u - 0.45, v - 0.225, u + 0.45, v - 0.2, z + 0.75, z + 1.55, bronze); if (low) continue; for (let i = 0; i < 9; i++) for (const g of [-1, 1]) { const w = 0.13 + ((i * 7 + (g > 0 ? 3 : 0)) % 5) * 0.012; box(u + g * 0.21 - w, v - 0.232, u + g * 0.21 + w, v - 0.225, z + 0.8 + i * 0.066, z + 0.825 + i * 0.066, col(0xc9a45e)); } box(u - 0.3, v - 0.232, u + 0.3, v - 0.225, z + 1.43, z + 1.49, col(0xc9a45e));
      for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, x = u + Math.cos(t) * 0.2, h = z + 0.56 + Math.sin(t) * 0.2; box(x - 0.055, v - 0.32, x + 0.055, v - 0.24, h - 0.055, h + 0.055, i === 9 ? col(0xa8262c) : shade(hedge, 0.85 + (i % 3) * 0.12)); }
    }
  };
})();
