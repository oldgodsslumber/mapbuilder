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
  const GONDOLA = ['wall', 'island', 'endcap'];
  const pick = F.pick;
  const nBays = (s) => (['endcap', 'platform'].includes(s.kind) ? 1 : Math.max(1, Math.min(4, Math.floor(s.bays))));
  const faceBays = (s) => nBays(s) * (s.kind === 'island' ? 2 : 1);
  // stocked levels: a gondola's deck and shelves on every face of every bay, a display's tiers
  const levels = (s) => (GONDOLA.includes(s.kind) ? faceBays(s) * Math.max(3, Math.round((s.height - 0.13) / 0.33)) : s.kind === 'platform' ? 2 : nBays(s) * (s.kind === 'magazine' ? (s.depth < 0.34 ? 2 : 3) : s.depth < 0.75 ? 3 : 4));

  F.family({
    id: 'shelving', name: 'Shelving', kind: 'shelving',
    // the stock is most of it: up to 2,000 triangles a stocked level at L0 (a row of cans two high),
    // 60 at L1 (the shelf and one block of stock)
    budget: (s) => ({ l0: 2500 + 2000 * levels(s), l1: 300 + 60 * levels(s) }),
    slots: {
      kind: ['wall', 'island', 'endcap', 'magazine', 'stepped', 'platform'],
      frame: ['white', 'gray', 'black', 'wood'],
      back: ['pegboard', 'solid', 'slatwall'],
      module: ['90', '120'],
      strip: ['white', 'yellow', 'none'],
      goods: ['packaged', 'snacks', 'drinks', 'cans', 'sundries', 'books', 'magazines', 'gifts', 'bread'],
      topper: ['none', 'header'],
      ends: ['panel', 'open'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech', 'hinoki'],
    },
    dims: {
      bays: (s) => (['endcap', 'platform'].includes(s.kind) ? [1, 1] : [1, 4.99]),
      height: (s) => ({ wall: [1.35, 2.1], island: [1.35, 1.8], endcap: [1.35, 1.8], magazine: [0.9, 1.2], stepped: [0.8, 1.3], platform: [0.4, 0.6] })[s.kind],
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
  function boxer(m, hi) {
    const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    return (name, mat, x0, x1, y0, y1, z0, z1, r, k, opts = {}) => m.as(name, mat, () => {
      const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], C = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
      if (!hi) r = 0;
      const run = () => {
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
      const liquor = o.liquor;
      // one or two products on a level, repeated in facings
      const prods = [0, 1].map(() => ({ c: pick(goods === 'drinks' ? (liquor ? WINE : DRINK) : goods === 'books' ? SPINE : PACK, R), w: 0.07 + R() * 0.07, h: 0.6 + R() * 0.35, f: 0.5 + R() * 0.5 }));
      let x = gx0 + 0.006, i = 0;
      while (i < 400) {
        const p = prods[i % 2 && R() < 0.6 ? 1 : 0], k = lin(p.c);
        i++;
        if (goods === 'packaged' || (goods === 'sundries' && i % 3)) {
          const w = goods === 'sundries' ? p.w * 0.7 : p.w, h = Math.min(hMax, goods === 'sundries' ? 0.08 + p.h * 0.1 : 0.12 + p.h * 0.18), d = Math.min(dAv - 0.008, goods === 'sundries' ? 0.06 + p.f * 0.06 : dAv - 0.008);
          if (x + w > gx1 - 0.006) break;
          put(x, x + w, ...ys(0.004, 0.004 + d), z, z + h, k, () => box(name, 'carton', x, x + w, ...ys(0.004, 0.004 + d), z, z + h, 0, k, { as: { sharp: true } }));
          // (a second, deeper row behind a small sundry, so the shelf reads full)
          if (goods === 'sundries' && dAv - d > 0.08) { const xx = x; put(xx, xx + w, ...ys(0.008 + d, dAv - 0.004), z, z + h * 0.9, k, () => box(name, 'carton', xx, xx + w, ...ys(0.008 + d, dAv - 0.004), z, z + h * 0.9, 0, k, { as: { sharp: true } })); }
          x += w + 0.004;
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
            }, { joint: true }));
          }
          x += w + 0.006;
        } else if (goods === 'drinks' || goods === 'sundries') {
          // bottles: soft drinks and water (PET), or wine and spirits (glass) on wood and black
          const wine = goods === 'drinks' && liquor, big = !wine && goods === 'drinks' && hMax > 0.34 && p.f > 0.7;
          const r = goods === 'sundries' ? 0.024 : wine ? 0.038 : big ? 0.054 : 0.033, h = goods === 'sundries' ? Math.min(hMax, 0.15) : wine ? Math.min(hMax, 0.3) : big ? Math.min(hMax, 0.31) : Math.min(hMax, 0.21);
          if (x + 2 * r > gx1 - 0.006) break;
          const prof = wine ? [[0, r * 0.94], [0.004, r], [h * 0.62, r], [h * 0.72, r * 0.55], [h * 0.76, r * 0.36], [h, r * 0.34]] : [[0, r * 0.9], [0.006, r], [h * 0.66, r], [h * 0.84, r * 0.45], [h, r * 0.42]];
          const c = [x + r, yAt(0.006 + r), z];
          put(x, x + 2 * r, c[1] - r, c[1] + r, z, z + h, k, () => m.as(name, wine ? 'glass' : 'plastic', () => revolve(m, c, [0, 0, 1], prof, 8, k), { joint: true }));
          x += 2 * r + 0.006;
        } else if (goods === 'cans') {
          const r = 0.033, h = 0.122, tiers = Math.max(1, Math.min(2, Math.floor((hMax + 0.001) / (h + 0.001))));
          if (x + 2 * r > gx1 - 0.006) break;
          for (let t = 0; t < tiers; t++) { const c = [x + r, yAt(0.006 + r), z + t * h]; put(x, x + 2 * r, c[1] - r, c[1] + r, c[2], c[2] + h, k, () => m.as(name, 'aluminum', () => revolve(m, c, [0, 0, 1], [[0, r * 0.9], [h - 0.008, r], [h, r * 0.86]], 8, k), { joint: true })); }
          x += 2 * r + 0.004;
        } else if (goods === 'bread') {
          // loaves side by side across the shelf, a rounded crust each
          const w = 0.2 + R() * 0.1, h = Math.min(hMax, 0.08 + R() * 0.05), d = Math.min(dAv - 0.012, 0.11 + R() * 0.05), kb = lin(pick(CRUST, R)), xx = x;
          if (x + w > gx1 - 0.006 || h < 0.05) break;
          put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kb, () => box(name, 'food', xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, h * 0.45, kb));
          x += w + 0.012;
        } else if (goods === 'books') {
          const w = 0.016 + R() * 0.03, h = Math.min(hMax, 0.17 + R() * 0.09), d = Math.min(dAv - 0.01, 0.15 + R() * 0.05), kb = lin(pick(SPINE, R)), xx = x;
          if (x + w > gx1 - 0.006) break;
          put(xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, kb, () => box(name, 'paper', xx, xx + w, ...ys(0.006, 0.006 + d), z, z + h, 0, kb, { as: { sharp: true } }));
          x += w + 0.0015;
        } else if (goods === 'dairy') {
          // gable-top cartons (the first product) and yogurt cups (the second)
          if (p === prods[0]) {
            const w = 0.07, hb = Math.min(hMax - 0.045, p.h > 0.8 ? 0.19 : 0.12), rh = 0.03, xx = x;
            if (x + w > gx1 - 0.006 || hb < 0.06) break;
            for (let j = 0; j < Math.min(3, Math.floor((dAv - 0.006) / (w + 0.004))); j++) {
              const [ya, yb] = ys(0.004 + j * (w + 0.004), 0.004 + j * (w + 0.004) + w);
              put(xx, xx + w, ya, yb, z, z + hb + rh + 0.012, k, () => m.as(name, 'carton', () => {
                gable(xx, xx + w, ya, yb, z, z + hb, rh, k);
                rbox(m, [xx + w / 2, (ya + yb) / 2, z + hb + rh + 0.004], [1, 0, 0], w / 2, [0, 1, 0], 0.0025, [0, 0, 1], 0.008, 0, k);
              }, { joint: true, sharp: true }));
            }
            x += w + 0.004;
          } else {
            const r = 0.032, h = Math.min(hMax, 0.08), xx = x;
            if (x + 2 * r > gx1 - 0.006) break;
            for (let j = 0; j < Math.min(2, Math.floor((dAv - 0.006) / (2 * r + 0.004))); j++) {
              const c = [xx + r, yAt(0.006 + r + j * (2 * r + 0.004)), z];
              put(xx, xx + 2 * r, c[1] - r, c[1] + r, z, z + h, k, () => m.as(name, 'plastic', () => revolve(m, c, [0, 0, 1], [[0, r * 0.8], [h - 0.005, r * 0.98], [h, r]], 8, k), { joint: true }));
            }
            x += 2 * r + 0.004;
          }
        } else if (goods === 'frozen') {
          // stacks of flat boxes (the first product) and pint tubs two high (the second)
          if (p === prods[0]) {
            const w = 0.16 + p.f * 0.06, d = Math.min(dAv - 0.01, 0.22), hh = 0.035 + p.w * 0.1, xx = x;
            if (x + w > gx1 - 0.006) break;
            const [ya, yb] = ys(0.004, 0.004 + d);
            for (let q = 0; q < 5 && (q + 1) * hh <= hMax; q++) {
              const ins = q * 0.003, z0 = z + q * hh;
              put(xx, xx + w, ya, yb, z0, z0 + hh, k, () => box(name, 'carton', xx + ins, xx + w - ins, ya + ins, yb - ins, z0, z0 + hh, 0, k, { as: { sharp: true } }));
            }
            x += w + 0.006;
          } else {
            const r = 0.047, h = 0.1, xx = x, tiers = Math.max(1, Math.min(2, Math.floor(hMax / (h + 0.001))));
            if (x + 2 * r > gx1 - 0.006) break;
            for (let j = 0; j < Math.min(2, Math.floor((dAv - 0.006) / (2 * r + 0.004))); j++) for (let t = 0; t < tiers; t++) {
              const c = [xx + r, yAt(0.006 + r + j * (2 * r + 0.004)), z + t * h];
              put(xx, xx + 2 * r, c[1] - r, c[1] + r, c[2], c[2] + h, k, () => m.as(name, 'carton', () => revolve(m, c, [0, 0, 1], [[0, r * 0.84], [h - 0.012, r * 0.97], [h - 0.012, r], [h, r]], 8, k), { joint: true }));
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
    function flat(name, gx0, gx1, gy0, gy1, z, hMax, goods) {
      const run = runOf(name), R = run.R;
      const bread = goods === 'bread';
      const books = goods === 'books', frozen = goods === 'frozen', w = books ? 0.15 : frozen ? 0.2 : 0.18 + R() * 0.1, d = books ? 0.22 : frozen ? 0.16 : 0.12 + R() * 0.06;
      const cols = Math.max(1, Math.floor((gx1 - gx0 - 0.03) / (w + 0.02))), rows = Math.max(1, Math.floor((gy1 - gy0 - 0.03) / (d + 0.02)));
      const sx = (gx1 - gx0 - cols * w) / (cols + 1), sy = (gy1 - gy0 - rows * d) / (rows + 1);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const bx0 = gx0 + sx + c * (w + sx), by0 = gy0 + sy + r * (d + sy), k = lin(pick(books ? SPINE : bread ? CRUST : PACK, R));
        let zz = z;
        const nStack = bread ? 1 : books ? 3 + Math.floor(R() * 5) : frozen ? 2 + Math.floor(R() * 4) : 1 + Math.floor(R() * 3);
        for (let q = 0; q < nStack; q++) {
          const hh = books ? 0.016 + R() * 0.014 : bread ? 0.08 + R() * 0.04 : goods === 'packaged' ? 0.1 + R() * 0.08 : frozen ? 0.04 + R() * 0.03 : 0.05 + R() * 0.03, kb = books ? lin(pick(SPINE, R)) : k;
          if (zz + hh > z + hMax) break;
          // (stacked boxes a little smaller up the stack, so no two faces share a plane)
          const ins = q * 0.004, z0 = zz;
          run.put(bx0, bx0 + w, by0, by0 + d, z0, z0 + hh, kb, () => (bread ? box(name, 'food', bx0, bx0 + w, by0, by0 + d, z0, z0 + hh, hh * 0.45, kb) : box(name, books ? 'paper' : 'carton', bx0 + ins, bx0 + w - ins, by0 + ins, by0 + d - ins, z0, z0 + hh, 0, kb, { as: { sharp: true } })));
          zz += hh;
        }
      }
      run.close();
    }
    return { stock, flat };
  }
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
      const nS = Math.max(3, Math.round((H - baseH) / 0.33)), pitch = (H - baseH) / nS;
      const bx = (i) => x0 + i * mod;
      const ph = 0.0125; // (the upright's half width)
      const pc = (i) => Math.min(x1 - ph, Math.max(x0 + ph, bx(i)));
      for (let i = 0; i <= n; i++) box('post.' + i, fMat, pc(i) - ph, pc(i) + ph, ys - sp / 2, ys + sp / 2, 0, H, 0.002, kF, g([0, 0, 1]));
      // the back: between the uprights, floor to top
      const backMat = s.back === 'pegboard' ? 'pegboard' : s.back === 'slatwall' ? 'slatwall' : fMat, kBack = s.back === 'slatwall' ? lin(s.colors.back) : kF;
      for (let i = 0; i < n; i++) box('back.' + i, backMat, pc(i) + ph, pc(i + 1) - ph, ys - 0.006, ys + 0.006, 0, H, 0, kBack, Object.assign({ as: { sharp: true } }, s.back === 'solid' ? g([0, 0, 1]) : {}));
      if (s.topper === 'header') box('header', 'gloss', x0, x1, ys - 0.008, ys + 0.008, H, H + 0.2, 0.003, lin(s.colors.header));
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
            st.stock('goods' + tag + '.' + k + '.' + i, a0 + 0.008, a1 - 0.008, fy(dk), yP, zt, hMax, sg, s.goods);
            const [sy0, sy1] = yr(0.03, dk - 0.03);
            shelves.push({ rect: [a0 + 0.03, sy0, a1 - 0.03, sy1], z: zt });
          }
        }
      }
      probes.push({ name: 'height', x: pc(0), y: ys, range: s.topper === 'header' ? [1.55, 2.3] : [1.35, 2.1] });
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
        if (mag) {
          box('lip.' + j, 'glass', x0, x1, y0(j), y0(j) + 0.008, zt(j), zt(j) + 0.05, 0, lin(0xd8e8e8), { as: { sharp: true } });
          // magazines leaning back on the riser (or the back board) behind the tread
          const a = 0.2, th = 0.006, hm = Math.min(0.28, j === nt - 1 ? (H - zt(j)) / Math.cos(0.2) + 0.006 : (rise + 0.035) / Math.cos(0.2)), yb = y1(j) + 0.0005 - th * Math.cos(a) - hm * Math.sin(a);
          if (!hi) { box('goods.' + j, 'paper', x0 + 0.01, x1 - 0.01, yb, y1(j), zt(j), zt(j) + hm * Math.cos(a), 0, lin(pick(PACK, R)), { as: { sharp: true } }); continue; }
          const up = [0, Math.sin(a), Math.cos(a)], tk = [0, Math.cos(a), -Math.sin(a)], wm = 0.21;
          for (let x = x0 + 0.012; x + wm <= x1 - 0.01; x += wm + 0.01) {
            const base = [x + wm / 2, yb, zt(j)], c = add(add(base, scl(up, hm / 2)), scl(tk, th / 2));
            m.as('goods.' + j, 'carton', () => rbox(m, c, [1, 0, 0], wm / 2, tk, th / 2, up, hm / 2, 0, lin(pick(PACK, R))), { joint: true, sharp: true });
          }
        } else {
          const hMax = j === nt - 1 ? 0.3 : Math.max(0.08, rise + 0.08);
          st.flat('goods.' + j, x0, x1, y0(j), y1(j), zt(j), hMax, s.goods);
        }
      }
      if (mag) box('back.board', fMat, x0, x1, D / 2 - bb, D / 2, zt(nt - 1) - t, H, 0.002, kF);
      for (const [a, b, j] of [[x0 - 0.018, x0, 0], [x1, x1 + 0.018, 1]]) box('end.' + j, fMat, a, b, -D / 2, D / 2, 0, H, 0.003, kF, g([0, 0, 1]));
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
})();
