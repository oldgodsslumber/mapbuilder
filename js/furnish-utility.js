// Building services and handling for the furniture catalog (BACK_ROOMS_AUDIT.md). Two families:
// `utility` (the tank water heater, the electrical panel, the step ladder, the broom rack with its
// tools, the fire extinguisher with its sign, the pallet jack, the utility cart or platform truck,
// and the cleaner's steam boiler) and `vault` (a bank vault's door, open in its thick wall, and the
// vault room's safe deposit walls, shelving and box table). Back toward the wall at +y, front toward -y. Loads after js/furnish-office.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin, rbox, unit, cross, sub, add, scl } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;
  const COPPER = 0xb87a4a;

  const UK = {
    heater: { w: [0.5, 0.62], d: [0.5, 0.62], h: [1.5, 2.0] },
    panel: { w: (s) => (s.panels === 'two' ? [0.8, 0.95] : [0.36, 0.45]), d: [0.1, 0.15], h: [0.75, 1.1] },
    ladder: { w: [0.45, 0.55], d: [0.6, 0.95], h: [1.2, 1.85] },
    broomrack: { w: [0.6, 1.2], d: [0.12, 0.18], h: [1.45, 1.6] },
    extinguisher: { w: [0.25, 0.3], d: [0.15, 0.2], h: [0.95, 1.1] },
    palletjack: { w: [0.53, 0.69], d: [1.5, 1.62], h: [1.15, 1.3] },
    cart: { w: (s) => (s.cart === 'platform' ? [0.6, 0.76] : [0.45, 0.6]), d: (s) => (s.cart === 'platform' ? [0.9, 1.22] : [0.85, 1.1]), h: (s) => (s.cart === 'platform' ? [0.85, 1.0] : [0.85, 0.98]) },
    boiler: { w: [0.55, 0.75], d: [0.6, 0.9], h: [1.3, 1.7] },
  };
  const dim = (T, k) => (s) => { const v = T[s.kind][k]; return typeof v === 'function' ? v(s) : v; };

  F.family({
    id: 'utility', name: 'Building services', kind: 'equipment',
    budget: (s) => ({
      l0: { heater: 8000, panel: 5000, ladder: 6000, broomrack: 6000, extinguisher: 4000, palletjack: 8000, cart: 6000, boiler: 8000 }[s.kind],
      l1: { heater: 600, panel: 400, ladder: 500, broomrack: 500, extinguisher: 300, palletjack: 700, cart: 500, boiler: 600 }[s.kind],
    }),
    slots: {
      kind: Object.keys(UK),
      fuel: ['gas', 'electric'],
      panels: ['one', 'two'],
      cart: ['utility', 'platform'],
    },
    dims: { w: dim(UK, 'w'), d: dim(UK, 'd'), h: dim(UK, 'h') },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('fuel') && s.kind !== 'heater' && s.fuel !== 'gas') out.push('only a water heater has a fuel (gas as a placeholder)');
      if (def('panels') && s.kind !== 'panel' && s.panels !== 'one') out.push('only the electrical panel comes in pairs (one as a placeholder)');
      if (def('cart') && s.kind !== 'cart' && s.cart !== 'utility') out.push('only a cart is a utility cart or a platform truck (utility as a placeholder)');
      return out;
    },
    styles: {
      utility: { kind: ['heater', 'panel', 'ladder', 'broomrack', 'extinguisher'] },
      stockroom: { kind: ['ladder', 'broomrack', 'extinguisher', 'palletjack', 'cart', 'panel'] },
      kitchen: { kind: ['heater', 'broomrack', 'extinguisher', 'cart', 'panel'] },
      cleaners: { kind: ['boiler', 'heater', 'panel', 'extinguisher', 'cart'] },
    },
    palette(s, r) {
      return {
        body: pick([0xe8e4da, 0x8a9aa8, 0x3a5a8a, 0xc8c2b0, 0x2e3032], r),
        jack: pick([0xd8301e, 0xe8b81a, 0x2a5aa8, 0x2e3032], r),
        ladder: pick([0xe8b81a, 0xd86a1a, 0xc83a2a, 0x3a6ac8], r),
        cart: pick([0x2e3032, 0x8a8e92, 0x2a5aa8, 0xc8c2b0], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        heater: ['pan', 'jacket', 'top', 'pipe', 'relief', 'drain', s.fuel === 'gas' ? 'flue' : 'conduit', s.fuel === 'gas' ? 'valve' : 'element'],
        panel: ['box', 'door', 'door.0.latch', 'door.0.label', 'conduit'],
        ladder: ['rail', 'step', 'cap', 'foot', 'spreader', 'brace'],
        broomrack: ['rail', 'clip', 'tool'],
        extinguisher: ['bracket', 'cylinder', 'valve', 'lever', 'hose', 'gauge', 'sign'],
        palletjack: ['fork', 'roller', 'pump', 'wheel', 'handle', 'handle.grip'],
        cart: s.cart === 'platform' ? ['deck', 'caster', 'handle'] : ['shelf', 'post', 'caster', 'handle'],
        boiler: ['base', 'shell', 'burner', 'gauge', 'glass', 'valve', 'stack', 'panel'],
      })[s.kind];
    },
    build: (s, lod, m) => buildUtility(s, lod, m),
  });

  // ---- shared bits -------------------------------------------------------------------------------
  // an oriented box from a to b (its long axis), w across (side vector `side`), t thick
  const strut = (m, hi, name, mat, a, b, side, w, t, r, k, o = {}) => {
    const L = Math.hypot(...sub(b, a)), e1 = unit(sub(b, a)), e2 = unit(sub(side, scl(e1, side[0] * e1[0] + side[1] * e1[1] + side[2] * e1[2]))), e3 = cross(e1, e2);
    // (in lengths of 0.5 m at most at L0, so the chamfer strips never become slivers)
    const n = hi && r ? Math.max(1, Math.ceil(L / 0.5)) : 1;
    for (let i = 0; i < n; i++) m.as(n > 1 ? name + '.' + i : name, mat, () => rbox(m, add(a, scl(e1, (L * (i + 0.5)) / n)), e1, L / n / 2, e2, w / 2, e3, t / 2, hi ? r : 0, k), Object.assign({ joint: true }, o));
  };

  function buildUtility(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, knob, corners, kDark, kRub } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(F.STEEL), kC = lin(F.CHROME), kG = lin(0xb8bcbe), kCu = lin(COPPER), kBr = lin(0xc9a14a), kWhite = lin(0xf2f0ea);
    const probes = [];
    let meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    // a wheel on an axle along x, its rim touching the floor (a vertex straight down at every level)
    // (L1: a block, so it still stands on the floor)
    const wheel = (name, x, y, r, w, k = kRub, mat = 'rubber') => {
      if (!hi) { box(name, mat, x - w / 2 - 0.004, x + w / 2 + 0.004, y - r * 0.85, y + r * 0.85, 0, 2 * r, 0, k, SHARP); return; }
      lathe(name, mat, [x - w / 2, y, r], [1, 0, 0], [[0, r * 0.9], [w * 0.15, r], [w * 0.85, r], [w, r * 0.9]], 16, k);
      lathe(name + '.hub', 'chrome', [x - w / 2 - 0.004, y, r], [1, 0, 0], [[0, r * 0.4], [0.004, r * 0.4]], 12, kC);
      lathe(name + '.hub', 'chrome', [x + w / 2, y, r], [1, 0, 0], [[0, r * 0.4], [0.004, r * 0.4]], 12, kC);
    };
    switch (s.kind) {
      case 'heater': {
        // a tank in its drain pan: the jacket, the top, cold and hot pipes, the relief valve and its
        // pipe down the side, the drain valve; gas: the burner control, the draft hood and flue;
        // electric: the two element covers and the conduit to the junction box on top
        const gas = s.fuel === 'gas', r = Math.min(W, D) / 2 - 0.05, zt = H - (gas ? 0.4 : 0.3), kJ = lin(s.colors.body);
        if (hi) T.openBox('pan', 'plastic', -r - 0.05, r + 0.05, -r - 0.05, r + 0.05, 0, 0.06, lin(0x8a8e92), { t: 0.005, floorT: 0.006, r: 0.002, over: true });
        else box('pan', 'plastic', -r - 0.05, r + 0.05, -r - 0.05, r + 0.05, 0, 0.006, 0, lin(0x8a8e92), SHARP);
        lathe('jacket', 'powder', [0, 0, 0.006], [0, 0, 1], [[0, r * 0.97], [0.03, r], [zt - 0.04, r], [zt - 0.006, r * 0.97]], N(28, 10), kJ);
        lathe('top', 'galvanized', [0, 0, zt], [0, 0, 1], [[0, r * 0.97], [0.012, r * 0.9], [0.02, r * 0.3], [0.024, 0.06]], N(28, 10), kG);
        if (hi) { // (the yellow energy sheet, the maker's label and the hot-water warning, all wrapped on the jacket; foam sleeves on the pipes)
          const c = [0, 0], za = 0.5, ze = Math.min(0.86, zt - 0.47), t = 0.1 / r, L = (l, a, b, e, f, k) => F.wrapLabel(m, 'jacket.label', 'paper', c, r + 0.0015 * l, e, f, a, b, k, 6), kY = lin(0xf0cc3a), kIn = lin(0x24262a);
          L(1, -t * 0.62, t * 0.62, za, ze, kY); L(2, -t * 0.56, t * 0.56, ze - 0.05, ze - 0.008, kIn); F.wrapWords(m, 'jacket.text', 'gloss', 'ENERGY', c, r + 0.003, ze - 0.029, 0.024, kY, { wide: 0.095 }); F.wrapWords(m, 'jacket.text', 'gloss', gas ? '248' : '416', c, r + 0.0015, ze - 0.1, 0.045, kIn, { wide: 0.08 });
          L(2, -t * 0.5, t * 0.5, ze - 0.155, ze - 0.145, kIn); L(3, t * 0.05, t * 0.12, ze - 0.165, ze - 0.135, lin(0xc83a2a)); for (let i = 0; ze - 0.18 - i * 0.014 > za + 0.012; i++) L(2, -t * 0.5, t * (0.5 - (i % 3) * 0.12), ze - 0.184 - i * 0.014, ze - 0.18 - i * 0.014, kIn);
          L(1, -t * 1.75, -t * 0.85, za + 0.08, ze, kWhite); L(2, -t * 1.7, -t * 0.9, ze - 0.045, ze - 0.008, lin(0xc8401e)); F.wrapWords(m, 'jacket.text', 'gloss', 'HOT', c, r + 0.003, ze - 0.0265, 0.022, kWhite, { turn: -t * 1.3 }); for (let i = 0; ze - 0.062 - i * 0.014 > za + 0.09; i++) L(2, -t * 1.68, -t * (0.92 + (i % 3) * 0.12), ze - 0.066 - i * 0.014, ze - 0.062 - i * 0.014, lin(0x6a6e78));
          for (const x of [-r * 0.5, r * 0.5]) lathe('pipe.sleeve', 'rubber', [x, 0.05, zt + (gas ? 0.22 : 0.07)], [0, 0, 1], [[0, 0.0135], [0.0008, 0.021], [H - zt - (gas ? 0.24 : 0.09), 0.021], [H - zt - (gas ? 0.2392 : 0.0892), 0.0135]], 12, lin(0x3a3c40), { as: { joint: true } });
        }
        // the cold and hot pipes up from the top
        for (const [x, i] of [[-r * 0.5, 0], [r * 0.5, 1]]) {
          rod('pipe.' + i, 'brass', [x, 0.05, zt + 0.01], [x, 0.05, H], 0.012, kCu, { n: N(10, 4) });
          if (hi) lathe('pipe.' + i + '.nipple', 'brass', [x, 0.05, zt + 0.005], [0, 0, 1], [[0, 0.02], [0.05, 0.02]], 10, kCu);
        }
        // the relief valve on the side, its pipe down to just over the pan
        const zr = zt - 0.12;
        lathe('relief', 'brass', [r - (hi ? 0.004 : 0.012), 0, zr], [1, 0, 0], [[0, 0.016], [hi ? 0.05 : 0.058, 0.016], [hi ? 0.05 : 0.058, 0.022], [hi ? 0.075 : 0.083, 0.022]], N(12, 6), kBr);
        rod('relief.pipe', 'brass', [r + 0.06, 0, zr - 0.02], [r + 0.06, 0, 0.16], 0.011, kCu, { n: N(10, 4) });
        lathe('drain', 'brass', [0, -r + 0.004, 0.2], [0, -1, 0], [[0, 0.014], [0.04, 0.014], [0.04, 0.02], [0.055, 0.02]], N(12, 6), kBr);
        if (gas) {
          box('valve', 'plastic', -0.06, 0.06, -r - 0.055, -r + 0.016, 0.26, 0.4, N(0.006, 0), lin(0x2e3032));
          knob('valve.knob', 0, -r - 0.055, 0.36, lin(0xc83a2a), 0.02);
          rod('valve.gas', 'iron', [0.06, -r - 0.02, 0.33], [r * 0.7, -r - 0.02, 0.33], 0.011, kDark, { n: N(10, 4) });
          rod('valve.gas.riser', 'iron', [r * 0.7, -r - 0.02, 0.322], [r * 0.7, -r - 0.02, H], 0.011, kDark, { n: N(10, 4) });
          box('valve.door', 'powder', -0.1, 0.1, -r - 0.01, -r + 0.016, 0.05, 0.2, N(0.004, 0), kJ);
          // the draft hood on three legs over the flue outlet, the flue pipe up
          for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; rod('flue.leg.' + i, 'galvanized', [Math.cos(a) * 0.05, Math.sin(a) * 0.05, zt + 0.02], [Math.cos(a) * 0.1, Math.sin(a) * 0.1, zt + 0.09], 0.006, kG, { n: N(6, 4) }); }
          lathe('flue.hood', 'galvanized', [0, 0, zt + 0.09], [0, 0, 1], [[0, 0.12], [0.06, 0.12], [0.12, 0.065]], N(20, 8), kG);
          lathe('flue', 'galvanized', [0, 0, zt + 0.205], [0, 0, 1], [[0, 0.065], [H - zt - 0.205, 0.065]], N(20, 8), kG);
        } else {
          for (const [z, i] of [[0.35, 0], [zt - 0.35, 1]]) box('element.' + i, 'powder', -0.07, 0.07, -r - 0.012, -r + 0.016, z - 0.07, z + 0.07, N(0.006, 0), kJ);
          box('conduit.box', 'powder', -0.06, 0.06, -0.12, -0.02, zt + 0.02, zt + 0.09, N(0.006, 0), kG);
          rod('conduit', 'galvanized', [0, -0.07, zt + 0.09], [0, -0.07, H], 0.012, kG, { n: N(10, 4) });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: UK.heater.h });
        meta = { mount: 'floor', clearance: { front: 0.75, back: 0, side: 0.15 } };
        break;
      }
      case 'panel': {
        // one or two panelboards on the wall (tops at 1.95 m), each a box, a door with its latch and
        // circuit card, the conduits up out of the top
        const n = s.panels === 'two' ? 2 : 1, gap = 0.06, pw = (W - gap * (n - 1)) / n, zt = 1.95, z0 = zt - H, kP = lin(0x9a9ea2);
        for (let i = 0; i < n; i++) {
          const a = x0 + i * (pw + gap), b = a + pw;
          box('box.' + i, 'powder', a, b, yb - D, yb, z0, zt, N(0.006, 0), kP, WALL);
          box('door.' + i, 'powder', a + 0.04, b - 0.04, yb - D - 0.008, yb - D, z0 + 0.08, zt - 0.08, N(0.003, 0), kP);
          box('door.' + i + '.latch', 'chrome', b - 0.08, b - 0.055, yb - D - 0.022, yb - D - 0.008, (z0 + zt) / 2 - 0.04, (z0 + zt) / 2 + 0.04, N(0.004, 0), kC);
          box('door.' + i + '.label', 'paper', a + 0.08, Math.min(b - 0.12, a + 0.08 + 0.14), yb - D - 0.0115, yb - D - 0.008, zt - 0.32, zt - 0.12, 0, kWhite, SHARP);
          if (hi) { // (its circuits listed on the card, the danger sticker, hinges, a pull ring)
            const y = yb - D - 0.0115, ca = a + 0.08, cb = Math.min(b - 0.12, a + 0.22), mk = (n, mt, p, q, e, f, k, l = 1) => box(n, mt, p, q, y - 0.0026 * l, y - 0.0026 * (l - 1) + 0.0006, e, f, 0, k, SHARP), kI = lin(0x4a4e58);
            for (let q = 0; q < 10; q++) { const z = zt - 0.142 - q * 0.0175; for (const [p, w] of [[ca + 0.008, 0.4], [(ca + cb) / 2 + 0.006, 0.36]]) mk('door.text', 'paper', p, p + (cb - ca) * (w - ((q * 5 + i) % 3) * 0.07), z - 0.0015, z + 0.0015, kI); } mk('door.text', 'paper', (ca + cb) / 2 - 0.0014, (ca + cb) / 2 + 0.0014, zt - 0.312, zt - 0.128, kI);
            const zs = (z0 + zt) / 2 - 0.13, yd = yb - D - 0.008, sa = a + 0.08, sb = Math.min(b - 0.1, sa + 0.17); box('door.sticker', 'gloss', sa, sb, yd - 0.0028, yd + 0.0005, zs - 0.05, zs + 0.05, 0, lin(0xf0b81a), SHARP); box('door.sticker.head', 'gloss', sa + 0.004, sb - 0.004, yd - 0.0054, yd - 0.0024, zs + 0.012, zs + 0.046, 0, lin(0xb8241a), SHARP); F.words(m, 'door.sticker.text', 'gloss', 'DANGER', (sa + sb) / 2, zs + 0.029, 0.022, yd - 0.0082, yd - 0.005, kWhite, { wide: sb - sa - 0.02, mid: 1 }); F.words(m, 'door.sticker.text', 'gloss', 'HIGH VOLTAGE', (sa + sb) / 2, zs - 0.008, 0.017, yd - 0.0056, yd - 0.0024, lin(0x1e1e20), { wide: sb - sa - 0.016, mid: 1 }); for (const q of [0, 1]) box('door.sticker.line', 'gloss', sa + 0.01, sb - 0.01 - q * 0.03, yd - 0.0056, yd - 0.0024, zs - 0.03 - q * 0.01, zs - 0.027 - q * 0.01, 0, lin(0x1e1e20), SHARP);
            for (const z of [z0 + 0.16, zt - 0.18]) box('door.hinge', 'chrome', a + 0.0335, a + 0.0435, yb - D - 0.0115, yb - D + 0.0005, z - 0.03, z + 0.03, 0.001, kC);
          }
          if (hi) for (const [x, z] of [[a + 0.02, z0 + 0.02], [b - 0.02, z0 + 0.02], [a + 0.02, zt - 0.02], [b - 0.02, zt - 0.02]]) lathe('box.' + i + '.screw', 'chrome', [x, yb - D, z], [0, -1, 0], [[0, 0.006], [0.004, 0.004]], 8, kC);
          const nc = Math.max(2, Math.floor(pw / 0.09));
          for (let c = 0; c < nc; c++) {
            const x = a + 0.05 + (c * (pw - 0.1)) / (nc - 1), rc = c % 2 ? 0.0135 : 0.0105, yc = yb - D / 2;
            rod('conduit.' + i + '.' + c, 'galvanized', [x, yc, zt - 0.004], [x, yc, zt + 0.35], rc, kG, { n: N(10, 4) });
            if (hi) lathe('conduit.' + i + '.' + c + '.connector', 'galvanized', [x, yc, zt], [0, 0, 1], [[0, rc + 0.005], [0.02, rc + 0.005], [0.03, rc + 0.003]], 10, kG);
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: UK.panel.h });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
      case 'ladder': {
        // an open A-frame step ladder: two front rails with the steps between them, two back rails
        // braced across, the top cap, the spreaders locked straight, a rubber foot on every rail
        const kL = lin(s.colors.ladder), kAl = lin(0xc4c8cc), zc = H - 0.07, yt = 0.06, wb = W / 2 - 0.035, wt = W / 2 - 0.08;
        const rails = [];
        for (const [yF, yT, q] of [[yf + 0.04, -yt, 'f'], [yb - 0.04, yt, 'b']]) for (const sx of [-1, 1]) {
          const a = [sx * wb, yF, 0.045], b = [sx * wt, yT, zc + 0.006], i = q + (sx > 0 ? 1 : 0);
          strut(m, hi, 'rail.' + i, 'fiberglass', a, b, [1, 0, 0], q === 'f' ? 0.025 : 0.022, q === 'f' ? 0.075 : 0.05, 0.004, kL);
          box('foot.' + i, 'rubber', sx * wb - 0.02, sx * wb + 0.02, yF - 0.045, yF + 0.045, 0, 0.05, N(0.005, 0), kRub, { as: { joint: true } });
          rails.push({ a, b, q, sx });
        }
        // where a front or back rail is at height z
        const at = (q, sx, z) => { const r = rails.find((t) => t.q === q && t.sx === sx); const f = (z - r.a[2]) / (r.b[2] - r.a[2]); return add(r.a, scl(sub(r.b, r.a), f)); };
        const ns = Math.max(2, Math.round(zc / 0.29) - 1);
        for (let i = 1; i <= ns; i++) {
          const z = (zc * i) / (ns + 1), L = at('f', -1, z), Rr = at('f', 1, z);
          box('step.' + i, 'aluminum', L[0] + 0.01, Rr[0] - 0.01, L[1] - 0.045, L[1] + 0.045, z - 0.03, z, N(0.004, 0), kAl);
          if (hi) for (let j = 0; j < 4; j++) box('step.' + i + '.rib', 'aluminum', L[0] + 0.02, Rr[0] - 0.02, L[1] - 0.033 + j * 0.022, L[1] - 0.027 + j * 0.022, z, z + 0.003, 0, kAl, SHARP);
        }
        for (const z of [zc * 0.3, zc * 0.65]) { const L = at('b', -1, z), Rr = at('b', 1, z); box('brace.' + (z > zc * 0.5 ? 1 : 0), 'aluminum', L[0] + 0.008, Rr[0] - 0.008, L[1] - 0.012, L[1] + 0.012, z - 0.012, z + 0.012, N(0.004, 0), kAl); }
        box('cap', 'plastic', -wt - 0.03, wt + 0.03, -yt - 0.07, yt + 0.06, zc, H, N(0.012, 0), lin(0x2e3032));
        if (hi) box('cap.tray', 'plastic', -wt + 0.01, wt - 0.01, -yt - 0.04, yt + 0.03, H, H + 0.004, 0, lin(0x3a3c3e), SHARP);
        for (const sx of [-1, 1]) {
          const z = zc * 0.45, A = at('f', sx, z), B = at('b', sx, z), o = sx * 0.017;
          strut(m, hi, 'spreader.' + (sx > 0 ? 1 : 0), 'aluminum', [A[0] + o, A[1] + 0.03, z], [B[0] + o, B[1] - 0.02, z], [0, 0, 1], 0.022, 0.008, 0.002, kAl);
        }
        probes.push({ name: 'height', size: 'h', value: H, range: UK.ladder.h });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0.3, side: 0.2 } };
        break;
      }
      case 'broomrack': {
        // a rail on the wall, a spring clip per tool, the tools hanging handle up: brooms, wet mops,
        // a dustpan, a floor squeegee
        const zr = 1.28, kRl = lin(0x2e3032), nt = Math.max(2, Math.floor(W / 0.3)), pitch = W / nt;
        box('rail', 'powder', x0, x1, yb - 0.025, yb, zr, zr + 0.07, N(0.004, 0), kRl, WALL);
        const KINDS = ['broom', 'mop', 'dustpan', 'squeegee', 'broom', 'mop'];
        for (let i = 0; i < nt; i++) {
          const x = x0 + pitch * (i + 0.5), yc = yb - 0.06, tk = hi || i < nt ? KINDS[(i + Math.floor(R() * 6)) % 6] : 'broom';
          if (hi) {
            box('clip.' + i, 'plastic', x - 0.025, x + 0.025, yc + 0.0115, yb - 0.025, zr + 0.01, zr + 0.06, 0.004, lin(0x1e1e20), { as: { joint: true } });
            for (const sx of [-1, 1]) box('clip.' + i + '.jaw.' + (sx > 0 ? 1 : 0), 'plastic', sx < 0 ? x - 0.025 : x + 0.0115, sx < 0 ? x - 0.0115 : x + 0.025, yc - 0.016, yc + 0.0115, zr + 0.02, zr + 0.05, 0.003, lin(0x1e1e20), { as: { joint: true } });
          } else box('clip.' + i, 'plastic', x - 0.025, x + 0.025, yc - 0.014, yb - 0.025, zr + 0.022, zr + 0.048, 0, lin(0x1e1e20), { as: { joint: true, sharp: true } });
          const kH = lin(pick([0xc8a060, 0x2a5aa8, 0xc83a2a, 0x8a8e92], R)), zTop = H - R() * 0.1;
          const head = { broom: 0.36, mop: 0.42, dustpan: 0.92, squeegee: 0.32 }[tk];
          rod('tool.' + i + '.handle', 'plastic', [x, yc, head], [x, yc, zTop], 0.012, kH, { n: N(10, 4) });
          if (tk === 'broom') {
            box('tool.' + i + '.head', 'plastic', x - 0.13, x + 0.13, yc - 0.03, yc + 0.03, head - 0.06, head, N(0.008, 0), lin(0xd8d0b8));
            if (!hi) box('tool.' + i + '.bristle', 'plastic', x - 0.125, x + 0.125, yc - 0.025, yc + 0.025, head - 0.2, head - 0.06, 0, lin(0x3a3a3a));
            else for (let q = 0; q < 13; q++) for (const g of [-1, 1]) { // (tufts, flared, their tips uneven)
              const u = q / 6 - 1, L = 0.068 + ((q * 7 + (g > 0 ? 3 : 0)) % 4) * 0.0016, e = [u * 0.16, g * 0.05, -1], el = Math.hypot(...e), dn = e.map((v) => v / el), ux = [Math.cos(u * 0.16), 0, Math.sin(u * 0.16)], uy = [dn[1] * ux[2] - dn[2] * ux[1], dn[2] * ux[0] - dn[0] * ux[2], dn[0] * ux[1] - dn[1] * ux[0]]; m.as('tool.' + i + '.bristle', 'plastic', () => rbox(m, [x + u * 0.114 + dn[0] * L, yc + g * 0.0125 + dn[1] * L, head - 0.057 + dn[2] * L], ux, 0.0078, uy, 0.0105, dn, L, 0, lin(q % 2 ? 0x4a4a48 : 0x3c3c3a)), { joint: true, sharp: true }); }
          } else if (tk === 'mop') {
            box('tool.' + i + '.head', 'plastic', x - 0.07, x + 0.07, yc - 0.03, yc + 0.03, head - 0.05, head, N(0.008, 0), lin(0x2a5aa8));
            if (hi) for (let q = 0; q < 30; q++) { // (yarn: each strand out over the clamp and hanging, no two the same length)
              const t = q * 2.39996, f = Math.sqrt((q + 0.6) / 30), a = Math.cos(t) * f, b = Math.sin(t) * f, L = 0.25 + ((q * 13) % 7) * 0.011, w = Math.sin(q * 1.7) * 0.006;
              m.as('tool.' + i + '.strands', 'fabric', () => K.sweepPath(m, [[0.8, 0.8, 0.044], [1, 1, 0.085], [1.12 + w * 9, 1.1, 0.05 + L * 0.5], [1.0 - w * 9, 1.0, 0.05 + L]].map(([p, g, z]) => [x + a * 0.062 * p, yc + b * 0.036 * g, head - z]), K.circle(0.0075, 5), lin([0xe0dccf, 0xd2cdbd, 0xc6c0ae][q % 3]), [1, 0, 0]), { joint: true }); }
            else box('tool.' + i + '.strands', 'fabric', x - 0.08, x + 0.08, yc - 0.05, yc + 0.05, head - 0.35, head - 0.05, 0, lin(0xd8d4c8), SHARP);
          } else if (tk === 'dustpan') {
            box('tool.' + i + '.head', 'plastic', x - 0.13, x + 0.13, yc - (hi ? 0.035 : 0.07), yc - 0.008, head - 0.3, head, N(0.006, 0), lin(0x2e3032), { as: { joint: true } });
            if (hi) { for (const g of [-1, 1]) box('tool.' + i + '.side', 'plastic', x + g * 0.124 - 0.006, x + g * 0.124 + 0.006, yc - 0.08, yc - 0.0345, head - 0.28, head - 0.004, 0.003, lin(0x3a3d42), { as: { joint: true } }); box('tool.' + i + '.side', 'plastic', x - 0.118, x + 0.118, yc - 0.078, yc - 0.0345, head - 0.014, head - 0.003, 0.003, lin(0x3a3d42), { as: { joint: true } }); box('tool.' + i + '.lip', 'rubber', x - 0.127, x + 0.127, yc - 0.04, yc - 0.006, head - 0.312, head - 0.294, 0.002, kRub, { as: { joint: true } }); for (let q = 0; q < 5; q++) box('tool.' + i + '.rib', 'plastic', x - 0.08 + q * 0.04 - 0.002, x - 0.08 + q * 0.04 + 0.002, yc - 0.0385, yc - 0.0345, head - 0.26, head - 0.05, 0, lin(0x4a4e54), SHARP); }
          } else {
            box('tool.' + i + '.head', 'aluminum', x - 0.135, x + 0.135, yc - 0.025, yc + 0.025, head - 0.04, head, N(0.004, 0), kC);
            box('tool.' + i + '.blade', 'rubber', x - 0.135, x + 0.135, yc - 0.01, yc + 0.01, head - 0.1, head - 0.04, N(0.003, 0), kRub);
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: UK.broomrack.h });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.6, back: 0, side: 0 } };
        break;
      }
      case 'extinguisher': {
        // the cylinder in its wall bracket, the valve head with its lever and gauge, the hose down to
        // the nozzle clipped on the side, the sign over it
        const r = (D - 0.04) / 2, yc = yb - 0.014 - r, zb = 0.95, zc = zb + 0.42 + (r - 0.055) * 2, kRd = lin(0xc8201a);
        box('bracket', 'powder', -0.04, 0.04, yb - 0.012, yb, zb + 0.08, zc + 0.02, N(0.004, 0), lin(0x2e3032), WALL);
        m.as('bracket.band', 'powder', () => K.revolve(m, [0, yc, zb + 0.2], [0, 0, 1], [[0, r + 0.004], [0.03, r + 0.004], [0.03, r - 0.002], [0, r - 0.002], [0, r + 0.004]], N(20, 8), lin(0x2e3032), [false, false]), { joint: true });
        lathe('cylinder', 'powder', [0, yc, zb], [0, 0, 1], [[0, r * 0.9], [0.015, r], [zc - zb - 0.06, r], [zc - zb - 0.01, r * 0.55], [zc - zb, 0.022]], N(20, 8), kRd);
        if (hi) { // (its label wrapped round: what it is, how to use it; the inspector's tag on the neck)
          const c = [0, yc], L = (l, a, b, e, f, k) => F.wrapLabel(m, 'label', 'paper', c, r + 0.0015 * l, zb + e, zb + f, a, b, k, 8), kI = lin(0x24262a), kY = lin(0xf0cc3a);
          L(1, -1, 1, 0.04, 0.185, kWhite); L(1, -1, 1, 0.245, 0.35, kWhite); F.wrapWords(m, 'label.text', 'gloss', 'FIRE', c, r + 0.0015, zb + 0.32, 0.036, kRd, { wide: r * 1.7 }); F.wrapWords(m, 'label.text', 'gloss', 'EXTINGUISHER', c, r + 0.0015, zb + 0.282, 0.016, kI, { wide: r * 1.8 }); L(2, -0.95, 0.95, 0.25, 0.264, kRd);
          for (let q = 0; q < 3; q++) { const t = -0.62 + q * 0.62; L(2, t - 0.25, t + 0.25, 0.115, 0.175, q % 2 ? lin(0xd8dce0) : kY); L(3, t - 0.06, t + 0.06, 0.122, 0.155, kRd); L(3, t - 0.17, t + 0.17, 0.158, 0.166, kI); } for (let q = 0; q < 4; q++) L(2, -0.88, 0.88 - (q % 3) * 0.24, 0.05 + q * 0.014, 0.0545 + q * 0.014, lin(0x6a6e78));
          rod('tag.string', 'fabric', [0.018, yc - 0.008, zc + 0.004], [0.05, yc - r - 0.003, zc - 0.034], 0.0017, lin(0xd8d0b8), { n: 5 }); box('tag', 'paper', 0.026, 0.072, yc - r - 0.0055, yc - r - 0.0015, zc - 0.082, zc - 0.03, 0, kY, { as: { sharp: true, joint: true } }); for (let q = 0; q < 3; q++) box('tag.line', 'paper', 0.031, 0.067 - (q % 2) * 0.012, yc - r - 0.0082, yc - r - 0.005, zc - 0.075 + q * 0.012, zc - 0.072 + q * 0.012, 0, kI, SHARP);
        }
        lathe('valve', 'chrome', [0, yc, zc - 0.002], [0, 0, 1], [[0, 0.024], [0.06, 0.022], [0.07, 0.016]], N(14, 6), kC);
        strut(m, hi, 'lever', 'chrome', [0, yc - 0.01, zc + 0.06], [0, yc - 0.12, zc + 0.08], [1, 0, 0], 0.025, 0.006, 0.002, kC);
        if (hi) strut(m, hi, 'lever.handle', 'chrome', [0, yc - 0.01, zc + 0.03], [0, yc - 0.12, zc + 0.02], [1, 0, 0], 0.025, 0.006, 0.002, kC);
        if (hi) lathe('gauge', 'chrome', [0.022, yc - 0.004, zc + 0.04], [1, -0.4, 0], [[0, 0.018], [0.008, 0.018]], N(14, 6), kC);
        if (hi) lathe('gauge.face', 'gloss', [0.0294, yc - 0.0068, zc + 0.04], [1, -0.4, 0], [[0, 0.014], [0.0012, 0.014]], 14, kWhite);
        // the hose: out of the valve, down the side, the nozzle clipped near the bottom
        const hp = [[-0.022, yc, zc + 0.035], [-0.06, yc, zc + 0.02], [-r - 0.012, yc, zc - 0.1], [-r - 0.012, yc, zb + 0.15]];
        if (hi) m.as('hose', 'rubber', () => K.sweepPath(m, hp, K.circle(0.008, 8), kRub, [0, 1, 0]), { joint: true });
        else { rod('hose', 'rubber', hp[0], hp[1], 0.008, kRub); rod('hose', 'rubber', hp[1], hp[2], 0.008, kRub); rod('hose', 'rubber', hp[2], hp[3], 0.008, kRub); }
        if (hi) lathe('hose.nozzle', 'plastic', [-r - 0.012, yc, zb + 0.15], [0, 0, -1], [[0, 0.012], [0.05, 0.009]], N(10, 4), kDark);
        // the sign: a white panel with a red band and the pictogram's red block
        const zs = zb + H - 0.18;
        box('sign', 'plastic', x0, x1, yb - 0.004, yb, zs, zb + H, 0, kWhite, { as: { wall: true, sharp: true } });
        if (hi) { box('sign.band', 'plastic', x0 + 0.01, x1 - 0.01, yb - 0.007, yb - 0.004, zs + 0.01, zs + 0.05, 0, kRd, SHARP); F.words(m, 'sign.band', 'gloss', 'EXTINGUISHER', 0, zs + 0.02, 0.02, yb - 0.0104, yb - 0.0066, kWhite, { wide: x1 - x0 - 0.05 }); F.words(m, 'sign.word', 'gloss', 'FIRE', 0.035, zs + 0.085, 0.06, yb - 0.0076, yb - 0.0037, kRd, { wide: 0.12 }); }
        if (hi) box('sign.mark', 'plastic', x0 + 0.03, x0 + 0.062, yb - 0.007, yb - 0.004, zs + 0.07, zb + H - 0.02, 0, kRd, SHARP);
        probes.push({ name: 'height', size: 'h', value: H, range: UK.extinguisher.h });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
      case 'palletjack': {
        // two fork channels with load rollers in their tips, joined at the back to the pump; the
        // steer wheels under the pump; the handle standing up with its loop grip and lever
        const kJ = lin(s.colors.jack), fw = 0.16, zf = 0.085, yfb = yb - 0.42, yp = yb - 0.22;
        for (const sx of [-1, 1]) {
          const fx0 = sx < 0 ? x0 : x1 - fw, fx1 = fx0 + fw, q = sx > 0 ? 1 : 0;
          box('fork.' + q, 'powder', fx0, fx1, yf, yfb, zf - 0.008, zf, N(0.003, 0), kJ);
          for (const [a, b, j] of [[fx0, fx0 + 0.006, 0], [fx1 - 0.006, fx1, 1]]) box('fork.' + q + '.side.' + j, 'powder', a, b, yf + 0.004, yfb, 0.035, zf - 0.008, 0, kJ, SHARP);
          // the load roller and its axle in the tip
          const cx = (fx0 + fx1) / 2;
          wheel('roller.' + q, cx, yf + 0.11, 0.033, fw - 0.022, lin(0xd8d4c8), 'plastic');
        }
        // the fork back: a bridge across, up to the pump
        box('pump.bridge', 'powder', x0, x1, yfb, yfb + 0.1, 0.035, 0.2, N(0.006, 0), kJ);
        box('pump.yoke', 'powder', -0.12, 0.12, yfb + 0.1, yb - 0.1, 0.2, 0.26, N(0.006, 0), kJ);
        lathe('pump', 'powder', [0, yp, 0.26], [0, 0, 1], [[0, 0.075], [0.2, 0.075], [0.22, 0.06]], N(18, 8), kJ);
        if (hi) lathe('pump.ram', 'chrome', [0, yp, 0.48], [0, 0, 1], [[0, 0.03], [0.04, 0.03]], 12, kC);
        for (const sx of [-1, 1]) {
          wheel('wheel.' + (sx > 0 ? 1 : 0), sx * 0.071, yp, 0.09, 0.05, lin(0x2e3032));
          box('wheel.' + (sx > 0 ? 1 : 0) + '.fork', 'powder', sx > 0 ? 0.1 : -0.115, sx > 0 ? 0.115 : -0.1, yp - 0.03, yp + 0.03, 0.08, 0.2, N(0.003, 0), kJ);
        }
        // the handle: two tubes up from the pump head to the loop at the top
        const zh = H - 0.06, hy = yb - 0.1;
        for (const sx of [-1, 1]) rod('handle.' + (sx > 0 ? 1 : 0), 'powder', [sx * 0.03, yp + 0.02, 0.478], [sx * 0.12, hy, zh], 0.014, kJ, { n: N(10, 4) });
        rod('handle.top', 'powder', [-0.12, hy, zh], [0.12, hy, zh], 0.014, kJ, { n: N(10, 4) });
        rod('handle.grip', 'rubber', [-0.1, hy, zh + 0.045], [0.1, hy, zh + 0.045], 0.016, kRub, { n: N(10, 4) });
        for (const sx of [-1, 1]) rod('handle.grip.end.' + (sx > 0 ? 1 : 0), 'powder', [sx * 0.12, hy, zh - 0.004], [sx * 0.105, hy, zh + 0.045], 0.012, kJ, { n: N(8, 4) });
        strut(m, hi, 'handle.lever', 'chrome', [0.03, hy, zh - 0.008], [0.08, hy - 0.06, zh - 0.08], [0, 0, 1], 0.03, 0.006, 0.002, kC);
        probes.push({ name: 'fork height', x: x0 + 0.08, y: yf + 0.3, range: [0.08, 0.09] });
        meta = { mount: 'floor', clearance: { front: 0.2, back: 0.9, side: 0.1 } };
        break;
      }
      case 'cart': {
        const kCt = lin(s.colors.cart), casters = (cx0, cx1, cy0, cy1, zTop) => corners(cx0, cx1, cy0, cy1).forEach(([x, y, i]) => {
          if (!hi) { box('caster.' + i, 'rubber', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, zTop, 0, kRub, SHARP); return; }
          lathe('caster.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.038], [0.06, 0.038], [0.075, 0.03]], 12, kRub);
          box('caster.' + i + '.fork', 'chrome', x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0.074, zTop, N(0.004, 0), kC, { as: { joint: true } });
        });
        if (s.cart === 'platform') {
          // a platform truck: a steel deck with tread plate on four casters, the U handle at the back
          const zd = 0.2, zt = zd + 0.035;
          casters(x0 + 0.08, x1 - 0.08, yf + 0.1, yb - 0.1, zd + 0.002);
          box('deck', 'powder', x0, x1, yf, yb - 0.03, zd, zt, N(0.006, 0), kCt);
          box('deck.plate', 'treadplate', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.1, zt, zt + 0.004, 0, kS, SHARP);
          for (const sx of [-1, 1]) {
            box('handle.' + (sx > 0 ? 1 : 0) + '.socket', 'powder', sx * (W / 2 - 0.05) - 0.025, sx * (W / 2 - 0.05) + 0.025, yb - 0.085, yb - 0.035, zt, zt + 0.07, N(0.004, 0), kCt, { as: { joint: true } });
            rod('handle.' + (sx > 0 ? 1 : 0), 'powder', [sx * (W / 2 - 0.05), yb - 0.06, zt + 0.06], [sx * (W / 2 - 0.05), yb - 0.06, H - 0.0135], 0.0135, kCt, { n: N(10, 4) });
          }
          rod('handle.top', 'powder', [-(W / 2 - 0.05) - 0.008, yb - 0.06, H - 0.0135], [W / 2 - 0.05 + 0.008, yb - 0.06, H - 0.0135], 0.0135, kCt, { n: N(10, 4) });
          probes.push({ name: 'deck', x: 0, y: 0, range: [0.2, 0.25] });
        } else {
          // a two-shelf utility cart: molded trays with lips on four posts, the push handle at the back
          const zs = [0.2, H - 0.12], t = 0.012;
          casters(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.09, zs[0] + 0.002);
          zs.forEach((z, i) => T.openBox('shelf.' + i, 'plastic', x0, x1, yf, yb - 0.04, z, z + 0.05, kCt, { t, floorT: 0.014, r: 0.004, over: true }));
          for (const [x, y, i] of corners(x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.07)) box('post.' + i, 'plastic', x - 0.022, x + 0.022, y - 0.022, y + 0.022, zs[0] + (hi ? 0.014 : 0.05), zs[1], N(0.008, 0), kCt, { as: { joint: true } });
          for (const sx of [-1, 1]) {
            const hx = sx * (W / 2 - 0.08);
            if (hi) box('handle.' + (sx > 0 ? 1 : 0) + '.mount', 'plastic', hx - 0.02, hx + 0.02, yb - 0.04, yb - 0.01, zs[1] + 0.01, zs[1] + 0.05, N(0.006, 0), kCt, { as: { joint: true } });
            rod('handle.' + (sx > 0 ? 1 : 0), 'plastic', [hx, yb - 0.025, hi ? zs[1] + 0.04 : zs[1] + 0.03], [hx, yb - 0.025, H - 0.016], 0.016, kCt, { n: N(10, 4) });
          }
          rod('handle.top', 'plastic', [-(W / 2 - 0.08) - 0.01, yb - 0.025, H - 0.016], [W / 2 - 0.08 + 0.01, yb - 0.025, H - 0.016], 0.016, kCt, { n: N(10, 4) });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: UK.cart.h(s) });
        meta = { mount: 'floor', clearance: { front: 0.4, back: 0.6, side: 0.1 } };
        break;
      }
      default: {
        // the cleaner's steam boiler: a base, the jacketed shell, the burner box at its foot, the
        // gauge glass and pressure gauge, the safety valve, the stack, the control panel
        const kB = lin(s.colors.body), r = Math.min(W, D) / 2 - 0.06, cyS = 0.02, zs = 0.14, zt = H - 0.22;
        box('base', 'powder', x0, x1, yf, yb, 0, zs, N(0.006, 0), lin(0x3a3c3e));
        lathe('shell', 'powder', [0, cyS, zs], [0, 0, 1], [[0, r], [zt - zs - 0.04, r], [zt - zs, r * 0.9], [zt - zs + 0.03, r * 0.5]], N(28, 10), kB);
        box('burner', 'powder', -0.15, 0.15, cyS - r - 0.07, cyS - r + 0.02, zs, zs + 0.24, N(0.006, 0), lin(0x2e3032), { as: { joint: true } });
        if (hi) for (let i = 0; i < 5; i++) box('burner.vent', 'iron', -0.12, 0.12, cyS - r - 0.074, cyS - r - 0.07, zs + 0.05 + i * 0.03, zs + 0.06 + i * 0.03, 0, kDark, SHARP);
        // the gauge glass on the side, between two brass cocks
        const gx = r + 0.05, gz0 = zs + (zt - zs) * 0.45, gz1 = gz0 + 0.28;
        for (const [z, j] of [[gz0, 0], [gz1, 1]]) {
          lathe('glass.cock.' + j, 'brass', [r - (hi ? 0.01 : 0.02), cyS, z], [1, 0, 0], [[0, 0.015], [hi ? 0.07 : 0.08, 0.015]], N(10, 4), kBr);
          box('glass.cock.' + j + '.body', 'brass', gx - 0.025, gx + 0.025, cyS - 0.02, cyS + 0.02, j ? z - 0.02 : z - 0.02, j ? z + 0.02 : z + 0.02, N(0.004, 0), kBr, { as: { joint: true } });
        }
        lathe('glass', 'glass', [gx, cyS, gz0 + 0.02], [0, 0, 1], [[0, 0.011], [gz1 - gz0 - 0.04, 0.011]], N(10, 4), lin(0xd8e8e8), { as: { solid: false, sharp: true } });
        if (hi) lathe('glass.water', 'gloss', [gx, cyS, gz0 + 0.021], [0, 0, 1], [[0, 0.008], [(gz1 - gz0) * 0.5, 0.008]], 8, lin(0x6a8a9a));
        // the pressure gauge on a siphon near the top
        rod('gauge.pipe', 'brass', [0, cyS - r + 0.01, zt - 0.1], [0, cyS - r - 0.05, zt - 0.1], 0.008, kCu, { n: N(8, 4) });
        lathe('gauge', 'chrome', [0, cyS - r - 0.05, zt - 0.1], [0, -1, 0], [[0, 0.055], [0.03, 0.055], [0.035, 0.05]], N(20, 8), kC);
        if (hi) lathe('gauge.face', 'gloss', [0, cyS - r - 0.085, zt - 0.1], [0, -1, 0], [[0, 0.046], [0.0035, 0.046]], 20, kWhite);
        if (hi) { // (the dial's marks, its red end and hand; steel straps on the jacket, the maker's plate, words on the panel)
          const y = cyS - r - 0.0883, zg = zt - 0.1, U = (t) => [Math.sin(t), 0, Math.cos(t)], bar = (n, t, a, b, w, k, l = 0) => { const u = U(t), q = (a + b) / 2; m.as(n, 'gloss', () => rbox(m, [u[0] * q, y - 0.0012 - l, zg + u[2] * q], u, (b - a) / 2, [0, 1, 0], 0.0018, [-u[2], 0, u[0]], w, 0, k), { joint: true, sharp: true }); };
          for (let q = 0; q <= 12; q++) bar('gauge.tick', -2.3 + (q * 4.6) / 12, q % 3 ? 0.035 : 0.03, 0.042, q % 3 ? 0.0014 : 0.002, lin(q > 9 ? 0xc8241a : 0x24262a)); bar('gauge.hand', 0.35, -0.01, 0.034, 0.002, lin(0xb8241a), 0.0035); lathe('gauge.hub', 'chrome', [0, y - 0.001, zg], [0, -1, 0], [[0, 0.006], [0.007, 0.005]], 12, kC); F.words(m, 'gauge.text', 'gloss', 'PSI', 0, zg - 0.024, 0.01, y - 0.003, y + 0.0004, lin(0x24262a), { mid: 1 });
          for (const z of [zs + 0.27, gz1 + 0.035]) m.as('shell.strap', 'galvanized', () => K.revolve(m, [0, cyS, z], [0, 0, 1], [[0, r + 0.004], [0.028, r + 0.004], [0.028, r - 0.003], [0, r - 0.003], [0, r + 0.004]], 28, kG, [false, false]), { joint: true });
          const zp = (zs + 0.3 + gz1 + 0.035) / 2, c = [0, cyS], t = 0.13 / r; F.wrapLabel(m, 'plate', 'brass', c, r + 0.002, zp - 0.06, zp + 0.06, -t, t, lin(0xc9a14a), 8); F.wrapWords(m, 'plate.text', 'gloss', ['NORTHFORGE', 'EMBERLINE', 'OLD KETTLE'][Math.round(H * 100) % 3], c, r + 0.002, zp + 0.024, 0.034, lin(0xf4ecd4), { wide: 0.21 }); F.wrapWords(m, 'plate.text', 'gloss', 'STEAM 15 PSI', c, r + 0.002, zp - 0.024, 0.022, lin(0xf4ecd4), { wide: 0.19 });
          F.words(m, 'panel.text', 'gloss', 'STEAM', x0 + 0.07, zs + 0.425, 0.018, yf + 0.0066, yf + 0.0104, lin(0x24262a), { wide: 0.09, mid: 1 }); box('panel.view', 'screen', x0 + 0.03, x0 + 0.11, yf + 0.0066, yf + 0.0104, zs + 0.13, zs + 0.18, 0, lin(0x7ac08a), SHARP); for (let q = 0; q < 4; q++) box('panel.vent', 'iron', x0 + 0.03, x0 + 0.11, yf + 0.0066, yf + 0.0104, zs + 0.03 + q * 0.018, zs + 0.036 + q * 0.018, 0, kDark, SHARP);
        }
        // the safety valve and the stack off the crown
        lathe('valve', 'brass', [r * 0.3, cyS, zt + 0.03], [0, 0, 1], [[0, 0.03], [0.07, 0.03], [0.07, 0.02], [0.13, 0.016]], N(12, 6), kBr);
        lathe('stack', 'galvanized', [-r * 0.2, cyS, zt + 0.03], [0, 0, 1], [[0, 0.07], [H - zt - 0.03, 0.07]], N(18, 8), kG);
        // the control panel on its bracket, to the side
        box('panel', 'powder', x0 + 0.01, x0 + 0.13, yf + 0.01, yf + 0.09, zs, zs + 0.45, N(0.006, 0), lin(0x8a8e92));
        if (hi) for (let i = 0; i < 3; i++) knob('panel.switch.' + i, x0 + 0.07, yf + 0.01, zs + 0.25 + i * 0.06, lin([0xc83a2a, 0x2a9a4a, 0xe8c83a][i]), 0.012);
        probes.push({ name: 'height', size: 'h', value: H, range: UK.boiler.h });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0.2, side: 0.3 } };
      }
    }
    return Object.assign(meta, { probes });
  }

  // ---- the vault ---------------------------------------------------------------------------------
  // The vault is its own small room behind thick walls (F.VAULT_WALL): `door` is only its door, set
  // in that wall's gap (the piece fills the gap: its back at +y the vault side's face, the hall's
  // face VAULT_WALL in front of it), the door itself swung open into the hall; the room behind holds
  // `deposit` walls of safe deposit boxes, `shelf` (vault shelving: strapped currency, coin bags and
  // coin boxes on steel shelves) and `table` (the counter where a box is opened).
  const VW = (F.VAULT_WALL = 0.4);
  // the vault door's opening in its frame (piece x, its width and height): a little off the middle
  // toward the hinge's side (its depth d stands for the door's swing: the opening d - 0.67 wide)
  F.vaultOpening = (s) => { const ow = s.d - 0.67; return { ow, oh: 2.1, ox0: -ow / 2 - 0.15 }; };
  const VK = {
    door: { w: [2.2, 3.0], d: [1.67, 1.87], h: [2.4, 2.8] },
    deposit: { w: [0.9, 2.4], d: [0.45, 0.6], h: [1.9, 2.3] },
    shelf: { w: [0.9, 1.2], d: [0.45, 0.6], h: [1.8, 2.1] },
    table: { w: [0.9, 1.5], d: [0.6, 0.76], h: [0.9, 0.95] },
  };
  F.family({
    id: 'vault', name: 'Vault', kind: 'equipment',
    budget: (s) => ({ l0: { door: 16000, deposit: 24000, shelf: 20000, table: 6000 }[s.kind], l1: { door: 1200, deposit: 600, shelf: 900, table: 300 }[s.kind] }),
    slots: { kind: Object.keys(VK), metal: ['steel', 'brass'] },
    dims: { w: (s) => VK[s.kind].w, d: (s) => VK[s.kind].d, h: (s) => VK[s.kind].h },
    styles: { bank: { kind: ['door', 'deposit', 'shelf', 'table'] }, casino: { kind: ['door', 'shelf', 'table'], metal: ['steel'] } },
    palette(s, r) { return { face: pick([0x8a8e92, 0x6a6e72, 0xb8bcbe], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        door: ['face', 'jamb'],
        deposit: ['carcass', 'box', 'box.0.key', 'box.0.plate', 'base'],
        shelf: ['post', 'shelf', 'cash', 'bag', 'coinbox'],
        table: ['top', 'leg', 'drawer', 'mat'],
      })[s.kind];
    },
    build: (s, lod, m) => buildVault(s, lod, m),
  });

  // ---- the drive-through window unit (DRIVE_THRU_PLAN.md, INTERIORS_GUIDE.md 1.9) ------------------
  // What stands inside a drive-through window, its back to the wall under the glass: a base cabinet
  // with its top at the sill, an aluminum surround round the opening, a fixed pane and a sliding one.
  // A bank's and a pharmacy's: the deal drawer through the wall at the sill and the intercom (a
  // speaker grille on the mullion, a gooseneck mic on the top); a bank's glass the thick tinted
  // bullet-resisting kind. Food's: the POS on the top, a headset rack on the cabinet's end, the
  // pass-out shelf at the sill. s.sill: the window's sill (the top's height); h: its head.
  F.family({
    id: 'drivewindow', name: 'Drive-through window', kind: 'equipment',
    budget: () => ({ l0: 24000, l1: 400 }),
    slots: { kind: ['bank', 'pharmacy', 'food'], body: ['laminate', 'powder'] },
    dims: { w: [1.5, 2.2], d: [0.5, 0.65], h: [2.0, 2.5] },
    styles: { bank: { kind: ['bank'] }, pharmacy: { kind: ['pharmacy'] }, fastfood: { kind: ['food'] } },
    palette(s, r) { return { body: pick(s.body === 'powder' ? [0x8a8e92, 0x5a5e62, 0xc8c8c4] : [0xd8d0c0, 0x7a6a58, 0xe8e6e0, 0x3a4a5a], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ['cabinet', 'top', 'frame', 'pane', 'sash', ...(s.kind === 'food' ? ['pos', 'headset', 'shelf'] : ['drawer', 'speaker', 'mic'])];
    },
    build: (s, lod, m) => buildDriveWindow(s, lod, m),
  });

  function buildDriveWindow(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, kDark } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sill = Math.max(0.85, Math.min(1.15, s.sill || 1.0)), tT = 0.035;
    const kB = lin(s.colors.body), kAl = lin(0xb8bcc0), kS = lin(0xd8dadc), kG = lin(s.kind === 'bank' ? 0xa8c0b8 : 0xd8e8e8), pane = { as: { sharp: true, solid: false } };
    // the cabinet under the sill, its plinth set back, its top at the sill
    box('cabinet.plinth', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.06, yb, 0, 0.1, N(0.004, 0), kDark);
    box('cabinet', s.body === 'powder' ? 'powder' : 'plastic', x0, x1, yf + 0.02, yb, 0.1, sill - tT, N(0.006, 0), kB, WALL);
    if (hi) for (const i of [0, 1]) box('cabinet.door.' + i, s.body === 'powder' ? 'powder' : 'plastic', i ? 0.005 : x0 + 0.03, i ? x1 - 0.03 : -0.005, yf + 0.005, yf + 0.02, 0.14, sill - tT - 0.04, 0.003, kB);
    if (hi) { // (each door framed, a bar pull and a kick plate; what the staff must not forget on a sheet taped up)
      const mt = s.body === 'powder' ? 'powder' : 'plastic', kR = kB.map((v) => v * 0.68), zd = sill - tT - 0.045, put = (n, mat, a, b, e, f, k, y = 0.0014) => box(n, mat, a, b, yf + y, yf + 0.0054, e, f, 0, k, SHARP), note = { food: ['CHECK THE BAG', 'STRAWS', 'NAPKINS', 'SAUCE'], bank: ['COUNT IT TWICE', 'CHECK THE ID', 'CLOSE DRAWER'], pharmacy: ['CHECK THE NAME', 'DATE OF BIRTH', 'ANY QUESTIONS?'] }[s.kind];
      for (const [a, b, q] of [[x0 + 0.035, -0.01, 0], [0.01, x1 - 0.035, 1]]) { F.rim((u, v, e, f) => put('cabinet.rim', mt, u, v, e, f, kR), a, b, 0.26, zd, 0.022); put('cabinet.kick', 'stainless', a, b, 0.145, 0.245, kS); const h = q ? a + 0.05 : b - 0.062; put('cabinet.pull', 'chrome', h, h + 0.012, zd - 0.24, zd - 0.08, lin(F.CHROME), -0.0045); }
      const w = Math.min(0.3, W / 2 - 0.24), c0 = (x0 + 0.035 - 0.07) / 2, zt = zd - 0.07, zs = zt - w * 1.05; put('cabinet.note', 'paper', c0 - w / 2, c0 + w / 2, zs, zt, lin(0xf6f2e4), 0.0018); box('cabinet.note.head', 'paper', c0 - w / 2 - 0.0008, c0 + w / 2 + 0.0008, yf + 0.0008, yf + 0.0046, zt - w * 0.27, zt + 0.0008, 0, lin({ food: 0xc8342a, bank: 0x1f4a7a, pharmacy: 0x2a7a5a }[s.kind]), SHARP);
      note.forEach((t, i) => F.words(m, 'cabinet.note.text', 'paper', t, c0, i ? zt - w * (0.27 + i * 0.2) : zt - w * 0.18, i ? w * 0.1 : w * 0.11, yf + (i ? -0.0014 : -0.0026), yf + (i ? 0.0024 : 0.0014), lin(i ? 0x2a2c30 : 0xffffff), { wide: w * 0.86 }));
    }
    box('top', 'stainless', x0, x1, yf, yb, sill - tT, sill, N(0.006, 0), kS);
    // the surround in the wall's inner face, round the opening, the mullion off center (the sliding
    // half the wider, toward the drawer)
    const fw = 0.06, fy0 = yb - 0.07, mx = x0 + (W - 2 * fw) * 0.42 + fw;
    box('frame.jamb.0', 'aluminum', x0, x0 + fw, fy0, yb, sill, H, 0, kAl, SHARP);
    box('frame.jamb.1', 'aluminum', x1 - fw, x1, fy0, yb, sill, H, 0, kAl, SHARP);
    box('frame.head', 'aluminum', x0 + fw, x1 - fw, fy0, yb, H - fw, H, 0, kAl, SHARP);
    box('frame.sill', 'aluminum', x0 + fw, x1 - fw, fy0, yb, sill, sill + 0.03, 0, kAl, SHARP);
    box('frame.mullion', 'aluminum', mx - 0.03, mx + 0.03, fy0, yb, sill + 0.03, H - fw, 0, kAl, SHARP);
    const gt = s.kind === 'bank' ? 0.03 : 0.008;
    box('pane', 'glass', x0 + fw, mx - 0.03, yb - 0.035 - gt / 2, yb - 0.035 + gt / 2, sill + 0.03, H - fw, 0, kG, pane);
    // (the sliding pane: in its own sash, a pull on it, just inside the fixed one)
    const sy = fy0 - 0.03, sa = mx + 0.03, sb = x1 - fw;
    box('sash', 'aluminum', sa, sb, sy, fy0, sill + 0.03, sill + 0.08, 0, kAl, SHARP);
    box('sash.head', 'aluminum', sa, sb, sy, fy0, H - fw - 0.05, H - fw, 0, kAl, SHARP);
    box('sash.stile', 'aluminum', sb - 0.05, sb, sy, fy0, sill + 0.08, H - fw - 0.05, 0, kAl, SHARP);
    box('sash.glass', 'glass', sa, sb - 0.05, sy + 0.011, sy + 0.019, sill + 0.08, H - fw - 0.05, 0, kG, pane);
    if (hi) windowTrim(m, T, { x0, x1, fw, fy0, sy, sa, sb, mx, sill, H, yb, kAl });
    if (hi) { for (const z of [sill + 0.52, sill + 0.68]) rod('sash.pull', 'chrome', [sb - 0.032, sy + 0.001, z], [sb - 0.032, sy - 0.026, z], 0.007, kS, { n: 10 }); rod('sash.pull', 'chrome', [sb - 0.032, sy - 0.026, sill + 0.5], [sb - 0.032, sy - 0.026, sill + 0.7], 0.009, kS, { n: 12 }); }
    else box('sash.pull', 'aluminum', sb - 0.045, sb - 0.02, sy - 0.03, sy, sill + 0.5, sill + 0.7, 0, kAl, SHARP);
    if (s.kind === 'food') {
      // the pass-out shelf at the sill, the POS on the top, a headset rack on the cabinet's end
      box('shelf', 'stainless', sa, sb, fy0 - 0.25, fy0 - 0.002, sill, sill + 0.012, 0, kS, SHARP); // (the pass-out plate on the top, under the sash)
      if (hi) foodWindow(m, T, s, { x0, x1, yf, yb, fy0, sy, sa, sb, mx, sill, H, kS });
      else {
        box('pos.base', 'plastic', x0 + 0.12, x0 + 0.42, yf + 0.08, yf + 0.38, sill, sill + 0.08, N(0.006, 0), kDark);
        box('pos.screen', 'plastic', x0 + 0.13, x0 + 0.41, yf + 0.26, yf + 0.3, sill + 0.1, sill + 0.32, N(0.004, 0), lin(0x1e2a34));
        box('pos.stem', 'plastic', x0 + 0.25, x0 + 0.29, yf + 0.27, yf + 0.31, sill + 0.08, sill + 0.12, 0, kDark, SHARP);
        box('headset.rack', 'plastic', x0 - 0.04, x0, yf + 0.15, yf + 0.4, sill - 0.35, sill - 0.12, 0, kDark, SHARP);
        for (const i of [0, 1, 2]) box('headset.' + i, 'plastic', x0 - 0.09, x0 - 0.04, yf + 0.17 + i * 0.075, yf + 0.22 + i * 0.075, sill - 0.3, sill - 0.17, N(0.008, 0), lin(0x2a2c30));
      }
    } else {
      // the deal drawer: its housing on the top at the wall under the sliding half, the tray drawn
      // half out to the staff's side, a pull on it
      const dc = (sa + sb) / 2, dw = Math.min(0.56, sb - sa - 0.06);
      // (the housing stands on the top before the sash: the drawer runs out through the wall under it)
      const hy = sy - 0.004;
      box('drawer.housing', 'stainless', dc - dw / 2 - 0.03, dc + dw / 2 + 0.03, hy - 0.26, hy, sill, sill + 0.16, N(0.004, 0), kS);
      if (hi) T.openBox('drawer', 'stainless', dc - dw / 2, dc + dw / 2, hy - 0.38, hy - 0.26, sill + 0.03, sill + 0.11, kS, { t: 0.004, floorT: 0.004, r: 0 }); else box('drawer', 'stainless', dc - dw / 2, dc + dw / 2, hy - 0.38, hy - 0.26, sill + 0.03, sill + 0.11, 0, kS);
      if (hi) dealWindow(m, T, s, { x0, x1, yf, yb, fy0, mx, sill, H, kS, dc, dw, hy });
      box('drawer.pull', 'chrome', dc - 0.08, dc + 0.08, hy - 0.4, hy - 0.38, sill + 0.06, sill + 0.08, 0, lin(F.CHROME), SHARP);
      // the intercom: the speaker grille on the mullion, the gooseneck mic on the top beside it
      box('speaker', 'plastic', mx - 0.1, mx + 0.02, fy0 - 0.03, fy0, sill + 0.35, sill + 0.5, N(0.004, 0), kDark); // (on the mullion's face, beside the sash)
      box('mic.base', 'plastic', mx - 0.25, mx - 0.13, yb - 0.34, yb - 0.22, sill, sill + 0.03, N(0.004, 0), kDark);
      rod('mic', 'plastic', [mx - 0.19, yb - 0.28, sill + 0.03], [mx - 0.19, yb - 0.4, sill + 0.3], 0.006, kDark, { n: N(8, 4) });
    }
    const probes = [{ name: 'sill', size: 'h', value: sill, range: [0.85, 1.15] }];
    return { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes, surfaces: [] };
  }

  // The drive-through window's fittings, near only. A face to draw on: { o, u, v, w }; card: a thin plate on it.
  const SHUT = { joint: true, sharp: true }, FACE = (o) => ({ o, u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] });
  const card = (m, n, mt, fr, a, b, c, d, k, t = 0.0032, e = -0.0006) => m.as(n, mt, () => F.slab(m, fr, [[a, c], [b, c], [b, d], [a, d]], e, t, 0, k, { nE: 1, nT: 1 }), SHUT);
  const on = (fr, a, b, h = 0.0032) => Object.assign({}, fr, { o: fr.o.map((q, i) => q + fr.u[i] * a + fr.v[i] * b + fr.w[i] * h) });
  const corner = [0, 1, 2, 3].flatMap((g) => [-45, -9, -3, 3, 9].map((c) => ((g * 90 + 45 + c) * Math.PI) / 180));
  // rubber round both panes, the slot the sash runs in, its lock, screws down the frame
  function windowTrim(m, T, { x0, x1, fw, fy0, sy, sa, sb, mx, sill, H, yb, kAl }) {
    const rb = lin(0x1c1e20), dk = kAl.map((v) => v * 0.45), put = (n, mt, a, b, c, d, y0, y1, k) => T.box(n, mt, a, b, y0, y1, c, d, 0, k, SHARP);
    F.rim((a, b, c, d) => put('frame.gasket', 'rubber', a, b, c, d, yb - 0.047, yb - 0.0385, rb), x0 + fw - 0.0005, mx - 0.0295, sill + 0.0295, H - fw + 0.0005, 0.012);
    F.rim((a, b, c, d) => put('sash.gasket', 'rubber', a, b, c, d, sy + 0.003, sy + 0.0115, rb), sa + 0.0015, sb - 0.0495, sill + 0.0795, H - fw - 0.0495, 0.012);
    for (const z of [sill + 0.0005, H - fw - 0.012]) put('frame.track', 'iron', x0 + fw + 0.004, x1 - fw - 0.004, z + 0.002, z + 0.0115, fy0 - 0.004, fy0 + 0.002, dk);
    T.lathe('sash.lock', 'chrome', [sb - 0.025, sy + 0.001, sill + 0.36], [0, -1, 0], [[0, 0.017], [0.006, 0.016], [0.0075, 0.009], [0.016, 0.008]], 16, lin(F.CHROME)); T.box('sash.lock', 'chrome', sb - 0.029, sb - 0.021, sy - 0.022, sy - 0.0145, sill + 0.335, sill + 0.385, 0.002, lin(F.CHROME));
    for (const x of [x0 + fw / 2, x1 - fw / 2, mx]) for (let i = 0; i < 4; i++) { const z = sill + 0.1 + ((H - sill - 0.24) * i) / 3; if (x === mx && z > sill + 0.3 && z < sill + 0.55) continue; T.lathe('frame.screw', 'chrome', [x, fy0 + 0.001, z], [0, -1, 0], [[0, 0.0065], [0.0032, 0.0045]], 8, kAl.map((v) => v * 0.7)); }
  }
  // a till with its keys on the screen; the order board hung in the fixed pane; a carrier of drinks and a bag ready on the pass-out
  // plate; napkins, straws and packets of sauce; the crew's headsets on their pegs
  function foodWindow(m, T, s, { x0, x1, yf, yb, fy0, sy, sa, sb, mx, sill, H, kS }) {
    const { box, lathe, rod, tslab, kDark } = T, Z = [0, 0, 1], cr = lin(F.CHROME), R = F.rng((s.colors.seed ^ 0x51f) | 0), wh = lin(0xf6f3ea), hue = [[0xc8342a, 0xf2c230], [0x2a6a4a, 0xf2e2b0], [0x24508a, 0xf08a2a], [0x7a2a5a, 0xf4c8a0]][(s.colors.seed >>> 4) % 4].map(lin);
    const px = x0 + 0.27, py = yf + 0.2; T.lathe('pos.base', 'plastic', [px, py + 0.06, sill], Z, [[0, 0.1], [0.006, 0.105], [0.014, 0.1], [0.02, 0.03]], 28, kDark); rod('pos.stem', 'plastic', [px, py + 0.06, sill + 0.018], [px, py + 0.075, sill + 0.2], 0.018, kDark, { n: 14 });
    const A = [0, py, sill + 0.075], B = [0, py + 0.09, sill + 0.31], L = Math.hypot(0.09, 0.235), v = [0, 0.09 / L, 0.235 / L], w = [0, -v[2], v[1]]; tslab('pos.screen', 'plastic', px - 0.17, px + 0.17, A, B, 0.022, lin(0x24282c));
    const S = { o: [px, (A[1] + B[1]) / 2 + w[1] * 0.0108, (A[2] + B[2]) / 2 + w[2] * 0.0108], u: [1, 0, 0], v, w }; card(m, 'pos.face', 'screen', S, -0.155, 0.155, -0.11, 0.11, lin(0x1c3442), 0.0024);
    const key = (a, b, c, d, k) => card(m, 'pos.key', 'screen', S, a, b, c, d, k, 0.0036, 0.0002); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) key(-0.148 + i * 0.046, -0.148 + i * 0.046 + 0.04, -0.103 + j * 0.044, -0.103 + j * 0.044 + 0.037, lin([0xe08a3a, 0xd8c060, 0x5aa0c8, 0x6ab07a, 0xc86a6a][(i * 3 + j * 2) % 5]));
    key(0.042, 0.148, -0.05, 0.103, wh); key(0.042, 0.148, -0.103, -0.058, lin(0x2e9a58)); for (let i = 0; i < 5; i++) card(m, 'pos.line', 'screen', S, 0.05, 0.05 + 0.03 + 0.05 * R(), 0.083 - i * 0.017, 0.089 - i * 0.017, lin(0x5a6470), 0.0048, 0.0014); F.flatWords(m, 'pos.word', 'screen', '12.48', on(S, 0.095, -0.03, 0.0036), 0.021, lin(0x1c2a34), { mid: true, wide: 0.09 }); F.flatWords(m, 'pos.word', 'screen', 'PAY', on(S, 0.095, -0.08, 0.0036), 0.026, wh, { mid: true, wide: 0.09 });
    // (the order board)
    const ba = x0 + 0.075, bb = Math.max(ba + 0.46, mx - 0.05), bz = H - 0.4, bt = H - 0.09, by = sy - 0.034; box('board', 'plastic', ba, bb, by, by + 0.034, bz, bt, 0.005, lin(0x1e2022)); for (const x of [ba + 0.1, bb - 0.1]) box('board.arm', 'powder', x - 0.018, x + 0.018, by + 0.02, fy0 + 0.001, bt - 0.02, H - 0.012, 0.002, kDark); const E = FACE([(ba + bb) / 2, by, (bz + bt) / 2]), bw = bb - ba - 0.03, bh = bt - bz - 0.03; card(m, 'board.face', 'screen', E, -bw / 2, bw / 2, -bh / 2, bh / 2, lin(0x16222c), 0.0024, -0.003);
    const n0 = 11 + Math.floor(R() * 60); for (let i = 0; i < 3; i++) { const a = -bw / 2 + 0.01 + (i * (bw - 0.01)) / 3, b = a + (bw - 0.01) / 3 - 0.01; card(m, 'board.card', 'screen', E, a, b, -bh / 2 + 0.012 + (i % 2) * 0.05, bh / 2 - 0.062, wh, 0.0036, 0.0002); card(m, 'board.card', 'screen', E, a, b, bh / 2 - 0.061, bh / 2 - 0.012, lin([0xc8342a, 0xe0a020, 0x2e9a58][i]), 0.0036, 0.0002); F.flatWords(m, 'board.word', 'screen', String(n0 + i), on(E, (a + b) / 2, bh / 2 - 0.0365, 0.0036), 0.034, wh, { mid: true, wide: 0.08 }); for (let j = 0; j < 4 - (i % 2); j++) card(m, 'board.line', 'screen', E, a + 0.01, a + 0.01 + (b - a - 0.02) * (0.55 + 0.45 * R()), bh / 2 - 0.084 - j * 0.03, bh / 2 - 0.074 - j * 0.03, lin(j ? 0x6a747c : 0x2a343c), 0.0048, 0.0014); }
    // (what is ready to hand out)
    const zp = sill + 0.0118, tk = lin(0xb0a898), cx = sa + 0.15, cy = fy0 - 0.13, cup = (n, x, y, z, h, r, straw) => { lathe(n, 'paper', [x, y, z], Z, [[0, r * 0.7], [0.003, r * 0.73], [h * 0.97, r], [h, r]], 20, wh); lathe(n, 'paper', [x, y, z + h * 0.3], Z, [[0, r * 0.825], [h * 0.38, r * 0.94]], 20, hue[0]); lathe(n, 'paper', [x, y, z + h * 0.42], Z, [[0, r * 0.875], [h * 0.09, r * 0.905]], 20, hue[1]); lathe(n, 'plastic', [x, y, z + h - 0.004], Z, [[0, r * 1.05], [0.005, r * 1.07], [0.008, r * 0.95], [0.013, r * 0.9], [0.014, r * 0.6]], 20, lin(0xe8ecee)); if (straw) rod(n, 'plastic', [x, y, z + h + 0.006], [x + 0.012, y - 0.006, z + h + 0.075], 0.0032, hue[straw - 1], { n: 7 }); };
    F.tub(m, 'order.tray', 'felt', cx, cy, [[zp, 0, 0], [zp, 0.088, 0.088], [zp + 0.03, 0.1, 0.1], [zp + 0.034, 0.104, 0.104], [zp + 0.036, 0.1, 0.1], [zp + 0.012, 0.09, 0.09], [zp + 0.008, 0.08, 0.08], [zp + 0.008, 0, 0]], corner.length, tk, { e: 9, turn: corner }); [[-1, -1, 0.15, 1], [1, -1, 0.12, 0], [-1, 1, 0.12, 2], [1, 1, 0.15, 1]].forEach(([a, b, h, q], i) => { if (i !== (s.colors.seed >>> 7) % 5) cup('order.cup.' + i, cx + a * 0.045, cy + b * 0.045, zp + 0.0078, h, 0.037, q); });
    const bag = (n, x, y, z, a, b, h) => { F.tub(m, n, 'paper', x, y, [[z, 0, 0], [z, a, b], [z + h * 0.62, a * 1.01, b * 1.02], [z + h * 0.83, a * 1.01, b * 0.24], [z + h * 0.85, a, b * 0.12], [z + h, a, b * 0.1], [z + h, 0, 0]], corner.length, lin(0xc89a68), { e: 12, turn: corner }); box(n + '.fold', 'paper', x - a * 1.01, x + a * 1.01, y - b * 0.12 - 0.006, y + b * 0.02, z + h * 0.88, z + h * 0.985, 0, lin(0xb4854f), SHARP); F.motif(m, n + '.mark', 'paper', FACE([x, y - b * 1.012, z + h * 0.32]), (s.colors.seed >>> 9) % 5, a * 0.42, hue[0], hue[1]); };
    bag('order.bag.0', sb - 0.12, cy, zp, 0.085, 0.055, 0.29); if (sb - sa > 0.72) { bag('order.bag.1', sb - 0.31, cy + 0.03, zp, 0.07, 0.045, 0.23); } card(m, 'order.slip', 'paper', FACE([sb - 0.09, cy - 0.013, zp + 0.262]), -0.03, 0.03, -0.004, 0.02, wh);
    // (along the front: sauces in a steel bin of three, straws in a jar, napkins)
    const a0 = sa + 0.04, y0 = yf + 0.035, cw = 0.075; for (let i = 0; i < 3; i++) { const a = a0 + i * (cw + 0.001); T.openBox('sauce.bin.' + i, 'stainless', a, a + cw, y0, y0 + 0.11, sill - 0.0004, sill + 0.045, kS, { t: 0.003, floorT: 0.004, r: 0 }); for (let j = 0; j < 8; j++) { const y = y0 + 0.012 + j * 0.0112, dz = 0.052 + 0.01 * R(), k = lin([0xc02a22, 0xe8b820, 0xf2ece0][i]); box('sauce.' + i, 'gloss', a + 0.01, a + cw - 0.01, y, y + 0.0062, sill + 0.004, sill + 0.004 + dz, 0.0012, k); } card(m, 'sauce.' + i, 'gloss', FACE([a + cw / 2, y0 + 0.0122, sill + 0.05]), -0.018, 0.018, -0.003, 0.004, lin([0xffffff, 0xc02a22, 0x3a6a3a][i])); }
    const jx = a0 + 0.29, jy = yf + 0.09; lathe('straws.jar', 'stainless', [jx, jy, sill], Z, [[0, 0.036], [0.004, 0.039], [0.1, 0.039], [0.104, 0.0405], [0.108, 0.039], [0.106, 0.036], [0.03, 0.035]], 22, kS); for (let i = 0; i < 11; i++) { const t = i * 2.4, q = 0.026 * Math.sqrt((i + 0.5) / 11); rod('straws', 'plastic', [jx + Math.cos(t) * q * 0.8, jy + Math.sin(t) * q * 0.8, sill + 0.031], [jx + Math.cos(t) * q * 1.25, jy + Math.sin(t) * q * 1.25, sill + 0.19 + 0.012 * R()], 0.0031, i % 3 ? wh : hue[0], { n: 6 }); }
    const nx = Math.min(mx - 0.09, x0 + 0.56), ny = yf + 0.2; box('napkins', 'chrome', nx - 0.062, nx + 0.062, ny - 0.05, ny + 0.05, sill, sill + 0.15, 0.009, cr); card(m, 'napkins.slot', 'plastic', FACE([nx, ny - 0.05, sill + 0.077]), -0.045, 0.045, -0.052, 0.052, kDark); card(m, 'napkins.sheet', 'paper', FACE([nx, ny - 0.0532, sill + 0.077]), -0.041, 0.041, -0.048, 0.048, wh, 0.0036, -0.0005); tslab('napkins.sheet', 'paper', nx - 0.036, nx + 0.03, [0, ny - 0.0555, sill + 0.05], [0, ny - 0.083, sill + 0.088], 0.0026, wh, { sharp: true });
    // (headsets: a band, two padded ears, a boom to each)
    box('headset.rack', 'plastic', x0 - 0.018, x0 + 0.0005, yf + 0.13, yf + 0.43, sill - 0.35, sill - 0.12, 0.004, lin(0xc4c8ca)); for (const i of [0, 1]) { const y = yf + 0.207 + i * 0.146, z = sill - 0.2, x = x0 - 0.052, r = 0.052, n = 'headset.' + i, bk = lin(0x2a2c30); rod('headset.peg.' + i, 'chrome', [x0 - 0.016, y, z + r - 0.0125], [x0 - 0.078, y, z + r - 0.0085], 0.005, cr, { n: 10 }); m.as(n, 'plastic', () => K.sweepPath(m, Array.from({ length: 13 }, (_, j) => { const t = -0.35 + ((Math.PI + 0.7) * j) / 12; return [x, y + Math.cos(t) * r, z + Math.sin(t) * r]; }), K.circle(0.0046, 8), bk, [1, 0, 0], {}), { joint: true }); for (const e of [-1, 1]) { const o = [x, y + e * r * 0.95, z - r * 0.42]; lathe(n, 'rubber', o, [0, -e, 0], [[0, 0.014], [0.004, 0.023], [0.013, 0.024], [0.018, 0.018]], 16, lin(0x141517)); lathe(n, 'plastic', o, [0, e, 0], [[-0.002, 0.021], [0.007, 0.021], [0.01, 0.015]], 16, hue[0]); } rod(n, 'plastic', [x, y - r * 0.97, z - r * 0.5], [x - 0.012, y - 0.008, z - r * 1.22], 0.0026, bk, { n: 6 }); lathe(n, 'rubber', [x - 0.012, y - 0.014, z - r * 1.2], [0, 1, 0], [[0, 0.004], [0.003, 0.007], [0.014, 0.007], [0.017, 0.004]], 10, lin(0x141517)); }
  }
  // a bank's window: a machine counting notes, a jar of lollipops; a pharmacy's: orders bagged on a rack, bottles, hand gel. Both:
  // the intercom's grille and its mic, the drawer with what is in it
  function dealWindow(m, T, s, { x0, x1, yf, yb, fy0, mx, sill, H, kS, dc, dw, hy }) {
    const { box, lathe, rod, kDark } = T, Z = [0, 0, 1], cr = lin(F.CHROME), R = F.rng((s.colors.seed ^ 0x2c7) | 0), wh = lin(0xf6f3ea), bank = s.kind === 'bank', hue = lin(bank ? 0x1f4a7a : 0x2a7a5a);
    const G = FACE([mx - 0.04, fy0 - 0.03, sill + 0.44]); lathe('speaker.ring', 'chrome', G.o.map((q, i) => (i === 1 ? q + 0.001 : q)), [0, -1, 0], [[0, 0.046], [0.005, 0.046], [0.007, 0.042], [0.003, 0.04]], 26, cr); for (let i = -3; i <= 3; i++) { const l = Math.sqrt(0.038 * 0.038 - (i * 0.0105) ** 2); card(m, 'speaker.slat', 'iron', G, -l, l, i * 0.0105 - 0.0032, i * 0.0105 + 0.0032, lin(0x6a7074), 0.0052, 0.0016); } for (const i of [0, 1]) lathe('speaker.key', 'plastic', [mx - 0.06 + i * 0.04, fy0 - 0.0295, sill + 0.372], [0, -1, 0], [[0, 0.0085], [0.005, 0.008], [0.007, 0.005]], 12, lin(i ? 0xc8342a : 0x2e9a58));
    lathe('mic.head', 'rubber', [mx - 0.19, yb - 0.396, sill + 0.293], [0, -0.41, 0.91], [[0, 0.008], [0.005, 0.0135], [0.02, 0.0155], [0.034, 0.012], [0.04, 0.004]], 14, lin(0x17181a)); lathe('mic.key', 'plastic', [mx - 0.19, yb - 0.318, sill + 0.0295], Z, [[0, 0.011], [0.005, 0.01]], 14, lin(0xc8342a));
    const D9 = FACE([dc, hy - 0.26, sill + 0.135]); card(m, 'drawer.plate', 'gloss', D9, -dw * 0.36, dw * 0.36, -0.017, 0.017, hue); F.flatWords(m, 'drawer.word', 'gloss', bank ? 'DEPOSITS' : 'PICK UP', on(D9, 0, 0), 0.021, wh, { mid: true, wide: dw * 0.6 }); box('drawer.lid', 'stainless', dc - dw / 2 + 0.02, dc + dw / 2 - 0.02, hy - 0.22, hy - 0.03, sill + 0.1595, sill + 0.1655, 0.002, kS.map((v) => v * 0.86)); for (const e of [-1, 1]) rod('drawer.hinge', 'chrome', [dc + e * dw * 0.3 - 0.03, hy - 0.026, sill + 0.164], [dc + e * dw * 0.3 + 0.03, hy - 0.026, sill + 0.164], 0.005, cr, { n: 8 });
    const zd = sill + 0.0397, dy = hy - 0.32; if (bank) { box('drawer.slip', 'paper', dc - 0.13, dc + 0.02, dy - 0.036, dy + 0.036, zd - 0.006, zd + 0.004, 0.001, lin(0xe8dcb8)); card(m, 'drawer.slip', 'paper', { o: [dc - 0.055, dy, zd + 0.004], u: [1, 0, 0], v: [0, 1, 0], w: Z }, -0.055, 0.02, -0.014, 0.012, wh); rod('drawer.pen', 'gloss', [dc + 0.06, dy - 0.02, zd - 0.0014], [dc + 0.18, dy + 0.012, zd - 0.0014], 0.0045, hue, { n: 8 }); }
    else for (let i = 0; i < 2; i++) { const o = [dc - 0.09 + i * 0.14, dy + 0.004, zd - 0.006]; lathe('drawer.bottle', 'plastic', o, Z, [[0, 0.02], [0.003, 0.022], [0.056, 0.022], [0.06, 0.018]], 18, lin(0xd8781e)); lathe('drawer.bottle', 'plastic', [o[0], o[1], o[2] + 0.0595], Z, [[0, 0.0235], [0.016, 0.0235], [0.018, 0.021]], 18, wh); lathe('drawer.bottle', 'paper', [o[0], o[1], o[2] + 0.012], Z, [[0, 0.0226], [0.034, 0.0226]], 18, wh); }
    const mxx = x0 + 0.21, my = yf + 0.24, S0 = sill; if (bank) {
      const kM = lin(0xd4d6d4), n = 'counter'; F.tub(m, n, 'plastic', mxx, my, [[S0, 0, 0], [S0, 0.13, 0.115], [S0 + 0.05, 0.135, 0.12], [S0 + 0.055, 0.135, 0.12], [S0 + 0.13, 0.125, 0.085, 0, 0.03], [S0 + 0.165, 0.12, 0.06, 0, 0.05], [S0 + 0.17, 0.11, 0.05, 0, 0.05], [S0 + 0.17, 0, 0, 0, 0.05]], corner.length, kM, { e: 9, turn: corner }); const f = my - 0.12; T.openBox(n + '.tray', 'plastic', mxx - 0.1, mxx + 0.1, f - 0.075, f + 0.002, S0, S0 + 0.028, kDark, { t: 0.004, floorT: 0.004, r: 0 }); for (let i = 0; i < 3; i++) box(n + '.notes', 'paper', mxx - 0.078, mxx + 0.078, f - 0.066 + i * 0.001, f - 0.004 - i * 0.002, S0 + 0.006 + i * 0.009, S0 + 0.0146 + i * 0.009, 0.0008, lin([0xb8c8a8, 0xa8bc98, 0xc4d0b0][i])); box(n + '.notes', 'paper', mxx - 0.0785, mxx - 0.05, f - 0.0668, f - 0.0025, S0 + 0.02, S0 + 0.0336, 0.0008, wh);
      const V = Math.hypot(0.075, 0.065), P = { o: [mxx, my + 0.0325 - 0.1025 - 0.0008, S0 + 0.0925 + 0.0008], u: [1, 0, 0], v: [0, 0.065 / V, 0.075 / V], w: [0, -0.075 / V, 0.065 / V] }; card(m, n + '.panel', 'plastic', P, -0.1, 0.1, -0.036, 0.036, kDark, 0.004, -0.004); card(m, n + '.screen', 'screen', P, -0.09, 0.0, -0.022, 0.026, lin(0x1c4a3a), 0.0056, 0.003); F.flatWords(m, n + '.word', 'screen', ['100', '250', '480'][s.colors.seed % 3], on(P, -0.045, 0.002, 0.0056), 0.026, lin(0x9af0b0), { mid: true, wide: 0.075 }); for (let i = 0; i < 6; i++) card(m, n + '.key', 'plastic', P, 0.016 + (i % 3) * 0.026, 0.037 + (i % 3) * 0.026, i < 3 ? 0.004 : -0.022, i < 3 ? 0.024 : -0.002, lin(i === 5 ? 0x2e9a58 : i === 3 ? 0xc8342a : 0xc8ccd0), 0.0066, 0.003); for (let i = 0; i < 2; i++) box(n + '.bill', 'paper', mxx - 0.078, mxx + 0.078, my + 0.03 + i * 0.012, my + 0.037 + i * 0.012, S0 + 0.168, S0 + 0.222 + i * 0.01, 0.0008, lin([0xb8c8a8, 0xa0b490][i]));
    } else {
      for (let i = 0; i < 4; i++) { const y = yf + 0.1 + i * 0.075, h = 0.2 + 0.02 * ((i * 3) % 4), x = mxx + ((i * 2) % 3 - 1) * 0.006, n = 'orders.bag.' + i; F.tub(m, n, 'paper', x, y, [[S0 + 0.0105, 0, 0], [S0 + 0.0105, 0.075, 0.021], [S0 + h * 0.7, 0.077, 0.02], [S0 + h * 0.86, 0.077, 0.005], [S0 + h, 0.076, 0.004], [S0 + h, 0, 0]], corner.length, wh, { e: 9, turn: corner }); const q = FACE([x, y - 0.0205, S0 + h * 0.42]); card(m, n + '.label', 'gloss', q, -0.055, 0.055, 0.012, 0.032, hue); card(m, n + '.label', 'paper', q, -0.055, 0.055, -0.03, 0.0116, lin(0xe4e8e4)); for (let j = 0; j < 3; j++) card(m, n + '.line', 'gloss', q, -0.048, -0.01 + 0.05 * R(), 0.002 - j * 0.011, 0.0055 - j * 0.011, lin(0x3a4448), 0.0044, 0.0008); }
      box('orders.rack', 'chrome', mxx - 0.085, mxx + 0.085, yf + 0.045, yf + 0.385, S0, S0 + 0.011, 0.003, cr); for (let i = 0; i < 5; i++) { const y = yf + 0.0625 + i * 0.075; for (const e of [-1, 1]) rod('orders.rack', 'chrome', [mxx + e * 0.055, y, S0 + 0.007], [mxx + e * 0.055, y, S0 + 0.12], 0.003, cr, { n: 6 }); rod('orders.rack', 'chrome', [mxx - 0.058, y, S0 + 0.12], [mxx + 0.058, y, S0 + 0.12], 0.003, cr, { n: 6 }); }
    }
    const jx = x1 - 0.068, jy = yf + 0.1; if (bank) { lathe('jar', 'glass', [jx, jy, S0], Z, [[0, 0.036], [0.004, 0.041], [0.08, 0.041], [0.092, 0.036]], 22, lin(0xdcecec), { as: { solid: false } }); for (let i = 0; i < 9; i++) { const t = i * 2.4, q = 0.025 * Math.sqrt((i + 0.5) / 9), p = [jx + Math.cos(t) * q, jy + Math.sin(t) * q, S0 + 0.1 + 0.022 * ((i * 4) % 9) / 8]; rod('jar.stick', 'paper', [jx + Math.cos(t) * q * 0.6, jy + Math.sin(t) * q * 0.6, S0 + 0.006], p, 0.002, wh, { n: 5 }); lathe('jar.sweet', 'gloss', [p[0], p[1], p[2] - 0.004], Z, [[0, 0.004], [0.004, 0.01], [0.011, 0.0125], [0.018, 0.01], [0.022, 0.004]], 12, lin([0xd83a3a, 0x3a9a4a, 0xe8a020, 0x7a3a9a][i % 4])); } }
    else { lathe('gel', 'plastic', [jx, jy, S0], Z, [[0, 0.03], [0.004, 0.034], [0.1, 0.034], [0.118, 0.026], [0.124, 0.012], [0.134, 0.012]], 22, lin(0xbfe0e4)); lathe('gel', 'paper', [jx, jy, S0 + 0.028], Z, [[0, 0.0348], [0.055, 0.0348]], 22, hue); lathe('gel.pump', 'plastic', [jx, jy, S0 + 0.133], Z, [[0, 0.014], [0.014, 0.014], [0.015, 0.005], [0.036, 0.005], [0.037, 0.011], [0.046, 0.01]], 14, wh); rod('gel.pump', 'plastic', [jx, jy, S0 + 0.174], [jx, jy - 0.042, S0 + 0.17], 0.0042, wh, { n: 8 }); }
  }

  function buildVault(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, kDark } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kF = lin(s.colors.face), kC = lin(F.CHROME), kM = s.metal === 'brass' ? lin(0xc9a14a) : kC, mMat = s.metal === 'brass' ? 'brass' : 'chrome';
    const probes = [];
    if (s.kind === 'deposit') {
      // a wall of safe deposit boxes: the carcass on a base, the doors in a grid of sizes, each with
      // its two keyholes and its number plate
      box('base', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.04, yb, 0, 0.1, N(0.004, 0), kDark);
      box('carcass', 'powder', x0, x1, yf + 0.012, yb, 0.1, H, N(0.006, 0), kF, WALL);
      const cols = Math.max(4, Math.round((W - 0.04) / 0.135)), cw = (W - 0.04) / cols, kD = kM;
      if (!hi) box('box', mMat, x0 + 0.02, x1 - 0.02, yf, yf + 0.012, 0.12, H - 0.02, 0, kD, SHARP);
      else {
        let z = 0.12, id = 0;
        const rowsH = [];
        while (z < H - 0.1) { const h = pick([0.076, 0.076, 0.076, 0.127, 0.254], R); if (z + h > H - 0.02) break; rowsH.push([z, z + h]); z += h; }
        for (const [z0, z1] of rowsH) for (let c = 0; c < cols; c++) {
          const a = x0 + 0.02 + c * cw;
          box('box.' + id, mMat, a + 0.002, a + cw - 0.002, yf + 0.002, yf + 0.012, z0 + 0.002, z1 - 0.002, 0, kD, SHARP);
          for (const [kx, j] of [[0.35, 0], [0.65, 1]]) box('box.' + id + '.key.' + j, 'iron', a + cw * kx - 0.005, a + cw * kx + 0.005, yf - 0.002, yf + 0.002, z0 + 0.018, z0 + 0.038, 0, kDark, SHARP);
          box('box.' + id + '.plate', 'paper', a + cw * 0.3, a + cw * 0.7, yf - 0.002, yf + 0.002, z1 - 0.03, z1 - 0.012, 0, lin(0xe8e0c8), SHARP);
          id++;
        }
      }
      probes.push({ name: 'height', size: 'h', value: H, range: VK.deposit.h });
      return { wall: true, mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 }, probes };
    }
    if (s.kind === 'shelf') {
      // vault shelving: four steel posts, five shelves, and on them strapped currency in bricks,
      // canvas coin bags tied off, and coin boxes; the shelves' backs to the wall
      const kP = lin(0x9aa0a4), ps = 0.03;
      for (const [x, y, i] of T.corners(x0 + 0.003, x1 - ps - 0.003, yf + 0.003, yb - ps - 0.003)) box('post.' + i, 'powder', x, x + ps, y, y + ps, 0, H, N(0.003, 0), kP, i >= 2 ? WALL : undefined);
      const nS = 5, zs = Array.from({ length: nS }, (_, i) => 0.1 + (i * (H - 0.14)) / (nS - 1));
      zs.forEach((z, i) => box('shelf.' + i, 'powder', x0 + 0.006, x1 - 0.006, yf + 0.006, yb - 0.006, z, z + 0.025, N(0.004, 0), kP));
      const kCash = lin(0x8e9a7e), kBand = lin(0xd8c8a0), kBag = lin(0xc8b894), kBox = lin(0x6e5a44);
      for (let i = 0; i < nS - 1; i++) {
        const z = zs[i] + 0.025, room = zs[i + 1] - z - 0.03, what = i === 0 ? 'coinbox' : i === 1 ? 'bag' : 'cash';
        if (!hi) {
          // (the far view: each shelf's load as one block)
          box(what + '.' + i, what === 'cash' ? 'paper' : what === 'bag' ? 'fabric' : 'carton', x0 + 0.05, x1 - 0.05, yf + 0.04, yb - 0.04, z, z + Math.min(room, what === 'cash' ? 0.2 : 0.24), 0, what === 'cash' ? kCash : what === 'bag' ? kBag : kBox, SHARP);
          continue;
        }
        if (what === 'cash') {
          // bricks of strapped notes (0.16 by 0.07, 0.1 tall), banded, in rows two deep
          const nx = Math.floor((W - 0.08) / 0.17), ny = Math.max(1, Math.floor((D - 0.06) / 0.2)), hb = Math.min(room, 0.1);
          for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
            const cx = x0 + 0.04 + 0.17 * (a + 0.5) + (W - 0.08 - 0.17 * nx) / 2, cy = yf + 0.03 + ((D - 0.06) * (b + 0.5)) / ny, stack = 1 + (R() < 0.6 ? 1 : 0);
            for (let k = 0; k < stack && (k + 1) * hb <= room; k++) {
              box('cash.' + i + '.' + a + '.' + b + '.' + k, 'paper', cx - 0.08, cx + 0.08, cy - 0.035, cy + 0.035, z + k * hb + (k ? 0.001 : 0), z + (k + 1) * hb, 0.004, kCash);
              // (its paper band: a strip over the top and one down the front, each just proud)
              box('cash.' + i + '.' + a + '.' + b + '.' + k + '.band', 'paper', cx - 0.015, cx + 0.015, cy - 0.034, cy + 0.034, z + (k + 1) * hb, z + (k + 1) * hb + 0.0015, 0, kBand, { as: { sharp: true, solid: false } });
              box('cash.' + i + '.' + a + '.' + b + '.' + k + '.wrap', 'paper', cx - 0.015, cx + 0.015, cy - 0.0365, cy - 0.035, z + k * hb + 0.004 + (k ? 0.001 : 0), z + (k + 1) * hb - 0.004, 0, kBand, { as: { sharp: true, solid: false } });
            }
          }
        } else if (what === 'bag') {
          // canvas coin bags, standing, tied at the neck
          const nb = Math.max(2, Math.floor((W - 0.08) / 0.2)), hb = Math.min(room, 0.26);
          for (let a = 0; a < nb; a++) {
            const cx = x0 + 0.04 + ((W - 0.08) * (a + 0.5)) / nb, cy = (yf + yb) / 2 + (R() - 0.5) * 0.06, r = 0.075 + R() * 0.012;
            lathe('bag.' + i + '.' + a, 'fabric', [cx, cy, z], [0, 0, 1], [[0, r * 0.8], [hb * 0.12, r], [hb * 0.55, r * 0.95], [hb * 0.8, r * 0.45], [hb * 0.86, r * 0.2], [hb, r * 0.35]], 14, kBag);
          }
        } else {
          // coin boxes: small heavy cartons in a row
          const nb = Math.max(2, Math.floor((W - 0.08) / 0.24)), hb = Math.min(room, 0.16);
          for (let a = 0; a < nb; a++) {
            const cx = x0 + 0.04 + ((W - 0.08) * (a + 0.5)) / nb;
            box('coinbox.' + a, 'carton', cx - 0.105, cx + 0.105, yf + 0.05, yb - 0.05, z, z + hb, 0.004, kBox);
          }
        }
      }
      probes.push({ name: 'height', size: 'h', value: H, range: VK.shelf.h });
      return { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes };
    }
    if (s.kind === 'table') {
      // the box table: a stainless top with a rubber mat on it, a drawer under, four square legs
      const kS = lin(0xd8dadc), t = 0.035;
      box('top', 'stainless', x0, x1, yf, yb, H - t, H, N(0.006, 0), kS);
      box('mat', 'rubber', x0 + 0.08, x1 - 0.08, yf + 0.08, yb - 0.08, H, H + 0.004, 0, lin(0x2a2c2e), SHARP);
      for (const [x, y, i] of T.corners(x0 + 0.03, x1 - 0.07, yf + 0.03, yb - 0.07)) box('leg.' + i, 'stainless', x, x + 0.04, y, y + 0.04, 0, H - t, N(0.004, 0), kS);
      box('drawer', 'stainless', -0.25, 0.25, yf + 0.04, yb - 0.08, H - t - 0.1, H - t, N(0.004, 0), kS);
      box('drawer.pull', 'chrome', -0.07, 0.07, yf + 0.025, yf + 0.04, H - t - 0.06, H - t - 0.045, 0, kC, SHARP);
      box('leg.rail', 'stainless', x0 + 0.07, x1 - 0.07, yb - 0.07, yb - 0.04, 0.12, 0.15, N(0.003, 0), kS);
      probes.push({ name: 'height', size: 'h', value: H, range: VK.table.h });
      return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 }, probes, surfaces: [{ rect: [x0 + 0.08, yf + 0.08, x1 - 0.08, yb - 0.08], z: H + 0.004 }] };
    }
    // the vault door's frame, in the vault wall's gap: the face plate 5 cm proud of the wall's outer
    // face (-y), the jamb blocks right through the wall, the head over the opening, steel jamb liners
    // round it. The door itself and the day gate behind it are the room's leaves (js/interiors.js
    // I.shell, F.vaultOpening: the slab swings out on its hinge, the gate into the vault).
    const fd = 0.05, yw = yb - VW, { ow, oh, ox0 } = F.vaultOpening(s), ox1 = ox0 + ow;
    const kJ = lin(0xd8dadc);
    box('face.l', 'powder', x0, ox0, yw - fd, yb, 0, H, N(0.008, 0), kF);
    box('face.r', 'powder', ox1, x1, yw - fd, yb, 0, H, N(0.008, 0), kF);
    box('face.top', 'powder', ox0, ox1, yw - fd, yb, oh, H, N(0.008, 0), kF);
    box('jamb.l', 'stainless', ox0, ox0 + 0.06, yw - fd, yb, 0, oh, N(0.006, 0), kJ);
    box('jamb.r', 'stainless', ox1 - 0.06, ox1, yw - fd, yb, 0, oh, N(0.006, 0), kJ);
    box('jamb.head', 'stainless', ox0 + 0.06, ox1 - 0.06, yw - fd, yb, oh - 0.06, oh, N(0.006, 0), kJ);
    box('jamb.sill', 'stainless', ox0 + 0.06, ox1 - 0.06, yw - fd, yb, 0, 0.02, N(0.004, 0), kJ);
    if (hi) {
      const ff = yw - fd, dk = kF.map((v) => v * 0.72), lt = kF.map((v) => Math.min(1, v * 1.12)), ring = (g, w, p, k) => { const y0 = ff - p, a = ox0 - g, b = ox1 + g, t = oh + g; box('face.step', 'powder', a - w, a, y0, ff + 0.001, 0.12, t + w, 0.003, k); box('face.step', 'powder', b, b + w, y0, ff + 0.001, 0.12, t + w, 0.003, k); box('face.step', 'powder', a - 0.0005, b + 0.0005, y0, ff + 0.001, t, t + w, 0.003, k); };
      const room = Math.min(ox0 - x0, x1 - ox1, H - oh), w = Math.min(0.09, room * 0.32); ring(0.012, w, 0.014, dk); ring(0.012 + w + 0.012, Math.min(0.03, room * 0.12), 0.007, lt);
      const bolt = (x, z) => lathe('face.bolt', 'chrome', [x, ff - 0.0135, z], [0, -1, 0], [[0, 0.013], [0.004, 0.0125], [0.0075, 0.007]], 10, kM), g = 0.012 + w / 2, nz = 9, nx = 6; for (let i = 0; i < nz; i++) { const z = 0.2 + ((oh - 0.2) * i) / (nz - 1); bolt(ox0 - g, z); bolt(ox1 + g, z); } for (let i = 0; i <= nx; i++) bolt(ox0 - g + ((ow + 2 * g) * i) / nx, oh + g);
      for (const [a, b] of [[x0 + 0.004, ox0 - 0.001], [ox1 + 0.001, x1 - 0.004]]) box('face.kick', 'stainless', a, b, ff - 0.009, ff + 0.001, 0.004, 0.118, 0.002, kJ);
      // (three pairs of holes in the jamb that take the door's bolts, each in its bushing)
      for (const z of [0.55, 1.05, 1.55]) for (const d of [-0.07, 0.07]) for (const [x, sg] of [[ox0 + 0.0595, 1], [ox1 - 0.0595, -1]]) { lathe('jamb.socket', mMat, [x, yb - VW * 0.5, z + d], [sg, 0, 0], [[0, 0.03], [0.004, 0.03]], 16, kM); lathe('jamb.socket', 'powder', [x, yb - VW * 0.5, z + d], [sg, 0, 0], [[0, 0.021], [0.0062, 0.021]], 14, lin(0x141516)); }
      const px = x1 - ox1 > ox0 - x0 ? ox1 + 0.1 + w + (x1 - ox1 - 0.1 - w) / 2 : x0 + (ox0 - x0 - 0.1 - w) / 2, pw = Math.min(0.17, (Math.max(x1 - ox1, ox0 - x0) - 0.14 - w) / 2); if (pw > 0.05) { box('face.plate', mMat, px - pw, px + pw, ff - 0.005, ff + 0.001, 1.5, 1.5 + pw * 0.9, 0.002, kM); if (F.words) { F.words(m, 'face.plate', 'powder', 'VAULT', px, 1.5 + pw * 0.4, pw * 0.36, ff - 0.0085, ff - 0.0045, lin(0x1c1c1e), { wide: pw * 1.6 }); F.words(m, 'face.plate', 'powder', 'NO. ' + (100 + ((s.colors.seed | 0) % 900)), px, 1.5 + pw * 0.14, pw * 0.2, ff - 0.0085, ff - 0.0045, lin(0x1c1c1e), { wide: pw * 1.2 }); } }
    }
    else { const ff = yw - fd, k = kF.map((v) => v * 0.8), w = Math.min(0.09, Math.min(ox0 - x0, x1 - ox1, H - oh) * 0.32), a = ox0 - 0.012, b = ox1 + 0.012, t = oh + 0.012; box('face.step', 'powder', a - w, a, ff - 0.018, ff + 0.001, 0.12, t + w, 0, k); box('face.step', 'powder', b, b + w, ff - 0.018, ff + 0.001, 0.12, t + w, 0, k); box('face.step', 'powder', a - 0.0005, b + 0.0005, ff - 0.018, ff + 0.001, t, t + w, 0, k); }
    probes.push({ name: 'height', size: 'h', value: H, range: VK.door.h });
    // (collision: the frame's two sides, its sill and its head; the opening is the leaves')
    const collide = [{ min: [x0, yw - fd - 0.022, 0], max: [ox0 + 0.066, yb, H] }, { min: [ox0, yw - fd, 0], max: [ox1, yb, 0.02] }, { min: [ox1 - 0.066, yw - fd - 0.022, 0], max: [x1, yb, H] }, { min: [ox0, yw - fd - 0.022, oh - 0.06], max: [ox1, yb, H] }];
    return { wall: true, inWall: VW, opening: [ox0, ox1, oh], through: true, collide, mount: 'floor', clearance: { front: 1.2, back: 0, side: 0 }, probes };
  }
  // ---- checkout: a supermarket's staffed checkstand and its self-checkout (BIGBOX_PLAN.md;
  // research/bigbox-interiors.md: checkstands 3.5-4.5 m long, the counter at most 0.965 m (ADA),
  // self-checkout units 0.84 m wide, 1.36 high, the lane light on its pole). One mesh each.
  // checkstand: along x from the feed end (-x) to the bagging end (+x): the belt in its stainless
  // rails, the scanner bed with its glass and the tower, the bagging carousel past it; the cashier
  // at the back (+y), the customer at the front (-y): the register's screen faces the cashier, the
  // card reader the customer; the lane light's pole at the feed end, its numbered lamp on top.
  // self: the kiosk (scanner bed, its tower, the touch screen, the card reader) at -x, the bagging
  // scale and its bag rack at +x, the lane light over the kiosk.
  const CK = { checkstand: { w: [3.5, 4.4], d: [0.7, 0.8], h: [2.1, 2.3] }, self: { w: [1.35, 1.5], d: [0.58, 0.66], h: [2.0, 2.3] } };
  F.family({
    id: 'checkout', name: 'Checkouts', kind: 'equipment',
    budget: (s) => ({ l0: s.kind === 'self' ? 7000 : 15000, l1: s.kind === 'self' ? 300 : 500 }),
    slots: { kind: Object.keys(CK), body: ['laminate', 'powder'] },
    dims: { w: (s) => CK[s.kind].w, d: (s) => CK[s.kind].d, h: (s) => CK[s.kind].h },
    styles: { grocery: { kind: ['checkstand', 'self'] }, staffed: { kind: ['checkstand'] }, self: { kind: ['self'] } },
    palette(s, r) { return { body: pick(s.body === 'powder' ? [0x8a8e92, 0x3a3e42, 0xd8d8d4] : [0xe8e4dc, 0x2a3a4a, 0x6a2a2a, 0x2a4a3a, 0xd8d0c0], r), lamp: pick([0xf0f4ff, 0x40c060, 0xf0c020], r), seed: Math.floor(r() * 1e9) }; },
    details: (s) => (s.kind === 'self' ? ['kiosk', 'bed', 'tower', 'screen', 'reader', 'scale', 'rack', 'pole', 'lamp'] : ['body', 'belt', 'rail', 'bed', 'tower', 'register', 'reader', 'bagging', 'carousel', 'pole', 'lamp']),
    build: (s, lod, m) => buildCheckout(s, lod, m),
  });

  function buildCheckout(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const { box, rod, lathe } = F.kitTools(m, hi);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(0xd8dadc), kDark = lin(0x1a1a1c), kRub = lin(0x222224), kGlass = lin(0x30404a), kScr = lin(0x1e3a5a), kLamp = lin(s.colors.lamp), kBag = lin(0xf2f2ee);
    const SH = { as: { sharp: true } }, bMat = s.body === 'powder' ? 'powder' : 'plastic';
    const probes = [];
    // the lane light: its pole up from z0 at (px, py), the lamp on top
    const laneLight = (px, py, z0) => {
      rod('pole', 'powder', [px, py, z0], [px, py, H - 0.26], 0.025, kDark, { n: N(10, 6) });
      lathe('lamp', 'glass', [px, py, H - 0.26], [0, 0, 1], [[0, 0.09], [0.04, 0.11], [0.22, 0.11], [0.26, 0.07]], N(16, 8), kLamp);
    };
    if (s.kind === 'checkstand') {
      const zT = 0.86, xb = x1 - 0.95, xs = xb - 0.55; // (xs..xb: the scanner bed; xb..x1: bagging)
      box('body.plinth', 'powder', x0 + 0.03, xb, yf + 0.06, yb - 0.04, 0, 0.1, 0, kDark, SH);
      box('body', bMat, x0, xb, yf, yb, 0.1, zT - 0.02, N(0.006, 0), kB);
      // the belt between its rails, its rollers' ends round
      box('rail', 'stainless', x0, xs, yf, yf + 0.07, zT - 0.02, zT + 0.03, N(0.004, 0), kS);
      box('rail', 'stainless', x0, xs, yb - 0.07, yb, zT - 0.02, zT + 0.03, N(0.004, 0), kS);
      box('belt', 'rubber', x0 + 0.02, xs - 0.02, yf + 0.07, yb - 0.07, zT - 0.02, zT, 0, kRub, SH);
      if (hi) for (const xr of [x0 + 0.04, xs - 0.04]) rod('belt.roller', 'rubber', [xr, yf + 0.075, zT - 0.02], [xr, yb - 0.075, zT - 0.02], 0.02, kRub, { n: 10 });
      box('belt.divider', 'plastic', x0 + 0.5, x0 + 0.9, yb - 0.2, yb - 0.15, zT, zT + 0.035, 0.008, lin(0x2a6ad0));
      // the scanner bed: stainless, its glass, the tower at the cashier's side
      box('bed', 'stainless', xs, xb, yf, yb, zT - 0.02, zT, 0.003, kS);
      box('bed.glass', 'glass', xs + 0.12, xb - 0.12, yf + 0.18, yb - 0.25, zT, zT + 0.004, 0, kGlass, SH);
      box('tower', bMat, xs + 0.08, xb - 0.08, yb - 0.2, yb - 0.08, zT, zT + 0.26, 0.01, kDark);
      box('tower.glass', 'glass', xs + 0.12, xb - 0.12, yb - 0.204, yb - 0.2, zT + 0.04, zT + 0.22, 0, kGlass, SH);
      // the register: its screen on a stalk toward the cashier; the card reader on the customer's side
      rod('register.stalk', 'powder', [xb - 0.15, yb - 0.05, zT], [xb - 0.15, yb - 0.05, zT + 0.31], 0.018, kDark, { n: N(8, 4) });
      box('register', 'plastic', xb - 0.32, xb + 0.02, yb - 0.08, yb - 0.03, zT + 0.3, zT + 0.54, 0.008, kDark);
      box('register.screen', 'glass', xb - 0.3, xb, yb - 0.032, yb - 0.028, zT + 0.32, zT + 0.52, 0, kScr, SH);
      box('reader', 'plastic', xs - 0.25, xs - 0.07, yf + 0.0, yf + 0.1, zT + 0.03, zT + 0.2, 0.006, kDark);
      box('reader.screen', 'glass', xs - 0.23, xs - 0.09, yf - 0.004, yf + 0.0, zT + 0.1, zT + 0.18, 0, kScr, SH);
      // bagging: a lower counter, the carousel's post and arms, a bag on each arm
      box('bagging', bMat, xb + 0.01, x1, yf + 0.05, yb, 0, 0.76, N(0.006, 0), kB);
      box('bagging.top', 'stainless', xb + 0.01, x1, yf + 0.05, yb, 0.76, 0.78, 0.003, kS);
      const cx = (xb + x1) / 2, cy = 0.0;
      rod('carousel', 'chrome', [cx, cy, 0.78], [cx, cy, 1.3], 0.015, kS, { n: N(10, 6) });
      // (three arms; under each, a bag standing open on the counter, its handles up to the arm)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4, ex = cx + Math.cos(a) * 0.3, ey = cy + Math.sin(a) * 0.24;
        if (hi) rod('carousel.arm', 'chrome', [cx, cy, 1.26], [ex, ey, 1.26], 0.008, kS, { n: 6 });
        const bx = cx + Math.cos(a) * 0.2, by = cy + Math.sin(a) * 0.17;
        box('carousel.bag', 'plastic', bx - 0.08, bx + 0.08, by - 0.06, by + 0.06, 0.78, 1.18, 0, kBag, SH);
      }
      laneLight(x0 + 0.08, yb - 0.035, zT + 0.03);
      if (hi) F.screens.put(m, 'register.show', 'app', 0, xb - 0.005, xb - 0.295, zT + 0.325, zT + 0.515, yb - 0.028, 1, { fit: true });
      if (hi) {
        const sd = (s.colors.seed | 0) >>> 0, R = F.rng(sd + 5), FS = F.screens, pickR = (l) => l[Math.floor(R() * l.length)], kB2 = kB.map((v) => v * 0.55), lx = x0 + 0.08, ly = yb - 0.035;
        // the lane's number on its lamp, both ways; steel bumpers and panel joints along the body
        const num = String(1 + (sd % 12)); for (const g of [-1, 1]) { const y = ly + g * 0.022, y2 = ly + g * 0.036; box('lamp.sign', 'plastic', lx - 0.1, lx + 0.1, Math.min(y, y2), Math.max(y, y2), H - 0.5, H - 0.29, 0.004, lin(0x1c5aa8)); F.words(m, 'lamp.words', 'plastic', num, lx, H - 0.465, 0.14, g < 0 ? y2 - 0.003 : y2 - 0.001, g < 0 ? y2 + 0.001 : y2 + 0.003, lin(0xf8f8f4), { back: g > 0, wide: 0.17 }); }
        for (const [z, h] of [[0.16, 0.05], [0.46, 0.05]]) box('body.bumper', 'rubber', x0 + 0.04, xb - 0.04, yf - 0.012, yf + 0.002, z, z + h, 0.003, kDark);
        for (let i = 1; i < 4; i++) { const x = x0 + ((xb - x0) * i) / 4; box('body.joint', bMat, x - 0.003, x + 0.003, yf - 0.0015, yf + 0.0025, 0.215, 0.455, 0, kB2, SH); if (Math.abs(x - (x0 + xs) / 2) > 0.62) box('body.joint', bMat, x - 0.003, x + 0.003, yf - 0.0015, yf + 0.0025, 0.515, zT - 0.024, 0, kB2, SH); }
        F.words(m, 'body.words', 'plastic', ['FRESH EVERY DAY', 'THANK YOU', 'SAVE MORE HERE'][sd % 3], (x0 + xs) / 2, 0.585, 0.11, yf - 0.003, yf + 0.001, Math.max(...kB) > 0.4 ? lin(0x1e6a3a) : lin(0xf4f0e4));
        // a shopper's things riding up the belt
        const yM = yf + 0.12, yN = yb - 0.24; let x = x0 + 1.0; const K9 = [0xc83028, 0x2a6ab0, 0xe8b830, 0x3a8a4a, 0xe07828];
        while (x < xs - 0.35) {
          const t = Math.floor(R() * 5), y = yM + 0.09 + R() * (yN - yM - 0.16), k = lin(pickR(K9)); let w = 0.1;
          if (t === 0) { w = 0.15; const h = 0.22; box('goods.box', 'paper', x, x + w, y - 0.03, y + 0.03, zT - 0.001, zT + h, 0, k, SH); FS.put(m, 'goods.face', 'pack', Math.floor(R() * 64), x + 0.002, x + w - 0.002, zT + 0.002, zT + h - 0.002, y - 0.03, -1, { fit: true }); FS.put(m, 'goods.face', 'pack', Math.floor(R() * 64), x + 0.002, x + w - 0.002, zT + 0.002, zT + h - 0.002, y + 0.03, 1, { fit: true }); }
          else if (t === 1) { w = 0.17; for (const [a, b] of [[0.04, -0.04], [0.04, 0.045], [0.125, 0]]) { lathe('goods.can', 'aluminum', [x + a, y + b, zT - 0.001], [0, 0, 1], [[0, 0.034], [0.004, 0.036], [0.1, 0.036], [0.104, 0.033]], 14, kS); lathe('goods.label', 'paper', [x + a, y + b, zT + 0.012], [0, 0, 1], [[0, 0.0366], [0.078, 0.0366]], 14, k); } }
          else if (t === 2) { w = 0.12; box('goods.milk', 'plastic', x, x + 0.11, y - 0.055, y + 0.055, zT - 0.001, zT + 0.17, 0.014, lin(0xf4f6f8)); lathe('goods.milk', 'plastic', [x + 0.055, y, zT + 0.165], [0, 0, 1], [[0, 0.05], [0.035, 0.024], [0.055, 0.02]], 12, lin(0xf4f6f8)); lathe('goods.cap', 'plastic', [x + 0.055, y, zT + 0.216], [0, 0, 1], [[0, 0.023], [0.016, 0.023]], 12, k); box('goods.label', 'paper', x + 0.02, x + 0.09, y - 0.0565, y - 0.05, zT + 0.05, zT + 0.12, 0, k, SH); }
          else if (t === 3) { w = 0.24; const f = lin(pickR([0xc8202a, 0x6ab03a, 0xf08a20])); for (const [a, b, c] of [[0.05, -0.04, 0], [0.12, -0.045, 0], [0.19, -0.03, 0], [0.085, 0.022, 0], [0.155, 0.028, 0]]) lathe('goods.fruit', 'food', [x + a, y + b, zT - 0.001 + c], [0, 0, 1], [[0, 0.016], [0.014, 0.03], [0.034, 0.036], [0.054, 0.029], [0.066, 0.012]], 10, f); }
          else { w = 0.3; lathe('goods.bread', 'food', [x + 0.004, y, zT + 0.036], [1, 0, 0], [[0, 0.01], [0.02, 0.031], [0.06, 0.037], [0.23, 0.037], [0.27, 0.031], [0.29, 0.01]], 12, lin(0xc88a48)); }
          x += w + 0.04 + R() * 0.12;
        }
        // what sticks up out of the bags, the words on them
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4, bx = cx + Math.cos(a) * 0.2, by = cy + Math.sin(a) * 0.17; F.words(m, 'bag.words', 'plastic', 'THANKS', bx, 0.95, 0.04, by - 0.063, by - 0.0595, lin(0xc82a2a), { wide: 0.13 }); F.words(m, 'bag.words', 'plastic', 'THANKS', bx, 0.95, 0.04, by + 0.0595, by + 0.063, lin(0xc82a2a), { wide: 0.13, back: true }); }
      }
      probes.push({ name: 'height', x: x0 + 0.45, y: 0, range: [0.84, 0.965] });
      return { probes, mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 } };
    }
    // ---- self-checkout
    const xk = x0 + 0.84, zT = 0.9;
    box('kiosk', bMat, x0, xk, yf + 0.04, yb, 0.08, zT - 0.02, N(0.01, 0), kB);
    box('kiosk.plinth', 'powder', x0 + 0.03, xk - 0.03, yf + 0.08, yb - 0.03, 0, 0.08, 0, kDark, SH);
    box('bed', 'stainless', x0, xk, yf, yb, zT - 0.02, zT, 0.003, kS);
    if (hi) box('bed.glass', 'glass', x0 + 0.22, xk - 0.22, yf + 0.12, yb - 0.24, zT, zT + 0.004, 0, kGlass, SH);
    box('tower', bMat, x0 + 0.12, xk - 0.12, yb - 0.2, yb - 0.06, zT, zT + 0.24, 0.01, kDark);
    if (hi) box('tower.glass', 'glass', x0 + 0.16, xk - 0.16, yb - 0.204, yb - 0.2, zT + 0.04, zT + 0.2, 0, kGlass, SH);
    // the touch screen over the tower, facing the customer; the card reader at its side
    box('screen', 'plastic', x0 + 0.2, xk - 0.2, yb - 0.1, yb - 0.04, zT + 0.24, zT + 0.62, 0.01, kDark);
    box('screen.glass', 'glass', x0 + 0.23, xk - 0.23, yb - 0.104, yb - 0.1, zT + 0.27, zT + 0.59, 0, kScr, SH);
    if (hi) box('reader', 'plastic', xk - 0.18, xk - 0.04, yf + 0.02, yf + 0.14, zT, zT + 0.16, 0.006, kDark);
    // the bagging scale: its deck on a frame, two posts and the bag rack's arms, a bag hung
    box('scale', 'powder', xk + 0.02, x1, yf + 0.06, yb - 0.02, 0.0, 0.08, 0, kDark, SH);
    for (const yy of [yf + 0.1, yb - 0.08]) rod('scale.post', 'chrome', [x1 - 0.05, yy, 0.08], [x1 - 0.05, yy, 1.12], 0.012, kS, { n: N(8, 4) });
    box('scale.deck', 'stainless', xk + 0.02, x1, yf + 0.06, yb - 0.02, 0.72, 0.74, 0.003, kS);
    if (hi) for (const yy of [yf + 0.1, yb - 0.08]) rod('scale.rack', 'chrome', [xk + 0.05, yy, 1.12], [x1 - 0.05, yy, 1.12], 0.008, kS, { n: 6 });
    box('rack', 'plastic', xk + 0.08, x1 - 0.08, yf + 0.12, yb - 0.1, 0.74, 1.1, 0, kBag, SH);
    laneLight(x0 + 0.06, yb - 0.06, zT);
    if (hi) {
      // what the screen shows, the card reader's keys, the bank-note and coin slots, the locked door, the number on its pole
      const sd = (s.colors.seed | 0) >>> 0, FS = F.screens, yk = yf + 0.04; FS.put(m, 'screen.show', 'app', 0, x0 + 0.235, xk - 0.235, zT + 0.275, zT + 0.585, yb - 0.104, -1, { fit: true });
      box('reader.screen', 'glass', xk - 0.165, xk - 0.055, yf + 0.0165, yf + 0.021, zT + 0.105, zT + 0.145, 0, lin(0x8ac8a0), SH); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box('reader.key', 'plastic', xk - 0.155 + c * 0.034, xk - 0.133 + c * 0.034, yf + 0.0165, yf + 0.021, zT + 0.025 + r * 0.025, zT + 0.041 + r * 0.025, 0, lin(0xd8dadc), SH);
      F.rim((a, b, c, d) => box('kiosk.door', bMat, a, b, yk - 0.004, yk + 0.002, c, d, 0, kB.map((v) => v * 0.6), SH), x0 + 0.06, xk - 0.06, 0.13, 0.58, 0.008); lathe('kiosk.lock', 'chrome', [xk - 0.11, yk + 0.001, 0.36], [0, -1, 0], [[0, 0.014], [0.006, 0.012]], 12, kS);
      for (const [a, w, k] of [[x0 + 0.1, 0.16, 0x40e070], [x0 + 0.42, 0.1, 0xf0c040]]) { box('kiosk.slot', 'plastic', a, a + w, yk - 0.012, yk + 0.002, 0.7, 0.79, 0.004, kDark); box('kiosk.slot.lit', 'bulb', a + 0.02, a + w - 0.02, yk - 0.0155, yk - 0.0115, 0.742, 0.75, 0, lin(k), SH); }
      F.words(m, 'kiosk.words', 'plastic', 'SELF CHECKOUT', (x0 + xk) / 2, 0.625, 0.05, yk - 0.003, yk + 0.001, Math.max(...kB) > 0.4 ? lin(0x1c5aa8) : lin(0xf4f0e4));
      const lx = x0 + 0.06, y = yb - 0.082, y2 = yb - 0.096; box('lamp.sign', 'plastic', lx - 0.05, lx + 0.13, y2, y, H - 0.5, H - 0.3, 0.004, lin(0x1c5aa8)); F.words(m, 'lamp.words', 'plastic', String(1 + (sd % 8)), lx + 0.04, H - 0.465, 0.13, y2 - 0.003, y2 + 0.001, lin(0xf8f8f4));
      F.words(m, 'bag.words', 'plastic', 'THANKS', (xk + x1) / 2, 0.9, 0.06, yf + 0.117, yf + 0.1205, lin(0xc82a2a), { wide: x1 - xk - 0.24 });
    }
    probes.push({ name: 'height', x: (x0 + xk) / 2, y: 0, range: [0.85, 0.965] });
    return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
  }
})();
