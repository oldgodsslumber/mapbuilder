/* More of what stands about a farm that is laid out as areas (js/farm-plan.js puts it down): open pole sheds and what is
 * under them, stacked bales, a fuel tank, plows and rakes, the tree baler, water tanks, hay feeders, a fire pit, a pond,
 * gates; and the leaves and flower heads its garden and sunflower rows are made of. Drawn like js/farm-things.js, in the
 * same frame: x along the thing, y across it, z up. An open side faces +y.
 */
(function () {
  const MB = window.MB, T = MB.farmThings, hash = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TIN = [0x8f9498, 0x7a4a38, 0x3f5a48, 0x9a8f7e];

  // a roof on posts, boarded behind and at the ends. o.fill: 'hay' (square bales stacked to the eaves), or bare
  T.add('poleshed', (K, F, o, k, sd) => {
    const { box, bar, straw, P } = F, { col, shade, low, geo } = K, L = o.len / 2, W = o.w / 2, H = o.h, lo = H - Math.min(0.9, o.w * 0.14), post = shade(col(0x7a6248), 0.9), roof = col(TIN[o.look % 4]), n = Math.max(1, Math.round(o.len / 3.8));
    for (let i = 0; i <= n; i++) { const x = -L + 0.1 + ((o.len - 0.2) * i) / n; box(x - 0.09, x + 0.09, W - 0.2, W - 0.02, -0.3, H - 0.05, post); box(x - 0.09, x + 0.09, -W + 0.02, -W + 0.2, -0.3, lo - 0.05, post); if (!low) bar([x, W - 0.1, H - 0.75], [x + (i < n ? 0.7 : -0.7), W - 0.1, H - 0.1], 0.09, post); }
    box(-L, L, W - 0.18, W - 0.06, H - 0.26, H - 0.04, post); box(-L, L, -W + 0.06, -W + 0.18, lo - 0.26, lo - 0.04, post);
    // the boards: the back, and both ends following the slope of the roof
    const m = low ? 1 : Math.round(o.len / 0.3); for (let i = 0; i < m; i++) { const a = -L + (o.len * i) / m; box(a + 0.008, a + o.len / m - 0.008, -W - 0.02, -W + 0.03, 0.05, lo - 0.04, shade(k, low ? 1 : 0.84 + hash(i * 3 + sd) * 0.26)); }
    const e = low ? 1 : Math.round(o.w / 0.3); for (const s of [-1, 1]) for (let i = 0; i < e; i++) { const a = -W + (o.w * i) / e, z = lo + ((H - lo) * i) / e; box(s * L - 0.025, s * L + 0.025, a + 0.008, a + o.w / e - 0.008, 0.05, z - 0.04, shade(k, low ? 0.92 : 0.8 + hash(i * 5 + s + sd) * 0.24)); }
    const z = (y) => lo + ((y + W) / o.w) * (H - lo) + 0.02, R = (x, y, d) => P(x, y, z(y) + d), a = L + 0.35, y0 = -W - 0.35, y1 = W + 0.6;
    geo.quad(R(-a, y0, 0.06), R(a, y0, 0.06), R(a, y1, 0.06), R(-a, y1, 0.06), roof); geo.quad(R(-a, y1, 0), R(a, y1, 0), R(a, y0, 0), R(-a, y0, 0), shade(roof, 0.55));
    for (const [p, q] of [[[-a, y0], [a, y0]], [[a, y0], [a, y1]], [[a, y1], [-a, y1]], [[-a, y1], [-a, y0]]]) geo.quad(R(...p, 0), R(...q, 0), R(...q, 0.06), R(...p, 0.06), shade(roof, 0.8));
    if (!low) for (let x = -a + 0.3; x < a; x += 0.6) geo.quad(R(x - 0.03, y0, 0.1), R(x + 0.03, y0, 0.1), R(x + 0.03, y1, 0.1), R(x - 0.03, y1, 0.1), shade(roof, 1.14)); // the seams
    if (o.fill === 'hay') { const st = col(0xd2b96f), bays = Math.max(1, n), full = 0.55 + hash(sd) * 0.45; for (let b = 0; b < bays; b++) { const x0 = -L + 0.35 + ((o.len - 0.7) * b) / bays, x1 = x0 + (o.len - 0.7) / bays - 0.3, up = Math.max(1, Math.floor((lo - 0.7) / 0.62) - (hash(b * 7 + sd) > full ? 2 : hash(b * 3 + sd) < 0.4 ? 1 : 0)); for (let q = 0; q < up; q++) { const y = W - 0.75 - (q > up - 2 ? 0.7 : 0) - hash(b + q) * 0.12; const c = Math.max(1, Math.round((x1 - x0) / 1.25)); for (let i = 0; i < c; i++) straw(x0 + ((x1 - x0) * i) / c + 0.02, x0 + ((x1 - x0) * (i + 1)) / c - 0.02, -W + 0.15, y, 0.06 + q * 0.62, 0.06 + q * 0.62 + 0.6, shade(st, 0.86 + hash(b * 5 + q * 3 + i) * 0.2)); } } }
    return true;
  });

  // bales stacked out of doors: round ones in a pyramid, small square ones in steps, big square ones, or under a sheet
  T.add('balestack', (K, F, o, k, sd) => {
    const { box, straw, turn, P } = F, { col, shade, low, geo } = K, L = o.len / 2, W = o.w / 2, look = o.look % 4;
    if (look === 0) { // (round, on their sides: each layer in the hollows of the one below)
      const r = 0.72, n = Math.max(2, Math.floor(o.len / (2 * r))), rows = Math.max(1, Math.floor(o.w / 1.35)), S = K.sheet, seg = low ? 8 : 16, straws = MB.surfaces.PATS.indexOf('straw') + 1, coil = MB.surfaces.PATS.indexOf('coil') + 1;
      for (let q = 0; q < Math.min(3, n); q++) for (let i = 0; i < n - q; i++) for (let j = 0; j < rows; j++) {
        const x = -((n - q - 1) * r) + i * 2 * r, z = r * 0.96 + q * r * 1.72, y0 = -W + ((o.w - rows * 1.35) / 2) + j * 1.35, y1 = y0 + 1.25, kk = shade(k, 0.72 + hash(i + q * 5 + j * 11 + sd) * 0.14), A = (a, y, rr) => P(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr);
        for (let t = 0; t < seg; t++) { const a = (t / seg) * 6.28318, b = ((t + 1) / seg) * 6.28318, V = [A(a, y0, r), A(a, y1, r), A(b, y1, r), A(b, y0, r)];
          if (S && !S.skip && !low) { const put = (p, u, v, c) => { S.pos.push(p[0], p[1], p[2]); S.col.push(...kk); S.sp.push(u, v, c); }, U = [[y0, a * r], [y1, a * r], [y1, b * r], [y0, b * r]]; for (const e of [0, 1, 2, 0, 2, 3]) put(V[e], U[e][0] + i * 3, U[e][1] + q, straws); for (const y of [y0, y1]) { put(A(a, y, r), Math.cos(a) * r, Math.sin(a) * r, coil); put(A(0, y, 0), 0, 0, coil); put(A(b, y, r), Math.cos(b) * r, Math.sin(b) * r, coil); } }
          else if (!S || !S.skip) { geo.quad(...V, kk); for (const y of [y0, y1]) geo.tri(A(a, y, r), A(b, y, r), A(0, y, 0), shade(kk, 0.9)); } }
      }
      return true;
    }
    const big = look === 2, bl = big ? 2.2 : 0.98, bw = big ? 1.1 : 0.98, bh = big ? 0.85 : 0.4, nx = Math.max(1, Math.floor(o.len / bl)), ny = Math.max(1, Math.floor(o.w / bw)), up = big ? 3 : look === 3 ? 5 : 6;
    for (let q = 0; q < up; q++) { const cut = big ? 0 : Math.floor(q / 2) * (look === 3 ? 0 : 1); for (let i = cut; i < nx - (look === 3 ? 0 : Math.min(cut, 1)); i++) for (let j = 0; j < ny; j++) { if (q === up - 1 && hash(i * 3 + j * 7 + sd) < 0.4 && look !== 3) continue; const x = -(nx * bl) / 2 + i * bl, y = -(ny * bw) / 2 + j * bw; straw(x + 0.015, x + bl - 0.015, y + 0.015, y + bw - 0.015, q * bh, (q + 1) * bh - 0.012, shade(k, 0.86 + hash(i + j * 5 + q * 11 + sd) * 0.2)); } }
    if (look === 3) { const h = up * bh, x = (nx * bl) / 2 + 0.05, y = (ny * bw) / 2 + 0.05, tk = [col(0x3a5a7a), col(0x4a5a42), col(0xd8d6cc)][Math.floor(hash(sd) * 3)], m = low ? 2 : 10, Q = (a, b, z) => P(a, b, z + 0.035 * Math.sin(a * 4 + b * 3)); // (a sheet over it, tied down, old tires on top)
      for (let i = 0; i < m; i++) { const a = -x + (2 * x * i) / m, b = a + (2 * x) / m; geo.quad(Q(a, -y, h + 0.05), Q(b, -y, h + 0.05), Q(b, 0, h + 0.2), Q(a, 0, h + 0.2), tk); geo.quad(Q(a, 0, h + 0.2), Q(b, 0, h + 0.2), Q(b, y, h + 0.05), Q(a, y, h + 0.05), shade(tk, 0.92)); for (const s of [-1, 1]) geo.quad(Q(a, s * y, h + 0.05), Q(b, s * y, h + 0.05), P(b, s * (y + 0.05), h * (0.55 + 0.06 * (i % 2))), P(a, s * (y + 0.05), h * (0.58 - 0.05 * (i % 2))), shade(tk, 0.8)); }
      if (!low) for (let i = 0; i < 4; i++) turn(-x + (2 * x * (i + 0.5)) / 4, (hash(i + sd) - 0.5) * y, [[h + 0.12, 0.34], [h + 0.3, 0.34], [h + 0.3, 0.19], [h + 0.14, 0.19]], 14, col(0x232426)); }
    return true;
  });

  // a farm's own diesel: a tank lying on a steel stand, its hose and nozzle
  T.add('fueltank', (K, F, o, k) => {
    const { box, bar, P } = F, { col, shade, low, geo } = K, L = o.len / 2, r = 0.55, z = 1.75, n = low ? 8 : 18, st = shade(k, 0.6);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318, A = (x, t, rr) => P(x, Math.cos(t) * rr, z + Math.sin(t) * rr); geo.quad(A(-L + 0.1, a, r), A(L - 0.1, a, r), A(L - 0.1, b, r), A(-L + 0.1, b, r), k); for (const s of [-1, 1]) { geo.quad(A(s * (L - 0.1), a, r), A(s * (L - 0.1), b, r), A(s * L, b, r * 0.6), A(s * L, a, r * 0.6), shade(k, 0.93)); geo.tri(A(s * L, a, r * 0.6), A(s * L, b, r * 0.6), P(s * L, 0, z), shade(k, 0.93)); } }
    for (const x of [-L + 0.4, L - 0.4]) { for (const y of [-0.5, 0.5]) bar([x, y * 1.25, -0.1], [x, y * 0.7, z - 0.35], 0.07, st); bar([x, -0.6, 0.3], [x, 0.6, 0.3], 0.05, st); bar([x, -0.45, z - 0.5], [x, 0.45, z - 0.5], 0.09, st); }
    box(-L - 0.2, L + 0.2, -0.85, 0.85, -0.2, 0.06, col(0xa5a29a)); if (low) return true;
    box(L - 0.02, L + 0.2, -0.16, 0.16, 1.1, 1.55, col(0xb03a2c)); bar([L + 0.1, 0.1, 1.5], [L + 0.1, 0.16, 0.7], 0.022, col(0x1e1f21), 0, 6); bar([L + 0.1, 0.16, 0.7], [L + 0.12, -0.1, 1.2], 0.022, col(0x1e1f21), 0, 6); bar([0, 0, z + r], [0, 0, z + r + 0.3], 0.05, st, 0, 8); box(-0.4, 0.4, r - 0.02, r + 0.012, z - 0.12, z + 0.12, col(0xe8e4d8));
    return true;
  });

  // what a tractor pulls, parked: a disc harrow, a plow, a hay rake, a seed drill
  T.add('implement', (K, F, o, k, sd) => {
    const { box, bar, wheel, P } = F, { col, shade, low, geo } = K, L = o.len / 2, W = o.w / 2, steel = col(0x8b8e90), rust = col(0x7a5038), tire = col(0x232426), look = o.look % 4, hitch = () => { bar([-L + 0.5, -0.35, 0.55], [-L - 0.5, 0, 0.42], 0.09, k); bar([-L + 0.5, 0.35, 0.55], [-L - 0.5, 0, 0.42], 0.09, k); bar([-L - 0.42, 0, 0.42], [-L - 0.42, 0, 0], 0.05, shade(k, 0.7)); };
    if (look === 0) { hitch(); for (const s of [-1, 1]) { const x = s * L * 0.45, t = s * 0.22; bar([x + t, -W, 0.72], [x - t, W, 0.72], 0.11, k); const n = low ? 5 : 11; for (let i = 0; i < n; i++) { const y = -W + (2 * W * (i + 0.5)) / n, cx = x + t * (1 - (2 * (i + 0.5)) / n), m = low ? 7 : 16; for (let j = 0; j < m; j++) { const a = (j / m) * 6.28318, b = ((j + 1) / m) * 6.28318; geo.tri(P(cx, y + 0.05, 0.27), P(cx + Math.cos(a) * 0.29, y, 0.27 + Math.sin(a) * 0.29), P(cx + Math.cos(b) * 0.29, y, 0.27 + Math.sin(b) * 0.29), shade(steel, j % 2 ? 0.95 : 0.8)); } } bar([x + t, -W, 0.27], [x - t, W, 0.27], 0.05, rust, 0, 6); for (const y of [-W * 0.7, 0, W * 0.7]) bar([x - (t * y) / W, y, 0.27], [x - (t * y) / W, y, 0.72], 0.06, k); } bar([-L * 0.45, 0, 0.74], [L * 0.45, 0, 0.74], 0.12, k); for (const y of [-0.8, 0.8]) wheel(0, y, 0.33, 0.33, 0.2, tire, shade(k, 1.1)); }
    else if (look === 1) { bar([-L, -W * 0.7, 0.85], [L, W * 0.7, 0.85], 0.13, k); bar([-L, -W * 0.7, 0.85], [-L, W * 0.5, 0.85], 0.1, k); bar([-L, W * 0.5, 0.85], [0, 0, 0.85], 0.08, k); bar([-L, 0, 0.85], [-L + 0.1, 0, 1.45], 0.08, k); const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = -L + 0.3 + t * (o.len - 0.5), y = -W * 0.7 + t * W * 1.4; bar([x, y, 0.85], [x + 0.12, y, 0.2], 0.08, k); const m = low ? 2 : 6; for (let j = 0; j < m; j++) { const c = (u, h) => { const cv = Math.sin(u * 1.5) * 0.34; return P(x - 0.35 + u * 0.85, y - 0.05 + cv * (0.4 + h), 0.02 + h * 0.46); }; for (let h = 0; h < 2; h++) geo.quad(c(j / m, h / 2), c((j + 1) / m, h / 2), c((j + 1) / m, (h + 1) / 2), c(j / m, (h + 1) / 2), shade(steel, 0.85 + 0.2 * h + 0.03 * j)); } } wheel(L - 0.15, W * 0.7 + 0.3, 0.3, 0.3, 0.12, tire, rust); bar([L - 0.15, W * 0.7, 0.85], [L - 0.15, W * 0.7 + 0.24, 0.3], 0.06, k); }
    else if (look === 2) { hitch(); bar([-L + 0.4, 0, 0.6], [L, 0, 0.6], 0.1, k); for (const s of [-1, 1]) { bar([-L * 0.2, 0, 0.65], [L * 0.9, s * W, 0.65], 0.08, k); for (let i = 0; i < 3; i++) { const t = (i + 0.7) / 3, x = -L * 0.2 + t * L * 1.1, y = s * t * W, n = low ? 8 : 24, R = 0.62; for (let j = 0; j < n; j++) { const a = (j / n) * 6.28318, q = (r, b) => [x + Math.cos(b) * r * 0.75, y + Math.cos(b) * r * 0.62 * s * -1, 0.64 + Math.sin(b) * r]; bar(q(0.12, a), q(R, a + 0.18), 0.022, j % 2 ? steel : col(0xd8c23a)); if (!low) bar(q(R * 0.72, a), q(R * 0.72, a + 0.27), 0.02, k); } } wheel(L * 0.6, s * 0.75, 0.3, 0.3, 0.16, tire, shade(k, 1.1)); } }
    else { hitch(); box(-0.42, 0.36, -W, W, 0.85, 1.3, k); box(-0.46, 0.4, -W - 0.02, W + 0.02, 1.3, 1.36, shade(k, 1.15)); bar([-L + 0.5, 0, 0.62], [0.3, 0, 0.62], 0.12, shade(k, 0.8)); for (const s of [-1, 1]) wheel(0, s * (W + 0.12), 0.5, 0.5, 0.18, tire, col(0xd8c89a)); const n = low ? 5 : 13; for (let i = 0; i < n; i++) { const y = -W + 0.1 + ((o.w - 0.2) * i) / (n - 1); bar([0.1, y, 0.86], [0.62, y, 0.12], 0.035, col(0x3a3c3e), 0, low ? 0 : 6); bar([0.62, y, 0.02], [0.9, y, 0.16], 0.03, rust); } box(0.42, 0.72, -W, W, 0.42, 0.47, col(0x6a5a46)); }
    return true;
  });

  // a Christmas tree farm's shaker and its wrapping cone, a wrapped tree or two leaning by it
  T.add('treebaler', (K, F, o, k) => {
    const { box, bar, turn, P } = F, { col, shade, low, geo } = K, n = low ? 10 : 20, z = 1.05, C = (x, r, a) => P(x, Math.cos(a) * r, z + Math.sin(a) * r);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318; for (const [x0, r0, x1, r1, s] of [[-0.9, 0.72, 0.1, 0.34, 1], [0.1, 0.34, 0.75, 0.3, 0.92]]) geo.quad(C(x0, r0, a), C(x1, r1, a), C(x1, r1, b), C(x0, r0, b), shade(k, s * (i % 2 ? 0.95 : 1.05))); if (!low) bar([0.55, Math.cos(a) * 0.33, z + Math.sin(a) * 0.33], [0.55, Math.cos(b) * 0.33, z + Math.sin(b) * 0.33], 0.05, col(0xe8e4d8)); }
    for (const x of [-0.75, 0.6]) for (const s of [-1, 1]) bar([x, s * 0.5, -0.1], [x, s * 0.22, z - 0.3], 0.06, shade(k, 0.7)); bar([-0.75, 0, 0.5], [0.6, 0, 0.5], 0.06, shade(k, 0.7)); // the cone on its stand
    turn(1.9, 0, [[0, 0.5], [0.16, 0.5], [0.2, 0.42]], n, col(0x9a2f24), col(0x3a3c3e)); box(1.55, 1.75, 0.45, 0.75, 0, 0.45, col(0x9a2f24)); // the shaker, its motor
    for (const [x, y, t] of [[-1.7, -0.8, 0.2], [-1.35, -0.95, -0.1]]) { const g = col(0x2f5236), h = 2, R = (q, rr) => { const m = low ? 6 : 10, L2 = []; for (let i = 0; i < m; i++) { const a = (i / m) * 6.28318; L2.push(P(x + t * q + Math.cos(a) * rr, y + Math.sin(a) * rr, q)); } return L2; }; const S = [[0.25, 0.1], [0.4, 0.24], [1.1, 0.2], [h, 0.05]].map(([q, r]) => R(q, r)); for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < S[j].length; i++) { const e = (i + 1) % S[j].length; geo.quad(S[j][i], S[j][e], S[j + 1][e], S[j + 1][i], shade(g, 0.8 + 0.3 * hash(i + j * 7))); } bar([x, y, 0], [x + t * 0.3, y, 0.3], 0.09, col(0x6a4e34), 0, 6); }
    return true;
  });

  // a stock tank by the gate: galvanized and round, a long oval one, or timber
  T.add('stocktank', (K, F, o, k) => {
    const { box, turn, bar, P } = F, { col, shade, low, geo } = K, w = col(0x35504f), n = low ? 12 : 26, R = o.w / 2, H = o.h, X = Math.max(0, o.len / 2 - R);
    if (o.look === 1) { const L = o.len / 2; for (const y of [-R, R]) for (let q = 0; q < 3; q++) box(-L, L, y - 0.04, y + 0.04, (q * H) / 3 + 0.01, ((q + 1) * H) / 3, shade(col(0x7a6248), 0.85 + 0.1 * q)); for (const x of [-L, L]) box(x - 0.04, x + 0.04, -R, R, 0, H, col(0x6a5440)); box(-L, L, -R, R, H - 0.13, H - 0.11, w); for (const x of [-L * 0.7, L * 0.7]) box(x - 0.06, x + 0.06, -R - 0.08, R + 0.08, -0.1, 0.05, col(0x6a5440)); return true; }
    const at = (a, r, z) => P((Math.cos(a) > 0 ? X : -X) + Math.cos(a) * r, Math.sin(a) * r, z); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318; for (const [r0, z0, r1, z1, s] of [[R, -0.1, R, H - 0.05, 1], [R + 0.03, H - 0.05, R + 0.03, H, 1.1], [R + 0.03, H, R - 0.03, H, 1.15], [R - 0.03, H, R - 0.03, H - 0.14, 0.6]]) geo.quad(at(a, r0, z0), at(b, r0, z0), at(b, r1, z1), at(a, r1, z1), shade(k, s)); geo.tri(at(a, R - 0.03, H - 0.13), at(b, R - 0.03, H - 0.13), P(0, 0, H - 0.13), w); if (!low) geo.quad(at(a, R + 0.015, H * 0.45), at(b, R + 0.015, H * 0.45), at(b, R + 0.015, H * 0.52), at(a, R + 0.015, H * 0.52), shade(k, 0.8)); }
    if (!low) bar([X + R + 0.1, 0, 0], [X + R + 0.1, 0, H + 0.12], 0.03, col(0x5a5f64), 0, 6); return true;
  });
  // a ring feeder round a bale of hay, or a rack
  T.add('hayfeeder', (K, F, o, k, sd) => {
    const { box, bar, straw, turn } = F, { col, shade, low } = K, st = col(0xc4ad68);
    if (o.look === 1) { const L = o.len / 2; for (const x of [-L, L]) for (const s of [-1, 1]) bar([x, s * 0.55, -0.1], [x, s * 0.1, 1.5], 0.09, shade(k, 0.8)); for (const s of [-1, 1]) for (let i = 0; i <= (low ? 4 : 12); i++) { const x = -L + (o.len * i) / (low ? 4 : 12); bar([x, s * 0.05, 0.6], [x, s * 0.5, 1.4], 0.04, k); } for (const s of [-1, 1]) bar([-L, s * 0.5, 1.4], [L, s * 0.5, 1.4], 0.07, k); straw(-L + 0.1, L - 0.1, -0.24, 0.24, 0.75, 1.3, st); return true; }
    const R = 1.15, n = low ? 8 : 16, tube = [col(0x3a5f8a), col(0xb03a2c), col(0x8b8e90), col(0x3a6a48)][Math.floor(hash(sd) * 4)]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318, p = (t, z) => [Math.cos(t) * R, Math.sin(t) * R, z]; for (const z of [0.08, 0.5, 1.12]) bar(p(a, z), p(b, z), 0.045, tube, 0, low ? 0 : 6); bar(p(a, 0.05), p(a, 1.12), 0.04, tube, 0, low ? 0 : 6); }
    turn(0, 0, [[0, 0.95], [0.5, 0.9], [0.8, 0.6], [0.92, 0.1]], low ? 7 : 12, (j, i) => shade(st, 0.75 + hash(i + j * 9 + sd) * 0.35), st); return true;
  });

  // a fire pit: a ring of stones round the ashes, logs and half-log benches about it
  T.add('campfire', (K, F, o, k, sd) => {
    const { box, bar, turn, P } = F, { col, shade, low, geo } = K, n = low ? 7 : 13, st = col(0x8d867a);
    turn(0, 0, [[0.02, 1.0], [0.04, 0]], 12, col(0x4a443c)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, h = 0.22 + hash(i + sd) * 0.12, w = 0.2; const c = [Math.cos(a) * 0.78, Math.sin(a) * 0.78]; turn(c[0], c[1], [[-0.05, w], [h * 0.7, w * 0.95], [h, w * 0.55]], low ? 5 : 8, shade(st, 0.8 + hash(i * 3) * 0.35), shade(st, 1.05)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; bar([Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.05], [Math.cos(a + 0.4) * 0.06, Math.sin(a + 0.4) * 0.06, 0.5], 0.06, shade(col(0x4a3626), 0.7 + hash(i) * 0.5), 0, low ? 0 : 7); }
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, c = Math.cos(a) * 2.05, s = Math.sin(a) * 2.05, t = [-Math.sin(a) * 0.85, Math.cos(a) * 0.85], q = (e, z) => [c + t[0] * e, s + t[1] * e, z]; bar(q(-1, 0.38), q(1, 0.38), 0.36, k, 0.12); for (const e of [-0.65, 0.65]) bar(q(e, -0.05), q(e, 0.33), 0.15, shade(k, 0.7), 0, low ? 0 : 8); }
    return true;
  });

  // a farm pond: still water inside a muddy edge, following the ground a little; rushes and a few stones round it
  T.add('farmpond', (K, F, o, k, sd) => {
    const { bar, X, turn } = F, { col, shade, low, geo } = K, n = low ? 20 : 44, S = K.sheet && !K.sheet.skip ? K.sheet : null, paddy = MB.surfaces.PATS.indexOf('paddy') + 1, soil = MB.surfaces.PATS.indexOf('soil') + 1, gz = K.gz || (() => K.g);
    const wob = (a) => 1 - 0.09 + 0.07 * Math.sin(a * 2 + sd) + 0.05 * Math.sin(a * 3 + sd * 2.1), at = (a, r) => X(Math.cos(a) * r * wob(a) * o.len / 2, Math.sin(a) * r * wob(a) * o.w / 2), rim = []; for (let i = 0; i < n; i++) rim.push(gz(at((i / n) * 6.28318, 0.9)));
    if (!low || !K.sheet) { const mud = col(0x6a5a40), water = col(0x4f6a66), G = (a, r, d) => { const p = at(a, r); return [p[0], gz(p) + d, -p[1]]; }, put = (pts, kk, code) => { for (const p of pts) if (S) { S.pos.push(p[0], p[1], p[2]); S.col.push(...kk); S.sp.push(p[0], -p[2], code); } if (!S) geo.tri(...pts, kk); };
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318; for (const [r0, r1, d0, d1, kk, code] of [[1, 0.86, 0.05, 0.075, mud, soil], [0.86, 0.5, 0.078, 0.08, water, paddy], [0.5, 0, 0.08, 0.08, shade(water, 0.85), paddy]]) { const p = G(a, r0, d0), q = G(b, r0, d0), r = G(b, r1, d1), s = G(a, r1, d1); put([p, q, r], kk, code); if (r1) put([p, r, s], kk, code); } } }
    if (K.sheet && K.sheet.skip) return true;
    const green = col(0x6a7a3a), m = low ? 10 : 34; for (let i = 0; i < m; i++) { const a = hash(i * 3 + sd) * 6.28318, side = Math.sin(a * 2 + sd) > -0.2; if (!side) continue; const r = 0.84 + hash(i * 7) * 0.12, x = Math.cos(a) * r * wob(a) * o.len / 2, y = Math.sin(a) * r * wob(a) * o.w / 2, dz = gz(X(x, y)) - K.g; for (let j = 0; j < (low ? 3 : 8); j++) { const e = hash(i * 11 + j) * 6.28, q = hash(i + j * 5) * 0.28, h = 0.8 + hash(j * 3 + i) * 0.8, x1 = x + Math.cos(e) * q, y1 = y + Math.sin(e) * q; bar([x1, y1, dz - 0.05], [x1 + Math.cos(e) * 0.14, y1 + Math.sin(e) * 0.14, dz + h], 0.022, shade(green, 0.75 + hash(i + j) * 0.5)); if (j % 4 === 1 && !low) bar([x1 + Math.cos(e) * 0.12, y1 + Math.sin(e) * 0.12, dz + h * 0.86], [x1 + Math.cos(e) * 0.145, y1 + Math.sin(e) * 0.145, dz + h * 1.05], 0.03, col(0x5a3a22), 0, 6); } }
    for (let i = 0; i < 5; i++) { const a = hash(i * 13 + sd) * 6.28318, x = Math.cos(a) * 0.92 * wob(a) * o.len / 2, y = Math.sin(a) * 0.92 * wob(a) * o.w / 2, dz = gz(X(x, y)) - K.g, r = 0.25 + hash(i) * 0.3; turn(x, y, [[dz - 0.1, r], [dz + r * 0.5, r * 0.85], [dz + r * 0.75, r * 0.4]], low ? 5 : 7, shade(col(0x8d867a), 0.85 + hash(i * 5) * 0.25), col(0x9a9488)); }
    return true;
  });

  // a gate in a fence: a tube gate a tractor's width, poles, boards, or a little picket gate standing ajar
  T.add('farmgate', (K, F, o, k) => {
    const { box, bar } = F, { col, shade, low } = K, L = o.len / 2, H = o.h, look = o.look, rd = low ? 0 : 7;
    for (const s of [-1, 1]) box(s * L - 0.08, s * L + 0.08, -0.08, 0.08, -0.3, H + 0.2, look === 1 ? shade(k, 1) : col(0x7a6248));
    if (look === 1) { const c = Math.cos(0.9), s = Math.sin(0.9), q = (x, z) => [-L + 0.1 + x * c, x * s, z], w = o.len - 0.2, n = Math.max(4, Math.round(w / 0.14)); for (const z of [0.3, H - 0.28]) bar(q(0, z), q(w, z), 0.045, k, 0.08); bar(q(0, 0.3), q(w, H - 0.28), 0.04, k, 0.07); for (let i = 0; i <= n; i++) bar(q((w * i) / n, 0.08), q((w * i) / n, H - 0.04 + (i % 2) * 0.05), 0.07, k, 0.03); return true; }
    if (look === 2) { for (let q = 0; q < 4; q++) { const z = 0.25 + (q * (H - 0.35)) / 3; bar([-L, 0, z], [L, 0, z], 0.1, shade(k, 0.85 + 0.1 * (q % 2)), 0, rd); } return true; }
    const n = 5; for (let q = 0; q < n; q++) { const z = 0.16 + (q * (H - 0.2)) / (n - 1); bar([-L + 0.12, 0, z], [L - 0.12, 0, z], look === 3 ? 0.05 : 0.035, k, look === 3 ? 0.12 : 0, look === 3 ? 0 : rd); }
    for (const x of [-L + 0.12, 0, L - 0.12]) bar([x, 0, 0.12], [x, 0, H], 0.045, k, 0, look === 3 ? 0 : rd); bar([-L + 0.12, 0, 0.16], [0, 0, H], 0.035, k, 0, rd); return true;
  });

  // ---- one plant of a garden or a field, placed by the hundred (radius 1, height 1)
  const V3 = (x, y, z) => [x, z, -y], G = 2.39996;
  T.SHAPES.vegleaf = (g) => { for (let i = 0; i < 13; i++) { const a = i * G, up = 0.25 + (i / 13) * 0.85, c = Math.cos(a), s = Math.sin(a), l = 1 - i * 0.045, w = 0.36, p = (t, e) => { const r = 0.05 + t * l * Math.cos(up), z = 0.05 + t * Math.sin(up) * 0.95 - (t > 0.8 ? 0.06 : 0); return V3(c * r - s * e * w, s * r + c * e * w, z + Math.abs(e) * 0.1); }, f = 0.72 + i * 0.03; g.quad(p(0, -0.3), p(0, 0.3), p(0.6, 1), p(0.6, -1), [f, f, f]); g.quad(p(0.6, -1), p(0.6, 1), p(1, 0.45), p(1, -0.45), [f * 1.14, f * 1.14, f * 1.14]); } };
  T.SHAPES.vegstake = (g) => { for (const [a, b] of [[0.05, 0], [0, 0.05]]) g.quad(V3(-a, -b, 0), V3(a, b, 0), V3(a, b, 1), V3(-a, -b, 1), [0.9, 0.62, 0.42]); for (let i = 0; i < 26; i++) { const a = i * G, h = 0.06 + 0.88 * (i / 26), r = 0.72 * Math.sqrt(1 - Math.pow(h - 0.35, 2)), c = Math.cos(a), s = Math.sin(a), w = 0.26, f = 0.72 + 0.4 * h, p = (t, e, z) => V3(c * r * t - s * e, s * r * t + c * e, h + z); g.quad(p(0.1, -0.06, 0.03), p(0.1, 0.06, 0.03), p(1, w, -0.02), p(1, -w, -0.02), [f, f, f]); g.tri(p(1, -w, -0.02), p(1, w, -0.02), p(1.35, 0, -0.1), [f * 1.1, f * 1.1, f * 1.1]); } };
  // a sunflower's head, turned to +x and a little down; the stalk and leaves are the row's
  T.SHAPES.sunhead = (g) => { const n = 16, at = (a, r, x) => V3(x - Math.sin(a) * r * 0.25, Math.cos(a) * r, 0.55 + Math.sin(a) * r * 0.5); for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, b = ((i + 1) / n) * 6.28318, m = (a + b) / 2, f = 1.05 + (i % 2) * 0.2; g.tri(at(a, 0.45, 0.1), at(b, 0.45, 0.1), at(m, 1, 0.02), [f, f, f]); g.tri(at(a, 0.47, 0.14), at(b, 0.47, 0.14), at(0, 0, 0.2), [0.17, 0.11, 0.25]); g.tri(at(a, 0.45, 0.08), at(b, 0.45, 0.08), at(0, 0, -0.05), [0.4, 0.62, 0.4]); } };
})();
