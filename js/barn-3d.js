/* What makes a barn a barn (a farm's barn behind the house, a hay barn or tree farm's by the road, a ranch's, a machine
 * shed; js/buildings.js farmstead and B.FARMS), and the silo beside it. Drawn over the walls and roof js/view3d.js gives
 * every building; nothing here is stored, so old maps get it too.
 * barn3d.of(b, r, type)        the kind of barn a building or section is, or null: { style, roof, wall, vane, quilt, shed... }
 * barn3d.windows(B, wall)      the openings one wall keeps: [{ d, z, w, h }], clear of its big doors
 * barn3d.draw(K, f)            doors on rails, the hayloft's door and hoist, vents, stone base, side shed
 * barn3d.silo(K, s)            a round silo: bands, dome, ladder cage, blower pipe
 */
(function () {
  const MB = window.MB, B3 = (MB.barn3d = {}), KINDS = new Set(['haybarn', 'treefarm', 'canefield', 'ranch']);
  const METAL = /metal|corrugated/, RED = /^#(8a2f26|7a2a22|a0392c)$/;
  const LOOKS = ['classic', 'gray', 'dairy', 'shed'];
  B3.LOOKS = LOOKS;
  B3.of = (b, r, type) => {
    const B = MB.buildings, sec = !!b._sec;
    if (sec ? r.id !== 'barn' && !['Machine shed', 'Workshop', 'Cold store'].includes(r.name) : !KINDS.has(B.character(type)) || r.facades || r.structure) return null;
    const rng = B.rng(b.seed, 'barn3d'), steel = METAL.test(r.wallMaterial || ''), west = r.wallMaterial === 'log' || /^#(7a5a3c|6e5a48|8a7a66|5f4630)$/.test(r.wallColor || ''), jp = /^(rj|oki|okv|tky|jp)/.test(r.biome || b._biome || '');
    const q = rng(), gray = /^#(8a8378|6f6a60)$/.test(r.wallColor || '');
    const look = steel ? 'steel' : west ? 'west' : gray ? 'gray' : sec && RED.test(r.wallColor || '') && q < 0.24 ? 'dairy' : q < 0.62 ? 'classic' : 'shed';
    return { look, sec, steel, jp, wall: look === 'dairy' ? '#ece9df' : gray && !steel ? '#a39d92' : r.wallColor, vane: rng() < 0.7, cups: look === 'shed' ? 2 : 1, quilt: (look === 'classic' || look === 'gray') && rng() < 0.4 ? 1 + Math.floor(rng() * 3) : 0, tone: rng(), side: rng() < 0.5 ? 1 : -1, cross: rng() < 0.7 };
  };
  const wallOf = (poly, i) => { const a = poly[i], q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, tx = (q[0] - a[0]) / len, ty = (q[1] - a[1]) / len; return { a, len, tx, ty, nx: ty, ny: -tx, i }; };
  // which walls the roof's ridge ends over
  const gables = (poly, ridge) => { if (!ridge) return []; const dx = ridge[1][0] - ridge[0][0], dy = ridge[1][1] - ridge[0][1], L = Math.hypot(dx, dy) || 1; return poly.map((_, i) => wallOf(poly, i)).filter((w) => Math.abs((w.nx * dx + w.ny * dy) / L) > 0.9 && w.len > 3).map((w) => w.i); };
  // the big doors in a wall: [{ d, w, h, hole }] (hole: the everyday door cut in one of them)
  B3.doors = (look, r, poly, i, doorAt) => {
    const w = wallOf(poly, i), fh = r.floorHeight || r.height || 5, rule = r.facades && r.facades[i];
    if (look.sec) return ((rule && rule.openings) || []).filter((o) => o.door === 'garage').map((o) => ({ d: o.x, w: Math.min(o.w + (look.steel ? 0.8 : 0.4), w.len - 1.2), h: Math.min(o.h, fh - 0.5) }));
    if (doorAt == null) return [];
    const big = Math.min(look.steel ? 5.4 : 4.6, w.len * (w.len < 11 ? 0.32 : 0.4)), h = Math.min(4, fh - 0.75);
    return big < 2.4 || h < 2.5 ? [] : [{ d: Math.max(big / 2 + 0.3, Math.min(w.len - big / 2 - 0.3, doorAt)), w: big, h, hole: doorAt }];
  };
  B3.windows = (look, r, poly, i, list) => {
    const w = wallOf(poly, i), ds = B3.doors(look, r, poly, i, null);
    if (list) return list;
    if (ds.length) { const o = ds[0], room = (w.len - o.w) / 2; return room > 2.4 && !look.steel ? [-1, 1].map((s) => ({ d: o.d + s * (o.w / 2 + room / 2 + 0.1), z: 1.85, w: 0.85, h: 0.95 })) : []; }
    if (look.steel) return [];
    const n = Math.max(2, Math.floor(w.len / (look.look === 'dairy' ? 2.2 : 3.4))), g = w.len / n; return Array.from({ length: n }, (_, k) => ({ d: g * (k + 0.5), z: 1.8, w: 0.85, h: look.look === 'dairy' ? 0.7 : 0.95 }));
  };
  B3.draw = (K, f) => {
    const { geo, col, shade, beam, cyl, lathe, w3 } = K, { look, r, poly, z0, zG, top, peak, ridge, low, trim, wall, roof } = f, dairy = look.look === 'dairy', west = look.look === 'west', steel = look.steel, gray = look.look === 'gray';
    const white = steel ? shade(trim, 0.95) : west || gray ? shade(wall, gray ? 1.28 : 0.72) : dairy ? col(0x2f5a3a) : trim, iron = col(0x2a2a2c), dark = col(0x17130f), galv = col(0xa7acae);
    const at = (w, u, o) => [w.a[0] + w.tx * u + w.nx * o, w.a[1] + w.ty * u + w.ny * o];
    const box = (w, u0, u1, o0, o1, a, c, k) => { if (u1 - u0 < 0.005 || c - a < 0.005) return; const p = at(w, (u0 + u1) / 2, (o0 + o1) / 2); geo.box(p[0], (a + c) / 2, -p[1], (u1 - u0) / 2, (c - a) / 2, (o1 - o0) / 2, Math.atan2(-w.ty, w.tx), k); };
    const bar = (w, u0, a, u1, c, o, t, h, k) => { const p = at(w, u0, o), q = at(w, u1, o); beam(geo, [p[0], p[1], a], [q[0], q[1], c], t, h, k); };
    const walls = poly.map((_, i) => wallOf(poly, i)), ends = gables(poly, ridge), n1 = (x) => { const s = Math.sin(x * 91.7 + look.tone * 57) * 43758.5; return s - Math.floor(s); };
    // a leaf of boards in its frame: rails, stiles and a cross of boards
    const leaf = (w, u0, u1, a, c, o, k, hole) => {
      const W = u1 - u0, H = c - a, fr = Math.min(0.17, W * 0.1), at0 = hole && hole[0] < u1 && hole[1] > u0 ? hole : null, zc = at0 ? hole[2] : a;
      if (low) { if (at0) { box(w, u0, Math.max(u0, at0[0]), o, o + 0.07, a, c, k); box(w, Math.min(u1, at0[1]), u1, o, o + 0.07, a, c, k); box(w, Math.max(u0, at0[0]), Math.min(u1, at0[1]), o, o + 0.07, zc, c, k); } else box(w, u0, u1, o, o + 0.07, a, c, k); }
      else { const n = Math.max(2, Math.round(W / (steel ? 0.24 : 0.28))), g = W / n; for (let j = 0; j < n; j++) { const p = u0 + j * g, q = p + g, m = at0 && p < at0[1] - 0.02 && q > at0[0] + 0.02 ? zc : a, d = steel ? (j % 2) * 0.025 : 0; for (const [x, y, z] of at0 && m > a ? [[p, Math.min(q, at0[0]), a], [Math.max(p, at0[0]), Math.min(q, at0[1]), m], [Math.max(p, at0[1]), q, a]] : [[p, q, m]]) box(w, x + 0.006, y - 0.006, o, o + 0.055 + d, z, c, shade(k, steel ? 0.96 + (j % 2) * 0.05 : 0.84 + n1(j + u0) * 0.24)); } box(w, u0, u1, o - 0.02, o + 0.012, at0 ? zc : a, c, dark); }
      const e = o + 0.06, t = e + 0.035, R = (x0, x1, y0, y1) => box(w, x0, x1, e, t, y0, y1, white);
      R(u0, u0 + fr, a, c); R(u1 - fr, u1, a, c); R(u0 + fr, u1 - fr, c - fr, c);
      const cut = (y0, y1) => { if (at0 && y0 < zc) { R(u0 + fr, Math.max(u0 + fr, at0[0]), y0, y1); R(Math.min(u1 - fr, at0[1]), u1 - fr, y0, y1); } else R(u0 + fr, u1 - fr, y0, y1); };
      cut(a, a + fr); if (steel) return;
      const zm = at0 ? Math.max(zc, a + H * 0.5) : a + H * 0.5; R(u0 + fr, u1 - fr, zm, zm + fr);
      const X = (y0, y1, both) => { const p = u0 + fr * 0.8, q = u1 - fr * 0.8, i = both || (u0 + u1) / 2 < (f.mid || 0); if (i || both) bar(w, p, y0, q, y1, e + 0.012, 0.03, fr * 0.9, white); if (!i || both) bar(w, p, y1, q, y0, e + 0.02, 0.03, fr * 0.9, white); };
      X(zm + fr * 0.9, c - fr * 0.9, look.cross); if (!at0) X(a + fr * 0.9, zm + fr * 0.1, look.cross);
    };
    const doorK = steel ? shade(wall, 0.9) : dairy ? col(0x3a6a48) : gray ? shade(wall, 0.9) : shade(wall, 0.94);
    // ---- the big doors, hung from a rail
    const gaps = walls.map(() => []);
    for (const w of walls) for (const D of B3.doors(look, r, poly, w.i, w.i === f.doorI ? f.doorD : null)) {
      const a = z0 + 0.05, c = z0 + D.h, u0 = D.d - D.w / 2, u1 = D.d + D.w / 2; f.mid = D.d; gaps[w.i].push([u0 - 0.05, u1 + 0.05]);
      const hole = D.hole != null ? [D.hole - 0.6, D.hole + 0.6, z0 + 2.22] : null, o = 0.05;
      leaf(w, u0, D.d - 0.012, a, c, o, doorK, hole); leaf(w, D.d + 0.012, u1, a, c, o, doorK, hole);
      const r0 = Math.max(0.15, u0 - D.w * 0.42), r1 = Math.min(w.len - 0.15, u1 + D.w * 0.42);
      box(w, r0, r1, 0.02, 0.16, c + 0.06, c + 0.15, iron); // the rail, a board over it to keep the rain off
      box(w, r0 - 0.05, r1 + 0.05, 0.0, 0.3, c + 0.17, c + 0.215, shade(roof, 0.9)); box(w, r0 - 0.05, r1 + 0.05, 0.27, 0.3, c + 0.05, c + 0.17, white);
      if (!low) { for (const s of [-1, 1]) for (const e of [0.14, 0.86]) { const u = D.d + s * (D.w / 2) * e; box(w, u - 0.035, u + 0.035, 0.12, 0.18, c - 0.18, c + 0.11, iron); } for (const s of [-1, 1]) if (!hole) box(w, D.d + s * 0.26 - 0.02, D.d + s * 0.26 + 0.02, 0.17, 0.21, z0 + 1.0, z0 + 1.35, iron); }
      box(w, u0 - 0.1, u1 + 0.1, 0, 1.0, z0 - 0.3, z0 + 0.035, west ? col(0x6a5a48) : col(0x9c978c)); // the sill they run in over
      if (hole && !low) { box(w, hole[0] - 0.06, hole[0] + 0.05, 0.05, 0.16, z0, hole[2] + 0.06, white); box(w, hole[1] - 0.05, hole[1] + 0.06, 0.05, 0.16, z0, hole[2] + 0.06, white); box(w, hole[0], hole[1], 0.05, 0.16, hole[2] - 0.08, hole[2] + 0.06, white); }
    }
    // ---- a base of field stone (poured concrete under a metal shed)
    for (const w of walls) {
      const H = steel ? 0.3 : west ? 0.35 : 0.62, zb = Math.min(z0, zG) - 0.25, stone = steel ? col(0xa5a29a) : col(0x8d867a), cuts = gaps[w.i].concat(w.i === f.doorI && f.doorD != null ? [[f.doorD - 0.7, f.doorD + 0.7]] : []).sort((p, q) => p[0] - q[0]); let u = 0; const runs = [];
      for (const [p, q] of cuts) { if (p > u) runs.push([u, p]); u = Math.max(u, q); } if (u < w.len) runs.push([u, w.len]);
      for (const [p, q] of runs) {
        box(w, p - (p ? 0 : 0.058), q + (q >= w.len ? 0.058 : 0), 0, 0.058, zb, z0 + H, shade(stone, 0.72)); /* (a hair proud of the plinth js/view3d.js foundation gives every building, 0.05 out: never in one plane with it) */ if (steel || low) continue;
        for (let row = 0; row < 3; row++) for (let x = p - (row % 2) * 0.25, j = 0; x < q; j++) { const L = 0.38 + n1(j * 3.1 + row * 17 + w.i * 5) * 0.42, g = 0.025, z = z0 - 0.12 + row * 0.245; box(w, Math.max(p, x) + g, Math.min(q, x + L) - g, 0.04, 0.075 + n1(j + row * 7) * 0.025, z + g, z + 0.245 - g * 0.4, shade(stone, 0.78 + n1(j * 7.7 + row * 3 + w.i) * 0.5)); x += L; }
        box(w, p, q, 0.02, 0.13, z0 + H, z0 + H + 0.05, west ? shade(wall, 0.8) : white);
      }
    }
    if (!ridge || peak < top + 0.8) return;
    // ---- the hayloft: its door in the gable, the beam and pulley over it
    const rise = peak - top, front = f.fd ? ends.slice().sort((p, q) => walls[q].nx * f.fd[0] + walls[q].ny * f.fd[1] - walls[p].nx * f.fd[0] - walls[p].ny * f.fd[1]) : ends;
    front.forEach((i, n) => {
      const w = walls[i], u = w.len / 2, big = west ? 1.25 : 1, lw = Math.min(1.9 * big, w.len * 0.2), lh = Math.min(2.1 * big, rise * 0.42), a = top + Math.min(0.35, rise * 0.08), hoist = n === 0 && !steel;
      if (steel) { if (rise > 1.6) { const s = 0.5, z = top + rise * 0.5; box(w, u - s, u + s, 0, 0.05, z - s * 0.8, z + s * 0.8, dark); for (let k = 0; k < (low ? 0 : 6); k++) box(w, u - s, u + s, 0.03, 0.1, z - s * 0.8 + k * s * 0.27, z - s * 0.8 + k * s * 0.27 + 0.05, white); } return; }
      f.mid = u; leaf(w, u - lw / 2, u - 0.01, a, a + lh, 0.03, doorK); leaf(w, u + 0.01, u + lw / 2, a, a + lh, 0.03, doorK);
      box(w, u - lw / 2 - 0.12, u + lw / 2 + 0.12, 0, 0.1, a - 0.12, a, white); box(w, u - lw / 2 - 0.12, u + lw / 2 + 0.12, 0, 0.12, a + lh, a + lh + 0.13, white);
      if (!low) for (const s of [-1, 1]) for (const z of [0.16, 0.8]) box(w, u + s * (lw / 2 - 0.42) - 0.4, u + s * (lw / 2 - 0.42) + 0.4, 0.125, 0.145, a + lh * z, a + lh * z + 0.05, iron);
      // (a louvre above it, a painted star or a quilt square on some)
      const zv = a + lh + (peak - a - lh) * 0.42, vs = Math.min(0.42, (peak - a - lh) * 0.18);
      if (hoist) { const o = 1.5, z = peak - 0.5; box(w, u - 0.09, u + 0.09, -0.4, o, z - 0.11, z + 0.09, shade(wall, 0.7)); if (!low) { const p = at(w, u, 0.08), q = at(w, u, o * 0.62); beam(geo, [p[0], p[1], z - 0.8], [q[0], q[1], z - 0.1], 0.08, 0.08, shade(wall, 0.7)); const c = at(w, u, o - 0.15); box(w, u - 0.05, u + 0.05, o - 0.27, o - 0.03, z - 0.38, z - 0.14, iron); cyl(geo, c[0], c[1], a + 0.7, z - 0.36, 0.018, 6, col(0xb09a6a), null); box(w, u - 0.1, u + 0.1, o - 0.18, o - 0.12, a + 0.58, a + 0.7, iron); } }
      else if (vs > 0.16) { box(w, u - vs, u + vs, 0, 0.05, zv - vs, zv + vs, dark); if (!low) for (let k = 0; k < 5; k++) box(w, u - vs, u + vs, 0.03, 0.09, zv - vs + k * vs * 0.42, zv - vs + k * vs * 0.42 + 0.045, white); for (const s of [-1, 1]) box(w, u + s * vs - 0.04, u + s * vs + 0.04, 0, 0.1, zv - vs - 0.05, zv + vs + 0.05, white); }
      if (n === 0 && look.quilt && !low) {
        const s = 0.62, qu = u + (lw / 2 + 1.15) * look.side, z = a + lh * 0.45, P = (x, y, o = 0.075) => { const p = at(w, qu + x * s, o); return w3(p[0], p[1], z + y * s); }, inn = P(0, 0, -3), C = [[0xf2e8d0, 0x8a2f26, 0x24407a], [0xf2efe6, 0xd89a2a, 0x2f5a3a], [0xf4efe2, 0x2a5a8a, 0xc8742a]][look.quilt - 1].map(col), T = (p, q, v, k) => geo.outTri(P(...p, 0.085), P(...q, 0.085), P(...v, 0.085), k, inn);
        if (Math.abs(qu - u) + s < w.len / 2 - (rise > 0 ? (z + s - top) / rise * w.len / 2 : 0) - 0.2) { box(w, qu - s - 0.06, qu + s + 0.06, 0, 0.055, z - s - 0.06, z + s + 0.06, col(0x2a2a2c)); box(w, qu - s, qu + s, 0.05, 0.07, z - s, z + s, C[0]); for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { T([0, 0], [x, 0], [x * 0.5, y * 0.5], C[1]); T([0, 0], [0, y], [x * 0.5, y * 0.5], C[2]); T([x, y], [x, y * 0.4], [x * 0.5, y * 0.5], C[2]); T([x, y], [x * 0.4, y], [x * 0.5, y * 0.5], C[1]); } }
      }
    });
    // ---- the roof: louvred cupolas or steel ventilators along the ridge, a weathervane, lightning rods
    const [e0, e1] = ridge, L = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1, ux = (e1[0] - e0[0]) / L, uy = (e1[1] - e0[1]) / L, on = (t) => [e0[0] + ux * L * t, e0[1] + uy * L * t], ang = Math.atan2(-uy, ux);
    const vane = (p, z) => {
      cyl(geo, p[0], p[1], z, z + 0.95, 0.022, 6, iron, iron); if (low) return;
      const v = [Math.cos(look.tone * 6.28), Math.sin(look.tone * 6.28)], P = (x, y) => [p[0] + v[0] * x, p[1] + v[1] * x, z + y], b = (x0, y0, x1, y1, h) => beam(geo, P(x0, y0), P(x1, y1), 0.025, h, iron);
      b(-0.5, 0.62, 0.5, 0.62, 0.03); b(0.42, 0.62, 0.62, 0.62, 0.09); b(-0.58, 0.62, -0.4, 0.62, 0.17); for (const d of [0, 1.5708]) beam(geo, [p[0] - Math.cos(d) * 0.24, p[1] - Math.sin(d) * 0.24, z + 0.36], [p[0] + Math.cos(d) * 0.24, p[1] + Math.sin(d) * 0.24, z + 0.36], 0.02, 0.02, iron);
      b(-0.16, 0.8, 0.12, 0.82, 0.18); b(0.1, 0.86, 0.17, 1.06, 0.11); b(0.15, 1.05, 0.27, 1.03, 0.04); b(-0.18, 0.86, -0.3, 1.08, 0.13); // (a rooster)
    };
    const cupola = (t, s, v) => {
      const p = on(t), z = peak - s * 0.7, h = s * 2.1, lk = dairy ? col(0xf2efe6) : white; geo.box(p[0], z + h / 2, -p[1], s * 0.94, h / 2, s * 0.94, ang, dark);
      const c = Math.cos(ang), n = Math.sin(ang), q = (x, y, hh) => [p[0] + x * c - y * n, hh, -p[1] + x * n + y * c], o = (x, y, sx, sy, za, zb, k) => { const m = q(x, y, 0); geo.box(m[0], (za + zb) / 2, m[2], sx, (zb - za) / 2, sy, ang, k); };
      o(0, 0, s, s, z, z + h * 0.42, lk); o(0, 0, s, s, z + h - 0.12, z + h, lk); for (const x of [-1, 1]) for (const y of [-1, 1]) o(x * s * 0.92, y * s * 0.92, s * 0.1, s * 0.1, z, z + h, lk); if (!low) for (let k = 0; k < 5; k++) { const y = z + h * 0.45 + (k * (h * 0.5 - 0.1)) / 5; o(0, 0, s * 0.98, s * 0.86, y, y + 0.035, lk); o(0, 0, s * 0.86, s * 0.98, y, y + 0.035, lk); }
      const e = s * 1.28, zt = z + h, ap = [p[0], zt + s * 1.25, -p[1]], R = [q(-e, -e, zt), q(e, -e, zt), q(e, e, zt), q(-e, e, zt)]; o(0, 0, e, e, zt - 0.05, zt, lk); for (let k = 0; k < 4; k++) geo.outTri(R[k], R[(k + 1) % 4], ap, k % 2 ? shade(roof, 0.86) : roof, [p[0], z, -p[1]]); if (v) vane(p, ap[1] - 0.04);
    };
    const vent = (t) => { const p = on(t); cyl(geo, p[0], p[1], peak - 0.35, peak + 0.5, 0.3, 12, galv, null); lathe(geo, p[0], p[1], [[peak + 0.42, 0.3], [peak + 0.55, 0.46], [peak + 0.78, 0.52], [peak + 1.0, 0.42], [peak + 1.12, 0.2], [peak + 1.32, 0.02]], low ? 8 : 14, galv); };
    if (steel) { const p = on(0.5); geo.box(p[0], peak + 0.09, -p[1], L * 0.46, 0.13, 0.28, ang, shade(roof, 0.92)); if (!low) geo.box(p[0], peak - 0.02, -p[1], L * 0.455, 0.05, 0.34, ang, dark); }
    else if (dairy) for (const t of L > 16 ? [0.2, 0.5, 0.8] : [0.3, 0.7]) vent(t);
    else if (west) { if (look.vane) vent(0.5); }
    else if (gray) { if (look.vane) vane(on(0.5), peak - 0.05); }
    else { const s = Math.min(0.75, 0.4 + L * 0.012); if (look.cups === 2 && L > 14) { cupola(0.28, s, look.vane); cupola(0.72, s, false); } else cupola(0.5, s * 1.12, look.vane); }
    if (!steel && !low) for (const t of [0.06, 0.94]) { const p = on(t); cyl(geo, p[0], p[1], peak - 0.1, peak + 1.0, 0.012, 6, iron, null); lathe(geo, p[0], p[1], [[peak + 0.42, 0.01], [peak + 0.47, 0.06], [peak + 0.53, 0.075], [peak + 0.59, 0.06], [peak + 0.64, 0.01]], 8, col(gray ? 0x9ab8c8 : 0xe8ecec)); }
    // ---- an open shed down one long side, where nothing stands in its way
    if (look.look === 'shed' && look.sec) for (const s of [look.side, -look.side]) {
      const w = walls.filter((q) => !ends.includes(q.i) && q.len > 8).sort((p, q) => s * (p.i - q.i))[0]; if (!w) break;
      const D = 2.9, u0 = w.len * 0.08, u1 = w.len * 0.92, ring = [at(w, u0 - 0.3, 0.3), at(w, u1 + 0.3, 0.3), at(w, u1 + 0.3, D + 0.5), at(w, u0 - 0.3, D + 0.5)];
      if ((f.parts || []).some((p) => p && p !== poly && MB.poly.intersect([{ polygon: p, holes: [] }], [{ polygon: MB.poly.area(ring) < 0 ? ring.slice().reverse() : ring, holes: [] }]).length)) continue;
      const zw = z0 + Math.min(3.5, top - z0 - 0.3), ze = z0 + 2.45, P = (u, o, z) => { const p = at(w, u, o); return w3(p[0], p[1], z); }, gz = (u, o) => { const p = at(w, u, o); return f.ground(p[0], p[1]); };
      geo.quad(P(u0 - 0.3, 0, zw), P(u0 - 0.3, D + 0.35, ze), P(u1 + 0.3, D + 0.35, ze), P(u1 + 0.3, 0, zw), roof); geo.quad(P(u0 - 0.3, 0, zw - 0.08), P(u1 + 0.3, 0, zw - 0.08), P(u1 + 0.3, D + 0.35, ze - 0.08), P(u0 - 0.3, D + 0.35, ze - 0.08), shade(wall, 0.6));
      box(w, u0 - 0.3, u1 + 0.3, D + 0.33, D + 0.37, ze - 0.16, ze + 0.02, white); const n = Math.max(3, Math.round((u1 - u0) / 3.2));
      for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n, z = gz(u, D); box(w, u - 0.09, u + 0.09, D - 0.09, D + 0.09, z - 0.2, ze - 0.02, shade(wall, 0.72)); if (!low && k < n) for (const e of [[u + 0.05, u + 0.7], [u + (u1 - u0) / n - 0.05, u + (u1 - u0) / n - 0.7]]) bar(w, e[0], ze - 0.75, e[1], ze - 0.12, D, 0.07, 0.09, shade(wall, 0.72)); }
      box(w, u0, u1, D - 0.07, D + 0.07, ze - 0.2, ze - 0.05, shade(wall, 0.72));
      if (!low) for (let k = 0; k < n; k++) if (n1(k * 5.3 + 2) < 0.55) { const u = u0 + ((u1 - u0) * (k + 0.5)) / n, z = gz(u, 0.7); for (const [x, y, h] of [[-0.55, 0, 0.42], [0.5, 0, 0.42], [-0.02, 0.43, 0.42]]) box(w, u + x - 0.48, u + x + 0.48, 0.35, 0.85, z + y, z + y + h - 0.02, shade(col(0xd6bd73), 0.9 + n1(k + x) * 0.15)); } // (straw bales put up out of the rain)
      break;
    }
  };
  B3.silo = (K, s) => {
    const { geo, col, shade, cyl, lathe, beam } = K, { poly, z0, h, wall, roof, low, brick, seed } = s; let x = 0, y = 0; for (const p of poly) { x += p[0] / poly.length; y += p[1] / poly.length; }
    const R = poly.reduce((a, p) => a + Math.hypot(p[0] - x, p[1] - y), 0) / poly.length, n = low ? 16 : 32, top = z0 + h, steel = col(0x8f959a), out = (() => { const b = s.barn; if (!b) return [1, 0]; let bx = 0, by = 0; for (const p of b) { bx += p[0] / b.length; by += p[1] / b.length; } const l = Math.hypot(bx - x, by - y) || 1; return [(bx - x) / l, (by - y) / l]; })();
    cyl(geo, x, y, z0 - 0.5, z0 + 0.35, R + 0.12, n, shade(wall, 0.8), shade(wall, 0.85)); cyl(geo, x, y, z0, top, R, n, wall, null);
    // (concrete staves or rings of tile, the steel bands closer together toward the foot where the load is)
    const bands = low ? 6 : 18; for (let i = 0; i < bands; i++) { const z = z0 + 0.6 + (h - 0.9) * Math.pow(i / bands, 1.18); cyl(geo, x, y, z, z + 0.055, R + 0.035, n, steel, null); }
    if (!low) for (let i = 0; i < 9; i++) { const z = z0 + 0.35 + ((h - 0.35) * i) / 9; if (i % 3 === seed % 3) cyl(geo, x, y, z, z + (h - 0.35) / 9, R + 0.008, n, shade(wall, 0.92), null); }
    const dome = []; for (let i = 0; i <= (low ? 4 : 7); i++) { const a = (i / (low ? 4 : 7)) * 1.5; dome.push([top + Math.sin(a) * R * 0.62, Math.max(0.12, Math.cos(a) * (R + 0.12))]); } lathe(geo, x, y, dome, n, roof); cyl(geo, x, y, top - 0.12, top + 0.02, R + 0.12, n, shade(roof, 0.85), shade(roof, 0.8)); cyl(geo, x, y, top + R * 0.6, top + R * 0.6 + 0.4, 0.22, 10, steel, steel);
    // the closed chute up the side to the barn, its hatch at the foot; a blower's pipe up over the dome; the ladder
    const C = (a, r) => { const c = Math.cos(a), q = Math.sin(a), v = [out[0] * c - out[1] * q, out[0] * q + out[1] * c]; return [x + v[0] * r, y + v[1] * r]; }, c = C(0, R + 0.28), ang = Math.atan2(-out[1], out[0]); geo.box(c[0], z0 + h * 0.5 + 0.3, -c[1], 0.36, h * 0.5 - 0.3, 0.42, ang, shade(wall, 0.9));
    const p = C(1.9, R + 0.2), q = C(1.9, R * 0.35); cyl(geo, p[0], p[1], z0 + 0.6, top + R * 0.55, 0.11, 10, steel, null); beam(geo, [p[0], p[1], top + R * 0.55], [q[0], q[1], top + R * 0.66], 0.2, 0.2, steel);
    if (!low) { for (const s2 of [-0.24, 0.24]) { const l = C(-1.6 + s2 / R, R + 0.16); cyl(geo, l[0], l[1], z0 + 0.4, top + 0.5, 0.022, 6, steel, null); } for (let z = z0 + 0.6; z < top + 0.3; z += 0.34) { const l0 = C(-1.6 - 0.24 / R, R + 0.16), l1 = C(-1.6 + 0.24 / R, R + 0.16); beam(geo, [l0[0], l0[1], z], [l1[0], l1[1], z], 0.025, 0.025, steel); } }
    return top + R * 0.6 + 0.4;
  };
})();
