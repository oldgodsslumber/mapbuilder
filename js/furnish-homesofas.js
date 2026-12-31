// A home's seating (HOME_FURNITURE_LIST.md 3): `homesofa` (ten kinds, as a sofa or a loveseat, bare or with
// pillows and a throw) and `homechair` (armchairs, a rocker, a recliner, a papasan, an ottoman). Front toward
// -y. Every seat carries an anchor (meta.seats). Adds woven cloths (cloth.plaid, .stripe, .floral, .cord) and
// F.softTools (upholstery shapes). Loads after js/furnish-homekit.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, FM = MB.furnishMaterials, { lin, unit, cross } = K, { pick, SHARP } = F;

  // ---- cloths: tinted, so the piece's color shows through the weave --------------------------------------------
  const cloth = (id, size, v, relief) => {
    FM.lib[id] = { id, tint: true, size, px: 512, group: 'fabric',
      paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, v(x / P.px, y / P.px) * (((x >> 1) + (y >> 1)) % 2 ? 1 : 0.95)); },
      relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, relief ? relief(x / P.px, y / P.px) : 0.5 + (((x >> 1) + (y >> 1)) % 2 ? 0.04 : -0.04)); },
      finish: { rough: 0.94, metal: 0, env: 0.1, normal: 0.5 } };
  };
  const band = (u) => { const f = u - Math.floor(u); return f < 0.3 ? 0.55 : f < 0.36 ? 0.95 : f < 0.42 ? 0.55 : f > 0.68 && f < 0.72 ? 0.62 : 1; };
  cloth('cloth.plaid', 0.24, (u, v) => 0.12 + 0.82 * band(u) * band(v));
  cloth('cloth.stripe', 0.16, (u) => { const f = (u * 2) % 1; return f < 0.46 ? 0.94 : f < 0.52 ? 0.5 : f < 0.9 ? 0.68 : f < 0.96 ? 0.5 : 0.94; });
  cloth('cloth.cord', 0.1, (u) => 0.72 + 0.22 * Math.abs(Math.sin(u * Math.PI * 14)), (u) => 0.3 + 0.4 * Math.abs(Math.sin(u * Math.PI * 14)));
  const BLOOM = [[0.2, 0.25, 0.13], [0.7, 0.2, 0.09], [0.45, 0.62, 0.15], [0.86, 0.7, 0.12], [0.1, 0.8, 0.08], [0.66, 0.93, 0.07]];
  cloth('cloth.floral', 0.42, (u, v) => {
    let k = 0.95; for (const [a, b, r] of BLOOM) { const dx = ((u - a + 1.5) % 1) - 0.5, dy = ((v - b + 1.5) % 1) - 0.5, d = Math.hypot(dx, dy), t = Math.atan2(dy, dx), p = r * (0.72 + 0.28 * Math.abs(Math.cos(t * 2.5))); if (d < p * 0.25) k = 0.45; else if (d < p) k = d > p * 0.85 ? 0.5 : 0.72; else if (d < r * 1.6 && Math.abs(Math.sin(t * 1.5 + 0.6)) > 0.97) k = 0.6; }
    return k;
  });
  const COV = { fabric: 'fabric', leather: 'leather', velvet: 'velvet', plaid: 'cloth.plaid', stripe: 'cloth.stripe', floral: 'cloth.floral', cord: 'cloth.cord' };
  const HUES = { fabric: [0x8a8c90, 0xc8bca8, 0x5a6a80, 0x7a8a78, 0xb0785a, 0x4a4e54, 0xd8d2c4, 0x3e5058], leather: [0x8a5632, 0x5a3622, 0x2a2624, 0x6e2a20, 0xb08a60], velvet: [0x2f4a42, 0x2a3550, 0x7a2a36, 0xb08a3a, 0x8a5a6a], plaid: [0xb06a3a, 0x8a9a5a, 0xb0503a, 0x7a8aa0, 0xc09a5a], stripe: [0x9aa8b8, 0xc8b490, 0xa8b0a0, 0xc09a90], floral: [0xd8c0a8, 0xb8c4c0, 0xd8b0a8, 0xc8c8a0], cord: [0x9a6a3a, 0x6a7050, 0x8a4a30, 0xb09060, 0x4a5a68] };
  const PIL = [0xc8963a, 0x9a4a3a, 0xe8e2d4, 0x3a5a5a, 0x2a3a52, 0xb8a8a0, 0x7a8a5a, 0xd8b8a0];

  // ---- upholstery: soft() a box rounded on every edge (its thin way across), cushion() one set on any axes,
  // lean() a back cushion leaning on what is behind it, roll() a rolled end, board() a flat shape cut in x, z
  F.softTools = function (T, m, hi) {
    const { N, rrect, lathe, box } = T, FR = { x: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], y: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    const pad = (name, mat, fr, a, b, w0, w1, r, k, o = {}) => m.as(name, mat, () => {
      if (!hi) { F.slab(m, fr, [[-a, -b], [a, -b], [a, b], [-a, b]], w0, w1, 0, k, { nE: 1, nT: 1 }); return; }
      const c = Math.min(o.cr || r * 2, a * 0.49, b * 0.49), n = (l) => Math.max(1, Math.ceil((2 * (l - c)) / 0.22)), cw = o.crown || 0; r = Math.min(r, c * 0.62);
      F.slab(m, fr, rrect(-a, a, -b, b, c, { nc: 3, sx: n(a), sy: n(b) }), w0, w1, r, k, { nE: 3, nT: cw ? 3 : 1, top: cw ? (u, v) => cw * Math.max(0, 1 - (u * u) / (a * a)) * Math.max(0, 1 - (v * v) / (b * b)) : undefined });
    }, Object.assign({ joint: true }, o.as || {}));
    const soft = (name, mat, x0, x1, y0, y1, z0, z1, r, k, o = {}) => {
      const lo = [x0, y0, z0], up = [x1, y1, z1], S = up.map((v, i) => v - lo[i]), ax = o.axis || ['x', 'y', 'z'][S.indexOf(Math.min(...S))], w = 'xyz'.indexOf(ax), u = (w + 1) % 3, v = (w + 2) % 3, C = up.map((q, i) => (q + lo[i]) / 2);
      C[w] = 0; pad(name, mat, { o: C, u: FR[ax][0], v: FR[ax][1], w: FR[ax][2] }, S[u] / 2, S[v] / 2, lo[w], up[w] - (hi ? o.crown || 0 : 0), Math.min(r, S[w] * 0.48), k, o);
    };
    const cushion = (name, mat, c, u, v, a, b, t, k, o = {}) => pad(name, mat, { o: c, u, v, w: cross(u, v) }, a, b, -t / 2, t / 2 - (hi ? o.crown || 0 : 0), Math.min(o.r || 0.035, t * 0.48), k, o);
    // over x xa..xb, resting on zs with its top at zt, its back on the plane y yi, tipped back
    const lean = (name, mat, xa, xb, yi, zs, zt, t, k, tip = 0.2, o = {}) => {
      if (!hi) zs += 0.016; // (square, it would sink in where the rounded one rests)
      const v = unit([0, tip, 1]), hb = ((zt - zs) / 2 - (t / 2) * v[1]) / v[2];
      cushion(name, mat, [(xa + xb) / 2, yi - (hb * v[1] + (t / 2) * v[2]), (zs + zt) / 2], [1, 0, 0], v, (xb - xa) / 2, hb, t, k, Object.assign({ crown: 0.018 }, o));
      return yi - 2 * hb * v[1] - t * v[2];
    };
    const roll = (name, mat, a, b, r, k, n = 18) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = Math.min(r * 0.35, L * 0.2), p = [[0, r * 0.62], [q * 0.3, r * 0.88], [q, r]], c = Math.max(1, Math.ceil((L - 2 * q) / 0.35)); for (let i = 1; i < c; i++) p.push([q + ((L - 2 * q) * i) / c, r]); lathe(name, mat, a, unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), [...p, [L - q, r], [L - q * 0.3, r * 0.88], [L, r * 0.62]], N(n, 6), k); };
    const board = (name, mat, o, y0, y1, r, k, q = {}) => m.as(name, mat, () => { const run = () => F.slab(m, { o: [0, y1, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(o, 0.2) : o, 0, y1 - y0, hi ? r : 0, k, { nE: hi ? q.nE || 3 : 1, nT: 1 }); if (q.grain) K.wood(m, q.grain, run); else run(); }, { joint: true });
    // a shape cut in y, z, x xa..xb thick
    const side = (name, mat, o, xa, xb, r, k, q = {}) => m.as(name, mat, () => { const run = () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, hi ? F.densify(o, 0.2) : o, xa, xb, hi ? r : 0, k, { nE: hi ? q.nE || 3 : 1, nT: 1 }); if (q.grain) K.wood(m, q.grain, run); else run(); }, { joint: true });
    // a folded blanket: three soft layers
    const folded = (name, mat, x0, x1, y0, y1, z, k, n = 3) => { if (!hi) { box(name, mat, x0, x1, y0, y1, z, z + n * 0.022, 0, k); return; } for (let i = 0; i < n; i++) soft(name + '.' + i, mat, x0 + i * 0.004, x1 - i * 0.003, y0 + (i % 2) * 0.006, y1 - i * 0.002, z + i * 0.0215, z + i * 0.0215 + 0.0225, 0.0108, k, { axis: 'z', cr: 0.02 }); };
    return { pad, soft, cushion, lean, roll, board, side, folded };
  };
  const kit = (s, lod, m) => {
    const hi = lod === 0, T = F.homeTools(m, hi), U = F.softTools(T, m, hi);
    return Object.assign({}, T, U, { hi, T, W: s.w, D: s.d, H: s.h, SH: s.sh, x0: -s.w / 2, x1: s.w / 2, yf: -s.d / 2, yb: s.d / 2, cm: COV[s.cover], kC: lin(s.colors.cover), kW: lin(s.colors.wood), rnd: F.rng(s.colors.seed | 0) });
  };
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FRG = { grain: [0, 1, 0] };
  const palette = (s, r) => ({ cover: pick(HUES[s.cover] || HUES.fabric, r), wood: F.STAIN[pick(s.kind === 'futon' ? ['natural', 'black', 'espresso'] : ['walnut', 'cherry', 'honey', 'espresso', 'natural'], r)], pil: pick(PIL, r), pil2: pick(PIL, r), throw: pick(PIL, r), seed: Math.floor(r() * 1e9) });

  // ---- sofas --------------------------------------------------------------------------------------------------------
  const SO = {
    rolled: { h: [0.86, 0.94], d: [0.92, 1.0] }, camel: { h: [0.9, 0.98], d: [0.8, 0.88] }, slip: { h: [0.84, 0.92], d: [0.94, 1.02] }, taper: { h: [0.78, 0.84], d: [0.82, 0.9] }, track: { h: [0.74, 0.82], d: [0.92, 1.02] },
    chester: { h: [0.72, 0.78], d: [0.92, 1.0] }, stuffed: { h: [0.98, 1.05], d: [0.98, 1.06] }, woodarm: { h: [0.84, 0.92], d: [0.84, 0.92] }, sectional: { h: [0.76, 0.86], d: [1.5, 1.68] }, futon: { h: [0.82, 0.9], d: [0.88, 0.96] },
  };
  const COVERS = { rolled: ['fabric', 'leather', 'floral', 'stripe'], camel: ['fabric', 'velvet', 'stripe', 'floral'], slip: ['fabric', 'stripe'], taper: ['fabric', 'leather', 'velvet', 'cord'], track: ['fabric', 'leather', 'velvet'], chester: ['leather', 'velvet'], stuffed: ['leather', 'fabric', 'cord', 'plaid'], woodarm: ['plaid', 'cord', 'floral'], sectional: ['fabric', 'leather', 'cord'], futon: ['fabric', 'cord'] };
  F.family({
    id: 'homesofa', name: 'Home sofas', kind: 'seat',
    budget: { l0: 22000, l1: 900 },
    slots: { kind: Object.keys(SO), size: ['sofa', 'loveseat'], cover: Object.keys(COV), dressed: ['bare', 'pillows', 'throw', 'both'], side: ['right', 'left'] },
    dims: { w: (s) => (s.kind === 'sectional' ? [2.3, 2.7] : s.size === 'loveseat' ? [1.35, 1.6] : s.kind === 'futon' ? [1.95, 2.1] : [1.9, 2.25]), d: (s) => SO[s.kind].d, h: (s) => SO[s.kind].h, sh: [0.42, 0.46] },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.cover !== undefined && !COVERS[s.kind].includes(s.cover)) out.push(`a ${s.kind} sofa is not covered in ${s.cover}`);
      if (s.side === 'left' && s.kind !== undefined && s.kind !== 'sectional') out.push('only a sectional has a chaise side (right as a placeholder)');
      if (s.size === 'loveseat' && ['sectional', 'futon'].includes(s.kind)) out.push('it comes in one size (sofa as a placeholder)');
      return out;
    },
    bad: [{ kind: 'chester', cover: 'plaid' }, { kind: 'sectional', size: 'loveseat' }],
    styles: {
      colonial: { kind: ['rolled', 'camel', 'chester'], cover: ['fabric', 'velvet', 'leather', 'floral', 'stripe'], side: ['right'] }, farmhouse: { kind: ['slip', 'rolled'], cover: ['fabric', 'stripe', 'floral', 'leather'], side: ['right'] },
      midcentury: { kind: ['taper'], cover: ['fabric', 'leather', 'velvet', 'cord'], side: ['right'] }, modern: { kind: ['track', 'sectional', 'futon', 'taper'], cover: ['fabric', 'leather', 'velvet'] }, dated: { kind: ['stuffed', 'woodarm', 'sectional', 'futon'], cover: ['plaid', 'cord', 'leather', 'fabric', 'floral'] },
    },
    palette,
    details: (s) => ['seat', 'back', ...({ rolled: ['arm', 'leg'], camel: ['arm', 'leg'], slip: ['arm', 'skirt'], taper: ['arm', 'leg'], track: ['arm', 'leg'], chester: ['arm', 'button', 'leg'], stuffed: ['arm'], woodarm: ['frame'], sectional: ['arm', 'chaise', 'leg'], futon: ['frame'] }[s.kind]), ...(['pillows', 'both'].includes(s.dressed) ? ['pillow'] : []), ...(['throw', 'both'].includes(s.dressed) ? ['throw'] : [])],
    build: (s, lod, m) => buildSofa(s, lod, m),
  });

  function buildSofa(s, lod, m) {
    const e = kit(s, lod, m), { hi, T, W, D, H, SH, x0, x1, yf, yb, N, cm, kC, kW, rnd, box, lathe, soft, lean, roll, board, folded, pillow } = e, kind = s.kind, love = s.size === 'loveseat', seats = [], kC2 = kC.map((v) => v * 1.05);
    const O = { rolled: { aw: 0.17, zA: 0.64, zL: 0.1, bt: 0.13, leg: 'bun' }, camel: { aw: 0.15, zA: 0.66, zL: 0.16, bt: 0.1, leg: 'block' }, slip: { aw: 0.18, zA: 0.62, zL: 0, bt: 0.14 }, taper: { aw: 0.075, zA: 0.6, zL: 0.17, bt: 0.09, leg: 'taper' }, track: { aw: 0.17, zA: 0.6, zL: 0.07, bt: 0.14, leg: 'block' }, chester: { aw: 0.19, zA: H, zL: 0.09, bt: 0.19, leg: 'bun' }, stuffed: { aw: 0.24, zA: 0.64, zL: 0, bt: 0.16 }, woodarm: { aw: 0.1, zA: 0.6, zL: 0, bt: 0.05 }, sectional: { aw: 0.15, zA: 0.6, zL: 0.06, bt: 0.14, leg: 'block' }, futon: { aw: 0.085, zA: 0.58, zL: 0, bt: 0.04 } }[kind];
    const { aw, zA, zL, bt } = O, a = x0 + aw, b = x1 - aw, yi = kind === 'taper' ? yb - bt - (H - 0.02 - SH) * 0.12 - 0.03 : yb - bt, yb0 = kind === 'taper' ? yb - 0.03 : yi + 0.004, n = kind === 'camel' || kind === 'futon' ? 1 : love ? 2 : kind === 'taper' || kind === 'track' ? 2 : 3, zB = SH - (kind === 'track' || kind === 'sectional' || kind === 'stuffed' ? 0.18 : kind === 'taper' ? 0.13 : 0.15);
    const ym = kind === 'sectional' ? yb - 0.94 : yf; // the main seat's front
    const seatAt = (x, y = yi - 0.3) => seats.push({ p: [x, Math.max(yf + 0.12, y), SH], facing: [0, -1], h: SH });
    const base = (xa = a, xb = b, y = ym + 0.03, nm = 'base') => box(nm, cm, xa - 0.003, xb + 0.003, y, yi + 0.004, zL + 0.004, zB, N(0.01, 0), kC);
    const row = (o = {}) => { const w = (b - a) / n; for (let i = 0; i < n; i++) { const p = a + i * w + 0.0015, q = a + (i + 1) * w - 0.0015; soft('seat.' + i, cm, p, q, ym + (o.out || 0), yi + 0.002, zB - 0.004, SH, o.r || 0.035, kC2, { crown: 0.012, axis: 'z' }); if (o.back !== false) lean('back.cushion.' + i, cm, p, q, yi + 0.01, SH - 0.028, H, o.t || 0.15, kC2, o.tip || 0.17, { r: 0.045, crown: 0.025 }); } const c = Math.max(2, Math.round((b - a) / 0.62)); for (let i = 0; i < c; i++) seatAt(a + ((b - a) * (i + 0.5)) / c, yi - 0.28); };
    const legs = (k = O.leg, d0 = ym) => T.legs('leg', 'oak', k, x0 + 0.03, x1 - 0.03, d0 + 0.05, yb - 0.03, zL + 0.005, kW);
    const each = (fn) => [-1, 1].forEach((q) => fn(q, q > 0 ? 1 : 0, q > 0 ? b : x0, q > 0 ? x1 : a));
    let throwArm = false, yBack = 0, throwX = null;
    switch (kind) {
      case 'rolled': case 'chester': {
        const r = kind === 'chester' ? 0.09 : 0.08, zr = zA - r;
        each((q, i) => { const xa = q > 0 ? b : x0 + 0.035, xb = q > 0 ? x1 - 0.035 : a; soft('arm.' + i, cm, xa, xb, yf + 0.02, yb - 0.006, zL, zr - r + 0.014, 0.02, kC, { axis: 'x' }); roll('arm.roll.' + i, cm, [q * (W / 2 - r), yf + 0.008, zr], [q * (W / 2 - r), yb - 0.002, zr], r, kC); if (hi) lathe('arm.rosette.' + i, cm, [q * (W / 2 - r), yf + 0.0085, zr], [0, -1, 0], [[0, 0.024], [0.004, 0.022], [0.008, 0.012]], 14, kC.map((v) => v * 0.8)); });
        base(); legs();
        if (kind === 'rolled') { soft('back', cm, a - 0.002, b + 0.002, yi, yb, zL + 0.006, H - 0.05, 0.035, kC, { axis: 'y' }); row(); } else {
          soft('back', cm, a - 0.002, b + 0.002, yi + 0.03, yb - 0.02, zL + 0.006, zr - r + 0.014, 0.02, kC, { axis: 'y' }); roll('back.roll', cm, [a - 0.012, yb - r - 0.002, zr], [b + 0.012, yb - r - 0.002, zr], r, kC);
          for (let i = 0; i < n; i++) soft('back.pad.' + i, cm, a + 0.002 + ((b - a - 0.004) * i) / n + 0.001, a + 0.002 + ((b - a - 0.004) * (i + 1)) / n - 0.001, yi - 0.03, yi + 0.034, SH - 0.016, zr - r + 0.03, 0.02, kC2, { axis: 'y' }); row({ back: false });
          const nx = Math.round((b - a) / 0.17); if (hi) for (let j = 0; j < 2; j++) for (let i = 0; i < nx - (j % 2); i++) lathe(`button.${j}.${i}`, cm, [((i - (nx - (j % 2) - 1) / 2) * (b - a - 0.1)) / nx, yi - 0.028, SH + 0.042 + j * 0.055], [0, -1, 0], [[0, 0.012], [0.004, 0.011], [0.008, 0.006]], 10, kC.map((v) => v * 0.6));
          if (hi) each((q, i) => { for (let j = 0; j < 4; j++) lathe(`button.arm.${i}.${j}`, cm, [q * (W / 2 - aw + 0.001), yf + 0.16 + j * 0.16, SH + 0.045], [-q, 0, 0], [[0, 0.012], [0.004, 0.011], [0.008, 0.006]], 10, kC.map((v) => v * 0.6)); });
        }
        break;
      }
      case 'camel': {
        const r = 0.062, zr = zA - r; each((q, i) => { soft('arm.' + i, cm, q > 0 ? b : x0 + 0.045, q > 0 ? x1 - 0.045 : a, yf + 0.07, yb - 0.006, zL, zr - r + 0.012, 0.016, kC, { axis: 'x' }); roll('arm.roll.' + i, cm, [q * (W / 2 - r), yf + 0.05, zr], [q * (W / 2 - r), yb - 0.004, zr], r, kC); });
        base(a, b, yf + 0.03); legs();
        const ns = N(17, 7), hump = Array.from({ length: ns }, (_, i) => { const u = 1 - (2 * i) / (ns - 1); return [u * (b + 0.002), zA + 0.03 + (H - zA - 0.03) * Math.pow(Math.cos((u * Math.PI) / 2), 1.5)]; });
        board('back', cm, [[a - 0.002, zL + 0.006], [b + 0.002, zL + 0.006], ...hump], yi, yb, 0.03, kC); row({ back: false });
        if (hi) for (const x of [-0.25, 0, 0.25]) lathe('back.button.' + (x + 0.25) * 4, cm, [x * (b - a), yi + 0.001, SH + 0.24], [0, -1, 0], [[0, 0.012], [0.005, 0.011], [0.009, 0.005]], 10, kC.map((v) => v * 0.65));
        break;
      }
      case 'slip': {
        each((q, i, p, w) => soft('arm.' + i, cm, p, w, yf + 0.012, yb - 0.004, 0.2, zA, 0.05, kC, { axis: 'x' })); throwArm = true;
        box('base', cm, a - 0.003, b + 0.003, yf + 0.03, yb0, 0.16, zB, N(0.01, 0), kC); soft('back', cm, a - 0.002, b + 0.002, yi, yb, 0.19, H - 0.07, 0.045, kC, { axis: 'y' }); row({ t: 0.17 });
        // (the skirt: a panel along each side, a pleat at every corner and in the middle)
        const zs = 0.235, t = 0.012; box('skirt.f', cm, x0 + 0.003, x1 - 0.003, yf + 0.002, yf + 0.002 + t, 0, zs, N(0.004, 0), kC); box('skirt.b', cm, x0 + 0.003, x1 - 0.003, yb - 0.002 - t, yb - 0.002, 0, zs, N(0.004, 0), kC); each((q, i) => box('skirt.s' + i, cm, q > 0 ? x1 - 0.002 - t : x0 + 0.002, q > 0 ? x1 - 0.002 : x0 + 0.002 + t, yf + 0.012, yb - 0.012, 0.001, zs - 0.001, N(0.004, 0), kC));
        if (hi) for (const [i, x] of [x0 + 0.09, 0, x1 - 0.09].entries()) box('skirt.pleat.' + i, cm, x - 0.05, x + 0.05, yf - 0.004, yf + 0.0035, 0.002, zs - 0.004, 0.003, kC); break;
      }
      case 'taper': {
        each((q, i, p, w) => soft('arm.' + i, cm, p, w, yf + 0.03, yb - 0.03, zB - 0.09, zA, 0.024, kC, { axis: 'x' })); box('base', cm, a - 0.003, b + 0.003, yf + 0.04, yb - 0.03, zL + 0.045, zB, N(0.01, 0), kC); box('frame', 'oak', x0 + 0.02, x1 - 0.02, yf + 0.045, yb - 0.04, zL, zL + 0.048, N(0.004, 0), kW, AL); legs();
        lean('back', cm, a - 0.001, b + 0.001, yb, zB - 0.004, H - 0.02, bt, kC, 0.12, { r: 0.03, crown: 0.004 }); row({ t: 0.12, tip: 0.2, r: 0.03, back: false });
        const w = (b - a) / n; for (let i = 0; i < n; i++) lean('back.cushion.' + i, cm, a + i * w + 0.0015, a + (i + 1) * w - 0.0015, yb - bt + 0.006, SH - 0.022, H, 0.12, kC2, 0.12, { r: 0.035, crown: 0.018 });
        break;
      }
      case 'track': case 'sectional': {
        const L = s.side === 'left' ? -1 : 1; throwArm = kind === 'track';
        each((q, i, p, w) => soft('arm.' + i, cm, p, w, ym + 0.008, yb - 0.004, zL, zA, 0.022, kC, { axis: 'x' })); soft('back', cm, a - 0.002, b + 0.002, yi, yb, zL + 0.007, H - 0.1, 0.025, kC, { axis: 'y' });
        if (kind === 'track') { base(); legs(); row({ t: 0.18, tip: 0.2, r: 0.03 }); break; }
        // the chaise: the last seat runs out to yf
        const cw = Math.min(0.86, (b - a) * 0.38), mx = (p, q) => (L > 0 ? [p, q] : [-q, -p]), xs = b - cw, wn = (xs - a) / 2, bk = (nm, p, q) => { const [u, v] = mx(p, q); lean(nm, cm, u + 0.0015, v - 0.0015, yi + 0.01, SH - 0.028, H, 0.18, kC2, 0.2, { r: 0.045, crown: 0.025 }); };
        { const [u, v] = mx(a - 0.003, xs - 0.001); box('base', cm, u, v, ym + 0.03, yb0, zL + 0.004, zB, N(0.01, 0), kC); } { const [u, v] = mx(xs + 0.001, b - 0.001); box('chaise', cm, u, v, yf + 0.03, yb0, zL + 0.004, zB, N(0.01, 0), kC); const [p, q] = mx(xs, b); soft('chaise.seat', cm, p + 0.0015, q - 0.0015, yf, yi + 0.002, zB - 0.004, SH, 0.03, kC2, { crown: 0.012, axis: 'z' }); bk('back.cushion.2', xs, b); }
        for (let i = 0; i < 2; i++) { const [p, q] = mx(a + i * wn, a + (i + 1) * wn); soft('seat.' + i, cm, p + 0.0015, q - 0.0015, ym, yi + 0.002, zB - 0.004, SH, 0.03, kC2, { crown: 0.012, axis: 'z' }); bk('back.cushion.' + i, a + i * wn, a + (i + 1) * wn); seatAt((p + q) / 2, yi - 0.28); }
        seatAt((L * (xs + b)) / 2, yi - 0.28); legs(); { const [u, v] = mx(xs + 0.03, b - 0.03); for (const [x, i] of [[u, 0], [v - 0.045, 1]]) box('leg.chaise.' + i, 'oak', x, x + 0.045, yf + 0.06, yf + 0.105, 0, zL + 0.008, N(0.003, 0), kW, UP); }
        break;
      }
      case 'stuffed': {
        each((q, i, p, w) => { soft('arm.' + i, cm, p + (q > 0 ? 0 : 0.012), w - (q > 0 ? 0.012 : 0), yf + 0.02, yb - 0.004, 0.012, zA - 0.12, 0.045, kC, { axis: 'x' }); soft('arm.pad.' + i, cm, p, w, yf, yb - 0.09, zA - 0.135, zA, 0.06, kC2, { crown: 0.015, axis: 'z', cr: 0.09 }); });
        box('base', cm, a - 0.003, b + 0.003, yf + 0.03, yb0, 0.016, zB, N(0.01, 0), kC); box('plinth', 'plastic', x0 + 0.06, x1 - 0.06, yf + 0.07, yb - 0.05, 0, 0.02, 0, lin(0x1a1a1a), SHARP); soft('back', cm, a - 0.002, b + 0.002, yi, yb, 0.018, H - 0.05, 0.05, kC, { axis: 'y' }); row({ back: false, r: 0.055 });
        const w = (b - a) / n, zm = SH + (H - SH) * 0.56; for (let i = 0; i < n; i++) { const p = a + i * w + 0.0015, q = a + (i + 1) * w - 0.0015; lean('back.cushion.' + i, cm, p, q, yi + 0.012, SH - 0.032, zm, 0.2, kC2, 0.12, { r: 0.07, crown: 0.03 }); lean('back.head.' + i, cm, p, q, yi + 0.012, zm - 0.03, H, 0.18, kC2, 0.08, { r: 0.07, crown: 0.03 }); }
        break;
      }
      case 'woodarm': {
        // an oak frame, its arms broad boards, plaid cushions on it
        each((q, i, p, w) => { const u = p + 0.012, v = w - 0.012; box(`frame.front.${i}`, 'oak', u, v, yf + 0.05, yf + 0.13, 0, zA - 0.034, N(0.006, 0), kW, UP); box(`frame.back.${i}`, 'oak', u, v, yb - 0.11, yb - 0.03, 0, zA - 0.034, N(0.006, 0), kW, UP); box(`frame.arm.${i}`, 'oak', p, w, yf + 0.01, yb - 0.012, zA - 0.036, zA, N(0.01, 0), kW, FRG); box(`frame.side.${i}`, 'oak', u + 0.012, v - 0.012, yf + 0.126, yb - 0.106, 0.2, 0.3, N(0.004, 0), kW, FRG); if (hi) for (let j = 0; j < 3; j++) box(`frame.slat.${i}.${j}`, 'oak', u + 0.022, v - 0.022, yf + 0.22 + j * 0.16, yf + 0.28 + j * 0.16, 0.297, zA - 0.033, 0.003, kW, UP); });
        box('frame.rail', 'oak', a - 0.014, b + 0.014, yf + 0.055, yf + 0.09, 0.17, zB - 0.004, N(0.006, 0), kW, AL); box('frame.back.rail', 'oak', a - 0.014, b + 0.014, yb - 0.075, yb - 0.04, 0.17, zB - 0.004, N(0.006, 0), kW, AL); box('frame.deck', 'pine', a - 0.004, b + 0.004, yf + 0.086, yb - 0.072, zB - 0.03, zB - 0.006, 0, lin(0xc8a878), SHARP);
        box('back', 'oak', a - 0.014, b + 0.014, yi + 0.002, yb - 0.014, 0.52, H - 0.16, N(0.004, 0), kW, AL); row({ t: 0.17, tip: 0.2, out: 0.02 }); break;
      }
      default: {
        // a futon: a folded mattress on a slatted frame
        each((q, i, p, w) => { for (const [j, y] of [yf + 0.04, yb - 0.15].entries()) box(`frame.post.${i}.${j}`, 'oak', p + 0.012, w - 0.012, y, y + 0.06, 0, zA - 0.026, N(0.004, 0), kW, UP); box(`frame.arm.${i}`, 'oak', p, w, yf + 0.006, yb - 0.01, zA - 0.028, zA, N(0.006, 0), kW, FRG); box(`frame.low.${i}`, 'oak', p + 0.018, w - 0.018, yf + 0.096, yb - 0.146, 0.14, 0.21, N(0.004, 0), kW, FRG); if (hi) for (let j = 0; j < 5; j++) box(`frame.slat.${i}.${j}`, 'oak', p + 0.03, w - 0.03, yf + 0.15 + j * 0.105, yf + 0.185 + j * 0.105, 0.207, zA - 0.025, 0.003, kW, UP); });
        box('frame.rail', 'oak', a - 0.016, b + 0.016, yf + 0.05, yf + 0.085, zB - 0.08, zB, N(0.004, 0), kW, AL); box('frame.back.rail', 'oak', a - 0.016, b + 0.016, yb - 0.14, yb - 0.105, zB - 0.08, zB, N(0.004, 0), kW, AL); if (hi) for (let j = 0; j < 9; j++) { const x = a + ((b - a) * (j + 0.5)) / 9; box('frame.deck.' + j, 'oak', x - 0.04, x + 0.04, yf + 0.081, yb - 0.137, zB - 0.022, zB - 0.004, 0, kW, { ...FRG, as: { sharp: true } }); } else box('frame.deck.0', 'oak', a, b, yf + 0.081, yb - 0.137, zB - 0.022, zB - 0.004, 0, kW, SHARP);
        box('back.board', 'oak', a - 0.016, b + 0.016, yi - (H - zA + 0.075) * 0.26 + 0.008, yi - (H - zA + 0.075) * 0.26 + 0.03, zA - 0.12, zA - 0.03, N(0.004, 0), kW, AL);
        yBack = lean('back', cm, a + 0.002, b - 0.002, yi + 0.0, zB - 0.012, H, 0.15, kC, 0.26, { r: 0.05, crown: 0.012 }); soft('seat', cm, a + 0.002, b - 0.002, yf + 0.004, yBack + N(0.024, 0.008), zB - 0.004, SH, 0.05, kC, { crown: 0.012, axis: 'z' });
        for (let i = 0; i < 3; i++) seatAt(a + ((b - a) * (i + 0.5)) / 3, yi - 0.4);
      }
    }
    // pillows in the corners, a throw over the arm or folded on the seat
    const front = kind === 'chester' ? yi - 0.03 : kind === 'camel' ? yi : kind === 'taper' ? yb - bt - 0.17 : kind === 'futon' ? yBack + 0.02 : kind === 'stuffed' ? yi - 0.24 : yi - 0.22, pz = SH + 0.177;
    if (['pillows', 'both'].includes(s.dressed)) {
      const v = unit([0, 0.42, 0.9]), PM = ['fabric', 'velvet', 'cloth.stripe', 'fabric', 'cloth.plaid'], one = (i, x, k, mt, z = 0) => pillow('pillow.' + i, mt, [x, front - 0.145 - z, pz], unit([1, 0, 0.0]), v, 0.21, 0.21, 0.07, lin(k)); const q = Math.max(0.215, Math.min(0.24, (b - a) * 0.2));
      one(0, a + q, s.colors.pil, pick(PM, rnd)); if (!(love && s.dressed === 'both')) one(1, b - q, s.colors.pil2, pick(PM, rnd)); if (!love && kind !== 'futon' && s.dressed === 'pillows' && rnd() < 0.5) one(2, a + q + 0.44, s.colors.pil2, 'fabric');
    }
    if (['throw', 'both'].includes(s.dressed)) {
      const off = love && s.dressed === 'both' ? (b - a) * 0.24 : 0.05; throwX = throwArm ? null : (a + b) / 2 + off; const kT = lin(s.colors.throw), ty = rnd() < 0.5 ? 'cloth.stripe' : 'fabric';
      if (throwArm) {
        const g = 0.0065, r = !hi ? 0 : kind === 'slip' ? 0.05 : 0.022, xo = x1 + g, xi = b - g, zt = zA + g, na = N(4, 1), p = [], z1 = Math.max(SH + 0.012, 0.44); p.push([0.3, xo]); if (hi) p.push([0.4, xo], [0.48, xo]);
        for (let i = 0; i <= na; i++) { const q = ((i / na) * Math.PI) / 2; p.push([zt - r - g + (r + g) * Math.sin(q), xo - r - g + (r + g) * Math.cos(q)]); } for (let i = 0; i <= na; i++) { const q = ((i / na) * Math.PI) / 2; p.push([zt - r - g + (r + g) * Math.cos(q), xi + r + g - (r + g) * Math.sin(q)]); } p.push([z1, xi]);
        void z1; T.sheet('throw', ty, 'y', p.slice(0, -1), yf + 0.22, yf + 0.62, N(5, 1), 0.01, kT);
      } else { const ts = Math.min(0.36, (b - a) * 0.3); folded('throw', ty, (a + b) / 2 - ts / 2 + off, (a + b) / 2 + ts / 2 + off, ym + 0.05, Math.min(ym + 0.38, front - (s.dressed === 'both' ? 0.17 : 0.1)), SH - 0.004, kT); }
    }
    // (a seat is where nothing lies: forward of the pillows, clear of a folded throw and of the seams)
    const seamed = (x) => Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n).some((q) => Math.abs(q - x) < 0.01);
    const free = seats.filter((q) => throwX === null || Math.abs(q.p[0] - throwX) > 0.3); for (const q of free) { q.p[1] = Math.max(q.p[1] > ym ? ym + 0.14 : yf + 0.14, front - (s.dressed === 'pillows' || s.dressed === 'both' ? 0.42 : 0.14)); if (seamed(q.p[0])) q.p[0] += 0.03; q.p[2] = SH - 0.006; }
    return { seats: free, probes: [{ name: 'seat', size: 'sh', value: SH, range: [0.4, 0.48] }, { name: 'height', size: 'h', value: H, range: SO[kind].h }], mount: 'floor', clearance: { front: 0.45, back: 0, side: 0 } };
  }

  // ---- armchairs ----------------------------------------------------------------------------------------------------
  const CH = {
    wing: { w: [0.76, 0.84], d: [0.8, 0.88], h: [1.08, 1.18] }, club: { w: [0.82, 0.92], d: [0.84, 0.92], h: [0.78, 0.86] }, lounge: { w: [0.68, 0.76], d: [0.76, 0.84], h: [0.76, 0.84] }, shell: { w: [0.78, 0.86], d: [0.78, 0.86], h: [0.84, 0.94] }, recliner: { w: [0.9, 1.0], d: [0.9, 1.0], h: [1.0, 1.1] },
    barrel: { w: [0.74, 0.82], d: [0.74, 0.8], h: [0.7, 0.76] }, rocker: { w: [0.6, 0.66], d: [0.8, 0.88], h: [1.05, 1.15] }, papasan: { w: [1.0, 1.12], d: (s) => [s.w * 0.96, s.w], h: [0.78, 0.86] }, slipper: { w: [0.6, 0.68], d: [0.7, 0.78], h: [0.8, 0.88] }, ottoman: { w: [0.55, 0.68], d: [0.42, 0.5], h: [0.4, 0.44] },
  };
  const CCOV = { wing: ['fabric', 'leather', 'floral', 'stripe', 'velvet'], club: ['leather', 'fabric', 'velvet', 'stripe'], lounge: ['fabric', 'leather', 'cord'], shell: ['leather', 'fabric'], recliner: ['leather', 'cord', 'plaid', 'fabric'], barrel: ['velvet', 'fabric', 'cord'], rocker: ['fabric', 'plaid', 'floral'], papasan: ['fabric', 'cord', 'velvet'], slipper: ['velvet', 'fabric', 'floral', 'stripe'], ottoman: ['fabric', 'leather', 'velvet', 'floral', 'cord', 'stripe'] };
  F.family({
    id: 'homechair', name: 'Home armchairs', kind: 'seat',
    budget: { l0: 14000, l1: 900 },
    slots: { kind: Object.keys(CH), cover: Object.keys(COV), dressed: ['bare', 'pillow'] },
    dims: { w: (s) => CH[s.kind].w, d: (s) => (typeof CH[s.kind].d === 'function' ? CH[s.kind].d(s) : CH[s.kind].d), h: (s) => CH[s.kind].h, sh: (s) => (s.kind === 'ottoman' ? [s.h, s.h] : s.kind === 'papasan' ? [0.4, 0.44] : [0.41, 0.45]) },
    rules(s) {
      const out = [];
      if (s.kind !== undefined && s.cover !== undefined && !CCOV[s.kind].includes(s.cover)) out.push(`a ${s.kind} is not covered in ${s.cover}`);
      if (s.dressed === 'pillow' && ['papasan', 'ottoman', 'shell', 'recliner', 'rocker'].includes(s.kind)) out.push('no loose pillow on it');
      return out;
    },
    bad: [{ kind: 'shell', cover: 'floral' }],
    styles: {
      colonial: { kind: ['wing', 'club', 'slipper', 'rocker', 'ottoman'], cover: ['fabric', 'leather', 'floral', 'stripe', 'velvet'] }, farmhouse: { kind: ['club', 'rocker', 'wing', 'ottoman'], cover: ['fabric', 'plaid', 'stripe', 'floral'] },
      midcentury: { kind: ['lounge', 'shell', 'slipper', 'ottoman'], cover: ['fabric', 'leather', 'cord', 'velvet'] }, modern: { kind: ['barrel', 'shell', 'club', 'ottoman'], cover: ['fabric', 'leather', 'velvet', 'cord'] }, dated: { kind: ['recliner', 'papasan', 'slipper', 'rocker', 'ottoman'], cover: ['cord', 'plaid', 'leather', 'fabric', 'floral'] },
    },
    palette,
    details: (s) => ({ wing: ['seat', 'back', 'wing', 'arm', 'leg'], club: ['seat', 'back', 'arm', 'leg'], lounge: ['frame', 'seat', 'back'], shell: ['shell', 'seat', 'back', 'base'], recliner: ['seat', 'back', 'arm', 'lever'], barrel: ['back', 'seat', 'base'], rocker: ['runner', 'seat', 'spindle', 'arm'], papasan: ['rim', 'base', 'cushion'], slipper: ['seat', 'back', 'leg'], ottoman: ['pad', 'leg'] })[s.kind].concat(s.dressed === 'pillow' ? ['pillow'] : []),
    build: (s, lod, m) => buildChair(s, lod, m),
  });

  function buildChair(s, lod, m) {
    const e = kit(s, lod, m), { hi, T, W, D, H, SH, x0, x1, yf, yb, N, cm, kC, kW, box, lathe, rod, soft, lean, roll, side, cushion, pillow, sheet, ellipse, loft, prism } = e, kind = s.kind, kC2 = kC.map((v) => v * 1.05), kM = lin(0xc8ccd0);
    const each = (fn) => [-1, 1].forEach((q) => fn(q, q > 0 ? 1 : 0)), R = CH[kind].h, meta = { seats: [{ p: [0, -0.02, SH], facing: [0, -1], h: SH }], probes: [{ name: 'height', size: 'h', value: H, range: R }], mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
    let front = 0;
    switch (kind) {
      case 'wing': {
        const aw = 0.12, a = x0 + aw, b = x1 - aw, bt = 0.11, yi = yb - bt, zL = 0.17, zB = SH - 0.14, r = 0.056, zA = 0.64;
        box('base', cm, a - 0.003, b + 0.003, yf + 0.03, yi + 0.004, zL + 0.004, zB, N(0.01, 0), kC); T.legs('leg', 'oak', 'turned', x0 + 0.05, x1 - 0.05, yf + 0.04, yb - 0.03, zL + 0.004, kW); soft('back', cm, a - 0.002, b + 0.002, yi, yb, zL + 0.007, H, 0.045, kC, { axis: 'y' });
        each((q, i) => {
          const o = q > 0 ? [b, x1 - 0.03] : [x0 + 0.03, a]; soft('arm.' + i, cm, o[0], o[1], yf + 0.07, yb - 0.02, zL, zA - 2 * r + 0.012, 0.02, kC, { axis: 'x' }); roll('arm.roll.' + i, cm, [q * (W / 2 - r), yf + 0.05, zA - r], [q * (W / 2 - r), yb - 0.006, zA - r], r, kC);
          // (the wing: from the arm up and forward beside the head)
          const w = [q > 0 ? b - 0.001 : a - 0.055, q > 0 ? b + 0.055 : a + 0.001]; side('wing.' + i, cm, [[yb - 0.012, zA - 0.002], [yb - 0.012, H - 0.07], [yb - 0.08, H - 0.05], [yb - 0.2, H - 0.075], [yb - 0.27, H - 0.16], [yb - 0.25, H - 0.32], [yb - 0.2, zA - 0.002]].reverse(), w[0], w[1], 0.022, kC);
        });
        soft('seat', cm, a + 0.0015, b - 0.0015, yf, yi + 0.002, zB - 0.004, SH, 0.04, kC2, { crown: 0.014, axis: 'z' }); soft('back.pad', cm, a + 0.006, b - 0.006, yi - 0.05, yi + 0.003, SH - 0.014, H - 0.06, 0.024, kC2, { axis: 'y' }); front = yi - 0.05; break;
      }
      case 'club': {
        const aw = 0.18, a = x0 + aw, b = x1 - aw, bt = 0.14, yi = yb - bt, zL = 0.09, zB = SH - 0.15, zA = 0.62; each((q, i) => soft('arm.' + i, cm, q > 0 ? b : x0, q > 0 ? x1 : a, yf + 0.012, yb - 0.004, zL, zA, 0.06, kC, { axis: 'x', cr: 0.09 }));
        box('base', cm, a - 0.003, b + 0.003, yf + 0.03, yi + 0.004, zL + 0.004, zB, N(0.01, 0), kC); soft('back', cm, a - 0.002, b + 0.002, yi, yb, zL + 0.007, H - 0.05, 0.05, kC, { axis: 'y' }); T.legs('leg', 'oak', 'bun', x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.03, zL + 0.008, kW);
        soft('seat', cm, a + 0.0015, b - 0.0015, yf, yi + 0.002, zB - 0.004, SH, 0.045, kC2, { crown: 0.014, axis: 'z' }); lean('back.cushion', cm, a + 0.0015, b - 0.0015, yi + 0.01, SH - 0.03, H, 0.15, kC2, 0.17, { r: 0.05, crown: 0.025 }); front = yi - 0.21; break;
      }
      case 'lounge': {
        // a wood frame, its arms paddles, two loose cushions
        const px = W / 2 - 0.02, zf = SH - 0.13, zb = SH - 0.17, yA = yf + 0.08, yB = yb - 0.13; each((q, i) => { const x = q * px, u = [x - 0.016, x + 0.016]; rod('frame.leg.f' + i, 'oak', [x, yA - 0.02, 0.0015], [x, yA + 0.03, 0.55], 0.0155, kW, { n: N(12, 4) }); rod('frame.leg.b' + i, 'oak', [x, yB + 0.09, 0.0027], [x, yB, 0.52], 0.0155, kW, { n: N(12, 4) }); side('frame.arm.' + i, 'oak', !hi ? [[yf + 0.03, 0.54], [yB + 0.06, 0.508], [yB + 0.06, 0.532], [yf + 0.03, 0.578]] : [[yf + 0.03, 0.535], [yf + 0.2, 0.552], [yB + 0.06, 0.508], [yB + 0.06, 0.532], [yf + 0.2, 0.578], [yf + 0.03, 0.562]], u[0] - 0.012, u[1] + 0.012, 0.008, kW, { grain: [0, 1, 0], nE: 2 }); });
        rod('frame.rail.f', 'oak', [-px - 0.0145, yA + 0.006, zf - 0.02], [px + 0.0145, yA + 0.006, zf - 0.02], 0.014, kW, { n: N(10, 4) }); rod('frame.rail.b', 'oak', [-px - 0.0145, yB + 0.042, zb - 0.02], [px + 0.0145, yB + 0.042, zb - 0.02], 0.014, kW, { n: N(10, 4) });
        const w = px - 0.03, v = unit([0, yB + 0.03 - yA, zb - zf]); each((q, i) => T.tslab('frame.bearer.' + i, 'oak', q * (w - 0.05) - 0.014, q * (w - 0.05) + 0.014, [0, yA - 0.01, zf + 0.004], [0, yB + 0.045, zb + 0.004], 0.022, kW));
        const mid = (yA + yB) / 2 + 0.0, zc = (zf + zb) / 2; cushion('seat', cm, [0, mid - 0.03, zc + 0.077], [1, 0, 0], v, w, (yB - yA) / 2 + 0.035, 0.13, kC, { r: 0.04, crown: 0.014 });
        const bv = unit([0, 0.36, 1]), y1 = yB + 0.045, z1 = zb - 0.03, L = (H - z1 - 0.01) / bv[2]; each((q, i) => rod('frame.back.' + i, 'oak', [q * (w - 0.06), y1, z1], [q * (w - 0.06), y1 + bv[1] * L, z1 + bv[2] * L], 0.012, kW, { n: N(10, 4) })); for (const f of hi ? [0.45, 0.68, 0.94] : [0.94]) rod('frame.back.rail.' + f * 100, 'oak', [-w + 0.03, y1 + bv[1] * L * f, z1 + bv[2] * L * f], [w - 0.03, y1 + bv[1] * L * f, z1 + bv[2] * L * f], 0.011, kW, { n: N(10, 4) });
        const nb = cross([1, 0, 0], bv), hb = L * 0.38, cb = L * 0.2 + hb + 0.02; cushion('back', cm, [0, y1 + bv[1] * cb + nb[1] * 0.071, z1 + bv[2] * cb + nb[2] * 0.071], [1, 0, 0], bv, w, hb, 0.12, kC, { r: 0.04, crown: 0.014 }); front = yB - 0.12; break;
      }
      case 'shell': {
        // bent shells with leather pads on a turning star foot
        const t = 0.014, arc = (pts) => (hi ? pts : [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]]), zs = SH - 0.1, wd = (f) => K.wood(m, [0, 1, 0], f), sw = W / 2 - 0.06, S = !hi ? [[yf + 0.05, zs - 0.004], [yf + 0.3, zs], [yb - 0.2, zs - 0.003]] : arc([[yf + 0.05, zs - 0.012], [yf + 0.09, zs + 0.002], [yf + 0.2, zs + 0.005], [yf + 0.36, zs - 0.002], [yf + 0.5, zs - 0.015], [yb - 0.2, zs - 0.005], [yb - 0.15, zs + 0.03]]);
        const cup = (v) => (hi ? 0.06 * Math.pow(Math.abs(2 * v - 1), 6) : 0); wd(() => sheet('shell.seat', 'oak', 'x', (v) => S.map(([y, z]) => [y, z + cup(v)]), -sw, sw, N(12, 1), t, kW)); const bv = unit([0, 0.3, 1]), y1 = yb - 0.17, z1 = SH + 0.03, L = (H - z1 - 0.01) / bv[2], B = arc([0, 0.1, 0.35, 0.65, 0.9, 1].map((f) => [y1 + bv[1] * L * f - Math.pow(Math.abs(f - 0.5) * 2, 4) * 0.02, z1 + L * f * bv[2]])); wd(() => sheet('shell.back', 'oak', 'x', (v) => B.map(([y, z]) => [y - cup(v) * 0.9, z]), -sw + 0.02, sw - 0.02, N(12, 1), t, kW));
        const v = [0, 1, 0], sy = (yf + 0.09 + yb - 0.2) / 2; cushion('seat', cm, [0, sy, zs + N(0.055, 0.057)], [1, 0, 0], unit([0, 1, -0.05]), sw - 0.085, (yb - 0.2 - yf - 0.09) / 2 - 0.012, 0.09, kC, { r: 0.036, crown: 0.012 }); void v;
        const nb = cross([1, 0, 0], bv), hb = L / 2 - 0.03; cushion('back', cm, [0, y1 + bv[1] * L * 0.5 + nb[1] * 0.047, z1 + bv[2] * L * 0.5 + nb[2] * 0.047], [1, 0, 0], bv, sw - 0.1, hb, 0.075, kC, { r: 0.036, crown: 0.012 });
        // (two arms to the back shell, the post and its star)
        each((q, i) => T.tslab('shell.strut.' + i, 'powder', q * 0.17 - 0.022, q * 0.17 + 0.022, [0, yb - 0.195, zs - 0.004], [0, y1 + bv[1] * L * 0.3 + N(0.007, -0.002), z1 + bv[2] * L * 0.3], 0.01, lin(0x2a2c30), { sharp: true })); each((q, i) => { soft('arm.' + i, cm, q > 0 ? x1 - 0.075 : x0, q > 0 ? x1 : x0 + 0.075, yf + 0.2, yb - 0.24, SH + 0.13, SH + 0.17, 0.018, kC, { axis: 'z' }); T.tslab('arm.strut.' + i, 'powder', q * (sw - 0.006) - 0.018, q * (sw - 0.006) + 0.018, [0, yb - 0.32, zs + N(0.044, -0.004)], [0, yb - 0.3, SH + 0.134], 0.012, lin(0x2a2c30), { sharp: true }); });
        rod('base.post', 'powder', [0, 0, 0.055], [0, 0, zs - 0.003], 0.026, lin(0x2a2c30), { n: N(16, 6) }); for (let i = 0; i < 5; i++) { const g = (i * 2 * Math.PI) / 5 - Math.PI / 2, c = Math.cos(g), d = Math.sin(g), r = Math.min(W, D) / 2 - 0.03; m.as('base.arm.' + i, 'chrome', () => K.sweepPath(m, (hi ? [[0.009, 0.07], [r * 0.4, 0.055], [r - 0.02, 0.0265], [r, 0.0255]] : [[0, 0.07], [r, 0.0165]]).map(([u, z]) => [c * u, d * u, z]), [[-0.016, -0.009], [0.016, -0.009], [0.016, 0.009], [-0.016, 0.009]], kM, [-d, c, 0]), { joint: true }); if (hi) lathe('base.foot.' + i, 'plastic', [c * (r - 0.02), d * (r - 0.02), 0], [0, 0, 1], [[0, 0.012], [0.004, 0.015], [0.018, 0.012]], 10, lin(0x1a1a1a)); }
        if (!hi) box('base.pad', 'plastic', -0.1, 0.1, -0.1, 0.1, 0, 0.06, 0, lin(0x1a1a1a)); break;
      }
      case 'recliner': {
        const aw = 0.2, a = x0 + aw, b = x1 - aw, bt = 0.15, yi = yb - bt, zB = SH - 0.18, zA = 0.62; each((q, i) => { soft('arm.' + i, cm, q > 0 ? b : x0 + 0.012, q > 0 ? x1 - 0.012 : a, yf + 0.03, yb - 0.1, 0.012, zA - 0.12, 0.045, kC, { axis: 'x' }); soft('arm.pad.' + i, cm, q > 0 ? b : x0, q > 0 ? x1 : a, yf + 0.008, yb - 0.16, zA - 0.135, zA, 0.06, kC2, { crown: 0.015, axis: 'z', cr: 0.08 }); });
        box('base', cm, a - 0.003, b + 0.003, yf + 0.06, yi + 0.004, 0.016, zB, N(0.01, 0), kC); box('plinth', 'plastic', x0 + 0.06, x1 - 0.06, yf + 0.09, yb - 0.12, 0, 0.02, 0, lin(0x1a1a1a), SHARP); soft('foot', cm, a + 0.004, b - 0.004, yf + 0.008, yf + 0.062, 0.07, zB + 0.004, 0.025, kC2, { axis: 'y', crown: 0 });
        soft('seat', cm, a + 0.0015, b - 0.0015, yf, yi + 0.002, zB, SH, 0.06, kC2, { crown: 0.018, axis: 'z' }); soft('back', cm, a - 0.002, b + 0.002, yi, yb, 0.1, H - 0.06, 0.05, kC, { axis: 'y' }); const Z = [SH - 0.036, SH + (H - SH) * 0.36, SH + (H - SH) * 0.68, H]; for (let i = 0; i < 3; i++) lean('back.pad.' + i, cm, a - 0.02 * (i ? 1 : -0.1), b + 0.02 * (i ? 1 : -0.1), yi + 0.012, Z[i] - (i ? 0.028 : 0), Z[i + 1], 0.17, kC2, 0.08, { r: 0.065, crown: 0.028 });
        rod('lever', 'oak', [x1 - 0.016, yf + 0.3, 0.3], [x1 + 0.012, yf + 0.3, 0.3], 0.01, kW, { n: N(10, 4) }); box('lever.grip', 'oak', x1 + 0.006, x1 + 0.024, yf + 0.18, yf + 0.32, 0.285, 0.315, N(0.007, 0), kW, FRG); break;
      }
      case 'barrel': {
        // a round tub on a turning foot
        const t = 0.1, r = W / 2 - t / 2, ry = D / 2 - t / 2, n = N(26, 9), g0 = Math.PI * 1.27, arc = Array.from({ length: n + 1 }, (_, i) => { const g = -Math.PI * 0.27 + (g0 + Math.PI * 0.27) * (i / n); return [Math.cos(g) * r, Math.sin(g) * ry]; }), top = (i) => { const f = Math.abs((2 * i) / n - 1); return SH + 0.12 + (H - 0.05 - SH - 0.12) * (1 - f * f * f); };
        const G2 = arc.map(([x, y], i) => { const L = Math.hypot(x, y); return { x, y, nx: x / L, ny: y / L, z: top(i) }; });
        // (the wall: its section rounded over the top, swept round the tub)
        const sec = hi ? [[-0.5, 0], [0.5, 0], [0.5, 0.5], [0.5, 1], [0.35, 1.0], [0, 1.0], [-0.35, 1.0], [-0.5, 1], [-0.5, 0.5]] : [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], up = hi ? [0, 0, 0, 0, 0.034, 0.05, 0.034, 0, 0] : [0, 0, 0.04, 0.04], z0 = 0.09;
        const ring = G2.map((p) => sec.map(([u, f], j) => [p.x + p.nx * u * t, p.y + p.ny * u * t, z0 + (p.z - z0) * f + up[j]]));
        m.as('back', cm, () => { const J = sec.length, nr = (i, j) => { const A = ring[Math.max(0, i - 1)][j], B = ring[Math.min(n, i + 1)][j], C = ring[i][(j + J - 1) % J], E = ring[i][(j + 1) % J]; return unit(cross(K.sub(B, A), K.sub(E, C))); }; for (let i = 0; i < n; i++) for (let j = 0; j < J; j++) { const j1 = (j + 1) % J, q = [[i, j], [i, j1], [i + 1, j1], [i + 1, j]], P = q.map(([u, v]) => ring[u][v]); for (const w of [[0, 1, 2], [0, 2, 3]]) { const f = unit(cross(K.sub(P[w[1]], P[w[0]]), K.sub(P[w[2]], P[w[0]]))), sg = K.dot(f, nr(i, j)) < 0 ? -1 : 1, fn = f.map((v) => v * sg), ns = w.map((v) => { const k = nr(...q[v]); return K.dot(k, fn) > 0.5 ? k : fn; }); if (sg > 0) m.tri(P[w[0]], P[w[1]], P[w[2]], fn, kC, ...ns); else m.tri(P[w[0]], P[w[2]], P[w[1]], fn, kC, ns[0], ns[2], ns[1]); } }
          for (const [R0, s2] of [[ring[0], -1], [ring[n], 1]]) { const c = [0, 1, 2].map((d) => R0.reduce((q, p) => q + p[d], 0) / J), d = unit(K.sub(ring[s2 < 0 ? 0 : n][0], ring[s2 < 0 ? 1 : n - 1][0])); for (let j = 0; j < J; j++) { const A = R0[j], B = R0[(j + 1) % J], f = cross(K.sub(A, c), K.sub(B, c)); if (Math.hypot(...f) < 2e-8) continue; const w = K.dot(f, d) > 0; m.tri(c, w ? A : B, w ? B : A, unit(f).map((v) => (w ? v : -v)), kC); } } }, { joint: true });
        const ri = r - t / 2 + 0.004, rj = ry - t / 2 + 0.004; prism('base.tub', cm, ellipse(0, 0, ri, rj, N(32, 10)), 0.085, SH - 0.13, 0.012, kC); m.as('seat', cm, () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, ellipse(0, 0, ri, rj, N(32, 10)), SH - 0.134, SH - 0.014, hi ? 0.04 : 0, kC2, { nE: hi ? 3 : 1, nT: hi ? 3 : 1, top: (u, v) => 0.014 * Math.max(0, 1 - (u * u + v * v) / (ri * ri)) }), { joint: true });
        lathe('base', 'powder', [0, 0, 0], [0, 0, 1], [[0, 0.2], [0.012, 0.205], [0.02, 0.19], [0.03, 0.06], [0.086, 0.05]], N(28, 10), lin(0x2a2c30)); front = ry - 0.12; break;
      }
      case 'rocker': {
        const px = W / 2 - 0.05, zs = SH - 0.03, kR = kW, yF = yf + 0.2, yB = yb - 0.24; each((q, i) => { const x = q * px, n = N(16, 6); m.as('runner.' + i, 'oak', () => K.wood(m, [0, 1, 0], () => K.sweepPath(m, Array.from({ length: n + 1 }, (_, j) => { const y = yf + 0.012 + ((D - 0.024) * j) / n, f = Math.max(0, Math.abs(y - 0.0) - 0.16); return [x, y, 0.0175 + f * f * 0.95]; }), [[-0.013, -0.0175], [0.013, -0.0175], [0.013, 0.0175], [-0.013, 0.0175]], kR, [1, 0, 0])), { joint: true });
          const zr = (y) => 0.028 + Math.pow(Math.max(0, Math.abs(y) - 0.16), 2) * 0.95; lathe('leg.f' + i, 'oak', [x, yF, zr(yF)], [0, 0, 1], [[0, 0.011], [0.08, 0.018], [0.14, 0.012], [zs - 0.1, 0.02], [zs - zr(yF) + 0.004, 0.014]], N(12, 4), kR); lathe('leg.b' + i, 'oak', [x, yB, zr(yB)], [0, 0, 1], [[0, 0.011], [0.08, 0.018], [0.14, 0.012], [zs - 0.1, 0.02], [zs - zr(yB) + 0.004, 0.014]], N(12, 4), kR); rod('stretcher.' + i, 'oak', [x, yF, 0.2], [x, yB, 0.2], 0.009, kR, { n: N(8, 4) });
          rod('spindle.arm.' + i, 'oak', [x, yF + 0.02, SH - 0.006], [x + q * 0.012, yF - 0.0, SH + 0.215], 0.011, kR, { n: N(10, 4) }); side('arm.' + i, 'oak', [[yF - 0.08, SH + 0.205], [yB + 0.03, SH + 0.205], [yB + 0.03, SH + 0.226], [yF - 0.08, SH + 0.23]], x - 0.028, x + 0.034, 0.008, kR, { grain: [0, 1, 0], nE: 2 }); });
        rod('stretcher.2', 'oak', [-px, yF, 0.24], [px, yF, 0.24], 0.009, kR, { n: N(8, 4) }); prism('seat', 'oak', T.rrect(-px - 0.028, px + 0.028, yF - 0.06, yB + 0.035, 0.05), zs, SH, 0.01, kR);
        // the back: posts, a crest and spindles leaning back
        const tip = 0.2, at = (x, z) => [x, yB + 0.005 + (z - SH) * tip, z], zc = H - 0.06; each((q, i) => rod('spindle.post.' + i, 'oak', at(q * px, SH - 0.008), at(q * (px + 0.004), H - 0.02), 0.014, kR, { n: N(10, 4) })); for (let i = 1; i < 7; i++) if (hi || i % 2) { const x = -px + (2 * px * i) / 7; rod('spindle.' + i, 'oak', at(x, SH - 0.008), at(x, zc - 0.03), 0.0075, kR, { n: N(8, 4) }); } T.tslab('crest', 'oak', -px - 0.03, px + 0.03, at(0, zc - 0.05), at(0, H - 0.003), 0.02, kR);
        soft('seat.pad', cm, -px + 0.02, px - 0.02, yF - 0.03, yB - 0.025, SH - 0.002, SH + 0.038, 0.018, kC, { crown: 0.008, axis: 'z' }); break;
      }
      case 'papasan': {
        // a rattan bowl on a ring, a deep round cushion in it, tipped toward the room
        const kRt = lin(0xb8864a), r = W / 2 - 0.035, th = 0.45, c = Math.cos(th), q = Math.sin(th), zc = H - 0.03 - r * q, tilt = ([x, y, z]) => [x, y * c - z * q * -0 + z * -q, zc + y * q + z * c], n = N(40, 12), circ = (R, z) => Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2; return tilt([Math.cos(g) * R, Math.sin(g) * R * 0.97, z]); });
        const hoop = (nm, R, z, t, tl = true, N2 = N(8, 4)) => { const P = tl ? circ(R, z) : Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2; return [Math.cos(g) * R, Math.sin(g) * R, z]; }), ax = tl ? [0, -q, c] : [0, 0, 1]; m.as(nm, 'rattan', () => { const S = P.map((p, i) => { const g = (i / n) * Math.PI * 2, o = tl ? unit(K.sub(tilt([Math.cos(g), Math.sin(g), 0]), tilt([0, 0, 0]))) : [Math.cos(g), Math.sin(g), 0]; return Array.from({ length: N2 }, (_, j) => { const h = (j / N2) * Math.PI * 2, d = [0, 1, 2].map((k) => o[k] * Math.cos(h) + ax[k] * Math.sin(h)); return { p: [0, 1, 2].map((k) => p[k] + d[k] * t), d }; }); }); for (let i = 0; i < n; i++) for (let j = 0; j < N2; j++) { const A = S[i][j], B = S[(i + 1) % n][j], C = S[(i + 1) % n][(j + 1) % N2], E = S[i][(j + 1) % N2]; for (const w of [[A, B, C], [A, C, E]]) { const f = unit(cross(K.sub(w[1].p, w[0].p), K.sub(w[2].p, w[0].p))); m.tri(w[0].p, w[1].p, w[2].p, f, kRt, w[0].d, w[1].d, w[2].d); } } }, { joint: true }); };
        hoop('rim', r, 0, N(0.02, 0.02)); const rb = 0.33, zb = 0.0175; hoop('base', rb, zb, 0.0175, false); const rt = r * 0.56, dz = -0.225, top = (g) => tilt([Math.cos(g) * rt, Math.sin(g) * rt * 0.97, dz]); hoop('bowl', rt, dz, 0.013);
        for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * Math.PI * 2, A = [Math.cos(g) * rb, Math.sin(g) * rb, 0.024]; if (hi || i % 2) rod('base.strut.' + i, 'rattan', A, top(g + (i % 2 ? 0.3 : -0.3)), 0.01, kRt, { n: N(8, 4) }); if (hi || i % 2 === 0) rod('bowl.strut.' + i, 'rattan', top(g), tilt([Math.cos(g) * r, Math.sin(g) * r * 0.97, 0]), 0.009, kRt, { n: N(8, 4) }); }
        const ru = r * 0.985; loft('cushion', cm, [[0.5, -0.2], [0.76, -0.135], [0.99, -0.01], [1.0, 0.05], [0.96, 0.092], [0.84, 0.095], [0.6, 0.0], [0.34, -0.085], [0.12, -0.1]].map(([f, z]) => circ(ru * f, z)), kC, { lo: [0, 2, 4, 8], wound: true }); { const p = tilt([0, 0, -0.1]); meta.seats[0].p = p; meta.seats[0].h = p[2]; } break;
      }
      case 'slipper': {
        const zL = 0.18, zB = SH - 0.12, bt = 0.12; T.legs('leg', 'oak', 'taper', x0 + 0.02, x1 - 0.02, yf + 0.03, yb - 0.1, zL + 0.006, kW); box('base', cm, x0 + 0.008, x1 - 0.008, yf + 0.012, yb - 0.05, zL, zB, N(0.01, 0), kC); soft('seat', cm, x0, x1, yf, yb - bt - 0.05, zB - 0.004, SH, 0.045, kC2, { crown: 0.016, axis: 'z' }); lean('back', cm, x0 + 0.004, x1 - 0.004, yb, zB - 0.016, H, bt, kC, 0.12, { r: 0.045, crown: 0.012 });
        if (hi) for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) { const z = H - 0.12 - j * 0.12, y = yb - 0.0 - (H - z) * 0.12 - 0.122; lathe(`back.button.${j}.${i}`, cm, [(i - (2 - j) / 2) * 0.17, y + 0.016, z], [0, -1, 0.12], [[0, 0.013], [0.018, 0.012], [0.022, 0.006]], 10, kC.map((v) => v * 0.65)); }
        front = yb - bt - 0.09; break;
      }
      default: {
        const zL = 0.14; T.legs('leg', 'oak', s.cover === 'leather' ? 'taper' : 'bun', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, zL + 0.006, kW); box('frame', cm, x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, zL, H - 0.14, N(0.01, 0), kC); soft('pad', cm, x0, x1, yf, yb, H - 0.144, H, 0.05, kC2, { crown: 0.016, axis: 'z' }); meta.surfaces = [{ z: H, rect: [-0.06, -0.06, 0.06, 0.06] }];
      }
    }
    if (s.dressed === 'pillow') meta.seats[0].p[1] = yf + 0.14; else if (front) meta.seats[0].p[1] = Math.min(-0.02, front - 0.16); if (kind === 'lounge') meta.seats[0].p[2] = SH - 0.003; if (!['papasan', 'ottoman', 'rocker', 'lounge'].includes(kind)) meta.seats[0].p[2] = SH - 0.006;
    if (s.dressed === 'pillow') pillow('pillow', pick(['fabric', 'cloth.stripe', 'velvet'], e.rnd), [0, front - 0.145, SH + 0.158], [1, 0, 0], unit([0, 0.42, 0.9]), 0.19, 0.19, 0.065, lin(s.colors.pil));
    return meta;
  }
})();
