// A home's low tables (HOME_FURNITURE_LIST.md 3): `coffeetable` (twelve kinds in four sizes) and `sidetable`
// (eleven kinds). Also F.homeSet(s, lod, m), what the living room's case pieces are built with. Loads after
// js/furnish-homesofas.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP } = F;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] };
  F.HOMEPAINT = [0xf0eee8, 0xe6e2d8, 0x8a9a8c, 0x2f3e52, 0xb8c4c4, 0x3a3c40, 0x9cb0b8];
  const WOOD = { colonial: ['walnut', 'cherry'], farmhouse: ['natural', 'honey'], midcentury: ['walnut', 'honey'], modern: ['whiteoak', 'espresso', 'natural'], dated: ['honey', 'cherry'] };
  // wood by the taste, or paint, or black
  F.homeWood = (s, r) => (s.finish === 'painted' ? pick(F.HOMEPAINT, r) : s.finish === 'black' ? 0x232426 : F.STAIN[pick(WOOD[s.style] || ['walnut', 'cherry', 'honey', 'espresso', 'whiteoak', 'natural'], r)]);
  F.homeSet = (s, lod, m) => {
    const hi = lod === 0, T = F.homeTools(m, hi), U = F.softTools(T, m, hi), kW = lin(s.colors.wood), wm = s.finish === 'painted' ? 'gloss' : s.finish === 'black' ? 'powder' : 'oak';
    const e = Object.assign({}, T, U, { mesh: m, hi, T, kW, wm, W: s.w, D: s.d, H: s.h, x0: -s.w / 2, x1: s.w / 2, yf: -s.d / 2, yb: s.d / 2, rnd: F.rng(s.colors.seed | 0) });
    const { box, N } = e;
    // an open case x a..b, z c..d (its top laid over, ov proud), y yA..yB: divided at xs, shelves in each
    // column at zs[i] (their tops). Gives back its bays [{ a, b, z, room }]
    e.openCase = (nm, a, b, c, d, yA, yB, o = {}) => {
      const t = o.t || 0.02, ov = o.ov == null ? 0.008 : o.ov, k = o.k || kW, mt = o.mat || wm, r = N(0.002, 0), xs = [a + t / 2, ...(o.xs || []), b - t / 2], zs = o.zs || [], bays = [];
      if (o.top !== false) box(nm + '.top', mt, a - ov, b + ov, yA - ov, yB, d - t, d, N(0.004, 0), k, AL);
      box(nm + '.side.0', mt, a, a + t, yA, yB - 0.001, c, d - t + 0.001, r, k, UP); box(nm + '.side.1', mt, b - t, b, yA, yB - 0.001, c, d - t + 0.001, r, k, UP);
      box(nm + '.bottom', mt, a + t - 0.002, b - t + 0.002, yA + 0.002, yB - 0.003, c + 0.002, c + t, r, k, AL); if (o.back !== false) box(nm + '.back', o.backMat || mt, a + t - 0.0032, b - t + 0.0032, yB - 0.012, yB - 0.0042, c + t - 0.0032, d - t + 0.0028, 0, k.map((v) => v * 0.85), { ...UP, as: { sharp: true } });
      for (let i = 1; i < xs.length - 1; i++) box(`${nm}.div.${i}`, mt, xs[i] - t / 2, xs[i] + t / 2, yA + 0.003, yB - 0.01, c + t - 0.002, d - t + 0.0015, r, k, UP);
      for (let i = 0; i + 1 < xs.length; i++) { const l = xs[i] + t / 2, q = xs[i + 1] - t / 2, Z = [c + t, ...(typeof zs[i] === 'object' ? zs[i] : zs), d - t]; for (let j = 1; j < Z.length - 1; j++) box(`${nm}.shelf.${i}.${j}`, mt, l - 0.002, q + 0.002, yA + 0.005, yB - 0.01, Z[j] - t, Z[j], r, k, AL); for (let j = 0; j + 1 < Z.length; j++) bays.push({ a: l, b: q, z: Z[j], room: Z[j + 1] - (j + 2 < Z.length ? t : 0) - Z[j], i, j }); }
      return bays;
    };
    // legs of square tube with a rail round their top
    e.tubeLegs = (nm, a, b, c, d, z, k, t = 0.022, o = {}) => { for (const [x, y, i] of T.corners(a, b, c, d)) { const sx = x === a ? 1 : -1, sy = y === c ? 1 : -1; box(`${nm}.${i}`, 'powder', Math.min(x, x + sx * t), Math.max(x, x + sx * t), Math.min(y, y + sy * t), Math.max(y, y + sy * t), 0, z, N(0.002, 0), k, UP); } const q = (z2, n) => { for (const [j, y] of [c, d - t].entries()) box(`${nm}.rail.${n}x${j}`, 'powder', a + t - 0.002, b - t + 0.002, y + 0.001, y + t - 0.001, z2 - t, z2 - 0.001, N(0.002, 0), k, AL); for (const [j, x] of [a, b - t].entries()) box(`${nm}.rail.${n}y${j}`, 'powder', x + 0.001, x + t - 0.001, c + t - 0.002, d - t + 0.002, z2 - t, z2 - 0.001, N(0.002, 0), k, FR); }; q(z, 0); if (o.low) q(o.low, 1); };
    return e;
  };
  const only = (s, slot, kinds, rest) => s[slot] !== undefined && s.kind !== undefined && !kinds.includes(s.kind) && s[slot] !== rest;
  const pal = (s, r) => ({ wood: F.homeWood(s, r), metal: pick([0x26282b, 0x26282b, 0xc9a14a, 0xc8ccd0], r), cloth: pick([0x8a5632, 0x8a8c90, 0x5a6a80, 0xc8bca8, 0x5a3622], r), stone: pick([0xe8e4dc, 0x4a4c50, 0xb8b0a4], r), seed: Math.floor(r() * 1e9) });
  const metal = (k) => (k === 0xc9a14a ? 'brass' : k === 0xc8ccd0 ? 'chrome' : 'powder');

  // ---- coffee tables --------------------------------------------------------------------------------------------------
  const CT = { turned: 'rect', pedestal: 'round', plank: 'rect', cross: 'rect', oval: 'long', shelf: 'long', glass: 'rect', block: 'rect', drum: 'round', nesting: 'round', lift: 'rect', ottoman: 'rect' };
  const SIZES = { rect: ['standard', 'large', 'square'], long: ['standard', 'large'], round: ['small', 'square'] };
  const CW = { small: [0.6, 0.75], standard: [1.0, 1.2], large: [1.3, 1.5], square: [0.8, 0.95] };
  F.family({
    id: 'coffeetable', name: 'Coffee tables', kind: 'table',
    budget: { l0: 6000, l1: 600 },
    slots: { kind: Object.keys(CT), size: Object.keys(CW), finish: ['wood', 'painted', 'black'] },
    dims: { w: (s) => CW[s.size], d: (s) => (s.size === 'standard' ? [0.52, 0.62] : s.size === 'large' ? [0.62, 0.76] : [s.w, s.w]), h: (s) => ({ block: [0.3, 0.36], lift: [0.42, 0.46], ottoman: [0.4, 0.44] }[s.kind] || [0.4, 0.46]) },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.size !== undefined && !SIZES[CT[s.kind]].includes(s.size)) out.push(`a ${s.kind} coffee table is not made ${s.size}`);
      if (s.finish === 'black' && ['turned', 'pedestal', 'plank', 'lift', 'oval'].includes(s.kind)) out.push('it is wood or painted');
      if (only(s, 'finish', ['turned', 'pedestal', 'plank', 'cross', 'shelf', 'block', 'drum', 'nesting', 'lift', 'oval'], 'wood')) out.push('no wood to finish (wood as a placeholder)');
      if (s.kind === 'oval' && s.finish === 'painted') out.push('a surfboard top is wood');
      return out;
    },
    bad: [{ kind: 'oval', size: 'small' }, { kind: 'pedestal', size: 'large' }],
    styles: {
      colonial: { kind: ['turned', 'pedestal', 'ottoman', 'plank'], finish: ['wood', 'wood', 'painted'] }, farmhouse: { kind: ['plank', 'cross', 'turned', 'ottoman'], finish: ['wood', 'painted'] }, midcentury: { kind: ['oval', 'shelf', 'nesting'], finish: ['wood'] },
      modern: { kind: ['glass', 'block', 'drum', 'nesting', 'shelf', 'ottoman', 'cross'], finish: ['wood', 'black', 'painted'] }, dated: { kind: ['lift', 'glass', 'turned', 'oval'], finish: ['wood'] },
    },
    palette: pal,
    details: (s) => ({ turned: ['top', 'leg', 'drawer'], pedestal: ['top', 'post', 'foot'], plank: ['top', 'case', 'strap'], cross: ['top', 'leg', 'stretcher'], oval: ['top', 'leg', 'rail'], shelf: ['top', 'leg', 'shelf'], glass: ['top', 'leg', 'shelf'], block: ['top', 'case', 'shelf'], drum: ['case', 'top'], nesting: ['top', 'leg', 'low'], lift: ['top', 'case', 'door'], ottoman: ['pad', 'tray', 'button'] })[s.kind],
    build(s, lod, m) {
      const e = F.homeSet(s, lod, m), { hi, T, kW, wm, W, D, H, x0, x1, yf, yb, N, box, lathe, rod, prism, ellipse, soft, side } = e, kM = lin(s.colors.metal), mm = metal(s.colors.metal), c = s.colors;
      const meta = { surfaces: [{ z: H, rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05] }], probes: [{ name: 'height', size: 'h', value: H, range: [0.28, 0.48] }], mount: 'floor', clearance: { front: 0.35, back: 0.35, side: 0.35 } }, round = (r) => (meta.surfaces[0].rect = [-r * 0.62, -r * 0.62, r * 0.62, r * 0.62]);
      switch (s.kind) {
        case 'turned': {
          const z = H - 0.024, C = T.caseTools({ mat: wm, k: kW, face: 'flat', pull: 'knob', kP: lin(0xc9a14a) }); box('top', wm, x0, x1, yf, yb, z, H, N(0.008, 0), kW, AL); T.legs('leg', wm, 'turned', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, z - 0.098, kW);
          box('apron', wm, x0 + 0.079, x1 - 0.079, yf + 0.06, yb - 0.045, z - 0.1, z + 0.001, N(0.003, 0), kW, AL); C.front('drawer', -0.2, 0.2, z - 0.095, z - 0.008, yf + 0.0605, { drawer: true, hz: z - 0.052 });
          for (const [x, y, i] of T.corners(x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03)) { const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1; box('leg.block.' + i, wm, Math.min(x, x + sx * 0.052), Math.max(x, x + sx * 0.052), Math.min(y, y + sy * 0.052), Math.max(y, y + sy * 0.052), z - 0.106, z + 0.001, N(0.003, 0), kW, UP); } break;
        }
        case 'pedestal': {
          const r = W / 2; prism('top', wm, ellipse(0, 0, r - 0.00003, r - 0.00003, N(44, 12)), H - 0.024, H, 0.008, kW); lathe('post', wm, [0, 0, 0.09], [0, 0, 1], [[0, 0.04], [0.03, 0.055], [0.08, 0.035], [0.16, 0.05], [0.2, 0.032], [H - 0.15, 0.045], [H - 0.113, 0.1]], N(20, 6), kW);
          for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, q = Math.cos(a), t = Math.sin(a); m.as('foot.' + i, wm, () => K.sweepPath(m, (hi ? [[0.034, 0.15], [0.1, 0.15], [0.17, 0.09], [r * 0.62, 0.0215], [r * 0.76, 0.0205]] : [[0.085, 0.12], [r * 0.62, 0.0215], [r * 0.76, 0.0215]]).map(([d, z]) => [q * d, t * d, z]), K.circle(0.0215, N(10, 4)), kW, [-t, q, 0]), { joint: true }); }
          round(r); break;
        }
        case 'plank': {
          // a low chest of planks with iron straps
          const n = hi ? Math.max(3, Math.round(D / 0.13)) : 1, w = (D - 0.004 * (n - 1)) / n; for (let i = 0; i < n; i++) box('top.' + i, wm, x0, x1, yf + i * (w + 0.004), yf + i * (w + 0.004) + w, H - 0.03, H, N(0.004, 0), kW, AL);
          box('case', wm, x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0.052, H - 0.029, N(0.005, 0), kW, AL); box('case.base', wm, x0 + 0.018, x1 - 0.018, yf + 0.018, yb - 0.018, 0, 0.065, N(0.005, 0), kW, AL);
          for (const q of [-1, 1]) { const x = q * W * 0.3; for (const [j, y] of [[0, yf + 0.024], [1, yb - 0.0305]]) box(`strap.${q + 1}.${j}`, 'iron', x - 0.02, x + 0.02, y, y + 0.0065, 0.07, H - 0.032, 0, lin(0x2a2a2c), SHARP); } if (hi) box('strap.latch', 'iron', -0.03, 0.03, yf + 0.02, yf + 0.031, H - 0.13, H - 0.05, 0.002, lin(0x2a2a2c));
          if (hi) { const kI = lin(0x2a2a2c), kG = kW.map((v) => v * 0.55), za = 0.067, zb = H - 0.031, np = 3; for (let i = 1; i < np; i++) { const z = za + ((zb - za) * i) / np; for (const [a, b, c9, d9] of [[x0 + 0.036, x1 - 0.036, yf + 0.0268, yf + 0.0312], [x0 + 0.036, x1 - 0.036, yb - 0.0312, yb - 0.0268], [x0 + 0.0268, x0 + 0.0305, yf + 0.036, yb - 0.036], [x1 - 0.0305, x1 - 0.0268, yf + 0.036, yb - 0.036]]) box('case.groove', wm, a, b, c9, d9, z - 0.002, z + 0.002, 0, kG, SHARP); }
            for (const q of [-1, 1]) for (let i = 0; i < 4; i++) for (const [y, g] of [[yf + 0.0245, -1], [yb - 0.0245, 1]]) lathe('strap.stud', 'iron', [q * W * 0.3, y, 0.09 + ((H - 0.15) * i) / 3], [0, g, 0], [[0, 0.0065], [0.0045, 0.0045]], 8, kI);
            for (const q of [-1, 1]) { const x = q * (W / 2 - 0.03); box('handle', 'iron', Math.min(x - q * 0.001, x + q * 0.005), Math.max(x - q * 0.001, x + q * 0.005), -0.065, 0.065, H * 0.6, H * 0.6 + 0.03, 0, kI, SHARP); for (const y of [-0.05, 0.05]) rod('handle', 'iron', [x + q * 0.004, y, H * 0.6 + 0.015], [x + q * 0.021, y, H * 0.6 - 0.005], 0.0045, kI, { n: 6 }); rod('handle', 'iron', [x + q * 0.02, -0.054, H * 0.6 - 0.004], [x + q * 0.02, 0.054, H * 0.6 - 0.004], 0.005, kI, { n: 6 }); } lathe('strap.latch', 'iron', [0, yf + 0.0205, H - 0.095], [0, -1, 0], [[0, 0.012], [0.0065, 0.01]], 10, lin(0x4a4a4e)); } break;
        }
        case 'cross': {
          const z = H - 0.036, yA = yf + 0.05, yB = yb - 0.05, w = 0.06, L = [[yA, 0], [yA + w, 0], [yB, z + 0.001], [yB - w, z + 0.001]], n = hi ? Math.max(3, Math.round(D / 0.14)) : 1, pw = (D - 0.003 * (n - 1)) / n; for (let i = 0; i < n; i++) box('top.' + i, wm, x0, x1, yf + i * (pw + 0.003), yf + i * (pw + 0.003) + pw, z, H, N(0.003, 0), kW, AL);
          for (const q of [-1, 1]) { const x = q * (W / 2 - 0.16), i = q > 0 ? 1 : 0; side(`leg.${i}.a`, wm, L, x - 0.034, x - 0.0005, 0.003, kW, { grain: [0, 0, 1], nE: 1 }); side(`leg.${i}.b`, wm, L.map(([y, v]) => [-y, v]).reverse(), x + 0.0005, x + 0.034, 0.003, kW, { grain: [0, 0, 1], nE: 1 }); box(`leg.${i}.cleat`, wm, x - 0.045, x + 0.045, yf + 0.03, yb - 0.03, z - 0.022, z + 0.0028, N(0.003, 0), kW, FR); }
          box('stretcher', wm, -W / 2 + 0.192, W / 2 - 0.192, -0.02, 0.02, z / 2 - 0.03, z / 2 + 0.03, N(0.003, 0), kW, AL); break;
        }
        case 'oval': {
          // a surfboard: pointed-round ends, thin, on splayed legs
          const n = N(44, 14), o = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = Math.cos(a), t = Math.sin(a); return [Math.sign(q) * Math.pow(Math.abs(q), 0.9) * (W / 2), Math.sign(t) * Math.pow(Math.abs(t), 0.8) * (D / 2)]; }); prism('top', wm, o, H - 0.024, H, 0.009, kW); const a = x0 + W * 0.2, b = x1 - W * 0.2, z = H - 0.055; T.legs('leg', wm, 'taper', a, b, yf + 0.09, yb - 0.09, z, kW);
          for (const [j, y] of [[0, yf + 0.1], [1, yb - 0.13]]) box('rail.' + j, wm, a + 0.004, b - 0.004, y, y + 0.03, z - 0.004, H - 0.023, N(0.004, 0), kW, AL); for (const [j, x] of [[2, a + 0.012], [3, b - 0.042]]) box('rail.' + j, wm, x, x + 0.03, yf + 0.126, yb - 0.126, z - 0.002, H - 0.0235, N(0.004, 0), kW, FR); meta.surfaces[0].rect = [-W * 0.32, -D * 0.3, W * 0.32, D * 0.3]; break;
        }
        case 'shelf': {
          const z = H - 0.026; box('top', wm, x0, x1, yf, yb, z, H, N(0.006, 0), kW, AL); for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.04, yb - 0.04)) rod('leg.' + i, wm, [x + Math.sign(x) * 0.03, y + Math.sign(y) * 0.012, 0.0015], [x, y, z + 0.004], 0.0155, kW, { n: N(12, 4) });
          const zs = 0.17; for (const [j, y] of [[0, yf + 0.04], [1, yb - 0.04]]) rod('shelf.rail.' + j, wm, [x0 + 0.032, y + Math.sign(y) * 0.007, zs], [x1 - 0.032, y + Math.sign(y) * 0.007, zs], 0.0105, kW, { n: N(10, 4) }); const n = hi ? Math.round(W / 0.075) : 1; for (let i = 0; i < n; i++) { const w = (W - 0.18) / n, a = x0 + 0.09 + i * w; box('shelf.' + i, wm, a + (hi ? 0.014 : 0), a + w - (hi ? 0.014 : 0), yf + 0.03, yb - 0.03, zs + 0.008, zs + 0.019, 0, kW, { ...FR, as: { sharp: true } }); } break;
        }
        case 'glass': {
          const t = 0.024; e.tubeLegs('leg', x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, H - 0.0105, kM, t, { low: 0.14 }); box('top', 'glass', x0, x1, yf, yb, H - 0.0118, H, N(0.002, 0), lin(0xc8dcd8)); box('shelf', s.size === 'large' ? 'oak' : 'glass', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, 0.1385, 0.1485, 0, s.size === 'large' ? lin(F.STAIN.walnut) : lin(0xc8dcd8), { ...AL, as: { sharp: true } }); break;
        }
        case 'block': {
          // low and long: a thick top wrapped down one side, an open bay
          const t = 0.05; box('case.plinth', wm, x0 + 0.06, x1 - 0.06, yf + 0.05, yb - 0.05, 0, 0.04, 0, kW.map((v) => v * 0.35), SHARP); box('shelf', wm, x0 + t - 0.003, x1 - 0.316, yf + 0.004, yb - 0.004, 0.036, 0.075, N(0.003, 0), kW, AL); box('top', wm, x0, x1, yf, yb, H - t, H, N(0.004, 0), kW, AL); box('case.side', wm, x0 + 0.001, x0 + t, yf + 0.001, yb - 0.001, 0.034, H - t + 0.002, N(0.004, 0), kW, UP); box('case', wm, x1 - 0.32, x1 - 0.012, yf + 0.012, yb - 0.012, 0.037, H - t + 0.002, N(0.004, 0), kW, AL); if (hi) box('case.gap', 'plastic', x1 - 0.318, x1 - 0.014, yf + 0.0105, yf + 0.014, 0.17, 0.176, 0, lin(0x141414), SHARP); break;
        }
        case 'drum': {
          const r = W / 2, st = s.finish === 'black'; prism('case', wm, ellipse(0, 0, r - 0.02, r - 0.02, N(44, 12)), 0, H - 0.028, 0.01, kW); prism('top', s.size === 'small' && !st ? wm : 'gloss', ellipse(0, 0, r - 0.00003, r - 0.00003, N(44, 12)), H - 0.029, H, 0.008, s.size === 'small' && !st ? kW : lin(c.stone)); if (hi) for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; rod('case.rib.' + i, wm, [Math.cos(a) * (r - 0.0205), Math.sin(a) * (r - 0.0205), 0.012], [Math.cos(a) * (r - 0.0205), Math.sin(a) * (r - 0.0205), H - 0.03], 0.009, kW, { n: 6 }); } round(r); break;
        }
        case 'nesting': {
          // two rounds, the lower one slid half under
          const mm3 = (v) => Math.round(v * 1000) / 1000, r1 = mm3(W * 0.36), r2 = mm3(W * 0.27), A = [mm3(x0 + r1), mm3(yb - r1), H, r1], B = [mm3(x1 - r2), mm3(yf + r2), H - 0.09, r2], n = N(36, 12); for (const [nm, [x, y, h, r], j] of [['top', A, 0], ['low', B, 1]]) { prism(nm, wm, ellipse(x, y, r - 0.00003, r - 0.00003, n), h - 0.022, h, 0.006, kW); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + 0.35 * (j ? -1 : 1) + (i * Math.PI * 2) / 3 + (j ? Math.PI : 0), q = Math.cos(a), t = Math.sin(a); rod(`leg.${j}.${i}`, j === 9 ? wm : mm, [x + q * r * 0.86, y + t * r * 0.86, 0.0012], [x + q * r * 0.72, y + t * r * 0.72, h - 0.018], 0.0095, kM, { n: N(10, 4) }); } }
          if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 9) meta.surfaces[0].rect = [A[0] - r1 * 0.55, A[1] - r1 * 0.3, A[0] + r1 * 0.3, A[1] + r1 * 0.55]; meta.floor = true; break;
        }
        case 'lift': {
          // a big box: doors in front, a top in two halves that lifts
          const z = H - 0.028, C = T.caseTools({ mat: wm, k: kW, face: 'lip', pull: 'knob', kP: lin(0xb8a070) }), n = W > 1.25 ? 4 : 3, cf = yf + 0.04; box('top.0', wm, x0, x1, yf, -0.0015, z, H, N(0.006, 0), kW, AL); box('top.1', wm, x0, x1, 0.0015, yb, z, H, N(0.006, 0), kW, AL); box('case', wm, x0 + 0.02, x1 - 0.02, cf, yb - 0.02, 0.05, z + 0.001, N(0.004, 0), kW, AL); box('case.kick', wm, x0 + 0.05, x1 - 0.05, cf + 0.03, yb - 0.05, 0, 0.052, 0, kW.map((v) => v * 0.6), SHARP);
          const w = (W - 0.052 - 0.004 * (n - 1)) / n; if (hi) for (let i = 0; i < n; i++) { const a = x0 + 0.026 + i * (w + 0.004); C.front('door.' + i, a, a + w, 0.058, z - 0.008, cf, { hx: i % 2 ? a : a + w, hz: z - 0.08 }); } else box('door.0', wm, x0 + 0.026, x1 - 0.026, cf - 0.019, cf, 0.058, z - 0.008, 0, kW, AL); break;
        }
        default: {
          // a big tufted ottoman, a tray on it
          const kC = lin(c.cloth), cm = c.cloth === 0x8a5632 || c.cloth === 0x5a3622 ? 'leather' : 'fabric', zb = H - 0.022; T.legs('leg', 'oak', 'bun', x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03, 0.085, lin(0x3a2618)); box('frame', cm, x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0.08, zb - 0.13, N(0.01, 0), kC); soft('pad', cm, x0, x1, yf, yb, zb - 0.134, zb, 0.045, kC.map((v) => v * 1.05), { crown: 0.006, axis: 'z' });
          const tw = Math.min(0.24, W * 0.22), td = Math.min(0.17, D * 0.3); if (hi) for (const u of [-1, 1]) for (let j = 0; j < 3; j++) lathe(`button.${u + 1}.${j}`, cm, [u * (tw + (W / 2 - tw) * 0.5), (j - 1) * D * 0.28, zb - 0.006], [0, 0, 1], [[0, 0.013], [0.008, 0.012], [0.011, 0.006]], 10, kC.map((v) => v * 0.6));
          const kT = lin(F.STAIN.walnut); T.openBox('tray', 'oak', -tw, tw, -td, td, zb - 0.004, H, kT, { t: 0.01, floorT: 0.02, r: 0.002 }); meta.surfaces = [{ z: hi ? H - 0.006 : H - 0.006, rect: [-tw + 0.03, -td + 0.03, tw - 0.03, td - 0.03] }];
        }
      }
      if (['plank', 'cross', 'lift'].includes(s.kind)) meta.surfaces[0].rect[1] += 0.05; // (its middle off the seam)
      return meta;
    },
  });

  // ---- side tables ---------------------------------------------------------------------------------------------------------
  const ST = {
    shelf: { w: [0.48, 0.58], d: [0.48, 0.58], h: [0.54, 0.62] }, drawer: { w: [0.45, 0.55], d: [0.45, 0.55], h: [0.56, 0.64] }, tilt: { w: [0.55, 0.65], d: (s) => [s.w, s.w], h: [0.66, 0.72] }, taper: { w: [0.45, 0.52], d: (s) => [s.w, s.w], h: [0.5, 0.58] }, step: { w: [0.45, 0.55], d: [0.68, 0.78], h: [0.54, 0.6] }, cee: { w: [0.42, 0.5], d: [0.28, 0.34], h: [0.58, 0.66] },
    drum: { w: [0.36, 0.44], d: (s) => [s.w, s.w], h: [0.44, 0.52] }, glass: { w: [0.45, 0.55], d: (s) => [s.w, s.w], h: [0.5, 0.58] }, narrow: { w: [0.24, 0.3], d: [0.55, 0.65], h: [0.55, 0.62] }, nest: { w: [0.52, 0.6], d: [0.38, 0.44], h: [0.52, 0.58] }, stump: { w: [0.34, 0.42], d: (s) => [s.w, s.w], h: [0.42, 0.48] },
  };
  const SWOOD = ['shelf', 'drawer', 'tilt', 'taper', 'step', 'narrow', 'nest'];
  F.family({
    id: 'sidetable', name: 'Side tables', kind: 'table',
    budget: { l0: 5000, l1: 500 },
    slots: { kind: Object.keys(ST), finish: ['wood', 'painted', 'black'] },
    dims: { w: (s) => ST[s.kind].w, d: (s) => (typeof ST[s.kind].d === 'function' ? ST[s.kind].d(s) : ST[s.kind].d), h: (s) => ST[s.kind].h },
    rules(s) { const out = []; if (only(s, 'finish', [...SWOOD, 'drum'], 'wood')) out.push('no wood to finish (wood as a placeholder)'); if (s.finish === 'black' && s.kind !== undefined && ['tilt', 'taper', 'step', 'nest'].includes(s.kind)) out.push('it is wood or painted'); return out; },
    bad: [{ kind: 'stump', finish: 'painted' }],
    styles: {
      colonial: { kind: ['shelf', 'drawer', 'tilt', 'nest'], finish: ['wood'] }, farmhouse: { kind: ['shelf', 'drawer', 'narrow', 'stump', 'tilt'], finish: ['painted', 'wood'] }, midcentury: { kind: ['taper', 'step', 'nest'], finish: ['wood'] },
      modern: { kind: ['cee', 'drum', 'glass', 'stump', 'narrow'], finish: ['wood', 'black', 'painted'] }, dated: { kind: ['step', 'shelf', 'glass', 'drawer'], finish: ['wood'] },
    },
    palette: pal,
    details: (s) => ({ shelf: ['top', 'leg', 'shelf'], drawer: ['top', 'leg', 'drawer'], tilt: ['top', 'post', 'foot'], taper: ['top', 'leg', 'rail'], step: ['top', 'shelf', 'side'], cee: ['top', 'frame', 'base'], drum: ['body', 'top'], glass: ['top', 'leg', 'ring'], narrow: ['top', 'side', 'shelf'], nest: ['top.0', 'top.1', 'top.2', 'leg'], stump: ['trunk'] })[s.kind],
    build(s, lod, m) {
      const e = F.homeSet(s, lod, m), { hi, T, kW, wm, W, D, H, x0, x1, yf, yb, N, box, lathe, rod, prism, ellipse, loft, lift } = e, kM = lin(s.colors.metal), mm = metal(s.colors.metal), rnd = e.rnd;
      const meta = { surfaces: [{ z: H, rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05] }], probes: [{ name: 'height', size: 'h', value: H, range: ST[s.kind].h }], mount: 'floor', clearance: { front: 0.2, back: 0, side: 0 } }, round = (r) => (meta.surfaces[0].rect = [-r * 0.6, -r * 0.6, r * 0.6, r * 0.6]);
      switch (s.kind) {
        case 'shelf': case 'drawer': {
          const z = H - 0.022, q = s.kind === 'shelf', leg = q && s.finish !== 'black' ? 'turned' : 'block'; box('top', wm, x0, x1, yf, yb, z, H, N(0.007, 0), kW, AL);
          for (const [x, y, i] of T.corners(x0 + 0.022, x1 - 0.022, yf + 0.022, yb - 0.022)) { const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1, cx = x + sx * 0.021, cy = y + sy * 0.021; if (leg === 'turned') { lathe('leg.' + i, wm, [cx, cy, 0], [0, 0, 1], [[0, 0.011], [0.04, 0.017], [0.09, 0.012], [0.12, 0.019], [0.185, 0.019], [0.21, 0.012], [H * 0.62, 0.018], [z - 0.1, 0.012], [z - 0.084, 0.017]], N(12, 4), kW); box('leg.block.' + i, wm, cx - 0.021, cx + 0.021, cy - 0.021, cy + 0.021, z - 0.09, z + 0.001, N(0.003, 0), kW, UP); } else box('leg.' + i, wm, cx - 0.018, cx + 0.018, cy - 0.018, cy + 0.018, 0, z + 0.001, N(0.004, 0), kW, UP); }
          box('apron', wm, x0 + 0.0585, x1 - 0.0585, yf + 0.045, yb - 0.034, q ? z - 0.075 : z - 0.12, z + 0.0015, N(0.003, 0), kW, AL); box('shelf', wm, x0 + 0.032, x1 - 0.032, yf + 0.034, yb - 0.034, 0.145, 0.163, N(0.004, 0), kW, AL);
          if (!q) { const C = T.caseTools({ mat: wm, k: kW, face: s.finish === 'black' ? 'flat' : 'lip', pull: s.finish === 'black' ? 'bar' : 'knob', kP: lin(0xc9a14a) }); C.front('drawer', x0 + 0.062, x1 - 0.062, z - 0.114, z - 0.006, yf + 0.0455, { drawer: true }); } break;
        }
        case 'tilt': {
          const r = W / 2; loft('top', wm, [[r * 0.94, H - 0.026], [r - 0.002, H - 0.018], [r - 0.00003, H - 0.004], [r - 0.004, H + 0.0], [r - 0.012, H - 0.001], [r - 0.02, H - 0.008], [r * 0.6, H - 0.0082]].map(([q, z]) => lift(ellipse(0, 0, q, q, N(44, 12)), z)), kW, { lo: [0, 2, 3] }); meta.surfaces[0].z = H - (hi ? 0.004 : 0.004);
          lathe('post', wm, [0, 0, 0.1], [0, 0, 1], [[0, 0.036], [0.03, 0.046], [0.07, 0.028], [H * 0.3, 0.02], [H * 0.42, 0.036], [H * 0.5, 0.018], [H - 0.19, 0.026], [H - 0.15, 0.05], [H - 0.124, 0.05]], N(18, 5), kW); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3, c = Math.cos(a), q = Math.sin(a); m.as('foot.' + i, wm, () => K.sweepPath(m, (hi ? [[0.028, 0.16], [0.08, 0.15], [0.13, 0.09], [0.17, 0.035], [r * 0.76, 0.0165], [r * 0.88, 0.0165]] : [[0.04, 0.14], [r * 0.76, 0.0165], [r * 0.88, 0.0165]]).map(([d, z]) => [c * d, q * d, z]), K.circle(0.0165, N(10, 4)), kW, [-q, c, 0]), { joint: true }); } round(r); break;
        }
        case 'taper': {
          const r = W / 2, sq = rnd() < 0.5, z = H - 0.022; if (sq) prism('top', wm, T.rrect(x0, x1, yf, yb, 0.06, { sx: N(3, 1), sy: N(3, 1) }), z, H, 0.007, kW); else prism('top', wm, ellipse(0, 0, r - 0.00003, r - 0.00003, N(40, 12)), z, H, 0.007, kW); const q = r * 0.62; T.legs('leg', wm, 'taper', -q, q, -q, q, z - 0.03, kW); for (const [i, y] of [[0, -q + 0.012], [1, q - 0.036]]) box('rail.' + i, wm, -q + 0.006, q - 0.006, y, y + 0.024, z - 0.034, z + 0.001, N(0.003, 0), kW, AL); for (const [i, x] of [[2, -q + 0.012], [3, q - 0.036]]) box('rail.' + i, wm, x, x + 0.024, -q + 0.034, q - 0.034, z - 0.032, z + 0.0015, N(0.003, 0), kW, FR); round(r); break;
        }
        case 'step': {
          // two levels: a shelf for the lamp behind, a table for the cup in front
          const zl = H - 0.17, ym = 0.02, t = 0.02; box('shelf', wm, x0, x1, yf, yb, zl - t, zl, N(0.006, 0), kW, AL); box('top', wm, x0, x1, ym, yb - 0.002, H - t, H, N(0.006, 0), kW, AL); T.legs('leg', wm, 'taper', x0 + 0.03, x1 - 0.03, yf + 0.05, yb - 0.05, zl - t + 0.004, kW); for (const q of [-1, 1]) box('side.' + (q + 1), wm, q > 0 ? x1 - 0.038 : x0 + 0.018, q > 0 ? x1 - 0.018 : x0 + 0.038, ym + 0.02, yb - 0.02, zl - 0.001, H - t + 0.001, N(0.003, 0), kW, FR); box('side.back', wm, x0 + 0.036, x1 - 0.036, yb - 0.032, yb - 0.021, zl - 0.0015, H - t + 0.0015, 0, kW, { ...AL, as: { sharp: true } });
          meta.surfaces = [{ z: H, rect: [x0 + 0.04, ym + 0.04, x1 - 0.04, yb - 0.04] }, { z: zl, rect: [x0 + 0.04, yf + 0.03, x1 - 0.04, ym - 0.04] }]; break;
        }
        case 'cee': {
          const t = 0.022, z = H - 0.02; box('top', kM[0] > 0.5 ? 'glass' : 'oak', x0, x1, yf, yb, z, H, N(0.003, 0), kM[0] > 0.5 ? lin(0xc8dcd8) : lin(F.STAIN.walnut), AL); for (const [i, y] of [[0, yf + 0.02], [1, yb - 0.02 - t]]) { box('frame.' + i, mm, x1 - t - 0.01, x1 - 0.01, y, y + t, 0.001, z - 0.001, N(0.002, 0), kM, UP); box('frame.arm.' + i, mm, x0 + 0.02, x1 - t - 0.008, y + 0.001, y + t - 0.001, z - t, z + 0.001, N(0.002, 0), kM, AL); box('base.' + i, mm, x0 + 0.02, x1 - t - 0.008, y + 0.001, y + t - 0.001, 0, t - 0.001, N(0.002, 0), kM, AL); }
          for (const [i, x] of [[0, x0 + 0.02], [1, x1 - t - 0.01]]) box('base.end.' + i, mm, x + 0.001, x + t - 0.001, yf + 0.018 + t, yb - 0.018 - t, 0.0015, t - 0.002, N(0.002, 0), kM, FR); break;
        }
        case 'drum': {
          const r = W / 2, slim = rnd() < 0.5, n = N(40, 12); loft('body', wm === 'oak' ? 'oak' : 'gloss', (slim ? [[0.8, 0], [0.84, 0.012], [0.62, H * 0.5], [0.84, H - 0.04], [0.84, H - 0.018]] : [[0.9, 0], [0.95, 0.012], [0.97, H * 0.5], [0.95, H - 0.04], [0.9, H - 0.018]]).map(([f, z]) => lift(ellipse(0, 0, r * f, r * f, n), z)), kW, { lo: [0, 2, 4] }); prism('top', wm === 'oak' ? 'oak' : 'gloss', ellipse(0, 0, r - 0.00003, r - 0.00003, n), H - 0.0195, H, 0.006, kW); round(r); break;
        }
        case 'glass': {
          const r = W / 2; prism('top', 'glass', ellipse(0, 0, r - 0.00003, r - 0.00003, N(44, 12)), H - 0.01, H, 0.003, lin(0xc8dcd8)); const rr = r - 0.03, ring = (nm, q, z, t) => m.as(nm, mm, () => K.torus(m, [0, 0, z], [0, 0, 1], q, t, N(40, 12), N(8, 4), kM), { joint: true }); ring('ring.0', rr, H - 0.0195, 0.0098); ring('ring.1', rr * 0.9, 0.12, 0.007); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), q = Math.sin(a), f = (z) => rr * (1.0 - 0.13 * (1 - z / H)); rod('leg.' + i, mm, [c * f(0), q * f(0), 0.0008], [c * f(H - 0.02), q * f(H - 0.02), H - 0.014], 0.0085, kM, { n: N(10, 4) }); } round(r); break;
        }
        case 'narrow': {
          const t = 0.018; box('top', wm, x0, x1, yf, yb, H - t, H, N(0.004, 0), kW, FR); for (const [i, y] of [[0, yf + 0.02], [1, yb - 0.02 - t]]) box('side.' + i, wm, x0 + 0.012, x1 - 0.012, y, y + t, 0, H - t + 0.001, N(0.003, 0), kW, UP); for (const [i, z] of [[0, 0.1], [1, 0.34]]) box('shelf.' + i, wm, x0 + 0.014, x1 - 0.014, yf + 0.018 + t, yb - 0.018 - t, z - t, z, N(0.002, 0), kW, FR); if (hi) { let y = yf + 0.06, i = 0; while (y < yb - 0.24) { const w = 0.02 + rnd() * 0.025, h = 0.15 + rnd() * 0.05; box('book.' + i++, 'gloss', x0 + 0.03, x0 + 0.03 + 0.12 + rnd() * 0.05, y, y + w - 0.001, 0.34, 0.34 + h, 0.002, lin(pick([0x7a2a26, 0x2a4a6a, 0x3a5a3e, 0xc8a050, 0xe4ddcc, 0x4a3a5a], rnd))); y += w; } } break;
        }
        case 'nest': {
          // three, each sliding under the next
          for (let i = 0; i < 3; i++) { const g = i * 0.045, a = x0 + g, b = x1 - g, h = H - i * 0.055, y0 = yf + i * 0.02 - 0.0, y1 = yb - 0.02 * (2 - i) - i * 0.0, off = -i * 0.035, z = h - 0.016, ya = y0 + off + 0.07, yc = y1 + off; box('top.' + i, wm, a, b, ya, yc, z, h, N(0.004, 0), kW, AL); for (const [x, y, j] of T.corners(a + 0.01, b - 0.01, ya + 0.012, yc - 0.012)) { const sx = x < 0 ? 1 : -1, sy = j < 2 ? 1 : -1; box(`leg.${i}.${j}`, wm, Math.min(x, x + sx * 0.022), Math.max(x, x + sx * 0.022), Math.min(y, y + sy * 0.022), Math.max(y, y + sy * 0.022), 0, z + 0.001, N(0.002, 0), kW, UP); } box(`rail.${i}`, wm, a + 0.03, b - 0.03, yc - 0.03, yc - 0.016, z - 0.03, z + 0.0015, 0, kW, { ...AL, as: { sharp: true } }); }
          meta.surfaces[0].rect = [x0 + 0.04, yf + 0.11, x1 - 0.04, yb - 0.08]; meta.floor = true; break;
        }
        default: {
          // a section of a tree, its bark off
          const r = W / 2, n = N(32, 14), w = rnd() * 6, o = (f, z) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = r * f * (0.95 + 0.05 * Math.sin(a * 3 + w) * Math.cos(a * 2 + w * 2)) - r * 0.0; return [Math.cos(a) * q, Math.sin(a) * q, z]; }); K.wood(m, [0, 0, 1], () => loft('trunk', 'oak', [o(0.97, 0), o(1, 0.012), o(0.95, H * 0.4), o(0.97, H * 0.75), o(0.96, H - 0.008), o(0.94, H)], lin(pick([0xa87a4a, 0x7a5232, 0xc8a070], rnd)), { crease: [5], lo: [0, 5] })); round(r * 0.8);
        }
      }
      return meta;
    },
  });
})();
