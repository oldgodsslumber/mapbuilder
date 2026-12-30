// What the small family shops of a Japanese shopping street stand their goods on and make them with, one family,
// `tradefix`. `goods` is the shop's trade: sembei (rice crackers), tofu, rice, sweets, crafts, miso, tea, lacquer.
// Shown on: case (a glass case to sell over), steps (a stand in three steps), shelf (along a wall), island (a table to walk
// round). Rice: bins, sacks, mill. Miso: vats. Tofu: tank (blocks in water), kettle (soy milk, and the molds). Crackers:
// grill. Tea: roaster. Sweets: steam (boxes over a stove). Crafts and lacquer: bench (a painter's).
// Looks: cedar (pale, blue cloth), smoke (dark, red cloth): a shop has one. Front toward -y, back at +y.
// Its words are Japanese there (js/furnish-prints.js). Loads after js/furnish-shafts.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const F = G.MB.furnish, { LK, start, kind, dim, lin, X, Y, Z, PI } = F.museumKit, { SPECIES, palette, done } = F.shopKit, LOOKS = ['cedar', 'smoke'];
  Object.assign(LK, {
    cedar: { a: 0x24405f, b: 0xc8a050, panel: 0xe8dcc0, ink: 0xf4efe2, base: 0x4a382a, wash: 0xefe6d2 },
    smoke: { a: 0x7a2a26, b: 0xb98f3c, panel: 0x3a2c22, ink: 0xf4e8d0, base: 0x261d18, wash: 0xe0d2b4 },
  });
  const GOODS = ['sembei', 'tofu', 'rice', 'sweets', 'crafts', 'miso', 'tea', 'lacquer'];
  const WORD = { sembei: 'RICE CRACKERS', tofu: 'TOFU', rice: 'FRESH RICE', sweets: 'SWEETS', crafts: 'FOLK CRAFT', miso: 'MISO', tea: 'JAPANESE TEA', lacquer: 'LACQUER' };
  const white = lin(0xf6f3ea), red = lin(0xa82a22), black = lin(0x201a18), gold = lin(0xc09a4a), leaf = lin(0x5a7a3a), bean = lin(0x3a1c18), steel = lin(0xb8bcc0), bamboo = lin(0xc8a860);
  const CRACK = [0x9a6c3c, 0xccab78, 0x75502e, 0xe8dcc0].map(lin), MISO = [0x80502c, 0xccaa70, 0x54321f, 0xa47a44].map(lin), TIN = [0x24405a, 0x7a2430, 0x2f5a40, 0xc8963a, 0xe4d8bc, 0x5a3a52].map(lin), GRAIN = [0xf6f2e6, 0xc8a878, 0xeee4cc, 0x7a4a48].map(lin);
  // what one thing of each kind is: its room on the shelf (w, d), its height, how it is drawn standing at x, y, z (u: its size over the usual)
  const ball = (c, x, y, z, r, k, sq = 0.8, mat = 'gloss') => c.Lt('goods', mat, [x, y, z], Z, [[0, r * 0.62], [r * sq * 0.5, r * 0.98], [r * sq * 1.05, r * 0.94], [r * sq * 1.6, r * 0.62], [r * sq * 1.85, r * 0.2]], k, 12);
  const disk = (c, x, y, z, r, t, k, mat = 'gloss', n = 14) => c.Lt('goods', mat, [x, y, z], Z, [[0, r * 0.94], [t * 0.5, r], [t, r * 0.92]], k, n);
  const block = (c, mat, x, y, z, w, d, h, k, r = 0) => c.B('goods', mat, x - w / 2, x + w / 2, y - d / 2, y + d / 2, z, z + h, k, r);
  const THING = {
    sembei: [
      [0.082, 0.082, 0.034, (c, x, y, z, u, i) => { for (let q = 0; q < 3; q++) disk(c, x + ((i + q) % 3 - 1) * 0.003, y + ((i * 2 + q) % 3 - 1) * 0.003, z + q * 0.0108, 0.037, 0.011, CRACK[i % 7 === 0 ? 2 : 0]); }],
      [0.082, 0.082, 0.034, (c, x, y, z) => { for (let q = 0; q < 3; q++) disk(c, x, y, z + q * 0.0108, 0.037, 0.011, CRACK[1]); c.B('goods', 'paper', x - 0.016, x + 0.016, y - 0.034, y + 0.034, z + 0.0316, z + 0.0352, lin(0x1e2a20)); }],
      [0.07, 0.07, 0.036, (c, x, y, z, u, i) => { ball(c, x, y, z, 0.03, i % 3 ? CRACK[3] : CRACK[1], 0.6); }],
      [0.1, 0.075, 0.034, (c, x, y, z) => { for (let q = 0; q < 3; q++) block(c, 'gloss', x, y, z + q * 0.0108, 0.088, 0.062, 0.0112, CRACK[2], 0.003); }],
    ],
    tofu: [
      [0.125, 0.09, 0.06, (c, x, y, z) => block(c, 'gloss', x, y, z, 0.112, 0.078, 0.06, white, 0.004)],
      [0.115, 0.085, 0.045, (c, x, y, z) => { block(c, 'felt', x, y, z, 0.1, 0.072, 0.042, lin(0xc88a3c), 0.006); }],
      [0.15, 0.08, 0.04, (c, x, y, z) => { for (let q = 0; q < 3; q++) block(c, 'felt', x + (q - 1) * 0.002, y, z + q * 0.0118, 0.135, 0.068, 0.0122, lin(q % 2 ? 0xd09a48 : 0xc08434), 0.004); }],
      [0.075, 0.075, 0.05, (c, x, y, z) => ball(c, x, y, z, 0.032, lin(0xb87a34), 0.8, 'felt')],
    ],
    rice: [
      [0.15, 0.15, 0.13, (c, x, y, z, u, i) => { for (const [a, b, e, f] of [[-0.062, 0.062, -0.062, -0.052], [-0.062, 0.062, 0.052, 0.062], [-0.062, -0.052, -0.0524, 0.0524], [0.052, 0.062, -0.0524, 0.0524]]) c.B('goods', 'pine', x + a, x + b, y + e, y + f, z, z + 0.075, lin(0xd8b888)); c.B('goods', 'felt', x - 0.0525, x + 0.0525, y - 0.0525, y + 0.0525, z, z + 0.066, GRAIN[i % 4]); c.Lt('goods', 'felt', [x, y, z + 0.0655], Z, [[0, 0.05], [0.012, 0.036], [0.022, 0.012]], GRAIN[i % 4], 12); }],
      [0.16, 0.11, 0.2, (c, x, y, z, u, i) => { const k = [white, lin(0xe8d8b0), lin(0xc8a878)][i % 3], t = [red, lin(0x2e5a40), lin(0x24405a)][i % 3]; block(c, 'paper', x, y, z, 0.14, 0.085, 0.165, k, 0.014); block(c, 'paper', x, y, z + 0.1645, 0.12, 0.024, 0.022, k, 0.004); c.flat('goods', 'paper', y - 0.0425, c.disc(x, z + 0.1, 0.034), t); c.flat('goods', 'paper', y - 0.0425, [[x - 0.045, z + 0.032], [x + 0.045, z + 0.032], [x + 0.045, z + 0.046], [x - 0.045, z + 0.046]], t); }],
    ],
    sweets: [
      [0.078, 0.078, 0.05, (c, x, y, z, u, i) => { ball(c, x, y, z, 0.029, [lin(0xf0b4bc), white, lin(0xb4c88a)][i % 3]); if (i % 3 === 0) c.B('goods', 'felt', x - 0.012, x + 0.012, y - 0.024, y + 0.024, z + 0.0505, z + 0.0545, leaf); }],
      [0.12, 0.06, 0.036, (c, x, y, z, u, i) => { block(c, 'gloss', x, y, z, 0.105, 0.042, 0.034, i % 2 ? lin(0x4a6a34) : bean, 0.002); }],
      [0.078, 0.078, 0.042, (c, x, y, z) => { ball(c, x, y, z, 0.031, lin(0xb87c48), 0.62); disk(c, x, y, z + 0.0352, 0.013, 0.0042, lin(0x7a3c1c), 'gloss', 10); }],
      [0.078, 0.078, 0.046, (c, x, y, z, u, i) => { const k = [lin(0xe89ab0), lin(0xf0d070), lin(0xa890c8)][i % 3]; for (let q = 0; q < 5; q++) { const t = (q * 2 * PI) / 5; ball(c, x + Math.cos(t) * 0.0165, y + Math.sin(t) * 0.0165, z, 0.0155, k, 0.95); } ball(c, x, y, z + 0.022, 0.008, lin(0xf0d880), 0.9); }],
      [0.05, 0.15, 0.036, (c, x, y, z, u, i) => { for (let q = 0; q < 3; q++) ball(c, x, y - 0.045 + q * 0.033, z, 0.0175, [lin(0xf0b4bc), white, lin(0xa8c080)][q], 0.95); c.Rd('goods', 'pine', [x, y - 0.066, z + 0.016], [x, y + 0.068, z + 0.016], 0.0022, bamboo, 5); }],
    ],
    crafts: [
      [0.09, 0.09, 0.19, (c, x, y, z, u, i) => { const k = [red, lin(0x2e5a40), lin(0xc88a34)][i % 3]; c.Lt('goods', 'gloss', [x, y, z], Z, [[0, 0.026], [0.03, 0.028], [0.07, 0.022], [0.112, 0.018]], lin(0xe4c898), 14); for (const [a, b] of [[0.02, 0.05], [0.074, 0.088]]) c.Lt('goods', 'gloss', [x, y, z + a], Z, [[0, 0.0292], [b - a, a > 0.05 ? 0.0225 : 0.0274]], k, 14); c.ball('goods', 'gloss', x, y, z + 0.137, 0.031, lin(0xecd4a8)); c.Lt('goods', 'gloss', [x, y, z + 0.152], Z, [[0, 0.0295], [0.01, 0.0245], [0.0185, 0.01]], black, 12); for (const e of [-1, 1]) c.B('goods', 'gloss', x + e * 0.011 - 0.005, x + e * 0.011 + 0.005, y - 0.0312, y - 0.0262, z + 0.134, z + 0.1375, black); }],
      [0.11, 0.11, 0.115, (c, x, y, z) => { c.Lt('goods', 'gloss', [x, y, z], Z, [[0, 0.026], [0.016, 0.044], [0.05, 0.05], [0.084, 0.04], [0.104, 0.016]], red, 16); c.Q.poly('goods', 'gloss', [x, y - 0.0475, z + 0.064], X, Z, Array.from({ length: 12 }, (_, i) => [Math.cos((i * PI) / 6) * 0.034, Math.sin((i * PI) / 6) * 0.027]), 0.014, lin(0xf0dcc0)); for (const e of [-1, 1]) c.Q.poly('goods', 'gloss', [x + e * 0.0145, y - 0.055, z + 0.068], X, Z, Array.from({ length: 10 }, (_, i) => [Math.cos((i * PI) / 5) * 0.0095, Math.sin((i * PI) / 5) * 0.0095]), 0.0042, white), c.Q.poly('goods', 'gloss', [x + e * 0.0125, y - 0.0565, z + 0.067], X, Z, Array.from({ length: 8 }, (_, i) => [Math.cos((i * PI) / 4) * 0.004, Math.sin((i * PI) / 4) * 0.004]), 0.0042, black), c.Q.poly('goods', 'gloss', [x, y - 0.055, z], X, Z, [[e * 0.004, 0.0775], [e * 0.025, 0.0815], [e * 0.0265, 0.088], [e * 0.006, 0.083]], 0.0044, black), c.Q.poly('goods', 'gloss', [x, y - 0.055, z], X, Z, [[e * 0.003, 0.05], [e * 0.02, 0.043], [e * 0.027, 0.05], [e * 0.01, 0.0555]], 0.0044, black);
        // (gold strokes down its front)
        for (const u of [-0.014, 0, 0.014]) c.B('goods', 'gloss', x + u - 0.0026, x + u + 0.0026, y - 0.0515, y - 0.04, z + 0.018, z + 0.034, gold); }],
      [0.085, 0.085, 0.085, (c, x, y, z, u, i) => { const k = [0x3a5a78, 0x6a8a7a, 0xb8623a, 0x2e2e32][i % 4]; c.Lt('goods', 'china', [x, y, z], Z, [[0, 0.02], [0.006, 0.023], [0.02, 0.033], [0.076, 0.036]], lin(k), 16); c.Lt('goods', 'china', [x, y, z + 0.0756], Z, [[0, 0.036], [0.004, 0.033]], white, 16); c.Lt('goods', 'china', [x, y, z + 0.0792], Z, [[0, 0.0305], [0.0012, 0.0305]], dim(lin(k), 0.4), 14); }],
      [0.15, 0.09, 0.14, (c, x, y, z, u, i) => { // (a folding fan open on its little stand)
        const k = [red, lin(0x24405f), lin(0x2f5a40)][i % 3], p = (r, t) => [Math.cos(t) * r, Math.sin(t) * r]; block(c, 'walnut', x, y, z, 0.06, 0.045, 0.012, black); c.B('goods', 'walnut', x - 0.006, x + 0.006, y - 0.002, y + 0.012, z + 0.0116, z + 0.04, black);
        for (let q = 0; q < 8; q++) { const a = PI * (0.14 + 0.72 * (q / 8)), b = PI * (0.14 + 0.72 * ((q + 1) / 8)); c.Q.poly('goods', 'paper', [x, y - 0.004, z + 0.02], X, Z, [p(0.045, a), p(0.112, a), p(0.112, b), p(0.045, b)], 0.004 + (q % 2) * 0.002, q % 2 ? k : dim(k, 1.35)); } c.Q.poly('goods', 'pine', [x, y - 0.004, z + 0.02], X, Z, [p(0.006, PI), p(0.006, 0), p(0.047, PI * 0.14), p(0.047, PI * 0.5), p(0.047, PI * 0.86)], 0.0034, bamboo); }],
    ],
    miso: [
      [0.17, 0.17, 0.12, (c, x, y, z, u, i) => { const k = MISO[i % 4]; c.Lt('goods', 'pine', [x, y, z], Z, [[0, 0.062], [0.085, 0.072]], lin(0xcfa878), 18); for (const a of [0.014, 0.06]) c.Lt('goods', 'pine', [x, y, z + a], Z, [[0, 0.0655 + a * 0.1], [0.01, 0.0665 + a * 0.1]], bamboo, 18); c.Lt('goods', 'gloss', [x, y, z + 0.0846], Z, [[0, 0.066], [0.012, 0.055], [0.024, 0.03], [0.032, 0.006]], k, 16); }],
      [0.11, 0.11, 0.1, (c, x, y, z, u, i) => { const k = MISO[(i + 1) % 4]; c.Lt('goods', 'gloss', [x, y, z], Z, [[0, 0.036], [0.066, 0.045]], k, 16); c.Lt('goods', 'gloss', [x, y, z + 0.0656], Z, [[0, 0.049], [0.009, 0.049]], white, 16); c.Lt('goods', 'paper', [x, y, z + 0.0742], Z, [[0, 0.03], [0.002, 0.03]], red, 14); }],
    ],
    tea: [
      [0.088, 0.088, 0.14, (c, x, y, z, u, i) => { const k = TIN[i % 6]; c.Lt('goods', 'gloss', [x, y, z], Z, [[0, 0.035], [0.1, 0.035]], k, 16); c.Lt('goods', 'gloss', [x, y, z + 0.0996], Z, [[0, 0.0366], [0.026, 0.0366], [0.029, 0.033]], dim(k, 0.75), 16); c.Lt('goods', 'paper', [x, y, z + 0.03], Z, [[0, 0.0358], [0.042, 0.0358]], i % 2 ? lin(0xf0e6cc) : gold, 16); }],
      [0.16, 0.12, 0.1, (c, x, y, z, u, i) => { const k = [lin(0x7a3a24), lin(0x2e2e32), lin(0x4a6a5a)][i % 3]; c.Lt('goods', 'china', [x + 0.012, y, z], Z, [[0, 0.026], [0.02, 0.042], [0.045, 0.045], [0.066, 0.026]], k, 16); c.Lt('goods', 'china', [x + 0.012, y, z + 0.0656], Z, [[0, 0.028], [0.007, 0.024], [0.009, 0.007], [0.02, 0.008]], dim(k, 0.85), 14); c.Rd('goods', 'china', [x + 0.012, y - 0.042, z + 0.034], [x + 0.012, y - 0.057, z + 0.056], 0.007, k, 8); c.Rd('goods', 'china', [x - 0.026, y, z + 0.04], [x - 0.072, y, z + 0.056], 0.008, k, 8); }],
      [0.13, 0.09, 0.17, (c, x, y, z, u, i) => { const k = [lin(0x4a6a38), lin(0x7a4a24), lin(0xe8e0c8)][i % 3]; block(c, 'paper', x, y, z, 0.105, 0.06, 0.135, k, 0.008); block(c, 'paper', x, y, z + 0.1345, 0.1, 0.016, 0.02, dim(k, 0.85), 0.003); c.flat('goods', 'paper', y - 0.03, [[x - 0.026, z + 0.03], [x + 0.026, z + 0.03], [x + 0.026, z + 0.11], [x - 0.026, z + 0.11]], lin(i % 3 === 2 ? 0x4a6a38 : 0xf4eedc)); }],
    ],
    lacquer: [
      [0.13, 0.13, 0.075, (c, x, y, z, u, i) => { const k = i % 2 ? black : red; c.Lt('goods', 'gloss', [x, y, z], Z, [[0, 0.028], [0.012, 0.026], [0.016, 0.034], [0.036, 0.054], [0.064, 0.058]], k, 20); c.Lt('goods', 'gloss', [x, y, z + 0.0636], Z, [[0, 0.058], [0.0022, 0.055]], gold, 20); c.Lt('goods', 'gloss', [x, y, z + 0.0654], Z, [[0, 0.0525], [0.0014, 0.0525]], dim(red, 0.6), 18); }],
      [0.18, 0.18, 0.19, (c, x, y, z, u, i) => { const k = i % 2 ? red : black; for (let q = 0; q < 3; q++) { block(c, 'gloss', x, y, z + q * 0.0525, 0.15, 0.15, 0.052, k, 0.004); c.mark('goods', y - 0.075, [[x - 0.07, x + 0.07, z + q * 0.0525 + 0.0405, z + q * 0.0525 + 0.0445]], gold); } block(c, 'gloss', x, y, z + 0.157, 0.156, 0.156, 0.016, k, 0.004); c.flat('goods', 'paper', y - 0.075, c.disc(x + 0.028, z + 0.074, 0.019), gold); }],
      [0.26, 0.13, 0.026, (c, x, y, z, u, i) => { const k = i % 2 ? black : red; block(c, 'gloss', x, y, z, 0.24, 0.11, 0.008, k); for (const [a, b, e, f] of [[-0.12, 0.12, -0.055, -0.048], [-0.12, 0.12, 0.048, 0.055], [-0.12, -0.113, -0.0484, 0.0484], [0.113, 0.12, -0.0484, 0.0484]]) c.B('goods', 'gloss', x + a, x + b, y + e, y + f, z + 0.0076, z + 0.024, k); for (const e of [-0.012, 0.012]) c.Rd('goods', 'gloss', [x - 0.095, y + e, z + 0.0112], [x + 0.095, y + e, z + 0.0112], 0.0036, i % 2 ? red : gold, 6); }],
    ],
  };
  // a shelf or a tray's worth of the trade's goods, a..b across, e..f deep, standing on z, none over h high; i: which of them
  // (from afar one block of their color)
  const LOW = { sembei: CRACK[0], tofu: white, rice: GRAIN[2], sweets: lin(0xe0a8a4), crafts: red, miso: MISO[0], tea: TIN[0], lacquer: dim(red, 0.8) };
  const lay = (c, goods, a, b, e, f, z, h, i, o = {}) => {
    const all = THING[goods], fit = all.filter((q) => q[2] < h - 0.01 && q[0] <= b - a && q[1] <= f - e); if (!fit.length) return; const q = fit[i % fit.length], nx = Math.max(1, Math.floor((b - a) / q[0])), ny = Math.min(o.rows || 9, Math.max(1, Math.floor((f - e) / q[1])));
    if (!c.hi) { c.B('goods', 'gloss', a + 0.01, b - 0.01, e + 0.01, f - 0.01, z - 0.0004, z + q[2] * 0.85, LOW[goods]); return; }
    const px = (b - a) / nx, py = (f - e) / ny, same = o.mix ? 1 : 0; for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) { if (o.gaps && (u * 5 + v * 3 + i) % 11 === 7) continue; q[3](c, a + (u + 0.5) * px, e + (v + 0.5) * py, z - 0.0004, 1, same ? i + u + v * 2 : i + (goods === 'sweets' || goods === 'crafts' || goods === 'lacquer' ? u : 0)); }
  };
  // a shallow tray, its rim t high; its floor's top is given back
  const tray = (c, a, b, e, f, z, mat, k, t = 0.026) => { const w = 0.009; c.B('tray', mat, a, b, e, f, z - 0.0004, z + 0.01, k); if (c.hi) for (const [p, q, u, v] of [[a, b, e, e + w], [a, b, f - w, f], [a, a + w, e + w - 0.0004, f - w + 0.0004], [b - w, b, e + w - 0.0004, f - w + 0.0004]]) c.B('tray', mat, p, q, u, v, z + 0.0096, z + t, k); return z + 0.01; };
  // a price card standing at (x, y) on z: red figures over a line of ink
  const card = (c, x, y, z, i) => { if (!c.hi) return; c.B('card', 'paper', x - 0.03, x + 0.03, y, y + 0.003, z - 0.0004, z + 0.042, white); c.B('card', 'paper', x - 0.03, x + 0.03, y + 0.0026, y + 0.016, z - 0.0004, z + 0.003, white); c.mark('card', y, [[x - 0.022, x + 0.018, z + 0.028, z + 0.034]], black); F.flatWords(c.m, 'card', 'paper', ['120', '200', '350', '480', '650', '900'][(i + c.seed) % 6], { o: [x, y, z + 0.015], u: [1, 0, 0], v: Z, w: [0, -1, 0] }, 0.016, red, { mid: 1, wide: 0.05, d: 0.0012 }); };
  // the trade's name on a hanging cloth, or on a board
  const cloth = (c, goods, cx, y, w, z0, z1) => { const { C } = c, n = Math.max(2, Math.round(w / 0.32)), p = w / n; if (c.hi) { for (let i = 0; i < n; i++) c.B('cloth', 'fabric', cx - w / 2 + i * p + 0.002, cx - w / 2 + (i + 1) * p - 0.002, y - 0.004, y + 0.0004, z0, z1 - 0.012, C.a); c.Rd('cloth', 'pine', [cx - w / 2 - 0.015, y - 0.006, z1 - 0.008], [cx + w / 2 + 0.015, y - 0.006, z1 - 0.008], 0.007, bamboo, 8); F.flatWords(c.m, 'cloth', 'paper', WORD[goods], { o: [cx, y - 0.004, (z0 + z1 - 0.014) / 2], u: X, v: Z, w: [0, -1, 0] }, Math.min(0.13, (z1 - z0) * 0.55), C.ink, { mid: 1, wide: w * 0.82, d: 0.0012 }); } else c.B('cloth', 'fabric', cx - w / 2, cx + w / 2, y - 0.004, y + 0.0165, z0, z1 - 0.004, C.a); };
  const plaque = (c, goods, cx, y0, y1, w, z0, z1) => { const { B, C, s } = c; B('sign', c.sp, cx - w / 2, cx + w / 2, y0, y1, z0, z1, dim(C.wood, 0.72), 0.005); if (c.hi) F.flatWords(c.m, 'sign', 'gloss', WORD[goods], { o: [cx, y0, (z0 + z1) / 2], u: X, v: Z, w: [0, -1, 0] }, (z1 - z0) * 0.58, c.look === 'cedar' ? C.ink : C.b, { mid: 1, wide: w * 0.86, d: 0.0012 }); };
  // upright slats across a front, a..b, their face at y
  const slats = (c, a, b, y, z0, z1, k) => { if (!c.hi) return; const n = Math.max(4, Math.round((b - a) / 0.062)), p = (b - a) / n; for (let i = 0; i < n; i++) c.B('slat', c.sp, a + (i + 0.5) * p - 0.011, a + (i + 0.5) * p + 0.011, y - 0.012, y + 0.0006, z0, z1, k); };
  const heap = (c, n, x, y, z, r, h, k, ry = 1) => c.Lt(n, 'felt', [x, y, z], Z, [[0, r], [h * 0.35, r * 0.82], [h * 0.75, r * 0.45], [h, r * 0.08]], k, 18);

  const KIT = {
    case: kind([0.9, 1.9], [0.55, 0.62], [0.94, 1.0], 90000, 1500), steps: kind([0.9, 1.9], [0.66, 0.8], [0.98, 1.15], 90000, 1500), shelf: kind([0.9, 1.9], [0.38, 0.44], [1.75, 2.05], 95000, 1600), island: kind([1.0, 1.6], [0.8, 0.96], [0.95, 1.0], 90000, 1500),
    bins: kind([0.9, 1.9], [0.52, 0.6], [0.9, 1.0], 16000, 1300), sacks: kind([0.8, 1.2], [0.62, 0.8], [0.62, 0.95], 16000, 900), mill: kind([0.58, 0.68], [0.7, 0.8], [1.45, 1.65], 9000, 700), vats: kind([1.0, 1.9], [0.56, 0.64], [0.98, 1.1], 16000, 1300),
    tank: kind([0.95, 1.5], [0.56, 0.62], [1.0, 1.1], 12000, 800), kettle: kind([1.2, 1.5], [0.68, 0.76], [1.1, 1.25], 14000, 1000), grill: kind([1.05, 1.5], [0.6, 0.7], [1.0, 1.08], 26000, 900), roaster: kind([0.95, 1.15], [0.72, 0.8], [1.2, 1.35], 12000, 900),
    cups: kind([0.8, 1.9], [0.22, 0.26], [0.62, 0.7], 60000, 900), steam: kind([0.95, 1.3], [0.56, 0.66], [1.25, 1.45], 28000, 900), bench: kind([1.05, 1.5], [0.56, 0.66], [1.0, 1.12], 40000, 1100),
  };
  const DET = {
    case: ['base', 'post', 'glass', 'shelf', 'tray', 'goods'], steps: ['stand', 'tray', 'goods', 'cloth'], shelf: ['side', 'back', 'shelf', 'goods', 'sign'], island: ['table', 'tray', 'goods'], bins: ['bin', 'grain', 'scoop'], sacks: ['pallet', 'sack'], mill: ['body', 'hopper', 'spout', 'bag'], vats: ['floor', 'vat', 'hoop', 'paste', 'paddle'],
    tank: ['tank', 'water', 'goods', 'tap'], kettle: ['table', 'kettle', 'lid', 'mold'], grill: ['table', 'brick', 'coal', 'net', 'goods', 'pot'], roaster: ['stand', 'drum', 'hopper', 'pan', 'leaf'], cups: ['side', 'back', 'shelf', 'cup', 'saucer', 'jar'], steam: ['table', 'stove', 'box', 'board', 'goods'], bench: ['table', 'rack', 'goods', 'pot', 'brush'],
  };
  const legs = (c, n, mat, x0, x1, y0, y1, z, t, k) => { for (const x of [x0, x1 - t]) for (const y of [y0, y1 - t]) c.B(n, mat, x, x + t, y, y + t, 0, z, k); };
  const draw = {
    case(c, s) {
      const { x0, x1, y0, y1, W, H, C, B, hi, sp } = c, zb = 0.34, zt = H - 0.03, p = 0.032, wd = C.wood, dk = dim(wd, 0.82), n = Math.max(2, Math.round((W - 0.08) / 0.44)), zm = zb + (zt - zb) * 0.52;
      B('base.kick', 'plastic', x0 + 0.03, x1 - 0.03, y0 + 0.05, y1 - 0.02, 0, 0.0805, C.base); B('base', sp, x0, x1, y0 + 0.014, y1, 0.08, zb, c.look === 'cedar' ? wd : dk, 0.002); slats(c, x0 + 0.012, x1 - 0.012, y0 + 0.0144, 0.1, zb - 0.03, c.look === 'cedar' ? dk : wd); B('base.lip', sp, x0 - 0, x1, y0, y1 - 0.0005, zb - 0.0005, zb + 0.022, wd, 0.004);
      const cw = Math.min(0.8, W * 0.6); cloth(c, s.goods, 0, y0 + 0.002, cw, 0.105, zb - 0.01);
      for (const x of [x0 + 0.004, x1 - 0.004 - p]) for (const y of [y0 + 0.006, y1 - 0.006 - p]) B('post', sp, x, x + p, y, y + p, zb + 0.0215, zt + 0.0005, wd, 0.002); B('top', sp, x0, x1, y0, y1, zt, H, wd, 0.005);
      const ia = x0 + 0.004 + p, ib = x1 - 0.004 - p, ya = y0 + 0.006 + p, yb = y1 - 0.006 - p; c.glass(ia - 0.0004, ib + 0.0004, y0 + 0.018, y0 + 0.024, zb + 0.0216, zt + 0.0004); for (const x of [x0 + 0.016, x1 - 0.022]) c.glass(x, x + 0.006, ya - 0.0004, yb + 0.0004, zb + 0.0216, zt + 0.0004);
      // (its back: two sliding doors, one before the other, a finger's hole in each)
      const mid = (ia + ib) / 2; B('door.0', sp, ia, mid + 0.03, y1 - 0.02, y1 - 0.0095, zb + 0.0216, zt, dk); B('door.1', sp, mid - 0.03, ib, y1 - 0.034, y1 - 0.0205, zb + 0.0216, zt, dk);
      if (hi) { B('shelf', sp, ia - 0.0004, ib + 0.0004, ya + 0.05, y1 - 0.042, zm - 0.012, zm, wd); for (const x of [ia, ib - 0.012]) B('shelf.rail', sp, x, x + 0.012, ya, yb, zm - 0.026, zm - 0.0116, dk); } else B('shelf', sp, ia, ib, ya + 0.05, y1 - 0.042, zm - 0.012, zm, wd);
      const pw = (ib - ia - 0.02) / n, tm = c.look === 'smoke' || s.goods === 'sweets' ? 'gloss' : 'pine', tk = tm === 'gloss' ? black : lin(0xdcc090);
      for (const [r, z, top, e] of [[0, zb + 0.022, zm - 0.03, ya + 0.034], [1, zm, zt - 0.01, ya + 0.09]]) for (let i = 0; i < n; i++) { const a = ia + 0.01 + i * pw + 0.008, b = a + pw - 0.016, f = y1 - 0.05, g = tray(c, a, b, e, f, z, tm, tk, 0.022); lay(c, s.goods, a + 0.012, b - 0.012, e + 0.012, f - 0.012, g, top - g, i + r * 3 + c.seed % 5); card(c, (a + b) / 2, e - 0.026, z, i + r * 4); }
      return done({ clearance: { front: 0.9, back: 0.75, side: 0 } });
    },
    steps(c, s) {
      const { x0, x1, y0, y1, W, D, H, C, B, sp } = c, n = Math.max(2, Math.round(W / 0.46)), wd = C.wood, dk = dim(wd, 0.8), zz = [0.46, 0.64, 0.82].map((v) => v * (H - 0.0)), st = D / 3, tall = H - zz[2];
      for (let i = 2; i >= 0; i--) { const f = y0 + i * st; B('stand', sp, x0 + 0.01, x1 - 0.01, f + 0.012, i === 2 ? y1 : f + st + 0.02, i ? 0.02 : 0, zz[i] - 0.0215, i % 2 ? dk : dim(wd, 0.9)); B('stand', sp, x0, x1, f, i === 2 ? y1 : f + st + 0.0125, zz[i] - 0.022, zz[i], wd, 0.003); }
      slats(c, x0 + 0.02, x1 - 0.02, y0 + 0.0124, 0.05, zz[0] - 0.05, c.look === 'cedar' ? dk : wd); cloth(c, s.goods, 0, y0 - 0.0 + 0.0, Math.min(1.0, W * 0.7), 0.1, zz[0] - 0.05);
      const pw = (W - 0.03) / n;
      for (let i = 0; i < 3; i++) for (let q = 0; q < n; q++) {
        const a = x0 + 0.015 + q * pw + 0.007, b = a + pw - 0.014, e = y0 + i * st + 0.03, f = y0 + (i + 1) * st - 0.004, id = i * 2 + q + (c.seed % 7), z = zz[i];
        if (s.goods === 'sembei' && i === 2 && c.hi) { // (glass jars of them along the top, tin lids)
          const m = Math.max(1, Math.floor((b - a) / 0.19)), w = (b - a) / m, r = Math.min(0.085, w / 2 - 0.004, (f - e) / 2), h = tall - 0.03; for (let j = 0; j < m; j++) { const x = a + (j + 0.5) * w, y = (e + f) / 2, k = CRACK[(id + j) % 4]; for (let v = 0; v < 3 && 0.0056 + v * 0.03 + 0.012 < h * 0.72; v++) for (let t = 0; t < 4; t++) { const g = t * PI / 2 + v * 0.7; c.Lt('goods', 'gloss', [x + Math.cos(g) * r * 0.42, y + Math.sin(g) * r * 0.42, z + 0.0056 + v * 0.03], Z, [[0, Math.min(0.03, r * 0.5)], [0.008, Math.min(0.031, r * 0.5)]], dim(k, 0.9 + 0.1 * (t % 2)), 10); } c.Lt('glass.jar', 'glass', [x, y, z - 0.0004], Z, [[0, r * 0.8], [0.012, r], [h * 0.72, r], [h * 0.84, r * 0.7]], lin(0xdcebee), 18, { as: { joint: true, solid: false } }); c.Lt('lid', 'aluminum', [x, y, z + h * 0.84 - 0.0008], Z, [[0, r * 0.76], [0.022, r * 0.76], [0.026, r * 0.6]], steel, 18); }
          continue;
        }
        const g = tray(c, a, b, e, f, z, s.goods === 'sembei' ? 'aluminum' : c.look === 'smoke' ? 'gloss' : 'pine', s.goods === 'sembei' ? steel : c.look === 'smoke' ? black : lin(0xdcc090)); lay(c, s.goods, a + 0.012, b - 0.012, e + 0.012, f - 0.012, g, i < 2 ? 0.215 : tall - 0.004, id); card(c, (a + b) / 2, e - 0.022, z, id);
      }
      B('stand.rail', sp, x0, x1, y1 - 0.018, y1 - 0.0005, zz[2] - 0.0005, H, dk, 0.003);
      return done({ clearance: { front: 0.85, back: 0, side: 0 }, wall: true });
    },
    shelf(c, s) {
      const { x0, x1, y0, y1, W, H, C, B, sp, hi } = c, wd = C.wood, dk = dim(wd, 0.78), t = 0.026, zs = H - 0.19, lo = 0.52, nr = 3, st = (zs - lo) / nr, a = x0 + t - 0.0005, b = x1 - t + 0.0005, big = s.goods === 'tea';
      for (const x of [x0, x1 - t]) B('side', sp, x, x + t, y0 + 0.01, y1, 0, zs + 0.0005, wd, 0.002); B('back', sp, a, b, y1 - 0.016, y1 - 0.002, 0.04, zs, dk); B('top', sp, x0, x1, y0, y1, zs, zs + 0.028, wd, 0.004); plaque(c, s.goods, 0, y0 + 0.03, y0 + 0.052, Math.min(1.1, W * 0.78), zs + 0.0276, H);
      // (under them drawers, small ones for tea, else a pair of sliding doors)
      B('base', sp, a, b, y0 + 0.03, y1 - 0.0155, 0.05, lo - 0.0245, dk); B('base.kick', 'plastic', a, b, y0 + 0.05, y1 - 0.0155, 0, 0.0505, C.base);
      if (hi) { const nx = big ? Math.max(3, Math.round(W / 0.24)) : Math.max(2, Math.round(W / 0.5)), nz = big ? 3 : 1, dw = (b - a) / nx, dh = (lo - 0.0245 - 0.06) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = a + i * dw + 0.004, q = p + dw - 0.008, z = 0.06 + j * dh + 0.003; B('drawer', sp, p, q, y0 + 0.014, y0 + 0.0304, z, z + dh - 0.006, wd, 0.002); if (big) c.Rd('drawer.ring', 'iron', [(p + q) / 2 - 0.022, y0 + 0.01, z + dh * 0.45], [(p + q) / 2 + 0.022, y0 + 0.01, z + dh * 0.45], 0.0045, black, 6); else B('drawer.grip', 'gloss', i % 2 ? p + 0.03 : q - 0.05, i % 2 ? p + 0.05 : q - 0.03, y0 + 0.0115, y0 + 0.0146, z + dh * 0.4, z + dh * 0.62, black); } }
      for (let r = 0; r < nr; r++) {
        const z = lo + r * st, top = st - 0.034, f = y1 - 0.024, e = y0 + 0.055; B('shelf', sp, a, b, y0 + (r ? 0.026 : 0.0), y1 - 0.0155, z - 0.025, z, wd, 0.002);
        if (big && r === nr - 1 && hi) { const m = Math.max(2, Math.floor((b - a) / 0.27)), w = (b - a) / m, rr = Math.min(0.115, w / 2 - 0.01, (f - e) / 2), h = Math.min(0.31, top - 0.01); for (let i = 0; i < m; i++) { const x = a + (i + 0.5) * w, y = (e + f) / 2, k = [lin(0x2e2a26), lin(0x7a2a24), lin(0x24405a)][(c.seed) % 3]; c.Lt('goods', 'gloss', [x, y, z - 0.0004], Z, [[0, rr], [h * 0.76, rr], [h * 0.8, rr * 0.8]], k, 22); c.Lt('goods', 'gloss', [x, y, z + h * 0.795], Z, [[0, rr * 0.86], [h * 0.17, rr * 0.86], [h * 0.2, rr * 0.78]], dim(k, 0.8), 22); c.flat('goods', 'paper', y - rr - 0.0004, [[x - 0.035, z + h * 0.2], [x + 0.035, z + h * 0.2], [x + 0.035, z + h * 0.62], [x - 0.035, z + h * 0.62]], C.wash); } continue; }
        const n = Math.max(2, Math.round((b - a) / 0.5)), w = (b - a - 0.02) / n; for (let i = 0; i < n; i++) { const p = a + 0.01 + i * w + 0.008; lay(c, s.goods, p, p + w - 0.016, e, f, z, top, i + r * 2 + (c.seed % 5), { gaps: true }); card(c, p + w / 2 - 0.008, y0 + 0.03, z, i + r * 3); }
      }
      return c.wall(0.85);
    },
    island(c, s) {
      const { x0, x1, y0, y1, W, D, H, C, B, sp } = c, wd = C.wood, zt = 0.62, zu = zt + 0.13, n = Math.max(2, Math.round(W / 0.5)), pw = (W - 0.04) / n, h = D / 2;
      legs(c, 'table', sp, x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, zt - 0.0295, 0.05, dim(wd, 0.85)); B('table', sp, x0, x1, y0, y1, zt - 0.03, zt, wd, 0.004); for (const y of [y0 + 0.04, y1 - 0.062]) B('table', sp, x0 + 0.0794, x1 - 0.0794, y, y + 0.022, zt - 0.11, zt - 0.0296, dim(wd, 0.85)); B('table', sp, x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, 0.16, 0.18, dim(wd, 0.85));
      // (a cloth down the middle over a step, the goods on it, a row lower on each side)
      const e = h * 0.36; B('step', sp, x0 + 0.05, x1 - 0.05, -e, e, zt - 0.0004, zu - 0.004, dim(wd, 0.8)); B('cloth', 'fabric', x0 + 0.045, x1 - 0.045, -e - 0.004, e + 0.004, zu - 0.0045, zu, C.a);
      for (let i = 0; i < n; i++) { const a = x0 + 0.02 + i * pw + 0.01, b = a + pw - 0.02; lay(c, s.goods, Math.max(a, x0 + 0.055), Math.min(b, x1 - 0.055), -e + 0.005, e - 0.005, zu, H - zu + 0.011, i + 1 + (c.seed % 5), { mix: s.goods === 'tea' }); for (const g of [-1, 1]) { const f0 = g < 0 ? y0 + 0.045 : e + 0.014, f1 = g < 0 ? -e - 0.014 : y1 - 0.02, q = tray(c, a, b, f0, f1, zt, c.look === 'smoke' ? 'gloss' : 'pine', c.look === 'smoke' ? black : lin(0xdcc090)); lay(c, s.goods, a + 0.012, b - 0.012, f0 + 0.01, f1 - 0.01, q, 0.21, i * 2 + (g > 0 ? 2 : 0) + (c.seed % 3)); if (g < 0) card(c, (a + b) / 2, y0 + 0.014, zt, i); } }
      // (a small sign standing at one end)
      return c.free(0.85);
    },
    bins(c, s) {
      const { x0, x1, y0, y1, W, H, C, B, sp, hi } = c, n = Math.max(2, Math.round(W / 0.47)), p = W / n, zt = 0.66, t = 0.02, wd = C.wood, dk = dim(wd, 0.8), KS = ['WHITE RICE', 'BROWN RICE', 'NEW RICE', 'STICKY RICE'];
      for (let i = 0; i < n; i++) {
        const a = x0 + i * p + 0.004, b = a + p - 0.008, q = (i + c.seed) % 4, k = GRAIN[[0, 1, 2, 0][q]], cx = (a + b) / 2, cy = 0.02; B('bin', sp, a + 0.01, b - 0.01, y0 + 0.012, y1 - 0.01, 0, 0.09, dk);
        for (const [u, v, e, f] of [[a, b, y0, y0 + t], [a, b, y1 - t, y1], [a, a + t, y0 + t - 0.0004, y1 - t + 0.0004], [b - t, b, y0 + t - 0.0004, y1 - t + 0.0004]]) B('bin', sp, u, v, e, f, 0.0896, zt, wd, 0.003); B('grain', 'felt', a + t - 0.0004, b - t + 0.0004, y0 + t - 0.0004, y1 - t + 0.0004, 0.0896, zt - 0.07, k); const r = Math.min(p / 2 - 0.035, 0.21); heap(c, 'grain', cx, cy, zt - 0.0704, r, 0.075, k);
        // (its name on the front, a scoop in it, the price on a stick)
        if (hi) { B('bin.band', 'iron', a - 0.001, b + 0.001, y0 - 0.0022 + 0.001, y0 + 0.006, 0.15, 0.172, black); B('label', 'paper', cx - p * 0.36, cx + p * 0.36, y0 - 0.0014, y0 + 0.003, 0.28, 0.5, white); F.flatWords(c.m, 'label', 'paper', KS[q], { o: [cx, y0 - 0.0014, 0.41], u: X, v: Z, w: [0, -1, 0] }, 0.075, q === 2 ? red : black, { mid: 1, wide: p * 0.62, d: 0.0012 }); F.flatWords(c.m, 'label', 'paper', ['420', '480', '560', '640'][q], { o: [cx, y0 - 0.0014, 0.325], u: X, v: Z, w: [0, -1, 0] }, 0.05, red, { mid: 1, wide: p * 0.5, d: 0.0012 }); }
        const sx = cx + (i % 2 ? -0.07 : 0.07), sz = zt - 0.012; if (hi) { for (const [u, v, e, f, g] of [[-0.045, 0.045, -0.1, 0.02, 0.01], [-0.045, -0.037, -0.1, 0.02, 0.05], [0.037, 0.045, -0.1, 0.02, 0.05], [-0.045, 0.045, 0.012, 0.02, 0.05]]) B('scoop', 'pine', sx + u, sx + v, cy + e, cy + f, sz, sz + g, lin(0xe0c49a)); c.Rd('scoop', 'pine', [sx, cy + 0.016, sz + 0.03], [sx, cy + 0.13, sz + 0.075], 0.011, lin(0xe0c49a), 8); }
        c.Rd('tag', 'pine', [cx, y1 - 0.05, zt - 0.084], [cx, y1 - 0.05, H - 0.02], 0.006, bamboo, 6); B('tag', 'paper', cx - 0.09, cx + 0.09, y1 - 0.0585, y1 - 0.0555, H - 0.13, H, white); c.mark('tag', y1 - 0.0585, [[cx - 0.07, cx + 0.07, H - 0.035, H - 0.02], [cx - 0.07, cx + 0.03, H - 0.062, H - 0.05]], black); if (hi) c.flat('tag', 'paper', y1 - 0.0585, c.disc(cx + 0.045, H - 0.095, 0.02), red);
      }
      return c.wall(0.85);
    },
    sacks(c) {
      const { x0, x1, y0, y1, W, D, H, C, B, hi } = c, n = Math.max(2, Math.round(W / 0.42)), z0 = 0.12, L = Math.max(3, Math.round((H - z0) / 0.15)), t = (H - z0) / L, p = W / n, K1 = lin(0xc8a878), RD = [red, lin(0x24507a), lin(0x2f6a44)][c.seed % 3];
      if (hi) { for (let i = 0; i < 3; i++) { const x = x0 + 0.01 + i * ((W - 0.1) / 2); B('pallet', 'pine', x, x + 0.08, y0 + 0.01, y1 - 0.01, 0.018, 0.1005, lin(0xb89868)); } for (let i = 0; i < 5; i++) { const y = y0 + 0.01 + i * ((D - 0.11) / 4); B('pallet', 'pine', x0, x1, y, y + 0.09, 0.1, z0, lin(0xc4a474)); if (i % 2 === 0) B('pallet', 'pine', x0, x1, y, y + 0.09, 0, 0.0185, lin(0xb89868)); } } else B('pallet', 'pine', x0, x1, y0, y1, 0, z0, lin(0xb89868));
      for (let l = 0; l < L; l++) { const top = l === L - 1, z = z0 + l * t; for (let i = 0; i < n; i++) { if (top && L > 3 && n > 2 && i === c.seed % n) continue; const a = x0 + i * p + 0.004, b = a + p - 0.008, o = ((i * 3 + l * 5 + c.seed) % 4) * 0.006, k = dim(K1, 0.92 + 0.04 * ((i + l) % 4)); B('sack', 'paper', a, b, y0 + o, y1 - 0.02 + o * 0.5, z - 0.0004 - (l ? 0.0 : 0), z + t, k, Math.min(0.045, t * 0.33)); if (hi) { const f = y0 + o, m = (a + b) / 2, zz = z + t / 2; for (const e of [-0.13, 0.13]) c.flat('sack', 'paper', f, [[m + e * p / 0.42 - 0.009, zz - t * 0.14], [m + e * p / 0.42 + 0.009, zz - t * 0.14], [m + e * p / 0.42 + 0.009, zz + t * 0.14], [m + e * p / 0.42 - 0.009, zz + t * 0.14]], RD); F.flatWords(c.m, 'sack', 'paper', 'FRESH RICE', { o: [m, f, zz], u: X, v: Z, w: [0, -1, 0] }, t * 0.3, RD, { mid: 1, wide: p * 0.4, d: 0.0012 }); } } }
      return done({ clearance: { front: 0.7, back: 0, side: 0 } });
    },
    mill(c) {
      const { x0, x1, y0, y1, H, C, B, hi } = c, g = lin(c.look === 'cedar' ? 0x7fa08c : 0xd8d2c0), w = x1 - x0, yf = y0 + 0.26, zb = H - 0.42;
      B('body', 'powder', x0 + 0.02, x1 - 0.02, yf, y1, 0.06, zb, g, 0.012); B('body.foot', 'plastic', x0 + 0.04, x1 - 0.04, yf + 0.02, y1 - 0.02, 0, 0.0605, black);
      c.Lt('hopper', 'aluminum', [0, (yf + y1) / 2, zb - 0.0005], Z, [[0, 0.07], [0.12, 0.09], [0.36, Math.min(w, y1 - yf) / 2 - 0.004], [0.416, Math.min(w, y1 - yf) / 2 - 0.002]], steel, 24); c.Lt('hopper.rice', 'felt', [0, (yf + y1) / 2, H - 0.005], Z, [[0, Math.min(w, y1 - yf) / 2 - 0.02], [0.005, Math.min(w, y1 - yf) / 2 - 0.02]], GRAIN[1], 22);
      // (the chute white rice comes down, a paper sack under it, the dial and its buttons)
      c.Rd('spout', 'aluminum', [0, yf - 0.028, 0.65], [0, yf - 0.11, 0.52], 0.05, steel, 12); B('bag', 'paper', -0.13, 0.13, y0, y0 + 0.2, 0.0, 0.42, lin(0xc8a878), 0.03); B('bag', 'felt', -0.1, 0.1, y0 + 0.03, y0 + 0.17, 0.4, 0.4235, white);
      B('panel', 'gloss', x0 + 0.06, x1 - 0.06, yf - 0.008, yf + 0.001, zb - 0.22, zb - 0.05, C.dark); if (hi) { c.Lt('panel.dial', 'gloss', [-0.09, yf - 0.0076, zb - 0.135], [0, -1, 0], [[0, 0.045], [0.006, 0.043]], white, 20); c.B('panel.dial', 'gloss', -0.092, -0.088, yf - 0.0162, yf - 0.0132, zb - 0.138, zb - 0.1, red); for (const [i, k] of [[0, 0x3a9a5a], [1, 0xc8342c]]) c.Lt('panel.button', 'gloss', [0.05 + i * 0.07, yf - 0.0076, zb - 0.135], [0, -1, 0], [[0, 0.02], [0.012, 0.018]], lin(k), 14); F.flatWords(c.m, 'body.name', 'paper', 'RICE POLISHER', { o: [0, yf, zb - 0.28], u: X, v: Z, w: [0, -1, 0] }, 0.05, C.dark, { mid: 1, wide: w * 0.7, d: 0.0012 }); }
      return c.wall(0.7);
    },
    vats(c, s) {
      const { x0, x1, y0, y1, W, H, C, B, sp, hi } = c, n = Math.max(2, Math.floor(W / 0.5)), p = W / n, r = Math.min(p / 2 - 0.008, (y1 - y0) / 2 - 0.02), zf = 0.14, zt = 0.64, WS = ['RED MISO', 'WHITE MISO', 'BARLEY MISO', 'DARK MISO'], cedar = lin(0xc49a68);
      B('floor', sp, x0, x1, y0, y1, zf - 0.03, zf, C.wood, 0.003); for (const x of [x0 + 0.03, x1 - 0.08]) B('floor', sp, x, x + 0.05, y0 + 0.03, y1 - 0.03, 0, zf - 0.0296, dim(C.wood, 0.75)); B('floor', sp, x0 + 0.0796, x1 - 0.0796, y0 + 0.03, y0 + 0.05, 0.02, zf - 0.0296, dim(C.wood, 0.75));
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * p, y = 0, q = (i + c.seed) % 4, k = MISO[[2, 1, 3, 0][q]], h = zt - zf, prof = (z, e = 0) => r * (0.86 + 0.14 * (z / h)) + e; c.Lt('vat', 'pine', [x, y, zf - 0.0004], Z, [[0, prof(0)], [h, prof(h)]], cedar, 28);
        if (hi) for (let j = 0; j < 20; j++) { const t = (j / 20) * 2 * PI + 0.05, a = [Math.cos(t), Math.sin(t)], b = [-a[1], a[0]], R0 = prof(0.03, -0.001), R1 = prof(h - 0.01, -0.001), w = 0.0022, P = (R, e, z) => [x + a[0] * R + b[0] * e, y + a[1] * R + b[1] * e, zf + z]; c.m.as('vat', 'pine', () => c.m.quad(P(R0 + 0.0022, -w, 0.02), P(R0 + 0.0022, w, 0.02), P(R1 + 0.0022, w, h - 0.01), P(R1 + 0.0022, -w, h - 0.01), [a[0], a[1], 0], dim(cedar, 0.5)), { joint: true, sharp: true, solid: false }); }
        for (const z of hi ? [0.05, 0.1, h - 0.1] : []) c.Lt('hoop', 'pine', [x, y, zf + z], Z, [[0, prof(z, 0.001)], [0.006, prof(z, 0.007)], [0.018, prof(z, 0.007)], [0.024, prof(z + 0.024, 0.001)]], bamboo, 28);
        heap(c, 'paste', x, y, zt - 0.0006, r * 0.93, hi ? 0.11 : 0.09, k); if (hi) for (const [z, f] of [[0.036, 0.83], [0.072, 0.56]]) c.Lt('paste', 'gloss', [x, y, zt + z - 0.004], Z, [[0, r * 0.93 * f * 0.99], [0.005, r * 0.93 * f * 1.03], [0.011, r * 0.93 * f * 0.9]], dim(k, 1.12), 18);
        // (a paddle stood in it, its name on a board)
        c.Rd('paddle', 'pine', [x + r * 0.3, y + 0.05, zt + 0.08], [x + r * 0.52, y + 0.13, H - 0.012], 0.013, lin(0xdcc090), 8); const cx = x - r * 0.2; B('sign', 'pine', cx - 0.085, cx + 0.085, y + 0.1, y + 0.112, zt + 0.075, H - 0.04, lin(0xe4cca0), 0.002); if (hi) F.flatWords(c.m, 'sign', 'paper', WS[q], { o: [cx, y + 0.1, H - 0.105], u: X, v: Z, w: [0, -1, 0] }, 0.045, black, { mid: 1, wide: 0.15, d: 0.0012 }); if (hi) F.flatWords(c.m, 'sign', 'paper', ['680', '720', '850', '980'][q], { o: [cx, y + 0.1, H - 0.17], u: X, v: Z, w: [0, -1, 0] }, 0.04, red, { mid: 1, wide: 0.13, d: 0.0012 });
      }
      return c.wall(0.85);
    },
    tank(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, zt = 0.82, zb = 0.5, t = 0.014, yk = y1 - 0.05, S = steel; legs(c, 'tank.leg', 'stainless', x0 + 0.02, x1 - 0.02, y0 + 0.02, yk - 0.02, zb + 0.0005, 0.035, S); B('tank.shelf', 'stainless', x0 + 0.04, x1 - 0.04, y0 + 0.04, yk - 0.04, 0.14, 0.16, S);
      B('tank', 'stainless', x0, x1, y0, yk, zb, zb + 0.02, S); for (const [a, b, e, f] of [[x0, x1, y0, y0 + t], [x0, x1, yk - t, yk], [x0, x0 + t, y0 + t - 0.0004, yk - t + 0.0004], [x1 - t, x1, y0 + t - 0.0004, yk - t + 0.0004]]) B('tank', 'stainless', a, b, e, f, zb + 0.0196, zt, S); for (const [a, b, e, f] of [[x0 - 0, x1, y0 - 0, y0 + 0.032], [x0, x1, yk - 0.03, yk - 0.0002]]) B('tank.rim', 'stainless', a, b, e, f, zt - 0.0004, zt + 0.008, S, 0.003);
      // (the blocks in the water, cut in rows; a board over one end of it, a flat ladle on that)
      const lx = x1 - W * 0.3, a = x0 + t + 0.03, b = lx - 0.03, nx = Math.max(2, Math.floor((b - a) / 0.135)), zw = zt - 0.05; B('goods.stand', 'stainless', x0 + t - 0.0004, x1 - t + 0.0004, y0 + t - 0.0004, yk - t + 0.0004, zb + 0.0196, zw - 0.095, dim(S, 0.8));
      if (hi) { const py = (yk - y0 - 2 * t - 0.05) / 3; for (let i = 0; i < nx; i++) for (let j = 0; j < 3; j++) { if ((i * 3 + j + c.seed) % 7 === 5) continue; const x = a + (i + 0.5) * ((b - a) / nx), y = y0 + t + 0.03 + (j + 0.5) * py; B('goods', 'gloss', x - 0.056, x + 0.056, y - 0.048, y + 0.048, zw - 0.0954, zw - 0.024, white, 0.005); } } else B('goods', 'gloss', a, b, y0 + t + 0.03, yk - t - 0.03, zw - 0.0954, zw - 0.024, white);
      c.box('water', 'glass', x0 + t - 0.0004, x1 - t + 0.0004, y0 + t - 0.0004, yk - t + 0.0004, zw - 0.004, zw, 0, lin(0xb8dce4), F.museumKit.HO);
      B('board', 'pine', lx, x1 - 0.02, y0 + 0.004, yk - 0.004, zt + 0.0076, zt + 0.026, lin(0xe0c8a0), 0.003); const m = (lx + x1) / 2 - 0.01; if (hi) { B('ladle', 'stainless', m - 0.06, m + 0.06, y0 + 0.08, y0 + 0.2, zt + 0.0256, zt + 0.029, S); c.Rd('ladle', 'pine', [m, y0 + 0.19, zt + 0.034], [m, yk - 0.04, zt + 0.05], 0.009, bamboo, 8); }
      B('splash', 'stainless', x0, x1, yk - 0.0004, y1, 0.42, H, S); c.Rd('tap', 'chrome', [x0 + W * 0.3, yk + 0.002, H - 0.08], [x0 + W * 0.3, yk - 0.13, H - 0.08], 0.011, steel, 10); c.Rd('tap', 'chrome', [x0 + W * 0.3, yk - 0.125, H - 0.075], [x0 + W * 0.3, yk - 0.125, H - 0.13], 0.011, steel, 10); if (hi) for (const e of [-0.08, 0.08]) c.Lt('tap', 'chrome', [x0 + W * 0.3 + e, yk + 0.001, H - 0.08], [0, -1, 0], [[0, 0.018], [0.02, 0.018], [0.028, 0.012]], steel, 12);
      if (hi) { B('sign', 'paper', x0 + W * 0.52, x1 - 0.04, yk - 0.003, yk + 0.0002, H - 0.14, H - 0.03, white); F.flatWords(c.m, 'sign', 'paper', 'TOFU', { o: [(x0 + W * 0.52 + x1 - 0.04) / 2, yk - 0.003, H - 0.085], u: X, v: Z, w: [0, -1, 0] }, 0.07, C.a, { mid: 1, wide: W * 0.36, d: 0.0012 }); }
      return c.wall(0.8);
    },
    kettle(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, S = steel, r = Math.min(0.3, (y1 - y0) / 2 - 0.03), cx = x0 + r + 0.03, zk = 0.42, zt = 0.86, tx = cx + r + 0.05;
      // (a kettle of soy milk over a gas ring)
      B('stove', 'iron', cx - r, cx + r, -r, r, 0.3, 0.34, C.iron); for (const u of [-1, 1]) for (const v of [-1, 1]) B('stove', 'iron', cx + u * (r - 0.02) - 0.018, cx + u * (r - 0.02) + 0.018, v * (r - 0.02) - 0.018, v * (r - 0.02) + 0.018, 0, 0.3005, C.iron); c.Lt('stove.ring', 'iron', [cx, 0, 0.3396], Z, [[0, r * 0.6], [0.05, r * 0.6], [0.084, r * 0.5]], C.dark, 20);
      c.Lt('kettle', 'stainless', [cx, 0, zk], Z, [[0, r * 0.45], [0.05, r * 0.86], [0.12, r * 0.97], [zt - zk - 0.012, r * 0.97], [zt - zk, r + 0.004]], S, 32); c.Lt('milk', 'gloss', [cx, 0, zt - 0.0012], Z, [[0, r * 0.93], [0.0034, r * 0.93]], white, 28); c.slab('lid', 'pine', -r * 0.94, r * 0.94, [[cx + 0.03, zt + 0.0016], [cx + r * 0.7, zt + 0.0016], [cx + r * 0.7, zt + 0.022], [cx + 0.03, zt + 0.022]], lin(0xdcc090)); if (hi) B('lid.bar', 'pine', cx + 0.05, cx + r * 0.62, -0.02, 0.02, zt + 0.0216, zt + 0.045, lin(0xc8a878)); c.Rd('paddle', 'pine', [cx - r * 0.3, 0.02, zt + 0.004], [cx - r * 0.55, 0.12, H - 0.01], 0.014, lin(0xdcc090), 8);
      // (the bench beside it: molds with holes in their sides, a cloth over one, a stone on its lid)
      const bz = 0.74; legs(c, 'table', 'stainless', tx, x1, y0 + 0.03, y1 - 0.03, bz - 0.0295, 0.035, S); B('table', 'stainless', tx, x1, y0, y1, bz - 0.03, bz, S, 0.004); B('table', 'stainless', tx + 0.02, x1 - 0.02, y0 + 0.05, y1 - 0.05, 0.2, 0.22, S);
      const mw = Math.min(0.44, x1 - tx - 0.06), mx = (tx + x1) / 2; for (const [i, y] of [[0, y0 + 0.2], [1, y1 - 0.2]]) { const z = bz - 0.0004, h = 0.14; B('mold', 'pine', mx - mw / 2, mx + mw / 2, y - 0.14, y + 0.14, z, z + h, lin(0xd8b888), 0.003); if (hi) for (let q = 0; q < 5; q++) for (const v of [0.045, 0.1]) c.flat('mold', 'gloss', y - 0.14, c.disc(mx - mw / 2 + (q + 0.5) * (mw / 5), z + v, 0.009, 0.009, 10), black); if (i) { B('mold.cloth', 'fabric', mx - mw / 2 - 0.004, mx + mw / 2 + 0.004, y - 0.144, y + 0.144, z + h - 0.017, z + h + 0.004, white, 0.003); B('mold.lid', 'pine', mx - mw / 2 + 0.03, mx + mw / 2 - 0.03, y - 0.11, y + 0.11, z + h + 0.0036, z + h + 0.024, lin(0xc8a878)); c.Lt('mold.stone', 'concrete', [mx, y, z + h + 0.0236], Z, [[0, 0.07], [0.03, 0.088], [0.07, 0.08], [0.095, 0.04]], lin(0x8a8a84), 14); } else { B('mold.block', 'gloss', mx - mw / 2 + 0.016, mx + mw / 2 - 0.016, y - 0.124, y + 0.124, z + h - 0.0004, z + h + 0.0036, white); } }
      return c.wall(0.8);
    },
    grill(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, zt = 0.8, gw = W * 0.62, a = x0 + 0.03, b = a + gw, e = y0 + 0.05, f = y1 - 0.08, br = lin(0xa8705a); legs(c, 'table', 'iron', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, zt - 0.1595, 0.04, C.iron); B('table', 'stainless', x0, x1, y0, y1, zt - 0.16, zt - 0.13, steel); B('table', 'iron', x0 + 0.04, x1 - 0.04, y0 + 0.04, y1 - 0.04, 0.18, 0.2, C.iron);
      // (a trough of firebrick, coals in it, a net over them, the crackers on that)
      const z0 = zt - 0.1304; for (const [u, v, p, q] of [[a, b, e, e + 0.05], [a, b, f - 0.05, f], [a, a + 0.05, e + 0.0496, f - 0.0496], [b - 0.05, b, e + 0.0496, f - 0.0496]]) { B('brick', 'concrete', u, v, p, q, z0, zt, br, 0.004); } if (hi) { const n = Math.round(gw / 0.2); for (let i = 1; i < n; i++) B('brick.joint', 'concrete', a + (i * gw) / n - 0.003, a + (i * gw) / n + 0.003, e - 0.0012, e + 0.0022, z0 + 0.004, zt - 0.004, lin(0xd0c4b4)); }
      B('coal', 'concrete', a + 0.0496, b - 0.0496, e + 0.0496, f - 0.0496, z0, zt - 0.075, lin(0x3a2a26)); if (hi) { const nx = Math.round((gw - 0.1) / 0.06), ny = Math.round((f - e - 0.1) / 0.06); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = a + 0.05 + (i + 0.5) * ((gw - 0.1) / nx), y = e + 0.05 + (j + 0.5) * ((f - e - 0.1) / ny), q = (i * 7 + j * 3 + c.seed) % 5; B('coal', q < 2 ? 'gloss' : 'concrete', x - 0.022, x + 0.022, y - 0.02, y + 0.018, zt - 0.0754, zt - 0.055 + q * 0.003, q < 2 ? lin(0xf0622a) : q === 2 ? lin(0x8a8078) : lin(0x2a2422), 0.006); } }
      const zn = zt + 0.004; for (const y of [e + 0.02, f - 0.02]) c.Rd('net', 'iron', [a - 0.01, y, zn], [b + 0.01, y, zn], 0.0045, C.iron, 6); const nb = c.N(Math.round(gw / 0.035), 6); for (let i = 0; i <= nb; i++) { const x = a + 0.008 + ((gw - 0.016) * i) / nb; c.Rd('net', 'iron', [x, e + 0.012, zn + 0.005], [x, f - 0.012, zn + 0.005], 0.0022, steel, 5); }
      const cx = Math.floor((gw - 0.06) / 0.105), cy = Math.floor((f - e - 0.03) / 0.105); if (hi) for (let i = 0; i < cx; i++) for (let j = 0; j < cy; j++) { if ((i + j * 2 + c.seed) % 6 === 5) continue; const x = a + 0.03 + (i + 0.5) * ((gw - 0.06) / cx), y = e + 0.015 + (j + 0.5) * ((f - e - 0.03) / cy), k = CRACK[[1, 0, 1, 2, 3][(i * 2 + j) % 5]]; c.Lt('goods', 'gloss', [x, y, zn + 0.0068], Z, [[0, 0.042], [0.006, 0.045], [0.012, 0.041]], k, 14); } else B('goods', 'gloss', a + 0.05, b - 0.05, e + 0.04, f - 0.04, zn + 0.0068, zn + 0.018, CRACK[0]);
      // (to one side the pot of soy sauce and its brush, a tray of them done, a tin for the fire)
      const tx = b + 0.03, tw = x1 - 0.02 - tx, zs = zt - 0.13, mx = tx + tw / 2; B('table.side', 'pine', tx, x1 - 0.02, e, f, zs - 0.0004, zt - 0.03, lin(0xc8a878), 0.003); c.Lt('pot', 'china', [mx, f - 0.1, zt - 0.0304], Z, [[0, 0.05], [0.03, 0.07], [0.09, 0.068], [0.1, 0.074]], lin(0x4a2a1c), 20); c.Lt('pot.sauce', 'gloss', [mx, f - 0.1, zt + 0.0674], Z, [[0, 0.064], [0.0034, 0.064]], lin(0x1e0e0a), 18); c.Rd('brush', 'pine', [mx + 0.02, f - 0.09, zt + 0.0704], [mx + 0.05, f - 0.03, H - 0.012], 0.008, bamboo, 8); const g = tray(c, tx + 0.02, x1 - 0.04, e + 0.02, f - 0.2, zt - 0.03, 'aluminum', steel); lay(c, 'sembei', tx + 0.032, x1 - 0.052, e + 0.032, f - 0.212, g, 0.2, c.seed % 4);
      return c.wall(0.8);
    },
    roaster(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, g = lin(c.look === 'cedar' ? 0x2e4a3e : 0x5a2a24), dx = x0 + 0.06, ex = x0 + W * 0.66, yc = y1 - 0.24, zc = 0.82, r = 0.2;
      for (const x of [dx, ex - 0.04]) { for (const y of [yc - 0.18, yc + 0.14]) B('stand', 'iron', x, x + 0.04, y, y + 0.04, 0, zc - 0.12, g); B('stand', 'iron', x, x + 0.04, yc - 0.1404, yc + 0.1404, 0.2, 0.24, g); } B('stand', 'iron', dx + 0.0396, ex - 0.0396, yc - 0.17, yc - 0.14, 0.2, 0.24, g); B('stand', 'iron', dx - 0.01, ex + 0.01, yc - 0.19, yc + 0.19, 0.5, 0.56, g, 0.004); if (hi) for (let i = 0; i < 4; i++) c.Lt('burner', 'iron', [dx + 0.1 + i * ((ex - dx - 0.2) / 3), yc, 0.5596], Z, [[0, 0.03], [0.02, 0.03], [0.03, 0.022]], C.dark, 12);
      // (the drum lying across it, its door at one end, the motor at the other)
      c.Lt('drum', 'stainless', [dx - 0.02, yc, zc], X, [[0, r * 0.7], [0.03, r], [ex - dx + 0.01, r], [ex - dx + 0.04, r * 0.7]], steel, 28); if (hi) for (const u of [0.08, ex - dx - 0.06]) c.Lt('drum', 'iron', [dx + u, yc, zc], X, [[0, r + 0.004], [0.022, r + 0.004]], C.iron, 28); B('motor', 'powder', ex + 0.0195, x1, yc - 0.13, yc + 0.13, 0.6, zc + 0.13, g, 0.008); B('motor.foot', 'powder', ex + 0.05, x1 - 0.03, yc - 0.1, yc + 0.1, 0, 0.6005, g); if (hi) { for (const [i, k] of [[0, 0x3a9a5a], [1, 0xc8342c]]) c.Lt('motor.button', 'gloss', [(ex + x1) / 2 - 0.02 + i * 0.07, yc - 0.1296, zc + 0.06], [0, -1, 0], [[0, 0.016], [0.01, 0.014]], lin(k), 12); }
      c.Lt('hopper', 'aluminum', [(dx + ex) / 2, yc, zc + r - 0.012], Z, [[0, 0.05], [0.08, 0.06], [H - zc - r - 0.02, 0.15], [H - zc - r + 0.007, 0.152]], steel, 22); c.Lt('leaf', 'felt', [(dx + ex) / 2, yc, H - 0.0055], Z, [[0, 0.142], [0.0055, 0.142]], lin(0x5a6a34), 20);
      // (roasted leaf in the pan before it)
      const px = (dx + ex) / 2, pr = (y1 - y0 - 0.43) / 2 - 0.004, py = y0 + pr + 0.001; c.Lt('pan', 'aluminum', [px, py, 0.46], Z, [[0, pr * 0.9], [0.01, pr * 0.92], [0.05, pr]], steel, 26); c.Lt('leaf', 'felt', [px, py, 0.5096], Z, [[0, pr * 0.95], [0.012, pr * 0.7], [0.026, pr * 0.1]], lin(0x6a4424), 22); for (let i = 0; i < 3; i++) { const t = (i * 2 * PI) / 3 + 0.5; c.Rd('pan.leg', 'iron', [px + Math.cos(t) * pr * 0.75, py + Math.sin(t) * pr * 0.75, 0.0], [px + Math.cos(t) * pr * 0.6, py + Math.sin(t) * pr * 0.6, 0.4604], 0.01, C.iron, 6); }
      return c.wall(0.75);
    },
    // (an old coffee house's cups, no two neighbors alike, each on its saucer, on two shelves; jars of beans under them.
    // It stands on the back line)
    cups(c) {
      const { x0, x1, y0, y1, H, C, B, sp, hi } = c, wd = C.wood, dk = dim(wd, 0.7), t = 0.02, a = x0 + t - 0.0005, b = x1 - t + 0.0005, zs = [0.018, 0.25, 0.25 + (H - 0.25) / 2], e = y0 + 0.012, yb = y1 - 0.014, ym = (e + yb) / 2;
      for (const x of [x0, x1 - t]) B('side', sp, x, x + t, y0, y1, 0, H - 0.0215, wd, 0.002);
      B('top', sp, x0 - 0.0, x1, y0, y1, H - 0.022, H, wd, 0.003); B('back', sp, a, b, yb, y1 - 0.002, 0.0, H - 0.0215, dk); zs.forEach((z, i) => B('shelf', sp, a, b, y0 + 0.004, yb + 0.0005, z - 0.018, z, wd, i ? 0.002 : 0));
      const K = [0x24405f, 0xf4efe4, 0x7a2a26, 0x3e5e46, 0xd8a83c, 0x9ab4c0, 0x2a2624, 0xc8785a].map(lin), row = (p, f) => { const n = Math.max(1, Math.floor((b - a - 0.02) / p)), w = (b - a) / n; for (let i = 0; i < n; i++) f(a + (i + 0.5) * w, i); };
      if (!hi) { B('jar', 'gloss', a + 0.03, b - 0.03, e + 0.03, yb - 0.03, zs[0] - 0.0004, zs[0] + 0.17, lin(0x4a3020)); for (const z of zs.slice(1)) B('cup', 'china', a + 0.03, b - 0.03, e + 0.04, yb - 0.04, z - 0.0004, z + 0.07, lin(0x9a8a78)); return; }
      row(0.135, (x, i) => { const r = 0.05, z = zs[0] - 0.0004; c.Lt('jar', 'gloss', [x, ym, z], Z, [[0, r * 0.94], [0.008, r], [0.115, r], [0.128, r * 0.86]], [lin(0x3a2216), lin(0x54321c), lin(0x2a1810)][i % 3], 20); c.Lt('jar.lid', 'brass', [x, ym, z + 0.1275], Z, [[0, r * 0.9], [0.018, r * 0.9], [0.022, r * 0.8]], gold, 20); c.flat('jar', 'paper', ym - r - 0.0004, [[x - 0.02, z + 0.04], [x + 0.02, z + 0.04], [x + 0.02, z + 0.08], [x - 0.02, z + 0.08]], C.wash); });
      zs.slice(1).forEach((z0, j) => row(0.142, (x, i) => {
        const k = K[(i * 3 + j * 4 + c.seed) % 8], q = (i + j + c.seed) % 3, z = z0 - 0.0004, r = [0.036, 0.04, 0.033][q], h = [0.062, 0.05, 0.072][q], g = (i + j) % 2 ? 1 : -1;
        c.Lt('saucer', 'china', [x, ym, z], Z, [[0, 0.036], [0.005, 0.044], [0.012, 0.062]], k, 22);
        c.Lt('cup', 'china', [x, ym, z + 0.0115], Z, [[0, r * 0.6], [0.006, r * 0.64], [h * 0.45, r * 0.9], [h, r]], k, 22);
        c.Lt('cup.rim', 'gloss', [x, ym, z + 0.011 + h], Z, [[0, r], [0.0035, r * 0.98]], q === 1 ? gold : white, 22); c.Lt('cup.in', 'gloss', [x, ym, z + 0.0141 + h], Z, [[0, r * 0.86], [0.0016, r * 0.86]], dim(k, 0.32), 20);
        const hx = x + g * r * 0.86, ho = x + g * (r + 0.021), lo = z + 0.0115 + h * 0.34, up = z + 0.0115 + h * 0.82; c.Rd('cup', 'china', [hx, ym, up], [ho, ym, up - 0.004], 0.0042, k, 6); c.Rd('cup', 'china', [ho, ym, up - 0.002], [ho, ym, lo + 0.008], 0.0042, k, 6); c.Rd('cup', 'china', [ho, ym, lo + 0.01], [hx - g * r * 0.1, ym, lo], 0.0042, k, 6);
      }));
    },
    steam(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, zt = 0.72, S = steel, bw = 0.4, a = x0 + 0.05, cx = a + bw / 2, wd = lin(0xd8b888); legs(c, 'table', 'stainless', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, zt - 0.0295, 0.038, S); B('table', 'stainless', x0, x1, y0, y1, zt - 0.03, zt, S, 0.004); B('table', 'stainless', x0 + 0.04, x1 - 0.04, y0 + 0.05, y1 - 0.05, 0.2, 0.22, S);
      B('stove', 'iron', a - 0.02, a + bw + 0.02, -0.22, 0.22, zt - 0.0004, zt + 0.08, C.dark, 0.006); if (hi) for (const e of [-0.1, 0.1]) c.Lt('stove.knob', 'chrome', [cx + e, -0.2196, zt + 0.04], [0, -1, 0], [[0, 0.018], [0.018, 0.015]], S, 12); c.Lt('stove.pot', 'aluminum', [cx, 0, zt + 0.0796], Z, [[0, 0.17], [0.07, 0.185]], S, 26);
      // (square cedar boxes stacked over the pot, slatted floors, a lid)
      const z1 = zt + 0.149, n = 3, h = (H - 0.03 - z1) / n; for (let i = 0; i < n; i++) { const z = z1 + i * h; B('box', 'pine', a, a + bw, -bw / 2, bw / 2, z + (i ? 0.004 : 0), z + h, wd, 0.003); if (hi) { for (const x of [a + 0.03, a + bw - 0.045]) B('box.pin', 'pine', x, x + 0.015, -bw / 2 - 0.003, -bw / 2 + 0.001, z + h * 0.2, z + h * 0.8, dim(wd, 0.7)); B('box.grip', 'pine', cx - 0.06, cx + 0.06, -bw / 2 - 0.014, -bw / 2 + 0.0006, z + h * 0.42, z + h * 0.6, dim(wd, 0.85), 0.003); } } B('box.lid', 'pine', a - 0.006, a + bw + 0.006, -bw / 2 - 0.006, bw / 2 + 0.006, H - 0.0304, H - 0.012, wd, 0.003); B('box.lid', 'pine', cx - 0.03, cx + 0.03, -bw / 2 + 0.03, bw / 2 - 0.03, H - 0.0124, H, dim(wd, 0.85));
      // (a board of them just shaped, flour on it, a rolling pin)
      const p = a + bw + 0.05, q = x1 - 0.03; B('board', 'pine', p, q, y0 + 0.03, y1 - 0.12, zt - 0.0004, zt + 0.018, wd, 0.003); lay(c, 'sweets', p + 0.02, q - 0.02, y0 + 0.05, y1 - 0.14, zt + 0.018, 0.065, [0, 2, 3][c.seed % 3]); c.Rd('pin', 'pine', [p + 0.02, y1 - 0.07, zt + 0.018], [q - 0.02, y1 - 0.07, zt + 0.018], 0.0185, dim(wd, 0.9), 12);
      return c.wall(0.75);
    },
    bench(c, s) {
      const { x0, x1, y0, y1, W, H, C, B, sp, hi } = c, zt = 0.7, wd = C.wood, dk = dim(wd, 0.82); legs(c, 'table', sp, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, zt - 0.0345, 0.055, dk); B('table', sp, x0, x1, y0, y1, zt - 0.035, zt, wd, 0.004); for (const y of [y0 + 0.03, y1 - 0.055]) B('table', sp, x0 + 0.0746, x1 - 0.0746, y, y + 0.025, zt - 0.12, zt - 0.0346, dk); B('mat', 'fabric', x0 + W * 0.3, x1 - 0.06, y0 + 0.03, y1 - 0.25, zt - 0.0004, zt + 0.004, C.wash);
      // (two shelves at its back where the work dries, a row being painted before them, pots of color, brushes in a jar)
      const e = y1 - 0.2; for (const x of [x0 + 0.02, x1 - 0.042]) B('rack', sp, x, x + 0.022, e, y1 - 0.004, zt - 0.0004, H, dk); B('rack', sp, x0 + 0.0416, x1 - 0.0416, e, y1 - 0.004, zt + 0.17, zt + 0.188, wd); lay(c, s.goods === 'crafts' ? 'crafts' : 'lacquer', x0 + 0.06, x1 - 0.06, e + 0.005, y1 - 0.01, zt + 0.188, H - zt - 0.188 + 0.02, s.goods === 'crafts' ? 2 : 0); lay(c, s.goods === 'crafts' ? 'crafts' : 'lacquer', x0 + 0.06, x1 - 0.06, e + 0.005, y1 - 0.01, zt, 0.16, s.goods === 'crafts' ? 1 : 0);
      if (hi) { lay(c, s.goods === 'crafts' ? 'crafts' : 'lacquer', x0 + W * 0.34, x1 - 0.1, y0 + 0.06, y0 + 0.2, zt + 0.004, s.goods === 'crafts' ? 0.21 : 0.09, 0); for (const [i, k] of [[0, red], [1, black], [2, gold]]) { const x = x0 + 0.07 + i * 0.085; c.Lt('pot', 'china', [x, y0 + 0.1, zt - 0.0004], Z, [[0, 0.026], [0.03, 0.036], [0.036, 0.036]], white, 16); c.Lt('pot.color', 'gloss', [x, y0 + 0.1, zt + 0.0335], Z, [[0, 0.031], [0.0034, 0.031]], k, 14); } c.Lt('pot.jar', 'china', [x0 + 0.12, y0 + 0.23, zt - 0.0004], Z, [[0, 0.036], [0.09, 0.04]], lin(0x3a5a78), 16); for (let i = 0; i < 5; i++) { const t = (i * 2 * PI) / 5, bx = x0 + 0.12 + Math.cos(t) * 0.014, by = y0 + 0.23 + Math.sin(t) * 0.014, u = [Math.cos(t) * 0.03, Math.sin(t) * 0.03, 0.12]; c.Rd('brush', 'pine', [bx, by, zt + 0.086], [bx + u[0], by + u[1], zt + 0.086 + u[2]], 0.0042, bamboo, 6); c.Rd('brush', 'felt', [bx + u[0] * 0.98, by + u[1] * 0.98, zt + 0.086 + u[2] * 0.98], [bx + u[0] * 1.24, by + u[1] * 1.24, zt + 0.086 + u[2] * 1.24], 0.0055, black, 6); } }
      return c.wall(0.75);
    },
  };
  F.family({
    id: 'tradefix', name: 'Japanese shop fixtures', kind: 'display', budget: (s) => ({ l0: KIT[s.kind].l0, l1: KIT[s.kind].l1 }),
    slots: { kind: Object.keys(KIT), goods: GOODS, look: LOOKS, finish: ['wood'], species: Object.keys(SPECIES) },
    dims: { w: (s) => KIT[s.kind].w, d: (s) => KIT[s.kind].d, h: (s) => KIT[s.kind].h }, rules: () => [], styles: { street: { kind: Object.keys(KIT).filter((k) => k !== 'cups'), goods: GOODS, look: LOOKS }, kissaten: { kind: ['cups'], goods: ['tea'], look: LOOKS } }, palette, details: (s) => DET[s.kind],
    build: (s, lod, m) => { const c = start(s, lod, m); c.s = s; c.sp = s.species; return draw[s.kind](c, s, m); },
  });
  F.JP_TRADES = GOODS;
})();
