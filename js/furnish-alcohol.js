// Alcohol for the furniture catalog (FURNITURE_GUIDE.md 6.11; section 14.1, family 8): a bottle
// library (F.bottle: wine, round and square liquor, gin, decanter, sake isshobin and 720 ml, awamori,
// beer bottle and can, shochu jug; each its glass color, the liquid to its fill line, a label band
// from a made-up palette, never a real brand, and its cap), F.bottleRun to fill a shelf with a mix,
// and the arrangements family: a wall of bottle shelves, a cubby wine rack, stacked crates (beer or
// sake), awamori kame jars on a platform, and a stack of komodaru (straw-wrapped sake barrels).
// Loads after js/furnish-equipment.js (it borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, revolve } = K;
  const pick = F.pick;

  // ---- the bottles. prof: [z / h, r / R] from the foot to the lip; sh: shoulder (where the body ends,
  // a fraction of h); n: sides (4 square, 6 gin's hexagon); glass, liquid, cap kinds; lab: the label's
  // band [from, to] as fractions of h.
  const CLEAR = 0xdfe8e4, GREEN = 0x2a4a2a, BROWN = 0x5a3416, BLUE = 0x2a4a7a;
  const BOTTLE = {
    wine: { h: 0.3, R: 0.038, n: 10, sh: 0.62, prof: [[0, 0.92], [0.012, 1], [0.62, 1], [0.7, 0.8], [0.76, 0.4], [0.79, 0.34], [1, 0.32]], glass: [GREEN, GREEN, BROWN, CLEAR], liquid: [0x4a0a14, 0x5a1020, 0xd8c890], cap: 'foil', lab: [0.18, 0.5] },
    round: { h: 0.28, R: 0.043, n: 10, sh: 0.66, prof: [[0, 0.95], [0.012, 1], [0.66, 1], [0.74, 0.72], [0.79, 0.36], [0.92, 0.34], [1, 0.34]], glass: [CLEAR], liquid: [0xa0601a, 0x8a4a10, 0xc08030, 0x3a1a0a], cap: 'screw', lab: [0.2, 0.55] },
    square: { h: 0.27, R: 0.048, n: 4, sh: 0.68, prof: [[0, 0.95], [0.012, 1], [0.68, 1], [0.76, 0.6], [0.8, 0.3], [1, 0.28]], glass: [CLEAR], liquid: [0xa0601a, 0x6a3a10, 0xd8b060], cap: 'screw', lab: [0.25, 0.6] },
    gin: { h: 0.3, R: 0.04, n: 6, sh: 0.72, prof: [[0, 0.95], [0.012, 1], [0.72, 1], [0.8, 0.52], [0.85, 0.34], [1, 0.34]], glass: [CLEAR, BLUE, 0x3a6a5a], liquid: [0xe8f0f0, 0x2a8a3a, 0xb82a26], cap: 'screw', lab: [0.3, 0.6] },
    decanter: { h: 0.26, R: 0.055, n: 10, sh: 0.55, prof: [[0, 0.7], [0.02, 0.82], [0.3, 1], [0.55, 0.95], [0.7, 0.5], [0.8, 0.3], [0.86, 0.3]], glass: [CLEAR], liquid: [0x8a4a10, 0xa0601a], cap: 'stopper', lab: null },
    isshobin: { h: 0.4, R: 0.053, n: 10, sh: 0.6, prof: [[0, 0.95], [0.01, 1], [0.6, 1], [0.72, 0.7], [0.8, 0.35], [0.83, 0.3], [1, 0.3]], glass: [BROWN, GREEN, BROWN], liquid: [0xe8e4c8], cap: 'screw', lab: [0.2, 0.58] },
    yongobin: { h: 0.3, R: 0.04, n: 10, sh: 0.6, prof: [[0, 0.95], [0.012, 1], [0.6, 1], [0.72, 0.7], [0.8, 0.36], [0.83, 0.31], [1, 0.31]], glass: [BROWN, GREEN, BLUE, CLEAR], liquid: [0xe8e4c8], cap: 'screw', lab: [0.2, 0.56] },
    awamori: { h: 0.4, R: 0.053, n: 10, sh: 0.6, prof: [[0, 0.95], [0.01, 1], [0.6, 1], [0.72, 0.7], [0.8, 0.35], [0.83, 0.3], [1, 0.3]], glass: [CLEAR, GREEN, 0x6a8a9a], liquid: [0xf0f0e8], cap: 'screw', lab: [0.22, 0.56] },
    beer: { h: 0.23, R: 0.031, n: 8, sh: 0.55, prof: [[0, 0.95], [0.012, 1], [0.55, 1], [0.68, 0.72], [0.76, 0.42], [0.93, 0.4], [1, 0.38]], glass: [BROWN, BROWN, GREEN], liquid: [0xc88a20], cap: 'crown', lab: [0.15, 0.45] },
    can: { h: 0.123, R: 0.033, n: 10, sh: 0.9, prof: [[0, 0.82], [0.04, 1], [0.9, 1], [0.97, 0.86], [1, 0.86]], glass: null, liquid: null, cap: null, lab: null },
    shochu: { h: 0.32, R: 0.07, n: 4, sh: 0.8, prof: [[0, 0.95], [0.02, 1], [0.8, 1], [0.88, 0.5], [0.92, 0.28], [1, 0.28]], glass: [0xe8ecec], liquid: [0xf0f0e8], cap: 'screw', lab: [0.25, 0.65] },
  };
  const LABEL = [0xf2ece0, 0xe8d8b0, 0x1e1e20, 0xb82a26, 0x2a3a5a, 0xc8a050, 0xf0f0ec, 0x3a5a3a, 0x7a2a2a];
  const CAN = [0xb82a26, 0x2a5ab0, 0xe8e4dc, 0xc8a050, 0x1e1e20, 0x2a8a4a];
  F.BOTTLE = BOTTLE;

  // one bottle, kind k, standing at c (its foot) along ax (up by default), drawn as part `name`
  // (name, name.label, name.liquid, name.cap). R: a random stream for its colors. L0 only: L1 draws
  // runs as blocks (F.bottleRun).
  F.bottle = function (m, name, kind, c, R, ax = [0, 0, 1], scale = 1, lite = false) {
    const b = BOTTLE[kind], h = b.h * scale, Rr = b.R * scale, n = b.n;
    const at = (f) => K.add(c, K.scl(ax, f * h)), snap = (p) => p.map((v) => (Math.round(v * 1e4) + 0.3) / 1e4);
    const stands = ax[2] > 0.9, pts9 = b.prof.filter(([z], i) => !(stands && i === 1 && z < 0.03) && !(lite && (z === 0.76 || z === 0.74 || z === 0.7))), prof = pts9.map(([z, r]) => [z * h, r * Rr]); // (standing: its foot's bevel is not drawn; lying in a rack: its neck simply)
    if (kind === 'can') {
      m.as(name, 'aluminum', () => revolve(m, snap(c), ax, prof, n, lin(pick(CAN, R)), [true, true]), { joint: true });
      return { h, r: Rr };
    }
    const kG = lin(pick(b.glass, R));
    const cut = (z0, z1, gap = 1e-6) => {
      // the profile between two heights (fractions of h), with the radius there
      const rAt = (z) => { for (let i = 1; i < pts9.length; i++) { const [za, ra] = pts9[i - 1], [zb, rb] = pts9[i]; if (z <= zb) return ra + ((rb - ra) * (z - za)) / Math.max(1e-6, zb - za); } return pts9[pts9.length - 1][1]; };
      return [[z0 * h, rAt(z0) * Rr], ...pts9.filter(([z]) => z > z0 + 1e-6 && z < z1 - gap).map(([z, r]) => [z * h, r * Rr]), [z1 * h, rAt(z1) * Rr]];
    };
    const lab = lite ? null : b.lab, top = b.cap === 'stopper' ? 0.86 : b.cap === 'foil' ? 0.82 : 0.9;
    // the glass, the label band (part of the outer skin), the glass above
    if (lab) {
      m.as(name, 'glass', () => { revolve(m, snap(c), ax, cut(0, lab[0]), n, kG, [ax[2] < 0.9, false]); revolve(m, snap(c), ax, cut(lab[1], top), n, kG, [false, true]); }, { joint: true, solid: false, sharp: true });
      m.as(name + '.label', 'paper', () => revolve(m, snap(c), ax, cut(lab[0], lab[1]).map(([z, r]) => [z, r + 0.0004]), n, lin(pick(LABEL, R)), [false, false]), { joint: true, solid: false });
    } else m.as(name, 'glass', () => revolve(m, snap(c), ax, cut(0, top), n, kG, [true, true]), { joint: true, solid: false, sharp: true });
    // the liquid to its fill line, inside the body (not in a lite bottle: one seen end on)
    if (!lite) {
    const fill = 0.25 + R() * 0.7 * (kind === 'wine' ? 0 : 1) + (kind === 'wine' ? 0.7 : 0), fz = Math.min(b.sh, b.sh * Math.min(1, fill));
    m.as(name + '.liquid', 'gloss', () => revolve(m, snap(K.add(c, K.scl(ax, 0.001))), ax, cut(0, fz, 0.02).map(([z, r]) => [z, r * 0.86]), Math.max(4, n - 2), lin(pick(b.liquid, R)), [ax[2] < 0.9, true]), { joint: true, solid: false });
    }
    // the cap
    const rn = prof[prof.length - 1][1];
    if (b.cap === 'foil') m.as(name + '.cap', 'foil', () => revolve(m, snap(at(0.82)), ax, [[-0.0005, rn * 1.12], [0.18 * h, rn * 1.12]], n, lin(pick([0x8a1a1a, 0x1e1e20, 0xc8a050, 0x2a2a3a], R)), [true, true]), { joint: true });
    else if (b.cap === 'screw') m.as(name + '.cap', 'aluminum', () => revolve(m, snap(at(0.9)), ax, [[-0.0005, rn * 1.15], [0.1 * h + 0.004, rn * 1.15], [0.1 * h + 0.006, rn * 0.9]], n, lin(pick([0xc8ccd0, 0x1e1e20, 0xc8a050, 0x8a1a1a], R)), [true, true]), { joint: true });
    else if (b.cap === 'crown') m.as(name + '.cap', 'aluminum', () => revolve(m, snap(at(0.9)), ax, [[-0.0005, rn * 1.12], [0.1 * h, rn * 1.12]], n, lin(0xc8a050), [true, true]), { joint: true });
    else m.as(name + '.cap', 'glass', () => revolve(m, snap(at(0.86)), ax, [[-0.004, rn * 0.9], [0.04 * h, rn * 1.6], [0.09 * h, rn * 1.7], [0.14 * h, rn * 0.6]], n, kG, [true, true]), { joint: true, solid: false, sharp: true });
    return { h, r: Rr };
  };

  // the mixes: kinds and their weights
  const MIX = {
    bar: { round: 3, square: 3, gin: 2, wine: 1, decanter: 1 },
    liquor: { wine: 3, round: 2, square: 2, gin: 1 },
    wine: { wine: 1 },
    sake: { isshobin: 2, yongobin: 3 },
    izakaya: { isshobin: 3, yongobin: 1, shochu: 1 },
    awamori: { awamori: 3, isshobin: 1 },
    beer: { beer: 2, can: 2 },
  };
  const draw = (mix, R) => { const e = Object.entries(MIX[mix] || MIX.bar), t = e.reduce((a, [, w]) => a + w, 0); let q = R() * t; for (const [k, w] of e) { q -= w; if (q <= 0) return k; } return e[0][0]; };

  // a run of bottles on a shelf from gx0 to gx1, front at yF (sg: the way out, -1 toward -y), back
  // at yB, standing on z, at most hMax tall: facings of a few kinds, a gap now and then. L1: one
  // block round the run. seed: a number for the run.
  F.bottleRun = function (m, hi, name, gx0, gx1, yF, yB, z, hMax, sg, mix, seed) {
    const R = F.rng(seed >>> 0), kinds = [0, 1, 2].map(() => draw(mix, R));
    let x = gx0 + 0.004, i = 0;
    const B = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z1: -Infinity };
    while (i++ < 200) {
      const kind = kinds[Math.floor(R() * 3) % 3], b = BOTTLE[kind], sc = Math.min(1, (hMax - 0.005) / (b.h + 0.006));
      if (sc < 0.7) { x += 0.02; if (x > gx1) break; continue; }
      const r = b.R * sc, h = b.h * sc;
      if (x + 2 * r > gx1 - 0.004) break;
      if (R() < 0.08) { x += 2 * r + 0.01; continue; } // (a gap)
      const cy = yF - sg * (0.006 + r);
      if (Math.abs(yB - yF) < 2 * r + 0.008) { x += 0.02; if (x > gx1) break; continue; } // (too deep for this shelf: skip it)
      B.x0 = Math.min(B.x0, x); B.x1 = Math.max(B.x1, x + 2 * r); B.y0 = Math.min(B.y0, cy - r); B.y1 = Math.max(B.y1, cy + r); B.z1 = Math.max(B.z1, z + h);
      if (hi) F.bottle(m, name + '.' + i, kind, [x + r, cy, z], R, [0, 0, 1], sc);
      x += 2 * r + 0.006;
    }
    if (!hi && B.x1 > B.x0) m.as(name, 'gloss', () => K.rbox(m, [(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, (z + B.z1) / 2], [1, 0, 0], (B.x1 - B.x0) / 2 - 0.002, [0, 1, 0], (B.y1 - B.y0) / 2 - 0.002, [0, 0, 1], (B.z1 - z) / 2, 0, lin(0x4a3a2a)), { joint: true, sharp: true });
  };

  // ---- the arrangements
  const KIND = { wall: { w: [0.9, 2.4], d: [0.3, 0.4], h: [1.8, 2.2] }, rack: { w: [0.6, 1.8], d: [0.3, 0.36], h: [1.2, 2.0] }, crates: { w: [0.8, 1.6], d: [0.36, 0.5], h: [0.6, 1.4] }, kame: { w: [1.2, 2.4], d: [0.5, 0.7], h: [0.7, 0.9] }, komodaru: { w: [1.0, 1.6], d: [0.45, 0.55], h: [0.9, 1.6] }, keep: { w: [1.2, 2.4], d: [0.22, 0.28], h: [1.1, 1.9] } };
  // (a bottle-keep shelf's mixes: the regulars' whisky, or shochu with some whisky)
  const KEEP = { bar: { round: 3, square: 3, yongobin: 1 }, izakaya: { yongobin: 3, shochu: 1, round: 2, square: 1 } };
  const TAG = [0xf4f2ec, 0xf4f2ec, 0xf4f2ec, 0xf0b8c8, 0xf0dc80, 0xa8d0e8, 0xb8e0b0];
  const keepShelves = (s) => Math.max(3, Math.min(5, Math.floor((s.h - 0.022) / 0.36)));
  const rackCells = (s) => Math.max(3, Math.floor((s.w - 0.018) / 0.105)) * Math.max(4, Math.floor((s.h - 0.078) / 0.105));
  F.family({
    id: 'liquor', name: 'Alcohol on shelves', kind: 'liquor',
    budget: (s) => (s.kind === 'keep' ? { l0: Math.round(7000 * keepShelves(s) * s.w + 2000), l1: Math.round(60 * keepShelves(s) * s.w + 200) } : s.kind === 'rack' ? { l0: 6000 + 200 * rackCells(s), l1: 600 + 12 * rackCells(s) } : { l0: Math.round({ wall: 26000, rack: 16000, crates: 17500, kame: 9000, komodaru: 9000 }[s.kind] * Math.max(1, s.w / 1.2)), l1: Math.round({ wall: 900, rack: 500, crates: 1000, kame: 700, komodaru: 900 }[s.kind] * Math.max(1, s.w / 1.2)) }),
    slots: {
      kind: Object.keys(KIND),
      mix: Object.keys(MIX),
      frame: ['wood', 'black'],
      crate: ['beer', 'sake'],
      species: ['oak', 'pine', 'walnut', 'hinoki'],
    },
    dims: { w: (s) => KIND[s.kind].w, d: (s) => KIND[s.kind].d, h: (s) => KIND[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('kind') && def('mix')) {
        if (s.kind === 'rack' && s.mix !== 'wine') out.push('a wine rack holds wine');
        if (s.kind === 'crates' && !['beer', 'sake'].includes(s.mix)) out.push('crates hold beer or sake');
        if (s.kind === 'kame' && s.mix !== 'awamori') out.push('kame jars are awamori');
        if (s.kind === 'komodaru' && s.mix !== 'sake') out.push('komodaru are sake');
        if (s.kind === 'wall' && s.mix === 'beer') out.push('beer goes in a cooler or crates');
        if (s.kind === 'keep' && !KEEP[s.mix]) out.push('kept bottles are whisky (bar) or shochu (izakaya)');
      }
      if (def('crate') && def('mix') && s.kind === 'crates' && s.crate !== s.mix) out.push('a beer crate holds beer, a sake crate sake');
      return out;
    },
    styles: {
      bar: { kind: ['wall'], mix: ['bar'], frame: ['wood', 'black'] },
      liquorstore: { kind: ['wall', 'rack', 'crates'], mix: ['liquor', 'wine', 'beer'], crate: ['beer'] },
      wineshop: { kind: ['rack', 'wall'], mix: ['wine'], frame: ['wood'] },
      sakaya: { kind: ['wall', 'crates', 'komodaru'], mix: ['sake'], crate: ['sake'], species: ['hinoki', 'pine'] },
      izakaya: { kind: ['wall', 'komodaru'], mix: ['izakaya', 'sake'], frame: ['wood'], species: ['hinoki', 'pine'] },
      okinawa: { kind: ['kame', 'wall'], mix: ['awamori'], frame: ['wood'] },
      snack: { kind: ['keep'], mix: ['bar', 'izakaya'], frame: ['wood', 'black'], species: ['oak', 'walnut', 'hinoki'] },
    },
    palette(s, r) {
      const st = { oak: ['natural', 'honey', 'espresso'], pine: ['natural', 'honey'], walnut: ['walnut'], hinoki: ['hinoki'] }[s.species] || ['natural'];
      return { wood: s.frame === 'black' ? 0x1e1c1a : F.STAIN[pick(st, r)], seed: Math.floor(r() * 1e9), crate: pick(s.crate === 'beer' ? [0xb82a26, 0x2a5a3a, 0xe8c030, 0x2a4a8a] : [0xb82a26, 0x2a4a8a, 0xe8e4dc], r) };
    },
    details(s) {
      return ({ wall: ['frame', 'shelf', 'bottle'], rack: ['frame', 'cell', 'bottle'], crates: ['crate', 'bottle'], kame: ['platform', 'jar', 'lid'], komodaru: ['rack', 'barrel', 'band'], keep: ['frame', 'shelf', 'bottle', 'tag'] })[s.kind];
    },
    build: (s, lod, m) => buildArrangement(s, lod, m),
  });

  function buildArrangement(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const mat = s.frame === 'black' ? 'powder' : s.species, kW = lin(s.colors.wood), g = (dir) => (s.frame === 'black' ? {} : { grain: dir });
    const sharp = { as: { sharp: true } };
    const probes = [], shelves = [];
    let seed = s.colors.seed | 0;
    const next = () => (seed = (Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0));
    if (s.kind === 'wall') {
      // a wall unit: sides, a back, a top, a plinth, shelves at a liquor pitch, bottles on each
      const t = 0.022, kick = 0.08, nl = Math.max(4, Math.round((H - kick - t) / 0.36)), pitch = (H - kick - t) / nl;
      for (const [a, j] of [[x0, 0], [x1 - t, 1]]) box('frame.side.' + j, mat, a, a + t, yf, yb, 0, H, 0.002, kW, g([0, 0, 1]));
      box('frame.back', mat, x0 + t, x1 - t, yb - 0.012, yb, kick, H - t, 0, kW, Object.assign(g([0, 0, 1]), sharp));
      box('frame.top', mat, x0 + t, x1 - t, yf, yb, H - t, H, 0.002, kW, g([1, 0, 0]));
      box('frame.plinth', mat, x0 + t, x1 - t, yf + 0.03, yb - 0.012, 0, kick, 0, kW, Object.assign(g([1, 0, 0]), sharp));
      for (let k = 0; k < nl; k++) {
        const z = kick + k * pitch;
        box('shelf.' + k, mat, x0 + t, x1 - t, yf, yb - 0.012, z, z + 0.02, 0.002, kW, g([1, 0, 0]));
        F.bottleRun(m, hi, 'bottle.' + k, x0 + t + 0.004, x1 - t - 0.004, yf + 0.01, yb - 0.016, z + 0.02, pitch - 0.04, -1, s.mix, next());
        shelves.push({ rect: [x0 + t + 0.02, yf + 0.02, x1 - t - 0.02, yb - 0.03], z: z + 0.02 });
      }
    } else if (s.kind === 'rack') {
      // a cubby wine rack: a grid of square cells, a bottle lying in each, its neck out
      const t = 0.018, cell = 0.105, nc = Math.max(3, Math.floor((W - t) / cell)), nr = Math.max(4, Math.floor((H - 0.06 - t) / cell)), cw = (W - t) / nc, ch = (H - 0.06 - t) / nr;
      box('frame.plinth', mat, x0, x1, yf + 0.02, yb, 0, 0.06, 0, kW, Object.assign(g([1, 0, 0]), sharp));
      for (let i = 0; i <= nc; i++) if (hi || i === 0 || i === nc) box('frame.v.' + i, mat, x0 + i * cw, x0 + i * cw + t, yf, yb, 0.06, H, 0.0015, kW, g([0, 0, 1]));
      for (let j = 0; j <= nr; j++) {
        // (the shelves run between the uprights, 1 mm shy of them, so no faces share a plane)
        if (!hi) { box('cell.' + j, mat, x0 + t, x1 - t, yf + 0.001, yb - 0.001, 0.06 + j * ch, 0.06 + j * ch + t, 0, kW, g([1, 0, 0])); continue; }
        for (let i = 0; i < nc; i++) box('cell.' + j + '.' + i, mat, x0 + i * cw + t + 0.0005, x0 + (i + 1) * cw - 0.0005, yf + 0.001, yb - 0.001, 0.06 + j * ch, 0.06 + j * ch + t, 0.0015, kW, g([1, 0, 0]));
      }
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
        if (R() < 0.15) continue;
        const cx = x0 + i * cw + t / 2 + cw / 2, zc = 0.06 + j * ch + t, sc = Math.min(1, (D - 0.01) / 0.3);
        // lying along y, the foot at the back, resting on the cell's floor (seen end on: glass and capsule)
        const r = BOTTLE.wine.R * sc;
        if (hi) F.bottle(m, 'bottle.' + j + '.' + i, 'wine', [cx, yb - 0.005, zc + r * 0.94], R, [0, -1, 0], sc, true); // (on its flat: a polygon's side is under its radius)
      }
      // (L1: a block of bottles a row, inside the cells' outline)
      if (!hi) for (let j = 0; j < nr; j++) { const zc = 0.06 + j * ch + t, r = BOTTLE.wine.R * Math.min(1, (D - 0.01) / 0.3); m.as('bottle.' + j, 'gloss', () => K.rbox(m, [0, yb - 0.005 - (D - 0.01) / 2, zc + r * 0.9], [1, 0, 0], W / 2 - t - 0.01, [0, 1, 0], (D - 0.01) / 2 - 0.004, [0, 0, 1], r * 0.9, 0, lin(GREEN)), { joint: true, sharp: true }); }
    } else if (s.kind === 'crates') {
      // crates stacked two or three high, open, bottles standing in the top ones
      const beer = s.crate === 'beer', cw = beer ? 0.4 : 0.36, cd = beer ? 0.3 : 0.24, chh = beer ? 0.27 : 0.33, kC = lin(s.colors.crate);
      const RB = F.rng((s.colors.seed | 0) + 7919);
      const nx = Math.max(1, Math.floor(W / (cw + 0.01))), ny = Math.max(1, Math.floor(D / (cd + 0.01))), nz = Math.max(1, Math.floor(H / chh));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const stack = Math.max(1, nz - Math.floor(R() * 2)), a = x0 + i * (cw + 0.01), b = yf + j * (cd + 0.01);
        for (let q = 0; q < stack; q++) {
          const z = q * chh, nm = 'crate.' + i + '.' + j + '.' + q, ins = q * 0.002;
          // a crate: four walls and a floor (open at the top), hand holes as a darker band at L0
          box(nm + '.floor', 'plastic', a + ins, a + cw - ins, b + ins, b + cd - ins, z, z + 0.012, 0.002, kC);
          for (const [p, , k2] of [[[a + ins, a + cw - ins, b + ins, b + 0.01 + ins], 0, 0], [[a + ins, a + cw - ins, b + cd - 0.01 - ins, b + cd - ins], 0, 1], [[a + ins, a + 0.01 + ins, b + 0.01 + ins, b + cd - 0.01 - ins], 0, 2], [[a + cw - 0.01 - ins, a + cw - ins, b + 0.01 + ins, b + cd - 0.01 - ins], 0, 3]]) box(nm + '.wall.' + k2, 'plastic', p[0], p[1], p[2], p[3], z + 0.012, z + chh, 0.002, kC);
          // hand holes in the long walls (dark slots standing a hair proud)
          if (hi) for (const [yy, sg2] of [[b + ins, -1], [b + cd - ins, 1]]) box(nm + '.hole.' + (sg2 > 0 ? 1 : 0), 'plastic', a + cw * 0.3, a + cw * 0.7, sg2 < 0 ? yy - 0.002 : yy - 0.004, sg2 < 0 ? yy + 0.004 : yy + 0.002, z + chh - 0.075, z + chh - 0.04, 0.001, kC.map((v) => v * 0.35));
          if (q === stack - 1) {
            // bottles in the top crate, in a grid
            const kind = beer ? 'beer' : 'isshobin', bt = BOTTLE[kind], sc = beer ? 1 : 0.9, r = bt.R * sc, cols = Math.floor((cw - 0.02 - 2 * ins) / (2 * r + 0.004)), rows = Math.floor((cd - 0.02 - 2 * ins) / (2 * r + 0.004));
            for (let u = 0; u < cols; u++) for (let v = 0; v < rows; v++) {
              const bx = a + 0.01 + ins + r + 0.002 + u * (2 * r + 0.004), by = b + 0.01 + ins + r + 0.002 + v * (2 * r + 0.004);
              if (hi) F.bottle(m, 'bottle.' + i + '.' + j + '.' + u + '.' + v, kind, [bx, by, z + 0.012], RB, [0, 0, 1], sc);
            }
            if (!hi) m.as('bottle.' + i + '.' + j, 'gloss', () => K.rbox(m, [a + cw / 2, b + cd / 2, z + 0.012 + (bt.h * sc) / 2], [1, 0, 0], cw / 2 - 0.016, [0, 1, 0], cd / 2 - 0.016, [0, 0, 1], (bt.h * sc) / 2, 0, lin(beer ? BROWN : GREEN)), { joint: true, sharp: true });
          }
        }
      }
    } else if (s.kind === 'kame') {
      // awamori jars on a low platform: a round urn with a wooden lid and a paper label tied on
      const ph = 0.18;
      box('platform', mat, x0, x1, yf, yb, 0, ph, 0.004, kW, g([1, 0, 0]));
      const n = Math.max(2, Math.floor(W / 0.42)), sp = W / n;
      for (let i = 0; i < n; i++) {
        const cx = x0 + sp * (i + 0.5), r = Math.min(sp / 2 - 0.02, D / 2 - 0.03, 0.2), hh = Math.min(H - ph - 0.05, r * 2.2), kJ = lin(pick([0x6a3a1a, 0x3a2a1e, 0x8a5a2a, 0x2a2a2a], R));
        const jp = [[0, r * 0.55], [hh * 0.08, r * 0.8], [hh * 0.45, r], [hh * 0.8, r * 0.75], [hh * 0.92, r * 0.45], [hh, r * 0.42]];
        lathe('jar.' + i, 'gloss', [cx, 0, ph], [0, 0, 1], jp, N(16, 8), kJ);
        lathe('lid.' + i, mat, [cx, 0, ph + hh - 0.002], [0, 0, 1], [[0, r * 0.5], [0.02, r * 0.5], [0.03, r * 0.3], [0.05, r * 0.12]], N(14, 6), kW);
        if (hi) lathe('jar.' + i + '.label', 'paper', [cx, 0, ph], [0, 0, 1], [[hh * 0.3, r * 0.933 + 0.0008], [hh * 0.45, r + 0.0008], [hh * 0.6, r * 0.893 + 0.0008]], 16, lin(pick([0xf2ece0, 0xb82a26, 0xe8d8b0], R)), { caps: [false, false], as: { solid: false } });
      }
    } else if (s.kind === 'keep') {
      // a snack bar's bottle keep: an open shelf unit hung on the wall (its bottom at z 0: the recipe
      // hangs it), 3 to 5 shelves of the regulars' bottles, each with a name tag on a string round
      // its neck, hanging in front of its label
      const t = 0.022, nl = keepShelves(s), pitch = (H - t) / nl, WALLS = Object.assign(g([0, 0, 1]), { as: { sharp: true, wall: true } });
      for (const [a, j] of [[x0, 0], [x1 - t, 1]]) box('frame.side.' + j, mat, a, a + t, yf, yb, 0, H, 0.002, kW, g([0, 0, 1]));
      box('frame.back', mat, x0 + t, x1 - t, yb - 0.012, yb, 0, H - t, 0, kW, WALLS);
      box('frame.top', mat, x0 + t, x1 - t, yf, yb, H - t, H, 0.002, kW, g([1, 0, 0]));
      const mix = KEEP[s.mix] || KEEP.bar, mixE = Object.entries(mix), mixT = mixE.reduce((a, [, w]) => a + w, 0);
      const kind1 = () => { let q = R() * mixT; for (const [k, w] of mixE) { q -= w; if (q <= 0) return k; } return mixE[0][0]; };
      const kStr = lin(0xe8e0d0);
      for (let k = 0; k < nl; k++) {
        const z = k * pitch, zs = z + t, hMax = pitch - t - 0.03;
        box('shelf.' + k, mat, x0 + t, x1 - t, yf, yb - 0.012, z, zs, 0.002, kW, g([1, 0, 0]));
        shelves.push({ rect: [x0 + t + 0.02, yf + 0.02, x1 - t - 0.02, yb - 0.03], z: zs });
        // the bottles, close-set, a gap now and then (a bottle out at the counter)
        let x = x0 + t + 0.008, i = 0, bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity, bz1 = -Infinity;
        while (i++ < 60) {
          const kind = kind1(), b = BOTTLE[kind], sc = Math.min(1, (hMax - 0.005) / (b.h + 0.006)), r = b.R * sc, h = b.h * sc;
          if (x + 2 * r > x1 - t - 0.008) break;
          if (R() < 0.1) { x += 2 * r + 0.012; continue; }
          const cx = x + r, cy = yf + 0.012 + r;
          bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x + 2 * r); by0 = Math.min(by0, cy - r); by1 = Math.max(by1, cy + r); bz1 = Math.max(bz1, zs + h);
          if (hi) {
            const nm = 'bottle.' + k + '.' + i;
            F.bottle(m, nm, kind, [cx, cy, zs], R, [0, 0, 1], sc);
            // the tag: a card hanging from the neck on a string, in front of the label
            const rn = b.prof[b.prof.length - 1][1] * r, zn = zs + h * 0.84, cw = 0.016, ch = 0.044, zt = zs + h * b.sh - 0.012, ty1 = cy - r - 0.0012, ty0 = ty1 - 0.003, dx = (R() - 0.5) * 0.01;
            box('tag.' + k + '.' + i, 'paper', cx + dx - cw, cx + dx + cw, ty0, ty1, zt - ch, zt, 0, lin(pick(TAG, R)), sharp);
            rod('tag.' + k + '.' + i + '.string', 'fabric', [cx, cy - rn, zn], [cx + dx, (ty0 + ty1) / 2, zt + 0.0006], 0.0011, kStr, { n: 5, as: { solid: false } });
          }
          x += 2 * r + 0.008;
        }
        if (!hi && bx1 > bx0) m.as('bottle.' + k, 'gloss', () => K.rbox(m, [(bx0 + bx1) / 2, (by0 + by1) / 2, (zs + bz1) / 2], [1, 0, 0], (bx1 - bx0) / 2 - 0.002, [0, 1, 0], (by1 - by0) / 2 - 0.002, [0, 0, 1], (bz1 - zs) / 2, 0, lin(0x4a3a2a)), { joint: true, sharp: true });
      }
    } else {
      // komodaru: straw-wrapped sake barrels stacked on a low rack, 3 over 2 over 1 (or a row)
      const ph = 0.12, r = Math.min(D / 2 - 0.01, 0.22), hb = r * 2 + 0.04;
      box('rack', mat, x0, x1, yf, yb, 0, ph, 0.004, kW, g([1, 0, 0]));
      const n0 = Math.max(1, Math.floor(W / (2 * r + 0.02)));
      let z = ph, n = n0, lv = 0;
      while (n > 0 && z + hb <= H + 0.001) {
        const span = n * (2 * r + 0.02), xs = -span / 2 + r + 0.01;
        for (let i = 0; i < n; i++) {
          const cx = xs + i * (2 * r + 0.02), nm = 'barrel.' + lv + '.' + i;
          // a barrel standing upright, its straw skin bellied, two rope bands
          lathe(nm, 'rattan', [cx, 0, z], [0, 0, 1], [[0, r * 0.9], [0.01, r * 0.95], [hb * 0.5, r], [hb - 0.01, r * 0.95], [hb, r * 0.9]], N(16, 8), lin(pick([0xd8c890, 0xc8b878], R)));
          // (a closed ring: its inside just under the straw)
          if (hi) for (const f of [0.18, 0.82]) lathe('band.' + lv + '.' + i + '.' + Math.round(f * 100), 'fabric', [cx, 0, z + hb * f - 0.012], [0, 0, 1], [[0, r * 0.985], [0.012, r * 1.015], [0.024, r * 0.985], [0.012, r * 0.955], [0, r * 0.985]], 16, lin(0x6a3a1a), { caps: [false, false] });
          if (hi) lathe(nm + '.label', 'paper', [cx, 0, z + hb * 0.32], [0, 0, 1], [[0, r * 1.003], [hb * 0.36, r * 1.003]], 16, lin(pick([0xb82a26, 0xf2ece0, 0x1e1e20], R)), { caps: [false, false], as: { solid: false } });
        }
        z += hb; n -= 1; lv++;
        if (n0 === 1) break;
      }
    }
    probes.push({ name: 'height', size: 'h', value: H, range: KIND[s.kind].h });
    const out = { probes, shelves, clearance: { front: 0.9, back: 0, side: 0 } };
    // (a keep shelf hangs on the wall)
    if (s.kind === 'keep') Object.assign(out, { wall: true, mount: 'wall', clearance: { front: 0.6, back: 0, side: 0 } });
    return out;
  }
})();
