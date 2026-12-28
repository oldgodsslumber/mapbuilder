// Single-place sets for the furniture catalog (section 14.1, family 17, part one). Three families.
// `stage`: a low bandstand with its instruments: a jazz set (upright piano, drum kit, upright bass on
// its stand, mic stands) for New Orleans, a min'yo set (sanshin on stands, a shime-daiko, floor
// cushions, a mic) for Okinawa. `hearth`: a fireplace on a wall (stone or brick, a log mantel, the
// firebox with a grate, logs and their glow, a raised hearth). `gearrack`: a ski rack with skis, a
// surfboard rack, a saddle rack with saddles, a dive-tank rack with tanks. Front toward -y.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit } = K;
  const pick = F.pick;
  const kSteel = lin(0xd8dadc), kDark = lin(0x1a1a1c), kBlack = lin(0x0e0e10);
  const sharp = { as: { sharp: true } };

  // ---- stage -------------------------------------------------------------------------------------
  const SK = { jazz: { w: [3.6, 4.4], d: [2.0, 2.6], h: [0.3, 0.45] }, minyo: { w: [2.6, 3.4], d: [1.6, 2.0], h: [0.2, 0.35] } };
  F.family({
    id: 'stage', name: 'Bandstand', kind: 'stage',
    budget: (s) => ({ l0: { jazz: 16000, minyo: 8000 }[s.kind], l1: { jazz: 900, minyo: 600 }[s.kind] }),
    slots: { kind: Object.keys(SK), deck: ['wood', 'carpet'] },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h },
    rules: (s) => (s.kind === 'minyo' && s.deck === 'carpet' ? ['a min\'yo stage is wood'] : []),
    styles: { neworleans: { kind: ['jazz'], deck: ['wood', 'carpet'] }, okinawa: { kind: ['minyo'], deck: ['wood'] } },
    palette(s, r) { return { wood: F.STAIN[pick(['walnut', 'espresso', 'honey', 'natural'], r)], carpet: pick([0x6a1e2a, 0x1e2a4a, 0x2a2a2c], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return s.kind === 'jazz' ? ['deck', 'skirt', 'piano', 'piano.keys', 'drum', 'drum.cymbal', 'bass', 'mic'] : ['deck', 'skirt', 'sanshin', 'sanshin.stand', 'taiko', 'cushion', 'mic'];
    },
    build: (s, lod, m) => buildStage(s, lod, m),
  });

  function buildStage(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood), kDeck = s.deck === 'carpet' ? lin(s.colors.carpet) : kW;
    const probes = [{ name: 'deck', x: x0 + 0.3, y: yf + 0.08, range: SK[s.kind].h }];
    // the platform: a skirt round a frame, the deck on top
    box('skirt', 'fabric', x0, x1, yf, yb, 0, H - 0.03, N(0.006, 0), kBlack);
    box('deck', s.deck === 'carpet' ? 'fabric' : 'oak', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, H - 0.034, H, N(0.008, 0), kDeck);
    // a mic stand: a tripod foot (a disc), the pole, the boom and the mic
    const mic = (id, x, y, hgt) => {
      lathe(id, 'iron', [x, y, H - 0.002], [0, 0, 1], [[0, 0.13], [0.012, 0.13], [0.02, 0.02]], N(16, 6), kDark);
      rod(id + '.pole', 'chrome', [x, y, H + 0.015], [x, y, H + hgt], 0.01, kSteel, { n: N(8, 4) });
      rod(id + '.boom', 'chrome', [x, y, H + hgt - 0.01], [x, y - 0.18, H + hgt + 0.06], 0.007, kSteel, { n: 6 }); { lathe(id + '.head', 'iron', [x, y - 0.17, H + hgt + 0.055], [0, -1, 0.35], [[0, 0.014], [0.05, 0.02], [0.08, 0.024], [0.1, 0.012]], 10, kDark); }
    };
    if (s.kind === 'jazz') {
      // the upright piano at the back left, its keyboard facing the band
      const px0 = x0 + 0.15, px1 = px0 + 1.3, py1 = yb - 0.05, py0 = py1 - 0.6, kP = lin(0x14100e);
      box('piano', 'gloss', px0, px1, py0 + 0.2, py1, H - 0.004, H + 1.25, N(0.01, 0), kP);
      box('piano.bed', 'gloss', px0, px1, py0, py0 + 0.204, H + 0.62, H + 0.74, N(0.006, 0), kP);
      box('piano.keys', 'plastic', px0 + 0.1, px1 - 0.1, py0 + 0.02, py0 + 0.2, H + 0.738, H + 0.76, 0, lin(0xf4f0e4), sharp);
      for (const [x, j] of [[px0 + 0.04, 0], [px1 - 0.04, 1]]) box('piano.leg.' + j, 'gloss', x - 0.03, x + 0.03, py0 + 0.02, py0 + 0.08, H - 0.004, H + 0.62, N(0.006, 0), kP);
      box('piano.bench', 'gloss', px0 + 0.4, px1 - 0.4, py0 - 0.45, py0 - 0.12, H + 0.44, H + 0.5, N(0.008, 0), kP);
      for (const [x, y, j] of [[px0 + 0.43, py0 - 0.42, 0], [px1 - 0.43, py0 - 0.42, 1], [px1 - 0.43, py0 - 0.15, 2], [px0 + 0.43, py0 - 0.15, 3]]) box('piano.bench.leg.' + j, 'gloss', x - 0.02, x + 0.02, y - 0.02, y + 0.02, H - 0.004, H + 0.444, N(0.004, 0), kP);
      // the drum kit at the back right: bass drum on its side, snare, toms, two cymbals, a stool
      const dx = x1 - 0.9, dy = yb - 0.7, kShell = lin(pick([0xa82a2a, 0x1a1a1c, 0x2a4a8a, 0xd8d4cc], F.rng(s.colors.seed | 0)));
      lathe('drum', 'gloss', [dx - 0.2, dy + 0.2, H + 0.28], [1, 0, 0], [[0, 0.27], [0.4, 0.27]], N(24, 8), kShell);
      for (const [x, j] of [[dx - 0.12, 0], [dx + 0.12, 1]]) box('drum.spur.' + j, 'chrome', x - 0.01, x + 0.01, dy + 0.06, dy + 0.1, H - 0.004, H + 0.05, 0, kSteel, sharp);
      const stand = (id, x, y, top) => { lathe(id + '.foot', 'iron', [x, y, H - 0.002], [0, 0, 1], [[0, 0.16], [0.01, 0.16], [0.02, 0.02]], N(12, 6), kDark); rod(id + '.pole', 'chrome', [x, y, H + 0.015], [x, y, H + top], 0.009, kSteel, { n: N(8, 4) }); };
      stand('drum.snare', dx + 0.35, dy - 0.3, 0.6);
      lathe('drum.snare', 'gloss', [dx + 0.35, dy - 0.3, H + 0.6], [0, 0, 1], [[0, 0.18], [0.14, 0.18]], N(20, 8), kShell);
      stand('drum.floortom', dx + 0.55, dy + 0.1, 0.36);
      lathe('drum.floortom', 'gloss', [dx + 0.55, dy + 0.1, H + 0.36], [0, 0, 1], [[0, 0.2], [0.36, 0.2]], N(20, 8), kShell);
      for (const [x, y, z, j] of [[dx - 0.5, dy - 0.1, 1.0, 0], [dx + 0.65, dy - 0.25, 1.15, 1]]) {
        stand('drum.cymbal.' + j, x, y, z);
        lathe('drum.cymbal.' + j, 'brass', [x, y, H + z - 0.004], [0, 0, 1], [[0, 0.22], [0.006, 0.2], [0.02, 0.03]], N(20, 8), lin(0xc8a24a));
      }
      stand('drum.stool', dx + 0.1, dy - 0.6, 0.48);
      lathe('drum.stool', 'vinyl', [dx + 0.1, dy - 0.6, H + 0.48], [0, 0, 1], [[0, 0.16], [0.06, 0.17], [0.08, 0.12]], N(16, 6), kBlack);
      // the upright bass leaning on its stand at center back
      const bx = px1 + 0.4, by = yb - 0.4, kB = lin(0x8a4a1e);
      lathe('bass.stand', 'iron', [bx, by, H - 0.002], [0, 0, 1], [[0, 0.16], [0.01, 0.16], [0.02, 0.03]], N(12, 6), kDark);
      lathe('bass', 'oak', [bx, by, H + 0.12], [0, 0.1, 1], [[0, 0.06], [0.06, 0.26], [0.32, 0.3], [0.5, 0.2], [0.62, 0.22], [0.9, 0.3], [1.08, 0.2], [1.14, 0.05]], N(20, 8), kB);
      rod('bass.peg', 'iron', [bx, by, H + 0.015], [bx, by + 0.02, H + 0.13], 0.006, kDark, { n: 4 });
      rod('bass.neck', 'oak', add([bx, by, H + 0.12], scl(unit([0, 0.1, 1]), 1.13)), add([bx, by, H + 0.12], scl(unit([0, 0.1, 1]), 1.75)), 0.025, kDark, { n: N(8, 4) });
      mic('mic.0', -0.2, yf + 0.4, 1.45);
      mic('mic.1', 0.4, yf + 0.5, 1.4);
    } else {
      // min'yo: floor cushions in a row, a sanshin on a stand by each, a shime-daiko on its frame,
      // a low mic at the front
      const Wr = W - 0.55, n = Math.max(2, Math.min(4, Math.floor(Wr / 0.8))), kC = lin(pick([0x6a2a3a, 0x2a3a5a, 0x8a6a3a], F.rng((s.colors.seed | 0) + 1)));
      for (let i = 0; i < n; i++) {
        const cx = x0 + (Wr * (i + 0.5)) / n, cy = 0.1;
        box('cushion.' + i, 'fabric', cx - 0.28, cx + 0.28, cy - 0.3, cy + 0.3, H - 0.004, H + 0.07, N(0.03, 0), kC);
        // the sanshin: a small round body on its long neck, leaning back on a stand
        const sx = cx + 0.36, sy = cy + 0.15, kS = lin(0x1a1a1c);
        lathe('sanshin.stand.' + i, 'oak', [sx, sy + 0.05, H - 0.002], [0, 0, 1], [[0, 0.09], [0.012, 0.09], [0.02, 0.03]], N(12, 6), kDark);
        const ax = unit([0, 0.25, 1]), base = [sx, sy, H + 0.02];
        lathe('sanshin.' + i, 'gloss', base, ax, [[0, 0.03], [0.02, 0.09], [0.1, 0.1], [0.16, 0.08], [0.18, 0.03]], N(12, 6), kS);
        rod('sanshin.' + i + '.neck', 'gloss', add(base, scl(ax, 0.17)), add(base, scl(ax, 0.78)), 0.014, kS, { n: N(6, 4) });
      }
      const tx = x1 - 0.3, ty = yb - 0.25;
      for (const [dx, dy, j] of [[-0.18, -0.18, 0], [0.18, -0.18, 1], [0.18, 0.18, 2], [-0.18, 0.18, 3]]) rod('taiko.leg.' + j, 'oak', [tx + dx * 0.8, ty + dy * 0.8, H - 0.002], [tx + dx * 0.6, ty + dy * 0.6, H + 0.535], 0.015, kW, { n: N(6, 4) });
      lathe('taiko', 'oak', [tx, ty, H + 0.52], [0, 0, 1], [[0, 0.2], [0.02, 0.2], [0.04, 0.18], [0.14, 0.18], [0.16, 0.2], [0.18, 0.2]], N(20, 8), lin(0x8a2a1e));
      mic('mic.0', 0, yf + 0.3, 0.9);
    }
    return { probes, surfaces: [{ rect: [x0 + 0.2, yf + 0.03, x1 - 0.2, yf + 0.14], z: H }], mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 } };
  }

  // ---- hearth ------------------------------------------------------------------------------------
  const HK = { stone: { w: [1.6, 2.4], d: [0.55, 0.7], h: [2.2, 2.6] }, brick: { w: [1.4, 2.0], d: [0.5, 0.6], h: [1.2, 1.5] } };
  F.family({
    id: 'hearth', name: 'Hearth', kind: 'hearth',
    budget: (s) => ({ l0: 6000, l1: 300 }),
    slots: { kind: Object.keys(HK), mantel: ['log', 'beam'] },
    dims: { w: (s) => HK[s.kind].w, d: (s) => HK[s.kind].d, h: (s) => HK[s.kind].h },
    rules: () => [],
    styles: { lodge: { kind: ['stone'], mantel: ['log', 'beam'] }, tavern: { kind: ['brick', 'stone'], mantel: ['beam'] } },
    palette(s, r) { return { stone: pick(s.kind === 'brick' ? [0x8a3a2a, 0x9a5a3a, 0x7a2e22] : [0x8a8478, 0x6a645a, 0x9a8a72], r), wood: F.STAIN[pick(['walnut', 'honey', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details: () => ['chimney', 'firebox', 'hearth', 'mantel', 'grate', 'log', 'glow'],
    build: (s, lod, m) => buildHearth(s, lod, m),
  });

  function buildHearth(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng((s.colors.seed | 0) + 3);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(s.colors.stone), kW = lin(s.colors.wood), mat = 'granite';
    const fw = Math.min(0.9, W * 0.5), fh = 0.75, hz = 0.2, fy = yf + 0.16, wall = { as: { wall: true } };
    // the chimney breast in three pieces round the firebox opening, the firebox's dark back
    box('chimney.l', mat, x0, -fw / 2, fy, yb, 0, H, N(0.02, 0), kS, wall);
    box('chimney.r', mat, fw / 2, x1, fy, yb, 0, H, N(0.02, 0), kS, wall);
    box('chimney.top', mat, -fw / 2 - 0.004, fw / 2 + 0.004, fy, yb, hz + fh, H, N(0.02, 0), kS, wall);
    box('firebox', 'iron', -fw / 2 - 0.002, fw / 2 + 0.002, yb - 0.08, yb, 0, hz + fh + 0.002, 0, kBlack, { as: { wall: true, sharp: true } });
    box('firebox.floor', 'iron', -fw / 2 - 0.002, fw / 2 + 0.002, fy + 0.01, yb - 0.076, 0, hz, 0, kDark, sharp);
    // the raised hearth slab in front, the mantel over the opening
    box('hearth', mat, x0 - 0.05, x1 + 0.05, yf, fy + 0.015, 0, hz, N(0.015, 0), kS.map((v) => v * 0.85));
    const mz = hz + fh + 0.18;
    if (s.mantel === 'log') {
      rod('mantel', 'pine', [x0 + 0.04, fy - 0.075, mz], [x1 - 0.04, fy - 0.075, mz], 0.09, lin(0xb8844a), { n: N(14, 6) });
    } else box('mantel', 'oak', x0 + 0.02, x1 - 0.02, fy - 0.18, fy + 0.015, mz - 0.1, mz + 0.06, N(0.01, 0), kW);
    // the grate, the logs on it, the glow under them
    const gy = (fy + yb - 0.08) / 2;
    box('grate', 'iron', -fw / 2 + 0.12, fw / 2 - 0.12, gy - 0.12, gy + 0.12, hz - 0.002, hz + 0.06, N(0.004, 0), kDark);
    box('glow', 'screen', -fw / 2 + 0.16, fw / 2 - 0.16, gy - 0.09, gy + 0.09, hz + 0.058, hz + 0.075, 0, lin(0xff7a2a), sharp);
    for (let i = 0; i < N(3, 1); i++) rod('log.' + i, 'pine', [-fw / 2 + 0.14, gy - 0.06 + i * 0.06, hz + 0.1 + (i === 1 ? 0.05 : 0)], [fw / 2 - 0.14, gy - 0.04 + i * 0.05, hz + 0.1 + (i === 1 ? 0.05 : 0)], 0.04, lin(0x5a3a22), { n: N(8, 6) });
    return { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: HK[s.kind].h }], surfaces: [s.mantel === 'log' ? { rect: [x0 + 0.1, fy - 0.085, x1 - 0.1, fy - 0.065], z: mz + 0.087 } : { rect: [x0 + 0.1, fy - 0.15, x1 - 0.1, fy - 0.02], z: mz + 0.06 }], clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // ---- gear racks --------------------------------------------------------------------------------
  const GK = { ski: { w: [1.2, 2.4], d: [0.3, 0.4], h: [1.8, 2.0] }, surf: { w: [1.0, 1.6], d: [0.6, 0.7], h: [1.6, 1.9] }, saddle: { w: [1.0, 1.8], d: [0.7, 0.8], h: [1.2, 1.4] }, dive: { w: [1.0, 1.8], d: [0.35, 0.45], h: [0.9, 1.1] } };
  F.family({
    id: 'gearrack', name: 'Gear racks', kind: 'storage',
    budget: (s) => ({ l0: { ski: 9000, surf: 6000, saddle: 22000, dive: 6000 }[s.kind], l1: { ski: 500, surf: 400, saddle: 500, dive: 400 }[s.kind] }),
    slots: { kind: Object.keys(GK) },
    dims: { w: (s) => GK[s.kind].w, d: (s) => GK[s.kind].d, h: (s) => GK[s.kind].h },
    rules: () => [],
    styles: { mountain: { kind: ['ski'] }, beach: { kind: ['surf', 'dive'] }, western: { kind: ['saddle'] } },
    palette(s, r) { return { wood: F.STAIN[pick(['honey', 'walnut', 'natural', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details: (s) => ({ ski: ['frame', 'rail', 'ski'], surf: ['frame', 'arm', 'board'], saddle: ['frame', 'arm', 'saddle'], dive: ['frame', 'rail', 'tank'] })[s.kind],
    build: (s, lod, m) => buildGear(s, lod, m),
  });

  function buildGear(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 7);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood);
    const probes = [{ name: 'height', size: 'h', value: H, range: GK[s.kind].h }];
    const BRIGHT = [0xd82a2a, 0x2a6ad8, 0xf0c83a, 0x2aa86a, 0xf08a2a, 0xe8e8e8, 0x1a1a1a, 0xb84ad8];
    // the frame: two end posts on feet, rails between them
    const posts = (pw = 0.06) => { for (const [x, j] of [[x0 + pw / 2, 0], [x1 - pw / 2, 1]]) { box('frame.' + j, 'oak', x - pw / 2, x + pw / 2, -0.03, 0.03, 0.03, H, N(0.006, 0), kW); box('frame.' + j + '.foot', 'oak', x - 0.05, x + 0.05, yf, yb, 0, 0.034, N(0.006, 0), kW); } };
    switch (s.kind) {
      case 'ski': {
        // skis standing in pairs, tips up, leaning back on a top rail; a bottom rail at their tails
        posts();
        box('rail.top', 'oak', x0 + 0.056, x1 - 0.056, 0.03, 0.08, H - 0.12, H - 0.06, N(0.006, 0), kW);
        box('rail.bottom', 'oak', x0 + 0.056, x1 - 0.056, yf + 0.03, yf + 0.08, 0.03, 0.1, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.2) / 0.2));
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.1 + ((W - 0.2) * (i + 0.5)) / n, k = lin(pick(BRIGHT, R)), len = Math.min(H - 0.06, 1.55 + R() * 0.25);
          for (const [dx, q] of [[-0.045, 0], [0.045, 1]]) {
            if (!hi && q) continue;
            const A = [cx + dx, yf + 0.09, 0.034], B = [cx + dx, 0.03 - 0.012, 0.034 + len];
            tslab('ski.' + i + '.' + q, 'plastic', cx + dx - (hi ? 0.04 : 0.085), cx + dx + 0.04, A, B, 0.02, k);
          }
        }
        break;
      }
      case 'surf': {
        // boards on edge between pairs of padded arms off the frame's back rail
        posts();
        box('frame.rail', 'oak', x0 + 0.056, x1 - 0.056, -0.03, 0.03, H - 0.08, H - 0.02, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.14) / 0.16)), len = Math.min(H - 0.08, 1.8) ;
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.07 + ((W - 0.14) * (i + 0.5)) / n, k = lin(pick(BRIGHT, R));
          box('arm.' + i, 'oak', cx - 0.02, cx + 0.02, -0.03, 0.03, H - 0.25, H - 0.08 + 0.004, N(0.004, 0), kW);
          // the board: a long rounded plate standing on its rail on the feet's level
          m.as('board.' + i, 'gloss', () => F.slab(m, { o: [cx + 0.045, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, hi ? F.densify(K.rrect(Math.min(0.27, D / 2 - 0.02), len / 2 - 0.02, 0.2, 4).map(([u, v]) => [u, v + len / 2]), 0.25) : [[-D / 2 + 0.03, 0.034], [D / 2 - 0.03, 0.034], [D / 2 - 0.03, len], [-D / 2 + 0.03, len]], -0.03, 0.03, hi ? 0.012 : 0, k, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
          if (i === n - 1) continue;
        }
        break;
      }
      case 'saddle': {
        // saddles on arms out of a wall-like back frame, two rows; blankets under them
        posts(0.08);
        box('frame.rail', 'oak', x0 + 0.076, x1 - 0.076, yb - 0.1, yb - 0.04, 0.03, H, N(0.006, 0), kW);
        const n = Math.max(1, Math.floor((W - 0.16) / 0.62)), rows = [0.55, 1.05].filter((z) => z < H - 0.1);
        rows.forEach((z, r) => {
          for (let i = 0; i < n; i++) {
            const cx = x0 + 0.08 + ((W - 0.16) * (i + 0.5)) / n, id = r + '.' + i, kL = lin(pick([0x8a4a22, 0x6a3a1e, 0xa86a32, 0x3a2418], R));
            if (hi) box('arm.' + id, 'oak', cx - 0.03, cx + 0.03, yf + 0.1, yb - 0.096, z - 0.05, z, N(0.006, 0), kW);
            const kB = lin(pick([0x8a1e1e, 0x1e3a6a, 0xd8a83a], R)), nm = 'saddle.' + id, y0 = yf + 0.1, y1 = yb - 0.13;
            if (!hi) { box(nm, 'leather', cx - 0.235, cx + 0.235, y0, yb - 0.098, z - 0.2, z + 0.195, 0, kL); continue; }
            // (a stock saddle over a folded blanket: the blanket and the skirts bent down both sides of the arm, the seat
            // dipping between the swell with its horn and the cantle, a fender and a stirrup hung each side)
            const arch = (a) => z - 0.002 - 0.2 * Math.pow(Math.abs(a), 2.1), pad = (n2, mat, k, ya, yz, hw, lift, th, nu, wave) => F.skin(m, n2, mat, nu, 28, (u, v) => { const t = v * 2, up = t < 1, a = up ? -1 + 2 * t : 3 - 2 * t, e = Math.min(1, u * nu, (1 - u) * nu) * Math.min(1, (1 - Math.abs(a)) * 14 + 0.35), q = Math.max(0, Math.min(1, (u - 1 / nu) / (1 - 2 / nu))); return [cx + a * hw, ya + (yz - ya) * q + (wave || 0) * a * a * (0.5 - q) * 2, arch(a * hw / 0.24) + lift + (up ? th * (0.5 + 0.5 * e) : th * (0.5 - 0.5 * e))]; }, k, { wrap: true, as: { solid: false } });
            pad(nm, 'fabric', (u) => { const b = Math.floor(u * 12); return b === 1 || b === 10 ? lin(0xece4d0) : b === 3 || b === 8 ? lin(0x2a2622) : kB; }, y0, y1, 0.235, 0, 0.012, 12);
            pad(nm, 'leather', kL, y0 + 0.04, y1 - 0.02, 0.2, 0.013, 0.012, 8, 0.035);
            const ya = y0 + 0.07, yl = y1 - 0.05 - ya, gs = (t, c, w) => Math.exp(-((t - c) / w) * ((t - c) / w)), top = (t) => 0.05 + 0.085 * gs(t, 0.1, 0.11) + 0.1 * gs(t, 0.93, 0.13), hw = (t) => 0.085 + 0.06 * Math.min(1, Math.max(0, t - 0.15) / 0.5) - 0.035 * gs(t, 0.32, 0.12);
            F.skin(m, nm, 'leather', 18, 20, (u, v) => { const t = Math.max(0, Math.min(1, (u - 1 / 18) / (16 / 18))), e = Math.min(1, u * 18, (1 - u) * 18), a = v * 2 * Math.PI, x = Math.cos(a), q = Math.sin(a), w = hw(t) * (0.86 + 0.14 * e), b = arch(x * w / 0.24) + 0.018; return [cx + x * w, ya + yl * t + (t > 0.8 ? 0.03 * (t - 0.8) * 5 * (1 - x * x) : 0), b + (q > 0 ? (0.004 + (top(t) - 0.004) * e) * Math.pow(q, 0.55) : 0)]; }, (u) => (u > 0.3 && u < 0.8 ? kL.map((c) => c * 0.72) : kL), { wrap: true, flip: true, as: { solid: false } });
            lathe(nm, 'leather', [cx, ya + yl * 0.1, z + 0.13], K.unit([0, -0.2, 1]), [[0, 0.024], [0.03, 0.016], [0.06, 0.0135], [0.064, 0.028], [0.07, 0.031], [0.077, 0.028], [0.079, 0.012]], 16, kL);
            for (const sx of [-1, 1]) {
              const ys = ya + yl * 0.42, f = [[0.13, 0.0, 0.6], [0.19, 0.0, 1], [0.225, -0.012, 1.25], [0.243, -0.016, 1.1], [0.247, -0.016, 0.5]], zt = (x) => arch(x / 0.24) + 0.032;
              m.as(nm, 'leather', () => K.sweepPath(m, f.map(([x]) => [cx + sx * x, ys, zt(x)]), K.circle(1, 8).map(([a, b]) => [a * 0.045, b * 0.004]), kL.map((c) => c * 0.85), [0, 1, 0], { scale: f.map((q) => q[2]) }), { joint: true });
              const xs = cx + sx * 0.247, zs = zt(0.247) + 0.004; m.as(nm, 'oak', () => K.sweepPath(m, [[-0.012, 0], [-0.045, -0.035], [-0.055, -0.085], [-0.045, -0.1], [0.045, -0.1], [0.055, -0.085], [0.045, -0.035], [0.012, 0]].map(([a, b]) => [xs, ys + a, zs + b]), K.circle(1, 8).map(([a, b]) => [a * 0.016, b * 0.0055]), lin(0xa8763e), [1, 0, 0], { closed: true }), { joint: true });
            }
          }
        });
        break;
      }
      default: {
        // dive tanks standing in a row behind a strap rail, valves on top
        posts();
        box('rail', 'oak', x0 + 0.056, x1 - 0.056, -0.03, 0.03, H - 0.3, H - 0.24, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.14) / 0.2));
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.07 + ((W - 0.14) * (i + 0.5)) / n, k = lin(pick([0xf0c83a, 0xd8dadc, 0x2a6ad8, 0xf0eee8], R)), th = Math.min(H - 0.12, 0.66);
          lathe('tank.' + i, 'gloss', [cx, 0.11, 0.0], [0, 0, 1], [[0, 0.06], [0.02, 0.085], [th - 0.06, 0.085], [th, 0.03]], N(16, 6), k);
          if (hi) { rod('tank.' + i + '.valve', 'chrome', [cx, 0.11, th - 0.004], [cx, 0.11, th + 0.06], 0.014, kSteel, { n: 8 }); lathe('tank.' + i + '.knob', 'plastic', [cx, 0.11, th + 0.055], [0, 0, 1], [[0, 0.022], [0.02, 0.022]], 8, kDark); }
        }
        break;
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }
})();
