/* What a hospital wears outside (a design's features, js/civic-designs.js), and what stands on its grounds
 * (js/hospital-carve.js):
 *   hospital-front    a wide roof out over the front doors and half the lane before them, HOSPITAL along its edge, a blue
 *                     sign with a white H up on the wall
 *   emergency-front   a red roof over the emergency ward's doors, EMERGENCY along its edge
 * hospital3d.draw(K, f, has)   as js/museum-3d.js
 * hospital3d.grounds(T, L, low)   the ambulances' bay, the helipad, the garden; T: js/campus-3d.js's own tools
 */
(function () {
  const MB = window.MB, H3 = (MB.hospital3d = {}), PI = Math.PI;
  // each letter's strokes in a box 5 wide and 7 high: [x0, x1, z0, z1]
  const S5 = {
    H: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 4, 3, 4]], O: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], S: [[1, 5, 6, 7], [0, 1, 4, 6], [1, 4, 3, 4], [4, 5, 1, 3], [0, 4, 0, 1]], P: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4]], I: [[1, 4, 6, 7], [2, 3, 1, 6], [1, 4, 0, 1]], T: [[0, 5, 6, 7], [2, 3, 0, 6]], A: [[0, 1, 0, 6], [4, 5, 0, 6], [1, 4, 6, 7], [1, 4, 3, 4]], L: [[0, 1, 0, 7], [1, 5, 0, 1]],
    E: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4], [1, 5, 0, 1]], M: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 4.5, 6.5], [3, 4, 4.5, 6.5], [2, 3, 3, 5]], R: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [3, 4, 1.5, 3], [4, 5, 0, 1.5]], G: [[0, 1, 1, 6], [1, 5, 6, 7], [1, 4, 0, 1], [4, 5, 0, 3.5], [2.5, 4, 2.6, 3.5]], N: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 4, 6], [2, 3, 3, 5], [3, 4, 1, 4]], C: [[0, 1, 1, 6], [1, 5, 6, 7], [1, 5, 0, 1]], Y: [[0, 1, 4, 7], [4, 5, 4, 7], [1, 4, 3, 4], [2, 3, 0, 3]],
    U: [[0, 1, 1, 7], [4, 5, 1, 7], [1, 4, 0, 1]], D: [[0, 1, 0, 7], [1, 4, 6, 7], [1, 4, 0, 1], [4, 5, 1, 6]], F: [[0, 1, 0, 7], [1, 5, 6, 7], [1, 4, 3, 4]], K: [[0, 1, 0, 7], [1, 2, 3, 4], [2, 3, 4, 5.2], [3, 5, 5.2, 7], [2, 3, 1.8, 3], [3, 5, 0, 1.8]], W: [[0, 1, 0, 7], [4, 5, 0, 7], [1, 2, 0.5, 2.5], [3, 4, 0.5, 2.5], [2, 3, 2, 4]], J: [[3, 4, 1, 7], [1, 3, 0, 1], [0, 1, 1, 2.5]], B: [[0, 1, 0, 7], [1, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [4, 5, 1, 3], [1, 4, 0, 1]],
    0: [[0, 1, 1, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 0, 1]], 1: [[2, 3, 0, 7], [1, 2, 5, 6], [1, 4, 0, 1]], 2: [[0, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [0, 1, 1, 3], [0, 5, 0, 1]], 3: [[0, 4, 6, 7], [4, 5, 4, 6], [1, 4, 3, 4], [4, 5, 1, 3], [0, 4, 0, 1]], 4: [[0, 1, 3, 7], [1, 3, 2.6, 3.6], [3, 4, 0, 7], [4, 5, 2.6, 3.6]], 5: [[0, 5, 6, 7], [0, 1, 4, 6], [0, 4, 3, 4], [4, 5, 1, 3], [0, 4, 0, 1]], 6: [[0, 1, 1, 6], [1, 5, 6, 7], [1, 4, 3, 4], [4, 5, 1, 3], [1, 4, 0, 1]], 7: [[0, 5, 6, 7], [4, 5, 4, 6], [3, 4, 2, 4], [2, 3, 0, 2]], 8: [[0, 1, 4, 6], [0, 1, 1, 3], [4, 5, 4, 6], [4, 5, 1, 3], [1, 4, 6, 7], [1, 4, 3, 4], [1, 4, 0, 1]], 9: [[0, 1, 4, 6], [4, 5, 1, 6], [1, 4, 6, 7], [1, 4, 3, 4], [0, 4, 0, 1]], '-': [[1, 4, 3, 4]],
    V: [[0, 1, 2.2, 7], [4, 5, 2.2, 7], [1, 2, 0.8, 2.6], [3, 4, 0.8, 2.6], [2, 3, 0, 1.4]],
  };
  // a word's strokes, h high, about 0: each [from, to, foot, top]
  const word = (t, h) => { const w = h * 0.72, g = h * 0.3, L = t.length * w + (t.length - 1) * g; return [...t].flatMap((ch, i) => (S5[ch] || []).map(([a, b, c, e]) => { const m = -L / 2 + i * (w + g); return [m + (a / 5) * w, m + (b / 5) * w, (c / 7) * h, (e / 7) * h]; })); };
  H3.word = word;
  H3.draw = (K, f, has) => {
    const { geo, col, shade } = K, { mx, my, tx, ty, nx, ny, len, z0, top, fh, low } = f, ang = Math.atan2(-ty, tx);
    // u along the wall from its middle, o out of it
    const at = (u, o) => [mx + tx * u + nx * o, my + ty * u + ny * o], box = (u0, u1, o0, o1, a, c, k) => { const p = at((u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], (u1 - u0) / 2, (c - a) / 2, (o1 - o0) / 2, ang, k); };
    const sd = tx * -ny + ty * nx > 0 ? 1 : -1, white = col(0xf4f3ee), blue = col(0x1d5fa6), red = col(0xb3231f), stone = col(0xe9e4d8), steel = col(0x8d949a), glow = col(0xfff3d6);
    const words = (t, mid, z, h, o, k) => { for (const [a, b, c, e] of word(t, h)) { const p = mid + sd * a, q = mid + sd * b; box(Math.min(p, q), Math.max(p, q), o, o + 0.05, z + c, z + e, k); } };
    const op = (f.ops || []).filter((q) => /door/.test(q.kind || '')).sort((p, q) => Math.abs(p.x - len / 2) - Math.abs(q.x - len / 2))[0], u = op ? op.x - len / 2 : 0;
    const roof = (W, D, posts, k, text, h) => {
      const zc = z0 + 3.1, H = 0.7; box(u - W / 2, u + W / 2, 0, D, zc, zc + H, k); box(u - W / 2 - 0.05, u + W / 2 + 0.05, 0, D + 0.05, zc + H, zc + H + 0.09, stone); words(text, u, zc + (H - h) / 2, h, D, white);
      if (!low) for (let x = -W / 2 + 1; x < W / 2 - 0.6; x += 1.6) for (let y = 0.9; y < D - 0.4; y += 1.7) box(u + x, u + x + 0.5, y, y + 0.5, zc - 0.03, zc, glow);
      for (const g of [-1, 1]) for (const o of posts) { const c = u + g * (W / 2 - 0.7); box(c - 0.2, c + 0.2, o - 0.2, o + 0.2, z0 - 0.1, zc, stone); box(c - 0.27, c + 0.27, o - 0.27, o + 0.27, z0 - 0.1, z0 + 0.35, shade(stone, 0.82)); }
    };
    if (has('hospital-front')) {
      roof(11, 7.6, [3.7], blue, 'HOSPITAL', 0.46);
      // (the sign: high on the wall at the end away from emergency)
      const c = -len / 2 + 0.45, z = z0 + fh * 2 - 0.6; for (const g of [0.55, 1.75]) box(c - 0.04, c + 0.04, 0, 0.3, z + g, z + g + 0.08, steel); box(c - 0.14, c + 0.14, 0.3, 2.4, z, z + 2.3, blue); for (const s of [-1, 1]) for (const [a, b, p, q] of S5.H) box(c + s * 0.14 - (s < 0 ? 0.03 : 0), c + s * 0.14 + (s < 0 ? 0 : 0.03), 0.62 + (a / 5) * 1.46, 0.62 + (b / 5) * 1.46, z + 0.3 + (p / 7) * 1.7, z + 0.3 + (q / 7) * 1.7, white);
      // (a pale band under the roof's edge)
      box(-len / 2, len / 2, 0, 0.07, top - 0.55, top - 0.3, stone);
    }
    if (has('emergency-front')) roof(7.2, 3.9, [3.5], red, 'EMERGENCY', 0.44);
  };

  H3.grounds = (T, L, low) => {
    const { box, bar, post, quad, line, arc, prism, geo, world, col, shade, Z0 } = T, of = (k) => L.areas.filter((a) => a.kind === k), one = (k) => of(k)[0], white = col(0xf2f1ec), red = col(0xb3231f), yellow = col(0xe0b52e), conc = col(0xc2beb4), steel = col(0x9aa0a6), side = L.side || 1, blue = col(0x1d5fa6);
    // ---- the ambulances' bay: a floor of concrete in two lanes, a red roof over it on four posts, EMERGENCY to the street
    const A = one('ambulance bay');
    if (A) {
      const [u0, v0, u1, v1] = A.rect, z = Z0 + 0.07, t = Z0 + 3.35, e = side > 0 ? u1 : u0, vm = (v0 + v1) / 2; box(u0, v0, u1, v1, Z0 - 0.3, z, conc); box(u0, v0 + 0.1, u1, v1 - 0.1, t, t + 0.75, red); box(Math.min(u0, u0 - 0.04), v0 + 0.04, u1 + 0.04, v1 - 0.04, t + 0.75, t + 0.84, white);
      for (const v of [v0 + 0.5, v1 - 0.5]) for (const u of [side > 0 ? u1 - 0.6 : u0 + 0.6, side > 0 ? u0 + 0.5 : u1 - 0.5]) { box(u - 0.17, v - 0.17, u + 0.17, v + 0.17, z, t, white); box(u - 0.24, v - 0.24, u + 0.24, v + 0.24, z, z + 0.9, yellow); }
      for (const [a, b, c, q] of word('EMERGENCY', 0.46)) { box((u0 + u1) / 2 + a, v0 + 0.05, (u0 + u1) / 2 + b, v0 + 0.1, t + 0.15 + c, t + 0.15 + q, white); const o = side > 0 ? [u1, u1 + 0.05] : [u0 - 0.05, u0]; box(o[0], vm + side * a < vm + side * b ? vm + side * a : vm + side * b, o[1], Math.max(vm + side * a, vm + side * b), t + 0.15 + c, t + 0.15 + q, white); }
      if (!low) { for (const v of [vm - 2.6, vm + 2.6]) line([u0 + 1.6, v], [u1 - 0.3, v], z + 0.012, 0.12, white); for (let u = u0 + 1.2; u < u1 - 0.8; u += 2) for (const v of [v0 + 1.6, vm, v1 - 1.6]) box(u, v - 0.3, u + 0.6, v + 0.3, t - 0.03, t, col(0xfff3d6)); const w = side > 0 ? u0 + 1.1 : u1 - 1.1; for (const v of [vm - 2.0, vm + 2.0]) { post(w, v, z, z + 0.95, 0.1, yellow, 10); post(w, v, z + 0.95, z + 1.0, 0.1, shade(yellow, 0.85), 10); } } void e;
    }
    // ---- the helipad: a square of concrete, its ring and its H, green lamps round it, a windsock at a corner
    const P = one('helipad');
    if (P) {
      const [u0, v0, u1, v1] = P.rect, c = [(u0 + u1) / 2, (v0 + v1) / 2], z = Z0 + 0.12, R = (u1 - u0) / 2; box(u0, v0, u1, v1, Z0 - 0.4, z, conc); for (const q of [[u0 + 0.25, v0 + 0.25, u1 - 0.25, v0 + 0.5], [u0 + 0.25, v1 - 0.5, u1 - 0.25, v1 - 0.25], [u0 + 0.25, v0 + 0.5, u0 + 0.5, v1 - 0.5], [u1 - 0.5, v0 + 0.5, u1 - 0.25, v1 - 0.5]]) quad(...q, z + 0.012, yellow);
      arc(c, R * 0.74, 0, PI * 2, z + 0.013, 0.4, white); const h = R * 0.36; quad(c[0] - h * 0.75, c[1] - h, c[0] - h * 0.75 + 0.5, c[1] + h, z + 0.014, red); quad(c[0] + h * 0.75 - 0.5, c[1] - h, c[0] + h * 0.75, c[1] + h, z + 0.014, red); quad(c[0] - h * 0.75 + 0.5, c[1] - 0.25, c[0] + h * 0.75 - 0.5, c[1] + 0.25, z + 0.014, red);
      if (!low) for (let i = 0; i < 4; i++) for (const [u, v] of [[u0 + (i * (u1 - u0)) / 4, v0], [u1, v0 + (i * (v1 - v0)) / 4], [u1 - (i * (u1 - u0)) / 4, v1], [u0, v1 - (i * (v1 - v0)) / 4]]) { const q = [Math.max(u0 + 0.12, Math.min(u1 - 0.12, u)), Math.max(v0 + 0.12, Math.min(v1 - 0.12, v))]; post(q[0], q[1], z, z + 0.05, 0.1, steel, 8); post(q[0], q[1], z + 0.05, z + 0.14, 0.07, col(0x3fae5a), 8); }
      { const u = side > 0 ? u0 - 0.55 : u1 + 0.55, v = v1 - 0.4, H = 5; post(u, v, Z0 - 0.3, Z0 + H, 0.05, white, 8); const n = low ? 2 : 5; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = world(u + side * -1 * (0.1 + 1.6 * (a + b) / 2), v); void p; bar([u - side * (0.08 + 1.6 * a), v, Z0 + H - 0.2 - a * 0.25], [u - side * (0.08 + 1.6 * b), v, Z0 + H - 0.2 - b * 0.25], 0.42 - a * 0.2, i % 2 ? white : col(0xe07028)); } }
    }
    // ---- the garden: a round of paving with a basin in the middle, walks to it, beds of flowers, benches
    const Gd = one('garden');
    if (Gd) {
      const [u0, v0, u1, v1] = Gd.rect, w = u1 - u0, c = [(u0 + u1) / 2, (v0 + v1) / 2], z = Z0 + 0.05, pave = col(0xcbb89a), hedge = col(0x4f6b3a), r = Math.min(w / 2 - 0.9, 4.2), disc = (R, a, b, k, n) => { const p = world(c[0], c[1]); prism(geo, p[0], p[1], a, b, R, R, n, k); };
      disc(r, Z0 - 0.2, z, pave, low ? 10 : 28); box(c[0] - 0.8, v0 + 0.4, c[0] + 0.8, c[1] - r * 0.9, Z0 - 0.2, z - 0.004, pave); box(c[0] - 0.8, c[1] + r * 0.9, c[0] + 0.8, v1 - 0.4, Z0 - 0.2, z - 0.004, pave);
      if (r > 2) { disc(1.15, z, z + 0.45, conc, low ? 8 : 20); disc(0.98, z + 0.45, z + 0.46, col(0x5f93a8), low ? 8 : 20); disc(0.2, z + 0.46, z + 0.95, conc, 10); disc(0.42, z + 0.95, z + 1.03, conc, low ? 8 : 16); }
      const F = [0xc2557a, 0xe0b23c, 0xf0ece4, 0x8a5aa8, 0xd2603a].map(col), step = low ? 2.4 : 0.8; for (const [a, b] of [[v0 + 0.8, c[1] - r - 0.7], [c[1] + r + 0.7, v1 - 0.8]]) if (b - a > 1.4) for (const s of [-1, 1]) { const x0 = c[0] + s * 1.2, x1 = c[0] + s * Math.min(w / 2 - 0.6, 3.0), p = Math.min(x0, x1), q = Math.max(x0, x1); if (q - p < 0.7) continue; box(p, a, q, b, Z0 - 0.1, Z0 + 0.16, col(0x5a4636)); for (let u = p + 0.35; u < q - 0.2; u += step) for (let v = a + 0.35; v < b - 0.2; v += step) { const i = Math.abs(Math.floor(u * 7.3 + v * 3.1)) % 5, pt = world(u, v); prism(geo, pt[0], pt[1], Z0 + 0.14, Z0 + 0.42, 0.2, 0.3, 6, shade(hedge, 0.95 + i * 0.03)); prism(geo, pt[0], pt[1], Z0 + 0.42, Z0 + 0.52, 0.27, 0.15, 6, F[i]); } }
      if (!low && r > 2) for (const t of [0, PI]) { const u = c[0] + Math.cos(t) * (r - 0.75), wood = col(0x9a7a56); for (let i = 0; i < 3; i++) box(u - 0.22 + i * 0.15, c[1] - 0.8, u - 0.1 + i * 0.15, c[1] + 0.8, z + 0.4, z + 0.44, wood); for (const v of [c[1] - 0.6, c[1] + 0.55]) box(u - 0.2, v, u + 0.2, v + 0.06, z, z + 0.4, col(0x2a2c2e)); }
      // (a low hedge down the far side)
      const hu = side > 0 ? u0 + 0.35 : u1 - 0.35; box(hu - 0.3, v0 + 0.3, hu + 0.3, v1 - 0.3, Z0 - 0.1, Z0 + 0.85, hedge);
    }
    void blue;
  };
})();
