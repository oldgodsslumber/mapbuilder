// Table dressing for the furniture catalog (FURNITURE_GUIDE.md 6.3 "Dressing"; section 14.1, family
// 10): the small things that stand on a table or a counter. One family, `dressing`: a condiment caddy
// (its set by trade: diner, US table, Japanese, ramen, Okinawan, barbecue, taqueria, pizzeria), a
// napkin dispenser, a menu stand, a call button, a tissue box, a water jug with its cups, a chopstick
// box, a roll-paper holder, a lazy susan, a table number and an order tablet on its stand. Every piece stands on z = 0 (the top it
// is put on); interiors place them on a table's meta.surfaces. Unnamed brands only. Front toward -y.
// Loads after js/furnish-equipment.js (it borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;

  // ---- the condiments: each a body of revolution (glass with a fill, or plastic) and a cap.
  // prof [[z, r]] from the foot; fill: [fraction of the height, color] inside glass; cap: [prof, mat, color]
  const CAP_CHROME = [0xc8ccd0, 'chrome'];
  const ITEM = {
    salt: { mat: 'glass', prof: [[0, 0.017], [0.055, 0.019], [0.06, 0.019]], fill: [0.7, 0xf4f4f0], cap: [[[0, 0.019], [0.014, 0.018], [0.02, 0.01]], ...CAP_CHROME] },
    pepper: { mat: 'glass', prof: [[0, 0.017], [0.055, 0.019], [0.06, 0.019]], fill: [0.6, 0x3a3634], cap: [[[0, 0.019], [0.014, 0.018], [0.02, 0.01]], ...CAP_CHROME] },
    sugar: { mat: 'glass', prof: [[0, 0.03], [0.1, 0.033], [0.11, 0.031]], fill: [0.55, 0xf8f6f0], cap: [[[0, 0.031], [0.02, 0.029], [0.032, 0.012], [0.045, 0.006]], ...CAP_CHROME] },
    ketchup: { mat: 'plastic', prof: [[0, 0.026], [0.14, 0.027], [0.165, 0.014], [0.17, 0.012]], color: 0xc02a22, cap: [[[0, 0.012], [0.01, 0.012], [0.035, 0.003]], 0xc02a22, 'plastic'] },
    mustard: { mat: 'plastic', prof: [[0, 0.026], [0.14, 0.027], [0.165, 0.014], [0.17, 0.012]], color: 0xe8c020, cap: [[[0, 0.012], [0.01, 0.012], [0.035, 0.003]], 0xe8c020, 'plastic'] },
    hotsauce: { mat: 'glass', prof: [[0, 0.016], [0.08, 0.016], [0.1, 0.007], [0.12, 0.007]], fill: [0.85, 0xb02818], cap: [[[0, 0.008], [0.02, 0.008]], 0xf0eee8, 'plastic'] },
    soy: { mat: 'glass', prof: [[0, 0.024], [0.045, 0.03], [0.065, 0.024], [0.078, 0.015]], fill: [0.75, 0x2a1408], cap: [[[0, 0.016], [0.014, 0.017], [0.022, 0.006]], 0xc02a22, 'plastic'] },
    shichimi: { mat: 'oak', prof: [[0, 0.014], [0.075, 0.015], [0.085, 0.01]], color: 0x8a4a22, cap: [[[0, 0.01], [0.012, 0.009]], 0x6a3a18, 'oak'] },
    toothpick: { mat: 'plastic', prof: [[0, 0.016], [0.05, 0.017]], color: 0xf0e8d8, cap: [[[0, 0.012], [0.022, 0.012]], 0xe8d4a8, 'pine'] },
    chilioil: { mat: 'glass', prof: [[0, 0.03], [0.075, 0.031], [0.085, 0.024]], fill: [0.8, 0x9a2a10], cap: [[[0, 0.026], [0.014, 0.026], [0.018, 0.014]], 0xc8ccd0, 'stainless'] },
    vinegar: { mat: 'glass', prof: [[0, 0.022], [0.09, 0.022], [0.11, 0.01], [0.13, 0.009]], fill: [0.8, 0x7a5a2a], cap: [[[0, 0.01], [0.015, 0.01]], 0xc02a22, 'plastic'] },
    ginger: { mat: 'plastic', prof: [[0, 0.04], [0.065, 0.045]], color: 0xf0eee8, cap: [[[0, 0.047], [0.014, 0.047], [0.018, 0.02]], 0xe89aa8, 'plastic'] },
    koregusu: { mat: 'glass', prof: [[0, 0.024], [0.09, 0.024], [0.11, 0.012], [0.15, 0.01]], fill: [0.75, 0xe8d8a0], cap: [[[0, 0.011], [0.018, 0.011]], 0xc02a22, 'plastic'] },
    bbq: { mat: 'plastic', prof: [[0, 0.03], [0.15, 0.031], [0.175, 0.016], [0.18, 0.014]], color: 0x5a1a10, cap: [[[0, 0.014], [0.012, 0.014], [0.038, 0.004]], 0x2a2a2a, 'plastic'] },
    salsa: { mat: 'plastic', prof: [[0, 0.028], [0.14, 0.029], [0.165, 0.014], [0.17, 0.012]], color: 0x3a8a3a, cap: [[[0, 0.012], [0.01, 0.012], [0.035, 0.003]], 0xf0eee8, 'plastic'] },
    oregano: { mat: 'glass', prof: [[0, 0.03], [0.09, 0.032], [0.1, 0.032]], fill: [0.5, 0x6a7a3a], cap: [[[0, 0.032], [0.022, 0.03], [0.03, 0.012]], ...CAP_CHROME] },
    chili: { mat: 'glass', prof: [[0, 0.03], [0.09, 0.032], [0.1, 0.032]], fill: [0.5, 0xb03a1a], cap: [[[0, 0.032], [0.022, 0.03], [0.03, 0.012]], ...CAP_CHROME] },
    parmesan: { mat: 'glass', prof: [[0, 0.03], [0.09, 0.032], [0.1, 0.032]], fill: [0.6, 0xf0e8c8], cap: [[[0, 0.032], [0.022, 0.03], [0.03, 0.012]], ...CAP_CHROME] },
  };
  const SET = {
    diner: ['ketchup', 'mustard', 'salt', 'pepper', 'sugar'],
    us: ['ketchup', 'mustard', 'salt', 'pepper', 'hotsauce'],
    japan: ['soy', 'shichimi', 'toothpick', 'salt'],
    ramen: ['chilioil', 'vinegar', 'soy', 'pepper', 'ginger'],
    okinawa: ['koregusu', 'shichimi', 'soy', 'toothpick'],
    bbq: ['bbq', 'bbq', 'hotsauce', 'salt', 'pepper'],
    taqueria: ['salsa', 'ketchup', 'hotsauce', 'salt'],
    pizzeria: ['oregano', 'chili', 'parmesan'],
  };
  const KD = {
    caddy: { w: [0.22, 0.3], d: [0.1, 0.14], h: [0.17, 0.24] },
    napkin: { w: [0.12, 0.16], d: [0.1, 0.13], h: [0.14, 0.18] },
    menu: { w: [0.1, 0.16], d: [0.07, 0.1], h: [0.14, 0.22] },
    call: { w: [0.07, 0.09], d: [0.07, 0.09], h: [0.025, 0.04] },
    tissue: { w: [0.22, 0.25], d: [0.11, 0.12], h: [0.06, 0.09] },
    jug: { w: [0.27, 0.32], d: [0.13, 0.16], h: [0.22, 0.27] },
    chopsticks: { w: [0.24, 0.26], d: [0.08, 0.1], h: [0.08, 0.11] },
    roll: { w: [0.3, 0.34], d: [0.14, 0.18], h: [0.2, 0.26] },
    susan: { w: [0.6, 0.9], d: [0.6, 0.9], h: [0.04, 0.06] },
    number: { w: [0.06, 0.08], d: [0.06, 0.08], h: [0.12, 0.18] },
    cakestand: { w: [0.25, 0.35], d: [0.25, 0.35], h: [0.25, 0.4] },
    tablet: { w: [0.18, 0.26], d: [0.11, 0.14], h: [0.17, 0.23] },
    setting: { w: [0.42, 0.46], d: [0.28, 0.31], h: [0.092, 0.1] },
    cover: { w: [0.4, 0.44], d: [0.24, 0.26], h: [0.165, 0.185] },
    togo: { w: [0.58, 0.66], d: [0.33, 0.36], h: [0.27, 0.31] },
  };
  const rMax = (it) => Math.max(...it.prof.map((q) => q[1]), ...it.cap[0].map((q) => q[1]));
  const hOf = (it) => it.prof[it.prof.length - 1][0] + it.cap[0][it.cap[0].length - 1][0];
  function setSize(set) {
    const L = SET[set].map((k) => ITEM[k]), n = L.length, need = L.reduce((a, it) => a + 2 * rMax(it), 0) + 0.012;
    const d = 2 * Math.max(...L.map(rMax)) + 0.012 + 0.008, h = Math.max(...L.map(hOf)) + 0.006;
    return { w: [+(need + 0.005 * (n + 1)).toFixed(3), +(need + 0.02 * (n + 1)).toFixed(3)], d: [+d.toFixed(3), +(d + 0.03).toFixed(3)], h: [+(h + 0.02).toFixed(3), +(h + 0.03).toFixed(3)] };
  }
  const TRAY = { wire: ['chrome', 0xc8ccd0], wood: ['oak', 0xa87848], plastic: ['plastic', 0x2a2c30], steel: ['stainless', 0xd8dadc], lacquer: ['gloss', 0x5a1410] };

  F.family({
    id: 'dressing', name: 'Table dressing', kind: 'dressing',
    budget: (s) => ({ l0: ({ caddy: 4800, napkin: 900, menu: 700, call: 500, tissue: 500, jug: 2600, chopsticks: 1600, roll: 1400, susan: 900, number: 600, cakestand: 4000, tablet: 1200, setting: 2600, togo: 2600, cover: 1500 })[s.kind], l1: ({ caddy: 1200, napkin: 200, menu: 160, call: 120, tissue: 120, jug: 640, chopsticks: 400, roll: 340, susan: 220, number: 140, cakestand: 700, tablet: 160, setting: 160, togo: 220, cover: 90 })[s.kind] }),
    slots: {
      kind: Object.keys(KD),
      set: Object.keys(SET),
      tray: Object.keys(TRAY),
      stand: ['tiered', 'dome'],
    },
    // (round pieces, the lazy susan, the call button and the cake stand, take w as their diameter)
    // (a caddy's tray is as wide as its set needs, with 5-20 mm between the pieces)
    dims: {
      w: (s) => (s.kind === 'caddy' && s.set ? setSize(s.set).w : KD[s.kind].w),
      d: (s) => (s.kind === 'caddy' && s.set ? setSize(s.set).d : s.kind === 'cakestand' && s.w ? [s.w, s.w] : KD[s.kind].d),
      h: (s) => (s.kind === 'caddy' && s.set ? setSize(s.set).h : KD[s.kind].h),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('set') && def('tray') && s.tray === 'wire' && (s.set === 'japan' || s.set === 'okinawa' || s.set === 'ramen')) out.push('a Japanese set stands in a wood, plastic or lacquer tray');
      if (def('set') && def('tray') && s.tray === 'lacquer' && !(s.set === 'japan' || s.set === 'okinawa')) out.push('a lacquer tray carries a Japanese set');
      if (def('stand') && def('kind') && s.kind !== 'cakestand' && s.stand !== 'tiered') out.push('only a cake stand is tiered or domed (tiered as a placeholder)');
      return out;
    },
    styles: {
      diner: { kind: ['caddy', 'napkin', 'menu'], set: ['diner'], tray: ['wire', 'steel'] },
      family: { kind: ['caddy', 'napkin', 'menu', 'number'], set: ['us'], tray: ['wire', 'plastic'] },
      bbq: { kind: ['caddy', 'roll'], set: ['bbq'], tray: ['wood', 'steel'] },
      taqueria: { kind: ['caddy', 'napkin'], set: ['taqueria'], tray: ['wire', 'plastic'] },
      pizzeria: { kind: ['caddy', 'napkin'], set: ['pizzeria'], tray: ['wire', 'steel'] },
      chinese: { kind: ['susan', 'caddy'], set: ['ramen'], tray: ['steel', 'plastic'] },
      famires: { kind: ['caddy', 'menu', 'call', 'tissue'], set: ['japan'], tray: ['plastic', 'wood'] },
      shokudo: { kind: ['caddy', 'jug', 'tissue', 'chopsticks'], set: ['japan'], tray: ['plastic', 'wood'] },
      ramen: { kind: ['caddy', 'jug', 'chopsticks', 'tissue'], set: ['ramen'], tray: ['plastic', 'steel', 'wood'] },
      izakaya: { kind: ['caddy', 'chopsticks', 'menu'], set: ['japan'], tray: ['wood', 'lacquer'] },
      okinawa: { kind: ['caddy', 'jug', 'tissue'], set: ['okinawa'], tray: ['wood', 'plastic', 'lacquer'] },
      tearoom: { kind: ['cakestand'], stand: ['tiered', 'dome'] },
      bakery: { kind: ['cakestand'], stand: ['dome'] },
      ordering: { kind: ['tablet'] },
      togo: { kind: ['togo'], set: ['us'] },
      cover: { kind: ['cover'] },
      dinerplate: { kind: ['setting'] },
    },
    palette(s, r) { return { accent: pick([0xc02a22, 0x2f5fa8, 0x2a2c30, 0xe8c020, 0x3a8a4a, 0xf0eee8], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      switch (s.kind) {
        case 'caddy': return ['tray', 'item', 'cap'];
        case 'napkin': return ['body', 'napkins'];
        case 'menu': return ['base', 'holder', 'card'];
        case 'call': return ['base', 'button'];
        case 'tissue': return ['box', 'slot', 'tissue'];
        case 'jug': return ['jug', 'jug.handle', 'jug.lid', 'cup'];
        case 'chopsticks': return ['box', 'lid', 'sticks'];
        case 'roll': return ['base', 'post', 'roll', 'rod'];
        case 'susan': return ['base', 'top'];
        case 'tablet': return ['foot', 'neck', 'tablet', 'tablet.screen', 'dish'];
        case 'cover': return ['plate', 'napkin', 'glass', 'cutlery'];
        case 'togo': return ['bag'];
        case 'setting': return ['mat', 'plate', 'mug'];
        case 'cakestand': return s.stand === 'dome' ? ['plate', 'cake', 'dome', 'knob'] : ['foot', 'rod', 'plate', 'cake', 'finial'];
        default: return ['base', 'post', 'card'];
      }
    },
    build: (s, lod, m) => buildDressing(s, lod, m),
  });

  function buildDressing(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng(s.colors.seed | 0);
    const sharp = { as: { sharp: true } };
    const kAcc = lin(s.colors.accent), kWhite = lin(0xf6f4ee), kDark = lin(0x1e1e20), kChrome = lin(0xc8ccd0), kSteel = lin(0xd8dadc), kGlass = lin(0xe0ecec);
    const probes = [];
    const H = s.h;
    // a condiment: its body (glass shows its fill inside), its cap on top
    function item(name, it, x, y, z0 = 0, capName = name + '.cap') {
      const top = it.prof[it.prof.length - 1][0], g = it.mat === 'glass';
      lathe(name, it.mat, [x, y, z0], [0, 0, 1], it.prof, N(14, 8), g ? kGlass : lin(it.color), g ? { as: { solid: false } } : {});
      if (g && hi) {
        // the fill: 1 mm above the foot, 1.5 mm in from the glass
        const fz = top * it.fill[0];
        const fp = it.prof.filter((q) => q[0] < fz).map((q) => [q[0], q[1] - 0.0015]);
        const rAt = fp.length ? fp[fp.length - 1][1] : it.prof[0][1] - 0.0015;
        lathe(name + '.fill', 'food', [x, y, z0 + 0.001], [0, 0, 1], [[0, it.prof[0][1] - 0.0015], ...fp.slice(1).map((q) => [q[0] - 0.001, q[1]]), [fz - 0.001, rAt]], N(14, 8), lin(it.fill[1]));
      }
      const [cp, cHex, cMat] = it.cap;
      if (hi || it.mat !== 'glass') lathe(capName, cMat, [x, y, z0 + top], [0, 0, 1], cp, N(14, 8), lin(cHex));
      return top + cp[cp.length - 1][0];
    }
    let top = H;
    if (!hi && !['caddy', 'jug', 'susan', 'roll', 'cakestand', 'tablet', 'setting', 'togo', 'cover'].includes(s.kind)) {
      // (L1 of a small piece: one block in its outline)
      const ex = s.kind === 'tissue' ? 0.045 : s.kind === 'chopsticks' ? 0.05 : 0;
      const W = s.w, D = s.kind === 'call' || s.kind === 'number' ? s.w : s.d;
      box('body', 'plastic', -W / 2, W / 2, -D / 2, D / 2 + (s.kind === 'chopsticks' ? 0.02 : 0), 0, H + ex, 0, lin(s.kind === 'menu' || s.kind === 'call' ? s.colors.accent : 0xd8d4cc));
      return { probes: [{ name: 'height', size: 'h', value: H, range: KD[s.kind].h }], top: H + ex, mount: 'surface' };
    }
    switch (s.kind) {
      case 'caddy': {
        // the tray (a floor, four low walls; a center handle on the US trays), the set in it
        const [tm, th] = TRAY[s.tray], kT = lin(th), W = s.w, D = s.d, x0 = -W / 2, x1 = W / 2, y0 = -D / 2, y1 = D / 2;
        const t = s.tray === 'wire' ? 0.004 : 0.006, wallH = s.tray === 'wire' ? 0.035 : 0.03, fz = t;
        box('tray', tm, x0, x1, y0, y1, 0, fz, 0, kT, sharp);
        if (hi) box('tray.front', tm, x0, x1, y0, y0 + t, fz, fz + wallH, 0, kT, sharp);
        if (hi) box('tray.back', tm, x0, x1, y1 - t, y1, fz, fz + wallH, 0, kT, sharp);
        if (hi) box('tray.left', tm, x0, x0 + t, y0 + t, y1 - t, fz, fz + wallH, 0, kT, sharp);
        if (hi) box('tray.right', tm, x1 - t, x1, y0 + t, y1 - t, fz, fz + wallH, 0, kT, sharp);
        const us = !['japan', 'okinawa', 'ramen'].includes(s.set);
        // the set in one row, spread evenly across the tray (its width is rolled to fit the set)
        const list = SET[s.set].map((k) => ITEM[k]), need = list.reduce((a, it) => a + 2 * rMax(it), 0);
        const gap = (W - 2 * t - need) / (list.length + 1);
        let hMax = 0, x = x0 + t + gap;
        list.forEach((it, j) => {
          const r = rMax(it);
          hMax = Math.max(hMax, item('item.' + j, it, x + r, 0, fz, 'cap.' + j));
          x += 2 * r + gap;
        });
        if (us) {
          // a handle over the middle, spanning the tray, its posts in the walls' plane
          const hz = Math.max(hMax + 0.012, H - 0.02);
          for (const [xx, j] of [[x0 + t / 2, 0], [x1 - t / 2, 1]]) rod('tray.post.' + j, tm, [xx, 0, hi ? fz + wallH : fz], [xx, 0, hz], 0.004, kT, { n: N(8, 4) });
          rod('tray.handle', tm, [x0 + t / 2, 0, hz], [x1 - t / 2, 0, hz], 0.006, kT, { n: N(10, 4) });
          top = hz + 0.006;
        } else top = fz + hMax;
        probes.push({ name: 'height', size: 'h', value: H, range: setSize(s.set).h });
        return { probes, top, mount: 'surface' };
      }
      case 'napkin': {
        // a chrome box with a rounded top, napkins showing through its two faces
        const W = s.w, D = s.d, x0 = -W / 2, x1 = W / 2, y0 = -D / 2, y1 = D / 2;
        box('body.foot', 'chrome', x0, x1, y0, y1, 0, 0.012, N(0.004, 0), kChrome);
        box('body.l', 'chrome', x0, x0 + 0.01, y0, y1, 0.012, H - 0.01, N(0.003, 0), kChrome);
        box('body.r', 'chrome', x1 - 0.01, x1, y0, y1, 0.012, H - 0.01, N(0.003, 0), kChrome);
        box('body.top', 'chrome', x0, x1, y0, y1, H - 0.01, H, N(0.004, 0), kChrome);
        box('napkins', 'paper', x0 + 0.01, x1 - 0.01, y0 + 0.004, y1 - 0.004, 0.012, H - 0.01, 0, kWhite, sharp);
        if (hi) for (const [y, j] of [[y0, 0], [y1, 1]]) box('body.face.' + j, 'chrome', x0 + 0.01, x1 - 0.01, j ? y1 - 0.004 : y0, j ? y1 : y0 + 0.004, H - 0.04, H - 0.01, 0, kChrome, sharp);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.napkin.h });
        break;
      }
      case 'menu': {
        // a base block with a slot, a clear holder leaning back, a card in it
        const W = s.w, D = s.d;
        box('base', 'plastic', -W / 2, W / 2, -D / 2, D / 2, 0, 0.02, N(0.004, 0), kAcc);
        tslab('holder', 'plastic', -W / 2 + 0.005, W / 2 - 0.005, [0, 0.004, 0.02], [0, D / 2 - 0.012, H - 0.004], 0.006, kGlass, { sharp: true, solid: false });
        tslab('card', 'paper', -W / 2 + 0.012, W / 2 - 0.012, [0, -0.0015, 0.024], [0, D / 2 - 0.0175, H - 0.02], 0.003, kWhite, { sharp: true });
        if (hi) { // its print: a heading, dishes and their prices
          const A = [0, -0.0015, 0.024], B = [0, D / 2 - 0.0175, H - 0.02], K = MB.meshkit, dv = K.sub(B, A), L = Math.hypot(...dv), v = dv.map((q) => q / L), hw = W / 2 - 0.018, fr = (t) => ({ o: A.map((q, i) => q + v[i] * t), u: [1, 0, 0], v, w: K.cross([1, 0, 0], v) }), rc = (a, b, p, q, k) => m.as('card.print', 'paper', () => F.slab(m, fr(0), [[a, p], [b, p], [b, q], [a, q]], -0.001, 0.0024, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true });
          const top = L - 0.012, th = Math.min(0.03, L * 0.2); rc(-hw, hw, top - th, top, kAcc); F.wordsOn(m, 'card.words', 'gloss', 'MENU', fr(top - th * 0.8), th * 0.6, -0.0003, 0.0034, kWhite, { wide: hw * 1.5 });
          const n = Math.max(3, Math.floor((top - th - 0.012) / 0.017)), p = (top - th - 0.01) / n; for (let i = 0; i < n; i++) { const z = top - th - 0.006 - (i + 0.7) * p; rc(-hw, -hw + hw * (0.8 + 0.5 * R()), z, z + 0.0045, kDark); rc(hw * 0.68, hw, z, z + 0.0045, kAcc); }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KD.menu.h });
        break;
      }
      case 'call': {
        const r = s.w / 2;
        lathe('base', 'plastic', [0, 0, 0], [0, 0, 1], [[0, r], [H * 0.55, r * 0.92], [H * 0.6, r * 0.8]], N(20, 8), kDark);
        lathe('button', 'plastic', [0, 0, H * 0.6], [0, 0, 1], [[0, r * 0.5], [H * 0.3, r * 0.48], [H * 0.4, r * 0.3]], N(16, 6), kAcc);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.call.h });
        break;
      }
      case 'tissue': {
        const W = s.w, D = s.d;
        box('box', 'carton', -W / 2, W / 2, -D / 2, D / 2, 0, H, N(0.003, 0), lin(pick([0xf0e8d8, 0xd8e8f0, 0xe8d8e8, 0xf0eee8], R)));
        box('slot', 'carton', -0.06, 0.06, -0.015, 0.015, H, H + 0.003, 0, lin(0x8a8478), sharp);
        tslab('tissue', 'paper', -0.03, 0.03, [0, 0, H + 0.003], [0, -0.012, H + 0.045], 0.003, kWhite, { sharp: true });
        top = H + 0.045;
        probes.push({ name: 'height', size: 'h', value: H, range: KD.tissue.h });
        break;
      }
      case 'jug': {
        // a stainless (or clear plastic) water jug with its handle and a hinged lid; a stack of cups
        const plastic = R() < 0.35, jm = plastic ? 'plastic' : 'stainless', kJ = plastic ? lin(0xc8dce4) : kSteel;
        const jx = -s.w / 2 + 0.065, cx = s.w / 2 - 0.045;
        const prof = [[0, 0.05], [0.02, 0.058], [H - 0.06, 0.06], [H - 0.03, 0.052], [H - 0.02, 0.052]];
        lathe('jug', jm, [jx, 0, 0], [0, 0, 1], prof, N(20, 8), kJ);
        lathe('jug.lid', jm, [jx, 0, H - 0.02], [0, 0, 1], [[0, 0.054], [0.012, 0.05], [0.02, 0.02]], N(20, 8), kJ);
        if (hi) {
          const pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push([jx + 0.058 + Math.sin(a) * 0.04, 0, 0.06 + (H - 0.14) * (0.5 - Math.cos(a) / 2) + 0.02]); }
          pts[0][0] = jx + 0.056; pts[8][0] = jx + 0.056;
          m.as('jug.handle', jm, () => K.sweepPath(m, pts, [[-0.004, -0.007], [0.004, -0.007], [0.004, 0.007], [-0.004, 0.007]], kJ, [0, 1, 0], { smooth: false }), { joint: true });
        } else box('jug.handle', jm, jx + 0.05, jx + 0.1, -0.007, 0.007, 0.08, H - 0.06, 0, kJ);
        // the cups: a stack, each sitting 12 mm up the one below
        const nc = 3 + Math.floor(R() * 4), cupH = 0.09, cm = plastic ? 'plastic' : 'stainless';
        const cp = [[0, 0.03]];
        if (hi) for (let i = 0; i < nc - 1; i++) { const z = cupH - 0.012 + i * 0.012; cp.push([z, 0.0375], [z + 0.002, 0.0392], [z + 0.006, 0.0392], [z + 0.008, 0.0375]); }
        cp.push([cupH + (nc - 1) * 0.012, 0.038]);
        lathe('cup', cm, [cx, 0, 0], [0, 0, 1], cp, N(16, 6), plastic ? lin(pick([0xd84a3a, 0xe8b830, 0x3a7ac8, 0xf0eee8], R)) : kSteel);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.jug.h });
        break;
      }
      case 'chopsticks': {
        // a wooden box with its lid tipped open on hinges, a bundle of sticks in it
        const W = s.w, D = s.d, kW = lin(pick([0xa87848, 0x6a3a18, 0x2a1a10, 0xd8b888], R)), t = 0.008;
        const bh = H - 0.02;
        box('box', 'oak', -W / 2, W / 2, -D / 2, D / 2, 0, t, 0, kW, sharp);
        box('box.front', 'oak', -W / 2, W / 2, -D / 2, -D / 2 + t, t, bh, 0, kW, sharp);
        box('box.back', 'oak', -W / 2, W / 2, D / 2 - t, D / 2, t, bh, 0, kW, sharp);
        box('box.left', 'oak', -W / 2, -W / 2 + t, -D / 2 + t, D / 2 - t, t, bh, 0, kW, sharp);
        box('box.right', 'oak', W / 2 - t, W / 2, -D / 2 + t, D / 2 - t, t, bh, 0, kW, sharp);
        box('sticks', 'pine', -W / 2 + t + 0.01, W / 2 - t - 0.01, -D / 2 + t, D / 2 - t, t, bh - 0.012, 0, lin(0xe8d4a8), sharp);
        // the lid leans back on the back wall's top edge
        tslab('lid', 'oak', -W / 2, W / 2, [0, D / 2, bh], [0, D / 2 + 0.02, H + 0.05], t, kW, { sharp: true });
        top = H + 0.05;
        probes.push({ name: 'height', size: 'h', value: H, range: KD.chopsticks.h });
        return { probes, top, mount: 'surface', footprint: [s.w, s.d + 0.04] };
      }
      case 'roll': {
        // a paper-towel roll on a rod between two posts on a base
        const W = s.w, D = s.d, r = Math.min(0.065, D / 2 - 0.01), cz = H - 0.03 - r, rr = 0.012;
        const kB = lin(pick([0x2a2a2a, 0xa87848, 0xc8ccd0], R)), bm = 'powder';
        box('base', bm, -W / 2, W / 2, -D / 2, D / 2, 0, 0.012, N(0.004, 0), kB);
        for (const [x, j] of [[-W / 2 + 0.015, 0], [W / 2 - 0.015, 1]]) box('post.' + j, bm, x - 0.01, x + 0.01, -0.015, 0.015, 0.012, cz + 0.03, N(0.003, 0), kB);
        if (hi) rod('rod', 'chrome', [-W / 2 + 0.025, 0, cz], [W / 2 - 0.025, 0, cz], rr, kChrome, { n: N(10, 4) });
        // (the roll hangs on the rod: its core 2 mm wider, resting on the rod's top)
        if (hi) lathe('roll', 'paper', [-W / 2 + 0.03, 0, cz - 0.002], [1, 0, 0], [[0, rr + 0.002], [0, r], [W - 0.06, r], [W - 0.06, rr + 0.002], [0, rr + 0.002]], 20, kWhite, { caps: [false, false] });
        else box('roll', 'paper', -W / 2 + 0.025, W / 2 - 0.025, -r, r, cz - r, cz + r, 0, kWhite);
        top = Math.max(cz + r, cz + 0.03);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.roll.h });
        break;
      }
      case 'susan': {
        // a glass disc on a low turntable
        const r = s.w / 2;
        if (hi) lathe('base', 'stainless', [0, 0, 0], [0, 0, 1], [[0, 0.1], [H - 0.012, 0.09]], 24, kSteel);
        else lathe('base', 'stainless', [0, 0, 0], [0, 0, 1], [[0, 0.1], [H - 0.012, 0.1]], 6, kSteel);
        lathe('top', 'glass', [0, 0, H - 0.012], [0, 0, 1], [[0, r], [0.012, r]], N(48, 12), kGlass);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.susan.h });
        break;
      }
      case 'cover': {
        // a place laid and waiting: a plate with the folded napkin on it, forks at its left, the knife and spoon at its right,
        // a wine glass over the knife
        const W = s.w, D = s.d, r = 0.108, py = -D / 2 + r + 0.004, Z = [0, 0, 1], kP = lin(0xf6f4ee), q = Math.floor(R() * 3), kN = lin(pick([0xf4f0e6, 0x7a1e24, 0x24406a, 0x2f5a44, 0x3a3c40], R)), gx = W / 2 - 0.045, gy = D / 2 - 0.045;
        lathe('plate', 'china', [0, py, 0], Z, hi ? [[0, r * 0.58], [0.003, r * 0.66], [0.018, r], [0.02, r * 0.985], [0.0105, r * 0.68], [0.0105, 0.004]] : [[0, r * 0.7], [0.019, r]], N(24, 8), kP);
        if (!hi) { box('glass', 'glass', gx - 0.03, gx + 0.03, gy - 0.03, gy + 0.03, 0, H, 0, kGlass, { as: { sharp: true, solid: false } }); for (const g of [-1, 1]) box('cutlery', 'chrome', g * (r + 0.034) - 0.02, g * (r + 0.034) + 0.02, py - 0.085, py + 0.05, 0, 0.0036, 0, kSteel, sharp); top = H; return { probes, top, mount: 'surface' }; }
        if (q === 0) T.prism('napkin', 'fabric', [[py - 0.05, 0.0103], [py + 0.05, 0.0103], [py + 0.004, 0.09], [py - 0.004, 0.09]], -0.055, 0.055, 0, kN, { axis: 'x' });
        else if (q === 1) { box('napkin', 'fabric', -0.034, 0.034, py - 0.066, py + 0.066, 0.0103, 0.0185, 0.002, kN); box('napkin', 'fabric', -0.028, 0.034, py - 0.066, py + 0.03, 0.018, 0.0245, 0.002, kN); }
        else { lathe('napkin', 'fabric', [0, py - 0.075, 0.0282], [0, 1, 0], [[0, 0.013], [0.004, 0.018], [0.07, 0.0165], [0.075, 0.0155], [0.08, 0.0165], [0.146, 0.018], [0.15, 0.013]], 12, kN); lathe('napkin.ring', 'chrome', [0, py - 0.011, 0.0282], [0, 1, 0], [[0, 0.018], [0.002, 0.02], [0.02, 0.02], [0.022, 0.018]], 14, lin(0xd8b46a)); }
        const cut = (x, w9, l, head) => { const y0 = py - 0.085; box('cutlery', 'chrome', x - w9 / 2, x + w9 / 2, y0, y0 + l * 0.62, 0, 0.0034, 0, kSteel, sharp); box('cutlery', 'chrome', x - head / 2, x + head / 2, y0 + l * 0.62 - 0.0004, y0 + l, 0, 0.0036, 0, kSteel, sharp); };
        cut(-r - 0.02, 0.0055, 0.17, 0.018); cut(-r - 0.046, 0.0055, 0.15, 0.016); cut(r + 0.018, 0.0075, 0.135, 0.013); cut(r + 0.042, 0.0055, 0.12, 0.02);
        lathe('glass', 'glass', [gx, gy, 0], Z, [[0, 0.031], [0.003, 0.03], [0.005, 0.005], [H * 0.42, 0.0045], [H * 0.47, 0.018], [H * 0.6, 0.034], [H * 0.72, 0.036], [H, 0.029]], 14, kGlass, { as: { solid: false, sharp: true } });
        top = H; probes.push({ name: 'height', size: 'h', value: H, range: KD.cover.h });
        return { probes, top, mount: 'surface' };
      }
      case 'togo': {
        // orders packed and waiting: paper bags folded shut, a receipt on each; at a pizzeria a stack of boxes and a bag;
        // else a jar of forks or chopsticks and the menus to take
        const W = s.w, D = s.d, pz = s.set === 'pizzeria', kBag = lin(pick([0xb98f5c, 0xf0ece2, 0xc49a66], R)), kInk = lin(pick([0xb8362a, 0x2a6a4a, 0x24406a, 0x8a3a1a], R)), id = Math.floor(R() * 3), DEC = { solid: false, sharp: true, joint: true };
        const fl = (nm, a, b, e, f, y, k) => m.as(nm, 'paper', () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC), up = (nm, a, b, c, d, z, k) => m.as(nm, 'paper', () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], k), DEC);
        const bag = (i, x, y, w, d, h) => {
          const y0 = y - d / 2, y1 = y + d / 2, zs = h * 0.78; T.prism('bag.' + i, 'paper', [[y0, 0], [y1, 0], [y1, zs], [y + 0.007, h], [y - 0.007, h], [y0, zs]], x - w / 2, x + w / 2, 0, kBag, { axis: 'x' });
          if (!hi) return; const nm = 'bag.' + i;
          box(nm + '.fold', 'paper', x - w / 2 - 0.0008, x + w / 2 + 0.0008, y - 0.0125, y + 0.0095, h - 0.019, h - 0.0008, 0, kBag.map((v) => v * 0.86), sharp);
          m.as(nm + '.crease', 'paper', () => { for (const g of [-1, 1]) { const e = x + g * (w / 2 + 0.0009), n = [g, 0, 0], c = [[e, y - 0.002, 0.03], [e, y + 0.002, 0.03], [e, y + 0.002, zs], [e, y - 0.002, zs]]; if (g < 0) c.reverse(); m.quad(c[0], c[1], c[2], c[3], n, kBag.map((v) => v * 0.6)); } }, DEC);
          F.motif(m, nm + '.print', 'paper', { o: [x, y0, zs * 0.62], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, id, Math.min(w * 0.2, 0.034), kInk, kInk, -0.0005, 0.0034); F.flatWords(m, nm + '.print', 'paper', 'THANK YOU', { o: [x, y0, zs * 0.25], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.02, kInk, { mid: 1, wide: w * 0.7 });
          { const a = x + w * 0.16, b = a + w * 0.26, q = y0 - 0.0014; if (i !== 1) { fl(nm + '.slip', a, b, zs * 0.86 - 0.075, zs * 0.98, q, lin(0xfbfaf4)); for (let j = 0; j < 5; j++) fl(nm + '.slip', a + 0.004, b - 0.004 - (j % 3) * 0.008, zs * 0.95 - j * 0.013, zs * 0.95 + 0.0035 - j * 0.013, q - 0.0013, lin(0x5a5e66)); } }
        };
        const x0 = -W / 2, x1 = W / 2;
        if (pz) {
          const e = 0.33, n = 4, bh = 0.044, xa = x0 + e / 2; for (let i = 0; i < n; i++) { const o = (i % 2) * 0.005 - 0.0025, ax = i === 0 ? 0 : o, z = i * (bh + 0.0004), y = 0; if (!hi && i) continue; box('box.' + i, 'paper', xa - e / 2 + 0.003 + ax, xa + e / 2 - 0.003 + ax, y - e / 2 + 0.003, y + e / 2 - 0.003, z, hi ? z + bh : n * bh, 0, lin(i % 3 === 1 ? 0xf2eee4 : 0xe8e0cc), sharp);
            if (hi) { fl('box.' + i + '.lip', xa - e / 2 + 0.02 + ax, xa + e / 2 - 0.02 + ax, z + bh * 0.62, z + bh * 0.68, y - e / 2 + 0.0016, lin(0x9a8a6a)); F.flatWords(m, 'box.' + i + '.print', 'paper', 'PIZZA', { o: [xa + ax, y - e / 2 + 0.003, z + bh * 0.3], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.017, kInk, { mid: 1 }); } }
          if (hi) { const z = n * bh + 0.0026, C = Array.from({ length: 16 }, (_, i) => [xa + 0.1 * Math.cos((i * Math.PI) / 8), 0.1 * Math.sin((i * Math.PI) / 8), z]); m.as('box.top', 'paper', () => { for (let i = 1; i < 15; i++) m.tri(C[0], C[i], C[i + 1], [0, 0, 1], kInk); }, DEC); F.flatWords(m, 'box.top', 'paper', 'PIZZA', { o: [xa, 0, z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, 0.045, lin(0xf6f0e0), { mid: 1, wide: 0.15 }); }
          bag(0, x1 - 0.1, 0.02, 0.19, 0.12, H);
        } else {
          bag(0, x0 + 0.1, D / 2 - 0.065, 0.2, 0.125, H); bag(1, x0 + 0.315, D / 2 - 0.075, 0.19, 0.12, H * 0.88); if (R() < 0.6) bag(2, x0 + 0.16, -D / 2 + 0.06, 0.16, 0.1, H * 0.66);
          const jx = x1 - 0.06, jy = D / 2 - 0.07, kJ = lin(0xc8ccd0); lathe('jar', 'chrome', [jx, jy, 0], [0, 0, 1], hi ? [[0, 0.04], [0.11, 0.043], [0.1102, 0.039], [0.012, 0.036]] : [[0, 0.04], [0.11, 0.043]], N(16, 8), kJ);
          if (hi) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.008 + (i % 3) * 0.009, c = Math.cos(a), t = Math.sin(a); rod('jar.stick', 'plastic', [jx + r * c, jy + r * t, 0.0125], [jx + (r + 0.01) * c, jy + (r + 0.01) * t, 0.185 + (i % 4) * 0.006], 0.0032, lin(id % 2 ? 0xf4f2ea : 0xd8b070), { n: 5 }); }
          const ma = x1 - 0.16, mb = x1 - 0.05, mc = -D / 2 + 0.015, md = mc + 0.15; box('menus', 'paper', ma, mb, mc, md, 0, 0.018, 0, lin(0xf2ece0), sharp);
          if (hi) { up('menus.print', ma + 0.004, mb - 0.004, mc + 0.095, md - 0.004, 0.0192, kInk); F.flatWords(m, 'menus.text', 'paper', 'MENU', { o: [(ma + mb) / 2, mc + 0.12, 0.0192], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, 0.026, lin(0xf6f0e0), { mid: 1 }); for (let j = 0; j < 6; j++) up('menus.line', ma + 0.012, mb - 0.014 - (j % 3) * 0.012, mc + 0.012 + j * 0.0125, mc + 0.0155 + j * 0.0125, 0.0192, lin(0x6a6e76)); }
        }
        top = H; probes.push({ name: 'height', size: 'h', value: H, range: KD.togo.h });
        return { probes, top, mount: 'surface' };
      }
      case 'setting': {
        // somebody's breakfast or lunch: a paper mat, a plate (a burger and fries, eggs and bacon, pancakes, a slice of
        // pie, or a clean plate), a mug of coffee at the right, a fork and knife on a napkin
        const W = s.w, D = s.d, q = Math.min(4, Math.floor(R() * 4.6)), r = 0.118, px = -0.045, py = 0.004, zm = 0.0034, zp = zm + 0.0125, mx = W / 2 - 0.058, my = D / 2 - 0.05, kP = lin(pick([0xf6f3ea, 0xeef2f0, 0xf4ecd8], R)), kM = lin(pick([0xf4f0e4, 0xb8362a, 0x2f6a7a, 0xe8c878], R)), Z = [0, 0, 1];
        box('mat', 'paper', -W / 2, W / 2, -D / 2, D / 2, 0, zm, 0, lin(0xf2ece0), sharp);
        lathe('plate', 'china', [px, py, zm - 0.0002], Z, hi ? [[0, r * 0.6], [0.004, r * 0.66], [0.0195, r], [0.0215, r * 0.985], [0.0127, r * 0.7], [0.0127, 0.004]] : [[0, r * 0.7], [0.02, r]], N(24, 10), kP);
        lathe('mug', 'china', [mx, my, zm - 0.0002], Z, hi ? [[0, 0.03], [0.004, 0.034], [H - zm - 0.001, 0.036], [H - zm, 0.0345], [H - zm - 0.004, 0.032], [H - zm - 0.018, 0.0315], [H - zm - 0.018, 0.003]] : [[0, 0.036], [H - zm, 0.036]], N(16, 8), kM);
        if (!hi) { box('food', 'food', px - 0.07, px + 0.07, py - 0.05, py + 0.05, zm + 0.0195, zm + 0.045, 0, lin([0xb87838, 0xf0d060, 0xd09048, 0xc88a48, 0xf4f0e6][q]), sharp); top = H; return { probes, top, mount: 'surface' }; }
        const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, c, d, z, k) => m.as(nm, mt, () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], Z, k), DEC), L = (nm, x, y, pr, n, k, z = zp) => lathe(nm, 'food', [x, y, z], Z, pr, n, lin(k)), kA = lin(s.colors.accent);
        F.rim((u, v, c, d) => fl('mat.print', 'paper', u, v, c, d, zm + 0.0008, kA), -W / 2 + 0.008, W / 2 - 0.008, -D / 2 + 0.008, D / 2 - 0.008, 0.0036);
        lathe('mug.coffee', 'gloss', [mx, my, H - 0.0182], Z, [[0, 0.0312], [0.0036, 0.031]], 14, lin(0x3a1e10)); m.as('mug', 'china', () => K.sweepPath(m, [[0.034, 0.018], [0.05, 0.02], [0.056, 0.036], [0.052, 0.052], [0.034, 0.056]].map(([a, z]) => [mx - 0.7 * a, my - 0.7 * a, zm + z + 0.004]), K.circle(0.0045, 6), kM, [0.7, -0.7, 0]), { joint: true });
        { const nx = -W / 2 + 0.034; box('napkin', 'paper', nx - 0.024, nx + 0.024, -0.085, 0.085, zm - 0.0002, zm + 0.0036, 0, lin(0xfaf8f2), sharp); for (const [x, w9] of [[nx - 0.009, 0.005], [nx + 0.01, 0.0045]]) box('cutlery', 'chrome', x - w9 / 2, x + w9 / 2, -0.07, 0.03, zm + 0.0034, zm + 0.0068, 0, kSteel, sharp); box('cutlery', 'chrome', nx - 0.018, nx, 0.0295, 0.066, zm + 0.0034, zm + 0.0066, 0, kSteel, sharp); box('cutlery', 'chrome', nx + 0.0045, nx + 0.0155, 0.0295, 0.075, zm + 0.0034, zm + 0.0066, 0, kSteel, sharp); }
        if (q === 0) { // a burger, fries heaped by it
          const x = px - 0.03, y = py + 0.01; L('food.bun', x, y, [[0, 0.042], [0.012, 0.045], [0.014, 0.04]], 14, 0xc88a44); L('food.patty', x, y, [[0, 0.046], [0.01, 0.047]], 12, 0x5a3018, zp + 0.0136); L('food.lettuce', x, y, [[0, 0.05], [0.0035, 0.051]], 9, 0x5a9a34, zp + 0.0234); L('food.cheese', x, y, [[0, 0.045], [0.0035, 0.045]], 4, 0xf0b030, zp + 0.0266); L('food.bun.top', x, y, [[0, 0.045], [0.01, 0.045], [0.022, 0.034], [0.028, 0.016]], 14, 0xc07c38, zp + 0.0298);
          for (let i = 0; i < 14; i++) { const a = R() * 3.1, fx = px + 0.052 + (R() - 0.5) * 0.035, fy = py - 0.005 + (R() - 0.5) * 0.085, z = zp + 0.0044 + (i % 3) * 0.0075, u = [Math.cos(a) * 0.024, Math.sin(a) * 0.024]; rod('food.fry', 'food', [fx - u[0], fy - u[1], z], [fx + u[0], fy + u[1], z + 0.003], 0.0046, lin(i % 3 ? 0xe8b848 : 0xf0cc68), { n: 4 }); }
        } else if (q === 1) { // two eggs, bacon, toast
          for (const [x, y] of [[px - 0.035, py + 0.025], [px + 0.012, py + 0.035]]) { L('food.egg', x, y, [[0, 0.031], [0.0035, 0.029], [0.005, 0.02]], 9, 0xfaf6ea); L('food.yolk', x + 0.003, y - 0.002, [[0, 0.013], [0.006, 0.011], [0.009, 0.005]], 10, 0xf4b020, zp + 0.0046); }
          for (let i = 0; i < 3; i++) m.as('food.bacon', 'food', () => K.sweepPath(m, Array.from({ length: 7 }, (_, j) => [px - 0.05 + j * 0.014, py - 0.028 - i * 0.015, zp + 0.0042 + (j % 2) * 0.004]), [[-0.006, -0.0018], [0.006, -0.0018], [0.006, 0.0018], [-0.006, 0.0018]], lin(i % 2 ? 0x8a3420 : 0xa8482c), [0, 0, 1]), { joint: true, sharp: true });
          for (const e of [0, 1]) box('food.toast', 'food', px + 0.036 + e * 0.006, px + 0.078 + e * 0.004, py - 0.04 + e * 0.012, py + 0.02 + e * 0.01, zp - 0.0002 + e * 0.0104, zp + 0.0106 + e * 0.0104, 0.003, lin(e ? 0xc88a48 : 0xb87838));
        } else if (q === 2) { // a stack of pancakes, butter, syrup
          for (let i = 0; i < 4; i++) L('food.cake', px + (i % 2) * 0.004, py - (i % 3) * 0.003, [[0, 0.056], [0.004, 0.061], [0.0095, 0.057]], 16, [0xc08038, 0xd09a50][i % 2], zp + i * 0.0092); const z = zp + 0.0368; L('food.syrup', px + 0.004, py, [[0, 0.042], [0.0032, 0.034]], 9, 0x6a2e10, z); box('food.butter', 'food', px - 0.011, px + 0.013, py - 0.011, py + 0.011, z + 0.003, z + 0.013, 0.002, lin(0xf6e08a));
        } else if (q === 3) { // a wedge of pie, cream on it
          T.prism('food.pie', 'food', [[px - 0.035, py + 0.05], [px + 0.035, py + 0.05], [px, py - 0.06]].reverse(), zp, zp + 0.028, 0, lin([0xa83028, 0x5a2a5a, 0xd8a040][Math.floor(R() * 3)])); T.prism('food.crust', 'food', [[px - 0.036, py + 0.052], [px + 0.036, py + 0.052], [px, py - 0.062]].reverse(), zp + 0.0276, zp + 0.033, 0, lin(0xd09a50)); box('food.crust', 'food', px - 0.039, px + 0.039, py + 0.0495, py + 0.061, zp, zp + 0.038, 0.003, lin(0xc08a40)); L('food.cream', px, py + 0.012, [[0, 0.017], [0.007, 0.018], [0.013, 0.011], [0.02, 0.003]], 9, 0xfaf6ee, zp + 0.0326);
        } else { // nothing left but crumbs and a smear
          m.as('food.crumb', 'food', () => { for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = 0.02 + R() * 0.05, x = px + d * Math.cos(a), y = py + d * Math.sin(a), e = 0.0016 + R() * 0.002; m.quad([x - e, y - e, zp + 0.0012], [x + e, y - e * 0.6, zp + 0.0012], [x + e * 0.8, y + e, zp + 0.0012], [x - e, y + e * 0.7, zp + 0.0012], Z, lin(i % 3 ? 0xb07a3a : 0x7a4a20)); } }, DEC);
          m.as('food.crumb', 'food', () => { const g = Array.from({ length: 8 }, (_, i) => [px - 0.03 + 0.026 * Math.cos((i * Math.PI) / 4), py - 0.03 + 0.009 * Math.sin((i * Math.PI) / 4), zp + 0.0009]); m.quad(g[0], g[1], g[2], g[3], Z, lin(0xb03020)); m.quad(g[0], g[3], g[4], g[7], Z, lin(0xb03020)); m.quad(g[4], g[5], g[6], g[7], Z, lin(0xb03020)); }, DEC);
        }
        top = H; probes.push({ name: 'height', size: 'h', value: H, range: KD.setting.h });
        return { probes, top, mount: 'surface' };
      }
      case 'cakestand': {
        const r = s.w / 2, CAKE = [0xf4e4c8, 0x6a3a22, 0xf0b0c0, 0xe8c070, 0xf8f4ec, 0xc04a3a], kP = lin(pick([0xf8f6f0, 0xf2f0ea, 0xe8f0f0], R));
        if (s.stand === 'dome') {
          // a cake plate on a short pedestal, a whole cake on it under a glass dome with its knob
          const zp = 0.06, rc = r * 0.68, hc = Math.min(0.1, H * 0.3), hd = H - zp - 0.012 - 0.025;
          lathe('plate', 'china', [0, 0, 0], [0, 0, 1], [[0, r * 0.4], [0.008, r * 0.38], [zp - 0.012, r * 0.16], [zp - 0.006, r * 0.95], [zp, r]], N(32, 10), kP);
          // (the frosting, the sponge, the cream between its layers and the dots piped round its top; a slice gone, its layers showing)
          const [kF, kSp, kC, kT] = pick([[0xfaf4e8, 0xe0b468, 0xfaf4e8, 0xd0382e], [0x5a2e1c, 0x4a2414, 0xf4e6d0, 0xf4e6d0], [0xf4b8c4, 0xf0d8a8, 0xfaf0ec, 0xd84a6a], [0xf6e08a, 0xf0dc98, 0xfaf4dc, 0xf8f4e8], [0xc83a34, 0x9a2420, 0xfaf4ee, 0xfaf4ee]], R).map(lin), zc = zp - 0.0002, zt = zp + hc;
          if (!hi) lathe('cake', 'food', [0, 0, zp], [0, 0, 1], [[0, rc], [hc, rc]], 8, kF);
          else {
            const n = 22, a0 = -1.15, cut = 0.72, A = Array.from({ length: n + 1 }, (_, i) => a0 + cut / 2 + ((Math.PI * 2 - cut) * i) / n), P = (a, r9, z) => [r9 * Math.cos(a), r9 * Math.sin(a), z], e = 0.006, Z = [0, 0, 1], r1 = rc - e;
            m.as('cake', 'food', () => { for (let i = 0; i < n; i++) { const a = A[i], b = A[i + 1], q = (a + b) / 2, o = [Math.cos(q), Math.sin(q), 0]; m.quad(P(a, rc, zc), P(b, rc, zc), P(b, rc, zt - e), P(a, rc, zt - e), o, kF); m.quad(P(a, rc, zt - e), P(b, rc, zt - e), P(b, r1, zt), P(a, r1, zt), [o[0] * 0.7, o[1] * 0.7, 0.7], kF); m.tri([0, 0, zt], P(a, r1, zt), P(b, r1, zt), Z, kF); m.tri([0, 0, zc], P(b, rc, zc), P(a, rc, zc), [0, 0, -1], kF); }
              for (const [a, g] of [[A[0], -1], [A[n], 1]]) { const o = [-Math.sin(a) * g, Math.cos(a) * g, 0], c = [[0, 0, zc], P(a, rc, zc), P(a, rc, zt - e), P(a, r1, zt), [0, 0, zt]]; if (g > 0) c.reverse(); for (let i = 1; i < 4; i++) m.tri(c[0], c[i], c[i + 1], o, kSp); } }, { sharp: true });
            for (const [a, g] of [[A[0], -1], [A[n], 1]]) { const o = [-Math.sin(a) * g, Math.cos(a) * g, 0], S = (p, q, z0, z1) => { const w = (r9, z) => [r9 * Math.cos(a) + o[0] * 0.0008, r9 * Math.sin(a) + o[1] * 0.0008, z], c = [w(p, z0), w(q, z0), w(q, z1), w(p, z1)]; if (g > 0) c.reverse(); m.quad(...c, o, kC); }; m.as('cake.cream', 'food', () => { S(0, rc - 0.005, zp + hc * 0.3, zp + hc * 0.36); S(0, rc - 0.005, zp + hc * 0.62, zp + hc * 0.68); S(0, rc - 0.007, zt - 0.0065, zt - 0.0005); S(rc - 0.0048, rc - 0.0004, zp, zt - 0.0065); }, { solid: false, sharp: true, joint: true }); }
            const nd = 12; for (let i = 0; i < nd; i++) { const a = a0 + cut / 2 + 0.12 + ((Math.PI * 2 - cut - 0.24) * i) / (nd - 1); lathe('cake.dot', 'food', P(a, rc * 0.8, zt - 0.0004), Z, [[0, 0.0095], [0.005, 0.0085], [0.011, 0.002]], 7, kT); }
          }
          const dp = []; for (let k = 0; k <= N(8, 3); k++) { const t = (k / N(8, 3)) * (Math.PI / 2); dp.push([hd * Math.sin(t), Math.max(0.012, (r - 0.012) * Math.cos(t))]); }
          lathe('dome', 'glass', [0, 0, zp + 0.001], [0, 0, 1], dp, N(28, 10), kGlass, { as: { solid: false, sharp: true } });
          lathe('knob', 'glass', [0, 0, zp + hd - 0.002], [0, 0, 1], [[0, 0.012], [0.012, 0.018], [0.025, 0.012]], N(14, 6), kGlass, { as: { sharp: true } });
          top = H;
        } else {
          // a tiered stand: a foot, a rod up the middle, two or three plates getting smaller, each
          // with cakes on it, a finial on top
          const nt = H >= 0.32 ? 3 : 2, zf = 0.012, zTopP = H - 0.06, step = (zTopP - 0.02) / (nt - 1 || 1);
          lathe('foot', 'chrome', [0, 0, 0], [0, 0, 1], [[0, 0.05], [0.006, 0.048], [zf, 0.012]], N(20, 8), kChrome);
          rod('rod', 'chrome', [0, 0, zf], [0, 0, H - 0.03], 0.006, kChrome, { n: N(10, 6) });
          lathe('finial', 'chrome', [0, 0, H - 0.03], [0, 0, 1], [[0, 0.009], [0.012, 0.014], [0.024, 0.01], [0.03, 0.004]], N(12, 6), kChrome);
          for (let i = 0; i < nt; i++) {
            const z = 0.02 + step * i, rp = r * (1 - 0.22 * i), nm = 'plate.' + i;
            lathe(nm, 'china', [0, 0, z], [0, 0, 1], [[0, rp * 0.7], [0.006, rp * 0.92], [0.01, rp]], N(28, 10), kP);
            // the cakes in a ring round the rod, clear of it and of the plate's rim
            const nc = Math.max(3, Math.floor((2 * Math.PI * rp * 0.6) / 0.07)), rc = Math.min(0.026, rp * 0.22), rr = (rp + 0.012) / 2 + 0.005;
            if (hi || i === 0) for (let k = 0; k < nc; k++) {
              const a = (k / nc) * Math.PI * 2 + i * 0.4, cx = Math.cos(a) * rr, cy = Math.sin(a) * rr, hc = Math.min(0.035, step - 0.03);
              lathe('cake.' + i + '.' + k, 'food', [cx, cy, z + 0.009], [0, 0, 1], [[0, rc], [hc * 0.7, rc], [hc, rc * 0.5]], N(10, 4), lin(pick(CAKE, R)));
            }
          }
          top = H;
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KD.cakestand.h });
        return { probes, top, mount: 'surface' };
      }
      case 'tablet': {
        // a weighted foot, a short neck, the tablet leaning back on it, its screen toward the guest:
        // tabs, the open one in the shop's color, the dishes in rows of pictures, the button that sends the order
        const W = s.w, D = s.d, A = [0, -D / 2 + 0.014, 0.012], B = [0, D / 2 - 0.03, H - 0.006], v = K.unit(K.sub(B, A)), w = K.cross([1, 0, 0], v), len = Math.hypot(B[1] - A[1], B[2] - A[2]);
        const on = (t, out) => K.add(K.add(A, K.scl(v, len * t)), K.scl(w, out)), kBody = pick([0x1e1e20, 0xeceae4], R);
        box('foot', 'powder', -W * 0.3, W * 0.3, -D / 2 + 0.004, D / 2, 0, 0.012, N(0.004, 0), lin(kBody));
        if (hi) rod('neck', 'powder', [0, D / 2 - 0.03, 0.01], K.sub(on(0.45, 0), K.scl(w, 0.003)), 0.012, lin(kBody), { n: 10 });
        tslab('tablet', 'plastic', -W / 2, W / 2, A, B, 0.011, lin(kBody));
        tslab('tablet.screen', 'screen', -W / 2 + 0.01, W / 2 - 0.01, on(0.06, 0.0062), on(0.94, 0.0062), 0.002, lin(0xf2ece0), { sharp: true, solid: false });
        if (hi) {
          const n = 3, cw = (W - 0.032) / n;
          for (let i = 0; i < n; i++) tslab('tab.' + i, 'screen', -W / 2 + 0.016 + cw * i + 0.002, -W / 2 + 0.016 + cw * (i + 1) - 0.002, on(0.83, 0.0076), on(0.93, 0.0076), 0.0016, i ? lin(0xd8cfbe) : kAcc, { sharp: true, solid: false });
          for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) tslab('dish.' + j + '.' + i, 'screen', -W / 2 + 0.016 + cw * i + 0.003, -W / 2 + 0.016 + cw * (i + 1) - 0.003, on(0.24 + j * 0.3, 0.0076), on(0.49 + j * 0.3, 0.0076), 0.0016, lin(pick([0x8a4a22, 0xb8682e, 0xd8a848, 0x6a3a24, 0xc0442e], R)), { sharp: true, solid: false });
          tslab('send', 'screen', W * 0.12, W / 2 - 0.018, on(0.09, 0.0076), on(0.19, 0.0076), 0.0016, lin(0xd8602a), { sharp: true, solid: false });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KD.tablet.h });
        break;
      }
      default: {
        // a table number: a weighted disc, a post, a card in a clip
        const r = s.w / 2;
        lathe('base', 'chrome', [0, 0, 0], [0, 0, 1], [[0, r], [0.008, r], [0.012, r * 0.6]], N(20, 8), kChrome);
        rod('post', 'chrome', [0, 0, 0.012], [0, 0, H - 0.07], 0.003, kChrome, { n: N(8, 4) });
        box('card', 'paper', -0.045, 0.045, -0.0015, 0.0015, H - 0.07, H, 0, kWhite, sharp);
        probes.push({ name: 'height', size: 'h', value: H, range: KD.number.h });
      }
    }
    return { probes, top, mount: 'surface' };
  }
})();
