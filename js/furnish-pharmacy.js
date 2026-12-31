// The pharmacy for the furniture catalog (INTERIORS_GUIDE.md, shops: Pharmacy). One family,
// `pharmacy`, the pieces of a dispensary closed to customers:
// - service: the dispensary's front, built-in casework the width of the room: the staff's work top,
//   the customers' raised transaction ledge, a station per window (drop-off, pick-up, consult) with
//   privacy dividers, its register and its sign on the header over it, and the roll-down grille's
//   box and side rails that close the front out of hours;
// - workstation: the staff's casework run (drawers, a work top, a riser shelf of bins, monitors, a
//   label printer, counting trays);
// - stock: shelving of stock bottles, one-sided against a wall or two-sided in rows;
// - willcall: the will-call rack, hanging paper bags on rails or a wall of bins, filed by name;
// - fridge: the pharmacy refrigerator, glass door, its shelves of boxed vaccines and insulin;
// - safe: the controlled-drug safe on its plinth;
// - kiosk: the blood-pressure kiosk for customers (a seat, the cuff, a screen);
// - Japan: drawers (the medicine cabinet of small labeled drawers), packager (the powder and
//   tablet packaging machine), medcounter (the seated medication counter, dividers between its
//   stations).
// Back toward the wall (or the staff's side) at +y, front toward -y. Loads after js/furnish-trades.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;

  const PK = {
    service: { w: [2.4, 9.0], d: [0.75, 0.9], h: [2.3, 2.7] },
    workstation: { w: [1.2, 4.8], d: [0.6, 0.76], h: [1.8, 2.1] },
    stock: { w: [0.9, 3.6], d: (s) => (s.sided === 'two' ? [0.6, 0.9] : [0.35, 0.45]), h: [1.8, 2.2] },
    willcall: { w: [1.2, 3.6], d: [0.5, 0.65], h: [1.7, 2.0] },
    fridge: { w: [0.6, 0.75], d: [0.65, 0.8], h: [1.8, 2.0] },
    safe: { w: [0.5, 0.8], d: [0.45, 0.6], h: [0.9, 1.5] },
    kiosk: { w: [0.8, 1.0], d: [0.9, 1.2], h: [1.3, 1.6] },
    drawers: { w: [0.9, 1.8], d: [0.4, 0.45], h: [1.8, 2.1] },
    packager: { w: [0.6, 0.9], d: [0.6, 0.75], h: [1.3, 1.7] },
    medcounter: { w: [1.8, 4.5], d: [0.6, 0.75], h: [1.2, 1.4] },
  };
  const dim = (k) => (s) => { const v = PK[s.kind][k]; return typeof v === 'function' ? v(s) : v; };
  const WALLED = ['workstation', 'drawers', 'packager', 'fridge', 'safe'];

  F.family({
    id: 'pharmacy', name: 'Pharmacy', kind: 'equipment',
    budget: (s) => ({ l0: { service: 30000, workstation: 14000, stock: 115000, willcall: 30000, fridge: 9000, safe: 5000, kiosk: 8000, drawers: 30000, packager: 9000, medcounter: 9000 }[s.kind], l1: { service: 2400, workstation: 1600, stock: 2200, willcall: 1200, fridge: 900, safe: 400, kiosk: 600, drawers: 600, packager: 600, medcounter: 900 }[s.kind] }),
    slots: { kind: Object.keys(PK), sided: ['one', 'two'], file: ['bags', 'bins'], finish: ['light', 'wood', 'gray'] },
    dims: { w: dim('w'), d: dim('d'), h: dim('h') },
    styles: {
      pharmacy: { kind: ['service', 'workstation', 'stock', 'willcall', 'fridge', 'safe', 'kiosk'] },
      jp: { kind: ['drawers', 'packager', 'medcounter', 'stock', 'fridge', 'workstation'], finish: ['light', 'wood'] },
    },
    palette(s, r) {
      return {
        body: { light: pick([0xe8e4dc, 0xf0eeea, 0xdcd8d0], r), wood: pick([0xc8a878, 0xa88458, 0xd8bc90], r), gray: pick([0x8a8e92, 0x6a6e72, 0xb0b4b8], r) }[s.finish],
        accent: pick([0xc8302a, 0x2f6db3, 0x2f8a4a, 0xe06a1f], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        service: ['kick', 'base', 'worktop', 'ledge', 'divider', 'header', 'grille', 'sign', 'pos', 'drawer'],
        workstation: ['kick', 'base', 'drawer', 'top', 'riser', 'shelf', 'monitor', 'printer', 'tray', 'bin'],
        stock: ['post', 'base', 'shelf', 'stock'],
        willcall: s.file === 'bags' ? ['post', 'foot', 'rail', 'bag', 'tab'] : ['post', 'shelf', 'bin', 'bag'],
        fridge: ['kick', 'side', 'back', 'top', 'bottom', 'shelf', 'box', 'door', 'display', 'handle'],
        safe: ['plinth', 'body', 'door', 'keypad', 'handle', 'hinge'],
        kiosk: ['base', 'seat', 'arm', 'cuff', 'tower', 'screen'],
        drawers: ['plinth', 'carcass', 'drawer', 'label', 'pull'],
        packager: ['cabinet', 'body', 'hopper', 'roll', 'panel'],
        medcounter: ['modesty', 'top', 'leg', 'divider', 'pos'],
      })[s.kind];
    },
    build: (s, lod, m) => buildPharmacy(s, lod, m),
  });

  function buildPharmacy(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, lathe, kDark } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kA = lin(s.colors.accent), kS = lin(0xd8dadc), kW = lin(0xf2f0ea), kG = lin(0xd8e8e8), kScr = lin(0x1e2a34);
    const bodyMat = s.finish === 'wood' ? 'maple' : s.finish === 'gray' ? 'powder' : 'plastic';
    const rr = N(0.004, 0), pane = { as: { sharp: true, solid: false } };
    const probes = [];
    const amber = [lin(0xb0661a), lin(0xc87a28), lin(0xf2f0ea), lin(0xe8e4d8), lin(0x3a6ab0), lin(0xd84a3a)];
    const out = (o) => Object.assign({ probes }, o);

    if (s.kind === 'service') {
      // the counter: a kick, the casework, the staff's work top at 0.9, the customers' ledge at 1.08
      // on a riser at the front; end posts carry the header over it, the grille's box on the header's
      // face, its rails down the posts; a station per 1.5-2 m, dividers between, a register and a sign
      const pw = 0.08, ax = x0 + pw, bx = x1 - pw, hd = 0.45;
      box('kick', 'plastic', x0, x1, yf + 0.06, yb, 0, 0.1, N(0.003, 0), kDark);
      box('base', bodyMat, x0, x1, yf, yb - 0.02, 0.1, 0.9, rr, kB);
      box('worktop', 'stainless', ax, bx, yf + 0.05, yb, 0.9, 0.93, N(0.004, 0), kS);
      box('ledge.riser', bodyMat, ax, bx, yf, yf + 0.05, 0.9, 1.05, N(0.003, 0), kB);
      box('ledge', 'granite', ax, bx, yf - 0.04, yf + 0.3, 1.05, 1.08, N(0.004, 0), lin(0x5a5654));
      for (const [i, a] of [[0, x0], [1, x1 - pw]]) box('header.post.' + i, bodyMat, a, a + pw, yf, yb, 0.9, H - hd, N(0.004, 0), kB);
      box('header', bodyMat, x0, x1, yf, yb, H - hd, H, rr, kB);
      box('grille.box', 'powder', ax, bx, yf - 0.18, yf, H - hd, H - 0.2, N(0.004, 0), lin(0x9a9ea2));
      for (const [i, a] of [[0, x0], [1, x1 - 0.05]]) box('grille.rail.' + i, 'aluminum', a, a + 0.05, yf - 0.06, yf, 1.08, H - hd, 0, lin(0xb8bcc0), SHARP);
      const n = Math.max(2, Math.min(5, Math.floor((bx - ax) / 1.5))), sw = (bx - ax) / n, KS = [lin(0x2f6db3), lin(0x2f8a4a), lin(0xe06a1f), kA, lin(0x2f6db3)];
      for (let k = 0; k < n; k++) {
        const a = ax + k * sw, c = a + sw / 2;
        if (k) box('divider.' + k, 'glass', a - 0.006, a + 0.006, yf - 0.3, yf + 0.3, 1.08, 1.6, 0, kG, pane);
        box('sign.' + k, 'plastic', a + 0.15, a + sw - 0.15, yf - 0.02, yf, H - 0.18, H - 0.04, N(0.003, 0), KS[k]);
        // (the register on the staff's top, behind the ledge, its screen to the staff)
        box('pos.' + k + '.base', 'plastic', c - 0.17, c + 0.17, yf + 0.34, yf + 0.62, 0.93, 1.0, N(0.004, 0), kDark);
        if (hi) {
          box('pos.' + k + '.stem', 'plastic', c - 0.02, c + 0.02, yf + 0.44, yf + 0.48, 1.0, 1.06, 0, kDark, SHARP);
          box('pos.' + k + '.screen', 'screen', c - 0.15, c + 0.15, yf + 0.42, yf + 0.44, 1.06, 1.28, N(0.003, 0), kScr);
          for (let j = 0; j < 2; j++) box('drawer.' + k + '.' + j, bodyMat, a + 0.06 + j * (sw / 2), a + (j + 1) * (sw / 2) - 0.03, yb - 0.02, yb, 0.16 + j * 0, 0.84, N(0.003, 0), kB);
        }
      }
      if (hi) {
        // the public's side: a raised panel to each half station in a frame of the store's color, a
        // chair rail, ribs on the gate's box and its bar half pulled down; at each station a pad to
        // sign on, a pen, a box of leaflets; the name of each window on its sign
        const kP = kB.map((v) => Math.min(1, v * 1.12 + 0.01)), WHO = [['DROP OFF', 'PICK UP'], ['DROP OFF', 'CONSULT', 'PICK UP'], ['DROP OFF', 'CONSULT', 'PICK UP', 'PICK UP'], ['DROP OFF', 'CONSULT', 'PICK UP', 'PICK UP', 'VACCINES']][n - 2], np = n * 2, w = (x1 - x0 - 0.06) / np;
        for (let i = 0; i < np; i++) { const a = x0 + 0.03 + i * w; box('base.panel', bodyMat, a + 0.02, a + w - 0.02, yf - 0.007, yf + 0.001, 0.16, 0.78, 0.003, kP); } box('base.band', 'plastic', x0 + 0.006, x1 - 0.006, yf - 0.0095, yf + 0.001, 0.81, 0.865, 0.003, kA);
        for (let i = 0, q = Math.max(3, Math.round((bx - ax) / 0.6)); i < q; i++) for (const z of [0.05, 0.12, 0.19]) if (H - hd + z < H - 0.215) box('grille.box', 'powder', ax + 0.01 + ((bx - ax - 0.02) * i) / q + (i ? 0.002 : 0), ax + 0.01 + ((bx - ax - 0.02) * (i + 1)) / q - 0.002, yf - 0.1838, yf - 0.179, H - hd + z, H - hd + z + 0.012, 0, lin(0x7c8084)); box('grille.bar', 'aluminum', x0 + 0.05, x1 - 0.05, yf - 0.055, yf - 0.01, H - hd - 0.05, H - hd + 0.001, 0.004, lin(0xc8ccd0));
        for (let k = 0; k < n; k++) { const a = ax + k * sw, c = a + sw / 2, zl = 1.0795; F.words(m, 'sign.' + k, 'gloss', WHO[k] || 'PICK UP', c, H - 0.145, 0.07, yf - 0.0235, yf - 0.0195, lin(0xffffff), { wide: sw - 0.42 });
          box('pad.' + k, 'plastic', c - 0.3, c - 0.16, yf + 0.06, yf + 0.18, zl, zl + 0.03, 0.006, kDark); box('pad.' + k, 'lamp', c - 0.285, c - 0.175, yf + 0.1, yf + 0.17, zl + 0.0295, zl + 0.0335, 0, lin(0xbcd8e4)); box('pad.' + k, 'plastic', c - 0.15, c - 0.142, yf + 0.06, yf + 0.18, zl, zl + 0.008, 0, lin(0x2a5a9a));
          box('leaflet.' + k, 'plastic', c + 0.2, c + 0.31, yf + 0.13, yf + 0.2, zl, zl + 0.06, 0.003, lin(0xd8e0e4)); for (let j = 0; j < 3; j++) box('leaflet.' + k, 'paper', c + 0.207 + j * 0.003, c + 0.3 + j * 0.003, yf + 0.14 + j * 0.017, yf + 0.146 + j * 0.017, zl + 0.004, zl + 0.13 + j * 0.018, 0, KS[(k + j) % 5]);
          lathe('gel.' + k, 'plastic', [c + 0.4 < a + sw - 0.05 ? c + 0.4 : c + 0.12, yf + 0.12, zl], [0, 0, 1], [[0, 0.03], [0.1, 0.03], [0.115, 0.012], [0.14, 0.012], [0.142, 0.02], [0.152, 0.02]], 14, lin(0xd4ecf0)); }
      }
      if (!hi) box('drawer', bodyMat, ax, bx, yb - 0.02, yb, 0.16, 0.84, 0, kB);
      probes.push({ name: 'ledge', size: 'h', value: 1.08, range: [1.0, 1.12] });
      return out({ mount: 'floor', clearance: { front: 1.2, back: 0.9, side: 0 }, surfaces: [{ rect: [ax + 0.05, yf + 0.66, bx - 0.05, yb - 0.05], z: 0.93 }] });
    }

    if (s.kind === 'workstation') {
      // the staff's run: a kick, drawers in 0.6 m bays, the work top at 0.9, a back panel up to a
      // riser shelf of bins; a monitor, a label printer and a counting tray at each 1.2 m
      const top = 0.9, kick = 0.1;
      box('kick', 'plastic', x0, x1, yf + 0.06, yb, 0, kick, N(0.003, 0), kDark);
      box('base', bodyMat, x0, x1, yf + 0.02, yb, kick, top - 0.03, rr, kB, WALL);
      const nb = Math.max(1, Math.round(W / 0.6)), bw = W / nb;
      if (hi) for (let i = 0; i < nb; i++) for (let j = 0; j < 3; j++) {
        const z0 = kick + 0.02 + j * ((top - 0.03 - kick - 0.04) / 3), z1 = z0 + (top - 0.03 - kick - 0.04) / 3 - 0.01;
        box('drawer.' + i + '.' + j, bodyMat, x0 + i * bw + 0.01, x0 + (i + 1) * bw - 0.01, yf, yf + 0.02, z0, z1, N(0.003, 0), kB);
        const cx9 = x0 + (i + 0.5) * bw; T.barPull ? rod('drawer.pull', 'chrome', [cx9 - 0.07, yf - 0.016, z1 - 0.05], [cx9 + 0.07, yf - 0.016, z1 - 0.05], 0.005, kS, { n: 8 }) : 0; for (const e of [-0.055, 0.055]) rod('drawer.pull', 'chrome', [cx9 + e, yf + 0.002, z1 - 0.05], [cx9 + e, yf - 0.016, z1 - 0.05], 0.004, kS, { n: 6 }); box('drawer.label', 'paper', cx9 - 0.035, cx9 + 0.035, yf - 0.0036, yf + 0.001, z1 - 0.105, z1 - 0.082, 0, lin(0xf4f1e6), SHARP);
      }
      else box('drawer', bodyMat, x0 + 0.01, x1 - 0.01, yf - 0.02, yf + 0.02, kick + 0.02, top - 0.05, 0, kB);
      box('top', 'stainless', x0, x1, yf, yb, top - 0.03, top, N(0.004, 0), kS);
      box('riser', bodyMat, x0, x1, yb - 0.03, yb, top, H, N(0.003, 0), kB, WALL);
      box('shelf', bodyMat, x0, x1, yb - 0.33, yb - 0.03, H - 0.4, H - 0.37, N(0.003, 0), kB);
      const ns = Math.max(1, Math.floor(W / 1.2)), sw = W / ns;
      for (let k = 0; k < ns; k++) {
        const a = x0 + k * sw, c = a + sw / 2;
        // (the monitor before the shelf's front, the printer under the shelf)
        box('monitor.' + k + '.foot', 'plastic', c - 0.12, c + 0.12, yb - 0.5, yb - 0.34, top, top + 0.02, N(0.003, 0), kDark);
        box('monitor.' + k, 'screen', c - 0.27, c + 0.27, yb - 0.45, yb - 0.41, top + 0.12, top + 0.45, N(0.003, 0), kScr);
        box('monitor.' + k + '.stem', 'plastic', c - 0.03, c + 0.03, yb - 0.41, yb - 0.37, top + 0.02, top + 0.3, 0, kDark, SHARP);
        box('printer.' + k, 'plastic', a + 0.05, a + 0.27, yb - 0.3, yb - 0.08, top, top + 0.17, N(0.004, 0), lin(0xd8d6d0));
        box('tray.' + k, 'plastic', c + 0.32, c + 0.52, yf + 0.08, yf + 0.33, top, top + 0.02, N(0.003, 0), lin(0x3a8a8a));
        if (hi) box('tray.' + k + '.spatula', 'stainless', c + 0.35, c + 0.37, yf + 0.1, yf + 0.3, top + 0.02, top + 0.025, 0, kS, SHARP);
        if (hi) { // (the printer's mouth and its strip of labels, a keyboard, a scanner on its stand, vials ready to fill, the tray's gutter)
          const px = a + 0.16, pf = yb - 0.3; box('printer.' + k + '.mouth', 'plastic', px - 0.075, px + 0.075, pf - 0.004, pf + 0.002, top + 0.055, top + 0.075, 0, kDark, SHARP); box('printer.' + k + '.label', 'paper', px - 0.05, px + 0.05, pf - 0.045, pf + 0.001, top + 0.06, top + 0.064, 0, lin(0xfaf8f0), SHARP); box('printer.' + k + '.panel', 'plastic', px - 0.08, px + 0.08, pf - 0.0036, pf + 0.002, top + 0.11, top + 0.15, 0, lin(0x4a4e54), SHARP); box('printer.' + k + '.light', 'lamp', px + 0.045, px + 0.06, pf - 0.0072, pf - 0.003, top + 0.124, top + 0.136, 0, lin(0x5ae08a), SHARP);
          box('keys.' + k, 'plastic', c - 0.2, c + 0.2, yf + 0.06, yf + 0.18, top - 0.0004, top + 0.014, 0.003, kDark); for (let q = 0; q < 4; q++) box('keys.' + k, 'plastic', c - 0.19, c + 0.19, yf + 0.07 + q * 0.026, yf + 0.091 + q * 0.026, top + 0.0135, top + 0.0195, 0, lin(0x4a4e54), SHARP);
          for (let q = 0; q < 5; q++) { const vx = a + 0.32 + (q % 3) * 0.05, vy = yb - 0.12 - Math.floor(q / 3) * 0.055; if (vx > c - 0.3) continue; lathe('vial.' + k, 'plastic', [vx, vy, top - 0.0004], [0, 0, 1], [[0, 0.019], [0.06, 0.019]], 12, amber[0]); lathe('vial.' + k, 'plastic', [vx, vy, top + 0.0595], [0, 0, 1], [[0, 0.022], [0.016, 0.021]], 12, lin(0xf4f2ec)); }
          box('tray.' + k + '.gutter', 'plastic', c + 0.32, c + 0.325, yf + 0.08, yf + 0.33, top + 0.0195, top + 0.034, 0, lin(0x2f7474), SHARP); box('tray.' + k + '.gutter', 'plastic', c + 0.515, c + 0.52, yf + 0.08, yf + 0.33, top + 0.0195, top + 0.034, 0, lin(0x2f7474), SHARP); for (let q = 0; q < 9; q++) lathe('pill.' + k, 'gloss', [c + 0.42 + 0.03 * ((q * 7) % 3), yf + 0.13 + 0.022 * ((q * 5) % 7), top + 0.0195], [0, 0, 1], [[0, 0.0065], [0.004, 0.006]], 8, lin(0xf6f4ee));
          box('shelf.light', 'lamp', a + 0.08, a + sw - 0.08, yb - 0.2, yb - 0.17, H - 0.406, H - 0.3995, 0, lin(0xf4f0e0), SHARP); box('riser.rail', 'aluminum', a + 0.06, a + sw - 0.06, yb - 0.036, yb - 0.0295, top + 0.56, top + 0.585, 0, kS, SHARP); for (let q = 0; q < 3; q++) { const nx = a + sw * (0.2 + 0.28 * q); if (top + 0.56 < H - 0.42) box('note.' + k, 'paper', nx, nx + 0.1, yb - 0.0395, yb - 0.0355, top + 0.45, top + 0.58, 0, lin([0xf6f4ec, 0xf0e08a, 0xd8e8f0][q]), SHARP); } }
        const nbn = hi ? Math.max(2, Math.floor((sw - 0.1) / 0.22)) : 1, bwid = hi ? (sw - 0.06) / nbn : sw - 0.06;
        for (let j = 0; j < nbn; j++) box('bin.' + k + '.' + j, 'plastic', a + 0.03 + j * bwid + 0.005, a + 0.03 + (j + 1) * bwid - 0.005, yb - 0.31, yb - 0.05, H - 0.37, H - 0.22, N(0.003, 0), pick([lin(0x2f6db3), lin(0xe8b83a), lin(0xd84a3a), lin(0x3a8a4a)], R));
        if (hi) for (let j = 0; j < nbn; j++) { const p = a + 0.03 + j * bwid + 0.005, q = p + bwid - 0.01; box('bin.label', 'paper', p + 0.03, q - 0.03, yb - 0.3138, yb - 0.309, H - 0.335, H - 0.3, 0, lin(0xf6f4ec), SHARP); box('bin.lip', 'plastic', p + 0.004, q - 0.004, yb - 0.3165, yb - 0.309, H - 0.262, H - 0.248, 0, kDark, SHARP); box('bin.in', 'paper', p + 0.012, q - 0.012, yb - 0.29, yb - 0.07, H - 0.221, H - 0.2 + 0.02 * ((j * 3) % 2), 0, lin([0xf0ece0, 0xd8dce0, 0xe8d8c0][j % 3]), SHARP); }
      }
      probes.push({ name: 'top', size: 'h', value: top, range: [0.86, 0.94] });
      return out({ wall: true, mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 } });
    }

    if (s.kind === 'stock') {
      // shelving: uprights every 0.9 m, a base deck, six shelves, a back (a divider down the middle
      // when two-sided), and on each shelf rows of stock bottles to the shelf's front
      const KC = [0xf4f2ec, 0x2f6db3, 0x3a3c40], LC = [0x9ac4dc, 0xe8c87a, 0xa8d0a8, 0xe0a0a0, 0xc8b8dc], two = s.sided === 'two', nb = Math.max(1, Math.round(W / 0.9)), bw = W / nb, pt = 0.03, lv = 7;
      const ym = two ? 0 : yb, bk = 0.012; const P9 = F.packs(m), Z = [0, 0, 1];
      for (let i = 0; i <= nb; i++) { const a = Math.min(x1 - pt, Math.max(x0, x0 + i * bw - pt / 2)); box('post.' + i, 'powder', a, a + pt, yf, yb, 0, H, N(0.003, 0), lin(0x9aa0a4)); }
      for (let i = 0; i < nb; i++) {
        const a = x0 + i * bw + (i ? pt / 2 : pt), b = x0 + (i + 1) * bw - (i < nb - 1 ? pt / 2 : pt);
        box('post.back.' + i, 'powder', a, b, ym - (two ? bk / 2 : bk), ym + (two ? bk / 2 : 0), 0, H, 0, lin(0xb8bcc0), SHARP);
        for (const [sd, ya, yz] of two ? [[0, yf, -bk / 2], [1, bk / 2, yb]] : [[0, yf, yb - bk]]) {
          box('base.' + i + '.' + sd, 'powder', a, b, ya, yz, 0, 0.1, N(0.003, 0), lin(0x9aa0a4));
          for (let j = 1; j < lv; j++) {
            const z = 0.1 + (j * (H - 0.15)) / lv;
            box('shelf.' + i + '.' + sd + '.' + j, 'powder', a, b, ya, yz, z, z + 0.02, N(0.003, 0), lin(0xc8ccd0));
            if (hi) { const e = sd ? yz : ya, g = sd ? 1 : -1; box('shelf.' + i + '.' + sd + '.' + j + '.strip', 'plastic', a + 0.002, b - 0.002, Math.min(e + g * 0.0036, e - g * 0.001), Math.max(e + g * 0.0036, e - g * 0.001), z + 0.001, z + 0.019, 0, lin(0xeceee8), SHARP); for (let u = a + 0.05, q = 0; u < b - 0.07; u += 0.11 + 0.05 * ((q * 7 + j) % 3), q++) box('shelf.' + i + '.' + sd + '.' + j + '.strip', 'paper', u, u + 0.045, Math.min(e + g * 0.0072, e + g * 0.003), Math.max(e + g * 0.0072, e + g * 0.003), z + 0.0025, z + 0.0175, 0, lin((q + j) % 5 ? 0xfaf8ee : 0xf0d050), SHARP); }
          }
          for (let j = 0; j < lv; j++) {
            const z = j ? 0.1 + (j * (H - 0.15)) / lv + 0.02 : 0.1, bh = Math.min(0.2, (H - 0.15) / lv - 0.08);
            if (!hi) { box('stock.' + i + '.' + sd + '.' + j, 'plastic', a + 0.02, b - 0.02, ya + 0.03, yz - 0.02, z, z + bh, 0, amber[(i + j) % 2], SHARP); continue; }
            // (rows of stock bottles, a few of one drug side by side: white bottles mostly, amber
            // some, a colored box now and then)
            let x = a + 0.015, g = 0;
            while (x < b - 0.06) {
              const bw2 = 0.04 + R() * 0.035, bh2 = bh * (0.5 + R() * 0.45), q = R(), k = q < 0.55 ? amber[2 + Math.floor(R() * 2)] : q < 0.85 ? amber[Math.floor(R() * 2)] : amber[4 + Math.floor(R() * 2)];
              const drug = Math.floor(q * 997), xg = x, ge = sd ? 1 : -1, ef = sd ? yz - 0.03 : ya + 0.03, eb = sd ? ya + 0.02 : yz - 0.02; let rest = null; for (let c = 0, nn = 2 + Math.floor(R() * 4); c < nn && x + bw2 < b - 0.015; c++, g++) {
                // (what the front of the shelf shows is a bottle or a box in the round; the ones standing behind it, a block of its color. On two-sided shelving the other side's face its own aisle)
                const nm = 'stock.' + i + '.' + sd + '.' + j + '.' + g, g9 = sd ? 1 : -1, ye = sd ? yz - 0.03 : ya + 0.03, yi = sd ? ya + 0.02 : yz - 0.02, xc = x + bw2 / 2, r = bw2 / 2 - 0.0005, w = [0, g9, 0], fr = { o: [xc, ye, z], u: [-g9, 0, 0], v: Z, w }, open = { caps: [false, false], as: { solid: false, joint: true } };
                const back = (d, h2, kk) => { rest = [nm, d, h2, kk]; };
                if (q < 0.85) { const yc = ye - g9 * (r + 0.0005), hc = Math.min(0.024, bh2 * 0.2), hb = bh2 - hc, kl = q < 0.55 ? lin(LC[Math.floor(q * 9)]) : lin([0xf4f2ea, 0xe8d890, 0xc8dce8][drug % 3]), kc = lin(q < 0.55 ? KC[drug % 3] : 0xf4f2ec); T.lathe(nm, 'gloss', [xc, yc, z], Z, [[0, r], [hb * 0.8, r], [hb + 0.001, r * 0.72]], 10, k, open); T.lathe(nm, 'plastic', [xc, yc, z + hb], Z, [[0, r * 0.82], [hc, r * 0.82]], 10, kc, { caps: [true, true], as: { joint: true } });
                  const t0 = g9 > 0 ? Math.PI : 0; P9.band(nm, xc, yc, r + 0.0005, z + hb * 0.12, z + hb * 0.5, t0 - 1.3, t0 + 1.3, lin(0xfaf8f0), 5); P9.band(nm, xc, yc, r + 0.0005, z + hb * 0.5, z + hb * 0.7, t0 - 1.3, t0 + 1.3, kl, 5); P9.flat(nm, fr, [P9.rect(-r * 0.5, r * 0.5, hb * 0.36, hb * 0.36 + 0.003), P9.rect(-r * 0.5, r * 0.2, hb * 0.26, hb * 0.26 + 0.002)], lin(0x4a5058), 0.0012); // (behind it the next ones: their lids, where one looks down on them)
                  const low = z < 1.2, dq = Math.abs(yi - ye) - bw2, nq = low ? Math.min(2, Math.floor(dq / (bw2 + 0.003))) : 0; back(bw2, hb * (low ? 0.62 : 0.86), k.map((v) => v * (low ? 0.42 : 0.7))); for (let v = 0; v < nq; v++) { const y9 = yc - g9 * (v + 1) * (bw2 + 0.003); T.lathe(nm, 'gloss', [xc, y9, z + hb * 0.6], Z, [[0, r * 0.98], [hb * 0.4, r * 0.72]], 6, k, open); T.lathe(nm, 'plastic', [xc, y9, z + hb * 0.99], Z, [[0, r * 0.82], [hc, r * 0.82]], 6, kc, { caps: [false, true], as: { joint: true, solid: false } }); } }
                else { P9.carton(nm, x, x + bw2, sd ? ye - 0.05 : ye, sd ? ye : ye + 0.05, z, z + bh2, lin(0xf4f3ee), 0.0014); P9.flat(nm, fr, [drug % 2 ? P9.rect(-r + 0.0015, r - 0.0015, bh2 * 0.55, bh2 * 0.85) : P9.rect(-r + 0.0015, r - 0.0015, 0.002, bh2 * 0.35)], k); P9.flat(nm, fr, [0, 1, 2].map((v) => P9.rect(-r * 0.7, r * (v % 2 ? 0.3 : 0.6), bh2 * (drug % 2 ? 0.42 : 0.78) - v * 0.007, bh2 * (drug % 2 ? 0.42 : 0.78) - v * 0.007 + 0.002)), lin(0x5a626a), 0.0006); const two9 = z < 1.2 && Math.abs(yi - ye) > 0.12; if (two9) P9.carton(nm, x, x + bw2, sd ? ye - 0.101 : ye + 0.051, sd ? ye - 0.051 : ye + 0.101, z, z + bh2, lin(0xe8e6de), 0.0014); back(two9 ? 0.102 : 0.0505, bh2 * 0.96, lin(0xdcdad2)); }
                x += bw2 + 0.004;
              }
              // (and the rest of the run, one block of its color in the dark behind them)
              if (rest) { const [nm, d, h2, kk] = rest, p = ef - ge * d; box(nm, 'plastic', xg + 0.003, x - 0.007, Math.min(p, eb), Math.max(p, eb), z, z + h2, 0, kk, { as: SHARP.as, plain: true }); }
              x += 0.012;
            }
          }
        }
      }
      probes.push({ name: 'height', size: 'h', value: H, range: PK.stock.h });
      return out(two ? { mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 } } : { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } });
    }

    if (s.kind === 'willcall') {
      if (s.file === 'bags') {
        // two end frames on feet, rails across at three heights, the paper bags hung from them
        // close-packed, a letter tab on each rail every half meter
        const pt = 0.04, kF = lin(0x9aa0a4);
        for (const [i, a] of [[0, x0], [1, x1 - pt]]) {
          box('foot.' + i, 'powder', a, a + pt, yf, yb, 0, 0.04, N(0.004, 0), kF);
          box('post.' + i, 'powder', a, a + pt, -0.02, 0.02, 0.04, H, N(0.004, 0), kF);
        }
        const rails = [H - 0.05, H - 0.6, H - 1.15].filter((z) => z - 0.42 > 0.1);
        rails.forEach((z, r) => {
          box('rail.' + r, 'chrome', x0 + pt, x1 - pt, -0.012, 0.012, z - 0.025, z, 0, lin(F.CHROME), SHARP);
          if (!hi) { box('bag.' + r, 'paper', x0 + pt + 0.02, x1 - pt - 0.02, yf + 0.06, yb - 0.06, z - 0.42, z - 0.025, 0, kW, SHARP); return; }
          let x = x0 + pt + 0.03;
          for (let g = 0; x < x1 - pt - 0.08; g++) {
            const t = 0.035 + R() * 0.04, hb = 0.28 + R() * 0.12, wb = 0.2 + R() * 0.08;
            box('bag.' + r + '.' + g, 'paper', x, x + t, -wb / 2, wb / 2, z - 0.025 - hb, z - 0.025, N(0.003, 0), pick([kW, lin(0xe8dcc0), lin(0xf4f0e4)], R));
            x += t + 0.006;
          }
          for (let k = 0; x0 + pt + 0.25 + k * 0.5 < x1 - pt - 0.1; k++) {
            const c = x0 + pt + 0.25 + k * 0.5;
            box('tab.' + r + '.' + k, 'plastic', c - 0.04, c + 0.04, -0.016, -0.012, z, z + 0.06, 0, kA, SHARP);
          }
        });
        probes.push({ name: 'height', size: 'h', value: H, range: PK.willcall.h });
        return out({ mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 } });
      }
      // a wall of bins: two posts, four shelves, the bins on them with the bags' tops showing
      const pt = 0.04, kF = lin(0x9aa0a4), lv = 5;
      for (const [i, a] of [[0, x0], [1, x1 - pt]]) box('post.' + i, 'powder', a, a + pt, yf, yb, 0, H, N(0.004, 0), kF);
      const nb = Math.max(2, Math.floor((W - 2 * pt) / 0.3)), bw = (W - 2 * pt) / nb;
      for (let j = 0; j < lv; j++) {
        const z = 0.05 + (j * (H - 0.1)) / lv;
        box('shelf.' + j, 'powder', x0 + pt, x1 - pt, yf, yb, z, z + 0.02, N(0.003, 0), kF);
        const bh = Math.min(0.28, (H - 0.1) / lv - 0.13);
        if (!hi) { box('bin.' + j, 'plastic', x0 + pt + 0.01, x1 - pt - 0.01, yf + 0.02, yb - 0.02, z + 0.02, z + 0.02 + bh, 0, kA, SHARP); box('bag.' + j, 'paper', x0 + pt + 0.03, x1 - pt - 0.03, yf + 0.06, yb - 0.06, z + 0.02 + bh, z + 0.06 + bh, 0, kW, SHARP); continue; }
        for (let i = 0; i < nb; i++) {
          const a = x0 + pt + i * bw;
          box('bin.' + j + '.' + i, 'plastic', a + 0.008, a + bw - 0.008, yf + 0.02, yb - 0.02, z + 0.02, z + 0.02 + bh, N(0.003, 0), kA);
          if (R() < 0.8) box('bag.' + j + '.' + i, 'paper', a + 0.04, a + bw - 0.04, yf + 0.08, yb - 0.08, z + 0.02 + bh, z + 0.05 + bh + R() * 0.03, N(0.003, 0), kW);
        }
      }
      probes.push({ name: 'height', size: 'h', value: H, range: PK.willcall.h });
      return out({ mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } });
    }

    if (s.kind === 'fridge') {
      // the body open at the front: a kick, sides, back, top and bottom; shelves of boxed vaccines
      // and insulin inside; a glass door in its frame on the front, the display over it, a handle
      const t = 0.05, kick = 0.08, kF = lin(0xf2f2f0);
      box('kick', 'plastic', x0 + 0.03, x1 - 0.03, yf + 0.06, yb - 0.03, 0, kick, N(0.003, 0), kDark);
      box('side.0', 'powder', x0, x0 + t, yf + 0.04, yb, kick, H, rr, kF);
      box('side.1', 'powder', x1 - t, x1, yf + 0.04, yb, kick, H, rr, kF);
      box('back', 'powder', x0 + t, x1 - t, yb - t, yb, kick, H, rr, kF, WALL);
      box('bottom', 'powder', x0 + t, x1 - t, yf + 0.04, yb - t, kick, kick + t, rr, kF);
      box('top', 'powder', x0 + t, x1 - t, yf + 0.04, yb - t, H - 0.16, H, rr, kF);
      const lv = 4, in0 = kick + t, in1 = H - 0.16;
      for (let j = 1; j < lv; j++) {
        const z = in0 + (j * (in1 - in0)) / lv;
        box('shelf.' + j, 'perforated', x0 + t, x1 - t, yf + 0.08, yb - t, z, z + 0.012, 0, lin(0xc8ccd0), SHARP);
      }
      for (let j = 0; j < lv; j++) {
        const z = j ? in0 + (j * (in1 - in0)) / lv + 0.012 : in0;
        if (!hi) { box('box.' + j, 'carton', x0 + t + 0.02, x1 - t - 0.02, yf + 0.1, yb - t - 0.02, z, z + 0.12, 0, kW, SHARP); continue; }
        let x = x0 + t + 0.02;
        for (let g = 0; x < x1 - t - 0.08; g++) { const gw = 0.06 + R() * 0.08; box('box.' + j + '.' + g, 'carton', x, Math.min(x1 - t - 0.02, x + gw), yf + 0.1, yb - t - 0.02, z, z + 0.08 + R() * 0.08, N(0.003, 0), pick([kW, lin(0xd8e8f0), lin(0xf0e0d0)], R)); x += gw + 0.01; }
      }
      // (the door: a frame of four rails round its glass)
      const kD = lin(0xb8bcc0), dz0 = kick, dz1 = H - 0.16;
      box('door', 'aluminum', x0, x0 + 0.05, yf, yf + 0.04, dz0, dz1, N(0.004, 0), kD);
      box('door.stile', 'aluminum', x1 - 0.05, x1, yf, yf + 0.04, dz0, dz1, N(0.004, 0), kD);
      box('door.rail.0', 'aluminum', x0 + 0.05, x1 - 0.05, yf, yf + 0.04, dz0, dz0 + 0.06, N(0.004, 0), kD);
      box('door.rail.1', 'aluminum', x0 + 0.05, x1 - 0.05, yf, yf + 0.04, dz1 - 0.06, dz1, N(0.004, 0), kD);
      box('door.glass', 'glass', x0 + 0.05, x1 - 0.05, yf + 0.014, yf + 0.026, dz0 + 0.06, dz1 - 0.06, 0, kG, pane);
      box('display', 'screen', -0.08, 0.08, yf + 0.03, yf + 0.04, H - 0.12, H - 0.05, 0, lin(0x2a4a3a), SHARP);
      box('handle', 'chrome', x1 - 0.06, x1 - 0.035, yf - 0.03, yf, 0.8, 1.3, N(0.004, 0), lin(F.CHROME));
      probes.push({ name: 'height', size: 'h', value: H, range: PK.fridge.h });
      return out({ wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } });
    }

    if (s.kind === 'safe') {
      // on a plinth: the steel body, the door slab on its face, a keypad, the handle, two hinges
      const kF = lin(0x5a5e62);
      box('plinth', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0, 0.06, N(0.004, 0), kDark);
      box('body', 'powder', x0, x1, yf + 0.04, yb, 0.06, H, N(0.006, 0), kF, WALL);
      box('door', 'powder', x0 + 0.04, x1 - 0.04, yf, yf + 0.04, 0.1, H - 0.04, N(0.004, 0), lin(0x6a6e72));
      box('keypad', 'plastic', 0.0, 0.1, yf - 0.02, yf, H - 0.3, H - 0.16, N(0.003, 0), kDark);
      box('handle', 'chrome', -0.12, -0.02, yf - 0.05, yf, H * 0.5, H * 0.5 + 0.04, N(0.004, 0), lin(F.CHROME));
      for (const [i, z] of [[0, 0.2], [1, H - 0.3]]) box('hinge.' + i, 'iron', x0 + 0.04, x0 + 0.07, yf - 0.02, yf, z, z + 0.1, N(0.003, 0), kDark);
      if (hi) { // (keys and a lamp on its pad, a bright round behind the lever, a sunk line round the door, bolts, what it is for, its log on a clip)
        const kL = lin(0x4e5256), kP = lin(0xf4f0e4), wd = (n, t, x, z, h, y, k, w) => F.words(m, n, 'gloss', t, x, z, h, y - 0.0040, y + 0.0004, k, { wide: w });
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box('keypad.key', 'plastic', 0.014 + c * 0.026, 0.034 + c * 0.026, yf - 0.0245, yf - 0.0196, H - 0.292 + r * 0.024, H - 0.275 + r * 0.024, 0.001, kW, SHARP); box('keypad.lamp', 'lamp', 0.014, 0.086, yf - 0.0236, yf - 0.0196, H - 0.186, H - 0.17, 0, lin(0x6ad07a), SHARP);
        lathe('handle.round', 'chrome', [-0.07, yf + 0.001, H * 0.5 + 0.02], [0, -1, 0], [[0, 0.062], [0.008, 0.06], [0.012, 0.05]], 24, lin(F.CHROME)); F.rim((u, v, g, f) => box('door.line', 'powder', u, v, yf - 0.0036, yf + 0.0004, g, f, 0, kL, SHARP), x0 + 0.075, x1 - 0.075, 0.135, H - 0.075, 0.01);
        for (const x of [x0 + 0.022, x1 - 0.022]) for (const z of [0.12, H * 0.5, H - 0.06]) lathe('body.bolt', 'chrome', [x, yf + 0.041, z], [0, -1, 0], [[0, 0.009], [0.004, 0.008], [0.006, 0.004]], 10, lin(F.CHROME));
        box('door.plate', 'paper', -0.13, 0.13, yf - 0.0036, yf + 0.0004, 0.24, 0.36, 0, kP, SHARP); wd('door.word', 'CONTROLLED', 0, 0.31, 0.03, yf - 0.0036, lin(0xa82a22), 0.23); wd('door.word', 'SIGN THE LOG', 0, 0.262, 0.026, yf - 0.0036, kDark, 0.23); wd('door.word', 'NO 2', -0.09, H - 0.2, 0.045, yf, kP, 0.11);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: PK.safe.h });
      return out({ wall: true, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } });
    }

    if (s.kind === 'kiosk') {
      // a base plate, a seat on its column, the arm rest with the cuff, the tower with its screen
      const kF = lin(0xe8e8e6);
      box('base', 'powder', x0, x1, yf, yb, 0, 0.04, N(0.004, 0), lin(0x5a5e62));
      box('seat.column', 'chrome', -0.05, 0.05, yf + 0.25, yf + 0.35, 0.04, 0.44, N(0.004, 0), lin(F.CHROME));
      box('seat', 'vinyl', -0.24, 0.24, yf + 0.06, yf + 0.52, 0.44, 0.5, N(0.026, 0), lin(0x2a4a6a));
      box('tower', 'plastic', x0, x1, yb - 0.3, yb, 0.04, H, N(0.008, 0), kF);
      box('arm', 'plastic', x0, x0 + 0.16, yb - 0.75, yb - 0.3, 0.68, 0.78, N(0.008, 0), kF);
      box('arm.post', 'plastic', x0 + 0.04, x0 + 0.12, yb - 0.7, yb - 0.62, 0.04, 0.68, N(0.004, 0), kF);
      if (!hi) box('cuff', 'fabric', x0 + 0.02, x0 + 0.14, yb - 0.62, yb - 0.38, 0.78, 0.9, 0, lin(0x2a2c30));
      box('screen', 'lamp', x0 + 0.2, x1 - 0.12, yb - 0.32, yb - 0.3, H - 0.5, H - 0.12, N(0.003, 0), kScr);
      if (hi) { // (a sleeve for the arm with its dark mouth, a reading on the screen, what to do in three lines, a start button)
        const kP = lin(0xf4f0e4), kR = lin(0xc8302a), kT = lin(0x2f7474), yt = yb - 0.3, ys = yb - 0.32, xm = (x0 + 0.2 + x1 - 0.12) / 2, sw = x1 - x0 - 0.32, wd = (n, mt, t, x, z, h, y, k, w) => F.words(m, n, mt, t, x, z, h, y - 0.0040, y + 0.0004, k, { wide: w });
        lathe('cuff', 'fabric', [x0 + 0.08, yb - 0.62, 0.838], [0, 1, 0], [[0, 0.056], [0.008, 0.064], [0.232, 0.064], [0.24, 0.056]], 22, lin(0x3a5a7a)); lathe('cuff.mouth', 'fabric', [x0 + 0.08, yb - 0.618, 0.838], [0, -1, 0], [[0, 0.046], [0.0055, 0.045]], 20, lin(0x16181a)); for (const q of [0.06, 0.18]) lathe('cuff', 'fabric', [x0 + 0.08, yb - 0.62 + q, 0.838], [0, 1, 0], [[0, 0.0665], [0.014, 0.0665]], 22, lin(0x2a2c30));
        box('tower.head', 'plastic', x0 + 0.03, x1 - 0.03, yt - 0.0045, yt + 0.0005, H - 0.1, H - 0.025, 0, kT, SHARP); wd('tower.word', 'gloss', 'BLOOD PRESSURE', 0, H - 0.082, 0.04, yt - 0.0045, kP, W - 0.14);
        wd('screen.word', 'lamp', '118', xm - sw * 0.22, H - 0.28, 0.09, ys, lin(0x8af0a0), sw * 0.42); wd('screen.word', 'lamp', '76', xm + sw * 0.25, H - 0.28, 0.09, ys, lin(0x8ad0f0), sw * 0.4); wd('screen.word', 'lamp', 'UPPER', xm - sw * 0.22, H - 0.17, 0.022, ys, kP, sw * 0.4); wd('screen.word', 'lamp', 'LOWER', xm + sw * 0.25, H - 0.17, 0.022, ys, kP, sw * 0.4); box('screen.line', 'lamp', xm - sw * 0.44, xm + sw * 0.44, ys - 0.0036, ys + 0.0004, H - 0.325, H - 0.32, 0, kT, SHARP); wd('screen.word', 'lamp', 'PULSE 64', xm, H - 0.39, 0.036, ys, kP, sw * 0.8); wd('screen.word', 'lamp', 'THANK YOU', xm, H - 0.455, 0.026, ys, lin(0xf0d060), sw * 0.8);
        lathe('button', 'gloss', [x1 - 0.14, yt + 0.001, H - 0.57], [0, -1, 0], [[0, 0.036], [0.006, 0.036], [0.008, 0.026], [0.02, 0.024], [0.023, 0.018]], 20, lin(0x2f9a4a)); wd('tower.word', 'gloss', 'START', x1 - 0.14, H - 0.65, 0.026, yt, kDark, 0.12); for (const [i, t] of ['1 SIT BACK', '2 ARM IN SLEEVE', '3 PRESS START'].entries()) wd('tower.word', 'gloss', t, x0 + 0.2 + (sw - 0.12) / 2, H - 0.56 - i * 0.045, 0.024, yt, i === 2 ? kR : kDark, sw - 0.14);
        box('tower.seam', 'plastic', x0 + 0.01, x1 - 0.01, yt - 0.0036, yt + 0.0004, 0.6, 0.606, 0, lin(0xb8bab8), SHARP); for (let q = 0; q < 6; q++) box('tower.vent', 'plastic', -0.1, 0.1, yt - 0.0036, yt + 0.0004, 0.12 + q * 0.025, 0.13 + q * 0.025, 0, kDark, SHARP); box('arm.pad', 'vinyl', x0 + 0.012, x0 + 0.148, yb - 0.745, yb - 0.63, 0.7795, 0.794, 0.005, lin(0x2a4a6a));
      }
      probes.push({ name: 'seat', size: 'h', value: 0.5, range: [0.44, 0.52] });
      return out({ mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.3 }, seats: [{ p: [0, yf + 0.29, 0.5], facing: [0, 1], h: 0.5 }] });
    }

    if (s.kind === 'drawers') {
      // Japan's medicine cabinet: a plinth, the carcass, a grid of small drawers each with its label
      // and pull
      box('plinth', bodyMat, x0 + 0.02, x1 - 0.02, yf + 0.03, yb, 0, 0.08, N(0.003, 0), kDark);
      box('carcass', bodyMat, x0, x1, yf + 0.02, yb, 0.08, H, rr, kB, WALL);
      const cols = Math.max(3, Math.round((W - 0.04) / 0.2)), rows = Math.max(6, Math.round((H - 0.12) / 0.16)), cw = (W - 0.04) / cols, rh = (H - 0.12) / rows;
      if (!hi) box('drawer', bodyMat, x0 + 0.02, x1 - 0.02, yf, yf + 0.02, 0.1, H - 0.02, 0, kB);
      else for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const a = x0 + 0.02 + c * cw, z = 0.1 + r * rh, id = r * cols + c;
        box('drawer.' + id, bodyMat, a + 0.003, a + cw - 0.003, yf, yf + 0.02, z + 0.003, z + rh - 0.003, N(0.002, 0), kB);
        box('label.' + id, 'paper', a + 0.03, a + cw - 0.03, yf - 0.003, yf, z + rh - 0.05, z + rh - 0.015, 0, kW, SHARP);
        box('pull.' + id, 'brass', a + cw / 2 - 0.02, a + cw / 2 + 0.02, yf - 0.012, yf, z + 0.02, z + 0.035, 0, lin(0xc9a14a), SHARP);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: PK.drawers.h });
      return out({ wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } });
    }

    if (s.kind === 'packager') {
      // the powder and tablet packager: a cabinet, the machine on it, the hopper disk on top, the
      // roll of packet film at its side, the control panel
      const cz = 0.7;
      box('cabinet', bodyMat, x0, x1, yf, yb, 0, cz, rr, kB, WALL);
      const zt = H - 0.12;
      if (!hi) {
        box('body', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.04, yb, cz, zt, 0, kW); box('hopper', 'plastic', -0.18, 0.18, yf + 0.12, yf + 0.48, zt, H, 0, lin(0xc8d8e8));
      } else {
        // (doors below; the packing deck, its strip of packets fed out to a tray; the cassettes of tablets behind glass
        // above it; the powder's turning hopper under its clear cover; the film's roll on its spindle; the panel)
        const kG9 = lin(0xd2d6d8), kD9 = lin(0x3a3e44), zd = cz + (zt - cz) * 0.42, ya = yf + 0.04, L = x0 + 0.02, Q = x1 - 0.02, kl = [0x4a8ac8, 0x5aa86a, 0xd89a3a, 0xc85a5a, 0x8a6ab8, 0xe8e6e0].map(lin);
        for (const g of [0, 1]) { const a = g ? 0.003 : x0 + 0.02, b = g ? x1 - 0.02 : -0.003; box('cabinet.door', bodyMat, a, b, yf - 0.012, yf + 0.002, 0.08, cz - 0.03, 0.003, kB); box('cabinet.pull', 'chrome', g ? 0.03 : -0.045, g ? 0.045 : -0.03, yf - 0.018, yf - 0.011, cz - 0.2, cz - 0.08, 0.004, lin(F.CHROME)); }
        box('body', 'powder', L, Q, yb - 0.1, yb, cz, zt, 0.006, kW); for (const [a, b] of [[L, L + 0.03], [Q - 0.03, Q]]) box('body', 'powder', a, b, ya, yb - 0.09, cz, zt, 0.006, kW);
        box('body', 'powder', L + 0.02, Q - 0.02, ya, yb - 0.09, zt - 0.05, zt - 0.001, 0.006, kW); box('body', 'powder', L + 0.02, Q - 0.02, ya, yb - 0.09, zd - 0.02, zd + 0.02, 0.004, kG9);
        box('body', 'powder', L + 0.02, Q - 0.02, ya + 0.12, yb - 0.09, cz, zd - 0.019, 0.004, kG9); box('body.slot', 'rubber', -0.07, 0.07, ya + 0.116, ya + 0.124, cz + 0.115, cz + 0.135, 0, kD9, SHARP);
        const cw = 0.075, nc = Math.floor((Q - L - 0.08) / cw), nr = Math.max(2, Math.floor((zt - 0.06 - zd - 0.02) / 0.095)), cx0 = (L + Q) / 2 - (nc * cw) / 2;
        for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const a = cx0 + c * cw, z = zd + 0.0195 + r * 0.095; box('cassette', 'plastic', a + 0.003, a + cw - 0.003, ya + 0.05, yb - 0.095, z, z + 0.088, 0.003, kW); box('cassette', 'plastic', a + 0.01, a + cw - 0.01, ya + 0.0475, ya + 0.052, z + 0.05, z + 0.08, 0, kl[(r * 5 + c * 3 + (R() < 0.3 ? 1 : 0)) % 6], SHARP); }
        box('window', 'glass', L + 0.03, Q - 0.03, ya + 0.01, ya + 0.014, zd + 0.02, zt - 0.05, 0, lin(0xe8eef0), pane);
        m.as('packets', 'paper', () => K.sweepPath(m, [[0, ya + 0.13, cz + 0.125], [0, ya + 0.09, cz + 0.12], [0, ya + 0.05, cz + 0.085], [0, ya + 0.03, cz + 0.04], [0, ya + 0.0, cz + 0.022]], [[0.04, -0.0012], [0.04, 0.0012], [-0.04, 0.0012], [-0.04, -0.0012]], lin(0xf6f4ee), [1, 0, 0]), { joint: true, sharp: true });
        box('tray', 'stainless', -0.12, 0.12, yf - 0.017, ya + 0.12, cz - 0.0005, cz + 0.012, 0.002, lin(0xb8bcc0)); box('tray', 'stainless', -0.12, 0.12, yf - 0.017, yf - 0.011, cz + 0.01, cz + 0.035, 0.002, lin(0xb8bcc0)); for (let q = 0; q < 4; q++) box('packets', 'paper', -0.042 + (q % 2) * 0.006, 0.038 + (q % 2) * 0.006, yf - 0.009 + q * 0.008, yf + 0.049 + q * 0.008, cz + 0.0115 + q * 0.0025, cz + 0.0145 + q * 0.0025, 0, lin(q % 2 ? 0xeef2f6 : 0xf6f4ee), SHARP);
        lathe('hopper', 'gloss', [0, yf + 0.3, zt - 0.002], [0, 0, 1], [[0, 0.178], [0.03, 0.178], [0.0345, 0.17]], 32, kG9); for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4; lathe('hopper', 'plastic', [Math.cos(a) * 0.115, yf + 0.3 + Math.sin(a) * 0.115, zt + 0.031], [0, 0, 1], [[0, 0.036], [0.05, 0.036], [0.053, 0.03]], 14, kl[(q * 3) % 6]); }
        lathe('hopper.cover', 'glass', [0, yf + 0.3, zt + 0.0265], [0, 0, 1], [[0, 0.168], [0.0745, 0.164], [0.0865, 0.15]], 28, lin(0xe0ecf4), { as: { solid: false } }); lathe('hopper', 'plastic', [0, yf + 0.3, H - 0.0045], [0, 0, 1], [[0, 0.02], [0.0045, 0.018]], 12, kD9);
        const yr = yb - 0.22; lathe('roll', 'paper', [Q - 0.002, yr, zd + 0.13], [1, 0, 0], [[0, 0.095], [0.02, 0.095]], 24, kW); lathe('roll', 'plastic', [Q - 0.003, yr, zd + 0.13], [1, 0, 0], [[0, 0.03], [0.0225, 0.03]], 14, kD9);
        box('panel', 'plastic', x0 + 0.05, x0 + 0.27, ya - 0.028, ya + 0.012, zt - 0.2, zt - 0.05, 0.006, kD9); box('panel.screen', 'screen', x0 + 0.06, x0 + 0.26, ya - 0.0305, ya - 0.026, zt - 0.19, zt - 0.06, 0, kScr, SHARP);
      }
      probes.push({ name: 'height', size: 'h', value: H, range: PK.packager.h });
      return out({ wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } });
    }

    // medcounter: the seated medication counter, the customers' side at -y; a modesty panel to the
    // floor at the front, legs at the back, the top at 0.72, frosted dividers between its stations,
    // a register at each on the staff's side
    const top = 0.72, n = Math.max(2, Math.round(W / 1.0)), sw = W / n;
    box('modesty', bodyMat, x0, x1, yf + 0.1, yf + 0.13, 0, top - 0.03, rr, kB);
    for (const [i, a] of [[0, x0], [1, x1 - 0.04]]) box('leg.' + i, bodyMat, a, a + 0.04, yf + 0.13, yb, 0, top - 0.03, N(0.004, 0), kB);
    box('top', s.finish === 'wood' ? 'oak' : 'plastic', x0, x1, yf, yb, top - 0.03, top, N(0.004, 0), s.finish === 'wood' ? lin(0xc8a070) : lin(0xe8e4dc));
    for (let k = 1; k < n; k++) box('divider.' + k, 'glass', x0 + k * sw - 0.006, x0 + k * sw + 0.006, yf + 0.02, yb - 0.02, top, H, 0, lin(0xe8eef0), pane);
    for (let k = 0; k < n; k++) {
      const c = x0 + (k + 0.5) * sw; if (!hi) { box('pos.' + k, 'plastic', c - 0.14, c + 0.14, yb - 0.17, yb - 0.13, top, top + 0.3, 0, kDark); continue; }
      // (each place: its panel in the front, a mat, a tray for coins, a card reader; the terminal faces the staff)
      const a = x0 + k * sw, b = a + sw; box('modesty.panel', bodyMat, a + 0.05, b - 0.05, yf + 0.088, yf + 0.102, 0.12, top - 0.08, 0.004, k % 2 ? kB : kB.map((q) => Math.min(1, q * 1.08))); box('modesty.band', 'plastic', a + 0.05, b - 0.05, yf + 0.085, yf + 0.09, top - 0.15, top - 0.12, 0, kA, SHARP);
      box('mat', 'leather', c - 0.2, c + 0.2, yf + 0.04, yf + 0.3, top - 0.0005, top + 0.003, 0.0015, lin(0x3a4a44)); box('tray', 'plastic', c - 0.33, c - 0.23, yf + 0.1, yf + 0.25, top - 0.0005, top + 0.012, 0.004, lin(0x2a5a8a));
      box('reader', 'plastic', c + 0.24, c + 0.32, yf + 0.14, yf + 0.29, top - 0.0005, top + 0.03, 0.006, kDark); box('reader.screen', 'lamp', c + 0.25, c + 0.31, yf + 0.235, yf + 0.275, top + 0.0285, top + 0.0315, 0, lin(0x9ac8b8), SHARP);
      box('pos.' + k + '.foot', 'plastic', c - 0.09, c + 0.09, yb - 0.24, yb - 0.08, top - 0.0005, top + 0.014, 0.004, kDark); box('pos.' + k + '.stem', 'plastic', c - 0.02, c + 0.02, yb - 0.18, yb - 0.155, top + 0.012, top + 0.16, 0.004, kDark);
      box('pos.' + k, 'plastic', c - 0.15, c + 0.15, yb - 0.158, yb - 0.132, top + 0.09, top + 0.3, 0.005, kDark); box('pos.' + k + '.screen', 'screen', c - 0.14, c + 0.14, yb - 0.1335, yb - 0.1295, top + 0.1, top + 0.29, 0, kScr, SHARP);
    }
    probes.push({ name: 'top', size: 'h', value: top, range: [0.7, 0.76] });
    return out({ mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 }, surfaces: [{ rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yf + 0.35], z: top }] });
  }
  void WALLED;
})();
