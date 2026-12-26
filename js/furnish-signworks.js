// A sign shop: `signsamples` (a wall of them), `carvedsigns` (on posts and easels, inside or out), `signrack` (signs done,
// standing on edge), `bigprinter` (kind: print, laminate), `vinyltable`, `vinylrolls`, `cncrouter`, `spraybooth`,
// `dryingrack`, `sheetrack` (also a builder's), `ladderrack` (also a builder's). Four looks each.
// F.signKit(c, m): a sign: a shape, a border, a picture, lines for words (no letters, no brands).
// Front toward -y, back at +y. Loads after js/furnish-works.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { UP, SJ, AL, done, works } = F.shopKit, { start, palette, WOODY, WALL, dim, STEEL, GALV, WHITE, COPPER } = works, JR = { as: { joint: true } }, FREE = { clearance: { front: 0.9, back: 0.9, side: 0.6 } };
  void COPPER;
  const GROUND = [0x1e2a3a, 0x24452f, 0x6a1e22, 0x1e1e20, 0x2a5a6a, 0xf0ead8, 0x7a5a34, 0x35506a, 0xe8e0c8], GOLD = 0xd8a83a, VINYL = [0xb82e28, 0x2f6db3, 0xe0b020, 0x2f7f4a, 0xf4f4f0, 0x1e1e20, 0xe0761e, 0x7a3a8a, 0x8ab8c8, 0xb8bec2];

  F.signKit = (c, m) => {
    const { hi, N, R, Q } = c, S = {};
    const cut = (P, l) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / l)); return Array.from({ length: n }, (_, u) => [p[0] + ((q[0] - p[0]) * u) / n, p[1] + ((q[1] - p[1]) * u) / n]); });
    const arc = (cx, cz, rx, rz, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + rx * Math.cos(t), cz + rz * Math.sin(t)]; });
    const n = N(10, 4);
    S.outline = (shape, w, h) => {
      const a = w / 2, b = h / 2;
      if (shape === 'oval') return arc(0, 0, a, b, 0, 2 * PI, N(28, 8)).slice(0, -1);
      if (shape === 'arch') return [[-a, -b], [a, -b], ...arc(0, b - h * 0.32, a, h * 0.32, 0, PI, n)];
      if (shape === 'shield') return [[-a, b], [-a, -b * 0.15], [-a * 0.72, -b * 0.62], [0, -b], [a * 0.72, -b * 0.62], [a, -b * 0.15], [a, b]];
      if (shape === 'notch') { const q = Math.min(w, h) * 0.13; return [[-a + q, -b], [a - q, -b], [a - q, -b + q], [a, -b + q], [a, b - q], [a - q, b - q], [a - q, b], [-a + q, b], [-a + q, b - q], [-a, b - q], [-a, -b + q], [-a + q, -b + q]]; }
      return [[-a, -b], [a, -b], [a, b], [-a, b]];
    };
    S.SHAPES = ['rect', 'oval', 'arch', 'shield', 'notch'];
    const plate = (nm, mat, x, y, z, P, t, k) => Q.poly(nm, mat, [x, y, z], X, Z, cut(P, Math.max(0.12, t * 60)), t, k);
    S.plate = plate;
    // a picture r across the middle at x, z on a face at y
    S.motif = (nm, mat, x, y, z, r, k, i = Math.floor(R() * 6)) => {
      const p = (P, t = 0.0055) => plate(nm, mat, x, y + 0.001, z, P.map(([a, b]) => [a * r, b * r]), t, k);
      if (i === 0) { p([[-0.8, -0.3], [-0.55, -0.62], [0.55, -0.62], [0.85, -0.3]]); p([[-0.05, -0.18], [-0.05, 0.9], [-0.68, -0.18]]); p([[0.08, -0.18], [0.62, -0.18], [0.08, 0.7]]); }
      else if (i === 1) p(Array.from({ length: 16 }, (_, u) => { const t = PI / 2 + (u * PI) / 8, q = u % 2 ? 0.36 : 0.9; return [q * Math.cos(t), q * Math.sin(t)]; }));
      else if (i === 2) { p([...arc(-0.12, 0, 0.62, 0.34, 0.35, 2 * PI - 0.35, 12), [0.85, -0.4], [0.85, 0.4]]); }
      else if (i === 3) { p([[-0.08, -0.85], [0.08, -0.85], [0.08, -0.45], [-0.08, -0.45]]); p([[-0.62, -0.44], [0.62, -0.44], [0, 0.18]]); p([[-0.46, 0.0], [0.46, 0.0], [0, 0.88]], 0.0068); }
      else if (i === 4) { p([[-0.6, -0.7], [0.6, -0.7], [0.6, 0.1], [-0.6, 0.1]]); p([[-0.8, 0.12], [0.8, 0.12], [0, 0.78]]); }
      else { p(arc(0, -0.1, 0.5, 0.5, 0, 2 * PI, 14).slice(0, -1)); for (let u = 0; u < 5; u++) { const t = PI * (0.1 + 0.2 * u), a = Math.cos(t), b = Math.sin(t); p([[0.62 * a - 0.07 * b, -0.1 + 0.62 * b + 0.07 * a], [0.62 * a + 0.07 * b, -0.1 + 0.62 * b - 0.07 * a], [0.95 * a + 0.03 * b, -0.1 + 0.95 * b - 0.03 * a], [0.95 * a - 0.03 * b, -0.1 + 0.95 * b + 0.03 * a]]); } }
    };
    // a whole sign, its back at y, its middle at x, z. o: { shape, t, k, gold, mat, words }
    S.sign = (nm, x, y, z, w, h, o = {}) => {
      const shape = o.shape || pick(S.SHAPES, R), t = o.t || 0.03, k = lin(o.k != null ? o.k : pick(GROUND, R)), g = lin(o.gold != null ? o.gold : pick([GOLD, GOLD, 0xf4f0e4, 0xb82e28], R)), P = S.outline(shape, w, h), y1 = y - t; plate(nm, o.mat || 'gloss', x, y, z, P, t, k); if (!hi) return;
      const e = 1 - 0.07 * (0.6 / Math.max(0.35, Math.min(w, h))), sm = (q, d) => P.map(([a, b]) => [a * (1 - ((1 - q) * h) / Math.max(w, h)) + d, b * q]); if (o.border !== false) { plate(nm, 'brass', x, y1 + 0.001, z, sm(e, 0), 0.0045, g); plate(nm, o.mat || 'gloss', x, y1 - 0.003, z, sm(e - 0.045, 0), 0.0045, k); }
      const yf = y1 - (o.border !== false ? 0.0074 : 0), wide = w > h * 1.5, r = Math.min(h * 0.24, w * 0.18), mx = wide ? x - w * 0.27 : x, mz = wide ? z : z + h * (shape === 'arch' ? 0.16 : 0.17); S.motif(nm, 'gloss', mx, yf, mz, r, g);
      const lx = wide ? x + w * 0.12 : x, lz = wide ? z + h * 0.12 : z - h * 0.16, lw = wide ? w * 0.44 : w * 0.56; for (let i = 0; i < 2 + (h > 0.5 ? 1 : 0); i++) { const u = lw * (i ? 0.55 + 0.3 * R() : 1) / 2, v = (i ? 0.022 : 0.045) * h, q = lz - i * h * 0.105; plate(nm, 'gloss', lx, yf + 0.001, q, [[-u, -v], [u, -v], [u, v], [-u, v]], 0.0055, i % 2 ? lin(0xf0ead8) : g); }
    };
    return S;
  };
  const go = (s, lod, m) => { const c = start(s, lod, m); return Object.assign(c, { G: F.signKit(c, m), kV: () => lin(pick(VINYL, c.R)) }); };
  const styles = (look) => ({ works: { look } });
  // a roll lying along x from a to b
  const roll = (c, n, a, b, y, z, r, k) => { const { hi, N, lathe } = c; if (!hi) r *= 1.1; lathe(n, 'gloss', [a, y, z], X, [[0, r], [b - a, r]], N(16, 7), k); if (hi) for (const [x, d] of [[a, -1], [b, 1]]) lathe(n, 'carton', [x - d * 0.002, y, z], [d, 0, 0], [[0, 0.028], [0.022, 0.028]], 12, lin(0xc09a68)); };

  // ---- a wall of samples ------------------------------------------------------------------------------------------
  F.family({
    id: 'signsamples', name: 'Sign sample walls', kind: 'display', budget: { l0: 34000, l1: 1500 },
    slots: Object.assign({ look: ['panel', 'slat', 'rail', 'shelves'] }, WOODY), dims: { w: () => [1.2, 2.8], d: () => [0.14, 0.3], h: () => [2.0, 2.25] },
    rules: () => [], styles: styles(['panel', 'slat', 'rail', 'shelves']), palette, details: () => ['back', 'sample'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al, kS, kD } = c, S = T.S, L = s.look, yb = y1 - 0.03, base = y0 + 0.004;
      box('base', L === 'rail' ? 'powder' : bm, x0, x1, base, y1, 0, 0.1, 0, L === 'rail' ? kD : dim(kB, 0.8), L === 'rail' ? SJ : al);
      if (L === 'rail') { for (const x of [x0 + 0.02, x1 - 0.06]) S('back.post', 'powder', x, x + 0.04, yb - 0.01, y1 - 0.001, 0.0995, H, kD); S('back', 'gloss', x0 + 0.0595, x1 - 0.0595, yb, y1 - 0.0106, 0.0995, H - 0.004, lin(0xe4e2da)); }
      else box('back', L === 'slat' ? 'slatwall' : bm, x0 + 0.004, x1 - 0.004, yb, y1 - 0.0006, 0.0995, L === 'panel' ? H - 0.02 : H, 0, L === 'slat' ? lin(0xf0eee8) : kB, L === 'slat' ? SJ : up);
      if (L === 'panel') { box('back.cap', s.species, x0, x1, yb - 0.035, y1, H - 0.03, H + 0.0, 0, kW, al); }
      const rows = 3, z0 = 0.5, zt = H - 0.09, rh = (zt - z0) / rows, cols = Math.max(2, Math.round(W / 0.62)), cw = (W - 0.08) / cols;
      for (let j = 0; j < rows; j++) {
        const zb = z0 + j * rh; if (L === 'shelves') box('shelf', bm, x0 + 0.004, x1 - 0.004, y0 + 0.01, yb + 0.0005, zb - 0.02, zb, 0, dim(kB, 1.08), al); if (L === 'rail') { rod('rail', 'chrome', [x0 + 0.05, yb - 0.02, zb + rh - 0.03], [x1 - 0.05, yb - 0.02, zb + rh - 0.03], 0.0115, kS, { n: N(10, 4) }); for (const x of [x0 + 0.05, x1 - 0.05]) S('rail', 'chrome', x - 0.012, x + 0.012, yb - 0.02, yb + 0.0005, zb + rh - 0.04, zb + rh - 0.02, kS); }
        let shift = 0; for (let i = 0; i < cols; i++) { const x = x0 + 0.04 + (i + 0.5) * cw + shift, w = cw * (0.72 + 0.16 * R()), h = rh * (0.6 + 0.18 * R()), wd = hi ? w : cw * 0.8, z = L === 'shelves' ? zb + h / 2 - 0.0005 : L === 'rail' ? zb + rh - 0.05 - h / 2 : zb + rh / 2; if (L === 'rail') { Gs.sign('sample.' + (j * cols + i), x, yb - 0.008, z, wd, h, { t: 0.024 }); if (hi) for (const e of [-w * 0.3, w * 0.3]) S('sample.' + (j * cols + i), 'chrome', x + e - 0.006, x + e + 0.006, yb - 0.026, yb - 0.012, z + h * 0.3, zb + rh - 0.028, kS); } else Gs.sign('sample.' + (j * cols + i), x, L === 'shelves' ? yb - 0.03 : yb + 0.0006, z, wd, h, { t: 0.03, shape: L === 'shelves' ? pick(['rect', 'arch', 'notch'], R) : undefined }); }
      }
      // below: chips of vinyl, gold leaf and stains, in rows
      const n = Math.floor((W - 0.12) / 0.1); if (hi) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) S('chip', j ? 'gloss' : 'oak', x0 + 0.07 + i * 0.1, x0 + 0.14 + i * 0.1, yb - 0.006, yb + 0.0005, 0.17 + j * 0.11, 0.255 + j * 0.11, j ? lin(VINYL[i % VINYL.length]) : lin([0xc8a070, 0x8a5a34, 0x5a3420, 0xb8804a][i % 4])); else S('chip', 'gloss', x0 + 0.08, x1 - 0.08, yb - 0.006, yb + 0.0005, 0.18, 0.36, lin(0x8a7a5a));
      void lathe; return done(WALL);
    },
  });

  // ---- signs on posts -----------------------------------------------------------------------------------------------
  F.family({
    id: 'carvedsigns', name: 'Signs on show', kind: 'display', budget: { l0: 12000, l1: 700 },
    slots: Object.assign({ look: ['bracket', 'posts', 'easel', 'crosspiece'], place: ['inside', 'garden'], topper: ['ball', 'cap', 'plain'] }, WOODY),
    dims: { w: () => [1.0, 1.7], d: () => [0.5, 0.66], h: (s) => (s.place === 'garden' ? [1.9, 2.5] : [1.6, 1.95]) },
    rules: () => [], styles: styles(['bracket', 'posts', 'easel', 'crosspiece']), palette, details: (s) => ['sign', s.look === 'easel' ? 'easel' : 'post'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, up, al, kD } = c, S = T.S, L = s.look, out = s.place === 'garden', kP = out && s.finish === 'wood' ? kB : kB; let zf = 0;
      // what it stands on: a low plinth inside, a bed of stone outside
      if (out) { S('bed', 'felt', x0, x1, y0, y1, 0, 0.06, lin(0x8a8a84)); zf = 0.0595; if (hi) for (let i = 0; i < 9; i++) { const a = x0 + 0.1 + ((W - 0.2) * i) / 8; c.Q.ball('bed', 'felt', a, y0 + 0.1 + 0.03 * (i % 2), 0.1, 0.055 + 0.015 * R(), lin(pick([0x4a7a3a, 0x5a8a44, 0x3a6a34, 0xc84a6a, 0xe8c040], R)), 6); } }
      else { box('bed', bm, x0, x1, y0, y1, 0, 0.09, N(0.004, 0), dim(kB, 0.85), al); zf = 0.0895; }
      const top = (x, z, r) => { if (s.topper === 'ball') { S('post.cap', bm, x - r - 0.012, x + r + 0.012, -r - 0.012, r + 0.012, z - 0.0005, z + 0.02, kP); lathe('post.cap', bm, [x, 0, z + 0.019], Z, [[0, 0.02], [0.02, 0.04], [0.05, 0.05], [0.08, 0.035], [0.095, 0.01]], N(14, 6), kP); } else if (s.topper === 'cap') { S('post.cap', bm, x - r - 0.014, x + r + 0.014, -r - 0.014, r + 0.014, z - 0.0005, z + 0.03, dim(kP, 0.9)); S('post.cap', bm, x - r * 0.6, x + r * 0.6, -r * 0.6, r * 0.6, z + 0.0295, z + 0.095, dim(kP, 0.9)); } else S('post.cap', bm, x - r * 0.8, x + r * 0.8, -r * 0.8, r * 0.8, z - 0.0005, z + 0.095, kP); }, zc = H - 0.115;
      const chain = (x, a, b) => { rod('chain', 'iron', [x, 0, a], [x, 0, b], 0.006, kD, { n: N(6, 4) }); };
      if (L === 'bracket') {
        const px = x0 + 0.13; box('post', bm, px - 0.045, px + 0.045, -0.045, 0.045, zf, zc, 0, kP, up); top(px, zc, 0.045); const za = zc - 0.14, w = x1 - px - 0.14, h = Math.min(w * 0.8, za - zf - 0.4); S('arm', 'iron', px + 0.044, x1 - 0.03, -0.012, 0.012, za, za + 0.024, kD); if (hi) { rod('arm', 'iron', [px + 0.044, 0, za - 0.2], [px + 0.3, 0, za + 0.002], 0.009, kD, { n: 8 }); T.ring('arm', 'iron', [x1 - 0.075, 0, za + 0.024 + 0.035], Y, 0.035, 0.007, kD); } const xs = px + 0.1 + w / 2; for (const e of [-w * 0.26, w * 0.26]) chain(xs + e, za - (hi ? 0.15 : 0.19), za + 0.004); Gs.sign('sign', xs, 0.017, za - 0.08 - h / 2, w, h, { t: 0.034, shape: pick(['rect', 'notch', 'arch'], R) }); if (R() < 0.6 && za - 0.08 - h - zf > 0.4) { const q = za - 0.08 - h; for (const e of [-w * 0.26, w * 0.26]) chain(xs + e, q - 0.05, q + (0.01)); Gs.sign('sign.small', xs, 0.014, q - 0.045 - 0.07, w * 0.8, 0.14, { t: 0.028, shape: 'rect', border: false }); }
      } else if (L === 'posts') {
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.08); box('post', bm, x - 0.045, x + 0.045, -0.045, 0.045, zf, zc, 0, kP, up); top(x, zc, 0.045); } const w = W - 0.249, h = Math.min(0.85, zc - zf - 0.55); Gs.sign('sign', 0, 0.02, zc - 0.08 - h / 2, w, h, { t: 0.04, shape: 'rect' }); if (hi || true) S('sign.rail', bm, -w / 2 - 0.0015, w / 2 + 0.0015, -0.03, 0.03, zc - 0.13 - h, zc - 0.0795 - h, kP);
      } else if (L === 'crosspiece') {
        const px = -W / 2 + 0.22; box('post', bm, px - 0.05, px + 0.05, -0.05, 0.05, zf, zc, 0, kP, up); top(px, zc, 0.05); const za = zc - 0.2; box('post', bm, x0 + 0.02, x1 - 0.02, -0.035, 0.035, za, za + 0.07, 0, kP, al); if (hi) rod('post', bm, [px + 0.04, 0, za - 0.2], [px + 0.25, 0, za + 0.01], 0.018, kP, { n: 8 }); const w = x1 - px - 0.14, h = Math.min(w * 0.72, za - zf - 0.35), xs = px + 0.09 + w / 2; for (const e of [-w * 0.3, w * 0.3]) chain(xs + e, za - 0.14, za + 0.006); Gs.sign('sign', xs, 0.017, za - 0.05 - h / 2, w, h, { t: 0.034, shape: pick(['rect', 'notch', 'arch'], R) });
      } else {
        // (a sign on an easel, small ones at its feet)
        const w = Math.min(0.85, W * 0.62), zs = zf + 0.5; for (const e of [-1, 1]) rod('easel', bm, [e * w * 0.42, -0.06, zf - 0.004], [e * 0.06, 0.05, H - 0.02], 0.016, kP, { n: N(8, 4) }); rod('easel', bm, [0, y1 - 0.06, zf - 0.004], [0, 0.05, H - 0.02], 0.016, kP, { n: N(8, 4) }); S('easel', bm, -0.09, 0.09, 0.03, 0.07, H - 0.06, H, kP); S('easel.rail', bm, -w / 2, w / 2, -0.125, 0.03, zs - 0.03, zs, kP); Gs.sign('sign', 0, -0.05, zs + Math.min(0.42, (H - zs) * 0.4) - 0.0005, w, Math.min(0.84, (H - zs) * 0.8), { t: 0.04, shape: pick(['rect', 'arch', 'notch'], R) });
        if (!out) for (const e of [-1, 1]) if (hi || e < 0) { const q = 0.2 + 0.05 * R(); S('sign.block', bm, e * (W / 2 - 0.16) - 0.13, e * (W / 2 - 0.16) + 0.13, y0 + 0.1, y0 + 0.16, zf, zf + 0.03, kP); Gs.sign(e < 0 ? 'sign.a' : 'sign.b', e * (W / 2 - 0.16), y0 + 0.145, zf + 0.0295 + q / 2, 0.24, q, { t: 0.028, shape: 'rect' }); }
      }
      void y1; return done(out ? FREE : WALL);
    },
  });

  // ---- signs done, on edge ------------------------------------------------------------------------------------------
  F.family({
    id: 'signrack', name: 'Finished sign racks', kind: 'shelving', budget: { l0: 16000, l1: 900 },
    slots: Object.assign({ look: ['slots', 'cart', 'tiers', 'crates'] }, WOODY), dims: { w: () => [1.2, 2.4], d: () => [0.72, 0.9], h: (s) => (s.look === 'tiers' ? [1.9, 2.1] : [1.35, 1.6]) },
    rules: () => [], styles: styles(['slots', 'cart', 'tiers', 'crates']), palette, details: () => ['frame', 'sign'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, lathe, x0, x1, y0, y1, W, H, bm, kB, up, al, kD, kF } = c, S = T.S, L = s.look, cart = L === 'cart', fm = L === 'slots' || L === 'crates' ? bm : 'powder', kf = fm === bm ? kB : kF, o1 = fm === bm ? up : SJ, z0 = cart ? 0.17 : 0.1;
      if (cart) { for (const x of [x0 + 0.12, x1 - 0.12]) for (const y of [y0 + 0.1, y1 - 0.1]) { T.wheel('caster', x - 0.02, y, 0.05, 0.04, kD); S('caster', 'chrome', x - 0.025, x + 0.025, y - 0.02, y + 0.02, 0.09, z0 - 0.0395, c.kS); } S('frame.deck', 'plyedge', x0, x1, y0, y1, z0 - 0.04, z0, lin(0xc8a878)); }
      else box('frame.deck', fm, x0, x1, y0, y1, z0 - 0.04, z0, 0, kf, fm === bm ? al : SJ); if (!cart) for (const x of [x0 + 0.03, x1 - 0.09]) S('frame.foot', fm, x, x + 0.06, y0 + 0.004, y1 - 0.004, 0, z0 - 0.0395, dim(kf, 0.85));
      const tiers = L === 'tiers' ? 2 : 1, th = (H - z0) / tiers;
      const inn = L === 'crates' ? 0.0034 : 0.0004; for (const x of [x0 + inn, x1 - 0.04 - inn]) for (const y of [y0 + 0.0004, y1 - 0.0404]) box('frame', fm, x, x + 0.04, y, y + 0.04, z0 - 0.0005, H - (y < 0 && tiers < 2 ? 0.5 : 0), 0, kf, o1); box('frame.top', fm, x0 + 0.04, x1 - 0.04, y1 - 0.0396, y1 - 0.0012, H - 0.05, H - 0.0008, 0, kf, o1 === up ? al : SJ);
      for (let t = 0; t < tiers; t++) {
        const zb = z0 + t * th, zh = th - 0.12; if (t) S('frame.deck2', 'plyedge', x0 + 0.0008, x1 - 0.0008, y0 + 0.0008, y1 - 0.0008, zb - 0.03, zb, lin(0xc8a878));
        // slots across the depth: a sign in each, its face to the front, the next behind it higher
        const n = tiers > 1 ? 4 : 5, dp = (y1 - y0 - 0.12) / n; for (let i = 0; i < n; i++) { if (!hi && i % 3) continue; const y = y1 - 0.06 - i * dp, hh = Math.min(zh, zh * (0.95 - i * 0.11)); if (hi) S('frame.slot', fm, x0 + 0.045, x1 - 0.045, y - 0.012, y + 0.012, zb - 0.004, zb + 0.03, kf); const two = W > 1.7, k = two ? 2 : 1, w0 = (W - 0.12) / k; for (let j = 0; j < k; j++) { const w = w0 * (0.8 + 0.14 * R()), h = hh * (0.86 + 0.14 * R()); Gs.sign(`sign.${t}${i}${j}`, x0 + 0.06 + (j + 0.5) * w0, y - 0.0125, zb + h / 2 - 0.0005, w, h, { t: 0.026, shape: pick(['rect', 'rect', 'arch', 'notch'], R) }); } }
      }
      if (L === 'crates') { for (const x of [x0 + 0.0002, x1 - 0.0202]) for (let i = 0; i < N(3, 1); i++) S('frame.side', 'pine', x, x + 0.02, y0 + 0.02, y1 - 0.02, z0 + 0.08 + i * 0.2, z0 + 0.2 + i * 0.2, lin(0xc8a06a)); }
      if (cart) S('frame.handle', 'chrome', x0 - 0.0, x0 + 0.02, y1 - 0.42, y1 - 0.0408 + 0.001, H - 0.3, H - 0.27, c.kS); if (cart) S('frame.handle', 'chrome', x0, x0 + 0.02, y1 - 0.42, y1 - 0.4, z0 - 0.0005, H - 0.2995, c.kS);
      return done(WALL);
    },
  });

  // ---- the big printer, the laminator -------------------------------------------------------------------------------
  F.family({
    id: 'bigprinter', name: 'Large-format printers', kind: 'equipment', budget: { l0: 9000, l1: 700 },
    slots: { kind: ['print', 'laminate'], look: ['roll', 'arched', 'boxy', 'open'], coat: ['white', 'gray', 'dark'] },
    dims: { w: () => [1.9, 2.6], d: () => [0.76, 0.92], h: (s) => (s.kind === 'print' ? [1.24, 1.4] : [1.16, 1.3]) },
    rules: () => [], styles: styles(['roll', 'arched', 'boxy', 'open']), palette, details: (s) => ['stand', 'body', s.kind === 'print' ? 'print' : 'roller'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, H, kD, kS, kT, kV } = c, S = T.S, L = s.look, kC = lin({ white: 0xeceef0, gray: 0xa8b0b6, dark: 0x3a4046 }[s.coat]), zb = 0.78, pr = s.kind === 'print';
      for (const x of [x0 + 0.14, x1 - 0.2]) { S('stand', 'powder', x, x + 0.06, y0 + 0.03, y1 - 0.03, 0.06, 0.1, kD); for (const y of [y0 + 0.07, y1 - 0.07]) T.wheel('stand.caster', x + 0.012, y, 0.034, 0.036, kD); S('stand', 'powder', x + 0.005, x + 0.055, -0.03, 0.09, 0.0995, zb + 0.005, kD); } S('stand.bar', 'powder', x0 + 0.1945, x1 - 0.1945, 0.0, 0.05, 0.3, 0.35, kD);
      const xa = x0 + 0.004, xb = x1 - 0.004, ca = xa + 0.24, cb = xb - (pr ? 0.34 : 0.24);
      if (pr) {
        // the body from cheek to cheek, a lid of its own shape, a beam it prints under, the print hanging in front
        const zt = H - 0.02, P = { roll: [[-0.2, zb], [0.24, zb], [0.24, zt], [0.02, zt], [-0.2, zb + 0.24]], arched: [[-0.2, zb], [0.24, zb], [0.24, zt - 0.08], [0.16, zt - 0.01], [0.04, zt], [-0.1, zt - 0.06], [-0.18, zt - 0.17], [-0.2, zb + 0.16]], boxy: [[-0.2, zb], [0.24, zb], [0.24, zt], [-0.14, zt], [-0.2, zt - 0.06]], open: [[-0.12, zb], [0.24, zb], [0.24, zt], [0.02, zt], [0.02, zb + 0.2], [-0.12, zb + 0.2]] }[L];
        c.prism('body', 'gloss', P, xa, xb, N(0.016, 0), kC, { axis: 'x', step: 0.2 }); const yf = L === 'open' ? -0.12 : -0.2; S('body.lip', 'gloss', ca, cb, yf - 0.05, yf + 0.004, zb + 0.02, zb + 0.09, kD); for (const [p, q] of [[xa, ca - 0.0005], [cb + 0.0005, xb]]) box('cheek', 'gloss', p, q, yf - 0.06, yf + 0.004, zb - 0.02, zb + 0.13, N(0.008, 0), dim(kC, 0.82), JR);
        if (hi) { S('panel', 'plastic', cb + 0.05, xb - 0.05, yf - 0.075, yf - 0.0595, zb + 0.0, zb + 0.115, kD); S('panel', 'screen', cb + 0.07, xb - 0.09, yf - 0.079, yf - 0.0745, zb + 0.025, zb + 0.095, lin(0x8ac0e0)); for (let i = 0; i < 4; i++) lathe('ink', 'gloss', [xa + 0.05 + i * 0.045, yf - 0.0595, zb + 0.055], FW, [[0, 0.016], [0.014, 0.014]], 10, lin([0x2ab0d8, 0xd83a8a, 0xf0d020, 0x1e1e20][i])); S('body.window', 'gloss', ca + 0.05, cb - 0.05, 0.2395, 0.244, zb + 0.1, zb + 0.24, kD); }
        const pw = (cb - ca) * 0.9, px = (ca + cb) / 2; S('print', 'paper', px - pw / 2, px + pw / 2, yf - 0.058, yf - 0.049, 0.42, zb + 0.085, lin(0xf6f4ee)); if (hi) { const kg = kV(); S('print', 'paper', px - pw * 0.42, px + pw * 0.42, yf - 0.0605, yf - 0.057, 0.47, zb - 0.03, kg); Gs.motif('print', 'paper', px - pw * 0.22, yf - 0.06, 0.6, 0.1, lin(0xf4f4f0)); for (let i = 0; i < 3; i++) S('print', 'paper', px, px + pw * (0.36 - 0.08 * i), yf - 0.0635, yf - 0.06, 0.65 - i * 0.055, 0.675 - i * 0.055, lin(i ? 0xf4f4f0 : 0xf0d020)); } roll(c, 'print', px - pw / 2, px + pw / 2, yf - 0.02, 0.4, 0.045, lin(0xf6f4ee)); S('stand', 'powder', x0 + 0.145, x0 + 0.175, yf - 0.05, 0.0, 0.38, 0.42, kD); S('stand', 'powder', x1 - 0.175, x1 - 0.145, yf - 0.05, 0.0, 0.38, 0.42, kD); rod('print', 'chrome', [x0 + 0.16, yf - 0.02, 0.4], [x1 - 0.16, yf - 0.02, 0.4], 0.012, kS, { n: N(8, 4) });
        roll(c, 'media', ca, cb, 0.31, zb + 0.02, 0.055, lin(0xf0eee8)); for (const x of [ca - 0.017, cb - 0.003]) S('media.arm', 'powder', x, x + 0.02, 0.228, 0.33, zb + 0.0, zb + 0.04, kD);
        S('body.top', 'gloss', xa + 0.3, xb - 0.4, 0.06, 0.2, (L === 'arched' ? H - 0.032 : H - 0.0205), H, kT);
      } else {
        // the laminator: two cheeks, rollers between them, film above, a table in front
        for (const [p, q] of [[xa, xa + 0.2], [xb - 0.2, xb]]) box('body', 'gloss', p, q, L === 'open' ? -0.16 : -0.22, 0.24, zb, H, N(L === 'arched' ? 0.05 : 0.012, 0), kC, JR); const a = xa + 0.1995, b = xb - 0.1995; for (const [y, z, r, k] of [[0.02, zb + 0.09, 0.055, 0x3a3d40], [0.02, zb + 0.2, 0.055, 0x3a3d40]]) lathe('roller', 'rubber', [a, y, z], X, [[0, r], [b - a, r]], N(20, 6), lin(k)); for (const [y, z, r] of [[0.13, H - 0.09, 0.05], [-0.09, H - 0.1, 0.04]]) roll(c, 'film', a + 0.06, b - 0.06, y, z, r, lin(y > 0 ? 0xc8dce4 : 0xe8d8a0)); if (hi || true) for (const [y, z] of [[0.13, H - 0.09], [-0.09, H - 0.1]]) rod('film', 'chrome', [a - 0.002, y, z], [b + 0.002, y, z], 0.012, kS, { n: N(8, 3) });
        S('table', 'gloss', a, b, y0 + 0.03, -0.045, zb + 0.095, zb + 0.125, L === 'boxy' ? kT : dim(kC, 0.9)); S('table', 'gloss', a, b, 0.085, y1 - 0.02, zb + 0.095, zb + 0.125, dim(kC, 0.9)); S('sheet', 'paper', a + 0.12, b - 0.2, y0 + 0.05, -0.04, zb + 0.1245, zb + 0.129, lin(0xf6f4ee)); if (hi) { S('sheet', 'paper', a + 0.18, b - 0.26, y0 + 0.08, -0.12, zb + 0.128, zb + 0.1325, kV()); lathe('wheel', 'gloss', [xb - 0.1, -0.219 + (L === 'open' ? 0.06 : 0), H - 0.16], FW, [[0, 0.05], [0.025, 0.05]], 18, kD); S('panel', 'plastic', xa + 0.05, xa + 0.15, (L === 'open' ? -0.172 : -0.232), (L === 'open' ? -0.158 : -0.218), H - 0.2, H - 0.07, kD); S('panel', 'screen', xa + 0.065, xa + 0.135, (L === 'open' ? -0.1755 : -0.2355), (L === 'open' ? -0.1715 : -0.2315), H - 0.13, H - 0.085, lin(0x8ac0e0)); lathe('panel', 'gloss', [xa + 0.1, L === 'open' ? -0.1715 : -0.2315, H - 0.165], FW, [[0, 0.016], [0.012, 0.014]], 10, lin(0xb82e28)); }
      }
      return done(FREE);
    },
  });

  // ---- the table vinyl goes on at ---------------------------------------------------------------------------------------
  F.family({
    id: 'vinyltable', name: 'Vinyl tables', kind: 'table', budget: { l0: 12000, l1: 700 },
    slots: Object.assign({ look: ['applicator', 'cutting', 'steel', 'cubby'] }, WOODY), dims: { w: () => [1.8, 3.2], d: () => [1.0, 1.5], h: (s) => (s.look === 'applicator' ? [1.16, 1.24] : [0.98, 1.02]) },
    rules: () => [], styles: styles(['applicator', 'cutting', 'steel', 'cubby']), palette, details: () => ['top', 'leg', 'work'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, D, H, bm, kB, up, al, kS, kD, kF, kT, kV } = c, S = T.S, L = s.look, zt = 0.92, st = L === 'applicator' || L === 'steel', kM = lin(pick([0x2f7f5a, 0x35506a, 0x3a3d40], R));
      box('top', st ? 'powder' : bm, x0, x1, y0, y1, zt - 0.05, zt - 0.006, 0, st ? kF : kB, st ? SJ : al); S('top.mat', 'rubber', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, zt - 0.0065, zt, kM); if (hi) { const ends = [x1 - 0.95, x1 - 0.42, x1 - 0.36, x1 - 0.31, x1 - 0.24, x1 - 0.14, x1 - 0.21, -W * 0.08 - Math.min(1.3, W * 0.5) / 2, -W * 0.08 + Math.min(1.3, W * 0.5) / 2]; for (let x = x0 + 0.23; x < x1 - 0.1; x += 0.2) if (!ends.some((e) => Math.abs(e - x) < 0.012)) S('top.line', 'rubber', x - 0.002, x + 0.002, y0 + 0.05, y1 - 0.05, zt - 0.0045, zt + 0.0022, dim(kM, 1.5)); }
      if (L === 'cubby' || L === 'cutting') { const a = x0 + 0.08, b = x1 - 0.08; box('leg', bm, a, b, y0 + 0.1, y1 - 0.1, 0.0, 0.08, 0, dim(kB, 0.8), al); const n = Math.max(2, Math.round((b - a) / 0.6)), w = (b - a) / n; for (let i = 0; i <= n; i++) if (hi || i % n === 0) box('leg.side', bm, a + i * w - (i ? 0.02 : 0) * (i === n ? 1 : 0.5), a + i * w + (i === n ? 0 : i ? 0.01 : 0.02), y0 + 0.1, y1 - 0.1, 0.0795, zt - 0.0495, 0, kB, up); box('leg.mid', bm, a + 0.0195, b - 0.0195, -0.012, 0.012, 0.076, zt - 0.046, 0, dim(kB, 0.9), up); if (hi) for (const z of [0.36, 0.62]) for (let i = 0; i < n; i++) box('leg.shelf', bm, a + i * w + (i ? 0.0095 : 0.0195), a + (i + 1) * w - (i === n - 1 ? 0.0195 : 0.0095), y0 + 0.11, -0.0115, z, z + 0.018, 0, kB, al); if (hi) for (let i = 0; i < n; i++) for (const [z, q] of [[0.0795, 0.07], [0.3775, 0.06], [0.6375, 0.055]]) for (let u = 0; u < 3; u++) if (R() < 0.85) lathe('roll', 'gloss', [a + i * w + 0.1 + u * (w - 0.2) / 2, y0 + 0.13, z + q - 0.0005], Y, [[0, q], [D / 2 - 0.16, q]], 12, kV()); }
      else { for (const x of [x0 + 0.05, x1 - 0.11]) for (const y of [y0 + 0.05, y1 - 0.11]) S('leg', 'powder', x, x + 0.06, y, y + 0.06, 0, zt - 0.0495, kF); S('leg.shelf', 'galvanized', x0 + 0.095, x1 - 0.095, y0 + 0.095, y1 - 0.095, 0.24, 0.27, lin(GALV)); for (let i = 0; i < N(5, 2); i++) roll(c, 'roll.' + i, x0 + 0.2, x1 - 0.2 - 0.2 * R(), y0 + 0.24 + i * (D - 0.48) / N(4, 1), 0.327, 0.0605, kV()); }
      // on it: a panel half covered; a knife, a squeegee, a rule; the bridge that rolls it on
      const pw = Math.min(1.3, W * 0.5), pd = Math.min(0.75, D * 0.6), px = -W * 0.08; S('work', 'aluminum', px - pw / 2, px + pw / 2, -pd / 2, pd / 2, zt - 0.0005, zt + 0.006, lin(0xf0f2f2)); if (hi) { const kg = kV(); S('work.film', 'gloss', px - pw / 2 + 0.02, px + pw * 0.2, -pd / 2 + 0.02, pd / 2 - 0.02, zt + 0.0055, zt + 0.009, kg); for (let i = 0; i < 4; i++) S('work.film', 'gloss', px - pw * 0.4, px - pw * 0.4 + pw * (0.3 + 0.2 * R()), -pd * 0.3 + i * pd * 0.18, -pd * 0.3 + i * pd * 0.18 + 0.03 + (i === 3 ? 0.03 : 0), zt + 0.0085, zt + 0.012, lin(i % 2 ? 0xf4f4f0 : 0xf0d020)); S('tool', 'aluminum', x1 - 0.36, x1 - 0.31, y0 + 0.12, y1 - 0.16, zt - 0.0005, zt + 0.006, kS); S('tool', 'plastic', x1 - 0.24, x1 - 0.14, y0 + 0.14, y0 + 0.2, zt - 0.0005, zt + 0.012, lin(0xf0d020)); S('tool', 'plastic', x1 - 0.22, x1 - 0.2, y0 + 0.26, y0 + 0.4, zt - 0.0005, zt + 0.016, kT); }
      if (L === 'applicator') { const bx = px + pw * 0.26; for (const y of [y0 - 0.0 + 0.004, y1 - 0.054]) S('bridge', 'aluminum', bx - 0.09, bx + 0.09, y, y + 0.05, zt - 0.0085, H - 0.02, dim(kS, 0.85)); S('bridge', 'aluminum', bx - 0.06, bx + 0.06, y0 + 0.0535, y1 - 0.0535, H - 0.12, H - 0.02, kS); lathe('bridge.roller', 'rubber', [bx, y0 + 0.0535, zt + 0.062], Y, [[0, 0.05], [D - 0.107, 0.05]], N(18, 8), lin(0x4a4e52)); if (hi) { rod('bridge.grip', 'rubber', [bx, y0 + 0.1, H - 0.012], [bx, y0 + 0.35, H - 0.012], 0.012, kD, { n: 10 }); } else S('bridge', 'aluminum', bx - 0.02, bx + 0.02, y0 + 0.1, y0 + 0.35, H - 0.021, H, kS); }
      else { roll(c, 'roll.top', x1 - 0.95, x1 - 0.42, y1 - 0.13, zt + 0.0425, 0.045, kV()); if (hi) { T.sheet('sheet', x0 + 0.18, y0 + 0.2, zt + 0.0018, 0.21, 0.28); lathe('spray', 'plastic', [x0 + 0.12, y1 - 0.14, zt - 0.0005], Z, [[0, 0.035], [0.09, 0.035], [0.1, 0.014], [H - zt - 0.0095, 0.014]], 12, lin(0x9ac8d8)); } else S('spray', 'plastic', x0 + 0.09, x0 + 0.15, y1 - 0.17, y1 - 0.11, zt - 0.0005, H - 0.01, lin(0x9ac8d8)); }
      void Gs; void rod; return done(Object.assign({ topH: zt }, FREE));
    },
  });

  // ---- vinyl on its rolls -----------------------------------------------------------------------------------------
  F.family({
    id: 'vinylrolls', name: 'Vinyl roll racks', kind: 'shelving', budget: { l0: 16000, l1: 900 },
    slots: Object.assign({ look: ['cradles', 'upright', 'pegs', 'cubes'] }, WOODY), dims: { w: () => [1.2, 2.0], d: () => [0.42, 0.56], h: () => [1.6, 2.0] },
    rules: () => [], styles: styles(['cradles', 'upright', 'pegs', 'cubes']), palette, details: () => ['frame', 'roll'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, box, rod, lathe, x0, x1, y0, y1, W, D, H, bm, kB, up, al, kS, kF, kV } = c, S = T.S, L = s.look;
      if (L === 'cradles') { // (rolls lying across, on arms, one over the other)
        for (const x of [x0 + 0.0, x1 - 0.05]) { S('frame', 'powder', x, x + 0.05, y0, y1, 0, 0.05, kF); S('frame', 'powder', x, x + 0.05, -0.025, 0.025, 0.0495, H, kF); } S('frame.bar', 'powder', x0 + 0.0495, x1 - 0.0495, -0.02, 0.02, H - 0.06, H - 0.02, kF); S('frame.bar', 'powder', x0 + 0.0495, x1 - 0.0495, -0.02, 0.02, 0.06, 0.1, kF); const n = Math.floor((H - 0.32) / 0.2); for (let j = 0; j < n; j++) for (const e of [-1, 1]) { const z = 0.2 + j * 0.2, y = e * 0.12; if (!hi && j % 2) continue; for (const x of [x0 + 0.005, x1 - 0.045]) S('frame.arm', 'powder', x, x + 0.04, e < 0 ? y - 0.02 : 0.0245, e < 0 ? -0.0245 : y + 0.02, z - 0.03, z, kF); rod(`roll.${j}${e > 0 ? 'b' : 'a'}`, 'chrome', [x0 + 0.02, y, z + 0.012], [x1 - 0.02, y, z + 0.012], 0.0145, kS, { n: N(8, 4) }); const r = 0.045 + 0.02 * R(); roll(c, `roll.${j}${e > 0 ? 'b' : 'a'}`, x0 + 0.08, x1 - 0.08 - (hi ? 0.25 * R() : 0), y, z + 0.012, r, kV()); }
      } else if (L === 'pegs') { box('frame', bm, x0, x1, y1 - 0.03, y1, 0, H, 0, kB, up); box('frame.foot', bm, x0 + 0.0004, x1 - 0.0004, y0, y1 - 0.0295, 0, 0.1, 0, dim(kB, 0.85), al); const cols = Math.floor(W / 0.2), rows = Math.floor((H - 0.35) / 0.24); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (!hi && (i + j) % 3) continue; if (hi && R() < 0.08) continue; const x = x0 + (W * (i + 0.5)) / cols, z = 0.28 + ((H - 0.35) * (j + 0.4)) / rows, l = D - 0.09, r = 0.05 + 0.025 * R(); lathe(`roll.${i}-${j}`, 'gloss', [x, y1 - 0.0295 - 0.04, z], FW, [[0, r], [l - 0.06, r]], N(14, 6), kV()); lathe(`roll.${i}-${j}`, 'chrome', [x, y1 - 0.0305, z], FW, [[0, 0.014], [l - 0.003, 0.014]], N(8, 4), kS); }
      } else { const cube = L === 'cubes', z1 = cube ? H : 0.62; box('frame', bm, x0, x1, y0, y1, 0, 0.08, 0, dim(kB, 0.9), al); for (const x of [x0, x1 - 0.022]) box('frame.side', bm, x + 0.0004, x + 0.0216, y0 + 0.0004, y1 - 0.0004, 0.0795, z1, 0, kB, up);
        box('frame.back', bm, x0 + 0.021, x1 - 0.021, y1 - 0.02, y1 - 0.0008, 0.0795, cube ? H - 0.001 : H, 0, dim(kB, 0.92), up);
        if (!cube) { S('frame.rail', bm, x0 + 0.021, x1 - 0.021, y0 + 0.001, y0 + 0.021, z1 - 0.12, z1 - 0.001, kB); const n = Math.floor((W - 0.1) / 0.15); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { if (!hi && (i + j) % 3) continue; const x = x0 + 0.05 + ((W - 0.1) * (i + 0.5)) / n, y = -0.1 + j * 0.18, r = 0.05 + 0.018 * R(), h = 0.95 + 0.4 * R(); lathe(`roll.${i}-${j}`, 'gloss', [x, y, 0.0795], Z, [[0, r], [Math.min(h, H - 0.12), r]], N(14, 6), kV()); if (hi) lathe(`roll.${i}-${j}`, 'carton', [x, y, 0.078 + Math.min(h, H - 0.12)], Z, [[0, 0.028], [0.022, 0.028]], 10, lin(0xc09a68)); } }
        else { const cols = Math.round(W / 0.32), rows = Math.round(H / 0.32), cw = (W - 0.044) / cols, rh = (H - 0.08) / rows; for (let i = 1; i < cols; i++) if (hi) box('frame.div', bm, x0 + 0.022 + i * cw - 0.008, x0 + 0.022 + i * cw + 0.008, y0 + 0.006, y1 - 0.0195, 0.0795, H - 0.02, 0, kB, up); for (let j = 1; j <= rows; j++) box('frame.shelf', bm, x0 + 0.021, x1 - 0.021, y0 + 0.003, y1 - 0.016, 0.08 + j * rh - 0.018, 0.08 + j * rh - (j === rows ? 0.0012 : 0), 0, kB, al); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (!hi && (i + j) % 3) continue; const x = x0 + 0.022 + i * cw, z = 0.0795 + j * rh, r = Math.min(cw / 4 - 0.006, 0.066); for (let u = 0; u < N(3, 1); u++) if (u < 2 || R() < 0.7) lathe(`roll.${i}-${j}`, 'gloss', [x + cw / 2 + (u === 2 ? 0 : (u ? 1 : -1) * (r + 0.001)), y1 - 0.0205, z + (u === 2 ? r * 2.72 : r)], FW, [[0, r], [D - 0.05 - 0.05 * R() * (hi ? 1 : 0), r]], N(12, 6), kV()); } } }
      return done(WALL);
    },
  });

  // ---- the router ---------------------------------------------------------------------------------------------------
  F.family({
    id: 'cncrouter', name: 'Router tables', kind: 'equipment', budget: { l0: 9000, l1: 700 },
    slots: { look: ['frame', 'cabinet', 'hood', 'bench'], coat: ['white', 'blue', 'gray', 'orange'] },
    dims: { w: () => [1.9, 2.9], d: () => [1.4, 1.8], h: () => [1.42, 1.6] },
    rules: () => [], styles: styles(['frame', 'cabinet', 'hood', 'bench']), palette, details: () => ['leg', 'bed', 'gantry', 'spindle', 'work'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, D, H, kD, kS } = c, S = T.S, L = s.look, kC = lin({ white: 0xeceef0, blue: 0x2f5f9a, gray: 0x6a7278, orange: 0xd86a24 }[s.coat]), zt = 0.8, kA = lin(STEEL);
      if (L === 'cabinet') { box('leg', 'powder', x0 + 0.06, x1 - 0.06, y0 + 0.12, y1 - 0.12, 0.05, zt - 0.1195, N(0.006, 0), dim(kC, 0.9), JR); S('leg.kick', 'powder', x0 + 0.1, x1 - 0.1, y0 + 0.16, y1 - 0.16, 0, 0.0505, kD); if (hi) for (const e of [-1, 1]) { S('leg.door', 'powder', e < 0 ? x0 + 0.1 : 0.02, e < 0 ? -0.02 : x1 - 0.1, y0 + 0.108, y0 + 0.121, 0.1, zt - 0.16, kC); S('leg.pull', 'chrome', e * 0.08 - 0.01, e * 0.08 + 0.01, y0 + 0.09, y0 + 0.109, 0.34, 0.48, kS); } }
      else { for (const x of [x0 + 0.06, x1 - 0.16]) for (const y of [y0 + 0.1, y1 - 0.2]) S('leg', 'powder', x, x + 0.1, y, y + 0.1, 0, zt - 0.1195, L === 'bench' ? kD : kC); S('leg.rail', 'powder', x0 + 0.1595, x1 - 0.1595, y0 + 0.12, y0 + 0.18, 0.2, 0.26, dim(kC, 0.8)); S('leg.rail', 'powder', x0 + 0.1595, x1 - 0.1595, y1 - 0.18, y1 - 0.12, 0.2, 0.26, dim(kC, 0.8)); if (L === 'bench') S('leg.shelf', 'galvanized', x0 + 0.152, x1 - 0.152, y0 + 0.124, y1 - 0.124, 0.2595, 0.28, lin(GALV)); else S('motorbox', 'powder', -0.3, 0.3, y1 - 0.26, y1 - 0.171, 0.225, 0.6, kD); }
      box('bed.frame', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.08, y1 - 0.08, zt - 0.12, zt - 0.03, N(0.004, 0), kC, JR); S('bed', 'plyedge', x0 + 0.06, x1 - 0.06, y0 + 0.16, y1 - 0.16, zt - 0.0305, zt, lin(0xc8a878)); if (hi) for (let y = y0 + 0.28; y < y1 - 0.2; y += 0.18) if (Math.abs(Math.abs(y) - Math.min(0.9, D - 0.5) / 2) > 0.016) S('bed.slot', 'aluminum', x0 + 0.066, x1 - 0.066, y - 0.012, y + 0.012, zt - 0.003, zt + 0.0012, kA); for (const y of [y0 + 0.09, y1 - 0.13]) S('bed.rail', 'aluminum', x0 + 0.03, x1 - 0.03, y, y + 0.04, zt - 0.0305, zt + 0.02, kA);
      // the gantry straddles it across y, the head runs along it
      const gx = W * (R() < 0.5 ? -0.12 : 0.16), zb = 1.06; for (const y of [y0, y1 - 0.075]) box('gantry', 'aluminum', gx - 0.12, gx + 0.12, y, y + 0.075, zt - 0.09, zb + 0.16, N(0.006, 0), L === 'bench' ? kA : kC, JR); for (const y of [y0 + 0.0745, y1 - 0.1305]) S('gantry.shoe', 'iron', gx - 0.08, gx + 0.08, y, y + 0.056, zt + 0.0195, zt + 0.07, kD); box('gantry.beam', 'aluminum', gx - 0.06, gx + 0.06, y0 + 0.0745, y1 - 0.0745, zb, zb + 0.15, N(0.004, 0), kA, JR); if (hi) for (const z of [zb + 0.03, zb + 0.12]) rod('gantry.way', 'chrome', [gx + 0.066, y0 + 0.074, z], [gx + 0.066, y1 - 0.074, z], 0.0085, kS, { n: 8 });
      const hy = D * (0.18 * (R() - 0.5)), hx = gx + 0.0595; S('spindle', 'aluminum', hx, hx + 0.05, hy - 0.09, hy + 0.09, zb - 0.06, H - 0.12, kD); lathe('spindle', 'aluminum', [hx + 0.095, hy, zt + 0.13], Z, [[0, 0.02], [0.05, 0.022], [0.051, 0.05], [H - zt - 0.2, 0.05]], N(18, 8), kS); lathe('spindle.bit', 'chrome', [hx + 0.095, hy, zt + 0.035], Z, [[0, 0.006], [0.1, 0.006]], N(8, 5), kD); lathe('spindle.cap', 'gloss', [hx + 0.095, hy, H - 0.071], Z, [[0, 0.052], [0.071, 0.045]], N(18, 8), L === 'hood' ? lin(0xb82e28) : kC); if (hi) lathe('spindle.bit', 'felt', [hx + 0.095, hy, zt + 0.055], Z, [[0, 0.075], [0.06, 0.075]], 18, kD);
      if (L === 'hood') { for (const y of [y0 + 0.0, y1 - 0.02]) S('guard', 'glass', gx - 0.4, gx - 0.1195, y + 0.02 * (y < 0 ? 1 : -1) + 0.02, y + 0.026 + 0.02 * (y < 0 ? 1 : -1), zt + 0.0195, zb + 0.1, lin(0xf0b060)); }
      // on the bed: a board, a sign half cut out of it
      const ww = Math.min(1.5, W * 0.6), wd = Math.min(0.9, D - 0.5), kP = lin(pick([0xd8b684, 0xe8d8b0, 0x4a6a8a, 0xc8ccd0], R)); S('work', 'pine', -ww / 2, ww / 2, -wd / 2, wd / 2, zt - 0.0005, zt + 0.032, kP); if (hi) { const u = -ww * 0.18, P = Gs.outline('oval', ww * 0.42, wd * 0.62).map(([a, b]) => [a + u, b]), P2 = Gs.outline('oval', ww * 0.38, wd * 0.56).map(([a, b]) => [a + u, b]); c.Q.poly('work.cut', 'pine', [0, 0, zt + 0.0305], X, Y, P, 0.0045, dim(kP, 0.68)); c.Q.poly('work.cut', 'pine', [0, 0, zt + 0.0315], X, Y, P2, 0.0055, dim(kP, 1.08)); for (let i = 0; i < 3; i++) S('work.cut', 'pine', u - ww * 0.12, u + ww * (0.12 - 0.03 * i), -0.12 + i * 0.09, -0.08 + i * 0.09, zt + 0.0365, zt + 0.041, dim(kP, 0.68)); for (const e of [-1, 1]) S('clamp', 'aluminum', e * (ww / 2 + 0.02) - 0.05, e * (ww / 2 + 0.02) + 0.05, -0.025, 0.025, zt + 0.0315, zt + 0.05, kD); }
      // the box it's run from, on an arm at its corner
      const px = x1 - 0.06; S('control', 'powder', px - 0.02, px + 0.02, y0 + 0.02, y0 + 0.0805, 0.7, 0.74, kD); S('control', 'powder', px - 0.02, px + 0.02, y0 + 0.02, y0 + 0.05, 0.7395, 1.12, kD); S('control', 'plastic', px - 0.14, px + 0.058, y0 + 0.004, y0 + 0.06, 1.1195, 1.32, dim(kC, 0.7)); if (hi) { S('control', 'screen', px - 0.12, px + 0.04, y0 + 0.0005, y0 + 0.005, 1.2, 1.3, lin(0x8ac0e0)); for (let i = 0; i < 4; i++) lathe('control', 'gloss', [px - 0.1 + i * 0.04, y0 + 0.0045, 1.16], FW, [[0, 0.011], [0.004, 0.011]], 10, lin(i ? 0xe0b020 : 0xb82e28)); }
      return done(Object.assign({ topH: zt }, FREE));
    },
  });

  // ---- the spray booth: open at the front, filters across the back --------------------------------------------------
  F.family({
    id: 'spraybooth', name: 'Spray booths', kind: 'equipment', budget: { l0: 12000, l1: 700 },
    slots: { look: ['walkin', 'bench', 'curtain', 'steel'], hang: ['sign', 'easel', 'rail'] }, dims: { w: () => [1.8, 2.8], d: () => [1.0, 1.5], h: () => [2.2, 2.4] },
    rules: () => [], styles: styles(['walkin', 'bench', 'curtain', 'steel']), palette, details: () => ['wall', 'filter', 'roof', 'work'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, H, kD, kS } = c, S = T.S, L = s.look, kw = lin(L === 'steel' ? 0xb0b8bc : 0xeceeec), wm = L === 'steel' ? 'galvanized' : 'gloss', zr = H - 0.24, t = 0.03;
      S('floor', 'treadplate', x0, x1, y0, y1, 0, 0.02, lin(0x7a8084)); S('floor.paper', 'paper', x0 + 0.06, x1 - 0.06, y0 + 0.04, y1 - 0.3, 0.0195, 0.0235, lin(0xc8a878)); for (const x of [x0, x1 - t]) { if (L === 'curtain') { S('wall.post', 'powder', x, x + t, y0, y0 + t, 0.0195, zr, kD); const n = N(9, 1), w = (y1 - 0.24 - y0 - t) / n; for (let i = 0; i < n; i++) S('wall', 'vinyl', x + 0.004 + (hi ? 0.012 * (i % 2) : 0.004), x + 0.012 + (hi ? 0.012 * (i % 2) : 0.004), y0 + t - 0.0005 + i * w, y0 + t + (i + 1) * w + 0.0005, 0.06, zr + 0.0005, lin(0xd8dcc8)); } else S('wall', wm, x, x + t, y0, y1 - 0.24, 0.0195, zr, kw); }
      box('plenum', wm, x0, x1, y1 - 0.2405, y1, 0.0195, zr, 0, dim(kw, 0.92), SJ); box('roof', wm, x0, x1, y0, y1, zr - 0.0005, zr + 0.06, 0, kw, SJ); lathe('duct', 'galvanized', [0, y1 - 0.24, zr + 0.0595], Z, [[0, 0.2], [0.03, 0.18], [H - zr - 0.0595, 0.18]], N(24, 8), lin(GALV));
      const n = Math.round((W - 0.2) / 0.5), fw = (W - 0.16) / n, rows = 3, z0 = L === 'bench' ? 0.95 : 0.35, fh = (zr - 0.12 - z0) / rows; if (hi) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = x0 + 0.08 + i * fw + 0.012, b = a + fw - 0.024, p = z0 + j * fh + 0.012, q = p + fh - 0.024; S('filter', 'felt', a, b, y1 - 0.262, y1 - 0.2395, p, q, lin(pick([0xe8e4d4, 0xd8d0b8, 0xc8bca8, 0xe0c8b8], R))); S('filter', 'galvanized', a - 0.008, b + 0.008, y1 - 0.268, y1 - 0.2615, (p + q) / 2 - 0.004, (p + q) / 2 + 0.004, kS); } else S('filter', 'felt', x0 + 0.1, x1 - 0.1, y1 - 0.262, y1 - 0.2395, z0, zr - 0.12, lin(0xd8d0b8));
      for (const e of [-1, 1]) if (hi) { S('light', 'aluminum', e * W * 0.24 - 0.3, e * W * 0.24 + 0.3, -0.12, 0.02, zr - 0.04, zr + 0.0, kS); S('light', 'lamp', e * W * 0.24 - 0.28, e * W * 0.24 + 0.28, -0.1, 0.0, zr - 0.0445, zr - 0.0395, lin(0xfffaf0)); }
      // what's being painted
      const w = Math.min(1.1, W * 0.52), yc = y1 - 0.52; let zs = 1.25; if (L === 'bench') { S('bench', 'stainless', x0 + 0.0295, x1 - 0.0295, y1 - 0.75, y1 - 0.24, 0.86, 0.9, kS); for (const x of [x0 + 0.07, x1 - 0.11]) S('bench', 'stainless', x, x + 0.04, y1 - 0.74, y1 - 0.7, 0.0195, 0.8605, kS); S('work.block', 'pine', -w * 0.4, w * 0.4, yc - 0.05, yc + 0.03, 0.8995, 0.93, lin(0xb8956a)); zs = 0.9295 + 0.3; Gs.sign('work', 0, yc + 0.02, zs, w, 0.6, { t: 0.034, shape: 'rect' }); }
      else if (s.hang === 'easel') { S('easel', 'pine', -w * 0.4, w * 0.4, yc - 0.06, yc + 0.02, 0.78, 0.81, lin(0xb8956a)); for (const e of [-1, 1]) { S('easel', 'pine', e * w * 0.3 - 0.02, e * w * 0.3 + 0.02, yc + 0.0195, yc + 0.06, 0.0165, 1.5, lin(0xb8956a)); S('easel', 'pine', e * w * 0.3 - 0.02, e * w * 0.3 + 0.02, yc - 0.22, yc + 0.18, 0.0165, 0.06, lin(0xb8956a)); } zs = 0.8095 + 0.32; Gs.sign('work', 0, yc + 0.0205, zs, w, 0.64, { t: 0.034, shape: 'rect' }); }
      else { rod('hanger', 'galvanized', [x0 + 0.029, yc, zr - 0.2], [x1 - 0.029, yc, zr - 0.2], 0.016, lin(GALV), { n: N(10, 4) }); if (L === 'curtain') for (const x of [x0 + 0.06, x1 - 0.06]) rod('hanger', 'galvanized', [x, yc, zr - 0.21], [x, yc, zr + 0.004], 0.014, lin(GALV), { n: N(8, 4) }); for (const e of [-w * 0.32, w * 0.32]) rod('hanger', 'iron', [e, yc, 1.52], [e, yc, zr - 0.2], 0.0055, kD, { n: N(6, 4) }); Gs.sign('work', 0, yc + 0.017, 1.23, w, 0.62, { t: 0.034, shape: 'rect' }); if (s.hang === 'rail' && hi && W > 2.2) for (const e of [-1, 1]) { const x = e * W * 0.37; rod('hanger', 'iron', [x, yc, 1.62], [x, yc, zr - 0.2], 0.0055, kD, { n: 6 }); Gs.sign('work.' + (e < 0 ? 'a' : 'b'), x, yc + 0.015, 1.45, 0.34, 0.36, { t: 0.03, shape: 'rect' }); } }
      if (hi) { T.bucket('paint', x0 + 0.24, y0 + 0.3, 0.023, undefined, lin(pick(GROUND, R))); if (L !== 'curtain') S('gauge', 'gloss', x1 - t - 0.012, x1 - t + 0.0005, y0 + 0.2, y0 + 0.3, 1.4, 1.52, lin(WHITE)); }
      return done(WALL);
    },
  });

  // ---- where they dry -------------------------------------------------------------------------------------------------
  F.family({
    id: 'dryingrack', name: 'Drying racks', kind: 'shelving', budget: { l0: 14000, l1: 900 },
    slots: Object.assign({ look: ['trays', 'arms', 'rail', 'ladder'] }, WOODY), dims: { w: () => [1.1, 1.9], d: () => [0.6, 0.8], h: () => [1.65, 1.95] },
    rules: () => [], styles: styles(['trays', 'arms', 'rail', 'ladder']), palette, details: () => ['frame', 'sign'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, G: Gs, box, rod, lathe, x0, x1, y0, y1, W, D, H, bm, kB, up, al, kS, kD, kF } = c, S = T.S, L = s.look, flat = (i, x, y, z, w, d) => { const k = lin(pick(GROUND, R)), g = lin(pick([GOLD, 0xf4f0e4, 0xb82e28], R)); S('sign.' + i, 'gloss', x - w / 2, x + w / 2, y - d / 2, y + d / 2, z - 0.0005, z + 0.024, k); if (hi) { S('sign.' + i, 'brass', x - w * 0.46, x + w * 0.46, y - d * 0.43, y + d * 0.43, z + 0.0235, z + 0.0275, g); S('sign.' + i, 'gloss', x - w * 0.44, x + w * 0.44, y - d * 0.4, y + d * 0.4, z + 0.026, z + 0.0305, k); for (let u = 0; u < 2; u++) S('sign.' + i, 'brass', x - w * 0.32, x + w * (0.3 - 0.1 * u), y - d * 0.12 + u * d * 0.2, y - d * 0.04 + u * d * 0.2, z + 0.0295, z + 0.034, g); } };
      if (L === 'trays' || L === 'arms') {
        const tr = L === 'trays', n = 7; if (tr) { for (const x of [x0 + 0.02, x1 - 0.055]) for (const y of [y0 + 0.02, y1 - 0.055]) { S('frame', 'powder', x, x + 0.035, y, y + 0.035, 0.07, H, kF); T.wheel('caster', x + 0.003, y + 0.017, 0.042, 0.03, kD); } } else { for (const x of [x0 + 0.05, x1 - 0.11]) { S('frame', 'powder', x, x + 0.06, y1 - 0.08, y1, 0.05, H, kF); S('frame', 'powder', x, x + 0.06, y0, y1, 0, 0.0505, kF); } S('frame.bar', 'powder', x0 + 0.1095, x1 - 0.1095, y1 - 0.07, y1 - 0.01, H - 0.08, H - 0.02, kF); }
        for (let j = 0; j < n; j++) { const z = 0.22 + (j * (H - 0.38)) / (n - 1); if (!hi && j % 3) continue; if (tr) { for (const y of [y0 + 0.022, y1 - 0.053]) S('shelf.' + j, 'chrome', x0 + 0.0195, x1 - 0.0195, y + 0.001, y + 0.03, z - 0.016, z, kS); for (let i = 0; i < N(6, 2); i++) { const x = hi ? x0 + 0.1 + ((W - 0.2) * i) / 5 : (i - 0.5) * W * 0.6; S('shelf.' + j, 'chrome', x - 0.006, x + 0.006, y0 + 0.05, y1 - 0.05, z - 0.01, z - 0.0004, kS); } } else for (const x of [x0 + 0.055, x1 - 0.105]) S('shelf.' + j, 'powder', x, x + 0.05, y0 + 0.04, y1 - 0.0795, z - 0.03, z, dim(kF, 1.2)); if (j < n - 0 && (R() < 0.85 || !hi)) flat(j, 0.04 * (R() - 0.5) * (hi ? 1 : 0), tr ? 0 : -0.04, z, tr ? W * 0.72 : W - 0.16, D * (0.56 + 0.16 * R())); }
      } else if (L === 'rail') { // (signs hung from a rail by their hooks)
        for (const x of [x0 + 0.02, x1 - 0.06]) { S('frame', 'powder', x, x + 0.04, y0, y1, 0, 0.04, kF); S('frame', 'powder', x, x + 0.04, -0.02, 0.02, 0.0395, H, kF); } for (const y of [-0.0]) S('frame.bar', 'powder', x0 + 0.0595, x1 - 0.0595, y - 0.015, y + 0.015, H - 0.04, H - 0.004, kF); S('frame.bar', 'powder', x0 + 0.0595, x1 - 0.0595, -0.015, 0.015, 0.2, 0.23, kF); const n = Math.max(2, Math.round((W - 0.14) / 0.42)), w = (W - 0.14) / n; for (let i = 0; i < n; i++) { let z = H - 0.12; for (let j = 0; j < 2; j++) { const h = 0.42 + 0.2 * R(); if (z - h < 0.36) break; const x = x0 + 0.07 + (i + 0.5) * w; for (const e of [-w * 0.24, w * 0.24]) rod('hook', 'iron', [x + e, 0, z - 0.03], [x + e, 0, j ? z + 0.115 : H - 0.03], 0.005, kD, { n: N(6, 4) }); Gs.sign(`sign.${i}${j}`, x, 0.014, z - h / 2, w * 0.86, h, { t: 0.028, shape: 'rect' }); z -= h + 0.09; } }
      } else { // (dowels out of two leaning rails, boards across them)
        for (const x of [x0 + 0.1, x1 - 0.15]) { box('frame', bm, x, x + 0.05, y1 - 0.06, y1 - 0.001, 0.0495, H, 0, kB, up); box('frame', bm, x, x + 0.05, y0, y1, 0, 0.05, 0, kB, { as: { sharp: true, joint: true }, grain: Y }); } box('frame.bar', bm, x0 + 0.1495, x1 - 0.1495, y1 - 0.05, y1 - 0.02, H - 0.1, H - 0.03, 0, kB, al); const n = 6; for (let j = 0; j < n; j++) { if (!hi && j % 3) continue; const z = 0.26 + (j * (H - 0.44)) / (n - 1); for (const x of [x0 + 0.125, x1 - 0.125]) rod('dowel', bm, [x, y1 - 0.0605, z - 0.012], [x, y0 + 0.05, z - 0.012], 0.012, dim(kB, 1.1), { n: N(8, 4) }); if (R() < 0.88 || !hi) flat(j, 0, -0.03, z, W * 0.94, D * (0.5 + 0.2 * R())); }
      }
      return done(WALL);
    },
  });

  // ---- sheets: plywood, aluminum, plastic -----------------------------------------------------------------------------
  F.family({
    id: 'sheetrack', name: 'Sheet racks', kind: 'shelving', budget: { l0: 9000, l1: 700 },
    slots: Object.assign({ look: ['bays', 'flat', 'cart', 'lean'], goods: ['sign', 'build'] }, WOODY), dims: { w: () => [1.3, 2.6], d: (s) => (s.look === 'flat' ? [0.95, 1.25] : [0.7, 0.95]), h: (s) => (s.look === 'flat' ? [1.7, 2.0] : [1.45, 1.75]) },
    rules: () => [], styles: styles(['bays', 'flat', 'cart', 'lean']), palette, details: () => ['frame', 'sheet'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, box, lathe, x0, x1, y0, y1, W, H, bm, kB, up, al, kS, kD, kF } = c, S = T.S, L = s.look, SG = [['aluminum', 0xdfe3e6], ['gloss', 0xf4f4f0], ['gloss', 0x2f6db3], ['glass', 0xd0e8e8], ['gloss', 0x1e1e20], ['gloss', 0xb82e28], ['plyedge', 0xc8a070], ['gloss', 0xe8c030]], BU = [['plyedge', 0xc8a070], ['plyedge', 0xb88a58], ['gloss', 0xe4e0d4], ['plyedge', 0xd8b888], ['carton', 0x6a5a44]], kind = () => pick(s.goods === 'sign' ? SG : BU, R);
      if (L === 'flat') { const n = 6; for (const x of [x0, x1 - 0.06]) for (const y of [y0, y1 - 0.06]) S('frame', 'powder', x, x + 0.06, y, y + 0.06, 0, H, kF); for (let j = 0; j < n; j++) { const z = 0.16 + (j * (H - 0.34)) / (n - 1); if (!hi && j % 2) continue; for (const y of [y0 + 0.01, y1 - 0.05]) S('shelf.' + j, 'powder', x0 + 0.0595, x1 - 0.0595, y, y + 0.04, z - 0.05, z, dim(kF, 1.15)); for (let i = 0; i < N(3, 1); i++) { const x = x0 + 0.3 + ((W - 0.6) * i) / 2; S('shelf.' + j, 'powder', x - 0.02, x + 0.02, y0 + 0.0495, y1 - 0.0495, z - 0.04, z - 0.0004, dim(kF, 1.15)); } let q = z - 0.0005; for (let i = 0, k = 1 + Math.floor(R() * 5); i < N(k, 1); i++) { const [mt, col] = kind(), t = 0.008 + 0.012 * R(), e = 0.05 * R(); S('sheet.' + j, mt, x0 + 0.08 + e, x1 - 0.08 - 0.05 * R(), y0 + 0.03 + 0.03 * R(), y1 - 0.04, q, q + (hi ? t : 0.05), lin(col)); q += t - 0.0002; } } return done(WALL); }
      // on edge, in bays from the front
      const cart = L === 'cart', z0 = cart ? 0.2 : 0.09, fm = L === 'bays' ? bm : 'powder', kf = L === 'bays' ? kB : kF, n = Math.max(2, Math.round(W / 0.36)), bw = (W - 0.05) / n; box('frame.deck', fm, x0, x1, y0, y1, z0 - 0.05, z0, 0, kf, L === 'bays' ? al : SJ); if (cart) for (const x of [x0 + 0.1, x1 - 0.14]) for (const y of [y0 + 0.09, y1 - 0.09]) { T.wheel('caster', x, y, 0.06, 0.04, kD); S('caster', 'chrome', x - 0.004, x + 0.044, y - 0.02, y + 0.02, 0.105, 0.1505, kS); } else for (const x of [x0 + 0.03, x1 - 0.09]) S('frame.foot', fm, x, x + 0.06, y0 + 0.004, y1 - 0.004, 0, z0 - 0.0495, dim(kf, 0.85));
      if (L === 'lean') { // (all of it leaning on the back: sheets wide on, the front one lowest)
        for (const x of [x0 + 0.0005, x1 - 0.0505]) S('frame', fm, x, x + 0.05, y1 - 0.07, y1 - 0.0005, z0 - 0.0005, H, kf); for (const z of [0.62, H - 0.08]) S('frame.bar', fm, x0 + 0.05, x1 - 0.05, y1 - 0.06, y1 - 0.02, z, z + 0.05, kf); let y = y1 - 0.0605; for (let i = 0; i < N(9, 3) && y > y0 + 0.12; i++) { const [mt, col] = kind(), t = hi ? 0.012 + 0.012 * R() : 0.05, h = (H - z0) * (0.93 - 0.05 * i + 0.04 * R()), w = W * (0.94 - 0.08 * R()); S('sheet.' + i, mt, -w / 2, w / 2, y - t, y, z0 - 0.0005, z0 + h, lin(col)); y -= t + 0.0004; } S('frame.lip', fm, x0 + 0.001, x1 - 0.001, y0 + 0.001, y0 + 0.03, z0 - 0.0005, z0 + 0.06, kf); if (cart) void 0; return done(WALL); }
      for (let i = 0; i <= n; i++) { if (!hi && i % n) continue; const x = x0 + i * bw + 0.005; for (const y of [y0 + 0.005, y1 - 0.045]) box('frame', fm, x, x + 0.04, y, y + 0.04, z0 - 0.0005, H - (y < 0 ? (L === 'bays' ? 0.35 : 0.2) : 0), 0, kf, L === 'bays' ? up : SJ); if (hi) S('frame.arm', fm, x + 0.006, x + 0.034, y0 + 0.0445, y1 - 0.0445, z0 + 0.5, z0 + 0.54, dim(kf, 1.1)); }
      box('frame.top', fm, x0 + 0.045, x1 - 0.045, y1 - 0.038, y1 - 0.012, H - 0.06, H - 0.015, 0, kf, L === 'bays' ? al : SJ);
      for (let i = 0; i < n; i++) { let x = x0 + i * bw + 0.055; const e = x0 + (i + 1) * bw - 0.005; if (!hi) { const [mt, col] = kind(); S('sheet.' + i, mt, x, x + (e - x) * 0.6, y0 + 0.05, y1 - 0.05, z0 - 0.0005, z0 + (H - z0) * 0.75, lin(col)); continue; } for (let q = 0; q < 9 && x < e - 0.03; q++) { if (R() < 0.12) break; const [mt, col] = kind(), t = 0.008 + 0.014 * R(), h = (H - z0) * (0.55 + 0.35 * R()); S(`sheet.${i}`, mt, x, x + t, y0 + 0.03 + 0.12 * R(), y1 - 0.048, z0 - 0.0005, z0 + h, lin(col)); x += t + (R() < 0.3 ? 0.006 : 0.0006); } }
      return done(WALL);
    },
  });

  // ---- ladders --------------------------------------------------------------------------------------------------------
  F.family({
    id: 'ladderrack', name: 'Ladder racks', kind: 'shelving', budget: { l0: 16000, l1: 1100 },
    slots: { look: ['arms', 'stand', 'upright', 'cart'], tone: ['mixed', 'fiberglass', 'aluminum', 'wood'] }, dims: { w: (s) => (s.look === 'upright' ? [1.4, 2.0] : [2.0, 3.0]), d: () => [0.5, 0.66], h: (s) => (s.look === 'upright' ? [2.1, 2.4] : [1.5, 1.9]) },
    rules: () => [], styles: styles(['arms', 'stand', 'upright', 'cart']), palette, details: () => ['frame', 'ladder'],
    build(s, lod, m) {
      const c = go(s, lod, m), { hi, N, R, T, lathe, x0, x1, y0, y1, W, H, kD, kS, kF } = c, S = T.S, L = s.look, sort = () => pick({ mixed: [0, 1, 2], fiberglass: [0], aluminum: [1], wood: [2] }[s.tone], R);
      // lying on its side along x, its rails one over the other, h between them; or standing
      const ladder = (nm, a, b, y, z, h, up) => { const q = sort(), mt = ['fiberglass', 'aluminum', 'pine'][q], k = lin([pick([0xe07a1e, 0xe0b820, 0x2f6db3], R), STEEL, 0xc8a070][q]), b2 = (p, r, u, v, t) => (up ? S(nm, t, u, v, y, y + 0.05, p, r, k) : S(nm, t, p, r, y, y + 0.05, u, v, k)); b2(a, b, z, z + 0.026, mt); b2(a, b, z + h - 0.026, z + h, mt); const n = Math.floor((b - a) / 0.29), st = (b - a) / n; if (hi) for (let i = 0; i < n; i++) { const p = a + (i + 0.5) * st; if (up) S(nm, q === 2 ? 'pine' : 'aluminum', z + 0.0255, z + h - 0.0255, y + 0.012, y + 0.038, p - 0.013, p + 0.013, q === 2 ? k : kS); else S(nm, q === 2 ? 'pine' : 'aluminum', p - 0.013, p + 0.013, y + 0.012, y + 0.038, z + 0.0255, z + h - 0.0255, q === 2 ? k : kS); } else b2((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, z + 0.02, z + h - 0.02, mt); if (hi) for (const e of [0.03, h - 0.03 + 0.0]) void e; };
      if (L === 'upright') { // (standing in a frame, side by side)
        S('frame', 'powder', x0, x1, y0, y1, 0, 0.04, kF); for (const x of [x0 + 0.0005, x1 - 0.0505]) S('frame', 'powder', x, x + 0.05, y1 - 0.06, y1 - 0.0005, 0.0395, 1.75, kF); for (const z of [0.7, 1.7]) S('frame.bar', 'powder', x0 + 0.05, x1 - 0.05, y1 - 0.055, y1 - 0.015, z, z + 0.045, kF); const n = Math.floor((W - 0.12) / 0.43); for (let i = 0; i < n; i++) { const w = 0.36, x = x0 + 0.08 + ((W - 0.16) * (i + 0.5)) / n - w / 2; const l = i === 0 ? H - 0.0395 : (1.85 + (H - 1.95) * R()); ladder('ladder.' + i, 0.0395, 0.0395 + l, y1 - 0.1045, x, w, true); if (hi && R() < 0.8) ladder('ladder.' + i, 0.0395, 0.0395 + l * 0.9, y1 - 0.1595, x + 0.0, w, true); }
        if (hi) S('frame.chain', 'chrome', x0 + 0.05, x1 - 0.05, y1 - 0.058, y1 - 0.054, 1.3, 1.31, kS); return done(WALL); }
      const two = L === 'stand' || L === 'cart', fz = L === 'cart' ? 0.14 : 0, xs = [x0 + W * 0.16, x1 - W * 0.16 - 0.06]; for (const x of xs) { S('frame', 'powder', x, x + 0.06, y0, y1, fz, fz + 0.06, kF); const y = two ? -0.03 : y1 - 0.06; S('frame', 'powder', x, x + 0.06, y, y + 0.06 - (two ? 0 : 0.0005), fz + 0.0595, H, kF); if (L === 'cart') for (const q of [y0 + 0.06, y1 - 0.06]) { T.wheel('caster', x + 0.01, q, 0.06, 0.04, kD); S('caster', 'chrome', x + 0.005, x + 0.055, q - 0.02, q + 0.02, 0.1, 0.1405, kS); } } S('frame.bar', 'powder', xs[0] + 0.0595, xs[1] + 0.0005, two ? -0.02 : y1 - 0.05, two ? 0.02 : y1 - 0.01, H - 0.07, H - 0.03, kF); S('frame.bar', 'powder', xs[0] + 0.0595, xs[1] + 0.0005, two ? -0.02 : y1 - 0.05, two ? 0.02 : y1 - 0.01, fz + 0.01, fz + 0.05, kF);
      const rows = 3, st = (H - fz - 0.22) / rows; for (let j = 0; j < rows; j++) for (const e of two ? [-1, 1] : [-1]) { if (!hi && two && (j + (e > 0 ? 1 : 0)) % 2) continue; const z = fz + 0.16 + j * st, ya = two ? 0.03 * e : y1 - 0.06, reach = two ? 0.17 : 0.3; for (const x of xs) { const p = e < 0 ? ya - reach : ya, q = e < 0 ? ya : ya + reach; S('frame.arm', 'powder', x + 0.005, x + 0.055, p + (e > 0 ? -0.0005 : 0), q + (e < 0 ? 0.0005 : 0), z - 0.035, z, dim(kF, 1.15)); S('frame.arm', 'rubber', x + 0.006, x + 0.054, e < 0 ? p : q - 0.02, e < 0 ? p + 0.02 : q, z - 0.0005, z + 0.05, kD); }
        const n = two ? 1 : 3; for (let i = 0; i < N(n, 1); i++) { if (hi && i && R() < 0.2) continue; const l = W * (0.82 + 0.16 * R()), o = (W - l) * (R() - 0.5) * 0.6, y = e < 0 ? ya - 0.07 - i * 0.075 : ya + 0.02; ladder(`ladder.${j}${e > 0 ? 'b' : 'a'}${i}`, hi ? -l / 2 + o : x0, hi ? l / 2 + o : x1, y, z - 0.0005, Math.min(st - 0.06, 0.36)); } }
      if (hi) { const x = x0 + 0.0; ladder('ladder.low', x0, x1, two ? y0 + 0.02 : y1 - 0.135, fz + 0.0595 - 0.0, 0.0805); void x; }
      return done(WALL);
    },
  });
})();
