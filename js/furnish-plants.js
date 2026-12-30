// Plants (FURNITURE_GUIDE.md 6.32): potted plants for the rooms' corners, tables, sills and ceilings.
// One family, `plant`: a kind (ficus to window box), a mount (floor, table, or hanging from the
// ceiling on three cords) and a pot (terracotta to a wooden box), in the region packs' looks.
// Front toward -y, back toward +y (a plant reads the same from every side but the window box, whose
// trailing ivy spills over its front). A floor or table plant stands with its pot's foot at z = 0; a
// hanging one has its hook at the top (z = h) and its lowest frond or vine at z = 0.
// The pot and its soil, trunks, canes and cacti are solid; leaves, fronds, vines and flowers are thin
// shells (solid: false), each rooted in something solid. At L1 the foliage is one rounded block over
// the soil (and a second under a hanging basket, for what trails), the trunks cut where it begins.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross } = K;
  const pick = F.pick;

  // ---- the kinds: their sizes on each mount they take ---------------------------------------------
  const PK = {
    ficus: { floor: { w: [0.6, 1.0], h: [1.3, 2.1] } },
    fiddle: { floor: { w: [0.55, 0.9], h: [1.2, 2.0] } },
    rubber: { floor: { w: [0.55, 0.9], h: [1.0, 1.8] } },
    kentia: { floor: { w: [0.8, 1.3], h: [1.4, 2.2] } },
    areca: { floor: { w: [0.7, 1.2], h: [1.2, 2.0] } },
    olive: { floor: { w: [0.5, 0.8], h: [1.2, 1.9] }, table: { w: [0.22, 0.35], h: [0.35, 0.55] } },
    bamboo: { floor: { w: [0.45, 0.8], h: [1.4, 2.2] }, table: { w: [0.15, 0.3], h: [0.35, 0.6] } },
    snake: { floor: { w: [0.35, 0.6], h: [0.6, 1.1] }, table: { w: [0.15, 0.3], h: [0.3, 0.5] } },
    dracaena: { floor: { w: [0.5, 0.85], h: [1.2, 2.0] } },
    paradise: { floor: { w: [0.8, 1.3], h: [1.3, 2.0] } },
    monstera: { floor: { w: [0.7, 1.2], h: [0.8, 1.4] }, table: { w: [0.28, 0.35], h: [0.35, 0.5] } },
    column: { floor: { w: [0.3, 0.6], h: [0.9, 1.9] }, table: { w: [0.12, 0.25], h: [0.2, 0.45] } },
    fern: { floor: { w: [0.6, 1.0], h: [0.5, 0.85] }, table: { w: [0.3, 0.35], h: [0.25, 0.4] }, hanging: { w: [0.5, 0.8], h: [0.75, 1.1] } },
    pothos: { floor: { w: [0.35, 0.55], h: [0.9, 1.6] }, table: { w: [0.25, 0.35], h: [0.2, 0.35] }, hanging: { w: [0.4, 0.7], h: [0.8, 1.3] } },
    lily: { floor: { w: [0.5, 0.8], h: [0.7, 1.1] }, table: { w: [0.25, 0.35], h: [0.3, 0.5] } },
    barrel: { floor: { w: [0.35, 0.55], h: [0.45, 0.7] }, table: { w: [0.12, 0.25], h: [0.15, 0.25] } },
    aloe: { floor: { w: [0.5, 0.8], h: [0.5, 0.9] }, table: { w: [0.18, 0.32], h: [0.2, 0.35] } },
    succulents: { table: { w: [0.2, 0.35], h: [0.1, 0.18] } },
    herbs: { table: { w: [0.15, 0.3], h: [0.2, 0.35] } },
    orchid: { table: { w: [0.2, 0.32], h: [0.4, 0.65] } },
    bonsai: { table: { w: [0.25, 0.35], h: [0.2, 0.4] } },
    flowers: { floor: { w: [0.45, 0.7], h: [0.45, 0.8] }, table: { w: [0.2, 0.32], h: [0.22, 0.38] }, hanging: { w: [0.4, 0.6], h: [0.65, 0.9] } },
    ikebana: { table: { w: [0.25, 0.35], h: [0.35, 0.7] } },
    window: { floor: { w: [0.6, 1.2], d: [0.22, 0.32], h: [0.45, 0.7] }, table: { w: [0.28, 0.35], d: [0.14, 0.2], h: [0.2, 0.32] } },
  };
  // the pots each kind is grown in
  const STD = ['terracotta', 'glazed', 'fiberglass', 'concrete', 'basket', 'jp-glazed'];
  const KPOT = {
    ficus: [...STD, 'barrel'], fiddle: STD, rubber: STD, kentia: [...STD, 'barrel'], areca: [...STD, 'barrel'],
    olive: ['terracotta', 'glazed', 'fiberglass', 'concrete', 'barrel', 'galvanized'],
    bamboo: ['glazed', 'fiberglass', 'concrete', 'jp-glazed', 'box', 'barrel'],
    snake: [...STD, 'galvanized', 'box'], dracaena: STD,
    paradise: ['terracotta', 'glazed', 'fiberglass', 'concrete', 'basket', 'barrel'], monstera: STD,
    column: ['terracotta', 'glazed', 'concrete', 'fiberglass'],
    fern: ['terracotta', 'glazed', 'basket', 'galvanized', 'jp-glazed'],
    pothos: ['terracotta', 'glazed', 'fiberglass', 'basket', 'galvanized', 'jp-glazed'],
    lily: ['terracotta', 'glazed', 'fiberglass', 'basket', 'galvanized', 'jp-glazed'],
    barrel: ['terracotta', 'glazed', 'concrete'], aloe: ['terracotta', 'glazed', 'concrete', 'galvanized'],
    succulents: ['terracotta', 'glazed', 'concrete', 'galvanized', 'box', 'jp-glazed'],
    herbs: ['terracotta', 'galvanized', 'box', 'glazed'], orchid: ['glazed', 'jp-glazed', 'basket', 'terracotta'],
    bonsai: ['jp-glazed', 'glazed'], flowers: ['terracotta', 'glazed', 'basket', 'galvanized', 'barrel', 'box'],
    ikebana: ['jp-glazed', 'glazed', 'concrete'], window: ['box'],
  };
  const HANG_POT = ['basket', 'terracotta', 'glazed', 'galvanized'];
  const KINDS = Object.keys(PK);
  const ok = (kind, mount) => !!(PK[kind] && PK[kind][mount]);
  const kindsOn = (mount) => KINDS.filter((k) => ok(k, mount));
  const range = (s, d) => { const m = ok(s.kind, s.mount) ? s.mount : Object.keys(PK[s.kind])[0]; return PK[s.kind][m][d]; };

  // ---- colors --------------------------------------------------------------------------------------
  const POTC = {
    terracotta: [0xb8643a, 0xc07048, 0xa85a36, 0xc88a5a],
    glazed: [0x2a5a7a, 0x1e4a3a, 0xe8e2d4, 0x7a2a22, 0x2e3032, 0xd8b84a, 0x4a8a8a],
    fiberglass: [0xf0eee8, 0x2e3032, 0xc8bca8, 0x6a6e72],
    concrete: [0x9a9894, 0x8a8884, 0xb0aca4],
    basket: [0xb89058, 0x8a6a40, 0xd0b080],
    barrel: [0x7a5230, 0x6a4628, 0x8a5a34],
    galvanized: [0xb8bcc0, 0xa8acb0],
    'jp-glazed': [0x8aa894, 0x3a2a22, 0x2a3a5a, 0xd8d0c0, 0x6a4a3a, 0x5a7a6a],
    box: [0xc79a62, 0x6b4428, 0xb57d3e, 0xe8e4da, 0x2f5a3a],
  };
  // a look's own pot colors, where it has them
  const LOOKC = {
    nautical: { glazed: [0x1e2e4a, 0xf0eee8, 0x2a5a7a], fiberglass: [0xf0eee8, 0x1e2e4a], box: [0xf0eee8, 0x1e2e4a] },
    vegas: { glazed: [0x1e1e20, 0xc8a04a, 0xf0eee8], fiberglass: [0x1e1e20, 0xf0eee8, 0xc8a04a] },
    southwest: { glazed: [0x2a9a96, 0x2a4a9a, 0xc87a3a, 0xd8c8a0] },
    tropical: { glazed: [0x2a8a7a, 0xe8c84a, 0xd85a3a, 0xf0eee8] },
    gulf: { glazed: [0x6ab0c8, 0xf0eee8, 0xe8b8a0] },
    colonial: { glazed: [0x2a3a5a, 0xf0eee8, 0x5a2a22], box: [0xf0eee8, 0x2f4a3a] },
    farm: { box: [0x8a3a2a, 0xc79a62, 0x6b4428] },
    lodge: { box: [0x6b4428, 0x3a2618] },
    'jp-old': { 'jp-glazed': [0x3a2a22, 0x6a4a3a, 0x8aa894], glazed: [0x2a3a5a, 0x3a2a22, 0x7a2a22], box: [0x6b4428, 0x3a2618] },
    onsen: { 'jp-glazed': [0x3a2a22, 0x6a4a3a, 0xd8d0c0], glazed: [0x3a2a22, 0x2a3a5a], box: [0xc79a62, 0x6b4428] },
    'jp-snow': { 'jp-glazed': [0xd8d0c0, 0x2a3a5a, 0x3a2a22], glazed: [0xf0eee8, 0x2a3a5a, 0x7a2a22] },
    'jp-urban': { 'jp-glazed': [0xf0eee8, 0x2e3032, 0x8aa894] },
  };
  const LEAFC = {
    ficus: [0x3a6a2e, 0x4a7a36, 0x2e5a2a], fiddle: [0x2e5a26, 0x3a6a2a], rubber: [0x1e3a22, 0x2a3a26, 0x3a2a26],
    kentia: [0x3a6a32, 0x2e5e2e], areca: [0x6a8a3a, 0x5a8a3a], olive: [0x7a8a6a, 0x6a7a5a], bamboo: [0x4a7a2e, 0x5a8a36],
    snake: [0x2a4a2a, 0x3a5a2a, 0x4a6a32], dracaena: [0x2e5a2a, 0x3a6a2e], paradise: [0x3a6a4a, 0x4a7a52],
    monstera: [0x1e4a26, 0x2a5a2a], column: [0x4a7a4a, 0x5a8a5a, 0x3a6a4a], fern: [0x5a8a2e, 0x4a7a2a],
    pothos: [0x4a7a2a, 0x6a8a32, 0x3a6a2a], lily: [0x1e4a26, 0x2a5228], barrel: [0x4a7a5a, 0x3a6a4a],
    aloe: [0x6a8a6a, 0x5a7a5a, 0x7a9a7a], succulents: [0x8aa8a0, 0x7a9a7a], herbs: [0x4a7a32, 0x5a8a3a],
    orchid: [0x2a5a2a, 0x3a6a32], bonsai: [0x2e4a26, 0x3a5a2a], flowers: [0x3a6a2e, 0x2e5a2a],
    ikebana: [0x3a5a2a, 0x4a6a32], window: [0x3a6a2e, 0x4a7a32],
  };
  const BLOOM = {
    flowers: [0xd8343a, 0xe86a9a, 0xf0e8f0, 0xe8c83a, 0x8a4ab8, 0xe8743a, 0xc8344a],
    orchid: [0xf4f0f2, 0xe88ab8, 0xb85a9a, 0xf0e070, 0xd8b8d8],
    ikebana: [0xf0c8d0, 0xe85a6a, 0xf4f0ea, 0xe8c83a, 0xd86a3a],
    lily: [0xf4f2ea],
  };

  // ---- the family -----------------------------------------------------------------------------------
  const looks = {
    colonial: { kind: ['fern', 'ficus', 'kentia', 'flowers', 'herbs', 'window', 'lily'], pot: ['terracotta', 'glazed', 'box', 'basket'] },
    nautical: { kind: ['kentia', 'fern', 'snake', 'succulents', 'aloe', 'pothos'], pot: ['terracotta', 'glazed', 'basket', 'galvanized', 'box'] },
    urban: { kind: ['fiddle', 'monstera', 'snake', 'rubber', 'pothos', 'ficus', 'dracaena', 'column', 'succulents', 'lily'], pot: ['fiberglass', 'concrete', 'glazed', 'box'] },
    vintage: { kind: ['fern', 'pothos', 'lily', 'rubber', 'kentia', 'flowers', 'orchid'], pot: ['terracotta', 'glazed', 'basket', 'galvanized'] },
    suburban: { kind: ['ficus', 'lily', 'pothos', 'dracaena', 'snake', 'flowers', 'fern', 'orchid', 'herbs'], pot: ['terracotta', 'glazed', 'fiberglass', 'basket'] },
    farm: { kind: ['herbs', 'flowers', 'fern', 'window', 'succulents', 'pothos', 'aloe'], pot: ['galvanized', 'terracotta', 'barrel', 'box', 'basket'] },
    gulf: { kind: ['kentia', 'areca', 'paradise', 'fern', 'monstera', 'flowers', 'pothos', 'snake'], pot: ['terracotta', 'glazed', 'basket', 'fiberglass', 'galvanized'] },
    lodge: { kind: ['fern', 'ficus', 'pothos', 'snake', 'dracaena', 'flowers'], pot: ['barrel', 'basket', 'terracotta', 'galvanized'] },
    southwest: { kind: ['column', 'barrel', 'aloe', 'succulents', 'olive', 'snake'], pot: ['terracotta', 'concrete', 'glazed'] },
    vegas: { kind: ['kentia', 'areca', 'paradise', 'fiddle', 'orchid', 'snake', 'column', 'dracaena'], pot: ['fiberglass', 'glazed', 'concrete'] },
    socal: { kind: ['paradise', 'fiddle', 'monstera', 'olive', 'succulents', 'aloe', 'column', 'kentia', 'snake'], pot: ['concrete', 'terracotta', 'fiberglass', 'glazed'] },
    tropical: { kind: ['paradise', 'monstera', 'areca', 'kentia', 'pothos', 'fern', 'orchid', 'flowers', 'bamboo'], pot: ['glazed', 'basket', 'terracotta', 'fiberglass'] },
    'jp-urban': { kind: ['bamboo', 'snake', 'pothos', 'monstera', 'ficus', 'orchid', 'succulents', 'bonsai', 'dracaena'], pot: ['fiberglass', 'jp-glazed', 'concrete', 'glazed', 'box'] },
    'jp-old': { kind: ['bonsai', 'ikebana', 'bamboo', 'fern', 'orchid', 'flowers'], pot: ['jp-glazed', 'glazed', 'basket', 'box'] },
    okinawa: { kind: ['areca', 'kentia', 'pothos', 'monstera', 'aloe', 'succulents', 'bamboo', 'dracaena', 'flowers'], pot: ['jp-glazed', 'terracotta', 'concrete', 'glazed'] },
    'jp-snow': { kind: ['bonsai', 'ikebana', 'pothos', 'snake', 'orchid', 'fern', 'flowers', 'bamboo'], pot: ['jp-glazed', 'fiberglass', 'glazed', 'basket'] },
    onsen: { kind: ['bonsai', 'ikebana', 'bamboo', 'fern', 'orchid', 'snake'], pot: ['jp-glazed', 'basket', 'box', 'concrete'] },
  };
  F.family({
    id: 'plant', name: 'Plants', kind: 'plant',
    budget: (s) => ({ l0: BUDGET[s.kind] || 6000, l1: 400 }),
    slots: {
      kind: KINDS,
      mount: ['floor', 'table', 'hanging'],
      pot: ['terracotta', 'glazed', 'fiberglass', 'concrete', 'basket', 'barrel', 'galvanized', 'jp-glazed', 'box'],
    },
    // (round plants: their depth is about their width; a window box its own)
    dims: {
      w: (s) => range(s, 'w'),
      d: (s) => (s.kind === 'window' ? range(s, 'd') : s.w !== undefined ? [+(s.w * 0.9).toFixed(3), s.w] : range(s, 'w')),
      h: (s) => range(s, 'h'),
    },
    rules(s) {
      const out = [], has = (k) => s[k] !== undefined;
      if (has('kind') && has('mount') && !ok(s.kind, s.mount)) out.push(`a ${s.kind} is not grown ${s.mount === 'hanging' ? 'hanging' : 'on the ' + s.mount}`);
      if (has('kind') && has('pot') && !KPOT[s.kind].includes(s.pot)) out.push(`a ${s.kind} is not potted in ${s.pot}`);
      if (has('mount') && has('pot') && s.mount === 'hanging' && !HANG_POT.includes(s.pot)) out.push('a hanging plant is in a basket or a light pot');
      if (has('mount') && has('pot') && s.pot === 'barrel' && s.mount !== 'floor') out.push('a half barrel stands on the floor');
      return out;
    },
    bad: [{ kind: 'ficus', mount: 'table' }, { kind: 'window', pot: 'terracotta' }, { kind: 'fern', mount: 'hanging', pot: 'barrel' }, { kind: 'bonsai', pot: 'basket' }],
    styles: Object.assign({
      floor: { mount: ['floor'], kind: kindsOn('floor') },
      table: { mount: ['table'], kind: kindsOn('table') },
      hanging: { mount: ['hanging'], kind: kindsOn('hanging'), pot: HANG_POT },
    }, looks),
    palette(s, r) {
      const potList = (LOOKC[s.style] && LOOKC[s.style][s.pot]) || POTC[s.pot] || POTC.terracotta;
      return {
        pot: pick(potList, r), leaf: pick(LEAFC[s.kind] || LEAFC.ficus, r),
        bloom: pick(BLOOM[s.kind] || BLOOM.flowers, r), bloom2: pick(BLOOM.flowers, r),
        bark: pick([0x6a4a2e, 0x5a4a3a, 0x7a6a52, 0x4a3a2a], r), seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const D = {
        ficus: ['trunk', 'branch', 'leaf'], olive: ['trunk', 'branch', 'leaf'], fiddle: ['trunk', 'leaf'], rubber: ['trunk', 'leaf'],
        kentia: ['stem', 'frond'], areca: ['stem', 'frond'], fern: ['frond'], dracaena: ['cane', 'leaf'], bamboo: ['cane', 'leaf'],
        snake: ['leaf'], aloe: ['leaf'], lily: ['leaf', 'flower'], monstera: ['leaf'], paradise: ['leaf'],
        pothos: s.mount === 'floor' ? ['pole', 'leaf'] : ['vine'], column: ['column'], barrel: ['globe', 'flower'],
        succulents: ['rosette'], herbs: ['herb'], orchid: ['leaf', 'stake', 'spike'], bonsai: ['trunk', 'branch', 'pad'],
        flowers: ['leaf'], ikebana: ['water', 'kenzan', 'stem'], window: ['clump'],
      }[s.kind] || [];
      return ['pot', s.kind === 'ikebana' ? null : 'soil', s.mount === 'hanging' ? 'cord' : null, s.mount === 'hanging' ? 'hook' : null, ...D].filter(Boolean);
    },
    build: (s, lod, m) => buildPlant(s, lod, m),
  });
  const BUDGET = {
    ficus: 7000, olive: 7000, fiddle: 5000, rubber: 5000, kentia: 7000, areca: 8000, fern: 9000, dracaena: 7000,
    bamboo: 10000, snake: 3000, aloe: 3000, lily: 4500, monstera: 3000, paradise: 3000, pothos: 9000, column: 3500,
    barrel: 3500, succulents: 7000, herbs: 5000, orchid: 4000, bonsai: 4000, flowers: 13000, ikebana: 4000, window: 20000,
  };

  // ---- leaf outlines: the width along a leaf (0 at its base, 1 at its tip) --------------------------
  const SH = {
    lance: (t) => Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.06 + t * 0.92)), 0.7),
    ovate: (t) => (t < 0.35 ? 0.2 + 0.8 * Math.sin((Math.PI / 2) * (t / 0.35)) : Math.pow(Math.cos((Math.PI / 2) * ((t - 0.35) / 0.65)), 0.8)),
    strap: (t) => (t < 0.08 ? 0.55 + 5.6 * t : t > 0.7 ? Math.pow((1 - t) / 0.3, 0.7) : 1),
    fiddle: (t) => (t < 0.12 ? 0.18 : t < 0.7 ? 0.45 + 0.55 * Math.pow((t - 0.12) / 0.58, 1.3) : Math.pow(Math.cos((Math.PI / 2) * ((t - 0.7) / 0.3)), 0.6)),
    heart: (t) => (t < 0.22 ? 0.6 + 1.8 * t : Math.pow(Math.cos((Math.PI / 2) * ((t - 0.22) / 0.78)), 0.9)),
    sword: (t) => (t < 0.8 ? 0.75 + 0.25 * Math.sin((Math.PI * t) / 0.8) : (1 - t) / 0.2),
    taper: (t) => 1 - 0.9 * t,
    oblong: (t) => Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.04 + t * 0.93)), 0.45),
  };
  // a blade on a stalk: the first f of its length the stalk
  const stalk = (fn, f, sw = 0.1) => (t) => (t < f ? sw : fn((t - f) / (1 - f)));

  function buildPlant(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, hang = s.mount === 'hanging', table = s.mount === 'table';
    const C = s.colors, kLeaf = lin(C.leaf);
    const between = (a, b) => a + (b - a) * R();
    const jit = (k, f = 0.12) => { const j = 1 + (R() - 0.5) * f; return k.map((v) => Math.min(1, v * j)); };

    // ---- the pot: its size, its shape, the soil's top -------------------------------------------------
    const P = potPlan(s, W, D, H, R);
    const zS = P.soilTop, rimTop = P.rimTop;
    // how far down a hanging plant may trail below its basket (the cords at least 15 cm)
    const trailMax = hang ? Math.max(0.05, H - 0.045 - 0.15 - rimTop) : 0;
    const zFloor = hang ? -trailMax : 0.012;
    const M = 0.025; // (foliage keeps this clear of the pot's rim)
    const inFoot = (p, mg) => (P.sq ? Math.abs(p[0]) < P.hx + mg && Math.abs(p[1]) < P.hy + mg : Math.hypot(p[0], p[1]) < P.rt + mg);
    // keep a path (all but its root) clear of the pot and over the floor
    // (each path clamped a little higher or lower than the next, so no two lie in one plane)
    const keep = (pts, mg = M) => {
      const o = R() * 0.006;
      return pts.map((p, i) => {
        if (i === 0) return p;
        let z = p[2];
        if (inFoot(p, mg) && z < rimTop + 0.012 + o) z = rimTop + 0.012 + o;
        if (z < zFloor + o) z = zFloor + o;
        return [p[0], p[1], z];
      });
    };
    const keepPt = (p, mg = M) => keep([p, p], mg)[1];
    // a path: from p0 along azimuth az, rising at e0 (radians), bending down by bend over its length L
    const arc = (p0, az, e0, bend, L, n, emin = -1.45) => {
      const pts = [p0.slice()], sg = L / (n - 1);
      let p = p0.slice(), e = e0;
      for (let i = 1; i < n; i++) {
        p = [p[0] + sg * Math.cos(e) * Math.cos(az), p[1] + sg * Math.cos(e) * Math.sin(az), p[2] + sg * Math.sin(e)];
        pts.push(p);
        e = Math.max(emin, e - bend / (n - 2));
      }
      return pts;
    };
    // the same, its length set so its highest point is at zTop (or its reach so it ends rch out)
    const arcTo = (p0, az, e0, bend, n, zTop) => {
      const a = arc(p0, az, e0, bend, 1, n), mz = Math.max(...a.map((p) => p[2])) - p0[2];
      return arc(p0, az, e0, bend, mz > 0.01 ? Math.max(0.05, (zTop - p0[2]) / mz) : zTop - p0[2], n);
    };
    const arcReach = (p0, az, e0, bend, n, rch) => {
      const a = arc(p0, az, e0, bend, 1, n), mr = Math.max(...a.map((p) => Math.hypot(p[0] - p0[0], p[1] - p0[1])));
      return arc(p0, az, e0, bend, mr > 0.01 ? rch / mr : rch, n);
    };
    // a point and the way along a path, at fraction t of its length
    const along = (pts, t) => {
      const L = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
      const at = t * L[L.length - 1];
      let i = 1;
      while (i < pts.length - 1 && L[i] < at) i++;
      const f = (at - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
      return [add(pts[i - 1], scl(sub(pts[i], pts[i - 1]), f)), unit(sub(pts[i], pts[i - 1]))];
    };
    // a height inside the soil (clear of its top and its bottom, so no leaf's face lies in either)
    const zIn = () => zS - 0.0025 - R() * Math.max(0, P.sd - 0.005);
    // a spot on the soil (fr of the way out from the middle)
    const spot = (fr) => {
      if (P.sq) return [(R() * 2 - 1) * P.sx * fr, (R() * 2 - 1) * P.sy * fr, zIn()];
      const r = P.rs * fr * Math.sqrt(R()), a = R() * Math.PI * 2;
      return [r * Math.cos(a), r * Math.sin(a), zIn()];
    };
    const horiz = (az) => [Math.cos(az), Math.sin(az), 0];
    const azOf = (v) => Math.atan2(v[1], v[0]);

    // ---- the plan: what is drawn, as data (so the far view can measure the foliage it stands for) ----
    // structure: solid, drawn at both levels (cut where the foliage block begins at L1)
    // crown: the foliage (thin shells, and the twigs inside it), drawn at L0 only
    // deco: little things drawn at L0 only, inside the outline
    const S = [], CR = [], DECO = [];
    // prims for a crown element (each one part: its items share its name)
    const blade = (pts0, az, w, th, shape, k, smin = 0.08, dzr = 0.003) => { const dz = (R() - 0.5) * dzr, pts = pts0.map((p) => [p[0], p[1], p[2] + dz]); return { t: 'blade', pts, az, roll: (R() - 0.5) * 0.3, w, th, k, sc: pts.map((_, i) => Math.max(smin, shape(i / (pts.length - 1)) || 0)) }; };
    const puff = (c, rx, rz, k, n = 10, lump = 0.12) => ({ t: 'puff', c, rx, rz, k, n, tilt: [(R() - 0.5) * 0.24, (R() - 0.5) * 0.24], spin: R() * 6.283, lumps: Array.from({ length: 7 }, () => 1 - lump / 2 + lump * R()) });
    // a mass's axis, and a point inside its foot (d up the axis from its bottom)
    const axOf = (pf) => unit([pf.tilt[0], pf.tilt[1], 1]);
    const footOf = (pf, d) => add(sub(pf.c, scl(axOf(pf), pf.rz)), scl(axOf(pf), d));
    const tube = (pts, r, k) => ({ t: 'tube', pts, r, k });
    const tri = (a, b, c, k, d = 0.003) => ({ t: 'tri', a, b, c, k, d });
    const turn = (base, ax, prof, k, n = 10) => ({ t: 'turn', base, ax, prof, k, n, spin: R() * 6.283 });
    const crown = (name, mat, items, o = {}) => CR.push(Object.assign({ name, mat, items }, o));

    // a frond: a rachis on an arc and pairs of leaflets along it (each a thin triangle)
    const frond = (pts, nl, ll, droop, fwd, k, rr, t0 = 0.18, bwf = 0.16) => {
      const items = [tube(pts, rr, k.map((v) => v * 0.85))], az0 = azOf(sub(pts[pts.length - 1], pts[0]));
      for (let j = 0; j < nl; j++) {
        const t = t0 + ((1 - t0) * (j + 0.5)) / nl, [p, tg] = along(pts, t);
        const len = ll * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * (j + 0.5) / nl)), 0.6);
        let sd = cross(tg, [0, 0, 1]);
        sd = Math.hypot(...sd) < 0.2 ? [-Math.sin(az0), Math.cos(az0), 0] : unit(sd);
        const bw = Math.min(0.02, len * bwf);
        for (const sg of [-1, 1]) {
          const dir = unit(add(add(scl(sd, sg * Math.cos(droop)), scl(tg, fwd)), [0, 0, -Math.sin(droop)]));
          const tip = keepPt(add(add(p, scl(dir, len)), [0, 0, (R() - 0.5) * 0.012]));
          items.push(tri(sub(p, scl(tg, bw / 2)), add(p, scl(tg, bw / 2)), tip, jit(k, 0.1)));
        }
      }
      return items;
    };
    // a trunk: a tapering round stem along a path (cut at L1)
    const trunk = (name, pts, r0, r1, k, mat = 'cork') => S.push({ t: 'trunk', name, pts, r0, r1, k, mat });

    // ---- the kinds ----------------------------------------------------------------------------------
    const kind = s.kind, top = H, reach = W / 2 * 0.95, sz = table ? 0.4 : 1;
    switch (kind) {
      case 'ficus': case 'olive': {
        // trunk(s) braided up to the crown; a branch out to each leafy mass round the crown
        const olive = kind === 'olive', nT = olive ? 1 : 1 + Math.floor(R() * 3), Rc = reach * 0.9;
        const np = olive ? (table ? 8 + Math.floor(R() * 4) : 14 + Math.floor(R() * 6)) : 13 + Math.floor(R() * 6), rx0 = Rc * (olive ? 0.32 : 0.4);
        const d = Rc - rx0, cs = [];
        for (let i = 0; i < np; i++) {
          const az = i * 2.39996 + R() * 0.5, el = i === 0 ? Math.PI / 2 : between(-0.35, 1.25), rx = rx0 * between(0.8, 1.15);
          cs.push({ c: [Math.cos(el) * Math.cos(az) * d, Math.cos(el) * Math.sin(az) * d, Math.sin(el) * d * (olive ? 0.75 : 1.15)], rx, rz: rx * (olive ? 0.85 : 0.9) });
        }
        const zTopRel = Math.max(...cs.map((q) => q.c[2] + q.rz)), zLowRel = Math.min(...cs.map((q) => q.c[2] - q.rz));
        const zCr = top - zTopRel;
        // (the trunk runs up into the crown, its branches hidden among the leaves)
        let zc = zCr - d * 0.2;
        zc = Math.max(zc, zS + (table ? 0.06 : 0.2));
        const r0 = table ? 0.009 : nT > 1 ? 0.016 : 0.022, r1 = table ? 0.006 : 0.011, tops = [];
        for (let j = 0; j < nT; j++) {
          const pts = [];
          for (let q = 0; q <= 5; q++) {
            const z = zS - 0.012 + ((zc - zS + 0.012) * q) / 5;
            if (nT === 1) pts.push([Math.sin(q * 1.3) * (olive ? 0.03 : 0.012) * sz * (q / 5), Math.cos(q * 0.9) * 0.01 * sz * (q / 5), z]);
            else { const ph = (j / nT) * Math.PI * 2 + q * 0.9, rr = 0.022 * (1 - 0.55 * (q / 5)); pts.push([rr * Math.cos(ph), rr * Math.sin(ph), z]); }
          }
          trunk('trunk.' + j, pts, r0, r1, lin(C.bark));
          tops.push(pts[5]);
        }
        cs.forEach((q, i) => {
          const c = [q.c[0], q.c[1], q.c[2] + zCr], t0 = tops[i % nT], pf = puff(c, q.rx, q.rz, jit(kLeaf, 0.2), 10, 0.18);
          pf.leaf = q.rx * (olive ? 0.5 : 0.56); pf.lw = olive ? 0.32 : 0.5; pf.ln = olive ? 90 : 110;
          // the branch from the trunk's top into the mass's foot
          crown('branch.' + i, 'cork', [{ t: 'rod', a: [t0[0] + between(-0.003, 0.003), t0[1] + between(-0.003, 0.003), t0[2] - 0.006 - 0.0023 * (i % 5)], b: footOf(pf, 0.012), r: table ? 0.004 : 0.007, k: lin(C.bark) }], { solid: true });
          crown('leaf.' + i, 'felt', [pf]);
        });
        break;
      }
      case 'fiddle': case 'rubber': {
        // one stem (a rubber plant one or two) with big leaves spiraling up its top half
        const fid = kind === 'fiddle', nT = fid ? 1 : 1 + Math.floor(R() * 2);
        for (let j = 0; j < nT; j++) {
          const ox = nT > 1 ? (j ? 0.035 : -0.035) : 0, zt = top - (fid ? 0.18 : 0.14) - (j ? 0.25 : 0);
          const lean = between(-0.04, 0.04), pts = [];
          for (let q = 0; q <= 4; q++) pts.push([ox + lean * (q / 4) * (q / 4), lean * 0.5 * (q / 4), zS - 0.012 + ((zt - zS + 0.012) * q) / 4]);
          trunk('trunk.' + j, pts, 0.017, 0.011, lin(fid ? C.bark : 0x5a4a3a));
          const nl = fid ? 14 + Math.floor(R() * 8) : 12 + Math.floor(R() * 6);
          for (let i = 0; i < nl; i++) {
            const t = 0.42 + 0.58 * (i / (nl - 1)), [p] = along(pts, t), az = i * 2.39996 + j, up = i >= nl - 2;
            const base = add(p, scl(horiz(az), 0.005));
            const e0 = up ? between(1.15, 1.4) : between(0.1, 0.65) + t * 0.35, L = (fid ? between(0.24, 0.32) : between(0.2, 0.27)) * (W / 0.75);
            const pts2 = keep(arc(base, az, e0, fid ? between(0.4, 0.8) : between(0.3, 0.6), Math.min(L, reach * 0.95), 6));
            crown('leaf.' + j + '.' + i, fid ? 'plastic' : 'gloss', [blade(pts2, az, (fid ? between(0.08, 0.1) : between(0.05, 0.065)) * (W / 0.75), 0.002, fid ? SH.fiddle : stalk(SH.ovate, 0.12, 0.2), jit(kLeaf, 0.15))]);
          }
        }
        break;
      }
      case 'kentia': case 'areca': {
        // stems (a kentia's few, an areca's cluster of canes) each crowned with arching fronds
        const ken = kind === 'kentia', ns = ken ? 2 + Math.floor(R() * 3) : 4 + Math.floor(R() * 3);
        const placed = [];
        for (let j = 0; j < ns; j++) {
          let b = spot(0.55);
          for (let tr = 0; tr < 8 && placed.some((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) < 0.04); tr++) b = spot(0.6);
          placed.push(b);
          const zt = zS + (H - zS) * (ken ? between(0.18, 0.32) : between(0.15, 0.5)), a = azOf(b) || j, lean = ken ? 0.05 : 0.07;
          const pts = [[b[0], b[1], zS - 0.012], [b[0] + Math.cos(a) * lean * 0.4, b[1] + Math.sin(a) * lean * 0.4, (zS + zt) / 2], [b[0] + Math.cos(a) * lean, b[1] + Math.sin(a) * lean, zt]];
          trunk('stem.' + j, pts, ken ? 0.015 : 0.012, ken ? 0.011 : 0.009, lin(ken ? 0x4a5a32 : 0x9aa04a), 'gloss');
          const nf = ken ? 3 + Math.floor(R() * 3) : 2 + Math.floor(R() * 2), tp = pts[2];
          for (let i = 0; i < nf; i++) {
            const az = a + (i - (nf - 1) / 2) * (ken ? 1.4 : 1.1) + between(-0.3, 0.3);
            const e0 = ken ? between(0.9, 1.35) : between(1.1, 1.42), bend = ken ? between(1.5, 2.1) : between(0.9, 1.4);
            const fb = [tp[0] + Math.cos(az) * 0.004, tp[1] + Math.sin(az) * 0.004, tp[2] - 0.008 - i * 0.0013];
            let fp = arcTo(fb, az, e0, bend, 7, top * between(0.88, 1));
            const rr = Math.max(...fp.map((p) => Math.hypot(p[0], p[1])));
            if (rr > reach) fp = arcReach(fb, az, e0, bend, 7, reach - Math.hypot(tp[0], tp[1]));
            fp = keep(fp);
            crown('frond.' + j + '.' + i, 'plastic', frond(fp, ken ? 11 : 13, (ken ? between(0.2, 0.3) : between(0.14, 0.22)) * (W / 1.0), ken ? between(0.6, 1.0) : between(0.15, 0.35), ken ? 0.35 : 0.5, jit(kLeaf, 0.1), 0.005, 0.26));
          }
        }
        break;
      }
      case 'fern': {
        // fronds from the crown in the middle of the pot, arching over its rim (hanging: falling)
        const nf = table ? 12 + Math.floor(R() * 4) : hang ? 18 + Math.floor(R() * 6) : 18 + Math.floor(R() * 6);
        for (let i = 0; i < nf; i++) {
          const az = i * 2.39996 + R() * 0.4, b = spot(0.25);
          const e0 = hang ? between(0.3, 1.0) : between(0.55, 1.35), bend = hang ? between(2.2, 3.0) : between(1.6, 2.5);
          const fp = keep(arcReach(b, az, e0, bend, 7, reach * between(0.8, 1)));
          crown('frond.' + i, 'felt', frond(fp, table ? 9 : 12, (table ? between(0.035, 0.05) : between(0.055, 0.085)) * (W / 0.8), 0.25, 0.35, jit(kLeaf, 0.12), 0.003, 0.1, 0.4));
        }
        break;
      }
      case 'dracaena': {
        // two or three bare canes to different heights, a tuft of strap leaves on each
        const nc = 2 + Math.floor(R() * 2), narrow = R() < 0.5, hs = [0.95, 0.7, 0.5];
        for (let j = 0; j < nc; j++) {
          const b = [Math.cos(j * 2.1) * 0.03, Math.sin(j * 2.1) * 0.03, zS - 0.012], a = j * 2.1;
          const tl = narrow ? between(0.25, 0.38) : between(0.35, 0.5), zt = zS + (top - zS - tl * 0.6) * hs[j];
          const pts = [b, [b[0] + Math.cos(a) * 0.03, b[1] + Math.sin(a) * 0.03, (b[2] + zt) / 2], [b[0] + Math.cos(a) * 0.07, b[1] + Math.sin(a) * 0.07, zt]];
          trunk('cane.' + j, pts, 0.014, 0.012, lin(C.bark));
          const tp = pts[2], nl = 14 + Math.floor(R() * 6);
          for (let i = 0; i < nl; i++) {
            const az = i * 2.39996, e0 = between(-0.15, 1.4), base = [tp[0] + Math.cos(az) * 0.005, tp[1] + Math.sin(az) * 0.005, tp[2] - 0.006 - i * 0.0012];
            const L = Math.min(tl * between(0.8, 1.1), reach * 0.9);
            crown('leaf.' + j + '.' + i, narrow ? 'plastic' : 'gloss', [blade(keep(arc(base, az, e0, between(0.4, 0.9), L, 5)), az, narrow ? 0.008 : between(0.022, 0.032), 0.0015, SH.strap, jit(kLeaf, 0.15), narrow ? 0.25 : 0.15)]);
          }
        }
        break;
      }
      case 'bamboo': {
        // canes ringed at their nodes, leaves sprigging from the upper nodes and a tuft at the top
        const nc = table ? 3 + Math.floor(R() * 3) : 4 + Math.floor(R() * 4), rc = table ? 0.008 : 0.012, sp = table ? between(0.07, 0.1) : between(0.15, 0.22);
        const placed = [];
        for (let j = 0; j < nc; j++) {
          let b = spot(0.6), tr = 0;
          for (; tr < 14 && placed.some((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) < rc * 2.6 + 0.008); tr++) b = spot(0.75);
          if (tr === 14) continue;
          placed.push(b);
          const zt = zS + (top - zS) * (table ? between(0.55, 0.85) : between(0.62, 0.88)), prof = [[0, rc]];
          const len = zt - zS + 0.012;
          for (let z = sp; z < len - 0.03; z += sp) prof.push([z - 0.006, rc], [z, rc * 1.12], [z + 0.006, rc]);
          prof.push([len, rc]);
          S.push({ t: 'lathe', name: 'cane.' + j, mat: 'gloss', base: [b[0], b[1], zS - 0.012 - j * 0.0009], prof, n: 10, k: lin(table ? 0x5a8a3a : 0x9a9a4a), clip: true });
          // leaves at the upper nodes, and a tuft at the top
          let li = 0;
          for (let z = sp; z < len - 0.03; z += sp) {
            if (z < len * (table ? 0.6 : 0.3)) continue;
            const nn = table ? 2 + Math.floor(R() * 2) : 3 + Math.floor(R() * 3), a0 = R() * Math.PI * 2;
            for (let i = 0; i < nn; i++) {
              const az = a0 + (i * Math.PI * 2) / nn + between(-0.4, 0.4), base = [b[0] + Math.cos(az) * rc * 0.5, b[1] + Math.sin(az) * rc * 0.5, zS - 0.012 + z];
              const L = Math.min((table ? between(0.06, 0.1) : between(0.15, 0.24)), reach * 0.8);
              crown('leaf.' + j + '.' + li++, 'plastic', [blade(keep(arc(base, az, between(-0.1, 0.6), 0.7, L, 4)), az, table ? 0.01 : 0.016, 0.0015, SH.lance, jit(kLeaf, 0.15))]);
            }
          }
          for (let i = 0; i < 3; i++) {
            const az = i * 2.1 + R(), base = [b[0] + Math.cos(az) * rc * 0.3, b[1] + Math.sin(az) * rc * 0.3, zS - 0.012 + len - 0.01];
            const L = Math.min(top - (zS + len) + 0.02, table ? 0.1 : 0.22);
            crown('leaf.' + j + '.' + li++, 'plastic', [blade(keep(arc(base, az, between(1.0, 1.35), 0.4, Math.max(0.05, L), 4)), az, table ? 0.01 : 0.014, 0.0015, SH.lance, jit(kLeaf, 0.15))]);
          }
        }
        break;
      }
      case 'snake': case 'aloe': case 'lily': case 'monstera': case 'paradise': {
        // a rosette from the soil: leaves on their stalks (or none) arching out, to the plant's height
        const cfg = {
          snake: { n: [6, 12], e: [1.3, 1.5], b: [0.05, 0.3], w: table ? [0.012, 0.02] : [0.022, 0.034], th: 0.003, sh: SH.sword, mat: 'plastic', fr: 0.5, hf: [0.6, 1] },
          aloe: { n: [10, 16], e: [0.5, 1.2], b: [0.5, 0.9], w: table ? [0.012, 0.018] : [0.026, 0.04], th: 0.008, sh: SH.taper, mat: 'plastic', fr: 0.15, hf: [0.6, 1] },
          lily: { n: [9, 14], e: [0.95, 1.35], b: [0.9, 1.4], w: table ? [0.022, 0.03] : [0.04, 0.055], th: 0.002, sh: stalk(SH.lance, 0.4), mat: 'gloss', fr: 0.3, hf: [0.7, 0.92] },
          monstera: { n: [6, 9], e: [0.95, 1.4], b: [1.3, 1.9], w: table ? [0.05, 0.065] : [0.11, 0.15], th: 0.002, sh: stalk(SH.heart, 0.45, 0.08), mat: 'gloss', fr: 0.3, hf: [0.75, 1], seg: 11 },
          paradise: { n: [7, 10], e: [1.2, 1.45], b: [0.25, 0.6], w: [0.12, 0.16], th: 0.002, sh: stalk(SH.oblong, 0.5, 0.06), mat: 'plastic', fr: 0.35, hf: [0.75, 1] },
        }[kind];
        const n = cfg.n[0] + Math.floor(R() * (cfg.n[1] - cfg.n[0] + 1));
        for (let i = 0; i < n; i++) {
          const az = i * 2.39996 + R() * 0.3, e0 = between(...cfg.e), bend = between(...cfg.b), rr = (P.sq ? Math.min(P.sx, P.sy) : P.rs) * cfg.fr * between(0.3, 1);
          // (each leaf rises from its own side of the crown, so none crosses the middle)
          const b = [Math.cos(az) * rr, Math.sin(az) * rr, zIn()];
          let pts = arcTo(b, az, e0, bend, cfg.seg || (kind === 'aloe' || kind === 'snake' ? 5 : 7), zS + (top - zS) * (i === 0 ? 1 : between(...cfg.hf)));
          const ro = Math.max(...pts.map((p) => Math.hypot(p[0], p[1])));
          if (ro > reach) pts = arcReach(b, az, e0, bend, pts.length, reach - Math.hypot(b[0], b[1]));
          crown('leaf.' + i, cfg.mat, [blade(keep(pts), az, between(...cfg.w), cfg.th, cfg.sh, jit(kLeaf, kind === 'snake' ? 0.3 : 0.15))]);
        }
        if (kind === 'lily') {
          // white spathes on stalks above the leaves, a cream spadix in each
          const nfl = 1 + Math.floor(R() * 3);
          for (let i = 0; i < nfl; i++) {
            const az = i * 2.1 + R() * 0.8, rr = P.rs * between(0.1, 0.3), b = [Math.cos(az) * rr, Math.sin(az) * rr, zIn()], st = arcTo(b, az, between(1.38, 1.5), 0.15, 5, top);
            const tp = st[st.length - 1], sl = table ? 0.05 : 0.09;
            crown('flower.' + i, 'plastic', [
              tube(st, 0.003, lin(0x4a7a3a)),
              blade(arc(sub(tp, [0, 0, 0.004]), az + Math.PI, 1.2, 0.5, sl, 5), az + Math.PI, sl * 0.35, 0.0015, SH.ovate, lin(C.bloom)),
              turn(sub(tp, [0, 0, 0.003]), [0, 0, 1], [[0, 0.006], [sl * 0.5, 0.007], [sl * 0.6, 0.003]], lin(0xe8dca0), 8),
            ]);
          }
        }
        break;
      }
      case 'pothos': {
        // trailing vines with heart leaves (floor: climbing a moss pole, a few vines over the rim)
        const vine = (name, b, az, L, nl, ll, lw) => {
          const pts = keep(arc(b, az, between(0.9, 1.25), hang ? between(2.6, 3.2) : between(2.2, 2.8), L, 9));
          const items = [tube(pts, 0.0025, lin(0x5a7a32))];
          for (let i = 0; i < nl; i++) {
            const [p, tg] = along(pts, 0.12 + (0.86 * (i + 0.5)) / nl), a2 = azOf(tg) + (i % 2 ? 0.9 : -0.9);
            items.push(blade(keep(arc(p, a2, between(-0.1, 0.5), 0.5, ll, 4)), a2, lw, 0.0015, stalk(SH.heart, 0.25, 0.15), jit(kLeaf, 0.2)));
          }
          crown(name, 'plastic', items);
        };
        if (s.mount === 'floor') {
          const pr = 0.028, pz = zS + (top - zS) * 0.8;
          S.push({ t: 'lathe', name: 'pole', mat: 'cork', base: [0, 0, zS - 0.015], prof: [[0, pr], [pz - zS + 0.015, pr], [pz - zS + 0.03, pr * 0.6]], n: 12, k: lin(0x6a5a3a), clip: true });
          const nl = 26 + Math.floor(R() * 10);
          for (let i = 0; i < nl; i++) {
            const t = i / (nl - 1), az = i * 2.39996, z = zS + 0.06 + (pz - zS - 0.06) * t;
            const base = i >= nl - 3 ? [Math.cos(az) * 0.006, Math.sin(az) * 0.006, pz + 0.01] : [Math.cos(az) * pr * 0.55, Math.sin(az) * pr * 0.55, z];
            const e0 = i >= nl - 3 ? between(1.0, 1.3) : between(0.0, 0.6), L = Math.min(between(0.16, 0.24), reach * 0.9);
            const pts = keep(arc(base, az, e0, 0.5, i >= nl - 3 ? Math.max(0.06, Math.min(L, top - pz)) : L, 5));
            crown('leaf.' + i, 'gloss', [blade(pts, az, between(0.05, 0.068), 0.002, stalk(SH.heart, 0.22, 0.15), jit(kLeaf, 0.2))]);
          }
          for (let i = 0; i < 2; i++) { const a = i * Math.PI + R(), rr = between(pr + 0.03, Math.max(pr + 0.035, P.rs * 0.8)); vine('vine.' + i, [Math.cos(a) * rr, Math.sin(a) * rr, zIn()], a + between(-0.4, 0.4), between(0.35, 0.5), 5, 0.07, 0.025); }
        } else {
          const nv = hang ? 6 + Math.floor(R() * 3) : 5 + Math.floor(R() * 3);
          for (let i = 0; i < nv; i++) {
            const az = (i / nv) * Math.PI * 2 + R() * 0.5, L = hang ? between(0.55, 0.9) * (trailMax + 0.25) : between(0.2, 0.3) * (W / 0.3);
            vine('vine.' + i, spot(0.4), az, L, hang ? 9 : 6, hang ? 0.075 : 0.06, hang ? 0.028 : 0.022);
          }
        }
        break;
      }
      case 'column': case 'barrel': {
        // cacti: ribbed columns (one to three, an arm or two on a tall one) or ribbed globes
        const col = kind === 'column', nc = col ? 1 + Math.floor(R() * 3) : 1 + Math.floor(R() * 3), placed = [];
        const rMax = col ? (table ? between(0.022, 0.035) : between(0.045, 0.065)) : Math.min(P.rs * 0.75, reach * 0.7);
        for (let j = 0; j < nc; j++) {
          const r = j ? rMax * between(0.55, 0.8) : rMax;
          let b = j ? spot(0.75) : [0, 0, zS - 0.004];
          let tr = 0;
          for (; tr < 12 && placed.some((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) < q[2] + r + 0.006); tr++) b = spot(0.85);
          if (tr === 12 || Math.hypot(b[0], b[1]) + r > (P.sq ? Math.min(P.sx, P.sy) : P.rs)) continue;
          placed.push([b[0], b[1], r]);
          const h = col ? (top - zS + 0.004) * (j ? between(0.4, 0.75) : 1) : 2 * r * 0.85 * (j ? 1 : 1), n = 8, ribs = col ? 8 + Math.floor(R() * 3) : 14 + Math.floor(R() * 6);
          const pts = Array.from({ length: n }, (_, i) => [b[0], b[1], b[2] + (h * i) / (n - 1)]);
          const sc = pts.map((_, i) => { const t = i / (n - 1); return col ? (t > 0.9 ? 0.4 : t > 0.8 ? 0.85 : 1) : Math.max(0.2, Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1.05, 2) * 0.95))); });
          S.push({ t: 'star', name: (col ? 'column.' : 'globe.') + j, mat: 'felt', pts, r, ribs, sc, k: jit(kLeaf, 0.15), solid: true, l1: 'lathe' });
          if (col && !table && j === 0 && h > 0.6) {
            const na = 1 + Math.floor(R() * 2);
            for (let a = 0; a < na; a++) {
              const az = a * Math.PI + R(), za = b[2] + h * between(0.35, 0.55), ra = r * 0.65, out = r + 0.07;
              const p0 = [b[0] + Math.cos(az) * (r - 0.012), b[1] + Math.sin(az) * (r - 0.012), za];
              const ap = [p0, [b[0] + Math.cos(az) * out * 0.8, b[1] + Math.sin(az) * out * 0.8, za + 0.01], [b[0] + Math.cos(az) * out, b[1] + Math.sin(az) * out, za + 0.06], [b[0] + Math.cos(az) * out, b[1] + Math.sin(az) * out, za + between(0.18, 0.28)]];
              S.push({ t: 'star', name: 'column.arm.' + a, mat: 'felt', pts: ap, r: ra, ribs: 8, sc: [1, 1, 1, 0.5], k: jit(kLeaf, 0.15), solid: false, l1: 'rods' });
            }
          }
          if (!col && hi) {
            // a crown of small flowers on top
            const tz = b[2] + h * 0.985, nf = 4 + Math.floor(R() * 3);
            for (let i = 0; i < nf; i++) { const a = (i / nf) * Math.PI * 2; DECO.push({ name: 'flower.' + j + '.' + i, mat: 'plastic', items: [puff([b[0] + Math.cos(a) * r * 0.18, b[1] + Math.sin(a) * r * 0.18, tz + 0.004 + i * 0.0007], 0.01, 0.006, lin(pick([0xe8c83a, 0xe86a9a, 0xd8343a], R)), 6)] }); }
          }
        }
        break;
      }
      case 'succulents': {
        // a shallow bowl of rosettes, packed
        // (each rosette two rings of fleshy petals round a tight bud)
        const placed = [], np = 6 + Math.floor(R() * 5), PAST = [0x8aa8a0, 0x9ab89a, 0xa89aa8, 0x6a8a5a, 0xb8c8a0, 0x7a9ab0];
        const lim = P.sq ? Math.min(P.sx, P.sy) : P.rs;
        for (let i = 0; i < np; i++) {
          const r = between(0.03, 0.055) * Math.min(1, W / 0.28);
          let b = spot(0.9), tr = 0;
          for (; tr < 20 && (placed.some((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) < (q[2] + r) * 0.8) || Math.hypot(b[0], b[1]) + r * 0.8 > lim); tr++) b = spot(0.9);
          if (tr === 20) continue;
          placed.push([b[0], b[1], r]);
          const k = lin(pick(PAST, R)), items = [], h = Math.min(r * 0.9, top - zS), sp0 = R() * 6.283;
          for (const [ring, n, e0, f] of [[0, 8, 0.25, 1], [1, 6, 0.75, 0.75]]) {
            for (let q = 0; q < n; q++) {
              const az = sp0 + ((q + ring * 0.5) / n) * Math.PI * 2, base = [b[0] + Math.cos(az) * r * 0.12, b[1] + Math.sin(az) * r * 0.12, zS + 0.002 + ring * h * 0.25];
              items.push(blade(arc(base, az, e0 + between(-0.1, 0.1), -0.3, r * 0.9 * f, 3), az, r * 0.32 * f, 0.004, SH.ovate, jit(k, 0.08), 0.2, 0.001));
            }
          }
          // (the bud set in the soil: the petals round it just clear of the soil's face)
          items.push(puff([b[0], b[1], zS - 0.002 + h * 0.35], r * 0.22, h * 0.35, jit(k, 0.08), 8));
          crown('rosette.' + i, 'plastic', items);
        }
        break;
      }
      case 'herbs': case 'flowers': case 'window': {
        // clumps: herbs (basil mounds, chives, rosemary) or flowers (a leafy mound, blossoms over it);
        // a box takes a row of them, a window box ivy trailing over its front as well
        const clumps = P.sq ? Math.max(1, Math.min(4, Math.round((P.sx * 2) / 0.16))) : 1;
        const flw = kind !== 'herbs';
        for (let c = 0; c < clumps; c++) {
          const cx = P.sq ? -P.sx + ((c + 0.5) * 2 * P.sx) / clumps : 0, cr = P.sq ? Math.min(P.sx / clumps, P.sy) : P.rs * 0.8;
          const sort = flw ? (kind === 'window' && c % 2 && R() < 0.5 ? 'herb' : 'flower') : pick(['basil', 'chives', 'rosemary'], R);
          const items = [], ht = top - zS;
          if (sort === 'flower' || sort === 'basil' || sort === 'herb') {
            const nm = sort === 'flower' ? 3 : 2, k2 = jit(kLeaf, 0.1);
            for (let i = 0; i < nm; i++) {
              const a = (i / nm) * Math.PI * 2 + R(), rr = cr * 0.35, rx = Math.max(0.03, cr * between(0.55, 0.75)), rz = Math.min(rx * 0.7, (kind === 'window' ? ht * 0.7 : ht * 0.55));
              const cc = [cx + Math.cos(a) * rr, Math.sin(a) * rr * (P.sq ? 0.5 : 1), zS - 0.004 + rz * 0.9];
              cc[2] = zS - 0.004 + rz; // (its foot in the soil)
              items.push(puff(cc, rx, rz, jit(k2, 0.15), 10, 0.18)); { const pf = items[items.length - 1]; pf.leaf = Math.min(0.045, rx * 0.5); pf.ln = 90; }
              if (sort === 'flower') {
                // blossoms over the mound's upper half
                const nb = 12 + Math.floor(R() * 5), kb = lin(c % 2 ? C.bloom2 : C.bloom);
                for (let q = 0; q < nb; q++) {
                  const u = R() * Math.PI * 2, v = between(0.2, 1.3), br = Math.min(0.024, rx * 0.28);
                  const p = [cc[0] + Math.cos(u) * Math.cos(v) * rx * 0.9, cc[1] + Math.sin(u) * Math.cos(v) * rx * 0.9, zS - 0.004 + rz + Math.sin(v) * rz * 0.9];
                  R(); items.push({ t: 'bloom', c: p, ax: unit([Math.cos(u) * Math.cos(v), Math.sin(u) * Math.cos(v), Math.sin(v) + 0.35]), r: br * 1.25, k: jit(kb, 0.1), k2: lin(0xe8b838) });
                }
                // leaves poking out round the mound's lower half
                for (let q = 0; q < 9; q++) {
                  const u = (q / 9) * Math.PI * 2 + R() * 0.5, p = [cc[0] + Math.cos(u) * rx * 0.6, cc[1] + Math.sin(u) * rx * 0.6, cc[2] - rz * 0.2];
                  items.push(blade(keep(arc(p, u, between(0.1, 0.5), 0.6, rx * 0.65, 4)), u, Math.min(0.03, rx * 0.25), 0.0015, SH.ovate, jit(k2, 0.15)));
                }
              } else {
                for (let q = 0; q < 5; q++) {
                  const u = R() * Math.PI * 2, p = [cc[0] + Math.cos(u) * rx * 0.5, cc[1] + Math.sin(u) * rx * 0.5, zS - 0.004 + rz * 1.4];
                  items.push(blade(arc(p, u, between(0.3, 0.8), 0.5, Math.min(0.05, rx * 0.8), 4), u, 0.016, 0.0015, SH.ovate, jit(lin(0x5a9a3a), 0.1)));
                }
              }
            }
          } else {
            // chives (fine tall blades) or rosemary (stiff grey sprigs)
            const ch = sort === 'chives', nb = ch ? 16 : 9;
            for (let i = 0; i < nb; i++) {
              const a = (i / nb) * Math.PI * 2 + R() * 0.5, rr = cr * 0.4 * Math.sqrt(R()), b = [cx + Math.cos(a) * rr, Math.sin(a) * rr * (P.sq ? 0.5 : 1), zIn()];
              const st = arcTo(b, a, between(1.2, 1.5), between(0.1, 0.4), 4, zS + ht * between(0.7, 1));
              if (ch) { items.push(blade(st, a, 0.004, 0.0015, SH.strap, jit(lin(0x3a7a2a), 0.1), 0.25)); continue; }
              // rosemary: a woody sprig set with needles
              const kR = jit(lin(0x5a6a4a), 0.1);
              items.push(tube(st, 0.0022, lin(0x5a6a42)));
              for (let q = 0; q < 14; q++) {
                const [p, tg] = along(st, 0.15 + 0.83 * (q / 13)), sd = unit(cross(tg, [Math.cos(a + q * 2.4), Math.sin(a + q * 2.4), 0.3]));
                items.push(tri(sub(p, scl(tg, 0.002)), add(p, scl(tg, 0.002)), add(add(p, scl(sd, 0.024)), scl(tg, 0.012)), kR, 0.003));
              }
            }
          }
          crown((kind === 'herbs' ? 'herb.' : kind === 'window' ? 'clump.' : 'leaf.') + c, sort === 'flower' ? 'plastic' : 'felt', items);
        }
        // trailing: ivy over a window box's front; petunias over a hanging basket's rim
        if (kind === 'window' || hang) {
          const nv = kind === 'window' ? Math.max(2, Math.round(W / 0.25)) : 5 + Math.floor(R() * 3);
          for (let i = 0; i < nv; i++) {
            const az = kind === 'window' ? -Math.PI / 2 + between(-0.4, 0.4) : (i / nv) * Math.PI * 2 + R() * 0.5;
            const b = kind === 'window' ? [-P.sx + ((i + 0.5) * 2 * P.sx) / nv, -P.sy * 0.6, zIn()] : spot(0.6);
            const L = kind === 'window' ? Math.min(between(0.25, 0.4), zS + 0.1) : between(0.35, 0.6) * (trailMax + 0.2);
            const pts = keep(arc(b, az, between(1.0, 1.3), between(2.6, 3.2), L, 9), 0.02);
            const items = [tube(pts, 0.0025, lin(0x4a6a2e))], nl = 6;
            for (let q = 0; q < nl; q++) {
              const [p, tg] = along(pts, 0.15 + (0.85 * (q + 0.5)) / nl), a2 = azOf(tg) + (q % 2 ? 1 : -1);
              if (kind === 'window') items.push(blade(keep(arc(p, a2, 0.3, 0.4, 0.045, 4), 0.02), a2, 0.018, 0.0015, SH.heart, jit(lin(0x2e5a2a), 0.2)));
              else {
                items.push(blade(keep(arc(p, a2, 0.2, 0.5, 0.05, 4), 0.02), a2, 0.016, 0.0015, SH.ovate, jit(kLeaf, 0.2)));
                { const o = Math.hypot(p[0], p[1]) || 1; items.push({ t: 'bloom', c: p, ax: unit([p[0] / o, p[1] / o, 0.7]), r: 0.028, k: jit(lin(q % 3 ? C.bloom : C.bloom2), 0.1), k2: lin(0xe8b838) }); }
              }
            }
            // (a hanging basket's trailing stems are of a piece with its mound)
            if (kind === 'window') crown('vine.' + i, 'plastic', items);
            else CR[CR.length - 1].items.push(...items);
          }
        }
        break;
      }
      case 'orchid': {
        // broad leaves low round the crown; a stake and an arching spike of flowers
        const nl = 3 + Math.floor(R() * 3);
        for (let i = 0; i < nl; i++) {
          const az = i * 2.39996 + R() * 0.3, b = spot(0.15);
          crown('leaf.' + i, 'gloss', [blade(keep(arc(b, az, between(0.2, 0.55), 0.5, Math.min(between(0.14, 0.2), reach * 0.95), 5)), az, between(0.032, 0.042), 0.002, SH.ovate, jit(kLeaf, 0.15))]);
        }
        const ns = 1 + Math.floor(R() * 2);
        let spAz = 0;
        for (let j = 0; j < ns; j++) {
          // (the spike rises from the far side of the crown and arches back over it; a second the other way)
          const az = j ? spAz + Math.PI + between(-0.5, 0.5) : (spAz = R() * Math.PI * 2), b = [-Math.cos(az) * P.rs * 0.35, -Math.sin(az) * P.rs * 0.35, zS - 0.02];
          const stz = zS + (top - zS) * 0.62;
          S.push({ t: 'rod', name: 'stake.' + j, mat: 'oak', a: b, b: [b[0], b[1], stz], r: 0.003, k: lin(0x8a6a3a), clip: true });
          // (straight up beside its stake, then arching over at the top)
          let sp = arcTo([b[0] + 0.006, b[1], zIn()], az, 1.52, 1.9, 7, top - 0.02);
          const sr = Math.max(...sp.map((p) => Math.hypot(p[0], p[1])));
          if (sr > reach) { const f = reach / sr; sp = sp.map((p) => [p[0] * f, p[1] * f, p[2]]); }
          sp = keep(sp);
          const items = [tube(sp, 0.0028, lin(0x4a5a2e))], nf = 4 + Math.floor(R() * 4), kb = lin(C.bloom);
          for (let i = 0; i < nf; i++) {
            // (the flowers all face out the way the spike arches, flat and wide)
            const [p] = along(sp, 0.55 + (0.43 * i) / (nf - 1)), fr = Math.min(0.032, W * 0.12);
            const f2 = unit(add(horiz(az + (i % 2 ? 0.35 : -0.35)), [0, 0, -0.15]));
            items.push(turn(sub(p, scl(f2, 0.002)), f2, [[0, fr * 0.2], [0.002, fr], [0.004, fr * 0.9], [0.005, fr * 0.25]], jit(kb, 0.08), 10));
            items.push(puff(add(p, scl(f2, 0.007)), fr * 0.2, fr * 0.15, jit(lin(0xe8c83a), 0.1), 6));
          }
          crown('spike.' + j, 'plastic', items, { own: true });
        }
        break;
      }
      case 'bonsai': {
        // a gnarled trunk out of moss in a shallow tray, branches to flat pads of needles
        const tz = zS + (top - zS) * between(0.55, 0.72), lean = between(-0.06, 0.06) * (W / 0.3), pts = [];
        for (let q = 0; q <= 5; q++) { const t = q / 5; pts.push([lean * t + Math.sin(t * 5) * 0.018, Math.cos(t * 4) * 0.012 - 0.012, zS - 0.012 + (tz - zS + 0.012) * t]); }
        pts[0] = [pts[1][0], pts[1][1], zS - 0.0115]; // (straight up out of the moss)
        trunk('trunk', pts, 0.024, 0.009, lin(C.bark));
        const np = 3 + Math.floor(R() * 3);
        for (let i = 0; i < np; i++) {
          const apex = i === 0, t = apex ? 1 : between(0.45, 0.85), [p] = along(pts, t), az = apex ? 0 : i * 2.2 + R();
          const rx = (apex ? between(0.05, 0.07) : between(0.045, 0.075)) * (W / 0.3), rz = between(0.02, 0.03);
          const out = apex ? 0 : Math.min(reach - rx, between(0.07, 0.12) * (W / 0.3));
          const c = apex ? [p[0], p[1], top - rz * 2] : [p[0] + Math.cos(az) * out, p[1] + Math.sin(az) * out, Math.min(top - rz * 2, p[2] + between(0.02, 0.07))];
          const rt = 0.024 + (0.009 - 0.024) * t;
          const a0 = apex ? sub(p, [0, 0, 0.02]) : add(p, scl(horiz(az), rt * 0.4)), pf = puff(c, rx, rz, jit(kLeaf, 0.15), 12, 0.15);
          pf.leaf = 0.017; pf.lw = 0.45; pf.ln = 190;
          crown('branch.' + i, 'cork', [{ t: 'rod', a: a0, b: footOf(pf, 0.01), r: apex ? 0.006 : 0.005, k: lin(C.bark) }], { solid: true });
          crown('pad.' + i, 'felt', [pf]);
        }
        break;
      }
      case 'ikebana': {
        // in a shallow dish of water, a pinholder off to one side holding three lines (the tall one,
        // its partner leaning out, the low one) and a few accents, blossoms along the branches
        const kx = -P.rs * 0.3, ky = P.rs * 0.15, kz = zS;
        S.push({ t: 'lathe', name: 'kenzan', mat: 'iron', base: [kx, ky, kz - 0.004], prof: [[0, 0.03], [0.014, 0.03], [0.016, 0.026]], n: 14, k: lin(0x2a2a2a) });
        const lines = [[1, between(0.1, 0.3)], [0.75, between(0.6, 0.85)], [0.5, between(1.0, 1.25)]];
        const blos = R() < 0.6, kb = lin(C.bloom);
        lines.forEach(([f, tilt], i) => {
          const az = [0.3, 2.4, -1.2][i] + between(-0.3, 0.3), b = [kx + Math.cos(az) * 0.008, ky + Math.sin(az) * 0.008, kz + 0.008];
          let L = (top - kz) * f / Math.max(0.3, Math.cos(tilt));
          const hr = Math.hypot(b[0], b[1]);
          L = Math.min(L, (reach - hr) / Math.max(0.15, Math.sin(tilt)));
          const pts = keep(arc(b, az, Math.PI / 2 - tilt, between(0.1, 0.4), L, 6), 0.01);
          const items = [tube(pts, 0.004, lin(blos ? C.bark : 0x4a6a2e))];
          for (let q = 0; q < (blos ? 6 : 3); q++) {
            const [p, tg] = along(pts, 0.35 + (0.62 * q) / (blos ? 5 : 2));
            if (blos) items.push(puff([p[0], p[1], p[2] - 0.004], 0.014, 0.011, jit(kb, 0.1), 8));
            else { const a2 = azOf(tg) + (q % 2 ? 1.2 : -1.2); items.push(blade(arc(p, a2, 0.6, 0.5, 0.07, 4), a2, 0.014, 0.0015, SH.lance, jit(kLeaf, 0.1))); }
          }
          crown('stem.' + i, 'plastic', items);
        });
        break;
      }
    }

    // ---- parts: the foliage of one stem (or of the whole plant) is one part, its leaves free to cross
    {
      const KEEP1 = { herbs: 1, flowers: 1 };
      const grp = (nm) => {
        if (kind === 'window') return 'clump';
        if (kind === 'pothos') return s.mount === 'floor' ? 'leaf' : 'vine';
        const p = nm.split('.');
        return KEEP1[kind] && p.length > 1 ? p[0] + '.' + p[1] : p[0];
      };
      for (const e of CR) e.name = grp(e.name);
      for (const e of DECO) e.name = grp(e.name);
    }

    // ---- hanging: lift the basket so the lowest leaf is at the floor of the piece -----------------------
    let lift = 0;
    if (hang && CR.length) {
      const b = measure(CR, 0);
      lift = Math.max(0, -b.min[2]);
    }

    // ---- draw -------------------------------------------------------------------------------------
    drawPot(m, T, P, s, hi, lift);
    // the foliage's outline (at L1 the block that stands for it); trunks cut 15 mm into it
    let blob = null;
    const MAIN = CR.filter((e) => !e.own);
    if (!hi && MAIN.length) {
      const b = measure(MAIN, lift);
      const low = b.min[2] < zS + lift + 0.03;
      blob = { min: [b.min[0], b.min[1], low ? zS + lift + 0.004 : b.min[2]], max: b.max.slice(), low, trail: hang && b.min[2] < lift - 0.02 ? b.min[2] : null };
      // (a stem cut at the block's foot stands inside its outline; the block reaches the stem's top)
      for (const e of S) { if (!(e.clip || e.t === 'trunk')) continue; const tz = topOf(e) + lift; if (tz <= blob.min[2]) continue; const c = centerOf(e); for (let i = 0; i < 2; i++) { blob.min[i] = Math.min(blob.min[i], c[i] - 0.02); blob.max[i] = Math.max(blob.max[i], c[i] + 0.02); } blob.max[2] = Math.max(blob.max[2], tz); }
    }
    for (const e of S) drawStructure(m, T, e, hi, lift, blob);
    if (hi) {
      for (const e of CR) drawCrown(m, e, lift);
      for (const e of DECO) drawCrown(m, e, lift);
    } else if (blob) {
      const kB = lin(C.leaf), hx = (blob.max[0] - blob.min[0]) / 2, hy = (blob.max[1] - blob.min[1]) / 2, hz = (blob.max[2] - blob.min[2]) / 2;
      const r = Math.min(hx, hy, hz) * 0.45;
      // (a thin shell like the leaves it stands for, resting on the soil by a plug of it, or on the
      // stems cut at its foot)
      m.as('leaf', 'felt', () => K.rbox(m, [(blob.max[0] + blob.min[0]) / 2, (blob.max[1] + blob.min[1]) / 2, (blob.max[2] + blob.min[2]) / 2], [1, 0, 0], hx, [0, 1, 0], hy, [0, 0, 1], hz, r, kB), { joint: true, solid: false });
      if (blob.low && !S.some((e) => (e.clip || e.t === 'trunk') && topOf(e) + lift > blob.min[2])) m.as('soil.plug', 'cork', () => K.rbox(m, [0, 0, (zS + lift - 0.003 + blob.min[2]) / 2], [1, 0, 0], 0.02, [0, 1, 0], 0.02, [0, 0, 1], (blob.min[2] - (zS + lift - 0.003)) / 2, 0, lin(0x3a2a1e)), { joint: true });
      if (blob.trail !== null) {
        const z1 = lift, tz = (z1 - blob.trail) / 2;
        m.as('leaf.trail', 'felt', () => K.rbox(m, [(blob.max[0] + blob.min[0]) / 2, (blob.max[1] + blob.min[1]) / 2, (z1 + blob.trail) / 2], [1, 0, 0], hx * 0.9, [0, 1, 0], hy * 0.9, [0, 0, 1], tz, Math.min(hx, hy, tz) * 0.4, kB), { joint: true, solid: false });
      }
    }
    // (a spray that stands apart from the leaves, an orchid's spike, is its own slim block at L1,
    // its foot in the soil)
    if (!hi) for (const e of CR.filter((q) => q.own)) {
      const b = measure([e], lift), c = [0, 1, 2].map((i) => (b.max[i] + b.min[i]) / 2), h = [0, 1, 2].map((i) => Math.max(0.004, (b.max[i] - b.min[i]) / 2));
      m.as(e.name, e.mat, () => K.rbox(m, c, [1, 0, 0], h[0], [0, 1, 0], h[1], [0, 0, 1], h[2], Math.min(...h) * 0.4, e.items[e.items.length - 1].k), { joint: true, solid: false });
    }

    // ---- hanging: the cords up to a hook in the ceiling ---------------------------------------------
    let topZ = H;
    if (hang) {
      const rz = rimTop + lift, kH = lin(0x2e2f31), kc = lin(s.pot === 'basket' ? 0xc8b088 : 0x3a3a3a);
      topZ = Math.max(H, rz + 0.17);
      const hz = topZ - 0.012, rgz = hz - 0.014;
      T.lathe('hook', 'powder', [0, 0, hz], [0, 0, 1], [[0, 0.025], [0.009, 0.028], [0.012, 0.02]], N(14, 6), kH, { as: { wall: true } });
      m.as('hook.ring', 'iron', () => K.torus(m, [0, 0, rgz], [1, 0, 0], 0.013, 0.003, N(12, 6), N(6, 4), kH), { joint: true });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        T.rod('cord.' + i, s.pot === 'basket' ? 'rattan' : 'iron', [Math.cos(a) * 0.002, Math.sin(a) * 0.002, rgz - 0.013 + i * 0.0007], [Math.cos(a) * P.R, Math.sin(a) * P.R, P.rimZ + lift], 0.0025, kc, { n: N(6, 4) });
      }
    }
    const meta = { mount: hang ? 'ceiling' : 'floor', clearance: { front: hang ? 0 : 0.2, back: 0, side: 0 }, probes: [{ name: hang ? 'drop' : 'height', size: 'h', value: topZ, range: range(s, 'h') }] };
    if (hang) meta.wall = true;
    if (table) meta.mount = 'surface';
    return meta;

    // ---- helpers that draw ---------------------------------------------------------------------------
    function measure(list, dz) {
      const sm = new K.Mesh({ measure: true });
      for (const e of list) for (const it of e.items) drawPrim(sm, it, dz);
      const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let i = 0; i < sm.pos.length; i += 3) {
        const p = [sm.pos[i], -sm.pos[i + 2], sm.pos[i + 1]];
        for (let k = 0; k < 3; k++) { if (p[k] < b.min[k]) b.min[k] = p[k]; if (p[k] > b.max[k]) b.max[k] = p[k]; }
      }
      return b;
    }
  }

  // ---- the pot -----------------------------------------------------------------------------------------
  // sq: square (a box, a planter), else round: rt its widest radius, the rim a roll of radius th on
  // the body's top at pb, the soil inside it from pb up to soilTop
  function potPlan(s, W, D, H, R) {
    const k = s.kind, hang = s.mount === 'hanging', table = s.mount === 'table';
    const shallow = k === 'succulents' || k === 'bonsai' || k === 'ikebana';
    const P = { type: s.pot, shallow };
    let sq = s.pot === 'box' || (s.pot === 'concrete' && !shallow && R() < 0.5) || (s.pot === 'fiberglass' && R() < 0.4) || (k === 'bonsai' && R() < 0.6);
    if (hang) sq = false;
    P.sq = sq;
    let rt, ph;
    const fp = Math.min(W, D) / 2;
    if (k === 'window') { P.hx = W / 2 - 0.005; P.hy = Math.min(D / 2, s.mount === 'floor' ? 0.14 : 0.09); ph = s.mount === 'floor' ? Math.min(0.32, H * 0.5) : Math.min(0.13, H * 0.5); rt = P.hx; }
    else if (k === 'succulents') { rt = fp * 0.95; ph = Math.min(0.085, H * 0.55); }
    else if (k === 'bonsai') { rt = fp * 0.8; ph = 0.055; }
    else if (k === 'ikebana') { rt = fp * 0.85; ph = 0.06; }
    else if (k === 'orchid') { rt = Math.min(0.085, fp * 0.7); ph = 0.13; }
    else if (hang) { rt = Math.min(0.16, Math.max(0.11, W * 0.28)); ph = s.pot === 'basket' ? 0.15 : 0.14; }
    else if (table) { rt = Math.min(0.13, fp * 0.75, Math.max(0.06, fp * 0.6)); ph = Math.min(0.16, Math.max(0.08, H * 0.32)); }
    else { rt = Math.min(0.26, Math.max(0.14, fp * 0.6)); ph = Math.min(0.5, Math.max(0.28, H * 0.24)); if (s.pot === 'barrel') { rt = Math.min(0.3, fp * 0.8); ph = 0.4; } if (k === 'column' || k === 'barrel' || k === 'aloe' || k === 'snake') ph = Math.min(ph, H * 0.35); }
    if (sq && k !== 'window') { P.hx = P.hy = k === 'bonsai' ? rt : rt * 0.9; if (k === 'bonsai') P.hy = rt * 0.7; }
    if (!sq) rt = Math.min(rt, fp - 0.005);
    P.rt = rt;
    if (sq) {
      const t = s.pot === 'box' ? 0.018 : 0.014, rh = 0.014;
      P.pb = ph - rh; P.t = t; P.rh = rh;
      P.sx = P.hx - t; P.sy = P.hy - t;
      P.soilTop = P.pb + 0.008; P.rimTop = ph; P.sd = 0.008;
      P.rs = Math.min(P.sx, P.sy);
    } else {
      const th = s.pot === 'basket' ? 0.012 : Math.min(0.012, Math.max(0.006, rt * 0.06));
      P.th = th; P.pb = ph - 1.25 * th;
      P.prof = profileOf(s.pot, shallow);
      P.rTop = rt * P.prof[P.prof.length - 1][1];
      P.R = P.rTop - th; P.rimZ = P.pb + 0.25 * th;
      P.rs = P.R - th * 0.5;
      P.soilTop = P.pb + 0.8 * th; P.rimTop = ph; P.sd = 0.8 * th;
    }
    return P;
  }
  function profileOf(pot, shallow) {
    switch (pot) {
      case 'terracotta': return shallow ? [[0, 0.72], [0.3, 0.86], [0.75, 0.96], [0.75, 1], [1, 1]] : [[0, 0.74], [0.04, 0.76], [0.8, 0.95], [0.8, 1], [1, 1]];
      case 'glazed': return shallow ? [[0, 0.7], [0.15, 0.72], [0.5, 0.92], [1, 1]] : [[0, 0.62], [0.03, 0.68], [0.3, 0.94], [0.6, 1], [0.9, 0.95], [1, 0.9]];
      case 'jp-glazed': return shallow ? [[0, 0.72], [0.18, 0.72], [0.18, 0.8], [0.6, 0.97], [1, 1]] : [[0, 0.56], [0.05, 0.56], [0.05, 0.62], [0.35, 0.92], [0.7, 1], [1, 0.95]];
      case 'fiberglass': return [[0, 0.78], [0.02, 0.8], [1, 1]];
      case 'concrete': return shallow ? [[0, 0.8], [0.5, 0.95], [1, 1]] : [[0, 0.95], [1, 1]];
      case 'basket': return [[0, 0.72], [0.12, 0.86], [0.5, 0.97], [1, 1]];
      case 'barrel': return [[0, 0.86], [0.5, 1], [1, 0.9]];
      case 'galvanized': return [[0, 0.8], [0.04, 0.82], [1, 1]];
      default: return [[0, 0.8], [1, 1]];
    }
  }
  const MAT = { terracotta: 'felt', glazed: 'china', 'jp-glazed': 'china', fiberglass: 'fiberglass', concrete: 'cork', basket: 'rattan', barrel: 'oak', galvanized: 'galvanized', box: 'pine' };
  const snap = (c) => c.map((v) => (Math.round(v * 1e4) + 0.3) / 1e4);
  function drawPot(m, T, P, s, hi, Z) {
    const N = (a, b) => (hi ? a : b), kP = lin(s.colors.pot), mat = MAT[s.pot] || 'felt';
    const moss = s.kind === 'bonsai', water = s.kind === 'ikebana';
    const kSoil = lin(moss ? 0x5a6a32 : water ? 0x2a3a3a : 0x3a2a1e), soilMat = water ? 'gloss' : 'cork';
    const soilName = water ? 'water' : 'soil';
    if (P.sq) {
      const { hx, hy, pb, t, rh } = P, bv = N(0.006, 0);
      T.box('pot', mat, -hx, hx, -hy, hy, Z, Z + pb, bv, kP, hi ? {} : F.SHARP);
      if (hi) {
        const rb = 0.003;
        T.box('pot.rim.0', mat, -hx, hx, -hy, -hy + t, Z + pb, Z + pb + rh, rb, kP);
        T.box('pot.rim.1', mat, -hx, hx, hy - t, hy, Z + pb, Z + pb + rh, rb, kP);
        T.box('pot.rim.2', mat, -hx, -hx + t, -hy + t, hy - t, Z + pb, Z + pb + rh, rb, kP);
        T.box('pot.rim.3', mat, hx - t, hx, -hy + t, hy - t, Z + pb, Z + pb + rh, rb, kP);
        T.box(soilName, soilMat, -hx + t, hx - t, -hy + t, hy - t, Z + pb, Z + pb + 0.008, 0.002, kSoil);
        if (s.pot === 'box') {
          // the boards' seams down the front and back
          const nb = Math.max(2, Math.round((2 * hx) / 0.3));
          for (let i = 1; i < nb; i++) { const x = -hx + (2 * hx * i) / nb; for (const [y, j] of [[-hy - 0.004, 0], [hy - 0.001, 1]]) T.box('pot.batten.' + i + '.' + j, mat, x - 0.015, x + 0.015, y, y + 0.005, Z + 0.01, Z + pb - 0.01, 0, kP.map((v) => v * 0.85), F.SHARP); }
        }
      } else T.box(soilName, soilMat, -hx + 0.004, hx - 0.004, -hy + 0.004, hy - 0.004, Z + pb, Z + pb + 0.008, 0, kSoil, F.SHARP);
      return;
    }
    const { rt, pb, th, R } = P;
    T.lathe('pot', mat, [0, 0, Z], [0, 0, 1], P.prof.map(([zf, rf]) => [zf * pb, rf * rt]), N(28, 10), kP);
    m.as('pot.rim', mat, () => K.torus(m, snap([0, 0, Z + P.rimZ]), [0, 0, 1], R, th, N(28, 10), N(8, 4), kP), { joint: true });
    T.lathe(soilName, soilMat, [0, 0, Z + pb], [0, 0, 1], [[0, P.rs], [0.8 * th, P.rs]], N(24, 8), kSoil);
    const rAt = (zf) => { const pr = P.prof; for (let i = 1; i < pr.length; i++) if (pr[i][0] >= zf) { const f = (zf - pr[i - 1][0]) / Math.max(1e-6, pr[i][0] - pr[i - 1][0]); return (pr[i - 1][1] + (pr[i][1] - pr[i - 1][1]) * f) * rt; } return pr[pr.length - 1][1] * rt; };
    // (a galvanized tub's handles stand out of its outline: drawn at both levels)
    if (s.pot === 'galvanized' && s.mount !== 'hanging') for (const sg of [-1, 1]) m.as('pot.handle.' + (sg > 0 ? 1 : 0), 'galvanized', () => K.torus(m, snap([sg * (rAt(0.85) + 0.008), 0, Z + 0.85 * pb]), [0, 1, 0], 0.02, 0.004, N(12, 6), N(5, 4), kP), { joint: true });
    if (!hi) return;
    // bands: a barrel's iron hoops, a galvanized tub's ridges and its two handles
    if (s.pot === 'barrel') for (const zf of [0.2, 0.78]) m.as('pot.hoop', 'iron', () => K.torus(m, [0, 0, Z + zf * pb], [0, 0, 1], rAt(zf) - 0.002, 0.006, 32, 6, lin(0x2a2a2a)), { joint: true });
    if (s.pot === 'galvanized') {
      for (const zf of [0.3, 0.65]) m.as('pot.ridge', 'galvanized', () => K.torus(m, [0, 0, Z + zf * pb], [0, 0, 1], rAt(zf) - 0.001, 0.004, 28, 5, kP), { joint: true });
    }
  }

  // ---- drawing the plan --------------------------------------------------------------------------
  function drawPrim(fm, p, Z) {
    const q = (v) => [v[0], v[1], v[2] + Z];
    switch (p.t) {
      case 'blade': {
        const w = p.w, th = p.th;
        const prof = [[w, 0], [0.45 * w, th], [-0.45 * w, th], [-w, 0], [-0.45 * w, -th], [0.45 * w, -th]];
        K.sweepPath(fm, p.pts.map(q), prof, p.k, [-Math.sin(p.az), Math.cos(p.az), p.roll || 0], { smooth: false, scale: p.sc });
        break;
      }
      case 'puff': {
        if (p.leaf) { F.leafmass(fm, { c: q(p.c), r: [p.rx, p.rx, p.rz], k: p.k, size: p.leaf, w: p.lw || 0.5, seed: Math.round((p.spin || 0) * 1e4), n: p.ln }); break; } // (a mass of leaves: js/furnish-foliage.js)
        const n = p.rings || 6, prof = [];
        for (let j = 0; j <= n; j++) {
          const a = -Math.PI / 2 + (Math.PI * j) / n;
          prof.push([p.rz * (1 + Math.sin(a)), Math.max(p.rx * 0.18, p.rx * Math.cos(a) * p.lumps[j])]);
        }
        // (its axis tipped a little, so no two masses' caps lie in one plane)
        const ax = unit([p.tilt ? p.tilt[0] : 0, p.tilt ? p.tilt[1] : 0, 1]);
        K.revolve(fm, q(sub(p.c, scl(ax, p.rz))).map((v) => (Math.round(v * 1e4) + 0.3) / 1e4), ax, prof, p.n, p.k, [true, true], p.spin || 0, (p.spin || 0) + Math.PI * 2);
        break;
      }
      case 'bloom': { // (an open flower: five cupped petals, a yellow middle)
        const ax = p.ax, u = unit(cross(Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], ax)), v = cross(ax, u), c = q(p.c), at = (a, r, h) => [0, 1, 2].map((i) => c[i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * r + ax[i] * h), fc = (A, B, C, k) => { let n = unit(cross(sub(B, A), sub(C, A))); if (n[0] * ax[0] + n[1] * ax[1] + n[2] * ax[2] < 0) n = scl(n, -1); fm.tri(A, B, C, n, k); }, r = p.r, w = p.c[0] * 91;
        for (let i = 0; i < 5; i++) { const a = w + i * 1.2566, A = at(a, r * 0.1, r * 0.1), B = at(a - 0.52, r * 0.72, r * 0.3), T = at(a, r, r * 0.22), C = at(a + 0.52, r * 0.72, r * 0.3); fc(A, B, T, p.k); fc(A, T, C, p.k.map((x) => x * 0.86)); }
        for (let i = 0; i < 5; i++) fc(at(0, 0, r * 0.42), at(w + i * 1.2566, r * 0.24, r * 0.2), at(w + (i + 1) * 1.2566, r * 0.24, r * 0.2), p.k2);
        break;
      }
      case 'tube': {
        const t0 = unit(sub(p.pts[1], p.pts[0]));
        K.sweepPath(fm, p.pts.map(q), K.circle(p.r, 5), p.k, Math.abs(t0[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], { smooth: false });
        break;
      }
      case 'tri': {
        const a = q(p.a), b = q(p.b), c = q(p.c);
        let n = cross(sub(b, a), sub(c, a));
        if (Math.hypot(...n) < 1e-9) break;
        n = unit(n);
        if (n[2] < 0) { K.prism(fm, [a, c, b], scl(n, -1), p.d, p.k); break; }
        K.prism(fm, [a, b, c], n, p.d, p.k);
        break;
      }
      case 'turn': K.revolve(fm, q(p.base), p.ax, p.prof, p.n, p.k, [true, true], p.spin || 0, (p.spin || 0) + Math.PI * 2); break;
      case 'rod': {
        const a = q(p.a), b = q(p.b), L = Math.hypot(...sub(b, a));
        K.revolve(fm, a, sub(b, a), [[0, p.r], [L, p.r]], 8, p.k);
        break;
      }
    }
  }
  function drawCrown(m, e, Z) {
    for (const it of e.items) m.as(e.name, it.mat || e.mat, () => drawPrim(m, it, Z), { solid: !!e.solid, joint: true });
  }
  const topOf = (e) => (e.t === 'lathe' ? e.base[2] + e.prof[e.prof.length - 1][0] : e.t === 'rod' ? Math.max(e.a[2], e.b[2]) : Math.max(...e.pts.map((p) => p[2])));
  const centerOf = (e) => (e.t === 'lathe' ? e.base : e.t === 'rod' ? e.b : e.pts[e.pts.length - 1]);
  function drawStructure(m, T, e, hi, Z, blob) {
    const q = (v) => [v[0], v[1], v[2] + Z];
    // (at L1, a stem that reaches into the foliage's block stops 15 mm inside it)
    const cut = !hi && blob && (e.clip || e.t === 'trunk') ? blob.min[2] : Infinity;
    switch (e.t) {
      case 'trunk': {
        const pts = e.pts.map(q), n = pts.length;
        if (hi) { m.as(e.name, e.mat, () => K.sweepPath(m, pts, K.circle(1, 10), e.k, Math.abs(unit(sub(pts[1], pts[0]))[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], { scale: (i) => e.r0 + ((e.r1 - e.r0) * i) / (n - 1) }), { joint: true }); break; }
        let tp = pts[n - 1];
        if (tp[2] > cut) { const f = (cut - pts[0][2]) / (tp[2] - pts[0][2]); tp = add(pts[0], scl(sub(tp, pts[0]), f)); }
        if (tp[2] - pts[0][2] > 0.01) T.rod(e.name, e.mat, pts[0], tp, (e.r0 + e.r1) / 2, e.k);
        break;
      }
      case 'lathe': {
        let prof = e.prof;
        const b = q(e.base);
        if (b[2] + prof[prof.length - 1][0] > cut) {
          const rm = Math.max(...prof.map((p) => p[1])), h = cut - b[2];
          if (h < 0.01) break;
          prof = [[0, rm], [h, rm]];
        }
        T.lathe(e.name, e.mat, b, [0, 0, 1], prof, hi ? e.n : 8, e.k);
        break;
      }
      case 'rod': {
        const a = q(e.a);
        let b = q(e.b);
        if (b[2] > cut) { if (cut - a[2] < 0.01) break; b = [b[0], b[1], cut]; }
        T.rod(e.name, e.mat, a, b, e.r, e.k);
        break;
      }
      case 'star': {
        const pts = e.pts.map(q);
        if (hi) {
          const prof = [];
          for (let i = 0; i < e.ribs * 2; i++) { const a = (i / (e.ribs * 2)) * Math.PI * 2, rr = i % 2 ? e.r * 0.86 : e.r; prof.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
          m.as(e.name, e.mat, () => K.sweepPath(m, pts, prof, e.k, Math.abs(unit(sub(pts[1], pts[0]))[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], { smooth: false, scale: e.sc }), { joint: true, solid: e.solid });
          break;
        }
        if (e.l1 === 'lathe') {
          const z0 = pts[0][2], prof = pts.map((p, i) => [p[2] - z0, Math.max(0.003, e.r * e.sc[i])]);
          T.lathe(e.name, e.mat, pts[0], [0, 0, 1], prof, 8, e.k);
        } else for (let i = 0; i + 1 < pts.length; i++) T.rod(e.name, e.mat, pts[i], pts[i + 1], e.r * Math.min(e.sc[i], e.sc[i + 1]), e.k, { as: { solid: e.solid } });
        break;
      }
    }
  }
})();
