// Lounge seating for the furniture catalog (section 14.1, family 12). One family, `lounge`: the
// upholstered pieces (sofa, loveseat, club chair: a frame, arms rolled or track, seat and back
// cushions, legs or a skirt), the outdoor and lodge chairs (Adirondack, peacock, log, equipal), a
// bench (plain or with a slatted back) and the floor seats of a Japanese room (zabuton, zaisu). Every
// seat carries an anchor (meta.seats). Front toward -y. Loads after js/furnish-equipment.js (it
// borrows F.kitTools) and after furnish.js (F.STAIN, F.COVER).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross } = K;
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];

  const LK = {
    sofa: { w: [1.8, 2.4], d: [0.85, 1.0], h: [0.75, 0.9], sh: [0.42, 0.46] },
    loveseat: { w: [1.3, 1.6], d: [0.85, 1.0], h: [0.75, 0.9], sh: [0.42, 0.46] },
    club: { w: [0.8, 0.95], d: [0.85, 0.95], h: [0.75, 0.85], sh: [0.4, 0.45] },
    adirondack: { w: [0.72, 0.8], d: [0.85, 0.95], h: [0.92, 1.0], sh: [0.33, 0.38] },
    peacock: { w: [0.9, 1.1], d: [0.75, 0.85], h: [1.4, 1.6], sh: [0.42, 0.46] },
    log: { w: [0.7, 0.8], d: [0.7, 0.8], h: [0.95, 1.05], sh: [0.43, 0.47] },
    equipal: { w: [0.64, 0.7], d: [0.64, 0.7], h: [0.72, 0.8], sh: [0.4, 0.44] },
    bench: { w: [1.2, 1.8], d: [0.35, 0.55], h: [0.44, 0.9], sh: [0.43, 0.46] },
    zabuton: { w: [0.55, 0.6], d: [0.59, 0.64], h: [0.06, 0.1], sh: [0.06, 0.1] },
    zaisu: { w: [0.42, 0.5], d: [0.5, 0.58], h: [0.38, 0.48], sh: [0.09, 0.12] },
  };
  const UPH = ['sofa', 'loveseat', 'club'];
  const SP_STAIN = { oak: ['natural', 'honey', 'whiteoak', 'espresso'], walnut: ['walnut'], maple: ['maple', 'honey'], cherry: ['cherry'], pine: ['natural', 'honey'], hinoki: ['hinoki'] };
  const PAINT = { white: 0xf0eee6, green: 0x3a6a42, red: 0xa8322a, blue: 0x3a5a8a, yellow: 0xe0b83a };

  F.family({
    id: 'lounge', name: 'Lounge seating', kind: 'seat',
    budget: (s) => ({ l0: { sofa: 7000, loveseat: 5600, club: 4200, adirondack: 3600, peacock: 6000, log: 4000, equipal: 3600, bench: 3000, zabuton: 900, zaisu: 1800 }[s.kind], l1: { sofa: 600, loveseat: 500, club: 400, adirondack: 500, peacock: 900, log: 700, equipal: 600, bench: 300, zabuton: 120, zaisu: 240 }[s.kind] }),
    slots: {
      kind: Object.keys(LK),
      cover: ['fabric', 'leather', 'velvet', 'vinyl'],
      legs: ['taper', 'bun', 'skirt', 'metal'],
      arm: ['rolled', 'track'],
      back: ['slat', 'none'],
      finish: ['natural', 'white', 'green', 'red', 'blue', 'yellow'],
      species: Object.keys(SP_STAIN),
    },
    dims: {
      w: (s) => LK[s.kind].w, d: (s) => LK[s.kind].d,
      // (a bench without a back is as high as its seat; a zabuton is its own seat)
      h: (s) => (s.kind === 'bench' && s.back === 'none' ? LK.bench.sh : s.kind === 'bench' ? [0.8, 0.9] : s.kind === 'zabuton' ? LK.zabuton.h : LK[s.kind].h),
      sh: (s) => (s.kind === 'bench' && s.back === 'none' && s.h !== undefined ? [s.h, s.h] : s.kind === 'zabuton' && s.h !== undefined ? [s.h, s.h] : LK[s.kind].sh),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('finish') && def('kind') && s.finish !== 'natural' && s.kind !== 'adirondack' && s.kind !== 'bench') out.push('only an Adirondack chair or a bench is painted');
      if (def('cover') && def('kind') && s.cover === 'vinyl' && !UPH.includes(s.kind) && s.kind !== 'zabuton') out.push('vinyl covers an upholstered piece');
      if (def('cover') && def('kind') && s.kind === 'zabuton' && s.cover === 'vinyl') out.push('a zabuton is cloth');
      if (def('species') && def('kind') && s.kind === 'log' && s.species !== 'pine') out.push('a log chair is pine');
      return out;
    },
    styles: {
      lounge: { kind: ['sofa', 'loveseat', 'club'], cover: ['leather', 'velvet', 'fabric'], legs: ['taper', 'bun', 'skirt'] },
      lobby: { kind: ['sofa', 'club'], cover: ['leather', 'fabric'], legs: ['metal', 'taper'], arm: ['track'] },
      diner: { kind: ['bench', 'club'], cover: ['vinyl'], back: ['slat'] },
      porch: { kind: ['adirondack', 'bench'], finish: ['white', 'green', 'red', 'blue', 'yellow', 'natural'], species: ['pine', 'oak'] },
      lodge: { kind: ['log', 'club', 'sofa'], cover: ['leather'], species: ['pine'] },
      tropical: { kind: ['peacock', 'loveseat'], cover: ['fabric'] },
      cantina: { kind: ['equipal', 'bench'], cover: ['leather'], back: ['none', 'slat'] },
      washitsu: { kind: ['zabuton', 'zaisu'], cover: ['fabric', 'velvet'], species: ['hinoki', 'walnut'] },
    },
    palette(s, r) {
      const cv = s.cover === 'velvet' ? pick([0x5a1e2e, 0x1e3a4a, 0x2a4a2e, 0x8a6a2a], r) : pick(F.COVER[s.cover] || F.COVER.fabric, r);
      return { cover: s.kind === 'zabuton' || s.kind === 'zaisu' ? pick([0x6a2a3a, 0x2a3a5a, 0x8a6a3a, 0x3a5a3a, 0xa8823a], r) : cv, wood: F.STAIN[pick(SP_STAIN[s.species] || ['natural'], r)], paint: PAINT[s.finish] || 0, seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      switch (s.kind) {
        case 'sofa': case 'loveseat': case 'club': return ['base', 'arm', 'back', 'seat', 'cushion', s.legs !== 'skirt' ? 'leg' : 'skirt'];
        case 'adirondack': return ['rail', 'leg', 'slat', 'back.slat', 'back.rail', 'arm'];
        case 'peacock': return ['base', 'seat', 'cushion', 'fan', 'rim'];
        case 'log': return ['leg', 'rail', 'arm', 'back.low', 'back.rail', 'back.0', 'seat'];
        case 'equipal': return ['base', 'seat', 'back'];
        case 'bench': return ['seat', 'leg', 'stretcher', s.back === 'slat' && 'back'];
        case 'zabuton': return ['cushion', 'tuft'];
        default: return ['frame', 'back', 'cushion'];
      }
    },
    build: (s, lod, m) => buildLounge(s, lod, m),
  });

  function buildLounge(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, SH = s.sh, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kC = lin(s.colors.cover), kW = lin(s.colors.wood), kDark = lin(0x1e1e20), kP = s.finish && s.finish !== 'natural' ? lin(s.colors.paint) : kW;
    const cMat = s.cover === 'leather' ? 'leather' : s.cover === 'velvet' ? 'velvet' : s.cover === 'vinyl' ? 'vinyl' : 'fabric';
    const wMat = s.species || 'oak';
    const seats = [], probes = [{ name: 'seat', size: 'sh', value: SH, range: LK[s.kind].sh }];
    // a cushion: a rounded slab across x (cx +- hw), its mid-plane from A to B (map points), t thick
    function cushion(name, mat, cx, hw, A, B, t, k, rr = 0.03) {
      const v = unit(sub(B, A)), u = [1, 0, 0], w = cross(u, v), hl = Math.hypot(...sub(B, A)) / 2;
      const o = [cx, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      const r = hi ? Math.min(rr, t * 0.45) : 0;
      const out = hi ? F.densify(K.rrect(hw, hl, Math.max(r + 0.015, 0.045), 3), 0.25) : [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]];
      m.as(name, mat, () => F.slab(m, { o, u, v, w }, out, -t / 2, t / 2, r, k, { nE: hi ? 3 : 1, nT: 1, inset: hi ? 0.06 : undefined }), { joint: true });
    }
    switch (s.kind) {
      case 'sofa': case 'loveseat': case 'club': {
        // legs (or a skirt to the floor), the base, the back frame, two arms, seat and back cushions
        const n = s.kind === 'sofa' ? 3 : s.kind === 'loveseat' ? 2 : 1, skirt = s.legs === 'skirt';
        const legH = skirt ? 0 : s.legs === 'bun' ? 0.08 : 0.12, ct = 0.13, bz = SH - ct, bt = 0.18;
        const aw = s.arm === 'rolled' ? 0.16 : 0.13, aH = Math.min(H - 0.12, SH + 0.2), xa = x0 + aw, xb = x1 - aw;
        // legs
        if (!skirt) {
          const lx = [x0 + 0.05, x1 - 0.05], ly = [yf + 0.07, yb - 0.07];
          if (W > 1.9) lx.splice(1, 0, 0);
          lx.forEach((x, i) => ly.forEach((y, j) => {
            const nm = 'leg.' + i + '.' + j;
            if (s.legs === 'metal') box(nm, 'chrome', x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0, legH + 0.005, N(0.003, 0), lin(0xc8ccd0));
            else if (s.legs === 'bun') lathe(nm, wMat, [x, y, 0], [0, 0, 1], [[0, 0.035], [0.02, 0.045], [0.05, 0.045], [legH + 0.005, 0.035]], N(12, 6), kW);
            else lathe(nm, wMat, [x, y, 0], [0, 0, 1], [[0, 0.016], [legH + 0.005, 0.024]], N(10, 6), kW);
          }));
        }
        // the frame: base between the arms, the back across the whole width, the arms
        const z0 = legH, yF = yf + 0.02;
        box('base', cMat, xa, xb, yF, yb - bt, z0, bz, N(0.02, 0), kC);
        if (skirt && hi) box('skirt', cMat, x0 + 0.004, x1 - 0.004, yf + 0.016, yf + 0.02, 0.012, 0.14, 0, kC.map((v) => v * 0.9), sharp);
        else if (skirt) box('skirt', cMat, x0 + 0.004, x1 - 0.004, yf + 0.016, yf + 0.02, 0.012, 0.14, 0, kC, sharp);
        box('back', cMat, x0, x1, yb - bt, yb, z0, H - 0.04, N(0.035, 0), kC);
        for (const [a, b, j] of [[x0, xa, 0], [xb, x1, 1]]) {
          const rr = aw / 2 + 0.012, rz = aH - rr;
          box('arm.' + j, cMat, a, b, yF, yb - bt, z0, s.arm === 'rolled' ? rz - rr + 0.016 : aH, N(0.025, 0), kC);
          if (s.arm === 'rolled') lathe('arm.' + j + '.roll', cMat, [(a + b) / 2, yF - 0.012, rz], [0, 1, 0], [[0, rr - 0.006], [0.02, rr], [yb - bt - yF + 0.012, rr]], N(16, 6), kC);
        }
        // seat and back cushions, one per seat
        const cw = (xb - xa) / n;
        for (let i = 0; i < n; i++) {
          const cx = xa + (i + 0.5) * cw, hw = cw / 2 - 0.002;
          cushion('seat.' + i, cMat, cx, hw, [0, yF, SH - ct / 2], [0, yb - bt, SH - ct / 2], ct, kC.map((v) => v * 1.04), 0.035);
          const bt2 = 0.15, top = H - 0.11;
          cushion('cushion.' + i, cMat, cx, hw, [0, yb - bt - bt2 / 2 - 0.09, SH + N(0.006, 0.014)], [0, yb - bt - bt2 / 2 - 0.005, top], bt2, kC.map((v) => v * 1.04), 0.035);
          seats.push({ p: [cx, yF + (yb - bt - yF) * 0.35, SH], facing: [0, -1], h: SH });
        }
        break;
      }
      case 'adirondack': {
        // two sloping seat rails on front and back legs, slats across them, a tall slatted back
        // leaning back, wide flat arms on the front legs
        const kA = kP, mat = s.finish !== 'natural' ? 'powder' : wMat;
        const rx = W / 2 - 0.14, zF = SH, zB = SH - 0.09, yR0 = yf + 0.06, yR1 = yb - 0.12, rt = 0.022, rh = 0.09;
        const railZ = (y) => zF + ((zB - zF) * (y - yR0)) / (yR1 - yR0);
        for (const [sx, j] of [[-1, 0], [1, 1]]) {
          const x = sx * rx;
          // the rail: its top edge is the seat's line (slats ride on it)
          tslab('rail.' + j, mat, x - rt / 2, x + rt / 2, [0, yR0 - 0.03, railZ(yR0 - 0.03) - rh / 2 - 0.02], [0, yR1 + 0.06, railZ(yR1 + 0.06) - rh / 2 - 0.02], rh, kA);
          // the front leg outside the rail, up to the arm; the back leg under the rail's rear
          box('leg.f.' + j, mat, x + sx * rt / 2, x + sx * (rt / 2 + 0.022), yR0 + 0.02, yR0 + 0.11, 0, 0.6, N(0.003, 0), kA);
          box('leg.b.' + j, mat, x - 0.04, x + 0.04, yR1 - 0.04, yR1 + 0.04, 0, railZ(yR1) - rh - 0.02 + 0.006, N(0.003, 0), kA);
        }
        // the seat slats, across both rails
        const ns = 7, pitch = (yR1 - yR0) / ns;
        if (!hi) tslab('slat', mat, -rx - 0.03, rx + 0.03, [0, yR0 + 0.004, railZ(yR0 + 0.004) - 0.009], [0, yR1 - 0.008, railZ(yR1 - 0.008) - 0.009], 0.022, kA);
        for (let i = 0; i < (hi ? ns : 0); i++) {
          const ya = yR0 + i * pitch + 0.004, yb2 = ya + pitch - 0.012;
          tslab('slat.' + i, mat, -rx - 0.03, rx + 0.03, [0, ya, railZ(ya) - 0.02 + 0.011], [0, yb2, railZ(yb2) - 0.02 + 0.011], 0.022, kA);
        }
        // the back: a cross rail low behind the seat, the slats rising and leaning to a top rail
        const nb = 5, bw = Math.min(0.085, (2 * (rx - rt / 2 - 0.006) - (nb - 1) * 0.012) / nb), by0 = yR1 - 0.01, bz0 = railZ(yR1) - 0.03, lean = 0.2, top = H - 0.01, slope = lean / (top - bz0 + 0.05);
        box('back.rail', mat, -rx, rx, by0 - 0.02, by0 + 0.02, bz0 - 0.06, bz0, N(0.003, 0), kA);
        if (!hi) tslab('back', mat, -((nb - 1) / 2) * (bw + 0.012) - bw / 2, ((nb - 1) / 2) * (bw + 0.012) + bw / 2, [0, by0 - 0.033, bz0 - 0.05], [0, by0 - 0.033 + slope * (top - bz0 + 0.05), top], 0.02, kA);
        for (let i = 0; i < (hi ? nb : 0); i++) {
          const cx = (i - (nb - 1) / 2) * (bw + 0.012), ht = top - Math.abs(i - (nb - 1) / 2) * 0.05;
          tslab('back.slat.' + i, mat, cx - bw / 2, cx + bw / 2, [0, by0 - 0.033, bz0 - 0.05], [0, by0 - 0.033 + slope * (ht - bz0 + 0.05), ht], 0.02, kA);
        }
        // the upper back rail behind the slats, held up by posts under the arms
        const uz = 0.48, uy = by0 - 0.033 + slope * (uz - bz0 + 0.05) + 0.0102;
        if (hi) box('back.upper', mat, -rx, rx, uy - 0.0, uy + 0.03, uz - 0.035, uz + 0.035, N(0.003, 0), kA);
        // the arms: wide boards on the front legs, running back to the upper rail
        for (const [sx, j] of [[-1, 0], [1, 1]]) {
          const xi = sx * (rx - 0.01), xo = sx * (W / 2);
          box('arm.' + j, mat, Math.min(xi, xo), Math.max(xi, xo), yf, uy + 0.03, 0.6, 0.622, N(0.004, 0), kA);
          if (hi) box('arm.' + j + '.post', mat, sx > 0 ? rx - 0.01 : -rx - 0.02 + 0.01, sx > 0 ? rx + 0.02 - 0.01 : -rx + 0.01, uy, uy + 0.03, uz + 0.035, 0.6, 0, kA, sharp);
        }
        // (the anchor over the middle of the third slat)
        const yS = yR0 + 2 * pitch + 0.004 + (pitch - 0.012) / 2, th = Math.atan2(zF - zB, yR1 - yR0);
        seats.push({ p: [0, yS, railZ(yS) - 0.009 + 0.011 / Math.cos(th)], facing: [0, -1], h: SH });
        break;
      }
      case 'peacock': {
        // an hourglass base, a round seat with its cushion, the great fan of a back with a rolled rim
        const kR = lin(0xc8a66a), rS = Math.min(0.33, D / 2 - 0.04), yc = yf + rS + 0.03;
        lathe('base', 'rattan', [0, yc, 0], [0, 0, 1], [[0, 0.27], [0.05, 0.25], [0.18, 0.12], [SH - 0.16, 0.13], [SH - 0.07, 0.24]], N(20, 8), kR);
        lathe('seat', 'rattan', [0, yc, SH - 0.07], [0, 0, 1], [[0, 0.24], [0.02, rS], [0.04, rS]], N(24, 10), kR);
        lathe('cushion', 'fabric', [0, yc, SH - 0.031], [0, 0, 1], [[0, rS - 0.02], [0.022, rS - 0.03], [0.031, rS - 0.07]], N(20, 8), lin(s.colors.cover));
        // the fan: a slab leaning back 10 degrees, narrow at the seat, flaring to a round top
        const tilt = (10 * Math.PI) / 180, v = [0, Math.sin(tilt), Math.cos(tilt)], u = [1, 0, 0], w = cross(u, v);
        const fo = [0, yc + rS * 0.72, SH - 0.045], Hf = (H - fo[2]) / Math.cos(tilt) - 0.03, Wf = W / 2 - 0.03;
        const out = [[-0.24, 0], [0.24, 0], [Wf * 0.8, Hf * 0.42]];
        for (let i = 0; i <= N(14, 6); i++) { const a = (i / N(14, 6)) * Math.PI; out.push([Wf * Math.cos(a), Hf * 0.5 + (Hf * 0.5) * Math.sin(a)]); }
        out.push([-Wf * 0.8, Hf * 0.42]);
        const fan = out.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.01);
        const offset = (o2, d) => { const L = o2.length; return o2.map((p, i) => { const a = o2[(i - 1 + L) % L], b = o2[(i + 1) % L], e = unit([b[0] - a[0], b[1] - a[1], 0]); return [p[0] + e[1] * d, p[1] - e[0] * d]; }); };
        // (L1: the fan grown to the rim's outer edge, the rim being L0 only)
        const fan1 = offset(fan, 0.03); fan1[0][1] = 0; fan1[1][1] = 0;
        m.as('fan', 'rattan', () => F.slab(m, { o: fo, u, v, w }, hi ? F.densify(fan, 0.25) : fan1, -0.02, 0.02, 0, kR, { nE: 1, nT: 1, inset: hi ? 0.08 : undefined }), { joint: true, sharp: true });
        // its rim: a rolled cane edge round the fan (L0)
        if (hi) {
          const P = (p) => add(add(fo, scl(u, p[0])), scl(v, p[1]));
          // (offset 12 mm out from the fan's edge; open along the bottom, starting up the sides)
          const L = fan.length, off = offset(fan, 0.012);
          const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const rimPts = [lerp(off[1], off[2], 0.2), ...off.slice(2), lerp(off[0], off[L - 1], 0.8)];
          m.as('rim', 'rattan', () => K.sweepPath(m, rimPts.map(P), K.circle(0.022, 8), kR.map((x) => x * 0.9), w, { miter: true, smooth: false }), { joint: true });
          // radial ribs of cane on its face
          for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + (0.7 * i) / 6); rod('fan.rib.' + i, 'rattan', add(P([0, Hf * 0.12]), scl(w, 0.022)), add(P([Wf * 0.82 * Math.cos(a), Hf * 0.5 + Hf * 0.42 * Math.sin(a)]), scl(w, 0.022)), 0.006, kR.map((x) => x * 0.85), { n: 6 }); }
        }
        seats.push({ p: [0, yc - 0.05, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'log': {
        // round logs: four legs, rails tenoned into them, arms on the front legs, a back of upright
        // logs between two back rails, a split-log seat
        const kL = lin(0xa87a4a), rl = 0.045, rr = 0.035, sink = 0.015;
        const lx = W / 2 - rl, fy = yf + rl, by = yb - rl, aZ = SH + 0.24;
        const lrod = (nm, a, b, r, k = kL) => {
          if (hi) return rod(nm, 'pine', a, b, r, k, { n: 12 });
          box(nm, 'pine', Math.min(a[0], b[0]) - (a[0] === b[0] ? r : 0), Math.max(a[0], b[0]) + (a[0] === b[0] ? r : 0), Math.min(a[1], b[1]) - (a[1] === b[1] ? r : 0), Math.max(a[1], b[1]) + (a[1] === b[1] ? r : 0), Math.min(a[2], b[2]) - (a[2] === b[2] ? r : 0), Math.max(a[2], b[2]) + (a[2] === b[2] ? r : 0), 0, k);
        };
        const leg = (nm, x, y, h) => lrod(nm, [x, y, 0], [x, y, h], rl);
        for (const [sx, j] of [[-1, 0], [1, 1]]) { leg('leg.f.' + j, sx * lx, fy, aZ - rr + sink); leg('leg.b.' + j, sx * lx, by, H - 0.01); }
        // a rail from leg to leg, its ends sunk into the legs
        const rail = (nm, a, b, z, r = rr) => { const d = unit(sub([b[0], b[1], 0], [a[0], a[1], 0])), e = rl - sink; lrod(nm, [a[0] + d[0] * e, a[1] + d[1] * e, z], [b[0] - d[0] * e, b[1] - d[1] * e, z], r); };
        const sz = SH - 0.05 - rr;
        for (const [sx, j] of [[-1, 0], [1, 1]]) { rail('rail.side.' + j, [sx * lx, fy], [sx * lx, by], sz); if (hi) rail('rail.low.' + j, [sx * lx, fy], [sx * lx, by], 0.15, 0.028); }
        if (hi) { rail('rail.front', [-lx, fy], [lx, fy], sz - 0.075); rail('rail.back', [-lx, by], [lx, by], sz - 0.075); }
        rail('back.low', [-lx, by], [lx, by], SH + 0.06);
        rail('back.rail', [-lx, by], [lx, by], H - 0.12);
        // the arms: from over the front leg back into the back leg
        for (const [sx, j] of [[-1, 0], [1, 1]]) lrod('arm.' + j, [sx * lx, fy - 0.04, aZ], [sx * lx, by - rl + sink, aZ], rr);
        // the back's upright logs between the rails
        const nb = 3;
        for (let i = 0; i < (hi ? nb : 0); i++) { const x = (i - (nb - 1) / 2) * ((2 * lx) / (nb + 1)); rod('back.' + i, 'pine', [x, by, SH + 0.06 + rr - sink], [x, by, H - 0.12 - rr + sink], 0.028, kL, { n: N(8, 4) }); }
        // the seat: a thick split-log board on the rails
        box('seat', wMat, -lx - 0.01, lx + 0.01, fy + rl, by - rl, sz + rr - 0.004, SH, N(0.01, 0), kW);
        seats.push({ p: [0, fy + (by - fy) * 0.4, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'equipal': {
        // a drum of cedar slats bound by bands, a leather seat, the curved leather back round it
        const kCedar = lin(0xb8844a), kLeather = lin(0xb87a3e), rD = Math.min(W, D) / 2 - 0.02;
        lathe('base', 'oak', [0, 0, 0], [0, 0, 1], [[0, rD * 0.92], [0.04, rD * 0.84], [0.08, rD * 0.78], [SH * 0.5, rD * 0.8], [SH - 0.1, rD * 0.86], [SH - 0.03, rD]], N(32, 8), kCedar);
        lathe('seat', 'leather', [0, 0, SH - 0.03], [0, 0, 1], [[0, rD], [0.022, rD - 0.01], [0.03, rD - 0.05]], N(32, 8), kLeather);
        // the back: a curved panel of leather on its frame, round the rear 200 degrees
        const n = N(24, 4), a0 = Math.PI * 0.95, a1 = Math.PI * 2.05, bh = H - SH + 0.02;
        const path = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [rD * 0.96 * Math.cos(a), -rD * 0.96 * Math.sin(a), SH - 0.012]; });
        m.as('back', 'leather', () => K.sweepPath(m, path, [[0, -0.014], [bh, -0.014], [bh, 0.014], [0, 0.014]], kLeather, [0, 0, 1], { smooth: false }), { joint: true });
        seats.push({ p: [0, -0.04, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'bench': {
        // a plank seat on two slab legs with a stretcher; a slatted back on posts if it has one
        const mat = s.finish !== 'natural' ? 'powder' : wMat, kB = kP, st = 0.04, back = s.back === 'slat', sd = back ? Math.min(D - 0.06, 0.42) : D;
        const syF = yf, syB = yf + sd;
        box('seat', mat, x0, x1, syF, syB, SH - st, SH, N(0.006, 0), kB);
        for (const [x, j] of [[x0 + 0.12, 0], [x1 - 0.16, 1]]) box('leg.' + j, mat, x, x + 0.04, syF + 0.03, syB - 0.03, 0, SH - st, N(0.004, 0), kB);
        box('stretcher', mat, x0 + 0.16, x1 - 0.16, (syF + syB) / 2 - 0.02, (syF + syB) / 2 + 0.02, 0.12, 0.2, N(0.004, 0), kB);
        if (back) {
          // posts behind the seat from the floor, two back slats on their fronts
          const py0 = syB, py1 = Math.min(yb, syB + 0.05);
          for (const [x, j] of [[x0 + 0.12, 0], [x1 - 0.16, 1]]) box('back.post.' + j, mat, x, x + 0.04, py0, py1, 0, H, N(0.004, 0), kB);
          for (const [z, j] of [[SH + 0.12, 0], [H - 0.12, 1]]) box('back.slat.' + j, mat, x0 + 0.02, x1 - 0.02, py0 - 0.022, py0, z, z + 0.1, N(0.004, 0), kB);
        }
        const nS = Math.max(1, Math.floor(W / 0.55));
        for (let i = 0; i < nS; i++) seats.push({ p: [x0 + (i + 0.5) * (W / nS), syF + sd * 0.45, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'zabuton': {
        // a floor cushion, corners tufted, a tie in the middle
        cushion('cushion', 'fabric', 0, W / 2, [0, yf, H / 2], [0, yb, H / 2], H, kC, 0.035);
        if (hi) {
          lathe('tuft', 'fabric', [0, 0, H - 0.004], [0, 0, 1], [[0, 0.012], [0.008, 0.01]], 8, kC.map((x) => x * 0.6));
          for (const [x, y, j] of [[x0 + 0.025, yf + 0.025, 0], [x1 - 0.025, yf + 0.025, 1], [x1 - 0.025, yb - 0.025, 2], [x0 + 0.025, yb - 0.025, 3]]) lathe('tuft.' + j, 'fabric', [x, y, H * 0.5 - 0.01], [x > 0 ? 1 : -1, y > 0 ? 1 : -1, 0.2], [[0, 0.008], [0.03, 0.01], [0.04, 0.004]], 6, kC.map((x2) => x2 * 0.6));
        }
        seats.push({ p: [0, 0.03, H], facing: [0, -1], h: H });
        probes.length = 0; probes.push({ name: 'seat', size: 'h', value: H, range: LK.zabuton.h });
        break;
      }
      default: {
        // zaisu: a low lacquered frame on the floor, its back leaning back, a zabuton on its seat
        const kF = lin(pick([0x2a1410, 0x5a1a14, 0x1e1e20], R)), ft = 0.04, cush = SH - ft;
        box('frame', 'gloss', x0, x1, yf, yb - 0.04, 0, ft, N(0.006, 0), kF);
        const tilt = (18 * Math.PI) / 180, v = [0, Math.sin(tilt), Math.cos(tilt)], len = (H - 0.01) / Math.cos(tilt);
        const w = cross([1, 0, 0], v), b0 = [0, yb - 0.035, 0.006];
        tslab('back', 'gloss', x0, x1, b0, add(b0, scl(v, len - 0.006)), 0.028, kF);
        if (hi) tslab('back.panel', 'fabric', x0 + 0.04, x1 - 0.04, add(add(b0, scl(w, 0.0185)), scl(v, ft + 0.06)), add(add(b0, scl(w, 0.0185)), scl(v, len - 0.06)), 0.009, kC);
        cushion('cushion', 'fabric', 0, W / 2 - 0.02, [0, yf + 0.01, ft + cush / 2], [0, yb - 0.09, ft + cush / 2], cush, kC, 0.025);
        seats.push({ p: [0, yf + (yb - yf) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'back', size: 'h', value: H, range: LK.zaisu.h });
      }
    }
    return { probes, seats, surfaces: [], mount: 'floor', clearance: { front: s.kind === 'zabuton' ? 0.3 : 0.6, back: 0, side: 0 }, collideSplit: [SH + 0.02] };
  }
})();
