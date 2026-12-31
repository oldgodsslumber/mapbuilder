// A home's bedroom beside the bed (HOME_FURNITURE_LIST.md 2): `nightstand`, `homedresser` (chests of drawers,
// dressers, a vanity table), `homewardrobe`, `bedgoods` (what stands at the foot of a bed, mirrors, and the
// things on the tops) and `homerug` (rugs for any room). Back to the wall at +y, front toward -y.
// Loads after js/furnish-homekit.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP, WALL } = F;

  const PAINT = [0xf0eee8, 0xe6e2d8, 0x8a9a8c, 0x2f3e52, 0xb8c4c4, 0x3a3c40, 0xd8c08a, 0x9cb0b8];
  const WOOD = ['walnut', 'cherry', 'honey', 'espresso', 'whiteoak', 'natural'];
  const PULLS = ['knob', 'bar', 'bail', 'cup', 'wood', 'mixed', 'none'], FACES = ['flat', 'shaker', 'lip'];
  const only = (s, slot, kinds, rest) => s[slot] !== undefined && s.kind !== undefined && !kinds.includes(s.kind) && s[slot] !== rest;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] };
  const casePal = (s, r) => ({ wood: s.finish === 'painted' ? pick(PAINT, r) : F.STAIN[pick(WOOD, r)], top: F.STAIN[pick(['walnut', 'honey', 'natural'], r)], pull: s.pull === 'bar' ? pick([0xd8dadc, 0x2a2a2a, 0xc9a14a], r) : pick([0xc9a14a, 0xb8a070, 0x3a3430], r), seed: Math.floor(r() * 1e9) });
  // the tastes' finishes and fronts, for every case family
  const LOOK = {
    colonial: { finish: ['wood', 'wood', 'painted'], face: ['lip', 'shaker'], pull: ['bail', 'knob'] }, farmhouse: { finish: ['painted', 'wood'], face: ['shaker', 'flat'], pull: ['knob', 'cup', 'wood', 'mixed'] },
    midcentury: { finish: ['wood'], face: ['flat'], pull: ['none', 'wood', 'bar'] }, modern: { finish: ['painted', 'wood'], face: ['flat'], pull: ['none', 'bar'] }, dated: { finish: ['wood'], face: ['lip', 'shaker', 'flat'], pull: ['bail', 'knob', 'bar'] },
  };
  const looks = (kinds) => Object.fromEntries(Object.keys(LOOK).map((t) => [t, Object.assign({ kind: kinds[t] }, LOOK[t])]));
  const setUp = (s, lod, m) => {
    const hi = lod === 0, T = F.homeTools(m, hi), kW = lin(s.colors.wood), wm = s.finish === 'painted' ? 'gloss' : 'oak';
    return Object.assign({}, T, { hi, T, kW, wm, W: s.w, D: s.d, H: s.h, x0: -s.w / 2, x1: s.w / 2, yf: -s.d / 2, yb: s.d / 2, rnd: F.rng(s.colors.seed | 0), C: T.caseTools({ mat: wm, k: kW, face: s.face, pull: s.pull, kP: lin(s.colors.pull) }) });
  };
  // what fills a sliding door between its bars: 0 flutes all the way up; 1 woven cane in the middle, flutes above and below; 2 a
  // raised panel in the middle, slats tilted like a shutter above and below
  const slideField = (m, e, n, sk, no, a, b, c, d, y) => {
    const { wm, kW, T } = e, W = b - a, H = d - c, Up = { joint: true, solid: false };
    if (sk === 2 && no === 1) { const g = 0.045, q = 0.03, lay = (u, h, k, sh) => m.as(n, wm, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: [(a + b) / 2, y, (c + d) / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, [[-W / 2 + u, -H / 2 + u], [W / 2 - u, -H / 2 + u], [W / 2 - u, H / 2 - u], [-W / 2 + u, H / 2 - u]], -0.001, h, sh, k, { nE: 1, nT: 1 })), { joint: true }); lay(g, 0.004, kW.map((v) => v * 0.55), 0); lay(g + q, 0.0095, kW, 0.005); return; }
    if (sk === 2) { const c9 = Math.max(4, Math.round(H / 0.046)), h = H / c9; T.box(n, wm, a + 0.0008, b - 0.0008, y - 0.0022, y + 0.001, c + 0.0008, d - 0.0008, 0, kW.map((v) => v * 0.34), SHARP); for (let i = 0; i < c9; i++) { const z = c + i * h; T.tslab(n, wm, a + 0.0012, b - 0.0012, [0, y - 0.0105, z + 0.0065], [0, y - 0.003, z + h - 0.0035], 0.0062, kW.map((v) => v * (1 + 0.07 * (i % 2)))); } return; }
    if (sk === 1 && no === 1) { // (cane: each strand over one and under the next)
      const cx = Math.max(6, Math.round(W / 0.034)), cz = Math.max(6, Math.round(H / 0.034)), k = lin(0xd8b67c); F.skin(m, n, 'fabric', cz * 2, cx * 2, (u, v) => { const X9 = u * cz, Y9 = v * cx; return [a + W * v, y - 0.0024 + 0.0022 * Math.sin(X9 * Math.PI) * Math.sin(Y9 * Math.PI), c + H * u]; }, (u, v) => { const i = Math.floor(u * cz), j = Math.floor(v * cx), o = (i + j) % 2, t = o ? (u * cz) % 1 : (v * cx) % 1, g = (o ? 1 : 0.84) * (t < 0.5 ? 1.04 : 0.9); return k.map((q) => q * g); }, { flip: true, as: Up }); return; }
    const nf = Math.max(8, Math.round(W / 0.03)), S = [0, 0.1, 0.32, 0.5, 0.68, 0.9], L = nf * S.length, nu = Math.max(2, Math.ceil(H / 0.26)); F.skin(m, n, wm, nu, L, (u, v) => { const g = v * L, i = Math.min(L - 1, Math.floor(g + 1e-9)), at = (j) => Math.floor(j / S.length) + S[j % S.length], t = at(i) + (at(i + 1) - at(i)) * (g - i), f = t - Math.floor(t + 1e-9); return [a + (W * t) / nf, y - 0.0006 - 0.0062 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, f))))), c + H * u]; }, (u, v) => { const f = (v * nf) % 1; return kW.map((q) => q * (f < 0.17 || f > 0.83 ? 0.74 : 1)); }, { flip: true, as: Up });
  };
  // a case x a..b, z c..d: closed, its fronts to be laid on y yc; its top over it (ov proud)
  const carcass = (e, a, b, c, d, yc, o = {}) => {
    const t = o.top == null ? 0.022 : o.top, ov = o.ov == null ? 0.012 : o.ov;
    e.box(o.name || 'case', e.wm, a, b, yc, e.yb - 0.002, c, d - t, e.N(0.003, 0), e.kW, UP);
    e.box((o.name || 'case') + '.top', o.tm || e.wm, a - ov, b + ov, yc - 0.019 - ov, e.yb, d - t, d, e.N(o.tr || 0.005, 0), o.tk || e.kW, AL);
  };
  const metaOf = (range, H, o = {}) => Object.assign({ probes: [{ name: 'height', size: 'h', value: H, range }], mount: 'floor', clearance: { front: 0.5, back: 0, side: 0 } }, o);

  // ---- nightstands ----------------------------------------------------------------------------------------------
  const NS = {
    drawer: { w: [0.42, 0.55], d: [0.36, 0.42], h: [0.6, 0.68] }, drawers: { w: [0.45, 0.6], d: [0.38, 0.45], h: [0.6, 0.7] }, taper: { w: [0.45, 0.58], d: [0.36, 0.42], h: [0.52, 0.62] },
    round: { w: [0.42, 0.5], d: (s) => [s.w, s.w], h: [0.58, 0.68] }, float: { w: [0.4, 0.5], d: [0.28, 0.34], h: [0.52, 0.6] }, crate: { w: [0.42, 0.5], d: [0.32, 0.38], h: [0.55, 0.62] }, stool: { w: [0.32, 0.38], d: (s) => [s.w, s.w], h: [0.45, 0.55] },
  };
  const NSCASE = ['drawer', 'drawers', 'taper', 'float'];
  F.family({
    id: 'nightstand', name: 'Nightstands', kind: 'table',
    budget: { l0: 9000, l1: 500 },
    slots: { kind: Object.keys(NS), finish: ['wood', 'painted'], face: FACES, pull: PULLS },
    dims: { w: (s) => NS[s.kind].w, d: (s) => (typeof NS[s.kind].d === 'function' ? NS[s.kind].d(s) : NS[s.kind].d), h: (s) => NS[s.kind].h },
    rules(s) {
      const out = [];
      if (only(s, 'face', NSCASE, 'flat')) out.push('no drawer to have a face (flat as a placeholder)');
      if (only(s, 'pull', NSCASE, 'none')) out.push('no drawer to have a pull (none as a placeholder)');
      return out;
    },
    bad: [{ kind: 'round', pull: 'bail' }],
    styles: looks({ colonial: ['drawer', 'drawers', 'round'], farmhouse: ['drawer', 'drawers', 'round', 'stool', 'crate'], midcentury: ['taper', 'drawers', 'round'], modern: ['float', 'drawers', 'crate', 'taper'], dated: ['drawers', 'drawer', 'taper'] }),
    palette: casePal,
    details: (s) => ({ drawer: ['leg', 'top', 'shelf', 'apron', 'drawer'], drawers: ['case', 'leg', 'drawer'], taper: ['case', 'leg', 'drawer'], round: ['top', 'post', 'foot'], float: ['case', 'drawer'], crate: ['crate', 'slat'], stool: ['seat', 'leg', 'rung'] })[s.kind].concat(NSCASE.includes(s.kind) && s.pull !== 'none' ? ['pull'] : []),
    build(s, lod, m) {
      const e = setUp(s, lod, m), { hi, T, C, kW, wm, W, D, H, x0, x1, yf, yb, N, box, lathe, rod } = e, R = NS[s.kind].h, top = (z = H, q = 0.02) => [{ z, rect: [x0 + q, yf + q, x1 - q, yb - q] }], cf = yf + 0.032;
      if (s.kind === 'drawer') {
        const q = 0.036, z = H - 0.022;
        for (const [x, y, i] of T.corners(x0 + 0.015, x1 - 0.015, yf + 0.025, yb - 0.005)) { const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1; box('leg.' + i, wm, Math.min(x, x + sx * q), Math.max(x, x + sx * q), Math.min(y, y + sy * q), Math.max(y, y + sy * q), 0, z + 0.001, N(0.004, 0), kW, UP); }
        box('top', wm, x0, x1, yf, yb, z, H, N(0.006, 0), kW, AL); box('shelf', wm, x0 + 0.022, x1 - 0.022, yf + 0.032, yb - 0.012, 0.17, 0.19, N(0.003, 0), kW, AL);
        box('apron', wm, x0 + 0.04, x1 - 0.04, yf + 0.05, yb - 0.008, H - 0.17, z + 0.001, N(0.002, 0), kW, AL);
        C.front('drawer', x0 + 0.054, x1 - 0.054, H - 0.165, z - 0.006, yf + 0.05, { drawer: true });
        if (hi && W > 0.48) T.books('book', x0 + 0.08, x0 + 0.24, yb - 0.05, 0.19, 0.2, e.rnd);
        if (hi) {
          // (a molding under its top; on the shelf a basket with a throw in it, or the throw folded beside the books)
          box('top.mold', wm, x0 + 0.006, x1 - 0.006, yf + 0.011, yf + 0.0256, z - 0.014, z + 0.0006, 0.004, kW, AL); for (const g of [-1, 1]) box('top.mold', wm, g < 0 ? x0 + 0.0052 : x1 - 0.0156, g < 0 ? x0 + 0.0156 : x1 - 0.0052, yf + 0.0252, yb - 0.006, z - 0.0136, z + 0.0004, 0.004, kW, FR);
          const kt = lin([0xb8c4c8, 0xc8a890, 0x8a9a86, 0xd8d0c0, 0x9a6a5a][Math.floor(e.rnd() * 5)]), ya = yf + 0.07, yc = yb - 0.05;
          if (W > 0.48) for (let i = 0; i < 3; i++) box('throw.' + i, 'cloth.knit', x0 + 0.265 + 0.004 * i, x1 - 0.06 - 0.003 * i, ya + 0.02 + 0.003 * i, yc - 0.01 - 0.0025 * i, 0.1895 + i * 0.029, 0.1895 + i * 0.029 + 0.0296, 0.011, kt.map((v) => v * (1 - 0.05 * (i % 2))), AL);
          else { const a = -0.13, b = 0.13, kb = lin(0xb08a5a); for (const [p, q, u, v, n] of [[a, b, ya, ya + 0.012, 0], [a, b, yc - 0.012, yc, 1], [a, a + 0.012, ya + 0.0116, yc - 0.0116, 2], [b - 0.012, b, ya + 0.0116, yc - 0.0116, 3]]) { box('basket.' + n, 'rattan', p + (n > 1 ? 0.0004 : 0), q - (n > 1 ? 0.0004 : 0), u, v, 0.1896, 0.31, 0.003, kb, AL); box('basket.rim.' + n, 'rattan', p - 0.003 + (n > 1 ? 0.0005 : 0), q + 0.003 - (n > 1 ? 0.0005 : 0), u - 0.003, v + 0.003, 0.3, 0.3156 + (n > 1 ? 0.0006 : 0), 0.004, kb.map((v9) => v9 * 0.8), AL); } box('throw', 'cloth.knit', a + 0.0112, b - 0.0112, ya + 0.0112, yc - 0.0112, 0.1898, 0.334, 0.022, kt, AL); }
        }
        return metaOf(R, H, { surfaces: top(), clearance: { front: 0.4, back: 0, side: 0 } });
      }
      if (s.kind === 'drawers' || s.kind === 'taper') {
        const tp = s.kind === 'taper', z0 = tp ? 0.2 : s.pull === 'none' ? 0.05 : 0.07, a = x0 + 0.012, b = x1 - 0.012;
        carcass(e, a, b, z0, H, cf);
        // (framed sides, when its drawers are framed too)
        if (hi && s.face !== 'flat') for (const g of [-1, 1]) { const xa = g < 0 ? a - 0.0045 : b - 0.001, xb = g < 0 ? a + 0.001 : b + 0.0045, zt = H - 0.0215, sd = (n, u, v, c, d, o) => box('case.side.' + n, wm, xa + (n === 'rail' ? 0.0004 : 0), xb - (n === 'rail' ? 0.0004 : 0), u, v, c, d, 0.0012, kW, o); sd('stile', cf + 0.002, cf + 0.042, z0 + 0.002, zt, UP); sd('stile', yb - 0.044, yb - 0.004, z0 + 0.002, zt, UP); sd('rail', cf + 0.0416, yb - 0.0436, zt - 0.045, zt - 0.001, FR); sd('rail', cf + 0.0416, yb - 0.0436, z0 + 0.003, z0 + 0.055, FR); }
        T.legs('leg', wm, tp ? 'taper' : s.face === 'lip' ? 'bun' : 'block', a + (tp ? 0.015 : 0.004), b - (tp ? 0.015 : 0.004), cf + (tp ? 0.015 : 0.004), yb - (tp ? 0.02 : 0.006), z0, kW);
        C.drawers('drawer', a + 0.004, b - 0.004, z0 + 0.004, H - 0.026, cf, tp ? [[1, 1]].concat(H > 0.57 ? [[1, 1]] : []) : H > 0.65 ? [[1, 0.8], [1, 1], [1, 1]] : [[1, 1], [1, 1]]);
        return metaOf(R, H, { surfaces: top(H, 0.03), clearance: { front: 0.45, back: 0, side: 0 } });
      }
      if (s.kind === 'round') {
        const r = W / 2; T.prism('top', wm, T.ellipse(0, 0, r - 0.00003, r - 0.00003, N(36, 12)), H - 0.022, H, 0.007, kW);
        if (hi) { const h9 = H - 0.121; lathe('post', wm, [0, 0, 0.1], [0, 0, 1], [[0, 0.02], [0.006, 0.033], [0.02, 0.04], [0.036, 0.041], [0.05, 0.036], [0.058, 0.027], [0.064, 0.0265], [0.067, 0.032], [0.073, 0.033], [0.078, 0.029], [0.082, 0.022], [h9 * 0.34, 0.0195], [h9 * 0.42, 0.021], [h9 * 0.5, 0.0265], [h9 * 0.56, 0.0325], [h9 * 0.62, 0.034], [h9 * 0.67, 0.029], [h9 * 0.705, 0.021], [h9 * 0.72, 0.0205], [h9 * 0.728, 0.027], [h9 * 0.742, 0.028], [h9 * 0.752, 0.023], [h9 * 0.76, 0.0185], [h9 - 0.05, 0.02], [h9 - 0.03, 0.026], [h9 - 0.012, 0.042], [h9, 0.062]], 20, kW); m.as('top.bead', wm, () => K.torus(m, [0, 0, H - 0.0225], [0, 0, 1], r - 0.02, 0.006, 40, 6, kW), { joint: true }); }
        else lathe('post', wm, [0, 0, 0.1], [0, 0, 1], [[0, 0.035], [0.03, 0.045], [0.07, 0.028], [H * 0.45, 0.02], [H * 0.6, 0.03], [H * 0.68, 0.018], [H - 0.13, 0.034], [H - 0.121, 0.05]], N(18, 5), kW);
        for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3, c = Math.cos(a), q = Math.sin(a); m.as('foot.' + i, wm, () => K.sweepPath(m, (hi ? [[0.028, 0.16], [0.07, 0.15], [0.115, 0.1], [0.15, 0.045], [r * 0.8, 0.0165], [r * 0.93, 0.0165]] : [[0.04, 0.14], [r * 0.8, 0.0165], [r * 0.93, 0.0165]]).map(([d, z]) => [c * d, q * d, z]), K.circle(0.0165, N(10, 4)), kW, [-q, c, 0]), { joint: true }); }
        return metaOf(R, H, { surfaces: [{ z: H, rect: [-r * 0.6, -r * 0.6, r * 0.6, r * 0.6] }], clearance: { front: 0.3, back: 0, side: 0 } });
      }
      if (s.kind === 'float') {
        const z0 = H - 0.17; box('case', wm, x0 + 0.002, x1 - 0.002, cf, yb, z0, H - 0.02, N(0.003, 0), kW, { grain: [1, 0, 0], as: { wall: true } }); box('case.top', wm, x0, x1, yf, yb, H - 0.02, H, N(0.003, 0), kW, { grain: [1, 0, 0], as: { wall: true } });
        C.front('drawer', x0 + 0.004, x1 - 0.004, z0 + 0.002, H - 0.024, cf, { drawer: true });
        // (an open shelf hung under it, two books lying on it)
        if (!hi) box('shelf', wm, x0 + 0.004, x1 - 0.004, cf + 0.03, yb - 0.001, z0 - 0.105, z0 + 0.0006, 0, kW, AL);
        if (hi) { const zs = z0 - 0.105; for (const g of [-1, 1]) box('shelf.end', wm, g < 0 ? x0 + 0.004 : x1 - 0.018, g < 0 ? x0 + 0.018 : x1 - 0.004, cf + 0.03, yb - 0.001, zs, z0 + 0.0006, 0.002, kW, UP); box('shelf', wm, x0 + 0.0176, x1 - 0.0176, cf + 0.032, yb - 0.0014, zs + 0.004, zs + 0.018, 0.002, kW, AL); let zb = zs + 0.0176; for (let i = 0; i < 2; i++) { const kb = lin([0x8a3a34, 0x2f5a7a, 0xd8a840, 0x4a6a50, 0xe8e0d0, 0x5a4a6a][Math.floor(e.rnd() * 6)]), g = 0.02 + 0.012 * i, w9 = 0.17 - 0.02 * i, d9 = Math.min(0.13, yb - cf - 0.09) - 0.012 * i, th = 0.022 + 0.004 * i, xa = x0 + 0.05 + g, ya = cf + 0.045 + 0.006 * i; box(`book.${i}`, 'paper', xa + 0.0025, xa + w9 - 0.003, ya + 0.003, ya + d9 - 0.003, zb + 0.0022, zb + th - 0.0022, 0.0016, lin(0xe8e2d2), AL); for (const c of [zb, zb + th - 0.0032]) box(`book.${i}.cover`, 'gloss', xa, xa + w9, ya, ya + d9, c, c + 0.0032, 0.0006, kb, AL); box(`book.${i}.spine`, 'gloss', xa + 0.0004, xa + w9 - 0.0004, ya - 0.0026, ya + 0.0034, zb + 0.0006, zb + th - 0.0007, 0.001, kb, AL); zb += th - 0.0002; } }
        return metaOf(R, H, { wall: true, mount: 'wall', surfaces: top(), clearance: { front: 0.4, back: 0, side: 0 } });
      }
      if (s.kind === 'crate') {
        // two slatted crates on their sides, one on the other
        const h = H / 2, t = 0.012, kP = s.finish === 'painted' ? kW : lin(0xc8a068), pm = s.finish === 'painted' ? 'gloss' : 'pine';
        for (const j of [0, 1]) {
          const a = j * h, b = a + h;
          for (const q of [0, 1]) box(`crate.${j}.${q}`, pm, q ? x1 - 0.016 : x0, q ? x1 : x0 + 0.016, yf + 0.004, yb - t, a + t, b - t, N(0.002, 0), kP, FR);
          for (const [nm, z] of [['b', a], ['t', b - t]]) { const n = hi ? 3 : 1, w = (D - 0.006 * (n - 1)) / n; for (let i = 0; i < n; i++) box(`slat.${j}.${nm}.${i}`, pm, x0, x1, yf + i * (w + 0.006), yf + i * (w + 0.006) + w, z, z + t, N(0.002, 0), kP, AL); }
          if (hi) for (let i = 0; i < 2; i++) box(`slat.${j}.back.${i}`, pm, x0 + 0.001, x1 - 0.001, yb - t, yb - 0.0005, a + t + 0.02 + i * 0.12, a + t + 0.11 + i * 0.12, 0.002, kP, AL);
        }
        if (hi) T.books('book', x0 + 0.03, x0 + 0.26, yb - 0.03, t, h - 0.04, e.rnd);
        if (hi) {
          // (nail heads along every slat, a hand hole in each end, a folded throw and a box in the upper crate)
          const nail = (p, d) => lathe('nail', 'iron', p, d, [[0, 0.0036], [0.0014, 0.003]], 6, lin(0x5a5a5e)), w = (D - 0.012) / 3, ax = [1, 0, 0];
          for (const g of [-1, 1]) { const xe = g < 0 ? x0 : x1, dx = [g, 0, 0]; for (let i = 0; i < 3; i++) for (const o of [0.25, 0.75]) nail([xe - g * 0.009, yf + i * (w + 0.006) + w * o, H - 0.0006], [0, 0, 1]); for (const j of [0, 1]) { for (let i = 0; i < 2; i++) for (const o of [0.022, 0.068]) nail([xe - g * 0.01, yb - 0.0011, j * h + t + 0.02 + i * 0.12 + o], [0, 1, 0]); const zc = j * h + h * 0.66, yc = 0; T.prism('crate.hole', 'rubber', [-1, 1].flatMap((q) => Array.from({ length: 7 }, (_, i) => { const a = (q < 0 ? Math.PI / 2 : -Math.PI / 2) + (i * Math.PI) / 6; return [yc + q * 0.032 + 0.0135 * Math.cos(a), zc + 0.0135 * Math.sin(a)]; })), g < 0 ? xe - 0.0012 : xe - 0.002, g < 0 ? xe + 0.002 : xe + 0.0012, 0, lin(0x1c1814), { axis: 'x' }); } void dx; } void ax;
          const kt = lin([0xb8c4c8, 0xc8a890, 0x8a9a86, 0x9a6a5a][Math.floor(e.rnd() * 4)]), z9 = h + t - 0.0004; for (let i = 0; i < 3; i++) box('throw.' + i, 'cloth.knit', x0 + 0.03 + 0.003 * i, x0 + 0.21 - 0.004 * i, yf + 0.05 + 0.003 * i, yb - 0.04 - 0.0025 * i, z9 + i * 0.031, z9 + i * 0.031 + 0.0316, 0.012, kt.map((v) => v * (1 - 0.05 * (i % 2))), AL);
          const xb = x1 - 0.17, xc = x1 - 0.04, kb = lin([0x3a5a6a, 0x8a4a3a, 0x4a5a48][Math.floor(e.rnd() * 3)]); box('box', 'gloss', xb, xc, yf + 0.06, yb - 0.06, z9, z9 + 0.075, 0.002, kb, AL); box('box.lid', 'gloss', xb - 0.003, xc + 0.003, yf + 0.057, yb - 0.057, z9 + 0.0745, z9 + 0.098, 0.002, kb.map((v) => v * 0.8), AL); box('box.card', 'paper', (xb + xc) / 2 - 0.025, (xb + xc) / 2 + 0.025, yf + 0.0575, yf + 0.0606, z9 + 0.028, z9 + 0.055, 0, lin(0xf0ece0), AL);
        }
        return metaOf(R, H, { surfaces: [], clearance: { front: 0.3, back: 0, side: 0 } });
      }
      const r = W / 2, rs = r - 0.015; T.prism('seat', wm, T.ellipse(0, 0, r - 0.00403, r - 0.00403, N(30, 12)), H - 0.03, H, 0.01, kW);
      const L = [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return [Math.cos(a), Math.sin(a)]; }), at = (c, z) => { const q = rs * (1 - 0.36 * (z / H)); return [c[0] * q, c[1] * q, z]; }, th = Math.atan((rs * 0.36) / H);
      L.forEach((c, i) => rod('leg.' + i, wm, at(c, 0.013 * Math.sin(th)), at(c, H - 0.02), 0.013, kW, { n: N(10, 4) })); for (let i = 0; i < 4; i++) rod('rung.' + i, wm, at(L[i], 0.16 + (i % 2) * 0.05), at(L[(i + 1) % 4], 0.16 + (i % 2) * 0.05), 0.0085, kW, { n: N(8, 4) });
      // (a bead under the seat, rings turned on every leg, rubber on its feet)
      if (hi) { m.as('seat.bead', wm, () => K.torus(m, [0, 0, H - 0.0305], [0, 0, 1], r - 0.022, 0.006, 32, 6, kW), { joint: true }); L.forEach((c, i) => { const p = at(c, 0), q = at(c, H), d = K.unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]); for (const z of [0.1, 0.112, H * 0.66, H * 0.66 + 0.012]) lathe('leg.ring.' + i, wm, at(c, z), d, [[0, 0.0125], [0.002, 0.0158], [0.006, 0.0158], [0.008, 0.0125]], 10, kW); }); }
      return metaOf(R, H, { surfaces: [{ z: H, rect: [-r * 0.6, -r * 0.6, r * 0.6, r * 0.6] }], clearance: { front: 0.3, back: 0, side: 0 } });
    },
  });

  // ---- chests of drawers and dressers ------------------------------------------------------------------------------
  const DR = {
    tall: { w: [0.75, 0.95], d: [0.45, 0.5], h: [1.15, 1.35] }, double: { w: [0.9, 1.02], d: [0.48, 0.54], h: [1.6, 1.85] }, taper: { w: [0.75, 0.95], d: [0.43, 0.48], h: [1.05, 1.2] }, lingerie: { w: [0.45, 0.55], d: [0.4, 0.45], h: [1.2, 1.4] },
    wide: { w: [1.35, 1.65], d: [0.46, 0.52], h: [0.78, 0.9] }, mirror: { w: [1.2, 1.5], d: [0.46, 0.52], h: [1.6, 1.8] }, low: { w: [1.5, 1.85], d: [0.44, 0.48], h: [0.72, 0.8] }, nine: { w: [1.5, 1.75], d: [0.46, 0.5], h: [0.82, 0.92] },
    vanity: { w: [0.95, 1.15], d: [0.42, 0.48], h: [1.3, 1.45] }, small: { w: [0.6, 0.72], d: [0.4, 0.45], h: [0.75, 0.88] },
  };
  F.family({
    id: 'homedresser', name: 'Home dressers and chests', kind: 'storage',
    budget: { l0: 14000, l1: 900 },
    slots: { kind: Object.keys(DR), finish: ['wood', 'painted'], face: FACES, pull: PULLS },
    dims: { w: (s) => DR[s.kind].w, d: (s) => DR[s.kind].d, h: (s) => DR[s.kind].h },
    rules(s) {
      const out = [];
      if (s.pull === 'mixed' && s.finish === 'wood') out.push('mismatched knobs are on a painted piece');
      if (s.kind === 'double' && s.pull !== undefined && ['none', 'mixed'].includes(s.pull)) out.push('a chest-on-chest has brass or wood pulls');
      return out;
    },
    bad: [{ kind: 'double', pull: 'none' }, { finish: 'wood', pull: 'mixed' }],
    styles: Object.assign(looks({ colonial: ['tall', 'double', 'wide', 'mirror', 'vanity', 'small'], farmhouse: ['tall', 'wide', 'small', 'lingerie'], midcentury: ['taper', 'low', 'small'], modern: ['wide', 'tall', 'nine', 'low', 'lingerie'], dated: ['mirror', 'tall', 'nine', 'vanity', 'wide'] })),
    palette: casePal,
    details: (s) => ['case', 'drawer', ...(s.pull === 'none' ? [] : ['pull']), ...({ mirror: ['mirror', 'mirror.post', 'mirror.frame'], vanity: ['mirror', 'leg', 'stool'], double: ['crown', 'leg'], taper: ['leg'], low: ['leg'] }[s.kind] || [])],
    build(s, lod, m) {
      const e = setUp(s, lod, m), { hi, T, C, kW, wm, W, D, H, x0, x1, yf, yb, N, box, lathe, rod } = e, R = DR[s.kind].h, cf = yf + 0.034, kGl = lin(0xe8ecee), old = s.face === 'lip';
      const leg = (kind, a, b, z) => T.legs('leg', wm, kind, a, b, cf + (kind === 'taper' ? 0.02 : 0.004), yb - (kind === 'taper' ? 0.025 : 0.006), z, kW);
      // the case, from its feet to its top at zt; rows from the top
      const chest = (zt, rows, feet) => {
        const z0 = feet === 'taper' ? 0.17 : feet === 'none' ? 0.07 : old ? 0.09 : 0.07, a = x0 + 0.014, b = x1 - 0.014; carcass(e, a, b, z0, zt, cf);
        if (feet === 'none' || (!old && feet !== 'taper')) box('case.kick', wm, a + 0.012, b - 0.012, cf + 0.03, yb - 0.006, 0, z0, 0, kW.map((v) => v * 0.6), SHARP); else leg(feet === 'taper' ? 'taper' : 'bun', a + (feet === 'taper' ? 0.03 : 0.004), b - (feet === 'taper' ? 0.03 : 0.004), z0);
        C.drawers('drawer', a + 0.004, b - 0.004, z0 + 0.004, zt - 0.026, cf, rows);
      };
      const m0 = (z) => metaOf(R, H, { surfaces: [{ z, rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, yb - 0.03] }], clearance: { front: 0.7, back: 0, side: 0 } });
      const glass = (a, b, c, d, y, t = 0.022) => {
        const f = 0.045; box('mirror', 'mirror', a + f - 0.004, b - f + 0.004, y - 0.004, y + 0.006, c + f - 0.004, d - f + 0.004, 0, kGl, SHARP); box('mirror.back', 'pine', a + 0.01, b - 0.01, y + 0.0055, y + t - 0.004, c + 0.01, d - 0.01, 0, lin(0x8a6a48), SHARP);
        for (const [q, a2, b2, c2, d2] of [['t', a, b, d - f, d], ['b', a, b, c, c + f], ['l', a, a + f, c + f, d - f], ['r', b - f, b, c + f, d - f]]) box('mirror.frame.' + q, wm, a2, b2, y - t / 2, y + t * 0.6, c2, d2, N(0.006, 0), kW, q === 't' || q === 'b' ? AL : UP);
      };
      switch (s.kind) {
        case 'tall': chest(H, old ? [[2, 0.75], [1, 1], [1, 1.1], [1, 1.2], [1, 1.3]] : [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1]]); return m0(H);
        case 'taper': chest(H, [[1, 1], [1, 1], [1, 1], [1, 1]], 'taper'); return m0(H);
        case 'lingerie': chest(H, Array.from({ length: 6 }, () => [1, 1])); return m0(H);
        case 'small': chest(H, [[2, 0.8], [1, 1], [1, 1]]); return m0(H);
        case 'wide': chest(H, old ? [[3, 0.75], [2, 1], [2, 1.1]] : [[2, 1], [2, 1], [2, 1]]); return m0(H);
        case 'low': chest(H, [[3, 1], [3, 1]], 'taper'); return m0(H);
        case 'nine': chest(H, [[3, 1], [3, 1], [3, 1]]); return m0(H);
        case 'mirror': {
          // a mirror swung between two posts over the dresser
          const zt = 0.84, mw = Math.min(0.42, W * 0.32); chest(zt, [[2, 1], [2, 1.1], [2, 1.2]]);
          box('mirror.rail', wm, -mw - 0.06, mw + 0.06, yb - 0.075, yb - 0.035, zt, zt + 0.035, N(0.004, 0), kW, AL);
          for (const q of [-1, 1]) { lathe('mirror.post.' + (q > 0 ? 1 : 0), wm, [q * (mw + 0.035), yb - 0.055, zt + 0.034], [0, 0, 1], [[0, 0.017], [0.06, 0.014], [0.25, 0.016], [0.45, 0.012], [0.47, 0.018], [0.5, 0.005]], N(12, 4), kW); rod('mirror.pin.' + (q > 0 ? 1 : 0), 'brass', [q * (mw + 0.035), yb - 0.055, zt + 0.38], [q * (mw - 0.01), yb - 0.055, zt + 0.38], 0.006, lin(0xc9a14a), { n: N(8, 4) }); }
          glass(-mw, mw, zt + 0.06, H, yb - 0.055); return m0(zt);
        }
        case 'double': {
          // a chest on a chest, the upper one narrower, under a crown
          const z0 = 0.1, zm = H * 0.44, a = x0 + 0.014, b = x1 - 0.014; carcass(e, a, b, z0, zm, cf, { ov: 0.01 }); T.legs('leg', wm, 'bun', a + 0.004, b - 0.004, cf + 0.004, yb - 0.006, z0, kW);
          C.drawers('drawer.low', a + 0.004, b - 0.004, z0 + 0.004, zm - 0.026, cf, [[1, 0.9], [1, 1], [1, 1.1]]);
          const c = a + 0.045, d = b - 0.045, cy = cf + 0.03; box('case.up', wm, c, d, cy, yb - 0.004, zm, H - 0.05, N(0.003, 0), kW, UP); C.drawers('drawer.up', c + 0.004, d - 0.004, zm + 0.008, H - 0.075, cy, [[3, 0.75], [1, 0.9], [1, 1], [1, 1.1]]);
          for (const [i, q, z, h] of [[0, 0.012, H - 0.055, 0.02], [1, 0.024, H - 0.035, 0.018], [2, 0.036, H - 0.017, 0.017]]) box('crown.' + i, wm, c - q, d + q, cy - 0.019 - q, yb, z, z + h, N(0.005, 0), kW, AL);
          return m0(H);
        }
        default: {
          // the vanity: a kneehole table, two drawers either side, a mirror on it and its stool drawn up under
          const zt = 0.76, a = x0 + 0.012, b = x1 - 0.012, pw = (b - a) * 0.27, cy = cf; box('case.top', wm, x0, x1, yf, yb, zt - 0.024, zt, N(0.005, 0), kW, AL);
          for (const [q, c, d] of [['l', a, a + pw], ['r', b - pw, b]]) { box('case.' + q, wm, c, d, cy, yb - 0.004, zt - 0.3, zt - 0.023, N(0.003, 0), kW, UP); C.drawers('drawer.' + q, c + 0.004, d - 0.004, zt - 0.296, zt - 0.028, cy, [[1, 1], [1, 1]]); }
          box('case.mid', wm, a + pw - 0.002, b - pw + 0.002, cy, yb - 0.006, zt - 0.13, zt - 0.023, N(0.002, 0), kW, AL); C.front('drawer.mid', a + pw + 0.002, b - pw - 0.002, zt - 0.126, zt - 0.028, cy, { drawer: true });
          for (const [x, y, i] of T.corners(a + 0.004, b - 0.004, cy + 0.004, yb - 0.008)) { const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1; lathe('leg.' + i, wm, [x + sx * 0.022, y + sy * 0.022, 0], [0, 0, 1], [[0, 0.012], [0.04, 0.017], [0.08, 0.012], [0.35, 0.021], [zt - 0.299, 0.021]], N(12, 4), kW); }
          const mw = 0.22, o = T.ellipse(0, zt + 0.06 + (H - zt - 0.06) / 2, mw, (H - zt - 0.06) / 2, N(36, 12)); m.as('mirror.frame', wm, () => F.slab(m, { o: [0, yb - 0.03, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, o, 0, 0.018, hi ? 0.006 : 0, kW, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
          m.as('mirror', 'mirror', () => F.slab(m, { o: [0, yb - 0.03, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, o.map(([p, z]) => [p * 0.87, zt + 0.06 + (H - zt - 0.06) / 2 + (z - zt - 0.06 - (H - zt - 0.06) / 2) * 0.9]), 0.01, 0.0195, 0, kGl, { nE: 1, nT: 1 }), { joint: true, sharp: true });
          box('mirror.foot', wm, -0.13, 0.13, yb - 0.06, yb - 0.012, zt, zt + 0.075, N(0.006, 0), kW, AL);
          // (the stool: its padded seat just under the top's edge)
          const sy = yf + 0.12, sw = Math.min(0.19, (b - a) / 2 - pw - 0.03); for (const [x, y, i] of T.corners(-sw + 0.02, sw - 0.02, sy - 0.12, sy + 0.12)) lathe('stool.leg.' + i, wm, [x, y, 0], [0, 0, 1], [[0, 0.011], [0.1, 0.014], [0.41, 0.018]], N(10, 4), kW); box('stool', wm, -sw, sw, sy - 0.14, sy + 0.14, 0.405, 0.435, N(0.004, 0), kW, AL); box('stool.pad', 'velvet', -sw + 0.004, sw - 0.004, sy - 0.136, sy + 0.136, 0.434, 0.49, N(0.02, 0), lin(pick([0xc8a8a0, 0x8a9a8c, 0xd8d0c0, 0x5a6a80], e.rnd)));
          return m0(zt);
        }
      }
    },
  });

  // ---- wardrobes ---------------------------------------------------------------------------------------------------
  const WR = {
    crown: { w: [1.05, 1.3], d: [0.58, 0.64], h: [2.0, 2.2] }, plank: { w: [0.95, 1.2], d: [0.56, 0.62], h: [1.9, 2.1] }, mirrored: { w: [1.0, 1.25], d: [0.57, 0.62], h: [1.95, 2.1] }, sliding: { w: [1.5, 1.9], d: [0.6, 0.66], h: [2.0, 2.2] }, three: { w: [1.4, 1.65], d: [0.57, 0.62], h: [1.95, 2.15] }, rail: { w: [0.95, 1.3], d: [0.42, 0.5], h: [1.55, 1.75] },
  };
  F.family({
    id: 'homewardrobe', name: 'Home wardrobes', kind: 'storage',
    budget: (s) => ({ l0: s.kind === 'sliding' ? 20000 : 9000, l1: 900 }),
    slots: { kind: Object.keys(WR), finish: ['wood', 'painted'], face: ['flat', 'shaker', 'lip', 'plank'], pull: ['knob', 'bar', 'wood', 'none'] },
    dims: { w: (s) => WR[s.kind].w, d: (s) => WR[s.kind].d, h: (s) => WR[s.kind].h },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.face !== undefined && (s.kind === 'plank') !== (s.face === 'plank')) out.push('a plank wardrobe has plank doors, and no other does');
      if (['sliding', 'rail', 'mirrored'].includes(s.kind) && s.face !== undefined && s.face !== 'flat') out.push('its doors are flat (or it has none)');
      if (['sliding', 'rail'].includes(s.kind) && s.pull !== undefined && s.pull !== 'none') out.push('it has no pulls');
      if (['crown', 'plank'].includes(s.kind) && s.pull === 'none') out.push('its doors have pulls');
      return out;
    },
    bad: [{ kind: 'rail', pull: 'knob' }, { kind: 'crown', face: 'plank' }],
    styles: {
      colonial: { kind: ['crown', 'three'], finish: ['wood', 'painted'], face: ['lip', 'shaker'], pull: ['knob', 'wood'] }, farmhouse: { kind: ['plank', 'rail', 'crown'], finish: ['painted', 'wood'], face: ['plank', 'flat', 'shaker'], pull: ['knob', 'none', 'wood'] },
      midcentury: { kind: ['three', 'rail'], finish: ['wood'], face: ['flat'], pull: ['none', 'wood'] }, modern: { kind: ['sliding', 'rail', 'three'], finish: ['painted', 'wood'], face: ['flat'], pull: ['none', 'bar'] }, dated: { kind: ['mirrored', 'three', 'crown'], finish: ['wood', 'painted'], face: ['flat', 'shaker'], pull: ['knob', 'bar'] },
    },
    palette: casePal,
    details: (s) => ({ crown: ['case', 'door', 'crown', 'pull', 'drawer'], plank: ['case', 'door', 'pull'], mirrored: ['case', 'door'], sliding: ['case', 'door', 'track'], three: ['case', 'door', 'drawer'], rail: ['frame', 'rail', 'shelf', 'clothes'] })[s.kind],
    build(s, lod, m) {
      const e = setUp(s, lod, m), { hi, T, C, kW, wm, W, D, H, x0, x1, yf, yb, N, box, rod, rnd } = e, R = WR[s.kind].h, cf = yf + 0.036;
      if (s.kind === 'rail') {
        // an open rail on a frame, a shelf below for shoes, the clothes on it
        const steel = s.finish === 'painted', fm = steel ? 'powder' : 'oak', kF = steel ? lin(0x2a2c30) : kW, r = 0.0125, zr = H - 0.03, zs = 0.2;
        for (const q of [-1, 1]) { const x = q * (W / 2 - 0.02), n = q > 0 ? 1 : 0; for (const y of [yf + 0.02, yb - 0.02]) rod(`frame.${n}.${y > 0 ? 1 : 0}`, fm, [x, y, 0.0017], [x, y * 0.04, H - 0.012], r, kF, { n: N(10, 4) }); const w = (z) => (D / 2 - 0.02) * (1 - 0.96 * (z / (H - 0.012))); rod('frame.foot.' + n, fm, [x, -w(zs), zs - 0.02], [x, w(zs), zs - 0.02], 0.01, kF, { n: N(8, 4) }); }
        rod('rail', fm, [x0, 0, zr], [x1, 0, zr], r, kF, { n: N(12, 4) }); box('shelf', wm, x0 + 0.02, x1 - 0.02, -D * 0.36, D * 0.36, zs - 0.016, zs + 0.002, N(0.003, 0), kW, AL);
        const n = hi ? Math.round(W / 0.075) - 2 : 4, CL = [0x2a3550, 0xe8e4dc, 0x8a3a34, 0x5a6a5a, 0x3a3c40, 0xb8a088, 0x9ab0b8, 0xc89a5a, 0x6a5a7a];
        for (let i = 0; i < n; i++) {
          const x = x0 + 0.09 + ((W - 0.18) * i) / (n - 1), len = 0.62 + rnd() * 0.45, wd = 0.19 + rnd() * 0.02, k = lin(pick(CL, rnd)), t = hi ? 0.011 + rnd() * 0.012 : 0.05, z = zr - 0.1;
          if (hi) { F.garments.hang(m, 'clothes.' + i, [x, 0, zr], [0, 1, 0], ['shirt', 'dress', 'plaid', 'cardigan', 'coat', 'blouse', 'sweater', 'jeans'][Math.floor(len * 997) % 8], k, { rr: r, len: Math.min(len + 0.06, zr - zs - 0.08), hw: 0.215, t: 0.024, seed: i, near: i % 3 === 0 || i === n - 1 }); continue; }
          if (hi) { m.as('hanger.' + i, 'powder', () => K.sweepPath(m, [[x, -0.012, zr + 0.012], [x, 0.002, zr + 0.0155], [x, 0.014, zr + 0.004], [x, 0.008, zr - 0.03], [x, 0, zr - 0.05], [x, 0, zr - 0.105]], K.circle(0.0022, 6), lin(0xb8bcc0), [1, 0, 0]), { joint: true }); }
          const o = [[-wd * 1.02, z - len], [wd * 1.02, z - len], [wd, z - 0.07], [wd * 0.85, z - 0.035], [0.05, z + 0.012], [-0.05, z + 0.012], [-wd * 0.85, z - 0.035], [-wd, z - 0.07]];
          if (hi) T.prism('clothes.' + i, 'fabric', o, x - t, x + t, 0.006, k, { axis: 'x', step: 0.2, nE: 1 }); else box('clothes.' + i, 'fabric', x - t, x + t, -wd, wd, z - 0.8, zr, 0, k);
        }
        if (hi) for (let i = 0; i < 3; i++) for (const q of [0, 1]) { const x = x0 + 0.16 + i * 0.27 + q * 0.095; box(`shoes.${i}.${q}`, 'leather', x - 0.04, x + 0.04, -0.14, 0.1, zs + 0.002, zs + 0.05, 0.016, lin([0x3a2a20, 0xe8e6e0, 0x2a2c30][i])); }
        return metaOf(R, H, { surfaces: [], clearance: { front: 0.6, back: 0, side: 0 } });
      }
      const z0 = s.kind === 'crown' ? 0.1 : 0.07, a = x0 + (s.kind === 'crown' ? 0.045 : 0.006), b = x1 - (s.kind === 'crown' ? 0.045 : 0.006), zt = H - (s.kind === 'crown' ? 0.06 : 0.02), yc = s.kind === 'crown' ? cf + 0.034 : cf, back = { grain: [0, 0, 1] };
      box('case', wm, a, b, yc, yb - 0.002, z0, zt, N(0.004, 0), kW, back);
      if (s.kind === 'crown') { for (const [i, q, z, h] of [[0, 0.012, zt - 0.002, 0.024], [1, 0.026, zt + 0.021, 0.021], [2, 0.042, zt + 0.041, 0.019]]) box('crown.' + i, wm, a - q, b + q, yc - 0.022 - q * 0.8, yb - i * 0.001, z, z + h, N(0.006, 0), kW, AL); T.legs('leg', wm, 'bun', a + 0.004, b - 0.004, yc + 0.004, yb - 0.008, z0, kW); } else {
        box('case.top', wm, x0, x1, yf + 0.005, yb, zt - 0.001, H, N(0.004, 0), kW, AL); box('case.kick', wm, a + 0.012, b - 0.012, yc + 0.03, yb - 0.006, 0, z0, 0, kW.map((v) => v * 0.6), SHARP);
      }
      const g = 0.004, za = z0 + 0.006, zz = zt - 0.008, m1 = metaOf(R, H, { surfaces: [], clearance: { front: 0.75, back: 0, side: 0 } });
      if (s.kind === 'crown') { const zd = za + 0.26; C.drawers('drawer', a + 0.006, b - 0.006, za, zd, yc, [[1, 1]]); const c = (a + b) / 2; C.front('door.0', a + 0.006, c - g / 2, zd + g, zz, yc, { hx: c, hz: 1.05 }); C.front('door.1', c + g / 2, b - 0.006, zd + g, zz, yc, { hx: a, hz: 1.05 }); } else if (s.kind === 'plank') { C.front('door.0', a + 0.004, -g / 2, za, zz, yc, { hx: 0, hz: 1.05 }); C.front('door.1', g / 2, b - 0.004, za, zz, yc, { hx: a, hz: 1.05 }); } else if (s.kind === 'mirrored') { C.front('door.0', a + 0.004, -g / 2, za, zz, yc, { hx: 0, hz: 1.05, mirror: true, nopull: true }); C.front('door.1', g / 2, b - 0.004, za, zz, yc, { hx: a, hz: 1.05, mirror: true, nopull: true });
        if (hi) { // (a beaded frame round each glass, a border cut in it, long brass pulls, hinges; molding at the top and foot; its sides framed)
          const kp = kW.map((v) => v * 0.88), kl = kW.map((v) => Math.min(1, v * 1.08)), ym = yc - 0.017, yw = yc - 0.013, J9 = { as: { sharp: true, joint: true } }, br = lin(0xb8924a), ke = lin(0xc4ccd0); for (const [i, p, q] of [[0, a + 0.004, -g / 2], [1, g / 2, b - 0.004]]) { const n = 'door.frame.' + i, u = za, v = zz; for (const [e0, e1, f0, f1] of [[p + 0.002, p + 0.034, u + 0.002, v - 0.002], [q - 0.034, q - 0.002, u + 0.002, v - 0.002], [p + 0.0335, q - 0.0335, u + 0.002, u + 0.036], [p + 0.0335, q - 0.0335, v - 0.036, v - 0.002]]) box(n, wm, e0, e1, ym - 0.0065, yw + 0.001, f0, f1, 0.0025, kl, f1 - f0 > 0.2 ? UP : AL);
            for (const [e0, e1, f0, f1] of [[p + 0.0335, p + 0.04, u + 0.0355, v - 0.0355], [q - 0.04, q - 0.0335, u + 0.0355, v - 0.0355], [p + 0.0395, q - 0.0395, u + 0.0355, u + 0.042], [p + 0.0395, q - 0.0395, v - 0.042, v - 0.0355]]) box(n, 'brass', e0, e1, ym - 0.0042, ym + 0.001, f0, f1, 0, br, J9);
            const c0 = p + 0.075, c1 = q - 0.075, d0 = u + 0.085, d1 = v - 0.085, w9 = 0.0045; for (const [e0, e1, f0, f1] of [[c0, c0 + w9, d0 + 0.05, d1 - 0.05], [c1 - w9, c1, d0 + 0.05, d1 - 0.05], [c0 + 0.05, c1 - 0.05, d0, d0 + w9], [c0 + 0.05, c1 - 0.05, d1 - w9, d1]]) box('door.cut.' + i, 'gloss', e0, e1, ym - 0.0034, ym + 0.0005, f0, f1, 0, ke, J9); for (const [cx, cz] of [[c0, d0], [c1, d0], [c1, d1], [c0, d1]]) { const gx = cx < (c0 + c1) / 2 ? 1 : -1, gz = cz < (d0 + d1) / 2 ? 1 : -1, P = Array.from({ length: 6 }, (_, t) => { const an = (t * Math.PI) / 10; return [cx + gx * 0.05 * Math.sin(an), cz + gz * 0.05 * Math.cos(an)]; }); for (let t = 0; t < 5; t++) rod('door.cut.' + i, 'gloss', [P[t][0], ym - 0.0012, P[t][1]], [P[t + 1][0], ym - 0.0012, P[t + 1][1]], 0.0024, ke, { n: 5 }); }
            const hx = i ? p + 0.016 : q - 0.016; for (const z of [0.93, 1.17]) T.lathe('door.pull.' + i, 'brass', [hx, ym - 0.006, z], [0, -1, 0], [[0, 0.0095], [0.003, 0.0085], [0.005, 0.0045], [0.018, 0.0045]], 10, br); rod('door.pull.' + i, 'brass', [hx, ym - 0.0245, 0.9], [hx, ym - 0.0245, 1.2], 0.0055, br, { n: 8 }); const hi9 = i ? q - 0.001 : p + 0.001; for (const z of [za + 0.2, (za + zz) / 2, zz - 0.2]) rod('door.hinge.' + i, 'brass', [hi9, yc - 0.0215, z - 0.035], [hi9, yc - 0.0215, z + 0.035], 0.0045, br, { n: 7 }); }
          for (const e of [-1, 1]) { const xo = e < 0 ? a : b, xx = [Math.min(xo - e * 0.001, xo + e * 0.0052), Math.max(xo - e * 0.001, xo + e * 0.0052)], p = yc + 0.004, q = yb - 0.006, r = 0.05; for (const [y2, y3, f0, f1] of [[p, p + r, z0 + 0.004, zt - 0.004], [q - r, q, z0 + 0.004, zt - 0.004], [p + r - 0.0005, q - r + 0.0005, z0 + 0.004, z0 + 0.1], [p + r - 0.0005, q - r + 0.0005, zt - 0.07, zt - 0.004], [p + r - 0.0005, q - r + 0.0005, 0.92, 0.98]]) box('case.frame', wm, ...xx, y2, y3, f0, f1, 0.0015, kl, f1 - f0 > 0.2 ? UP : { grain: [0, 1, 0] }); }
          for (const [z, r] of [[zt - 0.0045, 0.0055]]) rod('case.top', wm, [x0 + 0.004, yf + 0.0125, z], [x1 - 0.004, yf + 0.0125, z], r, kp, { n: 8 }); box('case.kick', wm, a + 0.004, b - 0.004, yc + 0.012, yc + 0.0315, 0, z0 - 0.006, 0.003, kl, AL);
        } } else if (s.kind === 'three') {
        const w = (b - a - 0.008 - 2 * g) / 3, X = (i) => a + 0.004 + i * (w + g), zm = za + (zz - za) * 0.4;
        C.front('door.0', X(0), X(0) + w, za, zz, yc, { hx: b, hz: 1.05 }); C.front('door.2', X(2), X(2) + w, za, zz, yc, { hx: a, hz: 1.05 }); C.front('door.1', X(1), X(1) + w, zm + g, zz, yc, { hx: b, hz: 1.05 }); C.drawers('drawer', X(1), X(1) + w, za, zm, yc, [[1, 1], [1, 1], [1, 1]]);
      } else {
        // two big doors on tracks, one behind the other
        box('track.top', 'powder', a + 0.002, b - 0.002, yc - 0.03, yc, zz - 0.02, zz + 0.006, 0, lin(0xa8acb0), SHARP); box('track.low', 'powder', a + 0.002, b - 0.002, yc - 0.03, yc, za - 0.004, za + 0.012, 0, lin(0xa8acb0), SHARP);
        const glass = rnd() < 0.5; box('door.0', wm, a + 0.004, 0.03, yc - 0.013, yc - 0.0005, za + 0.012, zz - 0.02, 0, kW, { ...UP, as: { sharp: true } });
        box('door.1', glass ? 'mirror' : wm, -0.03, b - 0.004, yc - 0.0285, yc - 0.0145, za + 0.0125, zz - 0.0205, 0, glass ? lin(0xe8ecee) : kW, { ...UP, as: { sharp: true } });
        if (hi) {
          // (each door in its own metal frame, crossed by two bars; wheels in the low track, brush strips, screw caps on the ends)
          const sk = ((s.colors.seed | 0) >>> 3) % 3, kA = lin(s.finish === 'painted' ? 0xb8bcc0 : 0x3a3a3c), kP = kW.map((v) => v * 0.9), za2 = za + 0.0157, zb2 = zz - 0.0237, hh = zb2 - za2; for (const [i, p, q, yy] of [[0, a + 0.0072, 0.0268, yc - 0.013], [1, -0.0268, b - 0.0072, yc - 0.0285]]) { const f = (u, v, e, g2, d = 0.0032, k = kA, mt = 'aluminum', n = 'door.frame.') => box(n + i, mt, u, v, yy - d, yy + 0.002, e, g2, 0, k, SHARP); f(p, p + 0.022, za2, zb2); f(q - 0.022, q, za2, zb2); f(p + 0.0215, q - 0.0215, za2, za2 + 0.03); f(p + 0.0215, q - 0.0215, zb2 - 0.022, zb2); for (const t of [0.3, 0.72]) f(p + 0.0215, q - 0.0215, za2 + hh * t - 0.007, za2 + hh * t + 0.007, 0.0028); if (!(i && glass)) for (const [no, t0, t1] of [[0, 0.03 / hh, 0.3 - 0.007 / hh], [1, 0.3 + 0.007 / hh, 0.72 - 0.007 / hh], [2, 0.72 + 0.007 / hh, 1 - 0.022 / hh]]) slideField(m, e, 'door.field.' + i, sk, no, p + 0.0215, q - 0.0215, za2 + hh * t0, za2 + hh * t1, yy); for (const x of [p + 0.08, q - 0.08]) T.lathe('door.wheel.' + i, 'rubber', [x, yy + 0.008, za - 0.0015 + 0.012], [0, 1, 0], [[0, 0.0125], [0.004, 0.0125]], 10, lin(0x2a2a2c)); }
          for (const x of [a, b]) { const e = x < 0 ? -1 : 1; for (const z of [z0 + 0.12, (z0 + zt) / 2, zt - 0.12]) { box('case.line', wm, e < 0 ? x - 0.003 : x - 0.002, e < 0 ? x + 0.002 : x + 0.003, yc + 0.004, yb - 0.006, z - 0.011, z + 0.011, 0, kP, { ...AL, as: { sharp: true, joint: true } }); } for (const y of [yc + 0.07, yb - 0.07]) for (const z of [z0 + 0.12, (z0 + zt) / 2, zt - 0.12]) T.lathe('case.cap', 'gloss', [x + e * 0.0025, y, z], [e, 0, 0], [[0, 0.0065], [0.0032, 0.0055]], 8, kP); }
        }
        // (a pull let into the edge stile: a metal lip round a dark well)
        if (hi) for (const [i, x] of [[0, a + 0.046], [1, b - 0.046]]) { const y = i ? yc - 0.0285 : yc - 0.013, fr = { o: [x, y, 1.04], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, rr = (w, h) => K.rrect(w, h, w * 0.98, 5); m.as('door.grip.' + i, 'aluminum', () => F.slab(m, fr, rr(0.021, 0.125), -0.001, 0.0092, 0.0016, lin(0x9a9ea2), { nE: 1, nT: 1 }), { joint: true }); m.as('door.grip.' + i, 'powder', () => F.slab(m, fr, rr(0.0145, 0.117), 0.0082, 0.0098, 0, lin(0x1c1d1f), { nE: 1, nT: 1 }), { joint: true, sharp: true }); m.as('door.grip.' + i, 'aluminum', () => F.slab(m, fr, [[(i ? 1 : -1) * 0.006, -0.1], [(i ? 1 : -1) * 0.0115, -0.1], [(i ? 1 : -1) * 0.0115, 0.1], [(i ? 1 : -1) * 0.006, 0.1]].slice(), 0.0092, 0.0112, 0, lin(0xc4c8cc), { nE: 1, nT: 1 }), { joint: true, sharp: true }); }
      }
      return m1;
    },
  });

  // ---- at the foot of the bed, mirrors, and the things on the tops -----------------------------------------------------
  const BG = {
    trunk: { w: [0.85, 1.05], d: [0.45, 0.52], h: [0.45, 0.52] }, cedar: { w: [1.05, 1.25], d: [0.44, 0.5], h: [0.46, 0.54] }, bench: { w: [1.1, 1.35], d: [0.4, 0.46], h: [0.45, 0.5] }, slatbench: { w: [1.2, 1.5], d: [0.4, 0.46], h: [0.38, 0.43] }, blanketrack: { w: [0.65, 0.8], d: [0.3, 0.36], h: [0.8, 0.92] },
    leanmirror: { w: [0.55, 0.75], d: [0.28, 0.32], h: [1.6, 1.8] }, cheval: { w: [0.58, 0.68], d: [0.48, 0.54], h: [1.55, 1.7] }, doormirror: { w: [0.32, 0.38], d: [0.018, 0.022], h: [1.65, 1.75], wall: 1 }, wallmirror: { w: [0.6, 0.9], d: [0.028, 0.034], h: [1.75, 1.95], wall: 1 }, roundmirror: { w: [0.55, 0.8], d: [0.028, 0.034], h: [1.75, 1.95], wall: 1 },
    clock: { w: [0.1, 0.13], d: [0.06, 0.08], h: (s) => [s.w + 0.017, s.w + 0.024], on: 1 }, radio: { w: [0.16, 0.2], d: [0.08, 0.1], h: [0.07, 0.08], on: 1 }, books: { w: [0.2, 0.24], d: [0.15, 0.17], h: [0.11, 0.15], on: 1 }, jewelry: { w: [0.24, 0.3], d: [0.15, 0.18], h: [0.13, 0.16], on: 1 }, frames: { w: [0.3, 0.42], d: [0.15, 0.18], h: [0.2, 0.25], on: 1 }, phone: { w: [0.12, 0.15], d: [0.17, 0.2], h: [0.012, 0.016], on: 1 }, water: { w: [0.16, 0.2], d: [0.09, 0.1], h: [0.2, 0.24], on: 1 }, perfume: { w: [0.22, 0.28], d: [0.13, 0.16], h: [0.12, 0.15], on: 1 },
  };
  const WD = ['cedar', 'bench', 'slatbench', 'blanketrack', 'leanmirror', 'cheval', 'doormirror', 'wallmirror', 'roundmirror', 'jewelry', 'frames'];
  F.family({
    id: 'bedgoods', name: 'Bedroom goods', kind: 'decor',
    budget: { l0: 7000, l1: 500 },
    slots: { kind: Object.keys(BG), finish: ['wood', 'painted', 'black'] },
    dims: { w: (s) => BG[s.kind].w, d: (s) => BG[s.kind].d, h: (s) => (typeof BG[s.kind].h === 'function' ? BG[s.kind].h(s) : BG[s.kind].h) },
    rules: (s) => (only(s, 'finish', WD, 'wood') ? ['no frame or wood to finish (wood as a placeholder)'] : []),
    bad: [{ kind: 'books', finish: 'black' }],
    styles: {
      colonial: { kind: ['trunk', 'cedar', 'bench', 'blanketrack', 'cheval', 'wallmirror', 'clock', 'books', 'jewelry', 'frames', 'water', 'perfume'], finish: ['wood', 'painted'] }, farmhouse: { kind: ['trunk', 'blanketrack', 'bench', 'leanmirror', 'roundmirror', 'clock', 'books', 'frames', 'water', 'phone'], finish: ['painted', 'wood'] },
      midcentury: { kind: ['slatbench', 'roundmirror', 'leanmirror', 'clock', 'radio', 'books', 'frames', 'water'], finish: ['wood'] }, modern: { kind: ['slatbench', 'bench', 'leanmirror', 'roundmirror', 'phone', 'books', 'frames', 'water', 'perfume'], finish: ['black', 'wood', 'painted'] }, dated: { kind: ['cedar', 'trunk', 'doormirror', 'wallmirror', 'radio', 'books', 'jewelry', 'frames', 'perfume', 'water'], finish: ['wood', 'painted'] },
    },
    palette: (s, r) => ({ wood: s.finish === 'black' ? 0x232426 : s.finish === 'painted' ? pick(PAINT, r) : F.STAIN[pick(WOOD, r)], cloth: pick([0xc8bca8, 0x8a9a8c, 0x5a6a80, 0x9a5a4a, 0xd8d0c0, 0x4a4a4e], r), cloth2: pick([0xe8e4dc, 0x9ab0b8, 0xc89a5a, 0x3a4a62], r), hue: pick([0x2f4a42, 0x5a3428, 0x2a3550, 0x3a3430], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ trunk: ['box', 'lid', 'band', 'latch', 'handle'], cedar: ['box', 'lid', 'foot'], bench: ['pad', 'leg', 'frame'], slatbench: ['slat', 'leg'], blanketrack: ['side', 'bar', 'blanket'], leanmirror: ['mirror', 'frame'], cheval: ['mirror', 'frame', 'post', 'foot'], doormirror: ['mirror', 'frame'], wallmirror: ['mirror', 'frame'], roundmirror: ['mirror', 'frame'], clock: ['body', 'face', 'bell', 'foot'], radio: ['body', 'face'], books: ['book', 'glasses'], jewelry: ['box', 'lid', 'ring'], frames: ['frame', 'photo'], phone: ['phone', 'cord'], water: ['glass', 'carafe'], perfume: ['tray', 'bottle'] })[s.kind],
    build: (s, lod, m) => buildGoods(s, lod, m),
  });

  function buildGoods(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { N, box, lathe, rod, prism, loft, lift, drape, ellipse } = T, B = BG[s.kind], rnd = F.rng(s.colors.seed | 0), c = s.colors;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, kW = lin(c.wood), wm = s.finish === 'wood' ? 'oak' : s.finish === 'black' ? 'powder' : 'gloss', kBr = lin(0xc9a14a), kGl = lin(0xe8ecee), kInk = lin(0x2a2c30), kPaper = lin(0xf4f0e6);
    const meta = { probes: [{ name: 'height', size: 'h', value: H, range: typeof B.h === 'function' ? B.h(s) : B.h }], mount: B.wall ? 'wall' : B.on ? 'surface' : 'floor', clearance: { front: B.on || B.wall ? 0 : 0.4, back: 0, side: 0 } };
    if (B.wall) meta.wall = true;
    const seat = (z, q = 0.03) => (meta.surfaces = [{ z, rect: [x0 + q, yf + q, x1 - q, yb - q] }]);
    // a flat frame x a..b, z c0..d0 standing at y (its face), its glass or picture in it
    const framed = (a, b, c0, d0, y, f, t, as, gm = 'mirror', gk = kGl) => {
      if (hi) box('mirror.back', 'pine', a + f * 0.4, b - f * 0.4, y + t - 0.006, y + t - 0.0005, c0 + f * 0.4, d0 - f * 0.4, 0, lin(0x6a5240), { as: { sharp: true, ...as } });
      box('mirror', gm, a + f - 0.003, b - f + 0.003, y + t * 0.45, y + t - 0.0055, c0 + f - 0.003, d0 - f + 0.003, 0, gk, { as: { sharp: true, ...as } });
      for (const [q, a2, b2, c2, d2] of [['t', a, b, d0 - f, d0], ['b', a, b, c0, c0 + f], ['l', a, a + f, c0 + f, d0 - f], ['r', b - f, b, c0 + f, d0 - f]]) box('frame.' + q, wm, a2, b2, y, y + t - 0.001, c2, d2, N(Math.min(0.006, t * 0.3), 0), kW, { grain: q === 't' || q === 'b' ? [1, 0, 0] : [0, 0, 1], as });
    };
    switch (s.kind) {
      case 'trunk': {
        // a steamer trunk: canvas over boards, metal bands and corners, a hasp, leather handles
        const k = lin(c.hue), zl = H * 0.72; box('box', 'vinyl', x0 + 0.004, x1 - 0.004, yf + 0.01, yb - 0.004, 0, zl, N(0.006, 0), k); box('lid', 'vinyl', x0 + 0.004, x1 - 0.004, yf + 0.01, yb - 0.004, zl + 0.003, H - 0.004, N(0.012, 0), k); box('lid.seam', 'brass', x0 + 0.002, x1 - 0.002, yf + 0.006, yb - 0.002, zl - 0.012, zl + 0.014, 0, kBr, SHARP);
        for (const [i, x] of [[0, x0 + W * 0.22], [1, x1 - W * 0.22]]) { box('band.' + i, 'oak', x - 0.022, x + 0.022, yf + 0.003, yb - 0.001, H - 0.01, H, N(0.003, 0), lin(0xa87a48), FR); box('band.front.' + i, 'oak', x - 0.0215, x + 0.0215, yf + 0.0035, yf + 0.0145, zl + 0.0135, H - 0.009, N(0.003, 0), lin(0xa87a48), UP); box('band.low.' + i, 'oak', x - 0.022, x + 0.022, yf + 0.003, yf + 0.014, 0.02, zl - 0.012, N(0.003, 0), lin(0xa87a48), UP); }
        box('latch', 'brass', -0.03, 0.03, yf, yf + 0.012, zl - 0.06, zl + 0.045, N(0.003, 0), kBr);
        if (hi) for (const [x, y, i] of T.corners(x0 + 0.0125, x1 - 0.0125, yf + 0.0185, yb - 0.0125)) for (const z of [0.0125, H - 0.0145]) box(`corner.${i}.${z > 0.2 ? 1 : 0}`, 'brass', x - 0.0115, x + 0.0115, y - 0.0115, y + 0.0115, z - 0.0115, z + 0.0115, 0.003, kBr);
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.002); m.as('handle.' + (e > 0 ? 1 : 0), 'leather', () => K.sweepPath(m, (hi ? [-0.08, -0.05, 0, 0.05, 0.08] : [-0.08, 0.08]).map((y) => [x - e * 0.004 + (hi && Math.abs(y) < 0.07 ? 0 : 0), y, zl - 0.09 - (Math.abs(y) < 0.03 ? 0.008 : 0)]), K.circle(0.0055, N(8, 4)), lin(0x5a3420), [0, 0, 1]), { joint: true }); }
        seat(H, 0.05); break;
      }
      case 'cedar': {
        const zl = H - 0.06; box('box', wm, x0 + 0.012, x1 - 0.012, yf + 0.014, yb - 0.004, 0.07, zl, N(0.004, 0), kW, AL); box('lid', wm, x0, x1, yf, yb, zl, H, N(0.012, 0), kW, AL);
        for (const [x, y, i] of T.corners(x0 + 0.055, x1 - 0.055, yf + 0.055, yb - 0.05)) lathe('foot.' + i, wm, [x, y, 0], [0, 0, 1], [[0, 0.025], [0.02, 0.036], [0.05, 0.036], [0.071, 0.026]], N(16, 5), kW);
        if (hi) for (let i = 0; i < 3; i++) { const w = (W - 0.1) / 3, a = x0 + 0.05 + i * w; box('box.panel.' + i, wm, a + 0.015, a + w - 0.015, yf + 0.008, yf + 0.0145, 0.12, zl - 0.05, 0.003, kW, AL); }
        seat(H, 0.04); break;
      }
      case 'bench': {
        const z = H - 0.1, kC = lin(c.cloth); box('frame', wm, x0 + 0.012, x1 - 0.012, yf + 0.012, yb - 0.012, z - 0.05, z, N(0.004, 0), kW, AL); box('pad', 'fabric', x0, x1, yf, yb, z - 0.002, H, N(0.035, 0), kC); T.legs('leg', wm, 'turned', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, z - 0.049, kW);
        if (hi) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) lathe(`button.${i}.${j}`, 'fabric', [x0 + (W * (i + 0.5)) / 6, (j ? 1 : -1) * D * 0.17, H - 0.002], [0, 0, 1], [[0, 0.012], [0.004, 0.006]], 10, kC.map((v) => v * 0.6));
        seat(H, 0.05); break;
      }
      case 'slatbench': {
        const n = 7, w = (D - 0.012 * (n - 1)) / n, z = H - 0.026; if (!hi) box('slat.0', wm, x0, x1, yf, yb, z, H, 0, kW, AL); else for (let i = 0; i < n; i++) box('slat.' + i, wm, x0, x1, yf + i * (w + 0.012), yf + i * (w + 0.012) + w, z, H, N(0.004, 0), kW, AL);
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.2), q = e > 0 ? 1 : 0; box('leg.bar.' + q, wm, x - 0.018, x + 0.018, yf + 0.012, yb - 0.012, z - 0.034, z, N(0.003, 0), kW, FR); for (const y of [yf + 0.045, yb - 0.045]) { rod(`leg.${q}.${y > 0 ? 1 : 0}`, wm, [x + e * 0.04, y, 0.0016], [x, y, z - 0.03], 0.0145, kW, { n: N(10, 4) }); } }
        seat(H, 0.03); break;
      }
      case 'blanketrack': {
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.014), q = e > 0 ? 1 : 0; box(`side.${q}.post`, wm, x - 0.014, x + 0.014, -0.02, 0.02, 0.03, H, N(0.005, 0), kW, UP); box(`side.${q}.foot`, wm, x - 0.013, x + 0.013, yf, yb, 0, 0.045, N(0.008, 0), kW, FR); box(`side.${q}.arm`, wm, x - 0.0125, x + 0.0125, -D * 0.32, D * 0.32, H * 0.6, H * 0.6 + 0.04, N(0.006, 0), kW, FR); }
        const zs = [[0, H - 0.03], [-D * 0.28, H * 0.6 + 0.02], [D * 0.28, H * 0.6 + 0.02]]; zs.forEach(([y, z], i) => rod('bar.' + i, wm, [x0 + 0.014, y, z], [x1 - 0.014, y, z], 0.0125, kW, { n: N(10, 4) })); rod('bar.low', wm, [x0 + 0.014, 0, 0.16], [x1 - 0.014, 0, 0.16], 0.0105, kW, { n: N(8, 4) });
        zs.slice(0, 2).forEach(([y, z], i) => { const t = 0.016, R = 0.0125 + t / 2 + 0.0004, p = [], nq = N(6, 2), f = i ? 0.3 : 0.24, a = i ? 0 : 0; for (let j = 0; j < 4; j++) p.push([y - R, z - f + (f * j) / 4]); for (let j = 0; j <= nq; j++) { const g = Math.PI - (j / nq) * Math.PI; p.push([y + R * Math.cos(g), z + R * Math.sin(g)]); } for (let j = 1; j <= 4; j++) p.push([y + R, z - (0.2 * j) / 4]); const A = lin(i ? c.cloth2 : c.cloth), E = lin(i ? c.cloth : c.cloth2); T.sheet('blanket.' + i, 'fabric', 'x', p, x0 + 0.05 + a, x1 - 0.05, N(6, 1), t, (u) => (hi && (u === 1 || u === p.length - 3) ? E : A)); });
        break;
      }
      case 'leanmirror': {
        // (leaning: its foot out from the wall, its head on it)
        const t = 0.028, L = Math.hypot(D - t, H), v = K.unit([0, D - t - 0.004, H - 0.012]), w = K.cross([1, 0, 0], v), o = [0, yf + 0.0005, 0.0005 + t * v[1]], f = 0.05, len = (H - o[2] - 0.001) / v[2], rect = (a, b, c0, d0) => { const q = F.densify([[a, c0], [b, c0], [b, d0], [a, d0]], N(0.25, 0.9)); return q; }; void L;
        const put = (nm, mat, r, z0, z1, k, sh) => m.as(nm, mat, () => K.wood(m, nm.endsWith('l') || nm.endsWith('r') ? v : [1, 0, 0], () => F.slab(m, { o, u: [1, 0, 0], v, w }, r, z0, z1, hi && !sh ? 0.005 : 0, k, { nE: 1, nT: 1 })), { joint: true, wall: true, sharp: !!sh });
        // (w points out of the glass, toward the room)
        for (const [q, r] of [['t', rect(x0, x1, len - f, len)], ['b', rect(x0, x1, 0, f)], ['l', rect(x0, x0 + f, f, len - f)], ['r', rect(x1 - f, x1, f, len - f)]]) put('frame.' + q, wm, r, -t, 0, kW);
        put('mirror', 'mirror', rect(x0 + f - 0.003, x1 - f + 0.003, f - 0.003, len - f + 0.003), -t * 0.6, -0.01, kGl, true); put('mirror.back', 'pine', rect(x0 + 0.02, x1 - 0.02, 0.02, len - 0.02), -t + 0.002, -t * 0.6 + 0.0005, lin(0x6a5240), true);
        meta.wall = true; break;
      }
      case 'cheval': {
        const hw = W / 2 - 0.045, hz = (H - 0.3) / 2, zc = 0.27 + hz, o = ellipse(0, zc, hw - 0.022, hz, N(40, 12)), fr = { o: [0, 0.012, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] };
        m.as('frame', wm, () => F.slab(m, fr, o, 0, 0.026, hi ? 0.007 : 0, kW, { nE: hi ? 2 : 1, nT: 1 }), { joint: true }); m.as('mirror', 'mirror', () => F.slab(m, fr, o.map(([p, z]) => [p * 0.87, zc + (z - zc) * 0.94]), 0.014, 0.0275, 0, kGl, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        for (const e of [-1, 1]) { const x = e * (hw + 0.014), q = e > 0 ? 1 : 0; lathe('post.' + q, wm, [x, 0, 0.1], [0, 0, 1], [[0, 0.018], [0.06, 0.022], [0.1, 0.014], [zc * 0.6, 0.019], [zc - 0.1, 0.014], [zc + 0.12, 0.013], [zc + 0.14, 0.02], [zc + 0.17, 0.005]], N(12, 4), kW); rod('pin.' + q, 'brass', [x + e * 0.03, 0, zc], [e * (hw - 0.035), 0, zc], 0.007, kBr, { n: N(8, 4) }); for (const y of [-1, 1]) m.as(`foot.${q}.${y > 0 ? 1 : 0}`, wm, () => K.sweepPath(m, (hi ? [[0.0, 0.14], [0.06, 0.12], [0.14, 0.05], [D / 2 - 0.05, 0.0155], [D / 2 - 0.016, 0.0155]] : [[0.0, 0.13], [D / 2 - 0.05, 0.0155], [D / 2 - 0.016, 0.0155]]).map(([d, z]) => [x, y * d, z]), K.circle(0.0155, N(8, 4)), kW, [1, 0, 0]), { joint: true }); }
        rod('rail', wm, [-hw - 0.009, 0, 0.17], [hw + 0.009, 0, 0.17], 0.012, kW, { n: N(10, 4) }); break;
      }
      case 'doormirror': framed(x0, x1, H - 1.25, H, yf, 0.022, D, { wall: true }); break;
      case 'wallmirror': framed(x0, x1, H - W * (0.9 + rnd() * 0.45), H, yf, 0.055, D, { wall: true }); break;
      case 'roundmirror': {
        const r = W / 2, zc = H - r, fr = { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, o = ellipse(0, zc, r, r, N(44, 12)), q = s.finish === 'black' ? 0.965 : 0.9;
        m.as('frame', wm, () => F.slab(m, fr, o, 0, D - 0.003, hi ? 0.005 : 0, kW, { nE: hi ? 2 : 1, nT: 1 }), { joint: true, wall: true }); m.as('mirror', 'mirror', () => F.slab(m, fr, o.map(([p, z]) => [p * q, zc + (z - zc) * q]), D - 0.012, D, 0, kGl, { nE: 1, nT: 1 }), { joint: true, sharp: true }); break;
      }
      case 'clock': {
        // a wind-up alarm clock with two bells
        const r = W / 2 - 0.004, zc = r + 0.012; lathe('body', 'gloss', [0, 0.022, zc], [0, -1, 0], [[0, r * 0.9], [0.006, r], [0.046, r], [0.05, r * 0.94]], N(28, 10), lin(pick([0x2a2c30, 0x8a3a34, 0x9cb8b0, 0xe8e4d8], rnd))); lathe('face', 'gloss', [0, -0.0275, zc], [0, -1, 0], [[0, r * 0.86], [0.0034, r * 0.86]], N(28, 10), kPaper);
        for (const e of [-1, 1]) { const q = e > 0 ? 1 : 0; for (const y of [-1, 1]) rod(`foot.${q}.${y > 0 ? 1 : 0}`, 'brass', [e * r * 0.78, y * 0.026, 0.0021], [e * r * 0.55, y * 0.014, zc - r * 0.72], 0.0042, kBr, { n: N(8, 4) }); lathe('bell.' + q, 'brass', [e * r * 0.52, 0, zc + r * 0.8], K.unit([e * 0.45, 0, 1]), [[0, 0.006], [0.008, 0.0165], [0.012, 0.019], [0.02, 0.014], [0.0235, 0.005]], N(14, 5), kBr); }
        if (hi) { rod('hand.0', 'powder', [0, -0.0322, zc], [r * 0.38, -0.0322, zc + r * 0.3], 0.0018, kInk, { n: 6 }); rod('hand.1', 'powder', [0, -0.0318, zc], [-r * 0.2, -0.0318, zc + r * 0.66], 0.0017, kInk, { n: 6 }); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; box('tick.' + i, 'powder', Math.cos(a) * r * 0.74 - 0.0017, Math.cos(a) * r * 0.74 + 0.0017, -0.0332, -0.0295, zc + Math.sin(a) * r * 0.74 - 0.0017, zc + Math.sin(a) * r * 0.74 + 0.0017, 0, kInk, SHARP); } }
        rod('handle', 'brass', [0, 0, zc + r * 0.85], [0, 0, H], 0.004, kBr, { n: N(8, 4) }); break;
      }
      case 'radio': box('body', 'plastic', x0, x1, yf + 0.004, yb, 0, H, N(0.008, 0), kInk); box('face', 'gloss', x0 + 0.012, x1 - 0.055, yf + 0.001, yf + 0.006, 0.018, H - 0.018, 0, lin(0x3a0e0a), SHARP); if (hi) { for (let i = 0; i < 4; i++) box('digit.' + i, 'bulb', x0 + 0.012 + ((W - 0.067) * (13 + i * 21 + (i > 1 ? 7 : 0))) / 120, x0 + 0.012 + ((W - 0.067) * (26 + i * 21 + (i > 1 ? 7 : 0))) / 120, yf - 0.0015, yf + 0.0026, 0.026, H - 0.026, 0, lin(0xe8321e), SHARP); T.knob('knob', x1 - 0.028, yf + 0.005, H * 0.5, lin(0x8a8e92), 0.013); box('bar', 'plastic', -0.05, 0.05, yf + 0.03, yf + 0.05, H - 0.002, H + 0.003, 0, lin(0x6a6e72), SHARP); } break;
      case 'books': {
        const n = 3 + (H > 0.13 ? 1 : 0), h = (H - 0.022) / n, KB = [0x7a2a26, 0x2a4a6a, 0x3a5a3e, 0xc8a050, 0x4a3a5a, 0xb86a3a]; let z = 0; for (let i = 0; i < n; i++) { const a = (rnd() - 0.5) * 0.016, w = W - 0.02 - i * 0.012, d = D - 0.012 - (i % 2) * 0.012, k = lin(KB[(i * 2 + Math.floor(rnd() * 2)) % 6]); if (hi) { box('book.page.' + i, 'paper', a - w / 2 + 0.005, a + w / 2 - 0.0035, -d / 2 + 0.003, d / 2 - 0.004, z + 0.0032, z + h - 0.0032, 0, kPaper, SHARP); box(`book.${i}.a`, 'gloss', a - w / 2, a + w / 2, -d / 2, d / 2, z, z + 0.0035, 0.001, k); box(`book.${i}.b`, 'gloss', a - w / 2, a + w / 2, -d / 2, d / 2, z + h - 0.0035, z + h, 0.001, k); box(`book.${i}.s`, 'gloss', a - w / 2, a + w / 2, d / 2 - 0.0045, d / 2, z + 0.003, z + h - 0.003, 0.001, k); } else box(`book.${i}.a`, 'gloss', a - w / 2, a + w / 2, -d / 2, d / 2, z, z + h, 0, k); z += h; }
        for (const e of [-1, 1]) { m.as('glasses.' + (e > 0 ? 1 : 0), 'plastic', () => K.torus(m, [e * 0.03, -0.03, z + 0.0165], [0, 1, 0], 0.0188, 0.0021, N(18, 6), N(6, 4), kInk), { joint: true }); rod('glasses.arm.' + (e > 0 ? 1 : 0), 'plastic', [e * 0.05, -0.03, z + 0.019], [e * 0.047, 0.05, z + 0.0021], 0.0021, kInk, { n: N(6, 4) }); } rod('glasses.bridge', 'plastic', [-0.012, -0.03, z + 0.021], [0.012, -0.03, z + 0.021], 0.002, kInk, { n: N(6, 4) }); break;
      }
      case 'jewelry': {
        // its lid up, two rings and a string of beads in the tray
        const h = 0.075; T.openBox('box', wm, x0, x1, yf, yb - 0.004, 0, h, kW, { t: 0.01, floorT: 0.012, r: 0.002 }); if (hi) box('lining', 'velvet', x0 + 0.0095, x1 - 0.0095, yf + 0.0095, yb - 0.0135, 0.011, h - 0.024, 0, lin(0x6a1e2a), SHARP); T.tslab('lid', wm, x0 + 0.001, x1 - 0.001, [0, yb - 0.009, h - 0.002], [0, yb - 0.005, H], 0.0085, kW);
        if (hi) for (let i = 0; i < 2; i++) m.as('ring.' + i, 'brass', () => K.torus(m, [x0 + 0.05 + i * 0.035, yf + 0.045 + i * 0.02, h - 0.0225], [0, 0, 1], 0.0095, 0.0022, N(16, 6), N(6, 4), kBr), { joint: true });
        if (hi) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; lathe('bead.' + i, 'gloss', [x1 - 0.075 + Math.cos(a) * 0.036, 0.0 + Math.sin(a) * 0.026, h - 0.0255], [0, 0, 1], [[0, 0.0025], [0.003, 0.0055], [0.008, 0.0055], [0.0115, 0.0025]], 8, lin(0xf0ece4)); } break;
      }
      case 'frames': {
        const n = W > 0.36 ? 3 : 2, w = (W - 0.03 * (n - 1)) / n - 0.004, SKY = [0x9ab4c4, 0xc8b89a, 0x8aa08a, 0xb8a4a0]; for (let i = 0; i < n; i++) {
          const cx = x0 + w / 2 + 0.002 + i * (w + 0.03), h = i === 0 ? H : H * (0.62 + rnd() * 0.25), y = yf + 0.01 + (i % 2) * 0.02, lean = 0.24, v = K.unit([0, lean, 1]), wv = K.cross([1, 0, 0], v), t = 0.012, o = [cx, y, t * v[1] + 0.0002], L = (h - o[2]) / v[2], rc = (q) => [[-w / 2 + q, q], [w / 2 - q, q], [w / 2 - q, L - q], [-w / 2 + q, L - q]], put = (nm, mat, r, z0, z1, k, sh) => m.as(nm, mat, () => F.slab(m, { o, u: [1, 0, 0], v, w: wv }, r, z0, z1, hi && !sh ? 0.002 : 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: !!sh });
          const kF = i === 1 ? kBr : kW; put('frame.' + i, i === 1 ? 'brass' : wm, rc(0), -t, 0, kF); if (hi) put('photo.' + i, 'paper', rc(0.014), -0.004, 0.0008, lin(0xf4f2ec), true); put((hi ? 'photo.sky.' : 'photo.') + i, 'paper', rc(0.024), -0.003, 0.0016, lin(SKY[(i + Math.floor(rnd() * 4)) % 4]), true);
          if (hi) { const ax = w * 0.13; for (const e of n > 2 && i === 2 ? [0] : [-1, 1]) { put(`photo.body.${i}.${e + 1}`, 'paper', [[e * ax - w * 0.11, 0.026], [e * ax + w * 0.11, 0.026], [e * ax + w * 0.08, L * 0.42], [e * ax - w * 0.08, L * 0.42]], -0.002, 0.0025 + (e > 0 ? 0.0008 : 0), lin(pick([0x4a3a34, 0x3a4a62, 0x7a4a3a, 0x5a6a5a], rnd)), true); put(`photo.head.${i}.${e + 1}`, 'paper', ellipse(e * ax, L * 0.42 + w * 0.09, w * 0.075, w * 0.095, 18), -0.0012, 0.0041 + (e > 0 ? 0.0008 : 0), lin(pick([0xd8b098, 0x8a6048, 0xb88a68], rnd)), true); } }
          const zt = h * 0.6, yt = y + (zt * v[1]) / v[2] + 0.011; T.tslab('strut.' + i, 'pine', cx - 0.014, cx + 0.014, [0, yt, zt], [0, yt + 0.07, 0.0022], 0.004, lin(0x4a3a30), { sharp: true });
        } break;
      }
      case 'phone': box('phone', 'gloss', x0, x0 + 0.074, yf, yf + 0.152, 0, 0.0085, N(0.003, 0), kInk); if (hi) box('phone.glass', 'glass', x0 + 0.003, x0 + 0.071, yf + 0.003, yf + 0.149, 0.006, 0.0092, 0, lin(0x1a2430), SHARP); m.as('cord', 'plastic', () => K.sweepPath(m, (hi ? [[x0 + 0.037, yf + 0.15, 0.0045], [x0 + 0.037, yf + 0.168, 0.003], [x0 + 0.06, yb - 0.012, 0.003], [x1 - 0.03, yb - 0.03, 0.003], [x1 - 0.012, yb - 0.012, 0.003], [x1 - 0.003, yb - 0.003, 0.003]] : [[x0 + 0.037, yf + 0.15, 0.003], [x1 - 0.003, yb - 0.003, 0.003]]), K.circle(0.0022, N(6, 4)), lin(0xf0f0ee), [0, 0, 1]), { joint: true }); if (hi) box('cord.end', 'plastic', x0 + 0.032, x0 + 0.042, yf + 0.151, yf + 0.166, 0.0008, 0.0075, 0, lin(0xf0f0ee), SHARP); if (hi) { box('puck', 'rubber', x1 - 0.045, x1 - 0.006, yf + 0.02, yf + 0.085, 0, H, 0.005, lin(0xe8e6e2)); } else box('puck', 'rubber', x1 - 0.045, x1 - 0.006, yf + 0.02, yf + 0.085, 0, H, 0, lin(0xe8e6e2)); break;
      case 'water': {
        const zt = hi ? 0.0105 : 0, cup = (nm, x, r, h) => { const R = (q, z) => lift(ellipse(x, 0, q, q, N(24, 6)), z + (hi ? 0.0133 : 0)); loft(nm, 'glass', [R(r * 0.86, 0), R(r * 0.88, 0.003), R(r, h), R(r - 0.0032, h), R(r * 0.86 - 0.003, 0.01), R(r * 0.4, 0.009)], kGl, { lo: [0, 2] }); }; const xg = x0 + 0.036; cup('glass', xg, 0.034, 0.11); if (hi) lathe('glass.water', 'gloss', [xg, 0, 0.0092 + 0.0133], [0, 0, 1], [[0, 0.027], [0.06, 0.029]], N(18, 6), lin(0xc4d8e0));
        const xc = x1 - 0.048; if (!hi) { loft('carafe', 'glass', [[0.042, 0], [0.045, 0.004], [0.046, H * 0.5], [0.03, H * 0.7], [0.022, H * 0.8], [0.029, H - 0.004], [0.027, H]].map(([r, z]) => lift(ellipse(xc, 0, r, r, 6), z)), lin(0xd4e4ea), { lo: [0, 2, 6] }); break; }
        const Z9 = [0, 0, 1], h = H - 0.016 - zt, zz = zt - 0.0004, P = [[0.038, 0], [0.043, 0.003], [0.0455, 0.012], [0.046, h * 0.36], [0.0445, h * 0.46], [0.039, h * 0.56], [0.0305, h * 0.66], [0.0245, h * 0.74], [0.0222, h * 0.82], [0.0228, h * 0.9], [0.0265, h * 0.97], [0.0285, h - 0.0015], [0.0275, h]]; loft('carafe', 'glass', P.map(([r, z]) => lift(ellipse(xc, 0, r, r, 28), z + zz)), lin(0xd4e4ea), {});
        lathe('carafe', 'gloss', [xc, 0, zz + 0.006], Z9, [[0, 0.036], [0.006, 0.0425], [h * 0.36 - 0.006, 0.0432], [h * 0.46 - 0.006, 0.0418], [h * 0.5 - 0.006, 0.0398]], 24, lin(0xb8d2dc)); lathe('carafe', 'cork', [xc, 0, zz + h - 0.016], Z9, [[0, 0.0195], [0.0155, 0.0225], [0.017, 0.0285], [0.0275, 0.0285], [0.0322, 0.023]], 18, lin(0xc09868));
        for (const [i, u, r] of [[0, 0.13, 0.0458], [1, 0.3, 0.0459], [2, 0.8, 0.0226]]) m.as('carafe', 'glass', () => K.torus(m, [xc, 0, zz + h * u], Z9, r, 0.0018, 24, 5, lin(i > 1 ? 0xd8e4e8 : 0xf0f6f8)), { joint: true }); for (let i = 0; i < 10; i++) { const t = (i * Math.PI) / 5, c1 = Math.cos(t), s1 = Math.sin(t); rod('carafe', 'glass', [xc + c1 * 0.0462, s1 * 0.0462, zz + h * 0.145], [xc + c1 * 0.0464, s1 * 0.0464, zz + h * 0.285], 0.0018, lin(0xf0f6f8), { n: 5 }); }
        box('tray', wm, x0, x1, yf, yb, 0, 0.007, 0.002, kW, AL); for (const [p, q, u, v] of [[x0, x1, yf, yf + 0.0055], [x0, x1, yb - 0.0055, yb], [x0, x0 + 0.0055, yf + 0.005, yb - 0.005], [x1 - 0.0055, x1, yf + 0.005, yb - 0.005]]) box('tray', wm, p, q, u, v, 0.0005, 0.0165, 0.0015, kW.map((v9) => v9 * 0.9), q - p > 0.05 ? AL : FR); box('tray.felt', 'felt', x0 + 0.005, x1 - 0.005, yf + 0.005, yb - 0.005, 0.0065, 0.0105, 0, lin(c.hue), SHARP); lathe('coaster', 'cork', [xg, 0, 0.01], Z9, [[0, 0.0295], [0.0035, 0.0295]], 20, lin(0xc09868));
        // (a slice of lemon on the rim)
        const lz = 0.0133 + 0.11 - 0.004; lathe('glass.lemon', 'gloss', [xg + 0.0305, 0, lz], K.unit([0.25, 1, 0]), [[0, 0.0185], [0.0042, 0.0185]], 18, lin(0xf0c830)); lathe('glass.lemon', 'gloss', K.add([xg + 0.0305, 0, lz], K.scl(K.unit([0.25, 1, 0]), -0.0014)), K.unit([0.25, 1, 0]), [[0, 0.0155], [0.007, 0.0155]], 18, lin(0xf8eca8)); break;
      }
      default: {
        // perfume bottles on a mirrored tray
        prism('tray', 'brass', ellipse(0, 0, W / 2, D / 2, N(30, 10)), 0, 0.012, 0.004, kBr); prism('tray.glass', 'mirror', ellipse(0, 0, W / 2 - 0.012, D / 2 - 0.012, N(30, 10)), 0.006, 0.0135, 0, kGl, { as: { sharp: true } });
        const Q = [[-0.065, 0.012, 0xe0b8a8, 0], [0.0, -0.02, 0xc8a860, 1], [0.062, 0.016, 0xa8b8cc, 2]]; Q.forEach(([x, y, k, i]) => { const h = (i === 0 ? H : H * (0.6 + i * 0.12)) - 0.0133, z = 0.0133; if (i === 1) lathe('bottle.' + i, 'glass', [x, y, z], [0, 0, 1], [[0, 0.018], [h * 0.3, 0.026], [h * 0.58, 0.018], [h * 0.66, 0.008]], N(16, 6), lin(k)); else box('bottle.' + i, 'glass', x - 0.02, x + 0.02, y - 0.012, y + 0.012, z, z + h * 0.66, N(0.005, 0), lin(k)); lathe('bottle.cap.' + i, i === 2 ? 'gloss' : 'brass', [x, y, z + h * 0.655], [0, 0, 1], [[0, 0.0095], [h * 0.345, 0.0095]], N(12, 5), i === 2 ? kInk : kBr); });
      }
    }
    void prism; void drape; void WALL;
    return meta;
  }

  // ---- rugs --------------------------------------------------------------------------------------------------------------
  const RG = { large: { w: [2.3, 3.0], d: (s) => [s.w * 0.66, s.w * 0.72] }, medium: { w: [1.6, 2.1], d: (s) => [s.w * 0.62, s.w * 0.7] }, runner: { w: [0.62, 0.8], d: [1.8, 2.4] }, small: { w: [0.85, 1.1], d: (s) => [s.w * 0.6, s.w * 0.68] }, round: { w: [1.5, 2.2], d: (s) => [s.w, s.w] }, braided: { w: [1.6, 2.3], d: (s) => [s.w * 0.66, s.w * 0.72] }, sheepskin: { w: [0.6, 0.72], d: [0.95, 1.1] } };
  const HUE = [[0x7a2a2a, 0xe0cfa8, 0x2a3a52], [0x2f4058, 0xe4d8c0, 0x9a4a3a], [0x4a5a4a, 0xe0d6c0, 0xb07a4a], [0x8a8f94, 0xe8e6e0, 0x3a3e44], [0xc8b89a, 0x6a4a34, 0x9a7a54], [0xb8a8a0, 0xf0ece4, 0x6a7a88], [0xc88a4a, 0xe8d8b8, 0x5a6a5a]];
  F.family({
    id: 'homerug', name: 'Home rugs', kind: 'rug',
    budget: { l0: 9000, l1: 600 },
    slots: { kind: Object.keys(RG), pattern: ['plain', 'border', 'stripe', 'medallion', 'lattice', 'blocks', 'shag'] },
    dims: { w: (s) => RG[s.kind].w, d: (s) => (typeof RG[s.kind].d === 'function' ? RG[s.kind].d(s) : RG[s.kind].d), h: (s) => (s.kind === 'sheepskin' || s.pattern === 'shag' ? [0.022, 0.028] : [0.009, 0.013]) },
    rules(s) {
      const out = [];
      if (['braided', 'sheepskin'].includes(s.kind) && s.pattern !== undefined && s.pattern !== 'plain') out.push('a braided rug or a sheepskin has its own pattern (plain as a placeholder)');
      if (s.kind === 'round' && s.pattern !== undefined && !['plain', 'border', 'shag'].includes(s.pattern)) out.push('a round rug is plain, bordered or shag');
      if (s.pattern === 'medallion' && ['small'].includes(s.kind)) out.push('too small for a medallion');
      return out;
    },
    bad: [{ kind: 'braided', pattern: 'stripe' }, { kind: 'round', pattern: 'lattice' }],
    styles: {
      colonial: { kind: ['large', 'medium', 'runner', 'braided', 'small'], pattern: ['medallion', 'border', 'plain'] }, farmhouse: { kind: ['braided', 'medium', 'runner', 'large', 'small', 'round'], pattern: ['plain', 'stripe', 'border'] }, midcentury: { kind: ['large', 'medium', 'round', 'runner'], pattern: ['blocks', 'plain', 'shag', 'border'] },
      modern: { kind: ['large', 'medium', 'round', 'runner', 'sheepskin'], pattern: ['plain', 'lattice', 'shag', 'border', 'stripe'] }, dated: { kind: ['large', 'medium', 'small', 'runner', 'round'], pattern: ['shag', 'border', 'plain', 'medallion'] },
    },
    palette(s, r) { const h = pick(HUE, r); return { a: h[0], b: h[1], c: h[2], seed: Math.floor(r() * 1e9) }; },
    details: (s) => (['large', 'medium', 'runner', 'small'].includes(s.kind) && !['shag'].includes(s.pattern) ? ['rug', 'fringe'] : ['rug']).filter((d) => d !== 'fringe' || ['medallion', 'border', 'stripe'].includes(s.pattern)),
    build(s, lod, m) {
      const hi = lod === 0, T = F.homeTools(m, hi), { N, ellipse, loft, lift } = T, W = s.w, D = s.d, H = s.h, c = s.colors, A = lin(c.a), Bk = lin(c.b), C = lin(c.c), rnd = F.rng(c.seed | 0);
      const meta = { probes: [{ name: 'height', size: 'h', value: H, range: [0.008, 0.03] }], mount: 'floor', floor: true, clearance: { front: 0, back: 0, side: 0 } }, mat = 'felt';
      if (s.kind === 'round' || s.kind === 'braided') {
        // rings from the middle out: braids going round, or a plain round with a band
        const br = s.kind === 'braided', n = N(br ? 48 : 44, 16), q = hi ? (br ? Math.floor(Math.min(W, D) / 2 / 0.075) : 7) : 2, ds = W / 2 - D / 2, R = (r, z) => lift(ellipse(0, 0, r + ds * Math.min(1, r / (D / 2)), r, n), z), rings = [R(D / 2 - 0.004, 0), R(D / 2, H * 0.5)], tint = [];
        const KS = [A, Bk, C, A.map((v) => v * 0.7), Bk.map((v) => v * 0.85)]; for (let i = 0; i < q; i++) { const r = (D / 2) * (1 - i / q); rings.push(R(r - 0.006, H - (br && hi ? 0.001 : 0))); if (br && hi) rings.push(R(r - (D / 2 / q) * 0.5, H), R(r - (D / 2 / q) * 0.94, H - 0.001)); }
        const per = br && hi ? 3 : 1; for (let j = 0; j < rings.length + 1; j++) { const i = Math.max(0, Math.floor((j - 2) / per)); tint.push(br ? KS[(i * 2 + (c.seed % 3)) % 5] : s.pattern === 'border' && i === 1 ? Bk : A); }
        loft('rug', mat, rings, (j) => tint[j], { crease: [0] });
        return meta;
      }
      if (s.kind === 'sheepskin') {
        const kF = lin(pick([0xf2ede2, 0xf2ede2, 0xd8ccb8, 0x8a8078], rnd)), n = N(44, 24), o = (f, z) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = 1 - 0.14 * Math.pow(Math.sin(a * 2), 2) * (Math.sin(a) > 0 ? 0.5 : 1) - 0.07 * Math.max(0, Math.cos(a * 4 + Math.PI)) + (hi ? 0.02 * Math.sin(a * 9 + c.seed) : 0); return [Math.cos(a) * (W / 2) * r * f, Math.sin(a) * (D / 2) * r * f, z + (hi && f < 0.95 && z > 0.01 ? 0.0045 * ((Math.abs(Math.sin(i * 12.9 + f * 78.2) * 43758.5) % 1) - 0.75) : 0)]; });
        loft('rug', 'felt', [o(0.985, 0), o(1, 0.006), o(0.96, H * 0.8), o(0.86, H - 0.003), o(0.72, H - 0.002), o(0.55, H - 0.002), o(0.38, H - 0.002), o(0.2, H - 0.002)], kF, { lo: [0, 1, 3] }); return meta;
      }
      // a woven one: cells in its pattern over the top; fringes at its two ends
      const fr = s.pattern === 'medallion' || s.pattern === 'border' || s.pattern === 'stripe', along = W >= D, L = along ? W : D, S = along ? D : W, l = L / 2 - (fr ? 0.045 : 0), w = S / 2, shag = s.pattern === 'shag', cz = Math.max(0.045, S / 34), nl = hi ? Math.max(6, Math.round((2 * l) / cz)) : 6, nw = hi ? Math.max(4, Math.round((2 * w) / cz)) : 4, plain = s.pattern === 'plain' || shag, NL = plain ? N(14, 3) : nl, NW = plain ? N(8, 2) : nw;
      const at = (u, v) => { // (u along, v across, -1..1; e: metres in from the nearest edge)
        const e = Math.min((1 - Math.abs(u)) * l, (1 - Math.abs(v)) * w), U = u * l, V = v * w; if (plain) return A;
        if (s.pattern === 'border') return e < cz * 1.1 ? A : e < cz * 2.1 ? Bk : e < cz * 3.1 ? C : A.map((q, n) => q * 0.35 + Bk[n] * 0.65);
        if (s.pattern === 'stripe') { const i = Math.floor((U + 50) / (cz * 1.5)) % 6; return [A, Bk, Bk, C, Bk, A][i]; }
        if (s.pattern === 'lattice') { const p = cz * 5, f = (q) => Math.abs(((q / p) % 1 + 1.5) % 1 - 0.5); return Math.min(f(U + V), f(U - V)) < 0.13 ? A : Bk; }
        if (s.pattern === 'blocks') { const i = Math.floor((U + 40) / (cz * 5)), j = Math.floor((V + 40) / (cz * 4)), h = Math.abs(Math.sin(i * 12.9 + j * 78.2 + (c.seed % 97)) * 43758.5) % 1; return h < 0.34 ? A : h < 0.62 ? Bk : h < 0.8 ? C : Bk.map((q, n) => (q + A[n]) / 2); }
        // (a medallion: bands round, corners cut off, a diamond of rings in the middle)
        if (e < cz) return C; if (e < cz * 3) return Math.floor((U + V + 40) / cz) % 3 ? A.map((q) => q * 0.8) : Bk; if (e < cz * 4) return C;
        const d = Math.abs(U) / (l - cz * 4) + Math.abs(V) / (w - cz * 4), g = Math.floor((Math.abs(U) + Math.abs(V)) / cz); if (d > 1.18) return Bk.map((q, n) => q * 0.7 + C[n] * 0.3); if (d < 0.18) return Bk; if (d < 0.34) return C; if (d < 0.46) return Bk; if (d < 0.52) return A.map((q) => q * 0.6); return g % 5 === 0 && Math.floor(Math.abs(U) / cz) % 2 ? Bk : A;
      };
      const P = (u, v, z) => (along ? [u * l, v * w, z] : [-v * w, u * l, z]), hz = (i, j) => H - (hi && shag ? 0.006 * Math.abs(Math.sin(i * 5.1 + j * 3.7)) * (i && j && i < NL && j < NW ? 1 : 0) : 0), kE = shag || plain ? A : s.pattern === 'medallion' ? C : at(1, 0);
      m.as('rug', mat, () => {
        const up = [0, 0, 1], quad = (a, b, d, e, k, n) => { for (const t of [[a, b, d], [a, d, e]]) m.tri(...t, n || K.unit(K.cross(K.sub(t[1], t[0]), K.sub(t[2], t[0]))), k); }, g = (i, j, z) => P(-1 + (2 * i) / NL, -1 + (2 * j) / NW, z);
        for (let i = 0; i < NL; i++) for (let j = 0; j < NW; j++) { const k = at(-1 + (2 * i + 1) / NL, -1 + (2 * j + 1) / NW); quad(g(i, j, hz(i, j)), g(i + 1, j, hz(i + 1, j)), g(i + 1, j + 1, hz(i + 1, j + 1)), g(i, j + 1, hz(i, j + 1)), k, shag ? null : up); quad(g(i, j, 0), g(i, j + 1, 0), g(i + 1, j + 1, 0), g(i + 1, j, 0), kE, [0, 0, -1]); }
        for (let i = 0; i < NL; i++) { quad(g(i, 0, 0), g(i + 1, 0, 0), g(i + 1, 0, H), g(i, 0, H), kE); quad(g(i + 1, NW, 0), g(i, NW, 0), g(i, NW, H), g(i + 1, NW, H), kE); }
        for (let j = 0; j < NW; j++) { quad(g(NL, j, 0), g(NL, j + 1, 0), g(NL, j + 1, H), g(NL, j, H), kE); quad(g(0, j + 1, 0), g(0, j, 0), g(0, j, H), g(0, j + 1, H), kE); }
      }, { joint: true, sharp: true });
      if (fr) {
        const n = hi ? Math.round(S / 0.05) : 1; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const a = -w + (S * (i + (hi ? 0.15 : 0.01))) / n, b = -w + (S * (i + (hi ? 0.85 : 0.99))) / n, p = e * (l - 0.002), q = e * (L / 2 - (hi && i % 3 === 1 ? 0.006 : 0)), lo = Math.min(p, q), hh = Math.max(p, q); T.box(`fringe.${e > 0 ? 1 : 0}.${i}`, 'fabric', ...(along ? [lo, hh, a, b] : [a, b, lo, hh]), 0.0008, 0.0048, 0, lin(0xe8e0cc), SHARP); }
      }
      return meta;
    },
  });
})();
