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
  const pick = F.pick;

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
    jukewall: { w: [0.56, 0.66], d: [0.12, 0.15], h: [0.95, 1.1] },
  };
  const ART = [0xd83a3a, 0x3a7ad8, 0xf0c83a, 0x3ac87a, 0xb84ad8, 0xf08a2a, 0x1e1e20, 0xf0eee8];
  const GLOW = [0xff4a6a, 0x4ad8ff, 0xffd84a, 0x7aff5a, 0xd86aff, 0xff9a3a];
  F.family({
    id: 'arcade', name: 'Arcade machines', kind: 'arcade',
    budget: (s) => ({ l0: { upright: 6400, candy: 5500, driving: 12000, crane: 24000, pinball: 13000, purikura: 11000, pusher: 15000, jukebox: 11000, rhythm: 15000, jukewall: 7000 }[s.kind], l1: { jukewall: 200, upright: 300, candy: 240, driving: 400, crane: 500, pinball: 400, purikura: 200, pusher: 400, jukebox: 400, rhythm: 400 }[s.kind] }),
    // look: a jukebox's whole design (late: every piece placed before it was added rolls as it did)
    slots: { kind: Object.keys(AK), players: ['one', 'two'], look: ['plain', 'bubbler', 'console', 'cd'] },
    late: ['look'],
    dims: { w: (s) => AK[s.kind].w, d: (s) => AK[s.kind].d, h: (s) => AK[s.kind].h },
    rules(s) { return s.players === 'two' && s.kind !== undefined && !['upright', 'candy', 'driving', 'rhythm'].includes(s.kind) ? ['player counts are for video cabinets'] : s.look !== undefined && s.kind !== undefined && (s.kind === 'jukebox') === (s.look === 'plain') ? ['a design is a jukebox\'s'] : []; },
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
        jukebox: ({ bubbler: ['body', 'tube', 'bubble', 'window', 'record', 'title', 'select', 'grille'], console: ['body', 'deck', 'title', 'select', 'back', 'grille', 'leg'], cd: ['body', 'tube', 'window', 'disc', 'page', 'key', 'speaker'] })[s.look] || ['body', 'tube', 'window', 'grille', 'select'],
        jukewall: ['body', 'light', 'screen', 'reader', 'slot'],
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
    const prismX = (name, mat, outline, xa, xb, r, k, o = {}) => T.prism(name, mat, outline, xa, xb, r, k, { axis: 'x', as: o.as });
    // a joystick and buttons for one player at (cx, cy) on a deck whose top is z
    const controls = (tag, cx, cy, z) => {
      rod('stick' + tag, 'chrome', [cx, cy, z - 0.01], [cx, cy, z + 0.07], 0.005, kSteel, { n: N(8, 4) });
      lathe('stick' + tag + '.ball', 'plastic', [cx, cy, z + 0.062], [0, 0, 1], [[0, 0.004], [0.006, 0.016], [0.018, 0.019], [0.03, 0.016], [0.036, 0.006]], N(12, 4), kG);
      for (let i = 0; i < N(3, 1); i++) lathe('button' + tag + '.' + i, 'plastic', [cx + 0.07 + i * 0.045, cy + (i % 2) * 0.01, z - 0.003], [0, 0, 1], [[0, 0.016], [0.006, 0.016], [0.01, 0.013]], N(12, 4), i % 2 ? kG2 : kG);
    };
    // the normal of a plate leaning from A to B (across x): toward -y
    const nrm = (A, B) => { const v = unit(sub(B, A)); return cross([1, 0, 0], v); };
    // the jukeboxes (a piece saved before there were designs has none: it is drawn as it was)
    function jukebox() {
      const art = F.faceArt(m), kCream = lin(0xfff0cc), kRed = lin(0xc8282a), kCard = lin(0xf4f0e2);
      const wood = R() < 0.6 ? 'walnut' : 'cherry', kWood = lin(F.STAIN[wood]);
      // title cards on a face: white strips in columns, each with its red band
      const cards = (tag, u0, u1, v0, v1, nc, nr, fr, fr2) => {
        const w = (u1 - u0) / nc, h = (v1 - v0) / nr, L = [], B = [];
        for (let c = 0; c < nc; c++) for (let r = 0; r < nr; r++) { const a = u0 + c * w + 0.004, b = u0 + (c + 1) * w - 0.004, z = v0 + r * h; L.push([a, b, z + 0.0035, z + h - 0.0035]); B.push([a, b, z + h * 0.44, z + h * 0.56]); }
        art.flat(tag + '.card', 'paper', kCard, L, fr); art.flat(tag + '.card.band', 'paper', kRed, B, fr2);
      };
      if (s.look === 'bubbler') {
        // the arched classic: a wood body, fat lit columns up both sides meeting over the top, chrome
        // collars, the record turning in a glowing window, title cards, a chrome grille over amber light
        const yF = yf + 0.095, ra = W / 2, zs = H - ra, na = N(20, 6), set = [[0xffa028, 0xff4a1e], [0xffb030, 0x38c060], [0xff7a28, 0xd83a6a], [0xffc040, 0x3a8ae0]][Math.floor(R() * 4)], kT = lin(set[0]), kT2 = lin(set[1]);
        const arch = [[x0, 0], [x1, 0]];
        for (let i = 0; i <= na; i++) { const a = (Math.PI * i) / na; arch.push([ra * Math.cos(a), zs + ra * Math.sin(a)]); }
        m.as('body', wood, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(arch, 0.25) : arch, 0, yb - yF, hi ? 0.015 : 0, kWood, { nE: hi ? 2 : 1, nT: 1 })), { joint: true });
        const rt = 0.046, rr = ra - 0.056, yt = yF - 0.036, zc = zs - 0.02, z0 = 0.17;
        for (const [sx, j] of [[-1, 0], [1, 1]]) {
          const pts = []; const n = N(6, 1); for (let i = 0; i <= n; i++) pts.push([sx * rr, yt, z0 + ((zc - z0) * i) / n]);
          m.as('tube.' + j, 'lamp', () => K.sweepPath(m, pts, K.circle(rt, N(14, 5)), kT, [1, 0, 0]), { joint: true });
          if (hi) {
            for (const [z, q] of [[z0 - 0.004, 0], [(z0 + zc) / 2, 1], [zc, 2]]) for (const d of [-0.012, 0.012]) m.as('collar.' + j + '.' + q + (d > 0 ? 'b' : 'a'), 'chrome', () => K.torus(m, [sx * rr, yt, z + d], [0, 0, 1], rt, 0.008, 20, 6, kSteel), { joint: true });
            for (let i = 0; i < 9; i++) { const z = z0 + 0.05 + i * (zc - z0 - 0.1) / 8 + (R() - 0.5) * 0.02; if (Math.abs(z - (z0 + zc) / 2) < 0.035) continue; lathe('bubble.' + j + '.' + i, 'bulb', [sx * rr + (R() - 0.5) * 0.03, yt - rt + 0.006, z], [0, -1, 0], [[0, 0.007], [0.004, 0.0068], [0.009, 0.0022]], 8, kCream); }
          }
        }
        const top = []; for (let i = 0; i <= N(18, 4); i++) { const a = Math.PI - (Math.PI * i) / N(18, 4); top.push([rr * Math.cos(a), yt, zc + 0.012 + rr * Math.sin(a)]); }
        m.as('tube.top', 'lamp', () => K.sweepPath(m, top, K.circle(rt, N(14, 5)), kT2, [0, -1, 0]), { joint: true });
        const ri = rr - rt - 0.012;
        // the window: a glowing arch, the record on its spindle, the arm over it
        const wz = zs - 0.06, win = [[-ri + 0.02, wz], [ri - 0.02, wz]], rw = ri - 0.02;
        for (let i = 0; i <= N(16, 5); i++) { const a = (Math.PI * i) / N(16, 5); win.push([rw * Math.cos(a), zs + rw * Math.sin(a)]); }
        m.as('window', 'lamp', () => F.slab(m, { o: [0, yF + 0.004, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(win, 0.25) : win, 0, 0.012, 0, kCream.map((v) => v * 0.85), { nE: 1, nT: 1 }), { joint: true, sharp: true });
        if (hi) {
          m.as('window.trim', 'chrome', () => K.sweepPath(m, [...win.slice(1), win[0]].map(([x, z]) => [x, yF - 0.01, z]), K.circle(0.008, 8), kSteel, [0, -1, 0]), { joint: true });
          const rz = zs + 0.075;
          lathe('record', 'gloss', [0, yF - 0.007, rz], [0, -1, 0], [[0, 0.132], [0.004, 0.132]], 32, kBlack);
          lathe('record.label', 'paper', [0, yF - 0.0105, rz], [0, -1, 0], [[0, 0.046], [0.003, 0.046]], 20, kT2);
          lathe('record.pin', 'chrome', [0, yF - 0.012, rz], [0, -1, 0], [[0, 0.007], [0.012, 0.005]], 10, kSteel);
          rod('arm', 'chrome', [0.17, yF - 0.02, rz + 0.1], [0.075, yF - 0.02, rz - 0.02], 0.005, kSteel, { n: 6 });
          lathe('arm.post', 'chrome', [0.17, yF - 0.006, rz + 0.1], [0, -1, 0], [[0, 0.014], [0.02, 0.012]], 12, kSteel);
        }
        // the title deck and its row of buttons, standing out from the front
        const xd = ri - 0.03, d1 = wz - 0.025, d0 = d1 - 0.17;
        box('title', 'chrome', -xd, xd, yF - 0.045, yF + 0.004, d0, d1, N(0.006, 0), kSteel);
        if (hi) { art.flat('title.lit', 'lamp', kCream, [[-xd + 0.012, xd - 0.012, d0 + 0.012, d1 - 0.012]], art.front(yF - 0.046)); cards('title', -xd + 0.018, xd - 0.018, d0 + 0.018, d1 - 0.018, 5, 5, art.front(yF - 0.047), art.front(yF - 0.048)); }
        box('select', 'plastic', -xd, xd, yF - 0.055, yF + 0.004, d0 - 0.05, d0 - 0.004, N(0.004, 0), kDark);
        if (hi) for (let i = 0; i < 12; i++) { const x = -xd + 0.03 + ((2 * xd - 0.06) * i) / 11; box('select.' + i, 'plastic', x - 0.011, x + 0.011, yF - 0.064, yF - 0.053, d0 - 0.042, d0 - 0.014, 0.003, i % 6 === 5 ? kRed : kCard); }
        // the grille: amber light behind fanned chrome bars, a medallion at their meeting
        const g1 = d0 - 0.075, g0 = 0.13;
        box('grille', 'lamp', -xd, xd, yF - 0.01, yF + 0.004, g0, g1, 0, kT.map((v) => v * 0.75), sharp);
        if (hi) {
          for (const [a, b, c, d, j] of [[-xd - 0.008, xd + 0.008, g1 - 0.004, g1 + 0.012, 0], [-xd - 0.008, xd + 0.008, g0 - 0.012, g0 + 0.004, 1], [-xd - 0.008, -xd + 0.008, g0 + 0.004, g1 - 0.004, 2], [xd - 0.008, xd + 0.008, g0 + 0.004, g1 - 0.004, 3]]) box('grille.frame.' + j, 'chrome', a, b, yF - 0.024, yF + 0.002, c, d, 0.003, kSteel);
          for (let i = -4; i <= 4; i++) rod('grille.bar.' + (i + 4), 'chrome', [i * xd * 0.055, yF - 0.016, g0 + 0.02], [i * xd * 0.215, yF - 0.016, g1 - 0.006], 0.0055, kSteel, { n: 6 });
          lathe('grille.medal', 'chrome', [0, yF - 0.008, g0 + 0.045], [0, -1, 0], [[0, 0.07], [0.02, 0.066], [0.028, 0.045]], 24, kSteel);
          lathe('grille.medal.gem', 'bulb', [0, yF - 0.034, g0 + 0.045], [0, -1, 0], [[0, 0.036], [0.008, 0.03], [0.013, 0.014]], 18, kT2);
        }
        box('plinth', 'chrome', x0 - 0.001, x1 + 0.001, yF - 0.03, yF + 0.01, 0.035, 0.085, N(0.006, 0), kSteel);
        return;
      }
      if (s.look === 'console') {
        // the console of the 1960s: a wide low body on short legs, ribbed chrome over a dark cloth, a
        // sloping deck of title cards, a lit panel standing at the back
        const yF = yf + 0.03, zb = 0.09, zd = 0.88, yk = yb - 0.24, zk = 1.08, kBody = R() < 0.5 ? kWood : kDark, bm = kBody === kWood ? wood : 'gloss', set = [[0x38b0e0, 0xf06a3a], [0xf0b030, 0xd8402a], [0x48c8a0, 0xf0d060], [0xe85a8a, 0x5a8af0]][Math.floor(R() * 4)], kP = lin(set[0]), kQ = lin(set[1]);
        for (const [x, y, j] of T.corners(x0 + 0.09, x1 - 0.09, yF + 0.08, yb - 0.08)) lathe('leg.' + j, 'chrome', [x, y, 0], [0, 0, 1], [[0, 0.014], [zb + 0.004, 0.024]], N(12, 5), kSteel);
        box('body', bm, x0 + 0.012, x1 - 0.012, yF, yb, zb, zd, N(0.01, 0), kBody);
        T.prism('deck', bm, [[yF, zd - 0.004], [yb, zd - 0.004], [yb, zk], [yk, zk], [yF, zd + 0.03]], x0 + 0.012, x1 - 0.012, N(0.006, 0), kBody, { axis: 'x' });
        // the deck's slope: a glass plate over the cards, buttons along its foot
        const A0 = [0, yF, zd + 0.03], A1 = [0, yk, zk], L = Math.hypot(A1[1] - A0[1], A1[2] - A0[2]), v = unit(sub(A1, A0)), n = [0, -v[2], v[1]], fr = (d) => ({ o: add(A0, scl(n, d)), u: [1, 0, 0], v, w: n });
        const xe = W / 2 - 0.05;
        m.as('title', 'lamp', () => F.slab(m, { o: add(add(A0, scl(v, L * 0.6)), scl(n, -0.003)), u: [1, 0, 0], v, w: n }, hi ? F.densify([[-xe, -L * 0.34], [xe, -L * 0.34], [xe, L * 0.34], [-xe, L * 0.34]], 0.25) : [[-xe, -L * 0.34], [xe, -L * 0.34], [xe, L * 0.34], [-xe, L * 0.34]], 0, 0.009, 0, kCream.map((q) => q * 0.8), { nE: 1, nT: 1 }), { joint: true, sharp: true });
        if (hi) {
          cards('title', -xe + 0.012, xe - 0.012, L * 0.28, L * 0.92, 8, 7, fr(0.007), fr(0.008));
          for (let i = 0; i < 20; i++) { const x = -xe + 0.02 + ((2 * xe - 0.04) * i) / 19; m.as('select.' + i, 'plastic', () => K.rbox(m, add(add(add(A0, scl(v, L * 0.15)), scl(n, 0.004)), [x, 0, 0]), [1, 0, 0], 0.012, v, 0.016, n, 0.008, 0.003, i % 10 === 9 ? kRed : kCard), { joint: true }); }
        } else m.as('select', 'plastic', () => K.rbox(m, add(A0, scl(v, L * 0.15)), [1, 0, 0], xe, v, 0.016, n, 0.01, 0, kCard), { joint: true, sharp: true });
        // the lit panel at the back: bands of color stepping in to a sun, chrome round it
        const p0 = zk - 0.004, p1 = H, yp = yb - 0.12;
        box('back', bm, x0 + 0.012, x1 - 0.012, yp, yb, p0, p1, N(0.008, 0), kBody);
        box('back.panel', 'lamp', -xe, xe, yp - 0.006, yp + 0.004, p0 + 0.03, p1 - 0.03, 0, kP, sharp);
        if (hi) {
          const pz = (p0 + p1) / 2, ph = p1 - p0 - 0.06, f1 = art.front(yp - 0.007);
          art.flat('back.band', 'lamp', kQ, [-1, 1].flatMap((sg) => [0, 1, 2, 3].map((i) => { const a = sg * (0.14 + i * 0.07), b = a + sg * 0.035, h = ph * (0.42 - i * 0.08); return [Math.min(a, b), Math.max(a, b), pz - h, pz + h]; })), f1);
          lathe('back.sun', 'bulb', [0, yp - 0.004, pz], [0, -1, 0], [[0, Math.min(0.1, ph * 0.42)], [0.008, Math.min(0.095, ph * 0.4)]], 24, kCream);
          for (const [a, b, c, d, j] of [[-xe - 0.012, xe + 0.012, p1 - 0.032, p1 - 0.014, 0], [-xe - 0.012, xe + 0.012, p0 + 0.014, p0 + 0.032, 1], [-xe - 0.012, -xe + 0.004, p0 + 0.032, p1 - 0.032, 2], [xe - 0.004, xe + 0.012, p0 + 0.032, p1 - 0.032, 3]]) box('back.trim.' + j, 'chrome', a, b, yp - 0.014, yp + 0.003, c, d, 0.003, kSteel);
        }
        // the front: ribs of chrome over dark cloth, a lit strip across, fins up the corners
        const g0 = zb + 0.05, g1 = zd - 0.05, zm = g0 + (g1 - g0) * 0.72;
        box('grille', 'fabric', -xe, xe, yF - 0.006, yF + 0.004, g0, g1, 0, lin(0x26221e), sharp);
        box('grille.lit', 'lamp', -xe + 0.004, xe - 0.004, yF - 0.02, yF - 0.003, zm - 0.035, zm + 0.035, 0, kQ, sharp);
        if (hi) {
          const nb = 22; for (let i = 0; i <= nb; i++) { const x = -xe + 0.012 + ((2 * xe - 0.024) * i) / nb; box('grille.rib.' + i, 'chrome', x - 0.004, x + 0.004, yF - 0.016, yF - 0.003, g0 + 0.006, zm - 0.04, 0, kSteel, sharp); }
          for (const [z, j] of [[g0, 0], [zm - 0.041, 1], [zm + 0.041, 2], [g1, 3]]) box('grille.trim.' + j, 'chrome', -xe - 0.01, xe + 0.01, yF - 0.024, yF + 0.002, z - 0.007, z + 0.007, 0.003, kSteel);
          for (const [a, b, j] of [[x0, x0 + 0.026, 0], [x1 - 0.026, x1, 1]]) box('fin.' + j, 'chrome', a, b, yF - 0.028, yF + 0.03, zb + 0.01, zd - 0.01, 0.006, kSteel);
          box('coin', 'stainless', xe - 0.13, xe - 0.03, yF - 0.014, yF - 0.004, zm + 0.055, g1 - 0.02, 0.003, kSteel);
          box('coin.slot', 'plastic', xe - 0.1, xe - 0.06, yF - 0.017, yF - 0.012, zm + 0.085, zm + 0.092, 0, kBlack, sharp);
        }
        return;
      }
      // the CD machine of the 1990s: a black cabinet with a clipped top, neon round its face, the discs
      // in a dark window, two pages of covers, a keypad and a pair of speakers
      const yF = yf + 0.03, c = 0.2, oct = [[x0, 0], [x1, 0], [x1, H - c], [x1 - c, H], [x0 + c, H], [x0, H - c]];
      m.as('body', 'gloss', () => F.slab(m, { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(oct, 0.25) : oct, 0, yb - yF, hi ? 0.012 : 0, kBlack, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
      const neon = (inset, z0, k, tag) => {
        const e = inset * 0.41, p = [[x0 + inset, z0], [x0 + inset, H - c - e], [x0 + c + e, H - inset], [x1 - c - e, H - inset], [x1 - inset, H - c - e], [x1 - inset, z0]], out = [];
        p.forEach((q, i) => { if (!i) { out.push(q); return; } const w = p[i - 1], n = hi ? Math.ceil(Math.hypot(q[0] - w[0], q[1] - w[1]) / 0.2) : 1; for (let j = 1; j <= n; j++) out.push([w[0] + ((q[0] - w[0]) * j) / n, w[1] + ((q[1] - w[1]) * j) / n]); });
        m.as('tube.' + tag, 'bulb', () => K.sweepPath(m, out.map(([x, z]) => [x, yF - 0.008, z]), K.circle(0.011, N(8, 4)), k, [0, -1, 0], { miter: true }), { joint: true });
      };
      neon(0.035, 0.12, kG, 0); if (hi) neon(0.07, 0.12, kG2, 1);
      const xe = W / 2 - 0.12, wz0 = H - 0.36, wz1 = H - 0.12;
      box('window', 'gloss', -xe, xe, yF - 0.006, yF + 0.004, wz0, wz1, 0, lin(0x101826), sharp);
      if (hi) {
        for (let i = 0; i < 4; i++) { const x = -xe + 0.09 + (i * (2 * xe - 0.18)) / 3, z = (wz0 + wz1) / 2; lathe('disc.' + i, 'chrome', [x, yF - 0.004, z], [0, -1, 0], [[0, 0.06], [0.004, 0.06]], 24, lin([0xd8dce4, 0xe0d0e8, 0xc8e0e8, 0xe8e0c8][i])); lathe('disc.' + i + '.hub', 'plastic', [x, yF - 0.0075, z], [0, -1, 0], [[0, 0.018], [0.003, 0.018]], 12, i % 2 ? kG : kG2); }
        const pz1 = wz0 - 0.03, pz0 = pz1 - 0.3, by = {};
        for (const [a, b, j] of [[-xe, -0.006, 0], [0.006, xe, 1]]) {
          box('page.' + j, 'lamp', a, b, yF - 0.014, yF + 0.004, pz0, pz1, 0, lin(0xe8ecf0), sharp);
          for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const cw = (b - a - 0.036) / 2, ch = 0.052, u = a + 0.012 + q * (cw + 0.012), z = pz1 - 0.014 - (r + 1) * ch - r * 0.042, k = ART[Math.floor(R() * 7)]; (by[k] = by[k] || []).push([u, u + cw * 0.5, z, z + ch]); (by.ink = by.ink || []).push(...[0, 1, 2].map((t) => [u + cw * 0.56, u + cw * (0.96 - t * 0.12), z + 0.036 - t * 0.014, z + 0.042 - t * 0.014])); }
        }
        const f1 = art.front(yF - 0.015);
        Object.entries(by).forEach(([k, l], i) => art.flat('page.cover.' + i, 'paper', k === 'ink' ? kDark : lin(+k), l, f1));
        // the keypad and the number chosen
        const kz = pz0 - 0.025;
        box('key', 'plastic', -0.08, 0.08, yF - 0.02, yF + 0.004, kz - 0.17, kz, 0.004, lin(0x2a2c32));
        for (let i = 0; i < 12; i++) { const x = -0.048 + (i % 3) * 0.048, z = kz - 0.03 - Math.floor(i / 3) * 0.037; box('key.' + i, 'plastic', x - 0.017, x + 0.017, yF - 0.026, yF - 0.018, z - 0.013, z + 0.013, 0.003, i === 9 ? kRed : i === 11 ? lin(0x2a9a4a) : kCard); }
        box('display', 'screen', -xe, -0.1, yF - 0.01, yF + 0.004, kz - 0.09, kz - 0.01, 0, lin(0x1a0806), sharp);
        art.flat('display.figure', 'bulb', lin(0xff4030), art.figures(String(1000 + Math.floor(R() * 8999)), (-xe - 0.1) / 2, kz - 0.072, 0.044), art.front(yF - 0.011));
        box('bill', 'stainless', 0.1, xe, yF - 0.012, yF + 0.004, kz - 0.17, kz - 0.01, 0.003, kSteel);
        box('bill.slot', 'bulb', 0.12, xe - 0.02, yF - 0.015, yF - 0.01, kz - 0.09, kz - 0.078, 0, lin(0x40e070), sharp);
      }
      const sz = 0.3;
      for (const [x, j] of [[-0.19, 0], [0.19, 1]]) { lathe('speaker.' + j, 'chrome', [x, yF + 0.004, sz], [0, -1, 0], [[0, 0.15], [0.014, 0.15], [0.02, 0.138]], N(32, 10), kSteel); lathe('speaker.' + j + '.cloth', 'fabric', [x, yF - 0.014, sz], [0, -1, 0], [[0, 0.134], [0.006, 0.12], [0.012, 0.05]], N(28, 8), lin(0x1e1e22)); }
    }
    // the art down a cabinet's side: the panel's outline, printed
    const FS = F.screens, sideArt = (m, pts, x, sg, i) => { const [, , cols, , w, h] = FS.GROUPS.side, ys = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), a = Math.min(...ys), b = Math.max(...ys), z1 = Math.max(...zs), q = Math.min(1, ((b - a) / z1) / (w / h)), v0 = 1; void v0;
      const U = ([y, z]) => { const f = sg > 0 ? (y - a) / (b - a) : (b - y) / (b - a); return [((i % cols) + 0.5 + (f - 0.5) * q * 0.98) * w / 2048, 1 - (h * (1 - (z / z1) * 0.98 - 0.01)) / 2048]; }, X = x + sg * 0.0009, P = (p) => [X, p[0], p[1]], n = [sg, 0, 0];
      m.as(sg < 0 ? 'side.0' : 'side.1', 'print.panels', () => { const c = pts.length === 6 ? [pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]] : pts; for (let j = 1; j + 1 < c.length; j++) { const A = c[0], B = c[j], C = c[j + 1], t = sg > 0 ? [A, B, C] : [A, C, B]; m.triUV(P(t[0]), P(t[1]), P(t[2]), n, [1, 1, 1], null, null, null, U(t[0]), U(t[1]), U(t[2])); } }, { solid: false, joint: true, sharp: true }); };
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
        // (its art: the sign, both sides, stripes on the front; a T-molding down each edge)
        const gi = Math.floor(R() * 16), sa = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9][Math.floor(R() * 10)]; FS.put(m, 'marquee', 'sign', gi, ix0 + 0.008, ix1 - 0.008, H - 0.322, H - 0.048, yf + 0.1, -1, { fit: true }); sideArt(m, side, x0, -1, sa); sideArt(m, side, x1, 1, sa);
        if (hi) for (const [q, x] of [[0, x0 + t / 2], [1, x1 - t / 2]]) m.as('side.trim.' + q, 'rubber', () => K.sweepPath(m, [[x, yf + 0.0605, 0.004], [x, yf - 0.0005, zp], [x, yf - 0.0005, 1.02], [x, yf + 0.0995, H - 0.004]], [[-t / 2 - 0.0005, -0.004], [t / 2 + 0.0005, -0.004], [t / 2 + 0.0005, 0.004], [-t / 2 - 0.0005, 0.004]], kBlack, [1, 0, 0], { smooth: false }), { joint: true });
        box('marquee.top', 'plastic', ix0, ix1, yf + 0.1, yb - 0.01, H - 0.045, H - 0.004, N(0.004, 0), kBlack);
        if (hi) {
          // (the coin door in its frame with a lock and two return cups; a card of instructions each side of the
          // buttons; start buttons on the panel's face; a grille over the speaker; metal strips holding the sign; a vent behind)
          const f = yf + 0.064; for (const [a, b, c, d] of [[-0.132, 0.132, 0.7, 0.712], [-0.132, 0.132, 0.408, 0.42], [-0.132, -0.12, 0.4195, 0.7005], [0.12, 0.132, 0.4195, 0.7005]]) box('coin.frame', 'powder', a, b, f - 0.004, f + 0.02, c, d, 0.002, kDark); lathe('coin.lock', 'chrome', [0, f + 0.001, 0.54], [0, -1, 0], [[0, 0.011], [0.006, 0.01]], 12, kSteel); for (const x of [-0.05, 0.05]) { box('coin.cup', 'powder', x - 0.024, x + 0.024, f - 0.006, f + 0.001, 0.445, 0.505, 0.003, kDark); box('coin.lip', 'chrome', x - 0.024, x + 0.024, f - 0.012, f - 0.0055, 0.445, 0.452, 0.002, kSteel); }
          for (const x of [-0.05, 0.05]) lathe('button.start', 'plastic', [x, yf + 0.0045, 0.915], [0, -1, 0], [[0, 0.013], [0.007, 0.012]], 12, x < 0 ? lin(0xf0f0ea) : kG2); for (const x of [ix0 + 0.09, ix1 - 0.09]) { box('card', 'paper', x - 0.05, x + 0.05, yf + 0.045, yf + 0.11, zt - 0.001, zt + 0.0035, 0, lin(0xf2ecd8)); box('card', 'paper', x - 0.042, x + 0.042, yf + 0.09, yf + 0.102, zt + 0.003, zt + 0.0072, 0, kG); for (let i = 0; i < 2; i++) box('card', 'paper', x - 0.042, x + 0.03 - i * 0.014, yf + 0.055 + i * 0.016, yf + 0.061 + i * 0.016, zt + 0.003, zt + 0.0072, 0, kDark); }
          for (const z of [H - 0.333, H - 0.046]) box('marquee.strip', 'aluminum', ix0 + 0.002, ix1 - 0.002, yf + 0.092, yf + 0.102, z - 0.004, z + 0.012, 0.002, kSteel); for (let i = 0; i < 7; i++) box('vent', 'powder', -0.12, 0.12, yb - 0.0105, yb - 0.0062, H - 0.32 + i * 0.026, H - 0.31 + i * 0.026, 0, lin(0x3a3c40)); box('vent.door', 'plastic', ix0 + 0.06, ix1 - 0.06, yb - 0.0105, yb - 0.0055, 0.25, 1.25, 0.002, kDark); lathe('vent.lock', 'chrome', [0, yb - 0.006, 1.2], [0, 1, 0], [[0, 0.01], [0.005, 0.009]], 10, kSteel);
        }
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
        if (hi) {
          // a kick plate, the back's vent and door, how to play on two cards by the screen, the name along the deck's front
          box('kick', 'powder', x0 + 0.006, x1 - 0.006, yF - 0.006, yF + 0.002, 0.012, 0.1, 0, kDark, sharp); F.words(m, 'deck.words', 'plastic', ['HIGH SCORE', 'PLAYER ONE', 'PRESS START'][Math.floor(R() * 3)], 0, zd - 0.072, 0.045, yf - 0.003, yf + 0.001, lin(0xf8f4e8));
          for (const [a, b] of [[x0 + 0.012, x0 + 0.07], [x1 - 0.07, x1 - 0.012]]) { const q = (t) => add(add(A, scl(n, 0.001)), scl(v, t)); tslab('cards', 'paper', a, b, q(0.16), q(0.36), 0.004, lin(0xf8e8a0), { sharp: true }); for (let i = 0; i < 6; i++) tslab('cards.line', 'paper', a + 0.008, b - (i % 2 ? 0.016 : 0.008), add(q(0.18 + i * 0.028), scl(n, 0.0012)), add(q(0.188 + i * 0.028), scl(n, 0.0012)), 0.005, i ? kDark : lin(0xc82a2a), { sharp: true }); }
          for (let i = 0; i < 7; i++) box('vent', 'iron', -0.14, 0.14, yb - 0.001, yb + 0.003, H - 0.3 + i * 0.03, H - 0.288 + i * 0.03, 0, kDark, sharp);
          for (const sg of [-1, 1]) FS.side(m, 'body.art', 'side', Math.floor((s.colors.seed | 0) >>> 0) % 10, yb - 0.27, yb - 0.02, 0.16, 0.66, sg < 0 ? x0 : x1, sg, { fit: true });
        }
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
        box('marquee', 'screen', x0 + 0.06, x1 - 0.06, yC - 0.012, yC + 0.004, H - 0.32, H - 0.16, N(0.004, 0), kG); FS.put(m, 'marquee', 'sign', 6, x0 + 0.066, x1 - 0.066, H - 0.314, H - 0.166, yC - 0.012, -1, { fit: true });
        sideArt(m, [[yC, 0], [yb, 0], [yb, H], [yC + 0.15, H], [yC, H - 0.15]], x0, -1, 3); sideArt(m, [[yC, 0], [yb, 0], [yb, H], [yC + 0.15, H], [yC, H - 0.15]], x1, 1, 3);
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
        if (hi) {
          // (start and view buttons on the dash, a coin plate by the knees, grip tape and bolts on the platform, piped seat, vents over the seat, a lit edge)
          const yd = yC - 0.28; for (const [x, k] of [[-0.23, 0xe84a4a], [-0.17, 0xf0c83a], [0.17, 0x4ad86a], [0.23, 0x4a8ae8]]) { lathe('dash.collar', 'chrome', [x, yd + 0.001, 0.8], [0, -1, 0], [[0, 0.023], [0.004, 0.022], [0.0045, 0.018]], 14, kSteel); lathe('dash.button', 'lamp', [x, yd - 0.0028, 0.8], [0, -1, 0], [[0, 0.016], [0.008, 0.0145]], 12, lin(k)); }
          for (const g of [-1, 1]) { const xa = g < 0 ? -0.32 : 0.16, xb = xa + 0.16; box('coin.plate', 'stainless', xa, xb, yC - 0.007, yC + 0.002, 0.4, 0.62, 0.002, kSteel); box('coin.slot', 'lamp', xa + 0.055, xb - 0.055, yC - 0.0102, yC - 0.006, 0.53, 0.59, 0, lin(0xe04a2a), sharp); box('coin.cup', 'plastic', xa + 0.04, xb - 0.04, yC - 0.0108, yC - 0.006, 0.425, 0.475, 0, kBlack, sharp); lathe('coin.lock', 'chrome', [xa + 0.025, yC - 0.0065, 0.51], [0, -1, 0], [[0, 0.01], [0.005, 0.009]], 10, kDark); }
          for (const g of [-1, 1]) { const xa = g < 0 ? x0 + 0.03 : 0.275, xb = g < 0 ? -0.275 : x1 - 0.03; box('platform.grip', 'treadplate', xa, xb, yf + 0.04, yC - 0.03, 0.0385, 0.0432, 0, lin(0x6a6e74), sharp); box('platform.edge', 'lamp', g < 0 ? x0 - 0.0026 : x1 - 0.001, g < 0 ? x0 + 0.001 : x1 + 0.0026, yf + 0.03, yC - 0.02, 0.014, 0.022, 0, kG2, sharp); for (const y of [yf + 0.02, yC - 0.018]) lathe('platform.bolt', 'chrome', [g * (W / 2 - 0.02), y, 0.0392], [0, 0, 1], [[0, 0.008], [0.004, 0.0065]], 6, kSteel); }
          const kp = lin(0xf0eee8); for (const x of [-0.15, 0.15]) box('seat.pipe', 'vinyl', x - 0.004, x + 0.004, sy0 + 0.05, sy1 - 0.025, 0.4488, 0.4535, 0, kp, sharp); for (let i = 1; i < 4; i++) box('seat.seam', 'vinyl', -0.142, 0.142, sy0 + 0.05 + i * 0.09, sy0 + 0.056 + i * 0.09, 0.4488, 0.4527, 0, kp, sharp);
        }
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
        box('glass.f', 'glass.case', x0 + 2 * pr - 0.002, x1 - 2 * pr + 0.002, yf + pr - 0.003, yf + pr + 0.003, zb, zt, 0, kGlass, pane);
        box('glass.b', 'glass.case', x0 + 2 * pr - 0.002, x1 - 2 * pr + 0.002, yb - pr - 0.003, yb - pr + 0.003, zb, zt, 0, kGlass, pane);
        box('glass.l', 'glass.case', x0 + pr - 0.003, x0 + pr + 0.003, yf + 2 * pr - 0.002, yb - 2 * pr + 0.002, zb, zt, 0, kGlass, pane);
        box('glass.r', 'glass.case', x1 - pr - 0.003, x1 - pr + 0.003, yf + 2 * pr - 0.002, yb - 2 * pr + 0.002, zb, zt, 0, kGlass, pane);
        box('top', 'plastic', x0, x1, yf, yb, zt, H - 0.08, N(0.01, 0), kA);
        box('top.sign', 'screen', x0 + 0.03, x1 - 0.03, yf - 0.01, yf + 0.004, zt + 0.02, H - 0.1, N(0.004, 0), kG);
        box('top.crown', 'screen', x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06, H - 0.084, H, N(0.01, 0), kG2);
        if (hi) { // (its name on the lit sign, stars and hearts on its sides, what to do on its front)
          const kw = lin(0xfdf6e0), kd = lin(0x2a1a2a), w2 = s.players === 'two' ? 'SOFT PRIZES' : 'LUCKY CLAW'; F.words(m, 'top.text', 'gloss', w2, 0, zt + 0.045, 0.085, yf - 0.0142, yf - 0.0096, kd, { wide: x1 - x0 - 0.14 });
          F.words(m, 'body.text', 'gloss', 'WIN', x0 + 0.38 + (x1 - x0 - 0.42) / 2, 0.44, 0.17, yf - 0.0042, yf + 0.0004, kG2, { wide: x1 - x0 - 0.46 }); F.words(m, 'body.text', 'gloss', 'A PAL', x0 + 0.38 + (x1 - x0 - 0.42) / 2, 0.34, 0.07, yf - 0.0042, yf + 0.0004, kw, { wide: x1 - x0 - 0.46 });
          for (const g of [-1, 1]) for (const [y, z, e, id, k] of [[-0.18, 0.5, 0.15, 1, kG2], [0.14, 0.32, 0.12, 0, kG], [0.2, 0.68, 0.07, 1, kw]]) F.motif(m, 'body.art', 'gloss', { o: [g > 0 ? x1 : x0, y, z], u: [0, g, 0], v: [0, 0, 1], w: [g, 0, 0] }, id, e, k, kw);
          for (const x of [x0 + 0.16, x0 + 0.26]) box('body.door.light', 'screen', x - 0.012, x + 0.012, yf - 0.0156, yf - 0.0116, 0.22, 0.25, 0, kG2, sharp);
        }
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
            if (R() < 0.6) { // (a plush animal sitting: body, head, ears, a pale snout, eyes; its face toward the front)
              const nm = 'prize.' + i + '.' + j, hz = zb - 0.003 + r * 1.9, kq = kP.map((v) => Math.min(1, v * 0.55 + 0.4)), ey = (i + j) % 3; lathe(nm, 'fabric', [px, py, zb - 0.003], [0, 0, 1], [[0, r * 0.5], [r * 0.4, r * 0.86], [r * 0.9, r * 0.74], [r * 1.4, r * 0.4]], 8, kP);
              lathe(nm, 'fabric', [px, py, hz - r * 0.72], [0, 0, 1], [[0, r * 0.3], [r * 0.3, r * 0.68], [r * 0.75, r * 0.78], [r * 1.2, r * 0.6], [r * 1.42, r * 0.22]], 8, kP);
              for (const g of [-1, 1]) { rod(nm, 'fabric', [px + g * r * 0.42, py, hz + r * 0.35], [px + g * r * (ey ? 0.62 : 0.5), py, hz + r * (ey ? 0.95 : 1.7)], r * (ey ? 0.26 : 0.18), kP, { n: 6 }); rod(nm, 'fabric', [px + g * r * 0.42, py - r * 0.45, zb + r * 0.24], [px + g * r * 0.6, py - r * 1.08, zb + r * 0.26], r * 0.24, kP, { n: 6 }); }
              lathe(nm + '.face', 'fabric', [px, py - r * 0.62, hz - r * 0.14], [0, -1, 0], [[0, r * 0.34], [r * 0.24, r * 0.2]], 8, kq); for (const g of [-1, 1]) box(nm + '.eye', 'gloss', px + g * r * 0.3 - r * 0.07, px + g * r * 0.3 + r * 0.07, py - r * 0.8, py - r * 0.6, hz + r * 0.18, hz + r * 0.34, 0, kDark, sharp);
            }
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
          // its painted field, the lit arrows and spots in it, drop targets, a wire ramp, the ball
          const G0 = Math.floor(R() * 10), ym = yf + 0.03 + (L - 0.03) / 2, v1 = along(0, 1), hl = (L - 0.03) / 2 / v1[1], CL = [0xffe04a, 0xff5a4a, 0x5ae08a, 0x5ac8ff, 0xff8ae0].map(lin); FS.lay(m, 'field', 'side', G0, at(0, ym, 0), [1, 0, 0], W / 2 - 0.042, v1, hl - 0.002, { fit: true, nx: 2 });
          const spot = (x, y, k, r = 0.011) => lathe('field.lamp', 'bulb', at(x * sx, yf + L * y, -0.002), nP, [[0, r], [0.0042, r]], 10, k);
          for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.37; spot(0.13 * Math.sin(a), 0.36 + 0.09 * Math.cos(a), CL[i % 5]); } for (let i = 0; i < 4; i++) spot(0, 0.24 + i * 0.045, CL[(i + 1) % 5], 0.008); for (let i = 0; i < 4; i++) spot(-0.12 + i * 0.08, 0.83, CL[i], 0.009); for (const x of [-0.22, 0.17]) spot(x, 0.3, CL[1], 0.012);
          for (let i = 0; i < 4; i++) { const y = yf + L * (0.44 + i * 0.045); m.as('target', 'plastic', () => K.rbox(m, at(-0.235 * sx, y, 0.012), v1, 0.017, nP, 0.015, [1, 0, 0], 0.003, 0, CL[(i + G0) % 5]), { joint: true }); }
          for (const d of [0, 0.036]) { const P = [[0.2, 0.42, 0.001], [0.2, 0.56, 0.036], [0.17, 0.72, 0.05], [0.08, 0.8, 0.052], [-0.08, 0.8, 0.052], [-0.17, 0.72, 0.05], [-0.2, 0.6, 0.036], [-0.2, 0.52, 0.001]].map(([x, y, u]) => at((x - Math.sign(x) * d) * sx, yf + L * (y - (y > 0.75 ? d * 0.9 : 0)), u)); for (let j = 1; j < P.length; j++) rod('ramp', 'chrome', P[j - 1], P[j], 0.0035, kSteel, { n: 6 }); }
          lathe('ball', 'chrome', at(x1 - 0.068, yf + 0.1, 0.0005), nP, [[0, 0.004], [0.004, 0.0105], [0.0135, 0.0135], [0.023, 0.0105], [0.027, 0.004]], 10, lin(0xe8eaec));
          const sideOf = (x, sg) => FS.side(m, 'cabinet.art', 'side', G0, yf + 0.05, yc1 - 0.03, zf1 + 0.02, zPf(yf) - 0.03, x, sg, { fit: true }); sideOf(x0 + 0.01, -1); sideOf(x1 - 0.01, 1);
          for (const [x, sg] of [[x0 + 0.02, -1], [x1 - 0.02, 1]]) FS.side(m, 'backbox.art', 'side', G0, yc1 - 0.205, yc1 - 0.015, zf1 + ct + 0.04, H - 0.03, x, sg, { fit: true });
          FS.put(m, 'translite.art', 'side', G0, x0 + 0.056, x1 - 0.056, zf1 + ct + 0.206, H - 0.046, yc1 - 0.226, -1, { fit: true });
          const T = [['NEON', 'SUNSET'], ['STAR', 'RALLY'], ['MOON', 'PATROL'], ['ROAD', 'HOG'], ['BUG', 'HUNT'], ['THUNDER', 'STRIKE'], ['KICK', 'MASTER'], ['DISCO', 'SUN'], ['BONE', 'FIRE'], ['WAVE', 'RIDER']][G0], zt = H - 0.05; for (const z of [zt - 0.14, zf1 + ct + 0.215]) box('translite.band', 'gloss', x0 + 0.075, x1 - 0.075, yc1 - 0.2285, yc1 - 0.222, z, z + 0.125, 0, lin(0x12101c), sharp); F.words(m, 'translite.words', 'gloss', T[0], 0, zt - 0.121, 0.087, yc1 - 0.232, yc1 - 0.2255, lin(0xfff4c8), { wide: W - 0.18 }); F.words(m, 'translite.words', 'gloss', T[1], 0, zf1 + ct + 0.234, 0.087, yc1 - 0.232, yc1 - 0.2255, lin(0xfff4c8), { wide: W - 0.18 });
          F.words(m, 'score.words', 'lamp', String(1 + Math.floor(R() * 8)) + String(100000 + Math.floor(R() * 89999) * 10), 0, zf1 + ct + 0.07, 0.07, yc1 - 0.2305, yc1 - 0.2255, lin(0xff9a2a), { wide: W - 0.3 });
          rod('lane.plunger', 'chrome', at(x1 - 0.09, yf + 0.04, 0.006), at(x1 - 0.09, yf + 0.04 + L * 0.7, 0.006), 0.008, kSteel, { n: 6 });
        }
        for (const [x, y, j] of [[x0 + 0.06, yf + 0.06, 0], [x1 - 0.06, yf + 0.06, 1], [x1 - 0.06, yc1 - 0.06, 2], [x0 + 0.06, yc1 - 0.06, 3]]) {
          box('leg.' + j, 'chrome', x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0.04, zAt(y) + 0.01, N(0.004, 0), kSteel);
          box('leg.' + j + '.foot', 'chrome', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.044, N(0.006, 0), kSteel);
        }
        const zTop = zTop0;
        tslab('glass', 'glass.case', x0 + 0.04, x1 - 0.04, [0, yf + 0.06, zTop(yf + 0.06) + 0.002], [0, yc1 - 0.23, zTop(yc1 - 0.23) + 0.002], 0.006, kGlass, { sharp: true, solid: false });
        box('glass.lockdown', 'chrome', x0 + 0.02, x1 - 0.02, yf - 0.004, yf + 0.025, zTop(yf) - 0.012, zTop(yf) + 0.028, N(0.006, 0), kSteel);
        box('backbox', 'plastic', x0 + 0.02, x1 - 0.02, yc1 - 0.22, yc1, zf1 + ct - 0.004, H, N(0.01, 0), kC);
        box('translite', 'screen', x0 + 0.05, x1 - 0.05, yc1 - 0.226, yc1 - 0.216, zf1 + ct + 0.2, H - 0.04, 0, kG, sharp);
        if (hi) box('translite.score', 'screen', x0 + 0.12, x1 - 0.12, yc1 - 0.226, yc1 - 0.216, zf1 + ct + 0.04, zf1 + ct + 0.17, 0, lin(0x1a100c), sharp);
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
        if (hi) { // (what it is on the skirt, a kick rail, the trim round the opening; on the station where the strips drop)
          const xb = x1 - sw, c0 = (x0 + xb) / 2, w = xb - x0, kP = lin(0xe8408a); F.words(m, 'booth.text', 'gloss', 'PHOTO STICKERS', c0, 0.23, 0.13, yf + 0.0364, yf + 0.0404, kP, { wide: w - 0.5 }); for (const g of [-1, 1]) F.motif(m, 'booth.heart', 'gloss', { o: [c0 + g * (w / 2 - 0.13), yf + 0.04, 0.29], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0, 0.09, g < 0 ? kP : lin(0xf0b020), lin(0xffffff));
          box('booth.kick', 'stainless', x0 + 0.02, xb - 0.02, yf + 0.0362, yf + 0.0405, 0.02, 0.12, 0, kSteel, sharp); const sx = x1 - sw / 2, sy = yf + 0.3; F.words(m, 'station.text', 'gloss', 'DECORATE', sx, 1.5, 0.05, sy - 0.0036, sy + 0.0004, lin(0xffffff), { wide: sw - 0.08 }); box('station.slot', 'plastic', sx - 0.09, sx + 0.09, sy - 0.004, sy + 0.0005, 0.72, 0.82, 0, kBlack, sharp); F.rim((u, v, e, f) => box('station.rim', 'chrome', u, v, sy - 0.0075, sy + 0.0005, e, f, 0, kSteel, sharp), sx - 0.105, sx + 0.105, 0.705, 0.835, 0.015); F.words(m, 'station.text', 'gloss', 'STICKERS', sx, 0.875, 0.034, sy - 0.0036, sy + 0.0004, lin(0xffffff), { wide: sw - 0.1 }); box('station.kick', 'stainless', x1 - sw + 0.02, x1 - 0.02, sy - 0.0038, sy + 0.0005, 0.02, 0.12, 0, kSteel, sharp);
        }
        const pi = Math.floor(R() * 5) * 2; box('art.l', 'screen', x0 - 0.006, x0 + 0.002, yf + 0.2, yb - 0.2, 0.3, H - 0.3, 0, kG2, sharp); { const mid = (yf + yb) / 2; FS.side(m, 'art.l', 'tall', pi, mid, yb - 0.2, 0.3, H - 0.3, x0 - 0.006, -1); FS.side(m, 'art.l', 'tall', pi + 2, yf + 0.2, mid, 0.3, H - 0.3, x0 - 0.006, -1); }
        FS.put(m, 'header', 'sign', 9, x0 + 0.02, x1 - sw - 0.02, H - 0.19, H - 0.014, yf, -1, { fit: true });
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
        tslab('glass', 'glass.case', x0 + 0.03, x1 - 0.03, [0, yf + 0.11, zb - 0.002], [0, yf + 0.31, zg - 0.01], 0.008, kGlass, { solid: false });
        box('canopy', 'screen', x0, x1, yf + 0.2, yb, zg - 0.005, H - 0.28, N(0.02, 0), kG); for (let i = 0; i < ns; i++) FS.put(m, 'canopy', 'sign', [9, 15, 4][(i + Math.floor(R() * 3)) % 3], x0 + 0.02 + ((W - 0.04) * i) / ns, x0 + 0.02 + ((W - 0.04) * (i + 1)) / ns, zg + 0.02, H - 0.3, yf + 0.2, -1, { fit: true });
        for (let i = 0; i < ns; i++) FS.put(m, 'body', 'side', [7, 1, 5, 9][i % 4], x0 + 0.03 + ((W - 0.06) * i) / ns, x0 + 0.03 + ((W - 0.06) * (i + 1)) / ns - 0.02, 0.1, zb - 0.2, yf + 0.1, -1, { fit: true });
        // (each station's painted back, a shelf of prizes sliding under it, the coins heaped before it)
        if (hi) {
          const zs = zb + 0.12; for (let i = 0; i < ns; i++) { const a = x0 + 0.03 + ((W - 0.06) * i) / ns, b = x0 + 0.03 + ((W - 0.06) * (i + 1)) / ns; FS.put(m, 'field.art', 'side', [7, 1, 5, 9][i % 4], a + 0.006, b - 0.006, zs + 0.004, zg - 0.012, yf + 0.3, -1, { fit: true }); if (i) box('field.wall', 'chrome', a - 0.004, a + 0.004, yf + 0.292, yf + 0.302, zs, zg - 0.008, 0, kSteel, sharp); }
          box('shelf', 'stainless', x0 + 0.04, x1 - 0.04, yf + 0.215, yf + 0.302, zb - 0.002, zs, 0.004, kSteel); box('shelf.edge', 'bulb', x0 + 0.045, x1 - 0.045, yf + 0.211, yf + 0.217, zs - 0.03, zs - 0.016, 0, kG, sharp);
          for (let i = 0, n = Math.floor(W / 0.085); i < n; i++) { const x = x0 + 0.09 + (i * (W - 0.18)) / (n - 1), k = lin(ART[Math.floor(R() * 6)]), t = Math.floor(R() * 3); if (t === 0) box('prize', 'plastic', x - 0.024, x + 0.024, yf + 0.243, yf + 0.283, zs - 0.001, zs + 0.05, 0.006, k); else if (t === 1) { lathe('prize', 'fabric', [x, yf + 0.262, zs - 0.001], [0, 0, 1], [[0, 0.018], [0.018, 0.024], [0.04, 0.016], [0.05, 0.02], [0.068, 0.016], [0.076, 0.005]], 10, k); } else K && m.as('prize', 'brass', () => K.revolve(m, [x, yf + 0.262, zs - 0.001], [0, 0, 1], [[0, 0.02], [0.034 + R() * 0.02, 0.02]], 12, lin(0xd8a838)), { joint: true }); }
        }
        // (the medals in drifts on the field, two shelves of them, prizes standing at the back)
        if (hi) { const kM = lin(0xd8a838); m.as('medal', 'brass', () => { const L = Math.floor(W * 130); for (let i = 0; i < L; i++) { const u = x0 + 0.06 + R() * (W - 0.12), a = R(), y = yf + 0.165 + a * 0.035, z = zb + 0.002 + (i % 6) * 0.003; K.revolve(m, [u, y, z - 0.002], [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3, 1], [[0, 0.013], [0.003, 0.013]], 7, kM); } }, { solid: false, joint: true }); }
        lathe('dome', 'glass', [0, (yf + 0.2 + yb) / 2, H - 0.285], [0, 0, 1], [[0, Math.min(0.32, W / 4)], [0.08, Math.min(0.3, W / 4 - 0.02)], [0.2, Math.min(0.2, W / 6)], [0.285, 0.02]], N(24, 8), kG2);
        for (let i = 0; i < ns; i++) {
          const cx = x0 + (W * (i + 0.5)) / ns;
          box('tray.' + i, 'stainless', cx - 0.14, cx + 0.14, yf, yf + 0.115, zb - 0.16, zb - 0.1, N(0.008, 0), kSteel);
          if (hi) box('tray.' + i + '.slot', 'plastic', cx - 0.05, cx + 0.05, yf + 0.13, yf + 0.16, zb - 0.002, zb + 0.004, 0, kBlack, sharp);
        }
        break;
      }
      case 'jukewall': {
        // the touchscreen on the wall: a glossy black slab edged in light, covers in a grid on its
        // screen, the bill slot and the card reader under it
        const art = F.faceArt(m), zs0 = 0.2, sx = W / 2 - 0.045, kIn = [0x141a3a, 0x2a1238, 0x0e2a30][Math.floor(R() * 3)];
        box('body', 'gloss', x0, x1, yf + 0.012, yb, 0, H, N(0.018, 0), kBlack, { as: { wall: true } });
        for (const [a, b, c, d, j] of [[x0 + 0.012, x0 + 0.026, 0.05, H - 0.05, 0], [x1 - 0.026, x1 - 0.012, 0.05, H - 0.05, 1], [x0 + 0.05, x1 - 0.05, H - 0.026, H - 0.012, 2]]) box('light.' + j, 'bulb', a, b, yf + 0.006, yf + 0.018, c, d, 0, kG, sharp);
        box('screen', 'screen', -sx, sx, yf, yf + 0.016, zs0, H - 0.05, 0, lin(kIn), sharp);
        if (hi) {
          const f1 = art.front(yf - 0.001), z1 = H - 0.05, tile = (2 * sx - 0.06) / 3, by = {};
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const k = ART[(Math.floor(R() * 8))], a = -sx + 0.015 + c * (tile + 0.015), b = z1 - 0.3 - (r + 1) * (tile * 0.8 + 0.015); if (b > zs0 + 0.05) (by[k] = by[k] || []).push([a, a + tile, b, b + tile * 0.8]); }
          { let i = Math.floor(R() * 20); for (const l of Object.values(by)) for (const [a, b, c, d] of l) { i += 7; FS.put(m, 'screen.cover', i % 2 ? 'tall' : 'tv', i % 2 ? i % 10 : [2, 6, 8, 12, 10, 7][i % 6], a, b, c, d, yf - 0.0002, -1, { fit: true }); } }
          // (what is playing: its cover, two lines for its name, the bar along the bottom)
          FS.put(m, 'screen.cover', 'tall', Math.floor(R() * 10), -sx + 0.02, -sx + 0.22, z1 - 0.24, z1 - 0.04, yf - 0.0002, -1, { fit: true });
          art.flat('screen.name', 'screen', lin(0xe8ecf4), [[-sx + 0.25, sx - 0.03, z1 - 0.215, z1 - 0.207]], f1);
          art.flat('screen.done', 'screen', kG2, [[-sx + 0.25, -sx + 0.25 + (2 * sx - 0.28) * (0.2 + R() * 0.6), z1 - 0.219, z1 - 0.203]], art.front(yf - 0.0022));
          { const S = [['NIGHT BUS', 'THE LOW TIDES'], ['OLD DOG', 'RAY MARLOW'], ['PAPER MOON', 'KITTY VALE'], ['SLOW TRAIN', 'JUNE AND CO'], ['HOT ASPHALT', 'THE FENDERS'], ['LAST CALL', 'DEL RIO SIX']][Math.floor(R() * 6)], w = 2 * sx - 0.28, wr = (t, z, h, k) => { const q = Math.min(h, w / F.wordsWide(t, 1)); F.words(m, 'screen.words', 'screen', t, -sx + 0.25 + F.wordsWide(t, q) / 2, z, q, yf - 0.0036, yf + 0.0004, k); }; wr(S[0], z1 - 0.095, 0.042, lin(0xf4f6fa)); wr(S[1], z1 - 0.155, 0.03, kG2); }
          art.flat('screen.bar', 'screen', kG, [[-sx + 0.02, sx - 0.02, zs0 + 0.015, zs0 + 0.035]], f1);
        }
        box('slot', 'plastic', -sx + 0.03, -sx + 0.17, yf - 0.004, yf + 0.016, 0.07, 0.13, N(0.004, 0), lin(0x3a3c40));
        if (hi) box('slot.mouth', 'bulb', -sx + 0.045, -sx + 0.155, yf - 0.006, yf, 0.095, 0.105, 0, lin(0x40e070), sharp);
        box('reader', 'plastic', sx - 0.13, sx - 0.03, yf - 0.012, yf + 0.016, 0.05, 0.15, N(0.006, 0), lin(0x2a2c30));
        if (hi) box('reader.slit', 'chrome', sx - 0.115, sx - 0.045, yf - 0.014, yf - 0.01, 0.095, 0.103, 0, kSteel, sharp);
        return { wall: true, probes, mount: 'wall', clearance: { front: 0.8, back: 0, side: 0 } };
      }
      case 'jukebox': {
        if (s.look) { jukebox(); break; }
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
          if (hi) {
            // (a chrome ring and a lit one round each cone, a tweeter over it, a mesh foot with its badge)
            const xm = (a + b) / 2, ys = yC + 0.02, bk = [0, -1, 0]; m.as('speaker.' + j + '.ring', 'chrome', () => K.torus(m, [xm, ys - 0.004, 0.9], bk, 0.135, 0.008, 28, 6, kSteel), { joint: true }); m.as('speaker.' + j + '.lit', 'lamp', () => K.torus(m, [xm, ys - 0.002, 0.9], bk, 0.151, 0.005, 28, 5, kG), { joint: true }); lathe('speaker.' + j + '.cap', 'chrome', [xm, ys - 0.019, 0.9], bk, [[0, 0.036], [0.008, 0.03], [0.014, 0.012]], 14, kSteel);
            for (const g of [-1, 1]) lathe('speaker.' + j + '.bolt', 'chrome', [xm + g * 0.13, ys + 0.001, 0.77], bk, [[0, 0.008], [0.005, 0.006]], 8, kSteel);
            box('speaker.' + j + '.mesh', 'perforated', a + 0.045, b - 0.045, ys - 0.006, ys + 0.002, 0.2, 0.62, 0.002, lin(0x2c2c32)); for (let i = 0; i < 6; i++) box('speaker.' + j + '.meter', 'lamp', a + 0.06 + i * ((b - a - 0.12) / 6), a + 0.06 + (i + 0.72) * ((b - a - 0.12) / 6), ys - 0.0095, ys - 0.0052, 0.3, 0.34 + 0.035 * ((i * 5 + j * 3) % 7), 0, i % 2 ? kG : kG2, sharp);
          }
        }
        if (hi) {
          // (under its picture: speakers' edge lights, start buttons on a sill, the coin doors; round the stage a lit edge, feet marked on the pads)
          for (const g of [-1, 1]) { const xs = g * (W / 2 - 0.405); box('body.light', 'lamp', xs - 0.012, xs + 0.012, yC - 0.005, yC + 0.002, 0.3, H - 0.46, 0.0015, kG2); }
          box('sill', 'stainless', x0 + 0.46, x1 - 0.46, yC - 0.07, yC + 0.002, 0.845, 0.885, 0.006, lin(0x3a3c40)); for (const cx of pads) for (const [d, k] of [[-0.11, 0xf0c83a], [0, 0x4ad86a], [0.11, 0xf0c83a]]) lathe('sill.button', 'lamp', [cx + d, yC - 0.036, 0.8845], [0, 0, 1], [[0, 0.017], [0.008, 0.015]], 12, lin(k));
          for (const g of [-1, 1]) { const xa = g * 0.13 - 0.1, xb = g * 0.13 + 0.1; box('coin.door', 'stainless', xa, xb, yC - 0.007, yC + 0.002, 0.42, 0.7, 0.002, lin(0x8a8e94)); box('coin.slot', 'lamp', g * 0.13 - 0.03, g * 0.13 + 0.03, yC - 0.0102, yC - 0.006, 0.59, 0.66, 0, lin(0xe04a2a), sharp); box('coin.cup', 'plastic', g * 0.13 - 0.045, g * 0.13 + 0.045, yC - 0.0108, yC - 0.006, 0.445, 0.505, 0, lin(0x101012), sharp); lathe('coin.lock', 'chrome', [g * 0.13 + 0.07, yC - 0.0065, 0.56], [0, -1, 0], [[0, 0.01], [0.005, 0.009]], 10, kSteel); }
          const n = Math.round((W - 0.1) / 0.24), w = (W - 0.1) / n; for (let i = 0; i < n; i++) box('stage.light', 'lamp', x0 + 0.05 + i * w + 0.02, x0 + 0.05 + (i + 1) * w - 0.02, yf - 0.0028, yf + 0.001, 0.045, 0.062, 0, i % 2 ? kG : kG2, sharp);
          pads.forEach((cx, p) => { const py = (yf + yC) / 2 + 0.05, c = pw / 3; for (const [i, j9] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { box('pad.' + p + '.plate', 'stainless', cx + i * c - c * 0.42, cx + i * c + c * 0.42, py + j9 * c - c * 0.42, py + j9 * c + c * 0.42, zs + 0.0042, zs + 0.0086, 0, lin(0x7a7e86), sharp); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lathe('pad.' + p + '.bolt', 'chrome', [cx + i * c + u * c * 0.35, py + j9 * c + v * c * 0.35, zs + 0.0082], [0, 0, 1], [[0, 0.007], [0.0036, 0.005]], 6, kSteel); }
            for (const [dx, dy, q] of [[0, 1, 0], [0, -1, 1], [-1, 0, 2], [1, 0, 3]]) { const s9 = c * 0.3, ux = -dy, uy = dx, ox = cx + dx * c, oy = py + dy * c, P = (n9, l) => T.prism('pad.' + p + '.' + n9 + '.' + q, 'gloss', l.slice().reverse().map(([a9, b9]) => [ox + ux * a9 * s9 + dx * b9 * s9, oy + uy * a9 * s9 + dy * b9 * s9]), zs + 0.0082, zs + 0.0122, 0, lin(0xfafaf4)); P('head', [[0.95, 0.05], [0, 0.95], [-0.95, 0.05]]); P('tail', [[0.36, -0.9], [0.36, 0.055], [-0.36, 0.055], [-0.36, -0.9]]); } });
        }
        box('marquee', 'screen', x0 + 0.34, x1 - 0.34, yC + 0.02, yb - 0.02, H - 0.304, H, N(0.012, 0), kG); FS.put(m, 'marquee', 'sign', [14, 10, 11][Math.floor(R() * 3)], x0 + 0.36, x1 - 0.36, H - 0.285, H - 0.02, yC + 0.02, -1, { fit: true }); { const pi = Math.floor(R() * 5) * 2 + 1; for (const [a, b] of [[x0, x0 + 0.34], [x1 - 0.34, x1]]) FS.put(m, a < 0 ? 'speaker.0' : 'speaker.1', 'tall', pi, a + 0.03, b - 0.03, 1.1, H - 0.14, yC + 0.02, -1, { fit: true }); }
        break;
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }
})();
