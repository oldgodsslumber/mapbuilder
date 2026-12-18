// Arcade machines for the furniture catalog (section 14.1, family 16, FURNITURE_GUIDE.md 6.10). One
// family, `arcade`: the upright cabinet (shaped sides, the screen leaning back in its recess, a lit
// marquee, a control panel, the coin door), the Japanese sit-down candy cabinet, the driving cabinet
// with its seat, the crane game, pinball, the purikura photo booth, the medal pusher, the jukebox and
// the rhythm (dance) game. Art is shapes and colors, never a real title. The player stands at -y.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross } = K;
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];

  const AK = {
    upright: { w: [0.62, 0.7], d: [0.78, 0.9], h: [1.78, 1.9] },
    candy: { w: [0.74, 0.8], d: [0.95, 1.05], h: [1.4, 1.5] },
    driving: { w: [0.9, 1.05], d: [1.75, 1.95], h: [1.9, 2.05] },
    crane: { w: [0.8, 1.0], d: [0.8, 0.95], h: [1.9, 2.05] },
    pinball: { w: [0.7, 0.75], d: [1.35, 1.45], h: [1.85, 1.95] },
    purikura: { w: [1.6, 2.0], d: [1.4, 1.7], h: [2.1, 2.25] },
    pusher: { w: [1.2, 2.0], d: [1.0, 1.15], h: [1.8, 2.0] },
    jukebox: { w: [0.85, 0.95], d: [0.6, 0.7], h: [1.4, 1.55] },
    rhythm: { w: [1.8, 2.1], d: [2.0, 2.3], h: [2.1, 2.25] },
  };
  const ART = [0xd83a3a, 0x3a7ad8, 0xf0c83a, 0x3ac87a, 0xb84ad8, 0xf08a2a, 0x1e1e20, 0xf0eee8];
  const GLOW = [0xff4a6a, 0x4ad8ff, 0xffd84a, 0x7aff5a, 0xd86aff, 0xff9a3a];
  F.family({
    id: 'arcade', name: 'Arcade machines', kind: 'arcade',
    budget: (s) => ({ l0: { upright: 4000, candy: 3000, driving: 5000, crane: 6000, pinball: 4000, purikura: 3000, pusher: 6000, jukebox: 5000, rhythm: 5000 }[s.kind], l1: { upright: 300, candy: 240, driving: 400, crane: 500, pinball: 400, purikura: 200, pusher: 400, jukebox: 400, rhythm: 400 }[s.kind] }),
    slots: { kind: Object.keys(AK), players: ['one', 'two'] },
    dims: { w: (s) => AK[s.kind].w, d: (s) => AK[s.kind].d, h: (s) => AK[s.kind].h },
    rules(s) { return s.players === 'two' && s.kind !== undefined && !['upright', 'candy', 'driving', 'rhythm'].includes(s.kind) ? ['player counts are for video cabinets'] : []; },
    styles: {
      arcade: { kind: ['upright', 'driving', 'crane', 'pinball', 'rhythm'], players: ['one', 'two'] },
      gamecenter: { kind: ['candy', 'crane', 'purikura', 'pusher', 'rhythm'], players: ['one', 'two'] },
      bar: { kind: ['upright', 'pinball', 'jukebox'], players: ['one', 'two'] },
      diner: { kind: ['jukebox', 'pinball'], players: ['one'] },
    },
    palette(s, r) { return { art: pick(ART, r), glow: pick(GLOW, r), glow2: pick(GLOW, r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        upright: ['side', 'body', 'panel', 'stick', 'button', 'bezel', 'screen', 'marquee', 'coin', 'kick'],
        candy: ['body', 'deck', 'stick', 'button', 'screen', 'coin'],
        driving: ['body', 'screen', 'marquee', 'dash', 'wheel', 'pedal', 'seat', 'platform'],
        crane: ['body', 'glass', 'post', 'top', 'claw', 'prize', 'chute', 'ledge'],
        pinball: ['cabinet', 'leg', 'glass', 'backbox', 'translite', 'plunger', 'coin', 'bumper', 'flipper', 'sling'],
        purikura: ['booth', 'curtain', 'header', 'art', 'station'],
        pusher: ['body', 'glass', 'canopy', 'dome', 'tray'],
        jukebox: ['body', 'tube', 'window', 'grille', 'select'],
        rhythm: ['stage', 'pad', 'bar', 'body', 'screen', 'speaker', 'marquee'],
      })[s.kind];
    },
    build: (s, lod, m) => buildArcade(s, lod, m),
  });

  function buildArcade(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 17);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
    const kA = lin(s.colors.art), kG = lin(s.colors.glow), kG2 = lin(s.colors.glow2), kDark = lin(0x1a1a1c), kBlack = lin(0x0e0e10), kSteel = lin(0xd8dadc), kGlass = lin(0xd8e8ec), kScreen = lin(0x1a2a3a);
    const probes = [{ name: 'height', size: 'h', value: H, range: AK[s.kind].h }];
    const two = s.players === 'two';
    // a prism: a convex outline in the y-z plane (counter-clockwise) extruded across x from xa to xb
    const prismX = (name, mat, outline, xa, xb, r, k, o = {}) => m.as(name, mat, () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, hi ? F.densify(outline, 0.25) : outline, xa, xb, hi ? r : 0, k, { nE: hi ? 2 : 1, nT: 1 }), Object.assign({ joint: true }, o.as || {}));
    // a joystick and buttons for one player at (cx, cy) on a deck whose top is z
    const controls = (tag, cx, cy, z) => {
      rod('stick' + tag, 'chrome', [cx, cy, z - 0.01], [cx, cy, z + 0.07], 0.005, kSteel, { n: N(8, 4) });
      lathe('stick' + tag + '.ball', 'plastic', [cx, cy, z + 0.062], [0, 0, 1], [[0, 0.004], [0.006, 0.016], [0.018, 0.019], [0.03, 0.016], [0.036, 0.006]], N(12, 4), kG);
      for (let i = 0; i < N(3, 1); i++) lathe('button' + tag + '.' + i, 'plastic', [cx + 0.07 + i * 0.045, cy + (i % 2) * 0.01, z - 0.003], [0, 0, 1], [[0, 0.016], [0.006, 0.016], [0.01, 0.013]], N(12, 4), i % 2 ? kG2 : kG);
    };
    // the normal of a plate leaning from A to B (across x): toward -y
    const nrm = (A, B) => { const v = unit(sub(B, A)); return cross([1, 0, 0], v); };
    switch (s.kind) {
      case 'upright': {
        // shaped side panels in the art color, a black body behind, the recess between them
        const t = 0.018, ix0 = x0 + t - 0.004, ix1 = x1 - t + 0.004, zp = 0.86, zt = 0.97;
        const side = [[yf + 0.06, 0], [yb, 0], [yb, H], [yf + 0.1, H], [yf, 1.02], [yf, zp]];
        prismX('side.0', 'plastic', side, x0, x0 + t, 0.004, kA);
        prismX('side.1', 'plastic', side, x1 - t, x1, 0.004, kA);
        box('body', 'plastic', ix0, ix1, yf + 0.08, yb - 0.01, 0, zp, N(0.004, 0), kBlack);
        box('body.upper', 'plastic', ix0, ix1, yf + 0.46, yb - 0.01, zp - 0.004, H - 0.041, N(0.004, 0), kBlack);
        box('kick', 'stainless', ix0 + 0.004, ix1 - 0.004, yf + 0.07, yf + 0.084, 0, 0.1, N(0.003, 0), kSteel);
        box('coin', 'stainless', -0.12, 0.12, yf + 0.064, yf + 0.084, 0.42, 0.7, N(0.004, 0), kSteel);
        if (hi) for (const [cx, j] of [[-0.05, 0], [0.05, 1]]) box('coin.slot.' + j, 'plastic', cx - 0.02, cx + 0.02, yf + 0.058, yf + 0.064, 0.58, 0.64, 0.002, kG);
        // the control panel and its controls
        box('panel', 'plastic', ix0, ix1, yf + 0.004, yf + 0.3, zp - 0.004, zt, N(0.006, 0), kDark);
        if (two) { controls('.0', -0.22, yf + 0.13, zt); controls('.1', 0.06, yf + 0.13, zt); } else controls('', -0.1, yf + 0.13, zt);
        // the screen in its bezel, leaning back from the panel up into the marquee box
        const A = [0, yf + 0.26, zt - 0.006], B = [0, yf + 0.4, H - 0.32], n = nrm(A, B);
        tslab('bezel', 'plastic', ix0, ix1, A, B, 0.02, kBlack);
        tslab('screen', 'screen', ix0 + 0.06, ix1 - 0.06, add(add(A, scl(n, 0.011)), scl(unit(sub(B, A)), 0.05)), add(add(B, scl(n, 0.011)), scl(unit(sub(B, A)), -0.05)), 0.004, kScreen, { sharp: true });
        box('marquee', 'screen', ix0, ix1, yf + 0.1, yf + 0.47, H - 0.33, H - 0.04, N(0.004, 0), kG);
        box('marquee.top', 'plastic', ix0, ix1, yf + 0.1, yb - 0.01, H - 0.045, H - 0.004, N(0.004, 0), kBlack);
        break;
      }
      case 'candy': {
        // one shaped body (the screen face sloping back), a control deck in front, a coin door
        const yF = yf + 0.3, zd = 0.72;
        prismX('body', 'plastic', [[yF, 0], [yb, 0], [yb, H], [yb - 0.3, H], [yF, 0.7]], x0, x1, 0.02, lin(0xf0eee8));
        box('deck', 'plastic', x0 + 0.01, x1 - 0.01, yf, yF + 0.02, zd - 0.1, zd, N(0.012, 0), kA);
        if (two) { controls('.0', -0.26, yf + 0.14, zd); controls('.1', 0.06, yf + 0.14, zd); } else controls('', -0.1, yf + 0.14, zd);
        const A = [0, yF, 0.7], B = [0, yb - 0.3, H], n = nrm(A, B), v = unit(sub(B, A));
        tslab('screen', 'screen', x0 + 0.08, x1 - 0.08, add(add(A, scl(n, 0.001)), scl(v, 0.1)), add(add(B, scl(n, 0.001)), scl(v, -0.08)), 0.006, kScreen, { sharp: true });
        if (hi) tslab('screen.band', 'screen', x0 + 0.03, x1 - 0.03, add(add(B, scl(n, 0.001)), scl(v, -0.07)), add(add(B, scl(n, 0.001)), scl(v, -0.01)), 0.006, kG, { sharp: true });
        box('coin', 'stainless', -0.12, 0.12, yF - 0.016, yF + 0.004, 0.2, 0.5, N(0.004, 0), kSteel);
        if (hi) for (const [cx, j] of [[-0.05, 0], [0.05, 1]]) box('coin.slot.' + j, 'plastic', cx - 0.02, cx + 0.02, yF - 0.022, yF - 0.012, 0.38, 0.44, 0.002, kG);
        break;
      }
      case 'driving': {
        // the cabinet at the back with its screen, the dash and wheel, pedals, the seat in front,
        // all on one platform
        const yC = yb - 0.75;
        box('platform', 'stainless', x0, x1, yf, yC + 0.015, 0, 0.04, N(0.006, 0), lin(0x3a3c40));
        prismX('body', 'plastic', [[yC, 0], [yb, 0], [yb, H], [yC + 0.15, H], [yC, H - 0.15]], x0, x1, 0.02, kA);
        tslab('screen', 'screen', x0 + 0.1, x1 - 0.1, [0, yC - 0.003, 0.95], [0, yC - 0.003, H - 0.35], 0.006, kScreen, { sharp: true });
        box('marquee', 'screen', x0 + 0.06, x1 - 0.06, yC - 0.012, yC + 0.004, H - 0.3, H - 0.17, N(0.004, 0), kG);
        box('dash', 'plastic', -0.3, 0.3, yC - 0.28, yC + 0.012, 0.72, 0.88, N(0.02, 0), kBlack);
        box('dash.post', 'plastic', -0.12, 0.12, yC - 0.2, yC + 0.012, 0.04, 0.73, N(0.006, 0), kBlack);
        // the wheel, tilted toward the driver, on its column
        const wc = [0, yC - 0.34, 0.98], wn = unit([0, -1, 0.7]);
        rod('wheel.column', 'plastic', [0, yC - 0.29, 0.84], add(wc, scl(wn, -0.01)), 0.03, kDark, { n: N(10, 6) });
        m.as('wheel', 'rubber', () => K.torus(m, wc, wn, 0.15, 0.016, N(28, 8), N(8, 4), kDark), { joint: true });
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 2, [u, w] = K.basis(wn), d = add(scl(u, Math.cos(a)), scl(w, Math.sin(a))); rod('wheel.spoke.' + i, 'plastic', add(wc, scl(d, 0.02)), add(wc, scl(d, 0.142)), hi ? 0.012 : 0.02, kDark, { n: N(6, 4) }); }
        // pedals on their base under the dash
        // the seat: a base box, the bucket's cushion and its back leaning toward -y
        const sy0 = yf + 0.06, sy1 = yf + 0.5, py0 = Math.max(sy1 + 0.06, yC - 0.42);
        box('pedal', 'plastic', -0.22, 0.22, py0, yC - 0.2, 0.036, 0.12, N(0.01, 0), kBlack);
        for (const [cx, j] of [[-0.1, 0], [0.1, 1]]) tslab('pedal.' + j, 'stainless', cx - 0.05, cx + 0.05, [0, py0 + 0.02, 0.12], [0, py0 + 0.1, 0.2], 0.012, kSteel);
        box('seat.base', 'plastic', -0.24, 0.24, sy0, sy1, 0.036, 0.36, N(0.012, 0), kBlack);
        box('seat', 'vinyl', -0.25, 0.25, sy0 - 0.01, sy1 + 0.01, 0.35, 0.45, N(0.03, 0), kA);
        tslab('seat.back', 'vinyl', -0.25, 0.25, [0, sy0 + 0.03, 0.44], [0, sy0 - 0.02, 1.05], 0.1, kA);
        probes.push({ name: 'seat', x: 0, y: (sy0 + sy1) / 2 + 0.05, range: [0.43, 0.47] });
        return { probes, seats: [{ p: [0, (sy0 + sy1) / 2 + 0.05, 0.45], facing: [0, 1], h: 0.45 }], mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
      }
      case 'crane': {
        // the base cabinet, a glass box with corner posts, the lit top, the claw on its gantry,
        // prizes piled in the pit and the chute at the front corner, a control ledge
        const zb = 0.9, zt = H - 0.26, pr = 0.025, kPost = kA;
        box('body', 'plastic', x0, x1, yf, yb, 0, zb, N(0.008, 0), kA);
        box('body.door', 'stainless', x0 + 0.08, x0 + 0.34, yf - 0.012, yf + 0.004, 0.12, 0.42, N(0.004, 0), kSteel);
        if (hi) for (const [cx, j] of [[x0 + 0.16, 0], [x0 + 0.26, 1]]) box('body.door.slot.' + j, 'plastic', cx - 0.02, cx + 0.02, yf - 0.018, yf - 0.008, 0.3, 0.36, 0.002, kG);
        box('ledge', 'plastic', x0 + 0.04, x1 - 0.04, yf - 0.1, yf + 0.012, zb - 0.08, zb - 0.02, N(0.01, 0), kDark);
        rod('ledge.stick', 'chrome', [x1 - 0.3, yf - 0.05, zb - 0.03], [x1 - 0.3, yf - 0.05, zb + 0.05], 0.005, kSteel, { n: N(8, 4) });
        lathe('ledge.stick.ball', 'plastic', [x1 - 0.3, yf - 0.05, zb + 0.042], [0, 0, 1], [[0, 0.004], [0.006, 0.016], [0.018, 0.019], [0.03, 0.016], [0.036, 0.006]], N(12, 4), kG);
        lathe('ledge.button', 'plastic', [x1 - 0.18, yf - 0.05, zb - 0.023], [0, 0, 1], [[0, 0.022], [0.008, 0.022], [0.012, 0.018]], N(12, 4), kG2);
        for (const [x, y, j] of [[x0 + pr, yf + pr, 0], [x1 - pr, yf + pr, 1], [x1 - pr, yb - pr, 2], [x0 + pr, yb - pr, 3]]) box('post.' + j, 'chrome', x - pr, x + pr, y - pr, y + pr, zb - 0.004, zt + 0.004, N(0.004, 0), kPost.map((v) => v * 0.8));
        // the panes between the posts
        box('glass.f', 'glass', x0 + 2 * pr - 0.002, x1 - 2 * pr + 0.002, yf + pr - 0.003, yf + pr + 0.003, zb, zt, 0, kGlass, pane);
        box('glass.b', 'glass', x0 + 2 * pr - 0.002, x1 - 2 * pr + 0.002, yb - pr - 0.003, yb - pr + 0.003, zb, zt, 0, kGlass, pane);
        box('glass.l', 'glass', x0 + pr - 0.003, x0 + pr + 0.003, yf + 2 * pr - 0.002, yb - 2 * pr + 0.002, zb, zt, 0, kGlass, pane);
        box('glass.r', 'glass', x1 - pr - 0.003, x1 - pr + 0.003, yf + 2 * pr - 0.002, yb - 2 * pr + 0.002, zb, zt, 0, kGlass, pane);
        box('top', 'plastic', x0, x1, yf, yb, zt, H - 0.08, N(0.01, 0), kA);
        box('top.sign', 'screen', x0 + 0.03, x1 - 0.03, yf - 0.01, yf + 0.004, zt + 0.02, H - 0.1, N(0.004, 0), kG);
        box('top.crown', 'screen', x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06, H - 0.084, H, N(0.01, 0), kG2);
        // the chute: a clear box in the front-left corner with a lip
        const cx0 = x0 + 2 * pr + 0.003, cx1 = cx0 + 0.22, cy0 = yf + 2 * pr + 0.003, cy1 = cy0 + 0.22;
        box('chute', 'glass', cx0, cx1, cy0, cy1, zb - 0.004, zb + 0.22, 0, kGlass.map((v) => v * 0.9), pane);
        // the gantry under the top and the claw hanging from its carriage
        const gx = (x0 + x1) / 2 + 0.05, gy = 0.05;
        box('claw.rail', 'stainless', x0 + 2 * pr - 0.004, x1 - 2 * pr + 0.004, gy - 0.02, gy + 0.02, zt - 0.04, zt + 0.004, 0, kSteel, sharp);
        box('claw.carriage', 'plastic', gx - 0.05, gx + 0.05, gy - 0.05, gy + 0.05, zt - 0.08, zt - 0.036, N(0.006, 0), kDark);
        const cz = zt - 0.3;
        rod('claw.cord', 'iron', [gx, gy, zt - 0.076], [gx, gy, cz + 0.05], 0.004, kDark, { n: 4 });
        lathe('claw', 'chrome', [gx, gy, cz], [0, 0, 1], [[0, 0.02], [0.03, 0.035], [0.06, 0.02]], N(12, 6), kSteel);
        if (hi) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; rod('claw.prong.' + i, 'chrome', [gx + Math.cos(a) * 0.022, gy + Math.sin(a) * 0.022, cz + 0.01], [gx + Math.cos(a) * 0.06, gy + Math.sin(a) * 0.06, cz - 0.07], 0.004, kSteel, { n: 4 }); }
        // the prizes: plush balls and boxes heaped on the pit floor (not in the chute)
        const PZ = [0xf0a8c8, 0xf0e05a, 0x8ad8f0, 0xf0f0f0, 0xb88a5a, 0xa8e88a, 0xf08a5a];
        if (!hi) box('prize', 'fabric', cx1 + 0.02, x1 - 2 * pr - 0.02, yf + 2 * pr + 0.02, yb - 2 * pr - 0.02, zb - 0.004, zb + 0.14, 0, lin(0xf0a8c8));
        else {
          const nx = Math.max(3, Math.floor((x1 - cx1 - 0.08) / 0.12)), ny = Math.max(3, Math.floor((yb - yf - 0.14) / 0.12));
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const px = cx1 + 0.06 + ((x1 - 2 * pr - cx1 - 0.1) * (i + 0.5)) / nx, py = yf + 2 * pr + 0.06 + ((yb - yf - 4 * pr - 0.1) * (j + 0.5)) / ny, r = 0.04 + R() * 0.015, kP = lin(pick(PZ, R));
            if (px < cx1 + 0.05 && py < cy1 + 0.05) continue;
            if (R() < 0.6) lathe('prize.' + i + '.' + j, 'fabric', [px, py, zb - 0.003], [0, 0, 1], [[0, r * 0.4], [r * 0.4, r * 0.95], [r, r], [r * 1.6, r * 0.9], [r * 1.95, r * 0.3]], 10, kP);
            else box('prize.' + i + '.' + j, 'carton', px - r, px + r, py - r * 0.8, py + r * 0.8, zb - 0.003, zb + r * 1.6, 0.006, kP);
          }
        }
        break;
      }
      case 'pinball': {
        // the cabinet sloping up to the back on four legs, the glass over its playfield, the
        // backbox with its lit translite, the plunger and flipper buttons, a coin door
        const yc1 = yb - 0.06, zf0 = 0.6, zf1 = 0.68, ct = 0.34, kC = kA;
        const zAt = (y) => zf0 + ((zf1 - zf0) * (y - yf)) / (yc1 - yf);
        // the playfield sits pd under the glass, walled in by the side rails, the front wall and the
        // block under the backbox
        const pd = 0.08, yP1 = yc1 - 0.22, sl = (zf1 - zf0 + 0.05) / (yc1 - yf);
        const zTop0 = (y) => zf0 + ct - 0.05 + sl * (y - yf), zPf = (y) => zTop0(y) - pd;
        prismX('cabinet', 'plastic', [[yf, zf0], [yc1, zf1], [yc1, zPf(yc1)], [yf, zPf(yf)]], x0 + 0.01, x1 - 0.01, 0.01, kC);
        for (const [a, b, j] of [[x0 + 0.01, x0 + 0.04, 'l'], [x1 - 0.04, x1 - 0.01, 'r']]) prismX('cabinet.rail.' + j, 'plastic', [[yf, zPf(yf) - 0.004], [yP1, zPf(yP1) - 0.004], [yP1, zTop0(yP1)], [yf, zTop0(yf)]], a, b, 0.004, kC);
        prismX('cabinet.front', 'plastic', [[yf, zPf(yf) - 0.004], [yf + 0.03, zPf(yf + 0.03) - 0.004], [yf + 0.03, zTop0(yf + 0.03)], [yf, zTop0(yf)]], x0 + 0.04, x1 - 0.04, 0.004, kC);
        prismX('cabinet.back', 'plastic', [[yP1, zPf(yP1) - 0.004], [yc1, zPf(yc1) - 0.004], [yc1, zf1 + ct], [yP1, zf1 + ct]], x0 + 0.01, x1 - 0.01, 0.004, kC);
        if (hi) {
          // on the playfield (tilted with it): three pop bumpers, two flippers, the slingshots over
          // them, the inlane guides, the top lanes and the plunger lane's wall
          const nP = unit([0, -sl, 1]), L = yP1 - yf, kWhite = lin(0xf4f2ee);
          const at = (x, y, up) => add([x, y, zPf(y)], scl(nP, up));
          const along = (dx, dy) => unit([dx, dy, sl * dy]);
          const plate = (id, x, y, ang, hl, hw, hh, k) => { const u = along(Math.cos(ang), Math.sin(ang)), v = cross(nP, u); m.as(id, 'plastic', () => K.rbox(m, at(x, y, hh - 0.003), u, hl, v, hw, nP, hh, 0.004, k), { joint: true }); };
          const sx = (W - 0.1) / 0.6;
          for (const [x, y, j] of [[-0.1 * sx, 0.62, 0], [0.1 * sx, 0.62, 1], [0, 0.75, 2]]) {
            lathe('bumper.' + j, 'plastic', at(x, yf + L * y, -0.003), nP, [[0, 0.03], [0.03, 0.03]], 16, kWhite);
            lathe('bumper.' + j + '.cap', 'plastic', at(x, yf + L * y, 0.024), nP, [[0, 0.042], [0.01, 0.042], [0.016, 0.028], [0.022, 0.004]], 16, j === 2 ? kG2 : kG);
          }
          for (const [d, j] of [[-1, 0], [1, 1]]) {
            plate('flipper.' + j, d * 0.055 * sx + d * -0.0, yf + 0.13, d < 0 ? -0.45 : Math.PI + 0.45, 0.038, 0.009, 0.012, kWhite);
            plate('sling.' + j, d * 0.17 * sx, yf + 0.25, d < 0 ? 1.2 : Math.PI - 1.2, 0.06, 0.008, 0.015, kG2);
            rod('guide.' + j, 'chrome', at(d * 0.2 * sx, yf + 0.36, 0.005), at(d * 0.12 * sx, yf + 0.19, 0.005), 0.006, kSteel, { n: 6 });
          }
          for (let i = 0; i < 4; i++) { const x = (-0.12 + i * 0.08) * sx; rod('lane.' + i, 'chrome', at(x, yf + L * 0.86, 0.005), at(x, yf + L * 0.95, 0.005), 0.006, kSteel, { n: 6 }); }
          rod('lane.plunger', 'chrome', at(x1 - 0.09, yf + 0.04, 0.006), at(x1 - 0.09, yf + 0.04 + L * 0.7, 0.006), 0.008, kSteel, { n: 6 });
        }
        for (const [x, y, j] of [[x0 + 0.06, yf + 0.06, 0], [x1 - 0.06, yf + 0.06, 1], [x1 - 0.06, yc1 - 0.06, 2], [x0 + 0.06, yc1 - 0.06, 3]]) {
          box('leg.' + j, 'chrome', x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0.04, zAt(y) + 0.01, N(0.004, 0), kSteel);
          box('leg.' + j + '.foot', 'chrome', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.044, N(0.006, 0), kSteel);
        }
        const zTop = zTop0;
        tslab('glass', 'glass', x0 + 0.04, x1 - 0.04, [0, yf + 0.06, zTop(yf + 0.06) + 0.002], [0, yc1 - 0.23, zTop(yc1 - 0.23) + 0.002], 0.006, kGlass, { sharp: true, solid: false });
        box('glass.lockdown', 'chrome', x0 + 0.02, x1 - 0.02, yf - 0.004, yf + 0.025, zTop(yf) - 0.012, zTop(yf) + 0.028, N(0.006, 0), kSteel);
        box('backbox', 'plastic', x0 + 0.02, x1 - 0.02, yc1 - 0.22, yc1, zf1 + ct - 0.004, H, N(0.01, 0), kC);
        box('translite', 'screen', x0 + 0.05, x1 - 0.05, yc1 - 0.226, yc1 - 0.216, zf1 + ct + 0.2, H - 0.04, 0, kG, sharp);
        if (hi) box('translite.score', 'screen', x0 + 0.12, x1 - 0.12, yc1 - 0.226, yc1 - 0.216, zf1 + ct + 0.04, zf1 + ct + 0.17, 0, lin(0xff8a2a), sharp);
        rod('plunger', 'chrome', [x1 - 0.07, yf + 0.015, zf0 + 0.2], [x1 - 0.07, yf - N(0.07, 0.1), zf0 + 0.2], 0.008, kSteel, { n: N(8, 4) });
        if (hi) lathe('plunger.knob', 'plastic', [x1 - 0.07, yf - 0.065, zf0 + 0.2], [0, -1, 0], [[0, 0.014], [0.03, 0.018], [0.04, 0.01]], 10, kG2);
        for (const [x, d, j] of [[x0 + 0.01, -1, 0], [x1 - 0.01, 1, 1]]) lathe('plunger.flip.' + j, 'plastic', [x - d * 0.004, yf + 0.12, zAt(yf + 0.12) + 0.22], [d, 0, 0], [[0, 0.014], [0.012, 0.014], [0.016, 0.01]], N(10, 4), kG);
        box('coin', 'stainless', -0.12, 0.12, yf - 0.012, yf + 0.004, zf0 + 0.04, zf0 + 0.24, N(0.004, 0), kSteel);
        if (hi) for (const [x, j] of [[-0.05, 0], [0.05, 1]]) {
          box('coin.slot.' + j, 'plastic', x - 0.02, x + 0.02, yf - 0.018, yf - 0.008, zf0 + 0.15, zf0 + 0.2, 0.003, lin(0xff8a2a));
          box('coin.return.' + j, 'plastic', x - 0.025, x + 0.025, yf - 0.018, yf - 0.008, zf0 + 0.06, zf0 + 0.1, 0.003, kDark);
        }
        probes[0] = { name: 'height', size: 'h', value: H, range: AK.pinball.h };
        break;
      }
      case 'purikura': {
        // a booth with a curtained opening at the front, a lit header, printed art on its side
        // panels, the editing station standing against its right side
        const sw = 0.36;
        box('booth', 'plastic', x0, x1 - sw, yf + 0.04, yb, 0, H - 0.2, N(0.012, 0), lin(0xf4f2ee));
        box('header', 'screen', x0 - 0.02, x1 - sw + 0.02, yf, yb, H - 0.204, H, N(0.012, 0), kG);
        box('curtain', 'fabric', x0 + 0.12, x1 - sw - 0.12, yf + 0.028, yf + 0.044, 0.5, H - 0.204, 0, kA, sharp);
        if (hi) for (let i = 1; i < 6; i++) { const x = x0 + 0.12 + ((W - sw - 0.24) * i) / 6; box('curtain.fold.' + i, 'fabric', x - 0.012, x + 0.012, yf + 0.022, yf + 0.03, 0.51, H - 0.21, 0, kA.map((v) => v * 0.8), sharp); }
        box('art.l', 'screen', x0 - 0.006, x0 + 0.002, yf + 0.2, yb - 0.2, 0.3, H - 0.3, 0, kG2, sharp);
        box('station', 'plastic', x1 - sw, x1, yf + 0.3, yb - 0.3, 0, 1.6, N(0.01, 0), kA);
        tslab('station.screen', 'screen', x1 - sw + 0.04, x1 - 0.04, [0, yf + 0.29, 1.05], [0, yf + 0.299, 1.45], 0.006, kScreen, { sharp: true });
        break;
      }
      case 'pusher': {
        // a long base with a medal tray per station, the sloping glass over the field, a lit
        // canopy and a dome on top
        const zb = 0.92, zg = 1.42, ns = Math.max(2, Math.round(W / 0.55));
        box('body', 'plastic', x0, x1, yf + 0.1, yb, 0, zb, N(0.012, 0), kA);
        box('body.field', 'plastic', x0 + 0.02, x1 - 0.02, yf + 0.3, yb - 0.02, zb - 0.004, zg, N(0.01, 0), kDark);
        tslab('glass', 'glass', x0 + 0.03, x1 - 0.03, [0, yf + 0.11, zb - 0.002], [0, yf + 0.31, zg - 0.01], 0.008, kGlass, { solid: false });
        box('canopy', 'screen', x0, x1, yf + 0.2, yb, zg - 0.005, H - 0.28, N(0.02, 0), kG);
        lathe('dome', 'glass', [0, (yf + 0.2 + yb) / 2, H - 0.285], [0, 0, 1], [[0, Math.min(0.32, W / 4)], [0.08, Math.min(0.3, W / 4 - 0.02)], [0.2, Math.min(0.2, W / 6)], [0.285, 0.02]], N(24, 8), kG2);
        for (let i = 0; i < ns; i++) {
          const cx = x0 + (W * (i + 0.5)) / ns;
          box('tray.' + i, 'stainless', cx - 0.14, cx + 0.14, yf, yf + 0.115, zb - 0.16, zb - 0.1, N(0.008, 0), kSteel);
          if (hi) box('tray.' + i + '.slot', 'plastic', cx - 0.05, cx + 0.05, yf + 0.13, yf + 0.16, zb - 0.002, zb + 0.004, 0, kBlack, sharp);
        }
        break;
      }
      case 'jukebox': {
        // an arch-topped body, bubble tubes following the arch, the record window, the grille,
        // a row of selection buttons
        const ra = W / 2, zs = H - ra, na = N(16, 6);
        const arch = [[x0, 0], [x1, 0]];
        for (let i = 0; i <= na; i++) { const a = (Math.PI * i) / na; arch.push([ra * Math.cos(a), zs + ra * Math.sin(a)]); }
        m.as('body', 'gloss', () => F.slab(m, { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(arch, 0.25) : arch, 0, D, hi ? 0.015 : 0, kA, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
        // the tubes: two arcs on the front face, their ends running down the sides
        [[0.05, kG, 0], [0.12, kG2, 1]].forEach(([inset, k, j]) => {
          if (!hi && j) return;
          const rr = ra - inset, path = [[-rr, yf - 0.006, 0.35]];
          for (let i = 0; i <= N(14, 4); i++) { const a = Math.PI - (Math.PI * i) / N(14, 4); path.push([rr * Math.cos(a), yf - 0.006, zs + rr * Math.sin(a)]); }
          path.push([rr, yf - 0.006, 0.35]);
          m.as('tube.' + j, 'screen', () => K.sweepPath(m, path, K.circle(0.018, N(8, 4)), k, [0, -1, 0]), { joint: true });
        });
        tslab('window', 'glass', -ra + 0.2, ra - 0.2, [0, yf - 0.002, zs - 0.25], [0, yf - 0.002, zs + ra * 0.55], 0.006, kGlass.map((v) => v * 0.6), { sharp: true });
        box('grille', 'chrome', -ra + 0.2, ra - 0.2, yf - 0.008, yf + 0.004, 0.12, zs - 0.42, N(0.006, 0), kSteel);
        box('select', 'plastic', -ra + 0.22, ra - 0.22, yf - 0.05, yf + 0.004, zs - 0.38, zs - 0.3, N(0.006, 0), kBlack);
        if (hi) for (let i = 0; i < 8; i++) { const x = -ra + 0.26 + ((2 * ra - 0.52) * (i + 0.5)) / 8; box('select.' + i, 'plastic', x - 0.012, x + 0.012, yf - 0.056, yf - 0.048, zs - 0.36, zs - 0.33, 0.002, i % 2 ? kG : lin(0xf0eee8)); }
        break;
      }
      default: {
        // the rhythm game: a stage with two pads (arrow panels lit), a safety bar behind each pad,
        // the cabinet at the back with its screen between two speaker columns and a marquee
        const yC = yb - 0.62, zs = 0.1, np = two ? 2 : 1, pw = Math.min(0.9, (W - 0.1) / 2);
        box('stage', 'stainless', x0 + 0.02, x1 - 0.02, yf, yC + 0.012, 0, zs, N(0.008, 0), lin(0x3a3c40));
        const pads = np === 2 ? [-W / 4, W / 4] : [0];
        pads.forEach((cx, p) => {
          const py = (yf + yC) / 2 + 0.05, c = pw / 3;
          box('pad.' + p, 'plastic', cx - pw / 2, cx + pw / 2, py - pw / 2, py + pw / 2, zs - 0.004, zs + 0.006, 0, kBlack, sharp);
          if (hi) for (const [dx, dy, q] of [[0, 1, 0], [0, -1, 1], [-1, 0, 2], [1, 0, 3]]) box('pad.' + p + '.arrow.' + q, 'screen', cx + dx * c - c * 0.42, cx + dx * c + c * 0.42, py + dy * c - c * 0.42, py + dy * c + c * 0.42, zs + 0.004, zs + 0.009, 0, q % 2 ? kG : kG2, sharp);
          // the bar: two posts at the pad's back corners and a rail across their tops
          const by = py - pw / 2 - 0.08;
          for (const [sx, j] of [[-1, 0], [1, 1]]) rod('bar.' + p + '.' + j, 'chrome', [cx + sx * (pw / 2 - 0.05), by, zs - 0.004], [cx + sx * (pw / 2 - 0.05), by, 1.0], 0.02, kSteel, { n: N(10, 6) });
          rod('bar.' + p + '.top', 'chrome', [cx - pw / 2 + 0.03, by, 1.0], [cx + pw / 2 - 0.03, by, 1.0], 0.02, kSteel, { n: N(10, 6) });
        });
        box('body', 'plastic', x0 + 0.35, x1 - 0.35, yC, yb, 0, H - 0.3, N(0.012, 0), kBlack);
        box('screen', 'screen', x0 + 0.45, x1 - 0.45, yC - 0.006, yC + 0.004, 0.95, H - 0.45, 0, kScreen, sharp);
        for (const [a, b, j] of [[x0, x0 + 0.354, 0], [x1 - 0.354, x1, 1]]) {
          box('speaker.' + j, 'plastic', a, b, yC + 0.02, yb, 0, H - 0.1, N(0.012, 0), kA);
          if (hi) lathe('speaker.' + j + '.cone', 'rubber', [(a + b) / 2, yC + 0.02, 0.9], [0, -1, 0], [[0, 0.13], [0.012, 0.12], [0.02, 0.04]], 16, kBlack);
        }
        box('marquee', 'screen', x0 + 0.34, x1 - 0.34, yC + 0.02, yb - 0.02, H - 0.304, H, N(0.012, 0), kG);
        break;
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }
})();
