// Land generator: makes terrain from a preset and a seed, with rivers and lakes as real water
// bodies. It can fill the whole map, only the ground around stamped reference cards, or an area
// drawn on the map; everything it does is one undo step. The same code makes the small preview in
// the panel (on a coarse grid) and the real terrain (on the terrain's own grid), so what you see is
// what you get.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, V = MB.view, T = MB.tools, Tn = MB.terrain, Ref = MB.ref;
  const h = U.h;
  const LG = (MB.landgen = {});
  const smooth = U.smoothstep;

  // ---- seeded noise --------------------------------------------------------------------------

  const rng = U.mulberry32;
  // 2D gradient noise, about -1..1
  function makeNoise(seed) {
    const r = rng(seed), p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
    const base = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [base[i], base[j]] = [base[j], base[i]];
    }
    for (let i = 0; i < 512; i++) p[i] = base[i & 255];
    for (let i = 0; i < 256; i++) {
      const a = r() * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const g = (ix, iy, dx, dy) => {
        const k = p[p[ix] + iy];
        return gx[k] * dx + gy[k] * dy;
      };
      const u = fade(xf), v = fade(yf);
      const a = g(X, Y, xf, yf), b = g(X + 1, Y, xf - 1, yf), c = g(X, Y + 1, xf, yf - 1), d = g(X + 1, Y + 1, xf - 1, yf - 1);
      return 1.45 * ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v);
    };
  }
  function fbm(n, x, y, oct) {
    let s = 0, amp = 1, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) {
      s += amp * n(x * f + o * 17.3, y * f - o * 9.1);
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return s / norm;
  }
  function ridged(n, x, y, oct) {
    let s = 0, amp = 1, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) {
      const v = 1 - Math.abs(n(x * f + o * 31.7, y * f + o * 5.3));
      s += amp * v * v;
      norm += amp;
      amp *= 0.5;
      f *= 2.1;
    }
    return s / norm; // 0..1, ridges near 1
  }

  // ---- presets -------------------------------------------------------------------------------
  // shape(a, b, k): how much a point wants to be land, before hills are added. a runs toward the
  // sea (or downstream), b across it, both -1..1 over the area. sea: the preset has open sea.

  const PRESETS = [
    { id: 'coastal', name: 'Coastal', sea: true, tip: 'Land on one side, sea on the other', defaults: { genWater: 0.35, genRivers: 1, genLakes: 0, genPeak: 40 },
      shape: (a) => -a * 1.1 },
    { id: 'island', name: 'Island', sea: true, tip: 'Land in the middle, sea all round', defaults: { genWater: 0.5, genRivers: 1, genLakes: 0, genPeak: 45 },
      shape: (a, b) => 0.85 - 1.5 * Math.pow(Math.hypot(a, b), 1.4) },
    { id: 'peninsula', name: 'Peninsula / Neck', sea: true, tip: 'A finger of land into the sea, on a narrow neck', defaults: { genWater: 0.5, genRivers: 0, genLakes: 0, genPeak: 30 },
      shape: (a, b) => {
        const main = -(a + 0.35) * 1.6;
        // the finger: thin at the neck, fatter at the head, rounded at the end
        if (a < -0.45 || a > 0.8) return main;
        const t = (a + 0.45) / 1.25, half = (0.07 + 0.17 * smooth((t - 0.12) / 0.35)) * Math.sqrt(Math.max(0, 1 - smooth((t - 0.72) / 0.28)));
        return Math.max(main, (half - Math.abs(b)) * 5);
      } },
    { id: 'bay', name: 'Bay / harbor', sea: true, tip: 'A sheltered inlet into the coast', defaults: { genWater: 0.3, genRivers: 1, genLakes: 0, genPeak: 35 },
      shape: (a, b) => -(a - 0.3) * 1.2 - 1.6 * Math.exp(-(((a - 0.15) / 0.42) ** 2) - (b / 0.26) ** 2) },
    { id: 'inland', name: 'Inland hills', sea: false, tip: 'Rolling ground, no sea', defaults: { genWater: 0, genRivers: 1, genLakes: 1, genPeak: 45 },
      shape: () => 0.4 },
    { id: 'valley', name: 'Valley', sea: false, tip: 'Two ridges with low ground and a river between', defaults: { genWater: 0, genRivers: 1, genLakes: 0, genPeak: 70 },
      shape: (a, b, k) => 1.6 * Math.pow(Math.abs(b + 0.12 * k.n(a * 1.5, 3.3)), 1.1) - 0.3 * a, flow: true, floor: 0.35 },
    { id: 'lakes', name: 'Lake country', sea: false, tip: 'Hollows that fill into lakes', defaults: { genWater: 0, genRivers: 1, genLakes: 4, genPeak: 35 },
      shape: (a, b, k) => {
        let s = 0.45;
        for (const c of k.basins) s -= c.d * Math.exp(-((a - c.a) ** 2 + (b - c.b) ** 2) / (c.r * c.r));
        return s;
      } },
    { id: 'river', name: 'River', sea: false, tip: 'A river running across the map', defaults: { genWater: 0, genRivers: 1, genLakes: 0, genPeak: 35 },
      shape: (a, b, k) => 0.7 * Math.abs(b - 0.22 * k.n(a * 1.3, 7.7)) - 0.3 * a, flow: true, floor: 0.25 },
    { id: 'mountains', name: 'Mountains', sea: false, tip: 'Steep ridged ground', defaults: { genWater: 0, genRivers: 2, genLakes: 1, genPeak: 140 },
      shape: () => 0.2, ridged: true },
  ];
  LG.PRESETS = PRESETS;
  const presetOf = (id) => PRESETS.find((p) => p.id === id) || PRESETS[0];
  const SIDES = [['east', 'East', 0], ['north', 'North', 90], ['west', 'West', 180], ['south', 'South', 270]];

  T.defOpts({
    genPreset: 'coastal', genSeed: 1234, genHills: 0.5, genPeak: 40, genWater: 0.35, genSide: 'auto', genRagged: 0.5,
    genRivers: 1, genLakes: 0, genRiverWidth: 12, genWeather: 0.4, genPlace: null, genScale: null, genFollow: true,
  });

  // The height scale the stamped cards use, so generated hills match them.
  LG.autoScale = function () {
    const cards = D.list(Ref.CARDS).filter((c) => c.elevation);
    if (!cards.length) return 1;
    return Math.round((cards.reduce((s, c) => s + (c.elevation.heightScale || c.scale || 1), 0) / cards.length) * 100) / 100;
  };
  LG.stampedCards = () => D.list(Ref.CARDS).filter((c) => c.elevation);
  LG.place = () => T.opts.genPlace || 'area';
  // Which way the sea lies from the stamped cards: the side their wet edges face most.
  LG.cardSeaSide = function () {
    if (!Tn.exists()) return null;
    let vx = 0, vy = 0, wet = 0, all = 0;
    for (const c0 of LG.stampedCards()) {
      const c = Ref.stampedAt(c0);
      const fe = Ref.feather(c) + 10; // past the card's soft edge
      for (const p of Ref.rim(c, 96)) {
        const len = Math.hypot(p[0], p[1]) || 1;
        const [x, y] = Ref.toWorld(c, p[0] - (p[0] / len) * fe, p[1] - (p[1] / len) * fe);
        all++;
        if (Tn.heightAt(x, y) >= Tn.seaLevel()) continue;
        wet++;
        const out = Math.hypot(x - c.x, y - c.y) || 1;
        vx += (x - c.x) / out;
        vy += (y - c.y) / out;
      }
    }
    if (!wet || wet / all < 0.05 || Math.hypot(vx, vy) < wet * 0.15) return null;
    const deg = ((Math.atan2(vy, vx) * 180) / Math.PI + 360) % 360;
    return SIDES[Math.round(deg / 90) % 4][0];
  };
  LG.side = () => (T.opts.genSide === 'auto' ? LG.cardSeaSide() || 'east' : T.opts.genSide);

  // ---- the drawn area ------------------------------------------------------------------------
  LG.area = null; // [[x, y], ...] in world metres, for "In an area I draw"
  LG.drawing = null; // corners being clicked

  // ---- building the land on a grid -----------------------------------------------------------
  // grid: { n, x0, y0, step } (row 0 = south). base: current heights on that grid. Returns new
  // heights Z, the weight W of the new land at each cell, lakes and rivers.
  function build(o, grid, base) {
    const { n, x0, y0, step } = grid, nn = n * n;
    const sea = Tn.exists() ? Tn.seaLevel() : 0, pre = presetOf(o.preset);
    const k = { n: makeNoise(o.seed * 7 + 3) };
    const noise = makeNoise(o.seed), warpN = makeNoise(o.seed + 101), detailN = makeNoise(o.seed + 202), bendN = makeNoise(o.seed + 505);
    const r = rng(o.seed + 303);
    k.basins = [];
    for (let i = 0; i < Math.max(o.lakes, 3) + 2; i++) k.basins.push({ a: r() * 1.5 - 0.75, b: r() * 1.5 - 0.75, r: 0.12 + r() * 0.16, d: 0.5 + r() * 0.4 });
    // the frame the preset is laid out in: the drawn area, or the whole terrain
    let fx0, fy0, fsize;
    if (o.place === 'area' && o.area) {
      const b = G.bbox(o.area);
      fsize = Math.max(b[2] - b[0], b[3] - b[1]);
      fx0 = (b[0] + b[2]) / 2 - fsize / 2;
      fy0 = (b[1] + b[3]) / 2 - fsize / 2;
    } else {
      fx0 = x0;
      fy0 = y0;
      fsize = (n - 1) * step;
    }
    const featM = U.clamp(fsize / 3.2, 160, 1400); // how far apart the hills are, in metres
    const ang = ((SIDES.find((s) => s[0] === o.side) || SIDES[0])[2] * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    // weight: where the new land goes
    const W = new Float32Array(nn);
    if (o.place === 'area' && o.area) {
      const fe = Math.max(step * 3, fsize * 0.08);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = x0 + i * step, y = y0 + j * step;
        if (!G.pointInPoly(o.area, x, y)) continue;
        W[j * n + i] = smooth(Ref.ringDist(o.area, x, y) / fe);
      }
    } else if (o.place === 'around') {
      const cover = Ref.cover(LG.stampedCards());
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) W[j * n + i] = 1 - cover(x0 + i * step, y0 + j * step);
    } else W.fill(1);
    // Around stamped cards the new land carries on from them: their coastline and their heights
    // are spread outward and the preset takes over with distance (over `reach` metres).
    let follow = null;
    if (o.place === 'around' && o.follow) {
      const known = new Float32Array(nn);
      let any = 0;
      for (let c = 0; c < nn; c++) if (W[c] < 0.05) { known[c] = 1; any++; }
      if (any) {
        const land = new Float32Array(nn);
        for (let c = 0; c < nn; c++) land[c] = base[c] > sea ? 1 : -1;
        follow = { L: pullPush(land, known, n), Hf: pullPush(base, known, n), Dm: distanceFrom(known, n, step), reach: Math.max(300, fsize * 0.22) };
      }
    }
    const tOf = (c) => (follow ? smooth(follow.Dm[c] / follow.reach) : 1);

    // raw "landness": preset shape plus hills
    const raw = new Float32Array(nn);
    const hills = 0.15 + o.hills * 0.85, ragged = pre.sea ? o.ragged : 0.3;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        const x = x0 + i * step, y = y0 + j * step;
        const u = ((x - fx0) / fsize) * 2 - 1, v = ((y - fy0) / fsize) * 2 - 1;
        const wx = x / featM, wy = y / featM;
        // a ragged coast: push the frame around before reading the shape
        const du = ragged * 0.22 * fbm(warpN, wx * 0.7, wy * 0.7, 4), dv = ragged * 0.22 * fbm(warpN, wx * 0.7 + 40, wy * 0.7 - 40, 4);
        // ...and big bends over the whole area: headlands, coves, an island that is not a circle
        const bend = pre.sea ? 0.16 + 0.2 * ragged : 0.1;
        const uu = u + du + bend * fbm(bendN, u * 1.2 + 5.1, v * 1.2, 3), vv = v + dv + bend * fbm(bendN, u * 1.2 - 7.3, v * 1.2 + 2.2, 3);
        const a = uu * ca + vv * sa, b = -uu * sa + vv * ca;
        let s = pre.shape(a, b, k);
        const hill = pre.ridged ? ridged(noise, wx * 0.8, wy * 0.8, 6) * 1.2 - 0.35 : fbm(noise, wx, wy, 6);
        // a valley or river floor stays fairly level: hills grow toward the sides
        const hk = pre.floor ? 0.25 + 0.75 * smooth(Math.abs(b) / pre.floor) : 1;
        s += hill * hills * (pre.sea ? 0.55 : 0.8) * hk + 0.06 * fbm(detailN, wx * 6, wy * 6, 3);
        raw[idx] = s;
      }
    }
    // where the sea comes in: below the level that leaves the asked-for share of the area wet
    let vals = [];
    for (let idx = 0; idx < nn; idx += 1) if (W[idx] > 0.5) vals.push(raw[idx]);
    vals.sort((p, q) => p - q);
    const water = pre.sea || o.water > 0 ? U.clamp(o.water, 0, 0.9) : 0;
    let lo = vals.length ? vals[0] : -1, hi = vals.length ? vals[vals.length - 1] : 1;
    let thr = water > 0 && vals.length ? vals[Math.floor(water * (vals.length - 1))] : lo - 1e-3;
    if (follow) {
      // near the cards the coast is theirs, carried on (with a little raggedness); with
      // distance it becomes the preset's own. The coastline is wherever this crosses zero.
      for (let idx = 0; idx < nn; idx++) {
        const t = tOf(idx), i = idx % n, j = (idx - i) / n;
        const rag = 0.12 * fbm(warpN, (x0 + i * step) / 90, (y0 + j * step) / 90, 3);
        raw[idx] = t * (raw[idx] - thr) + (1 - t) * (0.5 * follow.L[idx] + rag);
      }
      vals = [];
      for (let idx = 0; idx < nn; idx++) if (W[idx] > 0.5) vals.push(raw[idx]);
      vals.sort((p, q) => p - q);
      lo = Math.min(-1e-3, vals.length ? vals[0] : -1);
      hi = Math.max(1e-3, vals.length ? vals[vals.length - 1] : 1);
      thr = 0;
    }
    const peak = o.peak * o.scale, depth = Math.max(2, 9 * o.scale + 2);
    const Z = new Float32Array(nn);
    for (let idx = 0; idx < nn; idx++) {
      const s = raw[idx];
      let z;
      if (s >= thr) {
        const e = U.clamp((s - thr) / Math.max(1e-6, hi - thr), 0, 1);
        z = sea + 0.6 + peak * Math.pow(e, pre.ridged ? 1.25 : 1.5) + (water > 0 || follow ? 0 : 2);
      } else {
        const e = U.clamp((thr - s) / Math.max(1e-6, thr - lo), 0, 1);
        z = sea - 0.8 - depth * Math.pow(e, 0.6);
      }
      Z[idx] = z;
    }
    // near the cards the ground also takes their heights, so hills run on across the seam
    if (follow) {
      for (let idx = 0; idx < nn; idx++) {
        const t = tOf(idx);
        if (t >= 1) continue;
        let zz = follow.Hf[idx] * (1 - t) + Z[idx] * t;
        zz = Z[idx] > sea ? Math.max(zz, sea + 0.4) : Math.min(zz, sea - 0.6); // the coastline stays where it was drawn
        Z[idx] = zz;
      }
    }
    // weathering: material slides off slopes steeper than a set angle, which wears hills smooth
    const passes = Math.round(o.weather * 40);
    if (passes) {
      const talus = step * (pre.ridged ? 0.9 : 0.45), nb = [1, -1, n, -n];
      for (let it = 0; it < passes; it++) {
        for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
          const c = j * n + i;
          if (Z[c] <= sea) continue;
          let best = 0, to = -1;
          for (const d of nb) {
            const diff = Z[c] - Z[c + d];
            if (diff > best) { best = diff; to = c + d; }
          }
          if (best > talus) {
            const move = (best - talus) * 0.25;
            Z[c] -= move;
            Z[to] += move;
          }
        }
      }
    }
    // blend into what is there
    const out = new Float32Array(nn);
    for (let idx = 0; idx < nn; idx++) out[idx] = base[idx] + (Z[idx] - base[idx]) * W[idx];
    const res = { Z: out, W, sea, lakes: [], rivers: [], n, x0, y0, step, frame: { fx0, fy0, fsize, ca, sa } };
    waterways(o, res, pre, k);
    return res;
  }

  // Spread known values outward to fill the unknown cells smoothly (pull-push): w is how sure
  // each cell is (1: known, 0: unknown). Near the known cells the result follows them; far away
  // it settles toward their wider average.
  function pullPush(v, w, n) {
    const levels = [{ n, v: Float32Array.from(v), w: Float32Array.from(w) }];
    while (levels[levels.length - 1].n > 1) {
      const f = levels[levels.length - 1], m = Math.ceil(f.n / 2), cv = new Float32Array(m * m), cw = new Float32Array(m * m);
      for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) {
        const a = j * f.n + i, wt = f.w[a];
        if (!wt) continue;
        const b = (j >> 1) * m + (i >> 1);
        cv[b] += wt * f.v[a];
        cw[b] += wt;
      }
      for (let b = 0; b < m * m; b++) {
        if (cw[b] > 0) cv[b] /= cw[b];
        cw[b] = Math.min(1, cw[b]);
      }
      levels.push({ n: m, v: cv, w: cw });
    }
    for (let k = levels.length - 2; k >= 0; k--) {
      const f = levels[k], c = levels[k + 1];
      for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) {
        const a = j * f.n + i;
        if (f.w[a] >= 1) continue;
        // the coarser level, read smoothly between its cells
        const fx = U.clamp((i + 0.5) / 2 - 0.5, 0, c.n - 1), fy = U.clamp((j + 0.5) / 2 - 0.5, 0, c.n - 1);
        const i0 = Math.floor(fx), j0 = Math.floor(fy), i1 = Math.min(c.n - 1, i0 + 1), j1 = Math.min(c.n - 1, j0 + 1), tx = fx - i0, ty = fy - j0;
        const up = (c.v[j0 * c.n + i0] * (1 - tx) + c.v[j0 * c.n + i1] * tx) * (1 - ty) + (c.v[j1 * c.n + i0] * (1 - tx) + c.v[j1 * c.n + i1] * tx) * ty;
        f.v[a] = f.w[a] * f.v[a] + (1 - f.w[a]) * up;
      }
    }
    return levels[0].v;
  }
  // Distance in metres from the nearest cell marked in src (two-pass chamfer).
  function distanceFrom(src, n, step) {
    const d = new Float32Array(n * n).fill(1e9), dg = step * Math.SQRT2;
    for (let c = 0; c < n * n; c++) if (src[c]) d[c] = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = j * n + i;
      if (i > 0) d[c] = Math.min(d[c], d[c - 1] + step);
      if (j > 0) {
        d[c] = Math.min(d[c], d[c - n] + step);
        if (i > 0) d[c] = Math.min(d[c], d[c - n - 1] + dg);
        if (i < n - 1) d[c] = Math.min(d[c], d[c - n + 1] + dg);
      }
    }
    for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) {
      const c = j * n + i;
      if (i < n - 1) d[c] = Math.min(d[c], d[c + 1] + step);
      if (j < n - 1) {
        d[c] = Math.min(d[c], d[c + n] + step);
        if (i < n - 1) d[c] = Math.min(d[c], d[c + n + 1] + dg);
        if (i > 0) d[c] = Math.min(d[c], d[c + n - 1] + dg);
      }
    }
    return d;
  }

  // ---- lakes and rivers ----------------------------------------------------------------------
  // Fill every hollow from the sea and the map edge inwards (priority flood). That gives each
  // cell the way water leaves it and the level a hollow fills to. Big hollows become lakes, the
  // rest are filled in so the ground drains, and rivers follow the way the water leaves.
  function waterways(o, res, pre, k) {
    const { Z, W, sea, n, step } = res, nn = n * n;
    const F = new Float32Array(nn), parent = new Int32Array(nn).fill(-2);
    // binary heap of cell indices keyed by F
    const heap = new Int32Array(nn);
    let size = 0;
    const push = (c) => {
      let i = size++;
      heap[i] = c;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (F[heap[p]] <= F[c]) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = c;
    };
    const pop = () => {
      const top = heap[0], last = heap[--size];
      let i = 0;
      while (true) {
        let m = i * 2 + 1;
        if (m >= size) break;
        if (m + 1 < size && F[heap[m + 1]] < F[heap[m]]) m++;
        if (F[heap[m]] >= F[last]) break;
        heap[i] = heap[m];
        i = m;
      }
      heap[i] = last;
      return top;
    };
    const fr = res.frame;
    const along = (c) => {
      const ci = c % n, cj = (c - ci) / n, x = res.x0 + ci * step, y = res.y0 + cj * step;
      const u = ((x - fr.fx0) / fr.fsize) * 2 - 1, v = ((y - fr.fy0) / fr.fsize) * 2 - 1;
      return [u * fr.ca + v * fr.sa, -u * fr.sa + v * fr.ca];
    };
    // A river or valley runs off its downstream edge only, so its river follows the whole trough
    // (in an area or around stamps, ground outside the new land drains as usual).
    const edgeOut = (c) => !pre.flow || W[c] < 0.5 || along(c)[0] > 0.6;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = j * n + i;
      if (((i === 0 || j === 0 || i === n - 1 || j === n - 1) && edgeOut(c)) || Z[c] < sea) {
        F[c] = Z[c];
        parent[c] = -1;
        push(c);
      }
    }
    const eps = 1e-4 * step;
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
    while (size) {
      const c = pop(), ci = c % n, cj = (c - ci) / n;
      for (let d = 0; d < 8; d++) {
        const i = ci + DX[d], j = cj + DY[d];
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        const q = j * n + i;
        if (parent[q] !== -2) continue;
        F[q] = Math.max(Z[q], F[c] + eps);
        parent[q] = c;
        push(q);
      }
    }
    // hollows inside the new land
    const minDepth = 0.5, lakeMinCells = Math.max(6, Math.round(2500 / (step * step)));
    const comp = new Int32Array(nn).fill(-1), comps = [];
    for (let s = 0; s < nn; s++) {
      if (comp[s] !== -1 || F[s] - Z[s] < minDepth || W[s] < 0.5 || Z[s] < sea) continue;
      const cells = [], stack = [s];
      comp[s] = comps.length;
      let deepest = 0, level = Infinity;
      while (stack.length) {
        const c = stack.pop(), ci = c % n;
        cells.push(c);
        deepest = Math.max(deepest, F[c] - Z[c]);
        level = Math.min(level, F[c]);
        for (const q of [ci > 0 ? c - 1 : -1, ci < n - 1 ? c + 1 : -1, c - n, c + n]) {
          if (q < 0 || q >= nn || comp[q] !== -1 || F[q] - Z[q] <= 0.05 || W[q] < 0.5) continue;
          comp[q] = comps.length;
          stack.push(q);
        }
      }
      comps.push({ cells, deepest, level });
    }
    comps.sort((a, b) => b.cells.length - a.cells.length);
    const lakeCell = new Uint8Array(nn);
    comps.forEach((cm, i) => {
      if (i < o.lakes && cm.cells.length >= lakeMinCells) {
        res.lakes.push(cm);
        for (const c of cm.cells) lakeCell[c] = 1;
      }
    });
    // every other hollow in the new land is filled, so water runs off it
    for (let c = 0; c < nn; c++) if (!lakeCell[c] && F[c] > Z[c] && W[c] > 0) Z[c] += (F[c] - Z[c]) * W[c];
    res.F = F;
    res.lakeCell = lakeCell;
    // rivers: from high ground, down the way the water leaves, to the sea, the edge or a river
    if (!o.rivers) return;
    const riverCell = new Uint8Array(nn), cand = [];
    let landTop = sea;
    for (let c = 0; c < nn; c++) if (W[c] > 0.5 && Z[c] > landTop) landTop = Z[c];
    const margin = Math.round(n * 0.04);
    for (let j = margin; j < n - margin; j++) for (let i = margin; i < n - margin; i++) {
      const c = j * n + i;
      if (W[c] < 0.95 || lakeCell[c] || Z[c] < sea + (landTop - sea) * 0.35) continue;
      cand.push(c);
    }
    // a river or valley preset starts its main river at the upstream end of the trough
    let ordered;
    if (pre.id === 'river' || pre.id === 'valley') {
      const up = [];
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
        const c = j * n + i, [a] = along(c);
        if (a < -0.8 && W[c] > 0.9 && !lakeCell[c]) up.push(c);
      }
      // the lowest point of the upstream edge is where the trough is
      up.sort((p, q) => F[p] - F[q]);
      ordered = up.slice(0, 1).concat(cand.sort((p, q) => F[q] - F[p]));
    } else ordered = cand.sort((p, q) => F[q] - F[p]);
    const r = rng(o.seed + 909);
    // spread the sources: shuffle the top of the list a little, keep them apart
    const top = ordered.slice(pre.id === 'river' || pre.id === 'valley' ? 1 : 0, Math.max(50, Math.floor(ordered.length * 0.3)));
    for (let i = top.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [top[i], top[j]] = [top[j], top[i]];
    }
    const sources = (pre.id === 'river' || pre.id === 'valley' ? ordered.slice(0, 1) : []).concat(top);
    const spacing = n * 0.25, chosen = [];
    for (const s of sources) {
      if (res.rivers.length >= o.rivers) break;
      const si = s % n, sj = (s - si) / n;
      if (chosen.some(([ci, cj]) => Math.hypot(ci - si, cj - sj) < spacing)) continue;
      const path = [s];
      let c = parent[s], joined = false;
      while (c >= 0) {
        path.push(c);
        if (Z[c] < sea) break;
        if (W[c] < 0.3) break; // a stamped card's ground: the river ends at its edge, it does not cut through
        if (riverCell[c]) { joined = true; break; }
        c = parent[c];
      }
      if (path.length < n * 0.12) continue;
      chosen.push([si, sj]);
      for (const q of path) riverCell[q] = 1;
      res.rivers.push({ cells: path, joined });
    }
  }

  // ---- shapes for the water records --------------------------------------------------------

  const cellXY = (res, c) => {
    const i = c % res.n;
    return [res.x0 + i * res.step, res.y0 + ((c - i) / res.n) * res.step];
  };
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let best = -1, at = -1;
      const A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((pts[i][0] - A[0]) * dy - (pts[i][1] - A[1]) * dx) / l;
        if (d > best) { best = d; at = i; }
      }
      if (best > tol) {
        keep[at] = 1;
        stack.push([a, at], [at, b]);
      }
    }
    return pts.filter((_, i) => keep[i]);
  }
  // A closed ring: split it at the point farthest from its first, simplify both halves.
  function simplifyRing(ring, tol) {
    if (ring.length < 4) return ring.slice();
    let far = 0, best = -1;
    ring.forEach((p, i) => {
      const d = (p[0] - ring[0][0]) ** 2 + (p[1] - ring[0][1]) ** 2;
      if (d > best) { best = d; far = i; }
    });
    const a = simplify(ring.slice(0, far + 1), tol), b = simplify(ring.slice(far).concat([ring[0]]), tol);
    return a.concat(b.slice(1, -1));
  }
  function chaikin(pts, closed, rounds) {
    let p = pts;
    for (let r = 0; r < rounds; r++) {
      const out = closed ? [] : [p[0]];
      const m = closed ? p.length : p.length - 1;
      for (let i = 0; i < m; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      if (!closed) out.push(p[p.length - 1]);
      p = out;
    }
    return p;
  }
  // A lake's outline: its cells as row runs, joined, then smoothed.
  function lakeShapes(res, lake) {
    const { n, step } = res, rows = new Map();
    for (const c of lake.cells) {
      const i = c % n, j = (c - i) / n;
      if (!rows.has(j)) rows.set(j, []);
      rows.get(j).push(i);
    }
    const rects = [];
    for (const [j, is] of rows) {
      is.sort((a, b) => a - b);
      let s = is[0], prev = is[0];
      const flush = (e) => {
        const x0 = res.x0 + (s - 0.5) * step, x1 = res.x0 + (e + 0.5) * step, y0 = res.y0 + (j - 0.52) * step, y1 = res.y0 + (j + 0.52) * step; // a hair of overlap so rows join
        rects.push({ polygon: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], holes: [] });
      };
      for (let q = 1; q < is.length; q++) {
        if (is[q] !== prev + 1) { flush(prev); s = is[q]; }
        prev = is[q];
      }
      flush(prev);
    }
    const tidy = (ring) => P.round(simplifyRing(chaikin(simplifyRing(ring, step * 0.9), true, 2), step * 0.35));
    return P.union(rects, step * step * 4).map((sh) => ({ polygon: tidy(sh.polygon), holes: (sh.holes || []).filter((hh) => Math.abs(P.area(hh)) > step * step * 6).map(tidy) }));
  }
  // A river's water: stretches short enough that each can lie flat at its own level, a step
  // down from the one above, along a channel cut into the ground.
  function riverRecords(res, river, o) {
    const { step, sea } = res, F = res.F;
    const every = Math.max(1, Math.round(10 / step));
    let pts = [], prof = [];
    river.cells.forEach((c, i) => {
      if (i % every && i !== river.cells.length - 1) return;
      pts.push(cellXY(res, c));
      prof.push(F[c]);
    });
    // banks only ever go down toward the mouth
    for (let i = 1; i < prof.length; i++) prof[i] = Math.min(prof[i], prof[i - 1]);
    const out = [], STEP = 2.0, MAXLEN = 900;
    let i0 = 0;
    const width = o.riverWidth;
    const inLakeOrSea = (c) => res.lakeCell[c] || res.Z[c] < sea;
    const cellsAt = [];
    river.cells.forEach((c, i) => { if (!(i % every) || i === river.cells.length - 1) cellsAt.push(c); });
    while (i0 < pts.length - 1) {
      if (inLakeOrSea(cellsAt[i0])) { i0++; continue; }
      let i = i0 + 1, len = 0;
      while (i < pts.length - 1 && prof[i0] - prof[i + 1] <= STEP && len < MAXLEN && !inLakeOrSea(cellsAt[i + 1])) {
        len += G.dist(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        i++;
      }
      // reach a little into the sea or lake below so the water meets
      const end = Math.min(pts.length - 1, i + (inLakeOrSea(cellsAt[Math.min(pts.length - 1, i + 1)]) ? 1 : 0));
      const line = chaikin(pts.slice(i0, end + 1), false, 2);
      if (line.length >= 2) {
        const t = i0 / Math.max(1, pts.length - 1), hw = (width / 2) * (0.55 + 0.45 * t);
        const shapes = P.buffer(line.map((p) => p.slice()), hw);
        const level = Math.max(sea + 0.1, prof[i] - 0.4);
        for (const sh of shapes) if (sh.polygon.length >= 3) out.push({ polygon: P.round(simplifyRing(sh.polygon, 0.4)), holes: [], level: U.r2(level), depth: U.clamp(width / 6, 1, 4) });
      }
      i0 = i;
    }
    return out;
  }

  // ---- options -> one run ------------------------------------------------------------------

  LG.opts = function () {
    const t = T.opts;
    return {
      preset: t.genPreset, seed: t.genSeed | 0, hills: t.genHills, peak: t.genPeak, water: t.genWater, side: LG.side(), ragged: t.genRagged,
      rivers: t.genRivers | 0, lakes: t.genLakes | 0, riverWidth: t.genRiverWidth, weather: t.genWeather,
      place: LG.place(), area: LG.area, scale: t.genScale || LG.autoScale(), follow: t.genFollow !== false,
    };
  };

  // Generate onto the real terrain: one undo step, water bodies included.
  LG.generate = function (opts) {
    const o = Object.assign(LG.opts(), opts || {});
    if (o.place === 'area' && !(o.area && o.area.length >= 3)) throw new Error('Draw the area first.');
    D.begin('Generate land');
    try {
      Tn.ensure();
      const m = Tn.meta(), N = Tn.N;
      const before = Tn.snapshot();
      const res = build(o, { n: N, x0: m.originX, y0: m.originY, step: m.sampleMeters }, before);
      Tn.setBase(res.Z); // (detail tiles, on a map over 2 km, move with the ground under them)
      Tn.record(before, [0, 0, N - 1, N - 1], 'Generate land');
      let lakes = 0, rivers = 0;
      for (const lake of res.lakes) {
        for (const sh of lakeShapes(res, lake)) {
          if (sh.polygon.length < 3) continue;
          D.add('water', { id: D.uid('w', 'water'), kind: 'pond', approxDepth: U.clamp(Math.round(lake.deepest * 10) / 10, 1, 40), level: U.r2(lake.level), polygon: sh.polygon, holes: sh.holes.length ? sh.holes : undefined, generated: true });
          lakes++;
        }
      }
      for (const river of res.rivers) {
        const recs = riverRecords(res, river, o);
        for (const r of recs) D.add('water', { id: D.uid('w', 'water'), kind: 'river', approxDepth: r.depth, level: r.level, polygon: r.polygon, generated: true });
        if (recs.length) rivers++;
      }
      D.commit();
      return { lakes, rivers, place: o.place };
    } catch (e) {
      D.cancel();
      throw e;
    }
  };

  // ---- preview -----------------------------------------------------------------------------

  const PN = 192;
  let pv = { key: null, img: null, res: null };
  // another map: its drawn area, half-drawn corners and preview were the last map's
  D.on('load', () => {
    LG.area = null;
    LG.drawing = null;
    pv = { key: null, img: null, res: null };
  });
  function previewKey(o) {
    return JSON.stringify([o, Tn.exists() ? Tn.version : -1, Tn.exists() ? Tn.extent() : 0]);
  }
  // a run as a picture: the ground colored by height and lit from the north-west, sea, lakes and rivers
  function shaded(res, n, step) {
    const img = new ImageData(n, n), col = [0, 0, 0], Z = res.Z;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = j * n + i, z = Z[c];
      Tn.color(z - res.sea, col);
      const zx = Z[Math.min(n - 1, i + 1) + j * n] - Z[Math.max(0, i - 1) + j * n], zy = Z[i + Math.min(n - 1, j + 1) * n] - Z[i + Math.max(0, j - 1) * n];
      const shade = z < res.sea ? 1 : U.clamp(1 + (-zx + zy) / (step * 2) * 0.9, 0.55, 1.35);
      let [rr, gg, bb] = col.map((v) => v * shade);
      if (res.lakeCell && res.lakeCell[c]) [rr, gg, bb] = [90, 154, 192];
      if (res.W[c] < 0.5) [rr, gg, bb] = [rr * 0.6 + 20, gg * 0.6 + 20, bb * 0.6 + 20]; // ground that stays as it is
      const o4 = ((n - 1 - j) * n + i) * 4;
      img.data[o4] = rr;
      img.data[o4 + 1] = gg;
      img.data[o4 + 2] = bb;
      img.data[o4 + 3] = 255;
    }
    return img;
  }
  function show(cv, img, res, n) {
    const ctx = cv.getContext('2d');
    cv.width = cv.height = n;
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = '#5aa8d8';
    ctx.lineWidth = (1.6 * n) / PN;
    ctx.lineJoin = 'round';
    for (const rv of res.rivers) {
      ctx.beginPath();
      rv.cells.forEach((c, i) => {
        const x = c % n, y = n - 1 - (c - x) / n;
        if (i) ctx.lineTo(x + 0.5, y + 0.5);
        else ctx.moveTo(x + 0.5, y + 0.5);
      });
      ctx.stroke();
    }
    return ctx;
  }
  // a preset as it comes, over a whole new map (js/start-screen.js); a picture of any such run; a small one of each preset
  LG.fresh = (id) => {
    const p = presetOf(id), d = p.defaults;
    return { preset: p.id, seed: 1234, hills: 0.5, peak: d.genPeak, water: d.genWater, side: 'east', ragged: 0.5, rivers: d.genRivers, lakes: d.genLakes, riverWidth: 12, weather: 0.4, place: 'whole', area: null, scale: 1, follow: false };
  };
  LG.sketch = (cv, o, n) => {
    const step = 2048 / (n - 1), res = build(o, { n, x0: -1024, y0: -1024, step }, new Float32Array(n * n));
    show(cv, shaded(res, n, step), res, n);
  };
  const thumbs = new Map();
  LG.thumb = (id) => {
    if (!thumbs.has(id)) { const cv = document.createElement('canvas'); LG.sketch(cv, LG.fresh(id), 96); thumbs.set(id, cv.toDataURL()); }
    return h('img', { src: thumbs.get(id), alt: '', draggable: false });
  };
  LG.preview = function (cv) {
    const o = LG.opts(), key = previewKey(o);
    // (close up on the area, when there is one)
    const a = o.place === 'area' && o.area && G.bbox(o.area), half = a && Math.max(a[2] - a[0], a[3] - a[1]) * 0.6, mx = a && (a[0] + a[2]) / 2, my = a && (a[1] + a[3]) / 2;
    const ext = a ? [mx - half, my - half, mx + half, my + half] : Tn.extent(), step = (ext[2] - ext[0]) / (PN - 1);
    if (pv.key !== key) {
      const base = new Float32Array(PN * PN);
      for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) base[j * PN + i] = Tn.heightAt(ext[0] + i * step, ext[1] + j * step);
      const ok = o.place !== 'area' || (o.area && o.area.length >= 3);
      const res = ok ? build(o, { n: PN, x0: ext[0], y0: ext[1], step }, base) : { Z: base, W: new Float32Array(PN * PN), lakes: [], rivers: [], sea: Tn.seaLevel(), lakeCell: new Uint8Array(PN * PN) };
      const img = shaded(res, PN, step);
      pv = { key, img, res };
    }
    const ctx = show(cv, pv.img, pv.res, PN);
    // the stamped cards and the drawn area, outlined
    const toPx = (p) => [((p[0] - ext[0]) / (ext[2] - ext[0])) * PN, PN - ((p[1] - ext[1]) / (ext[3] - ext[1])) * PN];
    ctx.lineWidth = 1;
    const ring = (pts, color) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(...toPx(p)) : ctx.moveTo(...toPx(p))));
      ctx.closePath();
      ctx.stroke();
    };
    for (const c of LG.stampedCards()) ring(Ref.outline(c).map((p) => Ref.toWorld(Ref.stampedAt(c), p[0], p[1])), 'rgba(255,255,255,0.55)');
    if (o.place === 'area' && LG.area) ring(LG.area, '#4cc2ff');
  };

  // ---- the tool ------------------------------------------------------------------------------

  let pvTimer = null;
  const schedulePreview = () => {
    clearTimeout(pvTimer);
    pvTimer = setTimeout(() => {
      const cv = document.getElementById('gen-preview');
      if (cv) LG.preview(cv);
    }, 60);
  };
  const setOpt = (k, v) => {
    T.opts[k] = v;
    T.saveOpts();
  };
  function slider(label, key, min, max, stepv, fmt, tip) {
    const out = h('span', { class: 'dim' }, fmt(T.opts[key]));
    const inp = h('input', { type: 'range', min, max, step: stepv, value: T.opts[key], title: tip || '' });
    inp.addEventListener('input', () => {
      T.opts[key] = +inp.value;
      out.textContent = fmt(T.opts[key]);
      schedulePreview();
    });
    inp.addEventListener('change', () => T.saveOpts());
    return h('label', { class: 'group slider', title: tip || '' }, label, inp, out);
  }

  const genTool = {
    id: 'generate', name: 'Random land in an area', short: 'Random area', key: 'q', cursor: 'default', group: 'land',
    icon: '<path d="M3 18l5-7 4 5 3-4 6 6zM16 4l.8 1.7L18.5 6.5l-1.7.8L16 9l-.8-1.7-1.7-.8 1.7-.8z"/>',
    hint: 'Drag a box on the map, pick a kind of land, then press Make the land. One Undo takes it all back.',
    activate() {
      T.opts.genPlace = 'area'; // (the whole map is the start screen's: js/start-screen.js)
      this.cursorHint();
    },
    cursorHint() {
      V.canvas.style.cursor = LG.place() === 'area' ? 'crosshair' : 'default';
    },
    deactivate() {
      LG.drawing = null;
      this.box = null;
    },
    onUp() {
      const b = this.box; this.box = null;
      if (!b) return;
      const [x0, y0, x1, y1] = [Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.max(b[0], b[2]), Math.max(b[1], b[3])];
      if (x1 - x0 < 60 || y1 - y0 < 60) { if (V.cam.zoom * Math.max(x1 - x0, y1 - y0) > 8) MB.ui.toast('That box is too small: make it at least 60 m each way.'); return; }
      LG.area = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => p.map(U.r2));
      MB.bus.emit('sel');
      schedulePreview();
    },
    onDown(ev) {
      if (!LG.drawing) { if (LG.place() === 'area') this.box = [ev.x, ev.y, ev.x, ev.y]; return; }
      const pts = LG.drawing.pts;
      if (pts.length >= 3) {
        const [fx, fy] = V.w2s(pts[0][0], pts[0][1]);
        if (Math.hypot(fx - ev.sx, fy - ev.sy) < 10) return this.finishArea();
      }
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(...V.w2s(last[0], last[1]).map((v, i) => v - [ev.sx, ev.sy][i])) > 3) pts.push([ev.x, ev.y]);
    },
    onMove(ev) {
      if (LG.drawing) LG.drawing.hover = [ev.x, ev.y];
      else if (this.box) (this.box[2] = ev.x), (this.box[3] = ev.y), V.request();
    },
    onDbl() {
      if (LG.drawing) this.finishArea();
    },
    finishArea() {
      const pts = LG.drawing && LG.drawing.pts;
      if (!pts || pts.length < 3) return;
      LG.area = pts.map((p) => [U.r2(p[0]), U.r2(p[1])]);
      LG.drawing = null;
      this.cursorHint();
      MB.bus.emit('sel');
      schedulePreview();
    },
    onCancel() {
      this.box = null;
      if (LG.drawing) {
        LG.drawing = null;
        this.cursorHint();
        MB.bus.emit('sel');
      }
    },
    onKey(e) {
      if (!LG.drawing) return false;
      if (e.key === 'Enter') this.finishArea();
      else if (e.key === 'Backspace' || e.key === 'Delete') LG.drawing.pts.pop();
      else if (e.key === 'Escape') this.onCancel();
      else return false;
      return true;
    },
    draw(ctx) {
      const ring = LG.drawing ? (LG.drawing.hover && V.mouse.inside ? [...LG.drawing.pts, LG.drawing.hover] : LG.drawing.pts) : this.box ? [[this.box[0], this.box[1]], [this.box[2], this.box[1]], [this.box[2], this.box[3]], [this.box[0], this.box[3]]] : LG.place() === 'area' ? LG.area : null;
      if (!ring || !ring.length) return;
      ctx.beginPath();
      ring.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
      if (ring.length > 2) {
        ctx.closePath();
        ctx.fillStyle = 'rgba(76,194,255,0.12)';
        ctx.fill();
      }
      ctx.strokeStyle = '#4cc2ff';
      ctx.lineWidth = 2;
      ctx.setLineDash(LG.drawing ? [] : [6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (LG.drawing) LG.drawing.pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        ctx.beginPath();
        ctx.arc(sx, sy, i === 0 && LG.drawing.pts.length >= 3 ? 7 : 4, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#4cc2ff' : '#fff';
        ctx.fill();
      });
    },
    inspector() {
      const ui = MB.ui, o = T.opts, pre = presetOf(o.genPreset), place = LG.place();
      const stamped = LG.stampedCards().length;
      const cv = h('canvas', { id: 'gen-preview', class: 'gen-preview', width: PN, height: PN });
      const ext = Tn.extent();
      setTimeout(() => LG.preview(cv), 0);
      const presets = h('div', { class: 'land-cards small' }, PRESETS.map((p) => h('button', { class: 'land-card' + (o.genPreset === p.id ? ' on' : ''), title: p.tip, dataset: { preset: p.id }, onclick: () => {
        Object.assign(T.opts, p.defaults, { genPreset: p.id });
        T.saveOpts();
      } }, LG.thumb(p.id), h('b', null, p.name))));
      const seed = ui.num(o.genSeed, { min: 0, max: 999999, step: 1 }, (v) => v != null && setOpt('genSeed', Math.round(v)));
      const placeSel = ui.select(place, [['area', 'In the area I draw'], ...(stamped ? [['around', 'Around my imported hills']] : []), ['whole', 'Whole map (replaces everything)']], (v) => {
        LG.drawing = null;
        setOpt('genPlace', v);
      });
      const areaRow = place === 'area'
        ? LG.drawing
          ? [ui.note('Click the corners of the area on the map. Click the first corner again, double-click or press Enter to finish. Esc cancels.')]
          : [ui.note(LG.area ? 'The new land fades in toward the edge of the box. Drag again for another one.' : 'Drag a box on the map where the new land should go.')]
        : [];
      const placeNote = place === 'whole' ? (stamped ? 'Whole map replaces imported hills as well. Pick "Around my imported hills" to keep it.' : 'Replaces all the ground on the map.') : place === 'around' ? (stamped ? 'Imported hills stay as they are; the new land blends into their edges. Ground you sculpted outside the cards is replaced.' : 'Stamp a card first, or the whole map is used.') : '';
      const size = Tn.exists() ? Math.round(ext[2] - ext[0]) : 2048;
      const sizes = [...new Set([...Tn.SIZES, size])].sort((a, b) => a - b);
      const scaleNow = o.genScale || LG.autoScale();
      const gen = h('button', { class: 'btn primary', onclick: () => {
        try {
          const r = LG.generate();
          ui.toast(`Land made${r.rivers ? ` · ${r.rivers} river${r.rivers > 1 ? 's' : ''}` : ''}${r.lakes ? ` · ${r.lakes} lake${r.lakes > 1 ? 's' : ''}` : ''}. Undo takes it back.`);
          schedulePreview();
        } catch (e) {
          ui.toast(e.message, 'warn');
        }
      } }, 'Make the land');
      const more = h('details', { class: 'advanced', id: 'land-more', open: !!T.opts.genMore }, h('summary', null, 'More settings'), ...[
        ui.field('Where', placeSel),
        placeNote ? ui.note(placeNote) : null,
        place === 'around' && stamped ? h('label', { class: 'check', title: 'Near the imported hills the new land carries on their coastline and hills; further out the preset takes over' }, h('input', { type: 'checkbox', checked: o.genFollow !== false, onchange: (e) => setOpt('genFollow', e.target.checked) }), 'Carry on the cards\' coastline and hills') : null,
        place === 'area' && !LG.drawing ? ui.actions([h('button', { class: 'btn', title: 'Click its corners, instead of a box', onclick: () => { LG.drawing = { pts: [], hover: null }; genTool.cursorHint(); MB.bus.emit('sel'); } }, 'Draw another shape')]) : null,
        slider('Hilliness', 'genHills', 0, 1, 0.05, (v) => Math.round(v * 100) + '%', 'How bumpy the land is'),
        slider('Highest point', 'genPeak', 5, 400, 5, (v) => v + ' m', 'The top of the highest hill, in real metres (before the height scale)'),
        pre.sea || o.genWater > 0 ? slider('Water', 'genWater', 0, 0.85, 0.05, (v) => Math.round(v * 100) + '%', 'How much of the area is sea') : null,
        pre.sea ? slider('Coast raggedness', 'genRagged', 0, 1, 0.05, (v) => Math.round(v * 100) + '%', 'Smooth beaches to rocky, broken coast') : null,
        ui.field(pre.sea ? 'Sea to the' : 'Runs toward the', ui.select(o.genSide, [['auto', stamped ? `Auto (${LG.side()}, from the imported hills)` : 'Auto (east)'], ...SIDES.map((s) => [s[0], s[1]])], (v) => setOpt('genSide', v))),
        slider('Rivers', 'genRivers', 0, 5, 1, (v) => String(v)),
        slider('Lakes', 'genLakes', 0, 8, 1, (v) => String(v)),
        o.genRivers > 0 ? slider('River width', 'genRiverWidth', 4, 60, 1, (v) => v + ' m') : null,
        slider('Weathering', 'genWeather', 0, 1, 0.05, (v) => Math.round(v * 100) + '%', 'Wears steep slopes down, as rain and frost would'),
        ui.field('Height scale', ui.num(scaleNow, { min: 0.05, max: 5, step: 0.05, title: 'Heights are multiplied by this so a compressed map does not get cliffs. Starts at the scale your imported hills use.' }, (v) => setOpt('genScale', v || null))),
        ui.field('Terrain covers', ui.select(String(size), sizes.map((s) => [String(s), `${U.fmtLen(s)} × ${U.fmtLen(s)}`]), (v) => { Tn.resize(+v); schedulePreview(); })),
        ui.field('Seed', seed),
      ].filter(Boolean));
      more.addEventListener('toggle', () => { T.opts.genMore = more.open; });
      return [
        ui.title('Random land in an area'),
        ...areaRow,
        presets,
        cv,
        place !== 'area' || LG.area ? ui.actions([h('button', { class: 'btn', title: 'Another land of this kind', onclick: () => setOpt('genSeed', Math.floor(Math.random() * 999999)) }, 'Shuffle'), gen]) : null,
        more,
        ui.note('Rivers and lakes come out as ordinary water you can select, reshape or delete. Undo takes back a whole run.'),
      ];
    },
  };
  // In the Land group, after Water (the bar order is set in ui.js).
  T.register(genTool);
  MB.bus.on('terrain', () => pv.key && schedulePreview());
})();
