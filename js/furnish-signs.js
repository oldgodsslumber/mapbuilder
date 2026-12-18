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
})();
