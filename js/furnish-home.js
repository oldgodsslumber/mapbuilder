// Home furniture for the catalog (INTERIORS_GUIDE.md 4, "Homes"). Two families:
// `homekitchen`: a home's kitchen, run by run: base cabinets (doors or a drawer stack) under their
//   countertop, the sink base (its bowl and faucet), the freestanding range (four burners on grates,
//   the oven door), the fridge (french doors, a top freezer or side by side), the dishwasher under its
//   run of countertop, wall cabinets (hung at 1.37 m, 54 in), the chimney hood over the range, and the
//   island (cabinets on its working side, the countertop overhanging the other for stools). US sizes:
//   counters 0.91 m high (36 in), 0.635 m deep with the top's overhang; cabinets in 3 in steps.
// `homegoods`: the living room's and the entry's case goods: the media console under the TV, the
//   sideboard, the end table, the floor lamp, the rug, Japan's shoe cabinet (getabako) by the genkan.
// Front toward -y (the room), back toward +y (the wall). Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;

  // ---- the kitchen -----------------------------------------------------------------------------
  const HK = {
    base: { w: [0.3, 1.22], d: [0.635, 0.635], h: [0.91, 0.91] },
    sink: { w: [0.76, 0.91], d: [0.635, 0.635], h: [0.91, 0.91] },
    range: { w: [0.76, 0.76], d: [0.66, 0.7], h: [0.91, 0.91] },
    fridge: { w: [0.76, 0.91], d: [0.74, 0.78], h: [1.7, 1.78] },
    dishwasher: { w: [0.61, 0.61], d: [0.635, 0.635], h: [0.91, 0.91] },
    upper: { w: [0.3, 1.22], d: [0.33, 0.33], h: [0.76, 0.76] },
    hood: { w: [0.76, 0.76], d: [0.5, 0.5], h: [0.9, 0.9] },
    island: { w: [1.2, 2.4], d: [0.96, 1.07], h: [0.91, 0.91] },
  };
  const FINISH = { white: 0xf2f0ea, gray: 0x9a9c98, navy: 0x2a3550, sage: 0x8a9a7e, wood: null };
  const APPL = { stainless: 0xc8ccce, white: 0xf0f0ee, black: 0x26272a };
  const TOPK = { granite: 0x4a4440, quartz: 0xeeece6, marble: 0xf0eeea, laminate: 0xd8d2c4, 'butcher-block': 0xb98a52 };
  const TOPM = { granite: 'granite', quartz: 'marble', marble: 'marble', laminate: 'plastic', 'butcher-block': 'maple' };
  const CAB = ['base', 'sink', 'upper', 'island'];

  F.family({
    id: 'homekitchen', name: 'Home kitchen', kind: 'equipment',
    budget: (s) => ({ l0: 9000, l1: 900 }),
    slots: {
      kind: Object.keys(HK),
      front: ['doors', 'drawers'],
      door: ['shaker', 'slab'],
      finish: Object.keys(FINISH),
      // (the wood finish's stain: one for the whole kitchen)
      stain: ['natural', 'honey', 'whiteoak', 'walnut', 'cherry'],
      top: Object.keys(TOPK),
      appliance: Object.keys(APPL),
      fridge: ['french', 'top', 'side'],
    },
    dims: { w: (s) => HK[s.kind].w, d: (s) => HK[s.kind].d, h: (s) => HK[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('front') && s.front === 'drawers' && s.kind !== 'base') out.push('a drawer stack is a base cabinet');
      return out;
    },
    bad: [{ kind: 'sink', front: 'drawers' }],
    styles: {
      home: { kind: Object.keys(HK) },
      shaker: { door: ['shaker'], finish: ['white', 'gray', 'navy', 'sage'], top: ['quartz', 'marble', 'granite', 'butcher-block'] },
      builder: { door: ['slab', 'shaker'], finish: ['white', 'wood'], top: ['laminate', 'granite'], appliance: ['white', 'stainless', 'black'] },
      jp: { door: ['slab'], finish: ['white', 'wood', 'gray'], top: ['quartz', 'laminate'], appliance: ['white', 'stainless'], fridge: ['french', 'top'] },
    },
    palette(s, r) {
      const wood = F.STAIN[s.stain];
      return { cab: s.finish === 'wood' ? wood : FINISH[s.finish], top: TOPK[s.top], appl: APPL[s.appliance], pull: pick([0xd8dadc, 0x2a2a2a, 0xc9a14a], r) };
    },
    details(s) {
      return { base: ['carcass', 'kick', 'top', s.front === 'drawers' ? 'drawer' : 'door'], sink: ['carcass', 'top', 'bowl', 'faucet', 'door'], range: ['body', 'oven', 'grate', 'burner', 'knob'], fridge: ['body', 'door', 'handle'], dishwasher: ['panel', 'top', 'kick'], upper: ['carcass', 'door'], hood: ['canopy', 'chimney'], island: ['carcass', 'top', 'door'] }[s.kind];
    },
    build: (s, lod, m) => buildKitchen(s, lod, m),
  });

  function buildKitchen(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, knob, openBox, barPull } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(s.colors.cab), cMat = s.finish === 'wood' ? 'oak' : 'gloss', kT = lin(s.colors.top), tMat = TOPM[s.top], kA = lin(s.colors.appl), aMat = s.appliance === 'stainless' ? 'stainless' : 'gloss';
    const kP = lin(s.colors.pull), kDark = lin(0x1e1e20), kGlass = lin(0x2a3034), probes = [];
    // a bar pull (L1: one slab from the face out to the bar, the posts and bar in one)
    const pull = (name, p0, p1, so, r, rp, k, mat) => {
      if (hi) { barPull(name, p0, p1, so, r, rp, k, mat); return; }
      const a = [Math.min(p0[0], p1[0]) - r, Math.min(p0[1], p1[1]) - r, Math.min(p0[2], p1[2]) - r], b = [Math.max(p0[0], p1[0]) + r, Math.max(p0[1], p1[1]) + so[1], Math.max(p0[2], p1[2]) + r];
      box(name, mat || 'chrome', a[0], b[0], a[1], b[1], a[2], b[2], 0, k, SHARP);
    };
    const KICK = 0.1, TT = 0.03, zC = H - TT; // (toe kick height, the countertop's thickness, the carcass's top)
    // a door or a drawer front (x a..b, z c..d) on the face at y, its rail-and-stile frame when shaker,
    // its pull (a bar: across for a drawer, upright for a door at hx, the hinge side away)
    const front = (name, a, b, c, d, y, drawer, hx) => {
      const t = 0.019;
      box(name, cMat, a, b, y - t, y, c, d, N(0.002, 0), kC);
      if (s.door === 'shaker' && hi && b - a > 0.2 && d - c > 0.12) {
        const f = Math.min(0.06, (b - a) * 0.18);
        box(name + '.rail', cMat, a + 0.003, b - 0.003, y - t - 0.006, y - t, d - f, d - 0.003, 0.002, kC);
        box(name + '.rail', cMat, a + 0.003, b - 0.003, y - t - 0.006, y - t, c + 0.003, c + f, 0.002, kC);
        box(name + '.stile', cMat, a + 0.003, a + f, y - t - 0.006, y - t, c + f, d - f, 0.002, kC);
        box(name + '.stile', cMat, b - f, b - 0.003, y - t - 0.006, y - t, c + f, d - f, 0.002, kC);
      }
      // (a framed front: a drawer's pull on its panel, a door's on its stile)
      const framed = s.door === 'shaker' && hi && b - a > 0.2 && d - c > 0.12, f = Math.min(0.06, (b - a) * 0.18);
      if (drawer) { const cx = (a + b) / 2, hw = Math.min(0.1, (b - a) * 0.3), z = (c + d) / 2, yP = y - t; pull(name + '.pull', [cx - hw, yP - 0.03, z], [cx + hw, yP - 0.03, z], [0, 0.03, 0], 0.006, 0.005, kP); }
      else {
        const z0 = drawer === null ? c + 0.08 : d - 0.16, yP = y - t - (framed ? 0.006 : 0), px = framed ? (hx > (a + b) / 2 ? b - f / 2 : a + f / 2) : hx;
        pull(name + '.pull', [px, yP - 0.03, z0], [px, yP - 0.03, z0 + 0.1], [0, 0.03, 0], 0.006, 0.005, kP);
      }
    };
    // a cabinet run's doors over x a..b, z c..d on the face y: one door to 0.6 m wide, else a pair
    const doors = (name, a, b, c, d, y, up) => {
      const n = b - a > 0.62 ? 2 : 1, gw = (b - a - 0.003 * (n + 1)) / n;
      for (let i = 0; i < n; i++) {
        const da = a + 0.003 + i * (gw + 0.003), db = da + gw, hx = n === 2 ? (i === 0 ? db - 0.04 : da + 0.04) : db - 0.04;
        front(name + '.' + i, da, db, c, d, y, up ? null : false, hx);
      }
    };
    // the base carcass: its box from the kick up, the kick set back, the countertop over it
    const carcass = (cy0, cy1, ty0, ty1) => {
      box('carcass', cMat, x0, x1, cy0, cy1, KICK, zC, N(0.002, 0), kC);
      box('kick', cMat, x0 + 0.004, x1 - 0.004, cy0 + 0.07, cy1 - 0.004, 0, KICK, 0, kDark, SHARP);
    };
    const top = (ty0, ty1) => box('top', tMat, x0, x1, ty0, ty1, zC, H, N(0.003, 0), kT);
    let mount = 'floor', clr = { front: 0.9, back: 0, side: 0 };
    switch (s.kind) {
      case 'base': case 'sink': {
        // the carcass 0.6 m deep under the top's 0.635, its front 0.019 behind the top's nose
        const cy0 = yf + 0.035;
        if (s.kind === 'sink') {
          // (its box open above the floor panel for the bowl: the sides and the back up to the top)
          box('carcass', cMat, x0 + 0.019, x1 - 0.019, cy0 + 0.019, yb, KICK, zC - 0.25, 0, kC, SHARP);
          box('carcass.side.l', cMat, x0, x0 + 0.019, cy0 + 0.019, yb, KICK, zC, N(0.002, 0), kC);
          box('carcass.side.r', cMat, x1 - 0.019, x1, cy0 + 0.019, yb, KICK, zC, N(0.002, 0), kC);
          box('carcass.back', cMat, x0 + 0.019, x1 - 0.019, yb - 0.019, yb, zC - 0.25, zC, 0, kC, SHARP);
          box('kick', cMat, x0 + 0.004, x1 - 0.004, cy0 + 0.089, yb - 0.004, 0, KICK, 0, kDark, SHARP);
        } else carcass(cy0 + 0.019, yb);
        if (s.kind === 'sink') {
          // the top in four pieces round the bowl's cut-out, the bowl hung under it, the faucet behind it
          const bw = Math.min(0.76, W - 0.12), bx0 = -bw / 2, bx1 = bw / 2, by0 = yf + 0.08, by1 = by0 + 0.43;
          box('top', tMat, x0, x1, yf, by0, zC, H, N(0.003, 0), kT);
          box('top.back', tMat, x0, x1, by1, yb, zC, H, N(0.003, 0), kT);
          box('top.l', tMat, x0, bx0, by0, by1, zC, H, 0, kT, SHARP);
          box('top.r', tMat, bx1, x1, by0, by1, zC, H, 0, kT, SHARP);
          openBox('bowl', 'stainless', bx0 - 0.01, bx1 + 0.01, by0 - 0.01, by1 + 0.01, zC - 0.2, zC, lin(0xd0d4d6), { t: 0.012, floorT: 0.004 }); // (its rim under the top's cut-out)
          const fy = (by1 + yb) / 2;
          T.lathe('faucet', 'chrome', [0, fy, H], [0, 0, 1], [[0, 0.025], [0.04, 0.02], [0.3, 0.014]], N(12, 6), lin(0xd8dadc));
          rod('faucet.spout', 'chrome', [0, fy, H + 0.29], [0, fy - 0.18, H + 0.29], 0.012, lin(0xd8dadc), { n: N(10, 4) });
          rod('faucet.spout', 'chrome', [0, fy - 0.18, H + 0.295], [0, fy - 0.18, H + 0.2], 0.01, lin(0xd8dadc), { n: N(10, 4) });
          doors('door', x0, x1, KICK + 0.003, zC - 0.003, cy0 + 0.019, false);
        } else {
          top(yf, yb);
          if (s.front === 'drawers') {
            // three drawers, the top one shallow
            const zs = [KICK + 0.003, KICK + 0.003 + (zC - KICK) * 0.36, KICK + 0.003 + (zC - KICK) * 0.72, zC - 0.003];
            for (let i = 0; i < 3; i++) front('drawer.' + i, x0 + 0.003, x1 - 0.003, zs[i] + (i ? 0.0015 : 0), zs[i + 1] - 0.0015, cy0 + 0.019, true);
          } else {
            // a drawer over the doors
            const zd = zC - 0.16;
            front('door.drawer', x0 + 0.003, x1 - 0.003, zd + 0.002, zC - 0.003, cy0 + 0.019, true);
            doors('door', x0, x1, KICK + 0.003, zd - 0.002, cy0 + 0.019, false);
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: [0.89, 0.93] });
        break;
      }
      case 'dishwasher': {
        // the tub behind its panel (the appliance's finish, its bar handle across the top), the kick,
        // the countertop run over it
        const cy0 = yf + 0.035 + 0.019;
        box('panel', aMat, x0 + 0.003, x1 - 0.003, cy0 - 0.019, yb, KICK, zC, N(0.004, 0), kA);
        box('kick', 'powder', x0 + 0.004, x1 - 0.004, cy0 + 0.05, yb - 0.004, 0, KICK, 0, kDark, SHARP);
        if (hi) {
          // (the buttons and the lit clock on its strip, a vent low on the door, the badge, slots in the kick, the hinge covers)
          const yp = cy0 - 0.019, yk = cy0 - 0.024; box('panel.controls', 'plastic', x0 + 0.03, x1 - 0.03, yk, yp, zC - 0.09, zC - 0.03, 0, kDark, SHARP);
          for (let i = 0; i < 6; i++) box('panel.button.' + i, 'plastic', x0 + 0.06 + i * 0.034, x0 + 0.084 + i * 0.034, yk - 0.004, yk, zC - 0.066, zC - 0.054, 0.001, lin(i === 0 ? 0xc8483a : 0xd8dadc));
          box('panel.clock', 'plastic', x1 - 0.17, x1 - 0.08, yk - 0.0035, yk, zC - 0.073, zC - 0.047, 0, lin(0x10181c), SHARP); for (let i = 0; i < 4; i++) box('panel.clock.lit', 'plastic', x1 - 0.158 + i * 0.018, x1 - 0.147 + i * 0.018, yk - 0.007, yk - 0.0035, zC - 0.068, zC - 0.052, 0, lin(0x6fd0c0), SHARP);
          for (const [a, b, c, d] of [[x0 + 0.02, x1 - 0.02, KICK + 0.012, KICK + 0.018], [x0 + 0.02, x1 - 0.02, zC - 0.22, zC - 0.216], [x0 + 0.02, x0 + 0.024, KICK + 0.018, zC - 0.22], [x1 - 0.024, x1 - 0.02, KICK + 0.018, zC - 0.22]]) box('panel.bead', aMat, a, b, yp - 0.0045, yp, c, d, 0, kA, SHARP);
          box('panel.badge', 'chrome', -0.035, 0.035, yp - 0.004, yp, zC - 0.2, zC - 0.186, 0.001, lin(0xd8dadc)); for (let i = 0; i < 7; i++) box('panel.vent', 'plastic', x0 + 0.05 + i * 0.014, x0 + 0.057 + i * 0.014, yp - 0.0036, yp, KICK + 0.05, KICK + 0.1, 0, kDark, SHARP);
          for (let i = 0; i < 9; i++) box('kick.slot', 'plastic', x0 + 0.08 + (i * (W - 0.2)) / 8, x0 + 0.12 + (i * (W - 0.2)) / 8, cy0 + 0.046, cy0 + 0.05, 0.045, 0.053, 0, lin(0x0c0c0d), SHARP);
        }
        pull('panel.handle', [x0 + 0.1, cy0 - 0.06, zC - 0.12], [x1 - 0.1, cy0 - 0.06, zC - 0.12], [0, 0.041, 0], 0.008, 0.006, lin(0xd8dadc));
        // (the countertop over it from the cabinets either side: hung over the panel's top, a hair clear)
        box('top', tMat, x0, x1, yf, yb, zC, H, N(0.003, 0), kT);
        break;
      }
      case 'range': {
        // the body, the oven door (its window, its bar handle), the cooktop: four burners on two
        // grates, the backguard with its knobs
        const yF = yf + 0.04, zO = 0.12, zT = H - 0.02;
        box('body', aMat, x0, x1, yF, yb, 0.02, zT, N(0.004, 0), kA);
        for (const [x, i] of [[x0 + 0.04, 0], [x1 - 0.04, 1]]) box('body.foot.' + i, 'rubber', x - 0.025, x + 0.025, yF + 0.03, yF + 0.08, 0, 0.02, 0, kDark, SHARP);
        box('body.foot.b', 'rubber', -0.025, 0.025, yb - 0.08, yb - 0.03, 0, 0.02, 0, kDark, SHARP);
        box('oven', aMat, x0 + 0.02, x1 - 0.02, yF - 0.03, yF, zO, zT - 0.12, N(0.004, 0), kA);
        box('oven.window', 'glass', x0 + 0.12, x1 - 0.12, yF - 0.034, yF - 0.03, zO + 0.12, zT - 0.3, 0, kGlass, SHARP);
        if (hi) {
          // (a frame round the glass, the slots the heat leaves by, a badge, the drawer's lip, a pressed line down the side)
          const yw = yF - 0.03, a = x0 + 0.12, b = x1 - 0.12, c = zO + 0.12, d = zT - 0.3; for (const [p, q, u, v] of [[a - 0.014, b + 0.014, d, d + 0.014], [a - 0.014, b + 0.014, c - 0.014, c], [a - 0.014, a, c, d], [b, b + 0.014, c, d]]) box('oven.frame', 'plastic', p, q, yw - 0.007, yw, u, v, 0.001, kDark);
          for (let i = 0; i < 9; i++) box('body.vent', 'plastic', x0 + 0.1 + (i * (W - 0.26)) / 8, x0 + 0.16 + (i * (W - 0.26)) / 8, yF - 0.004, yF, zT - 0.06, zT - 0.052, 0, kDark, SHARP);
          box('oven.badge', 'chrome', -0.04, 0.04, yw - 0.004, yw, c - 0.07, c - 0.056, 0.001, lin(0xd8dadc)); box('drawer.lip', aMat, x0 + 0.12, x1 - 0.12, yF - 0.034, yF - 0.02, zO - 0.026, zO - 0.014, 0.002, kA);
          for (const s1 of [-1, 1]) for (const z of [0.1, zT - 0.1]) T.lathe('body.screw', 'chrome', [s1 * (W / 2 - 0.0005), yb - 0.05, z], [s1, 0, 0], [[0, 0.007], [0.004, 0.005]], 8, lin(0xb8babc));
        }
        pull('oven.handle', [x0 + 0.08, yF - 0.07, zT - 0.17], [x1 - 0.08, yF - 0.07, zT - 0.17], [0, 0.04, 0], 0.009, 0.007, lin(0xd8dadc));
        box('drawer', aMat, x0 + 0.02, x1 - 0.02, yF - 0.02, yF, 0.03, zO - 0.006, N(0.003, 0), kA);
        box('top', 'iron', x0 + 0.003, x1 - 0.003, yF + 0.003, yb - 0.08, zT, H, 0, kDark, SHARP);
        const gy = [yF + 0.03, yb - 0.1];
        for (let i = 0; i < 2; i++) {
          const ga = i === 0 ? x0 + 0.04 : 0.01, gb = i === 0 ? -0.01 : x1 - 0.04;
          if (!hi) { box('grate.' + i, 'iron', ga, gb, gy[0], gy[1], H, H + 0.03, 0, kDark, SHARP); continue; }
          // (cast bars on short feet, four fingers in over each flame, its ring and its cap under them)
          const kI = lin(0x2c2c2f), g0 = H + 0.018, g1 = H + 0.03, bar = (a, b, c, d) => box('grate.' + i, 'iron', a, b, c, d, g0, g1, 0.002, kI), gm = (ga + gb) / 2, ym = (gy[0] + gy[1]) / 2, t = 0.012;
          bar(ga, gb, gy[0], gy[0] + t); bar(ga, gb, gy[1] - t, gy[1]); bar(ga, ga + t, gy[0] + t, gy[1] - t); bar(gb - t, gb, gy[0] + t, gy[1] - t); bar(ga + t, gb - t, ym - t / 2, ym + t / 2);
          for (const [x, y] of [[ga, gy[0]], [gb - t, gy[0]], [ga, gy[1] - t], [gb - t, gy[1] - t]]) box('grate.foot.' + i, 'iron', x, x + t, y, y + t, H, g0, 0, kI, SHARP);
          for (const [yy, j, y0, y1] of [[(gy[0] + ym) / 2, 0, gy[0] + t, ym - t / 2], [(gy[1] + ym) / 2, 1, ym + t / 2, gy[1] - t]]) {
            const r = i === j ? 0.05 : 0.04; T.lathe('burner.' + i + '.' + j, 'aluminum', [gm, yy, H], [0, 0, 1], [[0, r + 0.012], [0.004, r + 0.01], [0.006, r], [0.011, r]], 16, lin(0x9a9c9e)); T.lathe('burner.cap.' + i + '.' + j, 'iron', [gm, yy, H + 0.011], [0, 0, 1], [[0, r * 0.86], [0.005, r * 0.84], [0.007, r * 0.6]], 16, lin(0x222224));
            const f = r * 0.62; bar(ga + t, gm - f, yy - t / 2, yy + t / 2); bar(gm + f, gb - t, yy - t / 2, yy + t / 2); bar(gm - t / 2, gm + t / 2, y0, yy - f); bar(gm - t / 2, gm + t / 2, yy + f, y1);
          }
        }
        box('back', aMat, x0, x1, yb - 0.08, yb, zT, H + 0.16, N(0.004, 0), kA);
        if (hi) {
          // (two knobs each side of a black panel with its clock and keys, a mark over every knob)
          const yk = yb - 0.08, zk = H + 0.08; for (let i = 0; i < 4; i++) { const x = (i < 2 ? -1 : 1) * (W / 2 - 0.08 - (i % 2 ? 0.075 : 0)); T.lathe('knob.ring.' + i, 'chrome', [x, yk, zk], [0, -1, 0], [[0, 0.025], [0.003, 0.024]], 16, lin(0xc8cacc)); knob('knob.' + i, x, yk - 0.003, zk, kDark, 0.017); box('back.mark', 'plastic', x - 0.002, x + 0.002, yk - 0.0036, yk, zk + 0.031, zk + 0.041, 0, kDark, SHARP); }
          box('back.panel', 'plastic', -W * 0.2, W * 0.2, yk - 0.005, yk, zk - 0.034, zk + 0.04, 0.001, lin(0x141518)); for (let i = 0; i < 4; i++) box('back.clock', 'plastic', -0.045 + i * 0.023, -0.031 + i * 0.023, yk - 0.0086, yk - 0.005, zk + 0.006, zk + 0.028, 0, lin(0x6fd0c0), SHARP); for (let i = 0; i < 7; i++) box('back.key', 'plastic', -W * 0.17 + i * W * 0.05, -W * 0.17 + i * W * 0.05 + 0.02, yk - 0.0086, yk - 0.005, zk - 0.022, zk - 0.012, 0, lin(0x8a8c90), SHARP);
        }
        probes.push({ name: 'height', size: 'h', value: H, range: [0.89, 0.93] });
        clr = { front: 1.0, back: 0, side: 0 };
        break;
      }
      case 'fridge': {
        // the cabinet, its doors (french: two over a freezer drawer; top: the freezer over the
        // fridge; side: two full height), each its upright bar handle
        const yF = yf + 0.06, zB = 0.03;
        box('body', aMat, x0, x1, yF, yb, zB, H, N(0.006, 0), kA);
        box('body.kick', 'plastic', x0 + 0.02, x1 - 0.02, yf + 0.01, yb - 0.02, 0, zB, 0, kDark, SHARP); // (under the doors too: they swing on it)
        const dy0 = yf, dy1 = yF, hb = (name, x, z0, z1) => pull(name, [x, dy0 - 0.04, z0], [x, dy0 - 0.04, z1], [0, 0.04, 0], 0.01, 0.008, s.appliance === 'stainless' ? lin(0xd8dadc) : kA, s.appliance === 'stainless' ? 'stainless' : 'gloss');
        const door = (name, a, b, c, d) => box(name, aMat, a, b, dy0, dy1, c, d, N(0.005, 0), kA);
        if (s.fridge === 'top') {
          const zf = H - 0.48;
          door('door.freezer', x0 + 0.004, x1 - 0.004, zf + 0.003, H - 0.004, 0);
          door('door.fresh', x0 + 0.004, x1 - 0.004, zB + 0.004, zf - 0.003);
          hb('handle.0', x1 - 0.07, zf + 0.08, H - 0.1); hb('handle.1', x1 - 0.07, zf - 0.5, zf - 0.1);
        } else if (s.fridge === 'side') {
          const xm = -W * 0.08;
          door('door.freezer', x0 + 0.004, xm - 0.003, zB + 0.004, H - 0.004);
          door('door.fresh', xm + 0.003, x1 - 0.004, zB + 0.004, H - 0.004);
          hb('handle.0', xm - 0.05, H * 0.35, H * 0.75); hb('handle.1', xm + 0.05, H * 0.35, H * 0.75);
        } else {
          const zd = 0.62;
          door('door.freezer', x0 + 0.004, x1 - 0.004, zB + 0.004, zd - 0.003);
          door('door.left', x0 + 0.004, -0.0015, zd + 0.003, H - 0.004);
          door('door.right', 0.0015, x1 - 0.004, zd + 0.003, H - 0.004);
          hb('handle.0', -0.05, zd + 0.25, zd + 0.85); hb('handle.1', 0.05, zd + 0.25, zd + 0.85);
          pull('handle.2', [x0 + 0.12, dy0 - 0.04, zd - 0.12], [x1 - 0.12, dy0 - 0.04, zd - 0.12], [0, 0.04, 0], 0.01, 0.008, s.appliance === 'stainless' ? lin(0xd8dadc) : kA, s.appliance === 'stainless' ? 'stainless' : 'gloss');
        }
        if (hi) { // (the seal's dark line behind the doors, hinge caps, a badge; an ice dispenser in a side-by-side; notes and magnets where a magnet holds)
          const put = (n, mt, a, b, c, d, t, k) => box(n, mt, a, b, dy0 - t, dy0 + (/trim/.test(n) ? 0.0015 : /screen/.test(n) ? 0.0025 : 0.0005), c, d, 0, k, SHARP), kH = lin(0xb8bcc0), seed = Math.abs(Math.round(W * 7919 + H * 104729 + D * 1299709)), q = F.rng(seed), top = s.fridge === 'top';
          box('seal', 'rubber', x0 + 0.012, x1 - 0.012, dy1 - 0.008, dy1 + 0.0065, zB + 0.012, H - 0.012, 0, kDark, SHARP);
          for (const g of top ? [-1] : [-1, 1]) box('hinge', 'plastic', g * (W / 2 - 0.06) - 0.03, g * (W / 2 - 0.06) + 0.03, dy0 + 0.012, dy1 + 0.05, H - 0.0045, H + 0.008, 0.003, aMat === 'stainless' ? kDark : kA.map((v) => v * 0.85));
          for (let i = 0; i < 5; i++) box('body.grille', 'plastic', x0 + 0.06, x1 - 0.06, yf + 0.007, yf + 0.0105, 0.004 + i * 0.005, 0.0065 + i * 0.005, 0, lin(0x4a4c50), SHARP);
          const bz = top ? H - 0.045 : H - 0.06; put('badge', 'chrome', x0 + 0.05, x0 + 0.13, bz - 0.008, bz + 0.008, 0.003, kH);
          if (s.fridge === 'side') { const a = x0 + 0.06, b = -W * 0.08 - 0.08, c = H * 0.5, d = c + 0.32; if (b - a > 0.1) { put('dispenser', 'gloss', a, b, c, d, 0.004, kDark); put('dispenser', 'plastic', a + 0.012, b - 0.012, c + 0.016, d - 0.09, 0.0055, lin(0x0e0e10)); F.rim((u, v, e, f) => put('dispenser.trim', 'chrome', u, v, e, f, 0.008, kH), a - 0.004, b + 0.004, c - 0.004, d + 0.004, 0.008); put('dispenser.screen', 'screen', a + 0.02, b - 0.02, d - 0.07, d - 0.03, 0.0065, lin(0x1a4a6a)); box('dispenser.lever', 'plastic', (a + b) / 2 - 0.015, (a + b) / 2 + 0.015, dy0 - 0.018, dy0 - 0.005, c + 0.12, c + 0.17, 0.004, lin(0x8a8e92)); box('dispenser.tray', 'plastic', a + 0.016, b - 0.016, dy0 - 0.028, dy0 - 0.005, c + 0.014, c + 0.024, 0.002, lin(0x4a4c50)); } }
          else if (aMat !== 'stainless') { const n = 2 + Math.floor(q() * 4), zf = top ? H - 0.52 : 1.0; for (let i = 0; i < n; i++) { const w = 0.07 + q() * 0.07, h = 0.08 + q() * 0.08, x = x0 + 0.08 + (i / n) * (W - 0.28) + q() * 0.02, z = (top ? zf - 0.12 : 1.35) - q() * 0.22, kP = lin([0xf4f0e4, 0xf6e27a, 0xf0b8c0, 0xbcd8ec, 0xf8f8f4][(q() * 5) | 0]), t = 0.0032; put('note', 'paper', x, x + w, z - h, z, t, kP); if (i % 2) put('note', 'paper', x + 0.01, x + w - 0.01, z - h * 0.62, z - 0.018, t + 0.0032, lin([0x5a8ab0, 0x6a9a5a, 0xc87a4a, 0x8a6aa0][(q() * 4) | 0])); else for (let j = 0; j < 3; j++) put('note', 'paper', x + 0.012, x + w - 0.014 - j * 0.008, z - 0.034 - j * 0.014, z - 0.031 - j * 0.014, t + 0.0032, lin(0x3a4a6a)); T.lathe('magnet', 'gloss', [x + w / 2, dy0 - t + 0.0005, z - 0.008], [0, -1, 0], [[0, 0.011], [0.006, 0.01], [0.008, 0.006]], 12, lin([0xc83a2a, 0x2a6aa8, 0x3a9a4a, 0x2a2a2c, 0xe8a82a][(q() * 5) | 0])); } }
        }
        clr = { front: 1.0, back: 0, side: 0 };
        break;
      }
      case 'upper': {
        // hung on the wall: the box, its doors (pulls low, at the doors' foot)
        box('carcass', cMat, x0, x1, yf + 0.019, yb, 0, H, N(0.002, 0), kC, F.WALL);
        doors('door', x0, x1, 0.003, H - 0.003, yf + 0.019, true);
        mount = 'wall'; clr = { front: 0, back: 0, side: 0 };
        break;
      }
      case 'hood': {
        // the canopy (a shallow box, its filter under it) and the chimney up the wall to the top
        const zc = 0.22;
        box('canopy', 'stainless', x0, x1, yf, yb, 0, zc, N(0.006, 0), lin(0xd0d4d6));
        if (hi) box('canopy.filter', 'perforated', x0 + 0.05, x1 - 0.05, yf + 0.06, yb - 0.08, -0.004, 0, 0, lin(0x8a8c8e), SHARP);
        if (hi) { // (a lip along its foot, keys and a clock, two lamps under it, a collar and a sleeve seam on the chimney, grease filters' bars)
          const kS = lin(0xb4b8bc), kK = lin(0x2a2c30); for (const z of [0.012, 0.196]) box('canopy.lip', 'stainless', x0 + 0.006, x1 - 0.006, yf - 0.0045, yf + 0.0005, z, z + 0.012, 0.001, kS);
          box('canopy.panel', 'gloss', -0.15, 0.15, yf - 0.004, yf + 0.0005, 0.085, 0.135, 0.001, kK, SHARP); for (let i = 0; i < 4; i++) box('canopy.key', 'chrome', (i < 2 ? -0.135 : 0.075) + (i % 2) * 0.034, (i < 2 ? -0.135 : 0.075) + (i % 2) * 0.034 + 0.024, yf - 0.0074, yf - 0.0036, 0.1, 0.12, 0.001, kS, SHARP); F.words(m, 'canopy.clock', 'lamp', '6.45', 0, 0.099, 0.022, yf - 0.0078, yf - 0.0036, lin(0x8ad8f0));
          for (const e of [-1, 1]) box('canopy.lamp', 'lamp', e * 0.24 - 0.035, e * 0.24 + 0.035, yf + 0.018, yf + 0.046, -0.0045, 0.0005, 0, lin(0xfff0d0), SHARP); for (let i = 0; i < 3; i++) { const w = (x1 - x0 - 0.1) / 3; box('canopy.bar', 'chrome', x0 + 0.05 + (i + 0.5) * w - 0.03, x0 + 0.05 + (i + 0.5) * w + 0.03, yf + 0.09, yf + 0.102, -0.0085, -0.0035, 0.001, kS, SHARP); }
          box('chimney', 'stainless', -0.156, 0.156, yb - 0.266, yb - 0.002, zc - 0.0005, zc + 0.02, 0.002, kS); box('chimney', 'stainless', -0.1535, 0.1535, yb - 0.2635, yb - 0.002, zc + (H - zc) * 0.55, zc + (H - zc) * 0.55 + 0.006, 0, kS, SHARP); for (let i = 0; i < 5; i++) box('chimney.slot', 'iron', -0.09, 0.09, yb - 0.2636, yb - 0.2596, H - 0.13 + i * 0.018, H - 0.122 + i * 0.018, 0, kK, SHARP);
        }
        box('chimney', 'stainless', -0.15, 0.15, yb - 0.26, yb, zc, H, N(0.004, 0), lin(0xd0d4d6), F.WALL);
        mount = 'wall'; clr = { front: 0, back: 0, side: 0 };
        break;
      }
      case 'island': {
        // cabinets on the working side (-y), a back panel on the seating side, the top over both
        // with its overhang (0.3 m) over the stools' knees
        const cy0 = yf + 0.035 + 0.019, cy1 = yb - 0.3;
        box('carcass', cMat, x0 + 0.02, x1 - 0.02, cy0, cy1, KICK, zC, N(0.002, 0), kC);
        box('kick', cMat, x0 + 0.024, x1 - 0.024, cy0 + 0.07, cy1 - 0.07, 0, KICK, 0, kDark, SHARP);
        box('carcass.back', cMat, x0 + 0.02, x1 - 0.02, cy1, cy1 + 0.019, KICK - 0.004, zC, N(0.002, 0), kC);
        box('top', tMat, x0, x1, yf, yb, zC, H, N(0.003, 0), kT);
        // (corbels under the overhang, every 0.9 m or so)
        const nc = Math.max(2, Math.ceil(W / 0.9) + 1);
        for (let i = 0; i < nc; i++) {
          const x = x0 + 0.1 + ((W - 0.2) * i) / (nc - 1), y = cy1 + 0.019; if (!hi) { box('top.corbel.' + i, cMat, x - 0.025, x + 0.025, y, y + 0.18, zC - 0.2, zC, 0, kC, SHARP); continue; }
          // (a bracket, drawn in under itself in steps to a curve, on a plate)
          const n = 7, yo = y + 0.028; box('top.corbel.plate.' + i, cMat, x - 0.036, x + 0.036, y, yo, zC - 0.25, zC, 0.003, kC); for (let j = 0; j < n; j++) { const a = j / n, e = 0.152 * (1 - Math.pow(a, 1.6)); box('top.corbel.' + i, cMat, x - 0.024, x + 0.024, yo, yo + Math.max(0.012, e), zC - 0.21 * (j + 1) / n, zC - 0.21 * a, j ? 0 : 0.002, kC, j ? SHARP : undefined); }
        }
        if (hi) {
          // (the seating side in framed panels between the brackets, and one on each end; a plug in the end; a skirting over the kick)
          const fr = (put, a, b, c, d, w = 0.055) => { put(a, b, d - w, d); put(a, b, c, c + w); put(a, a + w, c + w, d - w); put(b - w, b, c + w, d - w); }, y = cy1 + 0.019, zp0 = KICK + 0.085, zp1 = zC - 0.265;
          for (let i = 0; i + 1 < nc; i++) { const a = x0 + 0.1 + ((W - 0.2) * i) / (nc - 1), b = x0 + 0.1 + ((W - 0.2) * (i + 1)) / (nc - 1); fr((p, q, u, v) => box('carcass.panel', cMat, p, q, y, y + 0.009, u, v, 0.0015, kC), a + 0.02 - (i ? 0 : 0.06), b - 0.02 + (i + 2 < nc ? 0 : 0.06), zp0, zp1); }
          box('carcass.skirt', cMat, x0 + 0.02, x1 - 0.02, y, y + 0.012, KICK, KICK + 0.075, 0.002, kC);
          for (const g of [-1, 1]) { const xe = g * (W / 2 - 0.02); fr((p, q, u, v) => box('carcass.end', cMat, Math.min(xe, xe + g * 0.009), Math.max(xe, xe + g * 0.009), p, q, u, v, 0.0015, kC), cy0 + 0.004, cy1 - 0.004, KICK + 0.004, zC - 0.03, 0.065); }
          const xo = W / 2 - 0.02, yo = (cy0 + cy1) / 2; box('carcass.outlet', 'plastic', xo, xo + 0.006, yo - 0.036, yo + 0.036, zC - 0.24, zC - 0.125, 0.001, lin(0xf2f0ea)); for (const z of [zC - 0.207, zC - 0.158]) { box('carcass.outlet.face', 'plastic', xo + 0.006, xo + 0.0095, yo - 0.017, yo + 0.017, z - 0.014, z + 0.014, 0.0005, lin(0xe2e0da)); for (const e of [-0.007, 0.007]) box('carcass.outlet.slot', 'plastic', xo + 0.0095, xo + 0.013, yo + e - 0.0017, yo + e + 0.0017, z - 0.004, z + 0.006, 0, kDark, SHARP); }
        }
        const nb = Math.max(1, Math.round((W - 0.04) / 0.76)), bw = (W - 0.04) / nb;
        for (let i = 0; i < nb; i++) {
          const a = x0 + 0.02 + i * bw, b = a + bw, zd = zC - 0.16;
          front('drawer.' + i, a + 0.003, b - 0.003, zd + 0.002, zC - 0.003, cy0, true);
          doors('door.' + i, a, b, KICK + 0.003, zd - 0.002, cy0, false);
        }
        probes.push({ name: 'height', size: 'h', value: H, range: [0.89, 0.93] });
        clr = { front: 1.0, back: 0.9, side: 0 };
        break;
      }
    }
    return { probes, surfaces: [], mount, clearance: clr, ...(mount === 'wall' ? { wall: true } : {}) };
  }

  // ---- the living room's and the entry's case goods --------------------------------------------
  const HG = {
    media: { w: [1.4, 2.0], d: [0.4, 0.45], h: [0.5, 0.6] },
    sideboard: { w: [1.2, 1.8], d: [0.42, 0.48], h: [0.76, 0.86] },
    endtable: { w: [0.45, 0.56], d: [0.45, 0.56], h: [0.56, 0.62] },
    floorlamp: { w: [0.38, 0.45], d: [0.38, 0.45], h: [1.5, 1.65] },
    rug: { w: [1.6, 2.7], d: [1.2, 1.8], h: [0.012, 0.012] },
    shoes: { w: [0.8, 1.2], d: [0.35, 0.38], h: [0.9, 1.0] },
  };
  const RUG = [0x8a3a2a, 0x2a3550, 0xc8b8a0, 0x5a6a5a, 0x9a8a78, 0x3a3a3c, 0xb89a6a];
  const SHADE = [0xf2ece0, 0xe8e0d0, 0xf6f4ee];

  F.family({
    id: 'homegoods', name: 'Home case goods', kind: 'storage',
    budget: (s) => ({ l0: 6000, l1: 400 }),
    slots: {
      kind: Object.keys(HG),
      wood: ['oak', 'walnut', 'white', 'black'],
    },
    dims: { w: (s) => HG[s.kind].w, d: (s) => HG[s.kind].d, h: (s) => HG[s.kind].h },
    styles: {
      home: { kind: ['media', 'sideboard', 'endtable', 'floorlamp', 'rug'] },
      genkan: { kind: ['shoes'], wood: ['oak', 'white'] },
    },
    palette(s, r) {
      const W0 = { oak: F.STAIN[pick(['natural', 'honey', 'whiteoak'], r)], walnut: F.STAIN.walnut, white: 0xf0eee8, black: 0x2a2a2c };
      return { wood: W0[s.wood], rug: pick(RUG, r), rug2: pick(RUG, r), shade: pick(SHADE, r) };
    },
    details(s) {
      return { media: ['case', 'door', 'leg'], sideboard: ['case', 'door', 'leg'], endtable: ['top', 'leg'], floorlamp: ['base', 'pole', 'shade'], rug: ['rug'], shoes: ['case', 'door'] }[s.kind];
    },
    build: (s, lod, m) => buildGoods(s, lod, m),
  });

  function buildGoods(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const painted = s.wood === 'white' || s.wood === 'black', mat = painted ? 'gloss' : s.wood === 'walnut' ? 'walnut' : 'oak', kW = lin(s.colors.wood), kM = lin(0x2a2a2c);
    let floor = false, clr = { front: 0.6, back: 0, side: 0 };
    // a case on legs (or a plinth): its box, doors across its front with small knobs
    // (four ways, by the piece: framed doors; reeded ones; a row of drawers over the doors; woven cane in a frame, on turned legs)
    const caseGoods = (zL, nDoors, legs) => {
      if (hi) {
        const way = (Math.round(W * 1000) + Math.round(D * 1000)) % 4, kD = kW.map((v) => v * 0.8), kBr = lin(0xc9a14a), zt = H - 0.026, y0 = yf + 0.026, dz = way === 2 ? Math.min(0.13, (zt - zL) * 0.32) : 0;
        box('case.top', mat, x0, x1, yf, yb, zt, H, 0.005, kW); box('case', mat, x0 + 0.01, x1 - 0.01, y0, yb - 0.004, zL, zt + 0.0005, 0.003, kW);
        const gw = (W - 0.02 - 0.005 * (nDoors + 1)) / nDoors, put = (n, mt, a, b, c, d, t, k) => box(n, mt, a, b, yf + 0.008 - t, yf + (/bead|cane/.test(n) ? 0.0095 : 0.0085), c, d, 0, k, SHARP);
        const kn = (n, x, z) => T.lathe(n, 'brass', [x, yf + 0.0105, z], [0, -1, 0], [[0, 0.009], [0.004, 0.006], [0.014, 0.006], [0.018, 0.0115], [0.026, 0.0115], [0.029, 0.006]], 12, kBr);
        for (let i = 0; i < nDoors; i++) {
          const a = x0 + 0.015 + i * (gw + 0.005), b = a + gw, z0 = zL + 0.01, z1 = zt - 0.008 - (dz ? dz + 0.005 : 0), nm = 'door.' + i;
          box(nm, mat, a, b, yf + 0.008, y0 + 0.0005, z0, z1, 0.002, kW); if (dz) { box('drawer.' + i, mat, a, b, yf + 0.008, y0 + 0.0005, z1 + 0.005, zt - 0.008, 0.002, kW); kn('drawer.' + i + '.pull', (a + b) / 2, z1 + dz / 2); }
          if (way === 1) { const n = Math.max(6, Math.round(gw / 0.026)), w = (gw - 0.012) / n; for (let j = 0; j < n; j++) put(nm + '.reed', mat, a + 0.006 + j * w + w * 0.16, a + 0.006 + (j + 1) * w - w * 0.16, z0 + 0.006, z1 - 0.006, 0.006, kW); }
          else { F.rim((u, v, c, d) => put(nm + '.frame', mat, u, v, c, d, 0.007, kW), a + 0.001, b - 0.001, z0 + 0.001, z1 - 0.001, 0.045); if (way === 3) { put(nm + '.cane', 'rattan', a + 0.044, b - 0.044, z0 + 0.044, z1 - 0.044, 0.003, lin(0xd8b888)); } else F.rim((u, v, c, d) => put(nm + '.bead', mat, u, v, c, d, 0.004, kD), a + 0.0455, b - 0.0455, z0 + 0.0455, z1 - 0.0455, 0.006); }
          kn(nm + '.pull', i % 2 ? a + 0.024 : b - 0.024, zL + (z1 - zL) * 0.62);
        }
        const kL = painted ? kM : kW, lm = mat === 'gloss' ? 'powder' : mat;
        if (legs) { for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05)) way === 3 ? T.lathe('leg.' + i, lm, [x, y, 0], [0, 0, 1], [[0, 0.011], [zL * 0.85, 0.02], [zL + 0.0005, 0.024]], 12, kL) : box('leg.' + i, lm, x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, zL + 0.0005, 0.004, kL); if (way !== 3) for (const y of [yf + 0.07, yb - 0.05]) box('leg.rail', lm, x0 + 0.06, x1 - 0.06, y - 0.009, y + 0.009, zL - 0.03, zL + 0.0005, 0.002, kL); }
        else box('leg', mat, x0 + 0.04, x1 - 0.04, yf + 0.06, yb - 0.04, 0, zL, 0, kM, SHARP);
        return;
      }
      box('case', mat, x0, x1, yf + 0.02, yb, zL, H, N(0.004, 0), kW);
      const gw = (W - 0.006 * (nDoors + 1)) / nDoors;
      for (let i = 0; i < nDoors; i++) {
        const a = x0 + 0.006 + i * (gw + 0.006);
        box('door.' + i, mat, a, a + gw, yf, yf + 0.02, zL + 0.012, H - 0.012, N(0.003, 0), kW);
        rod('door.' + i + '.pull', 'brass', [i % 2 ? a + 0.04 : a + gw - 0.04, yf, zL + (H - zL) * 0.6], [i % 2 ? a + 0.04 : a + gw - 0.04, yf - 0.025, zL + (H - zL) * 0.6], 0.007, lin(0xc9a14a), { n: N(8, 4) });
      }
      if (legs) for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05)) box('leg.' + i, mat === 'gloss' ? 'powder' : mat, x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, zL, N(0.004, 0), painted ? kM : kW);
      else box('leg', mat, x0 + 0.04, x1 - 0.04, yf + 0.06, yb - 0.04, 0, zL, 0, kM, SHARP);
    };
    switch (s.kind) {
      case 'media': caseGoods(0.14, W > 1.6 ? 4 : 3, true); clr = { front: 2.0, back: 0, side: 0 }; break;
      case 'sideboard': caseGoods(0.16, W > 1.5 ? 4 : 3, true); break;
      case 'shoes': caseGoods(0.06, W > 1.0 ? 3 : 2, false); break;
      case 'endtable': {
        box('top', mat, x0, x1, yf, yb, H - 0.03, H, N(0.004, 0), kW);
        box('shelf', mat, x0 + 0.041, x1 - 0.041, yf + 0.03, yb - 0.03, 0.16, 0.18, N(0.003, 0), kW);
        for (const [x, y, i] of T.corners(x0 + 0.025, x1 - 0.025, yf + 0.025, yb - 0.025)) box('leg.' + i, mat, x - 0.016, x + 0.016, y - 0.016, y + 0.016, 0, H - 0.03, N(0.004, 0), kW);
        clr = { front: 0, back: 0, side: 0 };
        break;
      }
      case 'floorlamp': {
        const r = Math.min(W, D) / 2;
        T.lathe('base', 'iron', [0, 0, 0], [0, 0, 1], [[0, r * 0.62], [0.008, r * 0.62], [0.016, r * 0.6], [0.025, r * 0.5]], N(24, 8), kM);
        rod('pole', 'brass', [0, 0, 0.025], [0, 0, H - 0.32], 0.011, lin(0xc9a14a), { n: N(10, 4) });
        T.lathe('shade', 'paper', [0, 0, H - 0.32], [0, 0, 1], [[0, r * 0.98], [0.08, r * 0.91], [0.16, r * 0.84], [0.24, r * 0.77], [0.32, r * 0.7]], N(28, 8), lin(s.colors.shade));
        clr = { front: 0, back: 0, side: 0 };
        break;
      }
      case 'rug': {
        // (its border and the field inside it; L1 one slab)
        box('rug', 'fabric', x0, x1, yf, yb, 0, hi ? H * 0.6 : H, 0, lin(s.colors.rug), SHARP);
        if (hi) box('rug.field', 'fabric', x0 + 0.15, x1 - 0.15, yf + 0.15, yb - 0.15, H * 0.6, H, 0, lin(s.colors.rug2), SHARP);
        floor = true; clr = { front: 0, back: 0, side: 0 };
        break;
      }
    }
    return { probes: [], surfaces: s.kind === 'endtable' || s.kind === 'media' || s.kind === 'sideboard' ? [{ z: H, rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05] }] : [], mount: 'floor', clearance: clr, ...(floor ? { floor: true } : {}) };
  }
})();
