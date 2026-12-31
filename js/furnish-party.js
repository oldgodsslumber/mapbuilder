// Karaoke and club gear for the furniture catalog (VENUE_ENGINE_PLAN.md phase 6). Four families.
// `showgear`: a karaoke machine (tower, cart or console: the song unit, its amplifier, two mics, the
// song tablet), a mic on its stand, a low stage deck (things stand on it at z = h), the karaoke
// host's desk, a DJ's desk with its decks and mixer, a speaker (a stack, a column, one on a tripod).
// `partylight`: what hangs over a dance floor or a singing room, from the ceiling (top at z = h): a
// bar of par cans, a moving head, a mirror ball, a cluster of beams, a glowing tube. Each gives colored
// light (meta.lights, as js/furnish-lights.js's do; js/interiors.js I.planLights).
// `litfloor`: a dance floor of glowing tiles in a black frame, walked on.
// `banquette`: a padded bench as long as its wall, and its corners: singing rooms, clubs' booths.
// Front toward -y (the crowd); a desk's operator stands at +y. No words or logos on anything.
// Loads after js/furnish-equipment.js (F.kitTools, F.faceArt) and js/furnish-shelving.js (F.boxer).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit } = K;
  const pick = F.pick;
  const sharp = { as: { sharp: true } };
  const kBlack = lin(0x141416), kDark = lin(0x222226), kGray = lin(0x4a4c52), kSteel = lin(0xd8dadc), kAl = lin(0xb8bcc2), kGold = lin(0xc8a24a);
  // the colors light comes in
  const GEL = { magenta: 0xff3ab8, blue: 0x3a62ff, cyan: 0x2ad8f0, amber: 0xffa63a, red: 0xff3a30, violet: 0x9a4aff, green: 0x3ae86a, white: 0xfff0dc };
  F.GEL = GEL;

  // ---- show gear ---------------------------------------------------------------------------------
  const SG = {
    machine: { tower: { w: [0.46, 0.56], d: [0.42, 0.5], h: [1.15, 1.4] }, cart: { w: [0.52, 0.64], d: [0.42, 0.5], h: [1.2, 1.4] }, console: { w: [0.85, 1.2], d: [0.4, 0.48], h: [0.78, 0.92] } },
    mic: { round: { w: [0.26, 0.3], d: [0.26, 0.3], h: [1.35, 1.6] }, boom: { w: [0.26, 0.3], d: [0.5, 0.56], h: [1.4, 1.62] } },
    deck: { plain: { w: [1.0, 4.8], d: [0.8, 2.6], h: [0.15, 0.32] }, edge: { w: [1.0, 4.8], d: [0.8, 2.6], h: [0.15, 0.32] } },
    host: { table: { w: [1.1, 1.6], d: [0.55, 0.7], h: [1.08, 1.2] }, case: { w: [0.62, 0.9], d: [0.55, 0.65], h: [1.2, 1.35] }, podium: { w: [0.62, 0.85], d: [0.5, 0.6], h: [1.25, 1.4] } },
    dj: { panel: { w: [1.5, 2.6], d: [0.7, 0.85], h: [1.2, 1.32] }, lightbox: { w: [1.5, 2.6], d: [0.7, 0.85], h: [1.2, 1.32] }, truss: { w: [1.5, 2.6], d: [0.7, 0.85], h: [1.2, 1.32] }, plinth: { w: [1.5, 2.6], d: [0.7, 0.85], h: [1.2, 1.32] }, boards: { w: [1.5, 2.6], d: [0.7, 0.85], h: [1.2, 1.32] } },
    speaker: { stack: { w: [0.52, 0.66], d: [0.52, 0.66], h: [1.45, 1.8] }, column: { w: [0.38, 0.46], d: [0.44, 0.54], h: [1.85, 2.1] }, tripod: { w: [0.7, 0.8], d: [0.7, 0.8], h: [1.8, 2.05] } },
  };
  const LOOKS = [...new Set(Object.values(SG).flatMap((k) => Object.keys(k)))];
  const sizeOf = (s) => (SG[s.kind] || {})[s.look] || Object.values(SG[s.kind] || SG.mic)[0];
  F.family({
    id: 'showgear', name: 'Karaoke and DJ gear', kind: 'stage',
    budget: (s) => ({ l0: { machine: 18000, mic: 6500, deck: 12000, host: 18000, dj: 26000, speaker: 22000 }[s.kind], l1: { machine: 500, mic: 200, deck: 200, host: 600, dj: 1000, speaker: 500 }[s.kind] }),
    slots: {
      kind: Object.keys(SG), look: LOOKS,
      finish: ['black', 'charcoal', 'white', 'wood'],
      decks: ['records', 'players'],
      gel: Object.keys(GEL),
      top: ['wood', 'carpet', 'black'],
    },
    dims: { w: (s) => sizeOf(s).w, d: (s) => sizeOf(s).d, h: (s) => sizeOf(s).h },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.look !== undefined && !SG[s.kind][s.look]) out.push(`a ${s.kind} has no ${s.look} look`);
      if (s.kind === 'speaker' && ['wood', 'white'].includes(s.finish) && s.look === 'tripod') out.push('a speaker on a tripod is black or charcoal');
      if (['truss'].includes(s.look) && s.finish === 'wood') out.push('a truss desk is not wood');
      if (s.look === 'boards' && s.finish !== undefined && s.finish !== 'wood') out.push('a boarded desk is wood');
      return out;
    },
    styles: {
      room: { kind: ['machine'], finish: ['black', 'charcoal', 'white'] },
      snack: { kind: ['machine'], look: ['cart', 'console', 'tower'], finish: ['black', 'wood'] },
      stage: { kind: ['mic', 'deck', 'host', 'speaker'] },
      club: { kind: ['dj', 'speaker'], look: ['panel', 'lightbox', 'truss', 'stack', 'column'], finish: ['black', 'charcoal', 'white'] },
      goth: { kind: ['dj', 'speaker'], look: ['plinth', 'panel', 'boards', 'stack'], finish: ['black', 'wood', 'charcoal'], gel: ['violet', 'red', 'blue'] },
      loft: { kind: ['dj', 'speaker'], look: ['boards', 'truss', 'plinth', 'stack', 'tripod'], finish: ['wood', 'black', 'charcoal'], decks: ['records'] },
    },
    palette(s, r) {
      const wood = F.STAIN[pick(['walnut', 'espresso', 'honey', 'ebony'], r)];
      return { body: { black: 0x17171a, charcoal: 0x3a3c42, white: 0xe6e4de, wood }[s.finish] || 0x17171a, wood, carpet: pick([0x6a1e2a, 0x2a2a30, 0x1e2a4a, 0x3a1e4a], r), glow: GEL[s.gel] || GEL.magenta, seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      switch (s.kind) {
        case 'machine': return ['unit', 'unit.display', 'amp', 'amp.knob', 'mic.0', 'mic.1', 'tablet'];
        case 'mic': return ['base', 'pole', 'clip', 'mic'];
        case 'deck': return ['skirt', 'deck', ...(s.look === 'edge' ? ['glow'] : [])];
        case 'host': return ['laptop', 'mixer', 'mic'];
        case 'dj': return ['top', 'mixer', 'mixer.knob', 'deck.0', 'deck.1', 'laptop'];
        default: return ['cabinet', 'grille'];
      }
    },
    build: (s, lod, m) => buildShow(s, lod, m),
  });

  function buildShow(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, foot, corners, tslab } = T, A = F.faceArt(m), R = F.rng((s.colors.seed | 0) + 5);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kW = lin(s.colors.wood), kG = lin(s.colors.glow), bMat = s.finish === 'wood' ? 'oak' : s.finish === 'white' ? 'gloss' : 'powder';
    const probes = [{ name: 'height', size: 'h', value: H, range: sizeOf(s).h }];
    const meta = (o = {}) => Object.assign({ probes, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } }, o);
    // a caster's wheel (a block, far off)
    const wheel = (i, x, y, r, w) => (hi ? lathe('caster.' + i, 'rubber', [x - w / 2, y, r], [1, 0, 0], [[0, r], [w, r]], 16, kBlack) : box('caster.' + i, 'rubber', x - w / 2, x + w / 2, y - r * 0.8, y + r * 0.8, 0, 2 * r, 0, kBlack));
    // a hand mic along ax from its butt: the grip, the ball
    const mic = (id, p, ax, k = kDark) => {
      const u = unit(ax);
      lathe(id, 'plastic', p, u, [[0, 0.011], [0.11, 0.015], [0.125, 0.02]], N(12, 6), k);
      lathe(id + '.head', 'aluminum', add(p, scl(u, 0.124)), u, [[0, 0.02], [0.014, 0.027], [0.034, 0.027], [0.05, 0.016], [0.055, 0.004]], N(14, 6), kGray);
    };
    // near parts. cone: a driver on a face at y (toward -y): its rim screwed on, the soft roll, the cone, the dust cap;
    // horn: a tweeter's flare; jacks: a plate of sockets, knobs, a switch and cooling fins on a back at y (toward +y); ears: a face's screws
    const NY = [0, -1, 0], YY = [0, 1, 0], SJ = { as: { sharp: true, joint: true } }, J = { joint: true };
    const cone = (id, x, y, z, r) => {
      m.as(id + '.rim', 'plastic', () => K.torus(m, [x, y - 0.003, z], YY, r * 0.94, 0.0065, 26, 6, kBlack), J); for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3 + 0.3; lathe(id + '.screw', 'chrome', [x + Math.cos(t) * r * 0.94, y - 0.008, z + Math.sin(t) * r * 0.94], NY, [[0, 0.0036], [0.0032, 0.0026]], 6, kSteel); }
      m.as(id + '.roll', 'rubber', () => K.torus(m, [x, y - 0.002, z], YY, r * 0.78, r * 0.075, 24, 8, lin(0x2c2d31)), J); lathe(id, 'plastic', [x, y + 0.0008, z], NY, [[0, r * 0.76], [0.0065, r * 0.72], [0.0035, r * 0.52], [0.0052, r * 0.5], [0.0022, r * 0.33]], 24, lin(0x5a5d64)); lathe(id + '.cap', 'gloss', [x, y + 0.0004, z], NY, [[0, r * 0.31], [0.0065, r * 0.27], [0.0105, r * 0.15], [0.0118, r * 0.03]], 18, kBlack);
    };
    const horn = (id, x, y, z, w, h) => { F.rim((p, q, e, f) => box(id, 'plastic', p, q, y - 0.0085, y + 0.001, e, f, 0, kBlack, SJ), x - w / 2, x + w / 2, z - h / 2, z + h / 2, 0.012); box(id + '.throat', 'plastic', x - w / 2 + 0.0115, x + w / 2 - 0.0115, y - 0.003, y + 0.0006, z - h / 2 + 0.0115, z + h / 2 - 0.0115, 0, lin(0x3a3c41), SJ); for (const e of [-0.24, 0, 0.24]) box(id + '.fin', 'plastic', x + e * w - 0.002, x + e * w + 0.002, y - 0.0068, y - 0.0009, z - h / 2 + 0.0145, z + h / 2 - 0.0145, 0, kBlack, SJ); };
    const jacks = (id, x, y, z, w, h) => {
      const P = (nm, mt, a, b, d, e, f, k) => box(id + nm, mt, x + a, x + b, nm ? y + 0.0012 : y - 0.0012, y + d, z + e, z + f, 0, k, SJ); P('', 'powder', -w / 2, w / 2, 0.004, -h / 2, h / 2, lin(0x34363b)); const n = Math.max(3, Math.floor((w * 0.5) / 0.013)); for (let i = 0; i < n; i++) P('.fin', 'aluminum', -w * 0.44 + i * 0.013, -w * 0.44 + i * 0.013 + 0.005, 0.016, -h * 0.42, h * 0.42, kGray);
      for (const [i, e] of [[0, 0.3], [1, 0.08]]) { lathe(id + '.jack', 'chrome', [x + w * 0.3, y + 0.0035, z + h * e], YY, [[0, 0.012], [0.005, 0.012], [0.0055, 0.0085]], 12, kSteel); lathe(id + '.hole', 'rubber', [x + w * 0.3, y + 0.0075, z + h * e], YY, [[0, 0.0075], [0.0045, 0.007]], 10, kBlack); void i; } P('.switch', 'plastic', w * 0.2, w * 0.4, 0.0085, -h * 0.17, -h * 0.05, lin(0xb8302a)); lathe(id + '.knob', 'plastic', [x + w * 0.3, y + 0.0035, z - h * 0.31], YY, [[0, 0.012], [0.011, 0.011], [0.014, 0.008]], 12, kSteel);
    };
    const ears = (id, xa, xb, y, z0, z1) => { for (const x of [xa + 0.012, xb - 0.012]) for (const z of [z0 + 0.02, z1 - 0.02]) lathe(id + '.screw', 'chrome', [x, y + 0.0008, z], NY, [[0, 0.0045], [0.0036, 0.0034]], 7, kSteel); };
    // a box of gear, its face at y: an amplifier (knobs and a meter), the song unit (a lit display)
    const amp = (xa, xb, y0, y1, z) => {
      box('amp', 'powder', xa, xb, y0, y1, z, z + 0.13, N(0.005, 0), kDark);
      if (!hi) return z + 0.13;
      const n = 6, w = xb - xa;
      for (let i = 0; i < n; i++) lathe('amp.knob.' + i, 'aluminum', [xa + w * (0.12 + (0.5 * i) / (n - 1)), y0 + 0.001, z + (i % 2 ? 0.045 : 0.085)], [0, -1, 0], [[0, 0.013], [0.012, 0.013], [0.016, 0.009]], 10, kSteel);
      const bars = Array.from({ length: 8 }, (_, i) => [xa + w * (0.72 + i * 0.026), xa + w * (0.72 + i * 0.026) + w * 0.016, z + 0.04, z + 0.05 + R() * 0.05]);
      A.flat('amp.meter', 'screen', lin(0x3ae86a), bars, A.front(y0 - 0.001));
      // (marks round each knob, sockets and a red switch along its foot, a cooling grille)
      for (let i = 0; i < n; i++) { const x = xa + w * (0.12 + (0.5 * i) / (n - 1)), q = z + (i % 2 ? 0.045 : 0.085); m.as('amp.ring', 'aluminum', () => K.torus(m, [x, y0 - 0.0008, q], YY, 0.0185, 0.0022, 16, 4, i % 3 ? kGray : kG), J); }
      for (let i = 0; i < 4; i++) { const x = xa + w * (0.7 + i * 0.055); lathe('amp.jack', 'chrome', [x, y0 + 0.0008, z + 0.022], NY, [[0, 0.0088], [0.005, 0.0088], [0.0055, 0.006]], 10, kSteel); } box('amp.switch', 'plastic', xa + w * 0.895, xa + w * 0.935, y0 - 0.006, y0 + 0.0008, z + 0.012, z + 0.032, 0, lin(0xd8302a), SJ); box('amp.strip', 'aluminum', xa + 0.004, xb - 0.004, y0 - 0.0036, y0 + 0.0008, z + 0.1175, z + 0.1245, 0, kGray, SJ); ears('amp', xa, xb, y0, z, z + 0.13);
      return z + 0.13;
    };
    const unitBox = (xa, xb, y0, y1, z) => {
      box('unit', 'gloss', xa, xb, y0, y1, z, z + 0.11, N(0.005, 0), kBlack);
      const c = (xa + xb) / 2, w = xb - xa;
      A.flat('unit.display', 'screen', lin(0x1a4ac8), [[c - w * 0.24, c + w * 0.24, z + 0.032, z + 0.08]], A.front(y0 - 0.001));
      if (hi) { A.flat('unit.digits', 'screen', lin(0xd8f0ff), A.figures(String(1000 + Math.floor(R() * 8999)), c, z + 0.042, 0.028), A.front(y0 - 0.002)); A.flat('unit.light', 'screen', kG, [[xa + 0.012, xb - 0.012, z + 0.01, z + 0.016]], A.front(y0 - 0.001));
        // (a disc's tray with its line, buttons either side of the display)
        box('unit.tray', 'plastic', xa + w * 0.05, xa + w * 0.22, y0 - 0.0042, y0 + 0.0008, z + 0.06, z + 0.078, 0, kGray, SJ); box('unit.tray', 'chrome', xa + w * 0.2, xa + w * 0.214, y0 - 0.0066, y0 - 0.0036, z + 0.066, z + 0.072, 0, kSteel, SJ); for (let i = 0; i < 3; i++) box('unit.key', 'plastic', xa + w * (0.06 + i * 0.055), xa + w * (0.1 + i * 0.055), y0 - 0.0052, y0 + 0.0008, z + 0.034, z + 0.046, 0, i ? kSteel : lin(0xd8302a), SJ); for (let i = 0; i < 6; i++) box('unit.key', 'plastic', xa + w * (0.78 + (i % 3) * 0.06), xa + w * (0.82 + (i % 3) * 0.06), y0 - 0.0052, y0 + 0.0008, z + (i < 3 ? 0.06 : 0.036), z + (i < 3 ? 0.074 : 0.05), 0, kGray, SJ); ears('unit', xa, xb, y0, z, z + 0.11); }
      return z + 0.11;
    };
    // the song tablet, leaning back against its rest: its foot at (x, y, z)
    const tablet = (x, y, z) => {
      tslab('tablet', 'plastic', x - 0.11, x + 0.11, [0, y, z + 0.004], [0, y + 0.075, z + 0.16], 0.014, kBlack);
      tslab(hi ? 'songs.face' : 'tablet.screen', 'screen', x - 0.098, x + 0.098, [0, y + 0.0035 - 0.0072, z + 0.018], [0, y + 0.0695 - 0.0072, z + 0.152], 0.0036, lin(hi ? 0x16203a : pick([0xd83a8a, 0x2a8ad8, 0xe8a030], R)), { sharp: true });
      if (hi) { // (its list: a colored head, the songs, each with its little cover, the one that's next lit)
        const kH = lin(pick([0xd83a8a, 0x2a8ad8, 0xe8a030], R)), at = (t, o) => [0, y + 0.0035 - 0.0072 + 0.066 * t - 0.897 * o, z + 0.018 + 0.134 * t + 0.442 * o], row = (a, b, t0, t1, k, o = 0.0021) => tslab('songs.list', 'screen', x + a, x + b, at(t0, o), at(t1, o), 0.0036, k, { sharp: true }), next = Math.floor(R() * 5);
        row(-0.094, 0.094, 0.84, 0.97, kH); row(-0.084, 0.0, 0.885, 0.925, lin(0xffffff), 0.0036); for (let i = 0; i < 5; i++) { const t = 0.66 - i * 0.155; if (i === next) row(-0.094, 0.094, t - 0.012, t + 0.127, lin(0x2c4a86)); row(-0.086, -0.066, t + 0.012, t + 0.1, lin([0xe85a4a, 0x4ab88a, 0xe8c04a, 0x8a6ae0, 0x4aa8e8][(i + next) % 5]), 0.0036); row(-0.056, -0.056 + 0.05 + 0.06 * R(), t + 0.062, t + 0.092, lin(0xf0f4ff), 0.0036); row(-0.056, -0.056 + 0.03 + 0.04 * R(), t + 0.02, t + 0.04, lin(0x8a9ac0), 0.0036); row(0.072, 0.086, t + 0.035, t + 0.08, kH, 0.0036); }
      }
      box('tablet.rest', 'plastic', x - 0.05, x + 0.05, y + 0.03, y + 0.085, z - 0.001, z + 0.06, N(0.004, 0), kDark);
    };
    // the laptop on a desk, open toward +y (its operator)
    const laptop = (x, y, z) => {
      box('laptop', 'aluminum', x - 0.16, x + 0.16, y - 0.01, y + 0.21, z - 0.0005, z + 0.016, N(0.004, 0), kAl);
      tslab('laptop.lid', 'aluminum', x - 0.16, x + 0.16, [0, y - 0.004, z + 0.014], [0, y - 0.066, z + 0.21], 0.008, kAl);
      tslab('laptop.screen', 'screen', x - 0.148, x + 0.148, [0, y - 0.0115 + 0.0045, z + 0.032], [0, y - 0.0608 + 0.0045, z + 0.202], 0.0036, lin(0x2a4a8a), { sharp: true });
      if (hi) box('laptop.keys', 'plastic', x - 0.14, x + 0.14, y + 0.03, y + 0.12, z + 0.0155, z + 0.0185, 0, kDark, sharp);
    };
    const mixer = (xa, xb, y0, y1, z) => {
      box('mixer', 'powder', xa, xb, y0, y1, z - 0.0005, z + 0.07, N(0.006, 0), kDark);
      if (!hi) return;
      const w = xb - xa, d = y1 - y0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) lathe(`mixer.knob.${i}.${j}`, 'plastic', [xa + w * (0.14 + 0.24 * i), y0 + d * (0.16 + 0.17 * j), z + 0.069], [0, 0, 1], [[0, 0.011], [0.012, 0.01], [0.015, 0.007]], 8, j === 2 ? kG : kSteel);
      for (let i = 0; i < 4; i++) { const x = xa + w * (0.14 + 0.24 * i), y = y0 + d * (0.68 + R() * 0.14); box('mixer.fader.' + i, 'plastic', x - 0.009, x + 0.009, y, y + 0.02, z + 0.0695, z + 0.082, 0.002, kSteel); }
    };
    // a deck: a record turning, or a player's jog wheel and screen
    const deck = (i, xa, xb, y0, y1, z) => {
      const c = (xa + xb) / 2, y = (y0 + y1) / 2, r = Math.min(xb - xa, y1 - y0) / 2 - 0.022;
      box('deck.' + i, 'powder', xa, xb, y0, y1, z - 0.0005, z + 0.065, N(0.006, 0), s.decks === 'records' ? kAl : kDark);
      if (s.decks === 'records') {
        lathe('deck.' + i + '.platter', 'rubber', [c - 0.02, y, z + 0.064], [0, 0, 1], [[0, r], [0.014, r], [0.016, r - 0.004]], N(28, 8), kBlack);
        lathe('deck.' + i + '.label', 'paper', [c - 0.02, y, z + 0.0795], [0, 0, 1], [[0, r * 0.34], [0.0035, r * 0.33]], N(18, 6), kG);
        if (hi) { lathe('deck.' + i + '.pivot', 'chrome', [xb - 0.035, y1 - 0.05, z + 0.064], [0, 0, 1], [[0, 0.02], [0.03, 0.016]], 12, kSteel); rod('deck.' + i + '.arm', 'chrome', [xb - 0.035, y1 - 0.05, z + 0.092], [xb - 0.075, y0 + 0.09, z + 0.09], 0.004, kSteel, { n: 6 }); }
      } else {
        const rj = Math.min(r, 0.1);
        lathe('deck.' + i + '.jog', 'aluminum', [c, y1 - rj - 0.03, z + 0.064], [0, 0, 1], [[0, rj], [0.014, rj], [0.02, rj * 0.9]], N(28, 8), kGray);
        box('deck.' + i + '.screen', 'screen', c - 0.075, c + 0.075, y0 + 0.02, y0 + 0.085, z + 0.0645, z + 0.0695, 0, lin(0x2a5ab8), sharp);
        if (hi) lathe('deck.' + i + '.ring', 'screen', [c, y1 - rj - 0.03, z + 0.0838], [0, 0, 1], [[0, rj * 0.5], [0.0035, rj * 0.48]], 20, kG);
      }
    };

    if (s.kind === 'machine') {
      if (s.look === 'tower') {
        // a closed cabinet, the gear let into its face, the mics and the tablet on top
        const zT = H - 0.19, yF = yf + 0.012;
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yF + 0.05, yb - 0.05)) foot('foot.' + i, x, y, 0.035, 0.02);
        box('body', bMat, x0, x1, yF, yb, 0.034, zT, N(0.008, 0), kB);
        const xa = x0 + 0.035, xb = x1 - 0.035;
        amp(xa, xb, yf, yF + 0.012, 0.42); unitBox(xa, xb, yf, yF + 0.012, 0.575);
        // its own speaker under them, a drawer's pull over
        A.flat('body.cloth', 'fabric', kDark, [[xa, xb, 0.09, 0.38]], A.front(yF - 0.001));
        if (hi) {
          for (const [z, j] of [[0.165, 0], [0.305, 1]]) cone('body.cone.' + j, -W * 0.13, yF - 0.0012, z, 0.064); horn('body.horn', W * 0.23, yF - 0.0012, 0.305, W * 0.3, 0.1); for (const e of [-1, 1]) lathe('body.port', 'plastic', [W * 0.23 + e * W * 0.08, yF - 0.0004, 0.16], NY, [[0, 0.03], [0.005, 0.03], [0.0055, 0.024], [0.0025, 0.022]], 16, kBlack);
          // (over them the song's screen: a picture, the line being sung lit as far as it has gone; under it the number pad and two dials)
          const z0 = 0.728, z1 = zT - 0.05, zs = Math.max(z0 + 0.075, z1 - (xb - xa) * 0.66), ys = yF - 0.0085, wS = xb - xa - 0.044, q = (nm, a, b, e, f, k, d = 0.0012) => box(nm, 'screen', a, b, ys - d, ys + 0.0004, e, f, 0, k, SJ), hS = z1 - zs - 0.044, zb = zs + 0.022;
          F.rim((a, b, e, f) => box('tv', 'plastic', a, b, yF - 0.014, yF + 0.0005, e, f, 0, kBlack, SJ), xa, xb, zs, z1, 0.0225); box('tv.picture', 'screen', xa + 0.0215, xb - 0.0215, ys, yF + 0.0011, zs + 0.0215, z1 - 0.0215, 0, lin(pick([0x3a2a78, 0x1e4a78, 0x7a2a58], R)), SJ); const sky = pick([0xf08a5a, 0x5ab8e8, 0xe85a9a], R); for (let i = 0; i < 4; i++) q('tv.sky', -wS * 0.5 + 0.004, wS * 0.5 - 0.004, zb + hS * (0.52 + i * 0.12), zb + hS * (0.52 + i * 0.12) + hS * (0.085 - i * 0.016), lin(sky).map((v) => v * (1 - i * 0.2)), 0.0026); lathe('tv.sun', 'screen', [wS * 0.2, ys - 0.0006, zb + hS * 0.72], NY, [[0, hS * 0.13], [0.0042, hS * 0.13]], 18, lin(0xfff0b8));
          for (const [i, l] of [[0, 0.72], [1, 0.5]]) { const e = zb + hS * (0.28 - i * 0.17), n = 7 - i * 2; for (let j = 0; j < n; j++) { const a = -wS * l * 0.5 + (j * wS * l) / n; q('tv.words', a, a + (wS * l) / n - 0.006, e, e + hS * 0.08, i || j > 3 ? lin(0xf4f4ff) : kG, 0.0026); } }
          const zp = (z0 + zs) / 2, ph = Math.min(0.02, (zs - z0 - 0.03) / 4.6); for (let j = 0; j < 12; j++) box('pad.key', 'plastic', -0.05 + (j % 4) * 0.027, -0.05 + (j % 4) * 0.027 + 0.021, yF - 0.0065, yF + 0.0005, zp + ph * 1.75 - Math.floor(j / 4) * ph * 1.45 - ph, zp + ph * 1.75 - Math.floor(j / 4) * ph * 1.45, 0, j === 11 ? lin(0x3aa85a) : j === 8 ? lin(0xd8302a) : kSteel, SJ); for (const e of [-1, 1]) { const x = e * (W * 0.33); lathe('pad.dial', 'aluminum', [x, yF + 0.0005, zp], NY, [[0, 0.024], [0.004, 0.024], [0.005, 0.019], [0.018, 0.017], [0.02, 0.013]], 18, kSteel); }
          // (sides: a grip and slots; the back: its sockets)
          for (const e of [-1, 1]) { const S9 = (nm, mt, a, b, c, d, w9, k) => box(nm, mt, e < 0 ? x0 - w9 : x1 - 0.0008, e < 0 ? x0 + 0.0008 : x1 + w9, a, b, c, d, 0, k, SJ); S9('side.grip', 'plastic', -0.07, 0.07, zT * 0.72, zT * 0.72 + 0.05, 0.0035, kBlack); S9('side.grip', 'chrome', -0.05, 0.05, zT * 0.72 + 0.018, zT * 0.72 + 0.032, 0.0075, kSteel); for (let i = 0; i < 7; i++) S9('side.vent', 'rubber', -0.09, 0.09, 0.2 + i * 0.022, 0.209 + i * 0.022, 0.0026, kBlack); }
          jacks('back', 0, yb, zT * 0.62, W * 0.62, 0.2);
        }
        A.flat('body.line', 'lamp', kG, [[xa, xb, 0.705, 0.713], [xa, xb, zT - 0.04, zT - 0.032]], A.front(yF - 0.001));
        lathe('dock', 'plastic', [x1 - 0.11, 0.02, zT - 0.001], [0, 0, 1], [[0, 0.075], [0.022, 0.07], [0.026, 0.06]], N(20, 8), kDark);
        for (const [dx, j] of [[-0.032, 0], [0.032, 1]]) mic('mic.' + j, [x1 - 0.11 + dx, 0.02, zT + 0.018], [0, 0, 1], j ? lin(0xc83a4a) : lin(0x2a5ac8));
        tablet(x0 + 0.14, -0.05, zT);
        return meta({ surfaces: [{ rect: [x0 + 0.03, yb - 0.1, x1 - 0.03, yb - 0.03], z: zT }] });
      }
      if (s.look === 'cart') {
        // an open rack on casters: shelves on four posts, a small screen on top
        const zs = [0.12, 0.42, 0.7, H - 0.36];
        for (const [x, y, i] of corners(x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03)) { wheel(i, x, y, 0.03, 0.024); rod('post.' + i, 'powder', [x, y, 0.05], [x, y, zs[3] + 0.01], 0.013, kDark, { n: N(8, 4) }); }
        zs.forEach((z, i) => box('shelf.' + i, bMat, x0, x1, yf, yb, z, z + 0.022, N(0.005, 0), kB));
        amp(x0 + 0.06, x1 - 0.06, yf + 0.04, yb - 0.04, zs[1] + 0.0215); unitBox(x0 + 0.06, x1 - 0.06, yf + 0.04, yb - 0.04, zs[2] + 0.0215);
        box('sub', 'powder', x0 + 0.08, x1 - 0.08, yf + 0.05, yb - 0.05, zs[0] + 0.0215, zs[0] + 0.25, N(0.008, 0), kDark); if (hi) { cone('sub.cone', 0, yf + 0.0495, zs[0] + 0.136, 0.098); for (const e of [-1, 1]) lathe('sub.port', 'plastic', [e * (W / 2 - 0.115), yf + 0.0505, zs[0] + 0.06], NY, [[0, 0.02], [0.005, 0.02], [0.0055, 0.015], [0.0025, 0.013]], 14, kBlack); jacks('sub.back', 0, yb - 0.05, zs[0] + 0.136, 0.2, 0.15); jacks('amp.back', 0, yb - 0.04, zs[1] + 0.0865, 0.3, 0.09); jacks('unit.back', 0, yb - 0.04, zs[2] + 0.0765, 0.26, 0.075); zs.forEach((z, i) => box('shelf.lip.' + i, 'aluminum', x0 + 0.004, x1 - 0.004, yf - 0.0025, yf + 0.0008, z + 0.005, z + 0.017, 0, kAl, SJ)); }
        const z = zs[3] + 0.0215;
        box('tv.foot', 'plastic', -0.02 - 0.08, -0.02 + 0.08, 0.06, 0.16, z - 0.0005, z + 0.012, N(0.004, 0), kBlack);
        rod('tv.neck', 'plastic', [-0.02, 0.12, z + 0.01], [-0.02, 0.12, z + 0.1], 0.014, kBlack, { n: N(8, 4) });
        box('tv', 'gloss', -0.24, 0.2, 0.098, 0.128, z + 0.08, z + 0.335, N(0.005, 0), kBlack);
        A.flat('tv.picture', 'screen', lin(pick([0x7a3ab8, 0x2a7ab0, 0xb83a6a], R)), [[-0.23, 0.19, z + 0.092, z + 0.325]], A.front(0.097));
        if (hi) { const c = lin(pick([0xf08a5a, 0x5ab8e8, 0xf0c05a], R)); for (let i = 0; i < 4; i++) A.flat('tv.sky', 'screen', c.map((v) => v * (1 - i * 0.2)), [[-0.226, 0.186, z + 0.225 + i * 0.024, z + 0.243 + i * 0.024 - i * 0.003]], A.front(0.096)); A.flat('tv.sky', 'screen', lin(0x1e1e3a), Array.from({ length: 9 }, (_, i) => [-0.226 + i * 0.0457, -0.226 + i * 0.0457 + 0.04, z + 0.19, z + 0.2 + 0.024 * Math.abs(Math.sin(i * 2.1 + W * 40))]), A.front(0.096)); for (const [i, n] of [[0, 7], [1, 5]]) for (let j = 0; j < n; j++) A.flat('tv.words', 'screen', i || j > 3 ? lin(0xf4f4ff) : kG, [[-0.02 - n * 0.026 + j * 0.052, -0.02 - n * 0.026 + j * 0.052 + 0.044, z + 0.15 - i * 0.032, z + 0.166 - i * 0.032]], A.front(0.096)); jacks('tv.back', -0.02, 0.128, z + 0.2, 0.16, 0.09); }
        for (const [dx, j] of [[-0.03, 0], [0.03, 1]]) mic('mic.' + j, [x1 - 0.085 + dx, yf + 0.06, z - 0.001], [0, 0, 1], j ? lin(0xc83a4a) : lin(0x2a5ac8));
        tablet(-0.1, yf + 0.03, z);
        return meta();
      }
      // a low console: doors under, the gear in a row on its top
      const zT = H - 0.24;
      for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06)) rod('leg.' + i, 'powder', [x, y, 0], [x, y, 0.125], 0.014, kDark, { n: N(8, 4) });
      box('body', bMat, x0, x1, yf + 0.038, yb, 0.12, zT - 0.02, N(0.006, 0), kB);
      box('body.top', bMat, x0 - 0.008, x1 + 0.008, yf - 0.002, yb, zT - 0.021, zT, N(0.006, 0), kB);
      for (const [a, b, j] of [[x0 + 0.012, -0.003, 0], [0.003, x1 - 0.012, 1]]) { box('body.door.' + j, bMat, a, b, yf + 0.022, yf + 0.0385, 0.135, zT - 0.034, N(0.004, 0), kB); if (hi) lathe('body.pull.' + j, 'brass', [j ? 0.03 : -0.03, yf + 0.0225, (0.12 + zT) / 2], [0, -1, 0], [[0, 0.007], [0.012, 0.007], [0.02, 0.013], [0.025, 0.009]], 12, kGold); if (hi) { const c = a + 0.03, d = b - 0.03, e = 0.165, f = zT - 0.064; F.rim((p, q, t, u) => box('body.frame.' + j, bMat, p, q, yf + 0.0135, yf + 0.0233, t, u, 0, kB, SJ), a + 0.002, b - 0.002, 0.137, zT - 0.036, 0.03); box('body.cloth.' + j, 'perforated', c + 0.004, d - 0.004, yf + 0.0185, yf + 0.0225, e + 0.004, f - 0.004, 0, kGray, SJ); for (const t of [0.25, 0.5, 0.75]) box('body.slat.' + j, bMat, c - 0.001, d + 0.001, yf + 0.0145, yf + 0.0229, e + (f - e) * t - 0.007, e + (f - e) * t + 0.007, 0, kB, SJ); } }
      const ga = x0 + 0.04, gb = ga + Math.min(0.42, W - 0.5);
      const z1 = amp(ga, gb, yf + 0.06, yb - 0.03, zT - 0.0005); unitBox(ga + 0.01, gb - 0.01, yf + 0.065, yb - 0.035, z1 - 0.0005);
      if (hi) { jacks('amp.back', (ga + gb) / 2, yb - 0.03, zT + 0.065, 0.26, 0.09); jacks('unit.back', (ga + gb) / 2, yb - 0.035, zT + 0.185, 0.22, 0.075); jacks('back', -W * 0.18, yb, (0.12 + zT) / 2, 0.24, 0.16); for (let i = 0; i < 8; i++) box('back.vent', 'rubber', W * 0.08, W * 0.36, yb - 0.001, yb + 0.0026, 0.24 + i * 0.022, 0.249 + i * 0.022, 0, kBlack, SJ); }
      lathe('dock', 'plastic', [x1 - 0.09, 0.04, zT - 0.001], [0, 0, 1], [[0, 0.07], [0.022, 0.066], [0.026, 0.056]], N(20, 8), kDark);
      for (const [dx, j] of [[-0.03, 0], [0.03, 1]]) mic('mic.' + j, [x1 - 0.09 + dx, 0.04, zT + 0.018], [0, 0, 1], j ? lin(0xc83a4a) : lin(0x2a5ac8));
      tablet((gb + x1 - 0.16) / 2, -0.06, zT);
      return meta();
    }

    if (s.kind === 'mic') {
      const r = W / 2, cy = s.look === 'boom' ? yb - r : 0, top = s.look === 'boom' ? H - 0.2 : H - 0.13;
      lathe('base', 'iron', [0, cy, 0], [0, 0, 1], [[0, r], [0.012, r], [0.022, r * 0.82], [0.028, 0.03]], N(26, 8), kDark);
      rod('pole', 'chrome', [0, cy, 0.024], [0, cy, top * 0.6], 0.013, kSteel, { n: N(12, 4) });
      rod('pole.upper', 'chrome', [0, cy, top * 0.6 - 0.02], [0, cy, top], 0.0095, kSteel, { n: N(10, 4) });
      lathe('pole.grip', 'rubber', [0, cy, top * 0.6 - 0.045], [0, 0, 1], [[0, 0.016], [0.01, 0.02], [0.06, 0.02], [0.07, 0.015]], N(12, 6), kBlack);
      if (s.look === 'boom') {
        const a = [0, cy + 0.02, top - 0.012], b = [0, yf + 0.12, H - 0.1], u = unit(sub(b, a));
        rod('boom', 'chrome', a, b, 0.0075, kSteel, { n: N(8, 4) });
        lathe('clip', 'plastic', sub(b, scl(u, 0.016)), u, [[0, 0.015], [0.03, 0.018]], N(10, 6), kBlack);
        mic('mic', b, unit([0, -1, 0.12]));
      } else {
        const u = unit([0, 0.42, 1]);
        lathe('clip', 'plastic', [0, cy, top - 0.01], u, [[0, 0.013], [0.03, 0.019]], N(10, 6), kBlack);
        mic('mic', add([0, cy, top - 0.01], scl(u, 0.012)), u);
      }
      if (hi) { // (its cable wound down the pole and coiled on the foot; the height's clutch)
        const P = [], zc = top - 0.05; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 9; P.push([Math.cos(a) * 0.0185, cy + Math.sin(a) * 0.0185, zc + (0.06 - zc) * t]); } for (let i = 1; i <= 54; i++) { const t = i / 54, a = Math.PI * 9 + t * Math.PI * 5, q = Math.min(1, t * 5); P.push([Math.cos(a) * (0.0185 + (r * 0.62 - 0.0185) * q + t * 0.012), cy + Math.sin(a) * (0.0185 + (r * 0.62 - 0.0185) * q + t * 0.012), 0.06 + (0.0305 - 0.06) * q + t * 0.003]); }
        m.as('cable', 'rubber', () => K.sweepPath(m, P, K.circle(0.0032, 6), kBlack, [0, 0, 1], { smooth: true }), J); lathe('pole.clutch', 'chrome', [0, cy, top * 0.6 + 0.024], [0, 0, 1], [[0, 0.0165], [0.005, 0.018], [0.012, 0.018], [0.016, 0.014]], 12, kSteel); m.as('base.edge', 'rubber', () => K.torus(m, [0, cy, 0.007], [0, 0, 1], r - 0.0045, 0.006, 26, 6, kBlack), J); }
      return meta({ clearance: { front: 0.3, back: 0, side: 0 } });
    }

    if (s.kind === 'deck') {
      const mat = { wood: 'oak', carpet: 'fabric', black: 'powder' }[s.top], k = s.top === 'wood' ? kW : s.top === 'carpet' ? lin(s.colors.carpet) : lin(0x202024), lip = 0.03;
      if (!hi) box('skirt', 'fabric', x0 + 0.02, x1 - 0.02, yf + 0.02, yb, 0, H - lip + 0.002, 0, kBlack);
      else {
        // (cloth gathered round three sides; the deck's legs and frame behind it)
        const zs = H - lip + 0.001, kS = lin(0x26262b), P = { fold: 0.1, amp: 0.009, t: 0.004, per: 5 }; F.pleats(m, hi, 'skirt', 'fabric', x0 + 0.03, x1 - 0.03, yf + 0.034, 0.004, zs, kS, { ...P, seed: 2 }); for (const [x, q] of [[x0 + 0.018, 0], [x1 - 0.018, 1]]) F.pleats(m, hi, 'skirt.side.' + q, 'fabric', yf + 0.05, yb - 0.01, 0, 0.004, H - lip + 0.001, kS, { ...P, turn: x, seed: q });
        box('frame.f', 'aluminum', x0 + 0.035, x1 - 0.035, yf + 0.05, yf + 0.08, H - lip - 0.05, H - lip + 0.001, 0, kAl, sharp); box('frame.b', 'aluminum', x0 + 0.035, x1 - 0.035, yb - 0.04, yb - 0.01, H - lip - 0.05, H - lip + 0.001, 0, kAl, sharp); for (const [x, y, i] of corners(x0 + 0.07, x1 - 0.07, yf + 0.1, yb - 0.06)) lathe('leg.' + i, 'aluminum', [x, y, 0], [0, 0, 1], [[0, 0.026], [0.008, 0.026], [0.01, 0.019], [H - lip + 0.0005, 0.019]], 10, kAl);
      }
      box('deck', mat, x0, x1, yf, yb, H - lip, H, N(0.008, 0), k);
      // (a metal nosing along the front; or a strip of light under the lip)
      if (s.look === 'edge') box('glow', 'lamp', x0 + 0.03, x1 - 0.03, yf + 0.008, yf + 0.0205, H - lip - 0.014, H - lip + 0.0005, 0, kG, sharp);
      else if (hi) box('nosing', 'aluminum', x0 + 0.004, x1 - 0.004, yf - 0.003, yf + 0.0305, H - 0.012, H + 0.0025, 0.0015, kAl);
      if (hi) {
        // the deck comes in panels: a metal edge round each, a lock where they meet, tape where the act stands
        const nx = Math.max(1, Math.round((x1 - x0) / 1.22)), ny = Math.max(1, Math.round((yb - yf) / 1.22)), ya = yf + 0.034, yc = yb - 0.004, zt = H + 0.0022, J = { as: { sharp: true, joint: true } }, px = (x1 - x0 - 0.016) / nx, py = (yc - ya) / ny, e = (a, b, c, d) => box('deck.edge', 'aluminum', a, b, c, d, H - 0.004, zt, 0, kAl, J);
        for (let j = 0; j <= ny; j++) { const y = ya + j * py; e(x0 + 0.008, x1 - 0.008, Math.max(ya, y - (j === ny ? 0.012 : 0.006)), Math.min(yc, y + (j ? 0.006 : 0.012))); } for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + 0.008 + i * px; e(Math.max(x0 + 0.008, x - (i === nx ? 0.012 : 0.006)), Math.min(x1 - 0.008, x + (i ? 0.006 : 0.012)), ya + j * py + (j ? 0.0062 : 0.0122), ya + (j + 1) * py - (j === ny - 1 ? 0.0122 : 0.0062)); }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const u of [0.12, 0.88]) for (const v of [0.1, 0.9]) lathe('deck.lock', 'chrome', [x0 + 0.008 + (i + u) * px, ya + (j + v) * py, H - 0.003], [0, 0, 1], [[0, 0.016], [0.0052, 0.015]], 10, kSteel);
        if (s.top === 'wood') for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let q = 1; q < 7; q++) box('deck.gap', 'powder', x0 + 0.008 + i * px + 0.013, x0 + 0.008 + (i + 1) * px - 0.013, ya + (j + q / 7) * py - 0.0018, ya + (j + q / 7) * py + 0.0018, H - 0.004, H + 0.0004, 0, kW.map((v) => v * 0.42), J);
        const kT = lin([0xf0d020, 0xf06aa0, 0x60d0e8][Math.round(W * 40) % 3]), tape = (cx, cy, r) => { const b = (u0, u1, v0, v1) => box('deck.tape', 'paper', cx + u0, cx + u1, cy + v0, cy + v1, H - 0.001, H + 0.0024, 0, kT, J); b(-r, r, -0.012, 0.012); b(-0.012, 0.012, 0.0122, r); b(-0.012, 0.012, -r, -0.0122); }; for (let i = 0; i < nx; i++) { const x = x0 + 0.008 + (i + 0.5) * px; tape(x, ya + py * 0.45, 0.09); }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const g of [0.3, 0.7]) if (s.top !== 'wood') box('deck.strip', 'rubber', x0 + 0.008 + (i + 0.04) * px, x0 + 0.008 + (i + 0.96) * px, ya + (j + g) * py - 0.02, ya + (j + g) * py + 0.02, H - 0.004, H + 0.002, 0, lin(0x4a4c52), J);
      }
      probes.push({ name: 'deck', x: 0, y: 0.05, range: [0.14, 0.33] });
      return meta({ surfaces: [{ rect: [x0 + 0.05, yf + 0.08, x1 - 0.05, yb - 0.03], z: H }], clearance: { front: 1.0, back: 0, side: 0 } });
    }

    if (s.kind === 'host') {
      if (s.look === 'table') {
        // a folding table in a black skirt, the gear along it
        const zT = H - 0.34;
        box('top', 'plastic', x0, x1, yf, yb, zT - 0.035, zT, N(0.01, 0), lin(0xb8b8b4));
        if (hi) { const P = { fold: 0.095, amp: 0.009, t: 0.004, per: 5 }, kS = lin(pick([0x232328, 0x2a2438, 0x3a1e26, 0x1e2a3a], R)); F.pleats(m, hi, 'skirt', 'fabric', x0 + 0.01, x1 - 0.01, yf + 0.024, 0.012, zT - 0.034, kS, { ...P, seed: 1 }); for (const [x, q] of [[x0 + 0.014, 0], [x1 - 0.014, 1]]) F.pleats(m, hi, 'skirt.side.' + q, 'fabric', yf + 0.024, yb - 0.05, 0, 0.0145, zT - 0.0365, kS, { ...P, turn: x, seed: q }); for (let i = 0; i < 7; i++) box('skirt.clip', 'plastic', x0 + 0.08 + ((W - 0.16) * i) / 6 - 0.012, x0 + 0.08 + ((W - 0.16) * i) / 6 + 0.012, yf - 0.003, yf + 0.03, zT - 0.03, zT + 0.0025, 0, kGray, SJ); }
        else box('skirt', 'fabric', x0 + 0.006, x1 - 0.006, yf + 0.006, yf + 0.022, 0.02, zT - 0.034, N(0.004, 0), kBlack);
        if (!hi) for (const [x, j] of [[x0 + 0.006, 0], [x1 - 0.022, 1]]) box('skirt.side.' + j, 'fabric', x, x + 0.016, yf + 0.0215, yb - 0.05, 0.02, zT - 0.034, N(0.004, 0), kBlack);
        for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06)) rod('leg.' + i, 'powder', [x, y, 0], [x, y, zT - 0.03], 0.014, kGray, { n: N(8, 4) });
        laptop(x0 + 0.3, yf + 0.12, zT); mixer(x0 + 0.55, Math.min(x1 - 0.2, x0 + 0.95), yf + 0.12, yb - 0.1, zT);
        lathe('dock', 'plastic', [x1 - 0.09, 0, zT - 0.001], [0, 0, 1], [[0, 0.05], [0.02, 0.046]], N(16, 6), kDark);
        mic('mic', [x1 - 0.09, 0, zT + 0.012], [0, 0, 1]);
        return meta({ clearance: { front: 0.2, back: 0.6, side: 0 } });
      }
      const zT = s.look === 'case' ? H - 0.3 : H - 0.26;
      if (s.look === 'case') {
        // a road case on casters: metal edges, latches, rack gear in its back
        for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06)) wheel(i, x, y, 0.04, 0.03);
        box('body', 'powder', x0 + 0.006, x1 - 0.006, yf + 0.006, yb - 0.006, 0.07, zT, N(0.004, 0), kB);
        const e = 0.012;
        for (const [x, y, i] of corners(x0 + e, x1 - e, yf + e, yb - e)) box('edge.v.' + i, 'aluminum', x - e, x + e, y - e, y + e, 0.066, zT + 0.004, N(0.003, 0), kAl);
        for (const [y, j] of [[yf + e, 0], [yb - e, 1]]) for (const [z, q] of [[0.076, 0], [zT * 0.62, 1], [zT - 0.008, 2]]) box(`edge.h.${j}.${q}`, 'aluminum', x0 + 2 * e - 0.001, x1 - 2 * e + 0.001, y - e + 0.001, y + e - 0.001, z - 0.01, z + 0.0105, N(0.002, 0), kAl);
        if (hi) for (const [x, j] of [[-W * 0.22, 0], [W * 0.22, 1]]) box('latch.' + j, 'chrome', x - 0.03, x + 0.03, yf - 0.006, yf + 0.0065, zT * 0.62 - 0.05, zT * 0.62 + 0.04, 0.003, kSteel);
        if (hi) { // (a sunk grip and a ribbed band on each half; balls on its corners; the gear racked in its back)
          for (const [a, b] of [[0.095, zT * 0.62 - 0.016], [zT * 0.62 + 0.016, zT - 0.024]]) { const c = (a + b) / 2; box('grip', 'chrome', -0.075, 0.075, yf + 0.0015, yf + 0.0068, c - 0.04, c + 0.04, 0, kSteel, SJ); box('grip', 'rubber', -0.062, 0.062, yf - 0.0015, yf + 0.0022, c - 0.028, c + 0.028, 0, kBlack, SJ); rod('grip.bar', 'chrome', [-0.064, yf - 0.004, c], [0.064, yf - 0.004, c], 0.0065, kSteel, { n: 8 }); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) box('rib', 'aluminum', Math.min(e * 0.12, e * (W / 2 - 0.045)), Math.max(e * 0.12, e * (W / 2 - 0.045)), yf + 0.0025, yf + 0.0068, a + 0.03 + i * 0.022, a + 0.037 + i * 0.022, 0, kAl, SJ); }
          for (const [x, y, i] of corners(x0 + e, x1 - e, yf + e, yb - e)) for (const z of [0.076, zT - 0.006]) lathe('ball.' + i, 'chrome', [x, y, z - 0.021], [0, 0, 1], [[0, 0.008], [0.007, 0.018], [0.021, 0.0225], [0.035, 0.018], [0.042, 0.008]], 10, kSteel);
          F.rim((p, q, a, b) => box('rack', 'powder', p, q, yb - 0.0072, yb - 0.0015, a, b, 0, kBlack, SJ), x0 + 0.05, x1 - 0.05, 0.11, zT * 0.62 - 0.03, 0.022); { const a = 0.135, b = zT * 0.62 - 0.055, n = Math.max(2, Math.floor((b - a) / 0.1)), h = (b - a) / n; for (let i = 0; i < n; i++) { const z = a + i * h; box('rack.' + i, 'powder', x0 + 0.074, x1 - 0.074, yb - 0.0072, yb + 0.0005, z + 0.003, z + h - 0.003, 0, i % 2 ? kGray : kDark, SJ); for (let j = 0; j < 6; j++) lathe('rack.knob.' + i, 'chrome', [x0 + 0.12 + ((W - 0.24) * j) / 5, yb + 0.0002, z + h / 2], YY, i % 2 ? [[0, 0.009], [0.004, 0.009], [0.0045, 0.006]] : [[0, 0.011], [0.009, 0.01], [0.012, 0.007]], 10, kSteel); box('rack.light.' + i, 'screen', x0 + 0.086, x0 + 0.098, yb, yb + 0.0036, z + h / 2 - 0.006, z + h / 2 + 0.006, 0, i % 2 ? lin(0x3ae86a) : kG, SJ); } }
        }
      } else {
        // a podium: a boxed front, a sloped lip, the gear behind it
        box('body', bMat, x0 + 0.03, x1 - 0.03, yf + 0.03, yb, 0.05, zT - 0.03, N(0.008, 0), kB);
        box('base', bMat, x0, x1, yf, yb + 0.004, 0, 0.052, N(0.008, 0), kB);
        box('top', bMat, x0, x1, yf, yb + 0.004, zT - 0.031, zT, N(0.008, 0), kB);
        A.flat('body.glow', 'lamp', kG, [[-W * 0.28, W * 0.28, zT * 0.42, zT * 0.42 + 0.012], [-W * 0.28, W * 0.28, zT * 0.62, zT * 0.62 + 0.012], [-W * 0.18, W * 0.18, zT * 0.52, zT * 0.52 + 0.012]], A.front(yf + 0.029));
        if (hi) { // (framed in front, ribbed at the sides, open shelves of cases and cable behind)
          F.rim((p, q, a, b) => box('body.frame', bMat, p, q, yf + 0.018, yf + 0.0305, a, b, 0, kB, SJ), x0 + 0.045, x1 - 0.045, 0.075, zT - 0.05, 0.045); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const y = yf + 0.06 + ((D - 0.1) * i) / 8.4; box('body.rib', bMat, e < 0 ? x0 + 0.021 : x1 - 0.0305, e < 0 ? x0 + 0.0305 : x1 - 0.021, y, y + (D - 0.1) / 15, 0.052, zT - 0.032, 0, kB, SJ); }
          const p = x0 + 0.06, q = x1 - 0.06, zz = [0.1, 0.1 + (zT - 0.16) / 2, zT - 0.06]; for (const i of [0, 1]) { box('shelf.back.' + i, 'rubber', p, q, yb - 0.0012, yb + 0.0022, zz[i] - 0.004, zz[i + 1] - 0.02, 0, lin(0x0c0c0e), SJ); F.rim((u, v, a, b) => box('shelf.' + i, bMat, u, v, yb - 0.001, yb + 0.0145, a, b, 0, kB, SJ), p - 0.016, q + 0.016, zz[i] - 0.016, zz[i + 1] - 0.0168, 0.0165); const n = i ? 9 : 5, w = (q - p - 0.03) / n; for (let j = 0; j < n; j++) { const h = (zz[i + 1] - zz[i]) * (0.5 + 0.28 * R()), k = lin(pick([0xb84a4a, 0x3a6a9a, 0xd8b84a, 0x4a8a5a, 0xd8d4c8, 0x5a5a62], R)); box('songbook.' + i, i ? 'paper' : 'plastic', p + 0.015 + j * w + 0.002, p + 0.015 + (j + 1) * w - 0.002, yb + 0.0012, yb + 0.0115, zz[i] - 0.0008, zz[i] + h, 0, i ? k : k.map((v) => v * 0.35), SJ); box('songbook.' + i, 'paper', p + 0.015 + j * w + 0.006, p + 0.015 + (j + 1) * w - 0.006, yb + 0.011, yb + 0.0145, zz[i] + h * 0.6, zz[i] + h * 0.75, 0, lin(0xf0ece0), SJ); } } }
      }
      const mw = Math.min(0.24, W - 0.46);
      laptop(x0 + 0.2, yf + 0.13, zT); mixer(x0 + 0.385, x0 + 0.385 + Math.max(0.17, mw), yf + 0.1, yb - 0.08, zT);
      mic('mic', [x0 + 0.2, yb - 0.045, zT + 0.0135], [1, 0, 0]);
      return meta({ clearance: { front: 0.2, back: 0.6, side: 0 } });
    }

    if (s.kind === 'dj') {
      const zT = H - 0.24, yF = yf + 0.02, len = W - 0.24;
      // the front, the ends and the top; open at the back
      const legs = () => { for (const [x, j] of [[x0 + 0.02, 0], [x1 - 0.05, 1]]) box('side.' + j, bMat, x, x + 0.03, yF + 0.0295, yb - 0.04, 0, zT - 0.039, N(0.004, 0), kB); };
      box('top', s.look === 'plinth' ? 'granite' : bMat, x0, x1, yf, yb, zT - 0.04, zT, N(0.007, 0), s.look === 'plinth' ? lin(0x3a383a) : kB);
      if (s.look === 'truss') {
        // two towers of truss: four chords each and their zigzag; a black cloth between them
        const t = 0.26;
        for (const [cx, j] of [[x0 + t / 2 + 0.03, 0], [x1 - t / 2 - 0.03, 1]]) {
          const P = corners(cx - t / 2 + 0.02, cx + t / 2 - 0.02, -t / 2 + 0.02, t / 2 - 0.02);
          box(`truss.${j}.foot`, 'aluminum', cx - t / 2 - 0.02, cx + t / 2 + 0.02, -t / 2 - 0.02, t / 2 + 0.02, 0, 0.014, N(0.003, 0), kAl);
          for (const [x, y, i] of P) rod(`truss.${j}.${i}`, 'aluminum', [x, y, 0.012], [x, y, zT - 0.036], 0.018, kAl, { n: N(10, 4) });
          if (hi) for (let q = 0, n = 4; q < n; q++) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], h = (zT - 0.12) / n, za = 0.05 + q * h, zb = za + h; rod(`truss.${j}.brace.${q}.${i}`, 'aluminum', q % 2 ? [b[0], b[1], za] : [a[0], a[1], za], q % 2 ? [a[0], a[1], zb] : [b[0], b[1], zb], 0.007, kAl, { n: 6 }); }
        }
        box('cloth', 'fabric', x0 + t + 0.08, x1 - t - 0.08, -0.012, 0.012, 0.01, zT - 0.039, N(0.004, 0), kBlack);
        A.flat('cloth.glow', 'lamp', kG, [[x0 + t + 0.14, x1 - t - 0.14, zT * 0.5 - 0.012, zT * 0.5 + 0.012]], A.front(-0.013));
      } else if (s.look === 'lightbox') {
        box('front', bMat, x0 + 0.02, x1 - 0.02, yF, yF + 0.03, 0, zT - 0.039, N(0.004, 0), kB); legs();
        box('glow', 'lamp', x0 + 0.08, x1 - 0.08, yF - 0.012, yF + 0.0005, 0.08, zT - 0.1, 0, kG, sharp);
        const n = Math.round(W / 0.45); if (hi) for (let i = 1; i < n; i++) { const x = x0 + 0.08 + ((W - 0.16) * i) / n; box('glow.bar.' + i, 'powder', x - 0.006, x + 0.006, yF - 0.016, yF - 0.0115, 0.074, zT - 0.094, 0, kB, sharp); }
      } else if (s.look === 'panel') {
        // the crowd's side: bars of light at every height, as a level meter
        box('front', bMat, x0 + 0.02, x1 - 0.02, yF, yF + 0.03, 0, zT - 0.039, N(0.004, 0), kB); legs();
        const n = Math.max(8, Math.round(W / 0.12)), p = (W - 0.24) / n, cell = 0.05, top = zT - 0.16, on = [], off = [];
        for (let i = 0; i < n; i++) { const lv = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.9 + R() * 1.4)); for (let j = 0; 0.09 + (j + 1) * cell <= top; j++) (0.09 + j * cell < top * lv ? on : off).push([x0 + 0.12 + i * p + 0.012, x0 + 0.12 + (i + 1) * p - 0.012, 0.09 + j * cell, 0.09 + (j + 1) * cell - 0.012]); }
        if (hi) { A.flat('front.glow', 'lamp', kG, on, A.front(yF - 0.001)); A.flat('front.off', 'gloss', kDark, off, A.front(yF - 0.001)); } else A.flat('front.glow', 'lamp', kG, [[x0 + 0.12, x1 - 0.12, 0.09, top * 0.6]], A.front(yF - 0.001));
      } else if (s.look === 'plinth') {
        // a heavy block, raised panels on it, a line of brass
        box('front', bMat, x0 + 0.02, x1 - 0.02, yF, yF + 0.03, 0, zT - 0.039, N(0.004, 0), kB); legs();
        const n = Math.max(2, Math.round(W / 0.6)), p = (W - 0.12) / n;
        for (let i = 0; i < n; i++) box('panel.' + i, bMat, x0 + 0.06 + i * p + 0.03, x0 + 0.06 + (i + 1) * p - 0.03, yF - 0.014, yF + 0.0005, 0.14, zT - 0.13, N(0.006, 0), kB);
        box('trim', 'brass', x0 + 0.022, x1 - 0.022, yF - 0.007, yF + 0.0005, zT - 0.09, zT - 0.076, N(0.002, 0), kGold); box('kick', 'powder', x0 + 0.022, x1 - 0.022, yF - 0.007, yF + 0.0005, 0.002, 0.09, N(0.002, 0), kBlack);
      } else {
        // reclaimed boards, each its own shade
        box('front', 'pine', x0 + 0.02, x1 - 0.02, yF, yF + 0.03, 0, zT - 0.039, N(0.004, 0), kB); legs();
        const n = Math.round((zT - 0.08) / 0.13), p = (zT - 0.07) / n;
        for (let i = 0; i < n; i++) { const cutAt = x0 + 0.02 + (W - 0.04) * (0.25 + 0.5 * R()); for (const [a, b, j] of [[x0 + 0.017, cutAt - 0.002, 0], [cutAt + 0.002, x1 - 0.017, 1]]) { const v = 0.7 + R() * 0.55; box(`board.${i}.${j}`, 'pine', a, b, yF - 0.016, yF + 0.0005, 0.02 + i * p, 0.02 + (i + 1) * p - 0.005, N(0.003, 0), kB.map((c) => Math.min(1, c * v))); } }
      }
      // the decks either side of the mixer, the laptop at the front of it
      if (hi) { // (behind it: a crate of records, a racked case of gear, a power strip and its cables)
        const cr = (cx) => { const a = cx - 0.18, b = cx + 0.18, c = 0.02, d = Math.min(yb - 0.06, 0.29), k = lin(0xb08a58), O = (u, v, p, q, e, f) => box('crate', 'pine', u, v, p, q, e, f, 0, k, SJ); O(a, b, c, d, 0, 0.014); for (const x of [a, b - 0.012]) for (const z of [0.0135, 0.12, 0.225]) O(x, x + 0.012, c, d, z, z + 0.085); for (const y of [c, d - 0.012]) for (const z of [0.0135, 0.12, 0.225]) O(a + 0.0115, b - 0.0115, y, y + 0.012, z, z + 0.085); for (const x of [a + 0.0115, b - 0.0265]) for (const y of [c + 0.0115, d - 0.0265]) O(x, x + 0.015, y, y + 0.015, 0.0135, 0.309); const n = Math.floor((d - c - 0.06) / 0.0125); for (let i = 0; i < n; i++) { const y = c + 0.03 + i * 0.0125, l = R() * 0.012; box('record', 'paper', a + 0.03 + l, a + 0.33 + l - 0.004, y, y + 0.0055, 0.0135, 0.318 + R() * 0.012, 0, lin(pick([0xc84a3a, 0x2a5a8a, 0xe8c04a, 0xece6d6, 0x3a3a40, 0x4a8a6a, 0xd87aa0, 0x7a5a9a], R)), SJ); } };
        const gear = (cx) => { const a = cx - 0.24, b = cx + 0.24, c = 0.02, d = Math.min(yb - 0.05, 0.3); box('flight', 'powder', a, b, c, d, 0, 0.4, 0, kDark, SJ); F.rim((p, q, e, f) => box('flight.edge', 'aluminum', p, q, d - 0.001, d + 0.012, e, f, 0, kAl, SJ), a - 0.002, b + 0.002, 0.0005, 0.402, 0.018); for (let i = 0; i < 3; i++) { const z = 0.024 + i * 0.12; box('flight.unit.' + i, 'powder', a + 0.02, b - 0.02, d - 0.001, d + 0.006, z, z + 0.114, 0, i === 1 ? kGray : lin(0x34363b), SJ); for (let j = 0; j < 7; j++) lathe('flight.knob.' + i, 'chrome', [a + 0.06 + j * 0.05, d + 0.0055, z + 0.057 + (i === 1 ? 0.02 * (j % 2 ? 1 : -1) : 0)], YY, [[0, 0.01], [0.008, 0.009], [0.011, 0.006]], 9, kSteel); for (let j = 0; j < 5; j++) box('flight.light.' + i, 'screen', b - 0.05, b - 0.036, d + 0.005, d + 0.0086, z + 0.02 + j * 0.016, z + 0.03 + j * 0.016, 0, j > 3 ? lin(0xff4a3a) : j > 2 ? lin(0xffc03a) : lin(0x3ae86a), SJ); } };
        const g = Math.min(0.55, W / 2 - 0.42), t = s.look === 'truss'; if (!t || W > 2.1) cr(t ? -0.3 : -g); gear(t ? (W > 2.1 ? 0.2 : 0) : g); if (!t) { box('strip', 'plastic', -0.16, 0.16, yF + 0.0295, yF + 0.07, 0.3, 0.342, 0, lin(0xe8e6de), SJ); for (let i = 0; i < 5; i++) { box('strip.plug', 'rubber', -0.14 + i * 0.058, -0.106 + i * 0.058, yF + 0.0695, yF + 0.094, 0.308, 0.334, 0, kBlack, SJ); const x = -0.123 + i * 0.058, u = (i - 2) * 0.09, y9 = yF + 0.085; m.as('strip.cable.' + i, 'rubber', () => K.sweepPath(m, Array.from({ length: 13 }, (_, j) => { const q = j / 12; return [x + u * q * q, y9 + 0.02 * Math.sin(q * 3), 0.33 + (zT - 0.045 - 0.33) * q]; }), K.circle(0.0042, 6), kBlack, [0, 1, 0], { smooth: true }), J); } } }
      const dw = Math.min(0.42, (len - 0.32) / 2), y0 = -0.13, y1 = Math.min(yb - 0.04, y0 + 0.36);
      mixer(-0.15, 0.15, y0 + 0.06, y1, zT); deck(0, -0.17 - dw, -0.17, y0, y1, zT); deck(1, 0.17, 0.17 + dw, y0, y1, zT);
      laptop(Math.min(x1 - 0.2, 0.17 + dw * 0.5), yf + 0.085, zT);
      return meta({ clearance: { front: 0.6, back: 0.7, side: 0 } });
    }

    // ---- a speaker
    const cab = (id, a, b, c, d, z0, z1, cones) => {
      box(id, bMat, a, b, c + 0.012, d, z0, z1, N(0.008, 0), kB);
      box(id === 'cabinet' ? 'grille' : id + '.grille', 'perforated', a + 0.02, b - 0.02, c, c + 0.0125, z0 + 0.02, z1 - 0.02, N(0.004, 0), kDark);
      if (!hi) return;
      const cx = (a + b) / 2, w = b - a, h = z1 - z0, col = cones.length > 3; cones.forEach(([z, r], j) => (id === 'cabinet' && !col && j === cones.length - 1 ? horn(id + '.horn', cx, c, z, Math.min(w - 0.09, r * 3.4), r * 1.7) : cone(`${id}.cone.${j}`, cx, c, z, r)));
      if (col) { jacks(id + '.back', cx, d, z0 + 0.14, w * 0.8, 0.13); return; }
      // (a guard on each corner, a sunk grip on each side, ports, the sockets behind)
      for (const x of [a, b]) for (const z of [z0, z1]) for (const y of [c + 0.012, d]) { const e = x === a ? -1 : 1, g = y === d ? 1 : -1, t = z === z1 ? 1 : -1, n = 0.0195, o = 0.0032, span = (v, q) => (q < 0 ? [v - o, v + n] : [v - n, v + o]); box(id + '.guard', 'plastic', ...span(x, e), ...span(y, g), ...(t > 0 ? [z - n, z + (z > H - 0.001 ? 0.0024 : o)] : [z - (z < 0.03 ? 0.002 : 0.0008), z + n]), 0.002, kBlack); }
      for (const e of [-1, 1]) { const S9 = (mt, y0, y1, e0, e1, t, k) => box(id + '.grip', mt, e < 0 ? a - t : b - 0.0008, e < 0 ? a + 0.0008 : b + t, y0, y1, e0, e1, 0, k, SJ), cy = (c + d) / 2, cz = z0 + h * 0.62; S9('plastic', cy - 0.07, cy + 0.07, cz - 0.035, cz + 0.035, 0.0036, lin(0x0e0e10)); S9('plastic', cy - 0.06, cy + 0.06, cz + 0.004, cz + 0.022, 0.0085, kGray); }
      if (id === 'sub') for (const e of [-1, 1]) lathe(id + '.port', 'plastic', [cx + e * (w / 2 - 0.075), c + 0.0008, z0 + 0.075], NY, [[0, 0.034], [0.006, 0.034], [0.0066, 0.027], [0.0028, 0.025]], 18, kBlack);
      box(id + '.badge', 'aluminum', cx - 0.028, cx + 0.028, c - 0.0032, c + 0.0008, id === 'sub' ? z1 - 0.046 : z0 + 0.03, id === 'sub' ? z1 - 0.036 : z0 + 0.04, 0, kSteel, SJ); jacks(id + '.back', cx, d, z0 + h * 0.5, Math.min(0.26, w * 0.6), Math.min(0.24, h * 0.5));
    };
    if (s.look === 'stack') {
      const zs = H * 0.46;
      for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.06)) foot('foot.' + i, x, y, 0.025, 0.022);
      cab('sub', x0, x1, yf, yb, 0.024, zs, [[(0.024 + zs) / 2, Math.min(W * 0.36, zs * 0.36)]]);
      cab('cabinet', x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.06, zs - 0.0005, H, [[zs + (H - zs) * 0.3, W * 0.24], [zs + (H - zs) * 0.76, W * 0.12]]);
    } else if (s.look === 'column') {
      const zs = 0.52, cw = 0.07;
      for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05)) foot('foot.' + i, x, y, 0.025, 0.02);
      cab('sub', x0, x1, yf, yb, 0.024, zs, [[(0.024 + zs) / 2, W * 0.34]]);
      rod('pole', 'powder', [0, 0, zs - 0.002], [0, 0, zs + 0.34], 0.018, kDark, { n: N(12, 4) });
      cab('cabinet', -cw, cw, -0.075, 0.075, zs + 0.33, H, Array.from({ length: 6 }, (_, i) => [zs + 0.33 + ((H - zs - 0.33) * (i + 0.5)) / 6, 0.042]));
    } else {
      const zb = H - 0.6, r = Math.min(W, D) / 2 - 0.02;
      rod('pole', 'powder', [0, 0, 0.16], [0, 0, zb + 0.002], 0.018, kDark, { n: N(12, 4) });
      lathe('hub', 'plastic', [0, 0, 0.52], [0, 0, 1], [[0, 0.03], [0.06, 0.03]], N(12, 6), kBlack);
      lathe('hub.low', 'plastic', [0, 0, 0.15], [0, 0, 1], [[0, 0.028], [0.05, 0.028]], N(12, 6), kBlack);
      for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + Math.PI / 2, c = Math.cos(a), q = Math.sin(a); rod('leg.' + i, 'powder', [c * 0.024, q * 0.024, 0.55], [c * r, q * r, 0.014], 0.011, kDark, { n: N(8, 4) }); rod('brace.' + i, 'powder', [c * 0.02, q * 0.02, 0.175], [c * r * 0.62, q * r * 0.62, 0.55 - 0.536 * 0.62], 0.007, kDark, { n: N(6, 4) }); lathe('leg.foot.' + i, 'rubber', [c * r, q * r, 0], [0, 0, 1], [[0, 0.018], [0.022, 0.016]], N(10, 6), kBlack); }
      cab('cabinet', -0.18, 0.18, -0.17, 0.17, zb, H, [[zb + 0.2, 0.13], [zb + 0.45, 0.06]]);
    }
    return meta({ clearance: { front: 0.4, back: 0, side: 0 } });
  }

  // ---- party lights ------------------------------------------------------------------------------
  const PL = {
    bar: { w: [1.2, 1.9], d: [0.22, 0.34], h: [0.42, 0.55] },
    head: { w: [0.26, 0.32], d: [0.26, 0.36], h: [0.46, 0.56] },
    ball: { w: [0.3, 0.6], d: [0.3, 0.6], h: [0.55, 1.0] },
    cluster: { w: [0.34, 0.42], d: [0.34, 0.42], h: [0.24, 0.32] },
    tube: { w: [1.2, 2.4], d: [0.04, 0.05], h: [0.1, 0.4] },
  };
  F.family({
    id: 'partylight', name: 'Party lights', kind: 'ceiling',
    budget: (s) => ({ l0: { bar: 5000, head: 2500, ball: 5000, cluster: 3000, tube: 1200 }[s.kind], l1: { bar: 500, head: 250, ball: 400, cluster: 300, tube: 120 }[s.kind] }),
    slots: { kind: Object.keys(PL), gel: Object.keys(GEL), gel2: Object.keys(GEL) },
    dims: { w: (s) => PL[s.kind].w, d: (s) => (s.kind === 'ball' && s.w !== undefined ? [s.w, s.w] : PL[s.kind].d), h: (s) => (s.kind === 'ball' && s.w !== undefined ? [Math.max(0.55, s.w + 0.16), 1.0] : PL[s.kind].h) },
    rules: (s) => (s.gel !== undefined && s.gel === s.gel2 ? ['two colors, not one twice'] : []),
    styles: {
      club: { kind: ['bar', 'head', 'cluster', 'tube'], gel: ['magenta', 'blue', 'violet', 'cyan'], gel2: ['cyan', 'magenta', 'blue', 'red'] },
      goth: { kind: ['bar', 'head', 'tube'], gel: ['violet', 'red', 'blue'], gel2: ['blue', 'violet', 'red'] },
      retro: { kind: ['bar', 'ball', 'cluster'], gel: ['amber', 'red', 'magenta', 'green'], gel2: ['blue', 'cyan', 'amber', 'magenta'] },
      room: { kind: ['cluster', 'tube', 'ball'], gel: ['magenta', 'blue', 'violet', 'cyan', 'amber'], gel2: ['cyan', 'magenta', 'blue', 'green'] },
    },
    palette: (s, r) => ({ a: GEL[s.gel] || GEL.magenta, b: GEL[s.gel2] || GEL.blue, seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ bar: ['plate', 'pipe', 'can', 'lens'], head: ['plate', 'base', 'yoke', 'head', 'lens'], ball: ['plate', 'motor', 'rod', 'ball'], cluster: ['plate', 'body', 'lens'], tube: ['plate', 'cord', 'cap', 'tube'] })[s.kind],
    build: (s, lod, m) => buildParty(s, lod, m),
  });

  function buildParty(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, kA = lin(s.colors.a), kC = lin(s.colors.b), wall = { as: { wall: true } }, lights = [];
    const plate = (id, x, y, r) => lathe(id, 'plastic', [x, y, H - 0.016], [0, 0, 1], [[0, r * 0.9], [0.004, r], [0.016, r]], N(18, 8), kDark, wall);
    // a can from its back end along u, its glowing lens at the far end
    const can = (id, p, u, r, l, k) => {
      lathe('can.' + id, 'plastic', p, u, [[0, r * 0.55], [0.025, r * 0.9], [l * 0.5, r], [l, r]], N(18, 8), kBlack);
      lathe('lens.' + id, 'bulb', add(p, scl(u, l - 0.002)), u, [[0, r * 0.88], [0.008, r * 0.84]], N(18, 8), k);
    };
    const spot = (p, u, k, power = 60, angle = 0.42) => lights.push({ p, color: k, power, range: 8, spot: { dir: u, angle } });
    if (s.kind === 'bar') {
      const zP = H - 0.17, n = 4, l = 0.19, r = 0.07;
      for (const [x, j] of [[x0 + 0.16, 0], [x1 - 0.16, 1]]) { plate('plate.' + j, x, 0, 0.045); rod('drop.' + j, 'plastic', [x, 0, zP + 0.006], [x, 0, H - 0.012], 0.011, kDark, { n: N(10, 4) }); }
      rod('pipe', 'aluminum', [x0, 0, zP], [x1, 0, zP], 0.021, kAl, { n: N(12, 6) });
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.13 + ((W - 0.26) * i) / (n - 1), t = [-0.42, 0.3, -0.3, 0.42][i], u = unit([0, t * 0.55, -1]), k = i % 2 ? kC : kA;
        box('clamp.' + i, 'plastic', x - 0.016, x + 0.016, -0.018, 0.018, zP - 0.055, zP - 0.012, N(0.003, 0), kDark);
        can(String(i), [x, 0, zP - 0.05], u, r, l, k);
        if (i === 0 || i === n - 1) spot([x, u[1] * l, zP - 0.05 + u[2] * l], unit([x > 0 ? -0.3 : 0.3, t, -1]), i ? s.colors.b : s.colors.a);
      }
    } else if (s.kind === 'head') {
      plate('plate', 0, 0, 0.05);
      box('base', 'plastic', -0.11, 0.11, -0.1, 0.1, H - 0.1, H - 0.014, N(0.01, 0), kBlack);
      box('yoke.top', 'plastic', -0.125, 0.125, -0.035, 0.035, H - 0.13, H - 0.099, N(0.006, 0), kDark);
      for (const g of [-1, 1]) box('yoke.' + (g < 0 ? 0 : 1), 'plastic', g > 0 ? 0.1 : -0.125, g > 0 ? 0.125 : -0.1, -0.034, 0.034, H - 0.3, H - 0.1295, N(0.006, 0), kDark);
      const u = unit([0, -0.42, -1]), c = [0, 0.03, H - 0.19], l = Math.min(0.25, H - 0.21);
      lathe('head', 'plastic', c, u, [[0, 0.06], [0.03, 0.088], [l * 0.7, 0.088], [l, 0.078]], N(20, 8), kBlack);
      for (const g of [-1, 1]) rod('pin.' + (g < 0 ? 0 : 1), 'plastic', [g * 0.074, -0.004, H - 0.262], [g * 0.106, -0.004, H - 0.262], 0.012, kDark, { n: N(8, 4) });
      const e = add(c, scl(u, l - 0.002)); lathe('lens', 'bulb', e, u, [[0, 0.07], [0.01, 0.062]], N(20, 8), kA);
      spot(e, u, s.colors.a, 80, 0.32);
    } else if (s.kind === 'ball') {
      const r = W / 2;
      plate('plate', 0, 0, 0.055);
      lathe('motor', 'plastic', [0, 0, H - 0.075], [0, 0, 1], [[0, 0.03], [0.008, 0.036], [0.062, 0.036]], N(16, 6), kDark);
      rod('rod', 'chrome', [0, 0, 2 * r - 0.004], [0, 0, H - 0.07], 0.005, kSteel, { n: N(8, 4) });
      lathe('cap', 'chrome', [0, 0, 2 * r - 0.012], [0, 0, 1], [[0, 0.036], [0.012, 0.03], [0.02, 0.008]], N(14, 6), kSteel);
      // rows of flat mirror squares: each its own facet, some catching a color
      const rows = N(24, 6), Rn = F.rng((s.colors.seed | 0) + 9);
      m.as('ball', hi ? 'chrome' : 'aluminum', () => {
        const P = (i, a) => { const v = -Math.PI / 2 + (Math.PI * i) / rows, q = Math.cos(v) * r; return [Math.cos(a) * q, Math.sin(a) * q, r + Math.sin(v) * r]; }, n = N(46, 8);
        for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
          const a = (j * 2 * Math.PI) / n, b = ((j + 1) * 2 * Math.PI) / n, c = (a + b) / 2, v = -Math.PI / 2 + (Math.PI * (i + 0.5)) / rows, nr = [Math.cos(c) * Math.cos(v), Math.sin(c) * Math.cos(v), Math.sin(v)];
          const t = Rn(), k = (t > 0.93 ? [0xffd0f0, 0xc8e0ff, 0xfff0c0][Math.floor(t * 1000) % 3] : t > 0.5 ? 0xf0f4f8 : 0xc0c8d0), kk = lin(k);
          if (i === 0) m.tri([0, 0, 0], P(1, b), P(1, a), nr, kk); else if (i === rows - 1) m.tri(P(i, a), P(i, b), [0, 0, 2 * r], nr, kk); else m.quad(P(i, a), P(i, b), P(i + 1, b), P(i + 1, a), nr, kk);
        }
      }, { joint: true, sharp: true });
      lights.push({ p: [0, 0, r], color: 0xe8f0ff, power: 3, range: 6 });
    } else if (s.kind === 'cluster') {
      // a dome of small beams, each way out and down
      plate('plate', 0, 0, 0.06);
      rod('stem', 'plastic', [0, 0, H - 0.09], [0, 0, H - 0.012], 0.016, kDark, { n: N(10, 4) });
      const zc = H - 0.09, r = W / 2 - 0.035;
      lathe('body', 'plastic', [0, 0, 0.02], [0, 0, 1], [[0, r * 0.45], [zc * 0.35, r * 0.86], [zc * 0.62, r], [zc - 0.02, r * 0.9], [zc - 0.012, 0.03]], N(24, 8), kBlack);
      const rc = N(8, 0), z = 0.02 + zc * 0.36;
      for (let i = 0; i < rc; i++) { const a = (i * 2 * Math.PI) / rc, u = unit([Math.cos(a), Math.sin(a), -0.55]); lathe('lens.' + i, 'bulb', [Math.cos(a) * r * 0.83, Math.sin(a) * r * 0.83, z], u, [[0, 0.024], [0.026, 0.027], [0.032, 0.02]], N(12, 6), i % 2 ? kC : kA); }
      lathe('lens.mid', 'bulb', [0, 0, 0.0225], [0, 0, -1], [[0, r * 0.4], [0.0225, r * 0.26]], N(16, 6), kA);
      spot([0, 0, 0.0], [0, 0, -1], s.colors.a, 30, 0.85);
    } else {
      // a glowing tube on two cords
      for (const [x, j] of [[x0 + 0.18, 0], [x1 - 0.18, 1]]) { plate('plate.' + j, x, 0, 0.024); rod('cord.' + j, 'plastic', [x, 0, D * 0.8], [x, 0, H - 0.012], 0.0035, kDark, { n: N(6, 4) }); }
      rod('tube', 'lamp', [x0 + 0.03, 0, D / 2], [x1 - 0.03, 0, D / 2], D / 2 - 0.003, kA, { n: N(12, 6) });
      for (const [x, j] of [[x0, 0], [x1 - 0.035, 1]]) rod('cap.' + j, 'plastic', [x, 0, D / 2], [x + 0.035, 0, D / 2], D / 2, kDark, { n: N(12, 6) });
      for (const f of W > 1.6 ? [-0.3, 0.3] : [0]) lights.push({ p: [f * W, 0, 0], color: s.colors.a, power: 6, range: 6 });
    }
    return { probes: [{ name: 'height', size: 'h', value: H, range: PL[s.kind].h }], mount: 'ceiling', wall: true, lights, clearance: { front: 0, back: 0, side: 0 } };
  }

  // ---- the lit floor -----------------------------------------------------------------------------
  const TILE = 0.6, RIM = 0.05;
  F.family({
    id: 'litfloor', name: 'Lit dance floor', kind: 'floor',
    budget: () => ({ l0: 9000, l1: 900 }),
    slots: { pattern: ['checker', 'scatter', 'rings'], gel: Object.keys(GEL), gel2: Object.keys(GEL), n: ['dim', 'bright'] },
    dims: { w: [1.2 + 2 * RIM, 6 + 2 * RIM], d: [1.2 + 2 * RIM, 6 + 2 * RIM], h: [0.03, 0.045] },
    rules: (s) => (s.gel !== undefined && s.gel === s.gel2 ? ['two colors, not one twice'] : []),
    styles: { club: { pattern: ['checker', 'scatter'], gel: ['magenta', 'blue', 'violet'], gel2: ['cyan', 'blue', 'white', 'magenta'] }, retro: { pattern: ['checker', 'rings', 'scatter'], gel: ['amber', 'red', 'magenta'], gel2: ['blue', 'cyan', 'green', 'amber'] } },
    palette: (s, r) => ({ a: GEL[s.gel] || GEL.magenta, b: GEL[s.gel2] || GEL.blue, seed: Math.floor(r() * 1e9) }),
    details: () => ['frame', 'tile'],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), R = F.rng((s.colors.seed | 0) + 3);
      const nx = Math.max(2, Math.round((s.w - 2 * RIM) / TILE)), ny = Math.max(2, Math.round((s.d - 2 * RIM) / TILE)), px = (s.w - 2 * RIM) / nx, py = (s.d - 2 * RIM) / ny, x0 = -s.w / 2, y0 = -s.d / 2, dim = s.n === 'dim' ? 0.45 : 0.8;
      const kA = lin(s.colors.a).map((v) => v * dim), kB = lin(s.colors.b).map((v) => v * dim), kW = lin(0xf0f0ff).map((v) => v * dim);
      T.box('frame', 'powder', x0, -x0, y0, -y0, 0, s.h - 0.004, hi ? 0.003 : 0, kBlack);
      const at = { a: [], b: [], w: [] };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const t = R(), k = s.pattern === 'checker' ? ((i + j) % 2 ? 'a' : 'b') : s.pattern === 'rings' ? ['a', 'b', 'w'][Math.min(i, j, nx - 1 - i, ny - 1 - j) % 3] : t < 0.42 ? 'a' : t < 0.84 ? 'b' : 'w';
        at[k].push([x0 + RIM + i * px + 0.012, x0 + RIM + (i + 1) * px - 0.012, y0 + RIM + j * py + 0.012, y0 + RIM + (j + 1) * py - 0.012]);
      }
      // each tile a pane with its edge eased (a plain square far off); one part per color
      const zb = s.h - 0.0035, zt = hi ? s.h : s.h - 0.003, e = 0.008, up = [0, 0, 1];
      for (const [k, c] of [['a', kA], ['b', kB], ['w', kW]]) if (at[k].length) m.as('tile.' + k, 'lamp', () => {
        for (const [a, b, f, g] of at[k]) {
          const I = hi ? [[a + e, f + e, zt], [b - e, f + e, zt], [b - e, g - e, zt], [a + e, g - e, zt]] : [[a, f, zt], [b, f, zt], [b, g, zt], [a, g, zt]];
          m.quad(...I, up, c);
          if (hi) { const O = [[a, f, zb], [b, f, zb], [b, g, zb], [a, g, zb]], nn = [[0, -1, 1], [1, 0, 1], [0, 1, 1], [-1, 0, 1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(O[i], O[j], I[j], I[i], unit(nn[i]), c); } }
        }
      }, { solid: false, joint: true, sharp: true });
      const lights = [[-0.25, -0.25, 'a'], [0.25, 0.25, 'b']].map(([u, v, k]) => ({ p: [u * s.w, v * s.d, s.h + 0.25], color: s.colors[k], power: 5, range: 5 }));
      return { probes: [{ name: 'height', size: 'h', value: s.h, range: [0.03, 0.045] }], mount: 'floor', floor: true, lights, clearance: { front: 0, back: 0, side: 0 } };
    },
  });

  // ---- the banquette: a bench as long as its wall ------------------------------------------------
  // `run`: a straight length, its ends flush, so runs butt. `corner`: a square seat with a back on two
  // sides (+y and +x), as deep as the runs either side of it; turned a quarter it is the other corner.
  const TONE = { bright: [0xd8347a, 0x2a7ad0, 0xe8b020, 0x2aa89a, 0xd8482a, 0x7a3ab8], dark: [0x1c1c20, 0x2a2430, 0x3a2420, 0x24303a], jewel: [0x1f5a4a, 0x5a1a2e, 0x1e2f5a, 0x4a2458, 0x7a4a1a], pale: [0xd8ccb8, 0xb8a890, 0xc8b8b0] };
  F.family({
    id: 'banquette', name: 'Banquette', kind: 'seat',
    budget: (s) => ({ l0: Math.round(2200 + 1700 * s.w), l1: Math.round(240 + 100 * s.w) }),
    slots: { kind: ['run', 'corner'], back: ['plain', 'channel', 'button', 'band'], cover: ['vinyl', 'velvet', 'leather'], tone: Object.keys(TONE), base: ['plinth', 'glow'], gel: Object.keys(GEL) },
    dims: { w: (s) => (s.kind === 'corner' && s.d !== undefined ? [s.d, s.d] : s.kind === 'corner' ? [0.56, 0.72] : [0.6, 4.8]), d: [0.56, 0.72], h: [0.76, 1.15], sh: [0.42, 0.46] },
    rules: (s) => (s.tone === 'bright' && s.cover === 'leather' ? ['a bright bench is vinyl or velvet'] : []),
    styles: {
      sing: { back: ['plain', 'band', 'channel'], cover: ['vinyl'], tone: ['bright', 'dark', 'bright'], base: ['plinth'] },
      snack: { back: ['button', 'channel'], cover: ['velvet'], tone: ['jewel', 'dark'], base: ['plinth'] },
      club: { back: ['channel', 'button'], cover: ['vinyl', 'velvet'], tone: ['dark', 'jewel'], base: ['glow', 'plinth'] },
      salon: { back: ['channel', 'button'], cover: ['velvet', 'leather'], tone: ['jewel', 'pale', 'dark'], base: ['plinth'] },
      // (restaurants': a brasserie's buttoned leather, a plain cafe's, a dining room's velvet, a family place's banded vinyl)
      brasserie: { back: ['button'], cover: ['leather'], tone: ['jewel', 'dark'], base: ['plinth'] },
      bench: { back: ['plain', 'channel'], cover: ['leather', 'vinyl'], tone: ['pale', 'dark'], base: ['plinth'] },
      dining: { back: ['channel'], cover: ['velvet'], tone: ['jewel', 'pale'], base: ['plinth'] },
      family: { back: ['band', 'plain'], cover: ['vinyl'], tone: ['dark', 'pale'], base: ['plinth'] },
    },
    palette(s, r) { const k = pick(TONE[s.tone] || TONE.dark, r); return { cover: k, trim: s.tone === 'dark' ? pick([0xb0243a, 0x8a8a92, 0x5a3a8a], r) : 0x1c1c20, glow: GEL[s.gel] || GEL.blue }; },
    details: (s) => ['plinth', 'seat', 'back', ...(s.base === 'glow' ? ['glow'] : [])],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box, lathe } = T, N = (a, b) => (hi ? a : b), W = s.w, D = s.d, H = s.h, SH = s.sh, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, corner = s.kind === 'corner';
      const kC = lin(s.colors.cover), kT = lin(s.colors.trim), dk = kC.map((v) => v * 0.55), bt = 0.05, pt = 0.09, yS = yb - bt - pt, xS = corner ? x1 - bt - pt : x1, seats = [], sm = { as: { joint: true } };
      const px = corner ? x0 : x0 + 0.0005, qx = corner ? x1 : x1 - 0.0005;
      box('plinth', 'powder', px, qx, yf + 0.07, yb, 0, SH - 0.155, 0, kBlack, sharp);
      if (s.base === 'glow') box('glow', 'lamp', px + 0.004, qx - 0.004, yf + 0.058, yf + 0.0705, SH - 0.19, SH - 0.17, 0, lin(s.colors.glow), sharp);
      box('rail', s.cover, px, corner ? x1 - bt + 0.004 : qx, yf + 0.02, yb - bt + 0.004, SH - 0.16, SH - 0.098, N(0.006, 0), dk, sm);
      // the cushions, a seam between
      const n = corner ? 1 : Math.max(1, Math.floor(W / 0.58)), cw = W / n;
      for (let i = 0; i < n; i++) { const a = x0 + i * cw + 0.003, b = corner ? xS + 0.004 : x0 + (i + 1) * cw - 0.003; box('seat.' + i, s.cover, a, b, yf, yS + 0.004, SH - 0.1, SH, N(0.022, 0), kC, sm); }
      // the back: a board behind, pads on it
      box('back.board', s.cover, px, qx, yb - bt, yb, SH - 0.16, H, N(0.012, 0), s.back === 'band' ? kT : kC, sm);
      if (corner) box('back.board.side', s.cover, x1 - bt, x1, yf + 0.0005, yb - bt + 0.004, SH - 0.16, H, N(0.012, 0), s.back === 'band' ? kT : kC, sm);
      // pads from u0 to u1 along a side: at(u0, u1, z0, z1) the box there
      const zA = SH + 0.004, zB = H - 0.016;
      const pads = (tag, u0, u1, put) => {
        const L = u1 - u0;
        if (!hi) { put(`back.${tag}`, u0 + 0.002, u1 - 0.002, zA, zB, 0, kC); return; }
        if (s.back === 'channel') { const k = Math.max(2, Math.round(L / 0.125)), p = L / k; for (let i = 0; i < k; i++) put(`back.${tag}.${i}`, u0 + i * p + 0.0015, u0 + (i + 1) * p - 0.0015, zA, zB, 0.03, kC); return; }
        const k = Math.max(1, Math.round(L / 0.85)), p = L / k, zM = s.back === 'band' ? zB - (zB - zA) * 0.32 : zB;
        for (let i = 0; i < k; i++) { put(`back.${tag}.${i}`, u0 + i * p + 0.002, u0 + (i + 1) * p - 0.002, zA, zM - (s.back === 'band' ? 0.003 : 0), 0.025, kC); if (s.back === 'band') put(`back.${tag}.band.${i}`, u0 + i * p + 0.002, u0 + (i + 1) * p - 0.002, zM + 0.003, zB, 0.022, kT); }
      };
      pads('pad', x0, corner ? x1 - bt - pt : x1, (id, a, b, z0, z1, r, k) => box(id, s.cover, a, b, yS, yb - bt + 0.004, z0, z1, r, k, sm));
      if (corner) { pads('side', yf, yS, (id, a, b, z0, z1, r, k) => box(id, s.cover, xS, x1 - bt + 0.004, a, b, z0, z1, r, k, sm)); box('back.post', s.cover, xS + 0.002, x1 - bt + 0.004, yS + 0.002, yb - bt + 0.004, zA, zB, N(0.03, 0), kC, sm); }
      if (hi && s.back === 'button') {
        const rows = H > 0.98 ? 3 : 2, L = (corner ? xS : x1) - x0, kp = Math.max(1, Math.round(L / 0.85)), k = kp * Math.max(2, Math.round(L / kp / 0.2));
        for (let j = 0; j < rows; j++) for (let i = 0; i < k; i++) { const z = zA + ((zB - zA) * (j + 0.7)) / (rows + 0.4), u = (i + 0.5) / k; lathe(`button.${j}.${i}`, s.cover, [x0 + L * u, yS + 0.002, z], [0, -1, 0], [[0, 0.014], [0.005, 0.012], [0.008, 0.005]], 8, dk); if (corner) lathe(`button.side.${j}.${i}`, s.cover, [xS + 0.002, yf + (yS - yf) * u, z], [-1, 0, 0], [[0, 0.014], [0.005, 0.012], [0.008, 0.005]], 8, dk); }
      }
      const per = Math.max(1, Math.floor(W / 0.58)); if (!corner) for (let i = 0; i < per; i++) seats.push({ p: [x0 + ((i + 0.5) * W) / per, yf + (yS - yf) * 0.45, SH], facing: [0, -1], h: SH });
      return { probes: [{ name: 'seat', size: 'sh', value: SH, range: [0.42, 0.46] }], seats, surfaces: [], mount: 'floor', clearance: { front: 0.45, back: 0, side: 0 }, collideSplit: [SH + 0.02] };
    },
  });
})();
