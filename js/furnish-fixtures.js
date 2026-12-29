// Room fixtures for the furniture catalog: the things a real room has along its walls besides its
// trade's big pieces (interiors.js fills bare walls with them). One family, `fixture`: the potted
// plant (a tree on a stem or a low bush, in its pot), the brochure stand (a pedestal with tiered
// pockets of leaflets), the rolling garment rail (clothes in bags on hangers), and the sorted trash
// station (a cabinet with three or four openings, each labelled by its color), and the drink rail
// (a bar's ledge at standing height on posts, for the front glass, stools before it). Unnamed brands
// only. Back toward +y, front toward -y. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;

  const FK = {
    plant: { w: [0.45, 0.8], d: [0.45, 0.8], h: [0.9, 1.9] },
    brochure: { w: [0.4, 0.6], d: [0.35, 0.45], h: [1.3, 1.6] },
    garment: { w: [1.2, 1.8], d: [0.5, 0.6], h: [1.55, 1.8] },
    bins: { w: [0.9, 1.4], d: [0.4, 0.5], h: [0.9, 1.05] },
    ledge: { w: [1.2, 3.6], d: [0.3, 0.4], h: [1.0, 1.08] },
  };
  const dim = (k) => (s) => FK[s.kind][k];
  const POT = [0xe8e4da, 0x2e3032, 0xb8643a, 0x8a8e92, 0xd8cfb8, 0x3a5a4a];
  const LEAF = [0x3a6a3a, 0x4a7a3a, 0x2e5a36, 0x5a8a4a];
  const BAG = [0xe8eef0, 0xd8e2e8, 0xf2f0ea];
  const CLOTH = [0x2a3a5a, 0x3a3c40, 0x6a2a2a, 0x8a7a5a, 0xe8e2d4, 0x4a5a3a, 0x5a4a6a];
  const BIN = [0x2f6ab0, 0x3a8a4a, 0xe3a91c, 0xc83a32, 0x8a8e92];

  F.family({
    id: 'fixture', name: 'Room fixtures', kind: 'fixture',
    budget: (s) => ({ l0: { plant: 6000, brochure: 5000, garment: 12000, bins: 4000, ledge: 3000 }[s.kind], l1: { plant: 300, brochure: 300, garment: 500, bins: 200, ledge: 200 }[s.kind] }),
    slots: {
      kind: Object.keys(FK),
      form: ['tree', 'bush'],
      bins: ['3', '4'],
    },
    dims: { w: dim('w'), d: dim('d'), h: (s) => (s.kind === 'plant' && s.form === 'bush' ? [0.9, 1.2] : FK[s.kind].h) },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('form') && s.kind !== 'plant' && s.form !== 'tree') out.push('only a plant has a form (tree as a placeholder)');
      if (def('bins') && s.kind !== 'bins' && s.bins !== '3') out.push('only the trash station has bins (3 as a placeholder)');
      return out;
    },
    styles: {
      lobby: { kind: ['plant', 'brochure'] },
      plant: { kind: ['plant'] },
      konbini: { kind: ['bins'] },
      cleaners: { kind: ['garment'] },
      bar: { kind: ['ledge'] },
    },
    palette(s, r) {
      return { pot: pick(POT, r), leaf: pick(LEAF, r), bin: pick(BIN, r), wood: F.STAIN[pick(['walnut', 'cherry', 'espresso', 'honey', 'natural'], r)], seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return ({
        plant: ['pot', 'soil', s.form === 'bush' ? 'leaf' : 'stem', 'leaf'],
        brochure: ['base', 'board', 'pocket', 'leaflet'],
        garment: ['base', 'post', 'rail', 'caster', 'garment'],
        bins: ['body', 'top', 'slot', 'label'],
        ledge: ['top', 'post', 'foot'],
      })[s.kind];
    },
    build: (s, lod, m) => buildFixture(s, lod, m),
  });

  function buildFixture(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, kDark, kRub } = T, R = F.rng((s.colors.stock ?? s.colors.seed) | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(F.CHROME), kWhite = lin(0xf2f0ea);
    const probes = [];
    let meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    switch (s.kind) {
      case 'plant': {
        // the pot (flared, a rim), the soil a disc on its top; a tree: a stem up from the soil into
        // a crown of leaves (js/furnish-foliage.js); a bush: the
        // same straight from the soil
        const sp = Math.min(W, D) / 2, rp = Math.min(0.24, sp * 0.62), ph = Math.min(0.5, Math.max(0.3, H * 0.28)), kP = lin(s.colors.pot), kL = lin(s.colors.leaf);
        lathe('pot', 'china', [0, 0, 0], [0, 0, 1], [[0, rp * 0.74], [0.02, rp * 0.78], [ph - 0.04, rp], [ph - 0.04, rp * 1.06], [ph, rp * 1.06]], N(24, 8), kP);
        const top = ph + 0.012;
        lathe('soil', 'fabric', [0, 0, ph], [0, 0, 1], [[0, rp * 0.98], [0.012, rp * 0.98]], N(20, 8), lin(0x3a2a1e));
        if (s.form === 'bush') {
          const hc = H - top + 0.004, zm = top - 0.004 + hc / 2;
          const fz = top + 0.0004, draw = (m) => { F.leafcrown(m, 'leaf', 'felt', { c: [0, 0, zm], r: [sp, sp, hc / 2], k: kL, n: 9, size: 0.085, floor: fz, seed: s.colors.stock ?? s.colors.seed }); m.as('leaf', 'felt', () => F.leafmass(m, { c: [0, 0, zm - hc * 0.14], r: [sp * 0.72, sp * 0.72, hc * 0.36], k: kL.map((v) => v * 0.8), n: 60, size: 0.085, floor: fz, seed: 5 }), { solid: false, joint: true, sharp: true }); };
          if (hi) draw(m); else F.leafblock(m, 'leaf', kL, draw);
          for (let i = 0; i < (hi ? 4 : 1); i++) { const a = i * 1.7, r = hi ? 0.05 : 0; m.as('leaf', 'oak', () => K.revolve(m, [Math.cos(a) * r, Math.sin(a) * r, top + 0.0006], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 1], [[0, 0.011], [hc * 0.45, 0.006]], N(6, 4), lin(0x6a4a2e)), { solid: false, joint: true }); }
        } else {
          const zc = top + (H - top) * 0.45, hc = H - zc;
          rod('stem', 'oak', [0, 0, top - 0.008], [0, 0, zc + 0.015], 0.018, lin(0x6a4a2e), { n: N(10, 5) });
          const draw = (m) => F.leafcrown(m, 'leaf', 'felt', { c: [0, 0, zc + hc / 2], r: [sp, sp, hc / 2], k: kL, n: 11, size: 0.08, seed: s.colors.stock ?? s.colors.seed });
          if (hi) { draw(m).forEach((b, i) => { const p = [b.c[0] * 0.8, b.c[1] * 0.8, Math.max(zc + 0.03, b.c[2] - b.r[2] * 0.5)]; m.as('leaf', 'oak', () => K.revolve(m, [0, 0, zc + 0.0153 + 0.0003 * i], K.sub(p, [0, 0, zc + 0.0153]), [[0, 0.0085], [Math.max(0.01, Math.hypot(...K.sub(p, [0, 0, zc + 0.0153]))), 0.005]], 6, lin(0x6a4a2e)), { solid: false, joint: true }); }); }
          else { F.leafblock(m, 'leaf', kL, draw); m.as('leaf', 'oak', () => K.revolve(m, [0, 0, zc + 0.0153], [0, 0, 1], [[0, 0.015], [hc * 0.4, 0.015]], 4, lin(0x6a4a2e)), { solid: false, joint: true }); }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: s.form === 'bush' ? [0.9, 1.2] : FK.plant.h });
        meta = { mount: 'floor', clearance: { front: 0.3, back: 0, side: 0 } };
        break;
      }
      case 'brochure': {
        // a weighted base, a back board standing on it, tiers of clear pockets up its front, a
        // leaflet standing in each
        const kB = lin(0x2e3032), bt = 0.03;
        box('base', 'powder', x0, x1, yf, yb, 0, bt, N(0.006, 0), kB);
        const by0 = yb - 0.06;
        box('board', 'powder', x0 + 0.02, x1 - 0.02, by0, yb - 0.02, bt, H, N(0.004, 0), kB);
        const nt = Math.max(3, Math.floor((H - 0.45) / 0.24)), nc = W >= 0.5 ? 2 : 1, cw = (W - 0.04 - 0.02 * (nc - 1)) / nc;
        const LEAFLET = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a, 0xf2f0ea, 0x6ab0d8, 0xe8742a];
        if (!hi) box('pocket', 'plastic', x0 + 0.03, x1 - 0.03, by0 - 0.05, by0, H - 0.04 - nt * 0.24, H - 0.06, 0, lin(0xd8e4e8), SHARP);
        else for (let t = 0; t < nt; t++) for (let c = 0; c < nc; c++) {
          const z = H - 0.06 - (t + 1) * 0.24 + 0.02, a = x0 + 0.02 + c * (cw + 0.02), b = a + cw, i = t * nc + c;
          box('pocket.' + i, 'plastic', a + 0.01, b - 0.01, by0 - 0.05, by0, z, z + 0.12, N(0.003, 0), lin(0xd8e4e8), { as: { sharp: !hi } });
          box('leaflet.' + i, 'paper', a + 0.03, b - 0.03, by0 - 0.035, by0 - 0.015, z + 0.12, z + 0.2, 0, lin(pick(LEAFLET, R)), SHARP);
          F.screens.put(m, 'leaflet.show.' + i, 'art', [1, 0, 3, 11, 5, 15, 2, 13, 16, 4][(i * 3 + s.colors.seed) % 10], a + 0.036, b - 0.036, z + 0.122, z + 0.186, by0 - 0.035, -1, { fit: true });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: FK.brochure.h });
        break;
      }
      case 'garment': {
        // two H-frames on casters (a base bar along y, a post up), the rail across their tops, the
        // garments in bags on hangers along it
        const kF = kC, rr = 0.014, zc = 0.07, zr = H - 0.03;
        for (const [x, j] of [[x0 + 0.04, 0], [x1 - 0.04, 1]]) {
          box('base.' + j, 'chrome', x - 0.02, x + 0.02, yf + 0.02, yb - 0.02, zc, zc + 0.03, N(0.004, 0), kF);
          for (const [y, k] of [[yf + 0.05, 0], [yb - 0.05, 1]]) lathe('caster.' + j + '.' + k, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [zc + 0.002, 0.03]], N(12, 6), kRub);
          rod('post.' + j, 'chrome', [x, 0, zc + 0.028], [x, 0, zr + 0.01], rr, kF, { n: N(10, 5) });
        }
        rod('rail', 'chrome', [x0 + 0.03, 0, zr], [x1 - 0.03, 0, zr], rr, kF, { n: N(10, 5) });
        // (each garment's top just under the rail, touching it; L1 one block along the rail)
        const n = Math.max(4, Math.floor((W - 0.16) / 0.07)), pitch = (W - 0.16) / n, gl = Math.min(1.1, zr - 0.35), gt = zr - rr + 0.004;
        if (!hi) box('garment', 'fabric', x0 + 0.08, x1 - 0.08, -0.23, 0.23, gt - gl, gt, 0, lin(pick(BAG, R)), SHARP);
        else for (let i = 0; i < n; i++) {
          const x = x0 + 0.08 + pitch * (i + 0.5), bag = R() < 0.6, k = lin(bag ? pick(BAG, R) : pick(CLOTH, R));
          F.garments.hang(m, 'garment.' + i, [x, 0, zr], [0, 1, 0], ['shirt', 'suit', 'dress', 'coat', 'trousers', 'blouse'][Math.floor(i * 0.37 + s.colors.seed) % 6], bag ? lin([0x2a2c34, 0x3a4a6a, 0xe8e4da, 0x6a2a34, 0x8a9aa8][i % 5]) : k, { rr, len: gl * (0.72 + 0.28 * ((i * 7) % 5) / 4), hw: 0.225, t: 0.024, seed: i, bag, near: i === 0 || i === n - 1 });
        }
        probes.push({ name: 'height', size: 'h', value: zr + rr, range: [FK.garment.h[0] - 0.03, FK.garment.h[1]] });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0.3, side: 0.1 } };
        break;
      }
      case 'bins': {
        // a cabinet, its top, a dark opening near the top of each bay with its colored label band
        const n = +s.bins || 3, bw = W / n, kBody = lin(0xd8dadc);
        box('body', 'powder', x0, x1, yf + 0.02, yb, 0, H - 0.03, N(0.006, 0), kBody);
        box('top', 'powder', x0 - 0.005, x1 + 0.005, yf + 0.01, yb + 0.005, H - 0.03, H, N(0.006, 0), lin(0x8a8e92));
        for (let i = 0; i < n; i++) {
          const a = x0 + i * bw + 0.06, b = a + bw - 0.12, k = lin(BIN[(i + (s.colors.seed % BIN.length)) % BIN.length]);
          box('slot.' + i, 'plastic', a, b, yf + 0.012, yf + 0.022, H - 0.22, H - 0.12, N(0.003, 0), kDark);
          box('label.' + i, 'powder', a, b, yf + 0.014, yf + 0.022, H - 0.32, H - 0.25, N(0.002, 0), k);
          if (hi) box('label.' + i + '.door', 'powder', a, b, yf + 0.016, yf + 0.022, 0.06, H - 0.4, 0.002, kBody.map((v) => v * 0.95)), F.words(m, 'label.' + i + '.words', 'gloss', ['PAPER', 'GLASS', 'CANS', 'PLASTIC', 'TRASH'][(i + (s.colors.seed % BIN.length)) % BIN.length], (a + b) / 2, H - 0.302, 0.034, yf + 0.0105, yf + 0.0145, lin(0xf6f4ee), { wide: (b - a) * 0.86 });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: FK.bins.h });
        break;
      }
      case 'ledge': {
        // a wood top at standing height on steel posts (one every metre and a half or so), each on
        // a round foot plate; the drinks stand on its top
        const kW = lin(s.colors.wood), kS = lin(0x2e3032), tt = 0.04, np = Math.max(2, Math.ceil(W / 1.5) + 1), yp = 0;
        box('top', 'oak', x0, x1, yf, yb, H - tt, H, N(0.006, 0), kW);
        for (let i = 0; i < np; i++) {
          const x = x0 + 0.12 + ((W - 0.24) * i) / (np - 1);
          lathe('foot.' + i, 'powder', [x, yp, 0], [0, 0, 1], [[0, 0.11], [0.008, 0.11], [0.012, 0.03]], N(16, 6), kS);
          rod('post.' + i, 'powder', [x, yp, 0.01], [x, yp, H - tt + 0.004], 0.022, kS, { n: N(12, 6) });
        }
        // the foot rail: a steel tube 0.2 m up along the posts' front, on short brackets
        const yr = Math.max(yf + 0.03, yp - 0.09);
        // (each bracket from the post's face, not its middle; the rail and its brackets too small to
        // see far off)
        if (hi) rod('foot.rail', 'powder', [x0 + 0.06, yr, 0.2], [x1 - 0.06, yr, 0.2], 0.019, kS, { n: 10 });
        if (hi) for (let i = 0; i < np; i++) { const x = x0 + 0.12 + ((W - 0.24) * i) / (np - 1); rod('foot.bracket.' + i, 'powder', [x, yp - 0.016, 0.2], [x, yr, 0.2], 0.012, kS, { n: 8 }); }
        probes.push({ name: 'height', size: 'h', value: H, range: FK.ledge.h });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, surfaces: [{ rect: [x0 + 0.02, yf + 0.02, x1 - 0.02, yb - 0.02], z: H }] };
        break;
      }
    }
    return Object.assign({ probes }, meta);
  }
})();
