// The wall kit (ROOM_DETAILS_PLAN.md, family `wallkit`): the small things a lived-in room collects on
// its walls. A mirror, a floating shelf of knick-knacks, a coat-hook rail with coats and bags, a cork
// board or a chalkboard, sports pennants, license plates or enamel signs, a hanging calendar, the
// kamidana (a Shinto god-shelf), a chile ristra, a cow skull, crossed snowshoes or a pair of skis, a
// surfboard on brackets, Mardi Gras masks on a plaque, an uchiwa or sensu fan, a noren (the split
// doorway curtain), a split air conditioner. Every piece hangs like wall decor: its back is the plane
// y = d/2 (the wall), its front toward -y, z from its bottom edge (the recipe sets the height). Parts
// against the wall are marked `wall`; meta.wall, meta.mount 'wall'. A noren is built at its door's
// width, its bottom edge at z = 0, its rod at the top. Styles: `base` and one per regional look.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick, SHARP = F.SHARP;
  const r3 = (v) => Math.round(v * 1000) / 1000;

  // ---- dimensions (w along the wall, d out from it, h up), by kind; some by a slot
  const WK = {
    mirror: { w: (s) => (s.shape === 'round' ? [0.4, 0.9] : [0.4, 1.0]), d: [0.025, 0.05], h: (s) => (s.shape === 'round' ? [s.w, s.w] : s.shape === 'arch' ? [r3(Math.max(0.6, s.w * 1.25)), r3(Math.max(0.8, s.w * 1.6))] : [0.6, 1.2]) },
    shelf: { w: [0.6, 1.5], d: [0.18, 0.28], h: [0.3, 0.45] },
    hooks: { w: [0.6, 1.5], d: [0.1, 0.14], h: [0.9, 1.2] },
    board: { w: [0.6, 1.2], d: [0.02, 0.03], h: [0.45, 0.9] },
    pennants: { w: [0.9, 2.0], d: [0.008, 0.012], h: [0.25, 0.4] },
    plates: { w: (s) => (s.plate === 'license' ? [0.64, 1.6] : [0.5, 1.4]), d: [0.008, 0.015], h: (s) => (s.plate === 'license' ? [0.32, 0.5] : [0.3, 0.6]) },
    calendar: { w: [0.28, 0.45], d: [0.016, 0.024], h: [0.42, 0.75] },
    kamidana: { w: [0.6, 0.9], d: [0.28, 0.36], h: [0.45, 0.6] },
    ristra: { w: [0.14, 0.2], d: [0.14, 0.2], h: [0.6, 1.0] },
    skull: { w: [0.4, 0.6], d: [0.16, 0.22], h: [0.36, 0.5] },
    snowshoes: { w: (s) => (s.gear === 'skis' ? [0.2, 0.26] : [0.48, 0.64]), d: (s) => (s.gear === 'skis' ? [0.09, 0.11] : [0.05, 0.06]), h: (s) => (s.gear === 'skis' ? [1.5, 1.85] : [0.92, 1.1]) },
    surfboard: { w: [1.8, 2.75], d: [0.18, 0.22], h: [0.48, 0.6] },
    masks: { w: [0.5, 0.9], d: [0.04, 0.05], h: [0.35, 0.55] },
    uchiwa: { w: (s) => (s.fan === 'sensu' ? [0.43, 0.86] : [0.24, 0.32]), d: [0.012, 0.02], h: (s) => (s.fan === 'sensu' ? [r3(s.w / Math.sqrt(3)), r3(s.w / Math.sqrt(3))] : [r3(s.w + 0.1), r3(s.w + 0.14)]) },
    noren: { w: [0.75, 1.8], d: [0.04, 0.06], h: [0.45, 1.4] },
    ac: { w: [0.75, 1.0], d: [0.2, 0.25], h: [0.27, 0.32] },
  };
  const dimOf = (s, k) => (typeof WK[s.kind][k] === 'function' ? WK[s.kind][k](s) : WK[s.kind][k]);

  // (triangle budgets: about a quarter over the most any roll draws)
  const clampT = (t) => Math.max(0, Math.min(1, t));
  const L0 = { mirror: 1200, shelf: 3600, hooks: 2800, board: 4600, pennants: 640, plates: 2800, calendar: 1300, kamidana: 1600, ristra: 6400, skull: 800, snowshoes: 1200, surfboard: 1400, masks: 7200, uchiwa: 1000, noren: 960, ac: 480 };
  const L1 = { mirror: 180, shelf: 120, hooks: 200, board: 40, pennants: 40, plates: 40, calendar: 40, kamidana: 280, ristra: 60, skull: 120, snowshoes: 100, surfboard: 200, masks: 80, uchiwa: 80, noren: 120, ac: 40 };

  const ALL = Object.keys(WK);
  F.family({
    id: 'wallkit', name: 'Wall kit', kind: 'wallkit',
    budget: (s) => ({ l0: L0[s.kind], l1: L1[s.kind] }),
    slots: {
      kind: ALL,
      shape: ['rect', 'round', 'arch'],
      frame: ['wood', 'black', 'gilt', 'rattan', 'chrome'],
      items: ['mixed', 'books', 'bottles', 'jars', 'figures', 'plants'],
      bracket: ['floating', 'iron', 'wood'],
      board: ['cork', 'chalk'],
      plate: ['license', 'enamel'],
      gear: ['snowshoes', 'skis'],
      fan: ['uchiwa', 'sensu'],
      cloth: ['indigo', 'red', 'white', 'brown', 'green'],
    },
    dims: { w: (s) => dimOf(s, 'w'), d: (s) => dimOf(s, 'd'), h: (s) => dimOf(s, 'h') },
    rules() { return []; },
    styles: {
      base: { kind: ['mirror', 'shelf', 'hooks', 'board', 'calendar', 'plates', 'pennants'], frame: ['wood', 'black'], bracket: ['floating', 'iron'] },
      colonial: { kind: ['mirror', 'shelf', 'hooks', 'board'], frame: ['gilt', 'wood'], shape: ['rect', 'arch'], items: ['books', 'jars', 'mixed'], bracket: ['wood'], board: ['chalk'] },
      nautical: { kind: ['mirror', 'shelf', 'hooks', 'board', 'plates'], frame: ['wood', 'rattan'], shape: ['round'], items: ['bottles', 'jars', 'mixed'], bracket: ['wood', 'iron'], plate: ['enamel'] },
      urban: { kind: ['mirror', 'shelf', 'hooks', 'board', 'plates'], frame: ['black', 'chrome'], shape: ['rect', 'round'], items: ['bottles', 'plants', 'books'], bracket: ['floating', 'iron'], board: ['chalk'], plate: ['enamel'] },
      vintage: { kind: ['mirror', 'shelf', 'plates', 'board', 'calendar', 'hooks'], frame: ['gilt', 'wood'], shape: ['rect', 'arch', 'round'], items: ['jars', 'bottles', 'mixed'], bracket: ['iron'], plate: ['enamel'] },
      suburban: { kind: ['pennants', 'board', 'mirror', 'shelf', 'calendar', 'plates'], frame: ['wood', 'black'], shape: ['rect'], items: ['mixed', 'figures', 'books'], bracket: ['floating'], board: ['cork'], plate: ['license'] },
      farm: { kind: ['plates', 'shelf', 'hooks', 'board', 'skull'], frame: ['wood'], items: ['jars', 'mixed'], bracket: ['wood', 'iron'], board: ['chalk'], plate: ['license'] },
      gulf: { kind: ['masks', 'mirror', 'shelf', 'board', 'plates'], frame: ['gilt', 'black'], shape: ['arch', 'rect'], items: ['bottles', 'plants', 'mixed'], bracket: ['iron'], board: ['chalk'], plate: ['enamel'] },
      lodge: { kind: ['snowshoes', 'mirror', 'shelf', 'hooks', 'skull'], frame: ['wood'], shape: ['rect', 'round'], items: ['jars', 'books', 'mixed'], bracket: ['wood'] },
      southwest: { kind: ['ristra', 'skull', 'mirror', 'shelf', 'plates'], frame: ['wood', 'rattan'], shape: ['round', 'arch'], items: ['plants', 'jars', 'mixed'], bracket: ['wood', 'iron'], plate: ['license'] },
      vegas: { kind: ['mirror', 'shelf', 'board', 'masks'], frame: ['chrome', 'gilt'], shape: ['rect', 'round', 'arch'], items: ['bottles', 'figures'], bracket: ['floating'], board: ['chalk'] },
      socal: { kind: ['surfboard', 'mirror', 'shelf', 'plates', 'board'], frame: ['rattan', 'wood'], shape: ['round', 'arch'], items: ['plants', 'mixed'], bracket: ['floating', 'wood'], board: ['cork'], plate: ['license'] },
      tropical: { kind: ['surfboard', 'mirror', 'shelf', 'ac', 'hooks'], frame: ['rattan'], shape: ['round', 'rect'], items: ['plants', 'bottles', 'mixed'], bracket: ['wood'] },
      'jp-urban': { kind: ['calendar', 'ac', 'board', 'mirror', 'shelf', 'kamidana', 'noren', 'uchiwa'], frame: ['black', 'chrome'], shape: ['rect'], items: ['figures', 'plants', 'books'], bracket: ['floating'], board: ['cork'], fan: ['uchiwa'], cloth: ['indigo', 'white', 'red'] },
      'jp-old': { kind: ['kamidana', 'noren', 'calendar', 'uchiwa', 'shelf', 'hooks', 'mirror'], frame: ['wood'], shape: ['rect', 'round'], items: ['figures', 'jars'], bracket: ['wood'], fan: ['uchiwa', 'sensu'], cloth: ['indigo', 'brown', 'red', 'white'] },
      okinawa: { kind: ['ac', 'calendar', 'noren', 'shelf', 'mirror', 'kamidana'], frame: ['rattan', 'wood'], shape: ['round', 'rect'], items: ['bottles', 'figures', 'plants'], bracket: ['wood'], cloth: ['indigo', 'red', 'green'] },
      'jp-snow': { kind: ['snowshoes', 'kamidana', 'noren', 'calendar', 'hooks', 'shelf'], frame: ['wood'], items: ['figures', 'jars'], bracket: ['wood'], gear: ['skis', 'snowshoes'], cloth: ['indigo', 'brown'] },
      onsen: { kind: ['noren', 'uchiwa', 'kamidana', 'mirror', 'calendar', 'hooks'], frame: ['wood'], shape: ['rect', 'round'], fan: ['uchiwa', 'sensu'], cloth: ['indigo', 'red', 'white'] },
    },
    palette(s, r) {
      const FR = { wood: [0x6a4a2a, 0x3a2414, 0x8a5a32, 0xb8925a], black: [0x1e1e20, 0x2a2a2c], gilt: [0xc9a14a, 0xb8923a], rattan: [0xc8a46a, 0xb08a52], chrome: [0xd8dadc] };
      return {
        frame: pick(FR[s.frame] || FR.wood, r),
        wood: pick([0x6a4a2a, 0x8a5a32, 0x3a2414, 0xb8925a, 0xc79a62], r),
        accent: pick([0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a, 0x6a2a8a, 0xe8742a, 0x1e6a6a], r),
        cloth: { indigo: 0x1e2a4a, red: 0x8a1e22, white: 0xe8e4da, brown: 0x5a3a22, green: 0x2a4a2e }[s.cloth] || 0x1e2a4a,
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      switch (s.kind) {
        case 'mirror': return ['frame', 'pane'];
        case 'shelf': return s.bracket === 'floating' ? ['board', 'item'] : ['board', 'item', 'bracket'];
        case 'hooks': return ['rail', 'hook'];
        case 'board': return ['frame', 'panel', s.board === 'cork' ? 'note' : 'chalk'];
        case 'pennants': return ['pennant', 'sleeve', 'letter'];
        case 'plates': return s.plate === 'license' ? ['plate', 'char', 'bolt'] : ['plate', 'panel', 'mark'];
        case 'calendar': return ['nail', 'binding', 'sheet', 'picture', 'date'];
        case 'kamidana': return ['board', 'bracket', 'shrine', 'roof', 'vase', 'sakaki', 'rope', 'shide', 'dish'];
        case 'ristra': return ['hook', 'string', 'core', 'chile'];
        case 'skull': return ['skull', 'horn', 'eye', 'nose'];
        case 'snowshoes': return s.gear === 'skis' ? ['rack', 'ski', 'binding'] : ['frame', 'lacing', 'peg', 'bar'];
        case 'surfboard': return ['bracket', 'board', 'fin', 'stringer'];
        case 'masks': return ['plaque', 'mask', 'eye', 'trim', 'plume'];
        case 'uchiwa': return s.fan === 'sensu' ? ['paper', 'rib', 'guard', 'rivet'] : ['paddle', 'rim', 'handle', 'motif'];
        case 'noren': return ['rod', 'bracket', 'panel', 'crest'];
        default: return ['plate', 'body', 'panel', 'grille', 'outlet', 'louver', 'led'];
      }
    },
    build: (s, lod, m) => buildKit(s, lod, m),
  });

  // a convex hull, counter-clockwise ([[x, z]])
  function hull(P) {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-6) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-6) up.pop(); up.push(q); }
    // (points closer than 2 mm to the last kept one dropped: they would weld into open edges)
    return lo.slice(0, -1).concat(up.slice(0, -1)).filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.002).filter((q, i, a) => i < a.length - 1 || Math.hypot(q[0] - a[0][0], q[1] - a[0][1]) > 0.002);
  }

  function buildKit(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yb = D / 2;
    const WALLS = { as: { wall: true, sharp: true } }, WALL = { as: { wall: true } }, sharp = SHARP;
    const kDark = lin(0x1e1e20), kWhite = lin(0xf2f0ea), kFrame = lin(s.colors.frame), kWood = lin(s.colors.wood), kAcc = lin(s.colors.accent), kBrass = lin(0xb8923a), kPaper = lin(0xf0ece0);
    // a slab in the wall's plane: outline [[x, z]] (made counter-clockwise), from depth w0 to w1 off the wall
    const ccw = (o) => { let a = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? o.slice().reverse() : o; };
    // (outline points snapped just off the checker's 0.1 mm weld grid, as the kit's lathe does, so
    // float noise never splits one corner in two)
    const snap = (v) => (Math.round(v * 1e4) + 0.3) / 1e4;
    const wslab = (name, mat, outline, w0, w1, r, k, as = {}) => m.as(name, mat, () => F.slab(m, { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, (hi ? F.densify(ccw(outline), 0.2) : ccw(outline)).map(([u, v]) => [snap(u), snap(v)]), w0, w1, hi ? r : 0, k, { nE: hi ? 2 : 1, nT: 1 }), Object.assign({ joint: true }, as));
    // a closed tube along points [[x, z]] at depth wc off the wall; section: rd deep (along -y), rp across
    const loop = (name, mat, pts, wc, rd, rp, k, as = {}, o = {}) => m.as(name, mat, () => K.sweepPath(m, pts.map(([x, z]) => [snap(x), yb - wc, snap(z)]), K.circle(1, N(o.sides || 8, 4)).map(([a, b]) => [a * rd, b * rp]), k, [0, -1, 0], { closed: true, miter: !!o.miter, smooth: o.smooth !== false }), Object.assign({ joint: true }, as));
    const circ = (cx, cz, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
    // a disc facing out: center (x, z), its back at depth w0 off the wall, t thick
    const disc = (name, mat, x, z, w0, t, r, k, n = 16, as = {}) => lathe(name, mat, [x, yb - w0, z], [0, -1, 0], [[0, r], [t, r]], N(n, 8), k, { as });
    // four moldings round a rectangle (the bottom and top across, the sides between), t wide, d deep
    const frame4 = (name, mat, t, d, r, k) => {
      box(name + '.b', mat, x0, x1, yb - d, yb, 0, t, r, k, WALL);
      box(name + '.t', mat, x0, x1, yb - d, yb, H - t, H, r, k, WALL);
      box(name + '.l', mat, x0, x0 + t, yb - d, yb, t, H - t, 0, k, WALLS);
      box(name + '.r', mat, x1 - t, x1, yb - d, yb, t, H - t, 0, k, WALLS);
    };
    const probes = [{ name: 'height', size: 'h', value: H, range: dimOf(s, 'h') }];
    const done = (o = {}) => Object.assign({ wall: true, mount: 'wall', probes, clearance: { front: 0, back: 0, side: 0 } }, o);

    switch (s.kind) {
      case 'mirror': {
        // a framed mirror: rectangular in four moldings; round or arched in a tube of frame round the pane
        const t = { gilt: 0.07, wood: 0.05, black: 0.03, chrome: 0.016, rattan: 0.06 }[s.frame] || 0.05;
        const mat = { gilt: 'brass', wood: 'oak', black: 'powder', chrome: 'chrome', rattan: 'rattan' }[s.frame] || 'oak';
        const kG = lin(0xd8dce0);
        if (s.shape === 'rect') {
          if (!hi) { box('frame', mat, x0, x1, yb - D, yb, 0, H, 0, kFrame, WALLS); break; }
          frame4('frame', mat, t, D, s.frame === 'gilt' ? 0.01 : 0.004, kFrame);
          box('pane', 'mirror', x0 + t, x1 - t, yb - 0.008, yb, t, H - t, 0, kG, WALLS);
          if (s.frame === 'gilt') {
            // a bead round the opening, on the frame's face
            const yB = yb - D - 0.002, a = x0 + t - 0.006, b = x1 - t + 0.006, c = t - 0.006, e = H - t + 0.006;
            for (const [p, q, i] of [[[a, c], [b, c], 0], [[a, e], [b, e], 1], [[a, c], [a, e], 2], [[b, c], [b, e], 3]]) rod('frame.bead.' + i, 'brass', [p[0], yB + 0.004, p[1]], [q[0], yB + 0.004, q[1]], 0.006, kFrame, { n: 8 });
          }
          break;
        }
        // round (h = w) or arched (a semicircle over straight sides): the tube's center line t/2 in
        let line;
        if (s.shape === 'round') line = circ(0, H / 2, W / 2 - t / 2, N(40, 12));
        else {
          const rr = W / 2 - t / 2, cz = H - W / 2, n = N(20, 6);
          line = [[-rr, t / 2], [rr, t / 2], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [rr * Math.cos(a), cz + rr * Math.sin(a)]; })];
          line = line.filter((p, i) => i === 0 || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-4);
        }
        loop('frame', mat, line, D / 2, D / 2, t / 2, kFrame, { wall: true }, { sides: 10, miter: s.shape === 'arch' });
        // the pane: the frame's line pulled 8 mm past the tube's inner edge
        const cz0 = s.shape === 'round' ? H / 2 : H - W / 2;
        const inset = (p) => {
          if (s.shape === 'round') { const a = Math.atan2(p[1] - cz0, p[0]), r = W / 2 - t + 0.008; return [r * Math.cos(a), cz0 + r * Math.sin(a)]; }
          const k = t / 2 - 0.008;
          if (p[1] <= cz0 + 1e-6) return [p[0] - Math.sign(p[0]) * k, p[1] < t ? p[1] + k : p[1]];
          const a = Math.atan2(p[1] - cz0, p[0]);
          return [p[0] - k * Math.cos(a), p[1] - k * Math.sin(a)];
        };
        wslab('pane', 'mirror', hull(line.map(inset)), 0, 0.008, 0, kG, { wall: true, sharp: true });
        break;
      }
      case 'shelf': {
        // a shelf board (floating on a hidden cleat, or on two brackets) and a row of knick-knacks
        const br = s.bracket !== 'floating', zb = br ? 0.13 : 0, t = 0.038, zT = zb + t, top = H - zT;
        box('board', s.bracket === 'iron' || !br ? 'oak' : 'pine', x0, x1, yb - D, yb, zb, zT, N(0.004, 0), kWood, WALL);
        if (br) for (const [x, i] of [[x0 + 0.12, 0], [x1 - 0.12, 1]]) {
          const mt = s.bracket === 'iron' ? 'iron' : 'oak', k = s.bracket === 'iron' ? kDark : kWood, bt = s.bracket === 'iron' ? 0.012 : 0.022;
          box('bracket.' + i, mt, x - bt / 2, x + bt / 2, yb - bt, yb, 0, zb, N(0.002, 0), k, WALL);
          box('bracket.' + i + '.arm', mt, x - bt / 2, x + bt / 2, yb - D + 0.03, yb - bt, zb - bt, zb, N(0.002, 0), k);
          if (hi) rod('bracket.' + i + '.brace', mt, [x, yb - bt + 0.004, 0.02], [x, yb - D * 0.6, zb - bt + 0.004], s.bracket === 'iron' ? 0.005 : 0.009, k, { n: 6 });
        }
        // the row: each thing's width, depth and height, laid left to right
        const yc = yb - D / 2, row = [];
        let cur = x0 + 0.03 + R() * 0.04;
        const types = s.items === 'mixed' ? ['books', 'bottles', 'jars', 'figures', 'plants'] : [s.items];
        while (true) {
          const ty = pick(types, R);
          let it;
          if (ty === 'books') { const n = 3 + Math.floor(R() * 6), bs = []; let w = 0; for (let i = 0; i < n; i++) { const bw = 0.022 + R() * 0.02, bh = Math.min(top - 0.01, 0.15 + R() * 0.09), bd = Math.min(D - 0.04, 0.13 + R() * 0.07); const id = F.prints.pick('all', R()); bs.push({ w: bw, h: bh, d: bd, id, k: F.prints.color(id) }); w += bw; } it = { ty, w, books: bs }; }
          else if (ty === 'bottles') { const r = 0.03 + R() * 0.012; it = { ty, w: 2 * r, r, h: Math.min(top - 0.01, 0.22 + R() * 0.09), k: lin(pick([0x2a5a2a, 0x5a3a1a, 0xc8d8d0, 0x8a2a1a, 0x3a3a6a], R)) }; }
          else if (ty === 'jars') { const r = 0.04 + R() * 0.02; it = { ty, w: 2 * r, r, h: Math.min(top - 0.01, 0.1 + R() * 0.07), k: lin(pick([0xd8b870, 0xa84a2a, 0xe8e0c8, 0x6a8a3a], R)) }; }
          else if (ty === 'figures') { const r = 0.03 + R() * 0.02; it = { ty, w: 2 * r, r, h: Math.min(top - 0.01, 0.08 + R() * 0.07), sub: pick(['daruma', 'cat', 'trophy'], R) }; }
          else { const r = 0.045 + R() * 0.02; it = { ty: 'plants', w: 2 * (r + 0.015), r, h: Math.min(top - 0.01, 0.13 + R() * 0.09) }; }
          if (cur + it.w > x1 - 0.03) break;
          it.x = cur; row.push(it);
          cur += it.w + 0.03 + R() * 0.05;
        }
        if (!hi) {
          if (row.length) {
            const a = row[0].x, b = row[row.length - 1].x + row[row.length - 1].w, h = Math.max(...row.map((it) => it.h || Math.max(...it.books.map((q) => q.h))));
            const dd = Math.max(...row.map((it) => (it.books ? Math.max(...it.books.map((q) => q.d)) : 2 * (it.r + (it.ty === 'plants' ? 0.015 : 0)))));
            box('item', 'plastic', a, b, yc - dd / 2, yc + dd / 2, zT, zT + h, 0, kWood);
          }
          break;
        }
        row.forEach((it, i) => {
          const cx = it.x + it.w / 2, nm = 'item.' + i;
          if (it.ty === 'books') { let x = it.x; it.books.forEach((b, j) => { box(nm + '.' + j, 'paper', x, x + b.w, yc - b.d / 2, yc + b.d / 2, zT, zT + b.h, 0.002, b.k); if (hi) F.prints.spine(m, nm + '.' + j, b.id, x + 0.001, x + b.w - 0.001, zT + 0.001, zT + b.h - 0.001, yc - b.d / 2); x += b.w; }); }
          else if (it.ty === 'bottles') { const r = it.r, h = it.h; lathe(nm, 'glass', [cx, yc, zT], [0, 0, 1], [[0, r * 0.9], [0.004, r], [h * 0.62, r], [h * 0.74, r * 0.42], [h * 0.93, r * 0.32], [h - 0.012, r * 0.34]], 14, it.k); lathe(nm + '.cap', 'plastic', [cx, yc, zT + h - 0.014], [0, 0, 1], [[0, r * 0.38], [0.014, r * 0.38]], 10, kDark); }
          else if (it.ty === 'jars') { const r = it.r, h = it.h; lathe(nm, 'glass', [cx, yc, zT], [0, 0, 1], [[0, r * 0.9], [0.006, r], [h - 0.03, r], [h - 0.018, r * 0.86]], 16, it.k); lathe(nm + '.lid', 'aluminum', [cx, yc, zT + h - 0.022], [0, 0, 1], [[0, r * 0.9], [0.022, r * 0.9]], 16, lin(0xc8ccd0)); }
          else if (it.ty === 'figures') {
            const r = it.r, h = it.h;
            if (it.sub === 'daruma') lathe(nm, 'gloss', [cx, yc, zT], [0, 0, 1], [[0, r * 0.6], [h * 0.12, r * 0.92], [h * 0.4, r], [h * 0.75, r * 0.8], [h * 0.95, r * 0.4], [h, 0.004]], 14, lin(0xb82a22));
            else if (it.sub === 'cat') { lathe(nm, 'china', [cx, yc, zT], [0, 0, 1], [[0, r * 0.8], [h * 0.5, r * 0.8], [h * 0.6, r * 0.6]], 14, kWhite); lathe(nm + '.head', 'china', [cx, yc, zT + h * 0.56], [0, 0, 1], [[0, r * 0.5], [h * 0.12, r * 0.72], [h * 0.3, r * 0.7], [h * 0.44, r * 0.3]], 14, kWhite); }
            else lathe(nm, 'brass', [cx, yc, zT], [0, 0, 1], [[0, r], [0.02, r], [0.022, r * 0.3], [h * 0.55, r * 0.2], [h * 0.6, r * 0.7], [h, r * 0.95]], 14, kBrass);
          } else {
            const r = it.r, ph = Math.min(0.09, it.h * 0.45);
            lathe(nm, 'fiberglass', [cx, yc, zT], [0, 0, 1], [[0, r * 0.75], [ph, r]], 14, lin(pick([0xb8643a, 0xe8e4dc, 0x3a3a3c], R))); lathe(nm + '.leaf', 'felt', [cx, yc, zT + ph - 0.008], [0, 0, 1], [[0, 0.007], [(it.h - ph) * 0.55, 0.005]], 6, lin(0x4a5a2a));
            const kl = lin(pick([0x3a6a2a, 0x4a7a3a, 0x2a5a2e], R)), hl = it.h - ph + 0.006; m.as(nm + '.leaf', 'felt', () => F.leafmass(m, { c: [cx, yc, zT + ph - 0.006 + hl / 2], r: [r + 0.014, r + 0.014, hl / 2], k: kl, size: 0.034 + 0.01 * (i % 3), n: 40, floor: zT + ph - 0.006, seed: (s.colors.seed | 0) + i * 17 }), { solid: false, joint: true, sharp: true });
          }
        });
        break;
      }
      case 'hooks': {
        // a rail of hooks (out, then a tip up, a knob on it); coats and bags hung on some of them
        const zh = H - 0.05, n = Math.max(3, Math.round((W - 0.1) / 0.22)), step = (W - 0.16) / (n - 1), ct = D - 0.03, ycc = yb - 0.024 - ct / 2;
        box('rail', 'oak', x0, x1, yb - 0.022, yb, H - 0.1, H, N(0.004, 0), kWood, WALL);
        let reach = -Infinity;
        for (let i = 0; i < n; i++) {
          const x = x0 + 0.08 + i * step;
          rod('hook.' + i, 'iron', [x, yb - 0.02, zh], [x, yb - 0.075, zh], 0.006, kDark, { n: N(8, 4) });
          if (hi) { rod('hook.' + i + '.tip', 'iron', [x, yb - 0.075, zh - 0.004], [x, yb - 0.075, zh + 0.032], 0.006, kDark, { n: 8 }); lathe('hook.' + i + '.knob', 'iron', [x, yb - 0.075, zh + 0.03], [0, 0, 1], [[0, 0.009], [0.01, 0.009]], 8, kDark); }
          // what hangs here, if it clears the last thing hung
          const what = R() < 0.3 ? null : R() < 0.65 ? 'coat' : 'bag';
          if (!what) continue;
          const top = zh - 0.006;
          if (what === 'coat') {
            const sw = 0.4 + R() * 0.08, bw = sw * 1.05, len = Math.min(zh - 0.02, 0.75 + R() * 0.3);
            if (x - bw / 2 < Math.max(reach + 0.012, x0) || x + bw / 2 > x1) continue;
            reach = x + bw / 2;
            const k = lin(pick([0x2a3550, 0x5a3622, 0x6a6c70, 0x1e1e20, 0x8a3e26, 0x3a4a2a], R));
            const out = [[x - 0.06, top], [x + 0.06, top], [x + sw / 2, top - 0.06], [x + bw / 2, top - len], [x - bw / 2, top - len], [x - sw / 2, top - 0.06]];
            if (hi) { F.garments.drape(m, 'hook.' + i + '.coat', [x, yb - 0.0235, top + 0.004], [0, -1, 0], len > 0.9 ? 'coat' : ['jacket', 'hoodie', 'slicker'][i % 3], k, { len, hw: bw / 2, t: ct, seed: i + 3 }); continue; }
            wslab('hook.' + i + '.coat', 'fabric', out, 0.024, 0.024 + ct, Math.min(0.02, ct * 0.35), k);
            if (hi) for (let j = 0; j < 3; j++) lathe('hook.' + i + '.coat.button.' + j, 'plastic', [x, yb - 0.024 - ct + 0.002, top - 0.16 - j * 0.14], [0, -1, 0], [[0, 0.009], [0.006, 0.009]], 8, kDark);
          } else {
            const bw = 0.28 + R() * 0.08, bh = 0.3 + R() * 0.08, bt = Math.min(ct, 0.08), zt = top - 0.18;
            if (x - bw / 2 < Math.max(reach + 0.012, x0) || x + bw / 2 > x1 || zt - bh < 0.02) continue;
            reach = x + bw / 2;
            const k = lin(pick([0xb88a30, 0x6e2a20, 0x2a9a96, 0xe6dcc4, 0x5a6034], R));
            box('hook.' + i + '.bag', 'leather', x - bw / 2, x + bw / 2, ycc - bt / 2, ycc + bt / 2, zt - bh, zt, N(0.012, 0), k);
            for (const sx of [-1, 1]) rod('hook.' + i + '.strap.' + (sx > 0 ? 1 : 0), 'leather', [x + sx * 0.08, ycc, zt - 0.006], [x + sx * 0.008, yb - 0.05, zh - 0.004], 0.006, k, { n: 6 });
          }
        }
        break;
      }
      case 'board': {
        // a cork board with notes pinned to it, or a chalkboard with its specials and a chalk tray
        const t = 0.04, cork = s.board === 'cork';
        if (!hi) { box('frame', 'oak', x0, x1, cork ? yb - D : yb - D - 0.03, yb, 0, H, 0, kWood, WALLS); break; }
        frame4('frame', 'oak', t, D, 0.004, cork ? kWood : lin(0x6a4a2a));
        const pd = 0.012;
        box('panel', cork ? 'cork' : 'plastic', x0 + t, x1 - t, yb - pd, yb, t, H - t, 0, cork ? lin(0xb8875a) : lin(0x1e2a24), WALLS);
        const py = yb - pd;
        if (cork) {
          // notes in cells (never overlapping), a pin through each
          const nx = Math.max(2, Math.floor((W - 2 * t) / 0.16)), nz = Math.max(2, Math.floor((H - 2 * t) / 0.16)), cw = (W - 2 * t) / nx, ch = (H - 2 * t) / nz;
          for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
            if (R() < 0.3) continue;
            const nw = cw * (0.6 + R() * 0.3), nh = ch * (0.6 + R() * 0.3), a = x0 + t + 0.005 + i * cw + (cw - nw - 0.01) * R(), z = t + 0.005 + j * ch + (ch - nh - 0.01) * R();
            box('note.' + i + '.' + j, 'paper', a, a + nw, py - 0.003, py + 0.001, z, z + nh, 0, lin(pick([0xf4f0e0, 0xf8e878, 0xa8d8f0, 0xf8c8d8, 0xe8f0c8], R)), sharp);
            { // (a word or two in marker, or a few lines of small print)
              const Q = (i * 7 + j * 3 + Math.abs(s.colors.seed | 0)) % 11, kI = lin([0x2a3a6a, 0xa83028, 0x2a2c30][Q % 3]), mk = (e, f, g, h, k = lin(0x7a7e88)) => box('note.text', 'paper', e, f, py - 0.0056, py - 0.0026, g, h, 0, k, sharp), zt = z + nh - 0.03;
              if (Q % 3 === 1) { const T9 = [['MILK', 'EGGS'], ['CALL', 'MOM'], ['RENT', 'DUE'], ['GYM', '6 PM'], ['BAND', 'FRI'], ['PAY', 'GAS']][(Q >> 1) % 6]; T9.forEach((t, q) => { const h9 = Math.min(0.022, (nh - 0.045) / 2.7), zz = zt - h9 * (0.4 + q * 1.4); F.words(m, 'note.text', 'paper', t, a + nw / 2, zz - h9 / 2, h9, py - 0.0056, py - 0.0026, kI, { wide: nw - 0.018 }); }); }
              else { const nl = Math.min(4, Math.max(1, Math.floor((nh - 0.04) / 0.011))); mk(a + 0.01, a + nw * 0.6, zt - 0.0024, zt + 0.0024, kI); for (let q = 1; q < nl; q++) mk(a + 0.01, a + nw - 0.01 - ((q * 5 + Q) % 3) * nw * 0.12, zt - q * 0.011 - 0.0014, zt - q * 0.011 + 0.0014); }
            }
            lathe('note.' + i + '.' + j + '.pin', 'plastic', [a + nw / 2, py - 0.001, z + nh - 0.015], [0, -1, 0], [[0, 0.006], [0.008, 0.006], [0.01, 0.004]], 8, lin(pick([0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a], R)));
          }
        } else {
          // the header and lines of dishes and prices in chalk; the tray along the bottom with a stick
          const kC = lin(0xe8e8e0), kY = lin(0xe8c860);
          box('chalk.header', 'plastic', x0 + t + 0.06, x1 - t - 0.06, py - 0.003, py + 0.001, H - t - 0.09, H - t - 0.05, 0, kY, sharp);
          const rows = Math.max(2, Math.floor((H - 2 * t - 0.18) / 0.06));
          for (let r = 0; r < rows; r++) {
            const z = H - t - 0.15 - r * 0.06, len = (W - 2 * t - 0.2) * (0.4 + R() * 0.35);
            box('chalk.line.' + r, 'plastic', x0 + t + 0.05, x0 + t + 0.05 + len, py - 0.003, py + 0.001, z, z + 0.016, 0, kC, sharp);
            box('chalk.price.' + r, 'plastic', x1 - t - 0.11, x1 - t - 0.05, py - 0.003, py + 0.001, z, z + 0.016, 0, kC, sharp);
          }
          box('chalk.tray', 'oak', x0 + t, x1 - t, yb - D - 0.03, yb - D + 0.002, t - 0.012, t, 0.003, lin(0x6a4a2a));
          rod('chalk.stick', 'plastic', [x0 + t + 0.1, yb - D - 0.012, t + 0.005], [x0 + t + 0.17, yb - D - 0.012, t + 0.005], 0.005, kC, { n: 6 });
        }
        break;
      }
      case 'pennants': {
        // felt pennants in a row, each a triangle drooping to its tip, a sleeve down its staff edge,
        // blocks of lettering along it (shapes, never words)
        const lp = Math.min(0.5, 0.3 + R() * 0.15), n = Math.max(1, Math.floor((W + 0.03) / (lp + 0.03))), gap = (W - n * lp) / Math.max(1, n), hb = H * 0.6;
        if (!hi) { box('pennant', 'felt', x0 + gap / 2, x0 + gap / 2 + n * lp + (n - 1) * gap, yb - 0.008, yb, 0, H, 0, kAcc, WALLS); break; }
        const tw = 0.004;
        for (let i = 0; i < n; i++) {
          const a = x0 + gap / 2 + i * (lp + gap), k = lin(pick([0x1e3a8a, 0xb82a22, 0x2a6a3a, 0x5a1e6a, 0xe88a1e, 0x1e1e20, 0x8a1e2a], R)), zt = H, zb = H - hb, ztip = 0.012;
          wslab('pennant.' + i, 'felt', [[a, zb], [a + lp, ztip], [a, zt]], 0, tw, 0, k, { wall: true, sharp: true });
          box('sleeve.' + i, 'felt', a - 0.004, a + 0.018, yb - tw - 0.004, yb - 0.002, zb - 0.004, zt, 0, kWhite, sharp);
          // (a star by the staff, chevrons away to the tip, a hem along both edges: a club's felt, no words)
          const zm = zt - hb / 2, half = (x) => (hb / 2) * (1 - (x - a) / lp), mid = (x) => zm + (ztip - zm) * ((x - a) / lp), k2 = lin(pick([0xf2efe4, 0xe8c040, 0xf2efe4], R));
          const flat = (pts, c) => m.as('letter.' + i, 'felt', () => { const y = yb - tw - 0.0013, n0 = [0, -1, 0], w = pts.map(([p, q]) => [p, y, q]); for (let j = 0; j < w.length; j++) { const p = w[j], q = w[(j + 1) % w.length], cr = (p[0] - c[0]) * (q[2] - c[1]) - (p[2] - c[1]) * (q[0] - c[0]); if (cr > 0) m.triUV([c[0], y, c[1]], p, q, n0, k2, n0, n0, n0, [0, 0], [0.1, 0], [0, 0.1]); else m.triUV([c[0], y, c[1]], q, p, n0, k2, n0, n0, n0, [0, 0], [0.1, 0], [0, 0.1]); } }, { solid: false, joint: true, sharp: true });
          const sx0 = a + 0.03 + lp * 0.12, sr = half(sx0) * 0.62; flat(Array.from({ length: 10 }, (_, j) => { const t = Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? sr * 0.42 : sr; return [sx0 + Math.cos(t) * r, mid(sx0) + Math.sin(t) * r]; }), [sx0, mid(sx0)]);
          for (let j = 0; j < 3; j++) { const x = a + lp * (0.42 + j * 0.13), hh = half(x) * 0.62, w = lp * 0.045, d = hh * 0.5; for (const g of [-1, 1]) { const q = [[x + d, mid(x)], [x + d + w, mid(x)], [x + w, mid(x) + g * hh], [x, mid(x) + g * hh]]; flat(q, [x + d * 0.5 + w / 2, mid(x) + g * hh * 0.5]); } }
        }
        break;
      }
      case 'plates': {
        // license plates in a grid, or enamel signs side by side
        const pd = 0.004;
        if (s.plate === 'license') {
          const pw = 0.305, ph = 0.152, g = 0.02, nx = Math.max(1, Math.floor((W + g) / (pw + g))), nz = Math.max(1, Math.floor((H + g) / (ph + g))), ox = (W - (nx * pw + (nx - 1) * g)) / 2, oz = (H - (nz * ph + (nz - 1) * g)) / 2;
          if (!hi) { box('plate', 'aluminum', x0 + ox, x1 - ox, yb - pd - 0.003, yb, oz, H - oz, 0, kWhite, WALLS); break; }
          for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
            const a = x0 + ox + i * (pw + g), z = oz + j * (ph + g), nm = 'plate.' + i + '.' + j;
            const bg = pick([0xf2f0ea, 0xf8e8a0, 0xd8e8f8, 0xf0d8c0, 0x2a3a6a, 0xe8f0e0], R), dark = bg === 0x2a3a6a;
            box(nm, 'aluminum', a, a + pw, yb - pd, yb, z, z + ph, 0.006, lin(bg), WALL);
            box('char.' + i + '.' + j + '.band', 'paper', a + 0.02, a + pw - 0.02, yb - pd - 0.003, yb - pd + 0.001, z + ph - 0.03, z + ph - 0.014, 0, lin(pick([0xb82a22, 0x1e3a8a, 0x2a6a3a], R)), sharp);
            const kc = dark ? kWhite : lin(pick([0x1e3a8a, 0x1e1e20, 0x8a1e22, 0x2a5a2a], R));
            for (let c = 0; c < 6; c++) { const cx = a + 0.04 + c * 0.04 + (c > 2 ? 0.012 : 0); box('char.' + i + '.' + j + '.' + c, 'aluminum', cx, cx + 0.026, yb - pd - 0.003, yb - pd + 0.001, z + 0.035, z + 0.1, 0, kc, sharp); }
            for (const bx of [a + 0.05, a + pw - 0.05]) lathe('bolt.' + i + '.' + j + '.' + (bx > a + 0.1 ? 1 : 0), 'chrome', [bx, yb - pd + 0.002, z + ph - 0.009], [0, -1, 0], [[0, 0.006], [0.005, 0.005]], 8, lin(0xd8dadc));
          }
        } else {
          // one to three signs across, each its own size, centered in its share of the width
          const n = W > 1.0 ? 3 : W > 0.7 ? 2 : 1, cw = W / n;
          const signs = Array.from({ length: n }, (_, i) => { const sw = cw * (0.72 + R() * 0.2), sh = H * (0.6 + R() * 0.4), a = x0 + i * cw + (cw - sw) / 2; return { a, sw, sh, z: (H - sh) / 2 }; });
          if (!hi) { const lo = Math.min(...signs.map((q) => q.z)), up = Math.max(...signs.map((q) => q.z + q.sh)); box('plate', 'gloss', signs[0].a, signs[n - 1].a + signs[n - 1].sw, yb - pd - 0.003, yb, lo, up, 0, kAcc, WALLS); break; }
          signs.forEach((q, i) => {
            const bg = lin(pick([0x1e3a8a, 0xb82a22, 0x2a6a3a, 0xe8c860, 0x1e1e20, 0xf2f0ea], R));
            box('plate.' + i, 'gloss', q.a, q.a + q.sw, yb - pd, yb, q.z, q.z + q.sh, 0.008, bg, WALL);
            const kp9 = pick([0xf2f0ea, 0xe8c860, 0x1e1e20, 0xc83a32], R);
            box('panel.' + i, 'gloss', q.a + 0.022, q.a + q.sw - 0.022, yb - pd - 0.003, yb - pd + 0.001, q.z + 0.022, q.z + q.sh - 0.022, 0, lin(kp9), sharp);
            // marks: a word or two, a little picture under
            const ki = kp9 === 0x1e1e20 || kp9 === 0xc83a32 ? (bg[0] + bg[1] + bg[2] > 1 ? bg : lin(0xf2f0ea)) : bg[0] + bg[1] + bg[2] > 1 ? lin(0x1e2a4a) : bg, [t1, t2] = [['ICE', 'COLD'], ['FRESH', 'EGGS'], ['HOT', 'COFFEE'], ['LIVE', 'BAIT'], ['HOME', 'COOKING'], ['COLD', 'MILK'], ['FAMILY', 'GARAGE'], ['SWEET', 'CORN']][((s.colors.seed | 0) + i * 3) % 8];
            [t1, t2].forEach((t, j) => F.words(m, 'mark.' + i + '.words', 'gloss', t, q.a + q.sw / 2, q.z + q.sh * (j ? 0.5 : 0.7), q.sh * 0.15, yb - pd - 0.0062, yb - pd - 0.0024, ki, { wide: q.sw - 0.09 }));
            F.motif(m, 'mark.' + i + '.disc', 'gloss', { o: [q.a + q.sw / 2, yb - pd - 0.003, q.z + q.sh * 0.27], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, [1, 2, 5, 1][(i + (s.colors.seed | 0)) % 4], Math.min(q.sw, q.sh) * 0.14, ki, lin(kp9 === 0xe8c860 ? 0xf2f0ea : 0xe8c860), -0.0005, 0.0032);
          });
        }
        break;
      }
      case 'calendar': {
        // a calendar on a nail: the binding strip, the sheet, a picture over a grid of dates
        if (!hi) { box('sheet', 'paper', x0, x1, yb - 0.008, yb, 0, H, 0, kPaper, WALLS); box('nail', 'iron', -0.01, 0.01, yb - D, yb - 0.008, H - 0.025, H - 0.005, 0, kDark); break; }
        box('sheet', 'paper', x0 + 0.004, x1 - 0.004, yb - 0.006, yb, 0, H - 0.02, 0, kPaper, WALLS);
        box('binding', 'aluminum', x0, x1, yb - 0.009, yb - 0.003, H - 0.03, H, 0.002, lin(0xb8bcc0));
        rod('nail', 'iron', [0, yb - 0.008, H - 0.015], [0, yb - D + 0.004, H - 0.015], 0.0025, kDark, { n: 6 });
        lathe('nail.head', 'iron', [0, yb - D + 0.004, H - 0.015], [0, -1, 0], [[0, 0.005], [0.004, 0.005]], 8, kDark);
        const pz0 = H * 0.5, zp = yb - 0.006;
        box('picture', 'paper', x0 + 0.02, x1 - 0.02, zp - 0.003, zp + 0.001, pz0, H - 0.05, 0, lin(pick([0x6a8aa8, 0x8aa86a, 0xc8a070, 0xd87a5a, 0x5a7a9a], R)), sharp);
        F.screens.put(m, 'picture.show', 'art', [0, 1, 2, 3, 4, 5, 11, 13][(s.colors.seed | 0) % 8], x0 + 0.021, x1 - 0.021, pz0 + 0.001, H - 0.051, zp - 0.003, -1, { fit: true });
        { const t = ['JANUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'OCTOBER'][((s.colors.seed | 0) >> 3) % 8], w9 = Math.min(W - 0.06, F.wordsWide(t, 0.034)); F.words(m, 'date.month', 'gloss', t, x0 + 0.03 + w9 / 2, pz0 - 0.052, 0.034, zp - 0.0036, zp + 0.0004, kAcc, { wide: w9 }); }
        const cw = (W - 0.06) / 7, rh = (pz0 - 0.08) / 5;
        for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
          if ((r === 0 && c < 2) || (r === 4 && c > 4)) continue;
          const a = x0 + 0.03 + c * cw + cw * 0.25, z = 0.02 + (4 - r) * rh + rh * 0.25;
          box('date.' + r + '.' + c, 'paper', a, a + cw * 0.5, zp - 0.003, zp + 0.001, z, z + Math.max(0.006, rh * 0.5), 0, c === 0 ? lin(0xc83a32) : kDark, sharp);
        }
        break;
      }
      case 'kamidana': {
        // the god-shelf: a hinoki board on two brackets, the miniature shrine (base, body with its
        // doors, a gabled roof), sakaki in vases either side, offering dishes, the shimenawa rope with
        // its zigzag paper along the front edge
        const zb = 0.1, t = 0.03, zT = zb + t, kH = lin(0xe8cf9e), kHd = lin(0xc8a878);
        box('board', 'hinoki', x0, x1, yb - D, yb, zb, zT, N(0.003, 0), kH, WALL);
        for (const [x, i] of [[x0 + 0.1, 0], [x1 - 0.1, 1]]) {
          box('bracket.' + i, 'hinoki', x - 0.012, x + 0.012, yb - 0.02, yb, 0, zb, N(0.003, 0), kHd, WALL);
          box('bracket.' + i + '.arm', 'hinoki', x - 0.012, x + 0.012, yb - D + 0.04, yb - 0.02, zb - 0.025, zb, N(0.003, 0), kHd);
        }
        const sw = Math.min(0.34, W * 0.45), sd = D * 0.55, ys1 = yb - 0.025, ys0 = ys1 - sd, room = H - zT;
        const bz1 = zT + 0.03, bh = room * 0.5, rz0 = bz1 + bh;
        box('shrine.base', 'hinoki', -sw / 2 - 0.02, sw / 2 + 0.02, ys0 - 0.015, ys1, zT, bz1, N(0.003, 0), kHd);
        box('shrine', 'hinoki', -sw / 2, sw / 2, ys0, ys1 - 0.01, bz1, rz0, N(0.003, 0), kH);
        T.prism('roof', 'hinoki', [[ys0 - 0.03, rz0], [ys1, rz0], [(ys0 - 0.03 + ys1) / 2, H]], -sw / 2 - 0.035, sw / 2 + 0.035, 0.004, lin(0x8a6a4a), { axis: 'x' });
        if (hi) {
          for (let i = 0; i < 3; i++) { const dw = sw / 3 - 0.02, a = -sw / 2 + 0.01 + i * (sw / 3); box('shrine.door.' + i, 'hinoki', a, a + dw, ys0 - 0.004, ys0 + 0.002, bz1 + 0.015, rz0 - 0.015, 0, i === 1 ? lin(0x6a4a2a) : kHd, sharp); }
          box('shrine.step', 'hinoki', -sw / 4, sw / 4, ys0 - 0.04, ys0 - 0.015, zT, zT + 0.015, 0.002, kHd);
          // the offering dishes in front
          for (let i = 0; i < 3; i++) lathe('dish.' + i, 'china', [(i - 1) * 0.07, ys0 - 0.07, zT], [0, 0, 1], [[0, 0.018], [0.012, 0.022], [0.02, 0.03]], 12, kWhite);
        } else box('dish', 'china', -0.1, 0.1, ys0 - 0.1, ys0 - 0.04, zT, zT + 0.02, 0, kWhite);
        // the sakaki, a vase each side with a spray of leaves
        for (const sx of [-1, 1]) {
          const x = sx * (sw / 2 + 0.08), y = (ys0 + ys1) / 2, vh = Math.min(0.12, room * 0.3), fh = Math.min(room - vh - 0.01, 0.16);
          lathe('vase.' + (sx > 0 ? 1 : 0), 'china', [x, y, zT], [0, 0, 1], [[0, 0.022], [vh * 0.5, 0.032], [vh * 0.85, 0.018], [vh, 0.024]], 12, kWhite);
          lathe('sakaki.' + (sx > 0 ? 1 : 0), 'fabric', [x, y, zT + vh - 0.008], [0, 0, 1], [[0, 0.015], [fh * 0.35, 0.055], [fh * 0.75, 0.045], [fh, 0.01]], 10, lin(0x2a5a2a));
        }
        // the rope along the front edge, the paper hanging from it
        const yr = yb - D - 0.008, zr = zb + 0.012;
        rod('rope', 'fabric', [x0 + 0.04, yr, zr], [x1 - 0.04, yr, zr], 0.012, lin(0xd8c8a0), { n: N(8, 4) });
        if (hi) for (let i = 0; i < 4; i++) {
          const x = x0 + 0.04 + ((i + 0.5) * (W - 0.08)) / 4;
          for (let j = 0; j < 3; j++) box('shide.' + i + '.' + j, 'paper', x - 0.012 + (j % 2) * 0.014, x + 0.006 + (j % 2) * 0.014, yr - 0.002 + (j % 2) * 0.002, yr + 0.002 + (j % 2) * 0.002, zr - 0.01 - (j + 1) * 0.03, zr - 0.005 - j * 0.03, 0, kWhite, sharp);
        }
        break;
      }
      case 'ristra': {
        // a hook on the wall, a string down, red chiles bunched round a core
        const rc = 0.022, cx = 0, cy = yb - D / 2, zc1 = H - 0.12, zc0 = 0.07;
        box('hook', 'iron', -0.012, 0.012, yb - 0.03, yb, H - 0.024, H, N(0.003, 0), kDark, WALL);
        rod('string', 'fabric', [0, yb - 0.026, H - 0.012], [cx, cy, hi ? zc1 - 0.01 : zc1 + 0.012], 0.003, lin(0xd8c8a0), { n: 6 });
        const reach = Math.min(W, D) / 2 - rc - 0.012;
        // the chiles in rings up the core, each pointing out and down
        const rings = Math.floor((zc1 - zc0) / 0.035), per = 6, ch = [];
        for (let i = 0; i < rings; i++) for (let j = 0; j < per; j++) {
          const a = ((j + (i % 2) * 0.5) / per) * Math.PI * 2 + R() * 0.3, z = zc0 + 0.01 + i * 0.035, L = (reach / Math.cos(Math.atan(0.9))) * (0.85 + R() * 0.15);
          ch.push({ a, z, L, k: lin(pick([0xb8221a, 0xa81e18, 0xc82a1e, 0x8a1a14], R)) });
        }
        if (!hi) {
          const zl = Math.min(...ch.map((c) => c.z - c.L * 0.67 - 0.004));
          lathe('core', 'fabric', [cx, cy, zl], [0, 0, 1], [[0, rc + reach + 0.008], [zc1 + 0.02 - zl, rc + reach + 0.008]], 8, lin(0xa8221a));
          break;
        }
        lathe('core', 'fabric', [cx, cy, zc0 - 0.02], [0, 0, 1], [[0, 0.01], [0.02, rc], [zc1 - zc0, rc], [zc1 - zc0 + 0.02, 0.01]], 10, lin(0x6a2a1a));
        for (const c of ch) lathe('chile', 'gloss', [cx + Math.cos(c.a) * (rc - 0.006), cy + Math.sin(c.a) * (rc - 0.006), c.z], [Math.cos(c.a), Math.sin(c.a), -0.9], [[0, 0.006], [c.L * 0.3, 0.011], [c.L, 0.002]], 6, c.k);
        break;
      }
      case 'skull': {
        // a steer's skull: the cranium tapering down to the muzzle, eye sockets, nose holes, the horns
        // sweeping out and up
        const rm = D / 2 - 0.012, cy = yb - rm, zt = H - 0.1, Lc = zt;
        const prof = [[0, rm * 0.55], [Lc * 0.08, rm * 0.95], [Lc * 0.25, rm], [Lc * 0.5, rm * 0.7], [Lc * 0.8, rm * 0.52], [Lc * 0.96, rm * 0.42], [Lc, rm * 0.2]];
        lathe('skull', 'china', [0, cy, zt], [0, 0, -1], prof, N(14, 6), lin(0xe8dcc0), { as: { wall: true } });
        const rAt = (z) => { const u = zt - z; for (let i = 1; i < prof.length; i++) if (u <= prof[i][0]) { const f = (u - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]); return prof[i - 1][1] + f * (prof[i][1] - prof[i - 1][1]); } return prof[prof.length - 1][1]; };
        // the horns: from the top of the head out level, then up at the tips
        const kH = lin(0xd8c8a0), hz = zt - Lc * 0.08, hs = W / 2 - 0.02;
        for (const sx of [-1, 1]) {
          const n = N(9, 4), hx = hi ? rAt(hz) * 0.9 : rm - 0.01;
          const pts = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [sx * (hx + (hs - hx) * t), cy - 0.03 * Math.sin(t * Math.PI), hz + 0.01 * t + ((H - 0.015 - hz - 0.01) * Math.max(0, t - 0.6)) / 0.4]; });
          m.as('horn.' + (sx > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, pts, K.circle(0.02, N(8, 4)), kH, [0, -1, 0], { scale: (i, nn) => 1 - 0.7 * (i / (nn - 1)) }), { joint: true });
        }
        if (hi) {
          const ze = zt - Lc * 0.3, re = rAt(ze);
          for (const sx of [-1, 1]) { const ex = sx * re * 0.55, ey = cy - Math.sqrt(Math.max(0, re * re - ex * ex)); lathe('eye.' + (sx > 0 ? 1 : 0), 'gloss', [ex, ey + 0.008, ze], [sx * 0.5, -1, 0], [[0, 0.02], [0.012, 0.018]], 10, kDark); }
          const zn = Lc * 0.12, rn = rAt(zn);
          for (const sx of [-1, 1]) { const ex = sx * rn * 0.35, ey = cy - Math.sqrt(Math.max(0, rn * rn - ex * ex)); lathe('nose.' + (sx > 0 ? 1 : 0), 'gloss', [ex, ey + 0.006, zn], [0, -1, 0], [[0, 0.01], [0.009, 0.008]], 8, kDark); }
        }
        break;
      }
      case 'snowshoes': {
        if (s.gear === 'skis') {
          // two skis stood up on a rack bar, their tips curling out at the top, bindings
          const sw = (W - 0.05) / 2, st = 0.014, curl = D - 0.045, yr = yb - 0.03;
          box('rack', 'oak', x0, x1, yr, yb, H * 0.55, H * 0.55 + 0.06, N(0.004, 0), kWood, WALL);
          box('rack.foot', 'oak', x0, x1, yr, yb, 0, 0.04, N(0.004, 0), kWood, WALL);
          for (const [sx, i] of [[-1, 0], [1, 1]]) {
            const cx = sx * (sw / 2 + 0.008), k = lin(pick([0xc83a32, 0x2f5fa8, 0xe3a91c, 0x1e1e20, 0xe8e4dc], R)), n = 6;
            if (!hi) { box('ski.' + i, 'gloss', cx - sw / 2, cx + sw / 2, yr - st - curl, yr, 0.002, H, 0, k); continue; }
            const path = [[cx, yr - st / 2, 0.002], [cx, yr - st / 2, H * 0.5], [cx, yr - st / 2, H - 0.16], ...Array.from({ length: n }, (_, j) => { const a = ((j + 1) / n) * (Math.PI / 2); return [cx, yr - st / 2 - curl * (1 - Math.cos(a)), H - 0.16 + 0.155 * Math.sin(a)]; })];
            m.as('ski.' + i, 'gloss', () => K.sweepPath(m, path, K.rrect(sw / 2, st / 2, 0, 0), k, [1, 0, 0], { smooth: true }), { joint: true });
            box('binding.' + i, 'plastic', cx - sw / 2 + 0.008, cx + sw / 2 - 0.008, yr - st - 0.04, yr - st + 0.002, H * 0.3, H * 0.3 + 0.12, 0.006, kDark);
            box('binding.' + i + '.heel', 'plastic', cx - sw / 2 + 0.012, cx + sw / 2 - 0.012, yr - st - 0.03, yr - st + 0.002, H * 0.3 - 0.2, H * 0.3 - 0.13, 0.006, kDark);
          }
          break;
        }
        // crossed snowshoes: two teardrop frames laced across, hung on one peg through both; the tilt
        // from upright found so the pair spans the width
        const bw = 0.26;
        let lo = 0.05, up = 0.7;
        for (let i = 0; i < 30; i++) { const a = (lo + up) / 2, Lx = (H - bw * Math.sin(a)) / Math.cos(a); if (Lx * Math.sin(a) + bw * Math.cos(a) > W) up = a; else lo = a; }
        const ang = lo, L = (H - bw * Math.sin(ang)) / Math.cos(ang), rt = (D - 0.012) / 4, cz = H / 2;
        // the outline: an ellipse at the nose end, tapering to the tail
        const shoe = (n) => { const P = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; P.push([0.12 * L + 0.38 * L * Math.cos(a), (bw / 2) * Math.sin(a)]); } P.push([-L / 2, 0]); return hull(P); };
        // (the long axis tilted a from upright: along (sin a, cos a); across along (cos a, -sin a))
        const place = (P, a) => P.map(([u, v]) => [u * Math.sin(a) + v * Math.cos(a), cz + u * Math.cos(a) - v * Math.sin(a)]);
        const kF = lin(0x8a6a3a), kL = lin(0x5a3a22);
        [[ang, 0], [-ang, 1]].forEach(([a, i]) => {
          const out = place(shoe(N(24, 10)), a), wc = rt + i * 2 * rt;
          if (!hi) { wslab('frame.' + i, 'oak', out, wc - rt, wc + rt, 0, kF, { wall: i === 0 }); return; }
          loop('frame.' + i, 'oak', out, wc, rt, rt * 0.9, kF, { wall: i === 0 }, { sides: 8 });
          // the lacing: the outline pulled in past the frame's inner edge
          const lac = out.map(([x, z]) => { const dz = z - cz, d = Math.hypot(x, dz) || 1, k = Math.min(rt * 0.6, d * 0.1); return [x - (x / d) * k, z - (dz / d) * k]; });
          wslab('lacing.' + i, 'rattan', lac, wc - 0.003, wc + 0.003, 0, kL);
          for (const f of [0.0, 0.25]) { const [p, q] = place([[f * L, -bw * 0.42], [f * L, bw * 0.42]], a); rod('bar.' + i + '.' + (f ? 1 : 0), 'oak', [p[0], yb - wc, p[1]], [q[0], yb - wc, q[1]], 0.007, kF, { n: 6 }); }
        });
        rod('peg', 'oak', [0, yb, cz], [0, yb - 4 * rt - 0.004, cz], 0.008, kDark, { n: N(8, 4), as: { wall: true } });
        if (hi) lathe('peg.cap', 'oak', [0, yb - 4 * rt - 0.004, cz], [0, -1, 0], [[0, 0.015], [0.008, 0.012]], 10, kDark);
        break;
      }
      case 'surfboard': {
        // a surfboard laid across the wall on two brackets, its deck to the wall, fins and stringer out
        const tb = 0.065, yd = yb - 0.025, ybot = yd - tb, ub = 0.55;
        const f = (u) => (u >= 0 ? Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.5) : Math.max(Math.pow(Math.max(0, 1 - Math.pow(-u, 3)), 0.6), -u > 0.97 ? 0.28 : 0));
        const hwid = (H - 0.03) / (1 + f(ub)), zc = f(ub) * hwid + 0.03, hl = W / 2 - 0.005;
        const pts = [], nU = N(28, 8);
        for (let i = 0; i <= nU; i++) { const u = -1 + (2 * i) / nU, v = f(u) * hwid; pts.push([u * hl, zc + v], [u * hl, zc - v]); }
        pts.push([-hl, zc + 0.28 * hwid], [-hl, zc - 0.28 * hwid]);
        wslab('board', 'fiberglass', hull(pts), 0.025, 0.025 + tb, 0.022, lin(pick([0xe8e4dc, 0x9ad0d8, 0xe8c860, 0xe88a5a, 0x5aa8c8], R)));
        for (const [sx, i] of [[-1, 0], [1, 1]]) {
          const x = sx * ub * hl, zr = zc - f(sx * ub) * hwid;
          box('bracket.' + i, 'powder', x - 0.02, x + 0.02, yb - 0.012, yb, zr - 0.08, zr + 0.06, N(0.003, 0), kDark, WALL);
          box('bracket.' + i + '.arm', 'powder', x - 0.02, x + 0.02, ybot - 0.012, yb - 0.012, zr - 0.03, zr, N(0.003, 0), kDark);
          box('bracket.' + i + '.lip', 'powder', x - 0.02, x + 0.02, ybot - 0.012, ybot - 0.002, zr, zr + 0.04, N(0.003, 0), kDark);
        }
        // fins near the tail: a center fin and two side fins (thin plates out from the bottom)
        const fin = (name, xf, zf, fl) => m.as(name, 'fiberglass', () => F.slab(m, { o: [0, 0, zf], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, ccw([[xf - fl * 0.55, ybot + 0.006], [xf + fl * 0.45, ybot + 0.006], [xf - fl * 0.6, ybot - fl * 0.9]]), -0.004, 0.004, 0, lin(0x1e1e20), { nE: 1, nT: 1 }), { joint: true, sharp: true });
        const xt = -hl * 0.82, fl = Math.min(0.12, D - 0.025 - tb - 0.012);
        fin('fin.0', xt, zc, fl);
        if (hi) {
          for (const sz of [-1, 1]) fin('fin.' + (sz > 0 ? 2 : 1), xt + 0.1, zc + sz * hwid * 0.6, fl * 0.8);
          box('stringer', 'fiberglass', -hl * 0.92, hl * 0.9, ybot - 0.002, ybot + 0.002, zc - 0.003, zc + 0.003, 0, lin(0x8a5a32), sharp);
        }
        break;
      }
      case 'masks': {
        // a plaque with masks across it, each with its eyes, a trim of beads round it, plumes fanned up
        const pt = 0.02;
        box('plaque', 'oak', x0, x1, yb - pt, yb, 0, H, N(0.006, 0), kWood, WALL);
        const n = W > 0.75 ? 3 : 2, cw = W / n, mw = Math.min(0.26, cw * 0.84), mh = mw * 0.48, zm = H * 0.42, mt = 0.012;
        for (let i = 0; i < n; i++) {
          const cx = x0 + cw * (i + 0.5), hk = pick([0x6a2a8a, 0x2a8a3a, 0xd8a82a, 0xb82a5a, 0x1e1e20, 0x2a5ab8], R), k = lin(hk), kT = lin(pick([0xd8a82a, 0xe8e8e0, 0x6a2a8a], R));
          if (!hi) { box('mask.' + i, 'gloss', cx - mw / 2, cx + mw / 2, yb - pt - mt, yb - pt, zm - mh / 2, H - 0.03, 0, k); continue; }
          // (a half mask pressed into a face's shape: domed, its brow swept up at the corners, arched over the nose; two
          // colors, almond eyes ringed in braid, a jewel between them, feathers curling up from behind)
          const hw = mw / 2, up2 = (a) => mh * (0.34 + 0.2 * a * a + 0.1 * Math.abs(Math.sin(a * 3.1))), lo = (a) => -mh * (0.5 * Math.pow(1 - Math.pow(Math.min(1, Math.abs(Math.abs(a) - 0.42) / 0.6), 2), 0.6) * (1 - Math.exp(-a * a * 60) * 0.62)) + mh * 0.12 * a * a, dm = Math.min(0.026, D - pt - 0.006);
          const at = (a, b, lift) => { const z0 = lo(a), z1 = up2(a), t = clampT(b), n = Math.exp(-a * a * 45); return [cx + a * hw, yb - pt - 0.001 - (dm * Math.pow(Math.max(0, 1 - a * a * a * a) * Math.max(0, 1 - Math.pow(2 * t - 1, 4)), 0.5) * (0.62 + 0.38 * n)) - lift, zm + z0 + (z1 - z0) * b]; };
          const two = R() < 0.6, k2 = two ? lin(pick([0xd8a82a, 0x6a2a8a, 0x2a8a3a, 0xf0ece0], R)) : k, name = 'mask.' + i;
          F.skin(m, name, 'gloss', 24, 8, (a, b) => at(2 * a - 1, b, 0), (a) => (a < 0.5 ? k : k2), { as: { wall: true } });
          const zAt = (a, z) => (z - zm - lo(a)) / (up2(a) - lo(a)), on = (x, z, l) => { const a = Math.max(-0.99, Math.min(0.99, (x - cx) / hw)); return at(a, zAt(a, z), l); };
          for (const sx of [-1, 1]) { const ex = cx + sx * hw * 0.44, ez = zm + mh * 0.06, al = (t, f) => [ex + Math.cos(t) * hw * 0.24 * f, ez + (Math.sin(t) * mh * 0.13 + sx * Math.cos(t) * mh * 0.05) * f];
            F.skin(m, 'eye.' + i + '.' + (sx > 0 ? 1 : 0), 'gloss', 3, 14, (r, t) => { const q = al(t * 2 * Math.PI, r); return on(q[0], q[1], 0.0012); }, kDark, { flip: false });
            m.as(name, 'brass', () => K.sweepPath(m, Array.from({ length: 14 }, (_, q) => { const p = al((q / 14) * 2 * Math.PI, 1.04); return on(p[0], p[1], 0.001); }), K.circle(0.0024, 6), kT, [0, -1, 0], { closed: true }), { joint: true }); }
          const rim = []; for (let q = 0; q <= 18; q++) rim.push(at(-0.985 + 1.97 * q / 18, 0.02, 0.001)); for (let q = 0; q <= 18; q++) rim.push(at(0.985 - 1.97 * q / 18, 0.98, 0.001));
          m.as('trim.' + i, 'gloss', () => K.sweepPath(m, rim, K.circle(0.0036, 6), kT, [0, -1, 0], { closed: true, smooth: false, miter: true }), { joint: true });
          const jw = on(cx, zm + mh * 0.24, 0); lathe('trim.' + i, 'gloss', [jw[0], jw[1] + 0.001, jw[2]], [0, -1, 0], [[0, 0.011], [0.004, 0.009], [0.006, 0.004]], 10, lin(pick([0xc82a4a, 0x2ab8a8, 0xf0f0f0], R)));
          const np = 4 + Math.floor(R() * 3), kp = lin(pick([0x6a2a8a, 0x2a8a3a, 0xd8a82a, 0xe8e8e0, 0xb82a5a], R)), sd = R() < 0.5 ? -1 : 1, bx = cx + sd * hw * 0.35, bz = zm + mh * 0.3, tall = H - 0.03 - bz;
          for (let j = 0; j < np; j++) {
            const f = j / (np - 1), ln = tall * (0.96 - 0.3 * Math.abs(f - 0.4)), rm = Math.min(hw * 0.95, cw / 2 - 0.03), tx = Math.max(cx - rm, Math.min(cx + rm, bx + (f - 0.5) * hw * 1.7)), dx = tx - bx, y = yb - pt - 0.004 - (j % 3) * 0.0045;
            m.as('plume.' + i, 'felt', () => K.sweepPath(m, [0, 0.16, 0.36, 0.56, 0.74, 0.88, 1].map((t) => [bx + dx * Math.pow(t, 1.5) + dx * 0.12 * Math.max(0, t - 0.8), y - 0.002 * t, bz + ln * Math.sin(t * Math.PI * 0.5)]), [[1, 0], [0.5, 0.0016], [0, 0.0026], [-0.5, 0.0016], [-1, 0], [0, -0.001]].map(([a, b]) => [a * 0.019, b]), kp.map((c) => Math.min(1, c * (0.75 + 0.45 * ((j * 7) % 3) / 2))), [1, 0, 0], { scale: [0.2, 0.62, 0.95, 1, 0.92, 0.62, 0.1] }), { joint: true });
          }
        }
        break;
      }
      case 'uchiwa': {
        if (s.fan === 'sensu') {
          // an open folding fan: the paper sector over its ribs, the guard sticks, the rivet
          const Rr = H, n = N(16, 6), a0 = Math.PI / 6, a1 = (5 * Math.PI) / 6, pz = 0.004;
          const arc = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Rr * Math.cos(a), pz + (Rr - pz) * Math.sin(a)]; });
          const pf9 = pick([0xf0ece0, 0xc83a32, 0x2a3a6a, 0xe8c860], R);
          wslab('paper', 'paper', [[0, pz], ...arc.map(([x, z]) => [x * 0.995, z])], 0, 0.004, 0, lin(pf9), { wall: true, sharp: true });
          if (!hi) break;
          for (const [a9, r9, q9] of [[0.36, 0.79, 0.12], [0.5, 0.84, 0.085], [0.62, 0.77, 0.1]]) F.motif(m, 'paper.show', 'paper', { o: [Rr * r9 * Math.cos(a9 * Math.PI), yb - 0.004, pz + (Rr - pz) * r9 * Math.sin(a9 * Math.PI)], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 2, Rr * q9, lin(pf9 === 0xf0ece0 ? 0xc83a32 : pf9 === 0xe8c860 ? 0x7a2a3a : 0xf0ece0), lin(0xf0c84a), -0.0005, 0.0034);
          const nr = 13;
          for (let i = 0; i < nr; i++) {
            const a = a0 + ((a1 - a0) * i) / (nr - 1), edge = i === 0 || i === nr - 1, rr = Rr * 0.96;
            const e = [Math.cos(a) * rr * 0.985, pz + Math.sin(a) * (rr - pz)];
            if (edge) rod('guard.' + (i ? 1 : 0), 'oak', [Math.cos(a) * 0.012, yb - 0.007, pz + 0.01 + Math.sin(a) * 0.012], [e[0], yb - 0.007, e[1]], 0.0045, lin(0x3a2414), { n: 6 });
            else rod('rib.' + i, 'oak', [Math.cos(a) * 0.012, yb - 0.006, pz + 0.01 + Math.sin(a) * 0.012], [Math.cos(a) * Rr * 0.6, yb - 0.006, pz + Math.sin(a) * (Rr * 0.6 - pz)], 0.003, lin(0x8a6a3a), { n: 6 });
          }
          disc('rivet', 'brass', 0, pz + 0.012, 0.003, 0.008, 0.01, kBrass, 10);
          break;
        }
        // an uchiwa: a round paddle of paper on bamboo with its rim, the handle down from it, a motif
        const Rr = W / 2, cz = H - Rr, n = N(24, 10);
        wslab('paddle', 'paper', circ(0, cz, Rr - 0.004, n), 0, 0.004, 0, lin(pick([0xf0ece0, 0xe8d8b8, 0x2a3a6a, 0xd8e8f0], R)), { wall: true, sharp: true });
        rod('handle', 'rattan', [0, yb - 0.008, 0], [0, yb - 0.008, cz - Rr + 0.04], 0.008, lin(0xc8a46a), { n: N(8, 4) });
        if (hi) {
          loop('rim', 'rattan', circ(0, cz, Rr - 0.004, 32), 0.003, 0.003, 0.004, lin(0xb08a52), {}, { sides: 6 });
          // the motif: a disc of color (a sun, a goldfish's pond) and a wave bar
          const g9 = R() < 0.5 ? -1 : 1; for (const [q, u, v] of [[0.36, 0.22, 0.26], [0.2, -0.42, 0.42], [0.16, -0.3, -0.06]]) F.motif(m, 'motif', 'paper', { o: [Rr * u * g9, yb - 0.004, cz + Rr * v], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 2, Rr * q, kAcc, lin(0xf0c84a), -0.0005, 0.0034);
          box('motif.wave', 'paper', -Rr * 0.55, Rr * 0.55, yb - 0.008, yb - 0.003, cz - Rr * 0.45, cz - Rr * 0.32, 0, lin(0x2f5fa8), sharp);
        }
        break;
      }
      case 'noren': {
        // the rod on two hooks at the top, two to four cloth panels hung from it (split, so people
        // push through), a crest on each; the bottom edge at z = 0
        const rr = 0.011, yr = yb - D / 2, zr = H - rr, ct = 0.004;
        box('bracket.0', 'iron', x0 + 0.03, x0 + 0.05, yr - 0.004, yb, zr - 0.02, zr + rr, 0.002, kDark, WALL);
        box('bracket.1', 'iron', x1 - 0.05, x1 - 0.03, yr - 0.004, yb, zr - 0.02, zr + rr, 0.002, kDark, WALL);
        rod('rod', 'oak', [x0, yr, zr], [x1, yr, zr], rr, lin(0x6a4a2a), { n: N(10, 6) });
        const kC = lin(s.colors.cloth), np = W < 0.95 ? 2 : W < 1.4 ? 3 : 4, gap = 0.012, pw = (W - 0.04 - gap * (np - 1)) / np;
        if (!hi) { box('panel', 'fabric', x0 + 0.02, x1 - 0.02, yr - ct / 2, yr + ct / 2, 0, zr, 0, kC, sharp); break; }
        const kCr = s.cloth === 'white' ? lin(0x1e2a4a) : kWhite;
        for (let i = 0; i < np; i++) {
          const a = x0 + 0.02 + i * (pw + gap);
          box('panel.' + i, 'fabric', a, a + pw, yr - ct / 2, yr + ct / 2, 0, zr, 0, kC, sharp);
          // the crest: a crescent mon high on the panel
          const cz = zr - Math.min(0.22, zr * 0.3), cr = Math.min(pw * 0.3, 0.09);
          disc('crest.' + i, 'fabric', a + pw / 2, cz, D / 2 + ct / 2 - 0.001, 0.004, cr, kCr, 16);
          // (a crescent: a disc of the cloth's color over the white one, off toward the upper right)
          disc('crest.' + i + '.moon', 'fabric', a + pw / 2 + cr * 0.3, cz + cr * 0.25, D / 2 + ct / 2 + 0.002, 0.004, cr * 0.78, kC, 16);
        }
        break;
      }
      default: {
        // a split air conditioner: the mounting plate, the body (rounded), its front panel, the
        // intake grille on top, the outlet and its louver flap under the front, the LED
        const bf = yb - D + 0.02, kB = lin(0xf2f2ee);
        if (!hi) { box('body', 'plastic', x0, x1, yb - D, yb, 0, H, 0, kB, WALLS); break; }
        box('plate', 'powder', x0 + 0.06, x1 - 0.06, yb - 0.01, yb, 0.04, H - 0.04, 0, lin(0xc8c8c4), WALLS);
        box('body', 'plastic', x0, x1, bf, yb - 0.01, 0, H - 0.006, 0.03, kB);
        box('panel', 'gloss', x0 + 0.015, x1 - 0.015, bf - 0.006, bf + 0.004, 0.09, H - 0.03, 0.004, kB);
        box('grille', 'plastic', x0 + 0.05, x1 - 0.05, bf + 0.04, yb - 0.05, H - 0.016, H, 0.002, lin(0xd8d8d4));
        box('outlet', 'plastic', x0 + 0.06, x1 - 0.06, bf - 0.002, bf + 0.012, 0.028, 0.075, 0, lin(0x3a3a3c), sharp);
        T.tslab('louver', 'plastic', x0 + 0.07, x1 - 0.07, [0, bf - 0.004, 0.072], [0, yb - D + 0.003, 0.03], 0.004, kB);
        box('led', 'screen', x1 - 0.12, x1 - 0.1, bf - 0.009, bf - 0.005, 0.1, 0.106, 0, lin(0x40d060), sharp);
      }
    }
    return done();
  }
})();
