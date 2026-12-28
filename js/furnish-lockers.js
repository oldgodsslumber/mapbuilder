// Lockers and partitions for the furniture catalog (section 14.1, family 14). Two families.
// `lockers` (on the floor): the getabako (a wooden shoe locker, a grid of small doors with key tags),
// the slipper rack (slanted open shelves with pairs of slippers), coin lockers (steel, doors of mixed
// sizes, each with its lock) and clothes lockers (tall vented doors, one or two tiers).
// `partition`: the noren (cloth panels on a rod) and the sudare (a bamboo blind) hang on a wall; the
// shoji screen (a paper panel behind its lattice, one or two leaves) and the lattice screen
// (vertical slats in a frame) stand on feet. Front toward -y. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const WALL = F.WALL;

  // ---- lockers -----------------------------------------------------------------------------------
  const LK = {
    getabako: { w: [0.9, 1.2], d: [0.35, 0.4], h: [1.6, 1.8] },
    slipper: { w: [0.6, 0.9], d: [0.28, 0.32], h: [0.8, 1.1] },
    coin: { w: [0.9, 1.35], d: [0.5, 0.58], h: [1.75, 1.85] },
    clothes: { w: [0.9, 1.5], d: [0.42, 0.48], h: [1.8, 1.85] },
  };
  F.family({
    id: 'lockers', name: 'Lockers', kind: 'storage',
    budget: (s) => ({ l0: { getabako: 12000, slipper: 5000, coin: 9000, clothes: 6000 }[s.kind], l1: { getabako: 200, slipper: 300, coin: 200, clothes: 200 }[s.kind] }),
    slots: { kind: Object.keys(LK), tier: ['one', 'two'] },
    dims: { w: (s) => LK[s.kind].w, d: (s) => LK[s.kind].d, h: (s) => LK[s.kind].h },
    rules(s) { return s.tier === 'two' && s.kind !== undefined && s.kind !== 'clothes' ? ['tiers are for clothes lockers'] : []; },
    styles: {
      genkan: { kind: ['getabako', 'slipper'], tier: ['one'] },
      sento: { kind: ['getabako', 'clothes'], tier: ['one', 'two'] },
      station: { kind: ['coin'], tier: ['one'] },
      gym: { kind: ['clothes'], tier: ['one', 'two'] },
    },
    palette(s, r) {
      const wood = F.STAIN[pick(['natural', 'honey', 'hinoki', 'espresso'], r)];
      const steel = pick([0xe8e4d8, 0xc8ccd0, 0x3a5a8a, 0x5a6a5a, 0x8a2a2a, 0x2a2c30], r);
      return { body: s.kind === 'getabako' || s.kind === 'slipper' ? wood : steel, door: s.kind === 'coin' ? pick([0xe8e4d8, 0x3a7ac8, 0xf0a83a, 0x4aa85a], r) : steel, seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return ({ getabako: ['body', 'door', 'door.0.tag', 'plinth'], slipper: ['side', 'shelf', 'slipper'], coin: ['body', 'door', 'door.0.lock', 'plinth'], clothes: ['body', 'door', 'door.0.vent', 'door.0.handle', 'plinth'] })[s.kind];
    },
    build: (s, lod, m) => buildLockers(s, lod, m),
  });

  function buildLockers(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, tslab } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kB = lin(s.colors.body), kD = lin(s.colors.door), kDark = lin(0x1e1e20), kBrass = lin(0xc8a24a), kSteel = lin(0xd8dadc);
    const wood = s.kind === 'getabako' || s.kind === 'slipper', bMat = wood ? 'hinoki' : 'powder';
    const probes = [{ name: 'height', size: 'h', value: H, range: LK[s.kind].h }];
    const pz = 0.08, fr = yf + 0.012, gap = 0.005;
    // the carcass behind a plane of doors; a plinth (set back) under it
    const carcass = () => {
      box('plinth', bMat, x0 + 0.02, x1 - 0.02, yf + 0.04, yb - 0.02, 0, pz, N(0.004, 0), kB.map((v) => v * 0.6));
      box('body', bMat, x0, x1, fr, yb, pz, H, N(0.008, 0), kB);
    };
    // a door: x a..b, z c..d, on the front plane
    const door = (name, a, b, c, d, k, mat = bMat) => box(name, mat, a + gap / 2, b - gap / 2, fr - 0.012, fr + 0.004, c + gap / 2, d - gap / 2, N(0.003, 0), k);
    switch (s.kind) {
      case 'getabako': {
        carcass();
        const nc = Math.max(3, Math.round(W / 0.28)), nr = Math.max(5, Math.round((H - pz - 0.04) / 0.2)), cw = (W - 0.04) / nc, rh = (H - pz - 0.04) / nr;
        if (!hi) { box('door', bMat, x0 + 0.02, x1 - 0.02, fr - 0.012, fr + 0.004, pz + 0.02, H - 0.02, 0, kB.map((v) => v * 0.9), sharp); break; }
        for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) {
          const a = x0 + 0.02 + i * cw, c = pz + 0.02 + j * rh, id = i * nr + j;
          door('door.' + id, a, a + cw, c, c + rh, kB.map((v) => v * (0.86 + 0.06 * ((i + j) % 2))));
          // the wooden key tag in its slot, a number plate above it
          box('door.' + id + '.tag', 'oak', a + cw / 2 - 0.012, a + cw / 2 + 0.012, fr - 0.02, fr - 0.008, c + rh * 0.3, c + rh * 0.66, 0.002, lin(0x8a5a2a));
          box('door.' + id + '.plate', 'brass', a + cw / 2 - 0.02, a + cw / 2 + 0.02, fr - 0.0135, fr - 0.008, c + rh * 0.72, c + rh * 0.86, 0, kBrass, sharp);
        }
        break;
      }
      case 'slipper': {
        // two side panels, a back, shelves sloping down toward the front, slippers on them
        const st = 0.02, ns = Math.max(3, Math.round((H - 0.08) / 0.24)), slope = 0.09;
        box('side.0', 'hinoki', x0, x0 + st, yf, yb, 0, H, N(0.005, 0), kB);
        box('side.1', 'hinoki', x1 - st, x1, yf, yb, 0, H, N(0.005, 0), kB);
        box('side.back', 'hinoki', x0 + st - 0.003, x1 - st + 0.003, yb - 0.012, yb, 0.04, H - 0.004, 0, kB.map((v) => v * 0.85), sharp);
        box('side.top', 'hinoki', x0 + st - 0.004, x1 - st + 0.004, yf, yb - 0.008, H - st, H, N(0.004, 0), kB);
        const kinds = [0x3a5a8a, 0x8a2a3a, 0x2a2c30, 0xc8b89a, 0x3a6a4a];
        for (let i = 0; i < ns; i++) {
          const zb = 0.06 + ((H - 0.12) * i) / ns, A = [0, yf + 0.01, zb], B = [0, yb - 0.02, zb + slope];
          tslab('shelf.' + i, 'hinoki', x0 + st - 0.004, x1 - st + 0.004, A, B, 0.016, kB, { sharp: !hi });
          // pairs of slippers lying on the slope (5 mm into the shelf)
          const np = Math.max(1, Math.floor((W - 2 * st) / 0.24));
          if (!hi) { tslab('slipper.' + i, 'fabric', x0 + st + 0.02, x1 - st - 0.02, [0, A[1] + 0.025, A[2] + 0.017 + 0.0025], [0, B[1] - 0.03, B[2] + 0.017 - 0.0025 - 0.012], 0.024, lin(kinds[i % 5]), { sharp: true }); continue; }
          for (let p = 0; p < np; p++) {
            if (R() < 0.2) continue;
            const cx = x0 + st + ((W - 2 * st) * (p + 0.5)) / np, kS = lin(pick(kinds, R)), t = 0.024;
            for (const [dx, q] of [[-0.052, 0], [0.052, 1]]) {
              const u0 = 0.03, u1 = 0.27, P = (u) => [0, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u + 0.008 + t / 2 - 0.004];
              tslab('slipper.' + i + '.' + p + '.' + q, 'fabric', cx + dx - 0.045, cx + dx + 0.045, P(u0 / ((B[1] - A[1]) / 1)), P(Math.min(0.95, u1 / (B[1] - A[1]))), t, kS);
            }
          }
        }
        return { probes, mount: 'floor', clearance: { front: 0.7, back: 0, side: 0 } };
      }
      case 'coin': {
        carcass();
        // columns of mixed sizes (small 0.3, medium 0.45, large 0.9 m), the layout drawn from its own stream
        const RL = F.rng((s.colors.seed | 0) + 31), nc = Math.max(3, Math.round(W / 0.36)), cw = (W - 0.04) / nc, avail = H - pz - 0.04, kLk = lin(0x2a2c30);
        const cols = [];
        for (let i = 0; i < nc; i++) {
          const rows = []; let z = 0;
          while (avail - z > 0.29) { const sz = pick([0.3, 0.3, 0.45, 0.9], RL); const h = Math.min(sz, avail - z); rows.push([z, z + (avail - z - h < 0.29 ? avail - z : h)]); z = rows[rows.length - 1][1]; }
          if (rows.length && z < avail) rows[rows.length - 1][1] = avail;
          cols.push(rows);
        }
        if (!hi) { box('door', 'powder', x0 + 0.02, x1 - 0.02, fr - 0.026, fr + 0.004, pz + 0.02, H - 0.02, 0, kD, sharp); break; }
        let id = 0;
        cols.forEach((rows, i) => rows.forEach(([a0, a1]) => {
          const a = x0 + 0.02 + i * cw, c = pz + 0.02 + a0, d = pz + 0.02 + a1;
          door('door.' + id, a, a + cw, c, d, kD, 'powder');
          // the lock: a coin box with its key (a dark face, a steel key head)
          const lz = Math.min(d - 0.08, c + 0.2);
          box('door.' + id + '.lock', 'stainless', a + cw - 0.09, a + cw - 0.03, fr - 0.03, fr - 0.01, lz - 0.05, lz + 0.03, 0.004, kSteel);
          box('door.' + id + '.lock.face', 'plastic', a + cw - 0.08, a + cw - 0.04, fr - 0.034, fr - 0.03, lz - 0.03, lz + 0.015, 0, kLk, sharp);
          id++;
        }));
        break;
      }
      default: {
        carcass();
        const nc = Math.max(3, Math.round(W / 0.31)), cw = (W - 0.04) / nc, tiers = s.tier === 'two' ? 2 : 1, th = (H - pz - 0.04) / tiers;
        if (!hi) { box('door', 'powder', x0 + 0.02, x1 - 0.02, fr - 0.012, fr + 0.004, pz + 0.02, H - 0.02, 0, kD.map((v) => v * 0.94), sharp); break; }
        let id = 0;
        for (let i = 0; i < nc; i++) for (let j = 0; j < tiers; j++) {
          const a = x0 + 0.02 + i * cw, c = pz + 0.02 + j * th, d = c + th;
          door('door.' + id, a, a + cw, c, d, kD.map((v) => v * 0.94), 'powder');
          // vents: slots near the top and bottom of the door, the handle and a number plate
          for (const [vz, q] of [[d - 0.07, 0], [c + 0.05, 1]]) for (let v = 0; v < 3; v++) box('door.' + id + '.vent.' + q + '.' + v, 'iron', a + 0.05, a + cw - 0.05, fr - 0.0145, fr - 0.0105, vz - v * 0.018, vz - v * 0.018 + 0.008, 0, kDark, sharp);
          box('door.' + id + '.handle', 'chrome', a + cw - 0.06, a + cw - 0.035, fr - 0.028, fr - 0.01, c + th * 0.5 - 0.06, c + th * 0.5 + 0.06, 0.004, kSteel);
          box('door.' + id + '.plate', 'aluminum', a + cw / 2 - 0.03, a + cw / 2 + 0.03, fr - 0.0155, fr - 0.0105, d - 0.17, d - 0.14, 0, kSteel, sharp);
          id++;
        }
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }

  // ---- partitions --------------------------------------------------------------------------------
  const PK = {
    noren: { w: [0.8, 1.6], d: [0.07, 0.09], h: [0.5, 1.4] },
    sudare: { w: [0.8, 1.8], d: [0.05, 0.07], h: [1.2, 1.9] },
    shoji: { w: [0.8, 1.8], d: [0.3, 0.36], h: [1.7, 1.85] },
    lattice: { w: [0.9, 1.8], d: [0.3, 0.36], h: [1.6, 1.9] },
    // (the American room's: a painted half wall with a wood cap, the same with glass above it in an
    // aluminum frame, a screen of vertical slats on a plinth, a long planter with a clipped hedge)
    halfwall: { w: [0.9, 3.0], d: [0.14, 0.16], h: [1.05, 1.2] },
    glasswall: { w: [0.9, 2.4], d: [0.14, 0.16], h: [1.9, 2.1] },
    slats: { w: [0.9, 2.4], d: [0.24, 0.3], h: [2.0, 2.3] },
    planter: { w: [0.9, 2.0], d: [0.4, 0.5], h: [1.1, 1.5] },
  };
  const PAINT = [0xece6da, 0xd8d0c0, 0x3a4a5a, 0x5a6a52, 0x8a5a3a, 0x2a2c30, 0xf2f0ea, 0x7a2a2a];
  const NOREN = [0x1e2a4a, 0x2a3a6a, 0x8a1e1e, 0xf0eee6, 0x2a2c30, 0x6a4a1e];
  F.family({
    id: 'partition', name: 'Partitions', kind: 'partition',
    budget: (s) => ({ l0: { noren: 3000, sudare: 2400, shoji: 3600, lattice: 6000, halfwall: 1500, glasswall: 2600, slats: 9000, planter: 9500 }[s.kind], l1: { noren: 160, sudare: 120, shoji: 300, lattice: 640, halfwall: 120, glasswall: 240, slats: 240, planter: 160 }[s.kind] }),
    slots: { kind: Object.keys(PK), panels: ['two', 'three', 'four'] },
    dims: { w: (s) => PK[s.kind].w, d: (s) => PK[s.kind].d, h: (s) => PK[s.kind].h },
    rules(s) { return s.panels !== undefined && s.kind !== undefined && s.panels !== 'two' && s.kind !== 'noren' ? ['panel counts are for a noren'] : []; },
    styles: {
      shop: { kind: ['noren'], panels: ['two', 'three', 'four'] },
      washitsu: { kind: ['shoji', 'sudare', 'noren'], panels: ['two', 'three'] },
      izakaya: { kind: ['noren', 'lattice', 'sudare'], panels: ['two', 'three'] },
      salon: { kind: ['glasswall', 'slats', 'halfwall', 'planter'], panels: ['two'] },
      restaurant: { kind: ['halfwall', 'planter', 'slats', 'glasswall', 'lattice'], panels: ['two'] },
      bank: { kind: ['glasswall'], panels: ['two'] },
      // (an office's: the half wall or glass screen between a tax preparer's stations)
      office: { kind: ['halfwall', 'glasswall'], panels: ['two'] },
    },
    palette(s, r) { return { cloth: pick(NOREN, r), wood: F.STAIN[pick(['natural', 'hinoki', 'honey', 'espresso'], r)], seed: Math.floor(r() * 1e9), paint: pick(PAINT, r), hedge: pick([0x2e4a26, 0x3a5a2a, 0x2a4230], r) }; },
    details(s) {
      return ({ noren: ['rod', 'bracket', 'panel', 'panel.1.loop', 'panel.1.mark'], sudare: ['valance', 'blind', 'cord', 'bar'], shoji: ['frame', 'kumiko', 'paper', 'foot'], lattice: ['frame', 'slat', 'foot'], halfwall: ['base', 'wall', 'cap'], glasswall: ['base', 'wall', 'cap', 'channel', 'glass', 'post', 'rail'], slats: ['plinth', 'slat', 'rail'], planter: ['box', 'soil', 'hedge'] })[s.kind];
    },
    build: (s, lod, m) => buildPartition(s, lod, m),
  });

  function buildPartition(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, lathe } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kC = lin(s.colors.cloth), kW = lin(s.colors.wood), kPaper = lin(0xf4f0e4), kBam = lin(0xc8b07a);
    const probes = [{ name: 'height', size: 'h', value: H, range: PK[s.kind].h }];
    const kP = lin(s.colors.paint || 0xece6da), kDark = lin(0x2a2826), kAl = lin(0xb8bcc0), kGlass = lin(0xd8e8e8);
    // (a half wall to height zc: a dark base, the painted wall, the wood cap over it all)
    const halfWall = (zc) => {
      box('base', 'plastic', x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, 0, 0.1, 0, kDark, sharp);
      box('wall', 'plastic', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0.1, zc - 0.035, N(0.003, 0), kP);
      box('cap', 'oak', x0, x1, yf, yb, zc - 0.035, zc, N(0.006, 0), kW);
    };
    switch (s.kind) {
      case 'halfwall': {
        halfWall(H);
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'glasswall': {
        // the half wall to 1.0 m, a channel on its cap holding the glass, posts at the ends, a rail over
        const zc = 1.0, cy = (yf + yb) / 2, pw = 0.035;
        halfWall(zc);
        box('channel', 'aluminum', x0 + 0.02, x1 - 0.02, cy - 0.016, cy + 0.016, zc, zc + 0.03, 0, kAl, sharp);
        for (const [a, j] of [[x0 + 0.02, 0], [x1 - 0.02 - pw, 1]]) box('post.' + j, 'aluminum', a, a + pw, cy - 0.0175, cy + 0.0175, zc + 0.03, H - 0.03, N(0.002, 0), kAl);
        box('rail', 'aluminum', x0 + 0.02, x1 - 0.02, cy - 0.0175, cy + 0.0175, H - 0.03, H, N(0.002, 0), kAl);
        box('glass', 'glass', x0 + 0.02 + pw - 0.004, x1 - 0.02 - pw + 0.004, cy - 0.005, cy + 0.005, zc + 0.012, H - 0.026, 0, kGlass, { as: { sharp: true, solid: false } });
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'slats': {
        // a plinth across, vertical battens standing in it, a rail tying their tops
        const zp = 0.08, sw = 0.022, sd = 0.05, gap = 0.034, cy = (yf + yb) / 2;
        box('plinth', 'plastic', x0, x1, yf, yb, 0, zp, N(0.004, 0), kDark);
        box('rail', 'oak', x0, x1, cy - 0.03, cy + 0.03, H - 0.045, H, N(0.004, 0), kW);
        if (hi) {
          const n = Math.floor((W + gap) / (sw + gap)), span = n * sw + (n - 1) * gap, s0 = -span / 2;
          for (let i = 0; i < n; i++) { const a = s0 + i * (sw + gap); box('slat.' + i, 'oak', a, a + sw, cy - sd / 2, cy + sd / 2, zp, H - 0.045, 0.003, kW.map((v) => v * 0.92)); }
        } else box('slat', 'oak', x0, x1, cy - sd / 2, cy + sd / 2, zp, H - 0.045, 0, kW.map((v) => v * 0.8), sharp);
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'planter': {
        // a long box planter, its soil, a clipped hedge standing out of it
        const zb = 0.55, t = 0.025;
        // (the box filled to 4 cm under its rim, the rim's four sides round the soil)
        const hk = lin(s.colors.hedge || 0x2e4a26);
        // (clumps, a little uneven along the top)
        const clumps = Math.max(2, Math.round(W / 0.6)), cw = (W - 0.08) / clumps;
        const clump = (to, i) => { const a = x0 + 0.04 + i * cw, top = H - (i % 2 ? 0.05 : 0); F.leafmass(to, { c: [a + cw / 2, 0, (zb - 0.02 + top) / 2], r: [cw / 2 + 0.012, D / 2 - t - 0.01, (top - zb + 0.02) / 2], box: 0.9, k: hk.map((v) => v * 1.25), size: 0.066, w: 0.62, n: 1000, seed: i * 17 + 3, core: 0.9 }); };
        if (!hi) {
          // (far off: the box, the hedge standing on it)
          box('box', 'fiberglass', x0, x1, yf, yb, 0, zb, 0, kP, sharp);
          const far = new K.Mesh({ measure: true }); for (let i = 0; i < clumps; i++) clump(far, i);
          let up = -1e9; for (let i = 1; i < far.pos.length; i += 3) up = Math.max(up, far.pos[i]);
          box('hedge', 'felt', x0 + 0.04, x1 - 0.04, yf + t + 0.01, yb - t - 0.01, zb, up - 0.004, 0, hk, sharp);
          return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
        }
        box('box', 'fiberglass', x0, x1, yf, yb, 0, zb - 0.04, 0.006, kP);
        box('box.f', 'fiberglass', x0, x1, yf, yf + t, zb - 0.04, zb, 0, kP, sharp);
        box('box.b', 'fiberglass', x0, x1, yb - t, yb, zb - 0.04, zb, 0, kP, sharp);
        box('box.l', 'fiberglass', x0, x0 + t, yf + t, yb - t, zb - 0.04, zb, 0, kP, sharp);
        box('box.r', 'fiberglass', x1 - t, x1, yf + t, yb - t, zb - 0.04, zb, 0, kP, sharp);
        box('soil', 'felt', x0 + t, x1 - t, yf + t, yb - t, zb - 0.04, zb - 0.02, 0, lin(0x3a2a1e), sharp);
        {
          for (let i = 0; i < clumps; i++) {
            const a = x0 + 0.04 + i * cw;
            m.as('hedge.' + i, 'felt', () => clump(m, i), { joint: true, solid: false, sharp: true });
            m.as('hedge.' + i, 'cork', () => K.revolve(m, [a + cw / 2, 0, zb - 0.0195], [0, 0, 1], [[0, 0.02], [0.3, 0.012]], 7, lin(0x5a4230)), { joint: true, solid: false });
          }
        }
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'noren': {
        // two brackets off the wall carry the rod; the panels hang from loops round it
        const rz = H - 0.03, ry = yb - 0.045, kRod = lin(0x6a4a2a);
        for (const [x, j] of [[x0 + 0.02, 0], [x1 - 0.02, 1]]) box('bracket.' + j, 'iron', x - 0.012, x + 0.012, ry - 0.016, yb, rz - 0.012, H, N(0.003, 0), lin(0x2a2a2a), WALL);
        rod('rod', 'oak', [x0 + 0.004, ry, rz], [x1 - 0.004, ry, rz], 0.014, kRod, { n: N(10, 6) });
        const np = { two: 2, three: 3, four: 4 }[s.panels] || 2, pg = 0.012, pw = (W - 0.06 - (np - 1) * pg) / np, t = 0.005;
        const mark = lin(s.colors.cloth === 0xf0eee6 ? 0x1e2a4a : 0xf0eee6);
        if (!hi) { box('panel', 'fabric', x0 + 0.03, x1 - 0.03, ry - 0.0025, ry + 0.0025, 0.01, rz - 0.01, 0, kC, sharp); return { wall: true, mount: 'wall', probes, clearance: { front: 0, back: 0, side: 0 } }; }
        for (let i = 0; i < np; i++) {
          const a = x0 + 0.03 + i * (pw + pg);
          box('panel.' + i, 'fabric', a, a + pw, ry - t / 2, ry + t / 2, 0.01, rz - 0.01, 0, kC, sharp);
          // the loops over the rod: a band at each panel's top, front and back of the rod
          for (const [lx, q] of [[a + 0.03, 0], [a + pw - 0.06, 1]]) {
            box('panel.' + i + '.loop.' + q, 'fabric', lx, lx + 0.03, ry - 0.02, ry - 0.0025, rz - 0.06, rz + 0.012, 0, kC, sharp);
            box('panel.' + i + '.loop.' + q + '.b', 'fabric', lx, lx + 0.03, ry + 0.0025, ry + 0.02, rz - 0.06, rz + 0.012, 0, kC, sharp);
            box('panel.' + i + '.loop.' + q + '.top', 'fabric', lx, lx + 0.03, ry - 0.02, ry + 0.02, rz + 0.012, rz + 0.018, 0, kC, sharp);
          }
          // a printed mark: a disc on the panels' lower middle (one emblem across them)
          // (an even count splits it across the middle two panels as two square halves)
          const even = np % 2 === 0, mid = even ? [np / 2 - 1, np / 2] : [(np - 1) / 2];
          if (mid.includes(i)) {
            const rr = Math.min(0.12, pw * 0.4), cz = Math.max(0.06 + rr, Math.min(H * 0.45, rz - 0.2)), y0 = ry - t / 2 - 0.0015, y1 = ry - t / 2 + 0.0025;
            if (even) box('panel.' + i + '.mark', 'fabric', i === mid[0] ? a + pw - rr : a + 0.002, i === mid[0] ? a + pw - 0.002 : a + rr, y0, y1, cz - rr, cz + rr, 0, mark, sharp);
            else lathe('panel.' + i + '.mark', 'fabric', [a + pw / 2, y1, cz], [0, -1, 0], [[0, rr], [0.004, rr]], 24, mark);
          }
        }
        return { wall: true, mount: 'wall', probes, clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'sudare': {
        // a wooden valance on the wall, the reed blind hanging from it, two cords and a bottom bar
        const vy = yb - 0.03, by = vy - 0.004;
        box('valance', 'oak', x0, x1, vy, yb, H - 0.05, H, N(0.004, 0), kW, WALL);
        box('blind', 'pine', x0 + 0.02, x1 - 0.02, by - 0.003, by + 0.003, 0.03, H - 0.045, 0, kBam, sharp);
        box('bar', 'oak', x0 + 0.015, x1 - 0.015, by - 0.008, by + 0.008, 0.012, 0.04, N(0.004, 0), kW.map((v) => v * 0.8));
        if (hi) {
          for (const [x, j] of [[x0 + W * 0.25, 0], [x1 - W * 0.25, 1]]) rod('cord.' + j, 'fabric', [x, by - 0.0055, 0.035], [x, by - 0.0055, H - 0.052], 0.004, lin(0x8a2a2a), { n: 6 });
        }
        return { wall: true, mount: 'wall', probes, clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'shoji': {
        // one or two leaves, each a wooden frame with kumiko bars and paper behind; feet under
        const nl = W > 1.1 ? 2 : 1, lw = W / nl, fw = 0.03, fd = 0.03, fz = 0.03;
        for (let l = 0; l < nl; l++) {
          const a = x0 + l * lw + (l ? 0.002 : 0), b = a + lw - (l < nl - 1 ? 0.002 : 0), id = 'frame.' + l;
          box(id + '.l', 'hinoki', a, a + fw, -fd / 2, fd / 2, fz, H, N(0.003, 0), kW);
          box(id + '.r', 'hinoki', b - fw, b, -fd / 2, fd / 2, fz, H, N(0.003, 0), kW);
          box(id + '.b', 'hinoki', a + fw - 0.004, b - fw + 0.004, -fd / 2 + 0.001, fd / 2 - 0.001, fz + 0.003, fz + 0.08, N(0.003, 0), kW);
          box(id + '.t', 'hinoki', a + fw - 0.004, b - fw + 0.004, -fd / 2 + 0.001, fd / 2 - 0.001, H - fw, H - 0.003, N(0.003, 0), kW);
          const ia = a + fw, ib = b - fw, iz0 = fz + 0.08, iz1 = H - fw;
          box('paper.' + l, 'paper', ia - 0.004, ib + 0.004, 0.006, 0.01, iz0 - 0.004, iz1 + 0.004, 0, kPaper, { as: { sharp: true, solid: false } });
          // the kumiko: vertical bars (deeper) and horizontal bars, on the front of the paper
          const nv = Math.max(2, Math.round((ib - ia) / 0.2)), nh = Math.max(5, Math.round((iz1 - iz0) / 0.24));
          if (hi) {
            for (let i = 1; i < nv; i++) { const x = ia + ((ib - ia) * i) / nv; box('kumiko.' + l + '.v' + i, 'hinoki', x - 0.006, x + 0.006, -0.012, 0.006, iz0 - 0.004, iz1 + 0.004, 0, kW, sharp); }
            for (let j = 1; j < nh; j++) { const z = iz0 + ((iz1 - iz0) * j) / nh; box('kumiko.' + l + '.h' + j, 'hinoki', ia - 0.004, ib + 0.004, -0.01, 0.006, z - 0.006, z + 0.006, 0, kW, sharp); }
          } else box('kumiko.' + l, 'hinoki', ia, ib, -0.004, 0.006, iz0, iz1, 0, kW.map((v) => v * 0.9 + 0.08), sharp);
        }
        for (const [x, j] of [[x0 + 0.06, 0], [x1 - 0.06, 1]]) box('foot.' + j, 'hinoki', x - 0.04, x + 0.04, yf, yb, 0, fz + 0.004, N(0.006, 0), kW.map((v) => v * 0.8));
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      default: {
        // a lattice screen: posts, top and bottom rails, vertical slats between, feet
        const fz = 0.03, pw = 0.045, sw = 0.024, sd = 0.03, gapS = 0.024;
        for (const [x, j] of [[x0, 0], [x1 - pw, 1]]) box('frame.post.' + j, 'oak', x, x + pw, -0.0225, 0.0225, fz, H, N(0.004, 0), kW);
        box('frame.top', 'oak', x0 + pw - 0.004, x1 - pw + 0.004, -0.02, 0.02, H - 0.05, H - 0.006, N(0.004, 0), kW);
        box('frame.bottom', 'oak', x0 + pw - 0.004, x1 - pw + 0.004, -0.02, 0.02, fz + 0.004, fz + 0.09, N(0.004, 0), kW);
        const n = Math.floor((W - 2 * pw) / (sw + gapS));
        const span = n * sw + (n - 1) * gapS, s0 = -span / 2;
        for (let i = 0; i < n; i++) { const a = s0 + i * (sw + gapS); box('slat.' + i, 'oak', a, a + sw, -sd / 2, sd / 2, fz + 0.086, H - 0.046, N(0.003, 0), kW.map((v) => v * 0.92)); }
        for (const [x, j] of [[x0 + pw / 2, 0], [x1 - pw / 2, 1]]) box('foot.' + j, 'oak', x - 0.04, x + 0.04, yf, yb, 0, fz + 0.004, N(0.006, 0), kW.map((v) => v * 0.8));
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
    }
  }
})();
