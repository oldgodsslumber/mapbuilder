// Display cases for the furniture catalog (FURNITURE_GUIDE.md section 14.1, family 5): the plastic-
// food sample case that stands outside a Japanese restaurant's door (seen from the street, so its far
// view carries the samples too), the jeweler's or pawn shop's showcase counter, the free-standing curio
// tower, the wall glass case of a crafts shop, and the gallery plinth with or without its vitrine; the
// sushi bar's neta case (a low glass case of fish trays standing on the counter top, meta.mount
// 'counter': it stands at z 0, an interior sets it on a top) and the steakhouse's meat case (a
// butcher's refrigerated case of cuts on trays, its curved or flat glass to the dining room, open to
// the staff behind). (Deli and pastry cases are the counter's `case` front.) Front toward -y. Loads after
// js/furnish-equipment.js (it borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, rbox, torus } = K;

  const KIND = {
    sample: { w: [0.9, 1.8], d: [0.4, 0.6], h: [1.3, 1.5], goods: ['food'] },
    jewelry: { w: [1.2, 1.8], d: [0.5, 0.56], h: [0.95, 1.05], goods: ['jewelry', 'antiques'] },
    tower: { w: [0.45, 0.9], d: [0.4, 0.5], h: [1.6, 2.0], goods: ['figurines', 'crafts', 'jewelry', 'games', 'antiques'] },
    wall: { w: [0.9, 2.0], d: [0.35, 0.5], h: [1.8, 2.1], goods: ['crafts', 'figurines', 'games', 'antiques'] },
    plinth: { w: [0.3, 0.6], d: [0.3, 0.6], h: [0.8, 1.1], goods: ['art', 'crafts'] },
    neta: { w: [1.2, 2.4], d: [0.3, 0.35], h: [0.25, 0.3], goods: ['fish'] },
    meat: { w: [1.2, 2.4], d: [0.8, 0.95], h: [1.2, 1.35], goods: ['meat'] },
    // (a conveyor-belt sushi lane: an island w long, the belt's loop down its middle at h, a guests'
    // counter 0.735 m high down each side, a hot-water tap at every seat)
    conveyor: { w: [2.4, 9.6], d: [1.0, 1.3], h: [0.82, 0.92], goods: ['fish'] },
  };
  const BASE = { wood: null, black: 0x1e1e20, white: 0xeeece8, steel: 0xd8dadc, stone: 0x8a8580 };
  const DECK = [0x1a1a24, 0x1e2a4a, 0x5a1a22, 0x2a3a2a, 0xe8e4dc];
  const RISER = [0xb82a26, 0x2a5a3a, 0xe8e2d4, 0x2a2a30];
  const GAME = [0x1a3a8a, 0x1e7a3a, 0xc81e1e, 0x1e1e24, 0xe8e8ec, 0x2a6ad0, 0x7a2a9a];
  const GLAZE = [0x2a4a7a, 0xb84a2a, 0x3a6a4a, 0xe8e0cc, 0x1e1e20, 0x8a2a3a, 0xc89a3a, 0x4a8aa0];
  const BUDGET = { sample: [16000, 1500], jewelry: [12000, 900], tower: [14000, 1600], wall: [14000, 2200], plinth: [3000, 300], neta: [9000, 700], meat: [34000, 1000], conveyor: [40000, 2600] };
  const DETAILS = {
    sample: ['base', 'kick', 'glass', 'post', 'top', 'light', 'riser', 'goods', 'card'],
    jewelry: ['base', 'kick', 'glass', 'post', 'deck', 'light', 'goods', 'door', 'lock'],
    tower: ['base', 'glass', 'post', 'top', 'shelf', 'light', 'goods'],
    wall: ['base', 'door', 'back', 'glass', 'post', 'top', 'shelf', 'light', 'goods'],
    plinth: ['plinth', 'kick', 'goods'],
    neta: ['base', 'glass', 'post', 'top', 'light', 'tray', 'goods'],
    meat: ['base', 'kick', 'glass', 'post', 'top', 'light', 'deck', 'tray', 'goods'],
    conveyor: ['base', 'kick', 'belt', 'divider', 'rail', 'ledge', 'bracket', 'tap', 'teabox', 'plate'],
  };

  F.family({
    id: 'display', name: 'Display cases', kind: 'display',
    budget: (s) => ({ l0: BUDGET[s.kind][0], l1: BUDGET[s.kind][1] }),
    slots: {
      kind: Object.keys(KIND),
      base: ['wood', 'black', 'white', 'steel', 'stone'],
      front: ['box', 'sloped'],
      goods: ['food', 'jewelry', 'figurines', 'crafts', 'art', 'fish', 'meat', 'games', 'antiques'],
      vitrine: ['none', 'acrylic'],
      species: ['oak', 'walnut', 'maple', 'cherry'],
      // (a sushi lane's: how its sides are clad, and what stands over the belt)
      clad: ['plain', 'battens', 'band'],
      over: ['none', 'cover', 'express'],
    },
    late: ['clad', 'over'],
    dims: { w: (s) => KIND[s.kind].w, d: (s) => (s.kind === 'plinth' ? [0, 0] : KIND[s.kind].d), h: (s) => KIND[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('kind') && def('goods') && !KIND[s.kind].goods.includes(s.goods)) out.push(`a ${s.kind} case shows ${KIND[s.kind].goods.join(' or ')}`);
      if (def('kind') && def('front') && s.front === 'sloped' && !['sample', 'neta', 'meat'].includes(s.kind)) out.push('only a food case (the sample case, the neta case, the meat case) has a sloped front');
      if (def('kind') && def('vitrine') && s.vitrine !== 'none' && s.kind !== 'plinth') out.push('a vitrine sits on a plinth');
      if (def('kind') && s.kind !== 'conveyor' && ((def('clad') && s.clad !== 'plain') || (def('over') && s.over !== 'none'))) out.push('battens, a color band, a cover and an express track are a sushi lane\'s');
      if (def('kind') && def('base')) {
        if (s.kind === 'plinth' && !['white', 'black', 'wood'].includes(s.base)) out.push('a plinth is painted or wood');
        if (s.kind === 'sample' && s.base === 'white') out.push('a sample case stands outside: no white base');
        if (s.kind === 'neta' && !['steel', 'black', 'wood'].includes(s.base)) out.push('a neta case sits on a steel cold plate, black or wood');
        if (s.kind === 'meat' && s.base === 'white') out.push('a meat case is steel, wood, black or stone');
        if (s.kind === 'conveyor' && !['wood', 'white', 'black'].includes(s.base)) out.push('a sushi lane is clad in wood, white or black');
      }
      return out;
    },
    styles: {
      shokudo: { kind: ['sample'], base: ['wood', 'steel', 'stone'] },
      pawn: { kind: ['jewelry'], base: ['black', 'wood'] },
      jeweler: { kind: ['jewelry', 'tower'], base: ['wood', 'white', 'black'], goods: ['jewelry'] },
      gifts: { kind: ['tower', 'wall'], goods: ['figurines', 'crafts'] },
      // (an electronics store's locked cases of video games, BIGBOX_PLAN.md)
      games: { kind: ['wall', 'tower'], base: ['black', 'white'], goods: ['games'] },
      crafts: { kind: ['wall', 'tower', 'plinth'], base: ['wood'], goods: ['crafts'] },
      antiques: { kind: ['tower', 'wall', 'jewelry'], base: ['wood'], goods: ['antiques'] },
      gallery: { kind: ['plinth'], base: ['white'], goods: ['art'] },
      sushi: { kind: ['neta'], base: ['steel', 'wood'], goods: ['fish'], species: ['oak', 'maple'] },
      kaiten: { kind: ['conveyor'], base: ['wood', 'white', 'black'], goods: ['fish'], species: ['oak', 'maple'], clad: ['plain'], over: ['none'] },
      lanes: { kind: ['conveyor'], base: ['wood', 'white', 'black'], goods: ['fish'], species: ['oak', 'maple'] },
      steakhouse: { kind: ['meat'], base: ['wood', 'black', 'steel'], goods: ['meat'], species: ['walnut', 'cherry'] },
    },
    palette(s, r) {
      const st = F.STAIN[['natural', 'walnut', 'maple', 'cherry'][['oak', 'walnut', 'maple', 'cherry'].indexOf(s.species)] || 'natural'];
      return { base: BASE[s.base] == null ? st : BASE[s.base], deck: DECK[Math.floor(r() * DECK.length)], riser: RISER[Math.floor(r() * RISER.length)], seed: Math.floor(r() * 1e9) };
    },
    details: (s) => DETAILS[s.kind],
    build: (s, lod, m) => buildCase(s, lod, m),
  });

  function buildCase(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners } = T, rnd = F.rng((s.colors.stock ?? s.colors.seed) | 0);
    const W = s.w, D = s.kind === 'plinth' ? s.w : s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const wood = s.base === 'wood', bMat = wood ? s.species : s.base === 'steel' ? 'stainless' : s.base === 'stone' ? 'granite' : 'powder', kB = lin(s.colors.base);
    const kAl = lin(0xc8ccd0), kGlass = lin(0xd8e8e8), kDark = lin(0x1e1e20), kLight = lin(0xf4f8ff), kWhite = lin(0xf2f0ea);
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } }, grain = wood ? { grain: [1, 0, 0] } : {};
    const probes = [], shelves = [];
    const top = (x, y, lo, hi2) => probes.push({ name: 'height', x, y, range: [lo, hi2] });
    const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
    const shade = (hex, f = 0.12) => { const k = lin(hex), j = 1 + (rnd() - 0.5) * f; return k.map((v) => Math.min(1, v * j)); };

    // ---- the things on show. Each stands on z at (cx, cy), at most `room` tall and `wide` across.
    // At L1 each is one shape at its outline (the lathe's far view), so the case reads full from the
    // street.
    function vase(nm, cx, cy, z, hgt, wide, k, mat = 'gloss') {
      const r = wide / 2, kind = Math.floor(rnd() * 3);
      const prof = kind === 0 ? [[0, r * 0.5], [hgt * 0.06, r * 0.55], [hgt * 0.4, r], [hgt * 0.75, r * 0.6], [hgt * 0.88, r * 0.32], [hgt, r * 0.42]]
        : kind === 1 ? [[0, r * 0.6], [hgt * 0.05, r * 0.66], [hgt * 0.7, r * 0.9], [hgt * 0.9, r], [hgt, r * 0.96]]
          : [[0, r * 0.45], [hgt * 0.1, r * 0.8], [hgt * 0.35, r], [hgt * 0.6, r * 0.85], [hgt, r * 0.25]];
      lathe(nm, mat, [cx, cy, z], [0, 0, 1], prof, N(20, 6), k);
    }
    function figurine(nm, cx, cy, z, hgt, wide, k) {
      // a turned wooden doll: a painted body, a big round head (a kokeshi, or any shelf figure far off)
      const r = Math.min(wide / 2, hgt * 0.2), hr = Math.min(r * 1.05, hgt * 0.2), zh = z + hgt - 2 * hr;
      lathe(nm, 'gloss', [cx, cy, z], [0, 0, 1], [[0, r * 0.85], [hgt * 0.05, r * 0.9], [hgt * 0.5, r * 0.78], [zh - z + Math.min(hr * 0.2, 0.008), r * 0.62], [zh - z + Math.min(hr * 0.3, 0.012), r * 0.4]], N(12, 6), k);
      // at L0 the head stops flat under a hair dome; at L1 it is the whole round head
      const head = hi ? [[0, hr * 0.42], [hr * 0.25, hr * 0.86], [hr * 0.7, hr * 1.0], [hr * 1.05, hr * 0.97]]
        : [[0, hr * 0.42], [hr * 0.25, hr * 0.86], [hr * 0.7, hr * 1.0], [hr * 1.3, hr * 0.86], [hr * 1.75, hr * 0.48], [hr * 2, hr * 0.12]];
      lathe(nm + '.head', 'gloss', [cx, cy, zh], [0, 0, 1], head, N(12, 6), lin(0xf0e2c8));
      if (hi) lathe(nm + '.hair', 'gloss', [cx, cy, zh + hr * 1.04], [0, 0, 1], [[0, hr * 0.99], [hr * 0.3, hr * 0.94], [hr * 0.65, hr * 0.68], [hr * 0.95, hr * 0.14]], 12, lin(0x141414));
    }
    function plateOnStand(nm, cx, cy, z, hgt, wide, k) {
      // a plate leaning back on a little wire stand
      // (the stand runs from the shelf into the plate's back, so the plate rests on it at both levels)
      const r = Math.min(wide / 2, hgt / 2), lean = 0.26, c = [cx, cy, z + r * Math.cos(lean) - 0.001];
      const ax = [0, -Math.cos(lean), Math.sin(lean)];
      lathe(nm, 'gloss', c, ax, [[-0.006, r * 0.97], [-0.002, r], [0.004, r * 0.85], [0.006, r * 0.5]], N(24, 8), k);
      rod(nm + '.stand', 'brass', [cx, cy + r * 0.45, z], [c[0], c[1] + Math.cos(lean) * 0.004, c[2] - Math.sin(lean) * 0.004], 0.003, lin(0xc9a14a), { n: 6 });
    }
    function bowlFood(nm, cx, cy, z, wide) {
      // a ramen or udon bowl: the glazed bowl, the soup, toppings
      const r = wide / 2, kb = lin(pick([0x1e1e20, 0xb82a26, 0xe8e2d4, 0x2a3a5a])), soup = lin(pick([0xc89048, 0xe8c890, 0x9a5a2a, 0xd8a060]));
      lathe(nm, 'gloss', [cx, cy, z], [0, 0, 1], [[0, r * 0.38], [0.008, r * 0.42], [0.016, r * 0.42], [r * 0.45, r * 0.9], [r * 0.62, r]], N(24, 6), kb);
      if (!hi) return;
      lathe(nm + '.soup', 'food', [cx, cy, z + r * 0.62 - 0.012], [0, 0, 1], [[0, r * 0.92], [0.006, r * 0.93]], 24, soup);
      // chashu slices, half an egg, nori, scallions
      for (let i = 0; i < 2; i++) lathe(nm + '.meat.' + i, 'food', [cx - r * 0.3 + i * r * 0.22, cy + r * 0.2, z + r * 0.62 - 0.008 + i * 0.003], [0, 0, 1], [[0, r * 0.26], [0.006, r * 0.25]], 14, shade(0xb07850));
      lathe(nm + '.egg', 'food', [cx + r * 0.38, cy - r * 0.1, z + r * 0.62 - 0.008], [0, 0, 1], [[0, r * 0.17], [0.012, r * 0.14], [0.016, r * 0.05]], 12, lin(0xf0e8d0));
      lathe(nm + '.yolk', 'food', [cx + r * 0.38, cy - r * 0.1, z + r * 0.62 + 0.006], [0, 0, 1], [[0, r * 0.09], [0.004, r * 0.08]], 10, lin(0xe8a030));
      box(nm + '.nori', 'paper', cx - r * 0.05, cx + r * 0.25, cy + r * 0.55, cy + r * 0.55 + 0.004, z + r * 0.62 - 0.01, z + r * 0.62 + r * 0.35, 0, lin(0x1e2a1e), sharp);
    }
    function setMeal(nm, cx, cy, z, wide, deep) {
      // a set meal on a tray: rice, soup, the main dish on a plate, a little side dish
      const f = Math.min(1, wide / 0.34, deep / 0.24), tw = 0.34 * f, td = 0.24 * f, P = (dx, dy) => [cx + dx * f, cy + dy * f];
      box(nm, 'plastic', cx - tw / 2, cx + tw / 2, cy - td / 2, cy + td / 2, z, z + 0.012, 0.003, lin(pick([0x3a2418, 0x1e1e20, 0xa82a22])));
      const z1 = z + 0.012;
      if (!hi) { box(nm + '.dishes', 'food', cx - tw / 2 + 0.02, cx + tw / 2 - 0.02, cy - td / 2 + 0.02, cy + td / 2 - 0.02, z1, z1 + 0.05, 0, lin(0xd8b880)); return; }
      const [rx, ry] = P(-0.105, -0.055), [sx, sy] = P(0, -0.06), [px, py] = P(0.085, 0.045), [dx, dy] = P(-0.105, 0.065);
      lathe(nm + '.rice', 'gloss', [rx, ry, z1], [0, 0, 1], [[0, 0.022 * f], [0.035 * f, 0.048 * f]], 16, kWhite);
      lathe(nm + '.rice.food', 'food', [rx, ry, z1 + 0.034 * f], [0, 0, 1], [[0, 0.046 * f], [0.012 * f, 0.03 * f], [0.018 * f, 0.01 * f]], 14, kWhite);
      lathe(nm + '.soup', 'gloss', [sx, sy, z1], [0, 0, 1], [[0, 0.02 * f], [0.032 * f, 0.044 * f]], 16, lin(0x3a1a14));
      lathe(nm + '.soup.food', 'food', [sx, sy, z1 + 0.032 * f - 0.008], [0, 0, 1], [[0, 0.04 * f], [0.004, 0.04 * f]], 14, lin(0xa87840));
      lathe(nm + '.plate', 'gloss', [px, py, z1], [0, 0, 1], [[0, 0.04 * f], [0.006, 0.07 * f], [0.014, 0.075 * f]], 20, kWhite);
      m.as(nm + '.main', 'food', () => rbox(m, [px, py, z1 + 0.012 + 0.012 * f], [1, 0, 0], 0.045 * f, [0, 1, 0], 0.03 * f, [0, 0, 1], 0.012 * f, 0.008 * f, shade(pick([0xb8702a, 0xc8a050, 0x8a4a2a]))), { joint: true });
      lathe(nm + '.side', 'gloss', [dx, dy, z1], [0, 0, 1], [[0, 0.018 * f], [0.018 * f, 0.03 * f]], 14, lin(0x2a4a7a));
    }
    function parfait(nm, cx, cy, z, hgt) {
      // a tall glass on a stem, layered, cream on top and a cherry
      const h2 = Math.min(hgt - 0.03, 0.2), g0 = z + 0.04;
      lathe(nm + '.foot', 'glass', [cx, cy, z], [0, 0, 1], [[0, 0.032], [0.005, 0.03], [0.008, 0.007], [0.04, 0.007]], N(16, 6), kGlass, { as: { sharp: true } });
      lathe(nm, 'glass', [cx, cy, g0 - 0.002], [0, 0, 1], [[0, 0.016], [0.02, 0.03], [h2 - 0.04, 0.038]], N(16, 6), kGlass, { as: { solid: false, sharp: true } });
      if (!hi) return;
      const L = [0xe8d8b0, 0x6a3a22, 0xe85a6a, 0xf2ece0, 0xc8a040];
      let zz = g0 + 0.002;
      for (let i = 0; i < 3; i++) { const t = (h2 - 0.07) / 3; lathe(nm + '.layer.' + i, 'food', [cx, cy, zz], [0, 0, 1], [[0, 0.018 + (i * 0.016) / 3 + (zz - g0) * 0.08], [t, 0.02 + ((i + 1) * 0.016) / 3 + (zz - g0) * 0.08]], 14, lin(pick(L))); zz += t; }
      lathe(nm + '.cream', 'food', [cx, cy, zz], [0, 0, 1], [[0, 0.036], [0.02, 0.03], [0.034, 0.012]], 14, kWhite);
      lathe(nm + '.cherry', 'food', [cx, cy, zz + 0.03], [0, 0, 1], [[0, 0.006], [0.006, 0.011], [0.016, 0.008]], 10, lin(0xb81a22));
    }
    function card(nm, cx, y, z) {
      // a price card on a little tent
      box(nm, 'paper', cx - 0.03, cx + 0.03, y - 0.002, y + 0.002, z, z + 0.035, 0, kWhite, sharp);
    }
    function ringTray(nm, x0t, x1t, y0t, y1t, z) {
      // a velvet tray of rings standing in slots
      box(nm, 'velvet', x0t, x1t, y0t, y1t, z, z + 0.02, 0.004, lin(s.colors.deck));
      if (!hi) return;
      const n = Math.max(2, Math.floor((x1t - x0t - 0.02) / 0.03)), rows = Math.max(1, Math.floor((y1t - y0t - 0.01) / 0.04));
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const cx = x0t + 0.01 + ((x1t - x0t - 0.02) * (i + 0.5)) / n, cy = y0t + 0.02 + r * 0.04, gold = rnd() < 0.6;
        m.as(nm + '.ring.' + r + '.' + i, gold ? 'brass' : 'chrome', () => torus(m, [cx, cy, z + 0.02 + 0.006], [0, 1, 0], 0.009, 0.0018, 12, 4, gold ? lin(0xd8b04a) : lin(0xe8eaec)), { joint: true, solid: false });
      }
    }
    function watch(nm, cx, cy, z) {
      // a watch on its pillow
      m.as(nm, 'velvet', () => rbox(m, [cx, cy, z + 0.02], [1, 0, 0], 0.03, [0, 1, 0], 0.025, [0, 0, 1], 0.02, 0.015, lin(s.colors.deck)), { joint: true });
      if (!hi) return;
      lathe(nm + '.face', 'chrome', [cx, cy - 0.012, z + 0.03], [0, -1, 0], [[0, 0.019], [0.013, 0.019], [0.015, 0.016]], 16, lin(0xe8eaec));
      lathe(nm + '.dial', 'gloss', [cx, cy - 0.026, z + 0.03], [0, -1, 0], [[0, 0.015], [0.004, 0.015]], 16, pick([kWhite, kDark, lin(0x1e2a4a)]));
    }
    function bust(nm, cx, cy, z, hgt) {
      // a necklace bust: a velvet neck and shoulders, a chain round it
      const h2 = Math.min(hgt, 0.26);
      lathe(nm, 'velvet', [cx, cy, z], [0, 0, 1], [[0, 0.05], [0.01, 0.05], [0.012, 0.03], [h2 * 0.45, 0.06], [h2 * 0.6, 0.06], [h2 * 0.75, 0.03], [h2, 0.026]], N(16, 6), lin(s.colors.deck));
      if (hi) m.as(nm + '.chain', 'brass', () => torus(m, [cx, cy - 0.006, z + h2 * 0.72], [0, 0.4, 1], 0.036, 0.002, 20, 4, lin(0xd8b04a)), { joint: true, solid: false });
    }
    // things for a shelf from xa to xb, front ya, back yb2, standing on z, at most room tall
    function show(tag, xa, xb, ya, yb2, z, room, goods) {
      const deep = yb2 - ya, cy = (ya + yb2) / 2;
      if (goods === 'jewelry') {
        const n = Math.max(1, Math.floor((xb - xa) / 0.15));
        for (let i = 0; i < n; i++) {
          const a = xa + ((xb - xa) * i) / n, b = xa + ((xb - xa) * (i + 1)) / n, cx = (a + b) / 2, what = (i + Math.floor(rnd() * 3)) % 3;
          if (what === 0 && room > 0.15) bust('goods.' + tag + '.' + i, cx, cy, z, room - 0.02);
          else if (what === 1) watch('goods.' + tag + '.' + i, cx, cy, z);
          else ringTray('goods.' + tag + '.' + i, a + 0.015, b - 0.015, ya + 0.01, Math.min(yb2 - 0.01, ya + 0.13), z);
        }
        return;
      }
      if (goods === 'games') {
        // (video game cases standing spine out, a console's box every so often; far off, one block)
        const hG = Math.min(room - 0.02, 0.19), dG = Math.min(deep - 0.01, 0.135);
        if (!hi) { box('goods.' + tag, 'plastic', xa, xb, ya, ya + dG, z, z + hG * 0.95, 0, shade(pick(GAME))); return; }
        let x = xa, i = 0;
        while (x + 0.016 <= xb) {
          const big = rnd() < 0.08 && x + 0.1 <= xb, w = big ? 0.1 : 0.016, h = big ? Math.min(hG, 0.17) : hG * (0.92 + rnd() * 0.08);
          box('goods.' + tag + '.' + i++, 'plastic', x, x + w - 0.002, ya, ya + (big ? Math.min(dG, 0.12) : dG), z, z + h, 0, shade(pick(big ? [0xe8e8ec, 0x1e1e22] : GAME)), sharp);
          x += w;
        }
        return;
      }
      if (goods === 'antiques') {
        // (an antiques case: china on stands, silver, cut glass, a figure, a teapot; each slot its own)
        const n = Math.max(1, Math.floor((xb - xa) / 0.15));
        for (let i = 0; i < n; i++) {
          const cx = xa + ((xb - xa) * (i + 0.5)) / n, wide = Math.min((xb - xa) / n - 0.03, deep - 0.03, 0.18), hgt = Math.min(room - 0.02, 0.3), nm = 'goods.' + tag + '.' + i, what = Math.floor(rnd() * 5);
          if (what === 0) plateOnStand(nm, cx, cy, z, hgt, wide, shade(pick(GLAZE)));
          else if (what === 1) vase(nm, cx, cy, z, hgt * (0.6 + rnd() * 0.4), wide * 0.8, lin(0xd0d4d8), 'chrome');
          else if (what === 2) lathe(nm, 'glass', [cx, cy, z], [0, 0, 1], [[0, wide * 0.3], [hgt * 0.08, wide * 0.42], [hgt * 0.45, wide * 0.4], [hgt * 0.62, wide * 0.12], [hgt * 0.85, wide * 0.1], [hgt, wide * 0.16]], N(16, 6), lin(0xc8dcd8));
          else if (what === 3) figurine(nm, cx, cy, z, hgt * (0.6 + rnd() * 0.3), wide, shade(pick(GLAZE)));
          else {
            const r = wide * 0.42, h = Math.min(hgt, r * 2.2);
            lathe(nm, 'chrome', [cx, cy, z], [0, 0, 1], [[0, r * 0.6], [h * 0.1, r * 0.75], [h * 0.45, r], [h * 0.8, r * 0.7], [h * 0.86, r * 0.3], [h, r * 0.2]], N(16, 6), lin(0xd0d4d8));
            if (hi) rod(nm + '.spout', 'chrome', [cx + r * 0.7, cy, z + h * 0.3], [cx + r * 1.15, cy, z + h * 0.7], 0.005, lin(0xd0d4d8), { n: 6 });
          }
        }
        return;
      }
      const n = Math.max(1, Math.floor((xb - xa) / (goods === 'art' ? 0.3 : 0.16)));
      for (let i = 0; i < n; i++) {
        const cx = xa + ((xb - xa) * (i + 0.5)) / n, wide = Math.min((xb - xa) / n - 0.03, deep - 0.03, 0.2), hgt = Math.min(room - 0.02, 0.35), nm = 'goods.' + tag + '.' + i, k = shade(pick(GLAZE));
        if (goods === 'figurines') figurine(nm, cx, cy, z, hgt * (0.6 + rnd() * 0.4), wide, k);
        else if (goods === 'crafts') (rnd() < 0.5 ? vase : plateOnStand)(nm, cx, cy, z, hgt * (0.6 + rnd() * 0.4), wide, k);
        else vase(nm, cx, cy, z, hgt, wide, k, rnd() < 0.4 ? 'brass' : 'gloss');
      }
    }
    // a glass box from zb to zt over x0g..x1g, front line from (yA, zb) to (yB, zt), back at ybk;
    // panes are open shells (what stands inside is seen through them)
    function glassBox(tag, x0g, x1g, yA, yB, ybk, zb, zt) {
      const t = 0.006;
      zb += 0.001; zt -= 0.001; // (clear of the posts' ends, so no faces share a plane)
      if (Math.abs(yB - yA) < 1e-6) box(tag + '.front', 'glass.case', x0g + t, x1g - t, yA, yA + t, zb, zt, 0, kGlass, pane);
      else T.tslab(tag + '.front', 'glass.case', x0g + t, x1g - t, [0, yA + t / 2, zb], [0, yB + t / 2, zt], t, kGlass, { sharp: true, solid: false });
      const side = [[yA, zb], [ybk, zb], [ybk, zt], [yB, zt]];
      for (const [a, j] of [[x0g, 0], [x1g - t, 1]]) m.as(tag + '.side.' + j, 'glass.case', () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, F.densify(side, hi ? 0.25 : 0.9), a, a + t, 0, kGlass, { nE: 1, nT: 1 }), { joint: true, sharp: true, solid: false });
    }

    switch (s.kind) {
      case 'sample': {
        // ---- the plastic-food sample case: a cabinet base, a glass box on it with a lit top, steps
        // of cloth-covered risers inside, a dish on each step with its price card
        const zb = H - 0.6, zt = H - 0.06, sloped = s.front === 'sloped', yA = yf + 0.012, yB = sloped ? yf + 0.12 : yA;
        box('kick', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0, 0.06, 0.003, kDark);
        box('base', bMat, x0, x1, yf, yb, 0.06, zb, 0.006, kB, grain);
        if (hi) box('base.door', bMat, x0 + 0.04, x1 - 0.04, yb - 0.002, yb + 0.004, 0.1, zb - 0.05, 0.002, kB, grain);
        for (const [x, y, i] of corners(x0, x1 - 0.02, yf, yb - 0.02)) box('post.' + i, 'aluminum', x, x + 0.02, y, y + 0.02, zb, zt, 0.003, kAl);
        glassBox('glass', x0 + 0.004, x1 - 0.004, yA, yB, yb - 0.02, zb, zt);
        box('glass.back', 'glass.case', x0 + 0.02, x1 - 0.02, yb - 0.014, yb - 0.008, zb, zt, 0, kGlass, pane);
        box('top', 'aluminum', x0, x1, Math.min(yf, yB - 0.01), yb, zt, H, 0.004, kAl);
        if (hi) box('light', 'screen', x0 + 0.04, x1 - 0.04, yB + 0.03, yB + 0.06, zt - 0.006, zt, 0, kLight, sharp);
        // the steps
        const nt = D >= 0.5 ? 3 : 2, y0s = Math.max(yA, yB) + 0.02, sd = (yb - 0.03 - y0s) / nt, rise = Math.min(0.12, (zt - zb - 0.3) / Math.max(1, nt - 1)), kR = lin(s.colors.riser);
        for (let k = 0; k < nt; k++) {
          const ys0 = y0s + k * sd, zs = zb + k * rise;
          if (k > 0) box('riser.' + k, 'felt', x0 + 0.02, x1 - 0.02, ys0, k === nt - 1 ? yb - 0.03 : ys0 + sd, zb, zs, 0.002, kR);
          const room = zt - zs - 0.02, nd = Math.max(1, Math.floor((W - 0.06) / 0.28));
          for (let i = 0; i < nd; i++) {
            const a = x0 + 0.03 + ((W - 0.06) * i) / nd, b = x0 + 0.03 + ((W - 0.06) * (i + 1)) / nd, cx = (a + b) / 2, cy = ys0 + sd / 2 + 0.01, nm = 'goods.' + k + '.' + i, what = (k + i + Math.floor(rnd() * 3)) % 3;
            if (what === 0) bowlFood(nm, cx, cy, zs, Math.min(b - a - 0.05, sd - 0.03, 0.19));
            else if (what === 1) setMeal(nm, cx, cy, zs, b - a - 0.04, sd - 0.02);
            else parfait(nm, cx, cy, zs, room);
            if (hi) card('card.' + k + '.' + i, cx, ys0 + 0.012, zs);
          }
        }
        top(x0 + 0.01, 0, KIND.sample.h[0], KIND.sample.h[1]);
        return { probes, shelves, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
      }
      case 'jewelry': {
        // ---- the showcase counter: a cabinet with sliding doors on the staff side, a glass case on
        // it, a velvet deck, a light along the top
        const zg = H - 0.26, zt = H - 0.012;
        box('kick', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0, 0.08, 0.003, kDark);
        box('base', bMat, x0, x1, yf, yb, 0.08, zg, 0.006, kB, grain);
        for (const [a, b, j] of [[x0 + 0.03, 0.005, 0], [-0.005, x1 - 0.03, 1]]) box('door.' + j, bMat, a, b, yb + (j ? 0.001 : 0.006), yb + (j ? 0.006 : 0.011), 0.12, zg - 0.04, 0.002, kB, grain);
        if (hi) lathe('lock', 'chrome', [-0.04, yb + 0.011, zg - 0.08], [0, 1, 0], [[0, 0.008], [0.006, 0.008]], 12, lin(0xe8eaec));
        for (const [x, y, i] of corners(x0, x1 - 0.02, yf, yb - 0.02)) box('post.' + i, 'aluminum', x, x + 0.02, y, y + 0.02, zg, zt, 0.003, kAl);
        glassBox('glass', x0 + 0.004, x1 - 0.004, yf + 0.004, yf + 0.004, yb - 0.02, zg, zt);
        box('glass.top', 'glass.case', x0, x1, yf, yb, zt, H, 0, kGlass, sharp);
        box('glass.back.0', 'glass.case', x0 + 0.02, 0.01, yb - 0.016, yb - 0.01, zg, zt, 0, kGlass, pane);
        box('glass.back.1', 'glass.case', -0.01, x1 - 0.02, yb - 0.026, yb - 0.02, zg, zt, 0, kGlass, pane);
        box('deck', 'velvet', x0 + 0.02, x1 - 0.02, yf + 0.012, yb - 0.03, zg, zg + 0.02, 0.003, lin(s.colors.deck));
        box('light', 'screen', x0 + 0.03, x1 - 0.03, yf + 0.02, yf + 0.04, zt - 0.006, zt, 0, kLight, sharp);
        show('deck', x0 + 0.04, x1 - 0.04, yf + 0.03, yb - 0.05, zg + 0.02, zt - zg - 0.04, 'jewelry');
        top(x0 + 0.01, 0, KIND.jewelry.h[0], KIND.jewelry.h[1]);
        return { probes, shelves, mount: 'floor', clearance: { front: 0.6, back: 0.8, side: 0 } };
      }
      case 'tower':
      case 'wall': {
        // ---- the curio tower (glass all round) and the wall case (a cupboard below, a solid back)
        const tower = s.kind === 'tower', zb = tower ? 0.1 : 0.85, zt = H - 0.07;
        if (tower) box('base', bMat, x0, x1, yf, yb, 0, zb, 0.006, kB, grain);
        else {
          box('base', bMat, x0, x1, yf, yb, 0, zb, 0.006, kB, grain);
          const nd = Math.max(1, Math.round(W / 0.5));
          for (let i = 0; i < nd; i++) {
            const a = x0 + 0.02 + ((W - 0.04) * i) / nd, b = x0 + 0.02 + ((W - 0.04) * (i + 1)) / nd;
            box('door.' + i, bMat, a + 0.003, b - 0.003, yf - 0.018, yf + 0.002, 0.1, zb - 0.05, 0.003, kB, grain);
            if (hi) lathe('door.' + i + '.knob', 'brass', [i % 2 ? a + 0.04 : b - 0.04, yf - 0.018, zb - 0.15], [0, -1, 0], [[0, 0.008], [0.01, 0.012], [0.018, 0.009]], 12, lin(0xc9a14a));
          }
          box('back', bMat, x0, x1, yb - 0.02, yb, zb, zt, 0.004, kB, grain);
        }
        for (const [x, y, i] of corners(x0, x1 - 0.022, yf, yb - (tower ? 0.022 : 0.043))) box('post.' + i, tower ? 'aluminum' : bMat, x, x + 0.022, y, y + 0.022, zb, zt, 0.003, tower ? kAl : kB, tower ? {} : grain);
        glassBox('glass', x0 + 0.004, x1 - 0.004, yf + 0.004, yf + 0.004, yb - (tower ? 0.004 : 0.02), zb, zt);
        if (tower) box('glass.back', 'glass.case', x0 + 0.022, x1 - 0.022, yb - 0.01, yb - 0.004, zb, zt, 0, kGlass, pane);
        box('top', bMat, x0 - 0.01, x1 + 0.01, yf - 0.01, yb, zt, H, 0.006, tower ? kB : kB, grain);
        if (hi) box('light', 'screen', x0 + 0.04, x1 - 0.04, yf + 0.04, yf + 0.07, zt - 0.006, zt, 0, kLight, sharp);
        // glass shelves on clips at the posts
        const ns = Math.max(2, Math.round((zt - zb) / 0.34)), pitch = (zt - zb) / ns;
        const ybk = yb - (tower ? 0.012 : 0.022);
        for (let k = 0; k < ns; k++) {
          const z = zb + k * pitch;
          if (k > 0) box('shelf.' + k, 'glass.case', x0 + 0.01, x1 - 0.01, yf + 0.012, ybk, z - 0.008, z, 0, kGlass, sharp);
          show('s' + k, x0 + 0.03, x1 - 0.03, yf + 0.03, ybk - 0.01, z, pitch - 0.02, s.goods);
          shelves.push({ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, ybk - 0.01], z });
        }
        top(x0 + 0.03, 0, KIND[s.kind].h[0], KIND[s.kind].h[1]);
        return { probes, shelves, mount: 'floor', clearance: { front: 0.7, back: tower ? 0.4 : 0, side: tower ? 0.4 : 0 } };
      }
      case 'neta':
      case 'meat': {
        // ---- the food cases: the sushi bar's neta case (a cold plate on the counter, a low glass
        // box over trays of fish, the chef's side open) and the steakhouse's meat case (a cabinet, a
        // steel deck of cuts on trays, glass to the room, sliding panes on the staff's side)
        const neta = s.kind === 'neta', sloped = s.front === 'sloped';
        const zb = neta ? 0.035 : H - 0.42, zt = H - (neta ? 0.01 : 0.05), yA = yf + 0.004, yB = sloped ? yf + (neta ? 0.08 : 0.2) : yA, pw = neta ? 0.012 : 0.02;
        if (!neta) box('kick', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0, 0.08, 0.003, kDark);
        box('base', bMat, x0, x1, yf, yb, neta ? 0 : 0.08, zb, neta ? 0.004 : 0.006, kB, grain);
        if (!neta && hi) { const kG = lin(s.base === 'steel' ? 0x7a1c1e : 0xd0a850), y = yf; F.words(m, 'base.text', 'gloss', ['PRIME CUTS', 'DRY AGED', 'BUTCHER'][Math.floor(W * 1000) % 3], 0, 0.42, 0.15, y - 0.0036, y + 0.0004, kG, { wide: W * 0.6 }); F.rim((a, b, e, f) => box('base.line', 'gloss', a, b, y - 0.0036, y + 0.0004, e, f, 0, kG, sharp), x0 + 0.06, x1 - 0.06, 0.16, zb - 0.07, 0.008); }
        if (!neta) box('deck', 'stainless', x0 + 0.02, x1 - 0.02, yf + 0.012, yb - 0.03, zb, zb + 0.012, 0.002, lin(0xd8dadc));
        const zd = neta ? zb : zb + 0.012;
        // (posts at the back corners; a flat front's at the front ones too)
        const posts = corners(x0, x1 - pw, yf, yb - pw).filter(([, y]) => !sloped || y > 0);
        for (const [x, y, i] of posts) box('post.' + i, 'aluminum', x, x + pw, y, y + pw, zb, zt, 0.002, kAl);
        glassBox('glass', x0 + 0.004, x1 - 0.004, yA, yB, yb - pw, zb, zt);
        if (!neta) { box('glass.back.0', 'glass.case', x0 + 0.02, 0.01, yb - 0.016, yb - 0.01, zd, zt, 0, kGlass, pane); box('glass.back.1', 'glass.case', -0.01, x1 - 0.02, yb - 0.026, yb - 0.02, zd, zt, 0, kGlass, pane); }
        // the top: glass over the trays, a metal rail along its back carrying the light
        const rail = neta ? 0.05 : 0.08;
        box('top', 'aluminum', x0, x1, yb - rail, yb, zt, H, 0.003, kAl);
        box('top.glass', 'glass.case', x0 + 0.004, x1 - 0.004, Math.min(yB, yA) - 0.002, yb - rail, zt, zt + 0.006, 0, kGlass, sharp);
        box('light', 'screen', x0 + 0.03, x1 - 0.03, yb - rail + 0.01, yb - 0.032, zt - 0.006, zt, 0, kLight, sharp);
        // the trays across the case, the goods on them
        const ty0 = Math.max(yA, yB) + 0.015, ty1 = yb - (neta ? pw + 0.01 : 0.04), nT = Math.max(2, Math.floor((W - 0.04) / (neta ? 0.24 : 0.36))), tw = (W - 0.04) / nT;
        const kTray = lin(neta ? (s.base === 'wood' ? 0x2a1e18 : 0x1a1a1c) : 0xe8e6e0);
        const FISH = [0x9a1e24, 0xe8743a, 0xf0e4d8, 0xb8283a, 0xe8b8a0, 0xd8d0c0, 0xf09a3a], LEAF = lin(0x3a7a2a);
        // (far off: one strip of trays, one band of goods on it)
        if (!hi) {
          box('tray', 'plastic', x0 + 0.028, x1 - 0.028, ty0, ty1, zd, zd + 0.012, 0, kTray, sharp);
          box('goods', 'food', x0 + 0.05, x1 - 0.05, ty0 + 0.02, ty1 - 0.02, zd + 0.012, zd + 0.012 + (neta ? Math.min(0.045, zt - zd - 0.045) : 0.03), 0, lin(neta ? 0xc84a3a : 0x8a2224), sharp);
        }
        for (let i = 0; i < (hi ? nT : 0); i++) {
          const a = x0 + 0.02 + i * tw + 0.008, b = a + tw - 0.016, cyT = (ty0 + ty1) / 2, nm = 'goods.' + i;
          box('tray.' + i, neta ? 'gloss' : 'plastic', a, b, ty0, ty1, zd, zd + 0.012, 0.003, kTray);
          const zg = zd + 0.012;
          if (neta) {
            // a leaf of shiso under a block of fish (a saku of tuna, salmon, yellowtail...), a second
            // block or a heap of roe beside it on a wide tray
            box(nm + '.leaf', 'food', a + 0.01, b - 0.01, ty0 + 0.012, ty1 - 0.012, zg, zg + 0.003, 0, LEAF, sharp);
            const nb = b - a > 0.2 ? 2 : 1, bw = (b - a - 0.03) / nb;
            for (let k = 0; k < nb; k++) {
              const fx = a + 0.015 + (k + 0.5) * bw, hf = Math.min(0.045, zt - zg - 0.03);
              m.as(nm + '.' + k, 'food', () => rbox(m, [fx, cyT, zg + 0.003 + hf / 2], [1, 0, 0], bw / 2 - 0.008, [0, 1, 0], Math.min(0.055, (ty1 - ty0) / 2 - 0.02), [0, 0, 1], hf / 2, hi ? 0.006 : 0, shade(pick(FISH))), { joint: true });
            }
          } else {
            // one cut to a tray, laid out as a butcher does (F.meats), parsley along the front, its card
            const B9 = F.meats(m), L9 = F.larder(m), sd = i * 3.1 + Math.floor(rnd() * 60), id = (i * 3 + Math.floor(s.w * 700)) % 8, RED = [0x9c2028, 0x8a1c26, 0xa82c2c], k0 = shade(RED[i % 3]), a1 = a + 0.012, b1 = b - 0.012, c1 = ty0 + 0.062, d1 = ty1 - 0.012, g9 = nm + '.cuts', LEAN = 0.34;
            const lay = (cols, w, l, kind, k, pitch) => { const cw = (b1 - a1) / cols, rows = Math.max(1, Math.floor((d1 - c1 - l * 0.9) / pitch) + 1); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const y = c1 + l * 0.5 + r * pitch, x = a1 + (q + 0.5) * cw, t = 0.1 * Math.sin(sd + r * 5 + q * 3), v = [-Math.sin(t) * Math.cos(LEAN), Math.cos(t) * Math.cos(LEAN), Math.sin(LEAN)], u = [Math.cos(t), Math.sin(t), 0]; B9.steak(g9, { o: [x, y, zg + (l / 2) * Math.sin(LEAN) - 0.001], u, v, w: K.cross(u, v) }, w, l, kind, k, sd + r + q * 7, 0.017); } };
            if (id === 0) lay(2, 0.142, 0.118, 0, k0, 0.075); else if (id === 1) lay(2, 0.138, 0.15, 1, k0, 0.085); else if (id === 2) B9.mince(g9, a1, b1, c1 - 0.004, d1, zg - 0.0005, 0.062, k0, sd);
            else if (id === 3) B9.links(g9, a1, b1, c1, d1, zg - 0.0005, shade(0xb8685a), sd); else if (id === 4) lay(3, 0.086, 0.1, 2, shade(0xa83a3c), 0.07);
            else if (id === 5) for (const q of [0.25, 0.75]) { const nr = Math.max(1, Math.round((d1 - c1) / 0.24)), l = (d1 - c1) / nr; for (let r = 0; r < nr; r++) B9.roast(g9, a1 + (b1 - a1) * q, c1 + r * l + 0.006, c1 + (r + 1) * l - 0.012, zg - 0.0005, 0.064, k0, sd + q + r * 3); } else if (id === 6) { const nr = Math.floor((d1 - c1) / 0.058); for (let r = 0; r < nr; r++) for (let q = 0; q < 2; q++) B9.drum(g9, a1 + 0.012 + q * (b1 - a1) * 0.5, c1 + 0.03 + r * 0.058, zg - 0.0005, 0, 0.135, shade(0xf0c8a8)); }
            else { const h = (d1 - c1 - 0.01) / 2; for (const q of [0, 1]) B9.bacon(g9, a1, b1 - 0.012, c1 + q * (h + 0.01), c1 + q * (h + 0.01) + h, zg - 0.0002, sd + q); }
            for (let q = 0; q < 7; q++) { const x = a + 0.03 + (q * (b - a - 0.06)) / 6; if (Math.abs(x - (a + b) / 2) < 0.052) continue; for (const e of [-1, 0, 1]) lathe(nm + '.garnish', 'food', [x + e * 0.009, ty0 + 0.026 + 0.005 * (e % 2 ? 1 : -1), zg - 0.0005], [e * 0.5, -0.2, 1], [[0, 0.003], [0.009, 0.0105], [0.015, 0.0045]], 5, shade(e ? 0x3a7a2a : 0x55963a, 0.3)); }
            L9.card(nm, (a + b) / 2, ty0 + 0.024, zg - 0.0003, 0.09, ['RIBEYE', 'T-BONE', 'GROUND BEEF', 'SAUSAGE', 'LAMB CHOPS', 'ROAST', 'DRUMSTICKS', 'BACON'][id], F.JP ? [980, 1180, 398, 428, 780, 698, 198, 358][id] + '円' : '$' + [19, 17, 7, 8, 15, 11, 4, 9][id]);
          }
        }
        top(x0 + 0.01, yb - 0.02, KIND[s.kind].h[0], KIND[s.kind].h[1]);
        return neta ? { probes, shelves, mount: 'counter', clearance: { front: 0.3, back: 0.6, side: 0 } } : { probes, shelves, mount: 'floor', clearance: { front: 0.9, back: 0.8, side: 0 } };
      }
      case 'plinth': {
        // ---- the gallery plinth: a painted (or wood) box on a shadow-gap kick, a piece on top, in an
        // acrylic vitrine or not
        box('kick', 'powder', x0 + 0.015, x1 - 0.015, yf + 0.015, yb - 0.015, 0, 0.04, 0.002, kDark);
        { const e = hi ? 0.0065 : 0; box('plinth', bMat, x0 + e, x1 - e, yf + e, yb - e, 0.04, H, 0.003, kB, grain); if (hi && F.plinthDress) F.plinthDress(box, x1 - e, yb - e, 0.04, H, s.base, kB, Math.round((s.w * 7 + s.h * 13) * 1000)); }
        const vit = s.vitrine === 'acrylic', room = vit ? 0.32 : 0.5;
        if (vit) {
          const vt = 0.005, zv = H + 0.36;
          if (hi) {
            glassBox('vitrine', x0 + 0.01, x1 - 0.01, yf + 0.01, yf + 0.01, yb - 0.01, H, zv);
            box('vitrine.back', 'glass.case', x0 + 0.01 + vt, x1 - 0.01 - vt, yb - 0.011 - vt, yb - 0.011, H, zv, 0, kGlass, pane); // (1 mm inside the sides' back edges)
            box('vitrine.top', 'glass.case', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, zv, zv + vt, 0, kGlass, pane);
          } else box('vitrine', 'glass.case', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, H + 0.001, zv + vt, 0, kGlass, pane); // (far off, one clear block)
        }
        const k = shade(pick(GLAZE)), wide = Math.min(W - 0.08, 0.3);
        if (s.goods === 'art') vase('goods', 0, 0, H, room * (0.7 + rnd() * 0.3), wide, k, rnd() < 0.5 ? 'brass' : 'gloss');
        else (rnd() < 0.5 ? vase : plateOnStand)('goods', 0, 0, H, room * 0.8, wide, k);
        top(x0 + 0.0085, 0, KIND.plinth.h[0], KIND.plinth.h[1]);
        return { probes, surfaces: [], mount: 'floor', clearance: { front: 0.6, back: 0.6, side: 0.6 } };
      }
    }
    if (s.kind === 'conveyor') {
      // ---- the sushi lane: the core (the belt's housing on a kick) down the middle, the belt's slats
      // in a loop round a raised divider, steel rails along the belt's edges, the guests' counters
      // down both sides on brackets, a hot-water tap over each seat's place and a tea box by it, and
      // plates of sushi riding the belt
      const cw = 0.23, zl = 0.735, zB = H - 0.05, zc = H - 0.07, kSt = lin(0xd0d4d6);
      box('kick', 'powder', x0 + 0.05, x1 - 0.05, -cw + 0.03, cw - 0.03, 0, 0.1, 0.003, kDark);
      box('base', bMat, x0, x1, -cw, cw, 0.1, zc, 0.004, kB, grain);
      box('belt', 'rubber', x0 + 0.02, x1 - 0.02, -cw + 0.02, cw - 0.02, zc, zB, hi ? 0.004 : 0, lin(0x2a2c30));
      box('divider', 'stainless', x0 + 0.24, x1 - 0.24, -0.04, 0.04, zB, H, 0.004, kSt);
      for (const [a, b, j] of [[-cw, -cw + 0.02, 0], [cw - 0.02, cw, 1]]) box('rail.' + j, 'stainless', x0, x1, a, b, zc, zB + 0.02, 0.003, kSt);
      for (const [a, b, j] of [[x0, x0 + 0.02, 2], [x1 - 0.02, x1, 3]]) box('rail.' + j, 'stainless', a, b, -cw + 0.02, cw - 0.02, zc, zB + 0.02, 0.003, kSt);
      const lw = D / 2 - cw;
      for (const sg of [-1, 1]) {
        const j = sg < 0 ? 0 : 1, ya = sg < 0 ? yf : cw, yb2 = sg < 0 ? -cw : yb;
        box('ledge.' + j, bMat, x0, x1, ya, yb2, zl - 0.035, zl, 0.004, kB, grain);
        const nb = Math.max(2, Math.ceil(W / 1.2) + 1);
        for (let i = 0; i < nb; i++) { const bx = x0 + 0.1 + ((W - 0.2) * i) / (nb - 1); box('bracket.' + j + '.' + i, 'powder', bx - 0.012, bx + 0.012, sg < 0 ? -cw - lw * 0.6 : cw, sg < 0 ? -cw : cw + lw * 0.6, zl - 0.18, zl - 0.035, 0.002, kDark); }
        // the seats' places along this side, 0.62 m apart: a tap on the core's face, a tea box on the counter
        // (the tap 45 mm over the counter or more, its spout clear of it: a low lane's tap on the rail)
        const ns = Math.max(1, Math.floor((W - 0.1) / 0.62)), zt = Math.max(zl + 0.045, Math.min(zl + 0.09, zc - 0.03));
        for (let i = 0; i < ns; i++) {
          const x = x0 + (W - 0.62 * ns) / 2 + 0.62 * (i + 0.5), yF = sg * cw, yO = sg * (cw + 0.055);
          rod('tap.' + j + '.' + i, 'chrome', [x, yF - sg * 0.004, zt], [x, yO, zt], 0.008, kSt, { n: N(8, 4) });
          rod('tap.' + j + '.' + i + '.spout', 'chrome', [x, yO, zt + 0.006], [x, yO, Math.max(zt - 0.03, zl + 0.012)], 0.006, kSt, { n: N(8, 4) });
          if (hi) box('tap.' + j + '.' + i + '.button', 'plastic', x + 0.012, x + 0.04, Math.min(yF - sg * 0.002, yF + sg * 0.012), Math.max(yF - sg * 0.002, yF + sg * 0.012), zt - 0.012, zt + 0.012, 0.002, lin(0xc02a22));
          if (hi || i % 2 === 0) box('teabox.' + j + '.' + i, 'walnut', x + 0.14, x + 0.24, sg < 0 ? -cw - 0.09 : cw + 0.01, sg < 0 ? -cw - 0.01 : cw + 0.09, zl, zl + 0.075, hi ? 0.006 : 0, lin(0x3a2418));
        }
      }
      // plates on both runs of the belt, a gap here and there, two pieces of sushi on each
      const PLATE = [0x2a4a8a, 0xb82a26, 0xc89a3a, 0x1e1e20, 0xf0ece4, 0x3a7a4a], FISH = [0x9a1e24, 0xe8743a, 0xf0e4d8, 0xb8283a, 0xe8b8a0, 0xf0c040];
      const pr = 0.068, np = Math.floor((W - 0.6) / 0.36);
      let pn = 0;
      for (const yc of [-(cw - 0.02 + 0.04) / 2, (cw - 0.02 + 0.04) / 2]) for (let i = 0; i < np; i++) {
        if (rnd() < 0.22 || (!hi && i % 2)) continue;
        const x = x0 + 0.3 + (W - 0.6 - 0.36 * (np - 1)) / 2 + 0.36 * i, nm = 'plate.' + pn++;
        lathe(nm, 'gloss', [x, yc, zB], [0, 0, 1], hi ? [[0, pr * 0.55], [0.006, pr * 0.6], [0.012, pr], [0.016, pr * 0.96]] : [[0, pr], [0.016, pr]], N(20, 6), lin(PLATE[Math.floor(rnd() * PLATE.length)]));
        if (!hi) continue;
        const kf = shade(FISH[Math.floor(rnd() * FISH.length)]);
        for (const dy of [-0.024, 0.024]) {
          box(nm + '.rice', 'food', x - 0.035, x + 0.035, yc + dy - 0.014, yc + dy + 0.014, zB + 0.012, zB + 0.034, 0.008, kWhite);
          box(nm + '.fish', 'food', x - 0.042, x + 0.042, yc + dy - 0.017, yc + dy + 0.017, zB + 0.034, zB + 0.044, 0.004, kf);
        }
      }
      // the sides under the counters: upright battens, or a band in the shop's color
      const kBand = lin([0xb82a26, 0x2a4a8a, 0x2e6a4a, 0xd8862a][Math.abs(s.colors.seed | 0) % 4]);
      if (s.clad === 'band') for (const sg of [-1, 1]) box('band.' + (sg < 0 ? 0 : 1), 'powder', x0 + 0.002, x1 - 0.002, sg < 0 ? -cw - 0.006 : cw - 0.002, sg < 0 ? -cw + 0.002 : cw + 0.006, 0.2, 0.44, 0, kBand, sharp);
      if (s.clad === 'battens' && hi) for (const sg of [-1, 1]) { const n = Math.round((W - 0.06) / 0.11); for (let i = 0; i <= n; i++) { const x = x0 + 0.03 + ((W - 0.06) * i) / n; box('batten.' + (sg < 0 ? 0 : 1) + '.' + i, bMat, x - 0.016, x + 0.016, sg < 0 ? -cw - 0.014 : cw - 0.002, sg < 0 ? -cw + 0.002 : cw + 0.014, 0.12, zl - 0.2, 0, kB, Object.assign({ grain: [0, 0, 1] }, sharp)); } }
      // over the belt, on posts from the divider: a clear cover, or the express track that brings what was
      // ordered, its little train on it
      if (s.over === 'cover' || s.over === 'express') {
        const zo = H + (s.over === 'cover' ? 0.24 : 0.2), n = Math.max(2, Math.round((W - 0.7) / 1.3) + 1);
        for (let i = 0; i < n; i++) { const x = x0 + 0.35 + ((W - 0.7) * i) / (n - 1); rod('post.' + i, 'chrome', [x, 0, H - 0.004], [x, 0, zo + (s.over === 'cover' ? 0.001 : 0.008)], 0.011, kSt, { n: N(10, 4) }); }
        if (s.over === 'cover') {
          box('cover', 'glass.case', x0 + 0.1, x1 - 0.1, -0.2, 0.2, zo, zo + 0.006, 0, kGlass, pane);
          for (const sg of [-1, 1]) box('cover.lip.' + (sg < 0 ? 0 : 1), 'glass', x0 + 0.1, x1 - 0.1, sg * 0.2 - 0.003, sg * 0.2 + 0.003, zo - 0.07, zo + 0.006, 0, kGlass, pane);
        } else {
          box('track', 'stainless', x0 + 0.15, x1 - 0.15, -0.085, 0.085, zo, zo + 0.02, 0.003, kSt);
          for (const sg of [-1, 1]) box('track.rail.' + (sg < 0 ? 0 : 1), 'stainless', x0 + 0.156, x1 - 0.156, sg * 0.082 - 0.006, sg * 0.082 + 0.006, zo + 0.015, zo + 0.04, hi ? 0.002 : 0, kSt);
          const tx = x0 + 0.5 + rnd() * (W - 1.2);
          box('train', 'plastic', tx, tx + 0.34, -0.055, 0.055, zo + 0.019, zo + 0.062, N(0.012, 0), kWhite);
          box('train.cab', 'plastic', tx + 0.24, tx + 0.33, -0.05, 0.05, zo + 0.055, zo + 0.1, N(0.016, 0), kWhite);
          if (hi) { for (const sg of [-1, 1]) box('train.stripe.' + (sg < 0 ? 0 : 1), 'plastic', tx + 0.02, tx + 0.32, sg * 0.0545 - 0.0025, sg * 0.0545 + 0.0025, zo + 0.034, zo + 0.044, 0, kBand, sharp); lathe('train.plate', 'gloss', [tx + 0.12, 0, zo + 0.061], [0, 0, 1], [[0, 0.036], [0.006, 0.04], [0.012, 0.066], [0.016, 0.063]], 18, lin(0xc02a22)); box('train.sushi', 'food', tx + 0.085, tx + 0.155, -0.018, 0.018, zo + 0.072, zo + 0.1, 0.007, lin(0xe8743a)); }
        }
        top(x0 + 0.62, yf + 0.03, zl - 0.003, zl + 0.003);
      } else top(x0 + 0.4, 0, KIND.conveyor.h[0], KIND.conveyor.h[1]);
      return { probes, surfaces: [{ rect: [x0 + 0.05, yf + 0.03, x1 - 0.05, -cw - 0.1], z: zl }, { rect: [x0 + 0.05, cw + 0.1, x1 - 0.05, yb - 0.03], z: zl }], mount: 'floor', clearance: { front: 0.6, back: 0.6, side: 0.3 } };
    }
    throw new Error('display: unknown kind ' + s.kind);
  }
})();
