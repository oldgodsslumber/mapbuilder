// The floor kit for the furniture catalog: the small standing and tabletop things that make a room
// look lived in (ROOM_DETAILS_PLAN.md). One family, `floorkit`.
// Standing (mount 'floor', base at z = 0): the umbrella stand (Japan: the locking rack), the coat
// rack, the trash can (swing lid or step), the entrance mat or woven rug (a floor: meta.floor), the
// chalk A-frame, the wet-floor sign (a pictogram, no words), the high chair, the gumball machine,
// the bottled water cooler, the wood stove and its flue, the Japanese kerosene heater, the pedestal
// fan, the whiskey barrel stood on end, stacked crates, the ice chest, the display easel, the tanuki
// and the shisa (one lion: slot `side` mirrors it and opens or shuts its mouth, so two make a pair).
// Tabletop (mount 'table', base at z = 0, set on a top): the vase, the beckoning cat, the daruma, the
// table tent card, the tip jar, the service bell, the change tray.
// Unnamed brands only. Back toward +y, front toward -y. Loads after js/furnish-equipment.js
// (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const D2R = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = K.cross, X = [1, 0, 0], Y = [0, 1, 0];
  const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const unit = (a) => scl(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
  const lerp = (a, b, f) => add(a, scl(sub(b, a), f));

  // ---- the kinds: their real sizes (h first: the statues' footprints follow their height)
  const FLOOR = ['umbrella', 'coatrack', 'trashcan', 'mat', 'aframe', 'wetfloor', 'highchair', 'gumball', 'watercooler', 'woodstove', 'kerosene', 'floorfan', 'barrel', 'crates', 'icechest', 'easel', 'tanuki', 'shisa'];
  const TABLE = ['vase', 'luckycat', 'daruma', 'tentcard', 'tipjar', 'bell', 'cashtray'];
  const KD = {
    umbrella: (s) => (s.rack === 'lock' ? { h: [0.55, 0.7], w: [0.45, 0.75], d: [0.24, 0.3] } : { h: [0.45, 0.6], w: [0.24, 0.32], d: [0.24, 0.32] }),
    coatrack: () => ({ h: [1.7, 1.95], w: [0.48, 0.6], d: [0.48, 0.6] }),
    trashcan: (s) => (s.lid === 'step' ? { h: [0.55, 0.75], w: [0.3, 0.4], d: [0.36, 0.46] } : { h: [0.75, 0.95], w: [0.38, 0.5], d: [0.38, 0.5] }),
    mat: (s) => (s.mat === 'rug' ? { h: [0.006, 0.01], w: [1.2, 2.4], d: [0.8, 1.6] } : { h: [0.008, 0.012], w: [0.8, 2.4], d: [0.5, 1.8] }),
    aframe: () => ({ h: [0.9, 1.1], w: [0.5, 0.65], d: [0.45, 0.6] }),
    wetfloor: () => ({ h: [0.6, 0.66], w: [0.28, 0.32], d: [0.3, 0.4] }),
    highchair: () => ({ h: [0.95, 1.05], w: [0.5, 0.6], d: [0.58, 0.68] }),
    gumball: () => ({ h: [1.1, 1.3], w: [0.34, 0.4], d: [0.34, 0.4] }),
    watercooler: () => ({ h: [1.3, 1.45], w: [0.3, 0.34], d: [0.32, 0.38] }),
    woodstove: () => ({ h: [1.95, 2.3], w: [0.6, 0.75], d: [0.55, 0.7] }),
    kerosene: (s) => (s.kettle === 'kettle' ? { h: [0.62, 0.7], w: [0.42, 0.5], d: [0.3, 0.36] } : { h: [0.42, 0.5], w: [0.4, 0.5], d: [0.28, 0.36] }),
    floorfan: () => ({ h: [1.1, 1.4], w: [0.42, 0.52], d: [0.36, 0.45] }),
    barrel: () => ({ h: [0.86, 0.95], w: [0.56, 0.62], d: [0.56, 0.62] }),
    crates: () => ({ h: [0.55, 1.0], w: [0.45, 0.6], d: [0.35, 0.45] }),
    icechest: () => ({ h: [0.4, 0.5], w: [0.6, 0.85], d: [0.38, 0.45] }),
    easel: () => ({ h: [1.5, 1.75], w: [0.55, 0.7], d: [0.5, 0.62] }),
    tanuki: (s) => ({ h: [0.45, 0.85], w: [0.66 * s.h, 0.74 * s.h], d: [0.6 * s.h, 0.66 * s.h] }),
    shisa: (s) => ({ h: [0.35, 0.7], w: [0.5 * s.h, 0.6 * s.h], d: [0.55 * s.h, 0.65 * s.h] }),
    vase: (s) => (s.vase === 'bunch' ? { h: [0.32, 0.55], w: [0.2, 0.32], d: [0.2, 0.32] } : { h: [0.15, 0.3], w: [0.06, 0.1], d: [0.06, 0.1] }),
    luckycat: (s) => ({ h: [0.12, 0.3], w: [0.78 * s.h, 0.86 * s.h], d: [0.74 * s.h, 0.8 * s.h] }),
    daruma: (s) => ({ h: [0.08, 0.25], w: [0.86 * s.h, 0.94 * s.h], d: [0.82 * s.h, 0.9 * s.h] }),
    tentcard: () => ({ h: [0.1, 0.15], w: [0.08, 0.12], d: [0.06, 0.08] }),
    tipjar: () => ({ h: [0.15, 0.22], w: [0.11, 0.15], d: [0.11, 0.15] }),
    bell: () => ({ h: [0.06, 0.08], w: [0.08, 0.1], d: [0.08, 0.1] }),
    cashtray: () => ({ h: [0.012, 0.02], w: [0.18, 0.24], d: [0.12, 0.16] }),
    inlay: () => ({ h: [0.002, 0.003], w: [1.2, 16], d: [1.2, 16] }),
    seal: () => ({ h: [0.003, 0.004], w: [1.4, 2.4], d: [1.4, 2.4] }),
  };
  const dimOf = (k) => (s) => KD[s.kind](s)[k];
  // a slot and the kinds it belongs to (any other kind holds its first value as a placeholder)
  const OWN = { side: ['shisa', 'luckycat'], lid: ['trashcan'], mat: ['mat'], rack: ['umbrella'], vase: ['vase'], kettle: ['kerosene'] };
  const BIG = { crates: 26000, tentcard: 5000, wetfloor: 6000, coatrack: 14000, highchair: 13000, icechest: 9000, umbrella: 17000, kerosene: 13000, shisa: 24000, tanuki: 22000, woodstove: 26000, barrel: 11000, watercooler: 9000, gumball: 16000, mat: 9000, tipjar: 11000, cashtray: 9000, floorfan: 17000 };

  const CLOTH = [0x2a3a5a, 0x3a3c40, 0x6a2a2a, 0x8a7a5a, 0x2e4a3a, 0x5a4a6a, 0x1e1e22, 0xb8a888];
  const CAN = [0x2e3032, 0x6a6e72, 0x4a3a2a, 0x2a4a3a, 0x8a8e92];
  const ACCENT = [0xc83a32, 0x2f5fa8, 0x3a8a4a, 0xe3a91c, 0x2a7a8a, 0xe8742a];
  const RUG = [[0xb8442a, 0xe8d8b0, 0x2a2a2a, 0x3a6a8a], [0x8a2a2a, 0xd8b878, 0x2e3a4a, 0xe8e0c8], [0xc8742a, 0xf0e4c8, 0x5a3a2a, 0x2a6a6a]];

  F.family({
    id: 'floorkit', name: 'Floor and table details', kind: 'floorkit',
    budget: (s) => ({ l0: BIG[s.kind] || 6000, l1: 400 }),
    slots: {
      kind: FLOOR.concat(TABLE, 'inlay', 'seal'),
      side: ['left', 'right'],
      lid: ['swing', 'step'],
      mat: ['entry', 'rug'],
      rack: ['stand', 'lock'],
      vase: ['bud', 'bunch'],
      kettle: ['none', 'kettle'],
      chair: ['wood', 'plastic'],
    },
    dims: { h: dimOf('h'), w: dimOf('w'), d: dimOf('d') },
    // (a slot forced to an option its kind doesn't have takes the kind that has it)
    fix(s) { for (const k in OWN) if (s[k] !== undefined && s[k] !== this.slots[k][0] && !OWN[k].includes(s.kind)) s.kind = OWN[k][0]; },
    rules(s) {
      const out = [];
      if (s.kind === undefined) return out;
      for (const k in OWN) if (s[k] !== undefined && !OWN[k].includes(s.kind) && s[k] !== this.slots[k][0]) out.push(`only a ${OWN[k].join(' or ')} has a ${k} (${this.slots[k][0]} as a placeholder)`);
      return out;
    },
    styles: {
      base: { kind: FLOOR.concat(TABLE) },
      floor: { kind: FLOOR },
      table: { kind: TABLE },
      colonial: { kind: ['umbrella', 'coatrack', 'mat', 'aframe', 'woodstove', 'vase', 'bell', 'tipjar'] },
      nautical: { kind: ['barrel', 'crates', 'coatrack', 'mat', 'aframe', 'icechest', 'bell', 'tipjar', 'vase'] },
      urban: { kind: ['aframe', 'wetfloor', 'trashcan', 'umbrella', 'mat', 'floorfan', 'watercooler', 'tipjar', 'tentcard', 'vase'] },
      vintage: { kind: ['gumball', 'coatrack', 'floorfan', 'aframe', 'mat', 'bell', 'vase', 'tipjar'] },
      suburban: { kind: ['highchair', 'gumball', 'wetfloor', 'trashcan', 'mat', 'aframe', 'watercooler', 'tentcard', 'tipjar', 'vase'] },
      farm: { kind: ['barrel', 'crates', 'woodstove', 'coatrack', 'icechest', 'aframe', 'mat', 'tipjar', 'bell'] },
      gulf: { kind: ['icechest', 'crates', 'floorfan', 'aframe', 'barrel', 'mat', 'tipjar', 'tentcard'] },
      lodge: { kind: ['woodstove', 'coatrack', 'crates', 'barrel', 'mat', 'easel', 'bell', 'vase'] },
      southwest: { kind: ['mat', 'barrel', 'floorfan', 'aframe', 'coatrack', 'tipjar', 'vase'] },
      vegas: { kind: ['easel', 'aframe', 'trashcan', 'wetfloor', 'mat', 'tentcard', 'vase'] },
      socal: { kind: ['aframe', 'easel', 'floorfan', 'trashcan', 'mat', 'watercooler', 'tipjar', 'tentcard', 'vase'] },
      tropical: { kind: ['floorfan', 'icechest', 'barrel', 'crates', 'aframe', 'mat', 'tipjar', 'vase'] },
      'jp-urban': { kind: ['umbrella', 'trashcan', 'mat', 'wetfloor', 'aframe', 'watercooler', 'luckycat', 'tentcard', 'cashtray', 'bell'] },
      'jp-old': { kind: ['tanuki', 'umbrella', 'luckycat', 'daruma', 'mat', 'kerosene', 'cashtray', 'vase'] },
      okinawa: { kind: ['shisa', 'floorfan', 'umbrella', 'mat', 'crates', 'cashtray', 'luckycat', 'vase'] },
      'jp-snow': { kind: ['kerosene', 'umbrella', 'mat', 'coatrack', 'daruma', 'cashtray', 'tentcard'] },
      onsen: { kind: ['umbrella', 'mat', 'tanuki', 'kerosene', 'floorfan', 'daruma', 'cashtray', 'vase', 'bell'] },
    },
    palette(s, r) {
      return {
        wood: F.STAIN[pick(['walnut', 'cherry', 'espresso', 'honey', 'natural'], r)],
        accent: pick(ACCENT, r),
        can: pick(CAN, r),
        glaze: pick([0x1e3a5a, 0x8a2a22, 0x2e4a3a, 0xe8e4da, 0x6a6e72, 0x3a3a3a], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        umbrella: s.rack === 'lock' ? ['tray', 'post', 'rail', 'lock', 'umbrella'] : ['stand', 'umbrella'],
        coatrack: ['foot', 'pole', 'hook', 'coat'],
        trashcan: s.lid === 'step' ? ['body', 'lid', 'pedal', 'hinge'] : ['body', 'top', 'flap'],
        mat: s.mat === 'rug' ? ['rug', 'band', 'fringe'] : ['mat', 'pile'],
        aframe: ['board', 'slate', 'chalk', 'hinge', 'foot'],
        wetfloor: ['board', 'mark', 'handle', 'foot'],
        highchair: ['leg', 'seat', 'back', 'arm', 'tray', 'rung'],
        gumball: ['base', 'post', 'body', 'globe', 'gum', 'cap', 'coin'],
        watercooler: ['cabinet', 'recess', 'tap', 'tray', 'collar', 'bottle'],
        woodstove: ['leg', 'body', 'top', 'door', 'window', 'fire', 'flue', 'ash', 'panel'],
        kerosene: s.kettle === 'kettle' ? ['body', 'grille', 'top', 'panel', 'kettle'] : ['body', 'grille', 'top', 'panel'],
        floorfan: ['base', 'pole', 'motor', 'blade', 'guard', 'hub'],
        barrel: ['barrel', 'hoop', 'head'],
        crates: ['crate', 'produce'],
        icechest: ['body', 'lid', 'handle', 'latch'],
        easel: ['leg', 'tray', 'board', 'poster'],
        tanuki: ['base', 'body', 'hat', 'snout', 'eye', 'flask', 'ledger'],
        shisa: ['plinth', 'body', 'mane', 'eye', 'fang', 'leg'],
        vase: s.vase === 'bunch' ? ['vase', 'bloom'] : ['vase', 'stem', 'bloom'],
        luckycat: ['body', 'head', 'ear', 'paw', 'koban', 'collar', 'eye'],
        daruma: ['body', 'face', 'eye'],
        tentcard: ['card', 'print'],
        tipjar: ['jar', 'cash', 'label'],
        bell: ['base', 'dome', 'plunger'],
        cashtray: ['tray', 'mat', 'coin'],
        inlay: ['tile', 'corner'],
        seal: ['disc', 'ring', 'star'],
      })[s.kind];
    },
    build: (s, lod, m) => buildKit(s, lod, m),
  });

  function buildKit(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab, openBox, kDark, kRub } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(F.CHROME), kWood = lin(s.colors.wood), kAcc = lin(s.colors.accent), kWhite = lin(0xf2f0ea), kBlack = lin(0x1a1a1a), kGold = lin(0xd8b050), kIron = lin(0x2a2a2a);
    const Z = [0, 0, 1];
    const probes = [{ name: 'height', size: 'h', value: H, range: KD[s.kind](s).h }];
    const table = TABLE.includes(s.kind);
    let meta = { mount: table ? 'table' : 'floor', clearance: table ? { front: 0, back: 0, side: 0 } : { front: 0.4, back: 0, side: 0 } };
    const NONSOLID = { as: { solid: false, sharp: true } };

    // a ball (a sphere from a0 to a1 degrees of latitude, stretched sq along ax) centred at c
    const ball = (name, mat, c, r, k, o = {}) => {
      const a0 = (o.a0 != null ? o.a0 : -78) * D2R, a1 = (o.a1 != null ? o.a1 : 78) * D2R, sq = o.sq || 1, ax = unit(o.ax || Z), np = N(o.np || 8, 2);
      const prof = [];
      for (let i = 0; i <= np; i++) { const a = a0 + ((a1 - a0) * i) / np; prof.push([(Math.sin(a) - Math.sin(a0)) * r * sq, r * Math.cos(a)]); }
      lathe(name, mat, add(c, scl(ax, Math.sin(a0) * r * sq)), ax, prof, N(o.n || 16, 8), k, o);
    };
    // an open band round an axis (a hoop, a label): its outside only, not a solid
    const band = (name, mat, c, ax, prof, n, k) => lathe(name, mat, c, ax, prof, n, k, { caps: [false, false], as: { solid: false, sharp: true } });
    // a plate between A and B (in y, z) across x from xa to xb, t thick, moved off along its face
    // normal (toward -y for a plate leaning back), trimmed s0 from A and s1 from B
    const plate = (name, mat, xa, xb, A, B, t, k, off = 0, s0 = 0, s1 = 0, o = {}) => {
      const v = unit(sub(B, A)), w = [0, -v[2], v[1]];
      tslab(name, mat, xa, xb, add(add(A, scl(v, s0)), scl(w, off)), add(sub(B, scl(v, s1)), scl(w, off)), t, k, o);
    };
    const normalOf = (A, B) => { const v = unit(sub(B, A)); return [0, -v[2], v[1]]; };

    // painted on a turned body: r(z) its radius at a height, c its axis. dab: a filled shape (out(t): [across, up] round
    // its middle), stroke: a line of a brush, w its width along t. Both lie a hair off the surface and follow it.
    const painter = (c, r, sg = -1) => { const at = (x, z, l) => { const q = r(z) + l, u = Math.max(-0.96 * q, Math.min(0.96 * q, x)); return [c[0] + u, c[1] + sg * Math.sqrt(q * q - u * u), z]; }, nr = (p) => unit([p[0] - c[0], p[1] - c[1], 0]), tri = (a, b, d, k) => { const f = unit(K.cross(sub(b, a), sub(d, a))), n = nr(a), q = f[0] * n[0] + f[1] * n[1] < 0; if (q) m.tri(a, d, b, f.map((v) => -v), k, n, nr(d), nr(b)); else m.tri(a, b, d, f, k, n, nr(b), nr(d)); }, AS = { solid: false, joint: true };
      return { dab: (nm, mat, cx, cz, out, lift, k, n = 20) => m.as(nm, mat, () => { const R0 = Array.from({ length: n }, (_, i) => out((i / n) * 2 * Math.PI)), ring = (f) => R0.map(([a, b]) => at(cx + a * f, cz + b * f, lift)), o = at(cx, cz, lift), nr0 = Math.max(1, Math.ceil(Math.max(...R0.map(([a]) => Math.abs(a))) / (0.13 * r(cz)))); let A = ring(1 / nr0); for (let i = 0; i < n; i++) tri(o, A[i], A[(i + 1) % n], k); for (let e = 2; e <= nr0; e++) { const B = ring(e / nr0); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j], k); tri(A[i], B[j], A[j], k); } A = B; } }, AS),
        stroke: (nm, mat, pts, w, lift, k, n = 8) => m.as(nm, mat, () => { const f = (t) => { const q = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), e = q - i, g = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))], h = (a) => { const [p0, p1, p2, p3] = [g(i - 1)[a], g(i)[a], g(i + 1)[a], g(i + 2)[a]]; return p1 + 0.5 * e * (p2 - p0 + e * (2 * p0 - 5 * p1 + 4 * p2 - p3 + e * (3 * (p1 - p2) + p3 - p0))); }; return [h(0), h(1)]; }; let P0, P1; for (let i = 0; i <= n; i++) { const t = i / n, a = f(Math.max(0, t - 0.02)), b = f(Math.min(1, t + 0.02)), o = f(t), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ww = w(t) / 2, nx = -(b[1] - a[1]) / l * ww, nz = (b[0] - a[0]) / l * ww, Q0 = at(o[0] + nx, o[1] + nz, lift), Q1 = at(o[0] - nx, o[1] - nz, lift); if (P0) { tri(P0, P1, Q1, k); tri(P0, Q1, Q0, k); } P0 = Q0; P1 = Q1; } }, AS) }; };
    // a bent rod along points; tap(q, n): its thickness at the q'th of n
    const bent = (nm, mat, pts, rr, k, n = 8, tap, side = Z, o = {}) => m.as(nm, mat, () => K.sweepPath(m, pts, K.circle(rr, n), k, side, { ...o, ...(tap ? { scale: tap } : {}) }), { joint: true });
    // a smooth line through points, n steps to each
    const flow = (P, n = 4) => { const o = [], g = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i + 1 < P.length; i++) for (let q = 0; q < n; q++) { const t = q / n; o.push([0, 1, 2].map((d) => { const [a, b, c, e] = [g(i - 1)[d], g(i)[d], g(i + 1)[d], g(i + 2)[d]]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - e + t * (3 * (b - c) + e - a))); })); } o.push(P[P.length - 1]); return o; };
    const eased = (l, n = 4) => (hi ? F.homeTools(m, hi).ease(l, n) : l), radius = (l) => (z) => { for (let i = 1; i < l.length; i++) if (z <= l[i][0]) { const f = (z - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l[i - 1][1] + f * (l[i][1] - l[i - 1][1]); } return l[l.length - 1][1]; };
    switch (s.kind) {
      // ================================================================ standing
      case 'umbrella': {
        const kU = () => lin(pick(CLOTH.concat([0xd8dadc, 0x8a2a2a, 0x2f5fa8]), R));
        // one furled umbrella: a steel tip, its cloth wound round in eight folds and buttoned, the shaft, a crook handle
        const umb = (i, base, dir, L, out) => {
          const u = unit(dir), nm = 'umbrella.' + i, clear = R() < (F.JP ? 0.3 : 0.12), k = clear ? lin(0xdfe8ea) : kU(), kH = clear ? kWhite : R() < 0.5 ? kWood : kBlack, prof = [[0, 0.007], [0.035, 0.02], [L * 0.45, 0.027], [L * 0.64, 0.019], [L * 0.8, 0.009]], p1 = add(base, scl(u, L * 0.8 - 0.01)), p2 = add(base, scl(u, L));
          const tw = 1.5 + R() * 0.8, hem = R() < 0.4 && !clear, rh = 0.023, cc = add(add(p2, scl(u, 0.044)), scl(out, rh)), hook = (a) => add(cc, add(scl(out, -Math.cos(a) * rh), scl(u, Math.sin(a) * rh)));
          if (!hi) { const z1 = (s.rack === 'lock' ? 0.045 : H - 0.012) - base[2]; lathe(nm, 'fabric', add(base, scl(u, z1 / u[2])), u, [[0, 0.024], [L * 0.8 - z1 / u[2], 0.012]], 6, k); const P = [p1, hook(Math.PI / 2), add(hook(Math.PI), scl(u, -0.014))], lo = [0, 1, 2].map((q) => Math.min(...P.map((p) => p[q])) - 0.01), hi2 = [0, 1, 2].map((q) => Math.max(...P.map((p) => p[q])) + 0.01); box(nm + '.handle', 'plastic', lo[0], hi2[0], lo[1], hi2[1], lo[2], hi2[2], 0, kH, SHARP); return; }
          const e1 = unit(cross(Math.abs(u[2]) > 0.9 && Math.abs(u[0]) < 0.3 ? X : Y, u)), e2 = cross(u, e1), rad = radius(eased(prof, 4)), kd = k.map((v) => v * 0.72), kh = hem ? kWhite.map((v) => v * 0.85) : k;
          const at = (t, a, q) => add(add(base, scl(u, t)), add(scl(e1, Math.cos(a) * q), scl(e2, Math.sin(a) * q)));
          lathe(nm, 'chrome', base, u, [[0, 0.003], [0.004, 0.0046], [0.03, 0.0052]], 8, kC);
          F.skin(m, nm, clear ? 'gloss' : 'fabric', 15, 24, (a, b) => { const t = 0.022 + (L * 0.8 - 0.022) * a, g = Math.round(b * 24) % 3; return at(t, b * 2 * Math.PI + tw * a, rad(t) * [0.84, 1, 1.13][g]); }, (a, b) => (a < 0.14 && a > 0.06 && hem ? kh : Math.floor(b * 24) % 3 === 2 ? kd : k), { wrap: true, flip: true, as: { solid: false } });
          const ts = L * 0.47, rs = rad(ts) * 1.13; lathe(nm, 'fabric', add(base, scl(u, ts - 0.009)), u, [[0, rs - 0.0012], [0.0012, rs + 0.0014], [0.0168, rs + 0.0014], [0.018, rs - 0.0012]], 24, kd); lathe(nm, 'chrome', at(ts, tw * 0.5 - 1.2, rs), unit(sub(at(ts, tw * 0.5 - 1.2, 1), at(ts, tw * 0.5 - 1.2, 0))), [[0, 0.0055], [0.0022, 0.005], [0.003, 0.002]], 10, kC);
          lathe(nm, 'plastic', add(base, scl(u, L * 0.8 - 0.012)), u, [[0, 0.0088], [0.011, 0.0096], [0.0165, 0.0056]], 12, kBlack); rod(nm + '.shaft', 'chrome', p1, add(p2, scl(u, 0.005)), 0.0048, kC, { n: 8 }); lathe(nm + '.shaft', 'plastic', add(p2, scl(u, -0.03)), u, [[0, 0.0065], [0.004, 0.0082], [0.0305, 0.0092]], 10, kBlack);
          const path = [p2, add(p2, scl(u, 0.022)), ...Array.from({ length: 11 }, (_, q) => hook((q / 10) * Math.PI)), add(hook(Math.PI), scl(u, -0.014))]; m.as(nm + '.handle', 'plastic', () => K.sweepPath(m, path, K.circle(0.0098, 10), kH, cross(u, out), { scale: (q, n) => (q === 0 || q === n - 1 ? 0.8 : 1) }), { joint: true });
        };
        const tube = (nm, mat, pts, r, k, n = 10, o = {}) => m.as(nm, mat, () => K.sweepPath(m, pts, K.circle(r, n), k, o.side || Z, { closed: o.closed }), { joint: true });
        if (s.rack === 'lock') {
          // the locking rack: a tray that catches the drips, two bent tubes, a rail with a numbered lock and its hoop at
          // each place; whoever left an umbrella has the key, the free places still hold theirs
          const kF = lin(F.STEEL), tz = 0.05, n = Math.max(3, Math.floor((W - 0.1) / 0.09)), pitch = (W - 0.1) / n, yu = -0.03;
          if (!hi) { box('tray', 'stainless', x0, x1, yf, yb, 0, tz, 0, kF); for (const [a, b, q] of [[x0, x0 + 0.03, 0], [x1 - 0.03, x1, 1]]) box('post.' + q, 'stainless', a, b, yf + 0.01, yb - 0.01, tz, H, 0, kF); box('rail.0', 'stainless', x0 + 0.03, x1 - 0.03, 0.012, 0.05, H - 0.075, H - 0.005, 0, kF); }
          else {
            box('tray', 'stainless', x0, x1, yf, yb, 0.008, 0.016, 0.003, kF); for (const [a, b, c, d] of [[x0, x1, yf, yf + 0.007], [x0, x1, yb - 0.007, yb], [x0, x0 + 0.007, yf + 0.0065, yb - 0.0065], [x1 - 0.007, x1, yf + 0.0065, yb - 0.0065]]) box('tray', 'stainless', a, b, c, d, 0.0155, tz, 0.0028, kF);
            for (let q = 0, c = Math.round(W / 0.045); q < c; q++) { const x = x0 + 0.02 + ((W - 0.04) * (q + 0.5)) / c; box('tray.rib', 'rubber', x - 0.006, x + 0.006, yf + 0.014, yb - 0.014, 0.0155, 0.022, 0.0025, kDark); } for (const sx of [-1, 1]) for (const sy of [-1, 1]) lathe('tray.foot', 'rubber', [sx * (W / 2 - 0.03), sy * (D / 2 - 0.03), 0], Z, [[0, 0.013], [0.0085, 0.015]], 12, kDark);
            const rc = 0.045, a = yf + 0.026, b = yb - 0.026, top = H - 0.0125; for (const [q, x] of [[0, x0 + 0.0195], [1, x1 - 0.0195]]) { const arc = (cy, a0) => Array.from({ length: 7 }, (_, e) => { const t = a0 - (e / 6) * (Math.PI / 2); return [x, cy + Math.cos(t) * rc, top - rc + Math.sin(t) * rc]; }); tube('post.' + q, 'chrome', [[x, a, 0.0147], ...arc(a + rc, Math.PI), ...arc(b - rc, Math.PI / 2), [x, b, 0.0147]], 0.012, kC, 12, { side: X }); for (const y of [a, b]) lathe('post.' + q, 'stainless', [x, y, 0.0141], Z, [[0, 0.018], [0.0054, 0.018], [0.0094, 0.0135]], 14, kF); rod('post.' + q, 'chrome', [x, a, 0.2], [x, b, 0.2], 0.007, kC, { n: 10 }); }
            box('rail.0', 'stainless', x0 + 0.019, x1 - 0.019, 0.016, 0.044, H - 0.075, H - 0.03, 0.004, kF); rod('rail.1', 'chrome', [x0 + 0.019, 0.03, 0.2], [x1 - 0.019, 0.03, 0.2], 0.008, kC, { n: 10 }); for (const x of [x0 + 0.0195, x1 - 0.0195]) rod('rail.1', 'chrome', [x, 0.03, 0.2], [x, 0.03, H - 0.0125], 0.007, kC, { n: 10 });
          }
          let used = 0; const TAG = lin(pick(ACCENT, R));
          for (let i = 0; i < n; i++) {
            const x = x0 + 0.05 + pitch * (i + 0.5), here = R() < 0.6 || (i === n - 1 && !used), nm = 'lock.' + i;
            if (hi) {
              const z = H - 0.052, y = -0.001; box(nm, 'plastic', x - 0.0185, x + 0.0185, y, 0.0165, z - 0.026, z + 0.026, 0.004, kDark); box(nm, 'plastic', x - 0.0145, x + 0.0145, y - 0.0015, y + 0.0005, z + 0.002, z + 0.021, 0.0008, kWhite); F.flatWords(m, nm, 'plastic', String(i + 1), { o: [x, y - 0.0018, z + 0.0115], u: X, v: Z, w: [0, -1, 0] }, 0.0125, kBlack, { mid: true, d: 0.0002 });
              lathe(nm, 'chrome', [x, y + 0.0005, z - 0.012], [0, -1, 0], [[0, 0.0075], [0.002, 0.007], [0.0022, 0.003]], 14, kC); m.as(nm, 'chrome', () => K.torus(m, [x, yu, z - 0.0285], Z, 0.029, 0.0036, 22, 7, kC), { joint: true });
              if (!here) { box(nm, 'chrome', x - 0.0011, x + 0.0011, y - 0.016, y - 0.001, z - 0.0155, z - 0.0085, 0, kC, SHARP); lathe(nm, 'plastic', [x - 0.0018, y - 0.0205, z - 0.012], X, [[0, 0.0085], [0.0036, 0.0085]], 14, TAG); }
            }
            if (here) { used++; umb(i, [x, yu, 0.015], [0, 0, 1], 0.72 + R() * 0.12, [0, -1, 0]); }
          }
          meta = { mount: 'floor', clearance: { front: 0.5, back: 0, side: 0 } };
        } else {
          // a round stand you can see down into: a painted jar, a pierced metal tub, or hoops on rods; two to four umbrellas
          const r = Math.min(W, D) / 2 - 0.002, sort = pick(['jar', 'jar', 'tub', 'hoops'], R), kj = lin(s.colors.glaze), km = lin(pick([0x2e3032, 0x8a8e92, 0xb08a4a], R)), n = 2 + Math.floor(R() * 3), a0 = R() * Math.PI * 2, ri = r * 0.86;
          if (!hi) lathe('stand', sort === 'jar' ? 'china' : 'galvanized', [0, 0, 0], Z, [[0, r * 0.9], [H - 0.03, r * 0.96], [H, r]], 8, sort === 'jar' ? kj : km);
          else if (sort === 'jar') {
            const P = eased([[0, r * 0.8], [0.012, r * 0.84], [H * 0.3, r * 0.92], [H * 0.62, r * 0.95], [H * 0.88, r * 0.9], [H - 0.02, r * 0.93], [H - 0.006, r]], 4), rf = radius(P), pn = F.rng((s.colors.seed | 0) + 7)(), kp = lin(kj[0] * 0.3 + kj[1] * 0.6 + kj[2] * 0.1 < 0.22 ? [0xe8e2d2, 0xd8b060, 0xa8c8d8][Math.floor(pn * 3)] : [0x24406a, 0x2e4a30, 0x6a2a22][Math.floor(pn * 3)]); lathe('stand', 'china', [0, 0, 0], Z, [...P, [H, r * 0.985], [H - 0.002, r * 0.95], [H - 0.02, r * 0.875], [H * 0.6, r * 0.885], [0.03, r * 0.8], [0.022, r * 0.5]], 32, kj);
            // (its painting: rings, and leaves on a bough all the way round)
            for (const z of [H * 0.12, H * 0.145, H * 0.84]) lathe('stand', 'china', [0, 0, z - 0.003], Z, [[0, rf(z - 0.003) + 0.0004], [0.003, rf(z) + 0.0009], [0.006, rf(z + 0.003) + 0.0004]], 32, kp, { caps: [false, false], as: { solid: false } });
            for (const g of [-1, 1]) { const pt = painter([0, 0], rf, g), v = 0.42 * r; pt.stroke('stand', 'china', [[-v * 1.7, H * 0.3], [-v * 0.7, H * 0.42], [v * 0.3, H * 0.44], [v * 1.6, H * 0.62]], (t) => 0.011 * (1 - t * 0.6), 0.0012, kp, 18); for (let q = 0; q < 9; q++) { const t = q / 8, cx = -v * 1.4 + t * v * 2.8, cz = H * (0.35 + 0.24 * t) + (q % 2 ? 0.035 : -0.03), tl = (q % 2 ? 0.9 : -0.7) + 0.2 * Math.sin(q * 3); pt.dab('stand', 'china', cx, cz, (a) => { const l = 0.028 * Math.cos(a), e = 0.0095 * Math.sin(a) * (1 - 0.35 * Math.cos(a)); return [l * Math.cos(tl) - e * Math.sin(tl), l * Math.sin(tl) + e * Math.cos(tl)]; }, 0.0018, q % 3 === 1 ? kp.map((w) => w * 0.62) : kp, 14); } }
          } else if (sort === 'tub') {
            lathe('stand', 'galvanized', [0, 0, 0], Z, [[0, r * 0.88], [0.006, r * 0.9], [0.05, r * 0.905], [0.054, r * 0.93], [0.06, r * 0.93], [0.064, r * 0.91], [H - 0.03, r * 0.96], [H - 0.012, r * 0.965], [H - 0.008, r * 0.995], [H - 0.002, r], [H, r * 0.985], [H - 0.004, r * 0.95], [H - 0.03, r * 0.93], [0.03, r * 0.86], [0.022, r * 0.5]], 32, km);
            // (punched all round: rows of holes, each dark)
            for (const g of [-1, 1]) { const pt = painter([0, 0], (z) => r * (0.91 + (0.05 * (z - 0.064)) / (H - 0.094)), g); for (let a = 0; a < 5; a++) for (let q = 0; q < 6; q++) { const t = ((q + (a % 2 ? 0.75 : 0.25)) / 6) * Math.PI - Math.PI / 2, cx = Math.sin(t) * r * 0.9; if (Math.abs(cx) < r * 0.8) pt.dab('stand', 'rubber', cx, H * (0.3 + 0.12 * a), (b) => [0.0085 * Math.cos(b) * Math.max(0.45, Math.cos(t)), 0.0085 * Math.sin(b)], 0.0005, kBlack, 10); } }
          } else {
            const mm = 'iron'; lathe('stand', mm, [0, 0, 0.004], Z, [[0, r * 0.9], [0.004, r * 0.94], [0.022, r * 0.96], [0.024, r * 0.94], [0.012, r * 0.9], [0.011, r * 0.4]], 28, km); for (let q = 0; q < 3; q++) { const a = q * 2.0944; lathe('stand', 'rubber', [Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 0], Z, [[0, 0.012], [0.006, 0.012]], 10, kDark); }
            for (const [z, e] of [[H * 0.52, 0.004], [H - 0.0065, 0.0062]]) m.as('stand', mm, () => K.torus(m, [0, 0, z], Z, r * 0.95, e, 32, 8, km), { joint: true }); for (let q = 0; q < 12; q++) { const a = (q / 12) * 2 * Math.PI, c = [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95]; rod('stand', mm, [...c, 0.02], [...c, H - 0.0065], 0.0032, km, { n: 6 }); }
          }
          for (let i = 0; i < n; i++) {
            const a = a0 + (i * Math.PI * 2) / n + (R() - 0.5) * 0.2, c = [Math.cos(a), Math.sin(a), 0], b0 = Math.min(0.05, ri * 0.44), b1 = ri - 0.036;
            umb(i, [c[0] * b0, c[1] * b0, hi && sort === 'hoops' ? 0.0145 : 0.0215], [(c[0] * (b1 - b0)) / (H - 0.024), (c[1] * (b1 - b0)) / (H - 0.024), 1], 0.72 + R() * 0.12, c);
          }
          meta = { mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
        }
        break;
      }
      case 'coatrack': {
        // a cross of feet, a hub, the pole, four hooks near the top (each out, then up to a ball), a
        // hat on the pole's top or a finial, a coat or two hung from opposite hooks
        const iron = R() < 0.35, mat = iron ? 'iron' : 'oak', k = iron ? kIron : kWood;
        if (!hi) { box('foot.0', mat, x0, x1, -0.025, 0.025, 0, 0.035, 0, k); box('foot.1', mat, -0.025, 0.025, yf, -0.025, 0, 0.035, 0, k); box('foot.2', mat, -0.025, 0.025, 0.025, yb, 0, 0.035, 0, k); }
        else [[1, 0, x1], [0, 1, yb], [-1, 0, x1], [0, -1, yb]].forEach(([dx, dy, l], i) => { const P = (r, z) => [dx * r, dy * r, z]; if (iron) { bent('foot.' + i, mat, flow([P(0.022, 0.25), P(0.052, 0.262), P(0.1, 0.2), P(0.15, 0.1), P(l - 0.05, 0.03), P(l - 0.014, 0.012)], 4), 0.0115, k, 10, (q, n) => 1 - (0.25 * q) / (n - 1), [dy, -dx, 0]); lathe('foot.' + i, mat, P(l - 0.016, 0), Z, [[0, 0.012], [0.004, 0.0155], [0.012, 0.0155], [0.018, 0.009]], 14, k); } else { bent('foot.' + i, mat, flow([P(0.026, 0.195), P(0.052, 0.203), P(0.1, 0.16), P(0.15, 0.085), P(l - 0.06, 0.032), P(l - 0.02, 0.024)], 4), 0.0185, k, 12, (q, n) => 1.05 - (0.3 * q) / (n - 1), [dy, -dx, 0]); lathe('foot.' + i, mat, P(l - 0.0225, 0), Z, eased([[0, 0.014], [0.008, 0.021], [0.022, 0.0215], [0.034, 0.012], [0.037, 0.004]], 2), 16, k); } });
        const hat = R() < 0.6, zp = hat ? H - 0.105 : H - 0.06, hz = zp - 0.1;
        if (!hi) rod('pole', mat, [0, 0, 0.03], [0, 0, zp + 0.01], 0.02, k, { n: 6 });
        else if (iron) { lathe('pole', mat, [0, 0, 0.13], Z, [[0, 0.006], [0.012, 0.018], ...Array.from({ length: 14 }, (_, q) => [0.03 + (q * (zp - 0.15)) / 13, 0.0195])], 18, k); for (const z of [0.23, zp * 0.5, hz - 0.02]) lathe('pole', mat, [0, 0, z], Z, [[0, 0.0195], [0.006, 0.0265], [0.03, 0.0265], [0.036, 0.0195]], 18, k); }
        else lathe('pole', mat, [0, 0, 0.1], Z, eased([[0, 0.008], [0.02, 0.024], [0.045, 0.021], [0.06, 0.027], [0.13, 0.028], [0.15, 0.022], [0.162, 0.03], [0.175, 0.022], [0.21, 0.02], [0.32, 0.0275], [0.42, 0.0215], [0.44, 0.029], [0.455, 0.021], ...Array.from({ length: 9 }, (_, q) => [0.5 + (q * (hz - 0.75)) / 8, 0.0205 - q * 0.0001]), [hz - 0.24, 0.0195], [hz - 0.215, 0.027], [hz - 0.19, 0.02], [hz - 0.15, 0.023], [hz - 0.05, 0.023], [hz - 0.03, 0.028], [hz - 0.01, 0.0195], [zp - 0.09, 0.0195]], 2), 20, k);
        if (hat) {
          const kH = lin(pick([0x3a3028, 0x2a2a2e, 0x6a5a48, 0x8a7a5a], R)); if (!hi) lathe('hat', 'felt', [0, 0, zp - 0.008], Z, [[0, 0.14], [0.012, 0.14], [0.016, 0.085], [0.09, 0.08], [0.113, 0.055]], 8, kH);
          else { // (a felt hat: its crown creased along the top and pinched in front, its brim turned up behind)
            const PR = [[0, 0.1], [0.022, 0.101], [0.044, 0.112], [0.06, 0.111], [0.071, 0.1], [0.077, 0.07], [0.081, 0.03], [0.083, 0.012], [0.09, 0.005], [0.108, 0.002], [0.128, 0.002], [0.137, 0.005], [0.139, 0.0075], [0.137, 0.003], [0.108, -0.0015], [0.075, -0.001], [0.03, 0], [0, 0]], z0 = zp - 0.008;
            const put = (rr, z, a, off = 0) => { const c = Math.cos(a), q = Math.sin(a), top = Math.max(0, (z - 0.03) / 0.08), pin = Math.exp(-(((a - 1.5 * Math.PI) / 0.75) ** 2)), x = (rr + off) * c * (0.93 - 0.25 * top * pin), y = (rr + off) * q * (1.0 + 0.02 * top), dip = rr < 0.07 && z > 0.05 ? 0.02 * Math.exp(-((x / 0.017) ** 2)) * (1 - (rr / 0.07) ** 4) : 0, br = Math.max(0, rr - 0.09) / 0.05; return [x, y, z0 + z - dip + br * br * (0.011 * Math.max(0, q) + 0.006 * Math.abs(c) - 0.005 * Math.max(0, -q))]; };
            F.skin(m, 'hat', 'felt', PR.length - 1, 36, (u, v) => { const g = u * (PR.length - 1), i = Math.min(PR.length - 2, Math.floor(g)), f = g - i; return put(PR[i][0] + (PR[i + 1][0] - PR[i][0]) * f, PR[i][1] + (PR[i + 1][1] - PR[i][1]) * f, v * 2 * Math.PI); }, kH, { wrap: true, as: { solid: false } });
            F.skin(m, 'hat', 'satin' in (MB.furnishMaterials.lib || {}) ? 'satin' : 'fabric', 3, 36, (u, v) => { const z = 0.036 - u * 0.024; return put(0.0803 + (0.036 - z) * 0.09, z, v * 2 * Math.PI, 0.0004 + 0.0014 * Math.sin(u * Math.PI)); }, kH.map((v) => v * 0.35), { wrap: true, as: { solid: false } });
          }
        } else if (!hi) ball('pole.finial', mat, [0, 0, zp + 0.03], 0.03, k, { n: 6 }); else lathe('pole.finial', mat, [0, 0, zp - 0.004], Z, eased([[0, 0.02], [0.008, 0.025], [0.013, 0.013], [0.024, 0.027], [0.038, 0.03], [0.05, 0.022], [0.06, 0.009], [0.064, 0.003]], 3), 20, k);
        const c0 = Math.floor(R() * 4), coats = R() < 0.5 ? [c0] : [c0, (c0 + 2) % 4], zt = hz - 0.0085;
        const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], kHk = iron ? kIron : lin(0xb08a4a), mHk = iron ? 'iron' : 'brass';
        DIR.forEach(([dx, dy], i) => {
          const at = (r, z) => [dx * r, dy * r, z];
          if (hi) {
            const sd = [dy, -dx, 0]; bent('hook.' + i, mHk, flow([at(0.012, hz), at(0.06, hz - 0.001), at(0.112, hz + 0.002), at(0.138, hz + 0.016), at(0.146, hz + 0.043)], 4), 0.0075, kHk, 10, (q, n) => 1.1 - (0.35 * q) / (n - 1), sd); ball('hook.' + i, mHk, at(0.146, hz + 0.046), 0.0115, kHk, { n: 14, np: 7 }); lathe('hook.' + i, mHk, at(0.016, hz), [dx, dy, 0], [[0, 0.0165], [0.0065, 0.0165], [0.0095, 0.012]], 16, kHk);
            if (!coats.includes(i)) { bent('hook.' + i, mHk, flow([at(0.012, hz - 0.07), at(0.05, hz - 0.09), at(0.078, hz - 0.078), at(0.086, hz - 0.052)], 4), 0.0062, kHk, 8, null, sd); ball('hook.' + i, mHk, at(0.0862, hz - 0.05), 0.0092, kHk, { n: 12, np: 6 }); }
          } else {
            const a = at(0.012, hz - 0.008), b = at(0.157, hz + 0.052);
            box('hook.' + i, mHk, Math.min(a[0], b[0]) - (dx ? 0 : 0.008), Math.max(a[0], b[0]) + (dx ? 0 : 0.008), Math.min(a[1], b[1]) - (dy ? 0 : 0.008), Math.max(a[1], b[1]) + (dy ? 0 : 0.008), a[2], b[2], 0, kHk, SHARP);
          }
        });
        // coats: on hook c and maybe the one opposite (never side by side: they'd overlap)
        coats.forEach((ci, j) => {
          const [dx, dy] = DIR[ci], k2 = lin(pick(CLOTH, R));
          const rb = (r0, r1, half, z0, z1, rr) => {
            if (dx) { const a = dx * r0, b = dx * r1; box('coat.' + j, 'fabric', Math.min(a, b), Math.max(a, b), -half, half, z0, z1, rr, k2); }
            else { const a = dy * r0, b = dy * r1; box('coat.' + j, 'fabric', -half, half, Math.min(a, b), Math.max(a, b), z0, z1, rr, k2); }
          };
          if (hi) { F.garments.drape(m, 'coat.' + j, [dx * 0.045, dy * 0.045, zt], [dx, dy, 0], j ? 'jacket' : 'coat', k2, { len: 0.85, hw: 0.162, t: 0.105, seed: j + ci }); return; }
          rb(0.045, 0.155, 0.16, zt - 0.85, zt - 0.12, N(0.02, 0));
          rb(0.055, 0.145, 0.11, zt - 0.15, zt, N(0.02, 0));
        });
        meta = { mount: 'floor', clearance: { front: 0.4, back: 0, side: 0.1 } };
        break;
      }
      case 'trashcan': {
        if (s.lid === 'step') {
          // a round step can: a tapered body, a domed lid, its hinge at the back, the pedal in front
          const r = Math.min(W / 2 - 0.005, (D / 2 - 0.075) / 0.94), k = R() < 0.6 ? lin(F.STEEL) : lin(s.colors.can), mat = k[0] > 0.3 ? 'stainless' : 'powder';
          lathe('body', mat, [0, 0, 0], Z, hi ? [[0, r * 0.92], [0.004, r * 0.94], [0.03, r * 0.942], [0.032, r * 0.93], [0.036, r * 0.93], [H - 0.09, r * 0.985], [H - 0.086, r], [H - 0.06, r]] : [[0, r * 0.94], [H - 0.06, r]], N(44, 8), k); if (hi) lathe('body', 'plastic', [0, 0, 0.029], Z, [[0, r * 0.934], [0.003, r * 0.946], [0.007, r * 0.946], [0.01, r * 0.934]], 44, kDark);
          lathe('lid', mat, [0, 0, H - 0.062], Z, [[0, r + 0.003], [0.035, r + 0.003], [0.05, r * 0.85], [0.062, r * 0.55]].slice(0, hi ? 1 : 4).concat(hi ? eased([[0.004, r + 0.005], [0.03, r + 0.005], [0.038, r * 0.985], [0.049, r * 0.86], [0.058, r * 0.6], [0.062, r * 0.12]], 3) : []), N(44, 8), k);
          box('hinge', 'plastic', -0.04, 0.04, r - 0.012, r + 0.02, H - 0.085, H - 0.05, N(0.005, 0), kDark);
          box('pedal', 'plastic', -0.07, 0.07, -(r * 0.94 + 0.07), hi ? -(r * 0.94) + 0.012 : -r + 0.005, 0.015, 0.04, N(0.006, 0), kDark);
        } else {
          // a square can with a domed top and a swing flap in its face
          const k = lin(s.colors.can), kT = k.map((v) => Math.min(1, v * 1.25));
          if (!hi) { box('body', 'plastic', x0 + 0.005, x1 - 0.005, yf + 0.005, yb - 0.005, 0, H - 0.16, 0, k); box('top', 'plastic', x0, x1, yf, yb, H - 0.17, H, 0, kT); }
          else {
            // (a molded can, wider at the top, ribbed low down; the edge of its bag; a domed lid with a swing flap in its face)
            const hw = W / 2, hd = D / 2, zb = H - 0.17, g = (t) => 0.86 + 0.13 * t, row = (t, f = 0) => [zb * t, hw * g(t) - f, hd * g(t) - f];
            F.tub(m, 'body', 'plastic', 0, 0, [[0, 0, 0], [0, hw * 0.83, hd * 0.83], row(0.02), row(0.12), row(0.125, 0.004), row(0.15, 0.004), row(0.155), row(0.85), row(0.855, -0.002), row(0.97, -0.002), [zb, hw - 0.012, hd - 0.012], [zb + 0.02, 0, 0]], 52, k, { e: 6 });
            F.tub(m, 'bag', 'gloss', 0, 0, [[zb - 0.022, hw * 0.975, hd * 0.975], [zb - 0.018, hw - 0.003, hd - 0.003], [zb - 0.004, hw - 0.001, hd - 0.001], [zb + 0.004, hw * 0.96, hd * 0.96]], 52, lin(0x24262a), { e: 6, as: { solid: false } });
            F.tub(m, 'top', 'plastic', 0, 0, [[zb + 0.002, 0, 0], [zb + 0.002, hw - 0.004, hd - 0.004], [zb + 0.008, hw, hd], [zb + 0.03, hw, hd], [H - 0.045, hw * 0.96, hd * 0.95], [H - 0.022, hw * 0.88, hd * 0.86], [H - 0.008, hw * 0.7, hd * 0.68], [H, hw * 0.4, hd * 0.4], [H, 0, 0]], 52, kT, { e: 6 });
          }
          box('flap', 'plastic', -W * 0.32, W * 0.32, yf - 0.006, yf + 0.014, H - 0.125, H - 0.05, N(0.006, 0), k);
          if (hi) { rod('flap.pivot', 'chrome', [-W * 0.32 - 0.01, yf + 0.004, H - 0.05], [W * 0.32 + 0.01, yf + 0.004, H - 0.05], 0.005, kC, { n: 8 }); box('flap.push', 'plastic', -0.05, 0.05, yf - 0.0085, yf - 0.004, H - 0.085, H - 0.07, 0.001, kT); }
        }
        meta = { mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
        break;
      }
      case 'inlay': {
        // a school's or a station's band of colored vinyl tile, laid into the floor a step in from its walls: tiles
        // each a shade apart, a lighter one at the corners (colors.accent the band, colors.light its corners)
        const t = W * D > 30 ? 0.3 : 0.2, kA = lin(s.colors.accent), kL = lin(s.colors.light || 0xe8e4d8), g = 0.0008;
        const tile = (nm, a, b, c, d, k) => { const f = 0.94 + 0.12 * R(), q = k.map((v) => v * f), up = [0, 0, 1], P = [[a + g, c + g, H], [b - g, c + g, H], [b - g, d - g, H], [a + g, d - g, H]]; m.as(nm, 'plastic', () => { m.tri(P[0], P[1], P[2], up, q); m.tri(P[0], P[2], P[3], up, q); }, { solid: false, sharp: true }); };
        const run = (nm, len, at) => { const n = hi ? Math.max(1, Math.round(len / t)) : 1; for (let i = 0; i < n; i++) at(nm + '.' + i, (len * i) / n, (len * (i + 1)) / n); };
        run('tile.0', W - 2 * t, (nm, a, b) => tile(nm, x0 + t + a, x0 + t + b, yf, yf + t, kA));
        run('tile.1', W - 2 * t, (nm, a, b) => tile(nm, x0 + t + a, x0 + t + b, yb - t, yb, kA));
        run('tile.2', D - 2 * t, (nm, a, b) => tile(nm, x0, x0 + t, yf + t + a, yf + t + b, kA));
        run('tile.3', D - 2 * t, (nm, a, b) => tile(nm, x1 - t, x1, yf + t + a, yf + t + b, kA));
        [[x0, yf], [x1 - t, yf], [x0, yb - t], [x1 - t, yb - t]].forEach(([a, b], i) => tile('corner.' + i, a, a + t, b, b + t, kL));
        meta = { mount: 'floor', floor: true, clearance: { front: 0, back: 0, side: 0 } };
        break;
      }
      case 'seal': {
        // a lobby's seal set in its floor: a disc of the building's color, brass rings, a faceted star on it
        const r = Math.min(W, D) / 2, n = N(48, 12), kA = lin(s.colors.accent), kL = lin(s.colors.light || 0xe8e4d8), up = [0, 0, 1];
        const ring = (nm, mat, r0, r1, z, k) => m.as(nm, mat, () => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, P = (q, t) => [q * Math.cos(t), q * Math.sin(t), z]; if (r0 > 0) { m.tri(P(r0, a), P(r1, a), P(r1, b), up, k); m.tri(P(r0, a), P(r1, b), P(r0, b), up, k); } else m.tri([0, 0, z], P(r1, a), P(r1, b), up, k); } }, { solid: false, sharp: true });
        ring('disc', 'plastic', 0, r * 0.95, H * 0.6, kA);
        ring('ring.0', 'brass', r * 0.95, r, H * 0.75, kGold);
        ring('ring.1', 'plastic', r * 0.8, r * 0.93, H * 0.75, kL);
        if (hi) ring('ring.2', 'brass', r * 0.77, r * 0.8, H * 0.85, kGold);
        // (each point of the star in two halves, one a shade darker: cut stone)
        m.as('star', 'plastic', () => { for (let i = 0; i < 10; i++) { const P = (j) => { const a = Math.PI / 2 + (j * Math.PI) / 5, q = r * (j % 2 ? 0.28 : 0.7); return [q * Math.cos(a), q * Math.sin(a), H]; }; m.tri([0, 0, H], P(i), P(i + 1), up, i % 2 ? kL : kL.map((v) => v * 0.72)); } }, { solid: false, sharp: true });
        meta = { mount: 'floor', floor: true, clearance: { front: 0, back: 0, side: 0 } };
        break;
      }
      case 'mat': {
        if (s.mat === 'rug') {
          // a woven rug: the field, bands across it, a stepped diamond in the middle, fringes
          const P = pick(RUG, R), fr = 0.04, ya = yf + fr, yz = yb - fr;
          box('rug', 'fabric', x0, x1, ya, yz, 0, H, N(0.002, 0), lin(P[1]));
          if (hi) {
            // a border round the field, bands across it clear of the middle, a stepped diamond there
            const zt0 = H - 0.002, zt1 = H + 0.0015, kE = lin(P[2]), bi = 0.05, bw0 = 0.03;
            box('band.edge.0', 'fabric', x0 + bi, x1 - bi, ya + bi, ya + bi + bw0, zt0, zt1, 0, kE, SHARP);
            box('band.edge.1', 'fabric', x0 + bi, x1 - bi, yz - bi - bw0, yz - bi, zt0, zt1, 0, kE, SHARP);
            box('band.edge.2', 'fabric', x0 + bi, x0 + bi + bw0, ya + bi + bw0, yz - bi - bw0, zt0, zt1, 0, kE, SHARP);
            box('band.edge.3', 'fabric', x1 - bi - bw0, x1 - bi, ya + bi + bw0, yz - bi - bw0, zt0, zt1, 0, kE, SHARP);
            const nd = 5, dy = Math.min(0.05, (yz - ya) * 0.045), st = Math.min((W - 0.3) / (2 * nd + 2), 0.09), dh = (nd + 0.5) * dy;
            for (let k = -nd; k <= nd; k++) {
              const hw = st * (nd + 1 - Math.abs(k));
              box('band.diamond.' + (k + nd), 'fabric', -hw, hw, (k - 0.5) * dy, (k + 0.5) * dy, zt0, zt1, 0, lin(P[Math.abs(k) % 2 ? 3 : 0]), SHARP);
            }
            const inner0 = ya + bi + bw0 + 0.04, inner1 = yz - bi - bw0 - 0.04, nb = 2 + Math.floor(R() * 2);
            for (const sg of [-1, 1]) {
              const from = sg < 0 ? inner0 : dh + 0.04, to = sg < 0 ? -dh - 0.04 : inner1, span = to - from;
              if (span < 0.06) continue;
              for (let i = 0; i < nb; i++) {
                const c = from + (span * (i + 0.5)) / nb, w2 = Math.min(span / nb - 0.02, 0.02 + 0.03 * ((i + (sg > 0 ? 0 : 1)) % 2)) / 2;
                if (w2 > 0.004) box('band.' + (sg > 0 ? 'b' : 'a') + i, 'fabric', x0 + bi + bw0 + 0.04, x1 - bi - bw0 - 0.04, c - w2, c + w2, zt0, zt1, 0, lin(P[i % 2 ? 0 : 2]), SHARP);
              }
            }
            box('fringe.0', 'fabric', x0 + 0.02, x1 - 0.02, yf, ya, 0, 0.0035, 0, lin(0xe8e0c8), SHARP);
            box('fringe.1', 'fabric', x0 + 0.02, x1 - 0.02, yz, yb, 0, 0.0035, 0, lin(0xe8e0c8), SHARP);
          } else {
            box('fringe', 'fabric', x0 + 0.02, x1 - 0.02, yf, ya, 0, 0.0035, 0, lin(0xe8e0c8), SHARP);
            box('fringe.1', 'fabric', x0 + 0.02, x1 - 0.02, yz, yb, 0, 0.0035, 0, lin(0xe8e0c8), SHARP);
          }
          meta = { mount: 'floor', floor: true, clearance: { front: 0, back: 0, side: 0 } };
        } else {
          // an entrance mat: a rubber edge round a pile, ribbed across
          box('mat', 'rubber', x0, x1, yf, yb, 0, H * 0.6, N(0.002, 0), kRub);
          const kP = lin(pick([0x3a3a3c, 0x5a4a3a, 0x2a3a4a, 0x8a6a3a, 0x4a2a2a], R));
          if (hi) {
            // (a bevelled rubber edge with a bead on it; cords across the pile; on many a smooth field in the middle, a word on it)
            const e = 0.05, n = Math.max(8, Math.floor((D - 2 * e) / 0.021)), p = (D - 2 * e) / n, word = F.rng((s.colors.seed | 0) + 2)() < 0.6 && W < 2, fw = Math.min(W - 0.24, 1.05) / 2, fh = Math.min(0.13, (D - 0.24) / 2), kD = kP.map((v) => v * 0.7);
            for (const g of [-1, 1]) { rod('mat', 'rubber', [x0 + 0.02, g * (D / 2 - 0.034), H * 0.6 - 0.001], [x1 - 0.02, g * (D / 2 - 0.034), H * 0.6 - 0.001], 0.0035, kRub, { n: 8 }); rod('mat', 'rubber', [g * (W / 2 - 0.034), yf + 0.02, H * 0.6 - 0.001], [g * (W / 2 - 0.034), yb - 0.02, H * 0.6 - 0.001], 0.0035, kRub, { n: 8 }); }
            box('pile', 'fabric', x0 + e, x1 - e, yf + e, yb - e, H * 0.4, H * 0.72, 0, kD, SHARP); const cord = (a0, b0, y, k) => { const c9 = Math.ceil((b0 - a0) / 0.3); for (let q = 0; q < c9; q++) cord1(a0 + ((b0 - a0) * q) / c9, a0 + ((b0 - a0) * (q + 1)) / c9, y, k); }, cord1 = (a, b, y, k) => { const pr = [0, 1, 2, 3].map((q) => { const t = Math.PI * (1 - q / 3); return [y + Math.cos(t) * p * 0.42, H * 0.7 + Math.sin(t) * H * 0.29, [0, Math.cos(t), Math.sin(t)]]; }); m.as('pile', 'fabric', () => { for (let q = 0; q < 3; q++) { const [ya, za, na] = pr[q], [yc, zc, nc] = pr[q + 1], f = unit([0, na[1] + nc[1], na[2] + nc[2]]); m.tri([a, ya, za], [b, ya, za], [b, yc, zc], f, k, na, na, nc); m.tri([a, ya, za], [b, yc, zc], [a, yc, zc], f, k, na, nc, nc); } }, { joint: true, solid: false }); };
            for (let i = 0; i < n; i++) { const y = yf + e + p * (i + 0.5), k = i % 4 === 3 ? kD : kP; if (word && Math.abs(y) < fh + p * 0.5) { cord(x0 + e, -fw, y, k); cord(fw, x1 - e, y, k); } else cord(x0 + e, x1 - e, y, k); }
            if (word) { box('pile', 'fabric', -fw + 0.004, fw - 0.004, -fh + 0.004, fh - 0.004, H * 0.1, H * 0.93, 0, kP.map((v) => v * 1.1), SHARP); F.flatWords(m, 'pile', 'fabric', 'WELCOME', { o: [0, 0, H * 0.93], u: X, v: Y, w: Z }, fh * 1.15, lin(0xd8ccb0), { mid: true, d: 0.0004, wide: fw * 1.7 }); }
          } else box('pile', 'fabric', x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05, H * 0.4, H, 0, kP, SHARP);
          meta = { mount: 'floor', floor: true, clearance: { front: 0, back: 0, side: 0 } };
        }
        break;
      }
      case 'aframe':
      case 'wetfloor': {
        // two boards hinged at the top, standing open on rubber feet
        const wet = s.kind === 'wetfloor', t = wet ? 0.02 : 0.025, yA = yf + 0.025, yB = yb - 0.025, zA = 0.012, zT = wet ? H - 0.035 : H - 0.012;
        const kB = wet ? lin(0xf2c21a) : kWood, mB = wet ? 'plastic' : 'oak';
        const boards = [[[0, yA, zA], [0, -0.006, zT]], [[0, yB, zA], [0, 0.006, zT]]];
        boards.forEach(([A, B], j) => tslab('board.' + j, mB, x0 + 0.002 * j, x1 - 0.002 * j, A, B, t, kB));
        for (const [ya, j] of [[yA, 0], [yB, 1]]) for (const [a, b, i] of [[x0 + 0.006, x0 + 0.05, 0], [x1 - 0.05, x1 - 0.006, 1]]) box('foot.' + j + '.' + i, 'rubber', a, b, ya - 0.022, ya + 0.022, 0, 0.02, N(0.004, 0), kRub);
        rod('hinge', wet ? 'plastic' : 'iron', [x0 + 0.012, 0, zT], [x1 - 0.012, 0, zT], wet ? 0.01 : 0.012, wet ? kB : kIron, { n: N(10, 5) });
        if (wet) { if (!hi) box('handle', 'plastic', -0.07, 0.07, -0.014, 0.014, H - 0.04, H, 0, kB); else { bent('handle', 'plastic', flow([[-0.072, 0, H - 0.04], [-0.066, 0, H - 0.018], [-0.045, 0, H - 0.0095], [0, 0, H - 0.0085], [0.045, 0, H - 0.0095], [0.066, 0, H - 0.018], [0.072, 0, H - 0.04]], 3), 0.0085, kB, 12); for (const x of [-0.072, 0.072]) lathe('handle', 'plastic', [x, 0, H - 0.05], Z, [[0, 0.013], [0.012, 0.0125], [0.016, 0.009]], 12, kB);
          // (a strap each side that stops the boards spreading, a rim round each face)
          const at = 0.4, zl = zA + (zT - zA) * at; for (const x of [x0 + 0.018, x1 - 0.018]) { box('board.0', 'plastic', x - 0.006, x + 0.006, yA * (1 - at) - 0.002, yB * (1 - at) + 0.002, zl - 0.0025, zl + 0.0025, 0, kB.map((v) => v * 0.8), SHARP); } } }
        if (hi) boards.forEach(([A, B], j) => {
          const nrm = normalOf(A, B), o = (nrm[1] < 0) === (A[1] < 0) ? 1 : -1, L = Math.hypot(...sub(B, A));
          if (!wet) {
            // the slate in a frame, a few lines of chalk
            plate('slate.' + j, 'gloss', x0 + 0.045, x1 - 0.045, A, B, 0.004, lin(0x26302c), o * (t / 2 + 0.0005), 0.06, 0.05, SHARP);
            const v9 = scl(sub(B, A), 1 / L), n9 = scl(nrm, o), T9 = [['HELLO', 'COME ON IN', 'STAY A WHILE'], ['OPEN', 'ALL DAY TODAY', 'EVEN SUNDAYS'], ['TODAY', 'HALF OFF TWO', 'ASK US WHY'], ['NEW', 'JUST CAME IN', 'HAVE A LOOK']][(s.colors.seed | 0) % 4], KC = [0xf2e08a, 0xf2f0ea, 0xf2b8c8, 0xa8d0f0].map(lin), q0 = (s.colors.seed | 0) >> 2;
            const fr = (at, x9 = 0) => ({ o: add(add(A, scl(v9, L * at)), [x9, 0, 0]), u: [j ? -1 : 1, 0, 0], v: v9, w: n9 });
            T9.forEach((tx, i) => F.wordsOn(m, 'chalk.' + j, 'paper', tx, fr([0.7, 0.53, 0.41][i]), L * [0.14, 0.075, 0.075][i], (t / 2) + 0.0022, (t / 2) + 0.0058, KC[(i + q0) % 4], { wide: W - 0.16 }));
            F.motif(m, 'chalk.' + j, 'paper', fr(0.24), [0, 1, 2, 4][q0 % 4], Math.min(W * 0.16, L * 0.09), KC[(q0 + 2) % 4], KC[1], (t / 2) + 0.0022, (t / 2) + 0.0058);
          } else {
            // the caution sign's pictogram, on both sides: a black triangle with a mark in it, a figure slipping under it
            const e = scl(sub(B, A), 1 / L), n0 = o * nrm[1] < 0 === A[1] < 0 ? scl(nrm, o) : scl(nrm, o), PT = (x, a, l) => add(add(A, scl(e, a)), add(scl(n0, t / 2 + l), [x, 0, 0])), poly = (nm, pts, l, k) => m.as(nm, 'plastic', () => { const Q = pts.map(([x, a]) => PT(x, a, l)); for (let q = 1; q + 1 < Q.length; q++) { const f = K.cross(sub(Q[q], Q[0]), sub(Q[q + 1], Q[0])), g = f[0] * n0[0] + f[1] * n0[1] + f[2] * n0[2] > 0; m.tri(Q[0], g ? Q[q] : Q[q + 1], g ? Q[q + 1] : Q[q], n0, k); } }, { solid: false, joint: true, sharp: true });
            const o9 = o * (t / 2 + 0.0008), rim = (xa, xb, sa, sb) => plate('board.' + j, 'plastic', xa, xb, A, B, 0.005, kB, o9, sa, sb, SHARP); for (let q = 0; q < 6; q++) { const g = (L - 0.058) / 6, a = 0.028 + q * g, z = L - a - g; rim(x0 + 0.004, x0 + 0.013, a, z); rim(x1 - 0.013, x1 - 0.004, a, z); } for (let q = 0; q < 3; q++) { const g = (x1 - x0 - 0.026) / 3, a = x0 + 0.013 + q * g; rim(a, a + g, 0.028, L - 0.037); rim(a, a + g, L - 0.039, 0.03); }
            const fw = (at) => ({ o: add(A, scl(e, L * at)), u: [j ? -1 : 1, 0, 0], v: e, w: n0 }); poly('mark.' + j, [[-W * 0.41, 0.835 * L], [W * 0.41, 0.835 * L], [W * 0.41, 0.925 * L], [-W * 0.41, 0.925 * L]], 0.0008, kBlack); F.flatWords(m, 'mark.' + j, 'plastic', 'CAUTION', fw(0.88), L * 0.062, kB, { mid: true, d: t / 2 + 0.0016, wide: W * 0.74 }); F.flatWords(m, 'mark.' + j, 'plastic', 'WET FLOOR', fw(0.375), L * 0.06, kBlack, { mid: true, d: t / 2 + 0.0012, wide: W * 0.8 });
            const circ = (n) => Array.from({ length: n }, (_, q) => [Math.cos((q / n) * 2 * Math.PI), Math.sin((q / n) * 2 * Math.PI)]);
            const c = 0.565 * L, w = W * 0.33, T3 = (f) => [[-w * f, c - 0.36 * w * 1.73 * f], [w * f, c - 0.36 * w * 1.73 * f], [0, c + 0.64 * w * 1.73 * f]]; poly('mark.' + j, T3(1), 0.0008, kBlack); poly('mark.' + j + '.field', T3(0.76), 0.0014, kB);
            const b = 0.075 * w; poly('mark.' + j + '.bar', [[-b * 0.7, c - 0.02 * w], [b * 0.7, c - 0.02 * w], [b * 1.3, c + 0.56 * w], [-b * 1.3, c + 0.56 * w]], 0.002, kBlack); poly('mark.' + j + '.dot', circ(10).map(([a, q]) => [a * b * 1.3, c - 0.2 * w + q * b * 1.3]), 0.002, kBlack);
            // (the figure: head, back, arms, legs)
            const f0 = 0.2 * L, g = W * 0.3, limb = (l, h) => l.slice(1).forEach((q, i) => { const p = l[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / d) * h, na = ((q[0] - p[0]) / d) * h; poly('mark.' + j + '.man', [[p[0] * g + nx * g, f0 + (p[1] + na) * g], [p[0] * g - nx * g, f0 + (p[1] - na) * g], [q[0] * g - nx * g, f0 + (q[1] - na) * g], [q[0] * g + nx * g, f0 + (q[1] + na) * g]], 0.0008 + i * 0.0003, kBlack); }); poly('mark.' + j + '.head', circ(12).map(([a, q]) => [(-0.52 + a * 0.13) * g, f0 + (0.5 + q * 0.13) * g]), 0.0008, kBlack); limb([[-0.42, 0.34], [-0.02, 0.0]], 0.1); limb([[-0.05, 0.02], [0.34, 0.16], [0.68, 0.42]], 0.062); limb([[-0.04, 0.0], [0.3, -0.16], [0.7, -0.1]], 0.062); limb([[-0.36, 0.3], [-0.12, 0.5], [0.12, 0.42]], 0.045); limb([[-0.38, 0.28], [-0.62, 0.06], [-0.78, -0.16]], 0.045); poly('mark.' + j + '.floor', [[-0.95 * g, f0 - 0.3 * g], [0.95 * g, f0 - 0.3 * g], [0.95 * g, f0 - 0.25 * g], [-0.95 * g, f0 - 0.25 * g]], 0.0008, kBlack);
          }
        });
        meta = { mount: 'floor', clearance: { front: 0.3, back: 0.3, side: 0 } };
        break;
      }
      case 'highchair': {
        // four splayed legs on feet, rungs, a seat, a slanted back on two posts, arms, a tray
        const plastic = s.chair === 'plastic', kF = plastic ? kC : kWood, mF = plastic ? 'chrome' : 'maple';
        const kS = plastic ? lin(pick([0xf2f0ea, 0xe8742a, 0x6ab0d8, 0x8ac07a], R)) : kWood, mS = plastic ? 'plastic' : 'maple';
        const zs = 0.58, rl = 0.016;
        const bot = [[x0 + 0.03, yf + 0.03], [x1 - 0.03, yf + 0.03], [x1 - 0.03, yb - 0.03], [x0 + 0.03, yb - 0.03]];
        const top = [[-0.15, -0.1], [0.15, -0.1], [0.15, 0.14], [-0.15, 0.14]];
        const legAt = (i, z) => { const f = (z - 0.015) / (zs - 0.015 + 0.0 - 0.015); return [bot[i][0] + (top[i][0] - bot[i][0]) * f, bot[i][1] + (top[i][1] - bot[i][1]) * f, z]; };
        if (!hi) box('seat', mS, -0.17, 0.17, -0.12, 0.16, zs - 0.03, zs, 0, kS);
        for (let i = 0; i < 4; i++) {
          lathe('leg.' + i + '.foot', 'rubber', [bot[i][0], bot[i][1], 0], Z, hi ? [[0, 0.018], [0.004, 0.021], [0.02, 0.021], [0.026, 0.018]] : [[0, 0.02], [0.025, 0.018]], N(16, 4), kRub);
          const a = [bot[i][0], bot[i][1], 0.015], b = [top[i][0], top[i][1], zs - 0.015], u = unit(sub(b, a)), L = Math.hypot(...sub(b, a)); if (!hi) rod('leg.' + i, mF, a, b, rl, kF, { n: 5 }); else lathe('leg.' + i, mF, a, u, plastic ? [[0, 0.0145], [L, 0.0145]] : eased([[0, 0.0125], [L * 0.2, 0.0155], [L * 0.24, 0.0185], [L * 0.28, 0.0155], [L * 0.6, 0.0195], [L * 0.8, 0.0175], [L * 0.84, 0.0205], [L * 0.88, 0.0165], [L, 0.0165]], 3), 16, kF);
        }
        // (the leg's line from (bot, 0.015) to (top, zs - 0.015))
        const at = (i, z) => { const f = (z - 0.015) / (zs - 0.03); return [bot[i][0] + (top[i][0] - bot[i][0]) * f, bot[i][1] + (top[i][1] - bot[i][1]) * f, z]; };
        void legAt;
        if (hi) {
          rod('rung.0', mF, at(0, 0.18), at(3, 0.18), 0.011, kF, { n: 8 });
          rod('rung.1', mF, at(1, 0.18), at(2, 0.18), 0.011, kF, { n: 8 });
          rod('rung.2', mF, at(0, 0.3), at(1, 0.3), 0.012, kF, { n: 10 }); if (!plastic) { rod('rung.2', mF, at(3, 0.3), at(2, 0.3), 0.011, kF, { n: 10 }); box('rung.2', mF, at(0, 0.24)[0] + 0.012, at(1, 0.24)[0] - 0.012, at(0, 0.24)[1] - 0.034, at(0, 0.24)[1] + 0.012, 0.232, 0.248, 0.005, kF); }
          const zb = H - 0.02;
          if (plastic) {
            // (one molded shell, seat and back in a piece, its sides turned up; a padded cover; tubes that make the arms)
            const S = flow([[0, -0.13, zs - 0.026], [0, -0.115, zs - 0.004], [0, -0.03, zs - 0.012], [0, 0.07, zs - 0.012], [0, 0.128, zs + 0.012], [0, 0.152, zs + 0.09], [0, 0.17, zs + 0.2], [0, 0.192, zb]], 5), at2 = (v) => { const g = v * (S.length - 1), i = Math.min(S.length - 2, Math.floor(g)), f = g - i; return lerp(S[i], S[i + 1], f); }, shell = (hw, off, a0, a1) => (u, v0) => { const v = a0 + (a1 - a0) * v0, p = at2(v), q = at2(Math.min(1, v + 0.02)), o = at2(Math.max(0, v - 0.02)), t = unit(sub(q, o)), nr = [0, -t[2], t[1]], e = u * 2 - 1, end = v0 > 0.9 ? 1 - 0.2 * ((v0 - 0.9) / 0.1) ** 2 : v0 < 0.06 ? 0.94 + v0 : 1, up = off + 0.042 * Math.pow(Math.abs(e), 5) * Math.min(1, v * 6); return [e * hw * end, p[1] + nr[1] * up, p[2] + nr[2] * up]; };
            F.sheet(m, true, 'seat', mS, shell(0.165, 0, 0, 1), kS, { nu: 16, nv: 30, t: 0.008 }); const kP = lin(pick([0x3a3e44, 0xe8e0cc, 0x2a6a7a], R)); F.sheet(m, true, 'seat.pad', 'vinyl', (u, v) => { const b = 0.012 * Math.pow(Math.sin(u * Math.PI) * Math.sin(v * Math.PI), 0.4) * (0.72 + 0.28 * Math.abs(Math.sin(v * Math.PI * 5))); return shell(0.128, 0.005 + b, 0.07, 0.86)(u, v); }, kP, { nu: 12, nv: 24, t: 0.004 });
            box('seat', mF, -0.15, 0.15, -0.105, -0.085, zs - 0.032, zs - 0.012, 0.004, kF); box('seat', mF, -0.15, 0.15, 0.125, 0.145, zs - 0.032, zs - 0.0045, 0.004, kF);
            for (const sx of [-1, 1]) { const x = sx * 0.168; box('arm.' + (sx > 0 ? 1 : 0), 'rubber', x - 0.0135, x + 0.0135, -0.05, 0.09, 0.722, 0.75, 0.011, kP); } { const side9 = (sx) => { const x = sx * 0.168; return [[sx * 0.15, -0.095, zs - 0.024], [x, -0.115, zs + 0.03], [x, -0.14, 0.69], [x, -0.115, 0.73], [x, -0.05, 0.734], [x, 0.1, 0.734], [x, 0.16, 0.742], [x, 0.198, 0.79], [sx * 0.15, 0.2075, H - 0.06], [sx * 0.12, 0.2085, H - 0.035]]; }; bent('arm.0', mF, flow([...side9(-1), [-0.06, 0.2085, H - 0.027], [0.06, 0.2085, H - 0.027], ...side9(1).reverse()], 4), 0.0095, kF, 10, null, X); } for (const x of [-0.08, 0.08]) lathe('back', 'chrome', [x, 0.1845, zb - 0.012], Y, [[0, 0.007], [0.018, 0.007]], 10, kC);
          } else {
            // (a dished seat, turned spindles under a bent top rail, arms on turned posts)
            F.sheet(m, true, 'seat', mS, (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2, w = 1 - 0.06 * y * y * y * y; return [x * 0.172 * w, 0.02 + y * 0.142 * (1 - 0.05 * x * x * x * x), zs - 0.0155 - 0.0085 * Math.max(0, 1 - x * x * 1.3) * Math.max(0, 1 - (y - 0.15) ** 2 * 1.4)]; }, kS, { nu: 14, nv: 12, t: 0.026 });
            const pz = zs - 0.02, rail = (t) => [t * 0.166, 0.213 + 0.018 * (1 - t * t), H - 0.05]; m.as('back', mS, () => K.sweepPath(m, Array.from({ length: 13 }, (_, i) => rail(i / 6 - 1)), [[-0.009, -0.034], [0.009, -0.034], [0.0105, 0], [0.008, 0.034], [0.003, 0.038], [-0.003, 0.038], [-0.008, 0.034], [-0.0105, 0]].map(([a, b]) => [a, b]), kS, Y, {}), { joint: true });
            for (let i = 0; i < 6; i++) { const t = i / 2.5 - 1, a = [t * 0.142, 0.14, pz], b0 = rail(t * 0.9), b = [b0[0], b0[1], b0[2] - 0.022], L = Math.hypot(...sub(b, a)), o9 = i === 0 || i === 5; lathe('back.post.' + i, mF, a, unit(sub(b, a)), eased(o9 ? [[0, 0.0095], [L * 0.3, 0.014], [L * 0.36, 0.0165], [L * 0.42, 0.013], [L, 0.0105]] : [[0, 0.006], [L * 0.4, 0.0092], [L * 0.6, 0.0085], [L, 0.0055]], 3), 12, kF); }
            for (const sx of [-1, 1]) { const x = sx * 0.158, nm = 'arm.' + (sx > 0 ? 1 : 0); lathe('arm.post.' + (sx > 0 ? 1 : 0), mF, [x * 0.97, -0.1, zs - 0.02], Z, eased([[0, 0.01], [0.04, 0.0125], [0.06, 0.017], [0.075, 0.0115], [0.12, 0.0145], [0.165, 0.0105]], 3), 14, kF); m.as(nm, mS, () => K.sweepPath(m, flow([[x, -0.148, 0.727], [x, -0.12, 0.732], [x, 0.0, 0.733], [x * 0.99, 0.12, 0.734], [x * 0.965, 0.185, 0.736]], 4), [[-0.02, -0.005], [-0.014, -0.0095], [0.014, -0.0095], [0.02, -0.005], [0.02, 0.005], [0.014, 0.0095], [-0.014, 0.0095], [-0.02, 0.005]], kS, X, { scale: (q, n) => (q === 0 ? 0.72 : q === 1 ? 0.92 : q === n - 1 ? 0.8 : 1) }), { joint: true }); }
          }
          // (the strap that goes between the legs and round the waist, a buckle on it)
          const kW9 = lin(0x2a2c30), zw = zs + (plastic ? 0.012 : -0.0035); F.sheet(m, true, 'strap', 'fabric', (u, v) => { const t = v * 2 - 1; return [t * 0.15, -0.035 + 0.035 * t * t + (u - 0.5) * 0.004, zw + 0.032 + 0.02 * t * t + (u - 0.5) * 0.022]; }, kW9, { nu: 3, nv: 16, t: 0.0022 }); F.sheet(m, true, 'strap', 'fabric', (u, v) => [(u - 0.5) * 0.024, -0.105 + 0.07 * v, zw - 0.004 + 0.036 * Math.pow(v, 1.4)], kW9, { nu: 3, nv: 10, t: 0.0022 }); box('strap', 'plastic', -0.019, 0.019, -0.043, -0.031, zw + 0.019, zw + 0.046, 0.003, kDark); box('strap', 'plastic', -0.009, 0.009, -0.0455, -0.042, zw + 0.026, zw + 0.039, 0.001, lin(0xc83a32));
          // (the tray: a rolled rim, a place for a cup, the two clips that hold it to the arms)
          const kT = plastic ? kS : kWhite; F.tub(m, 'tray', 'plastic', 0, -0.18, [[0.7435, 0, 0], [0.7435, 0.188, 0.09], [0.747, 0.196, 0.098], [0.766, 0.2, 0.102], [0.7725, 0.199, 0.101], [0.774, 0.195, 0.097], [0.7715, 0.191, 0.093], [0.7565, 0.186, 0.088], [0.7535, 0.18, 0.082], [0.753, 0, 0]], 44, kT, { e: 5 }); m.as('tray', 'plastic', () => K.torus(m, [0.125, -0.2, 0.7532], Z, 0.036, 0.0032, 28, 7, kT), { joint: true }); for (const sx of [-1, 1]) box('tray', 'plastic', sx * 0.162 - 0.017, sx * 0.162 + 0.017, -0.13, -0.095, 0.7185, 0.7455, 0.004, kDark);
        } else {
          tslab('back', mS, -0.15, 0.15, [0, 0.15, zs + 0.09], [0, 0.2, H - 0.01], 0.02, kS);
          for (const sx of [-1, 1]) { rod('arm.post.' + (sx > 0 ? 1 : 0), mF, [sx * 0.155, -0.1, zs - 0.01], [sx * 0.155, -0.1, 0.725], 0.012, kF, { n: 4 }); box('arm.' + (sx > 0 ? 1 : 0), mS, sx > 0 ? 0.135 : -0.175, sx > 0 ? 0.175 : -0.135, -0.14, 0.17, 0.72, 0.745, 0, kS); }
          box('tray', 'plastic', -0.2, 0.2, -0.28, -0.08, 0.7435, 0.772, 0, plastic ? kS : kWhite);
        }
        meta = { mount: 'floor', clearance: { front: 0.5, back: 0.1, side: 0.1 } };
        break;
      }
      case 'gumball': {
        // a cast base, a post, the machine's body, a glass globe of gumballs, its cap, the coin mech
        const kM = kAcc, kB = kIron, rb = Math.min(W, D) / 2 - 0.005, Rg = 0.13, zt = H - 0.48;
        lathe('base', 'iron', [0, 0, 0], Z, hi ? eased([[0, rb - 0.004], [0.005, rb], [0.016, rb], [0.021, rb * 0.9], [0.03, rb * 0.86], [0.036, rb * 0.62], [0.05, rb * 0.42], [0.07, 0.036], [0.085, 0.03]], 3) : [[0, rb], [0.02, rb], [0.04, rb * 0.6], [0.06, 0.05]], N(40, 8), kB);
        if (!hi) rod('post', 'iron', [0, 0, 0.05], [0, 0, zt + 0.012], 0.025, kB, { n: 6 }); else { lathe('post', 'iron', [0, 0, 0.078], Z, eased([[0, 0.028], [0.02, 0.033], [0.035, 0.024], [0.1, 0.022], [0.2, 0.0215], [zt * 0.45, 0.022], [zt * 0.45 + 0.02, 0.031], [zt * 0.45 + 0.04, 0.022], [zt - 0.24, 0.0215], [zt - 0.14, 0.024], [zt - 0.115, 0.036], [zt - 0.09, 0.044], [zt - 0.0665, 0.05]], 3), 22, kB); }
        lathe('body', hi ? 'gloss' : 'powder', [0, 0, zt], Z, hi ? eased([[0, 0.055], [0.004, 0.098], [0.012, 0.118], [0.024, 0.12], [0.03, 0.112], [0.036, 0.11], [0.09, 0.108], [0.15, 0.106], [0.156, 0.114], [0.17, 0.116], [0.176, 0.106], [0.19, 0.092], [0.2, 0.086]], 3) : [[0, 0.06], [0.02, 0.12], [0.16, 0.12], [0.2, 0.1]], N(40, 8), kM); if (hi) for (let q = 0; q < 20; q++) { const a = -Math.PI / 2 + 0.62 + (q * (2 * Math.PI - 1.24)) / 19; bent('body', 'gloss', [[Math.cos(a) * 0.1085, Math.sin(a) * 0.1085, zt + 0.042], [Math.cos(a) * 0.1078, Math.sin(a) * 0.1078, zt + 0.05], [Math.cos(a) * 0.1055, Math.sin(a) * 0.1055, zt + 0.138], [Math.cos(a) * 0.1055, Math.sin(a) * 0.1055, zt + 0.146]], 0.0068, kM, 8, (e) => (e % 3 ? 1 : 0.4), X); }
        const zg = zt + 0.2 + Rg * Math.sin(60 * D2R) - 0.003;
        ball('globe', 'glass', [0, 0, zg], Rg, lin(0xe0ecf0), { a0: -60, a1: 75, n: N(40, 12), np: 16, as: { solid: false } });
        if (hi) {
          // the fill: a cap of the globe's inside, its top flat, balls on it
          const Ri = Rg - 0.004, prof = [], s0 = Math.sin(-60 * D2R);
          for (let i = 0; i <= 6; i++) { const a = (-60 + (80 * i) / 6) * D2R; prof.push([(Math.sin(a) - s0) * Ri, Ri * Math.cos(a)]); }
          const LG = F.loose(m), zz9 = zg + s0 * Ri; LG.heap('gum', 0, 0, zz9, prof.concat([[prof[6][0] + 0.004, prof[6][1] * 0.6], [prof[6][0] + 0.006, 0.001]]), 'candy', 0, { rep: 4 });
          const zf = zg + Math.sin(20 * D2R) * Ri, rf = Ri * Math.cos(20 * D2R) - 0.014;
          const GUM = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a, 0xf2f0ea, 0xe8742a, 0x8a4ab8];
          void GUM; for (let i = 0; i < 26; i++) { const a = i * 2.4, rr = (rf + 0.004) * Math.sqrt((i + 0.5) / 26); LG.piece('gum', [Math.cos(a) * rr, Math.sin(a) * rr, zf + 0.004 * (1 - rr / rf)], 'candy', 0, i, 0.0215, undefined, 9); }
          // (the mechanism: a plate on the body, a slot over a wing handle to turn, the price, a little door that swings)
          m.as('globe', 'chrome', () => K.torus(m, [0, 0, zt + 0.199], Z, 0.0745, 0.006, 36, 8, kC), { joint: true }); box('coin', 'chrome', -0.043, 0.043, -0.123, -0.095, zt + 0.052, zt + 0.15, 0.007, kC); lathe('coin.knob', 'chrome', [0, -0.1225, zt + 0.094], [0, -1, 0], eased([[0, 0.03], [0.003, 0.0305], [0.006, 0.026], [0.011, 0.024], [0.013, 0.012], [0.02, 0.011]], 2), 28, kC); m.as('coin.knob', 'chrome', () => K.rbox(m, [0, -0.1445, zt + 0.094], unit([1, 0, 0.45]), 0.0235, Y, 0.0055, unit([-0.45, 0, 1]), 0.0065, 0.0045, kC), { joint: true }); box('coin', 'rubber', -0.0135, 0.0135, -0.1238, -0.1222, zt + 0.1345, zt + 0.1375, 0, kBlack, SHARP); F.flatWords(m, 'coin', 'gloss', F.JP ? '100' : '25', { o: [0.0295, -0.1231, zt + 0.1355], u: X, v: Z, w: [0, -1, 0] }, 0.009, lin(0xb8322a), { mid: true, d: 0.0003 });
          box('coin.chute', 'chrome', -0.032, 0.032, -0.132, -0.1, zt + 0.004, zt + 0.047, 0.006, kC); box('coin.chute', 'gloss', -0.024, 0.024, -0.1385, -0.131, zt + 0.009, zt + 0.0405, 0.003, kM.map((v) => v * 0.8)); rod('coin.chute', 'chrome', [-0.028, -0.1335, zt + 0.0405], [0.028, -0.1335, zt + 0.0405], 0.003, kC, { n: 8 }); box('coin.chute', 'chrome', -0.009, 0.009, -0.1435, -0.1375, zt + 0.0095, zt + 0.0145, 0.002, kC);
        }
        const z9 = zg + Rg * Math.sin(75 * D2R) - 0.006, h9 = H - z9; if (!hi) lathe('cap', 'powder', [0, 0, z9], Z, [[0, 0.05], [0.04, 0.045], [h9, 0.02]], 8, kM); else { lathe('cap', 'gloss', [0, 0, z9], Z, eased([[0, 0.044], [0.003, 0.054], [0.01, 0.055], [0.015, 0.048], [h9 * 0.5, 0.042], [h9 * 0.8, 0.026], [h9 * 0.9, 0.016]], 3), 32, kM); lathe('cap', 'chrome', [0, 0, z9 + h9 * 0.88], Z, [[0, 0.013], [h9 * 0.05, 0.0145], [h9 * 0.09, 0.0125], [h9 * 0.12, 0.007]], 18, kC); }
        meta = { mount: 'floor', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
      case 'watercooler': {
        // a cabinet with a recessed front, two taps over a drip tray, a collar on top, the bottle
        // upside down in it, water in the bottle
        const zc = H - 0.5, kCab = lin(pick([0xf2f0ea, 0xd8dadc, 0x6a6e72], R));
        if (!hi) { box('cabinet', 'powder', x0, x1, yf, yb, 0, zc, 0, kCab); box('tray', 'plastic', x0 + 0.04, x1 - 0.04, yf - 0.05, yf + 0.01, zc - 0.32, zc - 0.29, 0, kDark); box('recess', 'plastic', x0 + 0.05, x1 - 0.05, yf - 0.003, yf + 0.006, zc - 0.29, zc - 0.09, 0, kDark); }
        else {
          // (a cabinet with a real hollow in its front, a door below it, taps you push, a tray with a grid)
          const za = zc - 0.31, zb = zc - 0.085, e = 0.034, yr = yf + 0.105, xi = W / 2 - e, kS = kCab.map((v) => v * 0.55); box('cabinet', 'powder', x0, x1, yf, yb, 0.016, za, 0.016, kCab); box('cabinet', 'powder', x0, x1, yf, yb, zb, zc, 0.016, kCab); for (const g of [-1, 1]) box('cabinet', 'powder', g < 0 ? x0 : xi, g < 0 ? -xi : x1, yf + 0.001, yb, za - 0.02, zb + 0.02, 0.0155, kCab); box('cabinet', 'powder', -xi - 0.01, xi + 0.01, yr + 0.004, yb - 0.001, za - 0.02, zb + 0.02, 0.002, kCab); for (const [x, y, i] of T.corners(x0 + 0.035, x1 - 0.035, yf + 0.035, yb - 0.035)) lathe('cabinet.foot.' + i, 'rubber', [x, y, 0], Z, [[0, 0.013], [0.0175, 0.016]], 12, kDark);
          box('recess', 'plastic', -xi - 0.002, xi + 0.002, yr, yr + 0.006, za - 0.002, zb + 0.002, 0, kS, SHARP); for (const g of [-1, 1]) box('recess', 'plastic', g < 0 ? -xi - 0.001 : xi - 0.004, g < 0 ? -xi + 0.004 : xi + 0.001, yf + 0.018, yr + 0.003, za - 0.001, zb + 0.001, 0.0015, kS); box('recess', 'plastic', -xi, xi, yf + 0.01, yr + 0.002, zb - 0.008, zb + 0.002, 0.0015, kS);
          for (const [g, c] of [[-1, 0x2f5fa8], [1, 0xc83a32]]) { const x = g * xi * 0.45, nm = 'tap.' + (g > 0 ? 1 : 0), zt = zb - 0.042, k = lin(c); box(nm, 'plastic', x - 0.017, x + 0.017, yr - 0.044, yr + 0.002, zt - 0.016, zt + 0.018, 0.006, kWhite); lathe(nm, 'plastic', [x, yr - 0.032, zt - 0.046], Z, [[0, 0.0055], [0.002, 0.0072], [0.022, 0.0085], [0.032, 0.0115]], 16, kWhite); box(nm, 'plastic', x - 0.013, x + 0.013, yr - 0.055, yr - 0.043, zt - 0.04, zt + 0.013, 0.004, k); lathe(nm, 'lamp', [x, yf - 0.0002, zb + 0.032], [0, -1, 0], [[0, 0.0042], [0.0016, 0.0038]], 12, lin(g > 0 ? 0xf06a4a : 0x5ab0f0)); box(nm, 'plastic', x - 0.016, x + 0.016, yf - 0.0012, yf + 0.0008, zb + 0.048, zb + 0.053, 0, k, SHARP); }
          box('tray', 'plastic', -xi + 0.004, xi - 0.004, yf - 0.045, yr - 0.004, za - 0.002, za + 0.012, 0.004, kDark); for (const [a, b, c, d] of [[-xi + 0.004, xi - 0.004, yf - 0.045, yf - 0.039], [-xi + 0.004, -xi + 0.01, yf - 0.0395, yr - 0.005], [xi - 0.01, xi - 0.004, yf - 0.0395, yr - 0.005]]) box('tray', 'plastic', a, b, c, d, za + 0.01, za + 0.021, 0.002, kDark); for (let q = 0; q < 9; q++) { const x = -xi + 0.0185 + (q * (2 * xi - 0.037)) / 8; box('tray', 'chrome', x - 0.0025, x + 0.0025, yf - 0.0385, yr - 0.006, za + 0.0115, za + 0.0165, 0, kC, SHARP); } box('tray', 'plastic', -xi + 0.02, xi - 0.02, yf - 0.03, yf + 0.002, za - 0.022, za, 0.006, kDark);
          box('cabinet.door', 'powder', x0 + 0.018, x1 - 0.018, yf - 0.006, yf + 0.002, 0.055, za - 0.04, 0.0045, kCab.map((v) => Math.min(1, v * 1.06))); box('cabinet.door', 'plastic', x1 - 0.044, x1 - 0.032, yf - 0.017, yf - 0.005, za - 0.2, za - 0.09, 0.004, kDark); for (let q = 0; q < 5; q++) box('cabinet.door', 'plastic', -0.07, 0.07, yf - 0.0068, yf - 0.0055, 0.08 + q * 0.012, 0.0845 + q * 0.012, 0, kBlack, SHARP); for (let q = 0; q < 9; q++) box('cabinet', 'plastic', x0 + 0.05, x1 - 0.05, yb - 0.0014, yb + 0.0006, 0.12 + q * 0.018, 0.127 + q * 0.018, 0, kBlack, SHARP);
          lathe('collar', 'plastic', [0, 0, zc - 0.004], Z, eased([[0, 0.1], [0.006, 0.102], [0.018, 0.092], [0.034, 0.066], [0.038, 0.05], [0.036, 0.034]], 2), 32, kCab);
        }
        const Lb = H - zc - 0.02, kG = lin(0xbcd8ec);
        lathe('bottle', 'glass', [0, 0, hi ? zc + 0.02 : zc - 0.005], Z, hi ? [[0, 0.03], [0.05, 0.03], [0.09, 0.11], [0.12, 0.135], [Lb * 0.45, 0.135], [Lb * 0.48, 0.128], [Lb * 0.52, 0.135], [Lb * 0.7, 0.135], [Lb * 0.73, 0.128], [Lb * 0.77, 0.135], [Lb - 0.03, 0.13], [Lb - 0.008, 0.115], [Lb, 0.095]] : [[0, 0.135], [Lb + 0.025, 0.135]], N(36, 8), kG, { as: { solid: false } }); if (hi) { m.as('bottle', 'plastic', () => K.torus(m, [0, 0, zc + 0.036], Z, 0.034, 0.005, 24, 7, lin(0x2f5fa8)), { joint: true }); F.skin(m, 'bottle.label', 'paper', 10, 2, (u, v) => { const a = -Math.PI / 2 + (u - 0.5) * 1.5; return [Math.cos(a) * 0.1362, Math.sin(a) * 0.1362, zc + 0.02 + Lb * (0.56 + 0.12 * v)]; }, (u, v) => (v < 0.5 ? lin(0x2f6fb8) : lin(0xf2f6f8)), { flip: false }); for (let q = 0; q < 7; q++) ball('bottle.water', 'glass', [0.05 * Math.cos(q * 2.4), 0.05 * Math.sin(q * 2.4), zc + 0.17 + q * 0.02], 0.004 + 0.0015 * (q % 3), lin(0xe8f4fa), { n: 8, np: 4 }); }
        if (hi) lathe('bottle.water', 'glass', [0, 0, zc + 0.02 + 0.125], Z, [[0, 0.134], [Lb * 0.45 - 0.125, 0.134], [Lb * 0.45 - 0.12, 0.127], [Lb * 0.52 - 0.125, 0.127], [Lb * 0.52 - 0.12, 0.134], [Lb * 0.7, 0.134]], 36, lin(0x8ab8e0), { as: { solid: false } });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
        break;
      }
      case 'woodstove': {
        // cast iron: four legs, the firebox, a top plate, the door with its window on the fire, an
        // ash lip, cast side panels, the flue straight up with a damper
        const zb = 0.16, zt = 0.8, kI = lin(pick([0x46484a, 0x3e4246, 0x5a4238, 0x40584a], R));
        if (!hi) {
          for (const [x, y, i] of T.corners(x0 + 0.06, x1 - 0.06, yf + 0.1, yb - 0.08)) lathe('leg.' + i, 'iron', [x, y, 0], Z, [[0, 0.03], [zb + 0.012, 0.028]], 4, kI);
          box('body', 'iron', x0 + 0.02, x1 - 0.02, yf + 0.04, yb - 0.02, zb, zt, 0, kI); box('top', 'iron', x0, x1, yf + 0.02, yb, zt, zt + 0.025, 0, kI); box('door', 'iron', -W * 0.3, W * 0.3, yf + 0.02, yf + 0.045, 0.27, 0.68, 0, kI); box('fire', 'lamp', -W * 0.3 + 0.05, W * 0.3 - 0.05, yf + 0.016, yf + 0.022, 0.37, 0.61, 0, lin(0xd8641e)); box('ash', 'iron', -W * 0.34, W * 0.34, yf, yf + 0.05, 0.2, 0.24, 0, kI); box('door.handle', 'iron', W * 0.3 - 0.05, W * 0.3 - 0.02, yf - 0.03, yf + 0.025, 0.42, 0.54, 0, kI, SHARP);
        } else {
          const kP = kI.map((v) => v * 1.35), ya = yf + 0.04, yz = yb - 0.02, xa = x0 + 0.02, xb = x1 - 0.02, ow = W * 0.3 - 0.045, oz0 = 0.345, oz1 = 0.63, dq = 0.016;
          // (bowed legs with a foot, a hollow firebox lined with brick)
          for (const [x, y, i] of T.corners(x0 + 0.075, x1 - 0.075, yf + 0.115, yb - 0.095)) { const g = Math.sign(x), h = Math.sign(y); bent('leg.' + i, 'iron', flow([[x - g * 0.004, y - h * 0.004, zb + 0.005], [x + g * 0.012, y + h * 0.012, zb - 0.02], [x + g * 0.016, y + h * 0.016, zb - 0.06], [x + g * 0.004, y + h * 0.004, 0.045], [x + g * 0.012, y + h * 0.012, 0.016]], 4), 0.0225, kI, 12, (q, n) => 1.25 - (0.65 * q) / (n - 1), X); lathe('leg.' + i, 'iron', [x + g * 0.013, y + h * 0.013, 0], Z, [[0, 0.021], [0.004, 0.026], [0.012, 0.026], [0.022, 0.014]], 16, kI); }
          box('body', 'iron', xa, xa + 0.04, ya, yz, zb, zt, 0.012, kI); box('body', 'iron', xb - 0.04, xb, ya, yz, zb, zt, 0.012, kI); box('body', 'iron', xa + 0.02, xb - 0.02, ya + 0.0006, yz - 0.0006, zb + 0.0006, oz0 - 0.03, 0.002, kI); box('body', 'iron', xa + 0.02, xb - 0.02, ya + 0.0006, yz - 0.0006, oz1 + 0.03, zt - 0.0006, 0.002, kI); box('body', 'iron', xa + 0.02, xb - 0.02, yz - 0.04, yz - 0.0008, oz0 - 0.05, oz1 + 0.05, 0.002, kI); for (const g of [-1, 1]) box('body', 'iron', g < 0 ? xa + 0.02 : ow - 0.004, g < 0 ? -ow + 0.004 : xb - 0.02, ya + 0.0008, ya + 0.03, oz0 - 0.04, oz1 + 0.04, 0.002, kI);
          const bx = xb - 0.04, by = yz - 0.04, kBr = [0x4a3428, 0x3e2c22, 0x54392a].map((v) => lin(v)); for (let q = 0; q < 5; q++) { const z = oz0 - 0.031 + q * 0.0715, c = 4, o = q % 2 ? 0.5 : 0; for (let e = -1; e < c; e++) { const w = (2 * bx) / c, a = Math.max(-bx, -bx + (e + o) * w + 0.0025), b = Math.min(bx, -bx + (e + 1 + o) * w - 0.0025); if (b - a > 0.02) box('body.brick', 'brick', a, b, by - 0.018, by + 0.002, z, z + 0.067, 0.0025, kBr[(q * 2 + e + 3) % 3]); } }
          // (a grate, two logs with their ends lit and one across them, coals, flames)
          for (let q = 0; q < 9; q++) box('fire.grate', 'iron', -0.13 + q * 0.0325 - 0.004, -0.13 + q * 0.0325 + 0.004, ya + 0.07, by - 0.03, oz0 - 0.031, oz0 - 0.004, 0, kBlack, SHARP);
          const ym = (ya + by) / 2, zl = oz0 + 0.028, log = (a, b, rr, q) => { const u = unit(sub(b, a)), L = Math.hypot(...sub(b, a)), e1 = unit(cross(u, Z)), e2 = cross(e1, u); F.skin(m, 'fire.log', 'oak', 12, 14, (p, v) => { const t = v * 2 * Math.PI, w = rr * (1 + 0.07 * Math.sin(t * 3 + p * 5 + q) + 0.05 * Math.sin(t * 5 - p * 9) + 0.04 * Math.sin(p * 17 + q)); return add(add(a, scl(u, p * L)), add(scl(e1, Math.cos(t) * w), scl(e2, Math.sin(t) * w))); }, (p, v) => { const c = Math.sin(p * 13 + v * 21 + q) + Math.sin(v * 37 - p * 6); return c > 1.05 ? lin(0xd84a10) : lin(c > 0 ? 0x2c211a : 0x1a1512); }, { wrap: true, flip: true, as: { solid: false } }); for (const [p, w] of [[a, scl(u, -1)], [b, u]]) lathe('fire.log', 'oak', add(p, scl(w, -0.006)), w, [[0, rr * 0.94], [0.0065, rr * 0.93], [0.0075, rr * 0.3]], 14, lin(0x6a4a30)); };
          log([-0.15, ym - 0.045, zl], [0.14, ym - 0.03, zl + 0.004], 0.031, 1); log([-0.13, ym + 0.05, zl + 0.004], [0.155, ym + 0.04, zl], 0.034, 4); log([-0.1, ym - 0.05, zl + 0.052], [0.08, ym + 0.055, zl + 0.062], 0.027, 7);
          const LG = F.rng((s.colors.seed | 0) + 3); for (let q = 0; q < 26; q++) { const e = 0.009 + 0.007 * LG(), x = (LG() - 0.5) * 0.3, y = ym + (LG() - 0.5) * 0.15; lathe('fire.grate', LG() < 0.6 ? 'lamp' : 'iron', [x, y, oz0 - 0.0085], unit([LG() - 0.5, LG() - 0.5, 2]), [[0, e], [e * 0.7, e * 0.9], [e * 1.1, e * 0.4]], 6, lin([0xf0601a, 0xc83a10, 0x3a2a24][q % 3])); }
          for (let q = 0; q < 9; q++) { const x = -0.115 + q * 0.029, h9 = (0.13 + 0.08 * LG()) * (1 - Math.abs(q - 4) * 0.09), y = ym - 0.035 + 0.07 * LG(), ph = LG() * 6, w9 = 0.021 + 0.01 * LG(); F.sheet(m, true, 'fire', 'lamp', (u, v) => { const w = w9 * (v < 0.3 ? 0.24 + 0.76 * Math.sin((v / 0.3) * Math.PI / 2) : Math.max(0.07, 1 - ((v - 0.3) / 0.7) ** 1.25)); return [x + 0.014 * Math.sin(v * 5 + ph) * v + (u - 0.5) * 2 * w, y + 0.012 * Math.cos(v * 4 + ph) + 0.4 * w * (u - 0.5) * (q % 2 ? 1 : -1), oz0 + 0.02 + v * (h9 + 0.03)]; }, lin(0xf08a20), { nu: 6, nv: 18, t: 0.002, paint: (i, j) => { const e = Math.min(1, Math.max(0, j / 17 + 0.22 * Math.abs(i - 2.5) / 2.5 - 0.12, 0.5 - j * 0.17)), C9 = [[1, 0.78, 0.3], [1, 0.52, 0.09], [0.95, 0.24, 0.025], [0.62, 0.07, 0.008]], g = e * 2.999, a = C9[Math.floor(g)], b = C9[Math.floor(g) + 1], f = g % 1; return a.map((v, q) => v + (b[q] - v) * f); } }); }
          // (the top: a rolled edge, two round lids with their notches, a rail in front)
          box('top', 'iron', x0, x1, yf + 0.02, yb, zt, zt + 0.025, 0.0105, kI); for (const g of [-1, 1]) { const x = g * W * 0.235, y = yf + 0.175; lathe('top', 'iron', [x, y, zt + 0.0245], Z, [[0, 0.088], [0.002, 0.087], [0.0021, 0.082], [0.0012, 0.0815], [0.0012, 0.079], [0.003, 0.078], [0.0034, 0.05], [0.0026, 0.048], [0.0034, 0.046], [0.0034, 0.004]], 32, kP); box('top', 'iron', x - 0.005, x + 0.005, y - 0.064, y - 0.05, zt + 0.0272, zt + 0.0288, 0, kBlack, SHARP); }
          bent('rail', 'brass', Array.from({ length: 11 }, (_, q) => [xa + 0.012 + ((xb - xa - 0.024) * q) / 10, yf + 0.0052, zt + 0.0125]), 0.005, kGold, 8); for (const x of [xa + 0.034, xb - 0.034]) bent('rail', 'brass', [[x, yf + 0.024, zt + 0.0125], [x, yf + 0.0056, zt + 0.0125]], 0.0036, kGold, 10); for (const [x, d] of [[xa + 0.0125, -1], [xb - 0.0125, 1]]) lathe('rail', 'brass', [x, yf + 0.0052, zt + 0.0125], [d, 0, 0], [[0, 0.0055], [0.002, 0.0074], [0.006, 0.0074], [0.0095, 0.004]], 12, kGold);
          // (the door: a molded frame round the glass, hinge pins, a spring handle that stays cool, the air wheel)
          const d0 = 0.27, d1 = 0.68, dx = W * 0.3, y0 = yf + 0.017, y1 = yf + 0.0415; for (const [a, b, c, d] of [[-dx, dx, d0, oz0 + 0.012], [-dx, dx, oz1 - 0.012, d1]]) box('door', 'iron', a, b, y0, y1, c, d, 0.008, kI); for (const g of [-1, 1]) box('door', 'iron', g < 0 ? -dx : ow - 0.014, g < 0 ? -ow + 0.014 : dx, y0, y1, d0, d1, 0.008, kI);
          const gx = ow - 0.012, g0 = oz0 + 0.01, g1 = oz1 - 0.01; m.as('door', 'iron', () => { const P = [], c9 = 0.03; for (const [cx, cz, a0] of [[gx - c9, g1 - c9, 0], [-gx + c9, g1 - c9, 1], [-gx + c9, g0 + c9, 2], [gx - c9, g0 + c9, 3]]) for (let q = 0; q <= 5; q++) { const a = (a0 + q / 5) * Math.PI / 2; P.push([cx + Math.cos(a) * (c9 + 0.004), y0 + 0.0015, cz + Math.sin(a) * (c9 + 0.004)]); } K.sweepPath(m, P, K.circle(0.0052, 8), kP, Y, { closed: true, miter: true }); }, { joint: true });
          box('window', 'glass', -gx - 0.004, gx + 0.004, yf + 0.0265, yf + 0.0305, g0 - 0.004, g1 + 0.004, 0, lin(0x6a5848), SHARP); for (const z of [d0 + 0.06, d1 - 0.06]) { lathe('door', 'iron', [-dx - 0.004, yf + 0.026, z - 0.024], Z, [[0, 0.0065], [0.004, 0.0095], [0.044, 0.0095], [0.048, 0.0065], [0.055, 0.0045]], 14, kI); box('door', 'iron', -dx - 0.026, -dx - 0.003, yf + 0.026, ya + 0.004, z - 0.016, z + 0.016, 0.002, kI); }
          const hx = dx - 0.022, hz = 0.485; bent('door.handle', 'iron', [[hx, y0 + 0.004, hz + 0.05], [hx, yf - 0.006, hz + 0.05], [hx, yf - 0.014, hz + 0.043], [hx, yf - 0.0165, hz + 0.03], [hx, yf - 0.0165, hz - 0.05]], 0.0055, kI, 10, null, X); for (let q = 0; q < 13; q++) m.as('door.handle', 'chrome', () => K.torus(m, [hx, yf - 0.0165, hz - 0.047 + q * 0.0062], unit([0.12, 0, 1]), 0.0092, 0.0025, 14, 6, kC), { joint: true }); lathe('door', 'iron', [hx, y0 + 0.001, hz + 0.05], [0, -1, 0], [[0, 0.0125], [0.004, 0.0125], [0.007, 0.0085]], 16, kI);
          lathe('door', 'iron', [0, y0 + 0.0005, 0.305], [0, -1, 0], [[0, 0.026], [0.005, 0.0255], [0.007, 0.022], [0.0071, 0.008], [0.013, 0.007], [0.0145, 0.004]], 28, kP); for (let q = 0; q < 6; q++) { const a = (q / 6) * 2 * Math.PI; lathe('door', 'rubber', [Math.cos(a) * 0.0155, y0 - 0.0064, 0.305 + Math.sin(a) * 0.0155], [0, -1, 0], [[0, 0.0038], [0.0008, 0.0038]], 9, kBlack); }
          // (the ash shelf, a lip on it; raised panels at the sides, a ring and leaves cast in each; the maker's plate)
          box('ash', 'iron', -W * 0.34, W * 0.34, yf, ya + 0.004, 0.214, 0.232, 0.006, kI); box('ash', 'iron', -W * 0.34, W * 0.34, yf, yf + 0.009, 0.2135, 0.243, 0.0035, kI); for (const g of [-1, 1]) bent('ash', 'iron', flow([[g * W * 0.27, ya + 0.003, 0.175], [g * W * 0.27, yf + 0.032, 0.183], [g * W * 0.27, yf + 0.018, 0.216]], 4), 0.006, kI, 8, null, X);
          for (const g of [-1, 1]) { const xs = g < 0 ? xa : xb, nm = 'panel.' + (g > 0 ? 1 : 0), A = [yf + 0.12, yb - 0.1, zb + 0.09, zt - 0.08], fx = (d) => [Math.min(xs - g * 0.002, xs + g * d), Math.max(xs - g * 0.002, xs + g * d)]; F.rim((a, b, c, d) => box(nm, 'iron', ...fx(0.008), a, b, c, d, 0.003, kP), ...A, 0.024); const cy = (A[0] + A[1]) / 2, cz = (A[2] + A[3]) / 2; for (const e of [0.05, 0.085]) m.as(nm, 'iron', () => K.torus(m, [xs + g * 0.0005, cy, cz], X, e, 0.0048, 32, 8, kP), { joint: true }); for (let q = 0; q < 8; q++) { const a = (q / 8) * 2 * Math.PI, p = (e) => [xs + g * 0.0005, cy + Math.cos(a) * e, cz + Math.sin(a) * e]; bent(nm, 'iron', [p(0.012), p(0.026), p(0.042)], 0.0062, kP, 8, (e) => [0.4, 1, 0.3][e], X); bent(nm, 'iron', [p(0.092), p(0.112), p(0.135)], 0.0068, kP, 8, (e) => [0.5, 1, 0.25][e], X); } }
        }
        const yF = yb - 0.15, zF = zt + 0.02, Lf = H - zF;
        if (!hi) lathe('flue', 'iron', [0, yF, zF], Z, [[0, 0.09], [Lf, 0.09]], 6, kI);
        else {
          // (a collar bolted down, lengths of pipe pushed one into the next, each crimped at its end, a seam up the back)
          lathe('flue', 'iron', [0, yF, zF], Z, eased([[0, 0.1], [0.008, 0.101], [0.016, 0.09], [0.05, 0.087], [0.055, 0.0765]], 2), 32, kI); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.78; lathe('flue', 'chrome', [Math.cos(a) * 0.0945, yF + Math.sin(a) * 0.0945, zF + 0.012], Z, [[0, 0.0058], [0.004, 0.0056], [0.0055, 0.003]], 6, kI.map((v) => v * 2)); }
          const n = Math.max(2, Math.round(Lf / 0.42)), l = (Lf - 0.045) / n; for (let q = 0; q < n; q++) { const z = zF + 0.045 + q * l; lathe('flue', 'iron', [0, yF, z], Z, [[0, 0.0755], ...(q ? [[0.003, 0.0785], [0.012, 0.0792], [0.016, 0.0765], [0.022, 0.079], [0.026, 0.0765]] : []), [l * 0.5, 0.0762], [l + (q < n - 1 ? 0.004 : 0), 0.0755]], 28, kI); if (q) for (let e = 0; e < 3; e++) { const a = e * 2.09 + 0.6; lathe('flue', 'chrome', [Math.cos(a) * 0.076, yF + Math.sin(a) * 0.076, z + 0.034], [Math.cos(a), Math.sin(a), 0], [[0, 0.0036], [0.0022, 0.003]], 8, kC); } }
          const zd = zF + 0.3, xd = -0.0765; bent('flue.damper', 'chrome', [[xd + 0.004, yF, zd], [xd - 0.028, yF, zd]], 0.0042, kC, 8, null, Z); for (let q = 0; q < 9; q++) m.as('flue.damper', 'chrome', () => K.torus(m, [xd - 0.03 - q * 0.0056, yF, zd], unit([1, 0, 0.1]), 0.0085, 0.0023, 12, 6, kC), { joint: true }); bent('flue.damper', 'chrome', [[xd - 0.027, yF, zd], [xd - 0.08, yF, zd]], 0.0062, kC, 8, null, Z);
        }
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0.3, side: 0.3 } };
        break;
      }
      case 'kerosene': {
        // two makes: a stove with an open front, its burner glowing before a bent mirror, a kettle on its steel top; or
        // the boxy heater that blows, its slats low in front and its panel on top
        const ket = s.kettle === 'kettle', hb = ket ? H - 0.195 : H, kB = lin(pick(ket ? [0xe8e0cc, 0xd8d0c0, 0x5a4a3a, 0x4a5a4a] : [0xf2f0ea, 0xe8e0cc, 0xd8d0c0, 0x8a8e92], R)), kT = ket ? lin(F.STEEL) : lin(0x6a6e72), kS = lin(F.STEEL);
        box('body.base', 'plastic', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0, 0.035, N(0.006, 0), kDark);
        if (!hi) { box('body', 'plastic', x0, x1, yf, yb, 0.03, hb - 0.025, 0, kB); box('top', ket ? 'stainless' : 'plastic', x0 + 0.005, x1 - 0.005, yf + 0.005, yb - 0.005, hb - 0.03, hb, 0, kT); box('grille', 'plastic', x0 + 0.05, x1 - 0.05, yf - 0.003, yf + 0.006, ket ? 0.13 : 0.07, ket ? hb - 0.075 : hb * 0.6, 0, ket ? lin(0xc86a2a) : kDark); if (ket) box('panel', 'plastic', (W / 2 - 0.042) * 0.72 - 0.024, (W / 2 - 0.042) * 0.72 + 0.024, yf - 0.022, yf + 0.004, 0.054, 0.1, 0, kBlack, SHARP); }
        else if (ket) {
          const mb = 'gloss', e = 0.042, za = 0.125, zb = hb - 0.07; box('body', mb, x0, x1, yf, yb, 0.03, za, 0.01, kB); box('body', mb, x0 + 0.002, x1 - 0.002, yf + 0.002, yb, zb, hb - 0.024, 0.008, kB); for (const g of [-1, 1]) box('body', mb, g < 0 ? x0 : x1 - e, g < 0 ? x0 + e : x1, yf + 0.004, yb, za - 0.012, zb + 0.012, 0.01, kB); box('body', mb, x0 + e - 0.01, x1 - e + 0.01, yb - 0.02, yb - 0.004, za - 0.01, zb + 0.01, 0.002, kB.map((v) => v * 0.8));
          box('top', 'stainless', x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, hb - 0.026, hb, 0.007, kT); m.as('top', 'stainless', () => K.torus(m, [0, 0, hb - 0.0005], Z, 0.118, 0.0024, 40, 6, kT), { joint: true });
          const xi = W / 2 - e, zm = (za + zb) / 2, yc = 0.018; F.sheet(m, true, 'mirror', 'chrome', (a, b) => { const t = (a - 0.5) * Math.PI * 0.94; return [Math.sin(t) * (xi - 0.002), yf + 0.03 + Math.cos(t) * (D - 0.06), za - 0.004 + (zb - za + 0.008) * b]; }, lin(0xe8ecee), { nu: 24, nv: 3, t: 0.0016 });
          // (the burner: a drum, a glowing cage behind glass, a cap)
          const rb = Math.min(0.058, xi * 0.36), h9 = zb - za; lathe('burner', 'iron', [0, yc, za - 0.002], Z, [[0, rb + 0.022], [0.012, rb + 0.022], [0.018, rb + 0.008], [0.03, rb + 0.006]], 24, kIron); lathe('burner', 'lamp', [0, yc, za + 0.0275], Z, [[0, rb], [h9 - 0.075, rb]], 24, lin(0xff7a28)); for (let q = 0; q < 9; q++) m.as('burner', 'iron', () => K.torus(m, [0, yc, za + 0.034 + (q * (h9 - 0.088)) / 8], Z, rb + 0.0005, 0.0016, 24, 5, lin(0x7a3a1a)), { joint: true }); for (let q = 0; q < 12; q++) { const a = (q / 12) * 2 * Math.PI; rod('burner', 'iron', [Math.cos(a) * (rb + 0.001), yc + Math.sin(a) * (rb + 0.001), za + 0.0275], [Math.cos(a) * (rb + 0.001), yc + Math.sin(a) * (rb + 0.001), za + h9 - 0.047], 0.0014, lin(0x7a3a1a), { n: 5 }); }
          lathe('burner', 'stainless', [0, yc, zb - 0.048], Z, [[0, rb + 0.004], [0.004, rb + 0.007], [0.014, rb + 0.004], [0.02, rb * 0.5], [0.051, rb * 0.45]], 24, kS);
          // (the guard over the opening, bowed a little, and its two uprights)
          for (let q = 0; q < 8; q++) { const z = za + 0.018 + (q * (h9 - 0.036)) / 7; m.as('grille', 'chrome', () => K.sweepPath(m, Array.from({ length: 9 }, (_, v) => { const t = v / 4 - 1; return [t * (xi + 0.006), yf + 0.012 - 0.013 * (1 - t * t), z]; }), K.circle(0.0024, 6), kC, Z, {}), { joint: true }); } for (const g of [-1, 1]) rod('grille', 'chrome', [g * xi * 0.5, yf + 0.0055, za + 0.012], [g * xi * 0.5, yf + 0.0055, zb - 0.012], 0.0026, kC, { n: 6 });
          // (a knob for the wick, the lever that lights it, how much is in the tank)
          const zk = 0.077; box('panel', 'plastic', xi * 0.2, xi, yf - 0.002, yf + 0.002, zk - 0.033, zk + 0.033, 0.0015, kDark); lathe('panel', 'plastic', [xi * 0.72, yf - 0.0015, zk], [0, -1, 0], [[0, 0.026], [0.004, 0.0265], [0.008, 0.021], [0.02, 0.019], [0.022, 0.016]], 24, kBlack); box('panel', 'plastic', xi * 0.72 - 0.0016, xi * 0.72 + 0.0016, yf - 0.0245, yf - 0.022, zk + 0.002, zk + 0.016, 0, lin(0xe85a2a), SHARP); for (let q = 0; q < 9; q++) { const a = ((q - 4) / 4) * 2.2; box('panel', 'plastic', xi * 0.72 + Math.sin(a) * 0.0295 - 0.001, xi * 0.72 + Math.sin(a) * 0.0295 + 0.001, yf - 0.0026, yf - 0.0015, zk + Math.cos(a) * 0.0295 - 0.001, zk + Math.cos(a) * 0.0295 + 0.001, 0, kWhite, SHARP); } box('panel', 'plastic', xi * 0.3, xi * 0.42, yf - 0.012, yf - 0.0015, zk - 0.02, zk + 0.004, 0.002, lin(0xc83a32));
          box('gauge', 'plastic', -xi, -xi * 0.55, yf - 0.002, yf + 0.002, zk - 0.014, zk + 0.014, 0.0015, kDark); box('gauge', 'glass', -xi + 0.005, -xi * 0.55 - 0.005, yf - 0.0032, yf - 0.0015, zk - 0.009, zk + 0.009, 0.0006, lin(0x8ab0c0)); box('gauge', 'gloss', -xi + 0.007, -xi * 0.75, yf - 0.004, yf - 0.0028, zk - 0.007, zk - 0.001, 0, lin(0xc83a32), SHARP);
          for (const g of [-1, 1]) { const x = g * (W / 2 - 0.0005); m.as('body.handle', 'chrome', () => K.sweepPath(m, [[x - g * 0.002, -0.05, hb - 0.1], [x + g * 0.004, -0.05, hb - 0.1], [x + g * 0.004, -0.046, hb - 0.118], [x + g * 0.004, 0.046, hb - 0.118], [x + g * 0.004, 0.05, hb - 0.1], [x - g * 0.002, 0.05, hb - 0.1]], K.circle(0.003, 6), kC, Z, { miter: true }), { joint: true }); }
        } else {
          const zg = hb * 0.56, xg = W / 2 - 0.05; box('body', 'plastic', x0, x1, yf + 0.012, yb, 0.03, hb - 0.025, 0.02, kB); box('body', 'plastic', x0 + 0.012, x1 - 0.012, yf, yf + 0.03, zg, hb - 0.036, 0.011, kB); box('body', 'plastic', x0 + 0.012, x1 - 0.012, yf, yf + 0.03, 0.036, 0.075, 0.011, kB); for (const g of [-1, 1]) box('body', 'plastic', g < 0 ? x0 + 0.012 : xg, g < 0 ? -xg : x1 - 0.012, yf, yf + 0.03, 0.06, zg + 0.015, 0.011, kB);
          box('top', 'plastic', x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, hb - 0.03, hb - 0.004, 0.011, kT); box('grille', 'plastic', -xg - 0.003, xg + 0.003, yf + 0.011, yf + 0.0135, 0.07, zg + 0.006, 0, kBlack, SHARP);
          for (let q = 0; q < 6; q++) { const z = 0.088 + (q * (zg - 0.106)) / 5; plate('grille', 'chrome', -xg - 0.002, xg + 0.002, [0, yf + 0.0125, z + 0.009], [0, yf - 0.001, z - 0.003], 0.0022, kC, 0, 0, 0, SHARP); } for (const x of [-xg * 0.5, 0, xg * 0.5]) box('grille', 'chrome', x - 0.0014, x + 0.0014, yf + 0.003, yf + 0.0125, 0.076, zg + 0.002, 0, kC, SHARP);
          // (the panel: a lit clock and what warmth is asked for, five buttons; the tank's lid beside it)
          const px = Math.min(0.12, W * 0.28), zt = hb - 0.0045, up = (x, y) => ({ o: [x, y, zt + 0.0032], u: X, v: Y, w: Z }); box('panel', 'plastic', -px - 0.03, px - 0.03, yf + 0.022, yf + 0.088, zt - 0.001, zt + 0.0022, 0.001, kBlack); box('panel', 'lamp', -px - 0.022, -0.036, yf + 0.045, yf + 0.081, zt + 0.0018, zt + 0.0028, 0, lin(0x16302a), SHARP); F.flatWords(m, 'panel', 'lamp', '20:15', up(-px * 0.5 - 0.03, yf + 0.063), 0.015, lin(0x7af0b0), { mid: true, d: 0.0002 });
          for (let q = 0; q < 5; q++) { const x = -px - 0.014 + (q * (2 * px - 0.03)) / 4; box('panel', 'plastic', x - 0.008, x + 0.008, yf + 0.027, yf + 0.038, zt + 0.0018, zt + 0.0044, 0.0008, q ? lin(0xd8dadc) : lin(0xd83a2a)); } for (let q = 0; q < 2; q++) box('panel', 'lamp', 0.0 + q * 0.03, 0.02 + q * 0.03, yf + 0.052, yf + 0.074, zt + 0.0018, zt + 0.0028, 0, q ? lin(0x3a3a2a) : lin(0xf0a030), SHARP);
          const tx = px - 0.015; box('top.lid', 'plastic', tx, x1 - 0.02, yf + 0.03, yb - 0.03, zt - 0.012, zt + 0.0035, 0, kT.map((v) => v * 1.25), SHARP); box('top.lid', 'plastic', (tx + x1 - 0.02) / 2 - 0.02, (tx + x1 - 0.02) / 2 + 0.02, yf + 0.036, yf + 0.046, zt + 0.0005, hb, 0, kDark, SHARP); for (let q = 0; q < 7; q++) box('top', 'plastic', -px - 0.03, tx - 0.03, yb - 0.05 - q * 0.009, yb - 0.0465 - q * 0.009, zt - 0.001, zt + 0.0012, 0, kBlack, SHARP);
          box('gauge', 'plastic', x1 - 0.002, x1 + 0.003, yb - 0.12, yb - 0.06, 0.08, 0.2, 0.002, kWhite); for (let q = 0; q < 6; q++) box('gauge', 'plastic', x1 + 0.0026, x1 + 0.0036, yb - 0.11, yb - 0.07 - (q % 2) * 0.016, 0.092 + q * 0.018, 0.0945 + q * 0.018, 0, kDark, SHARP); F.flatWords(m, 'body', 'plastic', 'ON', { o: [xg - 0.01, yf - 0.0002, hb - 0.055], u: X, v: Z, w: [0, -1, 0] }, 0.008, lin(0x4a4e52), { mid: true, d: 0.0002 }); lathe('body', 'lamp', [xg - 0.03, yf + 0.0005, hb - 0.055], [0, -1, 0], [[0, 0.0034], [0.0018, 0.003]], 10, lin(0xf0502a));
        }
        if (ket) {
          // (a round-bellied kettle: a curved spout, a bail over the top with a wooden grip, a lid that lifts)
          const kK = R() < 0.6 ? (R() < 0.5 ? lin(F.STEEL) : lin(0xd0a850)) : lin(pick([0xc83a32, 0x2f5fa8, 0xe8e0cc], R)), mK = kK[0] > 0.5 && Math.abs(kK[0] - kK[2]) < 0.12 ? 'stainless' : kK[0] > 0.5 && kK[1] > 0.3 && kK[2] < 0.2 ? 'brass' : 'gloss', z9 = hb - 0.0006;
          lathe('kettle', mK, [0, 0, z9], Z, eased([[0, 0.074], [0.005, 0.084], [0.03, 0.1], [0.055, 0.103], [0.085, 0.091], [0.106, 0.066], [0.113, 0.048]], 4), N(36, 8), kK);
          if (hi) {
            for (const [z, r] of [[0.0385, 0.1024], [0.099, 0.0776]]) m.as('kettle', mK, () => K.torus(m, [0, 0, z9 + z], Z, r, 0.0014, 36, 5, kK), { joint: true }); lathe('kettle', mK, [0, 0, z9 + 0.1125], Z, eased([[0, 0.051], [0.003, 0.052], [0.006, 0.047], [0.014, 0.03], [0.018, 0.008]], 2), 28, kK); lathe('kettle.knob', 'plastic', [0, 0, z9 + 0.13], Z, eased([[0, 0.005], [0.004, 0.0055], [0.01, 0.0125], [0.017, 0.0115], [0.02, 0.004]], 3), 16, kDark);
            const B3 = (P, n) => Array.from({ length: n + 1 }, (_, q) => { const t = q / n, w = 1 - t; return [0, 1, 2].map((d) => w * w * w * P[0][d] + 3 * w * w * t * P[1][d] + 3 * w * t * t * P[2][d] + t * t * t * P[3][d]); }); m.as('kettle.spout', mK, () => K.sweepPath(m, B3([[0.086, 0, z9 + 0.034], [0.145, 0, z9 + 0.036], [0.122, 0, z9 + 0.1], [0.172, 0, z9 + 0.118]], 12), K.circle(0.021, 14), kK, Y, { scale: (q, n) => 1 - 0.56 * Math.pow(q / (n - 1), 0.7) }), { joint: true });
            const bail = Array.from({ length: 19 }, (_, q) => { const a = Math.PI * (q / 18); return [-Math.cos(a) * 0.082, 0, z9 + 0.103 + Math.pow(Math.sin(a), 0.7) * 0.079]; }); m.as('kettle.handle', mK, () => K.sweepPath(m, bail, K.circle(0.0034, 8), kK, Y, {}), { joint: true }); m.as('kettle.handle', 'oak', () => K.sweepPath(m, bail.slice(6, 13), K.circle(0.0088, 10), lin(0x6a4426), Y, { scale: (q, n) => (q === 0 || q === n - 1 ? 0.7 : 1) }), { joint: true }); for (const g of [-1, 1]) lathe('kettle.handle', mK, [g * 0.082, -0.006, z9 + 0.103], Y, [[0, 0.0075], [0.012, 0.0075]], 12, kK);
          } else { box('kettle.spout', mK, 0.088, 0.176, -0.012, 0.012, hb + 0.03, hb + 0.124, 0, kK, SHARP); box('kettle.handle', 'plastic', -0.085, 0.085, -0.008, 0.008, hb + 0.112, hb + 0.19, 0, kK, SHARP); }
        }
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0.1, side: 0.1 } };
        break;
      }
      case 'floorfan': {
        // a weighted base, the pole, a neck, the motor behind, three blades on a hub, the guard (a
        // band round the blades, wires to a badge in front and back to the motor)
        const Rh = W / 2 - 0.005, zc = H - Rh - 0.003, yB = -0.06, rb = Math.min(D / 2 - 0.005, 0.2);
        const kF = lin(pick([0xf2f0ea, 0x2e3032, 0x6ab0d8, 0xd8dadc], R)), mF = 'plastic';
        lathe('base', 'powder', [0, 0, 0], Z, hi ? eased([[0, rb - 0.004], [0.004, rb], [0.012, rb], [0.02, rb * 0.93], [0.03, rb * 0.6], [0.042, 0.055], [0.06, 0.032]], 3) : [[0, rb], [0.015, rb], [0.03, rb * 0.75], [0.045, 0.05]], N(40, 12), kF);
        rod('pole', 'chrome', [0, 0, hi ? (zc - 0.11) * 0.52 - 0.012 : 0.035], [0, 0, zc - 0.11], 0.0155, kC, { n: N(18, 6) });
        if (hi) {
          // (the lower tube and the ring that lets it slide; the switches in a box on the pole, one of them pushed in)
          const zl = (zc - 0.11) * 0.52; lathe('pole', mF, [0, 0, 0.055], Z, [[0, 0.021], [zl - 0.055, 0.021]], 18, kF); lathe('pole.collar', mF, [0, 0, zl - 0.006], Z, eased([[0, 0.0215], [0.004, 0.0285], [0.034, 0.0295], [0.04, 0.0165]], 2), 20, kF); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * Math.PI; rod('pole.collar', mF, [Math.cos(a) * 0.0292, Math.sin(a) * 0.0292, zl + 0.001], [Math.cos(a) * 0.0296, Math.sin(a) * 0.0296, zl + 0.026], 0.0018, kF, { n: 5 }); }
          const zs9 = zc - 0.27; box('pole', mF, -0.046, 0.046, -0.044, 0.03, zs9 - 0.05, zs9 + 0.05, 0.014, kF); const on = Math.floor(R() * 4); for (let i = 0; i < 4; i++) box('pole', mF, -0.0365 + i * 0.019, -0.0205 + i * 0.019, i === on ? -0.0475 : -0.052, -0.0435, zs9 - 0.03, zs9 - 0.004, 0.0022, i ? kWhite : lin(0xc83a32)); for (let i = 0; i < 4; i++) box('pole', mF, -0.03 + i * 0.019, -0.027 + i * 0.019, -0.0448, -0.0435, zs9 + 0.006, zs9 + 0.009, 0, i === on ? lin(0x3ac86a) : lin(0x5a5e62), SHARP); lathe('pole', mF, [0.0, -0.0435, zs9 + 0.0285], [0, -1, 0], [[0, 0.0135], [0.009, 0.0125], [0.0105, 0.01]], 18, kBlack); box('pole', mF, -0.0008, 0.0008, -0.0552, -0.0535, zs9 + 0.03, zs9 + 0.0375, 0, kWhite, SHARP);
          box('motor', mF, -0.026, 0.026, 0.006, 0.062, zc - 0.135, zc - 0.05, 0.011, kF); rod('motor', 'chrome', [-0.034, 0.034, zc - 0.092], [0.034, 0.034, zc - 0.092], 0.0085, kC, { n: 12 }); lathe('motor', mF, [0.026, 0.034, zc - 0.092], X, eased([[0, 0.016], [0.004, 0.0185], [0.014, 0.0185], [0.018, 0.012]], 2), 14, kBlack);
          lathe('motor', mF, [0, yB + 0.015, zc], [0, 1, 0], eased([[0, 0.052], [0.006, 0.068], [0.03, 0.074], [0.1, 0.0735], [0.14, 0.064], [0.162, 0.042], [0.17, 0.016]], 3), 28, kF); for (let q = 0; q < 3; q++) for (let i = 0; i < 12; i++) { if (i > 6 && i < 11) continue; const a = (i / 12) * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a), y = yB + 0.075 + q * 0.014; m.as('motor', 'plastic', () => K.rbox(m, [c * 0.0735, y, zc + sn * 0.0735], [-sn, 0, c], 0.011, Y, 0.0028, [-c, 0, -sn], 0.0016, 0, kBlack), { joint: true, sharp: true }); } lathe('motor', mF, [0, yB + 0.115, zc + 0.066], Z, [[0, 0.006], [0.02, 0.006], [0.022, 0.0095], [0.03, 0.0095], [0.032, 0.006]], 12, kBlack);
        } else { box('motor', mF, -0.03, 0.03, 0.0, 0.07, zc - 0.13, zc - 0.06, 0, kF); lathe('motor', mF, [0, yB + 0.015, zc], [0, 1, 0], [[0, 0.05], [0.02, 0.07], [0.1, 0.075], [0.15, 0.06], [0.17, 0.03]], 6, kF); }
        if (hi) {
          lathe('hub', mF, [0, yB + 0.018, zc], [0, -1, 0], eased([[0, 0.034], [0.004, 0.0375], [0.026, 0.0365], [0.036, 0.026], [0.04, 0.008]], 3), 22, kF);
          // (blades like wide leaves, each turned to the air and hollowed)
          const Rb = Rh - 0.022, kBl = lin(pick([0xd8e4ec, 0xf2f0ea, 0x6ab0d8], R)), nB = R() < 0.6 ? 3 : 5, hw = nB === 3 ? 1 : 0.72;
          for (let b = 0; b < nB; b++) F.sheet(m, true, 'blade.' + b, 'plastic', (u, v) => { const q = 0.03 + (Rb - 0.03) * u, w = hw * 0.082 * Math.pow(Math.sin(Math.min(1, 0.12 + u * 0.8) * Math.PI * 0.93), 0.62) * (Rb / 0.2) * (u > 0.8 ? Math.sqrt(Math.max(0.03, 1 - ((u - 0.8) / 0.2) ** 2.4)) : 1), e = (v - 0.5) * 2 * w, sweep = 0.45 * u * u, a = (b * 2 * Math.PI) / nB + 0.3 + sweep + e / Math.max(q, 0.05), pitch = 0.44 - 0.16 * u; return [Math.cos(a) * q, yB + 0.001 + e * pitch - 0.1 * (w * w - e * e) / 0.08, zc + Math.sin(a) * q]; }, kBl, { nu: 14, nv: 8, t: 0.003 });
          // (the cage: hoops, and wires that bow over the blades from the rim to the badge in front and the motor behind)
          const yF = yB - 0.034, yR = yB + 0.032, hoop = (q, y, e) => m.as('guard', 'chrome', () => K.torus(m, [0, y, zc], Y, q, e, 44, 7, kC), { joint: true }); hoop(Rh - 0.0045, yB - 0.001, 0.0045); hoop(Rh - 0.0045, yB + 0.0072, 0.0038); const FP = [[Rh - 0.0045, yB - 0.004], [Rh * 0.972, yB - 0.021], [Rh * 0.91, yF - 0.002], [Rh * 0.78, yF - 0.018], [Rh * 0.5, yF - 0.027], [0.024, yF - 0.0305]], BP = [[Rh - 0.0045, yB + 0.008], [Rh * 0.965, yB + 0.022], [Rh * 0.89, yR + 0.003], [Rh * 0.75, yR + 0.015], [Rh * 0.52, yR + 0.021], [0.066, yR + 0.023]]; hoop(Rh * 0.62, yF - 0.0225, 0.0021); hoop(Rh * 0.6, yR + 0.0185, 0.0021);
          lathe('guard.badge', mF, [0, yF - 0.024, zc], [0, -1, 0], eased([[0, 0.034], [0.003, 0.037], [0.009, 0.036], [0.013, 0.026], [0.0145, 0.008]], 2), 24, kF); lathe('guard.badge', 'chrome', [0, yF - 0.0375, zc], [0, -1, 0], [[0, 0.014], [0.0022, 0.013]], 18, kC);
          for (const [P, n, o] of [[FP, 32, 0], [BP, 20, 0.05]]) for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + o, c = Math.cos(a), sn = Math.sin(a), pt = P.map(([q, y]) => [c * q, y, zc + sn * q]); m.as('guard.wire', 'chrome', () => K.sweepPath(m, pt, K.circle(0.0017, 5), kC, [-sn, 0, c], {}), { joint: true }); }
        } else lathe('guard', 'chrome', [0, yB - 0.03, zc], [0, 1, 0], [[0, Rh], [0.06, Rh]], 12, kC);
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0.1, side: 0 } };
        break;
      }
      case 'barrel': {
        // a whiskey barrel on end: bulged staves, four hoops, the head on top (it serves as a table)
        const r = Math.min(W, D) / 2 - 0.006, prof = [[0, 0.88 * r], [0.1 * H, 0.94 * r], [0.5 * H, r], [0.9 * H, 0.94 * r], [H - 0.002, 0.88 * r]];
        const rAt = (t) => { for (let i = 0; i + 1 < prof.length; i++) if (t <= prof[i + 1][0]) { const f = (t - prof[i][0]) / (prof[i + 1][0] - prof[i][0]); return prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f; } return prof[prof.length - 1][1]; };
        if (!hi) lathe('barrel', 'oak', [0, 0, 0], Z, [[0, r], [H, r]], 12, kWood);
        else {
          // (every stave its own wood, a groove between each and the next; the ends of them stand over the head)
          const nS = 20, R9 = F.rng((s.colors.seed | 0) + 5), tone = Array.from({ length: nS }, () => { const v = 0.78 + 0.4 * R9(); return kWood.map((w, q) => w * v * (q === 0 ? 1.03 : 1)); }), smooth = radius(eased(prof, 6)), dk = kWood.map((v) => v * 0.32), gr = { grain: Z };
          F.skin(m, 'barrel', 'oak', 16, nS * 4, (u, v) => { const g = Math.round(v * nS * 4) % 4, z = u * (H - 0.002); return [Math.cos(v * 2 * Math.PI + (g === 1 ? -0.055 : g === 3 ? 0.055 : 0)) * (smooth(z) - (g === 0 ? 0.0042 : 0)), Math.sin(v * 2 * Math.PI + (g === 1 ? -0.055 : g === 3 ? 0.055 : 0)) * (smooth(z) - (g === 0 ? 0.0042 : 0)), z]; }, (u, v) => { const g = Math.floor(v * nS * 4); return g % 4 === 0 || g % 4 === 3 ? tone[Math.floor(g / 4)].map((w) => w * 0.62) : tone[Math.floor(g / 4)]; }, { wrap: true, flip: true, as: { solid: false, ...gr } }); void dk;
          const rt = prof[4][1]; lathe('barrel', 'oak', [0, 0, H - 0.045], Z, [[0, rt - 0.003], [0.043, rt - 0.0008], [0.045, rt - 0.004], [0.045, rt - 0.017], [0.0425, rt - 0.02], [0.012, rt - 0.022], [0.011, 0.02]], 60, kWood.map((v) => v * 0.9)); lathe('barrel', 'oak', [0, 0, 0], Z, [[0, prof[0][1] - 0.02], [0, prof[0][1] - 0.002], [0.02, prof[0][1] - 0.001]], 60, kWood.map((v) => v * 0.7));
          for (const [f, i, w] of [[0.055, 0, 0.022], [0.145, 1, 0.018], [0.32, 2, 0.02], [0.68, 3, 0.02], [0.855, 4, 0.018], [0.945, 5, 0.022]]) {
            const z = f * H, ta = z - w, tb = z + w, e = 0.0006; lathe('hoop.' + i, 'iron', [0, 0, 0], Z, [[ta, smooth(ta) - 0.004], [ta, smooth(ta) + e + 0.0012], [ta + 0.0015, smooth(ta) + e + 0.0026], [z, smooth(z) + e + 0.0028], [tb - 0.0015, smooth(tb) + e + 0.0026], [tb, smooth(tb) + e + 0.0012], [tb, smooth(tb) - 0.004]], 60, kIron, { caps: [false, false], as: { solid: false } });
            for (const [a, q] of [[i * 1.1 - 1.7, 0.4], [i * 1.1 - 1.62, -0.4]]) lathe('hoop.' + i, 'iron', [Math.cos(a) * (smooth(z) + 0.0024), Math.sin(a) * (smooth(z) + 0.0024), z + q * w], [Math.cos(a), Math.sin(a), 0], [[0, 0.0062], [0.002, 0.0052], [0.0032, 0.002]], 10, kIron.map((v) => v * 1.5));
          }
          // (the head: five boards doweled edge to edge, let in below the rim, a brand burned in it)
          const rh = rt - 0.0205, zh = H - 0.0185; for (let q = 0; q < 5; q++) { const a = -rh + (q * 2 * rh) / 5 + 0.0007, b = -rh + ((q + 1) * 2 * rh) / 5 - 0.0007, P = []; for (let e = 0; e <= 6; e++) { const y = a + ((b - a) * e) / 6; P.push([Math.sqrt(Math.max(0, rh * rh - y * y)), y]); } for (let e = 6; e >= 0; e--) { const y = a + ((b - a) * e) / 6; P.push([-Math.sqrt(Math.max(0, rh * rh - y * y)), y]); } const Q = P.filter((p, e) => Math.hypot(p[0] - P[(e + 1) % 14][0], p[1] - P[(e + 1) % 14][1]) > 1e-4); m.as('head', 'oak', () => F.slab(m, { o: [0, 0, zh], u: X, v: Y, w: Z }, Q, 0, 0.0095, 0, tone[q * 3].map((v) => v * 0.92), { nE: 1, nT: 1 }), { joint: true, sharp: true, grain: X }); }
          F.flatWords(m, 'head', 'oak', 'OLD MILL', { o: [0, 0.045, zh + 0.0096], u: X, v: Y, w: Z }, 0.05, kWood.map((v) => v * 0.22), { mid: true, d: 0.0003 }); F.flatWords(m, 'head', 'oak', 'NO 47', { o: [0, -0.05, zh + 0.0096], u: X, v: Y, w: Z }, 0.034, kWood.map((v) => v * 0.22), { mid: true, d: 0.0003 }); m.as('head', 'oak', () => K.torus(m, [0, 0, zh + 0.0093], Z, rh * 0.8, 0.0014, 48, 5, kWood.map((v) => v * 0.22)), { joint: true });
          lathe('barrel.bung', 'oak', [0, -r + 0.004, 0.5 * H], [0, -1, 0], eased([[0, 0.027], [0.005, 0.026], [0.012, 0.022], [0.014, 0.008]], 2), 18, kWood.map((v) => v * 0.6));
        }
        meta = { mount: 'floor', clearance: { front: 0.5, back: 0, side: 0 }, surfaces: [{ rect: [-0.5 * r, -0.5 * r, 0.5 * r, 0.5 * r], z: H - 0.009 }] };
        break;
      }
      case 'crates': {
        // two or three slatted crates stacked a little askew, the top one holding produce
        const n = H < 0.72 ? 2 : 3, ch = H / n, cw = W - 0.04, cd = D - 0.03, t = 0.012;
        // (what is in them: its name, its colors, its shape)
        const CQ = F.rng((s.colors.seed | 0) + 17), [PN, PC, shape] = [['APPLES', [0xb8261c, 0xc8462a, 0xa81c18], 'apple'], ['ORANGES', [0xee8a1c, 0xe67a14, 0xf2962a], 'orange'], ['LEMONS', [0xf0d234, 0xe8c628, 0xf4da4a], 'lemon'], ['POTATOES', [0xb08a56, 0xa47c4a, 0xbc9868], 'potato'], ['GREEN APPLES', [0x8ab83a, 0x9cc44a, 0x7aa830], 'apple']][(s.colors.seed | 0) % 5];
        const fruit = (p, r, q) => {
          const lie = shape === 'lemon' || shape === 'potato', a9 = CQ() * 6.3, ax = unit(lie ? [Math.cos(a9), Math.sin(a9), 0.25 * (CQ() - 0.5)] : [(CQ() - 0.5) * 0.9, (CQ() - 0.5) * 0.9, 1]), u9 = unit(cross(Math.abs(ax[2]) > 0.9 ? Y : Z, ax)), v9 = cross(ax, u9), k0 = lin(PC[q % 3]), kd = k0.map((v) => v * 0.72), kl = shape === 'apple' ? lin(PN === 'APPLES' ? 0xe0a040 : 0xb8d468) : k0.map((v) => Math.min(1, v * 1.12));
          // rows [along the axis, how far out], in r
          const PR = { apple: [[-0.74, 0.02], [-0.84, 0.2], [-0.9, 0.4], [-0.72, 0.68], [-0.3, 0.92], [0.12, 1], [0.5, 0.92], [0.78, 0.66], [0.84, 0.42], [0.74, 0.2], [0.52, 0.03]], orange: [[-0.96, 0.02], [-0.92, 0.34], [-0.7, 0.7], [-0.35, 0.93], [0, 1], [0.35, 0.93], [0.7, 0.7], [0.91, 0.36], [0.95, 0.16], [0.92, 0.02]], lemon: [[-1.06, 0.02], [-1.04, 0.13], [-0.9, 0.2], [-0.76, 0.42], [-0.4, 0.7], [0, 0.78], [0.4, 0.7], [0.76, 0.42], [0.9, 0.22], [0.98, 0.02]], potato: [[-1.02, 0.02], [-0.96, 0.3], [-0.72, 0.58], [-0.3, 0.74], [0.1, 0.78], [0.5, 0.72], [0.82, 0.5], [0.98, 0.26], [1.02, 0.02]] }[shape], n = PR.length - 1;
          const row9 = (w) => { const g = Math.min(1, Math.max(0, w)) * n, i = Math.min(n - 1, Math.floor(g)), f = g - i, P = (d) => PR[Math.max(0, Math.min(n, i + d))]; return [0, 1].map((d) => { const [a, b, c, e] = [P(-1)[d], P(0)[d], P(1)[d], P(2)[d]]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); }); };
          F.skin(m, 'produce', shape === 'apple' ? 'gloss' : 'food', n, 13, (w, v) => { const [z, e] = row9(w), t = v * 2 * Math.PI, g = shape === 'potato' ? 1 + 0.09 * Math.sin(t * 2 + q) + 0.05 * Math.sin(t * 3 + z * 4 + q) : shape === 'apple' ? 1 + 0.025 * Math.cos(t * 5 + q) * Math.abs(z) : 1; return add(p, add(scl(ax, z * r), add(scl(u9, Math.cos(t) * e * g * r), scl(v9, Math.sin(t) * e * g * r)))); }, (w, v) => { const z = row9(w)[0]; if (shape === 'apple') { const f = Math.max(0, Math.min(1, 0.5 * z + 0.3 * Math.sin(v * 6.283 + q) + 0.14 * Math.sin(v * 25.1 + q))); return k0.map((c, d) => c + (kl[d] - c) * f); } if (shape === 'potato') { const f = 0.93 + 0.08 * Math.sin(v * 6.283 + z * 2 + q); return k0.map((c) => c * f); } return Math.abs(z) > 0.9 ? kd : k0; }, { wrap: true, flip: true, as: { solid: false } });
          if (shape === 'apple') bent('produce', 'oak', [add(p, scl(ax, r * 0.5)), add(p, scl(ax, r * 0.82)), add(p, add(scl(ax, r * 1.08), scl(u9, r * 0.12)))], 0.0014, lin(0x4a3320), 5); else if (shape === 'orange') lathe('produce', 'felt', add(p, scl(ax, r * 0.925)), ax, [[0, r * 0.1], [r * 0.05, r * 0.07]], 6, lin(0x5a7a30)); else if (shape === 'potato') for (let g = 0; g < 4; g++) { const t = g * 2.4 + q, z = [-0.45, 0.1, 0.55, -0.1][g], e = [0.7, 0.78, 0.7, 0.775][g], d = add(scl(u9, Math.cos(t)), scl(v9, Math.sin(t))); lathe('produce', 'food', add(p, add(scl(ax, z * r), scl(d, r * e * 1.0))), d, [[0, r * 0.075], [r * 0.03, r * 0.05]], 6, kd); }
        };
        for (let i = 0; i < n; i++) {
          const ox = x0 + (i % 2 ? 0.04 : 0), oy = yf + (i === 1 ? 0.03 : 0), X0 = ox, X1 = ox + cw, Y0 = oy, Y1 = oy + cd, z0 = i * ch, z1 = (i + 1) * ch;
          const k = kWood.map((v) => Math.min(1, v * (1.05 + 0.15 * R()))), nm = 'crate.' + i;
          if (!hi) { box(nm, 'pine', X0, X1, Y0, Y1, z0, z1, 0, k, SHARP); continue; }
          box(nm, 'pine', X0 + 0.002, X1 - 0.002, Y0 + 0.002, Y1 - 0.002, z0, z0 + 0.015, 0.003, k);
          [[X0 + t, Y0 + t], [X1 - t - 0.03, Y0 + t], [X1 - t - 0.03, Y1 - t - 0.03], [X0 + t, Y1 - t - 0.03]].forEach(([x, y], q) => box(nm + '.post.' + q, 'pine', x, x + 0.03, y, y + 0.03, z0 + 0.015, z1, 0.003, k));
          const sh = (ch - 0.015) / 3;
          for (let j = 0; j < 3; j++) {
            const za = z0 + 0.015 + sh * j + (j ? 0.012 : 0), zz = z0 + 0.015 + sh * (j + 1);
            box(nm + '.slat.' + j + '.0', 'pine', X0, X1, Y0, Y0 + t, za, zz, 0.003, k);
            box(nm + '.slat.' + j + '.1', 'pine', X0, X1, Y1 - t, Y1, za, zz, 0.003, k);
            box(nm + '.slat.' + j + '.2', 'pine', X0, X0 + t, Y0 + t, Y1 - t, za, zz, 0.003, k);
            box(nm + '.slat.' + j + '.3', 'pine', X1 - t, X1, Y0 + t, Y1 - t, za, zz, 0.003, k);
          }
          if (i === n - 1) {
            // a bed of produce, a layer of fruit on it
            const zb = z0 + 0.015, zbt = Math.max(zb + 0.03, z1 - 0.118), rp = shape === 'potato' || shape === 'lemon' ? 0.0325 : 0.0355, rf = shape === 'potato' || shape === 'lemon' ? 0.0385 : rp, ax0 = X0 + t + 0.002, ay0 = Y0 + t + 0.002, wx = cw - 2 * t - 0.004, wy = cd - 2 * t - 0.004;
            box('produce', 'fabric', X0 + t + 0.002, X1 - t - 0.002, Y0 + t + 0.002, Y1 - t - 0.002, zb - 0.002, zbt, 0.004, lin(0xc8a874));
            // (wood wool under them, the fruit laid close in rows, a few more in the hollows on top)
            for (let q = 0; q < 46; q++) { const a = CQ() * 6.3, l = 0.02 + 0.02 * CQ(), x = ax0 + 0.035 + CQ() * (wx - 0.07), y = ay0 + 0.035 + CQ() * (wy - 0.07), h = 0.006 + 0.016 * CQ(), C = Math.cos(a) * l, S = Math.sin(a) * l; bent('produce', 'fabric', [[x - C, y - S, zbt - 0.001], [x - S * 0.3, y + C * 0.3, zbt + h], [x + C, y + S, zbt + h * 0.4]], 0.0016, lin([0xe0c48c, 0xd0b074, 0xead4a4][q % 3]), 4); }
            const nx = Math.max(2, Math.floor(wx / (2 * rp))), ny = Math.max(2, Math.floor(wy / (2 * rp))), px = wx / nx, py = wy / ny;
            for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) fruit([ax0 + (a + 0.5) * px, ay0 + (b + 0.5) * py, zbt + rp * 0.74], rf * 0.97, a * 13 + b);
            for (let a = 0; a + 1 < nx; a++) for (let b = 0; b + 1 < ny; b++) if (CQ() < 0.42) fruit([ax0 + (a + 1) * px, ay0 + (b + 1) * py, zbt + rp * 0.74 + rp * 1.36], rf * 0.95, a * 7 + b * 3 + 50);
          }
          for (const y of [0, 1]) for (let j = 0; j < 3; j++) for (const x of [X0 + 0.022, X1 - 0.022]) for (const g of [0.3, 0.7]) lathe(nm, 'iron', [x + (g - 0.5) * 0.012, y ? Y1 - 0.0004 : Y0 + 0.0004, z0 + 0.015 + sh * (j + g)], [0, y ? 1 : -1, 0], [[0, 0.0032], [0.0012, 0.0026]], 7, lin(0x6a665e));
          const zs = z0 + 0.021 + sh * 1.5; if (i !== 0) { F.flatWords(m, nm, 'pine', PN, { o: [(X0 + X1) / 2, Y0, zs], u: X, v: Z, w: [0, -1, 0] }, sh * 0.5, k[0] + k[1] + k[2] < 0.3 ? lin(0xd8ccb0) : lin(0x1e1a18), { mid: true, d: 0.0009, wide: cw * 0.62 }); }
          else { const wl = cw * 0.3, hl = sh * 0.4; box(nm, 'paper', (X0 + X1) / 2 - wl, (X0 + X1) / 2 + wl, Y0 - 0.0022, Y0 + 0.003, zs - hl, zs + hl, 0, lin(0xf2e6c4), SHARP); box(nm, 'paper', (X0 + X1) / 2 - wl + 0.005, (X0 + X1) / 2 + wl - 0.005, Y0 - 0.0032, Y0 + 0.003, zs - hl + 0.005, zs + hl - 0.005, 0, lin(PC[0]).map((v) => v * 0.62), SHARP); F.flatWords(m, nm, 'paper', PN, { o: [(X0 + X1) / 2, Y0 - 0.0032, zs], u: X, v: Z, w: [0, -1, 0] }, hl * 1.05, lin(0xfaf2dc), { mid: true, d: 0.0009, wide: wl * 2 - 0.03 }); }
        }
        meta = { mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
        break;
      }
      case 'icechest': {
        const kL = lin(pick([0xc83a32, 0x2f5fa8, 0x2a7a8a, 0x3a8a4a, 0xe8742a], R));
        if (!hi) { box('body', 'plastic', x0 + 0.035, x1 - 0.035, yf + 0.005, yb - 0.005, 0, H - 0.08, 0, kWhite); box('lid', 'plastic', x0 + 0.03, x1 - 0.03, yf, yb, H - 0.085, H, 0, kL); for (const sx of [-1, 1]) { const xg = sx * (W / 2 - 0.012), xb = sx * (W / 2 - 0.04), zg = H - 0.16; box('handle.' + (sx > 0 ? 1 : 0), 'plastic', Math.min(xg, xb) - 0.012, Math.max(xg, xb) + 0.012, -0.082, 0.082, zg - 0.012, zg + 0.012, 0, kL, SHARP); } box('latch', 'plastic', -0.05, 0.05, yf - 0.006, yf + 0.01, H - 0.12, H - 0.05, 0, kL); }
        else {
          // (a molded body, narrower at the foot, a band pressed in all round; a lid with a rolled rim, wells for cups in it)
          const hw = W / 2 - 0.035, hd = D / 2 - 0.005, zb = H - 0.078, E = { e: 9 }, row = (t, f = 0) => [zb * t, hw * (0.94 + 0.06 * t) - f, hd * (0.92 + 0.08 * t) - f], kI = lin(0xd8dcde); F.tub(m, 'body', 'plastic', 0, 0, [[0.008, 0, 0], [0.008, hw * 0.9, hd * 0.87], row(0.05), row(0.2), row(0.215, 0.004), row(0.7, 0.004), row(0.715), row(0.9), row(0.91, -0.004), row(1, -0.004), [zb, 0, 0]], 60, kWhite, E); for (const sx of [-1, 1]) for (const sy of [-1, 1]) lathe('body', 'rubber', [sx * hw * 0.78, sy * hd * 0.72, 0], Z, [[0, 0.017], [0.0095, 0.02]], 14, kDark);
          const lw = W / 2 - 0.03, ld = D / 2, zl = H - 0.082, zi = H - 0.014; F.tub(m, 'lid', 'plastic', 0, 0, [[zl, 0, 0], [zl, lw - 0.012, ld - 0.012], [zl + 0.004, lw - 0.004, ld - 0.004], [zl + 0.012, lw, ld], [H - 0.02, lw, ld], [H - 0.006, lw - 0.004, ld - 0.004], [H, lw - 0.014, ld - 0.014], [H - 0.002, lw - 0.024, ld - 0.024], [zi, lw - 0.032, ld - 0.032], [zi, 0, 0]], 60, kL, E);
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) lathe('lid', 'plastic', [sx * lw * 0.62, sy * ld * 0.48, zi - 0.0006], Z, [[0, 0.0475], [0.007, 0.0465], [0.009, 0.044], [0.007, 0.0415], [0.0012, 0.039], [0.001, 0.004]], 26, kL.map((v) => v * 0.85)); box('lid', 'plastic', -lw * 0.27, lw * 0.27, -0.045, 0.045, zi - 0.001, zi + 0.004, 0.0018, kL.map((v) => v * 0.85));
          F.flatWords(m, 'body', 'gloss', pick(['COLD DRINKS', 'ICE COLD', 'COLD DRINKS'], R), { o: [0, -(hd * (0.92 + 0.08 * 0.45) - 0.004), zb * 0.45], u: X, v: unit([0, -(hd * 0.08) / zb, 1]), w: unit([0, -1, (-hd * 0.08) / zb]) }, 0.055, kL, { mid: true, d: 0.0012, wide: hw * 1.15 });
          for (const x of [-hw * 0.55, hw * 0.55]) { box('hinge', 'plastic', x - 0.03, x + 0.03, yb - 0.006, yb + 0.004, H - 0.115, H - 0.04, 0.003, kI); rod('hinge', 'chrome', [x - 0.032, yb + 0.003, zl - 0.002], [x + 0.032, yb + 0.003, zl - 0.002], 0.0045, kC, { n: 8 }); }
          for (const sx of [-1, 1]) { const zg = H - 0.16, xb = sx * (hw - 0.004), xo = sx * (W / 2 - 0.009), nm = 'handle.' + (sx > 0 ? 1 : 0); for (const y of [-0.075, 0.075]) box(nm, 'plastic', Math.min(xb, xb + sx * 0.02), Math.max(xb, xb + sx * 0.02), y - 0.013, y + 0.013, zg - 0.006, zg + 0.034, 0.004, kL); bent(nm, 'chrome', flow([[xb + sx * 0.011, -0.075, zg + 0.016], [xo, -0.075, zg - 0.004], [xo, -0.068, zg - 0.02], [xo, 0, zg - 0.024], [xo, 0.068, zg - 0.02], [xo, 0.075, zg - 0.004], [xb + sx * 0.011, 0.075, zg + 0.016]], 4), 0.004, kC, 8, null, X); bent(nm, 'plastic', [[xo, -0.05, zg - 0.0225], [xo, -0.04, zg - 0.0235], [xo, 0, zg - 0.024], [xo, 0.04, zg - 0.0235], [xo, 0.05, zg - 0.0225]], 0.0095, kDark, 12, (q, n) => (q === 0 || q === n - 1 ? 0.75 : 1), X); }
          box('latch', 'plastic', -0.04, 0.04, yf - 0.003, yf + 0.012, H - 0.062, H - 0.034, 0.003, kI); box('latch', 'plastic', -0.024, 0.024, yf - 0.0065, yf - 0.0005, H - 0.122, H - 0.04, 0.0028, kI); lathe('latch', 'plastic', [0, yf + 0.004, H - 0.108], [0, -1, 0], [[0, 0.011], [0.0125, 0.0105], [0.0145, 0.007]], 14, kL); rod('latch', 'chrome', [-0.041, yf - 0.001, H - 0.048], [0.041, yf - 0.001, H - 0.048], 0.0032, kC, { n: 8 });
          lathe('body.drain', 'plastic', [hw - 0.07, -hd * 0.93 + 0.004, 0.045], [0, -1, 0], [[0, 0.02], [0.005, 0.02], [0.006, 0.014], [0.016, 0.0135], [0.018, 0.01]], 18, kDark);
        }
        meta = { mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
        break;
      }
      case 'easel': {
        // a tripod (two front legs splayed, one behind) on feet, a tray across the front legs, the
        // board on it leaning back on the legs, a poster on the board
        const rl = 0.014, yb0 = yf + 0.045, ya = yb0 + H * 0.12, xb = W / 2 - 0.02, zt = 0.72;
        const legP = (sx, z) => [sx * (xb + (0.02 - xb) * (z / (H - 0.02))), yb0 + (ya - yb0) * (z / (H - 0.02)), z];
        const kE = lin(pick([0x2e3032, 0x8a6a4a, 0xc8a878], R)), mE = kE[0] < 0.1 ? 'iron' : 'oak';
        for (const sx of [-1, 1]) {
          lathe('leg.foot', 'rubber', [sx * xb, yb0, 0], Z, [[0, 0.016], [0.022, 0.016]], N(10, 4), kRub);
          rod('leg.' + (sx > 0 ? 1 : 0), mE, legP(sx, 0.012), legP(sx, H - 0.066), rl, kE, { n: N(8, 4) });
        }
        const yBk = yb - 0.03;
        lathe('leg.foot', 'rubber', [0, yBk, 0], Z, [[0, 0.016], [0.022, 0.016]], N(10, 4), kRub);
        rod('leg.2', mE, [0, yBk, 0.012], [0, ya + 0.01, H - 0.068], rl, kE, { n: N(8, 4) });
        box('leg.head', mE, -0.05, 0.05, ya - 0.025, ya + 0.025, H - 0.08, H, N(0.008, 0), kE);
        // the tray: across the front legs at zt, in front of them
        const pL = legP(1, zt), ny = normalOf([0, yb0, 0], [0, ya, H - 0.02]);
        box('tray', mE, -pL[0] - 0.03, pL[0] + 0.03, pL[1] - rl - 0.07, pL[1] - rl + 0.004, zt - 0.025, zt, N(0.005, 0), kE);
        const A = [0, 0, zt], B = [0, 0, Math.min(H - 0.1, zt + 0.78)];
        A[1] = legP(1, A[2])[1]; B[1] = legP(1, B[2])[1];
        const off = rl + 0.0065, bw = Math.min(W - 0.08, 0.6);
        // (the board's bottom corner just on the tray)
        const v = unit(sub(B, A)), lift = 0.006 * Math.abs(v[1]) + 0.0005;
        A[2] += lift; A[1] += lift * (v[1] / v[2]);
        plate('board', 'plastic', -bw / 2, bw / 2, A, B, 0.012, kWhite, off * (ny[1] < 0 ? 1 : -1));
        if (hi) {
          const L = Math.hypot(...sub(B, A)), o = (ny[1] < 0 ? 1 : -1) * (off + 0.0075), kP = lin(pick(ACCENT, R));
          plate('poster', 'paper', -bw / 2 + 0.03, bw / 2 - 0.03, A, B, 0.003, kP, o, 0.03, 0.03, SHARP);
          plate('poster.band', 'paper', -bw / 2 + 0.06, bw / 2 - 0.06, A, B, 0.003, kWhite, o + (ny[1] < 0 ? 0.0025 : -0.0025), L * 0.355, L * 0.49, SHARP);
          const T9 = [['TODAY', 'ONLY', 'HALF OFF', 'EVERYTHING ON THE TABLE'], ['COME', 'ON IN', 'WE ARE OPEN', 'ALL WELCOME'], ['NEW', 'ARRIVALS', 'JUST IN', 'SEE THEM FIRST'], ['BIG', 'WEEKEND', 'SAT & SUN', 'TEN TO SIX']][(s.colors.seed | 0) % 4], vv = unit(sub(B, A)), sg = ny[1] < 0 ? 1 : -1, w9 = [0, -vv[2] * sg, vv[1] * sg];
          T9.forEach((t, i) => F.wordsOn(m, 'poster.words', 'gloss', t, { o: add(A, scl(vv, L * [0.8, 0.6, 0.38, 0.27][i])), u: [1, 0, 0], v: vv, w: w9 }, L * [0.12, 0.12, 0.1, 0.05][i], Math.abs(o) + (i === 2 ? 0.0025 : 0), Math.abs(o) + (i === 2 ? 0.0068 : 0.0048), i === 2 ? kDark : kWhite, { wide: bw - (i === 2 ? 0.17 : 0.12) }));
        }
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0.1, side: 0 } };
        break;
      }
      case 'tanuki': {
        // a ceramic tanuki on a round base: the round body, a cream belly, the head with its snout,
        // nose and eyes, the straw hat, a sake flask hung from one hand, the ledger at the other
        // side, the tail behind, two feet
        const u = H, Rb = Math.min(0.25 * u, W / 2 / 1.45, D / 2 / 1.32), rB = Math.min(W, D) / 2 - 0.005, z1 = 0.028, zB = z1 - 0.004, hb = 0.62 * u, sx = R() < 0.5 ? 1 : -1;
        const kT = lin(pick([0x6a4a32, 0x5a3e2a, 0x7a5a3a], R)), kCr = lin(0xe8d8b8), kHat = lin(0xc8a868);
        lathe('base', 'china', [0, 0, 0], Z, [[0, rB], [0.025, rB], [0.03, rB - 0.005]], N(24, 8), kT.map((v) => v * 0.7));
        const bp = [[0, 0.55], [0.12, 0.85], [0.38, 1], [0.65, 0.93], [0.85, 0.7], [1, 0.42]];
        if (!hi) lathe('body', 'china', [0, 0, zB], Z, bp.map(([a, b]) => [a * hb, b * Rb]), 10, kT);
        const Rh = 0.62 * Rb, zh = zB + hb + Rh * 0.88;
        if (!hi) ball('head', 'china', [0, 0, zh], Rh, kT, { n: 8 });
        const Rbr = 1.35 * Rh, zbr = hi ? zh + 0.44 * Rb : zh + Rh - 0.012, hc = H - zbr;
        lathe('hat', 'china', [0, 0, zbr], Z, hi ? [[hc * 0.62, 0.06 * Rbr], [hc * 0.45, 0.4 * Rbr], [0.004, 0.74 * Rbr], [0, Rbr * 0.985], [0.004, Rbr], [0.011, Rbr * 0.985], [Math.min(0.03, hc * 0.3), 0.66 * Rbr], [hc * 0.72, 0.34 * Rbr], [hc * 0.92, 0.17 * Rbr], [hc, 0.05 * Rbr]] : [[0, Rbr], [0.012, Rbr], [hc * 0.9, 0.25 * Rbr], [hc, 0.1 * Rbr]], N(30, 8), kHat);
        if (hi) {
          // (carved whole, js/furnish-softgoods.js F.sculpt: the belly out over short legs, fur in points at the cheeks, a
          // cream muzzle and chest, dark round the eyes, ears under the brim; the straw's rounds and ribs on the hat)
          const kDk = kT.map((v) => v * 0.45), W9 = 0.12 * Rb, zS = zB + 0.72 * hb, el = (c9, r, w9 = 0.16, k) => ({ c: c9, r: Array.isArray(r) ? r.map((v) => v * Rb) : r * Rb, w: w9 * Rb, k }), li = (a, b, ra, r2, w9 = 0.12, k) => ({ a, b, ra: ra * Rb, rb: r2 * Rb, w: w9 * Rb, k }); void W9;
          const S9 = [el([0, 0.02 * Rb, zB + 0.42 * hb], [0.86, 0.84, 0.46 * hb / Rb]), el([0, 0.05 * Rb, zB + 0.72 * hb], [0.66, 0.6, 0.34 * hb / Rb], 0.3), el([0, -0.2 * Rb, zB + 0.36 * hb], [0.76, 0.83, 0.34 * hb / Rb], 0.1, kCr), el([0, -0.16 * Rb, zB + 0.76 * hb], [0.4, 0.52, 0.2 * hb / Rb], 0.1, kCr), el([0, 0, zh - 0.02 * Rb], [0.66, 0.58, 0.56], 0.14), el([0, -0.42 * Rb, zh - 0.16 * Rb], [0.33, 0.34, 0.21], 0.1, kCr), el([0, -0.7 * Rb, zh - 0.1 * Rb], [0.13, 0.13, 0.1], 0.06, kCr)];
          for (const e of [-1, 1]) { S9.push(li([e * 0.4 * Rb, -0.1 * Rb, zB + 0.2 * hb], [e * 0.46 * Rb, -0.34 * Rb, zB + 0.05 * hb], 0.34, 0.24), el([e * 0.48 * Rb, -0.66 * Rb, zB + 0.13 * Rb], [0.24, 0.36, 0.15], 0.1), el([e * 0.29 * Rb, -0.5 * Rb, zh + 0.08 * Rb], [0.17, 0.1, 0.15], 0.05, kDk), li([e * 0.4 * Rb, -0.12 * Rb, zh - 0.24 * Rb], [e * 0.76 * Rb, -0.08 * Rb, zh - 0.36 * Rb], 0.2, 0.03, 0.08), li([e * 0.45 * Rb, -0.1 * Rb, zh - 0.05 * Rb], [e * 0.8 * Rb, -0.04 * Rb, zh - 0.12 * Rb], 0.19, 0.03, 0.08), li([e * 0.44 * Rb, 0.02 * Rb, zh + 0.28 * Rb], [e * 0.6 * Rb, 0.02 * Rb, zh + 0.46 * Rb], 0.17, 0.1, 0.06, kDk)); for (const t of [-0.12, 0, 0.12]) S9.push(el([(e * 0.48 + t) * Rb, -0.96 * Rb, zB + 0.1 * Rb], [0.065, 0.1, 0.085], 0.03)); }
          // (the arm that holds the book, the tail up behind)
          S9.push(li([-sx * 0.6 * Rb, 0, zS], [-sx * 0.94 * Rb, -0.12 * Rb, zB + 0.5 * hb], 0.2, 0.15), el([-sx * 0.98 * Rb, -0.3 * Rb, zB + 0.45 * hb], [0.13, 0.17, 0.14], 0.08), li([sx * 0.6 * Rb, 0, zS], [sx * 0.95 * Rb, -0.06 * Rb, zB + 0.55 * hb], 0.2, 0.15), li([sx * 0.2 * Rb, 0.62 * Rb, zB + 0.16 * hb], [sx * 0.36 * Rb, 0.94 * Rb, zB + 0.28 * hb], 0.26, 0.28), li([sx * 0.36 * Rb, 0.94 * Rb, zB + 0.28 * hb], [sx * 0.44 * Rb, 0.98 * Rb, zB + 0.52 * hb], 0.26, 0.05, 0.1, kDk));
          F.sculpt(m, 'body', 'china', S9, kT, { n: 40, z0: zB });
          ball('snout.nose', 'china', [0, -0.815 * Rb, zh - 0.055 * Rb], 0.075 * Rb, kBlack, { n: 14, np: 8, sq: 0.8 }); m.as('snout.mouth', 'china', () => K.sweepPath(m, [[-0.17, -0.69, -0.21], [-0.09, -0.76, -0.235], [0, -0.79, -0.19], [0.09, -0.76, -0.235], [0.17, -0.69, -0.21]].map(([a, b, d]) => [a * Rb, b * Rb, zh + d * Rb]), K.circle(0.014 * Rb, 5), kBlack, Z, {}), { joint: true });
          for (const e of [-1, 1]) { const q = e > 0 ? 1 : 0, p = [e * 0.27 * Rb, -0.55 * Rb, zh + 0.09 * Rb]; ball('eye.' + q, 'china', p, 0.095 * Rb, kWhite, { n: 16, np: 7, a0: 5, a1: 86, ax: [0, -1, 0] }); ball('eye.' + q + '.pupil', 'china', add(p, [-e * 0.008 * Rb, -0.055 * Rb, 0]), 0.052 * Rb, kBlack, { n: 12, np: 7, a0: -84, a1: 84 }); if (q) lathe('belly.navel', 'china', [0, -1.015 * Rb, zB + 0.35 * hb], [0, -1, 0], [[-0.03 * Rb, 0.05 * Rb], [0.02 * Rb, 0.034 * Rb]], 10, kT); m.as('hat.cord', 'china', () => K.sweepPath(m, [[0.7, -0.02, 0.45], [0.7, -0.07, 0.14], [0.67, -0.14, -0.1], [0.57, -0.23, -0.3], [0.38, -0.33, -0.43], [0.19, -0.41, -0.5], [0, -0.44, -0.52]].map(([a, b, d]) => [e * a * Rb, b * Rb, zh + d * Rb]), K.circle(0.026 * Rb, 6), lin(0xa83a2a), Z, {}), { joint: true }); }
          for (const [f9, z9] of [[0.985, 0.0075], [0.82, 0.02 + hc * 0.03], [0.6, hc * 0.38], [0.42, hc * 0.6], [0.24, hc * 0.84]]) m.as('hat', 'china', () => K.torus(m, [0, 0, zbr + z9], Z, Rbr * f9, 0.0035, 28, 5, kHat.map((v) => v * 0.72)), { joint: true });
        }
        // the flask hangs from the hand on side sx (an arm down from the shoulder); the ledger
        // leans on the other side
        const rbt = 0.2 * Rb, hbt = 0.36 * hb, zHand = zB + 0.45 * hb, bx = sx * (Rb + rbt - 0.01), by = -0.1 * Rb, rh = 0.14 * Rb, zF = zHand - hbt + 0.06 * Rb;
        const kF = lin(0xe8e4da), kLg = lin(0xd8c890);
        if (hi) {
          const hand = [bx, by, zHand];
          m.as('body', 'china', () => K.sweepPath(m, [[sx * 0.9 * Rb, -0.05 * Rb, zB + 0.57 * hb], [sx * 1.0 * Rb, -0.08 * Rb, zHand + 0.03 * Rb], hand], K.circle(0.13 * Rb, 10), kT, Y, {}), { joint: true });
          ball('body', 'china', hand, rh, kT, { n: 10, np: 4 });
          lathe('flask', 'china', [bx, by, zF], Z, [[0, 0.65 * rbt], [0.1 * hbt, rbt], [0.45 * hbt, rbt], [0.75 * hbt, 0.45 * rbt], [0.9 * hbt, 0.3 * rbt], [hbt, 0.38 * rbt]], 16, kF);
        } else {
          const a = sx * 0.95 * Rb, b = sx * (Rb + 2 * rbt - 0.01);
          box('flask', 'china', Math.min(a, b), Math.max(a, b), by - rbt, by + rbt, zF, zHand + rh, 0, kF, SHARP);
        }
        box('ledger', 'china', sx > 0 ? -(1.05 * Rb + 0.035) : N(1.05, 0.9) * Rb, sx > 0 ? -N(1.05, 0.9) * Rb : 1.05 * Rb + 0.035, -0.3 * Rb, 0.3 * Rb, z1 + 0.25 * hb, z1 + 0.55 * hb, N(0.004, 0), kLg);
        if (hi) { const e = -sx, xo = e * (1.05 * Rb + 0.035), z0 = z1 + 0.25 * hb, z3 = z1 + 0.55 * hb, bx9 = (y0, y9, za, zb9, t, k9) => box('ledger', 'china', Math.min(xo - e * 0.004, xo + e * t), Math.max(xo - e * 0.004, xo + e * t), y0 * Rb, y9 * Rb, za, zb9, 0.0008, k9, { seg: 1, as: { joint: true } }); bx9(-0.3, 0.3, z0 + 0.004, z3 - 0.004, 0.0015, lin(0x3a5a78)); bx9(-0.12, 0.12, z0 + (z3 - z0) * 0.3, z3 - 0.012, 0.0028, kWhite); for (const [a, b, q, w] of [[-0.06, 0.06, 0.78, 0.022], [-0.018, 0.018, 0.6, 0.1], [-0.07, 0.07, 0.54, 0.02], [-0.045, 0.045, 0.42, 0.02]]) bx9(a, b, z0 + (z3 - z0) * q, z0 + (z3 - z0) * (q + w), 0.0042, kBlack); for (let i = 0; i < 4; i++) bx9(0.3 - 0.045, 0.3, z0 + (z3 - z0) * (0.14 + i * 0.24), z0 + (z3 - z0) * (0.16 + i * 0.24), 0.003, kWhite); lathe('flask', 'china', [bx, by, zF + hbt * 0.985], Z, [[0, 0.26 * rbt], [0.05 * hbt, 0.3 * rbt], [0.07 * hbt, 0.2 * rbt]], 12, lin(0xb08a58), { sit: true }); m.as('flask', 'china', () => K.torus(m, [bx, by, zF + 0.8 * hbt], Z, 0.41 * rbt, 0.05 * rbt, 16, 5, lin(0xa83a2a)), { joint: true }); for (const g of [-1, 1]) m.as('flask', 'china', () => K.sweepPath(m, [0, 1, 2, 3].map((i) => { const a = g * (0.08 + 0.13 * i), q = 1.005 * rbt; return [bx + Math.sin(a) * q, by - Math.cos(a) * q, zF + hbt * (0.4 - 0.075 * i)]; }), K.circle(0.045 * rbt, 5), lin(0x2a4a78), Z, {}), { joint: true }); }
        meta = { mount: 'floor', clearance: { front: 0.3, back: 0, side: 0 } };
        break;
      }
      case 'shisa': {
        // one lion-dog on a plinth: seated body, head with a ring of curls for its mane, bulging eyes,
        // the snout, mouth open (right: the jaw drops) or shut (left), forelegs down to the plinth
        // (the outer one on a ball), the flame tail. Its features mirror by side: two make a pair.
        const sx = s.side === 'right' ? 1 : -1, open = s.side === 'right', u = H, hp = 0.16 * u;
        const kL = lin(pick([0xb05a32, 0xa84a2a, 0x8a8a84, 0xc8b8a0], R)), kP = lin(pick([0x8a8a84, 0x6a6a66, 0xa8a49a], R));
        box('plinth', 'granite', x0, x1, yf, yb, 0, hp, N(0.01, 0), kP);
        // (carved whole, js/furnish-softgoods.js F.sculpt: haunches, a deep chest, the broad head with its brows, cheeks and
        // muzzle; the mane in curls, each with its spiral cut in; teeth, a tongue; the tail up the back in flames)
        const S9 = H - hp, zB = hp - 0.003, tone = R(), glazed = tone < 0.45, mt = glazed ? 'china' : 'food', kB9 = glazed ? lin(pick([0xd8c8a4, 0xb8a27a, 0x6a8a78], R)) : kL, kM = glazed ? lin(pick([0x2e6a6e, 0x2f5a8a, 0x7a4a24, 0x3f7a4a], R)) : kL.map((v) => v * 0.8), kD9 = kL.map((v) => v * 0.45), P9 = (x, y, z) => [x * S9, y * S9 * 0.92, zB + z * S9], r9 = (v) => (Array.isArray(v) ? v.map((e) => e * S9) : v * S9);
        const el = (x, y, z, r, o9 = {}) => ({ c: P9(x, y, z), r: r9(r), ...o9, w: (o9.w == null ? 0.05 : o9.w) * S9 }), li = (a, b, ra, rb, o9 = {}) => ({ a: P9(...a), b: P9(...b), ra: ra * S9, rb: rb * S9, ...o9, w: (o9.w == null ? 0.04 : o9.w) * S9 }), both = (f) => [-1, 1].flatMap(f);
        if (!hi) { lathe('body', mt, P9(0, 0, 0), Z, [[0, 0.3 * S9], [0.2 * S9, 0.28 * S9], [0.5 * S9, 0.2 * S9]], 8, kB9); lathe('head', mt, P9(0, -0.04, 0.49), Z, [[0, 0.2 * S9], [0.18 * S9, 0.28 * S9], [0.4 * S9, 0.25 * S9], [0.507 * S9, 0.12 * S9]], 9, kM); }
        else {
          const up = (e) => (e === sx ? 0.115 : 0), L9 = [el(0, 0.07, 0.27, [0.165, 0.15, 0.25]), el(0, -0.06, 0.37, [0.15, 0.125, 0.18]), el(0, 0.13, 0.13, [0.19, 0.15, 0.135]), ...both((e) => [el(e * 0.15, 0.09, 0.135, [0.1, 0.165, 0.135], { w: 0.03 }), el(e * 0.19, -0.07, 0.04, [0.058, 0.1, 0.042], { w: 0.03 }), li([e * 0.105, -0.09, 0.36], [e * 0.125, -0.185, 0.07 + up(e)], 0.066, 0.046, { w: 0.03 }), el(e * 0.127, -0.225, 0.045 + up(e), [0.062, 0.075, 0.044], { w: 0.03 })]), ...both((e) => [-1, 0, 1].map((t) => el(e * 0.127 + t * 0.036, -0.288, 0.034 + up(e), [0.02, 0.028, 0.026], { w: 0.012 }))),
            el(0, -0.06, 0.7, [0.2, 0.185, 0.165], { w: 0.06 }), el(0, -0.2, 0.66, [0.125, 0.1, 0.06], { w: 0.04 }), ...both((e) => [el(e * 0.125, -0.155, 0.625, [0.066, 0.08, 0.066], { w: 0.03 }), li([e * 0.035, -0.232, 0.772], [e * 0.15, -0.185, 0.822], 0.03, 0.036, { w: 0.018, k: kM }), el(e * 0.062, -0.262, 0.65, [0.06, 0.05, 0.043], { w: 0.018 }), el(e * 0.205, -0.03, 0.8, [0.03, 0.045, 0.06], { w: 0.02 })]), el(0, -0.298, 0.7, [0.056, 0.036, 0.036], { w: 0.014 }), ...both((e) => [el(e * 0.04, -0.302, 0.693, [0.028, 0.026, 0.024], { w: 0.01 })]),
            ...(open ? [el(0, -0.185, 0.54, [0.105, 0.105, 0.04], { w: 0.03 }), el(0, -0.255, 0.595, [0.088, 0.13, 0.037], { sub: true, w: 0.012, k: lin(0x5a1a14) })] : [el(0, -0.185, 0.578, [0.108, 0.1, 0.042], { w: 0.02 }), li([-0.1, -0.29, 0.606], [0.1, -0.29, 0.606], 0.009, 0.009, { sub: true, w: 0.006, k: lin(0x4a1a14) })]),
            li([0, 0.19, 0.16], [sx * 0.02, 0.255, 0.4], 0.07, 0.066, { w: 0.03, k: kM }), li([sx * 0.02, 0.255, 0.4], [0, 0.23, 0.64], 0.062, 0.018, { w: 0.02, k: kM }), ...both((e) => [li([e * 0.04, 0.25, 0.32], [e * 0.125, 0.235, 0.52], 0.048, 0.014, { w: 0.02, k: kM }), li([e * 0.05, 0.24, 0.24], [e * 0.15, 0.22, 0.36], 0.04, 0.014, { w: 0.02, k: kM })])];
          // (the mane: rows of curls round the face and down the neck behind it)
          const curl = []; for (const [q, ra, y, r0, a0, a1] of [[11, 0.222, -0.045, 0.05, -52, 232], [9, 0.212, 0.055, 0.056, -50, 230], [6, 0.135, 0.125, 0.06, -20, 200], [1, 0, 0.125, 0.07, 0, 0]]) for (let i = 0; i < q; i++) { const a = (q > 1 ? a0 + ((a1 - a0) * i) / (q - 1) : 0) * D2R; curl.push([Math.cos(a) * ra, y, 0.7 + Math.sin(a) * ra * 0.98, r0, Math.cos(a) * (q > 1 ? 1 : 0), y < 0 ? -0.35 : y < 0.1 ? 0.35 : 1.3, Math.sin(a) * (q > 1 ? 1 : 0)]); } for (let i = 0; i < 5; i++) { const a = (-158 + 34 * i) * D2R; curl.push([Math.cos(a) * 0.13, -0.135 - 0.03 * Math.abs(Math.sin(a)), 0.475 + Math.sin(a) * 0.055, 0.04, Math.cos(a) * 0.4, -1, -0.2]); }
          F.sculpt(m, 'body', mt, L9.concat(curl.map(([x, y, z, r]) => el(x, y, z, r, { w: 0.012, k: kM }))), kB9, { n: 41 });
          for (const [x, y, z, r, dx, dy, dz] of curl) { const ax = unit([dx, dy, dz]), u9 = unit(cross(ax, Math.abs(ax[2]) > 0.9 ? X : Z)), v9 = cross(ax, u9), c9 = P9(x, y, z), rr = r * S9, pts = Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = t * 8.4, q = rr * (0.12 + 0.62 * t), h = Math.sqrt(Math.max(0, rr * rr - q * q)) * 1.005; return c9.map((v, d) => v + ax[d] * h + u9[d] * Math.cos(a) * q + v9[d] * Math.sin(a) * q); }); m.as('mane', mt, () => K.sweepPath(m, pts, K.circle(rr * 0.1, 5), kM.map((v) => v * 0.62), ax, {}), { joint: true }); }
          for (const e of [-1, 1]) { const q = e > 0 ? 1 : 0, p = P9(e * 0.083, -0.222, 0.735); ball('body', 'china', p, 0.034 * S9, glazed || tone < 0.7 ? kWhite : kB9.map((v) => Math.min(1, v * 1.25)), { n: 16, np: 7, a0: 18, a1: 86, ax: [0, -1, 0] }); ball('eye.' + q + '.pupil', 'china', add(p, [e * 0.003 * S9, -0.0235 * S9, 0]), 0.0155 * S9, kBlack, { n: 12, np: 7, a0: -84, a1: 84 }); m.as('eye.' + q, mt, () => K.torus(m, add(p, [0, -0.008 * S9, 0]), unit([e * 0.18, 1, -0.05]), 0.0335 * S9, 0.0075 * S9, 16, 6, kM), { joint: true }); lathe('eye.nostril', mt, P9(e * 0.026, -0.326, 0.7), [e * 0.25, -1, 0.1], [[-0.006 * S9, 0.0105 * S9], [0.0022 * S9, 0.009 * S9]], 9, kD9, { sit: true }); }
          const fang = (x, y, z, l, r) => lathe('fang', 'china', P9(x, y, z), [0, -0.06, l > 0 ? 1 : -1], [[0, r * S9], [Math.abs(l) * 0.55 * S9, r * 0.8 * S9], [Math.abs(l) * S9, r * 0.15 * S9]], 9, lin(0xf4ecd8));
          if (open) { for (const e of [-1, 1]) { fang(e * 0.07, -0.268, 0.632, -0.044, 0.0125); fang(e * 0.062, -0.255, 0.553, 0.034, 0.011); for (const t of [0.022, 0.047]) fang(e * t, -0.285 + t * 0.1, 0.628, -0.018, 0.0105); } F.sculpt(m, 'fang.tongue', mt === 'food' ? 'food' : 'china', [el(0, -0.21, 0.573, [0.045, 0.09, 0.016]), el(0, -0.285, 0.568, [0.034, 0.03, 0.013], { w: 0.02 })], lin(0xb8483c), { n: 14 }); }
          else for (const e of [-1, 1]) fang(e * 0.075, -0.281, 0.603, 0.034, 0.011);
          // (the outer paw rests on a ball, a net of cords on it)
          { const p = P9(sx * 0.127, -0.215, 0.066), rb = 0.068 * S9; ball('leg.ball', mt, p, rb, kM, { n: 20, np: 11, a0: -84, a1: 84 }); for (const a of [0, 60, 120]) m.as('leg.ball', mt, () => K.torus(m, p, [Math.cos(a * D2R), Math.sin(a * D2R), 0], rb * 1.0, rb * 0.055, 22, 5, kB9), { joint: true }); }
        }
        meta = { mount: 'floor', clearance: { front: 0.3, back: 0, side: 0 } };
        break;
      }

      // ================================================================ tabletop
      case 'vase': {
        const kV = R() < 0.4 ? lin(0xd8e8e8) : lin(s.colors.glaze), mV = kV[0] > 0.6 && kV[2] > 0.6 && kV[1] > 0.6 && R() < 0.5 ? 'glass' : 'china';
        const BLOOM = [0xc83a52, 0xf2f0ea, 0xe8c83a, 0xe8742a, 0xb85ab8, 0xf2a8b8];
        if (s.vase === 'bunch') {
          const hv = 0.45 * H, rv = Math.min(0.065, W * 0.25), rbl = Math.min(0.045, W * 0.15), ring = W / 2 - rbl - 0.004;
          const shp = F.rng((s.colors.seed | 0) + 4)() * 4 | 0, VP = [[[0, 0.72], [0.02, 0.78], [0.3, 1], [0.6, 0.93], [0.88, 0.62], [0.96, 0.62], [1, 0.76]], [[0, 0.62], [0.02, 0.68], [0.4, 0.8], [0.8, 0.96], [0.97, 1], [1, 0.98]], [[0, 0.56], [0.03, 0.6], [0.12, 0.42], [0.2, 0.5], [0.5, 1], [0.75, 0.86], [0.92, 0.6], [1, 0.74]], [[0, 0.9], [0.015, 0.96], [0.5, 0.97], [0.8, 0.98], [0.9, 0.86], [0.95, 0.7], [1, 0.72]]][shp].map(([a, b]) => [a * hv, b * rv]);
          if (!hi) lathe('vase', 'china', [0, 0, 0], Z, [[0, rv], [hv, rv]], 6, lin(s.colors.glaze)); else { const kz = lin(s.colors.glaze), P = eased(VP, 4), rm = VP[VP.length - 1][1], rf = radius(P); lathe('vase', 'china', [0, 0, 0], Z, [...P, [hv + 0.0012, rm - 0.002], [hv - 0.002, rm - 0.0045], [hv - 0.03, rm * 0.86], [hv - 0.031, rm * 0.3]], 36, kz); if (shp !== 1) for (const f of [0.3, 0.36]) m.as('vase', 'china', () => K.torus(m, [0, 0, f * hv], Z, rf(f * hv) - 0.0002, 0.0013, 40, 5, kz.map((v) => v * 0.45)), { joint: true }); else for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * Math.PI; bent('vase', 'china', [0.06, 0.12, 0.5, 0.88, 0.93].map((f) => [Math.cos(a) * (rf(f * hv) - 0.0008), Math.sin(a) * (rf(f * hv) - 0.0008), f * hv]), 0.0032, kz, 6, (q) => (q === 0 || q === 4 ? 0.3 : 1), X); } }
          const nb = 6 + Math.floor(R() * 3), kL = lin(0x3a6a3a); void nb;
          if (hi) {
            // (cut flowers, the shop's own)
            const Q9 = F.rng((s.colors.seed | 0) + 9), B9 = F.blooms(m, true, Q9, T), kd = ['rose', 'tulip', 'daisy', 'lily', 'hydrangea', 'rose'][s.colors.seed % 6], hx = { rose: [0xc83a52, 0xf2a8b8, 0xf2ece2], tulip: [0xe8c83a, 0xc83a52, 0xf2f0ea], daisy: [0xf6f2ea, 0xf0c8d4, 0xe8c83a], lily: [0xf2f0ea, 0xe8742a, 0xf2a8b8], hydrangea: [0x7a9ac8, 0xb0a0d0, 0xdce8d8] }[kd]; B9.bunch('bloom', 0, 0, hv - 0.0315, W / 2 - 0.004, H - hv + 0.0315, { kind: kd, k: hx[(s.colors.seed >> 3) % 3], mix: (s.colors.seed >> 5) % 3 === 0 });
          } else {
            box('stem', 'fabric', -0.02, 0.02, -0.02, 0.02, hv - 0.01, H - 0.12 * H - 2 * rbl + 0.01, 0, kL, SHARP);
            lathe('bloom', 'fabric', [0, 0, H - 0.12 * H - 2 * rbl], Z, [[0, ring * 0.95 + rbl], [0.12 * H + 2 * rbl, ring * 0.95 + rbl]], 8, lin(BLOOM[s.colors.seed % 6]));
            lathe('leaf', 'fabric', [0, 0, hv - 0.002], Z, [[0, rv], [0.03, rv]], 6, kL);
          }
        } else {
          // a bud vase: one stem, a leaf, one bloom
          const hv = 0.5 * H, r = W / 2 - 0.002, rbl = Math.min(0.025, r * 0.9);
          lathe('vase', mV, [0, 0, 0], Z, hi ? [...eased([[0, 0.84 * r], [0.03 * hv, 0.93 * r], [0.25 * hv, r], [0.48 * hv, 0.9 * r], [0.72 * hv, 0.42 * r], [0.92 * hv, 0.27 * r], [hv, 0.36 * r]], 4), [hv + 0.003, 0.35 * r], [hv + 0.001, 0.28 * r], [hv - 0.014, 0.2 * r], [hv - 0.0145, 0.05 * r]] : [[0, r], [hv + 0.004, r]], N(32, 8), kV, mV === 'glass' ? { as: { solid: false } } : {});
          const top = [hi ? 0.006 : 0, 0, H - rbl * 0.8], kl = lin(0x3a6a3a), kb = pick(BLOOM, R); if (!hi) { rod('stem', 'fabric', [0, 0, hv - 0.012], sub(top, [0, 0, rbl * 0.5]), 0.0025, kl, { n: 5 }); ball('bloom', 'fabric', top, rbl, lin(kb), { sq: 0.8, n: 6, np: 5 }); }
          else { const Q9 = F.rng((s.colors.seed | 0) + 9), B9 = F.blooms(m, true, Q9, T), kd = ['rose', 'tulip', 'daisy', 'lily', 'sun'][s.colors.seed % 5], lean = kd === 'daisy' || kd === 'sun' || kd === 'lily' ? [0.25, -0.6, 0.85] : [0.12, -0.2, 1], ax = unit(lean), p = add(top, [0, 0, -rbl * 0.25]); const e2 = add(p, scl(ax, rbl * (kd === 'sun' || kd === 'daisy' ? 0.05 : -0.3))), e0 = [0, 0, hv - 0.0135], lb = (e2[2] - e0[2]) * 0.45, e1 = add(e2, scl(ax, -lb)); e1[0] *= 0.6; e1[1] = Math.max(-0.006, Math.min(0.006, e1[1])); bent('stem', 'fabric', Array.from({ length: 13 }, (_, q) => { const t = q / 12; return [0, 1, 2].map((d) => (1 - t) * (1 - t) * e0[d] + 2 * t * (1 - t) * e1[d] + t * t * e2[d]); }), 0.0019, kl, 7, null, X); B9.head('bloom', kd, p, ax, rbl * 0.98, lin(kd === 'sun' ? 0xe8b020 : kb)); const cup = { rose: [-0.92, -0.5, 0.63], tulip: [-1.05, -0.76, 0.46], lily: [-0.95, -0.6, 0.17], daisy: [-0.75, -0.32, 0.2], sun: [-0.5, -0.04, 0.52] }[kd]; if (cup) lathe('bloom', 'felt', add(p, scl(ax, rbl * cup[0])), ax, [[0, 0.0016], [rbl * (cup[1] - cup[0]) * 0.45, rbl * cup[2] * 0.72], [rbl * (cup[1] - cup[0]), rbl * cup[2]], [rbl * (cup[1] - cup[0]) * 0.8, rbl * cup[2] * 0.3]], 9, kl); for (const [t, a, l] of [[0.22, 0.4, 0.05], [0.4, 3.4, 0.042], [0.55, 1.9, 0.032]]) B9.blade('stem', 'felt', [-0.002, 0.002, hv + (H - hv) * t], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.75], Math.min(l, H * 0.2), 0.016, kl.map((v) => v * (0.9 + t * 0.5)), 0.0012); }
        }
        break;
      }
      case 'luckycat': {
        // a beckoning cat: its round body and big head, one paw up (side), the other on a gold coin, a red collar with
        // a bell, ears pink inside, its face and patches brushed on
        const u = H, sx = s.side === 'right' ? 1 : -1, hk = pick([0xf4f2ec, 0xf4f2ec, 0xf4f2ec, 0xd8b050, 0x2a2a2a, 0xe8a8b8], R), kK = lin(hk), kCol = lin(0xc8281e), dark = hk === 0x2a2a2a, kInk = dark ? kGold : lin(0x1a1412), kP = lin(0xf09aa8);
        const bp = eased([[0, 0.29 * u], [0.02 * u, 0.33 * u], [0.09 * u, 0.36 * u], [0.22 * u, 0.335 * u], [0.36 * u, 0.26 * u], [0.45 * u, 0.2 * u], [0.49 * u, 0.17 * u]], 3); lathe('body', 'gloss', [0, 0, 0], Z, bp, N(28, 6), kK);
        const Rh = 0.24 * u, zc = 0.45 * u + Rh * 0.88;
        if (!hi) lathe('head', 'gloss', [0, 0, 0.445 * u], Z, [[0, Rh], [H - 0.445 * u, Rh]], 12, kK);
        else {
          // (the head a little wider than high: a turned shape, so its face can be painted on)
          const hp = Array.from({ length: 13 }, (_, i) => { const t = 0.12 + (i / 12) * (Math.PI - 0.24); return [zc - Math.cos(t) * Rh * 0.88, Math.pow(Math.sin(t), 0.88) * Rh * 1.1]; }), z0 = hp[0][0]; lathe('head', 'gloss', [0, 0, z0], Z, hp.map(([z, r]) => [z - z0, r]), 28, kK);
          const A = painter([0, 0, 0], radius(hp)), B = painter([0, 0, 0], radius(bp)), L = 0.001;
          for (const ex of [-1, 1]) { const q = ex > 0 ? 1 : 0, ax = unit([ex * 0.42, 0, 1]), b = [ex * 0.135 * u, 0.0, zc + 0.115 * u], h = (u - b[2] - 0.004) / ax[2]; lathe('ear.' + q, 'gloss', b, ax, eased([[0, 0.085 * u], [h * 0.45, 0.056 * u], [h * 0.85, 0.02 * u], [h, 0.007 * u]], 2), 14, kK); lathe('ear.in.' + q, 'gloss', add(b, [ex * 0.012 * u, -0.026 * u, 0.012 * u]), ax, eased([[0, 0.066 * u], [h * 0.45, 0.041 * u], [h * 0.8, 0.012 * u]], 2), 12, kP);
            A.stroke('eye.' + q, 'gloss', [[ex * 0.05 * u, zc + 0.015 * u], [ex * 0.075 * u, zc + 0.05 * u], [ex * 0.115 * u, zc + 0.052 * u], [ex * 0.145 * u, zc + 0.02 * u]], (t) => 0.021 * u * Math.sin(Math.PI * (0.15 + 0.7 * t)), L, kInk, 9);
            for (let e = 0; e < 3; e++) A.stroke('head.whisker.' + q + e, 'gloss', [[ex * 0.12 * u, zc - (0.02 + e * 0.028) * u], [ex * 0.21 * u, zc - (0.008 + e * 0.036) * u]], (t) => 0.008 * u * (1.15 - t * 0.5), L * 1.4, kInk, 4);
            if (q) A.stroke('head.mouth', 'gloss', [[-0.058, 0.066], [-0.04, 0.084], [-0.012, 0.082], [0, 0.062], [0.012, 0.082], [0.04, 0.084], [0.058, 0.066]].map(([a, b]) => [a * u, zc - b * u]), () => 0.011 * u, L * 1.9, kInk, 14); A.dab('head.cheek.' + q, 'gloss', ex * 0.14 * u, zc - 0.045 * u, (t) => [Math.cos(t) * 0.026 * u, Math.sin(t) * 0.018 * u], L * 0.5, kP, 12); }
          A.dab('head.nose', 'gloss', 0, zc - 0.045 * u, (t) => [Math.cos(t) * 0.022 * u, Math.sin(t) * 0.014 * u + (Math.sin(t) < 0 ? 0 : 0)], L * 1.6, lin(0xe05a6a), 10); if (hk === 0xf4f2ec) { const a = R() < 0.5 ? 1 : -1; A.dab('head.patch', 'gloss', a * 0.13 * u, zc + 0.12 * u, (t) => [Math.cos(t) * 0.07 * u, Math.sin(t) * 0.042 * u], L * 0.6, lin(0xe08a2a), 16); B.dab('body.patch', 'gloss', -a * 0.2 * u, 0.2 * u, (t) => [Math.cos(t) * 0.07 * u, Math.sin(t) * 0.085 * u], L * 0.6, lin(0x2a2422), 16); }
          // (the raised arm: thick at the shoulder, bent at the wrist, the pads of its paw forward)
          m.as('paw', 'gloss', () => K.sweepPath(m, [[sx * 0.215 * u, -0.06 * u, 0.345 * u], [sx * 0.265 * u, -0.1 * u, 0.42 * u], [sx * 0.31 * u, -0.13 * u, 0.55 * u], [sx * 0.315 * u, -0.145 * u, 0.67 * u], [sx * 0.312 * u, -0.155 * u, 0.74 * u], [sx * 0.31 * u, -0.168 * u, 0.785 * u], [sx * 0.309 * u, -0.178 * u, 0.808 * u], [sx * 0.309 * u, -0.182 * u, 0.814 * u]], K.circle(0.056 * u, 14), kK, [0, 1, 0], { scale: [1.2, 1.12, 0.95, 0.95, 1.12, 0.98, 0.6, 0.2] }), { joint: true });
          m.as('paw.low', 'gloss', () => K.sweepPath(m, [[-sx * 0.222 * u, -0.1 * u, 0.36 * u], [-sx * 0.24 * u, -0.2 * u, 0.3 * u], [-sx * 0.17 * u, -0.325 * u, 0.255 * u], [-sx * 0.11 * u, -0.36 * u, 0.25 * u], [-sx * 0.085 * u, -0.372 * u, 0.25 * u], [-sx * 0.078 * u, -0.375 * u, 0.25 * u]], K.circle(0.055 * u, 12), kK, [0, 0, 1], { scale: [0.9, 1.1, 1, 1, 0.65, 0.2] }), { joint: true });
          for (const ex of [-1, 1]) m.as('foot.' + (ex > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, [[ex * 0.17 * u, -0.258 * u, 0.054 * u], [ex * 0.17 * u, -0.32 * u, 0.055 * u], [ex * 0.168 * u, -0.37 * u, 0.053 * u], [ex * 0.167 * u, -0.383 * u, 0.053 * u]], K.circle(0.052 * u, 12), kK, [1, 0, 0], { scale: [1, 1, 0.7, 0.25] }), { joint: true });
          // (the coin: a long gold oval, its rim proud, marks on it)
          const cx = -sx * 0.02 * u, co = (f, y0, y1, k) => m.as('koban', 'gloss', () => K.sweepPath(m, [[cx, y0, 0.16 * u], [cx, y1, 0.165 * u]], Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * 2 * Math.PI; return [Math.cos(t) * 0.075 * u * f, Math.sin(t) * 0.125 * u * f]; }), k, [1, 0, 0]), { joint: true, sharp: true }); co(1, -0.33 * u, -0.372 * u, kGold); co(0.82, -0.36 * u, -0.377 * u, lin(0xa87a28)); for (const e of [-0.05, 0, 0.05]) box('koban.mark', 'gloss', cx - 0.034 * u, cx + 0.034 * u, -0.366 * u - Math.max(0.0032, 0.02 * u), -0.366 * u, (0.164 + e) * u - Math.max(0.0016, 0.007 * u), (0.164 + e) * u + Math.max(0.0016, 0.007 * u), 0, kGold, SHARP);
          m.as('collar', 'fabric', () => K.torus(m, [0, 0, 0.462 * u], Z, 0.198 * u, 0.02 * u, 28, 8, kCol), { joint: true }); ball('collar.bell', 'brass', [0, -0.225 * u, 0.44 * u], 0.036 * u, kGold, { n: 14, np: 7 });
        }
        break;
      }
      case 'daruma': {
        // an egg of red paper-mache with a pale face, one eye filled in, brows and whiskers brushed on, gold on its belly
        const Rr = W / 2, hk = pick([0xc8281e, 0xc8281e, 0xc8281e, 0xd8b050, 0xf2f0ea, 0x2a2a2a], R), kR = lin(hk);
        const ts = [0, 0.03, 0.1, 0.3, 0.5, 0.7, 0.85, 0.95, 1], rs = [0.62, 0.76, 0.88, 1, 0.97, 0.85, 0.63, 0.38, 0.1], prof = eased(ts.map((t, q) => [t * H, rs[q] * Rr]), 3);
        lathe('body', 'gloss', [0, 0, 0], Z, prof, N(52, 8), kR);
        if (hi) {
          const A = painter([0, 0, 0], radius(prof)), g = Rr, zf = 0.6 * H, L = 0.00095, kF = lin(hk === 0xf2f0ea ? 0xf0c8a8 : 0xf4ead8), kInk = lin(0x14110f), kLine = hk === 0x2a2a2a || hk === 0xc8281e ? kGold : lin(0x8a5a1a);
          A.dab('face', 'gloss', 0, zf, (t) => { const c = Math.cos(t), v = Math.sin(t); return [c * 0.6 * g * (1 - 0.1 * v), v * 0.42 * g - (v > 0 ? 0.09 * g * Math.exp(-c * c * 14) : 0)]; }, L, kF, 32);
          for (const ex of [-1, 1]) { const q = ex > 0 ? 1 : 0; A.dab('eye.' + q, 'gloss', ex * 0.24 * g, zf + 0.08 * g, (t) => [Math.cos(t) * 0.155 * g, Math.sin(t) * 0.155 * g], L * 2, kWhite, 18); if (ex > 0) A.dab('eye.pupil', 'gloss', ex * 0.235 * g, zf + 0.08 * g, (t) => [Math.cos(t) * 0.1 * g, Math.sin(t) * 0.1 * g], L * 3, kInk, 16);
            A.stroke('eye.ring.' + q, 'gloss', Array.from({ length: 9 }, (_, e) => [ex * 0.24 * g + Math.cos(0.4 + e * 0.7) * 0.158 * g, zf + 0.08 * g + Math.sin(0.4 + e * 0.7) * 0.158 * g]), () => 0.022 * g, L * 3, kInk, 18);
            A.stroke('face.brow.' + q, 'gloss', [[ex * 0.08 * g, zf + 0.2 * g], [ex * 0.2 * g, zf + 0.33 * g], [ex * 0.38 * g, zf + 0.34 * g], [ex * 0.5 * g, zf + 0.2 * g]], (t) => 0.1 * g * Math.sin(Math.PI * (0.12 + t * 0.8)), L * 2.6, kInk, 10);
            for (const [e, a, b, d] of [[0, 0.3, 0.44, 0.0], [1, 0.27, 0.44, -0.1], [2, 0.22, 0.38, -0.2]]) A.stroke('face.beard.' + q + e, 'gloss', [[ex * a * g * 0.6, zf - 0.13 * g + d * 0.4 * g], [ex * (a + 0.06) * g, zf - 0.1 * g + d * 0.7 * g], [ex * (b + 0.06) * g, zf - 0.02 * g + d * 1.2 * g]], (t) => 0.05 * g * (1.05 - t), L * (2 + e * 0.7), kInk, 7);
            for (const [e, r1] of [[0, 0.2], [1, 0.13], [2, 0.065]]) A.stroke('body.scroll.' + q + e, 'gloss', Array.from({ length: 7 }, (_, y) => [ex * (0.62 - Math.cos(y * 0.6) * r1) * g, 0.24 * H + Math.sin(y * 0.6) * r1 * g * 1.2]), (t) => 0.034 * g * (0.6 + Math.sin(Math.PI * t) * 0.6), L * 1.4, kLine, 10); }
          A.dab('face.nose', 'gloss', 0, zf - 0.04 * g, (t) => [Math.cos(t) * 0.07 * g, Math.sin(t) * 0.05 * g], L * 2, lin(0xe0a890), 12); A.stroke('face.mouth', 'gloss', [[-0.13 * g, zf - 0.19 * g], [0, zf - 0.23 * g], [0.13 * g, zf - 0.19 * g]], (t) => 0.045 * g * Math.sin(Math.PI * (0.1 + 0.8 * t)), L * 2, lin(0xa82a20), 8);
          A.dab('body.seal', 'gloss', 0, 0.2 * H, (t) => [Math.cos(t) * 0.17 * g, Math.sin(t) * 0.17 * g], L * 1.4, kLine, 18); for (const [a, b, d] of [[[-0.09, 0.05], [0.09, 0.05], 0.03], [[-0.07, -0.02], [0.07, -0.02], 0.028], [[0, 0.11], [0, -0.1], 0.03], [[-0.1, -0.09], [0.1, -0.09], 0.03]]) A.stroke('body.seal', 'gloss', [[a[0] * g, 0.2 * H + a[1] * g], [b[0] * g, 0.2 * H + b[1] * g]], () => d * g, L * 2.4, hk === 0xd8b050 ? lin(0x8a1a14) : kR, 2);
        }
        break;
      }
      case 'tentcard': {
        // a clear tent standing on its two edges, a printed card in each face
        const t = 0.003, yA = yf + 0.004, yB = yb - 0.004;
        const v0 = unit([0, -yA, H]), lift = (t / 2) * Math.abs(v0[1]);
        const faces = [[[0, yA, lift], [0, 0, H - lift]], [[0, yB, lift], [0, 0, H - lift]]];
        if (hi) faces.forEach(([A, B], j) => {
          tslab('card.' + j, 'plastic', x0 + 0.002 * j, x1 - 0.002 * j, A, B, t, lin(0xe8f0f2), { sharp: true });
          const nrm = normalOf(A, B), o = (nrm[1] < 0) === (A[1] < 0) ? 1 : -1, L = Math.hypot(...sub(B, A));
          // (the card: a colored head with a word on it, a picture, a line under it, a stripe at the foot)
          const sd = s.colors.seed | 0, q9 = sd % 4, v9 = scl(sub(B, A), 1 / L), n9 = scl(nrm, o), cw = x1 - x0, kH = lin(s.colors.accent), kP = lin([0xf6f2e6, 0xf2e8c8][(sd >> 2) % 2]), kD = lin(0x2a2420), kW = lin(0xfaf6ec), fr = (at, x9 = 0) => ({ o: add(add(A, scl(v9, L * at)), [x9 * (j ? -1 : 1), 0, 0]), u: [j ? -1 : 1, 0, 0], v: v9, w: n9 }), nm = 'print.' + j;
          plate(nm, 'paper', x0 + 0.004, x1 - 0.004, A, B, 0.003, kP, o * 0.0028, 0.006, 0.007, SHARP); plate(nm, 'paper', x0 + 0.004, x1 - 0.004, A, B, 0.003, kH, o * 0.0034, L * 0.735, 0.007, SHARP); plate(nm, 'paper', x0 + 0.004, x1 - 0.004, A, B, 0.003, kH, o * 0.0034, 0.006, L * 0.95 - 0.007, SHARP);
          const S9 = [['TODAY', 'HOT SOUP', 'WITH BREAD'], ['NEW', 'LEMON CAKE', 'BY THE SLICE'], ['TRY ONE', 'ICED COFFEE', 'FREE REFILL'], ['RESERVED', 'THANK YOU', '']][q9], face = 0.0043, W9 = (t, at, h, k, e = 0) => F.flatWords(m, nm, 'paper', t, fr(at), h, k, { mid: true, d: face + e + 0.0009, wide: cw - 0.022 });
          W9(S9[0], 0.843, L * 0.11, kW, 0.0006); W9(S9[1], 0.245, L * 0.09, kD); if (S9[2]) W9(S9[2], 0.135, L * 0.05, kH);
          const e = Math.min(cw * 0.27, L * 0.17), art = (P, k, k2, l = 0) => F.motif(m, nm, 'paper', fr(0.515), P.map((p) => [p, 0]), e, k, k2 || k, 0.003, face + 0.0007 + l * 0.0005), arc = (a, b, rx, ry, x, y, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; }), PI = Math.PI;
          if (q9 === 0) { art([arc(PI, 2 * PI, 0.95, 0.85, 0, 0, 12)], kH); art([arc(0, 2 * PI - 0.52, 0.95, 0.2, 0, 0.02, 11)], lin(0xe8822a), null, 1); art([[[-0.4, -0.98], [0.4, -0.98], [0.32, -0.78], [-0.32, -0.78]]], kH); for (const x of [-0.42, 0, 0.42]) art([[[x - 0.08, 0.34], [x + 0.06, 0.34], [x + 0.15, 0.6], [x + 0.01, 0.6]], [[x + 0.01, 0.6], [x + 0.15, 0.6], [x + 0.08, 0.92], [x - 0.05, 0.92]]], lin(0xb8b0a4)); }
          else if (q9 === 1) { art([[[-0.95, -0.72], [0.8, -0.72], [0.8, 0.28], [-0.95, 0.02]]], lin(0xf0cc5a)); art([[[-0.95, -0.42], [0.8, -0.3], [0.8, -0.16], [-0.95, -0.3]], [[-0.95, 0.02], [0.8, 0.28], [0.8, 0.52], [-0.95, 0.16]]], lin(0xfffaf0), null, 1); art([arc(0, 2 * PI - 0.6, 0.2, 0.2, 0.5, 0.66, 10)], lin(0xe8b820), null, 2); art([[[-1.1, -0.86], [1, -0.86], [1.08, -0.72], [-1.18, -0.72]]], kH); }
          else if (q9 === 2) { art([[[0.16, 0.5], [0.28, 0.5], [0.56, 1.12], [0.44, 1.12]]], lin(0xc83a32)); art([[[-0.44, -0.95], [0.44, -0.95], [0.64, 0.72], [-0.64, 0.72]]], lin(0xb8ccd2)); art([[[-0.37, -0.86], [0.37, -0.86], [0.53, 0.44], [-0.53, 0.44]]], lin(0x4a2a18), null, 1); art([[[-0.38, 0.1], [-0.08, 0.2], [-0.18, 0.5], [-0.46, 0.38]], [[0.06, 0], [0.36, 0.04], [0.34, 0.34], [0.03, 0.3]], [[-0.24, -0.3], [0.04, -0.24], [-0.02, 0.04], [-0.3, -0.04]]], lin(0xb09078), null, 2); }
          else { art([arc(0, 2 * PI - 0.4, 0.95, 0.95, 0, 0, 15)], lin(0xe2ddd0)); art([arc(0, 2 * PI - 0.4, 0.62, 0.62, 0, 0, 15)], lin(0xf8f5ec), null, 1); for (const [x, w] of [[-1.24, 0.06], [1.24, 0.06]]) art([[[x - w, -0.85], [x + w, -0.85], [x + w * 0.8, 0.2], [x - w * 0.8, 0.2]]], lin(0x8a8c90)); art([-1.4, -1.28, -1.16].map((x) => [[x - 0.045, 0.2], [x + 0.05, 0.2], [x + 0.05, 0.64], [x - 0.045, 0.64]]).concat([[[1.16, 0.2], [1.3, 0.2], [1.33, 0.6], [1.2, 0.92]]]), lin(0x8a8c90)); }
        });
        else box('card', 'plastic', x0, x1, yA - 0.002, yB + 0.002, 0, H, 0, lin(0xe8f0f2), SHARP);
        break;
      }
      case 'tipjar': {
        // a glass jar, bills and coins in it, a paper label round it
        const r = W / 2 - 0.002;
        if (!hi) lathe('jar', 'glass', [0, 0, 0], Z, [[0, r], [H, r]], 8, lin(0xdcecec), NONSOLID);
        else {
          // (thick glass, a rolled mouth; folded bills pushed in, change in a heap at the bottom; a card tied on with string)
          const kG = lin(0xdcecec); lathe('jar', 'glass', [0, 0, 0], Z, eased([[0, r * 0.86], [0.004, r * 0.96], [0.014, r], [H * 0.72, r], [H * 0.82, r * 0.93], [H * 0.87, r * 0.82]], 3).concat([[H * 0.9, r * 0.8], [H * 0.905, r * 0.84], [H * 0.925, r * 0.84], [H * 0.93, r * 0.8], [H * 0.97, r * 0.81], [H * 0.985, r * 0.85], [H, r * 0.83], [H * 0.992, r * 0.77]]), 40, kG, { as: { solid: false } }); lathe('jar', 'glass', [0, 0, 0.0035], Z, [[0, r * 0.84], [0.003, r * 0.9]], 32, kG);
          const Q9 = F.rng((s.colors.seed | 0) + 11), rI = r - 0.004; for (let i = 0; i < 26; i++) { const l = Math.floor(i / 9), a = i * 2.39996, q = (rI - 0.013) * Math.sqrt(((i % 9) + 0.4) / 9), rc = [0.0095, 0.0105, 0.0121][i % 3], t = unit([(Q9() - 0.5) * 0.7, (Q9() - 0.5) * 0.7, 2]); lathe('cash.bill', i % 4 === 1 ? 'brass' : 'chrome', [Math.cos(a) * q, Math.sin(a) * q, 0.0065 + l * 0.0042 + Q9() * 0.002], t, [[0, rc - 0.0003], [0.0003, rc], [0.0017, rc], [0.002, rc - 0.0008], [0.0017, rc - 0.0014]], 14, i % 4 === 1 ? lin(0xb8683a) : i % 5 === 2 ? kGold : lin(0xc8ccce)); }
          const zb = 0.012, hb = Math.min(H * 0.8, 0.13); for (let i = 0; i < 5; i++) { const a = -0.5 + i * 1.15 + Q9() * 0.5, c = Math.cos(a), sn = Math.sin(a), y0 = -0.02 + i * 0.0105, ph = Q9() * 6, w = 0.029, hh = hb * (0.78 + 0.3 * Q9()), g = [0x9ab088, 0xa8b890, 0x8ea684][i % 3]; F.sheet(m, true, 'cash.bill', 'paper', (u, v) => { const x = (u - 0.5) * 2 * w * 0.86, b = 0.011 * Math.cos((u - 0.5) * 3.4) + 0.004 * Math.sin(v * 5 + ph + u * 2) - 0.005, y = y0 * 0.75 + b, l = Math.min(1, (rI - 0.002) / Math.hypot(x, y)); return [(x * Math.cos(a * 0.35) - y * Math.sin(a * 0.35)) * l, (x * Math.sin(a * 0.35) + y * Math.cos(a * 0.35)) * l, zb + v * hh + (1 - v) * 0.0022 * Math.sin(u * 7 + i * 1.7)]; }, lin(g), { nu: 12, nv: 14, t: 0.0009, paint: (p, q) => lin(p === 0 || p === 11 || q === 13 ? 0xd8dcc4 : Math.hypot((p - 5.5) / 3.2, (q - 9) / 2.6) < 1 ? 0x5a7458 : (p + q) % 5 === 0 ? 0x7e9874 : g) }); void c; void sn; }
          const zl = H * 0.46, yl = -r - 0.0035, cw = Math.min(0.043, r * 0.72), ch = Math.min(0.026, H * 0.15); box('label', 'paper', -cw, cw, yl - 0.0006, yl + 0.0006, zl - ch, zl + ch, 0, kWhite, SHARP); F.flatWords(m, 'label', 'paper', 'THANK YOU', { o: [0, yl - 0.0007, zl + ch * 0.3], u: X, v: Z, w: [0, -1, 0] }, ch * 0.62, lin(s.colors.accent), { mid: true, d: 0.0002, wide: cw * 1.75 }); m.as('label', 'paper', () => { const P = Array.from({ length: 22 }, (_, i) => { const q = (i / 22) * 2 * Math.PI; return [0.0065 * Math.sin(q) ** 3, 0.00041 * (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q))]; }), o = [0, yl - 0.0009, zl - ch * 0.45]; P.forEach(([a, b], i) => { const [e, g] = P[(i + 1) % 22]; m.tri(o, [e, o[1], o[2] + g], [a, o[1], o[2] + b], [0, -1, 0], lin(0xc83a3a)); }); }, { joint: true, solid: false }); const zs = zl + ch - 0.004; m.as('label', 'fabric', () => K.torus(m, [0, 0, zs], Z, r + 0.0012, 0.0014, 40, 6, lin(0xb89a68)), { joint: true }); for (const g of [-1, 1]) lathe('label', 'fabric', [g * (cw - 0.006), yl + 0.0045, zs], [0, -1, 0], [[0, 0.0016], [0.0062, 0.0016]], 8, lin(0xb89a68));
        }
        break;
      }
      case 'bell': {
        // a service bell: a base, the chrome dome, the plunger
        const Rr = W / 2, kB = lin(pick([0x2a2a2a, 0x6a4a32, 0xd8b050], R));
        lathe('base', 'plastic', [0, 0, 0], Z, hi ? eased([[0, Rr * 0.95], [0.003, Rr], [0.008, Rr], [0.011, Rr * 0.94], [0.014, Rr * 0.95], [0.018, Rr * 0.84]], 2) : [[0, Rr], [0.012, Rr], [0.018, Rr * 0.85]], N(40, 6), kB);
        const Rd = Rr * 0.82, hd = H - 0.025;
        const prof = [];
        const nq = N(14, 6); if (hi) prof.push([-0.0002, Rd * 1.02], [0.0016, Rd * 1.03]); for (let i = hi ? 1 : 0; i <= nq; i++) { const a = (i / nq) * 80 * D2R; prof.push([Math.sin(a) * (hd - 0.018), Rd * Math.cos(a)]); }
        lathe('dome', 'chrome', [0, 0, 0.016], Z, prof, N(44, 6), kC); if (hi) lathe('plunger', 'chrome', [0, 0, 0.016 + (hd - 0.018) * 0.975], Z, [[0, 0.0085], [0.0016, 0.0082], [0.003, 0.0055]], 18, kC);
        rod('plunger', 'chrome', [0, 0, 0.016 + (hd - 0.018) * 0.95], [0, 0, H - 0.006], 0.003, kC, { n: 6 });
        ball('plunger.knob', 'chrome', [0, 0, H - 0.0065], 0.0065, kC, { n: N(18, 4), np: N(9, 4) });
        break;
      }
      case 'cashtray': {
        // a change tray: a shallow rimmed tray, a nubbed mat in it, a few coins
        const kT = lin(pick([0x2a2a2a, 0x8a2a22, 0x2a3a4a, 0x6a4a32], R));
        openBox('tray', 'plastic', x0, x1, yf, yb, 0, H, kT, { t: 0.006, floorT: 0.004, over: true });
        if (hi) {
          box('mat', 'rubber', x0 + 0.007, x1 - 0.007, yf + 0.007, yb - 0.007, 0.0035, 0.0072, 0, kT.map((v) => v * 1.4), SHARP);
          for (let a = 0, nx = Math.floor((W - 0.03) / 0.011), ny = Math.floor((D - 0.03) / 0.011); a < nx; a++) for (let b = 0; b < ny; b++) lathe('mat', 'rubber', [((a + 0.5) / nx - 0.5) * (W - 0.03), ((b + 0.5) / ny - 0.5) * (D - 0.03), 0.0071], Z, [[0, 0.0026], [0.0012, 0.0011]], 5, kT.map((v) => v * 1.6));
          for (let i = 0; i < 3; i++) lathe('coin.' + i, 'brass', [x0 + 0.04 + i * 0.045, (R() - 0.5) * 0.03, 0.0078], Z, [[0, 0.0106 + 0.002 * i], [0.0004, 0.011 + 0.002 * i], [0.0029, 0.011 + 0.002 * i], [0.0033, 0.0102 + 0.002 * i], [0.0029, 0.0094 + 0.002 * i]], 22, i === 1 ? kGold : lin(0xc8ccce));
        }
        break;
      }
    }
    return Object.assign({ probes }, meta);
  }
})();
