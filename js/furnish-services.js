// Building services for the furniture catalog (INTERIORS_GUIDE.md 1.8, FURNITURE_GUIDE.md 6.40):
// family `services`, what a working commercial room has on its ceiling and walls besides its lights.
//   HVAC: the 2x2 lay-in 4-way supply diffuser (louvered cones or a plaque face), the return grille
//   (perforated or bar), the linear slot diffuser, the round diffuser of a plaster ceiling, an exposed
//   spiral duct run with its drops and round diffusers, Japan's 4-way ceiling cassette, the restroom's
//   exhaust fan grille, the wall thermostat (US) or the air conditioner's wall controller (Japan).
//   (Japan's wall split unit is js/furnish-wallkit.js `ac`.)
//   Electrical: the panel bank: a panelboard with sub-panels, the wireway gutter over them, conduits up
//   the wall to the ceiling, a fused disconnect beside.
//   Life safety: the pendent (or concealed) sprinkler head, the smoke or heat detector, the emergency
//   light (US twin-head wall unit, Japan's round ceiling one), the manual pull station, the
//   horn/strobe, the class K extinguisher of a kitchen.
// Frames: a ceiling kind hangs from the plane z = h (its mounting part marked `wall`, its lowest point
// z = 0, placed at z = H - h); a wall kind has its back on the plane y = d/2 and its bottom at z = 0,
// placed at its mounting height; the panel bank stands on the floor, its conduits up to z = h (the
// room's ceiling height). Loads after js/furnish-utility.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin, rbox, unit } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;
  const WS = { as: { wall: true, sharp: true } };

  // (kinds whose footprint is square: d follows w)
  const SQUARE = ['diffuser', 'round', 'cassette', 'exhaust', 'sprinkler', 'detector'];
  const SK = {
    diffuser: { w: [0.59, 0.61], h: [0.035, 0.05] },
    return: { w: [0.59, 0.61], d: [0.59, 1.22], h: [0.015, 0.03] },
    slot: { w: [1.2, 2.4], d: [0.08, 0.16], h: [0.015, 0.025] },
    round: { w: [0.3, 0.5], h: [0.04, 0.07] },
    duct: { w: [1.8, 6.0], d: [0.3, 0.55], h: (s) => [s.d + 0.25, s.d + 0.6] },
    cassette: { w: [0.62, 0.95], h: [0.025, 0.04] },
    exhaust: { w: [0.22, 0.36], h: [0.015, 0.03] },
    sprinkler: { w: (s) => (s.head === 'concealed' ? [0.065, 0.085] : [0.05, 0.07]), h: (s) => (s.head === 'concealed' ? [0.008, 0.014] : [0.05, 0.08]) },
    detector: { w: (s) => (s.sense === 'heat' ? [0.08, 0.11] : [0.1, 0.15]), h: (s) => (s.sense === 'heat' ? [0.035, 0.05] : [0.04, 0.06]) },
    emergency: { w: (s) => (s.em === 'round' ? [0.1, 0.16] : [0.3, 0.38]), d: (s) => (s.em === 'round' ? [s.w, s.w] : [0.08, 0.11]), h: (s) => (s.em === 'round' ? [0.04, 0.07] : [0.19, 0.24]) },
    thermostat: { w: (s) => (s.region === 'jp' ? [0.11, 0.13] : [0.09, 0.14]), d: (s) => (s.region === 'jp' ? [0.015, 0.025] : [0.022, 0.035]), h: (s) => (s.region === 'jp' ? [0.11, 0.13] : [0.08, 0.12]) },
    pull: { w: [0.09, 0.11], d: [0.05, 0.07], h: [0.12, 0.14] },
    hornstrobe: { w: [0.12, 0.15], d: [0.05, 0.08], h: [0.12, 0.16] },
    kclass: { w: [0.22, 0.28], d: [0.16, 0.2], h: [0.9, 1.05] },
  };
  const range = (k, s) => { const t = SK[s.kind] || SK.diffuser, v = t[k]; return typeof v === 'function' ? v(s) : v; };
  const CEILING = ['diffuser', 'return', 'slot', 'round', 'duct', 'cassette', 'exhaust', 'sprinkler', 'detector'];
  F.SERVICES = { SK, CEILING, SQUARE };

  F.family({
    id: 'services', name: 'Building services', kind: 'equipment',
    budget: (s) => ({
      l0: { diffuser: 2400, return: 2400, slot: 2400, round: 1200, duct: 6000, cassette: 2400, exhaust: 1400, sprinkler: 700, detector: 1200, emergency: 1600, thermostat: 900, pull: 900, hornstrobe: 1200, kclass: 4000 }[s.kind],
      l1: { diffuser: 120, return: 120, slot: 120, round: 120, duct: 700, cassette: 120, exhaust: 120, sprinkler: 80, detector: 100, emergency: 160, thermostat: 60, pull: 80, hornstrobe: 80, kclass: 300 }[s.kind],
    }),
    slots: {
      kind: Object.keys(SK),
      face: ['cones', 'plaque', 'perf', 'bar'],
      head: ['pendent', 'concealed'],
      finish: ['white', 'chrome', 'brass'],
      sense: ['smoke', 'heat'],
      em: ['twin', 'round'],
      region: ['us', 'jp'],
    },
    dims: {
      w: (s) => range('w', s),
      d: (s) => (SQUARE.includes(s.kind) ? [s.w, s.w] : range('d', s)),
      h: (s) => range('h', s),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('face') && s.kind === 'diffuser' && !['cones', 'plaque'].includes(s.face)) out.push('a supply diffuser has louvered cones or a plaque face');
      if (def('face') && s.kind === 'return' && !['perf', 'bar'].includes(s.face)) out.push('a return grille is perforated or a bar grille');
      if (def('face') && !['diffuser', 'return'].includes(s.kind) && s.face !== 'cones') out.push('only a diffuser or a return has a face (cones as a placeholder)');
      if (def('head') && s.kind !== 'sprinkler' && s.head !== 'pendent') out.push('only a sprinkler is pendent or concealed (pendent as a placeholder)');
      if (def('finish') && s.kind !== 'sprinkler' && s.finish !== 'white') out.push('only a sprinkler has a finish (white as a placeholder)');
      if (def('finish') && s.kind === 'sprinkler' && s.head === 'concealed' && s.finish === 'brass') out.push('a concealed head\'s cover plate is painted, never brass');
      if (def('sense') && s.kind !== 'detector' && s.sense !== 'smoke') out.push('only a detector senses smoke or heat (smoke as a placeholder)');
      if (def('em') && s.kind !== 'emergency' && s.em !== 'twin') out.push('only an emergency light is a twin-head or a round one (twin as a placeholder)');
      if (def('region') && !['thermostat', 'emergency'].includes(s.kind) && s.region !== 'us') out.push('only a thermostat or an emergency light is American or Japanese (us as a placeholder)');
      if (def('region') && s.kind === 'emergency' && s.em !== undefined && (s.em === 'round') !== (s.region === 'jp')) out.push('the twin-head emergency light is American, the round ceiling one Japanese');
      return out;
    },
    bad: [{ kind: 'return', face: 'cones' }, { kind: 'diffuser', face: 'bar' }, { kind: 'emergency', em: 'round', region: 'us' }],
    styles: {
      us: { kind: ['diffuser', 'return', 'slot', 'round', 'duct', 'exhaust', 'sprinkler', 'detector', 'emergency', 'thermostat', 'pull', 'hornstrobe', 'kclass'] },
      jp: { kind: ['cassette', 'exhaust', 'detector', 'emergency', 'thermostat'] },
    },
    palette(s, r) {
      return {
        body: pick([0xf2f0ea, 0xf4f4f0, 0xe8e6e0], r),
        panel: pick([0x9a9ea2, 0x8a8e92, 0xb4b6b4, 0xd8d6cc], r),
        alarm: pick([0xc8201a, 0xc8201a, 0xf2f0ea], r),
        ph: +(0.75 + r() * 0.35).toFixed(3),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        diffuser: ['frame', 'throat', s.face === 'plaque' ? 'plaque' : 'cone'],
        return: ['frame', s.face === 'bar' ? 'blade' : 'face'],
        slot: ['frame', 'bar', 'slot'],
        round: ['cone', 'throat', 'core'],
        duct: ['duct', 'strap', 'drop', 'cone', ...(s.w > 0 ? ['seam', 'band'] : [])],
        cassette: ['panel', 'grille', 'outlet', 'vane'],
        exhaust: ['frame', 'throat', 'louver'],
        sprinkler: s.head === 'concealed' ? ['escutcheon', 'cover'] : ['escutcheon', 'body', 'arm', 'bulb', 'deflector'],
        detector: s.sense === 'heat' ? ['base', 'head', 'element'] : ['base', 'head', 'vent', 'led'],
        emergency: s.em === 'round' ? ['base', 'lens', 'led'] : ['housing', 'head', 'lens', 'swivel', 'test'],
        thermostat: ['body', 'screen', 'button'],
        pull: ['box', 'handle', 'label'],
        hornstrobe: ['housing', 'horn', 'lens', 'label'],
        kclass: ['bracket', 'cylinder', 'valve', 'wand', 'hose', 'sign'],
      })[s.kind];
    },
    build: (s, lod, m) => buildServices(s, lod, m),
  });

  // ---- the panel bank: family `panelbank` ---------------------------------------------------------
  // the main panelboard, its sub-panels, a fused disconnect at the end, the wireway gutter across
  // their tops, conduits up the wall to the ceiling (z = h, set to the room's ceiling height)
  F.family({
    id: 'panelbank', name: 'Panel bank', kind: 'equipment',
    budget: (s) => ({ l0: 9000, l1: 900 }),
    slots: { subs: ['none', 'one', 'two'], disconnect: ['none', 'fused'] },
    dims: {
      w: (s) => { const b = { none: [0.36, 0.45], one: [0.8, 0.95], two: [1.2, 1.4] }[s.subs] || [0.36, 0.45]; return s.disconnect === 'fused' ? [b[0] + 0.3, b[1] + 0.3] : b; },
      d: [0.1, 0.15],
      h: [2.3, 4.6],
    },
    styles: { us: {}, jp: {}, small: { subs: ['none'] } },
    palette(s, r) { return { panel: pick([0x9a9ea2, 0x8a8e92, 0xb4b6b4, 0xd8d6cc], r), ph: +(0.75 + r() * 0.35).toFixed(3), seed: Math.floor(r() * 1e9) }; },
    details: (s) => ['box', 'door', 'door.0.latch', 'door.0.label', 'conduit', 'strap', ...(s.subs !== 'none' || s.disconnect !== 'none' ? ['gutter'] : []), ...(s.disconnect === 'fused' ? ['disconnect', 'disconnect.handle'] : [])],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b);
      const T = F.kitTools(m, hi), { box, rod } = T;
      const W = s.w, D = s.d, H = s.h, yb = D / 2, kC = lin(F.CHROME), kG = lin(0xb8bcbe);
        // the panel bank on the wall, tops 1.95 m up: the main panelboard, its sub-panels, a fused
        // disconnect at the end; the wireway gutter across their tops; conduits up the wall from it
        // (or from the panel) to the ceiling, strapped every metre
        const nP = 1 + ({ none: 0, one: 1, two: 2 }[s.subs] || 0), disc = s.disconnect === 'fused', dw = disc ? 0.26 : 0, gap = 0.04;
        const pw = (W - dw - (disc ? gap : 0) - gap * (nP - 1)) / nP, zt = 1.95, gut = nP > 1 || disc, zg0 = zt + 0.06, zg1 = zg0 + 0.15, kP = lin(s.colors.panel);
        const runs = [];
        const conduit = (name, x, rc, z0) => {
          if (!hi) { runs.push([x - rc, x + rc, z0]); return; }
          const yc = yb - rc - 0.001;
          rod(name, 'galvanized', [x, yc, z0 - 0.004], [x, yc, H], rc, kG, { n: N(10, 4), as: { wall: true } });
          const zs0 = z0 + Math.min(0.6, (H - z0) / 2);
          for (let z = zs0, j = 0; j === 0 || z < H - 0.15; z += 1.0, j++) box('strap.' + name + '.' + j, 'galvanized', x - rc - 0.012, x + rc + 0.012, yb - 2 * rc - 0.004, yb, z, z + 0.02, 0.002, kG, { as: { joint: true, wall: true } });
        };
        let x = -W / 2;
        for (let i = 0; i < nP; i++) {
          const a = x, b = x + pw, ph = i === 0 ? s.colors.ph : Math.min(s.colors.ph, 0.6 + 0.1 * i), z0 = zt - ph, dd = i === 0 ? D : Math.min(D, 0.11);
          box('box.' + i, 'powder', a, b, yb - dd, yb, z0, zt, N(0.006, 0), kP, WALL);
          box('door.' + i, 'powder', a + 0.03, b - 0.03, yb - dd - 0.008, yb - dd, z0 + 0.06, zt - 0.06, N(0.003, 0), kP);
          if (hi) box('door.' + i + '.latch', 'chrome', b - 0.07, b - 0.045, yb - dd - 0.022, yb - dd - 0.008, (z0 + zt) / 2 - 0.04, (z0 + zt) / 2 + 0.04, N(0.004, 0), kC);
          if (hi) box('door.' + i + '.label', 'paper', a + 0.07, Math.min(b - 0.1, a + 0.07 + 0.14), yb - dd - 0.0115, yb - dd - 0.008, zt - 0.3, zt - 0.12, 0, lin(0xf2f0ea), SHARP);
          if (gut && hi) rod('box.' + i + '.nipple', 'galvanized', [(a + b) / 2, yb - 0.05, zt - 0.004], [(a + b) / 2, yb - 0.05, zg0 + 0.004], 0.02, kG, { n: N(10, 4) });
          if (!gut) { const nc = Math.max(2, Math.floor(pw / 0.09)); for (let c = 0; c < nc; c++) conduit('conduit.' + i + '.' + c, a + 0.05 + (c * (pw - 0.1)) / (nc - 1), c % 2 ? 0.0135 : 0.0105, zt); }
          x = b + gap;
        }
        if (disc) {
          const a = W / 2 - dw, b = W / 2 - 0.03, z0 = zt - 0.5;
          box('disconnect', 'powder', a, b, yb - 0.13, yb, z0, zt - 0.1, N(0.006, 0), lin(0x8a8e92), WALL);
          handle(a, b, z0, zt - 0.1);
          if (hi) rod('disconnect.nipple', 'galvanized', [(a + b) / 2, yb - 0.05, zt - 0.104], [(a + b) / 2, yb - 0.05, zg0 + 0.004], 0.02, kG, { n: N(10, 4) });
        }
        if (gut) {
          box('gutter', 'powder', -W / 2, W / 2, yb - 0.1, yb, zg0, zg1, N(0.006, 0), kP, WALL);
          const nc = Math.max(2, Math.min(6, Math.floor(W / 0.14)));
          for (let c = 0; c < nc; c++) conduit('conduit.' + c, -W / 2 + 0.06 + (c * (W - 0.12)) / (nc - 1), c % 3 === 0 ? 0.021 : c % 2 ? 0.0135 : 0.0105, zg1);
        }
        // (L1: the conduits as one strip up the wall)
        if (!hi && runs.length) box('conduit', 'galvanized', Math.min(...runs.map((q) => q[0])), Math.max(...runs.map((q) => q[1])), yb - 0.04, yb, Math.min(...runs.map((q) => q[2])) - 0.004, H, 0, kG, WS);
        function handle(a, b, z0, z1) {
          box('disconnect.handle', 'powder', b - 0.001, b + 0.028, yb - 0.1, yb - 0.06, (z0 + z1) / 2, (z0 + z1) / 2 + 0.12, N(0.004, 0), lin(0x1e1e20), { as: { joint: true } });
          if (hi) box('disconnect.label', 'paper', a + 0.04, b - 0.04, yb - 0.1335, yb - 0.13, z1 - 0.12, z1 - 0.05, 0, lin(0xe8c83a), { as: { joint: true, sharp: true } });
        }
      return { wall: true, mount: 'wall', clearance: { front: 0.9, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [2.3, 4.6] }] };
    },
  });

  function buildServices(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, yb = D / 2;
    const kW = lin(s.colors.body), kDk = lin(0x1e1e20), kGr = lin(0x2a2c2e), kS = lin(F.STEEL), kC = lin(F.CHROME), kG = lin(0xb8bcbe);
    const probes = [{ name: 'height', size: 'h', value: H, range: range('h', s) }];
    const ceil = CEILING.includes(s.kind) || (s.kind === 'emergency' && s.em === 'round');
    let meta = ceil ? { wall: true, mount: 'ceiling', clearance: { front: 0, back: 0, side: 0 } } : { wall: true, mount: 'wall', clearance: { front: 0.3, back: 0, side: 0 } };
    // an oriented box, its centre c, half sizes along e1, e2, e3
    const obox = (name, mat, c, e1, h1, e2, h2, e3, h3, r, k, o = {}) => m.as(name, mat, () => rbox(m, c, e1, h1, e2, h2, e3, h3, hi ? r : 0, k), o);
    // square louver rings (a 4-way diffuser's cones): four bars round a square of half size a, bw wide
    const sqRing = (name, a, bw, z0, z1, k) => {
      box(name + '.0', 'powder', -a, a, -a, -a + bw, z0, z1, 0.002, k);
      box(name + '.1', 'powder', -a, a, a - bw, a, z0, z1, 0.002, k);
      box(name + '.2', 'powder', -a, -a + bw, -a + bw, a - bw, z0, z1, 0.002, k);
      box(name + '.3', 'powder', a - bw, a, -a + bw, a - bw, z0, z1, 0.002, k);
    };
    // a stack of round cones under the plane z = top, down to z = 0 (a round diffuser's face)
    const roundFace = (name, R, top, k, wallTop) => {
      lathe(name === 'cone' ? 'cone' : name + '.cone', 'powder', [0, 0, top], [0, 0, -1], [[0, R], [0.004, R], [0.012, R * 0.9]], N(28, 10), k, wallTop ? { as: { wall: true } } : {});
      lathe(name === 'cone' ? 'throat' : name + '.throat', 'plastic', [0, 0, top - 0.012], [0, 0, -1], [[0, R * 0.86], [0.0035, R * 0.86]], N(28, 10), kDk);
      const z1 = top - 0.0155, rest = z1;
      if (hi) {
        lathe(name === 'cone' ? 'cone.1' : name + '.cone.1', 'powder', [0, 0, z1], [0, 0, -1], [[0, R * 0.7], [rest * 0.3, R * 0.6]], 24, k);
        lathe(name === 'cone' ? 'cone.2' : name + '.cone.2', 'powder', [0, 0, z1 - rest * 0.3], [0, 0, -1], [[0, R * 0.48], [rest * 0.3, R * 0.38]], 20, k);
        lathe(name === 'cone' ? 'core' : name + '.core', 'powder', [0, 0, z1 - rest * 0.6], [0, 0, -1], [[0, R * 0.26], [rest * 0.4, R * 0.2]], 16, k);
      } else lathe(name === 'cone' ? 'core' : name + '.core', 'powder', [0, 0, z1], [0, 0, -1], [[0, R * 0.7], [rest, R * 0.5]], 10, k);
    };
    switch (s.kind) {
      case 'diffuser': {
        // the lay-in panel against the ceiling, its dark throat, and three louvered cones stepping
        // down to the core (cones), or a flat plaque on a hidden stem with the air out round its edges
        const A = W / 2 - 0.05, zt = H - 0.012;
        box('frame', 'powder', -W / 2, W / 2, -W / 2, W / 2, H - 0.008, H, 0.003, kW, WALL);
        box('throat', 'plastic', -A, A, -A, A, zt, H - 0.008, 0, kDk, SHARP);
        if (s.face === 'plaque' && !hi) box('plaque', 'powder', -A + 0.03, A - 0.03, -A + 0.03, A - 0.03, 0, zt, 0, kW, SHARP);
        else if (s.face === 'plaque') {
          box('plaque.stem', 'powder', -0.05, 0.05, -0.05, 0.05, 0.008, zt, 0.002, kW);
          box('plaque', 'powder', -A + 0.03, A - 0.03, -A + 0.03, A - 0.03, 0, 0.008, 0.002, kW);
        } else if (hi) {
          for (let i = 0; i < 3; i++) sqRing('cone.' + i, A * (1 - 0.27 * i), 0.034, zt * (1 - (i + 1) / 4), zt, kW);
          box('cone.core', 'powder', -A * 0.15, A * 0.15, -A * 0.15, A * 0.15, 0, zt, 0.002, kW);
        } else box('cone', 'powder', -A, A, -A, A, 0, zt, 0, kW, SHARP);
        break;
      }
      case 'return': {
        // a lip on the ceiling, the face recessed in it: perforated sheet, or bar blades over the
        // dark plenum
        const e = 0.025, zl = H - 0.006;
        box('frame', 'powder', -W / 2, W / 2, -D / 2, D / 2, zl, H, 0.002, kW, WALL);
        if (s.face === 'perf') box('face', 'perforated', -W / 2 + e, W / 2 - e, -D / 2 + e, D / 2 - e, 0, zl, 0.002, kW);
        else {
          box('blade.throat', 'plastic', -W / 2 + e, W / 2 - e, -D / 2 + e, D / 2 - e, zl - 0.004, zl, 0, kDk, SHARP);
          if (hi) {
            for (const [x, i] of [[-W / 2 + e / 2, 0], [W / 2 - e / 2, 1]]) box('blade.rim.' + i, 'powder', x - e / 2, x + e / 2, -D / 2 + e, D / 2 - e, 0, zl, 0.002, kW);
            const n = Math.floor((W - 2 * e) / 0.02);
            for (let i = 0; i < n; i++) { const x = -W / 2 + e + ((W - 2 * e) * (i + 0.5)) / n; box('blade.' + i, 'powder', x - 0.002, x + 0.002, -D / 2 + e, D / 2 - e, 0, zl - 0.004, 0, kW, SHARP); }
          } else box('blade', 'powder', -W / 2 + e, W / 2 - e, -D / 2 + e, D / 2 - e, 0, zl - 0.004, 0, kW, SHARP);
        }
        break;
      }
      case 'slot': {
        // a linear slot diffuser: the flange on the ceiling, white bars with the dark slots between
        const zf = H - 0.005, n = Math.max(1, Math.floor((D - 0.02) / 0.035)), pitch = (D - 0.012) / n;
        box('frame', 'aluminum', -W / 2, W / 2, -D / 2, D / 2, zf, H, N(0.002, 0), kW, WALL);
        box('slot', 'plastic', -W / 2 + 0.02, W / 2 - 0.02, -D / 2 + 0.006, D / 2 - 0.006, zf - 0.005, zf, 0, kDk, SHARP);
        if (!hi) box('bar', 'aluminum', -W / 2 + 0.005, W / 2 - 0.005, -D / 2 + 0.006, D / 2 - 0.006, 0, zf - 0.005, 0, kW, SHARP);
        else for (let i = 0; i <= n; i++) {
          const y = -D / 2 + 0.006 + pitch * i;
          box('bar.' + i, 'aluminum', -W / 2 + 0.019, W / 2 - 0.019, y - 0.006, y + 0.006, 0, zf - 0.005, 0, kW, SHARP);
        }
        // (the pattern controllers in each slot, black blades every 15 cm)
        if (hi) for (let i = 0; i < n; i++) { const ya = -D / 2 + 0.006 + pitch * i + 0.0065, yz = ya + pitch - 0.013; for (let x = -W / 2 + 0.1, j = 0; x < W / 2 - 0.05; x += 0.15, j++) box('slot.vane.' + i + '.' + j, 'plastic', x - 0.005, x + 0.005, ya, yz, zf - 0.013, zf - 0.005, 0, kDk, { as: { joint: true, sharp: true } }); }
        if (hi) for (const [x, j] of [[-W / 2 + 0.012, 0], [W / 2 - 0.012, 1]]) box('frame.end.' + j, 'aluminum', x - 0.007, x + 0.007, -D / 2 + 0.006, D / 2 - 0.006, 0, zf, N(0.002, 0), kW);
        break;
      }
      case 'round': {
        roundFace('cone', W / 2, H, kW, true);
        break;
      }
      case 'duct': {
        // spiral duct along x hung 10 cm under the ceiling on straps, its seams every 30 cm; drops
        // down to round diffusers, their faces at z = 0
        const r = (D - 0.02) / 2, zc = H - 0.1 - r, kGal = lin(0xc4c8ca), L0 = -W / 2, L1 = W / 2;
        lathe('duct', 'galvanized', [L0, 0, zc], [1, 0, 0], Array.from({ length: Math.max(2, Math.ceil(W / 1.5)) + 1 }, (_, i) => [(W * i) / Math.max(2, Math.ceil(W / 1.5)), r]), N(24, 12), kGal);
        if (hi) for (let x = L0 + 0.15, i = 0; x < L1 - 0.1; x += 0.3, i++) lathe('seam.' + i, 'galvanized', [x, 0, zc], [1, 0, 0], [[0, r + 0.001], [0.008, r + 0.001]], 24, kGal, { caps: [false, false], as: { solid: false } });
        const ns = Math.max(2, Math.ceil(W / 1.5) + 1);
        for (let i = 0; i < ns; i++) {
          const x = L0 + 0.12 + ((W - 0.24) * i) / (ns - 1);
          box('strap.' + i, 'galvanized', x - 0.013, x + 0.013, -0.002, 0.002, zc + r - 0.006, H, 0, kGal, WS);
          if (hi) lathe('band.' + i, 'galvanized', [x - 0.0125, 0, zc], [1, 0, 0], [[0, r + 0.004], [0.025, r + 0.004]], 24, kGal, { caps: [false, false], as: { solid: false } });
        }
        const nd = Math.max(1, Math.round(W / 2.6)), rd = Math.min(0.075, Math.sqrt(0.02 * r)), R = Math.min(r + 0.04, 0.24), zt = 0.055;
        for (let i = 0; i < nd; i++) {
          const x = L0 + (W * (i + 0.5)) / nd, top = zc - Math.sqrt(r * r - rd * rd) + 0.004;
          rod('drop.' + i, 'galvanized', [x, 0, zt - 0.004], [x, 0, top], rd, kGal, { n: N(20, 8) });
          // (the diffuser on the drop: a collar, the cones down to z = 0)
          lathe('cone.' + i, 'powder', [x, 0, zt], [0, 0, -1], [[0, rd + 0.01], [0.006, R], [0.016, R * 0.92]], N(24, 8), kW);
          if (hi) {
            lathe('cone.' + i + '.1', 'powder', [x, 0, zt - 0.016], [0, 0, -1], [[0, R * 0.72], [0.016, R * 0.6]], 20, kW);
            lathe('cone.' + i + '.core', 'powder', [x, 0, zt - 0.032], [0, 0, -1], [[0, R * 0.42], [zt - 0.032, R * 0.3]], 16, kW);
          } else lathe('cone.' + i + '.core', 'powder', [x, 0, zt - 0.016], [0, 0, -1], [[0, R * 0.72], [zt - 0.016, R * 0.5]], 8, kW);
        }
        break;
      }
      case 'cassette': {
        // the 4-way cassette's panel: the frame, the square intake grille in the middle, an outlet slot
        // with its swing vane along each side, the receiver window in a corner
        const zp = H - 0.012, g = W * 0.3, o0 = W * 0.36, o1 = W * 0.44, ol = W * 0.3;
        box('panel', 'plastic', -W / 2, W / 2, -W / 2, W / 2, zp, H, 0.006, kW, WALL);
        box('grille', 'perforated', -g, g, -g, g, 0, zp, 0.003, kW);
        if (hi) for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a), mid = (o0 + o1) / 2;
          obox('outlet.' + i, 'plastic', [c * mid, sn * mid, zp - 0.002], [c, sn, 0], (o1 - o0) / 2, [-sn, c, 0], ol, [0, 0, 1], 0.002, 0, kDk, SHARP.as);
          obox('vane.' + i, 'plastic', [c * mid, sn * mid, zp - 0.006], [c, sn, 0], (o1 - o0) / 2 - 0.006, [-sn, c, 0], ol - 0.02, [0, 0, 1], 0.002, 0, kW, { sharp: true });
        }
        if (hi) box('panel.receiver', 'plastic', W / 2 - 0.09, W / 2 - 0.03, W / 2 - 0.09, W / 2 - 0.03, zp - 0.004, zp, 0, lin(0x3a3e44), SHARP);
        break;
      }
      case 'exhaust': {
        // a restroom's exhaust fan grille: the flange, the dark throat, louver blades across
        const zf = H - 0.005;
        box('frame', 'plastic', -W / 2, W / 2, -W / 2, W / 2, zf, H, 0, kW, WS);
        box('throat', 'plastic', -W / 2 + 0.02, W / 2 - 0.02, -W / 2 + 0.02, W / 2 - 0.02, zf - 0.004, zf, 0, kDk, SHARP);
        if (hi) {
          const n = Math.floor((W - 0.04) / 0.018);
          for (let i = 0; i < n; i++) { const y = -W / 2 + 0.02 + ((W - 0.04) * (i + 0.5)) / n; box('louver.' + i, 'plastic', -W / 2 + 0.02, W / 2 - 0.02, y - 0.003, y + 0.003, 0, zf - 0.004, 0.001, kW); }
          for (const [x, j] of [[-W / 2 + 0.01, 0], [W / 2 - 0.01, 1]]) box('frame.rim.' + j, 'plastic', x - 0.01, x + 0.01, -W / 2 + 0.02, W / 2 - 0.02, 0, zf, 0.002, kW);
        } else box('louver', 'plastic', -W / 2 + 0.02, W / 2 - 0.02, -W / 2 + 0.02, W / 2 - 0.02, 0, zf - 0.004, 0, kW, SHARP);
        break;
      }
      case 'sprinkler': {
        // a pendent head: the escutcheon on the ceiling, the threaded body, the two frame arms down to
        // the deflector, the glass bulb between them; a concealed one: its cup and flat cover plate
        const R = W / 2, kF = lin({ white: 0xf2f0ea, chrome: F.CHROME, brass: 0xc9a14a }[s.finish]), fm = s.finish === 'white' ? 'powder' : s.finish;
        if (s.head === 'concealed') {
          lathe('escutcheon', fm, [0, 0, H], [0, 0, -1], [[0, R * 0.62], [H - 0.0035, R * 0.62]], N(20, 8), kF, { as: { wall: true } });
          lathe('cover', 'powder', [0, 0, 0.0035], [0, 0, -1], [[0, R], [0.0035, R - 0.001]], N(28, 10), kF);
          break;
        }
        lathe('escutcheon', fm, [0, 0, H], [0, 0, -1], [[0, R], [0.004, R], [0.012, R * 0.4]], N(20, 8), kF, { as: { wall: true } });
        const zb = H - 0.03;
        lathe('body', 'brass', [0, 0, H - 0.008], [0, 0, -1], [[0, 0.0095], [0.022, 0.0085]], N(14, 6), lin(0xc9a14a));
        const zd = 0.0035;
        if (hi) {
          for (const [sx, i] of [[-1, 0], [1, 1]]) box('arm.' + i, 'brass', sx * 0.0105 - 0.002, sx * 0.0105 + 0.002, -0.003, 0.003, zd, zb + 0.001, 0, lin(0xc9a14a), { as: { joint: true } });
          lathe('bulb', 'glass', [0, 0, zd], [0, 0, 1], [[0, 0.0016], [0.004, 0.0028], [zb - zd - 0.004, 0.0028], [zb - zd, 0.0016]], 10, lin(s.colors.seed % 3 ? 0xd8281e : 0xe87a1e));
        } else box('arm', 'brass', -0.0125, 0.0125, -0.003, 0.003, zd, zb + 0.001, 0, lin(0xc9a14a), { as: { joint: true, sharp: true } });
        lathe('deflector', 'brass', [0, 0, 0], [0, 0, 1], [[0, 0.0135], [zd, 0.0135]], N(16, 6), lin(0xc9a14a));
        break;
      }
      case 'detector': {
        const R = W / 2;
        lathe('base', 'plastic', [0, 0, H], [0, 0, -1], [[0, R], [0.008, R], [0.012, R * 0.95]], N(28, 10), kW, { as: { wall: true } });
        if (s.sense === 'heat') {
          // Japan's spot heat detector (and a kitchen's): a low dome, the sensing element in a guard
          const zh = H - 0.012;
          lathe('head', 'plastic', [0, 0, zh], [0, 0, -1], [[0, R * 0.86], [zh * 0.5, R * 0.78], [zh * 0.62, R * 0.5]], N(24, 10), kW);
          lathe('element', 'aluminum', [0, 0, zh * 0.38 + 0.004], [0, 0, -1], [[0, 0.014], [zh * 0.38 + 0.004, 0.011]], N(14, 6), kG);
          if (hi) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; obox('element.guard.' + i, 'plastic', [Math.cos(a) * 0.026, Math.sin(a) * 0.026, zh * 0.2 + 0.002], [Math.cos(a), Math.sin(a), 0], 0.003, [-Math.sin(a), Math.cos(a), 0], 0.004, [0, 0, 1], zh * 0.2 + 0.002, 0.001, kW, { joint: true }); }
        } else {
          // a smoke detector: the head with its ring of vents, the indicator
          const zh = H - 0.012;
          lathe('head', 'plastic', [0, 0, zh], [0, 0, -1], [[0, R * 0.88], [zh * 0.75, R * 0.82], [zh, R * 0.6]], N(28, 10), kW);
          if (hi) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rr = R * 0.85 - 0.0015; obox('vent.' + i, 'plastic', [Math.cos(a) * rr, Math.sin(a) * rr, zh * 0.5], [Math.cos(a), Math.sin(a), 0], 0.002, [-Math.sin(a), Math.cos(a), 0], 0.012, [0, 0, 1], zh * 0.2, 0.0005, kGr, { joint: true }); }
          if (hi) lathe('led', 'plastic', [R * 0.3, 0, -0.0005], [0, 0, 1], [[0, 0.003], [0.004, 0.003]], N(10, 4), lin(0xd8281e));
        }
        break;
      }
      case 'emergency': {
        if (s.em === 'round') {
          // Japan's emergency light: a round base on the ceiling, the milky lens under it, the charge lamp
          const R = W / 2;
          lathe('base', 'plastic', [0, 0, H], [0, 0, -1], [[0, R], [0.01, R], [0.016, R * 0.86]], N(28, 10), kW, { as: { wall: true } });
          lathe('lens', 'plastic', [0, 0, H - 0.016], [0, 0, -1], [[0, R * 0.72], [(H - 0.016) * 0.6, R * 0.62], [H - 0.016, R * 0.25]], N(24, 8), lin(0xf8f8f4));
          if (hi) lathe('led', 'plastic', [R * 0.78, 0, H - 0.016 + 0.002], [0, 0, -1], [[0, 0.004], [0.0055, 0.004]], N(10, 4), lin(0x2ac84a));
          break;
        }
        // the US twin-head unit: the housing on the wall, two lamp heads on swivels on top, aimed
        // down and out; the test button and charge light on its face
        const hb = Math.max(0.09, H - 0.11), yf = yb - D;
        box('housing', 'plastic', -W / 2, W / 2, yf, yb, 0, hb, 0.008, kW, WALL);
        if (hi) for (let i = 0; i < 5; i++) box('housing.vent.' + i, 'plastic', -W * 0.35 + i * W * 0.12 - 0.01, -W * 0.35 + i * W * 0.12 + 0.01, yf - 0.0015, yf + 0.002, hb * 0.25, hb * 0.7, 0.0008, kGr, { as: { joint: true } });
        if (hi) box('test', 'plastic', W * 0.3, W * 0.3 + 0.016, yf - 0.002, yf + 0.0015, hb * 0.4, hb * 0.4 + 0.016, 0.001, lin(0xd8281e), { as: { joint: true } });
        if (hi) box('test.led', 'plastic', W * 0.3 + 0.004, W * 0.3 + 0.012, yf - 0.002, yf + 0.0015, hb * 0.62, hb * 0.62 + 0.008, 0, lin(0x2ac84a), { as: { joint: true, sharp: true } });
        const ax = unit([0, -1, -0.35]);
        for (const [sx, i] of [[-1, 0], [1, 1]]) {
          const x = sx * W * 0.28, yc = yb - D / 2, c = [x, yc, hb + 0.052];
          lathe('swivel.' + i, 'plastic', [x, yc, hb - 0.004], [0, 0, 1], [[0, 0.012], [0.03, 0.01]], N(12, 6), kW);
          lathe('head.' + i, 'plastic', [c[0] - ax[0] * 0.025, c[1] - ax[1] * 0.025, c[2] - ax[2] * 0.025], ax, [[0, 0.03], [0.012, 0.036], [0.05, 0.036]], N(18, 8), kW);
          if (hi) lathe('lens.' + i, 'glass', [c[0] + ax[0] * 0.025, c[1] + ax[1] * 0.025, c[2] + ax[2] * 0.025], ax, [[0, 0.03], [0.004, 0.028]], N(18, 8), lin(0xf2f4f6));
        }
        break;
      }
      case 'thermostat': {
        const yf = yb - D;
        if (s.region === 'jp') {
          // the air conditioner's wall controller: a flat square, its LCD, a row of buttons, the run key
          box('body', 'plastic', -W / 2, W / 2, yf, yb, 0, H, 0.004, kW, WALL);
          box('screen', 'screen', -W * 0.36, W * 0.36, yf - 0.0015, yf + 0.002, H * 0.52, H * 0.86, 0, lin(0x9ab0a0), { as: { joint: true, sharp: true } });
          if (hi) for (let i = 0; i < 4; i++) box('button.' + i, 'plastic', -W * 0.36 + i * W * 0.19, -W * 0.36 + i * W * 0.19 + W * 0.13, yf - 0.003, yf + 0.0015, H * 0.3, H * 0.4, 0.001, lin(0xd8d8d4), { as: { joint: true } });
          if (hi) box('button.run', 'plastic', -W * 0.36, W * 0.36, yf - 0.003, yf + 0.0015, H * 0.1, H * 0.22, 0.001, lin(0x6aa0c8), { as: { joint: true } });
        } else {
          // a programmable thermostat: a rounded case, its screen, three buttons under it
          box('body', 'plastic', -W / 2, W / 2, yf, yb, 0, H, Math.min(0.01, D * 0.3), kW, WALL);
          box('screen', 'screen', -W * 0.34, W * 0.34, yf - 0.0015, yf + 0.002, H * 0.45, H * 0.85, 0, lin(0x7a9ab0), { as: { joint: true, sharp: true } });
          if (hi) for (let i = 0; i < 3; i++) box('button.' + i, 'plastic', -W * 0.3 + i * W * 0.22, -W * 0.3 + i * W * 0.22 + W * 0.16, yf - 0.003, yf + 0.0015, H * 0.15, H * 0.3, 0.001, lin(0xd0d0cc), { as: { joint: true } });
        }
        break;
      }
      case 'pull': {
        // the manual pull station: a red box, the white-lettered handle across its middle, the label
        const yf = yb - D, kR = lin(0xc8201a);
        box('box', 'powder', -W / 2, W / 2, yf, yb, 0, H, 0.006, kR, WALL);
        box('handle', 'powder', -W * 0.36, W * 0.36, yf - 0.014, yf + 0.004, H * 0.42, H * 0.6, 0.003, kR, { as: { joint: true } });
        if (hi) box('handle.legend', 'plastic', -W * 0.28, W * 0.28, yf - 0.0175, yf - 0.012, H * 0.47, H * 0.55, 0, lin(0xf2f0ea), { as: { joint: true, sharp: true } });
        if (hi) box('label', 'plastic', -W * 0.38, W * 0.38, yf - 0.0015, yf + 0.002, H * 0.72, H * 0.9, 0, lin(0xf2f0ea), { as: { joint: true, sharp: true } });
        break;
      }
      case 'hornstrobe': {
        // the horn/strobe: the housing (red, or white in a lobby), the horn's grille slots over the
        // strobe's clear lens, the FIRE band
        const yf = yb - D, kA = lin(s.colors.alarm);
        box('housing', 'powder', -W / 2, W / 2, yf, yb, 0, H, 0.008, kA, WALL);
        if (hi) for (let i = 0; i < 4; i++) box('horn.' + i, 'plastic', -W * 0.32, W * 0.32, yf - 0.0015, yf + 0.002, H * (0.72 + i * 0.05), H * (0.72 + i * 0.05) + 0.004, 0, kDk, { as: { joint: true, sharp: true } });
        box('lens', 'glass', -W * 0.3, W * 0.3, yf - 0.022, yf + 0.003, H * 0.1, H * 0.4, 0.004, lin(0xf4f4f2), { as: { joint: true } });
        if (hi) box('label', 'plastic', -W * 0.34, W * 0.34, yf - 0.0015, yf + 0.002, H * 0.5, H * 0.62, 0, s.colors.alarm === 0xc8201a ? lin(0xf2f0ea) : lin(0xc8201a), { as: { joint: true, sharp: true } });
        break;
      }
      case 'kclass': {
        // the class K extinguisher by the cook line: a stainless cylinder in its wall bracket, the
        // valve, the hose to the long applicator wand clipped down its side, the K sign over it
        const r = Math.min(0.075, (D - 0.04) / 2), yc = yb - 0.014 - r, zb = 0.02, zc = zb + 0.5, zs = H - 0.17;
        box('bracket', 'powder', -0.04, 0.04, yb - 0.012, yb, zb + 0.06, zc + 0.02, N(0.004, 0), lin(0x2e3032), WALL);
        lathe('bracket.band', 'powder', [0, yc, zb + 0.2], [0, 0, 1], [[0, r + 0.001], [0.03, r + 0.001]], N(20, 8), lin(0x2e3032), { caps: [false, false], as: { solid: false } });
        lathe('cylinder', 'stainless', [0, yc, zb], [0, 0, 1], [[0, r * 0.9], [0.015, r], [zc - zb - 0.06, r], [zc - zb - 0.01, r * 0.55], [zc - zb, 0.022]], N(20, 8), kS);
        lathe('valve', 'chrome', [0, yc, zc - 0.002], [0, 0, 1], [[0, 0.024], [0.06, 0.022], [0.07, 0.016]], N(14, 6), kC);
        box('valve.lever', 'chrome', -0.0125, 0.0125, yc - 0.12, yc - 0.005, zc + 0.055, zc + 0.063, N(0.002, 0), kC, { as: { joint: true } });
        rod('hose', 'rubber', [-0.022, yc, zc + 0.03], [-r - 0.03, yc, zc + 0.03], 0.008, T.kRub);
        if (hi) rod('hose.down', 'rubber', [-r - 0.03, yc, zc + 0.03], [-r - 0.03, yc, zc - 0.05], 0.008, T.kRub);
        rod('wand', 'stainless', [-r - 0.03, yc, hi ? zc - 0.05 : zc + 0.036], [-r - 0.03, yc, zb + 0.08], 0.007, kS, { n: N(10, 4) });
        if (hi) lathe('wand.nozzle', 'plastic', [-r - 0.03, yc, zb + 0.08], [0, 0, -1], [[0, 0.012], [0.04, 0.016]], 10, T.kDark);
        if (hi) box('wand.clip', 'powder', -r - 0.045, -r + 0.005, yc - 0.008, yc + 0.008, zb + 0.25, zb + 0.27, N(0.002, 0), lin(0x2e3032), { as: { joint: true } });
        box('sign', 'plastic', -W / 2, W / 2, yb - 0.004, yb, zs, H, 0, lin(0xf2f0ea), { as: { wall: true, sharp: true } });
        if (hi) { const h9 = H - zs - 0.05; F.words(m, 'sign.mark', 'gloss', 'K', -W * 0.33, zs + 0.025 + h9 * 0.1, h9 * 0.8, yb - 0.0076, yb - 0.0036, lin(0x2a2a2c)); ['KITCHEN', 'FIRES ONLY'].forEach((t, i) => F.words(m, 'sign.mark', 'gloss', t, W * 0.16, zs + 0.025 + h9 * (i ? 0.14 : 0.56), h9 * 0.28, yb - 0.0076, yb - 0.0036, lin(i ? 0xc8201a : 0x2a2a2c), { wide: W * 0.54 })); }
        probes.push({ name: 'cylinder top', size: 'h', value: zc + 0.07, range: [0.5, 0.7] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
    }
    return Object.assign(meta, { probes });
  }
})();
