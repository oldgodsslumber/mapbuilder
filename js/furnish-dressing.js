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
    budget: (s) => ({ l0: ({ caddy: 4800, napkin: 900, menu: 700, call: 500, tissue: 500, jug: 2600, chopsticks: 1600, roll: 1400, susan: 900, number: 600, cakestand: 4000, tablet: 1200 })[s.kind], l1: ({ caddy: 1200, napkin: 200, menu: 160, call: 120, tissue: 120, jug: 640, chopsticks: 400, roll: 340, susan: 220, number: 140, cakestand: 700, tablet: 160 })[s.kind] }),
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
    if (!hi && !['caddy', 'jug', 'susan', 'roll', 'cakestand', 'tablet'].includes(s.kind)) {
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
      case 'cakestand': {
        const r = s.w / 2, CAKE = [0xf4e4c8, 0x6a3a22, 0xf0b0c0, 0xe8c070, 0xf8f4ec, 0xc04a3a], kP = lin(pick([0xf8f6f0, 0xf2f0ea, 0xe8f0f0], R));
        if (s.stand === 'dome') {
          // a cake plate on a short pedestal, a whole cake on it under a glass dome with its knob
          const zp = 0.06, rc = r * 0.68, hc = Math.min(0.1, H * 0.3), hd = H - zp - 0.012 - 0.025;
          lathe('plate', 'china', [0, 0, 0], [0, 0, 1], [[0, r * 0.4], [0.008, r * 0.38], [zp - 0.012, r * 0.16], [zp - 0.006, r * 0.95], [zp, r]], N(32, 10), kP);
          lathe('cake', 'food', [0, 0, zp], [0, 0, 1], [[0, rc], [hc - 0.01, rc], [hc, rc * 0.92]], N(24, 8), lin(pick(CAKE, R)));
          if (hi) lathe('cake.top', 'food', [0, 0, zp + hc - 0.004], [0, 0, 1], [[0, rc * 0.9], [0.008, rc * 0.82], [0.012, rc * 0.3]], 20, lin(pick(CAKE, R)));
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
