// Shop fixtures for clothes and gifts in the furniture catalog (INTERIORS_GUIDE.md 4, "Boutique,
// gift shop and outfitter"): one family, `apparel`. The round rack (a ring rail on a post and a
// weighted base, garments hanging all round it), the four-way rack (four arms from a post on a
// cross foot, garments facing out along each), the wall bay (a slatwall panel with a hang rail, or
// two, on brackets and the garments side by side along it; a shelf of folded stacks over the top
// one), the display table (a wood top on four legs, folded stacks or boxed gifts on it), the fitting
// room (a three-sided booth, its curtain half drawn on a rod across the front, a bench, a hook and a
// mirror inside) and the floor mirror (a framed glass on a hinged back leg). Unnamed brands only.
// Back toward +y, front toward -y. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;

  const AK = {
    round: { w: [1.3, 1.7], d: [1.3, 1.7], h: [1.2, 1.45] },
    fourway: { w: [1.2, 1.5], d: [1.2, 1.5], h: [1.3, 1.6] },
    wall: { w: [0.9, 2.4], d: [0.5, 0.6], h: [2.1, 2.4] },
    table: { w: [0.9, 1.8], d: [0.6, 0.9], h: [0.72, 0.9] },
    fitting: { w: [0.9, 1.2], d: [1.0, 1.4], h: [2.1, 2.4] },
    mirror: { w: [0.5, 0.8], d: [0.35, 0.45], h: [1.6, 1.9] },
  };
  const dim = (k) => (s) => (s.kind === 'round' && k === 'd' ? [0, 0] : AK[s.kind][k]);
  // (clothes: denim, black, gray, cream, rust, olive, navy, plum, a print's blush; gift boxes)
  const CLOTH = [0x2a3a5a, 0x1e1e22, 0x6a6c70, 0xe8e2d4, 0x9a4a2c, 0x5a6034, 0x1e2a44, 0x5a2a4a, 0xd8a8a0, 0xb8b0a0, 0x3a5a7a];
  const GIFT = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a, 0xf2f0ea, 0x8a5aa8, 0xe8742a, 0x2a8a8a];
  const CURTAIN = [0x6a6c70, 0x2a3550, 0x8a3e26, 0x5a6034, 0xd8cfb8, 0x4a2e3c];
  const PANEL = [0xf2f0ea, 0xe0dcd4, 0x2e3032, 0xd8cfb8];

  F.family({
    id: 'apparel', name: 'Clothes and gift fixtures', kind: 'shelving',
    budget: (s) => ({ l0: { round: 26000, fourway: 22000, wall: 30000, table: 14000, fitting: 16000, mirror: 5000 }[s.kind], l1: { round: 2600, fourway: 2200, wall: 2600, table: 1200, fitting: 1400, mirror: 400 }[s.kind] }),
    slots: {
      kind: Object.keys(AK),
      finish: ['chrome', 'black', 'brass', 'wood'],
      hang: ['single', 'double'],
      goods: ['clothes', 'folded', 'gifts', 'books'],
      // (a phone shop's demo table: the handsets on their stands, each on a security cable)
      demo: ['none', 'phones', 'laptops'],
    },
    late: ['demo'],
    dims: { w: dim('w'), d: dim('d'), h: dim('h') },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('hang') && s.kind !== 'wall' && s.hang !== 'single') out.push('only a wall bay hangs double (single as a placeholder)');
      if (def('goods')) {
        const ok = { round: ['clothes'], fourway: ['clothes'], wall: ['clothes', 'folded'], table: ['folded', 'gifts', 'books'], fitting: ['clothes'], mirror: ['clothes'] }[s.kind];
        if (!ok.includes(s.goods)) out.push(`a ${s.kind} holds ${ok.join(' or ')}`);
      }
      if (def('finish') && ['round', 'fourway'].includes(s.kind) && s.finish === 'wood') out.push('a clothes rack is metal');
      if (def('demo') && s.demo !== 'none' && (s.kind !== 'table' || s.goods !== 'gifts')) out.push('phones and laptops are set out on a gift table (none as a placeholder)');
      if (def('finish') && s.kind === 'table' && !['wood', 'black'].includes(s.finish)) out.push('a display table is wood or black');
      return out;
    },
    bad: [{ kind: 'round', hang: 'double' }, { kind: 'table', goods: 'clothes' }, { kind: 'fourway', finish: 'wood' }],
    styles: {
      boutique: { finish: ['brass', 'black', 'chrome', 'wood'] },
      outfitter: { finish: ['black', 'wood'] },
      gifts: { kind: ['table', 'wall'], goods: ['gifts', 'folded'], finish: ['wood', 'black'] },
      // (a bookshop's new-releases table: stacks and face-up copies on little stands; VENUE_FIXTURES_PLAN.md 3b)
      books: { kind: ['table'], goods: ['books'], finish: ['wood'] },
    },
    palette(s, r) {
      return { wood: F.STAIN[pick(['natural', 'honey', 'walnut', 'whiteoak', 'espresso'], r)], panel: pick(PANEL, r), curtain: pick(CURTAIN, r), seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return ({
        round: ['base', 'post', 'ring', 'arm', 'garment'],
        fourway: ['foot', 'post', 'arm', 'cap', 'garment'],
        wall: ['panel', 'bracket', 'rail', 'garment', ...(s.goods === 'folded' ? ['shelf', 'stack'] : [])],
        table: ['top', 'leg', ...(s.demo === 'phones' ? ['stand', 'phone', 'screen', 'cable'] : s.demo === 'laptops' ? ['laptop', 'lid', 'screen', 'cable'] : (s.goods === 'books' ? ['book', 'stand'] : [s.goods === 'gifts' ? 'gift' : 'stack']))],
        fitting: ['wall', 'rod', 'curtain', 'bench', 'hook', 'mirror'],
        mirror: ['frame', 'glass', 'leg'],
      })[s.kind];
    },
    build: (s, lod, m) => buildApparel(s, lod, m),
  });

  function buildApparel(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, kRub } = T, R = F.rng(s.colors.seed | 0), J = F.rng((s.colors.seed | 0) + 101); // (J: L0's own jitter, so the levels' shared rolls stay in step)
    const W = s.w, D = s.kind === 'round' ? s.w : s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const FIN = { chrome: [lin(F.CHROME), 'chrome'], black: [lin(0x26272a), 'powder'], brass: [lin(0xc9a14a), 'brass'], wood: [lin(0x26272a), 'powder'] }[s.finish] || [lin(F.CHROME), 'chrome'];
    const [kM, mM] = FIN, kW = lin(s.colors.wood);
    const cloth = () => lin(pick(CLOTH, J));
    // a box turned a about z (centre c, half sizes along its own x, y, z)
    const obox = (name, mat, c, a, hx, hy, hz, k, r = 0) => m.as(name, mat, () => K.rbox(m, c, [Math.cos(a), Math.sin(a), 0], hx, [-Math.sin(a), Math.cos(a), 0], hy, [0, 0, 1], hz, hi ? r : 0, k), { joint: true });
    // a garment on a hanger: its outline across the shoulders (u, a level unit vector), sloping from
    // the neck at its top (c: the neck's point, the rail's underside) down to the shoulders' width
    // 2hw, its length len, its thickness 2t; at L1 a plain box
    const garment = (name, c, u, hw, len, t, k) => {
      if (!hi) { obox(name, 'fabric', [c[0], c[1], c[2] - len / 2], Math.atan2(u[1], u[0]), hw, t, len / 2, k); return; }
      const w = [-u[1], u[0], 0], sl = Math.min(0.08, len * 0.12);
      const out = [[-hw, 0], [hw, 0], [hw, len - sl], [0.06, len], [-0.06, len], [-hw, len - sl]];
      m.as(name, 'fabric', () => F.slab(m, { o: [c[0], c[1], c[2] - len], u, v: [0, 0, 1], w }, F.densify(out, 0.2), -t, t, 0.004, k, { nE: 1, nT: 1 }), { joint: true });
    };
    // a stack of folded clothes: layers 3-4 cm thick, each a little off the one under it (one block at L1)
    const stack = (name, cx, cy, z, hw, hd, h, k) => {
      if (!hi) { box(name, 'fabric', cx - hw, cx + hw, cy - hd, cy + hd, z, z + h, 0, k); return; }
      const n = Math.max(2, Math.round(h / 0.035)), lh = h / n;
      for (let i = 0; i < n; i++) { const ox = (J() - 0.5) * 0.012, oy = (J() - 0.5) * 0.012; box(name, 'fabric', cx - hw + ox, cx + hw + ox, cy - hd + oy, cy + hd + oy, z + i * lh, z + (i + 1) * lh + (i < n - 1 ? 0.001 : 0), 0.008, k); }
    };
    const probes = [];
    let meta = { mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.9 } };
    switch (s.kind) {
      case 'round': {
        // a weighted round base on the floor, a post up its middle, two arms across at the top and
        // the ring rail on them (24 straight lengths); the garments hang from the ring, shoulders
        // across it, each one's top just under the rail
        const rr = W / 2 - 0.24, zr = H - 0.02, tr = 0.013, nS = N(24, 12);
        lathe('base', mM, [0, 0, 0], [0, 0, 1], [[0, 0.3], [0.025, 0.3], [0.035, 0.26]], N(28, 10), kM);
        rod('post', mM, [0, 0, 0.034], [0, 0, zr + 0.01], 0.019, kM, { n: N(12, 6) });
        for (let i = 0; i < 2; i++) { const a = (i * Math.PI) / 2; rod('arm.' + i, mM, [-Math.cos(a) * (rr + 0.006), -Math.sin(a) * (rr + 0.006), zr], [Math.cos(a) * (rr + 0.006), Math.sin(a) * (rr + 0.006), zr], 0.011, kM, { n: N(8, 4) }); }
        for (let i = 0; i < nS; i++) {
          const a0 = (2 * Math.PI * i) / nS, a1 = (2 * Math.PI * (i + 1)) / nS, e = 0.004;
          rod('ring.' + i, mM, [Math.cos(a0 - e) * rr, Math.sin(a0 - e) * rr, zr], [Math.cos(a1 + e) * rr, Math.sin(a1 + e) * rr, zr], tr, kM, { n: N(8, 4) });
        }
        // (about one garment every 6 cm round the ring, the hang a top's or a dress's)
        // (spaced by their inner ends, where the ring's round brings them closest)
        const gl = Math.min(1.0, zr - 0.3) * (0.7 + 0.25 * R()), gt = zr - tr + 0.004, ri = rr - 0.22, ng = hi ? Math.floor((2 * Math.PI * ri) / 0.031) : 12;
        for (let i = 0; i < ng; i++) {
          const a = (2 * Math.PI * (i + 0.5)) / ng, l = gl * (hi ? 0.85 + 0.3 * J() : 1);
          garment('garment.' + i, [Math.cos(a) * rr, Math.sin(a) * rr, gt], [Math.cos(a), Math.sin(a), 0], 0.22, Math.min(l, gt - 0.1), hi ? 0.0135 : (Math.PI * ri) / ng - 0.003, cloth());
        }
        probes.push({ name: 'height', size: 'h', value: zr + tr, range: [AK.round.h[0] - 0.03, AK.round.h[1]] });
        meta = { mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 0.8 } };
        break;
      }
      case 'fourway': {
        // a cross foot on four glides, a square post, four arms out from its top (each a little
        // lower than the last, a waterfall's stagger), a cap on the post; the garments face out
        // along each arm, the first past the next arm's
        const zt = H - 0.03, kC = kM, pr = 0.02;
        for (const [ax, j] of [[0, 0], [1, 1]]) {
          const l = Math.min(W, D) * 0.32;
          if (ax === 0) box('foot.' + j, mM, -l, l, -0.025, 0.025, 0.012, 0.045, N(0.004, 0), kC);
          else box('foot.' + j, mM, -0.025, 0.025, -l, l, 0.012, 0.045, N(0.004, 0), kC);
          for (const sg of [-1, 1]) { const x = ax === 0 ? sg * (l - 0.03) : 0, y = ax === 1 ? sg * (l - 0.03) : 0; lathe('foot.glide.' + j + '.' + (sg + 1), 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.02], [0.0125, 0.02]], N(10, 6), kRub); }
        }
        box('post', mM, -pr, pr, -pr, pr, 0.044, zt, N(0.004, 0), kC);
        box('cap', mM, -pr - 0.006, pr + 0.006, -pr - 0.006, pr + 0.006, zt, zt + 0.02, N(0.005, 0), kC);
        const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], gl = Math.min(0.95, H - 0.45) * (0.75 + 0.2 * R());
        dirs.forEach(([dx, dy], i) => {
          const za = zt - 0.05 - 0.07 * i, L = (dx ? W : D) / 2 - 0.02, a = [dx * (pr - 0.002), dy * (pr - 0.002), za], b = [dx * L, dy * L, za];
          rod('arm.' + i, mM, a, b, 0.011, kC, { n: N(8, 4) });
          const g0 = 0.26, n = hi ? Math.max(3, Math.floor((L - 0.03 - g0) / 0.055)) : 1, step = (L - 0.03 - g0) / n, gt = za - 0.011 + 0.004;
          for (let k = 0; k < n; k++) {
            const u = g0 + step * (k + 0.5);
            if (hi) garment('garment.' + i + '.' + k, [dx * u, dy * u, gt], [-dy, dx, 0], 0.22, gl * (0.9 + 0.15 * J()), 0.018, cloth());
            else obox('garment.' + i + '.' + k, 'fabric', [dx * u, dy * u, gt - gl / 2], Math.atan2(dy, dx), step * n / 2, 0.22, gl / 2, cloth(), 0.004);
          }
        });
        probes.push({ name: 'height', size: 'h', value: zt + 0.02, range: [AK.fourway.h[0] - 0.02, AK.fourway.h[1] + 0.02] });
        meta = { mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 0.8 } };
        break;
      }
      case 'wall': {
        // the slatwall panel against the wall, brackets out of it, a hang rail on them 0.3 m out (two
        // in a double hang), the garments side by side along it; folded: a shelf of stacks over the
        // top rail
        const kP = lin(s.colors.panel), pt = 0.02, yP = yb - pt, yr = yb - 0.3;
        box('panel', 'slatwall', x0, x1, yP, yb, 0, H, N(0.004, 0), kP, { as: { wall: true } });
        const rails = s.hang === 'double' ? [Math.min(H - 0.35, 1.95), 1.02] : [Math.min(H - 0.45, 1.72)];
        const lens = s.hang === 'double' ? [0.8, 0.68] : [Math.min(1.15, rails[0] - 0.4)];
        rails.forEach((zr, j) => {
          for (const [x, i] of [[x0 + 0.06, 0], [x1 - 0.06, 1]]) box('bracket.' + j + '.' + i, mM, x - 0.006, x + 0.006, yr - 0.02, yP + 0.001, zr - 0.03, zr + 0.012, N(0.003, 0), kM);
          rod('rail.' + j, mM, [x0 + 0.03, yr, zr], [x1 - 0.03, yr, zr], 0.013, kM, { n: N(10, 5) });
          const n = hi ? Math.floor((W - 0.2) / 0.06) : 1, pitch = (W - 0.2) / n, gt = zr - 0.013 + 0.004, gl = Math.min(lens[j] * (0.9 + 0.15 * R()), j === 0 && rails.length > 1 ? rails[0] - rails[1] - 0.07 : 9);
          for (let i = 0; i < n; i++) {
            const x = x0 + 0.1 + pitch * (i + 0.5), ya = yr - 0.22, yz = Math.min(yr + 0.22, yP - 0.004);
            if (hi) garment('garment.' + j + '.' + i, [x, (ya + yz) / 2, gt], [0, 1, 0], (yz - ya) / 2, gl * (0.9 + 0.15 * J()), 0.018, cloth());
            else box('garment.' + j + '.' + i, 'fabric', x0 + 0.1, x1 - 0.1, ya, yz, gt - gl, gt, 0, cloth());
          }
        });
        if (s.goods === 'folded') {
          const zs = rails[0] + 0.2, sd = 0.34;
          box('shelf', s.finish === 'wood' ? 'oak' : mM, x0 + 0.02, x1 - 0.02, yP - sd, yP + 0.001, zs, zs + 0.025, N(0.003, 0), s.finish === 'wood' ? kW : kM);
          const n = Math.max(2, Math.floor((W - 0.1) / 0.36));
          for (let i = 0; i < n; i++) {
            const c = x0 + 0.05 + ((W - 0.1) * (i + 0.5)) / n, h = Math.min(0.24, H - zs - 0.08) * (0.6 + 0.4 * R());
            stack('stack.' + i, c, yP - sd / 2 + 0.005, zs + 0.025, 0.15, sd / 2 - 0.025, h, cloth());
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: AK.wall.h });
        // (fixed to the wall: its panel screwed to it, the rails' load hung there)
        meta = { mount: 'floor', wall: true, clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
      case 'table': {
        // a wood (or black) top on four square legs, an apron under it; folded stacks or boxed gifts
        // spread on the top
        let bTop = 0;
        const kT = s.finish === 'wood' ? kW : lin(0x26272a), mT = s.finish === 'wood' ? 'oak' : 'powder', tt = 0.035, lg = 0.05;
        box('top', mT, x0, x1, yf, yb, H - tt, H, N(0.006, 0), kT);
        for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05 - lg, yf + 0.05, yb - 0.05 - lg)) box('leg.' + i, mT, x, x + lg, y, y + lg, 0, H - tt + 0.002, N(0.004, 0), kT);
        if (s.demo === 'phones') {
          // the handsets in rows across the top: each on a low black stand, its screen lit, a coiled
          // security cable from the stand's back down through the top
          const ph = [0.3, 0.32], nx = Math.max(1, Math.floor((W - 0.1) / ph[0])), ny = Math.max(1, Math.floor((D - 0.1) / ph[1])), kS = lin(0x1c1d20), kC = lin(0x3a3c40);
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const cx = x0 + 0.05 + ((W - 0.1) * (i + 0.5)) / nx, cy = yf + 0.05 + ((D - 0.1) * (j + 0.5)) / ny, k = i * ny + j, tab = R() < 0.2;
            const pw = tab ? 0.17 : 0.075, pd = tab ? 0.24 : 0.155;
            // (far off, one slab for the handset on its stand)
            box('stand.' + k, 'powder', cx - pw / 2 - 0.012, cx + pw / 2 + 0.012, cy - pd / 2 - 0.012, cy + pd / 2 + 0.012, H, H + (hi ? 0.01 : 0.019), N(0.003, 0), kS);
            if (!hi) continue;
            box('phone.' + k, 'powder', cx - pw / 2, cx + pw / 2, cy - pd / 2, cy + pd / 2, H + 0.01, H + 0.019, 0.003, kS);
            box('screen.' + k, 'mirror', cx - pw / 2 + 0.004, cx + pw / 2 - 0.004, cy - pd / 2 + 0.006, cy + pd / 2 - 0.006, H + 0.019, H + 0.022, 0, lin(pick([0x2a5a9a, 0x3a7a6a, 0x6a3a8a, 0x1a4a7a], R)), SHARP);
            box('cable.' + k, 'powder', cx - 0.004, cx + 0.004, cy + pd / 2 + 0.012, Math.min(yb - 0.03, cy + pd / 2 + 0.09), H, H + 0.008, 0, kC);
          }
        } else if (s.demo === 'laptops') {
          // (an electronics store's: laptops open in rows facing the front, each screen lit, a
          // security cable from its side down through the top; far off, a slab and its lid)
          const lp = [0.42, 0.42], nx = Math.max(1, Math.floor((W - 0.1) / lp[0])), ny = Math.max(1, Math.floor((D - 0.1) / lp[1])), kA = lin(pick([0xb8bcc0, 0x2a2b2e, 0x8a8e94], R)), kC = lin(0x3a3c40);
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const cx = x0 + 0.05 + ((W - 0.1) * (i + 0.5)) / nx, cy = yf + 0.05 + ((D - 0.1) * (j + 0.5)) / ny, k = i * ny + j, lw = 0.33, ld = 0.23, ly = cy + ld / 2;
            box('laptop.' + k, 'powder', cx - lw / 2, cx + lw / 2, cy - ld / 2, cy + ld / 2, H, H + 0.018, N(0.004, 0), kA);
            box('lid.' + k, 'powder', cx - lw / 2, cx + lw / 2, ly - 0.008, ly, H + 0.018, H + 0.24, N(0.003, 0), kA);
            if (!hi) continue;
            box('screen.' + k, 'mirror', cx - lw / 2 + 0.012, cx + lw / 2 - 0.012, ly - 0.011, ly - 0.008, H + 0.03, H + 0.228, 0, lin(pick([0x2a5a9a, 0x3a7a6a, 0x6a3a8a, 0x1a4a7a], R)), SHARP);
            box('cable.' + k, 'powder', cx + lw / 2, Math.min(x1 - 0.03, cx + lw / 2 + 0.05), cy - 0.004, cy + 0.004, H, H + 0.008, 0, kC);
          }
        } else {
        const gp = s.goods === 'gifts' ? [0.26, 0.24] : s.goods === 'books' ? [0.19, 0.25] : [0.38, 0.36], nx = Math.max(1, Math.floor((W - 0.1) / gp[0])), ny = Math.max(1, Math.floor((D - 0.1) / gp[1]));
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const cx = x0 + 0.05 + ((W - 0.1) * (i + 0.5)) / nx, cy = yf + 0.05 + ((D - 0.1) * (j + 0.5)) / ny, k = i * ny + j;
          if (s.goods === 'books') {
            // a stack of one title (same cover), or a copy standing face-up on a little wire easel
            const BK = [0x8a2020, 0x1e3a6a, 0x2a5a3a, 0xe8e0c8, 0x1e1e20, 0xc89a30, 0x6a4a8a, 0xd06030, 0x4a6a8a], St = F.rng((s.colors.stock ?? s.colors.seed) + k * 13), kb = lin(pick(BK, St)), bw = 0.14 + 0.03 * St(), bd = 0.19 + 0.03 * St();
            if ((i + j) % 3 === 1) {
              const yb0 = cy + 0.03, a = 0.3;
              if (hi) box('stand.' + k, 'powder', cx - 0.05, cx + 0.05, yb0 - 0.004, yb0 + 0.06, H, H + 0.006, 0, lin(0x26272a), SHARP);
              const ca = Math.cos(a), sa = Math.sin(a), bh = Math.min(bd, 0.24), yc = yb0 + 0.012 + sa * bh / 2;
              bTop = Math.max(bTop, H + 0.006 + ca * bh + sa * 0.01);
              if (hi) m.as('book.' + k, 'paper', () => K.rbox(m, [cx, yc, H + 0.006 + ca * bh / 2], [1, 0, 0], bw / 2, [0, ca, -sa], 0.01, [0, sa, ca], bh / 2, 0, kb), { joint: true });
            } else {
              const n = 3 + Math.floor(St() * 6), hh = 0.022 + 0.012 * St();
              bTop = Math.max(bTop, H + n * hh);
              if (hi) for (let q = 0; q < n; q++) box('book.' + k, 'paper', cx - bw / 2 + (St() - 0.5) * 0.008, cx + bw / 2 + (St() - 0.5) * 0.008, cy - bd / 2, cy + bd / 2, H + q * hh, H + (q + 1) * hh + (q < n - 1 ? 0.001 : 0), 0, kb, SHARP);
            }
          } else if (s.goods === 'gifts') {
            const bw = 0.1 + 0.12 * R(), bd = 0.08 + 0.1 * R(), bh = 0.06 + 0.16 * R();
            box('gift.' + k, 'carton', cx - bw / 2, cx + bw / 2, cy - bd / 2, cy + bd / 2, H, H + bh, N(0.004, 0), lin(pick(GIFT, R)));
          } else stack('stack.' + k, cx, cy, H, 0.15, 0.13, 0.08 + 0.14 * R(), cloth());
        }
        }
        if (s.goods === 'books' && !hi && s.demo !== 'phones' && s.demo !== 'laptops') if (bTop > H) box('book', 'paper', x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05, H, bTop, 0, lin(0x8a6a5a));
        probes.push({ name: 'height', size: 'h', value: H, range: AK.table.h });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.9 } };
        break;
      }
      case 'fitting': {
        // the booth: its back and two sides (panels on the floor), the rod across the front's top
        // and the curtain half drawn on it, a bench against the back, a hook and a mirror on a side
        const kP = lin(s.colors.panel), t = 0.04, zrod = Math.min(H - 0.15, 2.05);
        box('wall.back', 'plyedge', x0, x1, yb - t, yb, 0, H, N(0.004, 0), kP);
        box('wall.left', 'plyedge', x0, x0 + t, yf, yb - t + 0.001, 0, H, N(0.004, 0), kP);
        box('wall.right', 'plyedge', x1 - t, x1, yf, yb - t + 0.001, 0, H, N(0.004, 0), kP);
        rod('rod', mM, [x0 + t - 0.001, yf + 0.04, zrod], [x1 - t + 0.001, yf + 0.04, zrod], 0.012, kM, { n: N(8, 4) });
        const cw = (W - 2 * t) * 0.45;
        box('curtain', 'velvet', x0 + t + 0.002, x0 + t + cw, yf + 0.015, yf + 0.065, 0.02, zrod - 0.012 + 0.003, N(0.01, 0), lin(s.colors.curtain));
        box('bench', 'oak', x0 + t + 0.02, x1 - t - 0.02, yb - t - 0.36, yb - t + 0.001, 0.42, 0.46, N(0.004, 0), kW);
        for (const [x, i] of [[x0 + t + 0.06, 0], [x1 - t - 0.06, 1]]) box('bench.leg.' + i, 'oak', x - 0.02, x + 0.02, yb - t - 0.34, yb - t - 0.3, 0, 0.421, N(0.003, 0), kW);
        box('hook', 'brass', -0.015, 0.015, yb - t - 0.06, yb - t + 0.001, 1.62, 1.66, N(0.004, 0), lin(0xc9a14a));
        box('mirror', 'mirror', x1 - t - 0.008, x1 - t + 0.001, yf + 0.25, Math.min(yb - t - 0.15, yf + 0.25 + 0.45), 0.55, 1.95, 0, lin(0xe8eef0), SHARP);
        probes.push({ name: 'height', size: 'h', value: H, range: AK.fitting.h });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
      case 'mirror': {
        // a tall framed glass leaning a little back, held by a leg hinged at its top
        const kF = s.finish === 'wood' ? kW : kM, mF = s.finish === 'wood' ? 'oak' : mM, ft = 0.04, fd = 0.03, yG = yf + 0.06;
        box('frame.l', mF, x0, x0 + ft, yG, yG + fd, 0, H, N(0.004, 0), kF);
        box('frame.r', mF, x1 - ft, x1, yG, yG + fd, 0, H, N(0.004, 0), kF);
        box('frame.t', mF, x0 + ft - 0.001, x1 - ft + 0.001, yG, yG + fd, H - ft, H, N(0.004, 0), kF);
        box('frame.b', mF, x0 + ft - 0.001, x1 - ft + 0.001, yG, yG + fd, 0, ft, N(0.004, 0), kF);
        box('glass', 'mirror', x0 + ft - 0.001, x1 - ft + 0.001, yG + 0.01, yG + 0.016, ft - 0.001, H - ft + 0.001, 0, lin(0xe8eef0), SHARP);
        box('frame.back', 'plyedge', x0 + ft - 0.001, x1 - ft + 0.001, yG + 0.016, yG + fd, ft - 0.001, H - ft + 0.001, 0, lin(0x6a5a48), SHARP);
        T.tslab('leg', mF, -0.06, 0.06, [0, yG + fd - 0.004, H * 0.7], [0, yb - 0.04, 0.025], 0.02, kF);
        box('leg.foot', 'rubber', -0.07, 0.07, yb - 0.07, yb, 0, 0.035, N(0.004, 0), kRub);
        probes.push({ name: 'height', size: 'h', value: H, range: AK.mirror.h });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
    }
    return Object.assign({ probes }, meta);
  }
})();
