// A school's maker space and its server room, two families.
// `makerfix`: printers (3D printers in a row on a bench), laser (a laser cutter, its smoke pipe going up), solder (an
// electronics bench), robots (a field for small robots, a low wall round it), table (a big table on wheels, work in hand
// on it), bins (a rack of parts bins).
// `serverfix`: racks (server cabinets side by side), battery (what keeps them going when the power fails), cooler (the
// room's own air conditioner), patch (the board where the building's cables end), tray (cables under the ceiling).
// Looks, the school's colors (js/furnish-school.js): makermaple, makernavy, makerforest, makerscarlet. Front toward -y,
// back at +y. No words: lines stand for writing. Loads after js/furnish-basement.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const F = G.MB.furnish, { LK, famOf, kind, dim, lin, X, Y, Z, NY, PI } = F.museumKit, { done } = F.shopKit, L4 = ['makermaple', 'makernavy', 'makerforest', 'makerscarlet'];
  Object.assign(LK, {
    makermaple: { a: 0x7a2430, b: 0xd8a838, panel: 0x5c2a32, ink: 0xf4ead8, base: 0x34302e, wash: 0xe0d6c2 },
    makernavy: { a: 0x24406a, b: 0xc8ccd0, panel: 0x34486a, ink: 0xf2f4f5, base: 0x2c3238, wash: 0xd8dce0 },
    makerforest: { a: 0x2a5a40, b: 0xe0c060, panel: 0x36584a, ink: 0xf0ecd8, base: 0x2c3230, wash: 0xd8dccc },
    makerscarlet: { a: 0xa82c2c, b: 0x8a9096, panel: 0x5a2c2c, ink: 0xf2f0ec, base: 0x2a2c30, wash: 0xdcdad6 },
  });
  const HUES = [0xd8622a, 0x2f7ab8, 0x3f9a58, 0xe0b030, 0x8a4a9a, 0xd8d8d4].map(lin), GREEN = lin(0x4ae07a), AMBER = lin(0xffb040), BLUE = lin(0x5ab8ff);
  // a bench: a wood top on a steel frame, a shelf low between its legs
  const bench = (c, zt) => { const { x0, x1, y0, y1, B, C, bm } = c; B('bench', bm, x0, x1, y0, y1, zt - 0.045, zt, C.wood, 0.006); for (const x of [x0 + 0.03, x1 - 0.08]) for (const y of [y0 + 0.04, y1 - 0.09]) B('bench.leg', 'powder', x, x + 0.05, y, y + 0.05, 0, zt - 0.0446, C.base); B('bench.shelf', 'powder', x0 + 0.0796, x1 - 0.0796, y0 + 0.06, y1 - 0.06, 0.2, 0.225, C.base); };

  famOf('makerfix', 'Maker space', L4, {
    printers: kind([1.5, 2.8], [0.7, 0.78], [1.44, 1.54], 26000, 2200), laser: kind([1.3, 1.7], [0.86, 0.98], [2.0, 2.3], 7000, 700), solder: kind([1.5, 2.6], [0.7, 0.78], [1.5, 1.6], 24000, 2000), robots: kind([2.0, 2.8], [1.8, 2.6], [0.38, 0.46], 16000, 1500), table: kind([1.7, 2.3], [0.9, 1.2], [1.1, 1.2], 14000, 1300), bins: kind([0.9, 2.0], [0.36, 0.42], [1.8, 2.0], 26000, 2600),
  }, {
    printers: ['bench', 'printer', 'spool'], laser: ['case', 'lid', 'duct'], solder: ['bench', 'scope', 'iron'], robots: ['field', 'robot'], table: ['top', 'leg', 'work'], bins: ['frame', 'bin'],
  }, {
    printers(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, seed } = c, zt = 0.9, n = Math.max(2, Math.floor((W - 0.1) / 0.56)), p = W / n, pw = 0.42, ph = 0.46; bench(c, zt);
      for (let i = 0; i < n; i++) {
        const m = x0 + (i + 0.5) * p, a = m - pw / 2, b = m + pw / 2, f = y0 + 0.1, k = y0 + 0.52, k0 = HUES[(i * 2 + seed) % 6], z = zt - 0.0004; B('printer', 'plastic', a, b, f, k, z, z + 0.08, C.dark, 0.008);
        for (const x of [a, b - 0.03]) for (const y of [f, k - 0.03]) B('printer', 'aluminum', x, x + 0.03, y, y + 0.03, z + 0.0796, z + ph - 0.04, C.steel); B('printer', 'plastic', a, b, f, k, z + ph - 0.0404, z + ph, C.a, 0.008);
        B('printer.bed', 'iron', a + 0.05, b - 0.05, f + 0.05, k - 0.05, z + 0.0796, z + 0.1, C.steel);
        // (what it is making, partway up)
        const h = [0.1, 0.14, 0.06, 0.15][(i + seed) % 4], kd = (i + seed) % 3; if (kd === 0) c.Lt('print', 'plastic', [m, (f + k) / 2, z + 0.0996], Z, hi ? [[0, 0.05], [h * 0.3, 0.075], [h * 0.7, 0.055], [h, 0.065]] : [[0, 0.06], [h, 0.06]], k0, hi ? 18 : 8); else if (kd === 1) { B('print', 'plastic', m - 0.08, m + 0.08, (f + k) / 2 - 0.05, (f + k) / 2 + 0.05, z + 0.0996, z + 0.1 + h * 0.5, k0, 0.006); B('print', 'plastic', m - 0.05, m + 0.05, (f + k) / 2 - 0.03, (f + k) / 2 + 0.03, z + 0.0992 + h * 0.5, z + 0.1 + h, k0, 0.006); } else c.Lt('print', 'plastic', [m, (f + k) / 2, z + 0.0996], Z, [[0, 0.075], [h, 0.02]], k0, hi ? 6 : 5);
        B('printer.rail', 'aluminum', a + 0.0296, b - 0.0296, k - 0.028, k - 0.008, z + 0.32, z + 0.34, C.steel); if (hi) { B('printer.head', 'plastic', m - 0.03, m + 0.03, (f + k) / 2 - 0.03, k - 0.0276, z + 0.29, z + 0.37, C.dark, 0.006); c.Lt('printer.head', 'brass', [m, (f + k) / 2, z + 0.262], Z, [[0, 0.003], [0.0284, 0.012]], C.brass, 8); B('printer.face', 'lamp', m - 0.05, m + 0.05, f - 0.0026, f + 0.0006, z + 0.025, z + 0.058, BLUE); }
        // (its spool on the back)
        c.Lt('spool', 'plastic', [m - 0.035, k + 0.095, z + ph - 0.09], X, [[0, 0.085], [0.006, 0.085]], C.dark, hi ? 20 : 8); c.Lt('spool', 'plastic', [m - 0.0294, k + 0.095, z + ph - 0.09], X, [[0, 0.065], [0.0588, 0.065]], k0, hi ? 20 : 8); c.Lt('spool', 'plastic', [m + 0.029, k + 0.095, z + ph - 0.09], X, [[0, 0.085], [0.006, 0.085]], C.dark, hi ? 20 : 8); B('spool.arm', 'aluminum', m - 0.02, m + 0.02, k - 0.0004, k + 0.05, z + ph - 0.11, z + ph - 0.09, C.steel);
      }
      B('board', 'powder', x0, x1, y1 - 0.018, y1, zt - 0.03, H, C.a, 0.003); if (hi) for (let i = 0; i < n * 2; i++) { const x = x0 + ((i + 0.5) * W) / (n * 2); c.Rd('tool', 'chrome', [x, y1 - 0.0176, H - 0.05], [x, y1 - 0.05, H - 0.05], 0.004, C.steel, 6); }
      // (rolls of plastic on the shelf under)
      for (let i = 0; i < (hi ? Math.floor((W - 0.3) / 0.24) : 3); i++) { const x = x0 + 0.24 + i * 0.24; c.Lt('spool', 'plastic', [x, (y0 + y1) / 2, 0.2246], Z, [[0, 0.09], [0.07, 0.09]], HUES[(i + seed) % 6], hi ? 20 : 8); } return c.wall(0.9);
    },
    laser(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c, zt = 0.92, yb = y1 - 0.14; B('case.foot', 'powder', x0 + 0.06, x1 - 0.06, y0 + 0.08, yb - 0.04, 0, 0.0905, C.dark); B('case', 'powder', x0, x1, y0 + 0.04, yb, 0.09, zt, C.white, 0.012); B('case.band', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.034, y0 + 0.0405, zt - 0.16, zt - 0.05, C.a);
      // (the lid, its dark glass)
      B('lid', 'powder', x0 + 0.02, x1 - 0.34, y0 + 0.07, yb - 0.02, zt - 0.0004, zt + 0.12, C.a, 0.02); B('lid.glass', 'gloss', x0 + 0.1, x1 - 0.42, y0 + 0.13, yb - 0.1, zt + 0.1196, zt + 0.124, lin(0x2a3a34)); c.Rd('lid.grip', 'chrome', [x0 + 0.3, y0 + 0.05, zt + 0.06], [x1 - 0.62, y0 + 0.05, zt + 0.06], 0.009, C.steel, 8); for (const x of [x0 + 0.31, x1 - 0.63]) c.Rd('lid.grip', 'chrome', [x, y0 + 0.05, zt + 0.06], [x, y0 + 0.0705, zt + 0.06], 0.007, C.steel, 6);
      // (the panel, the stop button, the doors)
      B('panel', 'plastic', x1 - 0.3, x1 - 0.04, y0 + 0.08, y0 + 0.4, zt - 0.0004, zt + 0.05, C.dark, 0.008); B('panel.face', 'lamp', x1 - 0.27, x1 - 0.13, y0 + 0.16, y0 + 0.3, zt + 0.0496, zt + 0.053, BLUE); c.Lt('panel.stop', 'plastic', [x1 - 0.085, y0 + 0.2, zt + 0.0496], Z, [[0, 0.024], [0.02, 0.028], [0.03, 0.02]], lin(0xd02a20), hi ? 14 : 6); if (hi) { for (const g of [-1, 1]) B('case.door', 'powder', g < 0 ? x0 + 0.05 : 0.004, g < 0 ? -0.004 : x1 - 0.05, y0 + 0.03, y0 + 0.0405, 0.14, zt - 0.2, C.wash, 0.004); for (const g of [-1, 1]) B('case.pull', 'chrome', g * 0.05 - 0.006, g * 0.05 + 0.006, y0 + 0.018, y0 + 0.0304, 0.42, 0.56, C.steel, 0.003); }
      // (the smoke pipe up its back)
      const px = x0 + 0.3; c.Lt('duct', 'aluminum', [px, y1 - 0.075, 0.3], Z, [[0, 0.075], [H - 0.3, 0.075]], C.steel, hi ? 18 : 8); if (hi) for (let z = 0.4; z < H - 0.05; z += 0.12) c.Lt('duct', 'aluminum', [px, y1 - 0.075, z], Z, [[0, 0.0752], [0.01, 0.0775], [0.02, 0.0752]].map(([a, b]) => [a, Math.min(b, 0.075)]), C.steel, 18); void W; return c.wall(0.9);
    },
    solder(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, seed } = c, zt = 0.86, n = Math.max(1, Math.round(W / 1.2)), p = W / n; bench(c, zt); for (const x of [x0 + 0.02, x1 - 0.05]) B('riser', 'powder', x, x + 0.03, y1 - 0.06, y1 - 0.02, zt - 0.0004, H, C.base); B('riser', 'powder', x0 + 0.02, x1 - 0.02, y1 - 0.28, y1 - 0.0204, zt + 0.36, zt + 0.385, C.a); B('riser', 'powder', x0 + 0.02, x1 - 0.02, y1 - 0.06, y1 - 0.02, H - 0.05, H - 0.0006, C.a);
      B('mat', 'rubber', x0 + 0.06, x1 - 0.06, y0 + 0.03, y1 - 0.32, zt - 0.0004, zt + 0.004, lin(0x3a5a7a));
      for (let i = 0; i < n; i++) {
        const m = x0 + (i + 0.5) * p, z = zt + 0.0036, s = m + 0.32, y = y1 - 0.16;
        // (an oscilloscope on the riser, small drawers beside it)
        const q = zt + 0.3846; B('scope', 'plastic', m - 0.42, m - 0.1, y - 0.07, y + 0.08, q, q + 0.17, C.wash, 0.008); B('scope.face', 'gloss', m - 0.4, m - 0.22, y - 0.0735, y - 0.0696, q + 0.03, q + 0.15, lin(0x16241c)); if (hi) { for (let j = 0; j < 9; j++) { const u = m - 0.39 + j * 0.0178, v = Math.sin(j * 1.4 + i) * 0.035; B('scope.wave', 'lamp', u, u + 0.0176, y - 0.0765, y - 0.0731, q + 0.088 + v, q + 0.094 + v, GREEN); } for (let j = 0; j < 4; j++) c.Lt('scope.knob', 'plastic', [m - 0.18 + (j % 2) * 0.045, y - 0.0696, q + 0.06 + (j >> 1) * 0.055], NY, [[0, 0.013], [0.014, 0.011]], C.dark, 10); }
        B('drawers', 'plastic', m - 0.04, m + 0.44, y - 0.06, y + 0.08, q, q + 0.21, C.base); if (hi) for (let r = 0; r < 4; r++) for (let j = 0; j < 6; j++) B('drawers.bin', 'plastic', m - 0.032 + j * 0.078, m + 0.038 + j * 0.078, y - 0.0705, y - 0.0596, q + 0.01 + r * 0.05, q + 0.052 + r * 0.05, HUES[(r * 2 + j + seed) % 6], 0.003);
        // (the iron in its stand, a circuit board, a roll of solder, the meter)
        B('iron.box', 'plastic', s - 0.08, s + 0.06, y0 + 0.24, y0 + 0.36, z, z + 0.1, C.a, 0.008); if (hi) { B('iron.box', 'lamp', s - 0.05, s, y0 + 0.2375, y0 + 0.2406, z + 0.05, z + 0.078, AMBER); c.Lt('iron', 'chrome', [s - 0.15, y0 + 0.26, z], Z, [[0, 0.035], [0.012, 0.035]], C.steel, 14); c.Lt('iron', 'chrome', [s - 0.15, y0 + 0.26, z + 0.0116], Z, [[0, 0.012], [0.1, 0.022]], C.steel, 12); c.Lt('iron', 'plastic', [s - 0.15, y0 + 0.26, z + 0.09], Z, [[0, 0.009], [0.02, 0.012], [0.12, 0.011], [0.13, 0.006]], C.dark, 10); }
        for (let j = 0; j < 2; j++) { const a = m - 0.28 + j * 0.22; B('circuit', 'plastic', a, a + 0.16, y0 + 0.1 + j * 0.04, y0 + 0.21 + j * 0.04, z, z + 0.008, lin([0x1f6a3a, 0x24508a][j])); if (hi) for (let t = 0; t < 5; t++) B('circuit.chip', 'plastic', a + 0.012 + (t % 3) * 0.048, a + 0.046 + (t % 3) * 0.048, y0 + 0.115 + j * 0.04 + (t > 2 ? 0.045 : 0), y0 + 0.14 + j * 0.04 + (t > 2 ? 0.045 : 0), z + 0.0076, z + 0.016, t === 1 ? C.steel : C.dark); }
        if (hi) { B('meter', 'plastic', m - 0.45, m - 0.36, y0 + 0.1, y0 + 0.26, z, z + 0.035, lin(0xe0b030), 0.008); B('meter', 'gloss', m - 0.44, m - 0.37, y0 + 0.2, y0 + 0.245, z + 0.0346, z + 0.038, lin(0x9aa890)); c.Lt('meter', 'plastic', [m - 0.405, y0 + 0.15, z + 0.0346], Z, [[0, 0.02], [0.008, 0.018]], C.dark, 12); }
      } return c.wall(0.85);
    },
    robots(c) {
      const { x0, x1, y0, y1, W, D, H, C, B, hi, seed } = c; B('field', 'rubber', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0, 0.02, lin(0x6a7076)); for (const [a, b, e, f] of [[x0, x1, y0, y0 + 0.03], [x0, x1, y1 - 0.03, y1], [x0, x0 + 0.03, y0 + 0.0296, y1 - 0.0296], [x1 - 0.03, x1, y0 + 0.0296, y1 - 0.0296]]) { B('field.wall', 'aluminum', a, b, e, f, 0, 0.3, C.steel); B('field.wall', 'plastic', a, b, e, f, 0.2996, 0.33, C.a); }
      for (const [a, b, e, f, k] of [[-0.02, 0.02, y0 + 0.03, y1 - 0.03, C.white], [x0 + 0.03, x0 + 0.5, y0 + 0.5, y0 + 0.53, HUES[0]], [x1 - 0.5, x1 - 0.03, y1 - 0.53, y1 - 0.5, HUES[1]]]) B('field.line', 'paper', a, b, e, f, 0.0186, 0.023, k); c.Lt('goal', 'plastic', [0, 0, 0.0228], Z, [[0, 0.16], [0.03, 0.15]], C.a, hi ? 24 : 8); c.Lt('goal', 'aluminum', [0, 0, 0.0524], Z, [[0, 0.02], [H - 0.0524, 0.02]], C.steel, hi ? 12 : 5);
      // (blocks and balls to push about)
      for (let i = 0; i < (hi ? 9 : 4); i++) { const t = i * 2.4 + seed, r = 0.34 + 0.055 * i, x = Math.cos(t) * Math.min(W / 2 - 0.16, r + 0.1), y = Math.sin(t) * Math.min(D / 2 - 0.16, r); if (Math.abs(x) < 0.09) continue; if (i % 2) B('block', 'plastic', x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0.0196, 0.11, HUES[i % 6], 0.008); else c.Lt('block', 'rubber', [x, y, 0.0196], Z, hi ? [[0, 0.018], [0.02, 0.043], [0.045, 0.05], [0.07, 0.043], [0.09, 0.018]] : [[0, 0.04], [0.09, 0.04]], HUES[i % 6], hi ? 14 : 5); }
      // (the robots: a chassis on four wheels, an arm, its lights)
      for (const [i, g] of [[0, -1], [1, 1]]) { const x = g * (W / 2 - 0.3), y = -g * (D / 2 - 0.3), k = HUES[i], z = 0.0196; for (const a of [-1, 1]) for (const b of [-1, 1]) if (!hi) B('robot', 'rubber', x + a * 0.12 - 0.02, x + a * 0.12 + 0.02, y + b * 0.09 - 0.045, y + b * 0.09 + 0.045, z, z + 0.09, C.dark); else c.Lt('robot', 'rubber', [x + a * 0.12 - 0.02, y + b * 0.09, z + 0.045], X, [[0, 0.045], [0.04, 0.045]], C.dark, hi ? 16 : 6); B('robot', 'aluminum', x - 0.115, x + 0.115, y - 0.15, y + 0.15, z + 0.04, z + 0.09, C.steel, 0.006); B('robot', 'plastic', x - 0.08, x + 0.08, y - 0.1, y + 0.1, z + 0.0896, z + 0.15, k, 0.01); B('robot', 'aluminum', x - 0.015, x + 0.015, y - 0.02, y + 0.01, z + 0.1496, z + 0.27, C.steel); B('robot', 'aluminum', x - 0.012, x + 0.012, y - g * 0.08 - 0.1, y - g * 0.08 + 0.1, z + 0.2696, z + 0.29, C.steel); if (hi) { B('robot', 'plastic', x - 0.05, x + 0.05, y - g * 0.18 - 0.012, y - g * 0.18 + 0.012, z + 0.25, z + 0.3, C.dark, 0.004); for (const e of [-1, 1]) B('robot', 'lamp', x + e * 0.05 - 0.012, x + e * 0.05 + 0.012, y - 0.103, y - 0.0996, z + 0.11, z + 0.128, i ? BLUE : GREEN); } }
      return done({ clearance: { front: 0.6, back: 0.4, side: 0.4 } });
    },
    table(c) {
      const { x0, x1, y0, y1, W, D, H, C, B, hi, seed, bm } = c, zt = 0.92; B('top', bm, x0, x1, y0, y1, zt - 0.05, zt, C.wood, 0.008); for (const x of [x0 + 0.08, x1 - 0.14]) for (const y of [y0 + 0.08, y1 - 0.14]) { B('leg', 'powder', x, x + 0.06, y, y + 0.06, 0.066, zt - 0.0496, C.a); c.Lt('leg.wheel', 'rubber', [x + 0.012, y + 0.03, 0.042], X, [[0, 0.042], [0.036, 0.042]], C.dark, hi ? 14 : 6); B('leg.wheel', 'rubber', x + 0.0145, x + 0.0455, y + 0.015, y + 0.045, 0, 0.04, C.dark); } for (const y of [y0 + 0.095, y1 - 0.125]) B('leg', 'powder', x0 + 0.1396, x1 - 0.1396, y, y + 0.03, 0.2, 0.24, C.a);
      const z = zt - 0.0004; B('mat', 'rubber', x0 + 0.14, x0 + 0.74, y0 + 0.08, y0 + 0.5, z, z + 0.004, lin(0x2f6a50)); if (hi) for (let i = 1; i < 6; i++) B('mat.line', 'paper', x0 + 0.14 + i * 0.1, x0 + 0.143 + i * 0.1, y0 + 0.09, y0 + 0.49, z + 0.0036, z + 0.0072, C.wash);
      // (a bridge of sticks, a cardboard tower, glue, scissors, a jar of pens)
      const b0 = x1 - 0.86, b1 = x1 - 0.14, by = y1 - 0.24, k = lin(0xd8b880); if (!hi) B('work', 'oak', b0, b1, by - 0.066, by + 0.066, z, z + 0.172, k); else for (const e of [-0.06, 0.06]) { for (const h of [0, 0.16]) B('work', 'oak', b0, b1, by + e - 0.006, by + e + 0.006, z + h, z + h + 0.012, k); const n = hi ? 6 : 2; for (let i = 0; i <= n; i++) { const x = b0 + 0.006 + ((b1 - b0 - 0.012) * i) / n; B('work', 'oak', x - 0.006, x + 0.006, by + e - 0.005, by + e + 0.005, z + 0.0116, z + 0.1604, k); } } if (hi) B('work', 'oak', b0 + 0.02, b1 - 0.02, by - 0.0544, by + 0.0544, z + 0.002, z + 0.01, dim(k, 0.9));
      B('tower', 'carton', x0 + 0.24, x0 + 0.44, y1 - 0.36, y1 - 0.16, z, z + 0.14, lin(0xc8a070)); if (H - zt > 0.15) B('tower', 'carton', x0 + 0.28, x0 + 0.4, y1 - 0.32, y1 - 0.2, z + 0.1396, H, lin(0xb88f60)); if (hi) { c.Lt('jar', 'glass', [0.06, 0, z], Z, [[0, 0.04], [0.1, 0.042]], C.wash, 16); for (let i = 0; i < 5; i++) c.Rd('pen', 'plastic', [0.06 + Math.cos(i * 1.26) * 0.018, Math.sin(i * 1.26) * 0.018, z + 0.086], [0.06 + Math.cos(i * 1.26) * 0.03, Math.sin(i * 1.26) * 0.03, z + 0.16], 0.004, HUES[i], 6); for (let i = 0; i < 3; i++) B('paper', 'paper', x0 + 0.2 + i * 0.16, x0 + 0.32 + i * 0.16, y0 + 0.16 + i * 0.05, y0 + 0.3 + i * 0.05, z + 0.0048, z + 0.0095, HUES[(i + seed) % 6]); c.Lt('tape', 'plastic', [x1 - 0.3, y0 + 0.2, z], Z, [[0, 0.05], [0.024, 0.05]], lin(0xd8b060), 18); } void W; void D;
      return done({ clearance: { front: 0.8, back: 0.8, side: 0.6 } });
    },
    bins(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, seed } = c, rows = 6, n = Math.max(3, Math.round((W - 0.06) / 0.2)), p = (W - 0.08) / n, rh = (H - 0.14) / rows; for (const x of [x0, x1 - 0.03]) B('frame', 'powder', x, x + 0.03, y0, y1, 0, H, C.base); B('frame', 'powder', x0 + 0.0296, x1 - 0.0296, y1 - 0.02, y1, 0.08, H, C.panel); for (let r = 0; r <= rows; r++) B('frame.shelf', 'powder', x0 + 0.0296, x1 - 0.0296, y0 + 0.02, y1 - 0.0196, 0.08 + r * rh, 0.095 + r * rh, C.base);
      if (!hi) { for (let r = 0; r < rows; r++) B('bin', 'plastic', x0 + 0.05, x1 - 0.05, y0 + 0.03, y1 - 0.06, 0.0946 + r * rh, 0.09 + r * rh + rh * 0.6, HUES[(r + seed) % 6]); return c.wall(0.8); }
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const a = x0 + 0.044 + i * p, b = a + p - 0.008, z = 0.0946 + r * rh, h = rh * 0.6, k = HUES[(r + seed) % 6]; B('bin', 'plastic', a, b, y0 + 0.03, y1 - 0.05, z, z + h * 0.8, dim(k, 0.85), 0.004); B('bin', 'plastic', a, b, y0 + 0.012, y0 + 0.0304, z + 0.01, z + h, k, 0.004); B('bin.card', 'paper', a + 0.03, b - 0.03, y0 + 0.0088, y0 + 0.0124, z + h * 0.35, z + h * 0.7, C.white); if ((i + r) % 3) B('bin.parts', 'chrome', a + 0.02, b - 0.02, y0 + 0.06, y1 - 0.08, z + h * 0.8 - 0.0004, z + h * 0.8 + 0.02, [C.steel, C.brass, C.dark][(i + r) % 3], 0.006); }
      return c.wall(0.8);
    },
  });

  famOf('serverfix', 'Server room', L4, {
    racks: kind([0.62, 3.2], [0.95, 1.05], [2.0, 2.1], 40000, 3400), battery: kind([0.6, 1.0], [0.76, 0.86], [1.6, 1.9], 5000, 500), cooler: kind([0.9, 1.5], [0.7, 0.8], [1.95, 2.05], 6000, 600), patch: kind([0.9, 2.0], [0.2, 0.26], [1.3, 1.5], 22000, 2200), tray: kind([1.4, 6.0], [0.3, 0.36], [0.3, 0.36], 12000, 1100),
  }, {
    racks: ['cabinet', 'unit', 'light'], battery: ['case', 'face'], cooler: ['case', 'grille'], patch: ['board', 'panel', 'cable'], tray: ['tray', 'cable'],
  }, {
    racks(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, seed } = c, n = Math.max(1, Math.round(W / 0.62)), p = W / n;
      for (let i = 0; i < n; i++) {
        const a = x0 + i * p, b = a + p, q = i === n - 1 ? 0 : 0.0; B('cabinet', 'powder', a + 0.002, b - 0.002 - q, y0 + 0.12, y1, 0.05, H - 0.0006, C.dark); for (const x of [a + 0.002, b - 0.047]) B('cabinet', 'powder', x, x + 0.045, y0 + 0.02, y0 + 0.1204, 0.05, H - 0.0006, C.base); B('cabinet', 'powder', a + 0.0466, b - 0.0466, y0 + 0.02, y0 + 0.1204, H - 0.06, H, C.base); B('cabinet', 'powder', a + 0.0466, b - 0.0466, y0 + 0.02, y0 + 0.1204, 0.05, 0.11, C.base); B('cabinet.foot', 'rubber', a + 0.05, b - 0.05, y0 + 0.08, y1 - 0.05, 0, 0.0505, C.dark);
        // (what is in it, front by front: flat servers, disk boxes, switches with their cables, blank plates)
        let z = 0.12, j = 0; const u0 = a + 0.05, u1 = b - 0.05, uw = u1 - u0; while (z < H - 0.14) {
          const t = (j * 5 + i * 3 + seed) % 7, h = Math.min(H - 0.07 - z, t < 3 ? 0.044 : t < 5 ? 0.088 : t === 5 ? 0.044 : 0.13), fr = y0 + (t === 5 ? 0.05 : 0.045), k = t === 6 ? C.dark : t < 3 ? lin(0x3c4248) : t < 5 ? lin(0x9aa0a6) : C.a; if (hi || h > 0.08) B('unit', 'powder', u0, u1, fr, y0 + 0.1204, z, z + h - 0.004, k);
          if (hi) { if (t < 3) { B('light', 'lamp', u0 + 0.02, u0 + 0.032, fr - 0.003, fr + 0.0004, z + 0.014, z + 0.026, GREEN); B('light', 'lamp', u0 + 0.042, u0 + 0.054, fr - 0.003, fr + 0.0004, z + 0.014, z + 0.026, j % 3 ? GREEN : AMBER); B('unit.vent', 'iron', u0 + 0.12, u1 - 0.03, fr - 0.003, fr + 0.0004, z + 0.01, z + 0.03, C.dark); } else if (t < 5) { const m = 8, dw = (uw - 0.04) / m; for (let d = 0; d < m; d++) { B('unit.disk', 'plastic', u0 + 0.02 + d * dw, u0 + 0.014 + (d + 1) * dw, fr - 0.006, fr + 0.0004, z + 0.008, z + h - 0.012, C.dark); B('light', 'lamp', u0 + 0.026 + d * dw, u0 + 0.034 + d * dw, fr - 0.009, fr - 0.0056, z + 0.014, z + 0.022, (d + j) % 5 ? BLUE : AMBER); } } else if (t === 5) for (let d = 0; d < 6; d++) { const x = u0 + 0.05 + (d * (uw - 0.1)) / 5; c.Sw('unit.cable', 'rubber', [[x, fr + 0.002, z + 0.02], [x, fr - 0.022, z + 0.012], [x + 0.012, fr - 0.026, z - 0.03], [x + 0.02, fr - 0.018, z - 0.07]], 0.004, HUES[(d + i) % 6], null, 5); } }
          z += h; j++; }
      } void x1; return done({ clearance: { front: 0.95, back: 0.6, side: 0 } });
    },
    battery(c) {
      const { x0, x1, y0, y1, H, C, B, hi } = c; B('case.foot', 'iron', x0 + 0.04, x1 - 0.04, y0 + 0.06, y1 - 0.04, 0, 0.0605, C.dark); B('case', 'powder', x0, x1, y0 + 0.02, y1, 0.06, H, C.base, 0.01); B('case.door', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.01, y0 + 0.0205, 0.1, H - 0.42, C.dark, 0.003); B('face', 'gloss', -0.12, 0.12, y0 + 0.012, y0 + 0.0205, H - 0.32, H - 0.16, C.dark); B('face.screen', 'lamp', -0.1, 0.1, y0 + 0.0085, y0 + 0.0124, H - 0.3, H - 0.18, lin(0x9ad0e8)); B('face.band', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.014, y0 + 0.0205, H - 0.09, H - 0.05, C.a);
      if (hi) { for (let i = 0; i < 12; i++) B('case.slot', 'iron', x0 + 0.08, x1 - 0.08, y0 + 0.0065, y0 + 0.0104, 0.18 + i * 0.045, 0.198 + i * 0.045, C.steel); for (let i = 0; i < 4; i++) B('face.bar', 'lamp', -0.085 + i * 0.044, -0.05 + i * 0.044, y0 + 0.0055, y0 + 0.0089, H - 0.255, H - 0.215, GREEN); } return c.wall(0.9);
    },
    cooler(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi } = c; B('case.foot', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.06, y1 - 0.03, 0, 0.1005, C.dark); B('case', 'powder', x0, x1, y0 + 0.02, y1, 0.1, H, C.wash, 0.012); B('grille', 'iron', x0 + 0.08, x1 - 0.08, y0 + 0.014, y0 + 0.0205, H - 0.5, H - 0.1, C.dark); for (let i = 0; i < (hi ? 11 : 3); i++) { const z = H - 0.485 + (i * 0.37) / (hi ? 10 : 2); B('grille', 'aluminum', x0 + 0.08, x1 - 0.08, y0 + 0.004, y0 + 0.0144, z - 0.007, z + 0.007, C.steel); }
      const n = W > 1.15 ? 2 : 1; for (let i = 0; i < n; i++) B('case.door', 'powder', x0 + 0.04 + (i * (W - 0.08)) / n + 0.004, x0 + 0.04 + ((i + 1) * (W - 0.08)) / n - 0.004, y0 + 0.01, y0 + 0.0205, 0.16, H - 0.74, C.wash, 0.004); B('face', 'gloss', -0.09, 0.09, y0 + 0.014, y0 + 0.0205, H - 0.68, H - 0.57, C.dark); B('face.screen', 'lamp', -0.07, 0.07, y0 + 0.0105, y0 + 0.0144, H - 0.66, H - 0.59, BLUE); if (hi) for (let i = 0; i < n; i++) B('case.pull', 'chrome', x0 + 0.04 + ((i + 0.5) * (W - 0.08)) / n - 0.05, x0 + 0.04 + ((i + 0.5) * (W - 0.08)) / n + 0.05, y0 + 0.0, y0 + 0.0104, H - 0.82, H - 0.8, C.steel, 0.003); return c.wall(0.9);
    },
    patch(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, bm } = c, n = Math.max(1, Math.round(W / 0.62)), p = W / n, yb = y1 - 0.02; B('board', bm, x0, x1, yb, y1, 0, H, C.wood); for (let i = 0; i < n; i++) { const a = x0 + i * p + 0.05, b = x0 + (i + 1) * p - 0.05; for (let r = 0; r < 3; r++) { const z = 0.3 + r * 0.26; B('panel', 'powder', a, b, yb - 0.05, yb + 0.0004, z, z + 0.09, C.dark, 0.003); if (!hi) continue; for (let j = 0; j < 12; j++) { const x = a + 0.02 + ((b - a - 0.04) * (j + 0.5)) / 12; B('panel.port', 'plastic', x - 0.007, x + 0.007, yb - 0.0535, yb - 0.0496, z + 0.05, z + 0.066, C.wash); if ((j + r + i) % 3) c.Sw('cable', 'rubber', [[x, yb - 0.051, z + 0.03], [x, yb - 0.1, z + 0.015], [x + 0.006, yb - 0.12 - (j % 3) * 0.012, z - 0.05], [x + 0.01, yb - 0.07, z - 0.11]], 0.0038, HUES[(j + r) % 6], null, 5); } } B('box', 'powder', a, b, yb - 0.14, yb + 0.0004, H - 0.34, H - 0.1, i % 2 ? C.a : C.wash, 0.006); if (hi) { B('box.light', 'lamp', a + 0.04, a + 0.055, yb - 0.143, yb - 0.1396, H - 0.16, H - 0.145, GREEN); B('box.light', 'lamp', a + 0.07, a + 0.085, yb - 0.143, yb - 0.1396, H - 0.16, H - 0.145, AMBER); } }
      for (const x of [x0 + 0.02, x1 - 0.02]) c.Lt('cable', 'rubber', [x, yb - 0.018, 0.02], Z, [[0, 0.0175], [H - 0.04, 0.0175]], lin(0x2f5a9a), hi ? 10 : 5); void y0; return c.wall(0.9);
    },
    // (its top against the ceiling: the hangers)
    tray(c) {
      const { x0, x1, y0, y1, W, H, C, B, hi, seed } = c; for (const y of [y0, y1 - 0.02]) B('tray', 'aluminum', x0, x1, y, y + 0.02, 0, 0.09, C.steel); const n = Math.max(2, Math.round(W / (hi ? 0.3 : 1.5))); for (let i = 0; i < n; i++) { const x = x0 + 0.06 + ((W - 0.12) * i) / (n - 1); B('tray', 'aluminum', x - 0.015, x + 0.015, y0 + 0.0196, y1 - 0.0196, 0.004, 0.02, C.steel); } const k = Math.max(2, Math.round(W / 1.8) + 1); for (let i = 0; i < k; i++) { const x = x0 + 0.1 + ((W - 0.2) * i) / (k - 1); for (const y of [y0 + 0.004, y1 - 0.016]) B('hanger', 'iron', x - 0.006, x + 0.006, y, y + 0.012, 0.0896, H, C.iron); }
      const m = hi ? 9 : 2, sp = (y1 - y0 - 0.08) / m; for (let i = 0; i < m; i++) { const r = Math.min(0.017, sp / 2 - 0.001); c.Rd('cable', 'rubber', [x0, y0 + 0.04 + (i + 0.5) * sp, 0.0196 + r], [x1, y0 + 0.04 + (i + 0.5) * sp, 0.0196 + r], r, HUES[(i * 2 + seed) % 6], hi ? 7 : 4); } return done({ wall: true, mount: 'ceiling', clearance: { front: 0, back: 0, side: 0 } });
    },
  });
  void Y; void PI;
})();
