// Back-room storage for the furniture catalog (BACK_ROOMS_PLAN.md, A1 and A2). Two families.
// `rack`: industrial shelving. NSF wire shelving (round posts, wire decks on split sleeves, leveling
// feet), the same on casters, boltless steel (angle posts, step beams, board decks; also the Japanese
// steel rack) and dunnage (a low slotted platform that keeps cases and sacks off the floor). Each
// level is loaded with back stock: cases, cans, sacks, bottles or crates.
// `stock`: things that stand on a back-room floor: a stack of cases, a loaded pallet, stacked
// beverage or milk crates, folding totes, a roll cage, a hand truck, a trash can and a mop bucket.
// Front toward -y. Loads after js/furnish-sets2.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const { lin } = MB.meshkit;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const KRAFT = [0xb08a5a, 0xa47e50, 0xbc976a, 0x9c7650];
  const PRINT = [0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0a83a, 0x6a3a8a, 0x1e1e20];
  const CRATE = [0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0c83a, 0x3a3c40, 0x5a8ac8];

  // ---- a run of goods laid out from its own seed; L0 draws each item, L1 one block round the run
  function runner(m, hi, box, seed) {
    const seedOf = (name) => { let h = (seed | 0) ^ 0x51ed270b; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    return (name) => {
      const B = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity, k: null };
      return {
        R: F.rng(seedOf(name)),
        put(x0, x1, y0, y1, z0, z1, k, draw) {
          B.x0 = Math.min(B.x0, x0); B.x1 = Math.max(B.x1, x1); B.y0 = Math.min(B.y0, y0); B.y1 = Math.max(B.y1, y1); B.z0 = Math.min(B.z0, z0); B.z1 = Math.max(B.z1, z1);
          if (!B.k) B.k = k;
          if (hi) draw();
        },
        close(mat = 'paper') { if (!hi && B.k) box(name, mat, B.x0 + 0.002, B.x1 - 0.002, B.y0 + 0.002, B.y1 - 0.002, B.z0, B.z1, 0, B.k, SHARP); },
        any: () => !!B.k,
      };
    };
  }

  // a plastic crate, open at the top: a floor and four walls (milk crate or bottle case); with
  // bottles showing when `bottles`
  // (T: the kit tools, F.kitTools)
  function crate(T, hi, name, x0, x1, y0, y1, z0, z1, k, bottles) {
    const t = 0.008, { box, lathe } = T;
    T.openBox(name, 'plastic', x0, x1, y0, y1, z0, z1, k, { t, floorT: 0.012, r: 0.002, over: true, sideDrop: 0.004 });
    if (!hi) return;
    // hand holes: dark slots in the two short walls
    const hz = z1 - 0.045;
    for (const [a, b] of [[x0 - 0.0015, x0 + 0.0015], [x1 - 0.0015, x1 + 0.0015]]) box(name + '.hole', 'rubber', a, b, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, hz, hz + 0.025, 0, lin(0x141414), SHARP);
    if (bottles && lathe) {
      const nx = Math.max(1, Math.floor((x1 - x0 - 2 * t) / 0.075)), ny = Math.max(1, Math.floor((y1 - y0 - 2 * t) / 0.075));
      const px = (x1 - x0 - 2 * t) / nx, py = (y1 - y0 - 2 * t) / ny, hb = Math.min(0.24, z1 - z0 + 0.04), kb = lin(bottles);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const cx = x0 + t + px * (i + 0.5), cy = y0 + t + py * (j + 0.5);
        lathe(name + '.bottle', 'glass', [cx, cy, z0 + 0.012], [0, 0, 1], [[0, 0.028], [hb * 0.62, 0.03], [hb * 0.8, 0.012], [hb, 0.012]], 8, kb, { as: { solid: false, sharp: true } });
      }
    }
  }

  // a carton (up close): each face with a narrow border, so the room's corner shade stays at its edges
  // instead of running over the whole side; taped over its top, a label and print on its front. No two
  // alike: q picks the words and which side they stand
  const MARKS = ['FRAGILE', 'THIS WAY UP', 'KEEP DRY', 'LOT 214', 'CUPS', 'NAPKINS', '24 COUNT', 'HEAVY'];
  function carton(m, name, mat, x0, x1, y0, y1, z0, z1, k, q, top = true) {
    const A = [[x0, x1], [y0, y1], [z0, z1]].map(([a, b]) => { const e = Math.min(0.035, (b - a) * 0.2); return [a, a + e, b - e, b]; });
    m.as(name, mat, () => { for (let ax = 0; ax < 3; ax++) for (const g of [0, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, n = [0, 0, 0], P = (i, j) => { const p = [0, 0, 0]; p[ax] = A[ax][g * 3]; p[u] = A[u][i]; p[v] = A[v][j]; return p; }; n[ax] = g ? 1 : -1; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const c = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; if (!g) c.reverse(); m.quad(c[0], c[1], c[2], c[3], n, k); } } }, { sharp: true });
    const w = x1 - x0, h = z1 - z0, xm = (x0 + x1) / 2, sd = q % 2 ? 1 : -1, kT = lin(0xd8bc8a).map((v, e) => Math.min(1, (v + k[e]) * 0.62)), lum = k[0] + k[1] + k[2], kI = lum > 0.5 ? k.map((v) => v * 0.3) : k.map((v) => Math.min(1, v + 0.55));
    // (tape, label and print: flat decals a hair off the card, two triangles each)
    const DEC = { solid: false, sharp: true, joint: true };
    if (h < 0.1 || w < 0.16) return;
    const tw = Math.min(0.026, w * 0.09), y = y0, fr = (nm, mt, a, b, e, f, kk, l = 1) => m.as(nm, mt, () => { const v = y - 0.0014 * l; m.quad([a, v, e], [b, v, e], [b, v, f], [a, v, f], [0, -1, 0], kk); }, DEC);
    if (top) m.as(name + '.tape', 'gloss', () => { const v = z1 + 0.0014; m.quad([xm - tw, y0, v], [xm + tw, y0, v], [xm + tw, y1, v], [xm - tw, y1, v], [0, 0, 1], kT); }, DEC); fr(name + '.tape', 'gloss', xm - tw, xm + tw, z1 - Math.min(0.055, h * 0.24), z1 - 0.0008, kT); fr(name + '.tape', 'gloss', xm - tw, xm + tw, z0 + 0.001, z0 + Math.min(0.045, h * 0.2), kT);
    const lw = Math.min(0.115, w * 0.32), lx = xm + sd * (w / 2 - lw / 2 - 0.022), lz = z0 + h * 0.36, lh = lw * 0.66; fr(name + '.label', 'paper', lx - lw / 2, lx + lw / 2, lz, lz + lh, lin(0xf4f2ea));
    for (const [e, f, g] of [[0.68, 0.84, 0.86], [0.5, 0.57, 0.6], [0.38, 0.45, 0.72]]) fr(name + '.print', 'paper', lx - lw * 0.42, lx - lw * 0.42 + lw * 0.84 * g, lz + lh * e, lz + lh * f, lin(0x3a3d44), 2); for (let i = 0; i < 6; i++) { const a = lx - lw * 0.4 + i * lw * 0.135; fr(name + '.print', 'paper', a, a + Math.max(0.0032, lw * (i % 3 ? 0.04 : 0.075)), lz + lh * 0.1, lz + lh * 0.3, lin(0x24262a), 2); }
    const ax = xm - sd * w * 0.25, mw = w * 0.31 - 0.01; if (q % 3 === 1) F.flatWords(m, name + '.words', 'paper', MARKS[(q * 5 + 3) % MARKS.length], { o: [ax, y, z0 + h * 0.68], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, Math.min(0.045, h * 0.17), kI, { wide: mw, mid: 1 });
    for (const e of [-0.026, 0.026]) { const c = ax + e, b = z0 + h * 0.22, t = Math.min(0.05, h * 0.2); fr(name + '.arrow', 'paper', c - 0.0045, c + 0.0045, b, b + t, kI); m.as(name + '.arrow', 'paper', () => { const v = y - 0.0014, a = b + t - 0.0004; m.tri([c - 0.013, v, a], [c + 0.013, v, a], [c, v, a + Math.min(0.02, h * 0.08)], [0, -1, 0], kI); }, DEC); }
  }

  // cases on a level: columns of cases across x, stacked to the height there is, a few gaps
  function cases(run, box, x0, x1, y0, y1, z, hMax, kinds, m) {
    const R = run.R, dAv = y1 - y0;
    let x = x0 + 0.005;
    for (let c = 0; c < 40; c++) {
      const w = 0.22 + R() * 0.26, d = Math.min(dAv - 0.01, 0.25 + R() * 0.3), h = Math.min(hMax, 0.16 + R() * 0.24);
      if (x + w > x1 - 0.005) break;
      if (R() < 0.12) { x += w * 0.6; continue; }
      const c0 = pick(kinds, R), printed = PRINT.includes(c0), k = lin(c0), mat = printed ? 'carton' : 'paper', yb = y0 + 0.005 + R() * Math.max(0, dAv - d - 0.01);
      let zz = z;
      const n = Math.max(1, Math.min(3, Math.floor(hMax / h)));
      const stack = 1 + Math.floor(R() * n);
      for (let q = 0; q < stack; q++) {
        if (zz + h > z + hMax + 1e-6) break;
        const ins = q * 0.004, xx = x, z0 = zz;
        run.put(xx, xx + w, yb, yb + d, z0, z0 + h, k, () => (m ? carton(m, run.name, mat, xx + ins, xx + w - ins, yb + ins, yb + d - ins, z0, z0 + h, k, Math.round(w * 977) + c * 3 + q * 5, zz + 2 * h > z + hMax || q === stack - 1) : box(run.name, mat, xx + ins, xx + w - ins, yb + ins, yb + d - ins, z0, z0 + h, 0, k, SHARP)));
        zz += h;
      }
      x += w + 0.008 + R() * 0.02;
    }
  }
  // a flat of 24 cans (up close): the kraft tray, the cans standing in it as one scalloped block, a band
  // of print round each, and their lids on the top one
  function canflat(m, box, name, x0, x1, y0, y1, z0, z1, k, kT, top) {
    const DEC = { solid: false, sharp: true, joint: true }, t = 0.036, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, nx = 6, ny = Math.max(2, Math.round((y1 - y0) / 0.067)), e = 0.004, a0 = x0 + e, a1 = x1 - e, b0 = y0 + e, b1 = y1 - e, kA = lin(0xb4b8bc), kD = lin(0x6c7076), lum = k[0] + k[1] + k[2], kB = lum > 0.75 ? lin(0x24406a) : lin(0xf2efe6);
    // the block's outline: each can a bay of three faces, walked round the four sides
    const L = [], bay = (n, P) => { for (let i = 0; i < n; i++) for (const [f, dp] of [[0, 0.011], [0.27, 0.0014], [0.73, 0.0014]]) L.push(P((i + f) / n, dp)); };
    bay(nx, (f, d) => [a0 + (a1 - a0) * f, b0 + d]); bay(ny, (f, d) => [a1 - d, b0 + (b1 - b0) * f]); bay(nx, (f, d) => [a1 - (a1 - a0) * f, b1 - d]); bay(ny, (f, d) => [a0 + d, b1 - (b1 - b0) * f]);
    // (the corners: the two sides' first points meet in one)
    const N = L.length, zb = z0 + t - 0.004, zt = z1 - 0.001, wall = (za, zc, o, kk, ends) => { for (let i = 0; i < (ends ? N : 3 * nx); i++) { const p = L[i], q = L[(i + 1) % N], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), n = [dy / l, -dx / l, 0], g = (v, z) => [v[0] + n[0] * o, v[1] + n[1] * o, z]; m.quad(g(p, za), g(q, za), g(q, zc), g(p, zc), n, kk); } };
    box(name, 'paper', x0, x1, y0, y1, z0, z0 + t, 0, kT, SHARP);
    m.as(name, 'plastic', () => { wall(zb, zt, 0, k, true); for (let i = 0; i < N; i++) { const p = L[i], q = L[(i + 1) % N]; m.tri([xm, ym, zt], [...p, zt], [...q, zt], [0, 0, 1], kD); m.tri([xm, ym, zb], [...q, zb], [...p, zb], [0, 0, -1], kD); } }, { sharp: true });
    const h = zt - zb; m.as(name + '.print', 'plastic', () => { wall(zb + h * 0.42, zb + h * 0.7, 0.0008, kB, false); wall(zt - 0.007, zt - 0.0004, 0.0008, kA, false); }, DEC);
    if (top) m.as(name + '.lid', 'plastic', () => { const px = (a1 - a0) / nx, py = (b1 - b0) / ny, r = Math.min(px, py) * 0.46; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = Array.from({ length: 8 }, (_, q) => [a0 + px * (i + 0.5) + r * Math.cos(((q + 0.5) * Math.PI) / 4), b0 + py * (j + 0.5) + r * Math.sin(((q + 0.5) * Math.PI) / 4), zt + 0.0008]); m.quad(c[0], c[1], c[2], c[3], [0, 0, 1], kA); m.quad(c[0], c[3], c[4], c[7], [0, 0, 1], kA); m.quad(c[4], c[5], c[6], c[7], [0, 0, 1], kA); } }, DEC);
  }
  // sacks lying flat: soft pillows of flour, rice or sugar, stacked
  const SACK = [['FLOUR', 0x2a5ab0], ['RICE', 0xb02a2a], ['SUGAR', 0x2a7a8a], ['SALT', 0x2a4a7a], ['OATS', 0x8a5a2a], ['BEANS', 0x3a7a3a]];
  function sacks(run, box, x0, x1, y0, y1, z, hMax, m) {
    const R = run.R, w = 0.5 + R() * 0.15, d = Math.min(y1 - y0 - 0.01, 0.34 + R() * 0.08), th = 0.1 + R() * 0.04;
    const k = lin(pick([0xece6d8, 0xd8c8a8, 0xe8e0c8, 0xc8b088], R));
    const [say, c9] = SACK[Math.round(w * 991 + d * 577) % SACK.length], kP = lin(c9), DEC = { solid: false, sharp: true, joint: true };
    for (let x = x0 + 0.01; x + w <= x1 - 0.005; x += w + 0.02) {
      const n = Math.max(1, Math.min(4, Math.floor(hMax / th))), stack = 1 + Math.floor(R() * n), yb = (y0 + y1) / 2 - d / 2, xx = x;
      for (let q = 0; q < stack; q++) {
        const z0 = z + q * th, ins = q * 0.006;
        run.put(xx, xx + w, yb, yb + d, z0, z0 + th, k, () => {
          const r = th * 0.3, a = xx + ins, b = xx + w - ins, f = yb + ins, g = yb + d - ins, xm = (a + b) / 2, zt = z0 + th;
          box(run.name, 'fabric', a, b, f, g, z0, zt, r, k); if (!m) return;
          // (what is in it on its front edge; on the top one its big print, a panel between two stripes)
          F.flatWords(m, run.name + '.print', 'fabric', say, { o: [xm, f, z0 + th / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, th * 0.3, kP, { mid: 1 });
          const Q = (p, q, e, h, z9, kk) => m.as(run.name + '.print', 'fabric', () => m.quad([p, e, z9], [q, e, z9], [q, h, z9], [p, h, z9], [0, 0, 1], kk), DEC);
          for (const s of [-1, 1]) { const u = xm + s * (w * 0.33); m.as(run.name + '.print', 'fabric', () => m.quad([u - 0.012, f - 0.0014, z0 + r + 0.001], [u + 0.012, f - 0.0014, z0 + r + 0.001], [u + 0.012, f - 0.0014, zt - r - 0.001], [u - 0.012, f - 0.0014, zt - r - 0.001], [0, -1, 0], kP), DEC); }
          if (q < stack - 1) return;
          const e0 = f + r + 0.004, e1 = g - r - 0.004, D9 = e1 - e0; Q(xm - w * 0.27, xm + w * 0.27, e0 + D9 * 0.3, e0 + D9 * 0.72, zt + 0.0012, kP); Q(xm - w * 0.27, xm + w * 0.27, e0 + D9 * 0.8, e0 + D9 * 0.86, zt + 0.0012, kP);
          F.flatWords(m, run.name + '.print', 'fabric', say, { o: [xm, e0 + D9 * 0.51, zt + 0.0012], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, D9 * 0.28, lin(0xf4f0e4), { mid: 1, wide: w * 0.48 }); F.flatWords(m, run.name + '.print', 'fabric', '25 KG', { o: [xm, e0 + D9 * 0.14, zt], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, D9 * 0.13, kP, { mid: 1 });
        });
      }
    }
  }
  // crates on a level
  function crates(run, T, hi, x0, x1, y0, y1, z, hMax) {
    const R = run.R, w = 0.33, d = Math.min(y1 - y0 - 0.01, 0.33 + (R() < 0.5 ? 0.12 : 0)), h = Math.min(hMax, 0.27), k = lin(pick(CRATE, R));
    const bottles = R() < 0.5 && h > 0.2 ? pick([0x3a6a3a, 0x6a4a2a, 0xd8e0d8], R) : 0;
    for (let x = x0 + 0.01; x + w <= x1 - 0.005; x += w + 0.015) {
      const n = Math.max(1, Math.min(3, Math.floor(hMax / h))), stack = 1 + Math.floor(R() * n), yb = (y0 + y1) / 2 - d / 2, xx = x;
      for (let q = 0; q < stack; q++) {
        const z0 = z + q * h, top = q === stack - 1;
        run.put(xx, xx + w, yb, yb + d, z0, z0 + h, k, () => crate(T, hi, run.name, xx + q * 0.002, xx + w - q * 0.002, yb + q * 0.002, yb + d - q * 0.002, z0, z0 + h, k, top && bottles));
      }
    }
  }
  // back stock of drinks: cans come in shrink-wrapped flats (a kraft tray, the printed wrap over the
  // cans), stacked two or three; bottles stand in an open tray, one tray high
  function flats(run, box, lathe, x0, x1, y0, y1, z, hMax, bottles, m) {
    const R = run.R, w = bottles ? 0.3 : 0.4, d = Math.min(y1 - y0 - 0.01, bottles ? 0.23 : 0.27), hc = bottles ? Math.min(hMax, 0.22 + R() * 0.06) : 0.125, tray = 0.04;
    if (hMax < hc) return;
    const cs = [0, 1].map(() => pick(PRINT.concat([0xd8dadc, 0xe8c83a]), R));
    for (let x = x0 + 0.01, i = 0; x + w <= x1 - 0.005; x += w + 0.012, i++) {
      if (R() < 0.1) continue;
      const k = lin(cs[i % 2 && R() < 0.6 ? 1 : 0]), kT = lin(pick(KRAFT, R)), yb = y0 + 0.005, xx = x;
      const n = bottles ? 1 : Math.max(1, Math.min(3, Math.floor(hMax / hc))), stack = 1 + Math.floor(R() * n);
      for (let q = 0; q < stack; q++) {
        const z0 = z + q * hc, ins = q * 0.003;
        run.put(xx, xx + w, yb, yb + d, z0, z0 + hc, k, () => {
          if (m && !bottles) return canflat(m, box, run.name, xx + ins, xx + w - ins, yb + ins, yb + d - ins, z0, z0 + hc, k, kT, q === stack - 1);
          box(run.name, 'paper', xx + ins, xx + w - ins, yb + ins, yb + d - ins, z0, z0 + tray, 0, kT, SHARP);
          if (!bottles) { box(run.name, 'foil', xx + ins + 0.002, xx + w - ins - 0.002, yb + ins + 0.002, yb + d - ins - 0.002, z0 + tray, z0 + hc, 0.008, k); return; }
          const nx = Math.max(1, Math.floor((w - 0.01) / 0.07)), ny = Math.max(1, Math.floor((d - 0.01) / 0.07)), px = (w - 0.01) / nx, py = (d - 0.01) / ny;
          for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
            const cx = xx + 0.005 + px * (a + 0.5), cy = yb + 0.005 + py * (b + 0.5);
            const zb = z0 + tray - 0.016, hb = z0 + hc - zb;
            lathe(run.name, 'plastic', [cx, cy, zb], [0, 0, 1], [[0, 0.029], [hb * 0.62, 0.03], [hb * 0.83, 0.013], [hb, 0.013]], 8, k);
          }
        });
      }
    }
  }
  // produce: open lugs (waxed kraft cases, or a plastic field crate) in a row, stacked one or two
  // high, the top one heaped with one kind of vegetable or fruit: a mound of it and the round ones
  // showing over the rim (tomatoes, onions, potatoes, lettuce, lemons, peppers, cabbages)
  const VEG = [
    { k: 0xc83a2a, r: 0.034, f: 0.85 }, { k: 0xc8925a, r: 0.04, f: 0.9 }, { k: 0x9a7a50, r: 0.036, f: 0.7 },
    { k: 0x7ab04a, r: 0.075, f: 0.8 }, { k: 0xe8d040, r: 0.03, f: 0.85 }, { k: 0x3a8a2a, r: 0.036, f: 0.9 },
    { k: 0x9ac070, r: 0.075, f: 0.85 }, { k: 0xe8862a, r: 0.036, f: 0.95 },
  ];
  function produce(run, T, hi, x0, x1, y0, y1, z, hMax) {
    const R = run.R, { box, lathe } = T, dAv = y1 - y0;
    let x = x0 + 0.005;
    for (let c = 0; c < 12; c++) {
      const w = 0.38 + R() * 0.12, d = Math.min(dAv - 0.01, 0.3 + R() * 0.1), h = Math.min(hMax - 0.05, 0.16 + R() * 0.08);
      if (x + w > x1 - 0.005 || h < 0.1) break;
      const veg = pick(VEG, R), plastic = R() < 0.35, kL = lin(plastic ? pick([0x2a6a3a, 0x2a2c30, 0x3a5ab0], R) : pick(KRAFT, R)), kV = lin(veg.k);
      const yb = y0 + 0.005 + R() * Math.max(0, dAv - d - 0.01), xx = x;
      const stack = hMax >= 2 * h + 0.05 && R() < 0.5 ? 2 : 1;
      for (let q = 0; q < stack; q++) {
        // (a millimeter up off the deck and off the lug below: resting on them, never in their plane)
        const z0 = z + 0.001 + q * (h + 0.001), top = q === stack - 1, ins = q * 0.003;
        // (the round ones heap up over the rim by half their size: inside the run's bounds)
        const zTop = top ? z0 + h + veg.r * veg.f : z0 + h;
        run.put(xx, xx + w, yb, yb + d, z0, zTop, kL, () => {
          const a = xx + ins, b = xx + w - ins, c0 = yb + ins, c1 = yb + d - ins, t = plastic ? 0.008 : 0.005;
          if (plastic) F.backroomCrate(T, hi, run.name, a, b, c0, c1, z0, z0 + h, kL, 0);
          else T.openBox(run.name, 'paper', a, b, c0, c1, z0, z0 + h, kL, { t, floorT: t, over: true, sideDrop: 0.002 });
          if (!top) return;
          // the mound: a soft block of the produce's color to under the rim
          const fz = z0 + h - veg.r * veg.f * 1.1, ft = plastic ? 0.012 : t;
          box(run.name + '.heap', 'food', a + t + 0.002, b - t - 0.002, c0 + t + 0.002, c1 - t - 0.002, z0 + ft, fz, 0.01, kV);
          // the round ones on it, a grid of them clear of the walls
          const r = veg.r, pitch = 2 * r + 0.004, nx = Math.floor((b - a - 2 * t - 0.006) / pitch), ny = Math.floor((c1 - c0 - 2 * t - 0.006) / pitch);
          const ox = (a + b) / 2 - ((nx - 1) * pitch) / 2, oy = (c0 + c1) / 2 - ((ny - 1) * pitch) / 2, hh = 2 * r * veg.f;
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const k = kV.map((v) => Math.min(1, v * (0.9 + 0.2 * (((i * 7 + j * 13) % 5) / 4))));
            lathe(run.name + '.veg', 'food', [ox + i * pitch, oy + j * pitch, fz], [0, 0, 1], [[0, r * 0.4], [hh * 0.12, r * 0.85], [hh * 0.4, r], [hh * 0.75, r * 0.85], [hh, r * 0.35]], 7, k, { as: { solid: false } });
          }
        });
      }
      x += w + 0.01 + R() * 0.02;
    }
  }
  // clean dishes: dish racks (500 mm plastic grids) of glasses mouth down or plates on edge,
  // stacked; and stacks of plates and bowls between them
  function dishes(run, T, hi, x0, x1, y0, y1, z, hMax) {
    const R = run.R, { box, lathe } = T, dAv = y1 - y0, kW = lin(0xf2f0ea), kG = lin(0xdce8ea), kRk = lin(pick([0x5a6066, 0x2a4a7a, 0x8a8e92], R));
    let x = x0 + 0.005;
    for (let c = 0; c < 8; c++) {
      if (R() < 0.6 || hMax < 0.16) {
        // a rack (or two stacked), the top one full
        const rw = Math.min(0.5, x1 - x - 0.005), rd = Math.min(0.5, dAv - 0.01), rh = 0.1, yb = y0 + (dAv - rd) / 2, xx = x;
        if (rw < 0.4 || hMax < 0.16) break;
        const plates = hMax >= 0.32 && R() < 0.5, hold = plates ? Math.min(0.24, hMax - rh - 0.02) : Math.min(0.12, hMax - rh - 0.01);
        const stack = hMax >= 2 * rh + hold + 0.02 && R() < 0.4 ? 2 : 1;
        for (let q = 0; q < stack; q++) {
          const z0 = z + q * rh, top = q === stack - 1;
          run.put(xx, xx + rw, yb, yb + rd, z0, top ? Math.max(z0 + rh, z0 + 0.008 + hold) : z0 + rh, kRk, () => {
            T.openBox(run.name, 'plastic', xx, xx + rw, yb, yb + rd, z0, z0 + rh, kRk, { t: 0.006, floorT: 0.008, over: true, sideDrop: 0.002 });
            if (!top) return;
            const zT = z0 + 0.008;
            if (plates) {
              const pr = hold / 2, zc = zT + pr * Math.cos(Math.PI / 14) - 0.001;
              for (const px of [xx + rw / 4, xx + (3 * rw) / 4]) for (let j = 0; j < 7; j++) lathe(run.name + '.plate', 'china', [px, yb + 0.05 + j * ((rd - 0.1) / 6) - 0.006, zc], [0, 1, 0], [[0, pr * 0.6], [0.012, pr]], 14, kW, { as: { solid: false } });
            } else {
              const n = Math.max(1, Math.floor((rw - 0.012) / 0.1)), m2 = Math.max(1, Math.floor((rd - 0.012) / 0.1));
              for (let i = 0; i < n; i++) for (let j = 0; j < m2; j++) lathe(run.name + '.glass', 'glass', [xx + 0.006 + (i + 0.5) * ((rw - 0.012) / n), yb + 0.006 + (j + 0.5) * ((rd - 0.012) / m2), zT], [0, 0, 1], [[0, 0.034], [hold * 0.9, 0.029], [hold, 0.027]], 8, kG, { as: { solid: false } });
            }
          });
        }
        x += rw + 0.01;
      } else {
        // stacks of plates (two) or bowls
        const bowls = R() < 0.4, r = bowls ? 0.08 : 0.12, h = Math.min(hMax - 0.02, 0.12 + R() * 0.12), xx = x, yc = y0 + dAv / 2;
        if (xx + 2 * r > x1 - 0.005) break;
        run.put(xx, xx + 2 * r, yc - r, yc + r, z, z + h, kW, () => lathe(run.name + '.stack', 'china', [xx + r, yc, z], [0, 0, 1], bowls ? [[0, r * 0.55], [h * 0.3, r * 0.9], [h, r]] : [[0, r * 0.7], [0.006, r], [h, r]], 18, kW));
        x += 2 * r + 0.02;
      }
    }
  }
  // load one level with a kind of goods
  function load(o, name, x0, x1, y0, y1, z, hMax, goods) {
    const { run: mk, box, lathe, hi, T } = o;
    if (goods === 'none' || hMax < 0.1) return;
    const run = mk(name); run.name = name;
    if (goods === 'cans' || goods === 'bottles') flats(run, box, lathe, x0, x1, y0, y1, z, hMax, goods === 'bottles', o.m);
    else if (goods === 'sacks') sacks(run, box, x0, x1, y0, y1, z, hMax, o.m);
    else if (goods === 'crates') crates(run, T, hi, x0, x1, y0, y1, z, hMax);
    else if (goods === 'produce') produce(run, T, hi, x0, x1, y0, y1, z, hMax);
    else if (goods === 'dishes') dishes(run, T, hi, x0, x1, y0, y1, z, hMax);
    else cases(run, box, x0, x1, y0, y1, z, hMax, o.kinds, o.m);
    run.close(goods === 'crates' || goods === 'dishes' ? 'plastic' : goods === 'sacks' ? 'fabric' : goods === 'cans' ? 'foil' : 'paper');
  }

  // ---- rack ----------------------------------------------------------------------------------------
  const RK = {
    wire: { w: [0.61, 1.83], d: [0.36, 0.61], h: [1.37, 2.13] },
    mobile: { w: [0.61, 1.52], d: [0.46, 0.61], h: [1.4, 1.9] },
    boltless: { w: [0.91, 1.83], d: [0.46, 0.61], h: [1.52, 2.13] },
    dunnage: { w: [0.91, 1.52], d: [0.46, 0.61], h: [0.2, 0.3] },
    // (a big box's selective pallet rack, research/bigbox-interiors.md 4-5: a bay 2.44-3.66 m (two or
    // three pallets), frames 1.07-1.22 m deep, to 6.1 m)
    pallet: { w: [2.44, 3.66], d: [1.07, 1.22], h: [4.3, 6.1] },
  };
  const FIN = { chrome: F.CHROME, green: 0x4a7a5a, black: 0x2a2c30, gray: 0x8a8e92, white: 0xe8e6e0, orange: 0xe0641e, blue: 0x2a58a8 };
  // (a pallet rack's wrapped overstock: the cartons' kraft or print under the film)
  const WRAP = [0xc8a878, 0xb8b4ac, 0xd0b890, 0x9aa8b8, 0xc89a6a];
  F.family({
    id: 'rack', name: 'Industrial shelving', kind: 'storage',
    budget: (s) => ({ l0: { wire: 38000, mobile: 38000, boltless: 40000, dunnage: 12000, pallet: 48000 }[s.kind], l1: { wire: 1000, mobile: 1000, boltless: 900, dunnage: 300, pallet: 1200 }[s.kind] }),
    slots: { kind: Object.keys(RK), finish: Object.keys(FIN), goods: ['boxes', 'cans', 'sacks', 'bottles', 'crates', 'mixed', 'produce', 'dishes', 'pantry', 'none', 'lumber'] },
    dims: { w: (s) => RK[s.kind].w, d: (s) => RK[s.kind].d, h: (s) => RK[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('finish') && s.kind === 'boltless' && s.finish === 'chrome') out.push('boltless shelving is painted, not chrome');
      if (def('finish') && s.kind === 'dunnage' && !['gray', 'black'].includes(s.finish)) out.push('dunnage is aluminum (gray) or polymer (black)');
      if (def('finish') && s.kind !== undefined && (s.kind === 'pallet') !== ['orange', 'blue'].includes(s.finish)) out.push('a pallet rack is orange or blue, and only a pallet rack is');
      if (def('goods') && s.kind === 'pallet' && !['boxes', 'sacks', 'cans', 'mixed', 'crates', 'lumber'].includes(s.goods)) out.push('a pallet rack holds cases, sacks, cans, crates or lumber');
      if (def('goods') && s.kind !== undefined && s.kind !== 'pallet' && s.goods === 'lumber') out.push('only a pallet rack holds lumber');
      if (def('goods') && s.kind === 'dunnage' && !['boxes', 'sacks', 'crates', 'produce', 'none'].includes(s.goods)) out.push('dunnage carries cases, sacks, crates or produce');
      return out;
    },
    styles: {
      kitchen: { kind: ['wire', 'mobile', 'dunnage'], finish: ['chrome', 'green', 'gray'], goods: ['cans', 'sacks', 'boxes', 'mixed', 'produce', 'dishes', 'pantry'] },
      stockroom: { kind: ['boltless', 'wire', 'dunnage'], finish: ['gray', 'black', 'chrome', 'green'], goods: ['boxes', 'crates', 'bottles', 'mixed'] },
      konbini: { kind: ['boltless', 'wire'], finish: ['gray', 'white'], goods: ['boxes', 'crates', 'bottles', 'mixed'] },
      // (a home center's and a warehouse club's aisles, BIGBOX_PLAN.md)
      bigbox: { kind: ['pallet'], finish: ['orange', 'blue'], goods: ['boxes', 'sacks', 'cans', 'mixed', 'crates', 'lumber'] },
      storeroom: { kind: Object.keys(RK).filter((k) => k !== 'pallet'), finish: ['chrome', 'green', 'black', 'gray', 'white'], goods: ['boxes', 'cans', 'sacks', 'bottles', 'crates', 'mixed', 'produce', 'dishes', 'pantry', 'none'] },
    },
    palette(s, r) { return { frame: FIN[s.finish], deck: pick([0xb89a6a, 0xa88a5a, 0xc8b08a], r), stock: Math.floor(r() * 1e9) }; },
    details(s) { return ({ wire: ['post', 'foot', 'shelf'], mobile: ['post', 'caster', 'shelf'], boltless: ['post', 'beam', 'deck'], dunnage: ['runner', 'slat'], pallet: ['upright', 'brace', 'beam', 'deck', 'pallet', 'wrap'] })[s.kind]; },
    build: (s, lod, m) => buildRack(s, lod, m),
  });

  function buildRack(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kF = lin(s.colors.frame), fMat = s.finish === 'chrome' ? 'chrome' : 'powder', { kRub } = T, kSteel = lin(F.CHROME);
    const R = F.rng((s.colors.stock | 0) + 7);
    const o = { m, run: runner(m, hi, box, s.colors.stock), box, lathe, hi, T, kinds: R() < 0.5 ? KRAFT : KRAFT.concat(PRINT) };
    const goodsAt = (j, top) => {
      // (a pantry rack: sacks low, then produce, cans and cases, a level each)
      if (s.goods === 'pantry') return top ? 'boxes' : ['sacks', 'produce', 'cans', 'boxes'][j % 4];
      if (s.goods !== 'mixed') return s.goods === 'sacks' && j > 1 ? 'boxes' : s.goods;
      if (j === 0) return pick(['sacks', 'crates', 'boxes'], R);
      return top && R() < 0.5 ? 'boxes' : pick(['boxes', 'cans', 'bottles', 'boxes', 'none'], R);
    };
    const shelves = [], probes = [{ name: 'height', size: 'h', value: H, range: RK[s.kind].h }, { name: 'depth', size: 'd', value: D, range: RK[s.kind].d }];

    if (s.kind === 'dunnage') {
      // three runners front to back under slats along x
      const tS = 0.03, zS = H - tS, kD = s.finish === 'black' ? kF : lin(0xc8ccd0), mat = s.finish === 'black' ? 'plastic' : 'aluminum';
      const nr = W > 1.2 ? 3 : 2;
      for (let i = 0; i < nr; i++) {
        const cx = x0 + 0.04 + ((W - 0.08) * i) / (nr - 1);
        box('runner.' + i, mat, cx - 0.025, cx + 0.025, yf + 0.01, yb - 0.01, 0, zS, N(0.004, 0), kD);
      }
      const ns = Math.max(4, Math.round(D / 0.065)), sw = (D - 0.004) / ns;
      if (hi) for (let j = 0; j < ns; j++) box('slat.' + j, mat, x0, x1, yf + 0.002 + j * sw + 0.008, yf + 0.002 + (j + 1) * sw - 0.008, zS, H, 0.003, kD);
      else box('slat', mat, x0, x1, yf + 0.01, yb - 0.01, zS, H, 0, kD, SHARP);
      load(o, 'goods.0', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, H, 0.9, s.goods);
      shelves.push({ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, yb - 0.03], z: H });
      return { probes, shelves, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    }

    if (s.kind === 'pallet') {
      // two upright frames (76 mm uprights front and back, a foot plate each, the bracing between
      // them), step beams front and back at each level with wire decks on them; the shoppable goods
      // on the floor and the first level, shrink-wrapped pallets of overstock above (one block a
      // level far off)
      const u = 0.076, t = 0.0025, kD = lin(0x9a9ea2);
      for (const x of [x0, x1 - u]) {
        for (const y of [yf, yb - u]) {
          box('upright', 'powder', x, x + u, y, y + u, 0.008, H, N(0.004, 0), kF);
          box('upright.foot', 'iron', x - 0.01, x + u + 0.01, y - 0.01, y + u + 0.01, 0, 0.008, 0, kD, SHARP);
        }
        // (the bracing: horizontals and alternating diagonals between the frame's two uprights)
        const nb = Math.max(3, Math.round(H / 1.2));
        for (let i = 0; i <= nb; i++) {
          const z = 0.15 + ((H - 0.3) * i) / nb, xm = x + u / 2;
          box('brace', 'powder', xm - 0.02, xm + 0.02, yf + u, yb - u, z - 0.02, z + 0.02, 0, kF, SHARP);
          if (hi && i < nb) { const z2 = 0.15 + ((H - 0.3) * (i + 1)) / nb; rod('brace', 'powder', i % 2 ? [xm, yf + u, z + 0.02] : [xm, yb - u, z + 0.02], i % 2 ? [xm, yb - u, z2 - 0.02] : [xm, yf + u, z2 - 0.02], 0.012, kF, { n: 6 }); }
        }
      }
      // the levels: z of each beam top; the floor (level 0) under them
      const zs = [];
      for (let z = 1.9; z <= H - 0.9; z += 1.5) zs.push(+z.toFixed(3));
      const ix0 = x0 + u + 0.005, ix1 = x1 - u - 0.005, bh = 0.11, bd = 0.05, pw = 1.2;
      const np = Math.max(1, Math.floor((ix1 - ix0 - 0.05) / (pw + 0.06)));
      // the goods: shoppable on the floor and the first level, wrapped overstock above
      const shop = (j, z, hMax) => {
        // (lumber: bundles of boards along the bay, two strapped stacks high; far off one block)
        if (s.goods === 'lumber') {
          const nb = Math.max(1, Math.floor((yb - yf - 0.08) / 0.32)), bh2 = Math.min(0.32, (hMax - 0.02) / 2);
          if (!hi) box('goods.' + j, 'pine', ix0 + 0.02, ix1 - 0.02, yf + 0.04, yb - 0.04, z, z + 2 * bh2, 0, lin(0xd8b888), SHARP);
          else for (let q = 0; q < nb; q++) for (let k = 0; k < 2; k++) {
            const y0 = yf + 0.04 + ((yb - yf - 0.08) * q) / nb, y1 = y0 + (yb - yf - 0.08) / nb - 0.02, za = z + k * bh2;
            box('goods.' + j, 'pine', ix0 + 0.02, ix1 - 0.02, y0, y1, za, za + bh2 - 0.005, 0, lin(0xd8b888), SHARP);
            for (const sx of [ix0 + 0.4, ix1 - 0.4]) box('goods.' + j + '.strap', 'iron', sx - 0.015, sx + 0.015, y0 - 0.002, y1 + 0.002, za + bh2 - 0.008, za + bh2 - 0.004, 0, lin(0x2a2c30), SHARP);
          }
          shelves.push({ rect: [ix0 + 0.05, yf + 0.04, ix1 - 0.05, yb - 0.04], z });
          return;
        }
        load(o, 'goods.' + j, ix0 + 0.03, ix1 - 0.03, yf + 0.02, yb - 0.02, z, hMax, goodsAt(j, false)); shelves.push({ rect: [ix0 + 0.05, yf + 0.04, ix1 - 0.05, yb - 0.04], z }); };
      const wrapped = (j, z, hMax) => {
        const R2 = F.rng((s.colors.stock | 0) + j * 101), lh = Math.min(hMax - 0.16, 1.1);
        if (!hi) { box('wrap.' + j, 'plastic', ix0 + 0.03, ix1 - 0.03, yf + 0.04, yb - 0.04, z, z + 0.14 + lh * 0.95, 0, lin(pick(WRAP, R2)), SHARP); return; }
        for (let i = 0; i < np; i++) {
          if (i && R2() < 0.12) continue; // (a gap where a pallet was pulled; never the first)
          const a = ix0 + 0.03 + ((ix1 - ix0 - 0.06) * i) / np, b = a + (ix1 - ix0 - 0.06) / np - 0.06, h = lh * (0.75 + 0.25 * R2());
          box('pallet.' + j + '.' + i, 'pine', a, b, yf + 0.04, yb - 0.04, z, z + 0.14, 0, lin(0xb89868), SHARP);
          const k0 = lin(pick(WRAP, R2)), p = a + 0.014, q = b - 0.014, f = yf + 0.056, g = yb - 0.056, lay = Math.max(2, Math.min(5, Math.round(h / (0.24 + 0.1 * R2())))), hh = h / lay, nx = Math.max(1, Math.round((q - p) / (0.34 + 0.2 * R2()))), ny = 2, print = lin(pick([0xb8302a, 0x2a5a9a, 0x2f7a4a, 0x2a2c30, 0xd07a20], R2)), zz = z + 0.1395; let last = -1;
          for (let l = 0; l < lay; l++) { const m9 = l % 2 && nx > 1 ? nx - 1 : nx, w = (q - p) / m9; for (let u = 0; u < m9; u++) for (let v = 0; v < ny; v++) { if (l === lay - 1 && l && R2() < 0.14) continue; const xa = p + u * w + 0.002, xb = p + (u + 1) * w - 0.002, ya = f + ((g - f) * v) / ny + 0.002, yz = f + ((g - f) * (v + 1)) / ny - 0.002, t = 0.9 + 0.16 * R2(), nm = 'wrap.' + j + '.' + i; box(nm, 'paper', xa, xb, ya, yz, zz + l * hh, zz + (l + 1) * hh - 0.003, 0, k0.map((e) => Math.min(1, e * t)), SHARP); last = l; const face = v ? yz : ya, s0 = v ? face - 0.001 : face - 0.0036, s1 = v ? face + 0.0036 : face + 0.001, cz = zz + (l + 0.5) * hh, xc = (xa + xb) / 2; box(nm, 'plastic', xc - 0.024, xc + 0.024, s0, s1, zz + (l + 1) * hh - 0.075, zz + (l + 1) * hh - 0.004, 0, lin(0xd8c49a), SHARP); if ((u + l + v) % 2) box(nm, 'paper', xb - 0.15, xb - 0.04, s0, s1, cz - 0.075, cz + 0.005, 0, lin(0xf2f0e8), SHARP); else box(nm, 'paper', xa + 0.05, Math.min(xb - 0.05, xa + 0.05 + w * 0.5), s0, s1, cz - 0.05, cz - 0.01, 0, print, SHARP); } }
          for (const e of [0.27, 0.73]) { const xs = p + (q - p) * e; for (const [ya, yz] of [[f - 0.0075, f - 0.0035], [g + 0.0035, g + 0.0075]]) box('strap.' + j + '.' + i, 'plastic', xs - 0.008, xs + 0.008, ya, yz, z + 0.12, zz + (lay - 1) * hh, 0, lin(0x2a2c30), SHARP); } void last;
        }
      };
      shop(0, 0, zs[0] - bh - 0.1);
      zs.forEach((z, j) => {
        for (const [b0, b1, q] of [[yf, yf + bd, 'f'], [yb - bd, yb, 'b']]) box('beam.' + j + '.' + q, 'powder', ix0 - 0.005, ix1 + 0.005, b0, b1, z - bh, z, N(0.003, 0), kF);
        box('deck.' + j, 'iron', ix0, ix1, yf + bd, yb - bd, z - 0.03, z - 0.005, 0, kD, SHARP);
        const room = (j + 1 < zs.length ? zs[j + 1] - bh - 0.1 : H) - z;
        if (j === 0) shop(j + 1, z - 0.005, Math.min(room, 1.2));
        else wrapped(j + 1, z - 0.005, room);
      });
      return { probes, shelves, mount: 'floor', clearance: { front: 1.2, back: 0, side: 0 } };
    }

    if (s.kind === 'boltless') {
      // angle posts (two 2 mm flanges, 40 mm), step beams front and back at each level, board decks
      const a = 0.04, t = 0.0025, zB = 0.1, nL = Math.max(4, Math.min(5, Math.round((H - zB) / 0.42) + 1)), pitch = (H - zB - 0.04) / (nL - 1);
      for (const [x, y, i] of corners(x0, x1, yf, yb)) {
        const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1;
        const fx = sx > 0 ? [x, x + a] : [x - a, x], fy = sy > 0 ? [y, y + t] : [y - t, y];
        if (hi) box('post.' + i, 'powder', fx[0], fx[1], fy[0], fy[1], 0.006, H, 0, kF, SHARP);
        const gx = sx > 0 ? [x + 0.0004, x + t] : [x - t, x - 0.0004], gy = sy > 0 ? [y + t * 0.5, y + a] : [y - a, y - t * 0.5];
        // (L1: the angle as one bar, its foot with it)
        if (!hi) { box('post.' + i, 'powder', Math.min(fx[0], gx[0]), Math.max(fx[1], gx[1]), Math.min(fy[0], gy[0]), Math.max(fy[1], gy[1]), 0, H, 0, kF, SHARP); continue; }
        box('post.' + i, 'powder', gx[0], gx[1], gy[0], gy[1], 0.006, H, 0, kF, SHARP);
        // the foot plate
        box('post.' + i + '.foot', 'powder', Math.min(fx[0], gx[0]), Math.max(fx[1], gx[1]), Math.min(fy[0], gy[0]), Math.max(fy[1], gy[1]), 0, 0.006, 0, kF, SHARP);
        // keyhole slots up the face (L0)
        if (hi) for (let z = 0.08; z < H - 0.05; z += 0.12) box('post.' + i + '.slot', 'iron', fx[0] + 0.012, fx[1] - 0.012, y - 0.0016, y + 0.0016, z, z + 0.03, 0, kRub, SHARP);
      }
      const kDeck = lin(s.colors.deck), steelDeck = s.finish === 'white';
      for (let j = 0; j < nL; j++) {
        const z = zB + j * pitch, bh = 0.045, bd = 0.03, top = j === nL - 1;
        // beams sit between the posts' flanges, inside the outline
        for (const [b0, b1, q] of [[yf + t, yf + t + bd, 'f'], [yb - t - bd, yb - t, 'b']]) box('beam.' + j + '.' + q, 'powder', x0 + t + 0.0005, x1 - t - 0.0005, b0, b1, z - bh, z, N(0.002, 0), kF);
        // the deck in the beams' step (5 mm below their top), side rails under its ends
        const dz = z - 0.005, dt = steelDeck ? 0.012 : 0.016;
        box('deck.' + j, steelDeck ? 'powder' : 'beech', x0 + t + 0.004, x1 - t - 0.004, yf + t + bd - 0.003, yb - t - bd + 0.003, dz - dt, dz, N(0.002, 0), steelDeck ? kF : kDeck);
        const hMax = top ? 0.42 : pitch - 0.05 - 0.02;
        load(o, 'goods.' + j, x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, dz, hMax, goodsAt(j, top));
        shelves.push({ rect: [x0 + 0.04, yf + 0.04, x1 - 0.04, yb - 0.04], z: dz });
      }
      return { probes, shelves, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
    }

    // ---- wire and mobile: round posts (25 mm), wire decks on split sleeves
    const pr = 0.0125, mob = s.kind === 'mobile', zP = mob ? 0.13 : 0.028;
    const px0 = x0 + pr + 0.006, px1 = x1 - pr - 0.006, py0 = yf + pr + 0.006, py1 = yb - pr - 0.006;
    for (const [x, y, i] of corners(px0, px1, py0, py1)) {
      rod('post.' + i, fMat, [x, y, zP], [x, y, H], pr, kF, { n: N(12, 6) });
      lathe('post.' + i + '.cap', 'plastic', [x, y, H], [0, 0, 1], [[0, pr + 0.001], [0.006, pr + 0.001], [0.01, pr * 0.6]], N(12, 6), kRub);
      if (mob) {
        // the caster: a swivel plate, the fork and the wheel (a rubber puck on its side, seen from the floor)
        lathe('caster.' + i, 'chrome', [x, y, 0.105], [0, 0, 1], [[0, 0.022], [0.025, 0.022]], N(12, 6), kSteel);
        box('caster.' + i + '.fork', 'chrome', x - 0.022, x + 0.022, y - 0.02, y + 0.02, 0.06, 0.106, N(0.003, 0), kSteel);
        lathe('caster.' + i + '.wheel', 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.035], [0.05, 0.035], [0.062, 0.03]], N(12, 6), kRub);
      } else lathe('foot.' + i, 'plastic', [x, y, 0], [0, 0, 1], [[0, 0.016], [0.006, 0.017], [0.016, 0.013], [zP + 0.002, 0.011]], N(12, 6), kRub);
    }
    const nL = Math.max(3, Math.min(5, Math.round((H - 0.2) / 0.42) + 1)), zL0 = mob ? 0.25 : 0.15, pitch = (H - 0.03 - zL0) / (nL - 1);
    const wr = 0.005, ww = 0.0025;
    for (let j = 0; j < nL; j++) {
      const z = zL0 + j * pitch, top = j === nL - 1, nm = 'shelf.' + j;
      // split sleeves on the posts, the collar ring each shelf corner grips
      for (const [x, y, i] of corners(px0, px1, py0, py1)) lathe(nm + '.sleeve.' + i, fMat, [x, y, z - 0.04], [0, 0, 1], [[0, pr + 0.002], [0.034, pr + 0.006], [0.04, pr + 0.006]], N(12, 6), kF);
      if (hi) {
        const ex0 = px0 + pr + 0.006, ex1 = px1 - pr - 0.006, ey0 = py0 + pr + 0.006, ey1 = py1 - pr - 0.006;
        // the frame: front and back bars with the truss under them, side bars
        for (const y of [ey0, ey1]) {
          rod(nm, fMat, [px0 + 0.006, y, z - wr], [px1 - 0.006, y, z - wr], wr, kF, { n: 6 });
          rod(nm, fMat, [px0 + 0.006, y, z - 0.028], [px1 - 0.006, y, z - 0.028], ww, kF, { n: 4 });
          // the truss zigzag between the two bars
          const nz = Math.max(4, Math.round((ex1 - ex0) / 0.1));
          for (let q = 0; q < nz; q++) {
            const a = ex0 + ((ex1 - ex0) * q) / nz, b = ex0 + ((ex1 - ex0) * (q + 1)) / nz;
            const a2 = a + 0.003, b2 = b - 0.003;
            rod(nm, fMat, q % 2 ? [a2, y, z - 0.008] : [a2, y, z - 0.028], q % 2 ? [b2, y, z - 0.028] : [b2, y, z - 0.008], ww, kF, { n: 4 });
          }
        }
        for (const x of [ex0 - 0.004, ex1 + 0.004]) rod(nm, fMat, [x, py0 + 0.006, z - wr], [x, py1 - 0.006, z - wr], wr, kF, { n: 6 });
        // the deck: wires front to back
        const nw = Math.max(8, Math.round((ex1 - ex0) / 0.04));
        for (let q = 1; q < nw; q++) { const x = ex0 + ((ex1 - ex0) * q) / nw; rod(nm, fMat, [x, ey0 - 0.004, z - ww], [x, ey1 + 0.004, z - ww], ww, kF, { n: 4 }); }
      } else box(nm, fMat, px0 + 0.006, px1 - 0.006, py0 + 0.006, py1 - 0.006, z - 0.03, z, 0, kF.map((v) => v * 0.8), SHARP);
      const hMax = top ? 0.42 : pitch - 0.05;
      load(o, 'goods.' + j, x0 + 0.03, x1 - 0.03, yf + 0.02, yb - 0.02, z, hMax, goodsAt(j, top));
      shelves.push({ rect: [x0 + 0.05, yf + 0.04, x1 - 0.05, yb - 0.04], z });
    }
    return { probes, shelves, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // ---- stock ---------------------------------------------------------------------------------------
  const SK = {
    cartons: { w: [0.4, 1.2], d: [0.3, 0.8], h: [0.3, 1.6] },
    pallet: { w: [1.1, 1.22], d: [1.0, 1.1], h: [0.6, 1.6] },
    crates: { w: [0.33, 0.95], d: [0.33, 0.46], h: [0.3, 1.5] },
    totes: { w: [0.53, 1.1], d: [0.35, 0.37], h: [0.3, 1.2] },
    cage: { w: [0.65, 0.85], d: [0.6, 0.8], h: [1.6, 1.8] },
    handtruck: { w: [0.45, 0.55], d: [0.45, 0.55], h: [1.15, 1.3] },
    bin: { w: [0.5, 0.6], d: [0.5, 0.6], h: [0.75, 0.85] },
    bucket: { w: [0.4, 0.45], d: [0.6, 0.65], h: [0.9, 1.0] },
  };
  const LOADS = { pallet: ['empty', 'part', 'full'], cage: ['empty', 'part', 'full'] };
  F.family({
    id: 'stock', name: 'Stock and handling', kind: 'storage',
    budget: (s) => ({ l0: { cartons: 3600, pallet: 9000, crates: 12000, totes: 6000, cage: 22000, handtruck: 4000, bin: 3000, bucket: 3000 }[s.kind], l1: { cartons: 300, pallet: 500, crates: 300, totes: 300, cage: 900, handtruck: 400, bin: 300, bucket: 300 }[s.kind] }),
    slots: { kind: Object.keys(SK), load: ['full', 'part', 'empty'] },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h },
    rules(s) { return s.load !== undefined && s.kind !== undefined && !(LOADS[s.kind] || ['full']).includes(s.load) ? ['only pallets and cages are loaded or empty (full as a placeholder)'] : []; },
    styles: {
      stockroom: { kind: ['cartons', 'pallet', 'crates', 'handtruck', 'bin', 'bucket'], load: ['full', 'part', 'empty'] },
      konbini: { kind: ['cartons', 'crates', 'totes', 'cage', 'bin', 'bucket'], load: ['full', 'part', 'empty'] },
      kitchen: { kind: ['cartons', 'crates', 'bin', 'bucket'], load: ['full'] },
    },
    palette(s, r) {
      return { body: pick(s.kind === 'totes' ? [0x3a6ac8, 0x4a9a5a, 0x8a8e92, 0xe8c83a] : s.kind === 'bin' ? [0x5a5e62, 0x2a2c30, 0x3a5ab0, 0x4a7a4a] : CRATE, r), stock: Math.floor(r() * 1e9) };
    },
    details(s) {
      return ({ cartons: ['case'], pallet: ['board', 'stringer'], crates: ['crate'], totes: ['tote'], cage: ['deck', 'caster', 'post', 'side'], handtruck: ['nose', 'rail', 'wheel', 'axle', 'grip'], bin: ['body', 'lid', 'handle'], bucket: ['body', 'caster', 'wringer', 'lever'] })[s.kind];
    },
    build: (s, lod, m) => buildStock(s, lod, m),
  });

  function buildStock(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners } = T;
    const W = s.w, D = s.kind === 'bin' ? s.w : s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const R = F.rng((s.colors.stock | 0) + 11), mk = runner(m, hi, box, s.colors.stock);
    const kB = lin(s.colors.body), { kRub } = T, kSteel = lin(F.CHROME), kZinc = lin(0xb8bcc0);
    const probes = [{ name: 'width', size: 'w', value: W, range: SK[s.kind].w }];
    let clearance = { front: 0.6, back: 0, side: 0 };
    // a stack of cases filling x0..x1 × y0..y1 to zTop, in one or two cells each way
    const stackCases = (name, ax0, ax1, ay0, ay1, z, zTop, cells) => {
      const nx = cells ? cells[0] : (ax1 - ax0 > 0.7 ? 2 : 1), ny = cells ? cells[1] : (ay1 - ay0 > 0.6 ? 2 : 1);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const run = mk(name + '.' + i + '.' + j), cx0 = ax0 + ((ax1 - ax0) * i) / nx, cx1 = ax0 + ((ax1 - ax0) * (i + 1)) / nx, cy0 = ay0 + ((ay1 - ay0) * j) / ny, cy1 = ay0 + ((ay1 - ay0) * (j + 1)) / ny;
        const R2 = run.R, c0 = pick(R2() < 0.6 ? KRAFT : PRINT, R2), k = lin(c0), mat = PRINT.includes(c0) ? 'carton' : 'paper';
        const h = 0.2 + R2() * 0.2, n = Math.max(1, Math.floor((zTop - z) / h + 1e-6)), hh = (zTop - z) / n;
        for (let q = 0; q < n; q++) {
          const ins = (q % 2) * 0.004 + 0.003, z0 = z + q * hh;
          run.put(cx0, cx1, cy0, cy1, z0, z0 + hh, k, () => {
            box(name, mat, cx0 + ins, cx1 - ins, cy0 + ins, cy1 - ins, z0, z0 + hh, 0.004, k);
            // (a carton's tape along its seam and over its edges, a label, the marks printed on its face)
            if (name !== 'case') return; const xm = (cx0 + cx1) / 2, w = cx1 - cx0, S = { as: { sharp: true } }, kT = lin(0xd8bc8a).map((v, e) => Math.min(1, (v + k[e]) * 0.62)), kI = k.map((v) => v * 0.45), y = cy0 + ins;
            if (q === n - 1) box(name, 'gloss', xm - 0.026, xm + 0.026, y - 0.0007, cy1 - ins + 0.0007, z0 + hh - 0.05, z0 + hh + 0.0007, 0, kT, S); else box(name, 'gloss', xm - 0.026, xm + 0.026, y - 0.0007, y + 0.004, z0 + hh - 0.055, z0 + hh - 0.004, 0, kT, S);
            box(name, 'gloss', xm - 0.026, xm + 0.026, y - 0.0007, y + 0.004, z0 + 0.004, z0 + 0.05, 0, kT, S);
            const lw = Math.min(0.11, w * 0.3), side = (q + i) % 2 ? 1 : -1, lx = xm + side * w * 0.27; if (hh > 0.12) { box(name, 'paper', lx - lw / 2, lx + lw / 2, y - 0.0008, y + 0.004, z0 + hh * 0.4, z0 + hh * 0.4 + lw * 0.7, 0, lin(0xf4f2ea), S); for (const [e, f] of [[0.12, 0.34], [0.44, 0.52], [0.6, 0.66]]) box(name, 'paper', lx - lw * 0.42, lx + lw * (e < 0.2 ? 0.1 : 0.4), y - 0.0013, y + 0.002, z0 + hh * 0.4 + lw * 0.7 * e, z0 + hh * 0.4 + lw * 0.7 * f, 0, lin(0x2a2a2c), S); for (const e of [-0.025, 0.025]) { const ax = xm - side * w * 0.3 + e; box(name, mat, ax - 0.005, ax + 0.005, y - 0.0007, y + 0.003, z0 + hh * 0.3, z0 + hh * 0.3 + 0.05, 0, kI, S); m.as(name, mat, () => m.tri([ax - 0.015, y - 0.0008, z0 + hh * 0.3 + 0.049], [ax + 0.015, y - 0.0008, z0 + hh * 0.3 + 0.049], [ax, y - 0.0008, z0 + hh * 0.3 + 0.068], [0, -1, 0], kI), { solid: false, joint: true, sharp: true }); } }
          });
        }
        run.close();
      }
    };
    switch (s.kind) {
      case 'cartons': {
        stackCases('case', x0, x1, yf, yb, 0, H);
        probes.push({ name: 'height', size: 'h', value: H, range: SK.cartons.h });
        break;
      }
      case 'pallet': {
        // a stringer pallet 0.14 high: bottom boards, three stringers along x, seven top boards
        const kW = lin(pick([0xc8a878, 0xb89868, 0xd0b48a], R)), zT = 0.14, tb = 0.016;
        for (const [a, q] of [[x0, 0], [0 - 0.045, 1], [x1 - 0.09, 2]]) box('board.bottom.' + q, 'pine', a, a + 0.09, yf, yb, 0, tb, N(0.002, 0), kW, { grain: [0, 1, 0] });
        for (const [b, q] of [[yf, 0], [-0.019, 1], [yb - 0.038, 2]]) box('stringer.' + q, 'pine', x0 + 0.002, x1 - 0.002, b, b + 0.038, tb, zT - tb, N(0.002, 0), kW.map((v) => v * 0.92), { grain: [1, 0, 0] });
        const nb = 7, sp = (W - 0.09) / (nb - 1);
        for (let i = 0; i < nb; i++) box('board.' + i, 'pine', x0 + i * sp, x0 + i * sp + 0.09, yf, yb, zT - tb, zT, N(0.002, 0), kW.map((v) => v * (0.94 + 0.06 * (i % 2))), { grain: [0, 1, 0] });
        if (s.load !== 'empty') {
          const top = s.load === 'full' ? H : zT + Math.min(H - zT, 0.25 + R() * 0.25);
          stackCases('case', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, zT, top, [W > 1.15 ? 3 : 2, 2]);
          // stretch wrap round a full load
          if (s.load === 'full' && hi) {
            const kw = lin(0xe8eef0), wo = { as: { solid: false, sharp: true } }, za = zT, zb2 = H - 0.03;
            box('wrap', 'glass', x0 + 0.005, x0 + 0.009, yf + 0.005, yb - 0.005, za, zb2, 0, kw, wo);
            box('wrap', 'glass', x1 - 0.009, x1 - 0.005, yf + 0.005, yb - 0.005, za, zb2, 0, kw, wo);
            box('wrap', 'glass', x0 + 0.0095, x1 - 0.0095, yf + 0.005, yf + 0.009, za, zb2, 0, kw, wo);
            box('wrap', 'glass', x0 + 0.0095, x1 - 0.0095, yb - 0.009, yb - 0.005, za, zb2, 0, kw, wo);
          }
        }
        clearance = { front: 1.2, back: 0, side: 0.3 };
        break;
      }
      case 'crates':
      case 'totes': {
        const tote = s.kind === 'totes', cw = tote ? 0.53 : W > 0.66 ? W / 2 : W, nx = Math.max(1, Math.round(W / cw)), ch = tote ? 0.3 : 0.28;
        const n = Math.max(1, Math.floor(H / ch + 1e-6)), hh = H / n, bottles = !tote && R() < 0.6 ? pick([0x3a6a3a, 0x6a4a2a, 0xd8e0d8], R) : 0;
        const nm = tote ? 'tote' : 'crate';
        for (let i = 0; i < nx; i++) {
          const a = x0 + (W * i) / nx + (i ? 0.004 : 0), b = x0 + (W * (i + 1)) / nx - (i < nx - 1 ? 0.004 : 0), k = i && R() < 0.4 ? lin(pick(CRATE, R)) : kB;
          for (let q = 0; q < n; q++) {
            const ins = q % 2 ? 0.003 : 0.001;
            crate(T, hi, nm + '.' + i + '.' + q, a + ins, b - ins, yf + ins, yb - ins, q * hh, (q + 1) * hh, k, q === n - 1 && bottles);
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: SK[s.kind].h });
        break;
      }
      case 'cage': {
        // a roll cage: a zinc deck on four casters, mesh on three sides, open at the front
        const zD = 0.16, td = 0.035;
        for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06)) {
          lathe('caster.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.035], [0.012, 0.04], [0.07, 0.04], [0.085, 0.03]], N(12, 6), kRub);
          box('caster.' + i + '.fork', 'chrome', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0.08, zD - td + 0.002, N(0.003, 0), kSteel);
        }
        box('deck', 'aluminum', x0, x1, yf, yb, zD - td, zD, N(0.003, 0), kZinc);
        const pr = 0.012, px0 = x0 + pr, px1 = x1 - pr, py0 = yf + pr, py1 = yb - pr;
        for (const [x, y, i] of corners(px0, px1, py0, py1)) rod('post.' + i, 'aluminum', [x, y, zD - 0.004], [x, y, H], pr, kZinc, { n: N(10, 4) });
        // rails round the top and the middle of the three closed sides
        for (const z of [H - pr, (zD + H) / 2]) {
          rod('side.rail', 'aluminum', [px0 + 0.004, py1, z], [px1 - 0.004, py1, z], 0.008, kZinc, { n: N(8, 4) });
          for (const x of [px0, px1]) rod('side.rail', 'aluminum', [x, py0 + 0.004, z], [x, py1 - 0.004, z], 0.008, kZinc, { n: N(8, 4) });
        }
        if (hi) {
          const wr = 0.0025, pitch = 0.1;
          // the mesh: verticals and horizontals on each closed side, set a wire's width inside the posts
          const nxv = Math.max(3, Math.round((px1 - px0) / pitch)), nyv = Math.max(3, Math.round((py1 - py0) / pitch)), nz = Math.max(6, Math.round((H - zD) / 0.15));
          for (let q = 1; q < nxv; q++) { const x = px0 + ((px1 - px0) * q) / nxv; rod('side.mesh', 'aluminum', [x, py1 - 0.004, zD - 0.002], [x, py1 - 0.004, H - pr], wr, kZinc, { n: 4 }); }
          for (const x of [px0 + 0.004, px1 - 0.004]) for (let q = 1; q < nyv; q++) { const y = py0 + ((py1 - py0) * q) / nyv; rod('side.mesh', 'aluminum', [x, y, zD - 0.002], [x, y, H - pr], wr, kZinc, { n: 4 }); }
          for (let q = 1; q < nz; q++) {
            const z = zD + ((H - pr - zD) * q) / nz + 0.007;
            rod('side.mesh', 'aluminum', [px0 + 0.006, py1 - 0.0085, z], [px1 - 0.006, py1 - 0.0085, z], wr, kZinc, { n: 4 });
            for (const x of [px0 + 0.0085, px1 - 0.0085]) rod('side.mesh', 'aluminum', [x, py0 + 0.006, z], [x, py1 - 0.006, z], wr, kZinc, { n: 4 });
          }
        }
        if (s.load !== 'empty') {
          const top = s.load === 'full' ? H - 0.1 : zD + 0.6, ix0 = px0 + 0.016, ix1 = px1 - 0.016, iy0 = py0 + 0.01, iy1 = py1 - 0.016;
          // crates of drinks stacked inside, or folding totes
          const cwid = 0.33, nx = Math.max(1, Math.floor((ix1 - ix0) / cwid)), ch = 0.27, n = Math.max(1, Math.floor((top - zD) / ch));
          const ny = (iy1 - iy0) >= 0.66 ? 2 : 1, cd = Math.min(0.46, (iy1 - iy0) / ny);
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const run = mk('load.' + i + '.' + j), a = ix0 + i * cwid, b = a + cwid - 0.006, c = iy1 - (j + 1) * cd, d = c + cd - 0.006, k = lin(pick(CRATE, run.R)), nn = Math.max(1, n - (run.R() < 0.3 ? 1 : 0));
            run.name = 'load';
            for (let q = 0; q < nn; q++) run.put(a, b, c, d, zD + q * ch, zD + (q + 1) * ch, k, () => crate(T, hi, 'load', a + (q % 2) * 0.002, b - (q % 2) * 0.002, c + (q % 2) * 0.002, d - (q % 2) * 0.002, zD + q * ch, zD + (q + 1) * ch, k, q === nn - 1 && pick([0x3a6a3a, 0x6a4a2a, 0xd8e0d8], run.R)));
            run.close('plastic');
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: SK.cage.h });
        clearance = { front: 0.9, back: 0, side: 0 };
        break;
      }
      case 'handtruck': {
        // standing on its nose plate, the wheels behind; two rails up to a loop grip
        const rw = 0.125, ay = yb - rw, xr = Math.min(0.17, W / 2 - 0.1), yr = yf + 0.035;
        box('nose', 'iron', -xr - 0.02, xr + 0.02, yf, yf + 0.22, 0, 0.008, 0, kRub.map((v) => v * 2), SHARP);
        for (const sx of [-1, 1]) {
          rod('rail.' + (sx > 0 ? 1 : 0), 'iron', [sx * xr, yr, 0.004], [sx * xr, yr + 0.06, H - 0.12], 0.0135, lin(0xc82a2a), { n: N(14, 4) });
          rod('rail.' + (sx > 0 ? 1 : 0) + '.top', 'iron', [sx * xr, yr + 0.06, H - 0.12], [sx * xr * 0.6, yr + 0.07, H - 0.02], 0.0135, lin(0xc82a2a), { n: N(14, 4) });
          // the axle bracket from the rail back to the axle
          rod('rail.' + (sx > 0 ? 1 : 0) + '.bracket', 'iron', [sx * xr, yr + 0.004, 0.26], [sx * xr, ay, rw], 0.012, lin(0xc82a2a), { n: N(8, 4) });
          // the wheel: a rubber tire on a hub, its axis along x
          const wx = sx * (W / 2 - 0.045);
          lathe('wheel.' + (sx > 0 ? 1 : 0), 'rubber', [wx - 0.04, ay, rw], [1, 0, 0], [[0, rw * 0.8], [0.008, rw], [0.072, rw], [0.08, rw * 0.8]], N(24, 8), kRub);
          if (hi) lathe('wheel.' + (sx > 0 ? 1 : 0) + '.hub', 'chrome', [wx + sx * 0.04, ay, rw], [sx, 0, 0], [[0, 0.04], [0.008, 0.04], [0.014, 0.025]], 12, kSteel);
        }
        rod('axle', 'iron', [-(W / 2 - 0.095), ay, rw], [W / 2 - 0.095, ay, rw], 0.01, kSteel, { n: N(8, 4) });
        for (const [z, q] of [[0.45, 0], [0.75, 1]]) { const t = z / (H - 0.12); rod('rail.cross.' + q, 'iron', [-xr, yr + 0.06 * t, z], [xr, yr + 0.06 * t, z], 0.009, lin(0xc82a2a), { n: N(8, 4) }); }
        rod('grip', 'plastic', [-xr * 0.6 - 0.01, yr + 0.07, H - 0.02], [xr * 0.6 + 0.01, yr + 0.07, H - 0.02], 0.016, kRub, { n: N(10, 4) });
        probes.push({ name: 'height', size: 'h', value: H, range: SK.handtruck.h });
        clearance = { front: 0.4, back: 0.6, side: 0 };
        break;
      }
      case 'bin': {
        const r = W / 2 - 0.035;
        lathe('body', 'plastic', [0, 0, 0], [0, 0, 1], [[0, r * 0.84], [0.025, r * 0.88], [H - 0.075, r], [H - 0.06, r]], N(24, 12), kB);
        if (hi) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a); lathe('body.rib.' + i, 'plastic', [c * r * 0.86, sn * r * 0.86, 0.02], [c * r * 0.14, sn * r * 0.14, H - 0.12], [[0, 0.012], [Math.hypot(r * 0.14, H - 0.12), 0.012]], 6, kB); }
        lathe('lid', 'plastic', [0, 0, H - 0.07], [0, 0, 1], [[0, r + 0.012], [0.03, r + 0.012], [0.045, r * 0.7], [0.05, 0.04]], N(24, 12), kB.map((v) => v * 0.9));
        lathe('lid.knob', 'plastic', [0, 0, H - 0.024], [0, 0, 1], [[0, 0.03], [0.016, 0.03], [0.024, 0.02]], N(12, 6), kB.map((v) => v * 0.9));
        for (const sx of [-1, 1]) box('handle.' + (sx > 0 ? 1 : 0), 'plastic', sx > 0 ? r - 0.01 : -r - 0.03, sx > 0 ? r + 0.03 : -r + 0.01, -0.06, 0.06, H - 0.16, H - 0.11, N(0.004, 0), kB);
        probes.push({ name: 'height', x: 0, y: 0, range: SK.bin.h });
        clearance = { front: 0.5, back: 0, side: 0 };
        break;
      }
      default: {
        // a mop bucket on casters, its side-press wringer at the back, the lever up to H
        const zb = 0.07, z1 = 0.36, kY = lin(0xf0c83a);
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05)) lathe('caster.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.022], [0.01, 0.026], [zb + 0.004, 0.026]], N(12, 6), kRub);
        crate(T, hi, 'body', x0, x1, yf, yb, zb, z1, kY, 0);
        if (hi) box('body.water', 'gloss', x0 + 0.0085, x1 - 0.0085, yf + 0.0085, yb - 0.0085, zb + 0.012, z1 - 0.1, 0, lin(0x6a6a58), SHARP);
        const wy0 = 0.02, wy1 = yb - 0.02;
        box('wringer', 'plastic', x0 + 0.004, x1 - 0.004, wy0, wy1, z1 - 0.015, z1 + 0.16, N(0.01, 0), kY.map((v) => v * 0.95));
        rod('lever', 'chrome', [x1 - 0.05, wy1 - 0.04, z1 + 0.152], [x1 - 0.05, wy1 - 0.02, H - 0.03], 0.012, kSteel, { n: N(10, 4) });
        rod('lever.grip', 'plastic', [x1 - 0.05, wy1 - 0.02, H - 0.03], [x1 - 0.17, wy1 - 0.02, H - 0.03], 0.016, kRub, { n: N(10, 4) });
        probes.push({ name: 'height', size: 'h', value: H, range: SK.bucket.h });
      }
    }
    return { probes, mount: 'floor', clearance };
  }
  F.backroomCrate = crate;
  F.backroomRunner = runner;
})();
