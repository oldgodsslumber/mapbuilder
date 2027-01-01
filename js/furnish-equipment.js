// Food equipment and counter fittings for the furniture catalog (FURNITURE_GUIDE.md section 14.1,
// family 4): one family of loose kit, each kind its own builder. Counter kit stands on its own feet
// at z 0 (an interior sets it on a counter's top); floor kit stands on the floor; the hood hangs on
// the wall (its back at y = depth / 2) with its bottom 2.0 m up. meta.mount says which. Front
// toward -y. Loads after js/furnish-shelving.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, revolve, torus, prism, sweepPath, sub, add, scl, unit, cross, rbox } = K;

  const FINISH = { stainless: 0xd8dadc, black: 0x232325, red: 0xb22a26, white: 0xeceae6, cream: 0xe8dcc0 };
  // per kind: width, depth, height (m), where it goes, and the finishes it comes in
  const KIND = {
    espresso: { w: [0.48, 1.05], d: [0.5, 0.6], h: [0.45, 0.55], mount: 'counter', fin: ['stainless', 'black', 'red', 'white', 'cream'] },
    grinder: { w: [0.18, 0.24], d: [0.3, 0.4], h: [0.5, 0.7], mount: 'counter', fin: ['black', 'stainless', 'white', 'red'] },
    'slice-warmer': { w: [0.55, 0.8], d: [0.45, 0.55], h: [0.5, 0.75], mount: 'counter', fin: ['stainless', 'black'] },
    'deck-oven': { w: [1.0, 1.6], d: [0.8, 1.0], h: [1.4, 1.85], mount: 'floor', fin: ['stainless'] },
    slicer: { w: [0.5, 0.65], d: [0.45, 0.55], h: [0.42, 0.5], mount: 'counter', fin: ['stainless'] },
    griddle: { w: [0.6, 1.2], d: [0.55, 0.7], h: [0.36, 0.42], mount: 'counter', fin: ['stainless'] },
    fryer: { w: [0.38, 0.5], d: [0.75, 0.85], h: [1.1, 1.2], mount: 'floor', fin: ['stainless'] },
    trompo: { w: [0.45, 0.6], d: [0.45, 0.6], h: [0.8, 1.0], mount: 'counter', fin: ['stainless'] },
    'soft-serve': { w: [0.5, 0.65], d: [0.7, 0.9], h: [1.45, 1.6], mount: 'floor', fin: ['stainless', 'white'] },
    'shaved-ice': { w: [0.3, 0.4], d: [0.3, 0.4], h: [0.45, 0.6], mount: 'counter', fin: ['red', 'white'] },
    popcorn: { w: [0.5, 0.7], d: [0.4, 0.5], h: [0.6, 0.8], mount: 'counter', fin: ['red'] },
    smoker: { w: [1.4, 2.0], d: [0.6, 0.8], h: [1.3, 1.6], mount: 'floor', fin: ['black'] },
    register: { w: [0.38, 0.45], d: [0.42, 0.5], h: [0.38, 0.46], mount: 'counter', fin: ['black', 'white'] },
    'hot-snack': { w: [0.6, 0.9], d: [0.45, 0.55], h: [0.55, 0.7], mount: 'counter', fin: ['stainless'] },
    oden: { w: [0.45, 0.7], d: [0.3, 0.4], h: [0.18, 0.24], mount: 'counter', fin: ['stainless'] },
    'bun-case': { w: [0.5, 0.7], d: [0.4, 0.5], h: [0.5, 0.65], mount: 'counter', fin: ['stainless', 'red'] },
    'rice-cooker': { w: [0.4, 0.55], d: [0.36, 0.5], h: [0.3, 0.42], mount: 'counter', fin: ['stainless', 'white', 'cream'] },
    'noodle-boiler': { w: [0.45, 0.75], d: [0.6, 0.75], h: [1.0, 1.1], mount: 'floor', fin: ['stainless'] },
    yakitori: { w: [0.6, 1.0], d: [0.22, 0.3], h: [0.18, 0.25], mount: 'counter', fin: ['stainless', 'black'] },
    siphon: { w: [0.5, 1.2], d: [0.25, 0.35], h: [0.45, 0.6], mount: 'counter', fin: ['stainless', 'black'] },
    hood: { w: [1.2, 3.0], d: [0.9, 1.2], h: [0.5, 0.65], mount: 'wall', fin: ['stainless'] },
    // (a yakiniku table's drop hood: a round canopy over the grill on a telescoping duct from the
    // ceiling, h its whole drop; an interior hangs it at z = ceiling - h, its rim about 0.5 m over the grill)
    drophood: { w: [0.32, 0.5], d: [0.32, 0.5], h: [0.9, 2.9], mount: 'ceiling', fin: ['stainless', 'black'] },
  };
  const HOOD_Z = 2.0; // (the hood's bottom edge above the floor)
  const DETAILS = {
    espresso: ['body', 'top', 'group', 'portafilter', 'wand', 'gauge', 'keypad', 'drip', 'leg'],
    grinder: ['base', 'body', 'head', 'spout', 'hopper', 'lid', 'beans', 'fork', 'dial'],
    'slice-warmer': ['base', 'canopy', 'glass', 'door', 'light', 'goods', 'foot'],
    'deck-oven': ['deck', 'door', 'handle', 'panel', 'knob', 'stand'],
    slicer: ['base', 'housing', 'blade', 'guard', 'carriage', 'pusher', 'gauge', 'goods', 'foot'],
    griddle: ['body', 'plate', 'trough', 'splash', 'knob', 'leg', 'goods'],
    fryer: ['cabinet', 'door', 'handle', 'panel', 'knob', 'oil', 'basket', 'flue', 'hanger', 'leg'],
    trompo: ['base', 'drip', 'burner', 'arm', 'spit', 'meat', 'pineapple', 'knob', 'foot'],
    'soft-serve': ['cabinet', 'hopper', 'head', 'spout', 'handle', 'drip', 'panel', 'vent', 'caster'],
    'shaved-ice': ['base', 'column', 'arm', 'spindle', 'holder', 'wheel', 'crank', 'bowl', 'ice'],
    popcorn: ['base', 'post', 'glass', 'header', 'sign', 'kettle', 'corn', 'foot'],
    smoker: ['barrel', 'firebox', 'chimney', 'leg', 'wheel', 'axle', 'shelf', 'handle', 'thermometer'],
    register: ['drawer', 'stand', 'screen', 'reader', 'lock'],
    'hot-snack': ['base', 'canopy', 'glass', 'door', 'light', 'shelf', 'goods', 'foot'],
    oden: ['body', 'wall', 'broth', 'divider', 'goods', 'knob', 'foot'],
    'bun-case': ['base', 'canopy', 'glass', 'door', 'light', 'goods', 'foot'],
    'rice-cooker': ['body', 'lid', 'handle', 'panel', 'vent', 'foot'],
    'noodle-boiler': ['cabinet', 'panel', 'knob', 'water', 'basket', 'splash', 'rail', 'leg'],
    yakitori: ['body', 'coals', 'rail', 'goods', 'foot'],
    siphon: ['tray', 'burner', 'stand', 'globe', 'bowl', 'tube', 'lid'],
    hood: ['back', 'side', 'top', 'slope', 'skirt', 'filter', 'gutter', 'light'],
    drophood: ['rim', 'canopy', 'filter', 'duct', 'sleeve', 'flange'],
  };
  // triangles at most (L0, L1), set from the checker's largest with room to spare
  const BUDGET = {
    espresso: [6000, 1200], grinder: [4500, 500], 'slice-warmer': [7000, 900], 'deck-oven': [24000, 900], slicer: [6500, 900],
    griddle: [9000, 600], fryer: [9000, 800], trompo: [3500, 600], 'soft-serve': [7000, 800], 'shaved-ice': [5000, 900],
    popcorn: [16000, 600], smoker: [6000, 1200], register: [2000, 400], 'hot-snack': [24000, 900], oden: [12000, 600],
    'bun-case': [9000, 900], 'rice-cooker': [4000, 700], 'noodle-boiler': [16000, 900], yakitori: [9000, 600], siphon: [9000, 1400], hood: [7000, 900], drophood: [9000, 500],
  };

  F.family({
    id: 'equipment', name: 'Food equipment', kind: 'equipment',
    budget: (s) => ({ l0: BUDGET[s.kind][0], l1: BUDGET[s.kind][1] }),
    slots: {
      kind: Object.keys(KIND),
      finish: ['stainless', 'black', 'red', 'white', 'cream'],
    },
    dims: {
      w: (s) => KIND[s.kind].w,
      d: (s) => (s.kind === 'drophood' && s.w ? [s.w, s.w] : KIND[s.kind].d),
      h: (s) => KIND[s.kind].h,
    },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.finish !== undefined && !KIND[s.kind].fin.includes(s.finish)) out.push(`a ${s.kind} comes in ${KIND[s.kind].fin.join(', ')}`);
      return out;
    },
    styles: {
      cafe: { kind: ['espresso', 'grinder', 'register'] },
      pizzeria: { kind: ['slice-warmer', 'deck-oven', 'register'] },
      deli: { kind: ['slicer', 'register'] },
      diner: { kind: ['griddle', 'fryer', 'register', 'hood'] },
      taqueria: { kind: ['trompo', 'griddle', 'register', 'hood'] },
      icecream: { kind: ['soft-serve', 'register'] },
      snackbar: { kind: ['popcorn', 'register'] },
      bbq: { kind: ['smoker'] },
      konbini: { kind: ['hot-snack', 'oden', 'bun-case', 'register'] },
      ramen: { kind: ['noodle-boiler', 'rice-cooker', 'hood'] },
      izakaya: { kind: ['yakitori', 'rice-cooker', 'hood'] },
      kakigori: { kind: ['shaved-ice'] },
      yakiniku: { kind: ['drophood'], finish: ['stainless', 'black'] },
      kissaten: { kind: ['siphon', 'grinder', 'register'], finish: ['stainless', 'black'] },
    },
    palette(s, r) {
      return { finish: FINISH[s.finish] || FINISH.stainless, seed: Math.floor(r() * 1e9) };
    },
    details: (s) => DETAILS[s.kind],
    build: (s, lod, m) => buildKit(s, lod, m),
  });
  F.EQUIPMENT = KIND;

  // ---- the kit tools, shared with other families of small fittings (F.kitTools): the boxer, a
  // lathe, a rod, a knob, a foot, the four corners of a rectangle, a tilted plate
  function kitTools(m, hi) {
    const N = (a, b) => (hi ? a : b), box = F.boxer(m, hi), kDark = lin(0x1e1e20), kRub = lin(0x1a1a1a);
    // a body of revolution (prof [[s along ax, r]]) as part name
    // (o.sit: it stands on something or is buried in it, its underside never seen: none drawn)
    // (at L1 one cylinder at its widest, square when small: the far view needs the outline only)
    const lathe = (name, mat, c, ax, prof, n, k, o = {}) => m.as(name, mat, () => {
      if (!hi && o.whole) void 0; // (a thing as big as a house keeps its shape far off too)
      else if (!hi) { const rm = Math.max(...prof.map((q) => q[1])); const S = prof.map((q) => q[0]), a = Math.min(...S), b = Math.max(...S), e = S[S.length - 1]; /* (a big open bowl stays open, what is in it shows) */ prof = rm >= 0.1 && S[0] === a && e < b - 0.02 ? [[a, rm], [b, rm], [b, rm - 0.012], [e, rm - 0.014]] : [[a, rm], [b, rm]]; n = rm < 0.03 ? 4 : rm < 0.1 ? 6 : Math.min(n, 12); }
      else if (F.lean > 1 && n > 9) n = Math.max(9, Math.round(n * (F.lean > 3 ? 0.6 : 0.8))); // (a piece over its budget, built again plainer: F.build)
      else if (o.sit) n = K.sidesFor(Math.max(...prof.map((q) => q[1])), n);
      // (the centre snapped just off the checker's 0.1 mm weld grid, so float noise round it never
      // splits one corner in two)
      revolve(m, c.map((v) => (Math.round(v * 1e4) + 0.3) / 1e4), ax, prof, n, k, o.caps || (hi && o.sit ? [false, 'fan'] : [true, true]));
    }, Object.assign({ joint: true }, hi && o.sit ? { solid: false } : null, o.as || {}));
    // a round rod from a to b, cut in lengths so its sides don't become slivers
    const rod = (name, mat, a, b, r, k, o = {}) => {
      if (!hi && r < 0.02) { const e1 = unit(sub(b, a)), [e2, e3] = K.basis(e1); m.as(name, mat, () => rbox(m, scl(add(a, b), 0.5), e1, Math.hypot(...sub(b, a)) / 2, e2, r, e3, r, 0, k), Object.assign({ joint: true }, o.as || {})); return; }
      const n = o.n || N(10, 5), L = Math.hypot(...sub(b, a)), segs = Math.max(1, Math.ceil(L / (80 * ((2 * Math.PI * r) / n))));
      lathe(name, mat, a, sub(b, a), Array.from({ length: segs + 1 }, (_, i) => [(L * i) / segs, r]), n, k, o);
    };
    const knob = (name, x, y, z, k = kDark, r = 0.018, dir = [0, -1, 0]) => lathe(name, 'plastic', [x, y, z], dir, [[0, r], [0.012, r], [0.02, r * 0.72]], N(12, 6), k);
    const foot = (name, x, y, h, r = 0.018, mat = 'rubber', k = kRub) => lathe(name, mat, [x, y, 0], [0, 0, 1], [[0, r * 0.85], [h * 0.35, r], [h, r]], N(12, 8), k);
    const corners = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([x, y], i) => [x, y, i]);
    // a flat plate between two points A, B (map points), across x from xa to xb, t thick
    const tslab = (name, mat, xa, xb, A, B, t, k, opts = {}) => m.as(name, mat, () => {
      const v = unit(sub(B, A)), u = [1, 0, 0], w = cross(u, v), hl = Math.hypot(...sub(B, A)) / 2, hx = (xb - xa) / 2;
      const o = [(xa + xb) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      F.slab(m, { o, u, v, w }, F.densify([[-hx, -hl], [hx, -hl], [hx, hl], [-hx, hl]], hi ? 0.25 : Math.min(2.4, 150 * t)), -t / 2, t / 2, hi && !opts.sharp ? 0.003 : 0, k, { nE: 1, nT: 1 });
    }, { joint: true, sharp: !!opts.sharp, solid: opts.solid !== false });
    // an open box (a sink bowl, a crate): its floor (floorT thick, in 1 mm all round) and four walls t
    // thick, the front and back the full width, the sides between them (0.5 mm in, sideDrop short of
    // the top); walls from the floor's top when o.over (else from z0); corners rounded r (sharp at 0).
    // At L1 one box.
    const openBox = (name, mat, x0, x1, y0, y1, z0, z1, k, o = {}) => {
      const SH = { as: { sharp: true } };
      if (!hi) { box(name, mat, x0, x1, y0, y1, z0, z1, 0, k, SH); return; }
      const t = o.t, ft = o.floorT != null ? o.floorT : t, r = o.r || 0, sh = r ? undefined : SH, zw = o.over ? z0 + ft : z0;
      box(name, mat, x0 + 0.001, x1 - 0.001, y0 + 0.001, y1 - 0.001, z0, z0 + ft, r, k, sh);
      box(name, mat, x0, x1, y0, y0 + t, zw, z1, r, k, sh);
      box(name, mat, x0, x1, y1 - t, y1, zw, z1, r, k, sh);
      box(name, mat, x0 + 0.0005, x0 + t, y0 + t, y1 - t, o.over ? zw : z0 + 0.0005, z1 - (o.sideDrop || 0.001), r, k, sh);
      box(name, mat, x1 - t, x1 - 0.0005, y0 + t, y1 - t, o.over ? zw : z0 + 0.0005, z1 - (o.sideDrop || 0.001), r, k, sh);
    };
    // a bar pull from p0 to p1 (r round, in chrome unless told) on two posts back to the body: each
    // post from its end of the bar along standoff (a vector), rPost round
    const barPull = (name, p0, p1, standoff, r, rPost, k, mat = 'chrome') => {
      rod(name, mat, p0, p1, r, k, { n: N(10, 4) });
      for (const q of [p0, p1]) rod(name + '.post', mat, q, add(q, standoff), rPost, k, { n: N(8, 4) });
    };
    // a prism: a convex outline (counter-clockwise) extruded from a to b along z (axis 'z': the
    // outline in x, y) or x (axis 'x': the outline in y, z); edges rounded r at L0, the outline
    // densified every o.step (0.25 m) and o.nE (2) bands round its edges; o.slab: F.slab's options
    const PRISM = { z: { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, x: { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] } };
    const outlinePrism = (name, mat, outline, a, b, r, k, o = {}) => m.as(name, mat, () => F.slab(m, PRISM[o.axis || 'z'], hi ? F.densify(outline, o.step || 0.25) : outline, a, b, hi ? r : 0, k, Object.assign({ nE: hi ? o.nE || 2 : 1, nT: 1 }, o.slab || {})), Object.assign({ joint: true }, o.as || {}));
    return { box, lathe, rod, knob, foot, corners, tslab, openBox, barPull, prism: outlinePrism, kDark, kRub };
  }
  F.kitTools = kitTools;

  // ---- flat art on a face: thin colored shapes laid on a front (screens, title cards, a dartboard's
  // wedges), each layer 1 mm out from the one under it. A frame: o, u across, v up, w out of the face.
  F.faceArt = (m) => {
    const JO = { solid: false, sharp: true, joint: true };
    const front = (y) => ({ o: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] });
    const at = (fr, a, b) => add(add(fr.o, scl(fr.u, a)), scl(fr.v, b));
    // rects [[u0, u1, v0, v1], ...] in one color
    const flat = (name, mat, k, rects, fr) => m.as(name, mat, () => { for (const [a, b, c, d] of rects) m.quad(at(fr, a, c), at(fr, b, c), at(fr, b, d), at(fr, a, d), fr.w, k); }, JO);
    // a number in seven strokes a figure, h high, its middle at u, its foot at v
    const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
    const figures = (str, u, v, h) => {
      const wd = h * 0.54, t = h * 0.16, gap = h * 0.2, out = [];
      let x = u - (str.length * wd + (str.length - 1) * gap) / 2;
      for (const ch of str) {
        const S = { a: [x + t, x + wd - t, v + h - t, v + h], b: [x + wd - t, x + wd, v + h / 2, v + h], c: [x + wd - t, x + wd, v, v + h / 2], d: [x + t, x + wd - t, v, v + t], e: [x, x + t, v, v + h / 2], f: [x, x + t, v + h / 2, v + h], g: [x + t, x + wd - t, v + h / 2 - t / 2, v + h / 2 + t / 2] };
        for (const c of SEG[+ch]) out.push(S[c]);
        x += wd + gap;
      }
      return out;
    };
    // a dartboard's face, R to the edge of its number ring: twenty wedges in their real order, 20 at the
    // top, the double and triple rings, the bull, the numbers. The gaps between are the wire
    const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    const dartboard = (name, u, v, R, fr, o = {}) => {
      const c = Object.assign({ dark: 0x1a1a1a, light: 0xe8dcb8, a: 0xc0282a, b: 0x1e7a3a, num: 0xf0ece0, mat: 'felt' }, o), hi = o.hi !== false;
      const P = (a, r) => at(fr, u + Math.cos(a) * r, v + Math.sin(a) * r), g = 0.006 * R;
      const band = (part, r0, r1, pick2) => { for (const odd of [0, 1]) m.as(name + '.' + part + '.' + odd, c.mat, () => { for (let i = odd; i < 20; i += 2) { const mid = Math.PI / 2 - (i * Math.PI) / 10, h = Math.PI / 20, n = hi ? 2 : 1; for (let j = 0; j < n; j++) { const e = (r, s) => Math.max(-h + g / r, Math.min(h - g / r, -h + (2 * h * s) / n)); m.quad(P(mid + e(r0, j), r0), P(mid + e(r1, j), r1), P(mid + e(r1, j + 1), r1), P(mid + e(r0, j + 1), r0), fr.w, lin(pick2(odd))); } } }, JO); };
      const S = (odd) => (odd ? c.light : c.dark), D = (odd) => (odd ? c.b : c.a);
      if (!hi) { band('wedge', 0.1 * R, 0.75 * R, S); return; }
      band('wedge.in', 0.078 * R, 0.43 * R, S); band('triple', 0.44 * R, 0.485 * R, D); band('wedge.out', 0.495 * R, 0.705 * R, S); band('double', 0.715 * R, 0.76 * R, D);
      for (const [r, k, j] of [[0.068, c.b, 0], [0.03, c.a, 1]]) { const f2 = Object.assign({}, fr, { o: add(fr.o, scl(fr.w, j * 0.001)) }); m.as(name + '.bull.' + j, c.mat, () => { for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, b = ((i + 1) * Math.PI) / 8; m.tri(at(f2, u, v), at(f2, u + Math.cos(a) * r * R, v + Math.sin(a) * r * R), at(f2, u + Math.cos(b) * r * R, v + Math.sin(b) * r * R), fr.w, lin(k)); } }, JO); }
      const h = 0.095 * R;
      flat(name + '.number', c.mat, lin(c.num), ORDER.flatMap((n, i) => { const a = Math.PI / 2 - (i * Math.PI) / 10; return figures(String(n), u + Math.cos(a) * 0.865 * R, v + Math.sin(a) * 0.865 * R - h / 2, h); }), fr);
    };
    return { front, flat, figures, dartboard };
  };

  function buildKit(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const box = F.boxer(m, hi), rnd = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kF = lin(s.colors.finish), fMat = s.finish === 'stainless' ? 'stainless' : 'powder';
    const kSteel = lin(0xd8dadc), kAl = lin(0xc4c8cc), kDark = lin(0x1e1e20), kRub = lin(0x1a1a1a), kGlass = lin(0xd8e8e8), kIron = lin(0x2a2a2a), kLight = lin(0xf4f8ff);
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
    const probes = [];
    const { lathe, rod, knob, foot, corners, tslab } = kitTools(m, hi);
    const nrm3 = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
    const food = (hex, f = 0.12) => { const k = lin(hex); const j = 1 + (rnd() - 0.5) * f; return [Math.min(1, k[0] * j), Math.min(1, k[1] * j), Math.min(1, k[2] * j)]; };
    const top = (x, y, v, lo, hi2) => probes.push({ name: 'height', x, y, range: [lo, hi2] });
    const R = KIND[s.kind].h;
    const meta = (o = {}) => Object.assign({ probes, mount: KIND[s.kind].mount, clearance: { front: KIND[s.kind].mount === 'floor' ? 0.9 : 0.5, back: 0, side: 0 } }, o);

    switch (s.kind) {
      case 'espresso': {
        // ---- a commercial espresso machine: one to three groups across a body on chrome legs
        const g = W < 0.62 ? 1 : W < 0.88 ? 2 : 3, yF = yf + 0.13, zT = H - 0.06, zG = zT - 0.13;
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05)) lathe('leg.' + i, 'chrome', [x, y, 0], [0, 0, 1], [[0, 0.016], [0.012, 0.02], [0.06, 0.02]], N(12, 8), kSteel);
        box('body.base', fMat, x0, x1, yf, yb, 0.06, 0.1, 0.006, kF);
        box('body', fMat, x0, x1, yF, yb, 0.1, zT, 0.01, kF);
        box('drip', 'stainless', x0 + 0.02, x1 - 0.02, yf + 0.004, yF, 0.1, 0.13, 0.004, kSteel);
        box('drip.grate', 'iron', x0 + 0.03, x1 - 0.03, yf + 0.014, yF - 0.01, 0.13, 0.134, 0, kDark, sharp);
        box('top', 'stainless', x0 + 0.01, x1 - 0.01, yF + 0.01, yb - 0.01, zT, zT + 0.015, 0.004, kSteel);
        // the cup rail round the warmer
        const zR = H - 0.007, ra = [x0 + 0.03, x1 - 0.03], rb = [yF + 0.03, yb - 0.03];
        for (const [x, y, i] of corners(ra[0], ra[1], rb[0], rb[1])) rod('top.post.' + i, 'chrome', [x, y, zT + 0.014], [x, y, zR], 0.006, kSteel, { n: N(8, 4) });
        for (const [a, b, i] of [[[ra[0], rb[0]], [ra[1], rb[0]], 0], [[ra[0], rb[1]], [ra[1], rb[1]], 1], [[ra[0], rb[0]], [ra[0], rb[1]], 2], [[ra[1], rb[0]], [ra[1], rb[1]], 3]])
          rod('top.rail.' + i, 'chrome', [a[0], a[1], zR], [b[0], b[1], zR], 0.006, kSteel, { n: N(8, 4) });
        for (let i = 0; i < g; i++) {
          const gx = x0 + (W * (i + 0.5)) / g, yc = yf + 0.05;
          box('group.' + i, 'chrome', gx - 0.035, gx + 0.035, yc + 0.03, yF + 0.005, zG - 0.03, zG + 0.03, 0.006, kSteel);
          lathe('group.' + i + '.head', 'chrome', [gx, yc, zG - 0.05], [0, 0, 1], [[0, 0.04], [0.01, 0.045], [0.07, 0.045], [0.085, 0.035]], N(20, 8), kSteel);
          lathe('portafilter.' + i, 'chrome', [gx, yc, zG - 0.05], [0, 0, -1], [[0, 0.04], [0.035, 0.036]], N(16, 8), kSteel);
          rod('portafilter.' + i + '.handle', 'plastic', [gx, yc - 0.03, zG - 0.07], [gx, yf - 0.09, zG - 0.1], 0.012, kDark);
          if (hi) box('keypad.' + i, 'gloss', gx - 0.03, gx + 0.03, yF - 0.006, yF, zG + 0.04, zG + 0.065, 0.002, kDark);
        }
        if (hi) {
          // steam wands at the ends, each under its valve knob
          const xs = g === 1 ? [x1 - 0.07] : [x0 + 0.07, x1 - 0.07];
          xs.forEach((x, j) => {
            knob('wand.' + j + '.knob', x, yF, zG + 0.045, kDark, 0.016);
            m.as('wand.' + j, 'stainless', () => sweepPath(m, [[x, yF + 0.004, zG], [x, yF - 0.04, zG], [x, yF - 0.07, zG - 0.04], [x, yF - 0.07, 0.22]], K.circle(0.005, 8), kSteel, [1, 0, 0]), { joint: true });
          });
          // pressure gauges
          for (const [gx, j] of g === 1 ? [[x0 + 0.09, 0]] : g === 2 ? [[0, 0]] : [[x0 + W / 3, 0], [x1 - W / 3, 1]]) {
            lathe('gauge.' + j, 'chrome', [gx, yF, zT - 0.05], [0, -1, 0], [[0, 0.03], [0.012, 0.03], [0.014, 0.026]], 16, kSteel);
            lathe('gauge.' + j + '.face', 'gloss', [gx, yF - 0.012, zT - 0.05], [0, -1, 0], [[0, 0.024], [0.003, 0.024]], 16, lin(0xf2f0ea));
          }
        }
        top(0, (yF + yb) / 2, 0, R[0] - 0.045, R[1] - 0.045);
        return meta();
      }
      case 'grinder': {
        // ---- a coffee grinder: base, motor tower, the burr head over the portafilter fork, a hopper
        const yH = yf + 0.05, yc = (yH + yb) / 2, rh = Math.min(W / 2 - 0.006, (yb - yH) / 2 - 0.004, 0.1);
        box('base', fMat, x0, x1, yf, yb, 0, 0.04, 0.008, kF);
        box('body', fMat, x0 + 0.012, x1 - 0.012, yf + 0.11, yb - 0.01, 0.04, H - 0.24, 0.01, kF);
        box('head', fMat, x0 + 0.008, x1 - 0.008, yH, yb - 0.005, H - 0.24, H - 0.16, 0.01, kF);
        box('spout', 'stainless', -0.02, 0.02, yH + 0.005, yH + 0.045, H - 0.27, H - 0.24, 0.004, kSteel);
        lathe('hopper', 'glass', [0, yc, H - 0.16], [0, 0, 1], [[0, 0.04], [0.03, 0.05], [0.13, rh]], N(20, 8), kGlass, { as: { solid: false, sharp: true } });
        lathe('lid', 'plastic', [0, yc, H - 0.03], [0, 0, 1], [[0, rh + 0.004], [0.018, rh + 0.004], [0.022, rh * 0.6], [0.03, 0.015]], N(20, 8), kDark);
        if (hi) {
          { const lz = H - 0.159; lathe('beans', 'food', [0, yc, lz], [0, 0, 1], [[0, 0.036], [0.03, 0.046], [0.1, rh * 0.84], [0.11, rh * 0.6], [0.118, rh * 0.2]], 16, food(0x3a2216)); lathe('hopper.collar', 'chrome', [0, yc, lz - 0.0005], [0, 0, 1], [[0, 0.056], [0.012, 0.056], [0.014, 0.05]], 20, kSteel);
          // (the face plate with its dose keys and count, vents down the back, the tray and its grounds, a badge)
          const yb0 = yf + 0.11, put = (n, mt, a, b, c, d, y, t, k) => box(n, mt, a, b, y - t, y + 0.0005, c, d, 0, k, { as: { sharp: true } }), zh = H - 0.2; put('face', 'gloss', -W / 2 + 0.024, W / 2 - 0.024, zh - 0.026, zh + 0.026, yH, 0.003, kDark); put('face.count', 'lamp', -0.052, -0.014, zh - 0.01, zh + 0.012, yH - 0.0025, 0.0032, lin(0xff8a4a)); for (const g of [0, 1]) lathe('face.key', 'chrome', [0.012 + g * 0.032, yH - 0.0025, zh], [0, -1, 0], [[0, 0.0105], [0.004, 0.01], [0.006, 0.006]], 12, kSteel);
          for (let i = 0; i < 5; i++) box('vent', 'plastic', x0 + 0.045, x1 - 0.045, yb - 0.0105, yb - 0.0065, 0.1 + i * 0.016, 0.107 + i * 0.016, 0, kDark, { as: { sharp: true } });
          box('tray', 'stainless', x0 + 0.02, x1 - 0.02, yf + 0.014, yb0 - 0.006, 0.0395, 0.046, 0.002, kSteel); lathe('grounds', 'food', [0.012, yf + 0.06, 0.0455], [0, 0, 1], [[0, 0.022], [0.004, 0.013], [0.007, 0.003]], 10, food(0x4a2c1a)); put('badge', 'chrome', -0.024, 0.024, H - 0.3, H - 0.286, yb0, 0.003, kSteel); }
          for (const x of [-0.03, 0.03]) rod('fork.' + (x > 0 ? 1 : 0), 'stainless', [x, yf + 0.114, 0.16], [x, yH + 0.01, 0.16], 0.005, kSteel, { n: 8 });
          knob('dial', x1 - 0.012, (yf + 0.11 + yb) / 2, Math.max(0.1, H - 0.35), kDark, 0.022, [1, 0, 0]);
        }
        top(0, yc, 0, R[0], R[1]);
        return meta();
      }
      case 'slice-warmer':
      case 'hot-snack':
      case 'bun-case':
        return warmerCase();
      case 'deck-oven': {
        // ---- a pizza deck oven: two or three decks on a stand, each a door with a window and a
        // handle, a control panel beside it
        const nd = H >= 1.7 ? 3 : 2, hd = 0.34, zs = H - nd * hd;
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.06, yb - 0.04)) {
          lathe('stand.foot.' + i, 'stainless', [x, y, 0], [0, 0, 1], [[0, 0.012], [0.025, 0.024], [0.03, 0.024]], N(12, 8), kSteel);
          box('stand.leg.' + i, 'stainless', x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.03, zs, 0.004, kSteel);
        }
        box('stand.shelf', 'stainless', x0 + 0.045, x1 - 0.045, yf + 0.065, yb - 0.045, 0.18, 0.2, 0.004, kSteel);
        for (const [y0, y1, j] of [[yf + 0.045, yf + 0.075, 0], [yb - 0.055, yb - 0.025, 1]]) box('stand.rail.' + j, 'stainless', x0 + 0.045, x1 - 0.045, y0, y1, zs - 0.05, zs, 0.004, kSteel);
        for (let i = 0; i < nd; i++) {
          const z0 = zs + i * hd;
          if (!hi) { box('deck.' + i, 'stainless', x0, x1, yf + 0.03, yb, z0, z0 + hd, 0.008, kSteel); box('door.' + i, 'stainless', x0 + 0.03, x1 - 0.26, yf, yf + 0.03, z0 + 0.05, z0 + hd - 0.05, 0.006, kSteel); }
          if (hi) { // (a real hearth behind a pane: the stone floor, the burner's glow at the back, pies baking; the set heat, a mark round each knob, a lamp)
            const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, e, f, y, k) => m.as(nm, mt, () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC), jr = { as: { joint: true } };
            const a = x0 + 0.1, b = x1 - 0.33, e = z0 + 0.095, f = z0 + hd - 0.115, w = b - a, nm = 'door.' + i + '.window', np = w > 0.75 ? 2 : 1, off = (i + Math.floor(s.colors.seed)) % 3, Y1 = yf + 0.42, yc = yf + 0.225;
            box('deck.' + i, 'stainless', x0, x1, Y1 - 0.0005, yb, z0, z0 + hd, 0.008, kSteel); box('deck.' + i, 'stainless', x0, x1, yf + 0.03, Y1, z0, e - 0.012, 0.005, kSteel, jr); box('deck.' + i, 'stainless', x0, x1, yf + 0.03, Y1, f + 0.012, z0 + hd, 0.005, kSteel, jr); box('deck.' + i, 'stainless', x0, a - 0.02, yf + 0.03, Y1, e - 0.0125, f + 0.0125, 0, kSteel, sharp); box('deck.' + i, 'stainless', b + 0.02, x1, yf + 0.03, Y1, e - 0.0125, f + 0.0125, 0, kSteel, sharp);
            for (const [u, v, p, q] of [[x0 + 0.03, a, z0 + 0.05, z0 + hd - 0.05], [b, x1 - 0.26, z0 + 0.05, z0 + hd - 0.05], [a - 0.004, b + 0.004, z0 + 0.05, e], [a - 0.004, b + 0.004, f, z0 + hd - 0.05]]) box('door.' + i, 'stainless', u, v, yf, yf + 0.0305, p, q, 0.003, kSteel, jr);
            const kIn = lin(0x3a2418); box('hearth.' + i, 'iron', a - 0.0205, b + 0.0205, Y1 - 0.006, Y1 + 0.002, e - 0.0142, f + 0.0146, 0, kIn, sharp); for (const [u, v] of [[a - 0.022, a - 0.016], [b + 0.016, b + 0.022]]) box('hearth.' + i, 'iron', u, v, yf + 0.031, Y1 - 0.0055, e - 0.0142, f + 0.0146, 0, kIn, sharp); box('hearth.' + i, 'iron', a - 0.0165, b + 0.0165, yf + 0.031, Y1 - 0.0055, f + 0.0085, f + 0.0135, 0, kIn, sharp); const sn = np + 1; for (let j = 0; j < sn; j++) box('hearth.stone.' + i, 'stone', a - 0.016 + (j * (w + 0.032)) / sn + (j ? 0.001 : 0), a - 0.016 + ((j + 1) * (w + 0.032)) / sn - 0.001, yf + 0.032, Y1 - 0.02, e - 0.0135, e - 0.001, 0.0015, lin(0xc8a884), jr);
            box('hearth.glow.' + i, 'lamp', a + 0.01, b - 0.01, Y1 - 0.0125, Y1 - 0.0055, e + 0.002, e + 0.016, 0, lin(0xff8a30), sharp); for (let j = 0; j < 11; j++) lathe('hearth.flame.' + i, 'lamp', [a + 0.03 + (j * (w - 0.06)) / 10, Y1 - 0.0095, e + 0.0155], [0, 0, 1], [[0, 0.0045], [0.006, 0.006], [0.016 + 0.006 * ((j * 7) % 3), 0.0012]], 6, lin(j % 2 ? 0xffc050 : 0xffa038)); box('hearth.bulb.' + i, 'bulb', a + 0.03, b - 0.03, yf + 0.05, yf + 0.062, f + 0.001, f + 0.0088, 0, lin(0xffb060), sharp);
            if (off !== 2 || i === 0) for (let j = 0; j < np; j++) { const x = a + (w * (j + 0.5)) / np, r = Math.min(0.155, w / np / 2 - 0.02), z = e - 0.0012, pie = 'pie.' + i, kd = [[0xd8a04a, 0xe8b850], [0xc88a44, 0xe0a840]][(i + j) % 2], top9 = z + 0.0135; F.skin(m, pie, 'food', 5, 30, (u, v) => { const t = v * 2 * Math.PI, q = [[0.95, 0], [1, 0.007], [0.985, 0.0185], [0.93, 0.0225], [0.875, 0.0165], [0.86, 0.0125]][Math.round(u * 5)], n = 1 + 0.012 * Math.sin(t * 5 + j) + 0.008 * Math.sin(t * 9 + i); return [x + Math.cos(t) * r * q[0] * n, yc + Math.sin(t) * r * q[0] * n, z + q[1] * (1 + 0.12 * Math.sin(t * 7 + i * 2))]; }, (u, v) => lin(kd[0]).map((n) => n * (0.82 + 0.25 * Math.sin(v * 44 + u * 5))), { wrap: true, flip: true, as: { solid: false } }); lathe(pie, 'food', [x, yc, z + 0.004], [0, 0, 1], [[0, r * 0.88], [0.0092, r * 0.885]], 28, lin(kd[1]));
              const kt = [[0xb0301e, 0.021, 9], [0x4a7a34, 0.012, 11], [0xe8dcc0, 0.02, 7]][(i * 2 + j + off) % 3]; for (let g = 0; g < kt[2]; g++) { const t = g * 2.4 + i, q = r * 0.78 * Math.sqrt((g + 0.4) / kt[2]); lathe(pie + '.topping', 'food', [x + Math.cos(t) * q, yc + Math.sin(t) * q, top9 - 0.002], [0, 0, 1], [[0, kt[1] * (r / 0.155)], [0.0042, kt[1] * 0.95 * (r / 0.155)], [0.0038, kt[1] * 0.5 * (r / 0.155)]], 10, lin(kt[0]).map((n) => n * (0.9 + 0.12 * (g % 3)))); } for (let g = 0; g < 8; g++) { const t = g * 2.4 + 1.3, q = r * 0.74 * Math.sqrt((g + 0.7) / 8); lathe(pie + '.cheese', 'food', [x + Math.cos(t) * q, yc + Math.sin(t) * q, top9 - 0.0027], [0, 0, 1], [[0, 0.013], [0.0036, 0.009]], 8, lin(g % 2 ? 0xf0d48a : 0xd89a3a)); } }
            box(nm, 'glass.case', a - 0.003, b + 0.003, yf + 0.011, yf + 0.017, e - 0.003, f + 0.003, 0, lin(0xffe8d0), sharp); F.rim((u, v, c, d) => box(nm + '.frame', 'chrome', u, v, yf - 0.007, yf + 0.0005, c, d, 0, kSteel, sharp), a - 0.014, b + 0.014, e - 0.014, f + 0.014, 0.0136);
            // (barrels the door drops on, its sides louvered and riveted, the vent across its back)
            for (const x of [x0 + 0.09, x1 - 0.33]) rod('door.' + i + '.hinge', 'chrome', [x - 0.025, yf + 0.004, z0 + 0.0465], [x + 0.025, yf + 0.004, z0 + 0.0465], 0.0068, kSteel); for (const g of [-1, 1]) { const q = (u, v) => (g < 0 ? [x0 - v, x0 - u] : [x1 + u, x1 + v]); for (let j = 0; j < 7; j++) box('louver.' + i, 'stainless', ...q(-0.001, 0.006), yb - 0.3, yb - 0.08, z0 + 0.1 + j * 0.022, z0 + 0.112 + j * 0.022, 0.0025, kSteel, jr); for (let j = 0; j < 5; j++) lathe('rivet.' + i, 'chrome', [g < 0 ? x0 + 0.0005 : x1 - 0.0005, Y1 + 0.018, z0 + 0.04 + j * 0.065], [g, 0, 0], [[0, 0.0055], [0.002, 0.0045], [0.003, 0.002]], 8, kSteel); } box('back.' + i, 'stainless', x0 + 0.06, x1 - 0.06, yb - 0.001, yb + 0.004, z0 + 0.04, z0 + hd - 0.04, 0.0015, lin(0xb8bcc0), jr); for (let j = 0; j < 8; j++) box('back.slot.' + i, 'powder', x0 + 0.12, x1 - 0.12, yb + 0.002, yb + 0.0055, z0 + 0.1 + j * 0.018, z0 + 0.106 + j * 0.018, 0, kDark, sharp);
            const px = x1 - 0.13, yp = yf + 0.01; box('panel.' + i + '.clock', 'screen', px - 0.06, px + 0.06, yp - 0.004, yp + 0.0005, z0 + hd * 0.66, z0 + hd * 0.66 + 0.046, 0, lin(0x2a0e0c), sharp); F.flatWords(m, 'panel.' + i + '.digit', 'lamp', ['550', '525', '600'][(i + off) % 3], { o: [px, yp - 0.004, z0 + hd * 0.66 + 0.023], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.03, lin(0xff6a3a), { mid: 1 });
            for (let j = 0; j < 2; j++) for (let g = 0; g < 7; g++) { const t = Math.PI * (1.25 - g * 0.25), u = x1 - 0.18 + j * 0.1 + Math.cos(t) * 0.031, v = z0 + hd * 0.42 + Math.sin(t) * 0.031; fl('panel.' + i + '.mark', 'gloss', u - 0.002, u + 0.002, v - 0.002, v + 0.002, yp - 0.0014, lin(0xe8e8e4)); } lathe('panel.' + i + '.lamp', 'lamp', [px, yp + 0.0005, z0 + 0.058], [0, -1, 0], [[0, 0.007], [0.005, 0.006]], 10, lin(off === i ? 0xe8a03a : 0x5ad07a));
          }
          const zh = z0 + hd - 0.085;
          rod('handle.' + i, 'stainless', [x0 + 0.06, yf - 0.045, zh], [x1 - 0.29, yf - 0.045, zh], 0.012, kSteel);
          for (const [x, j] of [[x0 + 0.07, 0], [x1 - 0.3, 1]]) box('handle.' + i + '.post.' + j, 'stainless', x - 0.008, x + 0.008, yf - 0.045, yf + 0.002, zh - 0.008, zh + 0.008, 0.002, kSteel);
          box('panel.' + i, 'powder', x1 - 0.24, x1 - 0.02, yf + 0.01, yf + 0.031, z0 + 0.03, z0 + hd - 0.03, 0.004, kDark);
          if (hi) for (let j = 0; j < 2; j++) knob('knob.' + i + '.' + j, x1 - 0.18 + j * 0.1, yf + 0.01, z0 + hd * 0.42, lin(0xd8dadc), 0.02);
        }
        if (hi) { // (under it: trays of dough one on another, a stack of pans)
          // (boxes folded and stacked, each lid over its tray, the shop's print on the front and the top one)
          const a = x0 + 0.1, dw = Math.min(0.42, W * 0.4), kT = lin([0xe8e2d4, 0xc8a070, 0xeae6da][Math.floor(s.colors.seed) % 3]), kR = lin([0xb8281e, 0x2a5a3a, 0x24406a][Math.floor(s.colors.seed) % 3]), nbx = Math.min(6, Math.floor((zs - 0.28) / 0.047)); for (let i = 0; i < nbx; i++) { const o = 0.006 * ((i * 2) % 3 - 1), y0 = yf + 0.12 + 0.004 * (i % 3), z = 0.1998 + i * 0.046, A = a + o, B9 = a + dw + o; box('stock.box', 'cardboard', A + 0.003, B9 - 0.003, y0 + 0.003, y0 + dw - 0.003, z, z + 0.04, 0, kT.map((v) => v * 0.86), sharp); box('stock.box', 'cardboard', A, B9, y0, y0 + dw, z + 0.015, z + 0.0455, 0.0015, kT, { as: { joint: true } }); box('stock.print', 'paper', A + 0.02, B9 - 0.02, y0 - 0.0012, y0 + 0.002, z + 0.0185, z + 0.0215, 0, kR, sharp); F.flatWords(m, 'stock.words', 'paper', 'PIZZA', { o: [(A + B9) / 2, y0, z + 0.033], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.015, kR, { mid: 1, d: 0.0011 }); box('stock.tab', 'cardboard', A + dw * 0.28, A + dw * 0.72, y0 + 0.0005, y0 + 0.004, z + 0.004, z + 0.0155, 0, kT.map((v) => v * 0.7), sharp);
            if (i === nbx - 1) { const C9 = [(A + B9) / 2, y0 + dw / 2, z + 0.0435], zt = C9[2] + 0.002; lathe('stock.print', 'paper', C9, [0, 0, 1], [[0, dw * 0.4], [0.0032, dw * 0.4]], 36, kR); lathe('stock.print.in', 'paper', [C9[0], C9[1], C9[2] + 0.0005], [0, 0, 1], [[0, dw * 0.37], [0.0037, dw * 0.37]], 36, kT); lathe('stock.print', 'paper', C9, [0, 0, 1], [[0, dw * 0.35], [0.0052, dw * 0.35]], 36, kR); F.flatWords(m, 'stock.words', 'paper', 'PIZZA', { o: [C9[0], C9[1] + 0.012, C9[2] + 0.0052], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, 0.062, kT, { mid: 1, wide: dw * 0.6, d: 0.0011 }); F.flatWords(m, 'stock.words', 'paper', 'HOT AND FRESH', { o: [C9[0], C9[1] - 0.045, C9[2] + 0.0052], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, 0.022, kT, { mid: 1, wide: dw * 0.52, d: 0.0011 }); } }
          const cx = x1 - 0.09 - 0.17, cy = yf + 0.32, r = Math.min(0.17, W / 2 - 0.12); lathe('stock.pan', 'aluminum', [cx, cy, 0.1998], [0, 0, 1], Array.from({ length: 6 }, (_, i) => [[i * 0.014, r * 0.93], [i * 0.014 + 0.011, r * 0.985], [i * 0.014 + 0.012, r], [i * 0.014 + 0.0138, r]]).flat().concat([[0.0815, r * 0.965], [0.073, r * 0.91]]), 30, lin(0x8a8c90));
        }
        top(0, 0, 0, R[0], R[1]);
        return meta();
      }
      case 'slicer': {
        // ---- a deli slicer: an aluminum base, the motor housing, the blade in its guard ring, the
        // carriage with its fence and pusher, the thickness knob
        const rB = Math.min(0.15, (H - 0.126) / 2), zc = H - 0.016 - rB, bx = x0 + 0.17;
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.09, yb - 0.05)) foot('foot.' + i, x, y, 0.016, 0.02);
        box('base', 'aluminum', x0, x1, yf + 0.04, yb, 0.015, 0.1, 0.02, kAl);
        if (!hi) box('housing', 'aluminum', x0 + 0.01, bx - 0.01, -0.09, 0.09, 0.1, zc + 0.06, 0, kAl);
        else { // (the motor: a round-shouldered case with fins, its switch and lamp; the blade's cover plate, a sharpener on top)
          const r = 0.09, zt = zc + 0.06 - r, P = [[-r, 0.0995 - zt], [r, 0.0995 - zt], ...Array.from({ length: 11 }, (_, i) => [Math.cos((i / 10) * Math.PI) * r, Math.sin((i / 10) * Math.PI) * r])]; m.as('housing', 'aluminum', () => F.slab(m, { o: [0, 0, zt], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, P, x0 + 0.01, bx - 0.01, 0.012, kAl, { nE: 3, nT: 1 }), { joint: true });
          for (let i = 0; i < 6; i++) box('housing.fin', 'aluminum', x0 + 0.0045, x0 + 0.0115, -0.06, 0.06, 0.135 + i * 0.016, 0.142 + i * 0.016, 0, kAl.map((v) => v * 0.6), { as: { sharp: true } });
          const xs = (x0 + bx) / 2; box('switch', 'plastic', xs - 0.03, xs + 0.03, yf + 0.0345, yf + 0.0415, 0.04, 0.076, 0.002, kDark); for (const [g, c] of [[-1, 0x3a9a4a], [1, 0xc8281e]]) lathe('switch', 'gloss', [xs + g * 0.013, yf + 0.0355, 0.058], [0, -1, 0], [[0, 0.0095], [0.004, 0.009], [0.006, 0.005]], 12, lin(c));
          box('sharpener', 'aluminum', bx - 0.02, bx + 0.022, -0.028, 0.028, zc + rB - 0.012, zc + rB + 0.0155, 0.005, kAl); for (let i = 0; i < 8; i++) { const a = -Math.PI * 0.95 + i * 0.27; box('gauge.mark', 'gloss', x0 + 0.08 + Math.cos(a) * 0.041 - 0.0015, x0 + 0.08 + Math.cos(a) * 0.041 + 0.0015, yf + 0.0365, yf + 0.0405, 0.06 + Math.sin(-a) * 0.034 - 0.0015, 0.06 + Math.sin(-a) * 0.034 + 0.0015, 0, kDark, { as: { sharp: true } }); }
        }
        lathe('blade.hub', 'aluminum', [bx - 0.012, 0, zc], [1, 0, 0], [[0, 0.05], [0.012, 0.05]], N(16, 8), kAl);
        lathe('blade', 'stainless', [bx, 0, zc], [1, 0, 0], [[0, rB], [0.004, rB]], N(32, 12), kSteel);
        lathe('blade.knob', 'aluminum', [bx + 0.004, 0, zc], [1, 0, 0], [[0, 0.045], [0.015, 0.04], [0.03, 0.02]], N(16, 8), kAl);
        m.as('guard', 'aluminum', () => torus(m, [bx + 0.002, 0, zc], [1, 0, 0], rB + 0.008, 0.008, N(32, 12), N(8, 4), kAl), { joint: true });
        box('carriage.post', 'aluminum', bx + 0.1, bx + 0.16, -0.04, 0.04, 0.1, 0.16, 0.006, kAl);
        box('carriage', 'aluminum', bx + 0.03, x1 - 0.02, yf + 0.06, yb - 0.04, 0.16, 0.175, 0.004, kAl);
        box('carriage.fence', 'aluminum', x1 - 0.05, x1 - 0.02, yf + 0.06, yb - 0.04, 0.175, 0.28, 0.004, kAl);
        rod('pusher', 'aluminum', [x1 - 0.035, yf + 0.1, 0.279], [x1 - 0.035, yf + 0.1, 0.33], 0.008, kAl);
        lathe('pusher.knob', 'plastic', [x1 - 0.035, yf + 0.1, 0.328], [0, 0, 1], [[0, 0.016], [0.02, 0.022], [0.04, 0.012]], N(12, 6), kDark);
        knob('gauge', x0 + 0.08, yf + 0.04, 0.06, kDark, 0.032);
        if (hi) lathe('goods', 'food', [bx + 0.085, yf + 0.1, 0.22], [0, 1, 0], [[0, 0.045], [0.16, 0.045]], 16, food(0xd89088));
        top(bx + 0.002, 0.001, 0, R[0], R[1]);
        return meta();
      }
      case 'griddle': {
        // ---- a countertop griddle: a steel plate on a burner body, splashes, a grease trough, knobs
        const zB = H - 0.15;
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.08, yb - 0.05)) lathe('leg.' + i, 'stainless', [x, y, 0], [0, 0, 1], [[0, 0.02], [0.1, 0.016]], N(12, 8), kSteel);
        box('body', 'stainless', x0, x1, yf + 0.03, yb, 0.1, zB, 0.006, kSteel);
        box('plate', 'iron', x0 + 0.012, x1 - 0.012, yf + 0.06, yb - 0.016, zB, zB + 0.025, 0.003, kIron);
        box('trough', 'stainless', x0 + 0.012, x1 - 0.012, yf + 0.03, yf + 0.06, zB, zB + 0.012, 0.003, kSteel);
        box('splash', 'stainless', x0, x1, yb - 0.016, yb, zB, H, 0.003, kSteel);
        box('splash.0', 'stainless', x0, x0 + 0.012, yf + 0.15, yb - 0.016, zB, zB + 0.1, 0.003, kSteel);
        box('splash.1', 'stainless', x1 - 0.012, x1, yf + 0.15, yb - 0.016, zB, zB + 0.1, 0.003, kSteel);
        const nk = Math.max(2, Math.round(W / 0.3));
        for (let i = 0; i < nk; i++) knob('knob.' + i, x0 + (W * (i + 0.5)) / nk, yf + 0.03, (0.1 + zB) / 2, kDark, 0.018);
        if (hi) {
          const np = Math.max(2, Math.floor((W - 0.1) / 0.14));
          // a cook's morning on it: burgers (some with cheese), eggs, bacon, onions in a heap; the spatula laid down
          const zP = zB + 0.025, yG = yf + 0.13, nr = Math.max(1, Math.floor((yb - 0.05 - yG) / 0.135)), Up = [0, 0, 1];
          for (let i = 0; i < np; i++) for (let j = 0; j < nr; j++) {
            const x = x0 + 0.08 + i * 0.14, y = yG + 0.065 + j * 0.135, id = 'goods.' + i + '.' + j, k = (i * 2 + j * 3 + Math.floor(rnd() * 2)) % 6;
            if (i === np - 1 && j === 0) continue; // (the spatula's place)
            if (k < 3) { lathe(id, 'food', [x, y, zP], Up, [[0, 0.046], [0.006, 0.05], [0.014, 0.047], [0.017, 0.036]], 14, food(0x5a3018)); if (k === 1) m.as(id + '.cheese', 'food', () => rbox(m, [x, y, zP + 0.0185], [0.8, 0.6, 0], 0.038, [-0.6, 0.8, 0], 0.038, Up, 0.0022, 0, lin(0xf0b030)), { joint: true }); }
            else if (k === 3) { m.as(id, 'food', () => F.slab(m, { o: [x, y, zP], u: [1, 0, 0], v: [0, 1, 0], w: Up }, Array.from({ length: 12 }, (_, q) => { const a = (q / 12) * Math.PI * 2, r = 0.046 + 0.009 * Math.sin(a * 3 + i); return [r * Math.cos(a), r * Math.sin(a)]; }), -0.001, 0.0045, 0, lin(0xf8f4ea), { nE: 1, nT: 1 }), { joint: true }); lathe(id + '.yolk', 'food', [x + 0.006, y, zP + 0.003], Up, [[0, 0.018], [0.006, 0.016], [0.011, 0.008]], 12, lin(0xf0a020)); }
            else if (k === 4) for (let q = 0; q < 3; q++) { const yy = y - 0.032 + q * 0.032; for (let e = 0; e < 5; e++) m.as(id + '.' + q, 'food', () => rbox(m, [x - 0.044 + e * 0.022, yy + (e % 2 ? 0.003 : -0.003), zP + 0.003 + (e % 2) * 0.0015], [1, 0, 0], 0.0115, [0, 1, 0], 0.011, Up, 0.003, 0, food(e % 2 ? 0xa83a28 : 0xc86a4a, 0.1)), { joint: true }); }
            else for (let q = 0; q < 22; q++) { const a = rnd() * 6.28, r = 0.045 * Math.sqrt(rnd()), t = rnd() * 3.14; m.as(id, 'food', () => rbox(m, [x + r * Math.cos(a), y + r * Math.sin(a), zP + 0.002 + (0.045 - r) * 0.28 * rnd()], [Math.cos(t), Math.sin(t), 0.12], 0.016, [-Math.sin(t), Math.cos(t), 0], 0.0028, [-0.12 * Math.cos(t), -0.12 * Math.sin(t), 1], 0.002, 0, food(0xe0b878, 0.3)), { joint: true }); }
          }
          const sx = x0 + 0.08 + (np - 1) * 0.14, sy = yG + 0.065; m.as('spatula', 'stainless', () => rbox(m, [sx, sy + 0.01, zP + 0.0025], [1, 0, 0], 0.038, [0, 1, 0], 0.05, Up, 0.002, 0, kSteel), { joint: true }); rod('spatula.neck', 'stainless', [sx, sy - 0.035, zP + 0.004], [sx, sy - 0.1, zP + 0.03], 0.004, kSteel, { n: 6 }); rod('spatula.grip', 'plastic', [sx, sy - 0.095, zP + 0.029], [sx, sy - 0.18, zP + 0.05], 0.011, kDark, { n: 8 });
        }
        top(0, yb - 0.008, 0, R[0], R[1]);
        return meta();
      }
      case 'fryer': {
        // ---- a floor fryer: a cabinet on legs, the door, the control panel, the oil tank in the
        // top with two baskets down in it, the flue and the basket hanger
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.06, yb - 0.06)) lathe('leg.' + i, 'stainless', [x, y, 0], [0, 0, 1], [[0, 0.018], [0.03, 0.022], [0.15, 0.022]], N(12, 8), kSteel);
        box('cabinet', 'stainless', x0, x1, yf, yb, 0.15, 0.86, 0.006, kSteel);
        box('door', 'stainless', x0 + 0.02, x1 - 0.02, yf - 0.015, yf, 0.2, 0.68, 0.004, kSteel);
        rod('handle', 'stainless', [x1 - 0.06, yf - 0.045, 0.3], [x1 - 0.06, yf - 0.045, 0.6], 0.01, kSteel);
        for (const [z, j] of [[0.32, 0], [0.58, 1]]) box('handle.post.' + j, 'stainless', x1 - 0.068, x1 - 0.052, yf - 0.045, yf - 0.013, z - 0.008, z + 0.008, 0.002, kSteel);
        box('panel', 'powder', x0 + 0.02, x1 - 0.02, yf - 0.006, yf + 0.002, 0.72, 0.84, 0.002, kDark);
        if (hi) { knob('knob.0', x0 + 0.08, yf - 0.006, 0.78, lin(0xd8dadc), 0.02); knob('knob.1', x1 - 0.08, yf - 0.006, 0.78, lin(0xb22a26), 0.016); }
        // the top: a frame round the tank, oil in it
        box('top.front', 'stainless', x0, x1, yf, yf + 0.1, 0.86, 0.9, 0.003, kSteel);
        box('top.back', 'stainless', x0, x1, yb - 0.32, yb, 0.86, 0.9, 0.003, kSteel);
        box('top.side.0', 'stainless', x0, x0 + 0.03, yf + 0.1, yb - 0.32, 0.86, 0.9, 0.003, kSteel);
        box('top.side.1', 'stainless', x1 - 0.03, x1, yf + 0.1, yb - 0.32, 0.86, 0.9, 0.003, kSteel);
        box('oil', 'gloss', x0 + 0.03, x1 - 0.03, yf + 0.1, yb - 0.32, 0.86, 0.875, 0, lin(0xb88a2a), sharp);
        box('flue', 'stainless', x0, x1, yb - 0.08, yb, 0.9, H, 0.006, kSteel);
        if (hi) box('flue.vent', 'iron', x0 + 0.05, x1 - 0.05, yb - 0.084, yb - 0.078, H - 0.1, H - 0.04, 0, kDark, sharp);
        rod('hanger', 'stainless', [x0 + 0.02, yb - 0.12, H - 0.12], [x1 - 0.02, yb - 0.12, H - 0.12], 0.008, kSteel);
        for (const [x, j] of [[x0 + 0.03, 0], [x1 - 0.03, 1]]) box('hanger.bracket.' + j, 'stainless', x - 0.008, x + 0.008, yb - 0.13, yb - 0.078, H - 0.13, H - 0.11, 0.002, kSteel);
        const bw = (W - 0.08 - 0.01) / 2;
        for (let i = 0; i < 2; i++) {
          const a = x0 + 0.04 + i * (bw + 0.01), cx = a + bw / 2;
          const b0 = yf + 0.13, b1 = yb - 0.35, wt = 0.006, mesh = (p, q, r, t, z0, z1) => box('basket.' + i, 'pegboard', p, q, r, t, z0, z1, 0, kSteel, { as: { solid: false, sharp: true } });
          if (!hi) box('basket.' + i, 'pegboard', a, a + bw, b0, b1, 0.865, 0.96, 0.004, kSteel, { as: { solid: false } });
          else {
            // an open wire basket, its rim, and what is frying: chips in one, chicken in the other
            mesh(a, a + bw, b0, b0 + wt, 0.865, 0.957); mesh(a, a + bw, b1 - wt, b1, 0.865, 0.957); mesh(a, a + wt, b0 + wt, b1 - wt, 0.865, 0.957); mesh(a + bw - wt, a + bw, b0 + wt, b1 - wt, 0.865, 0.957);
            for (const [p, q] of [[[a - 0.0015, b0], [a + bw + 0.0015, b0]], [[a + bw, b0 - 0.0015], [a + bw, b1 + 0.0015]], [[a + bw + 0.0015, b1], [a - 0.0015, b1]], [[a, b1 + 0.0015], [a, b0 - 0.0015]]]) rod('basket.' + i + '.rim', 'stainless', [p[0], p[1], 0.957], [q[0], q[1], 0.957], 0.0045, kSteel, { n: 6 });
            box('fill.' + i, 'food', a + wt + 0.001, a + bw - wt - 0.001, b0 + wt + 0.001, b1 - wt - 0.001, 0.87, 0.908, 0, i ? lin(0xa8602a) : lin(0xc8902a), sharp);
            const nf = i ? Math.round((bw * (b1 - b0)) / 0.0014) : Math.round((bw * (b1 - b0)) / 0.00032);
            for (let q = 0; q < nf; q++) { const x = a + 0.03 + rnd() * (bw - 0.06), y = b0 + 0.03 + rnd() * (b1 - b0 - 0.06), z = 0.91 + rnd() * 0.02; if (i) lathe('goods.' + i, 'food', [x, y, z - 0.012], [(rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.4, 1], [[0, 0.01], [0.008, 0.019], [0.022, 0.021], [0.034, 0.013], [0.038, 0.005]], 7, food(0xb06a28, 0.3)); else { const t = rnd() * 3.14, e = (rnd() - 0.5) * 0.7, u = nrm3([Math.cos(t), Math.sin(t), e]), v = [-Math.sin(t), Math.cos(t), 0]; m.as('goods.' + i, 'food', () => rbox(m, [x, y, z], u, 0.02 + rnd() * 0.008, v, 0.0038, K.cross(u, v), 0.0038, 0, food(0xe8b040, 0.22)), { joint: true }); } }
          }
          rod('basket.' + i + '.handle', 'stainless', [cx, yf + 0.135, 0.955], [cx, yf - 0.02, 0.99], 0.006, kSteel, { n: N(8, 4) });
          rod('basket.' + i + '.grip', 'plastic', [cx, yf - 0.015, 0.989], [cx, yf - 0.08, 1.0], 0.012, kDark);
        }
        top(0, yb - 0.04, 0, R[0], R[1]);
        return meta();
      }
      case 'trompo': {
        // ---- a vertical broiler: base and drip tray, the burner panel behind, the spit with its
        // stack of meat and a pineapple on top, the arm that holds the spit
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) foot('foot.' + i, x, y, 0.02);
        box('base', 'stainless', x0, x1, yf, yb, 0.02, 0.12, 0.008, kSteel);
        box('drip', 'stainless', x0 + 0.04, x1 - 0.04, yf + 0.02, yb - 0.14, 0.12, 0.14, 0.004, kSteel);
        box('burner', 'stainless', x0 + 0.03, x1 - 0.03, yb - 0.12, yb, 0.12, H - 0.06, 0.008, kSteel);
        box('burner.glow', 'gloss', x0 + 0.07, x1 - 0.07, yb - 0.126, yb - 0.118, 0.25, H - 0.2, 0, lin(0xc84a18), sharp);
        const yc = (yf + 0.02 + yb - 0.12) / 2, rM = Math.min((yb - 0.16 - (yf + 0.02)) / 2, (W - 0.1) / 2, 0.15);
        box('arm', 'stainless', -0.03, 0.03, yc - 0.03, yb - 0.115, H - 0.06, H, 0.006, kSteel);
        lathe('spit.plate', 'stainless', [0, yc, 0.14], [0, 0, 1], [[0, 0.09], [0.008, 0.09]], N(20, 8), kSteel);
        const zm0 = 0.148, zm1 = H - 0.22, hm = zm1 - zm0;
        if (!hi) lathe('meat', 'food', [0, yc, zm0], [0, 0, 1], [[0, rM * 0.42], [hm * 0.3, rM * 0.78], [hm * 0.7, rM], [hm * 0.92, rM * 0.97], [hm, rM * 0.8]], 8, food(0xa8441c));
        else { // (thin slices stacked on the spit: each its own edge and color, browned where the fire has been; shavings on the tray)
          const nb = 17, n = 18, rA = (t) => rM * (t < 0.3 ? 0.42 + 1.2 * t : t < 0.7 ? 0.78 + 0.55 * (t - 0.3) : 1 - Math.max(0, t - 0.86) * 1.1), RQ = F.rng((s.colors.seed | 0) ^ 0x7a), J = Array.from({ length: nb * 2 + 1 }, (_, j) => Array.from({ length: n }, () => (j % 2 ? 1 : 0.945) * (0.975 + RQ() * 0.04))), KM = [0xa8441c, 0x8a3212, 0xc05c28, 0x9a3c18, 0x6a2810].map(lin), P = (i, j) => { const t = j / (nb * 2), r = Math.min(rM, rA(t) * J[j][i % n]), a = ((i % n) * 2 * Math.PI) / n; return [r * Math.cos(a), yc + r * Math.sin(a), zm0 + hm * t]; };
          m.as('meat', 'food', () => { for (let j = 0; j < nb * 2; j++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) * 2 * Math.PI) / n, k = KM[(RQ() < 0.55 ? j >> 1 : Math.floor(RQ() * 5)) % 5]; m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [Math.cos(a), Math.sin(a), j % 2 ? 0.4 : -0.4], k); }
            for (let i = 0; i < n; i++) { m.tri([0, yc, zm0], P(i + 1, 0), P(i, 0), [0, 0, -1], KM[1]); m.tri([0, yc, zm0 + hm], P(i, nb * 2), P(i + 1, nb * 2), [0, 0, 1], KM[2]); } }, { sharp: true, joint: true });
          m.as('drip.bits', 'food', () => { for (let i = 0; i < 16; i++) { const a = -0.3 - RQ() * 2.5, d = 0.1 + RQ() * 0.045, x = d * Math.cos(a) * 1.2, y = Math.max(yf + 0.035, yc + d * Math.sin(a)), e = 0.006 + RQ() * 0.005, z = 0.1414; m.quad([x - e, y - e * 0.4, z], [x + e, y - e * 0.6, z], [x + e * 0.8, y + e * 0.5, z + 0.002], [x - e, y + e * 0.4, z + 0.001], [0, 0, 1], KM[i % 5]); } }, { solid: false, sharp: true, joint: true });
        }
        lathe('pineapple', 'food', [0, yc, zm1], [0, 0, 1], [[0, 0.04], [0.02, 0.05], [0.08, 0.048], [0.1, 0.03]], N(16, 6), food(0xc89a30));
        rod('spit', 'stainless', [0, yc, zm1 + 0.09], [0, yc, H - 0.058], 0.008, kSteel);
        for (let i = 0; i < 2; i++) knob('knob.' + i, x0 + 0.1 + i * 0.08, yf, 0.07, kDark, 0.016);
        top(0, yc, 0, R[0], R[1]);
        return meta();
      }
      case 'soft-serve': {
        // ---- a soft-serve machine: a cabinet on casters, hopper lids on top, the freezer head with
        // its spouts and draw handles, a drip tray, the control panel, side vents
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05)) lathe('caster.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.025], [0.05, 0.03], [0.08, 0.022]], N(12, 8), kRub);
        box('cabinet', fMat, x0, x1, yf, yb, 0.08, H - 0.05, 0.01, kF);
        for (const [x, j] of [[-W / 4, 0], [W / 4, 1]]) {
          lathe('hopper.' + j, 'stainless', [x, yb - 0.22, H - 0.05], [0, 0, 1], [[0, 0.09], [0.025, 0.09], [0.03, 0.07]], N(24, 8), kSteel);
          lathe('hopper.' + j + '.knob', 'plastic', [x, yb - 0.22, H - 0.021], [0, 0, 1], [[0, 0.02], [0.021, 0.015]], N(12, 6), kDark);
        }
        box('head', 'stainless', x0 + 0.06, x1 - 0.06, yf - 0.07, yf + 0.004, 0.98, 1.2, 0.012, kSteel);
        const xs = W > 0.56 ? [-0.12, 0, 0.12] : [-0.1, 0, 0.1];
        xs.forEach((x, i) => {
          if (hi) lathe('spout.' + i, 'stainless', [x, yf - 0.04, 0.982], [0, 0, -1], [[0, 0.018], [0.03, 0.012]], N(12, 6), kSteel);
          rod('handle.' + i, 'stainless', [x, yf - 0.05, 1.19], [x, yf - 0.12, 1.3], 0.008, kSteel);
          lathe('handle.' + i + '.ball', 'plastic', [x, yf - 0.12, 1.29], [0, 0, 1], [[0, 0.012], [0.01, 0.018], [0.028, 0.012]], N(12, 6), kDark);
        });
        box('drip', 'stainless', x0 + 0.08, x1 - 0.08, yf - 0.12, yf + 0.004, 0.6, 0.62, 0.004, kSteel);
        if (hi) {
          box('drip.grate', 'iron', x0 + 0.09, x1 - 0.09, yf - 0.11, yf - 0.01, 0.62, 0.624, 0, kDark, sharp);
          box('panel', 'screen', -0.1, 0.1, yf - 0.004, yf + 0.001, 1.28, 1.36, 0, lin(0x203040), sharp); F.words(m, 'panel.words', 'lamp', 'READY', 0, 1.303, 0.034, yf - 0.007, yf - 0.0035, lin(0x5af0a0));
          // a flavor card on each spout, a big cone painted on the front, a louvred door below
          xs.forEach((x, i) => { const [t, k] = [['VANILLA', 0xf4e8c0], ['TWIST', 0xc89868], ['COCOA', 0x5a3420]][i]; box('card.' + i, 'plastic', x - 0.045, x + 0.045, yf - 0.0735, yf - 0.0695, 1.05, 1.15, 0, lin(k), sharp); F.words(m, 'card.words', 'plastic', t, x, 1.09, 0.02, yf - 0.077, yf - 0.073, lin(i === 2 ? 0xf8f0dc : 0x4a2a18), { wide: 0.078 }); });
          const fr = { o: [0, yf, 0.8], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, ov = (cx, cz, a, b) => Array.from({ length: 12 }, (_, q) => [cx + a * Math.cos((q * Math.PI) / 6), cz + b * Math.sin((q * Math.PI) / 6)]), flat = (n, p, k, d = 0.0036) => m.as(n, 'plastic', () => F.slab(m, fr, p, -d * 0.4, d, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true });
          flat('cone', [[-0.05, 0], [0, -0.13], [0.05, 0]].reverse().map((p) => p).sort((p, q) => Math.atan2(p[1] + 0.05, p[0]) - Math.atan2(q[1] + 0.05, q[0])), lin(0xd89848)); flat('cone.cream', ov(0, 0.018, 0.064, 0.026), lin(0xfff6e0), 0.005); flat('cone.cream', ov(0.003, 0.05, 0.047, 0.022), lin(0xfff0d0), 0.0064); flat('cone.cream', ov(0, 0.077, 0.03, 0.02), lin(0xfff6e0), 0.0078); flat('cone.cream', [[-0.017, 0.088], [0.017, 0.088], [0.005, 0.12]], lin(0xfff0d0), 0.0064);
          F.rim((a, b, c, d) => box('door', fMat, a, b, yf - 0.004, yf + 0.001, c, d, 0, kF.map((v) => v * 0.6), sharp), x0 + 0.05, x1 - 0.05, 0.14, 0.55, 0.008); for (let i = 0; i < 6; i++) box('door.vent', 'iron', -0.12, 0.12, yf - 0.0035, yf + 0.001, 0.2 + i * 0.03, 0.212 + i * 0.03, 0, kDark, sharp);
          for (let i = 0; i < 4; i++) box('vent.' + i, 'iron', x1 - 0.001, x1 + 0.003, yb - 0.4, yb - 0.1, 0.3 + i * 0.05, 0.32 + i * 0.05, 0, kDark, sharp);
        }
        top(x0 + 0.03, yf + 0.03, 0, R[0] - 0.05, R[1] - 0.05);
        return meta();
      }
      case 'shaved-ice': {
        // ---- a hand-cranked shaved-ice machine: a cast frame (base, column, arm), the ice holder
        // over a bowl of shaved ice, the hand wheel on top with its crank knob
        const yh = -0.03, Rw = Math.min(0.12, W / 2 - 0.012, yh - yf - 0.01), zw = H - 0.06;
        box('base', 'powder', x0, x1, yf, yb, 0, 0.03, 0.006, kF);
        box('column', 'powder', -0.03, 0.03, yb - 0.07, yb - 0.01, 0.03, H - 0.104, 0.008, kF);
        box('arm', 'powder', -0.035, 0.035, yh - 0.03, yb - 0.013, H - 0.14, H - 0.1, 0.008, kF);
        rod('spindle', 'stainless', [0, yh, 0.296], [0, yh, H - 0.136], 0.01, kSteel);
        lathe('holder', 'stainless', [0, yh, 0.22], [0, 0, 1], [[0, 0.085], [0.012, 0.085], [0.014, 0.07], [0.08, 0.07], [0.085, 0.05]], N(24, 8), kSteel);
        lathe('wheel.hub', 'powder', [0, yh, H - 0.102], [0, 0, 1], [[0, 0.025], [0.052, 0.02]], N(12, 8), kF);
        m.as('wheel', 'powder', () => torus(m, [0, yh, zw], [0, 0, 1], Rw, 0.009, N(32, 12), N(8, 4), kF), { joint: true });
        for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; rod('wheel.spoke.' + i, 'powder', [Math.cos(a) * 0.018, yh + Math.sin(a) * 0.018, zw], [Math.cos(a) * (Rw - 0.004), yh + Math.sin(a) * (Rw - 0.004), zw], 0.006, kF, { n: N(8, 4) }); }
        rod('crank', 'powder', [Rw, yh, zw], [Rw, yh, H - 0.028], 0.008, kF, { n: N(8, 4) });
        lathe('crank.knob', 'plastic', [Rw, yh, H - 0.03], [0, 0, 1], [[0, 0.014], [0.03, 0.014]], N(12, 8), kDark);
        lathe('bowl', 'glass', [0, yh, 0.03], [0, 0, 1], [[0, 0.03], [0.012, 0.035], [0.05, 0.07]], N(20, 8), kGlass, { as: { sharp: true } });
        lathe('ice', 'food', [0, yh, 0.08], [0, 0, 1], [[0, 0.066], [0.03, 0.06], [0.07, 0.035], [0.09, 0.012]], N(16, 8), lin(0xf4f6f8));
        if (hi) lathe('ice.syrup', 'food', [0, yh, 0.13], [0, 0, 1], [[0, 0.048], [0.03, 0.033], [0.045, 0.013]], 16, food([0xd02a3a, 0x2a8ad0, 0x3ab04a, 0xe0c020][Math.floor(rnd() * 4)]), { caps: [false, true], as: { solid: false } });
        top(Rw, yh, 0, R[0], R[1]);
        return meta();
      }
      case 'siphon': {
        // ---- a kissaten's siphon row: 2-5 glass siphons on a tray, each a lower globe of coffee held
        // over its small burner by a clamp on a stand at the back, the upper bowl on its tube in the
        // globe's neck, a lid on the bowl
        const n = Math.max(2, Math.min(5, Math.floor((W - 0.04) / 0.22))), p = (W - 0.04) / n, zt = 0.025;
        const rL = Math.min(0.06, p / 2 - 0.015), yc = yf + 0.03 + rL, ys = yb - 0.035, zG0 = 0.1, zN = zG0 + 1.9 * rL, zNt = zN + 0.025, zB = zNt + 0.01, rB = Math.min(0.042, rL * 0.72);
        box('tray', fMat, x0, x1, yf, yb, 0, zt, 0.006, kF);
        for (let i = 0; i < n; i++) {
          const ux = x0 + 0.02 + p * (i + 0.5), kB = lin(0x2a1a10);
          lathe('burner.' + i, 'powder', [ux, yc, zt], [0, 0, 1], [[0, 0.034], [0.05, 0.032], [zG0 - zt + 0.004, 0.02]], N(16, 8), kDark);
          // (the globe: a sphere from its foot to its neck)
          const prof = [[0, 0.008]];
          for (let k = 1; k <= N(10, 4); k++) { const t = (k / N(10, 4)) * Math.PI * 0.9, z = rL * (1 - Math.cos(t)), r = rL * Math.sin(t); if (z < zN - zG0 - 0.002) prof.push([z, Math.max(0.0155, r)]); }
          prof.push([zN - zG0, 0.0155], [zNt - zG0, 0.0155]);
          lathe('globe.' + i, 'glass', [ux, yc, zG0], [0, 0, 1], prof, N(20, 8), kGlass, { as: { solid: false, sharp: true } });
          if (hi) lathe('globe.' + i + '.coffee', 'food', [ux, yc, zG0 + 0.003], [0, 0, 1], [[0, 0.012], [rL * 0.4, rL * 0.8], [rL * 0.9, rL * 0.97], [rL * 1.1, rL * 0.97]], 16, kB);
          rod('tube.' + i, 'glass', [ux, yc, zN - 0.04], [ux, yc, zB + 0.012], 0.007, kGlass, { n: N(10, 6) });
          lathe('bowl.' + i, 'glass', [ux, yc, zB], [0, 0, 1], [[0, 0.012], [0.03, rB], [H - 0.012 - zB, rB + 0.004]], N(20, 8), kGlass, { as: { solid: false, sharp: true } });
          lathe('lid.' + i, 'chrome', [ux, yc, H - 0.014], [0, 0, 1], [[0, rB + 0.008], [0.006, rB + 0.008], [0.01, 0.014], [0.014, 0.008]], N(16, 8), kSteel);
          // the stand: a post at the back, its arm to a clamp round the globe's neck
          rod('stand.' + i, 'chrome', [ux, ys, zt], [ux, ys, zNt + 0.006], 0.007, kSteel, { n: N(10, 6) });
          rod('stand.' + i + '.arm', 'chrome', [ux, ys, zN + 0.012], [ux, yc + 0.012, zN + 0.012], 0.006, kSteel, { n: N(8, 4) });
          lathe('stand.' + i + '.clamp', 'chrome', [ux, yc, zN + 0.004], [0, 0, 1], [[0, 0.021], [0.016, 0.021]], N(16, 8), kSteel);
        }
        top(x0 + 0.02 + p / 2, yc, 0, R[0], R[1]);
        return meta();
      }
      case 'popcorn': {
        // ---- a countertop popcorn machine: a red base cabinet, the glass cabinet on corner posts,
        // the kettle hanging from the lit header, popcorn heaped on the floor of it
        const zc = 0.18, zt = H - 0.12, rp = Math.min(W, D) / 2 - 0.04;
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) foot('foot.' + i, x, y, 0.025);
        box('base', 'powder', x0, x1, yf, yb, 0.025, zc, 0.006, kF);
        for (const [x, y, i] of corners(x0, x1 - 0.025, yf, yb - 0.025)) box('post.' + i, 'powder', x, x + 0.025, y, y + 0.025, zc, zt, 0.004, kF);
        box('glass.front.0', 'glass.case', x0 + 0.025, -0.001, yf + 0.009, yf + 0.015, zc, zt, 0, kGlass, pane);
        box('glass.front.1', 'glass.case', 0.001, x1 - 0.025, yf + 0.009, yf + 0.015, zc, zt, 0, kGlass, pane);
        box('glass.back', 'glass.case', x0 + 0.025, x1 - 0.025, yb - 0.015, yb - 0.009, zc, zt, 0, kGlass, pane);
        box('glass.side.0', 'glass.case', x0 + 0.009, x0 + 0.015, yf + 0.025, yb - 0.025, zc, zt, 0, kGlass, pane);
        box('glass.side.1', 'glass.case', x1 - 0.015, x1 - 0.009, yf + 0.025, yb - 0.025, zc, zt, 0, kGlass, pane);
        box('header', 'powder', x0, x1, yf, yb, zt, H - 0.02, 0.006, kF);
        lathe('header.top', 'powder', [0, 0, H - 0.021], [0, 0, 1], [[0, 0.06], [0.021, 0.03]], N(16, 8), kF);
        if (hi) box('sign', 'screen', x0 + 0.03, x1 - 0.03, yf - 0.004, yf + 0.001, zt + 0.015, H - 0.035, 0, lin(0xf0d040), sharp);
        rod('kettle.rod', 'stainless', [0, 0, zt - 0.084], [0, 0, zt + 0.004], 0.008, kSteel);
        lathe('kettle', 'stainless', [0, 0, zt - 0.2], [0, 0, 1], [[0, 0.06], [0.02, 0.085], [0.1, 0.09], [0.12, 0.085]], N(20, 8), kSteel);
        lathe('corn', 'food', [0, 0, zc], [0, 0, 1], [[0, rp], [0.03, rp * 0.8], [0.06, rp * 0.3]], N(20, 8), lin(0xffeaa0));
        if (hi) {
          // popped corn heaped over the mound, the kettle's lid and dump handle, the doors' knobs, the
          // base cabinet's door
          const hAt = (r) => (r >= 0.8 * rp ? (0.03 * (rp - r)) / (0.2 * rp) : r >= 0.3 * rp ? 0.03 + (0.03 * (0.8 * rp - r)) / (0.5 * rp) : 0.06);
          for (let i = 0; i < 260; i++) { const x = (rnd() * 2 - 1) * (W / 2 - 0.045), y = (rnd() * 2 - 1) * (D / 2 - 0.045), r = Math.hypot(x, y), e = 0.011 + rnd() * 0.006, z = zc + (r < rp ? hAt(r) : 0) - 0.004; lathe('corn.pop', 'food', [x, y, z], nrm3([rnd() - 0.5, rnd() - 0.5, 1.2]), [[0, e * 0.5], [e * 0.5, e], [e * 1.1, e * 0.75], [e * 1.5, e * 0.25]], 5, food(i % 5 ? 0xfff6d8 : 0xf4d070, 0.12)); }
          F.words(m, 'sign.words', 'plastic', 'POPCORN', 0, zt + 0.029, 0.045, yf - 0.007, yf - 0.0035, lin(0xb81c1c), { wide: W - 0.1 });
          for (const e of [-1, 1]) for (let i = 0, n = 5; i < n; i++) lathe('header.bulb', 'bulb', [x0 + 0.02 + (W - 0.04) * (i + 0.5) / n, yf - 0.001, e < 0 ? zt + 0.0075 : H - 0.0275], [0, -1, 0], [[0, 0.005], [0.004, 0.0045], [0.007, 0.002]], 8, lin(0xfff0c0));
          lathe('kettle.lid', 'stainless', [0, 0, zt - 0.081], [0, 0, 1], [[0, 0.086], [0.012, 0.07], [0.022, 0.02]], 20, kSteel);
          rod('kettle.handle', 'stainless', [0.085, 0, zt - 0.15], [x1 - 0.06, 0, zt - 0.15], 0.006, kSteel, { n: 8 });
          lathe('kettle.handle.grip', 'plastic', [x1 - 0.065, 0, zt - 0.15], [1, 0, 0], [[0, 0.012], [0.03, 0.012]], 12, kDark);
          for (const [x, j] of [[-0.03, 0], [0.03, 1]]) lathe('glass.knob.' + j, 'plastic', [x, yf + 0.009, (zc + zt) / 2], [0, -1, 0], [[0, 0.01], [0.012, 0.012], [0.02, 0.009]], 12, kDark);
          box('base.door', 'powder', x0 + 0.04, x1 - 0.04, yf - 0.007, yf + 0.002, 0.05, zc - 0.03, 0.002, lin(0x8a1e1c));
          lathe('base.door.knob', 'chrome', [0, yf - 0.006, (0.05 + zc - 0.03) / 2], [0, -1, 0], [[0, 0.01], [0.008, 0.013], [0.013, 0.01]], 12, kSteel);
        }
        top(x0 + 0.012, 0, 0, R[0] - 0.02, R[1] - 0.02);
        return meta();
      }
      case 'smoker': {
        // ---- an offset smoker: the barrel on legs, wheels at the chimney end, the firebox at the
        // other, a lower shelf, the lid handle and thermometer
        const Rb = Math.min(0.3, D / 2 - 0.06), zc = 0.62 + Rb, xf = x1 - 0.42, ly = Rb * 0.7, kI = lin(0x3e4044);
        m.as('barrel', 'iron', () => revolve(m, [x0 + 0.05, 0, zc], [1, 0, 0], Array.from({ length: 5 }, (_, i) => [((xf + 0.005 - x0 - 0.05) * i) / 4, Rb]), N(24, 12), kI), { joint: true });
        box('firebox', 'iron', xf, x1, -Rb * 0.8, Rb * 0.8, zc - Rb - 0.05, zc + Rb * 0.5, 0.008, kI);
        rod('chimney', 'iron', [x0 + 0.18, 0, zc + Math.sqrt(Rb * Rb - 0.0025) - 0.004], [x0 + 0.18, 0, H], 0.05, kI, { n: N(16, 8) });
        rod('axle', 'iron', [x0 + 0.12, -ly - 0.03, 0.12], [x0 + 0.12, ly + 0.03, 0.12], 0.012, kI);
        for (const [y, j] of [[-ly - 0.07, 0], [ly + 0.03, 1]]) {
          lathe('wheel.' + j, 'rubber', [x0 + 0.12, y, 0.12], [0, 1, 0], [[0, 0.112], [0.004, 0.12], [0.036, 0.12], [0.04, 0.112]], N(24, 8), kRub);
          if (hi) for (const [yy, d] of [j ? [y + 0.04, 1] : [y, -1]]) lathe('wheel.' + j + '.hub', 'chrome', [x0 + 0.12, yy, 0.12], [0, d, 0], [[0, 0.07], [0.006, 0.05], [0.012, 0.025]], 16, kSteel);
        }
        for (const [x, y, z0, i] of [[x0 + 0.12, -ly, 0.12, 0], [x0 + 0.12, ly, 0.12, 1], [xf - 0.08, -ly, 0, 2], [xf - 0.08, ly, 0, 3]]) box('leg.' + i, 'iron', x - 0.02, x + 0.02, y - 0.02, y + 0.02, z0, zc - Rb * 0.7, 0.004, kI);
        for (const [y, i] of [[-ly, 4], [ly, 5]]) box('leg.' + i, 'iron', x1 - 0.06, x1 - 0.02, y - 0.02, y + 0.02, 0, zc - Rb - 0.05, 0.004, kI);
        box('shelf', 'iron', x0 + 0.12, xf - 0.08, -ly, ly, 0.3, 0.32, 0.004, kI);
        const hy = -Rb - 0.07, hz = zc + 0.1;
        rod('handle', 'stainless', [x0 + 0.25, hy, hz], [xf - 0.2, hy, hz], 0.012, kSteel);
        for (const [x, j] of [[x0 + 0.27, 0], [xf - 0.22, 1]]) rod('handle.post.' + j, 'iron', [x, -Math.sqrt(Rb * Rb - 0.01) + 0.012, hz], [x, hy, hz], 0.008, kI, { n: N(8, 4) });
        if (hi) {
          { // the lid's edge and end bands on the barrel, the firebox's door with its vents and a glow, the gauge's face, the stack's cap, split logs under
            const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, e, f, y, k) => m.as(nm, mt, () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC);
            const xm = (x0 + xf) / 2, kE = lin(0x1c1d1f), la = x0 + 0.13, lb = xf - 0.09, ring = (x, w) => m.as('barrel.band', 'iron', () => { const n = 24, r = Rb + 0.0036; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n, q = (a + b) / 2, p = (t, v) => [v, r * Math.cos(t), zc + r * Math.sin(t)]; m.quad(p(a, x), p(b, x), p(b, x + w), p(a, x + w), [0, Math.cos(q), Math.sin(q)], kE); } }, DEC); ring(la, 0.007); ring(lb, 0.007);
            box('barrel.seam', 'iron', la, lb, -Rb * 0.987 - 0.003, -Rb * 0.987 + 0.012, zc - Rb * 0.16 - 0.004, zc - Rb * 0.16 + 0.004, 0, kE, sharp);
            const fy = -Rb * 0.8 - 0.0014, fa = xf + 0.05, fb = x1 - 0.05, fz = zc - Rb + 0.0; F.rim((u, v, c, d) => fl('firebox.door', 'iron', u, v, c, d, fy, kE), fa, fb, fz, zc + Rb * 0.36, 0.005); for (let i = 0; i < 3; i++) { fl('firebox.vent', 'iron', fa + 0.05, fb - 0.05, fz + 0.03 + i * 0.026, fz + 0.041 + i * 0.026, fy, kE); fl('firebox.glow', 'lamp', fa + 0.054, fb - 0.054, fz + 0.033 + i * 0.026, fz + 0.038 + i * 0.026, fy - 0.0012, lin([0xff7a28, 0xe85a18, 0xb84010][i])); }
            const gy = -Rb - 0.0206, face = (r, k, l) => m.as('thermometer.face', 'gloss', () => { const c = Array.from({ length: 12 }, (_, i) => [xm + r * Math.cos((i * Math.PI) / 6), gy - l, zc + r * Math.sin((i * Math.PI) / 6)]); for (let i = 1; i < 11; i++) m.tri(c[0], c[i], c[i + 1], [0, -1, 0], k); }, DEC); face(0.019, lin(0xf2f0e8), 0.0006); fl('thermometer.face', 'gloss', xm - 0.0012, xm + 0.0012, zc - 0.002, zc + 0.015, gy - 0.0018, lin(0xc02a1e));
            lathe('chimney.cap', 'iron', [x0 + 0.18, 0, H - 0.018], [0, 0, 1], [[0, 0.056], [0.016, 0.056], [0.0175, 0.05]], 16, kI);
            const RL = F.rng((s.colors.seed | 0) ^ 0x31), KB = [0x6a4a30, 0x5a3e28, 0x7a5a3c].map(lin), kW = lin(0xd0a870); let n = 0; for (let l = 0; l < 2; l++) for (let i = 0; i < 4 - l; i++) { const y = -ly + 0.05 + (i + l * 0.5) * 0.098, z = 0.3195 + 0.0435 + l * 0.07, xa = x0 + 0.2 + ((n * 3) % 7) * 0.007 + RL() * 0.003, L = Math.min(0.42, xf - 0.16 - xa); if (y > ly - 0.045) continue; lathe('log.' + n, 'oak', [xa, y, z], [1, 0, 0], [[0, 0.045], [L, 0.043]], 9, KB[n % 3]); for (const [x, g] of [[xa - 0.0012, -1], [xa + L + 0.0012, 1]]) m.as('log.' + n + '.end', 'food', () => { const c = Array.from({ length: 8 }, (_, q) => [x, y + 0.037 * Math.cos((q * Math.PI) / 4) * g, z + 0.037 * Math.sin((q * Math.PI) / 4)]); for (let q = 1; q < 7; q++) m.tri(c[0], c[q], c[q + 1], [g, 0, 0], kW); }, DEC); n++; }
          }
          lathe('thermometer', 'chrome', [(x0 + xf) / 2, -Rb + 0.004, zc], [0, -1, 0], [[0, 0.025], [0.02, 0.025], [0.024, 0.021]], 16, kSteel);
          // the lid's hinges along the back, the firebox's air damper
          for (const [x, j] of [[x0 + 0.3, 0], [xf - 0.25, 1]]) lathe('barrel.hinge.' + j, 'iron', [x - 0.04, Rb * 0.7, zc + Rb * 0.714 - 0.004], [1, 0, 0], [[0, 0.014], [0.08, 0.014]], 16, kI);
          lathe('firebox.damper', 'iron', [x1 - 0.002, 0, zc - Rb * 0.3], [1, 0, 0], [[0, 0.09], [0.008, 0.09], [0.01, 0.08]], 20, kI);
          lathe('firebox.damper.knob', 'plastic', [x1 + 0.006, 0.06, zc - Rb * 0.3], [1, 0, 0], [[0, 0.012], [0.01, 0.01]], 10, kDark);
          rod('firebox.handle', 'stainless', [x1 - 0.32, -Rb * 0.8 - 0.05, zc], [x1 - 0.1, -Rb * 0.8 - 0.05, zc], 0.01, kSteel);
          for (const [x, j] of [[x1 - 0.3, 0], [x1 - 0.12, 1]]) rod('firebox.handle.post.' + j, 'iron', [x, -Rb * 0.8 + 0.004, zc], [x, -Rb * 0.8 - 0.05, zc], 0.007, kI, { n: 8 });
        }
        top(x0 + 0.18, 0, 0, R[0], R[1]);
        return meta({ clearance: { front: 1.0, back: 0.5, side: 0.5 } });
      }
      case 'register': {
        // ---- a point-of-sale register: the cash drawer, a stand and tilted touch screen, a card reader
        const t = 0.35, hs = 0.11, hd = 0.02, hw = Math.min(0.16, W / 2 - 0.02);
        const up = [0, Math.sin(t), Math.cos(t)], nrm = [0, -Math.cos(t), Math.sin(t)];
        const c = [0, 0.05, H - (hs * Math.cos(t) + hd * Math.sin(t))];
        box('drawer', fMat, x0, x1, yf, yb, 0, 0.11, 0.008, kF);
        box('stand', fMat, -0.08, 0.08, 0.0, 0.16, 0.11, 0.125, 0.004, kF);
        rod('stand.neck', fMat, [0, 0.08, 0.122], add(c, scl(nrm, -(hd - 0.005))), 0.018, kF);
        m.as('screen', 'plastic', () => rbox(m, c, [1, 0, 0], hw, nrm, hd, up, hs, hi ? 0.006 : 0, kDark), { joint: true });
        if (hi) {
          m.as('screen.face', 'screen', () => rbox(m, add(c, scl(nrm, hd - 0.002)), [1, 0, 0], hw - 0.012, nrm, 0.0035, up, hs - 0.012, 0, lin(0x3a5a7a)), { joint: true, sharp: true });
          box('drawer.front', 'powder', x0 + 0.012, x1 - 0.012, yf - 0.003, yf + 0.001, 0.015, 0.095, 0.001, s.finish === 'black' ? lin(0x303034) : lin(0xd8d6d0));
          lathe('lock', 'chrome', [x1 - 0.05, yf - 0.003, 0.08], [0, -1, 0], [[0, 0.01], [0.006, 0.01]], 12, kSteel);
          box('reader', 'plastic', x1 - 0.1, x1 - 0.02, yf + 0.02, yf + 0.12, 0.11, 0.15, 0.006, kDark);
          // (the reader's view and keys, the printer with its slip, the slots bills go in by, a maker's mark)
          const kM = lin(0x3a3d42), kWhite = lin(0xf4f2ea), Q = Math.abs(s.colors.seed | 0); box('reader.view', 'screen', x1 - 0.092, x1 - 0.028, yf + 0.092, yf + 0.112, 0.1495, 0.1532, 0, lin(0xa8d8c0), sharp); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box('reader.key', 'plastic', x1 - 0.0905 + c * 0.022, x1 - 0.0745 + c * 0.022, yf + 0.029 + r * 0.0145, yf + 0.039 + r * 0.0145, 0.1495, 0.1532, 0, lin(r ? 0xc8ccd0 : [0xc83a2a, 0xe8c83a, 0x3aa84a][c]), sharp);
          const pa = x0 + 0.02, pb = x0 + 0.115, pc = yf + 0.03, pd = yf + 0.15; box('printer', 'plastic', pa, pb, pc, pd, 0.1095, 0.178, 0.007, kM); box('printer.mouth', 'plastic', pa + 0.012, pb - 0.012, pc + 0.03, pc + 0.044, 0.1765, 0.18, 0, lin(0x0e0f10), sharp); m.as('printer.slip', 'paper', () => K.sweepPath(m, [[0.037, 0.172], [0.037, 0.2], [0.031, 0.222], [0.018, 0.236]].map(([y, z]) => [(pa + pb) / 2, pc + y, z]), [[-0.029, -0.0014], [0.029, -0.0014], [0.029, 0.0014], [-0.029, 0.0014]], kWhite, [1, 0, 0]), { joint: true, sharp: true }); box('printer.lamp', 'lamp', pb - 0.02, pb - 0.012, pc - 0.0025, pc + 0.001, 0.155, 0.163, 0, lin(0x5ae07a), sharp);
          for (const x of [-0.075, 0.035]) box('drawer.slot', 'plastic', x - 0.05, x + 0.05, yf - 0.006, yf - 0.0025, 0.076, 0.081, 0, lin(0x0e0f10), sharp); F.words(m, 'drawer.text', 'gloss', ['TILLWELL', 'PENNYSMITH', 'COUNTERPOINT'][Q % 3], x0 + 0.08, 0.034, 0.014, yf - 0.006, yf - 0.0025, s.finish === 'black' ? lin(0xc8ccd0) : lin(0x4a4e54), { wide: 0.1, mid: 1 });
          for (const g of [-1, 1]) m.as('vent', 'plastic', () => { for (let i = 0; i < 5; i++) rbox(m, add(c, add(scl(nrm, -hd), add(scl(up, 0.03 + i * 0.012), [g * 0.07, 0, 0]))), [1, 0, 0], 0.045, nrm, 0.0016, up, 0.0028, 0, kM); }, { joint: true, sharp: true });
        }
        top(x0 + 0.02, yb - 0.02, 0, 0.105, 0.115);
        return meta();
      }
      case 'oden': {
        // ---- a konbini oden well: a heated stainless body, the well's walls, broth, a grid of
        // dividers, and something simmering in each cell
        const t = 0.012, zw = H - 0.08, zb = H - 0.035;
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) foot('foot.' + i, x, y, 0.02);
        box('body', 'stainless', x0, x1, yf, yb, 0.02, zw, 0.006, kSteel);
        box('wall.0', 'stainless', x0, x1, yf, yf + t, zw, H, 0.003, kSteel);
        box('wall.1', 'stainless', x0, x1, yb - t, yb, zw, H, 0.003, kSteel);
        box('wall.2', 'stainless', x0, x0 + t, yf + t, yb - t, zw, H, 0.003, kSteel);
        box('wall.3', 'stainless', x1 - t, x1, yf + t, yb - t, zw, H, 0.003, kSteel);
        box('broth', 'gloss', x0 + t, x1 - t, yf + t, yb - t, zw, zb, 0, lin(0x6e4a1e), sharp);
        const nc = Math.max(2, Math.round((W - 2 * t) / 0.12)), cw = (W - 2 * t) / nc, ym = 0;
        for (let i = 1; i < nc; i++) { const x = x0 + t + i * cw; box('divider.' + i, 'stainless', x - 0.002, x + 0.002, yf + t - 0.002, yb - t + 0.002, zb - 0.015, H - 0.012, 0, kSteel, sharp); }
        box('divider.0', 'stainless', x0 + t - 0.002, x1 - t + 0.002, ym - 0.002, ym + 0.002, zb - 0.013, H - 0.014, 0, kSteel, sharp);
        if (hi) {
          const ch = (D - 2 * t) / 2;
          for (let i = 0; i < nc; i++) for (let j = 0; j < 2; j++) {
            const kind = (i * 2 + j * 3 + Math.floor(rnd() * 2)) % 6, nq = Math.max(1, Math.floor((ch - 0.012) / 0.063));
            for (let q = 0; q < nq; q++) { const cx = x0 + t + (i + 0.5) * cw, cy = yf + t + j * ch + 0.006 + ((q + 0.5) * (ch - 0.012)) / nq, nm = 'goods.' + i + '.' + j + '.' + q;
            if (kind === 5) { for (const e of [-1, 1]) lathe(nm + '.egg', 'food', [cx + e * 0.023, cy, zb - 0.012], [0, 0, 1], [[0, 0.01], [0.008, 0.019], [0.02, 0.021], [0.034, 0.013], [0.038, 0.004]], 12, food(0xc8925a)); continue; }
            if (kind === 0) lathe(nm, 'food', [cx, cy, zb - 0.012], [0, 0, 1], [[0, 0.012], [0.008, 0.019], [0.022, 0.02], [0.036, 0.012]], 12, food(0xd8b070));
            else if (kind === 1) lathe(nm, 'food', [cx, cy, zb - 0.012], [0, 0, 1], [[0, 0.03], [0.025, 0.03]], 16, food(0xd8c090));
            else if (kind === 2) m.as(nm, 'food', () => prism(m, [[cx - 0.03, cy - 0.022, zb - 0.008], [cx + 0.03, cy - 0.022, zb - 0.008], [cx, cy + 0.03, zb - 0.008]], [0, 0, 1], 0.015, food(0x6a6460)), { joint: true });
            else if (kind === 3) lathe(nm, 'food', [cx - Math.min(0.04, cw / 2 - 0.012), cy, zb], [1, 0, 0], [[0, 0.012], [2 * Math.min(0.04, cw / 2 - 0.012), 0.012]], 12, food(0xb8864a));
            else m.as(nm, 'food', () => rbox(m, [cx, cy, zb], [1, 0, 0], 0.025, [0, 1, 0], 0.02, [0, 0, 1], 0.0125, 0.004, food(0xb87a3a)), { joint: true });
          } }
          for (const [x, k] of [[x0 + 0.1, 0xb8302a]]) { box('sign', 'plastic', -0.13, 0.13, yf - 0.006, yf + 0.002, 0.045, zw - 0.02, 0, lin(k), sharp); F.words(m, 'sign.words', 'plastic', 'HOT ODEN', 0, (0.025 + zw) / 2 - Math.min(0.045, (zw - 0.065) * 0.6) / 2, Math.min(0.045, (zw - 0.065) * 0.6), yf - 0.009, yf - 0.005, lin(0xf8f0dc), { wide: 0.23 }); void x; }
          knob('knob', x1 - 0.06, yf, (0.02 + zw) / 2, kDark, 0.014);
        }
        top(x0 + 0.006, 0, 0, R[0], R[1]);
        return meta();
      }
      case 'rice-cooker': {
        // ---- a commercial rice cooker: a round body on feet, the domed lid and its knob, side
        // handles, the control panel, a steam vent
        const Rb = Math.min(D / 2 - 0.005, W / 2 - 0.045), bMat = s.finish === 'stainless' ? 'stainless' : 'gloss', hb = H - 0.12;
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; foot('foot.' + i, Math.cos(a) * Rb * 0.7, Math.sin(a) * Rb * 0.7, 0.02); }
        lathe('body', bMat, [0, 0, 0.02], [0, 0, 1], [[0, Rb - 0.02], [0.02, Rb], [hb, Rb], [hb + 0.01, Rb - 0.006]], N(32, 12), kF);
        lathe('lid', bMat, [0, 0, H - 0.09], [0, 0, 1], [[0, Rb - 0.004], [0.01, Rb - 0.006], [0.05, Rb * 0.75], [0.07, Rb * 0.25]], N(32, 12), kF);
        lathe('lid.knob', 'plastic', [0, 0, H - 0.021], [0, 0, 1], [[0, 0.02], [0.01, 0.024], [0.021, 0.02]], N(12, 8), kDark);
        box('handle.0', 'plastic', x0, -Rb + 0.01, -0.035, 0.035, H - 0.16, H - 0.13, 0.008, kDark);
        box('handle.1', 'plastic', Rb - 0.01, x1, -0.035, 0.035, H - 0.16, H - 0.13, 0.008, kDark);
        if (hi) {
          box('panel', 'gloss', -0.06, 0.06, -Rb - 0.008, -Rb + 0.015, 0.08, 0.14, 0.004, kDark);
          for (let i = 0; i < 2; i++) box('panel.button.' + i, 'plastic', -0.04 + i * 0.05, -0.01 + i * 0.05, -Rb - 0.011, -Rb - 0.006, 0.095, 0.11, 0.001, i ? lin(0xd03030) : lin(0xf0f0f0));
          lathe('vent', 'plastic', [Rb * 0.45, 0, H - 0.032], [0, 0, 1], [[0, 0.016], [0.02, 0.012]], 12, kDark);
        }
        top(0, 0, 0, R[0], R[1]);
        return meta();
      }
      case 'noodle-boiler': {
        // ---- a ramen noodle boiler: a cabinet on legs, the control panel, the water in the tank
        // with strainer baskets down in it, their handles up to the rail on the backsplash
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) lathe('leg.' + i, 'stainless', [x, y, 0], [0, 0, 1], [[0, 0.018], [0.03, 0.022], [0.15, 0.022]], N(12, 8), kSteel);
        box('cabinet', 'stainless', x0, x1, yf, yb, 0.15, 0.8, 0.006, kSteel);
        box('panel', 'stainless', x0 + 0.02, x1 - 0.02, yf - 0.01, yf + 0.002, 0.62, 0.76, 0.004, kSteel);
        for (let i = 0; i < 2; i++) knob('knob.' + i, x0 + 0.08 + i * 0.1, yf - 0.01, 0.69, kDark, 0.02);
        box('top.front', 'stainless', x0, x1, yf, yf + 0.06, 0.8, 0.83, 0.003, kSteel);
        box('top.back', 'stainless', x0, x1, yb - 0.1, yb, 0.8, 0.83, 0.003, kSteel);
        box('top.side.0', 'stainless', x0, x0 + 0.04, yf + 0.06, yb - 0.1, 0.8, 0.83, 0.003, kSteel);
        box('top.side.1', 'stainless', x1 - 0.04, x1, yf + 0.06, yb - 0.1, 0.8, 0.83, 0.003, kSteel);
        box('water', 'gloss', x0 + 0.04, x1 - 0.04, yf + 0.06, yb - 0.1, 0.8, 0.815, 0, lin(0xc8d4d0), sharp);
        box('splash', 'stainless', x0, x1, yb - 0.05, yb, 0.83, H, 0.006, kSteel);
        rod('rail', 'stainless', [x0 + 0.03, yb - 0.07, H - 0.06], [x1 - 0.03, yb - 0.07, H - 0.06], 0.01, kSteel);
        for (const [x, j] of [[x0 + 0.07, 0], [x1 - 0.07, 1]]) box('rail.bracket.' + j, 'stainless', x - 0.01, x + 0.01, yb - 0.08, yb - 0.048, H - 0.07, H - 0.05, 0.002, kSteel);
        const nb = Math.max(2, Math.floor((W - 0.08) / 0.13)), by = (yf + 0.06 + yb - 0.1) / 2 - 0.03;
        for (let i = 0; i < nb; i++) {
          // (to the mm: a center on a half-tenth of a mm put the rim's seam on the welding grid's edge)
          const bx = Math.round((x0 + 0.04 + ((W - 0.08) * (i + 0.5)) / nb) * 1000) / 1000;
          if (!hi) continue; // (the baskets stand inside the outline: the far view skips them)
          lathe('basket.' + i, 'stainless', [bx, by, 0.81], [0, 0, 1], [[0, 0.05], [0.048, 0.055], [0.048, 0.051], [0.012, 0.046]], 20, kSteel);
          // (noodles coiled in most of them, water in the rest)
          if (i % 3 !== 2) { const kN = lin(0xecd08a); lathe('goods.' + i, 'food', [bx, by, 0.821], [0, 0, 1], [[0, 0.04], [0.016, 0.044]], 16, kN); for (let q = 0; q < 6; q++) { const a = rnd() * 6.28, r = 0.012 + q * 0.0045, d = 0.008; m.as('noodle.' + i, 'food', () => torus(m, [bx + d * Math.cos(a), by + d * Math.sin(a), 0.8385 + rnd() * 0.003], [0.22 * Math.sin(a * 2), 0.22 * Math.cos(a * 3), 1], r, 0.0022, 14, 4, food(0xf0d890, 0.2)), { joint: true }); } }
          else lathe('goods.' + i, 'gloss', [bx, by, 0.821], [0, 0, 1], [[0, 0.044], [0.006, 0.0455]], 16, lin(0xd8dcc8));
          m.as('basket.' + i + '.rim', 'stainless', () => torus(m, [bx, by, 0.858], [0, 0, 1], 0.055, 0.003, 16, 4, kSteel), { joint: true });
          rod('basket.' + i + '.handle', 'stainless', [bx, by + 0.05, 0.855], [bx, yb - 0.075, H - 0.052], 0.005, kSteel, { n: N(8, 4) });
        }
        top(0, yb - 0.025, 0, R[0], R[1]);
        return meta();
      }
      case 'yakitori': {
        // ---- a yakitori grill: a long narrow box of charcoal on short feet, rails along the top,
        // skewers laid across with meat on them
        const t = 0.01, wb = H - 0.04;
        for (const [x, y, i] of corners(x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03)) foot('foot.' + i, x, y, 0.03, 0.012, 'stainless', kSteel);
        box('body.floor', fMat, x0 + t, x1 - t, yf + t, yb - t, 0.03, 0.045, 0.002, kF);
        box('body.0', fMat, x0, x1, yf, yf + t, 0.03, wb, 0.003, kF);
        box('body.1', fMat, x0, x1, yb - t, yb, 0.03, wb, 0.003, kF);
        box('body.2', fMat, x0, x0 + t, yf + t, yb - t, 0.03, wb, 0.003, kF);
        box('body.3', fMat, x1 - t, x1, yf + t, yb - t, 0.03, wb, 0.003, kF);
        const zc = wb - 0.09;
        box('coals', 'iron', x0 + t, x1 - t, yf + t, yb - t, 0.045, zc, 0, kIron, sharp);
        if (hi) {
          const nl = Math.floor((D - 2 * t) / 0.034);
          for (let i = 0; i < nl; i++) {
            const y = yf + t + 0.017 + i * ((D - 2 * t - 0.034) / Math.max(1, nl - 1));
            const ember = rnd() < 0.4;
            lathe('coals.' + i, ember ? 'gloss' : 'iron', [x0 + t + 0.01, y, zc + 0.015], [1, 0, 0], Array.from({ length: 4 }, (_, j) => [((W - 2 * t - 0.02) * j) / 3, 0.015]), 8, ember ? lin(0xc84a18) : lin(0x202020));
          }
        }
        for (const [y, j] of [[yf + t / 2, 0], [yb - t / 2, 1]]) rod('rail.' + j, 'stainless', [x0 + t, y, wb + 0.006], [x1 - t, y, wb + 0.006], 0.006, kSteel, { n: N(8, 4) });
        const ns = Math.max(4, Math.floor((W - 0.08) / 0.045)), zs = wb + 0.014, kM = [0xb8783a, 0xa86a30, 0xc89048][Math.floor(rnd() * 3)];
        if (hi) for (let i = 0; i < ns; i++) {
          const x = x0 + 0.04 + ((W - 0.08) * (i + 0.5)) / ns;
          rod('goods.skewer.' + i, 'oak', [x, yf + 0.004, zs], [x, yb - 0.004, zs], 0.002, lin(0xd8c090), { n: 6 });
          for (let j = 0; j < 4; j++) { const cy = -0.045 + j * 0.03; m.as('goods.' + i + '.' + j, 'food', () => rbox(m, [x, cy, zs], [1, 0, 0], 0.0125, [0, 1, 0], 0.011, [0, 0, 1], 0.01, 0.006, food(kM, 0.25)), { joint: true }); }
        }
        else box('goods', 'food', x0 + 0.04 + (W - 0.08) / ns / 2 - 0.0125, x1 - 0.04 - (W - 0.08) / ns / 2 + 0.0125, yf + 0.004, yb - 0.004, wb + 0.012, zs + 0.01, 0, lin(kM));
        top(x0 + 0.005, 0, 0, R[0] - 0.04, R[1] - 0.04);
        return meta();
      }
      case 'hood': {
        // ---- a wall canopy hood: back on the wall, sides, top, the sloped front and its skirt, the
        // baffle filters, a grease gutter and lights
        const z0 = HOOD_Z, z1 = HOOD_Z + H, t = 0.02;
        for (const [a, j] of [[x0, 0], [x1 - t, 1]]) m.as('side.' + j, 'stainless', () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] },
          F.densify([[yf, z0], [yb, z0], [yb, z1], [yf + 0.25, z1], [yf, z0 + 0.15]], hi ? 0.25 : 2.4), a, a + t, hi ? 0.003 : 0, kSteel, { nE: 1, nT: 1 }), { joint: true });
        box('back', 'stainless', x0 + t, x1 - t, yb - t, yb, z0, z1, 0.004, kSteel, { as: { wall: true } });
        box('top', 'stainless', x0 + t, x1 - t, yf + 0.25, yb - t, z1 - t, z1, 0.004, kSteel);
        box('skirt', 'stainless', x0 + t, x1 - t, yf, yf + t, z0, z0 + 0.15, 0.003, kSteel);
        const sv = unit([0, 0.25, H - 0.15]), inn = [0, sv[2], -sv[1]];
        tslab('slope', 'stainless', x0 + t, x1 - t, add([0, yf, z0 + 0.15], scl(inn, t / 2)), add([0, yf + 0.25, z1], scl(inn, t / 2)), t, kSteel);
        tslab('filter', 'slatwall', x0 + t, x1 - t, [0, yb - t - 0.008, z0 + 0.12], [0, yb - 0.3, z1 - t - 0.008], 0.016, lin(0xb8bcc0));
        if (hi) {
          const ns = Math.max(2, Math.round(W / 0.75)), at = (d, o) => add([0, yf + 0.25 * d, z0 + 0.15 + (H - 0.15) * d], scl(inn, -o)); for (let i = 0; i <= ns; i++) { const xs = i === 0 ? x0 + t + 0.012 : i === ns ? x1 - t - 0.012 : x0 + (W * i) / ns; tslab('slope.seam', 'stainless', xs - 0.009, xs + 0.009, at(0.02, 0.0015), at(0.98, 0.0015), 0.008, kSteel); for (const d of [0.12, 0.5, 0.88]) lathe('slope.screw', 'chrome', at(d, 0.001), scl(inn, -1), [[0, 0.0055], [0.0078, 0.004]], 8, kSteel); }
          for (const z of [z0 + 0.004, z0 + 0.137]) rod('skirt.edge', 'stainless', [x0 + 0.002, yf + 0.004, z], [x1 - 0.002, yf + 0.004, z], 0.0075, kSteel, { n: 8 }); box('skirt.panel', 'powder', x1 - t - 0.3, x1 - t - 0.1, yf - 0.0035, yf + 0.002, z0 + 0.035, z0 + 0.115, 0.001, kDark); for (const [i, k] of [0x2f9a4a, 0xc8302a, 0xe8e4d8].entries()) lathe('skirt.switch', 'plastic', [x1 - t - 0.26 + i * 0.06, yf - 0.003, z0 + 0.078], [0, -1, 0], [[0, 0.014], [0.0055, 0.013]], 12, F.lin ? F.lin(k) : MB.meshkit.lin(k)); box('skirt.plate', 'chrome', x0 + t + 0.08, x0 + t + 0.24, yf - 0.0035, yf + 0.002, z0 + 0.055, z0 + 0.1, 0.001, kSteel);
          for (const g of [-1, 1]) { const xs = g < 0 ? x0 : x1; for (const [y, z] of [[yb - 0.06, z0 + 0.06], [yb - 0.06, z1 - 0.06], [yf + 0.3, z1 - 0.05], [yf + 0.06, z0 + 0.06], [(yf + yb) / 2, z0 + 0.06]]) lathe('side.screw', 'chrome', [xs - g * 0.001, y, z], [g, 0, 0], [[0, 0.007], [0.0045, 0.005]], 8, kSteel); }
          for (const xs of [x0 + 0.12, x1 - 0.12]) { box('hanger', 'galvanized', xs - 0.025, xs + 0.025, yb - 0.16, yb - 0.08, z1 - 0.001, z1 + 0.006, 0.001, kSteel); }
          box('gutter', 'stainless', x0 + t, x1 - t, yf + t, yf + 0.06, z0, z0 + 0.03, 0.003, kSteel);
          const ly1 = Math.min(yf + 0.42, yb - 0.32);
          for (const [x, j] of [[x0 + W * 0.25, 0], [x0 + W * 0.75, 1]]) box('light.' + j, 'screen', x - 0.15, x + 0.15, yf + 0.28, ly1, z1 - t - 0.006, z1 - t, 0, kLight, sharp);
        }
        top(0, yb - 0.01, 0, HOOD_Z + R[0], HOOD_Z + R[1]);
        return meta({ wall: true, clearance: { front: 0, back: 0, side: 0 } });
      }
      case 'drophood': {
        // ---- a drop hood: the rim and the canopy flaring up to the duct, a grease filter across its
        // mouth, the duct and its wider sleeve (telescoping) up to the flange on the ceiling at z = H
        const r = Math.min(W, D) / 2, rd = 0.075, zc = Math.min(0.3, H * 0.3), zs = Math.max(zc + 0.2, H * 0.45);
        lathe('rim', fMat, [0, 0, 0], [0, 0, 1], [[0, r - 0.006], [0.004, r], [0.05, r], [0.054, r - 0.006]], N(40, 12), kF);
        lathe('canopy', fMat, [0, 0, 0.05], [0, 0, 1], [[0, r - 0.004], [zc - 0.05, rd + 0.004]], N(40, 12), kF);
        // (the grease filter: a mesh disc on the rim's underside)
        lathe('filter', 'slatwall', [0, 0, 0], [0, 0, -1], [[0, r - 0.012], [0.003, r - 0.016]], N(40, 12), lin(0xa8acb0));
        lathe('duct', fMat, [0, 0, zc - 0.01], [0, 0, 1], [[0, rd], [zs - zc + 0.024, rd]], N(24, 6), kF);
        lathe('sleeve', fMat, [0, 0, zs], [0, 0, 1], (() => { const L = H - 0.012 - zs, o = [[0, rd + 0.008], [0.01, rd + 0.014]]; if (hi) for (let z = 0.06; z < L - 0.04; z += 0.11) o.push([z, rd + 0.014], [z + 0.005, rd + 0.0185], [z + 0.013, rd + 0.0185], [z + 0.018, rd + 0.014]); o.push([L, rd + 0.014]); return o; })(), N(24, 6), kF);
        if (hi) {
          // (seams up the canopy, rivets round the rim, bands bolted round the duct, the damper's lever, the flange's bolts)
          const Z9 = [0, 0, 1], kD = kF.map((v) => v * 0.8), kS9 = lin(0xc4c8cc), at = (t, q, z) => [Math.cos(t) * q, Math.sin(t) * q, z];
          for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4 + 0.2; rod('canopy.seam', fMat, at(t, r - 0.006, 0.0525), at(t, rd + 0.006, zc - 0.001), 0.0045, kD, { n: 6 }); }
          for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8 + 0.2; lathe('rim.rivet', 'chrome', at(t, r - 0.002, 0.026), at(t, 1, 0), [[0, 0.005], [0.0045, 0.0032]], 7, kS9); }
          for (const z of [zc + 0.012, zs - 0.032]) { m.as('duct.band', 'stainless', () => K.torus(m, [0, 0, z + 0.01], Z9, rd + 0.0015, 0.0065, 24, 8, kS9), { joint: true }); lathe('duct.band', 'stainless', at(0.6, rd + 0.004, z + 0.01), at(0.6, 1, 0), [[0, 0.009], [0.014, 0.009]], 6, kS9); }
          { const z = (zc + zs) / 2, t = -Math.PI / 2 + 0.5, p = at(t, rd + 0.022, z), q = [p[0] + 0.05, p[1], z + 0.045]; lathe('damper', 'stainless', at(t, rd - 0.003, z), at(t, 1, 0), [[0, 0.016], [0.012, 0.016], [0.013, 0.008], [0.03, 0.008]], 12, kS9); rod('damper', 'stainless', p, q, 0.0045, kS9, { n: 7 }); rod('damper.grip', 'plastic', q, [q[0] + 0.03, q[1], q[2] + 0.027], 0.009, lin(0xb8302a), { n: 9 }); }
          for (let i = 0; i < 6; i++) lathe('flange.bolt', 'chrome', at((i * Math.PI) / 3 + 0.3, rd + 0.034, H - 0.0115), [0, 0, -1], [[0, 0.007], [0.006, 0.007]], 6, kS9);
        }
        lathe('flange', fMat, [0, 0, H - 0.012], [0, 0, 1], [[0, rd + 0.05], [0.012, rd + 0.05]], N(24, 6), kF, { as: { wall: true } });
        top(0, 0, 0, R[0], R[1]);
        return meta({ wall: true, clearance: { front: 0, back: 0, side: 0 } });
      }
    }
    throw new Error('equipment: unknown kind ' + s.kind);

    // ---- the glass warming cases (slice warmer, hot-snack case, bun steamer): a base on feet, glass
    // sides shaped to the front (flat, sloped or curved), sliding doors at the back, a canopy with
    // its light, shelves, and the food on each level
    function warmerCase() {
      const zb = 0.1, zt = H - 0.07, yA = yf + 0.012;
      const shape = s.kind === 'hot-snack' ? 'curved' : s.kind === 'bun-case' ? 'sloped' : 'flat';
      const yB = shape === 'curved' ? yf + 0.16 : shape === 'sloped' ? yf + 0.1 : yA;
      const nC = shape === 'curved' ? N(8, 4) : 1;
      // the front glass's outer line, bottom to top, and its inward normal
      const P = Array.from({ length: nC + 1 }, (_, i) => {
        const a = (i / nC) * (Math.PI / 2);
        return shape === 'curved' ? [yA + (yB - yA) * (1 - Math.cos(a)), zb + (zt - zb) * Math.sin(a)] : [yA + (yB - yA) * (i / nC), zb + ((zt - zb) * i) / nC];
      });
      const NRM = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(nC, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz);
        return [dz / l, -dy / l];
      });
      // how far forward the glass's inside is at height z
      const yIn = (z) => {
        for (let i = 0; i < nC; i++) if (z <= P[i + 1][1] || i === nC - 1) { const f = Math.max(0, Math.min(1, (z - P[i][1]) / (P[i + 1][1] - P[i][1] || 1))); return P[i][0] + (P[i + 1][0] - P[i][0]) * f + 0.006; }
        return yA + 0.006;
      };
      for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) foot('foot.' + i, x, y, 0.02);
      box('base', fMat, x0, x1, yf, yb, 0.02, zb, 0.006, kF);
      // the front glass: a band swept across between the side panes
      const inner = P.map((p, i) => [p[0] + NRM[i][0] * 0.006, p[1] + NRM[i][1] * 0.006]);
      const prof = [...inner, ...P.slice().reverse()];
      const nx = Math.max(1, Math.ceil((W - 0.018) / 0.25));
      m.as('glass.front', 'glass.case', () => sweepPath(m, Array.from({ length: nx + 1 }, (_, i) => [x0 + 0.009 + ((W - 0.018) * i) / nx, 0, 0]), prof, kGlass, [0, 1, 0], { smooth: false, caps: [false, false] }), { joint: true, sharp: true, solid: false });
      // the side panes, shaped to the front
      const side = [[yA, zb], [yb - 0.004, zb], [yb - 0.004, zt], ...P.slice(1).reverse()];
      for (const [a, j] of [[x0 + 0.003, 0], [x1 - 0.009, 1]]) m.as('glass.side.' + j, 'glass.case', () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, F.densify(side, hi ? 0.25 : 0.9), a, a + 0.006, 0, kGlass, { nE: 1, nT: 1 }), { joint: true, sharp: true, solid: false });
      // the sliding doors at the back
      box('door.0', 'glass.case', x0 + 0.009, 0.03, yb - 0.016, yb - 0.01, zb, zt, 0, kGlass, pane);
      box('door.1', 'glass.case', -0.03, x1 - 0.009, yb - 0.026, yb - 0.02, zb, zt, 0, kGlass, pane);
      if (hi) { box('door.0.pull', 'plastic', x0 + 0.04, x0 + 0.07, yb - 0.01, yb - 0.004, zb + 0.08, zb + 0.11, 0.001, kDark); box('door.1.pull', 'plastic', x1 - 0.07, x1 - 0.04, yb - 0.032, yb - 0.026, zb + 0.08, zb + 0.11, 0.001, kDark); }
      box('canopy', fMat, x0, x1, yB - 0.01, yb, zt, H, 0.006, kF);
      if (hi) box('light', 'screen', x0 + 0.03, x1 - 0.03, Math.max(yB + 0.02, yIn(zt) + 0.01), Math.max(yB + 0.05, yIn(zt) + 0.04), zt - 0.006, zt, 0, s.kind === 'slice-warmer' || s.kind === 'hot-snack' ? lin(0xffe2b4) : kLight, sharp);
      // (a hot case: warm lamps under the canopy in their shades, a lit name on its front, a dial)
      const snack = F.shuffle ? F.shuffle([0, 1, 2, 3, 4, 5], rnd) : [0, 1, 2, 3, 4, 5].map((v) => [rnd(), v]).sort((p, q) => p[0] - q[0]).map((v) => v[1]);
      if (hi && s.kind === 'hot-snack') {
        const yl = (yB + yb) / 2 + 0.02, kR = lin([0xc8281e, 0xd86a14, 0x8a1c1c][Math.floor(s.colors.seed) % 3]), yc = yB - 0.01, zc = (zt + H) / 2;
        for (const g of [-1, 1]) { const x = g * W * 0.22; lathe('heat', 'aluminum', [x, yl, zt + 0.001], [0, 0, -1], [[0, 0.02], [0.012, 0.022], [0.03, 0.036]], 14, kAl); lathe('heat.bulb', 'lamp', [x, yl, zt - 0.028], [0, 0, -1], [[0, 0.029], [0.008, 0.02], [0.012, 0.008]], 12, lin(0xffa040)); }
        const sw = W * 0.36; box('sign', 'lamp', -sw, sw, yc - 0.006, yc + 0.0005, zt + 0.008, H - 0.008, 0, kR, sharp); F.flatWords(m, 'sign.words', 'lamp', ['HOT SNACKS', 'HOT AND FRESH', 'HOT FOOD'][Math.floor(s.colors.seed / 3) % 3], { o: [0, yc - 0.006, zc], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.034, lin(0xfff2cc), { mid: 1, wide: 2 * sw - 0.04 });
        lathe('dial', 'chrome', [x1 - 0.045, yc + 0.0005, zc], [0, -1, 0], [[0, 0.018], [0.006, 0.017]], 16, kSteel); lathe('dial.face', 'paper', [x1 - 0.045, yc - 0.005, zc], [0, -1, 0], [[0, 0.014], [0.0035, 0.014]], 14, lin(0xfaf6ea)); m.as('dial.hand', 'gloss', () => m.quad([x1 - 0.0465, yc - 0.0092, zc - 0.002], [x1 - 0.0435, yc - 0.0092, zc - 0.002], [x1 - 0.035, yc - 0.0092, zc + 0.009], [x1 - 0.037, yc - 0.0092, zc + 0.0105], [0, -1, 0], lin(0xc02018)), { solid: false, sharp: true, joint: true });
      }
      // levels: the base deck, then shelves
      const nt = s.kind === 'hot-snack' ? 2 : zt - zb > 0.42 ? 2 : 1;
      for (let k = 0; k < nt; k++) {
        const z = zb + (k * (zt - zb)) / nt, yF = yIn(z + 0.07) + 0.012, yBk = yb - 0.035;
        if (k > 0) box('shelf.' + k, 'stainless', x0 + 0.009, x1 - 0.009, yIn(z) + 0.004, yb - 0.028, z - 0.004, z, 0, kSteel, sharp);
        if (!hi) { box('goods.' + k, 'food', x0 + 0.03, x1 - 0.03, yF, yBk, z, z + 0.03, 0, lin(s.kind === 'bun-case' ? 0xf0e8d8 : 0xc8862a)); continue; }
        if (s.kind === 'slice-warmer') {
          const np = Math.max(1, Math.floor((W - 0.04) / 0.36)), r = Math.min(0.17, (W - 0.04) / np / 2 - 0.012, (yBk - yF) / 2 - 0.012), cy = (yF + yBk) / 2;
          for (let i = 0; i < np; i++) {
            const cx = x0 + 0.02 + ((W - 0.04) * (i + 0.5)) / np, nm = 'goods.' + k + '.' + i;
            lathe(nm + '.pan', 'aluminum', [cx, cy, z], [0, 0, 1], [[0, r + 0.008], [0.006, r + 0.008]], N(24, 8), kAl);
            lathe(nm, 'food', [cx, cy, z + 0.006], [0, 0, 1], [[0, r], [0.008, r + 0.003], [0.018, r], [0.018, r - 0.012], [0.012, r - 0.016]], N(24, 8), food(0xc8803a));
            lathe(nm + '.cheese', 'food', [cx, cy, z + 0.016], [0, 0, 1], [[0, r - 0.014], [0.006, r - 0.015]], N(24, 8), food(0xe8b850));
            const a0 = rnd() * 6.28;
            for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2 + a0, rr = (r - 0.04) * (q % 2 ? 0.8 : 0.45) + 0.015; lathe(nm + '.top.' + q, 'food', [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z + 0.0215], [0, 0, 1], [[0, 0.016], [0.0035, 0.016]], 10, food(0xa83020)); }
          }
        } else if (s.kind === 'hot-snack') {
          // three trays a level, each one product
          const tw = (W - 0.04) / 3;
          for (let i = 0; i < 3; i++) {
            const a = x0 + 0.02 + i * tw, nm = 'goods.' + k + '.' + i, [t, p, pa, pb, draw] = F.SNACKS[snack[k * 3 + i]], e = a + tw, fr = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, flat = (n9, mt, q, r, u, v, h, c9) => m.as(n9, mt, () => m.quad([q, u, h], [r, u, h], [r, v, h], [q, v, h], [0, 0, 1], c9), { solid: false, sharp: true, joint: true });
            // (a black tray with a rim, a greaseproof sheet, checked or plain, and the food in full rows)
            box(nm + '.tray', 'gloss', a + 0.006, e - 0.006, yF + 0.002, yBk - 0.002, z, z + 0.006, 0, lin(0x34363a), sharp); F.rim((q, r, u, v) => box(nm + '.tray.rim', 'gloss', q, r, u, v, z + 0.003, z + 0.014, 0, lin(0x3e4046), sharp), a + 0.004, e - 0.004, yF, yBk, 0.005);
            const kp = lin([0xf6f0e0, 0xf6f0e0, 0xe2c79a][(k + i) % 3]), q0 = a + 0.012, q1 = e - 0.012, r0 = yF + 0.008, r1 = yBk - 0.008; flat(nm + '.sheet', 'paper', q0, q1, r0, r1, z + 0.0069, kp); if ((k + i) % 3 === 1) for (let u = 0; u < 9; u++) { const g = (q1 - q0) / 9; if (u % 2) flat(nm + '.sheet', 'paper', q0 + u * g, q0 + (u + 1) * g, r0, r1, z + 0.0077, lin(0xe9b0a2)); }
            const na = Math.max(1, Math.floor((q1 - q0) / pa)), nb = Math.max(1, Math.floor((r1 - r0) / pb)), sa = (q1 - q0) / na, sb = (r1 - r0) / nb; for (let c = 0; c < na; c++) for (let r = 0; r < nb; r++) if (!(r === 0 && c === na - 1 && nb > 2 && rnd() < 0.6)) draw(m, nm, fr, [q0 + (c + 0.5) * sa + (rnd() - 0.5) * 0.003, r0 + (r + 0.5) * sb, z + 0.0058], rnd);
            { const cx = a + tw / 2, w = Math.min(0.062, tw / 2 - 0.008), kT = lin([0xc8281e, 0xf4c022, 0xfaf6ea][i % 3]), kw = lin([0xfff6e0, 0x5a1c10, 0xc01c22][i % 3]), y = yF - 0.0045; box('price', 'paper', cx - w, cx + w, y, yF + 0.0005, z + 0.0005, z + 0.042, 0, kT, sharp); for (const [c, h, zz] of [[t, 0.0115, z + 0.0315], [p, 0.019, z + 0.0135]]) F.flatWords(m, 'price.words', 'gloss', c, { o: [cx, y, zz], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, h, kw, { mid: 1, wide: 2 * w - 0.012 }); }
          }
        } else {
          // steamed buns in rows, each row a filling
          const cols = Math.max(1, Math.floor((W - 0.04) / 0.1)), rows = Math.max(1, Math.floor((yBk - yF) / 0.1));
          for (let r = 0; r < rows; r++) {
            const kb = food([0xf2ece0, 0xf0d8d0, 0xe8b070, 0xc89a68][Math.floor(rnd() * 4)], 0.05);
            for (let c = 0; c < cols; c++) {
              const cx = x0 + 0.02 + ((W - 0.04) * (c + 0.5)) / cols, cy = yF + 0.05 + r * 0.1;
              lathe('goods.' + k + '.' + c + '.' + r, 'food', [cx, cy, z], [0, 0, 1], [[0, 0.038], [0.01, 0.044], [0.022, 0.041], [0.034, 0.031], [0.044, 0.014]], 16, kb);
            }
          }
        }
      }
      top(x0 + 0.02, yb - 0.02, 0, R[0], R[1]);
      return meta();
    }
  }
})();
