// Safety signs for the furniture catalog: family `exitsign`, the lit exit sign over a way out.
// `us`: the EXIT legend in red or green lit strokes on the housing's face (6 inch letters where the
// sign is wide enough), chevrons to the left or right, and on a wall sign two emergency lamp heads on
// top. `jp`: the evacuation guide light, a thin lit panel; `door` (the exit itself) a white running
// figure and doorway on green, `passage` (the way to it) a green figure and arrow on white. Either
// hangs on a wall (its back the plane y = d/2; z from its bottom edge, placed at its mount height) or
// from the ceiling on two stems, lettered both sides (its top the plane z = h, the ceiling). The
// pictogram is drawn as shapes; the US legend is the one word the code requires.
// Loads after js/furnish-trades.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin, rbox, unit, cross } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;

  // ---- the strokes: centerlines in units of the glyph's height, w wide ---------------------------
  const SW = 0.125, c = SW / 2;
  const GLYPH = {
    E: { w: 0.5, s: [[[c, c], [c, 1 - c]], [[c + 0.01, 1 - c], [0.5 - c, 1 - c]], [[c + 0.01, 0.5], [0.42 - c, 0.5]], [[c + 0.01, c], [0.5 - c, c]]] },
    X: { w: 0.56, s: [[[c, c], [0.56 - c, 1 - c]], [[c, 1 - c], [0.56 - c, c]]] },
    I: { w: SW, s: [[[c, c], [c, 1 - c]]] },
    T: { w: 0.52, s: [[[c, 1 - c], [0.52 - c, 1 - c]], [[0.26, c], [0.26, 1 - c - 0.01]]] },
  };
  const GAP = 0.12, WORD = ['E', 'X', 'I', 'T'], WORD_W = WORD.reduce((a, g) => a + GLYPH[g].w, 0) + GAP * 3;
  // a chevron pointing left, 0.32 wide, in the middle 60% of the height
  const CHEV = { w: 0.32, s: [[[0.3, 0.8], [0.04, 0.5]], [[0.04, 0.5], [0.3, 0.2]]] };
  // the running figure (running toward +u), about 0.55 wide, in units of the face's height
  const FIG = [
    [[0, 0.4], [0.09, 0.65]],
    [[0.07, 0.6], [0.19, 0.62]], [[0.19, 0.62], [0.27, 0.51]],
    [[0.05, 0.58], [-0.06, 0.5]], [[-0.06, 0.5], [-0.13, 0.57]],
    [[0, 0.42], [0.12, 0.28]], [[0.12, 0.28], [0.15, 0.1]],
    [[0, 0.42], [-0.1, 0.26]], [[-0.1, 0.26], [-0.23, 0.2]],
  ];

  F.family({
    id: 'exitsign', name: 'Exit signs', kind: 'walldecor',
    budget: (s) => ({ l0: 3000, l1: 400 }),
    slots: {
      kind: ['us', 'jp'],
      mount: ['wall', 'ceiling'],
      face: ['red', 'green', 'door', 'passage'],
      arrow: ['none', 'left', 'right'],
      lamps: ['none', 'heads'],
    },
    dims: {
      w: (s) => (s.kind === 'jp' ? [0.32, 0.42] : [0.3, 0.36]),
      d: (s) => (s.kind === 'jp' ? [0.025, 0.04] : [0.05, 0.07]),
      h: (s) => (s.mount === 'ceiling' ? [0.3, 0.6] : s.kind === 'jp' ? [0.15, 0.21] : s.lamps === 'heads' ? [0.29, 0.33] : [0.19, 0.24]),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('face') && s.kind === 'us' && !['red', 'green'].includes(s.face)) out.push('a US sign is lettered red or green');
      if (def('face') && s.kind === 'jp' && !['door', 'passage'].includes(s.face)) out.push('a Japanese sign marks the door or the passage');
      if (def('lamps') && s.lamps === 'heads' && (s.kind !== 'us' || s.mount !== 'wall')) out.push('only a US wall sign carries lamp heads');
      if (def('arrow') && s.face === 'door' && s.arrow !== 'none') out.push('the door sign has no arrow');
      if (def('arrow') && s.face === 'passage' && s.arrow === 'none') out.push('the passage sign points the way');
      return out;
    },
    styles: {
      us: { kind: ['us'] },
      jp: { kind: ['jp'] },
    },
    palette(s, r) {
      return { housing: pick([0xf2f0ea, 0xf2f0ea, 0x1e1e20, 0xb8bcbe], r), seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      const d = ['housing', 'face'];
      if (s.kind === 'us') d.push('legend');
      else d.push('figure', s.face === 'door' ? 'doorway' : 'arrow');
      if (s.kind === 'us' && s.arrow !== 'none') d.push('chevron');
      if (s.lamps === 'heads') d.push('lamp');
      if (s.mount === 'ceiling') d.push('canopy', 'stem');
      return d;
    },
    build: (s, lod, m) => buildExit(s, lod, m),
  });

  function buildExit(s, lod, m) {
    const hi = lod === 0;
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const us = s.kind === 'us', ceil = s.mount === 'ceiling', heads = s.lamps === 'heads';
    const kH = lin(s.colors.housing), dark = s.colors.housing === 0x1e1e20;
    const GREEN = 0x1a9a50, kRed = lin(0xe8281e), kGreen = lin(GREEN), kWhite = lin(0xf4f8f4);
    // the sign's own height: the wall sign's height less the lamp heads; hung, a fixed proportion
    const hs = ceil ? (us ? 0.21 : +(W * 0.45).toFixed(3)) : heads ? H - 0.09 : H, zs0 = ceil ? H - 0.12 - hs : 0;
    const zs1 = zs0 + hs;
    // the housing: on the wall, its back against it; hung, both faces lettered
    const fT = 0.004, hy0 = yf + fT, hy1 = ceil ? yb - fT : yb;
    box('housing', 'plastic', x0, x1, hy0, hy1, zs0, zs1, hi ? 0.006 : 0, kH, ceil ? undefined : WALL);
    const faces = ceil ? [-1, 1] : [-1];
    const inset = us ? 0.012 : 0.008, fw = W - 2 * inset, fh = hs - 2 * inset, fz0 = zs0 + inset;
    const faceK = us ? (dark ? lin(0x26262a) : lin(0xf4f2ec)) : s.face === 'door' ? kGreen : kWhite, faceMat = us ? 'plastic' : 'screen';
    // a stroke from p to q (face units: u across from the face's left as its viewer sees it, v up,
    // both in metres) w wide, standing proud of face sn by 3 mm (1 mm sunk into it)
    const stroke = (name, sn, p, q, w, k) => {
      const yF = sn < 0 ? yf : yb, sx = sn < 0 ? 1 : -1, P = [x0 + inset + p[0], p[1]], Q = [x0 + inset + q[0], q[1]];
      const a = [sx * P[0], fz0 + P[1]], b = [sx * Q[0], fz0 + Q[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const e1 = unit([b[0] - a[0], 0, b[1] - a[1]]), e2 = [0, sn, 0], e3 = cross(e1, e2);
      const cen = [(a[0] + b[0]) / 2, yF + (sn * (0.003 - 0.001)) / 2, (a[1] + b[1]) / 2];
      m.as(name, 'screen', () => rbox(m, cen, e1, L / 2 + w / 2, e2, 0.002, e3, w / 2, 0, k), { joint: true, sharp: true });
    };
    // far away: a lit block over face units u0..u1, v0..v1, standing 2 mm proud
    const litBar = (name, sn, u0, u1, v0, v1, k) => {
      const yF = sn < 0 ? yf : yb, a = x0 + inset + u0, b = x0 + inset + u1;
      box(name, 'screen', sn < 0 ? a : -b, sn < 0 ? b : -a, sn < 0 ? yF - 0.002 : yF - 0.001, sn < 0 ? yF + 0.001 : yF + 0.002, fz0 + v0, fz0 + v1, 0, k, SHARP);
    };
    for (const sn of faces) {
      const yF = sn < 0 ? yf : yb;
      box('face', faceMat, x0 + inset, x1 - inset, sn < 0 ? yf : yb - fT, sn < 0 ? yf + fT : yb, fz0, zs1 - inset, 0, faceK, SHARP);
      if (us) {
        // EXIT, 6 inch letters where they fit, centered (beside the chevron when there is one)
        const ch = s.arrow !== 'none', lh = Math.min(0.152, fh - 0.03, (fw - 0.02) / (WORD_W + (ch ? CHEV.w + GAP : 0))), lw = lh * SW;
        const kL = s.face === 'green' ? kGreen : kRed, tot = (WORD_W + (ch ? CHEV.w + GAP : 0)) * lh, v0 = (fh - lh) / 2;
        // (the chevron's side as this face's viewer sees it: the back face sees left and right swapped)
        const left = (s.arrow === 'left') === (sn < 0);
        let u = (fw - tot) / 2;
        const chev = () => {
          for (const [p, q] of CHEV.s) {
            const f = (pt) => [u + (left ? pt[0] : CHEV.w - pt[0]) * lh, v0 + pt[1] * lh];
            if (hi) stroke('chevron', sn, f(p), f(q), lw * 0.8, kL);
          }
          if (!hi) litBar('chevron', sn, u, u + CHEV.w * lh, v0 + 0.2 * lh, v0 + 0.8 * lh, kL);
          u += (CHEV.w + GAP) * lh;
        };
        if (ch && left) chev();
        if (!hi) {
          // (far away: the legend one lit bar of its color)
          litBar('legend', sn, u, u + WORD_W * lh, v0, v0 + lh, kL);
          u += (WORD_W + GAP) * lh;
        } else {
          // (read left to right by this face's viewer)
          for (const g of WORD) {
            for (const [p, q] of GLYPH[g].s) stroke('legend', sn, [u + p[0] * lh, v0 + p[1] * lh], [u + q[0] * lh, v0 + q[1] * lh], lw, kL);
            u += (GLYPH[g].w + GAP) * lh;
          }
        }
        if (ch && !left) chev();
      } else if (hi) {
        // the pictogram, in the face's height: the door sign's doorway at the right, the figure
        // running to it; the passage sign's figure running the way its arrow points
        const pass = s.face === 'passage', kP = pass ? kGreen : kWhite, sc = fh * 0.86, vb = fh * 0.07;
        const toLeft = pass && (s.arrow === 'left') === (sn < 0);
        const flip = (u) => (toLeft ? fw - u : u);
        const fx = pass ? fw * 0.3 : fw * 0.32;
        const P = (pt) => [flip(fx + pt[0] * sc), vb + pt[1] * sc];
        for (const [p, q] of FIG) stroke('figure', sn, P(p), P(q), sc * 0.075, kP);
        // the head: a disc proud of the face
        const hp = P([0.13, 0.82]), sx = sn < 0 ? 1 : -1;
        lathe('figure', 'screen', [sx * (x0 + inset + hp[0]), yF + sn * -0.001, fz0 + hp[1]], [0, sn, 0], [[0, sc * 0.085], [0.004, sc * 0.085]], 16, kP, { as: { sharp: true } });
        if (!pass) {
          const da = fw - fh * 0.62, db = fw - fh * 0.16, w = fh * 0.06;
          for (const [p, q] of [[[da, fh * 0.12], [da, fh * 0.88]], [[db, fh * 0.12], [db, fh * 0.88]], [[da + w * 0.7, fh * 0.88], [db - w * 0.7, fh * 0.88]], [[da + w * 0.7, fh * 0.12], [db - w * 0.7, fh * 0.12]]]) stroke('doorway', sn, p, q, w, kP);
        } else {
          // the arrow ahead of the figure
          const a0 = flip(fw * 0.58), a1 = flip(fw - fh * 0.12), v = fh / 2, w = fh * 0.12, dir = Math.sign(a1 - a0), hd = fh * 0.3;
          stroke('arrow', sn, [a0, v], [a1 - dir * w * 0.7, v], w, kP);
          // (the two barbs' tips a hair apart, so no corner of one lands on a corner of the other)
          for (const s2 of [-1, 1]) stroke('arrow', sn, [a1 - (s2 > 0 ? dir * 0.0015 : 0), v], [a1 - dir * hd, v + s2 * hd], w, kP);
        }
      }
    }
    // the emergency lamp heads on top, aimed down and out
    if (heads) for (const [sx, i] of [[-1, 0], [1, 1]]) {
      const x = sx * (W / 2 - 0.06), top = [x, (hy0 + hy1) / 2, zs1 + 0.03];
      rod('lamp.' + i + '.post', 'plastic', [x, top[1], zs1 - 0.004], top, 0.009, kH, { n: hi ? 10 : 4 });
      lathe('lamp.' + i, 'plastic', top, unit([sx * 0.35, -0.75, 0.25]), [[0, 0.018], [0.012, 0.034], [0.05, 0.036], [0.056, 0.03]], hi ? 16 : 6, kH);
      const ax = unit([sx * 0.35, -0.75, 0.25]);
      if (hi) lathe('lamp.' + i + '.lens', 'glass', top.map((v, j) => v + ax[j] * 0.054), ax, [[0, 0.03], [0.004, 0.028]], 16, lin(0xfff8e0));
    }
    // hung: two stems up to their canopies on the ceiling
    if (ceil) for (const [sx, i] of [[-1, 0], [1, 1]]) {
      const x = sx * W * 0.3;
      rod('stem.' + i, 'chrome', [x, 0, zs1 - 0.004], [x, 0, H - 0.018], 0.006, lin(F.CHROME), { n: hi ? 10 : 4 });
      lathe('canopy.' + i, 'powder', [x, 0, H - 0.02], [0, 0, 1], [[0, 0.025], [0.015, 0.04], [0.02, 0.04]], hi ? 16 : 6, kH, { as: { wall: true } });
    }
    return { wall: true, mount: ceil ? 'ceiling' : 'wall', clearance: { front: 0, back: 0, side: 0 }, probes: [] };
  }

  // ==== door and wayfinding signs (family `sign`) ===============================================
  // Small plaques, pictograms only (no words): restroom door signs (men, women, all-gender,
  // accessible, the pair), employees only (a person in a red no-entry ring), office (a person at a
  // desk), the hall arrow (a pictogram and an arrow; flat on the wall, a flag sticking out of it or
  // hung from the ceiling, both flag and hung lettered both sides), and the open / closed board
  // hung on a door's glass. US tactile signs carry a braille strip under the pictogram.
  // Flat: the back is the plane y = t/2 (the wall), z from the plate's bottom edge (the recipe sets
  // its height). Flag: the wall is the plane y = (w + 0.05)/2, the plate square to it, its faces
  // toward +x and -x. Ceiling: the plate's faces toward -y and +y, its top on two stems (drop) to the
  // ceiling, the plane z = h + drop.
  // Pictogram shapes: convex outlines in units of the figure's height, its bottom center at 0, 0.
  const SH = {
    head: { c: [0, 0.885], r: 0.105 },
    man: [
      [[-0.15, 0.42], [0.15, 0.42], [0.15, 0.7], [0.11, 0.745], [-0.11, 0.745], [-0.15, 0.7]],
      [[0.172, 0.4], [0.232, 0.4], [0.232, 0.68], [0.19, 0.722], [0.172, 0.71]],
      [[-0.232, 0.4], [-0.172, 0.4], [-0.172, 0.71], [-0.19, 0.722], [-0.232, 0.68]],
      [[0.012, 0], [0.135, 0], [0.135, 0.43], [0.012, 0.43]],
      [[-0.135, 0], [-0.012, 0], [-0.012, 0.43], [-0.135, 0.43]],
    ],
    woman: [
      [[-0.27, 0.22], [0.27, 0.22], [0.13, 0.745], [-0.13, 0.745]],
      [[0.025, 0], [0.115, 0], [0.115, 0.23], [0.025, 0.23]],
      [[-0.115, 0], [-0.025, 0], [-0.025, 0.23], [-0.115, 0.23]],
    ],
    // (half and half: the man's left side, the dress on the right)
    allgender: [
      [[-0.15, 0.42], [0, 0.42], [0, 0.745], [-0.11, 0.745], [-0.15, 0.7]],
      [[-0.232, 0.4], [-0.172, 0.4], [-0.172, 0.71], [-0.19, 0.722], [-0.232, 0.68]],
      [[-0.135, 0], [-0.012, 0], [-0.012, 0.43], [-0.135, 0.43]],
      [[-0.01, 0.22], [0.27, 0.22], [0.13, 0.745], [-0.01, 0.745]],
      [[0.035, 0], [0.12, 0], [0.12, 0.23], [0.035, 0.23]],
    ],
  };
  const W_OF = { man: 0.48, woman: 0.56, allgender: 0.54, accessible: 0.9 };

  F.family({
    id: 'sign', name: 'Door and wayfinding signs', kind: 'walldecor',
    budget: (s) => ({ l0: 5000, l1: 600 }),
    slots: {
      kind: ['restroom', 'staff', 'office', 'arrow', 'open'],
      pict: ['pair', 'men', 'women', 'allgender', 'accessible'],
      look: ['us', 'jp', 'modern', 'vintage'],
      mount: ['flat', 'flag', 'ceiling'],
      plate: ['square', 'round'],
      dir: ['left', 'right', 'ahead'],
      braille: ['none', 'strip'],
      face: ['open', 'closed'],
    },
    dims: {
      w: (s) => ({ restroom: s.pict === 'pair' ? [0.25, 0.32] : [0.15, 0.23], staff: [0.15, 0.23], office: [0.2, 0.3], arrow: [0.3, 0.6], open: [0.25, 0.35] }[s.kind]),
      h: (s) => (s.plate === 'round' && s.w !== undefined ? [s.w, s.w] : s.kind === 'restroom' ? (s.pict === 'pair' ? [0.15, 0.22] : s.braille === 'strip' ? [0.2, 0.28] : [0.15, 0.23]) : s.kind === 'staff' ? (s.braille === 'strip' ? [0.2, 0.26] : [0.15, 0.23]) : s.kind === 'office' ? (s.braille === 'strip' ? [0.13, 0.17] : [0.1, 0.15]) : [0.12, 0.2]),
      t: (s) => (s.mount === 'flat' ? [0.004, 0.008] : [0.012, 0.02]),
      drop: [0.15, 0.5],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      const pictured = s.kind === 'restroom' || s.kind === 'arrow';
      if (def('pict') && !pictured && s.pict !== 'pair') out.push('only a restroom or arrow sign picks its pictogram');
      if (def('look') && s.kind === 'open' && s.look === 'vintage' && false) out.push('');
      if (def('mount') && s.mount === 'ceiling' && s.kind !== 'arrow') out.push('only the hall arrow hangs from the ceiling');
      if (def('mount') && s.mount === 'flag' && s.kind !== 'arrow' && s.kind !== 'restroom') out.push('only an arrow or a restroom sign sticks out as a flag');
      if (def('plate') && s.plate === 'round' && (!['restroom', 'staff'].includes(s.kind) || s.pict === 'pair' || s.mount !== 'flat' || s.look === 'us')) out.push('a round plate is a single pictogram, flat on the wall, not the US tactile kind');
      if (def('dir') && s.kind !== 'arrow' && s.dir !== 'left') out.push('only the arrow sign points');
      if (def('braille') && s.braille === 'strip' && (!['us', 'modern'].includes(s.look) || !['restroom', 'staff', 'office'].includes(s.kind) || s.mount !== 'flat' || s.plate !== 'square')) out.push('braille is on a US tactile plaque, flat beside the door');
      if (def('face') && s.kind !== 'open' && s.face !== 'open') out.push('only the open sign turns over');
      return out.filter(Boolean);
    },
    bad: [{ kind: 'staff', mount: 'ceiling' }, { kind: 'arrow', braille: 'strip', look: 'us' }, { kind: 'restroom', pict: 'pair', plate: 'round', look: 'modern' }],
    styles: {
      us: { look: ['us'] },
      jp: { look: ['jp'] },
      modern: { look: ['modern'] },
      vintage: { look: ['vintage'] },
    },
    palette(s, r) {
      const L = s.look;
      const plate = L === 'us' ? pick([0x1e2a44, 0x1e1e20, 0x4a3a30, 0x55595e, 0x2a4a3a], r) : L === 'jp' ? pick([0xf2f2ee, 0xe2e2de, 0xf4f0e6], r) : L === 'modern' ? pick([0xd0d4d6, 0x26272a, 0xe8e6e0], r) : pick([0xc9a14a, F.STAIN.walnut, 0x1e3a2a], r);
      return { plate, seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      const d = ['plate'];
      if (s.kind !== 'open') d.push('pict');
      if (s.kind === 'staff') d.push('ring');
      if (s.kind === 'arrow') d.push('arrow');
      if (s.braille === 'strip') d.push('braille');
      if (s.mount === 'flag') d.push('bracket', 'arm');
      if (s.mount === 'ceiling') d.push('stem', 'canopy');
      if (s.kind === 'open') d.push('border', 'hook', 'cord');
      return d;
    },
    build: (s, lod, m) => buildSign(s, lod, m),
  });

  function buildSign(s, lod, m) {
    const hi = lod === 0;
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const Wd = s.w, H = s.h, t = s.t, flat = s.mount === 'flat', flag = s.mount === 'flag', ceil = s.mount === 'ceiling';
    const L = s.look, rnd = F.rng(s.colors.seed | 0);
    // (the open board is red, turned over to closed it is dark)
    const kPlate = s.kind === 'open' ? lin(s.face === 'open' ? 0xb8242c : 0x2a2c30) : lin(s.colors.plate);
    const lightPlate = [0xf2f2ee, 0xe2e2de, 0xf4f0e6, 0xd0d4d6, 0xe8e6e0, 0xc9a14a].includes(s.colors.plate);
    const plateMat = s.kind === 'open' ? 'plastic' : L === 'modern' && s.colors.plate === 0xd0d4d6 ? 'stainless' : L === 'vintage' ? (s.colors.plate === 0xc9a14a ? 'brass' : s.colors.plate === F.STAIN.walnut ? 'walnut' : 'plastic') : 'plastic';
    // the pictograms' color: white on dark, black on light; Japan's blue men, red women
    const kInk = lightPlate ? lin(0x1e1e20) : L === 'vintage' ? lin(0xc9a14a) : lin(0xf4f4f0);
    const inkMat = L === 'vintage' && !lightPlate ? 'brass' : 'plastic';
    const kOf = (p) => (L === 'jp' ? lin(p === 'men' || p === 'man' ? 0x1a4a9a : p === 'women' || p === 'woman' ? 0xc8283a : p === 'accessible' ? 0x1a4a9a : 0x1e1e20) : kInk);
    const meta = { wall: true, mount: ceil ? 'ceiling' : 'wall', clearance: { front: 0, back: 0, side: 0 }, probes: [] };
    // ---- the plate and its faces: each face a frame (o its center on the face, u right as its
    // viewer sees it, w out of it toward the viewer)
    const faces = [];
    let yWall = t / 2;
    if (flat) {
      if (s.plate === 'round') lathe('plate', plateMat, [0, -t / 2, H / 2], [0, 1, 0], [[0, Wd / 2 - 0.002], [0.0015, Wd / 2], [t - 0.0015, Wd / 2], [t, Wd / 2 - 0.002]], hi ? 40 : 12, kPlate, { as: { wall: true } });
      else box('plate', plateMat, -Wd / 2, Wd / 2, -t / 2, t / 2, 0, H, 0, kPlate, { as: { wall: true, sharp: true } });
      faces.push({ o: [0, -t / 2, H / 2], u: [1, 0, 0], w: [0, -1, 0], back: false });
    } else if (ceil) {
      box('plate', plateMat, -Wd / 2, Wd / 2, -t / 2, t / 2, 0, H, hi ? 0.003 : 0, kPlate);
      faces.push({ o: [0, -t / 2, H / 2], u: [1, 0, 0], w: [0, -1, 0], back: false }, { o: [0, t / 2, H / 2], u: [-1, 0, 0], w: [0, 1, 0], back: true });
      const top = H + s.drop;
      for (const [sx, i] of [[-1, 0], [1, 1]]) {
        const x = sx * Wd * 0.32;
        rod('stem.' + i, 'chrome', [x, 0, H - 0.006], [x, 0, top - 0.018], 0.005, lin(F.CHROME), { n: hi ? 10 : 4 });
        lathe('canopy.' + i, 'powder', [x, 0, top - 0.02], [0, 0, 1], [[0, 0.022], [0.014, 0.035], [0.02, 0.035]], hi ? 16 : 6, lin(0xe8e6e0), { as: { wall: true } });
      }
    } else {
      // flag: the plate square to the wall 4 cm off it, hung from an arm on a wall plate
      const Dt = Wd + 0.05; yWall = Dt / 2;
      const yc = yWall - 0.04 - Wd / 2;
      box('plate', plateMat, -t / 2, t / 2, yc - Wd / 2, yc + Wd / 2, 0, H, hi ? 0.003 : 0, kPlate);
      faces.push({ o: [t / 2, yc, H / 2], u: [0, 1, 0], w: [1, 0, 0], back: false }, { o: [-t / 2, yc, H / 2], u: [0, -1, 0], w: [-1, 0, 0], back: true });
      const kB = lin(0x26272a), za = H + 0.03;
      box('bracket', 'powder', -0.025, 0.025, yWall - 0.008, yWall, H - 0.02, H + 0.09, hi ? 0.002 : 0, kB, WALL);
      rod('arm', 'powder', [0, yWall - 0.008, za], [0, yc - Wd / 2 + 0.01, za], 0.008, kB, { n: hi ? 10 : 4 });
      if (hi) for (const [i, f] of [[0, -0.35], [1, 0.35]]) rod('arm.hanger' + i, 'powder', [0, yc + f * Wd, za - 0.006], [0, yc + f * Wd, H - 0.004], 0.003, kB, { n: hi ? 8 : 4 });
    }
    meta.back = yWall;
    // ---- drawing on a face: a convex outline in face units (u right, v up, meters from the face's
    // center) as a slab from 1 mm sunk to `proud` mm out, in part `name`
    const SHARPJ = { joint: true, sharp: true };
    const poly = (f, name, mat, pts, k, proud = 0.003, sunk = 0.001) => m.as(name, mat, () => F.slab(m, { o: f.o, u: f.u, v: [0, 0, 1], w: f.w }, pts, -sunk, proud, 0, k, { nE: 1, nT: 1 }), SHARPJ);
    const disc = (f, name, mat, c, r, k, proud = 0.003) => lathe(name, mat, f.o.map((v, i) => v + f.u[i] * c[0] + (i === 2 ? c[1] : 0) - f.w[i] * 0.001), f.w, [[0, r], [0.001 + proud, r]], hi ? 20 : 8, k, { as: { sharp: true } });
    const quadStroke = (p, q, wd) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], L2 = Math.hypot(dx, dy), nx = (-dy / L2) * (wd / 2), ny = (dx / L2) * (wd / 2);
      return [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
    };
    // a figure of height P with its bottom center at (cx, cy)
    const figure = (f, name, kind, cx, cy, P, k) => {
      const map = (pts) => pts.map(([u, v]) => [cx + u * P, cy + v * P]);
      if (kind === 'accessible') {
        // the wheelchair symbol: head, back and arm, thigh and shin, the wheel an open ring
        const X = (u, v) => [cx + (u - 0.45) * P, cy + v * P];
        disc(f, name, inkMat, [cx + (0.52 - 0.45) * P, cy + 0.88 * P], 0.1 * P, k);
        const sw = 0.1 * P;
        for (const [a, b] of [[[0.5, 0.74], [0.44, 0.44]], [[0.5, 0.66], [0.72, 0.64]], [[0.41, 0.45], [0.7, 0.45]], [[0.7, 0.45], [0.82, 0.16]], [[0.82, 0.16], [0.94, 0.18]]]) {
          const A = X(...a), B = X(...b), e = [(B[0] - A[0]) / Math.hypot(B[0] - A[0], B[1] - A[1]), (B[1] - A[1]) / Math.hypot(B[0] - A[0], B[1] - A[1])];
          poly(f, name, inkMat, quadStroke([A[0] - e[0] * sw * 0.3, A[1] - e[1] * sw * 0.3], [B[0] + e[0] * sw * 0.3, B[1] + e[1] * sw * 0.3], sw), k);
        }
        const wc = X(0.42, 0.34), wr = 0.29 * P, n = hi ? 14 : 6;
        for (let i = 0; i < n; i++) {
          const a0 = (Math.PI * 0.12) + (i / n) * Math.PI * 1.55, a1 = (Math.PI * 0.12) + ((i + 1) / n) * Math.PI * 1.55 + 0.06;
          const A = [wc[0] + Math.cos(-a0 - Math.PI * 0.35) * wr, wc[1] + Math.sin(-a0 - Math.PI * 0.35) * wr], B = [wc[0] + Math.cos(-a1 - Math.PI * 0.35) * wr, wc[1] + Math.sin(-a1 - Math.PI * 0.35) * wr];
          poly(f, name, inkMat, quadStroke(A, B, 0.075 * P), k);
        }
        return;
      }
      const sk = kind === 'men' ? 'man' : kind === 'women' ? 'woman' : kind;
      disc(f, name, inkMat, [cx + SH.head.c[0] * P, cy + SH.head.c[1] * P], SH.head.r * P, k);
      for (const pts of SH[sk]) poly(f, name, inkMat, map(pts), k);
    };
    // far away, a figure is one block in its outline
    const blob = (f, name, cx, cy, wF, P, k) => poly(f, name, inkMat, [[cx - wF / 2, cy], [cx + wF / 2, cy], [cx + wF / 2, cy + P], [cx - wF / 2, cy + P]], k, 0.0025);
    const fig = (f, name, kind, cx, cy, P, k) => (hi ? figure(f, name, kind, cx, cy, P, k) : blob(f, name, cx, cy, W_OF[kind === 'men' ? 'man' : kind === 'women' ? 'woman' : kind] * P, P, k));
    // an arrow pointing dir (left, right, ahead) in the box cx +- aw/2, cy +- ah/2
    const arrow = (f, dirV, cx, cy, aw, ah, k) => {
      const R = (u, v) => (dirV === 'ahead' ? [cx + v * ah * 0.5, cy + u * ah * 0.5] : dirV === 'left' ? [cx - u * aw * 0.5, cy + v * ah * 0.5] : [cx + u * aw * 0.5, cy + v * ah * 0.5]);
      const ccw = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? pts : pts.slice().reverse(); };
      if (!hi) { const a = R(-1, -0.62), b = R(1, 0.62); poly(f, 'arrow', inkMat, [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])], [Math.min(a[0], b[0]), Math.max(a[1], b[1])]], k, 0.0025); return; }
      const hw = dirV === 'ahead' ? 0.9 : Math.min(1, 0.9 * (ah / aw) * 1.4);
      poly(f, 'arrow', inkMat, ccw([R(-1, -0.18), R(1 - hw * 0.6, -0.18), R(1 - hw * 0.6, 0.18), R(-1, 0.18)]), k);
      poly(f, 'arrow', inkMat, ccw([R(1 - hw * 0.75, -0.62), R(1, 0), R(1 - hw * 0.75, 0.62)]), k);
    };
    const ring = (f, cx, cy, r, wd, k) => {
      const n = hi ? 28 : 4;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + (hi ? 0 : Math.PI / 4), a1 = ((i + 1) / n) * Math.PI * 2 + 0.04 + (hi ? 0 : Math.PI / 4);
        poly(f, 'ring', 'plastic', quadStroke([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r], wd), k, 0.004, 0.0016);
      }
      poly(f, 'ring', 'plastic', quadStroke([cx - r * 0.72, cy + r * 0.72], [cx + r * 0.72, cy - r * 0.72], wd), k, 0.004, 0.0016);
    };
    for (const f of faces) {
      const fw = Wd - 0.03, fh = H - 0.03, b0 = -H / 2 + 0.015; // (the drawing area, its bottom edge in face v)
      if (s.kind === 'restroom') {
        const brl = s.braille === 'strip' ? 0.035 : 0, avail = fh - brl, by = b0 + brl;
        if (s.pict === 'pair') {
          const P = Math.min(avail * 0.86, (fw / 2) * 0.86 / 0.56), cy = by + (avail - P) / 2;
          fig(f, 'pict', 'men', -fw / 4, cy, P, kOf('men'));
          fig(f, 'pict.w', 'women', fw / 4, cy, P, kOf('women'));
          poly(f, 'pict.bar', inkMat, [[-0.0025, cy], [0.0025, cy], [0.0025, cy + P], [-0.0025, cy + P]], kInk);
        } else {
          const round = s.plate === 'round', P = Math.min(avail * (round ? 0.62 : 0.8), fw * (round ? 0.62 : 0.8) / W_OF[s.pict === 'men' ? 'man' : s.pict === 'women' ? 'woman' : s.pict]);
          fig(f, 'pict', s.pict, 0, by + (avail - P) / 2, P, kOf(s.pict));
        }
      } else if (s.kind === 'staff') {
        const brl = s.braille === 'strip' ? 0.035 : 0, avail = Math.min(fh - brl, fw), cy = b0 + brl + (fh - brl) / 2;
        const r = avail * (s.plate === 'round' ? 0.36 : 0.42), P = r * 1.45;
        fig(f, 'pict', 'men', 0, cy - P / 2, P, lightPlate ? lin(0x1e1e20) : kInk);
        ring(f, 0, cy, r, r * 0.17, lin(0xc8283a));
      } else if (s.kind === 'office') {
        // a person at a desk
        const brl = s.braille === 'strip' ? 0.035 : 0, P = (fh - brl) * 0.9, by = b0 + brl + (fh - brl - P) / 2;
        if (hi) {
          disc(f, 'pict', inkMat, [-P * 0.25, by + P * 0.86], P * 0.11, kInk);
          poly(f, 'pict', inkMat, [[-P * 0.42, by + P * 0.36], [-P * 0.08, by + P * 0.36], [-P * 0.11, by + P * 0.72], [-P * 0.39, by + P * 0.72]], kInk);
          poly(f, 'pict', inkMat, [[-P * 0.6, by + P * 0.4], [P * 0.6, by + P * 0.4], [P * 0.6, by + P * 0.47], [-P * 0.6, by + P * 0.47]], kInk);
          for (const u of [-0.55, 0.53]) poly(f, 'pict', inkMat, [[P * u, by], [P * (u + 0.06), by], [P * (u + 0.06), by + P * 0.41], [P * u, by + P * 0.41]], kInk);
          poly(f, 'pict', inkMat, [[P * 0.12, by + P * 0.47], [P * 0.42, by + P * 0.47], [P * 0.42, by + P * 0.7], [P * 0.12, by + P * 0.7]], kInk);
        } else blob(f, 'pict', 0, by, P * 1.2, P, kInk);
      } else if (s.kind === 'arrow') {
        // the pictogram at the end away from where the arrow points; arrow at the other
        const physLeft = s.dir === 'left', dirV = s.dir === 'ahead' ? 'ahead' : (physLeft !== f.back ? 'left' : 'right');
        const P = fh * 0.8, cy = b0 + (fh - P) / 2, wP = (s.pict === 'pair' ? 1.25 : W_OF[s.pict === 'men' ? 'man' : s.pict === 'women' ? 'woman' : s.pict]) * P;
        const side = dirV === 'left' ? 1 : -1, px = side * (fw / 2 - wP / 2 - 0.01);
        if (s.pict === 'pair') {
          fig(f, 'pict', 'men', px - wP * 0.25, cy, P, kOf('men'));
          fig(f, 'pict.w', 'women', px + wP * 0.25, cy, P, kOf('women'));
        } else fig(f, 'pict', s.pict, px, cy, P, kOf(s.pict));
        const aw = Math.min(fw - wP - 0.04, fh * 1.6), ax = -side * (fw / 2 - aw / 2 - 0.01);
        arrow(f, dirV, dirV === 'ahead' ? -side * (fw / 2 - fh * 0.45) : ax, b0 + fh / 2, aw, dirV === 'ahead' ? fh * 0.8 : fh * 0.62, kInk);
      } else {
        // the open sign: a border band; open adds a warm lit panel
        const bw = 0.012, x0 = -fw / 2, x1 = fw / 2, y0 = b0, y1 = b0 + fh, kB = lin(0xf4f4f0);
        if (hi) poly(f, 'border', 'plastic', [[x0, y0], [x1, y0], [x1, y0 + bw], [x0, y0 + bw]], kB);
        if (hi) poly(f, 'border', 'plastic', [[x0, y1 - bw], [x1, y1 - bw], [x1, y1], [x0, y1]], kB);
        if (hi) poly(f, 'border', 'plastic', [[x0, y0 + bw - 0.002], [x0 + bw, y0 + bw - 0.002], [x0 + bw, y1 - bw + 0.002], [x0, y1 - bw + 0.002]], kB);
        if (hi) poly(f, 'border', 'plastic', [[x1 - bw, y0 + bw - 0.002], [x1, y0 + bw - 0.002], [x1, y1 - bw + 0.002], [x1 - bw, y1 - bw + 0.002]], kB);
        if (s.face === 'open') poly(f, 'border.lit', 'screen', [[x0 + 0.03, y0 + 0.03], [x1 - 0.03, y0 + 0.03], [x1 - 0.03, y1 - 0.03], [x0 + 0.03, y1 - 0.03]], lin(0xffb040), 0.0025);
      }
      // braille: four cells of raised dots under the pictogram
      if (s.braille === 'strip') {
        const cells = 4, cw = 0.0062, dp = 0.0025, x0 = -((cells - 1) * cw + dp) / 2, yb = b0 + 0.008;
        if (hi) for (let c = 0; c < cells; c++) for (let i = 0; i < 6; i++) {
          if (rnd() < 0.45 && !(i === 0)) continue;
          const u = x0 + c * cw + (i >= 3 ? dp : 0), v = yb + (2 - (i % 3)) * dp;
          lathe('braille', 'plastic', f.o.map((q, j) => q + f.u[j] * u + (j === 2 ? v : 0) - f.w[j] * 0.0022), f.w, [[0, 0.00075], [0.0028, 0.00075], [0.0033, 0.0004]], 8, kInk, { as: { sharp: true } });
        }
        else poly(f, 'braille', 'plastic', [[x0 - 0.001, yb - 0.001], [x0 + (cells - 1) * cw + dp + 0.001, yb - 0.001], [x0 + (cells - 1) * cw + dp + 0.001, yb + 2 * dp + 0.001], [x0 - 0.001, yb + 2 * dp + 0.001]], kInk, 0.0025);
        // (the braille's baseline over the plate's bottom edge: ADA puts it 1.22-1.52 m up)
        meta.tactile = +(yb + H / 2).toFixed(3);
      }
    }
    // the open sign's suction hook and cord
    if (s.kind === 'open') {
      const zh = H + 0.07;
      lathe('hook', 'plastic', [0, t / 2 - 0.007, zh], [0, 1, 0], [[0, 0.004], [0.004, 0.012], [0.007, 0.016]], hi ? 16 : 6, lin(0xe8eef0), { as: { wall: true } });
      if (hi) for (const sx of [-1, 1]) rod('cord.' + (sx > 0 ? 1 : 0), 'plastic', [sx * Wd * 0.4, 0, H - 0.003], [sx * 0.003, t / 2 - 0.007, zh - 0.004], 0.002, lin(0x2a2a2a), { n: hi ? 6 : 4 });
    }
    return meta;
  }
})();
