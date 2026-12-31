// Shop shelving for the furniture catalog (FURNITURE_GUIDE.md section 14.1, family 2): gondolas
// against a wall, double-sided islands and end caps (uprights, a base deck with its kick plate,
// shelves on brackets, price strips, a pegboard, slatwall or solid back, a header sign), a magazine
// rack under the window (sloped tiers with lips, magazines leaning back), a stepped gift display and
// a low platform (a hira-dai). Each comes stocked: packaged goods, snack bags, drink bottles, cans,
// sundries, books, magazines or gift boxes, rolled from the spec's seed (so one spec, one stock).
// At L1 each shelf's stock is one block. Front toward -y. Loads after js/furnish.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, rbox, revolve, rrect, sweepPath } = K;
  const STAIN = F.STAIN;
  const SPECIES_STAIN = { oak: ['natural', 'honey', 'whiteoak', 'espresso'], walnut: ['walnut'], maple: ['maple'], cherry: ['cherry'], pine: ['natural'], beech: ['natural', 'espresso'], hinoki: ['hinoki'] };
  const FRAME = { white: 0xecece8, gray: 0x9a9c9e, black: 0x2a2a2c };
  const STRIP = { white: 0xf4f4f0, yellow: 0xf0cc28 };
  const PACK = [0xd8342c, 0x2a6ad0, 0xf0c020, 0x2a9a4a, 0xe87a20, 0x8a3ab0, 0xf4f0e8, 0x20a0c0, 0xc02060, 0x4a3a30, 0x7ac040, 0xf2ece0, 0xe8e4f0, 0xf0e0c8, 0xb0c8d8];
  const DRINK = [0xd8e6ee, 0x8a4a1a, 0x2a1810, 0x3a7ad0, 0xe0a020, 0x40a040, 0xd03030, 0xf0f0f0];
  const WINE = [0x1e3a1e, 0x4a2a10, 0xd8e0d0, 0x2a2a2a, 0x6a3a10];
  const CRUST = [0xb07838, 0xc08848, 0x9a6230, 0xd0a060, 0x8a5428];
  const SPINE = [0x8a2020, 0x1e3a6a, 0x2a5a3a, 0xe8e0c8, 0x1e1e20, 0xc89a30, 0x6a4a8a, 0xd06030, 0x4a6a8a];
  const GAME = [0xc83a2a, 0x2a6ac8, 0xe8b020, 0x2a8a4a, 0x1e1e22, 0xf2ecdc, 0x7a3a9a, 0xe07a2a, 0x3aa0b0, 0x8a2a3a];
  // a package's printed band (wordless), and candy wrappers
  const LABEL = [0xf4f2ea, 0xf4f2ea, 0xf4f2ea, 0x1e1e20, 0xd02a2a, 0xf0d020];
  const CANDY = [0xd8342c, 0xf0c020, 0x2a6ad0, 0x8a3ab0, 0xe87a20, 0x2a9a4a, 0xf090b0, 0x5a3020, 0xf4f0e8, 0x20a0c0];
  // (made-up candy bars)
  const BARS = ['ZINGO', 'CHOMP', 'NUTSO', 'FIZZLE', 'MELLO', 'TWANG', 'CRUNK', 'GOOEY', 'SNIP', 'PUCKER', 'DUNKS'];
  // (what a stack of frozen boxes says on its ends, dark on a light box)
  const FROZEN_SAYS = ['PIZZA', 'PEAS', 'WAFFLES', 'FISH STICKS', 'POT PIE', 'DUMPLINGS', 'LASAGNA', 'FRIES'], FROZEN_INK = (h) => (((h >> 16) & 255) * 0.3 + ((h >> 8) & 255) * 0.59 + (h & 255) * 0.11 > 150 ? 0x24282c : 0xf8f6ee);
  // a grocery aisle's items (stock()): each (p: the shelf's product, R, the opening's height and
  // depth) -> {w, h, d (the front item), deep (the rows behind, to), r (rounding), band, mat, jar,
  // can, spray}; the product's two kinds alternate on a shelf (p.f decides which this facing is)
  const PAPER = [0xf4f4f0, 0xeef2f6, 0xf6eef0], PAPERBAND = [0x2a6ad0, 0x40a0d0, 0xd04a7a, 0x3a9a5a, 0xe0c030];
  // (bedding and towels: undyed, soft colors)
  const LINEN = [0xf2efe8, 0xe6dfd2, 0xc9d3da, 0x8fa3b0, 0xb9c4b0, 0xd9c3b4, 0x5c6b7c, 0xa8a29a, 0xf5f4f0, 0x9c8577];
  const JUG = [0xe87a20, 0x2a6ad0, 0x3a9a4a, 0x7a3ab0, 0xf0c020, 0x20a0c0];
  const PRINTED = ['cereal', 'pasta', 'baking', 'pet', 'cleaning', 'toys', 'electronics']; // (aisles whose boxes have a printed front)
  const GROCERY = {
    // (cereal: tall slim boxes faced forward, a bowl-colored band low on the front)
    cereal: (p, R, hM, dA) => ({ w: 0.19 + p.f * 0.06, h: Math.min(hM, 0.27 + p.h * 0.06), d: 0.07, deep: dA - 0.01, bandAt: 0.12, bandH: 0.3 }),
    // (soup and vegetables: steel cans in paper labels)
    canned: (p, R, hM) => { const h = p.h > 0.8 ? 0.115 : 0.1, up = Math.max(1, Math.min(2, Math.floor(hM / h))); return { w: 0.074, h: Math.min(hM, h * up), up, d: 0.074, can: true, gap: 0.003 }; },
    // (pasta boxes and sauce jars)
    pasta: (p, R, hM, dA) => (p.f > 0.72 ? { w: 0.09, h: Math.min(hM, 0.15 + p.h * 0.03), jar: true, d: 0.09, band: 0xd8b040 } : { w: 0.11, h: Math.min(hM, 0.2), d: 0.06, deep: dA - 0.01, bandAt: 0.55, bandH: 0.2 }),
    // (flour and sugar sacks, cake mix boxes)
    baking: (p, R, hM, dA) => (p.f > 0.75 ? { w: 0.15, h: Math.min(hM, 0.26), d: 0.09, deep: dA - 0.01, r: 0.012, mat: 'paper', bandAt: 0.5, bandH: 0.25 } : { w: 0.13, h: Math.min(hM, 0.18), d: 0.05, deep: dA - 0.01 }),
    // (paper towels and bath tissue: wrapped packs, white with a colored band)
    paper: (p, R, hM, dA) => { const q = p.f > 0.8 ? 0 : p.f > 0.64 ? 1 : 2, d9 = Math.min(dA - 0.01, 0.4); return q === 0 ? { rolls: 0, n: 3, m: Math.max(1, Math.min(3, Math.floor(hM / 0.108))), w: 0.336, h: Math.min(hM, 0.106 * Math.max(1, Math.min(3, Math.floor(hM / 0.108)))), d: d9, gap: 0.012 } : q === 1 ? { rolls: 1, n: 2, m: 1, w: 0.25, h: Math.min(hM, 0.27), d: d9, gap: 0.012 } : { rolls: 2, w: 0.235, h: Math.min(hM, 0.085 * Math.max(1, Math.min(4, Math.floor(hM / 0.088)))), d: Math.min(dA - 0.012, 0.115), gap: 0.01 }; },
    // (detergent jugs, spray bottles)
    cleaning: (p, R, hM, dA) => (p.f > 0.82 ? { w: 0.16, h: Math.min(hM, 0.24), d: 0.09, deep: dA - 0.01, r: 0.003, bandAt: 0.35, bandH: 0.3 } : p.f > 0.64 ? { w: 0.165, h: Math.min(hM, 0.27), d: 0.1, jug: true, gap: 0.008 } : { w: 0.085, h: Math.min(hM, 0.27), d: 0.085, spray: true }),
    // (dry food sacks standing, small cans)
    // (a discount store's (BIGBOX_PLAN.md): toys in big window boxes; housewares, small appliances
    // and cookware boxed; linens, towels folded in stacks)
    toys: (p, R, hM, dA) => ({ w: 0.2 + p.f * 0.2, h: Math.min(hM, 0.24 + p.h * 0.16), d: Math.min(dA - 0.01, 0.12 + p.f * 0.14), deep: dA - 0.01, bandAt: 0.25, bandH: 0.5, gap: 0.01 }),
    housewares: (p, R, hM, dA) => (p.f > 0.7 ? { w: 0.24 + p.h * 0.05, h: Math.min(hM, 0.29), d: Math.min(dA - 0.01, 0.26), home: 16 + (p.i % 16), r: 0.003, gap: 0.01 } : { w: 0.19, h: Math.min(hM, 0.2), d: Math.min(dA - 0.01, 0.2), home: 16 + (p.i % 16), r: 0.003, gap: 0.008 }),
    // (an electronics store's accessories: boxed headphones and chargers, a dark printed panel on
    // most; cables in tall slim packs)
    electronics: (p, R, hM, dA) => (p.f > 0.62 ? { w: 0.15 + p.h * 0.07, h: Math.min(hM, 0.2 + p.h * 0.08), d: 0.07, deep: dA - 0.01, band: 0x1e1e22, bandAt: 0.15, bandH: 0.55 } : { w: 0.1, h: Math.min(hM, 0.24), d: 0.035, deep: dA - 0.01, band: 0xe8e8ec, bandAt: 0.55, bandH: 0.35 }),
    // (a home center's hardware: small parts boxed and carded, an orange or gray printed panel)
    hardware: (p, R, hM, dA) => (p.f > 0.82 ? { w: 0.168, h: Math.min(hM, 0.185), d: 0.168, paint: true, home: 6 + 8 * (p.d % 2), gap: 0.006 } : p.f > 0.66 ? { w: 0.13, h: Math.min(hM, 0.18), d: 0.06, deep: dA - 0.01, home: [0, 1, 4, 5, 2, 7][p.i % 6] + 8 * (p.d % 2), r: 0.0025 } : { w: 0.092, h: Math.min(hM, 0.12), d: 0.05, deep: dA - 0.01, home: [0, 1, 3, 2, 0, 5][p.i % 6] + 8 * (p.d % 2), r: 0.0025, up: 2 }),
    // (sets folded and stacked with a paper band round them; pillows, fat in their clear bags, a card in front)
    linens: (p, R, hM, dA) => (p.f > 0.74 ? { w: 0.4, h: Math.min(hM, 0.2 + p.h * 0.06), d: Math.min(dA - 0.01, 0.34), puff: true, gap: 0.012 } : { w: 0.29 + p.f * 0.05, h: Math.min(hM, 0.16 + p.h * 0.12), d: Math.min(dA - 0.01, 0.32), fold: true, gap: 0.018 }),
    pet: (p, R, hM, dA) => (p.f > 0.62 ? { w: 0.3, h: Math.min(hM, 0.4), d: 0.12, deep: dA - 0.01, r: 0.012, mat: 'plastic', bandAt: 0.3, bandH: 0.35, gap: 0.012 } : { w: 0.085, h: Math.min(hM, 0.045 * 3), d: 0.085, deep: dA - 0.01 }),
  };
  const GONDOLA = ['wall', 'island', 'endcap'];
  const pick = F.pick;
  const nBays = (s) => (['endcap', 'platform'].includes(s.kind) ? 1 : Math.max(1, Math.min(4, Math.floor(s.bays))));
  const faceBays = (s) => nBays(s) * (s.kind === 'island' ? 2 : 1);
  // stocked levels: a gondola's deck and shelves on every face of every bay, a display's tiers
  // (a gondola's shelf pitch by what it holds: a grocery aisle's bulky goods want taller openings)
  const PITCH = { games: 0.38, cereal: 0.4, paper: 0.5, pet: 0.5, cleaning: 0.37, baking: 0.36, toys: 0.48, housewares: 0.4, linens: 0.36, electronics: 0.34, hardware: 0.3 };
  const pitchOf = (g) => PITCH[g] || 0.33;
  const levels = (s) => (GONDOLA.includes(s.kind) ? faceBays(s) * Math.max(3, Math.round((s.height - 0.13) / pitchOf(s.goods))) : s.kind === 'platform' ? 2 : nBays(s) * (s.kind === 'magazine' ? (s.depth < 0.34 ? 2 : 3) : s.depth < 0.75 ? 3 : 4));

  F.family({
    id: 'shelving', name: 'Shelving', kind: 'shelving',
    // the stock is most of it: up to 2,000 triangles a stocked level at L0 (a row of cans two high),
    // 60 at L1 (the shelf and one block of stock)
    budget: (s) => ({ l0: 2500 + (s.kind === 'stepped' || s.kind === 'platform' ? 7000 : s.goods === 'curios' ? 4200 : 3000) * levels(s), l1: 300 + 60 * levels(s) }),
    slots: {
      kind: ['wall', 'island', 'endcap', 'magazine', 'stepped', 'platform'],
      frame: ['white', 'gray', 'black', 'wood'],
      back: ['pegboard', 'solid', 'slatwall'],
      module: ['90', '120'],
      strip: ['white', 'yellow', 'none'],
      goods: ['packaged', 'snacks', 'drinks', 'cans', 'sundries', 'books', 'games', 'curios', 'magazines', 'gifts', 'bread', 'cereal', 'canned', 'pasta', 'baking', 'paper', 'cleaning', 'pet', 'toys', 'housewares', 'linens', 'electronics', 'hardware'],
      topper: ['none', 'header'],
      ends: ['panel', 'open'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech', 'hinoki'],
    },
    dims: {
      bays: (s) => (['endcap', 'platform'].includes(s.kind) ? [1, 1] : [1, 4.99]),
      height: (s) => ({ wall: s.goods === 'books' || s.goods === 'games' ? [1.35, 2.9] : [1.35, 2.1], island: s.module === '120' ? [1.35, 2.15] : [1.35, 1.8], endcap: s.module === '120' ? [1.35, 2.15] : [1.35, 1.8], magazine: [0.9, 1.2], stepped: [0.8, 1.3], platform: [0.4, 0.6] })[s.kind],
      depth: (s) => ({ wall: [0.35, 0.55], island: [0.35, 0.5], endcap: [0.35, 0.5], magazine: [0.3, 0.4], stepped: [0.6, 0.9], platform: [0.6, 1.0] })[s.kind],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined, gond = GONDOLA.includes(s.kind);
      if (def('frame') && (s.kind === 'stepped' || s.kind === 'platform') && s.frame !== 'wood') out.push('stepped displays and platforms are wood');
      if (def('back') && !gond && s.back !== 'solid') out.push('only a gondola has a back to choose (solid as a placeholder)');
      if (def('strip') && !gond && s.strip !== 'none') out.push('price strips are on gondola shelves');
      if (def('goods')) {
        if ((s.goods === 'magazines') !== (s.kind === 'magazine')) out.push('magazines go in a magazine rack, and it holds only magazines');
        if (s.goods === 'gifts' && gond) out.push('gift boxes sit on stepped displays and platforms');
        if (s.goods === 'games' && !['wall', 'island'].includes(s.kind)) out.push('board games stand on wall or island shelves');
        if ((s.kind === 'stepped' || s.kind === 'platform') && !['gifts', 'packaged', 'books', 'bread'].includes(s.goods)) out.push('a display holds gift boxes, packaged goods, books or bread');
      }
      if (def('topper') && s.topper === 'header' && !['wall', 'island'].includes(s.kind)) out.push('a header sign tops a wall or island run');
      if (def('ends') && !gond && s.ends !== 'panel') out.push('displays have closed ends (panel)');
      if (def('module') && s.kind === 'platform' && s.module !== '120') out.push('a platform is one 1.2 m table');
      if (def('species') && s.frame !== 'wood' && s.species !== 'oak') out.push('no wood, no species (oak as a placeholder)');
      return out;
    },
    styles: {
      konbini: { kind: ['wall', 'island', 'endcap', 'magazine'], frame: ['white'], back: ['solid', 'pegboard'], module: ['90'], strip: ['white', 'yellow'], goods: ['packaged', 'snacks', 'drinks', 'sundries', 'magazines'], topper: ['none'] },
      drugstore: { kind: ['wall', 'island', 'endcap'], frame: ['white', 'gray'], back: ['pegboard', 'solid'], strip: ['white', 'yellow'], goods: ['sundries', 'packaged'], topper: ['header', 'none'] },
      grocery: { kind: ['wall', 'island', 'endcap'], frame: ['gray', 'white'], back: ['solid', 'pegboard'], module: ['120'], strip: ['white'], goods: ['packaged', 'cans', 'snacks', 'drinks'] },
      liquor: { kind: ['wall', 'island'], frame: ['wood', 'black'], back: ['solid', 'slatwall'], goods: ['drinks'], strip: ['none', 'white'], topper: ['none'] },
      bookstore: { kind: ['wall', 'island', 'platform'], frame: ['wood'], back: ['solid'], goods: ['books'], strip: ['none'], topper: ['none', 'header'] },
      antiques: { kind: ['wall', 'island'], frame: ['wood'], back: ['solid'], goods: ['curios'], strip: ['none'], topper: ['none'] },
      // (a village bookshop: wood, no plastic headers, walls of books to the cornice; VENUE_FIXTURES_PLAN.md 3b)
      bookshop: { kind: ['wall', 'island', 'endcap', 'stepped', 'platform'], frame: ['wood'], back: ['solid'], goods: ['books'], strip: ['none'], topper: ['none'], ends: ['panel'] },
      giftshop: { kind: ['stepped', 'platform'], frame: ['wood'], goods: ['gifts', 'packaged'], strip: ['none'] },
    },
    palette(s, r) {
      const st = SPECIES_STAIN[s.species] || ['natural'];
      return {
        frame: s.frame === 'wood' ? STAIN[pick(st, r)] : FRAME[s.frame],
        back: s.back === 'slatwall' ? pick([0xf0eee8, 0xd8d0c0, 0x3a3a3c], r) : null,
        strip: STRIP[s.strip] || 0xf4f4f0,
        header: pick([0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0f0ec, 0x1e1e20], r),
        stock: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const g = GONDOLA.includes(s.kind);
      return [g && 'post', g && 'deck', g && 'kick', g && 'shelf', g && 'back', g && 'bracket', g && s.strip !== 'none' && 'strip', s.topper === 'header' && 'header',
        s.ends === 'panel' && s.kind !== 'platform' && 'end', (s.kind === 'magazine' || s.kind === 'stepped') && 'tread', s.kind === 'magazine' && 'lip', s.kind === 'platform' && 'top', 'goods'];
    },
    build: (s, lod, m) => buildShelving(s, lod, m),
  });

  // an axis-aligned box from x0..x1, y0..y1, z0..z1, laid without slivers: a panel (two sides past
  // 0.25 m) as a slab on a split outline, a long bar swept in short lengths, else a rounded box
  F.boxer = (m, hi) => boxer(m, hi);
  // what stands on a shelf: its underside not drawn, never seen
  const SAT = [false, 'fan'], SITS = { joint: true, solid: false };
  function boxer(m, hi) {
    const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const plain = (name, mat, x0, x1, y0, y1, z0, z1, r, k, opts = {}) => m.as(name, mat, () => {
      const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], C = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
      if (!hi) r = 0;
      const run = () => {
        if (opts.plain && hi) return rbox(m, C, E[0], h[0], E[1], h[1], E[2], h[2], 0, k); // (one of many, mostly hidden by the rest: six faces, unsplit)
        const big = [0, 1, 2].filter((i) => h[i] * 2 > 0.25);
        if (big.length >= 2) {
          // a panel: its thin axis as the slab's w
          const t = [0, 1, 2].find((i) => !big.includes(i)) ?? [0, 1, 2].reduce((a, i) => (h[i] < h[a] ? i : a), 0);
          const u = (t + 1) % 3, v = (t + 2) % 3;
          // (a long narrow panel, as a 5 m header, would fan into needles from its middle: sweep it as
          // a bar along its length instead)
          const lo = h[u] > h[v] ? u : v, sh = lo === u ? v : u;
          if (h[lo] > 6 * h[sh]) {
            if (hi) F.bar(m, sub(C, scl(E[lo], h[lo])), add(C, scl(E[lo], h[lo])), E[sh], h[sh], h[t], h[sh] > 8 * h[t] ? 0 : r, k, hi);
            else { const n = Math.ceil((2 * h[lo]) / Math.min(2.4, Math.max(0.25, 300 * h[t]))); sweepPath(m, Array.from({ length: n + 1 }, (_, i) => add(C, scl(E[lo], -h[lo] + (2 * h[lo] * i) / n))), rrect(h[sh], h[t], 0, 0), k, E[sh], { smooth: false }); }
            return;
          }
          const out = [[-h[u], -h[v]], [h[u], -h[v]], [h[u], h[v]], [-h[u], h[v]]];
          F.slab(m, { o: C, u: E[u], v: E[v], w: E[t] }, F.densify(out, hi ? 0.25 : Math.min(2.4, 300 * h[t])), -h[t], h[t], r, k, { nE: 1, nT: 1 });
        } else if (big.length === 1) {
          const ax = big[0], side = ax === 2 ? 0 : 2, other = 3 - ax - side;
          const flat = Math.max(h[side], h[other]) > 8 * Math.min(h[side], h[other]);
          if (hi) F.bar(m, sub(C, scl(E[ax], h[ax])), add(C, scl(E[ax], h[ax])), E[side], h[side], h[other], flat ? 0 : r, k, hi);
          else {
            const n = Math.ceil((2 * h[ax]) / Math.min(2.4, Math.max(0.25, 300 * Math.min(h[side], h[other]))));
            if (n === 1) rbox(m, C, E[0], h[0], E[1], h[1], E[2], h[2], 0, k);
            else sweepPath(m, Array.from({ length: n + 1 }, (_, i) => add(C, scl(E[ax], -h[ax] + (2 * h[ax] * i) / n))), rrect(h[side], h[other], 0, 0), k, E[side], { smooth: false });
          }
        } else rbox(m, C, E[0], h[0], E[1], h[1], E[2], h[2], r, k);
      };
      if (opts.grain) K.wood(m, opts.grain, run); else run();
    }, Object.assign({ joint: true }, opts.as || {}));
    // (a brown carton of a real box's size is a shipping box, a white one a records box: js/furnish-shopfit.js F.shipBox)
    return (name, mat, x0, x1, y0, y1, z0, z1, r, k, opts = {}) => {
      const how = mat === 'carton' && hi && m.full && !m.measure && !opts.plain && F.boxSort ? F.boxSort(x1 - x0, y1 - y0, z1 - z0, k) : null;
      if (!how) return plain(name, mat, x0, x1, y0, y1, z0, z1, r, k, opts);
      F.shipBox(m, hi, name, x0, x1, y0, y1, z0, z1, { k, kind: how, bare: true, ...opts.box, seed: Math.round(Math.abs(x0 * 971 + y0 * 353 + z0 * 577)) });
    };
  }

  // ---- the stocker: goods on shelves and tops, shared by every family that holds stock (shelving,
  // coolers). o: { seed, liquor (glass wine and spirits for drinks) }. stock() lays a run along a
  // shelf, flat() fills a top with stacks.
  function stocker(m, hi, box, o) {
    // ---- the stock. Every run is laid out from its own seed (the spec's stock number and the run's
    // name), the same at both levels: L0 draws each item, L1 one block round them all, so the two
    // agree in outline. put() takes an item's extents and how to draw it.
    const seedOf = (name) => { let h = (o.seed | 0) ^ 0x9e3779b9; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    function runOf(name) {
      const B = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z1: -Infinity, z0: Infinity, k: null };
      return {
        R: F.rng(seedOf(name)),
        put(x0, x1, y0, y1, z0, z1, k, draw) {
          B.x0 = Math.min(B.x0, x0); B.x1 = Math.max(B.x1, x1); B.y0 = Math.min(B.y0, y0); B.y1 = Math.max(B.y1, y1); B.z0 = Math.min(B.z0, z0); B.z1 = Math.max(B.z1, z1);
          if (!B.k) B.k = k;
          if (hi) draw();
        },
        // L1: one block round the run (inset a hair, so it sits inside what L0 draws)
        close(mat = 'carton') { if (!hi && B.k) box(name, mat, B.x0 + 0.002, B.x1 - 0.002, B.y0 + 0.002, B.y1 - 0.002, B.z0, B.z1, 0, B.k, { as: { sharp: true } }); },
      };
    }
    // one run of goods on a level, from gx0 to gx1, its front at yF (the customer side, sg the way
    // out: -1 toward -y), its back at yB, standing on z, at most hMax tall
    function stock(name, gx0, gx1, yF, yB, z, hMax, sg, goods) {
      const run = runOf(name), R = run.R, put = run.put;
      const dAv = Math.abs(yB - yF), yAt = (d) => yF - sg * d; // (d: how far in from the front)
      const ys = (a, b) => [Math.min(yAt(a), yAt(b)), Math.max(yAt(a), yAt(b))];
      const liquor = o.liquor, tubeOf = (nm, mat, P, r, k, side = [0, 1, 0]) => m.as(nm, mat, () => sweepPath(m, P, K.circle(r, 6), k, side, { smooth: true }), { joint: true });
      // one or two products on a level, repeated in facings
      const prods = [0, 1].map(() => ({ c: pick(goods === 'drinks' ? (liquor ? WINE : DRINK) : goods === 'books' ? SPINE : goods === 'paper' ? PAPER : goods === 'linens' ? LINEN : goods === 'cleaning' ? JUG : PACK, R), w: 0.07 + R() * 0.07, h: 0.6 + R() * 0.35, f: 0.5 + R() * 0.5 }));
      // (what is printed on each: a package front or a bag front of the shared sheet, js/furnish-pictures.js)
      const FS = F.screens; for (const p of prods) { const q = Math.floor(p.f * 7919 + p.w * 48611), L = FS.AISLE[goods] || FS.AISLE.packaged; p.i = goods === 'snacks' ? q % 32 : L[q % L.length] + 16 * ((q >> 4) % 4); p.d = goods === 'drinks' && o.liquor ? 15 + ((q >> 3) % 5) : (q >> 3) % (goods === 'cans' ? 12 : 13); }
      // (what is printed on a bottle or a can, and the color of its drink and cap)
      const lab = (p) => FS.DRINKS[p.d], hexOf = (t) => lin(parseInt(t.slice(1), 16));
      let x = gx0 + 0.006, i = 0;
      while (i < 400) {
        const p = prods[i % 2 && R() < 0.6 ? 1 : 0], k = lin(goods === 'packaged' || goods === 'sundries' ? FS.packHex(p.i) : goods === 'snacks' ? FS.packHex(p.i % 32, 1) : PRINTED.includes(goods) || goods === 'canned' ? FS.packHex(p.i) : p.c);
        i++;
        if (goods === 'sundries') {
          // health and beauty: three or four facings of a thing, then the next. Cartons (small ones two high),
          // shampoo, a pump of lotion, a jar of vitamins
          const id = (prods[0].i * 5 + Math.floor(prods[1].f * 97) + Math.floor((i - 1) / 3) * 11) % 32, q = id % 8, kc = lin(FS.careHex(id)), h1 = Math.min(hMax - 0.004, [0.155, 0.185, 0.092, 0.112, 0.17, 0.165, 0.112, 0.105][q]), xx = x, off = 0.004 + 0.005 * p.f * (i % 3); if (h1 < 0.05) break;
          if (q === 1 || q === 5 || q === 6) { const r = q === 6 ? 0.031 : 0.027; if (x + 2 * r > gx1 - 0.006) break;
            const cap = q === 6 ? 0.02 : 0.024, hb = h1 - (q === 5 ? 0.045 : cap), prof = q === 6 ? [[0, r * 0.94], [0.004, r], [hb - 0.012, r], [hb - 0.003, r * 0.86], [hb, r * 0.84]] : [[0, r * 0.92], [0.005, r], [hb * 0.78, r], [hb * 0.93, r * 0.8], [hb, r * 0.44]], kd = lin([0xf6f6f2, 0x2a3240, 0xd8dce0][id % 3]);
            for (let j = 0; j < 2; j++) { const c = [xx + r, yAt(off + r + j * (2 * r + 0.004)), z]; if (off + 4 * r + 0.004 > dAv && j) break; put(xx, xx + 2 * r, c[1] - r, c[1] + r, z, z + h1, kc, () => { m.as(name, 'plastic', () => revolve(m, c, [0, 0, 1], prof, j ? 6 : 12, kc, [false, false]), SITS); if (!j) FS.wrap(m, name, 'care', id, c, r, z + 0.008, z + hb * (q === 6 ? 0.86 : 0.77), [0, sg], 2.5, 5);
              const top = (z0, pr, n) => m.as(name, 'plastic', () => revolve(m, [c[0], c[1], z + z0], [0, 0, 1], pr, j ? 6 : n, kd), { joint: true });
              if (q === 5) { top(hb - 0.001, [[0, r * 0.5], [0.012, r * 0.48], [0.013, 0.004], [0.034, 0.004]], 10); if (!j) box(name, 'plastic', c[0] - 0.009, c[0] + 0.009, ...[c[1] + sg * 0.03, c[1] - sg * 0.009].sort((a, b) => a - b), z + h1 - 0.014, z + h1 - 0.0005, 0.003, kd, { as: { joint: true } }); } else top(hb - 0.001, q === 6 ? [[0, r * 0.95], [cap - 0.004, r * 0.95], [cap, r * 0.82]] : [[0, r * 0.62], [cap - 0.004, r * 0.6], [cap, r * 0.5]], 12); }); }
            x += 2 * r + 0.006;
          } else { const w = h1 * (q === 2 ? 0.86 : q === 7 ? 0.9 : 0.68), d = Math.min(dAv - 0.012, q === 0 ? 0.045 : 0.062), hi2 = h1 < 0.12 && 2 * h1 < hMax - 0.004 ? 2 : 1; if (x + w > gx1 - 0.006) break;
            for (let t = 0; t < hi2; t++) for (let j = 0; j < 2; j++) { const a = off + j * (d + 0.003) + 0.002 * t, z0 = z + t * h1, nx = 0.0015 * ((i + t) % 3); if (j && a + d > dAv) break; const [ya, yb] = ys(a, a + d); put(xx, xx + w, ya, yb, z0, z0 + h1, kc, () => { box(name, 'carton', xx + nx, xx + w - 0.0045 + nx, ya, yb, z0, z0 + h1, j ? 0 : 0.0018, kc, j ? { as: { sharp: true } } : { seg: 1 }); if (!j) FS.put(m, name, 'care', id, xx + nx + 0.002, xx + w - 0.0065 + nx, z0 + 0.002, z0 + h1 - 0.002, yAt(a), sg, { fit: true }); }); }
            x += w + 0.003;
          }
        } else if (goods === 'packaged') {
          const w = goods === 'sundries' ? p.w * 0.7 : p.w, h = Math.min(hMax, goods === 'sundries' ? 0.08 + p.h * 0.1 : 0.12 + p.h * 0.18), d = Math.min(dAv - 0.008, goods === 'sundries' ? 0.06 + p.f * 0.06 : dAv - 0.008);
          if (x + w > gx1 - 0.006) break;
          // (L0: the box's front printed, a band of a second color 1.2 mm proud across its middle,
          // so a row of facings reads as packaging, not blocks)
          const kl = lin(pick(LABEL, R)), xl = x;
          put(x, x + w, ...ys(0.004, 0.004 + d), z, z + h, k, () => {
            box(name, 'carton', xl, xl + w, ...ys(0.004, 0.004 + d), z, z + h, 0.0022, k, { seg: 1 });
            if (w > 0.03 && h > 0.05) FS.put(m, name, 'pack', p.i, xl + 0.0005, xl + w - 0.0005, z + 0.0005, z + h - 0.0005, yAt(0.004), sg, { fit: true }); void kl;
          });
          // (a second, deeper row behind a small sundry, so the shelf reads full)
          if (goods === 'sundries' && dAv - d > 0.08 && dAv > 0.17) { const xx = x; put(xx, xx + w, ...ys(0.008 + d, dAv - 0.004), z, z + h * 0.9, k, () => box(name, 'carton', xx, xx + w, ...ys(0.008 + d, dAv - 0.004), z, z + h * 0.9, 0, k, { as: { sharp: true } })); }
          x += w + 0.004;
        } else if (goods === 'curios') {
          // an antiques shop's shelf (VENUE_FIXTURES_PLAN.md 3): a jug, a box, a plate on edge, a brass
          // candlestick, an old bottle, a stack of books lying flat; each its own size and color
          const t = Math.floor(R() * 6), xx = x, S = { as: { sharp: true } };
          const kc = lin(pick([0xf2f0ea, 0x2a4a8a, 0x6a8a7a, 0xc8b88a, 0x8a3a2a, 0x3a5a3a, 0xe0c8a0], R));
          if (t === 0) {
            const r = 0.04 + R() * 0.025, h = Math.min(hMax, 0.12 + R() * 0.1), c = [xx + r, yAt(0.006 + r), z];
            if (x + 2 * r > gx1 - 0.006 || h < 0.08 || 2 * r > dAv - 0.01) break;
            const kb = kc.map((v) => (kc[0] + kc[1] + kc[2] > 1.2 ? v * 0.35 : Math.min(1, v * 1.6 + 0.35))), jug = Math.floor(r * 9e4) % 3 > 0; put(xx, xx + 2 * r, c[1] - r, c[1] + r, z, z + h, kc, () => { const at = (u) => (u < 0.42 ? r * (0.68 + 0.32 * Math.sin((u / 0.42) * Math.PI / 2)) : u < 0.86 ? r * (0.52 + 0.48 * (0.5 + 0.5 * Math.cos(((u - 0.42) / 0.44) * Math.PI))) : r * (0.52 + 0.16 * Math.pow((u - 0.86) / 0.14, 1.5)));
              m.as(name, 'china', () => revolve(m, c, [0, 0, 1], [[0, r * 0.62], [h * 0.02, r * 0.68], ...[0.1, 0.2, 0.3, 0.42, 0.54, 0.66, 0.78, 0.86, 0.93, 1].map((u) => [h * u, at(u)]), [h - 0.002, r * 0.6], [h * 0.9, r * 0.44]], 18, kc, SAT), { joint: true });
              for (const u of [0.24, 0.56]) m.as(name, 'china', () => revolve(m, c, [0, 0, 1], [[h * u, at(u) + 0.0007], [h * (u + 0.035), at(u + 0.035) + 0.0007]], 18, kb, [false, false]), { joint: true, solid: false });
              const L = F.larder(m); for (let j = 0; j < 5; j++) { const a = Math.PI * (0.2 + j * 0.15) * -sg * -1 + (sg < 0 ? Math.PI : 0), ra = at(0.42) + 0.0009, P9 = (da, dz) => { const b = a + da / r, u = 0.42 + dz / h, q = at(u) + 0.0011; return [c[0] + Math.cos(b) * q, c[1] + Math.sin(b) * q, z + h * u]; }; void ra; const o = P9(0, 0), n9 = [Math.cos(a), Math.sin(a), 0]; L.sheet(name, 'china', [[P9(-0.007, 0), P9(0, h * 0.075), P9(0.007, 0)], [P9(-0.004, -0.004), o, P9(0.004, -0.004)], [P9(-0.003, -h * 0.05), P9(0, -h * 0.07), P9(0.003, -h * 0.05)]], () => kb, n9); }
              if (jug) tubeOf(name, 'china', [[0.6, 0.88], [1.0, 0.86], [1.08, 0.7], [0.98, 0.52], [0.9, 0.44]].map(([a, u]) => [c[0] + a * r * 0.98 - (a > 0.95 ? 0.004 : 0), c[1], z + h * u]), 0.0052, kc); });
            x += 2 * r + 0.012;
          } else if (t === 1) {
            const w = 0.1 + R() * 0.12, h = Math.min(hMax, 0.05 + R() * 0.07), d = Math.min(dAv - 0.012, 0.08 + R() * 0.08), kw = lin(pick([0x3a2418, 0x6a4a2e, 0x8a5a32, 0x2a2a2c], R));
            if (x + w > gx1 - 0.006) break;
            put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kw, () => { const hl = h * 0.64, kb = lin(0xc09a48), J = { as: { joint: true } }; // (a chest: its lid overhanging, corner straps, a lock, a pull at each end)
              box(name, 'walnut', xx + 0.002, xx + w - 0.002, ...ys(0.008, 0.004 + d), z, z + hl - 0.0012, 0.0025, kw); box(name, 'walnut', xx, xx + w, ...ys(0.006, 0.006 + d), z + hl - 0.0008, z + h, 0.004, kw.map((v) => v * 1.12)); box(name, 'brass', xx + w / 2 - 0.009, xx + w / 2 + 0.009, ...ys(0.0048, 0.0085), z + hl - 0.018, z + hl + 0.008, 0.001, kb, J);
              for (const g of [0.012, w - 0.022]) for (const [a, b] of [[0.0006, hl - 0.002], [hl + 0.001, h - 0.003]]) box(name, 'brass', xx + g, xx + g + 0.01, ...ys(a ? 0.0052 - (a > 0.01 ? 0.002 : 0) + 0.0018 : 0.007, 0.0095), z + a, z + b, 0.0006, kb, J); box(name, 'iron', xx + w / 2 - 0.0016, xx + w / 2 + 0.0016, ...ys(0.0042, 0.006), z + hl - 0.012, z + hl - 0.005, 0, lin(0x1a1612), J); });
            x += w + 0.012;
          } else if (t === 2) {
            const r = Math.min(hMax / 2 - 0.004, 0.06 + R() * 0.05), yc = yAt(Math.min(dAv - 0.012, 0.04));
            if (x + 2 * r > gx1 - 0.006 || r < 0.05) break;
            const kb = kc.map((v) => (kc[0] + kc[1] + kc[2] > 1.2 ? v * 0.3 : Math.min(1, v * 1.7 + 0.4))); put(xx, xx + 2 * r, yc - 0.012, yc + 0.012, z, z + 2 * r, kc, () => { const o = [xx + r, yc, z + r + 0.002], ax = [0, sg, 0], rv = (pr, k9, cap) => m.as(name, 'china', () => revolve(m, o, ax, pr, 20, k9, cap), { joint: true, solid: false }); // (a dish standing in its wire: a foot, a well, a raised rim, bands and a spray of leaves)
              rv([[-0.008, r * 0.5], [-0.006, r * 0.56], [0.002, r * 0.985], [0.004, r * 0.985], [0.0035, r * 0.96], [-0.002, r * 0.68], [-0.0045, r * 0.6]], kc, [true, 'fan']); rv([[0.0046, r * 0.972], [0.0034, r * 0.9]], kb, [false, false]); rv([[-0.0002, r * 0.735], [-0.0012, r * 0.7]], kb, [false, false]);
              const L = F.larder(m), P9 = (a, q, d) => [o[0] + Math.cos(a) * q, yc + sg * d, o[2] + Math.sin(a) * q]; for (let j = 0; j < 8; j++) { const a = (j * Math.PI) / 4, q0 = r * 0.1, q1 = r * 0.5; L.sheet(name, 'china', [[P9(a - 0.16, q0, -0.0036), P9(a, q0, -0.0034), P9(a + 0.16, q0, -0.0036)], [P9(a - 0.2, (q0 + q1) / 2, -0.0036), P9(a, (q0 + q1) / 2, -0.0032), P9(a + 0.2, (q0 + q1) / 2, -0.0036)], [P9(a - 0.035, q1, -0.0036), P9(a, q1, -0.0034), P9(a + 0.035, q1, -0.0036)]], () => kb, [0, sg, 0]); }
              for (const g of [-1, 1]) tubeOf(name, 'brass', [[o[0] + g * r * 0.42, yc - sg * 0.028, z + 0.0014], [o[0] + g * r * 0.42, yc + sg * 0.012, z + 0.0014], [o[0] + g * r * 0.42, yc + sg * 0.0135, z + r * 0.24]], 0.0014, lin(0xc9a14a), [1, 0, 0]); });
            x += 2 * r + 0.01;
          } else if (t === 3) {
            const h = Math.min(hMax, 0.18 + R() * 0.1), c = [xx + 0.035, yAt(0.04), z], kb = lin(0xc9a14a);
            if (x + 0.07 > gx1 - 0.006 || h < 0.12 || dAv < 0.08) break;
            put(xx, xx + 0.07, c[1] - 0.035, c[1] + 0.035, z, z + h, kb, () => { const s = h * 0.72; // (turned brass: a stepped foot, a knop, a drip pan, and a candle burned down)
              m.as(name, 'brass', () => revolve(m, c, [0, 0, 1], [[0, 0.034], [0.004, 0.035], [0.008, 0.033], [0.012, 0.025], [0.018, 0.022], [0.026, 0.009], [s * 0.36, 0.0075], [s * 0.42, 0.013], [s * 0.48, 0.0155], [s * 0.54, 0.012], [s * 0.6, 0.007], [s * 0.86, 0.009], [s * 0.89, 0.02], [s * 0.905, 0.021], [s * 0.92, 0.012], [s, 0.0125]], 16, kb), { joint: true });
              m.as(name, 'gloss', () => revolve(m, [c[0], c[1], z + s - 0.001], [0, 0, 1], [[0, 0.0098], [h - s - 0.012, 0.0095], [h - s - 0.007, 0.0075]], 10, lin(0xf2e8cc), SAT), { joint: true }); tubeOf(name, 'fabric', [[c[0], c[1], z + h - 0.009], [c[0] + 0.0006, c[1], z + h - 0.004], [c[0] + 0.0016, c[1], z + h]], 0.0009, lin(0x2a2420)); });
            x += 0.08;
          } else if (t === 4) {
            const r = 0.03 + R() * 0.015, h = Math.min(hMax, 0.2 + R() * 0.1), c = [xx + r, yAt(0.006 + r), z], kg = lin(pick([0x6a8a5a, 0x8aa0a8, 0x5a3a2a, 0x2a4a6a], R));
            if (x + 2 * r > gx1 - 0.006 || h < 0.14) break;
            put(xx, xx + 2 * r, c[1] - r, c[1] + r, z, z + h, kg, () => m.as(name, 'glass', () => revolve(m, c, [0, 0, 1], [[0, r * 0.9], [0.005, r], [h * 0.56, r], [h * 0.64, r * 0.86], [h * 0.7, r * 0.52], [h * 0.76, r * 0.34], [h * 0.92, r * 0.3], [h * 0.925, r * 0.38], [h * 0.965, r * 0.38], [h * 0.97, r * 0.3]], 16, kg, SAT), { joint: true }));
            put(c[0] - r * 0.3, c[0] + r * 0.3, c[1] - r * 0.3, c[1] + r * 0.3, z, z + h, kg, () => { m.as(name, 'cork', () => revolve(m, [c[0], c[1], z + h * 0.965], [0, 0, 1], [[0, r * 0.25], [h * 0.035, r * 0.29]], 10, lin(0xb88a58), SAT), { joint: true }); m.as(name, 'paper', () => revolve(m, c, [0, 0, 1], [[h * 0.2, r + 0.0006], [h * 0.44, r + 0.0006]], 10, lin(0xe0d2ac), [false, false], (sg < 0 ? -1 : 1) * Math.PI / 2 - 1, (sg < 0 ? -1 : 1) * Math.PI / 2 + 1), { joint: true, solid: false }); });
            x += 2 * r + 0.01;
          } else {
            const w = 0.17 + R() * 0.06, d = Math.min(dAv - 0.012, 0.13 + R() * 0.05), n = Math.max(1, Math.min(4, Math.floor(Math.min(hMax, 0.14) / 0.032)));
            if (x + w > gx1 - 0.006) break;
            for (let j = 0; j < n; j++) { const id = (F.prints.pick('all', R()), F.prints.pick('all', ((p.f * 97 + i * 0.37 + j * 0.21) % 1))), kb = F.prints.color(id), a = xx + 0.004 * (j % 2), b = a + w - 0.008, [ya, yb] = ys(0.006, 0.006 + d), z0 = z + j * 0.032; put(a, b, ya, yb, z0, z0 + 0.032, kb, () => { const J1 = { seg: 1, as: { joint: true } }; // (an old book lying down: boards, its block of pages set in from them, a round spine to the front)
              box(name, 'paper', a, b, ya, yb, z0 + 0.0002, z0 + 0.0036, 0, kb, S); box(name, 'paper', a, b, ya, yb, z0 + 0.0282, z0 + 0.0316, 0, kb, S); box(name, 'paper', a + 0.004, b - 0.004, Math.min(ya, yb) + 0.004, Math.max(ya, yb) - 0.004, z0 + 0.003, z0 + 0.0286, 0.0015, lin(0xe8dcbc), { seg: 1, as: { joint: true } }); box(name, 'paper', a, b, ...ys(0.0062, 0.0105), z0 + 0.001, z0 + 0.0308, 0.0012, kb, J1); F.prints.lying(m, name, id, a, b, z0 + 0.0005, z0 + 0.0313, yAt(0.0062)); }); }
            x += w + 0.012;
          }
        } else if (GROCERY[goods]) {
          // a grocery aisle's goods (BIGBOX_PLAN.md): each facing its front item drawn, the rows
          // behind it one block (the shelf reads full, the triangles stay few)
          // (three facings of a thing, then the next: neither the same box along the whole shelf nor a jumble)
          const g9 = Math.floor((i - 1) / 3), p0 = prods[0], fr9 = (v) => v - Math.floor(v), pv = ['hardware', 'housewares', 'cleaning', 'paper', 'pasta', 'pet', 'canned'].includes(goods) ? { ...p, f: 0.5 + 0.4999 * fr9(p0.f * 2 + g9 * 0.382), h: p0.h, i: p0.i + g9 * 5, d: p0.d + g9 } : p, L9 = FS.AISLE[goods], pic9 = pv !== p && L9 ? L9[(p0.d + g9) % L9.length] + 16 * ((p0.i + g9) % 4) : p.i;
          const g = GROCERY[goods], it = g(pv, R, hMax, dAv);
          if (!it || x + it.w > gx1 - 0.006 || it.h < 0.04) break;
          const k = lin(it.home != null ? FS.homeHex(it.home) : it.rolls != null ? 0xf4f6f6 : it.jug || it.spray ? JUG[(pv.i + pv.d) % JUG.length] : it.jar ? [0xa82c18, 0x4a6a26, 0xe8dcb4, 0xc03c16][pv.i % 4] : PRINTED.includes(goods) || goods === 'canned' ? FS.packHex(pic9) : LINEN[(p0.i + g9 * 3) % LINEN.length]), k7 = k.map((v) => v * 0.7), revs = (mat, c, pr, n, kk, o9 = { joint: true }) => m.as(name, mat, () => revolve(m, c, [0, 0, 1], pr, n, kk, SAT), o9);
          const xx = x, S = { as: { sharp: true } }, [ya, yb] = ys(0.004, 0.004 + it.d), kl = lin(it.band != null ? it.band : pick(LABEL, R));
          put(xx, xx + it.w, ...ys(0.004, Math.min(dAv - 0.004, it.deep || it.d + 0.004)), z, z + it.h, k, () => {
            if (it.jar) {
              const r = it.w / 2, c = [xx + r, yAt(0.004 + r), z];
              // (full to the shoulder: the sauce is what one sees, the label round it, a second jar behind)
              for (let j = 0; j < (dAv > 4.4 * r ? 2 : 1); j++) { const cj = [c[0], yAt(0.004 + r + j * (2 * r + 0.003)), z], n = j ? 7 : 14; m.as(name, 'gloss', () => revolve(m, cj, [0, 0, 1], [[0, r * 0.9], [0.006, r], [it.h * 0.72, r], [it.h * 0.82, r * 0.84], [it.h - 0.02, r * 0.76]], n, k, SAT), SITS); revs('gloss', [cj[0], cj[1], z + it.h - 0.022], [[0, r * 0.82], [0.003, r * 0.86], [0.018, r * 0.86], [0.022, r * 0.8]], n, kl); if (!j) FS.wrap(m, name, 'home', 36 + (pv.i % 4), c, r, z + it.h * 0.08, z + it.h * 0.68, [0, sg], 2.5, 6); }
            } else if (it.can) {
              const r = it.w / 2, c = [xx + r, yAt(0.004 + r), z];
              // (the label is most of a can: its color, matte, between two bright rims; stacked two high, more behind)
              const hc = it.h / it.up; for (let t = 0; t < it.up; t++) for (let j = 0; j < (dAv > 4.3 * r ? 2 : 1); j++) { const cj = [c[0] + 0.0012 * ((i + t * 2) % 3 - 1), yAt(0.006 + r + j * (2 * r + 0.003) + 0.001 * t), z + t * hc]; if (j && t < it.up - 1) continue; const cz = j ? [cj[0], cj[1], z] : cj, hh = j ? it.h : hc, n = j ? 6 : 10, last = j || t === it.up - 1; m.as(name, 'paper', () => revolve(m, cz, [0, 0, 1], [[0.0005, r * 0.975], [hh - 0.004, r * 0.975]], n, k, [false, false]), SITS); revs('aluminum', [cj[0], cj[1], z + (j ? it.h : (t + 1) * hc) - 0.005], last ? [[0, r * 0.97], [0.0015, r], [0.005, r * 0.95]] : [[0, r * 0.99], [0.0046, r * 0.99]], n, lin(0xd0d4d8), last ? undefined : SITS); if (!j) FS.wrap(m, name, 'pack', pic9, cj, r * 0.976, cj[2] + 0.006, cj[2] + hc - 0.006, [0, sg], 2.3, 4); }
            } else if (it.spray) {
              const r = it.w / 2, c = [xx + r, yAt(0.004 + r), z];
              // (a waisted bottle, its collar, the head with its nozzle out in front and the trigger under it)
              const h = it.h, kw = lin([0xf6f6f4, 0xd8382a, 0x2a3a5a][pv.d % 3]), Q = (d0, d1, z0, z1, w, kk, rr) => box(name, 'plastic', c[0] - w, c[0] + w, ...ys(d0, d1), z + z0, z + z1, rr, kk, { as: { joint: true } }), dm = 0.004 + r;
              m.as(name, 'plastic', () => revolve(m, c, [0, 0, 1], [[0, r * 0.92], [0.005, r * 0.98], [h * 0.42, r * 0.98], [h * 0.56, r * 0.86], [h * 0.68, r * 0.6], [h * 0.74, r * 0.34]], 14, k, SAT), SITS); revs('plastic', [c[0], c[1], z + h * 0.735], [[0, r * 0.42], [0.022, r * 0.42], [0.024, r * 0.3]], 12, kw);
              Q(dm - 0.018, dm + 0.03, h * 0.735 + 0.022, h - 0.0005, 0.011, kw, 0.004); Q(0.004, dm - 0.016, h - 0.022, h - 0.004, 0.0075, kw, 0.003); Q(dm - 0.03, dm - 0.023, h * 0.735 - 0.006, h - 0.02, 0.006, kw, 0.002); FS.wrap(m, name, 'pack', 8 + 16 * ((pv.i + pv.d) % 4), c, r * 1.012, z + 0.012, z + h * 0.41, [0, sg], 2.3, 8);
            } else if (it.jug) {
              // (a detergent jug: a flat body with round corners drawn in to its neck, a big measuring cap, a handle through its shoulder)
              const L = F.larder(m), h = it.h, D = it.d, yc = yAt(0.004 + D / 2), xc = xx + it.w / 2, ring = (e, f, z0, ox = 0) => Array.from({ length: 16 }, (_, j) => { const a = (j * Math.PI) / 8 + Math.PI / 16, cs = Math.cos(a), sn = Math.sin(a), g = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.55); return [xc + ox + g(cs) * (it.w / 2) * e, yc + g(sn) * (D / 2) * f, z + z0]; });
              L.skin(name, 'plastic', [ring(0.95, 0.93, 0), ring(1, 1, 0.006), ring(1, 1, h * 0.62), ring(0.92, 0.94, h * 0.7), ring(0.5, 0.62, h * 0.82, -it.w * 0.16), ring(0.34, 0.52, h * 0.86, -it.w * 0.18)], () => k, false, true);
              const cx = xc - it.w * 0.18; revs('plastic', [cx, yc, z + h * 0.85], [[0, 0.03], [0.004, 0.032], [h * 0.14, 0.029], [h * 0.15, 0.025]], 14, lin([0xf6f6f4, 0xd8382a, 0x1e3a7a][pv.d % 3])); tubeOf(name, 'plastic', [[cx + 0.022, yc, z + h * 0.845], [xc + it.w * 0.2, yc, z + h * 0.87], [xc + it.w * 0.37, yc, z + h * 0.82], [xc + it.w * 0.41, yc, z + h * 0.66]], 0.0105, k);
              FS.put(m, name, 'pack', 8 + 16 * ((pv.i + pv.d) % 4), xc - it.w * 0.36, xc + it.w * 0.36, z + 0.016, z + h * 0.6, yAt(0.004), sg, { fit: true });
              if (dAv > 2 * D + 0.01) box(name, 'plastic', xx + 0.004, xx + it.w - 0.004, ...ys(0.007 + D, 0.004 + 2 * D), z, z + h * 0.72, 0.012, k7, { seg: 1 });
            } else if (it.paint) {
              const r = it.w / 2, c = [xx + r, yAt(0.004 + r), z], h = it.h, ka = lin(0xc8ccd0); m.as(name, 'aluminum', () => revolve(m, c, [0, 0, 1], [[0, r * 0.97], [0.003, r], [0.008, r], [0.01, r * 0.975], [h - 0.014, r * 0.975], [h - 0.011, r], [h - 0.002, r], [h, r * 0.96], [h - 0.004, r * 0.9], [h - 0.004, r * 0.6]], 18, ka), SITS);
              FS.wrap(m, name, 'home', it.home, c, r * 0.978, z + 0.013, z + h - 0.017, [0, sg], 2.7, 8); tubeOf(name, 'chrome', Array.from({ length: 9 }, (_, j) => { const a = (j * Math.PI) / 8; return [c[0] - Math.cos(a) * (r + 0.003), yAt(0.004 + r - 0.05 * Math.sin(a) - 0.01), z + h * 0.8 - Math.sin(a) * h * 0.38]; }).map((q) => { const dx = q[0] - c[0], dy = q[1] - c[1], l = Math.hypot(dx, dy) / (r + 0.0025); return [c[0] + dx / l, c[1] + dy / l, q[2]]; }), 0.0016, lin(0x9aa0a6));
            } else if (it.rolls === 0 || it.rolls === 1) {
              // (rolls in clear film: the film's gathers at the ends, its printed panel across the front)
              const w1 = it.w / it.n, h1 = it.h / it.m, r = w1 / 2 - 0.0008, kp = lin(0xfafaf8), nd = Math.max(1, Math.min(3, Math.floor(it.d / (2 * r)))); for (let a = 0; a < it.n; a++) for (let t = 0; t < it.m; t++) for (let j = 0; j < nd; j++) { if (j && t < it.m - 1) continue; const c = [xx + (a + 0.5) * w1, yAt(0.005 + r + j * 2 * r), j ? z : z + t * h1], hh = j ? it.h : h1, top = t === it.m - 1, af = (sg < 0 ? -1 : 1) * Math.PI / 2; m.as(name, 'fabric', () => (j ? revolve(m, c, [0, 0, 1], [[0.0005, r * 0.97], [hh - 0.004, r * 0.97], [hh - 0.0008, r * 0.9], [hh - 0.0008, r * 0.34], [hh - 0.012, r * 0.34]], 7, kp, [false, false]) : top ? revolve(m, c, [0, 0, 1], [[0.0005, r * 0.94], [0.005, r], [hh - 0.006, r], [hh - 0.0008, r * 0.93], [hh - 0.0008, r * 0.36], [hh - 0.02, r * 0.34]], 12, kp, [false, false]) : revolve(m, c, [0, 0, 1], [[0.0005, r * 0.94], [0.005, r], [hh - 0.005, r], [hh - 0.0005, r * 0.94]], 9, kp, [false, false], af - 2.5, af + 2.5)), { joint: true, solid: false }); }
              const e = 0.0032, hw = it.rolls ? it.w * 0.3 : it.w * 0.27, hv = Math.min(it.h * 0.42, hw * 1.25), id = 32 + it.rolls; box(name, 'gloss', xx + it.w / 2 - hw, xx + it.w / 2 + hw, ...ys(0.0008, 0.0008 + e), z + it.h / 2 - hv, z + it.h / 2 + hv, 0, lin(FS.homeHex(id)), S); FS.put(m, name, 'home', id, xx + it.w / 2 - hw + 0.001, xx + it.w / 2 + hw - 0.001, z + it.h / 2 - hv + 0.001, z + it.h / 2 + hv - 0.001, yAt(0.0008), sg, { fit: true });
            } else if (it.rolls === 2) {
              // (flat tissue boxes, a tissue up out of the top one)
              const n = Math.max(1, Math.round(it.h / 0.085)), h1 = (it.h - 0.0) / n - (n > 1 ? 0 : 0.03), id = 34, kb = lin([0xf0b8c8, 0xa8d0e4, 0xb8dcb0, 0xf4dc98][(pv.i + pv.d) % 4]), k7t = lin([0xb03a6a, 0x2a6a9a, 0x3a7a3a, 0xb87a1a][(pv.i + pv.d) % 4]); for (let t = 0; t < n; t++) { const e = 0.0012 * ((t + i) % 3), z0 = z + t * h1, hh = h1 - (t === n - 1 && n > 1 ? 0.028 : 0); box(name, 'carton', xx + e, xx + it.w - 0.003 + e, ...ys(0.004 + e, it.d), z0, z0 + hh, 0.0025, kb, { seg: 1 }); const u = hh * 0.4; for (const v of [0.14, 0.8]) box(name, 'gloss', xx + e + 0.003, xx + it.w - 0.006 + e, ...ys(0.0034 + e, 0.0046 + e), z0 + hh * v, z0 + hh * (v + 0.07), 0, k7t, S); for (let g = 0; g < 8; g++) if (g !== 3 && g !== 4) { const x7 = xx + e + it.w * (0.07 + g * 0.123), y7 = yAt(0.0036 + e), z7 = z0 + hh * 0.5, q7 = hh * 0.17; F.larder(m).sheet(name, 'gloss', [[[x7 - q7 * 0.2, y7, z7 - q7], [x7 + q7 * 0.2, y7, z7 - q7]], [[x7 - q7 * 0.7, y7, z7], [x7 + q7 * 0.7, y7, z7]], [[x7 - q7 * 0.2, y7, z7 + q7], [x7 + q7 * 0.2, y7, z7 + q7]]], () => k7t, [0, sg, 0]); } FS.put(m, name, 'home', id, xx + it.w / 2 - u * 0.95 + e, xx + it.w / 2 + u * 0.95 + e, z0 + 0.0025, z0 + hh - 0.0025, yAt(0.0032 + e), sg, { fit: true }); if (t === n - 1) { const L = F.larder(m), x9 = xx + it.w / 2, y9 = yAt(it.d / 2); box(name, 'gloss', x9 - 0.05, x9 + 0.05, y9 - 0.014, y9 + 0.014, z0 + hh - 0.0005, z0 + hh + 0.0008, 0, kb.map((v) => v * 0.6), S); for (const s of [1, -1]) L.sheet(name, 'fabric', [0, 1, 2, 3].map((a) => Array.from({ length: 7 }, (_, b) => [x9 + (b / 3 - 1) * (0.026 + 0.008 * a), y9 + s * (0.0008 + 0.0035 * a * (0.5 + 0.5 * Math.sin(b * 1.9 + a))) , z0 + hh + 0.0004 + a * 0.0085 * (1 - 0.18 * ((b + a) % 2))])), () => lin(0xfbfbf9), [0, s, 0]); } }
            } else if (it.fold) {
              // (a sheet set: its folds rolled toward the front, a contrast hem on every other one, a card band round the stack)
              const n = Math.max(2, Math.round(it.h / 0.058)), q = it.h / n, c = xx + it.w / 2, hem = k.map((v) => (k[0] + k[1] + k[2] > 1.6 ? v * 0.62 : Math.min(1, v * 1.5 + 0.12)));
              for (let j = 0; j < n; j++) { const e = 0.003 * ((j + p.d) % 3), kj = j % 2 ? k : k.map((v) => v * 0.94); box(name, 'fabric', xx + e, xx + it.w - e, ...ys(0.006 + e, 0.004 + it.d), z + j * q + (j ? 0.0004 : 0), z + (j + 1) * q - 0.0014, Math.min(0.016, q * 0.34), kj, { as: { joint: true } }); for (const v of [0.4, 0.55]) box(name, 'fabric', xx + e + 0.012, xx + it.w - e - 0.012, ...ys(0.0048 + e, 0.0064 + e), z + (j + v) * q - 0.0016, z + (j + v) * q + 0.0016, 0, hem, S); }
              const kc = lin([0x2a4a6a, 0x6a3a4a, 0x3a5a4a, 0x8a6a3a][(p.d + g9) % 4]), W9 = (t, x9, y9, z9, h9, k9, w9) => F.flatWords(m, name, 'paper', t, { o: [x9, y9, z9], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, h9, k9, { mid: 1, wide: w9 });
              box(name, 'paper', c - 0.05, c + 0.05, ...ys(0.0022, 0.0042), z + 0.004, z + it.h - 0.004, 0, lin(0xf6f3ea), S); box(name, 'paper', c - 0.05, c + 0.05, ...ys(0.0012, 0.0024), z + it.h * 0.3, z + it.h * 0.74, 0, kc, S);
              W9(['TWIN', 'QUEEN', 'KING'][(p.i + g9) % 3], c, yAt(0.0008), z + it.h * 0.52, Math.min(0.022, it.h * 0.16), lin(0xf6f3ea), 0.088); W9('SHEET SET', c, yAt(0.0018), z + it.h * 0.16, Math.min(0.012, it.h * 0.1), kc, 0.09);
            } else if (it.puff) {
              // (a pillow: fat in the middle, its corners drawn out, piping round the seam, a printed card held by the bag)
              const kp = lin([0xf7f5ef, 0xf1f3f4, 0xf4efe4][p.d % 3]), L = F.larder(m), kc = lin([0x2f6aa8, 0x7a4a8a, 0x2f7a6a, 0xb8603a][(p.d + g9) % 4]), xc = xx + it.w / 2, zc = z + it.h / 2, yc = yAt(0.012 + it.d / 2), nx = 10, ny = 8, P9 = (a, b, s) => { const f = Math.pow((1 - Math.pow(Math.abs(a), 3)) * (1 - Math.pow(Math.abs(b), 3)), 0.42), pull = 1 - 0.07 * (1 - Math.abs(b) ** 2) * Math.abs(a) ** 3; return [xc + a * (it.w / 2 - 0.004) * pull, yc + b * (it.d / 2 - 0.004) * (1 - 0.07 * (1 - a * a) * Math.abs(b) ** 3), zc + s * (0.0012 + (it.h / 2 - 0.0014) * f * (1 - 0.035 * Math.sin(a * 9 + b * 4) * (s > 0 ? 1 : 0)))]; };
              for (const s of [1, -1]) L.sheet(name, 'fabric', Array.from({ length: ny + 1 }, (_, u) => Array.from({ length: nx + 1 }, (_, v) => P9((v / nx) * 2 - 1, (u / ny) * 2 - 1, s))), () => kp, [0, 0, s]);
              const yf = 0.012, hw = Math.min(0.105, it.w * 0.3), hv = it.h * 0.3; box(name, 'paper', xc - hw, xc + hw, ...ys(0.004, 0.0065), zc - hv, zc + hv, 0, kc, S); box(name, 'paper', xc - 0.012, xc + 0.012, ...ys(0.006, yf + 0.03), zc - 0.004, zc + 0.004, 0, kc, S); box(name, 'paper', xc - hw + 0.004, xc + hw - 0.004, ...ys(0.0032, 0.0046), zc - hv + 0.004, zc - hv * 0.28, 0, lin(0xf6f3ea), S);
              const W9 = (t, z9, h9, k9) => F.flatWords(m, name, 'paper', t, { o: [xc, yAt(0.0028 + (z9 > zc - hv * 0.28 ? 0.0008 : 0)), z9], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, h9, k9, { mid: 1, wide: hw * 1.8 }); W9('PILLOW', zc + hv * 0.36, hv * 0.62, lin(0xf6f3ea)); W9(['SOFT', 'MEDIUM', 'FIRM'][(p.i + g9) % 3], zc - hv * 0.64, hv * 0.38, kc);
            } else {
              const rr = Math.min(it.r || 0.0025, it.h * 0.15, it.w * 0.15, it.d * 0.15);
              box(name, it.home != null ? 'paper' : it.mat || 'carton', xx, xx + it.w, ya, yb, z, z + it.h, rr, k, rr < 0.006 ? { seg: 1 } : undefined);
              // (the printed band across the front, 1.2 mm proud; a second, darker band on the tall ones)
              const pic = PRINTED.includes(goods) && it.w > 0.05 && it.h > 0.08, pi = pic9;
              if (it.home != null) { for (let t = 1; t < (it.up || 1); t++) if (z + (t + 1) * it.h <= z + hMax) { box(name, 'carton', xx + 0.0015, xx + it.w + 0.001, ya, yb, z + t * it.h, z + (t + 1) * it.h, rr, k, { seg: 1 }); FS.put(m, name, 'home', it.home, xx + 0.0025, xx + it.w, z + t * it.h + 0.001, z + (t + 1) * it.h - 0.001, yAt(0.004), sg, { fit: true, lift: 0.0009 }); } FS.put(m, name, 'home', it.home, xx + 0.001, xx + it.w - 0.001, z + 0.001, z + it.h - 0.001, yAt(0.004), sg, { fit: true, lift: 0.0009 }); }
              else if (pic) FS.put(m, name, 'pack', pi, xx + 0.0005, xx + it.w - 0.0005, z + 0.0005, z + it.h - 0.0005, yAt(0.004), sg, { fit: true, lift: 0.0009 + rr * 0.05 });
              else if (it.w > 0.05) box(name, 'carton', xx + 0.008, xx + it.w - 0.008, ...ys(0.0028, 0.004), z + it.h * (it.bandAt || 0.45), z + it.h * (it.bandAt || 0.45) + Math.min(0.1, it.h * (it.bandH || 0.22)), 0, kl, S);
              // (the rows behind: one block)
              if (it.deep && it.deep > it.d + 0.02) box(name, it.mat || 'carton', xx + 0.002, xx + it.w - 0.002, ...ys(0.006 + it.d, Math.min(dAv - 0.004, it.deep)), z, z + it.h * 0.98, 0.0025, k7, { seg: 1 });
            }
          });
          x += it.w + (it.gap || 0.006);
        } else if (goods === 'snacks') {
          const w = 0.14 + p.f * 0.04, h = Math.min(hMax, 0.2 + p.h * 0.06), d = 0.06, xx = x;
          if (x + w > gx1 - 0.006) break;
          for (let j = 0; j < Math.min(2, Math.floor((dAv - 0.01) / (d + 0.01))); j++) {
            // a pillow of foil with a crimped seal across its top and bottom
            const cy = yAt(0.006 + d / 2 + j * (d + 0.01)), sh = 0.012;
            put(xx, xx + w, cy - d / 2, cy + d / 2, z, z + h, k, () => m.as(name, 'foil', () => {
              // the bag's section: a lens, pinched flat into a 5 mm seal at the top and bottom
              const tt = 0.0025, side = [];
              for (let q = 0; q <= 8; q++) { const u = q / 8, zz = h / 2 - sh - u * (h - 2 * sh); side.push([zz, tt + (d / 2 - tt) * Math.pow(Math.sin(Math.PI * u), 0.35)]); }
              const prof = [[h / 2, tt], ...side, [-h / 2, tt], [-h / 2, -tt], ...side.slice().reverse().map(([zz, yy]) => [zz, -yy]), [h / 2, -tt]];
              sweepPath(m, [[xx, cy, z + h / 2], [xx + w, cy, z + h / 2]], prof, k, [0, 0, 1], { smooth: false, caps: [false, false] });
              // its ends: strips down the lens (a fan from the middle would leave slivers at the seals)
              const lv = [[h / 2, tt], ...side, [-h / 2, tt]];
              for (const [xe, nx] of [[xx, -1], [xx + w, 1]]) for (let q = 0; q + 1 < lv.length; q++) {
                const [za, ya] = lv[q], [zb, yb] = lv[q + 1], zc = z + h / 2;
                m.quad([xe, cy - ya, zc + za], [xe, cy - yb, zc + zb], [xe, cy + yb, zc + zb], [xe, cy + ya, zc + za], [nx, 0, 0], k);
              }
              if (!j) FS.lay(m, name, 'bag', p.i % 32, [xx + w / 2, cy, z + h / 2], sg < 0 ? [1, 0, 0] : [-1, 0, 0], w / 2, [0, 0, 1], h / 2 - sh, { nx: 8, lift: 0.0022, bend: (_, v) => tt + (d / 2 - tt) * Math.pow(Math.max(0, Math.sin((Math.PI * (v + 1)) / 2)), 0.35) });
            }, { joint: true }));
          }
          x += w + 0.006;
        } else if (goods === 'candy') {
          // the register's candy, each product one of: an open display box of bars standing on end
          // (its lid flap up behind them), a row of slim gum packs two deep, a lidded tub of hard
          // candy, a little bin of wrapped pieces
          // (each piece along the tray its own product: the flavors go round, so no two neighbors match)
          p.kind = ['tray', 'tray', 'gum', 'tub', 'bin'][Math.floor(R() * 5)];
          const fl = prods[0].d + i * 3, xx = x, S = { as: { sharp: true } }, ci = [2, 9, 8, 1, 11, 0, 7][fl % 7], kc = hexOf(FS.DRINKS[ci][0]), kA = kc, kB2 = hexOf(FS.DRINKS[ci][1]); // (ci: the fruit or the flash printed on it)
          if (p.kind === 'tray') {
            // (the bars face out in rows, the back row standing higher: a wrapper with its label and a
            // crimped end; the lid stands up behind them with the bar's name on it)
            const bw = 0.036, nb = 3 + (R() < 0.4 ? 1 : 0), w = nb * bw + 0.01, d = Math.min(dAv - 0.01, 0.1), [ya, yb] = ys(0.004, 0.004 + d);
            if (x + w > gx1 - 0.006 || hMax < 0.08 || d < 0.05) break;
            const hf = Math.min(hMax, 0.122), hb = Math.min(0.078, hf - 0.034), rows = d > 0.08 ? 3 : 2, step = 0.007;
            put(xx, xx + w, ya, yb, z, z + hf, kA, () => {
              box(name, 'carton', xx, xx + w, ya, yb, z, z + 0.012, 0, kA, S);
              // (each set in from the base's edges a millimeter or two: no edge shared with it)
              const yF0 = sg < 0 ? ya + 0.001 : yb - 0.005, yB0 = sg < 0 ? yb - 0.005 : ya + 0.001;
              box(name, 'carton', xx + 0.002, xx + w - 0.002, yF0, yF0 + 0.004, z + 0.012, z + 0.026, 0, kB2, S);
              box(name, 'carton', xx + 0.002, xx + w - 0.002, yB0, yB0 + 0.004, z + 0.012, z + hf, 0, kA, S);
              for (let j = 0; j < rows; j++) for (let q = 0; q < nb; q++) {
                const xa = xx + 0.005 + q * bw + 0.0015, xb = xa + bw - 0.003, dj = 0.012 + j * ((d - 0.026) / rows), zt = z + hb - (rows - 1 - j) * step - (j === 0 && q === nb - 1 ? 0.004 : 0);
                box(name, 'foil', xa, xb, ...ys(dj, dj + 0.011), z + 0.012, zt - 0.006, 0, kA, S);
                box(name, 'foil', xa + 0.001, xb - 0.001, ...ys(dj + 0.0035, dj + 0.0075), zt - 0.006, zt, 0, kB2, S);
                if (j === 0) FS.put(m, name, 'drink', ci, xa + 0.0005, xb - 0.0005, zt - 0.05, zt - 0.007, yAt(dj), sg, { fit: true });
              }
              const say = BARS[(fl * 5 + Math.floor(prods[0].w * 9973)) % BARS.length], yW = yAt(0.004 + d - 0.005);
              F.flatWords(m, name, 'paper', say, { o: [xx + w / 2, yW, z + (hb + hf) / 2 + 0.001], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, Math.min(0.022, (hf - hb) * 0.62), hexOf(FS.DRINKS[ci][2]), { mid: 1, wide: w - 0.02 });
            });
            x += w + 0.006;
          } else if (p.kind === 'gum') {
            const pw = 0.022, n = 3, w = n * pw, d = 0.018, h = Math.min(hMax, 0.075), rows = Math.max(1, Math.min(2, Math.floor((dAv - 0.008) / (d + 0.004))));
            if (x + w > gx1 - 0.006 || h < 0.05) break;
            for (let j = 0; j < rows; j++) for (let q = 0; q < n; q++) {
              const [ya, yb] = ys(0.004 + j * (d + 0.004), 0.004 + j * (d + 0.004) + d), a = xx + q * pw + 0.001;
              const hj = h - (rows - 1 - j) * 0.008; // (the back row a little taller, showing over the front)
              put(a, a + pw - 0.002, ya, yb, z, z + hj, k, () => { box(name, 'carton', a, a + pw - 0.002, ya, yb, z, z + hj, 0, q % 2 ? kA : kB2, S); FS.put(m, name, 'drink', q % 2 ? ci : [1, 2, 9, 4][ci % 4], a + 0.001, a + pw - 0.003, z + hj * 0.42, z + hj - 0.004, yAt(0.004 + j * (d + 0.004)), sg, { fit: true }); });
            }
            x += w + 0.008;
          } else if (p.kind === 'tub') {
            const r = Math.min(0.045, (dAv - 0.012) / 2), h = Math.min(hMax, 0.07 + p.h * 0.03);
            if (x + 2 * r + 0.006 > gx1 - 0.006 || r < 0.025 || h < 0.05) break;
            const c = [xx + r + 0.003, yAt(0.006 + r), z];
            put(xx, xx + 2 * r + 0.006, c[1] - r - 0.003, c[1] + r + 0.003, z, z + h, kA, () => {
              m.as(name, 'plastic', () => revolve(m, c, [0, 0, 1], [[0, r * 0.9], [h - 0.014, r]], 10, kc, SAT), SITS);
              FS.wrap(m, name, 'drink', ci, c, r * 0.985, z + 0.004, z + h - 0.018, [0, sg], 1.7, 3);
              m.as(name, 'plastic', () => revolve(m, [c[0], c[1], z + h - 0.014], [0, 0, 1], [[0, r + 0.003], [0.014, r + 0.003]], 10, kB2), { joint: true });
            });
            x += 2 * r + 0.012;
          } else {
            const w = 0.1 + p.f * 0.04, d = Math.min(dAv - 0.01, 0.12), h = Math.min(hMax - 0.02, 0.06 + p.h * 0.03), [ya, yb] = ys(0.004, 0.004 + d);
            if (x + w > gx1 - 0.006 || h < 0.04 || d < 0.06) break;
            // (the heap: a few wrapped pieces on top, each its own color; colors rolled at both levels)
            const kq = Array.from({ length: 9 }, () => lin(pick(CANDY, R)));
            put(xx, xx + w, ya, yb, z, z + h + 0.016, k, () => {
              box(name, 'plastic', xx, xx + w, ya, yb, z, z + h, 0, kc, S);
              FS.put(m, name, 'drink', ci, xx + w / 2 - h * 0.44, xx + w / 2 + h * 0.44, z + 0.002, z + h - 0.002, yAt(0.004), sg, { fit: true });
              const hs = Math.min(h - 0.006, (d - 0.016) * 1.1) / 2; // (its sides are printed too)
              for (const g of [-1, 1]) FS.side(m, name, 'drink', ci, (ya + yb) / 2 - hs * 0.8, (ya + yb) / 2 + hs * 0.8, z + h / 2 - hs, z + h / 2 + hs, g < 0 ? xx : xx + w, g, { fit: true });
              for (let q = 0; q < 9; q++) {
                const cx = xx + 0.02 + ((w - 0.04) * (q % 3)) / 2 + ((q * 5) % 3 - 1) * 0.003, cy = Math.min(ya, yb) + 0.018 + ((Math.abs(yb - ya) - 0.036) * Math.floor(q / 3)) / 2 + ((q * 7) % 4 - 1.5) * 0.003;
                box(name, 'foil', cx - 0.013, cx + 0.013, cy - 0.01, cy + 0.01, z + h, z + h + 0.01 + ((q * 5) % 4) * 0.002, 0, kq[q], S);
              }
            });
            x += w + 0.006;
          }
        } else if (goods === 'drinks' || goods === 'sundries') {
          // bottles: soft drinks and water (PET), or wine and spirits (glass) on wood and black
          const wine = goods === 'drinks' && liquor, big = !wine && goods === 'drinks' && hMax > 0.34 && p.f > 0.7;
          const r = goods === 'sundries' ? 0.024 : wine ? 0.038 : big ? 0.054 : 0.033, h = goods === 'sundries' ? Math.min(hMax, 0.15) : wine ? Math.min(hMax, 0.3) : big ? Math.min(hMax, 0.31) : Math.min(hMax, 0.21);
          if (x + 2 * r > gx1 - 0.006) break;
          const prof = wine ? [[0, r * 0.98], [h * 0.62, r], [h * 0.72, r * 0.55], [h * 0.76, r * 0.36], [h, r * 0.34]] : [[0, r * 0.97], [h * 0.66, r], [h * 0.84, r * 0.45], [h, r * 0.42]];
          const c = [x + r, yAt(0.006 + r), z], sun = goods === 'sundries', kd = sun ? k : lin(lab(p)[3]), kc = sun ? lin(0xf4f4f0) : lin(lab(p)[4]);
          put(x, x + 2 * r, c[1] - r, c[1] + r, z, z + h, kd, () => {
            m.as(name, wine ? 'glass' : 'plastic', () => revolve(m, c, [0, 0, 1], prof, 8, kd, [false, false]), SITS);
            // (its label round the front, its cap or the foil over a wine's neck)
            FS.wrap(m, name, sun ? 'pack' : 'drink', sun ? p.i : p.d, c, r, z + h * (wine ? 0.16 : 0.13), z + h * (wine ? 0.5 : 0.62), [0, sg], 2.36, 3);
            const rc = r * (wine ? 0.4 : 0.47), z1 = z + h, hc = wine ? h * 0.13 : 0.014;
            m.as(name, 'plastic', () => revolve(m, [c[0], c[1], z1 - hc], [0, 0, 1], [[0, rc], [hc + 0.0008, rc * 0.96]], 6, kc), { joint: true });
          });
          x += 2 * r + 0.006;
        } else if (goods === 'cans') {
          const r = 0.033, h = 0.122, tiers = Math.max(1, Math.min(2, Math.floor((hMax + 0.001) / (h + 0.001))));
          if (x + 2 * r > gx1 - 0.006) break;
          for (let t = 0; t < tiers; t++) { const c = [x + r, yAt(0.006 + r), z + t * h]; const kf = hexOf(lab(p)[0]); put(x, x + 2 * r, c[1] - r, c[1] + r, c[2], c[2] + h, kf, () => { m.as(name, 'aluminum', () => revolve(m, c, [0, 0, 1], [[0, r * 0.97], [h - 0.01, r], [h, r * 0.84]], 8, kf, SAT), SITS); FS.wrap(m, name, 'drink', p.d, c, r, c[2] + 0.009, c[2] + h - 0.011, [0, sg], 2.36, 3); }); }
          x += 2 * r + 0.004;
        } else if (goods === 'bread') {
          // loaves side by side across the shelf, a rounded crust each
          const w = 0.2 + R() * 0.1, h = Math.min(hMax, 0.08 + R() * 0.05), d = Math.min(dAv - 0.012, 0.11 + R() * 0.05), kb = lin(pick(CRUST, R)), xx = x;
          if (x + w > gx1 - 0.006 || h < 0.05) break;
          put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kb, () => box(name, 'food', xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, h * 0.45, kb));
          x += w + 0.012;
        } else if (goods === 'games') {
          // a games section (VENUE_FIXTURES_PLAN.md 3b): board-game boxes on edge, a stack of them
          // lying flat, a run of rulebooks
          const t = R(), xx = x, S = { as: { sharp: true } }, kg = lin(pick(GAME, R));
          if (t < 0.45 && hMax >= 0.22) {
            const w = 0.06 + R() * 0.04, h = Math.min(hMax - 0.004, 0.27 + R() * 0.03), d = Math.min(dAv - 0.01, 0.27);
            if (x + w > gx1 - 0.006) break;
            put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kg, () => box(name, 'carton', xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, 0, kg, S));
            x += w + 0.003;
          } else if (t < 0.7) {
            const w = Math.min(0.3, 0.24 + R() * 0.06), d = Math.min(dAv - 0.01, w), n = 2 + Math.floor(R() * 3);
            if (x + w > gx1 - 0.006) break;
            let zz = z;
            for (let q = 0; q < n; q++) {
              const hh = 0.05 + R() * 0.04, kq = lin(pick(GAME, R)), ins = q * 0.004, z0 = zz;
              if (zz + hh > z + hMax - 0.004) break;
              put(xx + ins, xx + w - ins, ...ys(0.006, 0.006 + d), z0, z0 + hh, kq, () => box(name, 'carton', xx + ins, xx + w - ins, ...ys(0.006, 0.006 + d - ins), z0, z0 + hh, 0, kq, S));
              zz += hh;
            }
            x += w + 0.01;
          } else {
            const n = 3 + Math.floor(R() * 4);
            for (let q = 0; q < n; q++) {
              const w = 0.018 + R() * 0.02, h = Math.min(hMax - 0.004, 0.27 + R() * 0.02), d = Math.min(dAv - 0.01, 0.21), kb = lin(pick(GAME, R)), xb = x;
              if (x + w > gx1 - 0.006) break;
              put(xb, xb + w, ...ys(0.006, 0.006 + d), z, z + h, kb, () => box(name, 'paper', xb, xb + w, ...ys(0.006, 0.006 + d), z, z + h, 0, kb, S));
              x += w + 0.0015;
            }
            x += 0.008;
          }
        } else if (goods === 'books') {
          const w = 0.016 + R() * 0.03, h = Math.min(hMax, 0.17 + R() * 0.09), d = Math.min(dAv - 0.01, 0.15 + R() * 0.05), id = F.prints.pick(o.pool || 'all', R()), pr = o.pool ? 1 : 0, kb = F.prints.color(id, pr), xx = x;
          if (x + w > gx1 - 0.006) break;
          put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kb, () => { box(name, 'paper', xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, 0, kb, { as: { sharp: true } }); F.prints.spine(m, name, id, xx, xx + w, z, z + h, yAt(0.006), sg, pr); });
          x += w + 0.0015;
        } else if (goods === 'dairy') {
          // gable-top cartons (the first product) and yogurt cups (the second)
          if (p === prods[0]) {
            const w = 0.07, hb = Math.min(hMax - 0.045, p.h > 0.8 ? 0.19 : 0.12), rh = 0.03, xx = x, km = hexOf(FS.DRINKS[13 + (p.d % 2)][1]);
            if (x + w > gx1 - 0.006 || hb < 0.06) break;
            for (let j = 0; j < Math.min(3, Math.floor((dAv - 0.006) / (w + 0.004))); j++) {
              const [ya, yb] = ys(0.004 + j * (w + 0.004), 0.004 + j * (w + 0.004) + w);
              put(xx, xx + w, ya, yb, z, z + hb + rh + 0.012, km, () => m.as(name, 'carton', () => {
                gable(xx, xx + w, ya, yb, z, z + hb, rh, km);
                rbox(m, [xx + w / 2, (ya + yb) / 2, z + hb + rh + 0.004], [1, 0, 0], w / 2, [0, 1, 0], 0.0025, [0, 0, 1], 0.008, 0, km);
              }, { joint: true, sharp: true }));
              if (hi && !j) FS.put(m, name, 'drink', 13 + (p.d % 2), xx + 0.0005, xx + w - 0.0005, z + 0.004, z + hb - 0.002, yAt(0.004), sg, { fit: true });
            }
            x += w + 0.004;
          } else {
            const r = 0.032, h = Math.min(hMax, 0.08), xx = x;
            if (x + 2 * r > gx1 - 0.006) break;
            for (let j = 0; j < Math.min(2, Math.floor((dAv - 0.006) / (2 * r + 0.004))); j++) {
              const c = [xx + r, yAt(0.006 + r + j * (2 * r + 0.004)), z];
              put(xx, xx + 2 * r, c[1] - r, c[1] + r, z, z + h, k, () => m.as(name, 'plastic', () => revolve(m, c, [0, 0, 1], [[0, r * 0.8], [h - 0.005, r * 0.98], [h, r]], 8, k, SAT), SITS));
              if (hi && !j) FS.wrap(m, name, 'drink', [9, 11, 8, 2, 1][p.d % 5], c, r * 0.95, z + 0.018, z + h - 0.01, [0, sg], 2.36, 3);
            }
            x += 2 * r + 0.004;
          }
        } else if (goods === 'frozen') {
          // boxes standing face out, stacks of flat boxes (both the first product, a few facings of
          // each before the next) and pint tubs two high (the second), every one with its print
          const fi = FROZEN[(p.i + Math.floor(i / 3) * 5) % FROZEN.length], kf = lin(FS.packHex(fi));
          if (p === prods[0] && hMax > 0.2 && Math.floor(i / 3) % 2 === (p.f > 0.75 ? 0 : 1)) {
            const w = 0.14 + p.w * 0.2, h = Math.min(hMax - 0.01, w * 1.36), dn = 0.045, nd = Math.max(1, Math.min(3, Math.floor((dAv - 0.008) / (dn + 0.003)))), xx = x;
            if (x + w > gx1 - 0.006) break;
            for (let j = 0; j < nd; j++) {
              const [ya, yb] = ys(0.004 + j * (dn + 0.003), 0.004 + j * (dn + 0.003) + dn);
              put(xx, xx + w, ya, yb, z, z + h, kf, () => {
                box(name, 'carton', xx, xx + w, ya, yb, z, z + h, 0, kf, { as: { sharp: true } });
                if (!j) FS.put(m, name, 'pack', fi, xx + 0.0005, xx + w - 0.0005, z + 0.0005, z + h - 0.0005, yAt(0.004), sg, { fit: true });
              });
            }
            x += w + 0.006;
          } else if (p === prods[0]) {
            const k = kf, w = 0.16 + p.f * 0.06, d = Math.min(dAv - 0.01, 0.22), hh = 0.035 + p.w * 0.1, xx = x, say = FROZEN_SAYS[(p.i + Math.floor(i / 3)) % FROZEN_SAYS.length], ink = lin(FROZEN_INK(FS.packHex(fi)));
            if (x + w > gx1 - 0.006) break;
            const [ya, yb] = ys(0.004, 0.004 + d);
            for (let q = 0; q < 5 && (q + 1) * hh <= hMax; q++) {
              const ins = q * 0.003, z0 = z + q * hh;
              put(xx, xx + w, ya, yb, z0, z0 + hh, k, () => {
                box(name, 'carton', xx + ins, xx + w - ins, ya + ins, yb - ins, z0, z0 + hh, 0, k, { as: { sharp: true } });
                F.flatWords(m, name, 'paper', say, { o: [xx + w / 2, yAt(0.004 + ins), z0 + hh / 2], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, hh * 0.5, ink, { mid: 1, wide: w - 0.03 });
              });
            }
            x += w + 0.006;
          } else {
            const ti = [9, 5, 6, 11, 4, 8][(p.i + Math.floor(i / 4)) % 6], kt = hexOf(FS.DRINKS[ti][0]), r = 0.047, h = 0.1, xx = x, tiers = Math.max(1, Math.min(2, Math.floor(hMax / (h + 0.001))));
            if (x + 2 * r > gx1 - 0.006) break;
            for (let j = 0; j < Math.min(2, Math.floor((dAv - 0.006) / (2 * r + 0.004))); j++) for (let t = 0; t < tiers; t++) {
              const c = [xx + r, yAt(0.006 + r + j * (2 * r + 0.004)), z + t * h];
              put(xx, xx + 2 * r, c[1] - r, c[1] + r, c[2], c[2] + h, k, () => m.as(name, 'carton', () => revolve(m, c, [0, 0, 1], [[0, r * 0.84], [h - 0.012, r * 0.97], [h - 0.012, r], [h, r]], 8, kt, SAT), SITS));
              if (hi && !j) FS.wrap(m, name, 'drink', ti, [c[0], c[1], c[2]], r * 0.965, c[2] + 0.006, c[2] + h - 0.016, [0, sg], 2.2, 4);
            }
            x += 2 * r + 0.004;
          }
        } else if (goods === 'prepared') {
          // rice balls in their wrappers (a rounded triangle, the first product) and sandwich wedges
          // (the second), standing in rows from the front
          const onigiri = p === prods[0], bw = onigiri ? 0.09 : 0.12, th = onigiri ? 0.04 : 0.06, ht = Math.min(hMax, onigiri ? 0.085 : 0.12), xx = x;
          if (x + bw > gx1 - 0.006) break;
          const cr = onigiri ? 0.016 : 0.008, prof = [], kp = lin(onigiri ? 0xf2f0ea : 0xe6cf9a); // (a white wrapper; bread through the film)
          // the triangle's corners (z up, x across), each cut by a short chamfer pair
          const tri = [[ht, bw / 2], [0, 0], [0, bw]];
          tri.forEach((c, ci) => { const a = tri[(ci + 2) % 3], b = tri[(ci + 1) % 3], toA = [a[0] - c[0], a[1] - c[1]], toB = [b[0] - c[0], b[1] - c[1]], la = Math.hypot(...toA), lb = Math.hypot(...toB); prof.push([c[0] + (toA[0] / la) * cr, c[1] + (toA[1] / la) * cr], [c[0] + (toB[0] / lb) * cr, c[1] + (toB[1] / lb) * cr]); });
          // (a flat-shaded sweep faces the way its profile winds: counter-clockwise, or it is inside out)
          if (prof.reduce((a, q, i) => { const r = prof[(i + 1) % prof.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) < 0) prof.reverse();
          for (let j = 0; j < Math.min(3, Math.floor((dAv - 0.006) / (th + 0.006))); j++) {
            const [ya, yb] = ys(0.006 + j * (th + 0.006), 0.006 + j * (th + 0.006) + th);
            put(xx, xx + bw, ya, yb, z, z + ht, kp, () => m.as(name, onigiri ? 'foil' : 'plastic', () => sweepPath(m, [[xx + bw / 2, ya, z + ht / 3], [xx + bw / 2, yb, z + ht / 3]], prof.map(([zz, xq]) => [zz - ht / 3, xq - bw / 2]), kp, [0, 0, 1], { smooth: false }), { joint: true }));
            // (on the front one: seaweed and a flavor flash on a rice ball, the filling's layers and a price sticker on a sandwich)
            if (hi && !j) { const yf = yAt(0.0045), nf = [0, Math.sign(yAt(0) - yAt(1)), 0], g = Math.abs(Math.floor(xx / 0.29) + Math.round(z * 7)) % 5, face = (za, zb, ins, kk, l = 0) => { const wa = (za * bw) / 2 / ht + ins, wb = (zb * bw) / 2 / ht + ins, y = yf + nf[1] * l * 0.001; if (wa < bw / 2 - 0.004 && wb < bw / 2) m.as(name, 'paper', () => m.quad([xx + wa, y, z + za], [xx + bw - wa, y, z + za], [xx + bw - wb, y, z + zb], [xx + wb, y, z + zb], nf, kk), SITS); };
              if (onigiri) { face(0.004, ht * 0.5, 0.02, lin(0x1e2a22)); face(ht * 0.55, ht * 0.75, 0.004, lin([0xd8462e, 0xf09040, 0x3a8a4a, 0x3a6ab0, 0xd8a83a][g])); }
              else { face(ht * 0.14, ht * 0.24, 0.006, lin(0x5a9a3a)); face(ht * 0.27, ht * 0.4, 0.006, lin([0xe8a0a0, 0xf6e27a, 0xc8482e, 0xf4efe0, 0xb87850][g])); face(ht * 0.55, ht * 0.74, 0.008, lin([0xc8382e, 0x2f6a9a, 0x3a7a4a, 0xf4f0e6, 0xd8982a][g])); } }
          }
          x += bw + 0.006;
        } else break;
      }
      run.close();
    }
      // a gable-top carton, one closed solid: the box xa..xb, ya..yb from z0 to zb, a ridge along x
      // at zb + rh
      function gable(xa, xb, ya, yb, z0, zb, rh, k) {
        const ym = (ya + yb) / 2, A = [xa, ya, zb], B = [xb, ya, zb], C = [xb, yb, zb], D = [xa, yb, zb], Ra = [xa, ym, zb + rh], Rb = [xb, ym, zb + rh];
        const A0 = [xa, ya, z0], B0 = [xb, ya, z0], C0 = [xb, yb, z0], D0 = [xa, yb, z0];
        const nl = K.unit([0, -rh, (yb - ya) / 2]), nr = K.unit([0, rh, (yb - ya) / 2]);
        m.quad(A0, B0, C0, D0, [0, 0, -1], k);
        m.quad(A0, B0, B, A, [0, -1, 0], k);
        m.quad(B0, C0, C, B, [1, 0, 0], k);
        m.quad(C0, D0, D, C, [0, 1, 0], k);
        m.quad(D0, A0, A, D, [-1, 0, 0], k);
        m.quad(A, B, Rb, Ra, nl, k);
        m.quad(D, C, Rb, Ra, nr, k);
        m.tri(A, D, Ra, [-1, 0, 0], k);
        m.tri(B, C, Rb, [1, 0, 0], k);
      }
    // (the packages that belong in a freezer: fruit, fish, pasta, cookie dough)
    const FROZEN = [2, 7, 10, 22, 18, 23, 26, 6, 34, 39, 42, 54, 50, 55, 58];
    function flat(name, gx0, gx1, gy0, gy1, z, hMax, goods) {
      const run = runOf(name), R = run.R;
      const bread = goods === 'bread';
      const books = goods === 'books', frozen = goods === 'frozen', w = books ? 0.15 : frozen ? 0.2 : 0.18 + R() * 0.1, d = books ? 0.22 : frozen ? 0.16 : 0.12 + R() * 0.06;
      const cols = Math.max(1, Math.floor((gx1 - gx0 - 0.03) / (w + 0.02))), rows = Math.max(1, Math.floor((gy1 - gy0 - 0.03) / (d + 0.02)));
      const sx = (gx1 - gx0 - cols * w) / (cols + 1), sy = (gy1 - gy0 - rows * d) / (rows + 1);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const bx0 = gx0 + sx + c * (w + sx), by0 = gy0 + sy + r * (d + sy), k0 = pick(books ? SPINE : bread ? CRUST : PACK, R), pk = goods === 'packaged' ? F.screens.AISLE.packaged[(PACK.indexOf(k0) + c * 3 + r) % F.screens.AISLE.packaged.length] + 16 * ((c + r * 2) % 4) : frozen ? FROZEN[(PACK.indexOf(k0) + c * 7 + r * 3) % FROZEN.length] : -1, k = lin(pk >= 0 ? F.screens.packHex(pk) : k0);
        let zz = z;
        const nStack = bread ? 1 : books ? 3 + Math.floor(R() * 5) : frozen ? 2 + Math.floor(R() * 4) : 1 + Math.floor(R() * 3);
        for (let q = 0; q < nStack; q++) {
          const hh = books ? 0.016 + R() * 0.014 : bread ? 0.08 + R() * 0.04 : goods === 'packaged' ? 0.1 + R() * 0.08 : frozen ? 0.04 + R() * 0.03 : 0.05 + R() * 0.03, id = books ? F.prints.pick('all', R()) : -1, kb = books ? F.prints.color(id) : k;
          if (zz + hh > z + hMax) break;
          // (stacked boxes a little smaller up the stack, so no two faces share a plane)
          const ins = q * 0.004, z0 = zz;
          run.put(bx0, bx0 + w, by0, by0 + d, z0, z0 + hh, kb, () => (bread && hi ? (() => { // (a loaf: round over the top, drawn in at its ends, three cuts opened pale)
              const xm = bx0 + w / 2, ym = by0 + d / 2, at = (p, v, e) => { const r = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(p), 2.8)), 0.45), an = Math.PI * v; const cs = Math.cos(an), sn = Math.sin(an); return [xm + p * (w / 2 - 0.001), ym - Math.sign(cs) * Math.pow(Math.abs(cs), 0.8) * (d / 2 - 0.004 + e) * (0.35 + 0.65 * r), z0 + 0.0004 + Math.pow(Math.max(0, sn), 0.8) * (hh - 0.0009 + e) * (0.3 + 0.7 * r)]; };
              F.sheet(m, hi, name, 'food', (u, v) => at(-Math.cos(Math.PI * u) * 0.985, v, 0), kb, { nu: 8, nv: 7, t: 0.003 }); for (let i = 0; i < 3; i++) { const p = -0.45 + 0.45 * i; F.sheet(m, hi, name, 'food', (u, v) => at(p + (u - 0.5) * 0.13 * Math.sin(Math.PI * (0.12 + 0.76 * v)) + (v - 0.5) * 0.3, 0.26 + 0.48 * v, 0.0015), kb.map((q) => Math.min(1, q * 1.5 + 0.05)), { nu: 1, nv: 4, t: 0.0042 }); }
            })() : bread ? box(name, 'food', bx0, bx0 + w, by0, by0 + d, z0, z0 + hh, hh * 0.45, kb) : box(name, books ? 'paper' : 'carton', bx0 + ins, bx0 + w - ins, by0 + ins, by0 + d - ins, z0, z0 + hh, 0, kb, { as: { sharp: true } })));
          if (books && hi) { F.prints.lying(m, name, id, bx0 + ins, bx0 + w - ins, z0, z0 + hh, by0 + ins); F.prints.flat(m, name, id, bx0 + ins, bx0 + w - ins, by0 + ins, by0 + d - ins, z0 + hh); }
          if (hi && pk >= 0) F.screens.put(m, name, 'pack', pk, bx0 + ins + 0.0005, bx0 + w - ins - 0.0005, z0 + 0.0005, z0 + hh - 0.0005, by0 + ins, -1, { fit: true });
          if (hi && frozen && (q === nStack - 1 || zz + hh > z + hMax - 0.03)) F.screens.lay(m, name, 'pack', pk, [bx0 + w / 2, by0 + d / 2, z0 + hh], [1, 0, 0], w / 2 - ins - 0.0005, [0, 1, 0], d / 2 - ins - 0.0005, { fit: true });
          if (hi && goods === 'gifts') { // (a ribbon round it both ways, a bow on the one on top)
            const kr = lin([0xf4f0e8, 0xc83a44, 0xe0b040, 0x2e4a3a, 0x6a3a7a][(c * 2 + r + q) % 5]), a = bx0 + ins, b = bx0 + w - ins, e = by0 + ins, f = by0 + d - ins, xm = a + (b - a) * 0.36, ym = (e + f) / 2, rb = (p, q2, r2, s2, z1) => box(name, 'gloss', p, q2, r2, s2, z0 + 0.0004, z1, 0, kr, { as: { sharp: true } }); rb(xm - 0.009, xm + 0.009, e - 0.0021, f + 0.0021, z0 + hh + 0.0024); rb(a - 0.0021, b + 0.0021, ym - 0.009, ym + 0.009, z0 + hh + 0.0019);
            if (q === nStack - 1 || zz + hh * 1.6 > z + hMax) for (const g of [-1, 1]) m.as(name, 'gloss', () => K.torus(m, [xm + g * 0.019, ym, z0 + hh + 0.0065], K.unit([0.1 * g, 0.5, 1]), 0.0145, 0.0052, 12, 5, kr), { joint: true }); }
          zz += hh;
        }
      }
      run.close();
    }
    return { stock, flat };
  }
  // what a header sign over a run of goods says, by the goods: a pair of thin rules and the word between,
  // said again along a long run. y: the sign's face, sg: the way out (-1 toward -y)
  const SAYS = { packaged: ['GROCERY', 'PANTRY', 'DRY GOODS', 'EVERYDAY FOODS'], snacks: ['SNACKS', 'CHIPS AND SNACKS'], drinks: ['COLD DRINKS', 'DRINKS', 'BEVERAGES'], wine: ['WINE AND SPIRITS', 'FINE WINES', 'SPIRITS'], cans: ['COLD CANS', 'BEER AND SODA'], sundries: ['HEALTH AND BEAUTY', 'PERSONAL CARE', 'SOAP AND BATH', 'HAIR CARE', 'VITAMINS', 'FIRST AID', 'SKIN CARE'], books: ['BOOKS', 'NEW AND USED', 'STAFF PICKS'], games: ['GAMES'], magazines: ['MAGAZINES'], gifts: ['GIFTS'], bread: ['BAKERY'], dairy: ['DAIRY', 'MILK AND DAIRY'], frozen: ['FROZEN FOODS', 'FROZEN'], prepared: ['READY TO EAT', 'FRESH MEALS'], kegs: ['KEGS'], cleaning: ['CLEANING'], pet: ['PET FOOD'], toys: ['TOYS'], electronics: ['ELECTRONICS'], hardware: ['HARDWARE'], curios: ['CURIOS'], linens: ['BEDDING', 'SHEETS AND PILLOWS', 'BED AND BATH'], housewares: ['HOUSEWARES', 'KITCHEN'], paper: ['PAPER GOODS'], cereal: ['CEREAL'], canned: ['CANNED GOODS'], pasta: ['PASTA AND SAUCE'], baking: ['BAKING'] };
  F.headSay = (m, goods, seed, x0, x1, z0, z1, y, sg, hex, mat = 'gloss') => {
    const L = SAYS[goods]; if (!L) return;
    const say = L[(seed >>> 0) % L.length], k = lin(((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11 > 165 ? 0x26282c : 0xfafaf4), h = z1 - z0, n = Math.max(1, Math.floor((x1 - x0) / 3.2)), w = (x1 - x0) / n, zc = (z0 + z1) / 2;
    for (let i = 0; i < n; i++) {
      const c = x0 + (i + 0.5) * w, t = F.flatWords(m, 'header.words', mat, say, { o: [c, y, zc], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, h * 0.5, k, { mid: 1, wide: w * 0.8, d: 0.001 }), e = t.w / 2 + 0.06;
      if (w / 2 - e > 0.16) m.as('header.words', mat, () => { for (const j of [-1, 1]) { const a9 = c + (j < 0 ? -w / 2 + 0.05 : e), b9 = c + (j < 0 ? -e : w / 2 - 0.05), nq = Math.ceil((b9 - a9) / 0.5); for (let g = 0; g < nq; g++) { const a = a9 + ((b9 - a9) * g) / nq, b = a9 + ((b9 - a9) * (g + 1)) / nq, yy = y + sg * 0.001, q = [[a, yy, zc - 0.005], [b, yy, zc - 0.005], [b, yy, zc + 0.005], [a, yy, zc + 0.005]]; const p = sg < 0 ? q : [q[1], q[0], q[3], q[2]]; m.quad(p[0], p[1], p[2], p[3], [0, sg, 0], k); } } }, { solid: false, joint: true, sharp: true });
    }
  };
  F.stocker = stocker;

  function buildShelving(s, lod, m) {
    const hi = lod === 0;
    const box = boxer(m, hi);
    const R = F.rng(s.colors.stock || 1);
    const wood = s.frame === 'wood';
    const st = stocker(m, hi, box, { seed: s.colors.stock, liquor: wood || s.frame === 'black' });
    const fMat = wood ? s.species : 'powder', kF = lin(s.colors.frame);
    const g = (dir) => (wood ? { grain: dir } : {});
    const mod = s.module === '120' ? 1.2 : 0.9, n = nBays(s), W = mod * n, x0 = -W / 2, x1 = W / 2;
    const H = s.height;
    const shelves = [], probes = []; // (shelves: each stocked level, for restocking; not free tops)
    // ---- gondolas: wall (one face, the spine at the back), island (two faces), end cap (one bay)
    function gondola() {
      const island = s.kind === 'island', Df = s.depth, sp = 0.05, total = island ? 2 * Df + sp : Df + sp;
      const ys = island ? 0 : total / 2 - sp / 2, baseH = 0.13, faces = island ? [-1, 1] : [-1];
      const nS = Math.max(3, Math.round((H - baseH) / pitchOf(s.goods))), pitch = (H - baseH) / nS;
      const bx = (i) => x0 + i * mod;
      const ph = 0.0125; // (the upright's half width)
      const pc = (i) => Math.min(x1 - ph, Math.max(x0 + ph, bx(i)));
      for (let i = 0; i <= n; i++) box('post.' + i, fMat, pc(i) - ph, pc(i) + ph, ys - sp / 2, ys + sp / 2, 0, H, 0.002, kF, g([0, 0, 1]));
      // the back: between the uprights, floor to top
      const backMat = s.back === 'pegboard' ? 'pegboard' : s.back === 'slatwall' ? 'slatwall' : fMat, kBack = s.back === 'slatwall' ? lin(s.colors.back) : kF;
      for (let i = 0; i < n; i++) box('back.' + i, backMat, pc(i) + ph, pc(i + 1) - ph, ys - 0.006, ys + 0.006, 0, H, 0, kBack, Object.assign({ as: { sharp: true } }, s.back === 'solid' ? g([0, 0, 1]) : {}));
      if (s.topper === 'header') box('header', 'gloss', x0, x1, ys - 0.008, ys + 0.008, H, H + 0.2, 0.003, lin(s.colors.header));
      if (hi && s.topper === 'header') for (const sg of s.kind === 'island' ? [-1, 1] : [-1]) F.headSay(m, ((g) => (g === 'drinks' && (wood || s.frame === 'black') ? 'wine' : g))((sg > 0 && s.goodsB) || s.goods), s.colors.stock + (s.say | 0) * 2 + (sg > 0 ? 1 : 0), x0, x1, H, H + 0.2, ys + sg * 0.008, sg, s.colors.header);
      if (s.ends === 'panel') for (const [a, b, j] of [[x0 - 0.018, x0, 0], [x1, x1 + 0.018, 1]]) box('end.' + j, fMat, a, b, -total / 2, total / 2, 0, H, 0.003, kF, g([0, 0, 1]));
      for (const sg of faces) {
        const yP = ys + (sg * sp) / 2, fy = (d) => yP + sg * d; // (d: out from the upright's face)
        const yr = (a, b) => [Math.min(fy(a), fy(b)), Math.max(fy(a), fy(b))];
        const tag = island ? (sg < 0 ? '.f' : '.b') : '';
        // the base: a kick plate along the front, legs at the uprights, the deck on them
        box('kick' + tag, fMat, x0, x1, ...yr(Df - 0.018, Df), 0, baseH - 0.02, 0.002, kF);
        for (let i = 0; i <= n; i++) box('kick.leg' + tag + '.' + i, fMat, pc(i) - 0.01, pc(i) + 0.01, ...yr(0, Df - 0.018), 0, baseH - 0.02, 0.002, kF);
        // levels: the deck (0) and the shelves above it, shallower toward the top
        for (let k = 0; k < nS; k++) {
          const zt = baseH + k * pitch, dk = k === 0 ? Df : Df - (k > nS / 2 ? 0.06 : 0.02), hMax = pitch - 0.02 - 0.02 - (k === nS - 1 ? -0.02 : 0);
          for (let i = 0; i < n; i++) {
            const a0 = bx(i) + 0.002, a1 = bx(i + 1) - 0.002, nm = (k === 0 ? 'deck' : 'shelf.' + k) + tag + '.' + i;
            box(nm, fMat, a0, a1, ...yr(0, dk), zt - 0.02, zt, 0.002, kF, g([1, 0, 0]));
            if (k > 0 && hi) for (const [c0, c1] of [[a0 + 0.003, a0 + 0.007], [a1 - 0.007, a1 - 0.003]]) box('bracket' + tag, fMat, c0, c1, ...yr(0, dk * 0.7), zt - 0.07, zt - 0.02, 0, kF, { as: { sharp: true } });
            if (s.strip !== 'none') box('strip' + tag, 'plastic', a0 + 0.003, a1 - 0.003, ...yr(dk, dk + 0.006), zt - 0.036, zt + 0.004, 0.0015, lin(s.colors.strip));
            st.stock('goods' + tag + '.' + k + '.' + i, a0 + 0.008, a1 - 0.008, fy(dk), yP, zt, hMax, sg, sg > 0 && s.goodsB ? s.goodsB : s.goods); // (s.goodsB: an island's back face its own goods, a grocery aisle's two sides each the aisle's category; set by the recipe, never rolled)
            const [sy0, sy1] = yr(0.03, dk - 0.03);
            shelves.push({ rect: [a0 + 0.03, sy0, a1 - 0.03, sy1], z: zt });
          }
        }
      }
      probes.push({ name: 'height', x: pc(0), y: ys, range: s.goods === 'books' || s.goods === 'games' ? [1.35, 3.1] : s.topper === 'header' ? [1.55, 2.4] : [1.35, 2.2] });
      probes.push({ name: 'shelf depth', size: 'depth', value: s.depth, range: [0.35, 0.55] });
      return { clearance: { front: 0.9, back: island ? 0.9 : 0, side: 0 } };
    }
    // ---- stairs: the magazine rack (tiers with lips, magazines leaning back, a back board) and the
    // stepped display (deep wood treads, stock on each)
    function stairs() {
      const mag = s.kind === 'magazine', D = s.depth, t = 0.018;
      const nt = mag ? (D < 0.34 ? 2 : 3) : D < 0.75 ? 3 : 4, bb = mag ? 0.02 : 0;
      const zb = H * (mag ? 0.42 : 0.3), zTop = mag ? H - 0.24 : H, rise = (zTop - zb) / (nt - 1), td = (D - bb) / nt;
      const tMat = mag ? fMat : s.species, kT = mag ? kF : kF;
      const zt = (j) => zb + j * rise, y0 = (j) => -D / 2 + j * td, y1 = (j) => (j === nt - 1 ? D / 2 - bb : y0(j + 1));
      for (let j = 0; j < nt; j++) {
        // the block under tread j (its front is the riser) and the tread on it
        box('step.' + j, fMat, x0, x1, y0(j), D / 2, j ? zt(j - 1) - t : 0, zt(j) - t, 0.002, kF, g([1, 0, 0]));
        box('tread.' + j, tMat, x0, x1, y0(j), y1(j), zt(j) - t, zt(j), 0.003, kT, g([1, 0, 0]));
        shelves.push({ rect: [x0 + 0.03, y0(j) + 0.03, x1 - 0.03, y1(j) - 0.03], z: zt(j) });
        if (!mag && hi) { // (a framed panel in the riser, a bead under the tread, a card for each stack)
          const za = j ? zt(j - 1) + 0.0005 : 0.07, zb2 = zt(j) - t - 0.004, yf = y0(j), np = Math.max(1, Math.round(W / 0.62)), pw = (W - 0.03) / np, kd = kF.map((v) => v * 0.8); if (zb2 - za > 0.09) for (let i = 0; i < np; i++) { const a = x0 + 0.015 + i * pw + 0.02, b = a + pw - 0.04, u = za + 0.02, v = zb2 - 0.02; for (const [p, q, r, z] of [[a, b, u, u + 0.018], [a, b, v - 0.018, v], [a, a + 0.018, u + 0.0175, v - 0.0175], [b - 0.018, b, u + 0.0175, v - 0.0175]]) box('step.' + j, fMat, p, q, yf - 0.0055, yf + 0.0005, r, z, 0.0015, kd, g(q - p > z - r ? [1, 0, 0] : [0, 0, 1])); }
          m.as('tread.' + j, tMat, () => K.sweepPath(m, Array.from({ length: Math.ceil(W / 0.3) + 1 }, (_, i) => [x0 + 0.0005 + ((W - 0.001) * i) / Math.ceil(W / 0.3), yf - 0.002, zt(j) - t - 0.003]), K.circle(0.0058, 8), kd, [0, 0, 1]), { joint: true }); const nc = Math.max(2, Math.round(W / 0.3)); for (let i = 0; i < nc; i++) { const x = x0 + ((i + 0.5) * W) / nc; box('card.' + j, 'brass', x - 0.031, x + 0.031, yf - 0.0045, yf + 0.0005, zt(j) - t + 0.0005, zt(j) + 0.021, 0, lin(0xb8924a), { as: { sharp: true } }); box('card.' + j, 'paper', x - 0.027, x + 0.027, yf - 0.0065, yf - 0.004, zt(j) - t + 0.0035, zt(j) + 0.018, 0, lin(0xf6f0e0), { as: { sharp: true } }); box('card.' + j, 'paper', x - 0.021, x + 0.006 + 0.004 * (i % 4), yf - 0.0085, yf - 0.006, zt(j) + 0.001, zt(j) + 0.0065, 0, lin(0x2a2c30), { as: { sharp: true } }); }
          if (!j) box('step.0', fMat, x0 + 0.0005, x1 - 0.0005, yf - 0.009, yf + 0.0005, 0, 0.066, 0.002, kd, g([1, 0, 0])); }
        if (mag) {
          box('lip.' + j, 'glass', x0, x1, y0(j), y0(j) + 0.008, zt(j), zt(j) + 0.05, 0, lin(0xd8e8e8), { as: { sharp: true } });
          // magazines leaning back on the riser (or the back board) behind the tread
          const a = 0.2, th = 0.006, hm = Math.min(0.28, j === nt - 1 ? (H - zt(j)) / Math.cos(0.2) + 0.006 : (rise + 0.035) / Math.cos(0.2)), yb = y1(j) + 0.0005 - th * Math.cos(a) - hm * Math.sin(a);
          if (!hi) { box('goods.' + j, 'paper', x0 + 0.01, x1 - 0.01, yb, y1(j), zt(j), zt(j) + hm * Math.cos(a), 0, lin(pick(PACK, R)), { as: { sharp: true } }); continue; }
          const up = [0, Math.sin(a), Math.cos(a)], tk = [0, Math.cos(a), -Math.sin(a)], wm = 0.21;
          for (let x = x0 + 0.012; x + wm <= x1 - 0.01; x += wm + 0.01) {
            const base = [x + wm / 2, yb, zt(j)], c = add(add(base, scl(up, hm / 2)), scl(tk, th / 2));
            const id = F.prints.pick('mag', R()); m.as('goods.' + j, 'carton', () => rbox(m, c, [1, 0, 0], wm / 2, tk, th / 2, up, hm / 2, 0, F.prints.color(id, 1)), { joint: true, sharp: true });
            F.prints.face(m, 'goods.' + j, id, add(c, scl(tk, -th / 2)), [1, 0, 0], wm / 2, up, hm / 2, 1);
          }
        } else {
          const hMax = j === nt - 1 ? 0.3 : Math.max(0.08, rise + 0.08);
          st.flat('goods.' + j, x0, x1, y0(j), y1(j), zt(j), hMax, s.goods);
        }
      }
      if (mag) box('back.board', fMat, x0, x1, D / 2 - bb, D / 2, zt(nt - 1) - t, H, 0.002, kF);
      for (const [a, b, j] of [[x0 - 0.018, x0, 0], [x1, x1 + 0.018, 1]]) { box('end.' + j, fMat, a, b, -D / 2, D / 2, 0, H, 0.003, kF, g([0, 0, 1])); if (!mag && hi) { const xo = j ? b : a, s2 = j ? 1 : -1, xx = [Math.min(xo - s2 * 0.0005, xo + s2 * 0.0065), Math.max(xo - s2 * 0.0005, xo + s2 * 0.0065)], kd = kF.map((v) => v * 0.84); for (const [p, q, r, z] of [[-D / 2 + 0.03, D / 2 - 0.03, 0.07, 0.125], [-D / 2 + 0.03, D / 2 - 0.03, H - 0.085, H - 0.03], [-D / 2 + 0.03, -D / 2 + 0.085, 0.1245, H - 0.0845], [D / 2 - 0.085, D / 2 - 0.03, 0.1245, H - 0.0845], [-D / 2 + 0.0845, D / 2 - 0.0845, H * 0.5 - 0.0275, H * 0.5 + 0.0275]]) box('end.' + j, fMat, ...xx, p, q, r, z, 0.002, kd, g(q - p > z - r ? [0, 1, 0] : [0, 0, 1])); box('end.' + j, fMat, ...xx, -D / 2 + 0.002, D / 2 - 0.002, 0, 0.058, 0.002, kd, g([0, 1, 0])); } }
      probes.push({ name: 'height', x: x0 - 0.009, y: 0, range: mag ? [0.9, 1.2] : [0.8, 1.3] });
      return { clearance: { front: 0.9, back: 0, side: 0 } };
    }
    // stock on a flat top: gift boxes stacked, books lying in stacks (a bookshop's table), or boxes
    // ---- the platform (hira-dai): a wood top on a plinth set in
    function platform() {
      const D = s.depth, t = 0.04;
      box('top', s.species, x0, x1, -D / 2, D / 2, H - t, H, 0.006, kF, g([1, 0, 0]));
      box('plinth', s.species, x0 + 0.06, x1 - 0.06, -D / 2 + 0.06, D / 2 - 0.06, 0, H - t, 0.003, kF, g([0, 0, 1]));
      st.flat('goods', x0, x1, -D / 2, D / 2, H, 0.2, s.goods);
      shelves.push({ rect: [x0 + 0.02, -D / 2 + 0.02, x1 - 0.02, D / 2 - 0.02], z: H });
      probes.push({ name: 'height', x: x1 - 0.008, y: D / 2 - 0.008, range: [0.4, 0.6] });
      return { clearance: { front: 0.9, back: 0.9, side: 0.6 } };
    }
    const meta = GONDOLA.includes(s.kind) ? gondola() : s.kind === 'platform' ? platform() : stairs();
    return Object.assign(meta, { shelves, probes });
  }
  // ---- racks (FURNITURE_GUIDE.md 6.12b): bay-modular merchandisers for filling a shop's walls to the
  // last centimeter. A bay is any width in its kind's range, so a run of n bays fills a free length:
  // the konbini's magazine wall along the front glass (sloped tiers, magazines leaning back, comics on
  // the bottom tier), a manga rack (thick paperback volumes face-out on low sloped tiers, spine-out on
  // the top), a newspaper rack (wire or panel frame, pitched shelves of folded papers behind a lip), a
  // checkout candy rack (wire trays) and a slim filler shelf for gaps under 0.6 m. Every title
  // is made up (js/furnish-prints.js). Front toward -y.
  const RACK_FRAME = { white: 0xecece8, black: 0x2a2a2c };
  const COVER = [0xd8342c, 0x2a6ad0, 0xf0c020, 0x2a9a4a, 0xe87a20, 0x8a3ab0, 0xf4f0e8, 0x20a0c0, 0xc02060, 0x1e1e20, 0x7ac040, 0xf0a0b8];
  const NEWS = [0xeeebe2, 0xe6e2d6, 0xf2f0e8, 0xe8e0c8];
  const ONE_BAY = ['impulse', 'filler'];
  const rackBays = (s) => (ONE_BAY.includes(s.kind) ? 1 : Math.max(1, Math.min(4, Math.floor(s.bays))));
  // tiers: a sloped rack's treads by its height and depth; a news rack's pitched shelves; a tray rack's
  // trays; a filler's shelves
  const LEAN = 0.2, NEWS_PITCH = 0.3;
  const rackTiers = (s) => {
    const H = s.height, D = s.depth;
    if (s.kind === 'magazine' || s.kind === 'manga') {
      const mag = s.kind === 'magazine', zb = mag ? 0.42 * H : Math.max(0.22, 0.3 * H), zTop = H - 0.24;
      return Math.max(2, Math.min(4, Math.round((zTop - zb) / (mag ? 0.2 : 0.19)) + 1, Math.floor((D - 0.02) / (mag ? 0.085 : 0.09))));
    }
    if (s.kind === 'news') return Math.max(2, Math.min(4, Math.floor((H - 0.1 - (D - 0.024) * Math.tan(NEWS_PITCH) - 0.25) / 0.25) + 1));
    if (s.kind === 'impulse') return Math.max(3, Math.min(6, Math.round((H - 0.2) / 0.22)));
    return Math.max(3, Math.round((H - 0.12) / 0.3));
  };
  // a candy filler's rows of hooks over its shelves: two on a rack 1.3 m tall or more
  const pegRows = (s) => (s.kind === 'filler' && s.goods === 'candy' ? (s.height >= 1.3 ? 2 : 1) : 0);
  const RACK_H = { magazine: [0.9, 1.2], manga: [0.9, 1.4], news: [1.0, 1.4], impulse: [1.2, 1.5], filler: [0.9, 1.5] };
  F.family({
    id: 'merch', name: 'Merchandising rack', kind: 'shelving',
    budget: (s) => { const lv = rackBays(s) * rackTiers(s); return { l0: 2500 + 1600 * lv, l1: 300 + 140 * lv }; },
    slots: {
      kind: ['magazine', 'manga', 'news', 'impulse', 'filler'],
      frame: ['white', 'black', 'wood', 'wire'],
      goods: ['magazines', 'comics', 'papers', 'candy', 'sundries'],
      header: ['none', 'sign'],
    },
    dims: {
      bays: (s) => (ONE_BAY.includes(s.kind) ? [1, 1] : [1, 4.99]),
      bayW: (s) => ({ magazine: [0.6, 1.2], manga: [0.6, 1.0], news: [0.35, 0.6], impulse: [0.45, 0.65], filler: [0.25, 0.6] })[s.kind],
      height: (s) => RACK_H[s.kind],
      depth: (s) => ({ magazine: [0.3, 0.4], manga: [0.35, 0.5], news: [0.33, 0.45], impulse: [0.3, 0.45], filler: [0.25, 0.4] })[s.kind],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('frame')) {
        if (s.frame === 'wire' && !['news', 'impulse'].includes(s.kind)) out.push('wire frames are for news and candy racks');
        if (s.kind === 'impulse' && !['wire', 'black'].includes(s.frame)) out.push('a candy rack is wire, bright or black');
      }
      if (def('goods')) {
        const ok = { magazine: ['magazines', 'comics'], manga: ['comics'], news: ['papers'], impulse: ['candy', 'sundries'], filler: ['sundries', 'candy'] }[s.kind];
        if (ok && !ok.includes(s.goods)) out.push(`a ${s.kind} rack holds ${ok.join(' or ')}`);
      }
      return out;
    },
    styles: {
      konbini: { kind: ['magazine', 'manga', 'impulse', 'filler'], frame: ['white', 'wire'], header: ['none'] },
      store: { kind: ['news', 'magazine', 'impulse', 'filler'], frame: ['wire', 'black', 'white'] },
      bookstore: { kind: ['manga', 'magazine', 'filler'], frame: ['wood'], header: ['none', 'sign'] },
    },
    palette(s, r) {
      return {
        frame: s.frame === 'wood' ? STAIN[pick(['natural', 'honey', 'whiteoak', 'walnut'], r)] : s.frame === 'wire' ? F.CHROME : RACK_FRAME[s.frame],
        header: pick([0xc82a2a, 0x2a5ab0, 0x2a8a4a, 0xf0f0ec, 0x1e1e20, 0xf0c020], r),
        stock: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const rods = s.kind === 'impulse' || s.frame === 'wire', stair = s.kind === 'magazine' || s.kind === 'manga';
      return [rods ? 'post' : 'end', stair && 'tread', stair && 'lip', s.kind === 'news' && 'shelf', s.kind === 'news' && 'lip', s.kind === 'impulse' && 'tray', s.kind === 'filler' && 'shelf', pegRows(s) > 0 && 'hook', s.header === 'sign' && 'header', 'goods'];
    },
    build: (s, lod, m) => buildRack(s, lod, m),
  });

  function buildRack(s, lod, m) {
    const hi = lod === 0, box = boxer(m, hi), R = F.rng(((s.colors.stock || 1) ^ 0x5bd1e995) >>> 0);
    const st = stocker(m, hi, box, { seed: s.colors.stock, pool: s.kind === 'manga' ? 'manga' : null });
    const wood = s.frame === 'wood', rods = s.kind === 'impulse' || s.frame === 'wire';
    const fMat = wood ? 'oak' : s.frame === 'wire' ? 'chrome' : 'powder', kF = lin(s.colors.frame);
    const g = (dir) => (wood ? { grain: dir } : {});
    const n = rackBays(s), bw = s.bayW, W = n * bw, x0 = -W / 2, x1 = W / 2, H = s.height, D = s.depth;
    const bx = (i) => x0 + i * bw;
    const shelves = [], probes = [];
    const pe = 0.018, dv = 0.012, pr = 0.012; // (end panel, divider, rod)
    // (L1: each part one plain box, twelve triangles)
    const B = (name, mat, a0, a1, b0, b1, c0, c1, r, k, o) => (hi || Math.max(a1 - a0, b1 - b0, c1 - c0) > 120 * Math.min(a1 - a0, b1 - b0, c1 - c0) ? box(name, mat, a0, a1, b0, b1, c0, c1, r, k, o)
      : m.as(name, mat, () => rbox(m, [(a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2], [1, 0, 0], (a1 - a0) / 2, [0, 1, 0], (b1 - b0) / 2, [0, 0, 1], (c1 - c0) / 2, 0, k), { sharp: true }));
    // each bay's clear span between its end panels, dividers or rod frames
    const span = (i, E, M) => [i === 0 ? x0 + E : bx(i) + M / 2, i === n - 1 ? x1 - E : bx(i + 1) - M / 2];
    // ---- frames: solid ends and dividers floor to top, or rod frames (a post at each corner, a rail
    // at the floor and at the top between them)
    function panelFrame() {
      B('end.0', fMat, x0, x0 + pe, -D / 2, D / 2, 0, H, 0.003, kF, g([0, 0, 1]));
      B('end.1', fMat, x1 - pe, x1, -D / 2, D / 2, 0, H, 0.003, kF, g([0, 0, 1]));
      for (let i = 1; i < n; i++) B('end.div.' + i, fMat, bx(i) - dv / 2, bx(i) + dv / 2, -D / 2, D / 2, 0, H, 0.002, kF, g([0, 0, 1]));
      probes.push({ name: 'height', x: x0 + pe / 2, y: -D / 2 + 0.03, range: RACK_H[s.kind] });
    }
    function rodFrame() {
      for (let i = 0; i <= n; i++) {
        const a = i === 0 ? x0 : i === n ? x1 - pr : bx(i) - pr / 2, b = a + pr;
        B('post.' + i + '.f', fMat, a, b, -D / 2, -D / 2 + pr, 0, H, 0.002, kF);
        B('post.' + i + '.b', fMat, a, b, D / 2 - pr, D / 2, 0, H, 0.002, kF);
        B('post.rail.' + i + '.lo', fMat, a, b, -D / 2 + pr, D / 2 - pr, 0, 0.012, 0.002, kF);
        B('post.rail.' + i + '.hi', fMat, a, b, -D / 2 + pr, D / 2 - pr, H - 0.012, H, 0.002, kF);
      }
      probes.push({ name: 'height', x: x0 + pr / 2, y: -D / 2 + pr / 2, range: RACK_H[s.kind] });
    }
    // ---- the sloped racks: per bay a stair of solid steps, a tread on each with a glass lip, the
    // goods leaning back against the riser behind (or the back board on top)
    function stairs() {
      const mag = s.kind === 'magazine', nt = rackTiers(s), t = 0.018, bb = 0.02;
      const zb = mag ? 0.42 * H : Math.max(0.22, 0.3 * H), zTop = H - 0.24, rise = (zTop - zb) / (nt - 1), td = (D - bb) / nt;
      const zt = (j) => zb + j * rise, y0 = (j) => -D / 2 + j * td, y1 = (j) => (j === nt - 1 ? D / 2 - bb : y0(j + 1));
      const a = LEAN, up = [0, Math.sin(a), Math.cos(a)], tk = [0, Math.cos(a), -Math.sin(a)];
      for (let i = 0; i < n; i++) {
        const [A0, A1] = span(i, pe, dv);
        for (let j = 0; j < nt; j++) {
          if (hi) {
            B('step.' + i + '.' + j, fMat, A0, A1, y0(j), D / 2, j ? zt(j - 1) - t : 0, zt(j) - t, 0.002, kF, g([1, 0, 0]));
            B('tread.' + i + '.' + j, fMat, A0, A1, y0(j), y1(j), zt(j) - t, zt(j), 0.003, kF, g([1, 0, 0]));
            B('lip.' + i + '.' + j, 'glass', A0, A1, y0(j), y0(j) + 0.008, zt(j), zt(j) + 0.05, 0, lin(0xd8e8e8), { as: { sharp: true } });
          } else B('step.' + i + '.' + j, fMat, A0, A1, y0(j), j === nt - 1 ? D / 2 - bb : D / 2, j ? zt(j - 1) : 0, zt(j), 0, kF);
          shelves.push({ rect: [A0 + 0.02, y0(j) + 0.02, A1 - 0.02, y1(j) - 0.02], z: zt(j) });
          const nm = 'goods.' + i + '.' + j, R = F.rng(((s.colors.stock || 1) ^ (i * 7919 + j * 131 + 17)) >>> 0);
          // (a manga rack's top tread: volumes standing spine-out against the back board)
          if (!mag && j === nt - 1) { st.stock(nm, A0 + 0.006, A1 - 0.006, y0(j) + 0.012, y1(j), zt(j), H - zt(j) - 0.006, -1, 'books'); continue; }
          const comics = !mag || (s.goods === 'comics' && j === 0);
          // a leaning item: its back-bottom edge on the tread, its back-top edge just off the riser
          const wm = comics ? 0.128 : R() < 0.5 ? 0.21 : 0.182, room = j === nt - 1 ? (H - zt(j) - 0.004) / Math.cos(a) : 1;
          const hm = Math.min(room, comics ? 0.182 : Math.min(0.28, rise + 0.06)), thMax = comics ? 0.04 : 0.007;
          const thAt = (q) => (comics ? 0.018 + 0.022 * ((q * 2654435761) % 997) / 997 : 0.005 + 0.002 * (q % 2));
          // (the front of the leaning foot kept behind the lip: a shorter item where the tread is shallow)
          const hFit = Math.min(hm, (y1(j) - y0(j) - 0.0095 - thMax * Math.cos(a)) / Math.sin(a));
          const gap = comics ? 0.006 : 0.01, cnt = Math.max(1, Math.floor((A1 - A0 - 0.016 + gap) / (wm + gap))), xs = A0 + (A1 - A0 - cnt * wm - (cnt - 1) * gap) / 2;
          const topZ = zt(j) + thMax * Math.sin(a) + hFit * Math.cos(a), yBack = y1(j) - 0.0005;
          if (!hi) { B(nm, 'carton', xs, xs + cnt * wm + (cnt - 1) * gap, yBack - thMax * Math.cos(a) - hFit * Math.sin(a), yBack, zt(j), topZ - 0.002, 0, lin(pick(COVER, R)), { as: { sharp: true } }); continue; }
          for (let q = 0; q < cnt; q++) {
            const th = thAt(q + j * 31 + i * 7), x = xs + q * (wm + gap);
            // (the back-bottom edge at the tread: the front-bottom edge th sin a over it)
            const bBack = [x + wm / 2, yBack - th * Math.cos(a) - hFit * Math.sin(a) + th * Math.cos(a), zt(j)];
            const c = add(add(bBack, scl(up, hFit / 2)), scl(tk, -th / 2));
            const id = F.prints.pick(comics ? 'manga' : 'mag', R());
            m.as(nm, 'carton', () => rbox(m, c, [1, 0, 0], wm / 2, tk, th / 2, up, hFit / 2, 0, F.prints.color(id, 1)), { joint: true, sharp: true });
            F.prints.face(m, nm, id, add(c, scl(tk, -th / 2)), [1, 0, 0], wm / 2, up, hFit / 2, 1);
          }
        }
        B('back.' + i, fMat, A0, A1, D / 2 - bb, D / 2, zt(nt - 1) - t, H, 0.002, kF);
      }
    }
    // ---- the news rack: shelves pitched toward the front, a lip at each front edge, folded papers
    // in piles on them; wire side rails carry the shelves in a rod frame
    function news() {
      const nt = rackTiers(s), b = NEWS_PITCH, yf = -D / 2 + (rods ? pr : 0), yb = D / 2 - (rods ? pr : 0.012);
      const Ls = (yb - yf) / Math.cos(b), rise = Ls * Math.sin(b), zLo = 0.25, sp = nt > 1 ? (H - 0.1 - rise - zLo) / (nt - 1) : 0;
      const sv = [0, Math.cos(b), Math.sin(b)], nv = [0, -Math.sin(b), Math.cos(b)], pt = 0.004;
      if (!rods) for (let i = 0; i < n; i++) { const [a0, a1] = span(i, pe, dv); B('back.' + i, fMat, a0, a1, D / 2 - 0.012, D / 2, zLo, H, 0.002, kF); }
      for (let j = 0; j < nt; j++) {
        const zf = zLo + j * sp, P0 = [0, yf, zf];
        const at = (x, sAl, nOff) => add(add([x, P0[1], P0[2]], scl(sv, sAl)), scl(nv, nOff));
        // (rails under the shelf's ends, in each rod frame)
        if (rods) for (let i = 0; i <= n; i++) {
          const a = i === 0 ? x0 : i === n ? x1 - pr : bx(i) - pr / 2;
          m.as('post.rail.s' + j + '.' + i, fMat, () => rbox(m, at(a + pr / 2, Ls / 2, -0.005), [1, 0, 0], pr / 2, sv, Ls / 2, nv, 0.005, hi ? 0.002 : 0, kF), { joint: true });
        }
        for (let i = 0; i < n; i++) {
          const [a0, a1] = rods ? span(i, pr, pr) : span(i, pe, dv), xm = (a0 + a1) / 2, hw = (a1 - a0) / 2;
          m.as('shelf.' + i + '.' + j, fMat, () => rbox(m, at(xm, Ls / 2, rods ? pt / 2 : -pt / 2), [1, 0, 0], hw, sv, Ls / 2, nv, pt / 2, 0, kF), { sharp: true, joint: true });
          const base = rods ? pt : 0;
          if (hi) m.as('lip.' + i + '.' + j, fMat, () => rbox(m, at(xm, 0.003, base + 0.02), [1, 0, 0], hw, sv, 0.003, nv, 0.02, 0, kF), { sharp: true, joint: true });
          // piles of folded papers, one or two across the bay
          const np = Math.max(1, Math.floor((2 * hw - 0.02) / 0.31)), pw = Math.min(0.3, (2 * hw - 0.02 - (np - 1) * 0.012) / np), pl = Math.min(0.29, Ls - 0.02);
          const hp = Math.max(0.015, Math.min(0.07, sp * Math.cos(b) - 0.05)), kp = lin(pick(NEWS, R));
          // (L0: each pile a few bundles, each a little smaller and askew, the top paper's masthead a
          // dark band along its folded top edge; L1: one block a bay)
          if (!hi) m.as('goods.' + i + '.' + j, 'carton', () => rbox(m, at(xm, 0.007 + pl / 2, base + hp / 2), [1, 0, 0], hw - 0.01, sv, pl / 2, nv, hp / 2, 0, kp), { sharp: true, joint: true });
          else for (let q = 0; q < np; q++) {
            const xc = xm + (q - (np - 1) / 2) * (pw + 0.012), hq = hp * (0.6 + 0.4 * R()), nb = 3 + Math.floor(R() * 2), hb = hq / nb;
            m.as('goods.' + i + '.' + j, 'carton', () => {
              for (let u = 0; u < nb; u++) {
                const ins = u * 0.004, dx = (R() - 0.5) * 0.006;
                rbox(m, at(xc + dx, 0.007 + pl / 2, base + hb * (u + 0.5)), [1, 0, 0], pw / 2 - ins, sv, pl / 2 - ins, nv, hb / 2, 0, kp);
              }
              const ins = (nb - 1) * 0.004;
              rbox(m, at(xc, 0.007 + pl - ins - 0.045, base + hq + 0.0008), [1, 0, 0], pw / 2 - ins - 0.012, sv, 0.03, nv, 0.0008, 0, lin(0x1e1e20));
              rbox(m, at(xc - pw / 6, 0.007 + pl / 2 - 0.02, base + hq + 0.0008), [1, 0, 0], pw / 4, sv, 0.05, nv, 0.0008, 0, lin(0x8a8a86));
            }, { sharp: true, joint: true });
          }
          shelves.push({ rect: [a0, yf, a1, yb], z: zf + base });
        }
      }
    }
    // ---- the candy rack: wire trays on four posts, a lip front and back, goods in each
    function trays() {
      const nt = rackTiers(s), z0 = 0.15, pitch = (H - 0.2 - z0) / (nt - 1), a0 = x0 + pr, a1 = x1 - pr;
      for (let j = 0; j < nt; j++) {
        const z = z0 + j * pitch;
        B('tray.' + j, fMat, a0, a1, -D / 2, D / 2, z - 0.004, z, 0, kF, { as: { sharp: true } });
        B('tray.lip.f' + j, fMat, a0, a1, -D / 2, -D / 2 + 0.006, z, z + 0.045, 0, kF, { as: { sharp: true } });
        B('tray.lip.b' + j, fMat, a0, a1, D / 2 - 0.006, D / 2, z, z + 0.045, 0, kF, { as: { sharp: true } });
        for (const [a, b] of [[x0, x0 + pr], [x1 - pr, x1]]) B('tray.rail.' + j, fMat, a, b, -D / 2 + pr, D / 2 - pr, z - 0.012, z, 0.002, kF);
        // (candy: every tray; sundries: every other one, candy between)
        // (the high trays are stocked from behind too, where the clerk looks over the counter at them)
        const two = D >= 0.28 && z > 0.7, gh = Math.min(0.14, (j < nt - 1 ? pitch : H - z) - 0.03), gd = s.goods === 'candy' || j % 2 === 0 ? 'candy' : 'sundries';
        st.stock('goods.' + j, a0 + 0.004, a1 - 0.004, -D / 2 + 0.008, two ? -0.002 : D / 2 - 0.008, z, gh, -1, gd);
        if (two) st.stock('goods.back.' + j, a0 + 0.004, a1 - 0.004, D / 2 - 0.008, 0.002, z, gh, 1, gd);
        shelves.push({ rect: [a0 + 0.02, -D / 2 + 0.02, a1 - 0.02, D / 2 - 0.02], z });
      }
    }
    // ---- the filler: a slim wall shelf, a plinth, shelves between its ends, a back panel
    // (candy: the top a pegboard of hooks, bagged and carded candy hanging two or three deep on each;
    // shelves of candy and snack bags under it)
    function filler() {
      const candy = s.goods === 'candy', nRow = candy ? pegRows(s) : 0, zPeg = H - 0.06 - (nRow - 1) * 0.2 - 0.17;
      const ns = candy ? Math.max(2, Math.round((zPeg - 0.1) / 0.28)) : rackTiers(s), zb = 0.1, pitch = ((candy ? zPeg : H) - zb) / ns, a0 = x0 + pe, a1 = x1 - pe;
      B('back', candy ? 'pegboard' : fMat, a0, a1, D / 2 - 0.012, D / 2, 0, H, 0, kF, Object.assign({ as: { sharp: true } }, candy ? {} : g([0, 0, 1])));
      B('kick', fMat, a0, a1, -D / 2, -D / 2 + 0.018, 0, zb - 0.018, 0.002, kF);
      for (let k = 0; k < ns; k++) {
        const z = zb + k * pitch, dk = k > ns / 2 ? D - 0.06 : D - 0.02;
        B('shelf.' + k, fMat, a0, a1, D / 2 - 0.012 - dk, D / 2 - 0.012, z - 0.018, z, 0.002, kF, g([1, 0, 0]));
        st.stock('goods.' + k, a0 + 0.006, a1 - 0.006, D / 2 - 0.012 - dk, D / 2 - 0.012, z, pitch - 0.05, -1, candy ? (k % 2 ? 'snacks' : 'candy') : 'sundries');
        shelves.push({ rect: [a0 + 0.02, D / 2 - dk, a1 - 0.02, D / 2 - 0.03], z });
      }
      // the hooks: a steel prong out of the board every 0.1 m or so, its goods hanging on it, a card
      // (a blister pack: a bubble on its face) or a bag under a header strip, front to back
      const yB = D / 2 - 0.012, hl = Math.min(0.16, D - 0.04), nh = Math.max(1, Math.floor((a1 - a0 - 0.02) / 0.1)), hp = (a1 - a0) / nh;
      for (let j = 0; j < nRow; j++) {
        const zh = H - 0.06 - j * 0.2, Rr = F.rng(((s.colors.stock || 1) ^ (j * 4099 + 77)) >>> 0);
        for (let q = 0; q < nh; q++) {
          // (what is printed on it: a bag's front, a card's flavor; the kinds go round, no two neighbors alike)
          const FS = F.screens, dk9 = FS.DRINKS[[2, 9, 8, 1, 11, 0, 7][(q * 3 + j * 2 + (s.colors.stock >>> 3)) % 7]], hx = (t) => lin(parseInt(t.slice(1), 16)), bi = (q * 5 + j * 11 + (s.colors.stock >>> 2)) % 32;
          const xc = a0 + hp * (q + 0.5), card = Rr() < 0.5, kc = card ? hx(dk9[0]) : lin(FS.packHex(bi, 1)), kb = card ? hx(dk9[1]) : lin(pick(LABEL, Rr)), wI = Math.min(hp - 0.012, card ? 0.075 : 0.085), deep = Math.max(1, Math.min(3, Math.floor((hl - 0.03) / 0.03)));
          B('hook.' + j + '.' + q, 'chrome', xc - 0.002, xc + 0.002, yB - hl, yB, zh - 0.002, zh + 0.002, 0, lin(F.CHROME), { as: { sharp: true } });
          // (each item's top edge on the prong's underside; L1 one block round them)
          const yI = (t) => yB - hl + 0.012 + t * 0.03, zt = zh - 0.002, hI = card ? 0.13 : 0.15;
          if (!hi) { B('hook.' + j + '.' + q, 'carton', xc - wI / 2, xc + wI / 2, yI(0) - 0.004, yI(deep - 1) + 0.004, zt - hI, zt, 0, kc, { as: { sharp: true } }); continue; }
          for (let t = 0; t < deep; t++) {
            const yc = yI(t), nm = 'hook.' + j + '.' + q; // (one part with its prong: it hangs there)
            if (card) {
              box(nm, 'carton', xc - wI / 2, xc + wI / 2, yc - 0.0015, yc + 0.0015, zt - hI, zt, 0, kc, { as: { sharp: true } });
              if (t === 0) {
                box(nm, 'plastic', xc - wI / 2 + 0.01, xc + wI / 2 - 0.01, yc - 0.0165, yc - 0.0015, zt - hI + 0.01, zt - 0.074, 0.004, kb);
                FS.put(m, nm, 'drink', FS.DRINKS.indexOf(dk9), xc - wI / 2 + 0.002, xc + wI / 2 - 0.002, zt - 0.07, zt - 0.01, yc - 0.0015, -1, { fit: true });
              }
            } else {
              box(nm, 'carton', xc - wI / 2, xc + wI / 2, yc - 0.0015, yc + 0.0015, zt - 0.025, zt, 0, kb, { as: { sharp: true } });
              box(nm, 'foil', xc - wI / 2, xc + wI / 2, yc - 0.011, yc + 0.011, zt - hI, zt - 0.025, 0.006, kc);
              if (t === 0) FS.put(m, nm, 'bag', bi, xc - wI / 2 + 0.006, xc + wI / 2 - 0.006, zt - hI + 0.006, zt - 0.031, yc - 0.011, -1, { fit: true });
            }
          }
        }
      }
    }
    if (rods) rodFrame(); else panelFrame();
    if (s.kind === 'magazine' || s.kind === 'manga') stairs();
    else if (s.kind === 'news') news();
    else if (s.kind === 'impulse') trays();
    else filler();
    // a header sign over the back (a colored panel, a pale band, what the rack holds)
    if (s.header === 'sign') {
      B('header', 'gloss', x0, x1, D / 2 - 0.016, D / 2, H, H + 0.16, 0.003, lin(s.colors.header));
      if (hi) B('header.band', 'paper', x0 + 0.06, x1 - 0.06, D / 2 - 0.02, D / 2 - 0.016, H + 0.05, H + 0.11, 0, lin(0xf4f2ea), { as: { sharp: true } });
      if (hi) F.words(m, 'header.words', 'gloss', { papers: 'NEWSPAPERS', magazines: 'MAGAZINES', comics: 'COMICS', candy: 'CANDY', sundries: 'ESSENTIALS' }[s.goods] || 'SPECIALS', 0, H + 0.062, 0.036, D / 2 - 0.0225, D / 2 - 0.0185, lin(0x24282c), { wide: (x1 - x0) - 0.16 });
    }
    probes.push({ name: 'bay width', size: 'bayW', value: bw, range: { magazine: [0.6, 1.2], manga: [0.6, 1.0], news: [0.35, 0.6], impulse: [0.45, 0.65], filler: [0.25, 0.6] }[s.kind] });
    return { shelves, probes, clearance: { front: 0.9, back: 0, side: 0 } };
  }
  F.rackTiers = rackTiers;

})();
