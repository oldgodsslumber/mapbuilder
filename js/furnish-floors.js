// Floors for the furniture catalog (FURNITURE_GUIDE.md 6.1): floor materials (one per pattern and
// colorway, painted with real grout lines, plank joints and mat borders, and a relief for the normal
// map) and the 'floor' family: a sample corner of floor with its trims (skirting or cove base along
// the walls, a threshold strip at the door, a raised platform's step edge).
// Loads after js/furnish-materials.js and js/furnish.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const FM = MB.furnishMaterials, F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross, rrect, sweepPath } = K;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const mixK = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const hx = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((c) => Math.pow(c, 2.2)); // sRGB hex to linear
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const fdef = (id, o) => (FM.lib[id] = Object.assign({ id, tint: false, size: 1.2, px: 1024, finish: {}, floor: true }, o));

  // ---- cells ------------------------------------------------------------------------------------
  // A pattern's cell(x, y, px): which tile a pixel is in ({ key, d: pixels to the nearest joint, u, v
  // within the tile 0..1, rot: the tile turned a quarter }). Every pattern wraps at the period.
  const grid = (n, stretchY = 1) => (x, y, px) => {
    const s = px / n, sy = s * stretchY, i = Math.floor(x / s), j = Math.floor(y / sy), fx = x - i * s, fy = y - j * sy;
    return { key: (((i % n) + n) % n) * 977 + ((((j % n) + n) % n)), i, j, d: Math.min(fx, s - fx, fy, sy - fy), u: fx / s, v: fy / sy };
  };
  // pointy-top hexes, n across the period and rows (even) down it
  const hexes = (n, rows, inset = 1) => (x, y, px) => {
    const w = px / n, rh = px / rows, r = w / Math.sqrt(3), ys = (1.5 * r) / rh; // ys: rows squeezed to fit the period
    const jj = Math.floor(y / rh);
    let best = null;
    for (let j = jj - 1; j <= jj + 1; j++) {
      const off = (((j % rows) + rows) % rows) % 2 ? w / 2 : 0, ii = Math.floor((x - off) / w);
      for (let i = ii - 1; i <= ii + 1; i++) {
        const cx = i * w + off + w / 2, cy = (j + 0.5) * rh, dx = x - cx, dy = (y - cy) * ys;
        const dd = dx * dx + dy * dy;
        if (!best || dd < best.dd) best = { dd, dx, dy, i, j };
      }
    }
    const { dx, dy, i, j } = best;
    const ap = Math.max(Math.abs(dx), Math.abs(dx * 0.5 + dy * 0.866), Math.abs(dx * 0.5 - dy * 0.866));
    const kk = ((((i % n) + n) % n) * 977 + ((((j % rows) + rows) % rows)));
    return { key: kk, d: (w / 2) * inset - ap, rr: Math.hypot(dx, dy), u: 0.5 + dx / w, v: 0.5 + dy / w, w };
  };
  // planks n rows across the period (along x), each row cut at two places that wrap
  const planks = (n, seed) => (x, y, px) => {
    const s = px / n, j = Math.floor(y / s), jj = ((j % n) + n) % n, fy = y - j * s;
    const a = hash(jj, seed) * px, b = a + (0.35 + hash(jj, seed + 7) * 0.3) * px;
    const cuts = [a, b, a + px, b - px, a - px];
    let d = Math.min(fy, s - fy), seg = 0;
    for (const c of cuts) d = Math.min(d, Math.abs(x - c));
    const xa = ((x - a) % px + px) % px; seg = xa < b - a ? 0 : 1;
    return { key: jj * 7 + seg, d, u: xa / px, v: fy / s, along: 'x' };
  };
  // basket-weave parquet: n blocks across, `slats` slats a block, turning a quarter each block
  const basket = (n, slats) => (x, y, px) => {
    const s = px / n, i = Math.floor(x / s), j = Math.floor(y / s), fx = x - i * s, fy = y - j * s;
    const turn = (((i + j) % 2) + 2) % 2, t = s / slats;
    const across = turn ? fx : fy, k = Math.floor(across / t), fa = across - k * t;
    const d = Math.min(fx, s - fx, fy, s - fy, fa, t - fa);
    return { key: ((((i % n) + n) % n) * 977 + ((((j % n) + n) % n))) * 8 + k, d, u: (turn ? fy : fx) / s, v: fa / t, along: turn ? 'y' : 'x' };
  };
  // tatami: columns 0.9 m wide of mats 1.8 m long, every other column shifted half a mat (period 1.8)
  const tatamiCell = (x, y, px) => {
    const cw = px / 2, col = Math.floor(x / cw), fx = x - col * cw, sh = (((col % 2) + 2) % 2) * (px / 2);
    const yy = (((y + sh) % px) + px) % px;
    return { key: col * 3 + (yy < px ? 0 : 1), d: Math.min(fx, cw - fx), dEnd: Math.min(yy, px - yy), u: fx / cw, v: yy / px, along: 'y' };
  };

  // ---- painting helpers ----------------------------------------------------------------------------
  // a field of tiles: color(c, x, y) per pixel inside a tile; grout g px wide in groutK; relief: the
  // tile's face high, the grout low, a bevel of b px between
  function paintField(P, cell, color, g, groutK) {
    for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
      const c = cell(x, y, P.px);
      if (c.d < g / 2) { const n = (P.noise(x, y, 256, 256) - 0.5) * 0.06; P.set(x, y, groutK.map((k) => clamp(k + n))); }
      else P.set(x, y, color(c, x, y));
    }
  }
  function reliefField(P, cell, g, b, faceFn) {
    for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
      const c = cell(x, y, P.px), e = c.d - g / 2;
      P.set(x, y, e < 0 ? 0.25 : 0.25 + 0.5 * clamp(e / b) + (faceFn ? faceFn(c, x, y) : 0));
    }
  }
  const jitter = (k, c, amt) => k.map((v, i) => clamp(v * (1 + (hash(c.key, 11 + i) - 0.5) * amt * 0.4 + (hash(c.key, 3) - 0.5) * amt)));
  // wood grain inside a plank or slat (about a 0.8 grey, tinted by the stain)
  const grain = (P, c, x, y) => {
    const a = c.along === 'y' ? y : x, b = c.along === 'y' ? x : y;
    const ph = hash(c.key, 5) * 40, ring = ((b / P.px) * 26 + P.fbm(c.along === 'y' ? y : x, c.along === 'y' ? x : y, 9, 60, 3) * 2.5 + ph) % 1;
    const late = Math.pow(Math.abs(Math.sin(ring * Math.PI)), 6);
    const tone = 0.8 * (1 + (hash(c.key, 9) - 0.5) * 0.22);
    return clamp(tone - late * 0.12 - (P.noise(a, b, 128, 8) > 0.93 ? 0.06 : 0));
  };

  // ---- the patterns ------------------------------------------------------------------------------
  // Each: { cell, size (the period, m), tiles (across the period, for the scale), ways: [colorways],
  // paint, relief, finish, tint }. A colorway: [face, face2 (checker / accents), grout].
  const PATTERNS = {
    tile: { size: 1.2, tiles: 4, cell: grid(4), g: 2.6, b: 3, ways: [[0xf0eee8, null, 0xb8b4aa], [0xe8dcc0, null, 0x9a8a70], [0xa8c0a8, null, 0xe8e6e0], [0x2a2a2c, null, 0x6a6a6a]], finish: { rough: 0.22, env: 0.45, normal: 0.5 } },
    checker: { size: 1.2, tiles: 4, cell: grid(4), g: 2, b: 2, ways: [[0x1c1c1e, 0xf2f0ea, 0x8a8a86], [0x8f3d36, 0xe9e4d8, 0x9a9690], [0x4a6078, 0xe9e6de, 0x9a9690], [0x557360, 0xe8e2d0, 0x9a9690]], finish: { rough: 0.2, env: 0.5, normal: 0.45 } },
    hex: { size: 1.2, tiles: 12, cell: hexes(12, 14, 1), g: 2.4, b: 2, ways: [[0xf2f0ea, null, 0xaaa69e], [0xf2f0ea, 0x1c1c1e, 0x9a968e], [0xb8654a, null, 0x8a8278]], finish: { rough: 0.25, env: 0.4, normal: 0.5 } },
    penny: { size: 1.2, tiles: 48, cell: hexes(48, 56, 0.9), g: 0, b: 1.5, ways: [[0xf2f0ea, null, 0x9a968e], [0xf2f0ea, 0x1c1c1e, 0x8a867e], [0x3a6aa8, 0xf2f0ea, 0xc8c4bc]], finish: { rough: 0.25, env: 0.4, normal: 0.6 } },
    quarry: { size: 1.2, tiles: 6, cell: grid(6), g: 7, b: 5, ways: [[0xa84a30, null, 0x8a847a], [0xc89a68, null, 0x8a847a]], finish: { rough: 0.7, env: 0.1, normal: 0.7 } },
    marble: { size: 1.2, tiles: 2, cell: grid(2), g: 1.4, b: 1.5, ways: [[0xeeece6, 0x8a8a8e, 0xd8d4cc], [0x1e1e20, 0xd8d6d2, 0x3a3a3a]], finish: { rough: 0.1, env: 0.65, normal: 0.25 } },
    terrazzo: { size: 1.2, tiles: 1, cell: grid(1), g: 3, b: 0.5, ways: [[0xddd8cc, null, 0xb8923a], [0xb8b6b2, null, 0xb8923a], [0xd8c8b0, null, 0x9a9a9a]], finish: { rough: 0.15, env: 0.55, normal: 0.2 } },
    'wood-strip': { size: 1.2, tiles: 12, cell: planks(12, 3), g: 1.2, b: 1.5, tint: true, finish: { rough: 0.42, env: 0.3, normal: 0.45 } },
    parquet: { size: 1.2, tiles: 4, cell: basket(4, 4), g: 1, b: 1, tint: true, finish: { rough: 0.4, env: 0.3, normal: 0.45 } },
    vct: { size: 1.2, tiles: 4, cell: grid(4), g: 1, b: 0.6, ways: [[0x1e1e20, 0xeeeae0, 0x6a6a66], [0x8c4038, 0xe8e4d8, 0x6a6a66], [0x557060, 0xe6dfcc, 0x6a6a66], [0xd8d2c4, null, 0x8a8680], [0xc6c8c6, null, 0x8c8e8c], [0xbcb19c, null, 0x857c6c], [0xacb8ab, null, 0x7c877c], [0x36363b, null, 0x26262a]], finish: { rough: 0.32, env: 0.3, normal: 0.25 } },
    'sheet-vinyl': { size: 1.0, px: 512, tiles: 1, tint: true, finish: { rough: 0.38, env: 0.25, normal: 0.15 } },
    carpet: { size: 0.5, px: 512, tiles: 1, tint: true, finish: { rough: 1, env: 0, normal: 0.13 } },
    'carpet-tile': { size: 1.0, px: 1024, tiles: 2, cell: grid(2), g: 0.8, b: 0.3, tint: true, finish: { rough: 1, env: 0, normal: 0.2 } },
    // the loud carpet of a pachinko or slot parlor: a repeat of diamonds, rings and dots on a ground
    'carpet-loud': { size: 1.0, px: 1024, tiles: 4, cell: grid(4), g: 0, b: 0, ways: [[0x7a1420, 0xd8a83a, 0x1e1e20], [0x3a1a5a, 0x2ac8c8, 0xf0c83a], [0x1a2448, 0xe8782a, 0xd83a6a], [0x101012, 0x3ae86a, 0xd83ae8]], finish: { rough: 1, env: 0, normal: 0.11 } },
    'polished-concrete': { size: 1.5, px: 1024, tiles: 1, cell: grid(1), g: 2.2, b: 0.6, tint: true, finish: { rough: 0.2, env: 0.45, normal: 0.25 } },
    'sealed-concrete': { size: 1.0, px: 512, tiles: 1, tint: true, finish: { rough: 0.55, env: 0.2, normal: 0.3 } },
    tatami: { size: 1.8, px: 1024, tiles: 2, cell: tatamiCell, ways: [[0xc8c088, 0x1e2a22, 0x000000], [0xd0c48a, 0x3a2a1c, 0x000000]], finish: { rough: 0.8, env: 0.05, normal: 0.6 } },
  };
  F.FLOORS = PATTERNS;

  function painter(pid, way) {
    const pt = PATTERNS[pid], wk = pt.ways ? pt.ways[way] : null;
    const face = wk ? hx(wk[0]) : null, face2 = wk && wk[1] != null ? hx(wk[1]) : null, grout = wk ? hx(wk[2]) : [0.08, 0.07, 0.06];
    const paint = {
      tile: (P) => paintField(P, pt.cell, (c, x, y) => jitter(face, c, 0.05).map((v) => clamp(v * (0.97 + P.noise(x, y, 64, 64) * 0.04))), pt.g, grout),
      checker: (P) => paintField(P, pt.cell, (c, x, y) => jitter((c.i + c.j) % 2 ? face2 : face, c, 0.04).map((v) => clamp(v * (0.97 + P.noise(x, y, 64, 64) * 0.04))), pt.g, grout),
      hex: (P) => paintField(P, pt.cell, (c, x, y) => jitter(face2 && hash(c.key, 21) < 0.09 ? face2 : face, c, 0.05), pt.g, grout),
      penny: (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = pt.cell(x, y, P.px); P.set(x, y, c.d < 0 ? grout.map((k) => clamp(k + (P.noise(x, y, 256, 256) - 0.5) * 0.06)) : jitter(face2 && hash(c.key, 21) < 0.12 ? face2 : face, c, 0.06)); } },
      quarry: (P) => paintField(P, pt.cell, (c, x, y) => jitter(face, c, 0.22).map((v, i) => clamp(v * (0.85 + P.fbm(x, y, 24, 24, 3) * 0.3) * (1 - 0.15 * Math.pow(clamp(1 - c.d / 14), 2)))), pt.g, grout),
      marble: (P) => paintField(P, pt.cell, (c, x, y) => {
        // veins: where warped noise crosses one level (a thin line that wanders and forks), a fainter
        // second set, and a cloud; each tile its own piece (offset by its key)
        const o = hash(c.key, 2) * P.px, w = P.fbm(x + o, y, 3, 3, 4) - 0.5;
        const n1 = P.fbm(x + w * P.px * 0.25 + o, y + w * P.px * 0.12, 2, 2, 6), n2 = P.fbm(y + o * 0.7, x + w * P.px * 0.2, 4, 4, 5);
        const v1 = clamp(1 - Math.abs(n1 - 0.5) / 0.012), v2 = clamp(1 - Math.abs(n2 - 0.5) / 0.006) * 0.5;
        return mixK(face, face2, clamp(Math.max(v1 * 0.85, v2) + (P.fbm(x, y, 6, 6, 3) - 0.5) * 0.12));
      }, pt.g, grout),
      terrazzo: (P) => {
        for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, face.map((v) => clamp(v * (0.96 + P.noise(x, y, 32, 32) * 0.06))));
        const chips = [[0.92, 0.9, 0.86], [0.42, 0.4, 0.38], [0.6, 0.32, 0.22], [0.12, 0.12, 0.13], [0.8, 0.66, 0.46]];
        for (let i = 0; i < 4200; i++) {
          const cx = P.rng() * P.px, cy = P.rng() * P.px, r = 1.2 + P.rng() * 4.5, k = chips[(P.rng() * chips.length) | 0];
          for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r * (0.55 + 0.45 * P.noise(x + cx, y + cy, 128))) P.set((((cx + x) % P.px) + P.px) % P.px | 0, (((cy + y) % P.px) + P.px) % P.px | 0, k);
        }
        // the brass divider strips at the period's edges
        for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = pt.cell(x, y, P.px); if (c.d < pt.g / 2) P.set(x, y, grout); }
      },
      'wood-strip': (P) => paintField(P, pt.cell, (c, x, y) => grain(P, c, x, y), pt.g, [0.18, 0.15, 0.12]),
      parquet: (P) => paintField(P, pt.cell, (c, x, y) => grain(P, c, x, y), pt.g, [0.2, 0.17, 0.14]),
      vct: (P) => paintField(P, pt.cell, (c, x, y) => {
        const base = face2 && (c.i + c.j) % 2 ? face2 : face, fl = P.noise(x, y, 160, 160);
        const k = jitter(base, c, 0.03);
        return fl > 0.8 ? k.map((v) => clamp(v * 0.72 + 0.06)) : fl < 0.14 ? k.map((v) => clamp(v * 1.12 + 0.04)) : k;
      }, pt.g, grout),
      'sheet-vinyl': (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const f = P.noise(x, y, 96, 96); P.set(x, y, clamp(0.8 + (P.fbm(x, y, 4, 4, 4) - 0.5) * 0.1 + (f > 0.82 ? -0.1 : f < 0.12 ? 0.08 : 0))); } },
      carpet: (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, clamp(0.78 + (P.noise(x, y, 170, 170) - 0.5) * 0.22 + (P.fbm(x, y, 6, 6, 3) - 0.5) * 0.08)); },
      'carpet-tile': (P) => paintField(P, pt.cell, (c, x, y) => { const s = (c.i + c.j) % 2 ? P.noise(x, y, 40, 300) : P.noise(x, y, 300, 40); const f = c.i + c.j & 1 ? P.noise(x, y, 26, 210) : P.noise(x, y, 210, 26); return clamp(0.78 + (s - 0.5) * 0.24 + (f > 0.72 ? 0.1 : f < 0.24 ? -0.12 : 0) + (P.noise(x, y, 170, 170) - 0.5) * 0.12 + (hash(c.key, 4) - 0.5) * 0.07); }, pt.g, [0.62, 0.62, 0.62]),
      'carpet-loud': (P) => {
        // per repeat cell: a diamond outline, a ring inside it, a dot in each corner; pile noise over all
        for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
          const c = pt.cell(x, y, P.px), du = c.u - 0.5, dv = c.v - 0.5, dm = Math.abs(du) + Math.abs(dv), rr = Math.hypot(du, dv);
          const ring = Math.abs(rr - 0.2) < 0.035, diamond = Math.abs(dm - 0.42) < 0.03, dot = Math.hypot(Math.abs(du) - 0.5, Math.abs(dv) - 0.5) < 0.07 || rr < 0.06;
          const base = diamond ? face2 : ring || dot ? grout : face;
          P.set(x, y, base.map((v) => clamp(v * (0.86 + (P.noise(x, y, 170, 170) - 0.5) * 0.25 + (P.fbm(x, y, 6, 6, 3) - 0.5) * 0.1 + 0.14))));
        }
      },
      'polished-concrete': (P) => paintField(P, pt.cell, (c, x, y) => { const sp = P.noise(x, y, 220, 220); return clamp(0.8 + (P.fbm(x, y, 3, 3, 5) - 0.5) * 0.16 + (sp > 0.86 ? 0.07 : sp < 0.1 ? -0.07 : 0)); }, pt.g, [0.36, 0.36, 0.36]),
      // (trowel marks: faint crossed sweeps, whole waves across the tile so it wraps)
      'sealed-concrete': (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const sw = Math.sin((x / P.px) * Math.PI * 12 + P.fbm(x, y, 4, 4, 3) * 14) * Math.sin((y / P.px) * Math.PI * 8 + P.fbm(y, x, 3, 3, 3) * 11); P.set(x, y, clamp(0.74 + (P.fbm(x, y, 4, 4, 5) - 0.5) * 0.18 + sw * 0.008)); } },
      tatami: (P) => {
        for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
          const c = pt.cell(x, y, P.px), bw = P.px * 0.0167; // the border: 3 cm of a 1.8 m period
          if (c.d < bw) { P.set(x, y, face2.map((v) => clamp(v * (0.9 + P.noise(x, y, 400, 20) * 0.2)))); continue; }
          const stitch = Math.sin((c.v * P.px / P.px) * Math.PI * 2 * 64) > 0.92 ? 0.85 : 1, rush = 0.92 + 0.08 * Math.sin((c.u * P.px) * 1.9);
          P.set(x, y, face.map((v) => clamp(v * stitch * rush * (0.94 + hash(c.key, 6) * 0.1) * (c.dEnd < 2 ? 0.7 : 1))));
        }
      },
    }[pid];
    const relief = {
      penny: (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = pt.cell(x, y, P.px); P.set(x, y, c.d < 0 ? 0.25 : 0.25 + 0.5 * clamp(c.d / pt.b)); } },
      terrazzo: (P) => reliefField(P, pt.cell, pt.g, pt.b, () => 0),
      'sheet-vinyl': (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 64, 64) - 0.5) * 0.1); },
      carpet: (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 170, 170)); },
      'carpet-tile': (P) => reliefField(P, pt.cell, pt.g, pt.b, (c, x, y) => (P.noise(x, y, 340, 340) - 0.5) * 0.35),
      'carpet-loud': (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 340, 340)); },
      'sealed-concrete': (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.fbm(x, y, 16, 16, 3) - 0.5) * 0.2); },
      tatami: (P) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = pt.cell(x, y, P.px); P.set(x, y, c.d < P.px * 0.0167 ? 0.55 : 0.5 + 0.25 * Math.sin((c.u * P.px) * 1.9) - (Math.sin(c.v * Math.PI * 2 * 64) > 0.92 ? 0.2 : 0)); } },
      quarry: (P) => reliefField(P, pt.cell, pt.g, pt.b, (c, x, y) => (P.fbm(x, y, 24, 24, 3) - 0.5) * 0.15),
      'wood-strip': (P) => reliefField(P, pt.cell, pt.g, pt.b, (c, x, y) => (grain(P, c, x, y) - 0.8) * 0.1),
      parquet: (P) => reliefField(P, pt.cell, pt.g, pt.b, (c, x, y) => (grain(P, c, x, y) - 0.8) * 0.1),
    }[pid] || ((P) => reliefField(P, pt.cell, pt.g, pt.b));
    return { paint, relief };
  }
  // register every pattern and colorway: 'floor.<pattern>.<n>'
  for (const pid in PATTERNS) {
    const pt = PATTERNS[pid];
    (pt.ways || [null]).forEach((_, i) => {
      const p = painter(pid, i);
      fdef(`floor.${pid}.${i}`, { group: 'floor', size: pt.size, px: pt.px || 1024, tint: !!pt.tint, paint: p.paint, relief: p.relief, finish: pt.finish });
    });
  }

  // ==== finer floors and walls =====================================================================
  // Not in the floor family's slots (what it rolls stays as it was): given by name, 'floor.<id>.<n>', by the places
  // that ask for them (js/venue-furnish.js dress). Marbles: marble-check (a checkerboard set on the diagonal),
  // marble-cabochon (big squares, a small dark stone let into every corner), marble-slab (large veined slabs),
  // travertine. Woods: teak-deck (narrow boards, black seams), wood-herringbone. Walls, u along and v up:
  // wall-bead (beadboard), wall-lap (shiplap), wall-grass (grasscloth), wall-chart (a sea chart's lines),
  // wall-cmu (painted concrete block), wall-brick (old brick: red, whitewashed, brown).
  // wall-panel, wall-panel-slim (a cold store's insulated panels).
  const plugAt = (P, q, y) => { const m = P.px / 2.3; let g = 99; for (const z of [0.4, 1.25, 2.0]) g = Math.min(g, Math.hypot(q.d - 0.06 * m, y - z * m)); return g; };
  // (veins: long streaks across the stone, one way for each piece, bent by noise, thick here and gone there)
  const stoneAt = (P, k, vein, key, x, y, fine = 1) => {
    const o = hash(key, 2) * P.px, T = (Math.PI * 2) / P.px, g = hash(key, 5) < 0.5 ? 1 : -1, w = P.fbm(x + o, y + o * 0.6, 3, 3, 5) - 0.5, w2 = P.fbm(x + o * 0.4, y + o, 6, 6, 4) - 0.5, m = P.fbm(x + o * 0.7, y, 3, 3, 3);
    const a = Math.abs(Math.sin((x + 2 * g * y) * T * 0.5 * 2 + o + w * 11)), b = Math.abs(Math.sin((3 * x + 2 * g * y) * T + o * 1.7 + w * 9 + w2 * 7)), body = clamp((m - 0.36) * 4);
    const v1 = Math.pow(clamp(1 - a / (0.1 * fine)), 1.6) * body, glow = Math.pow(clamp(1 - a / 0.55), 2) * 0.22 * body, v2 = clamp(1 - b / (0.05 * fine)) * 0.4 * clamp((0.62 - m) * 4);
    return mixK(k, vein, clamp(Math.max(v1 * 0.85, v2) + glow + (P.fbm(x + o, y, 5, 5, 4) - 0.5) * 0.16)).map((v) => clamp(v * (0.96 + hash(key, 3) * 0.08)));
  };
  const diagonal = (n) => (x, y, px) => { const s = px / n, a = x + y, b = x - y, i = Math.floor(a / s), j = Math.floor(b / s), fa = a - i * s, fb = b - j * s, m = (v) => ((v % (2 * n)) + 2 * n) % (2 * n); return { key: m(i) * 977 + m(j), i, j, d: Math.min(fa, s - fa, fb, s - fb) / Math.SQRT2 }; };
  // (planks n cells long and one wide, each butting the side of the next)
  const herring = (n, cells) => (x, y, px) => {
    const s = px / cells, i = Math.floor(x / s), j = Math.floor(y / s), k = (((i - j) % (2 * n)) + 2 * n) % (2 * n), m = (v) => ((v % cells) + cells) % cells, flat = k < n, a = flat ? i - k : i, b = flat ? j : j - (2 * n - 1 - k);
    const al = flat ? x - a * s : y - b * s, ac = flat ? y - b * s : x - a * s; return { key: (m(a) * 977 + m(b)) * 2 + (flat ? 0 : 1), d: Math.min(al, n * s - al, ac, s - ac), along: flat ? 'x' : 'y' };
  };
  const boardsUp = (n) => (x, y, px) => { const s = px / n, i = Math.floor(x / s), f = x - i * s; return { key: ((i % n) + n) % n, d: Math.min(f, s - f), u: f / s, along: 'y' }; };
  const courses = (n, m) => (x, y, px) => { const h = px / n, w = px / m, j = Math.floor(y / h), u = (x + (j & 1 ? w / 2 : 0)) % px, i = Math.floor(u / w), a = u - i * w, b = y - j * h; return { key: j * 31 + i, d: Math.min(a, w - a, b, h - b) }; };
  const boardsAcross = (n) => (x, y, px) => { const s = px / n, i = Math.floor(y / s), f = y - i * s; return { key: ((i % n) + n) % n, d: Math.min(f, s - f), v: f / s, along: 'x' }; };
  // (rough blocks in courses, no two alike: rows of the heights given, each cut in n or so of its own widths; the tile wraps)
  const rough = (rows, n) => { const sum = rows.reduce((a, b) => a + b, 0), cut = rows.map((_, j) => { const w = Array.from({ length: n - (j % 3 === 1 ? 1 : 0) }, (_, i) => 0.62 + 0.76 * hash(j * 37 + i, 9)), t = w.reduce((a, b) => a + b, 0); let u = 0; return w.map((v) => [u, (u += v / t)]); }); return (x, y, px) => { let v = ((y / px) % 1) * sum, j = 0; while (j < rows.length - 1 && v > rows[j]) v -= rows[j++]; const u = (((x / px + hash(j, 7)) % 1) + 1) % 1, i = Math.max(0, cut[j].findIndex(([, b]) => u <= b)), [a, b] = cut[j][i], s = px / sum; return { key: j * 31 + i, d: Math.min((u - a) * px, (b - u) * px, v * s, (rows[j] - v) * s) }; }; };
  const block = (o) => ({ size: o.size, px: 1024, cell: o.cell, ways: o.ways, finish: { rough: 0.92, env: 0.03, normal: 1 },
    paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px), n = P.noise(x, y, 26, 26), f = P.fbm(x, y, 20, 20, 4) - 0.5, e = q.d + (n - 0.5) * o.gap * 1.6; if (e < o.gap) return w[1].map((v) => v * (0.75 + n * 0.4)); const h = hash(q.key, 4), edge = 0.72 + 0.28 * clamp((e - o.gap) / 14); return mixK(w[0], w[2], h).map((v) => clamp(v * edge * (0.82 + hash(q.key, 6) * 0.34 + f * 0.7))); }),
    relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px), n = P.noise(x, y, 26, 26), e = q.d + (n - 0.5) * o.gap * 1.6; return e < o.gap ? 0.16 + n * 0.05 : 0.3 + o.dome * (1 - Math.pow(1 - clamp((e - o.gap) / 26), 2)) + (P.fbm(x, y, 20, 20, 4) - 0.5) * 0.3; }) });
  const each = (P, f) => { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, f(x, y)); };
  const FINE = {
    'marble-check': { size: 1.6, cell: diagonal(2), ways: [[0xf1eee8, 0x9a9a9e, 0x202124, 0xc8c6c2], [0xf0e6d2, 0xb89a70, 0x5a3a28, 0xb08a64], [0xf1eee8, 0x9a9a9e, 0x6f8494, 0xd4dce2], [0xf1eee8, 0xa0a09c, 0x2c4c42, 0x9cc0ae], [0xf1eee8, 0x9a9a9e, 0x22344e, 0x9fb2c8]], finish: { rough: 0.1, env: 0.65, normal: 0.25 },
      paint: (P, w, c) => paintField(P, c, (q, x, y) => ((q.i + q.j) & 1 ? stoneAt(P, w[2], w[3], q.key, x, y, 0.6) : stoneAt(P, w[0], w[1], q.key, x, y, 0.8)), 1.6, [0.45, 0.44, 0.42]), relief: (P, c) => reliefField(P, c, 1.6, 1.5) },
    'marble-cabochon': { size: 1.2, cell: grid(2), ways: [[0xf1eee8, 0x9a9a9e, 0x202124, 0xb0b0b0], [0xefe4d0, 0xb89a70, 0x6a2c22, 0xc08a70], [0xeeece6, 0x9aa4aa, 0x22344e, 0x9fb2c8], [0xf0ebe0, 0xb8a888, 0x2c4c42, 0x9cc0ae]], finish: { rough: 0.1, env: 0.65, normal: 0.25 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px), s = P.px / 2, r = P.px * 0.075, du = Math.min(q.u, 1 - q.u) * s, dv = Math.min(q.v, 1 - q.v) * s, e = r - du - dv; if (Math.abs(e) < 1.4) return [0.42, 0.41, 0.4]; return e > 0 ? stoneAt(P, w[2], w[3], 7, x, y, 0.5) : q.d < 0.8 ? [0.45, 0.44, 0.42] : stoneAt(P, w[0], w[1], q.key, x, y, 0.8); }), relief: (P, c) => reliefField(P, c, 1.6, 1.5) },
    // a palace's carpet: a lattice of gilt leaves, a lily in every field and a rose where the lines cross (ground, lines, flowers, a darker ground)
    'carpet-royal': { size: 1.8, cell: grid(2), ways: [[0x7a1226, 0xd2a44c, 0xe8c9a0, 0x5c0c1c], [0x2c4f94, 0xd2a44c, 0xe6dcc4, 0x213f7c], [0x2c6a56, 0xd2a44c, 0xe8dcc0, 0x225645], [0xd9c7a2, 0xa67c34, 0x8a3a44, 0xc9b48a]], finish: { rough: 1, env: 0, normal: 0.13 },
      paint: (P, w, c) => each(P, (x, y) => {
        const q = c(x, y, P.px), a = q.u - 0.5, b = q.v - 0.5, m = Math.abs(a) + Math.abs(b), t = (a - b) * Math.PI * 10, t2 = (a + b) * Math.PI * 10, e = Math.min(Math.abs(Math.abs(a + b) - 0.5), Math.abs(Math.abs(a - b) - 0.5)), wave = Math.abs(Math.sin(Math.abs(Math.abs(a + b) - 0.5) < Math.abs(Math.abs(a - b) - 0.5) ? t : t2));
        // (each square of the repeat holds a whole field in its middle and a quarter of one at each corner)
        const mid = m < 0.5, u = mid ? a : a - Math.sign(a) * 0.5, v = mid ? b : b - Math.sign(b) * 0.5, r = Math.hypot(u, v), g = Math.atan2(v, u); let k = mid ? w[0] : w[3];
        if (e < 0.012 || (e > 0.018 && e < 0.018 + 0.034 * wave)) k = w[1];
        const ru = Math.min(Math.hypot(Math.abs(a) - 0.5, b), Math.hypot(a, Math.abs(b) - 0.5)), rg = Math.atan2(Math.abs(b) > Math.abs(a) ? Math.abs(b) - 0.5 : b, Math.abs(b) > Math.abs(a) ? a : Math.abs(a) - 0.5); if (ru < 0.075 + 0.014 * Math.cos(rg * 6)) k = w[1]; if (ru < 0.055 + 0.012 * Math.cos(rg * 6)) k = w[2]; if (ru < 0.02) k = w[1];
        const pet = (g0, l, wd) => { const d = u * Math.cos(g0) + v * Math.sin(g0), s = Math.abs(-u * Math.sin(g0) + v * Math.cos(g0)); return d > 0 && d < l && s < wd * Math.sin(Math.PI * Math.pow(d / l, 0.75)); };
        if (mid) { for (let i = 0; i < 4; i++) if (pet((i * Math.PI) / 2, 0.3, 0.05)) k = w[1]; for (let i = 0; i < 4; i++) if (pet((i * Math.PI) / 2, 0.2, 0.022)) k = w[2]; for (let i = 0; i < 4; i++) if (pet(Math.PI / 4 + (i * Math.PI) / 2, 0.17, 0.045)) k = w[2]; if (r < 0.05) k = w[1]; if (r < 0.028) k = w[2]; }
        else { if (Math.abs(r - 0.17) < 0.009 || (r > 0.185 && r < 0.185 + 0.03 * Math.abs(Math.sin(g * 8)))) k = w[1]; for (let i = 0; i < 8; i++) if (pet((i * Math.PI) / 4, 0.14, 0.026)) k = i % 2 ? w[1] : w[2]; if (r < 0.03) k = w[1]; }
        return k.map((n) => clamp(n * (0.86 + (P.noise(x, y, 340, 340) - 0.5) * 0.24 + (P.fbm(x, y, 6, 6, 3) - 0.5) * 0.08 + 0.12))); }), relief: (P) => each(P, (x, y) => P.noise(x, y, 340, 340)) },
    'marble-slab': { size: 2.4, cell: grid(2), ways: [[0xf4f1ea, 0xb8924e, 0], [0xf1f0ee, 0x74787e, 0], [0x24443a, 0xb8d0c0, 0], [0x22324a, 0xb4c2d2, 0], [0x3a241c, 0xd8b898, 0]], finish: { rough: 0.08, env: 0.7, normal: 0.2 },
      paint: (P, w, c) => paintField(P, c, (q, x, y) => stoneAt(P, w[0], w[1], q.key, x, y, 1.1), 1, [0.4, 0.39, 0.37]), relief: (P, c) => reliefField(P, c, 1, 1.5) },
    travertine: { size: 1.8, cell: grid(3), ways: [[0xe2d2b4, 0xb89a70, 0], [0xcdb48e, 0x94703f, 0]], finish: { rough: 0.3, env: 0.35, normal: 0.35 },
      paint: (P, w, c) => paintField(P, c, (q, x, y) => { const o = hash(q.key, 2) * P.px, b = P.fbm(x + o, y + (P.fbm(x, y, 3, 3, 3) - 0.5) * P.px * 0.06 + o, 2, 26, 4), h = P.noise(x + o, y, 60, 190); return mixK(w[0], w[1], clamp((b - 0.35) * 1.1)).map((v) => v * (h > 0.9 ? 0.72 : 1) * (0.95 + hash(q.key, 3) * 0.1)); }, 2, [0.52, 0.44, 0.32]), relief: (P, c) => reliefField(P, c, 2, 2, (q, x, y) => (P.noise(x + hash(q.key, 2) * P.px, y, 60, 190) > 0.9 ? -0.2 : 0)) },
    'teak-deck': { size: 1.2, cell: planks(20, 5), ways: [[0xb07a42, 0, 0], [0xa89c8a, 0, 0], [0x8a5228, 0, 0]], finish: { rough: 0.45, env: 0.25, normal: 0.5 },
      paint: (P, w, c) => paintField(P, c, (q, x, y) => w[0].map((v) => clamp(v * (grain(P, q, x, y) / 0.8))), 9, [0.012, 0.012, 0.013]), relief: (P, c) => reliefField(P, c, 9, 2, (q, x, y) => (grain(P, q, x, y) - 0.8) * 0.1) },
    'wood-herringbone': { size: 1.2, cell: herring(5, 10), tint: true, finish: { rough: 0.35, env: 0.35, normal: 0.45 },
      paint: (P, w, c) => paintField(P, c, (q, x, y) => clamp(grain(P, q, x, y) * (q.along === 'x' ? 1.04 : 0.95)), 1.2, [0.18, 0.15, 0.12]), relief: (P, c) => reliefField(P, c, 1.2, 1.5, (q, x, y) => (grain(P, q, x, y) - 0.8) * 0.1) },
    'wall-bead': { size: 0.8, px: 512, cell: boardsUp(10), tint: true, finish: { rough: 0.45, env: 0.2, normal: 1 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px); return clamp(0.9 * (q.u < 0.05 || q.u > 0.95 ? 0.66 : q.u > 0.82 && q.u < 0.86 ? 0.84 : 1) * (0.985 + P.noise(x, y, 60, 12) * 0.03)); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px); return q.u < 0.05 || q.u > 0.95 ? 0.15 : q.u > 0.84 ? 0.5 + 0.35 * Math.sin(((q.u - 0.84) / 0.11) * Math.PI) : 0.5; }) },
    'wall-lap': { size: 1.2, px: 512, cell: boardsAcross(8), tint: true, finish: { rough: 0.5, env: 0.18, normal: 0.8 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px); return clamp(0.9 * (q.v < 0.035 ? 0.45 : 1) * (0.97 + hash(q.key, 4) * 0.04 + (P.noise(x, y, 10, 90) - 0.5) * 0.03)); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px); return q.v < 0.035 ? 0.1 : 0.6 + (P.noise(x, y, 10, 90) - 0.5) * 0.06; }) },
    // (courses n high of pieces m long, every other course half a piece over)
    'wall-cmu': { size: 1.6, px: 1024, cell: courses(8, 4), tint: true, finish: { rough: 0.55, env: 0.12, normal: 1 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px); return clamp((q.d < 3 ? 0.76 : 0.9) * (0.975 + hash(q.key, 4) * 0.035 + (P.noise(x, y, 120, 120) - 0.5) * 0.06)); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px); return q.d < 5 ? 0.25 + q.d * 0.05 : 0.55 + (P.noise(x, y, 340, 340) - 0.5) * 0.05; }) },
    'wall-brick': { size: 1.2, px: 1024, cell: courses(16, 6), ways: [[0x8c4a38, 0xa2988a, 0x5c3630], [0xd8d2c4, 0xc4bcac, 0xa87a66], [0x74463a, 0x8e867a, 0x4a342e]], finish: { rough: 0.85, env: 0.05, normal: 1 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px), n = P.noise(x, y, 90, 90), e = q.d + (n - 0.5) * 3; if (e < 3.4) return w[1].map((v) => v * (0.8 + n * 0.3)); const h = hash(q.key, 4); return mixK(w[0], w[2], h > 0.82 ? 0.75 : h * 0.35).map((v) => clamp(v * (0.8 + hash(q.key, 6) * 0.25 + (P.fbm(x, y, 24, 24, 3) - 0.5) * 0.4))); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px), n = P.noise(x, y, 90, 90); return q.d < 3.5 ? 0.2 + n * 0.06 : 0.55 + (P.noise(x, y, 256, 256) - 0.5) * 0.05 + (n - 0.5) * 0.05; }) },
    // (a cold store's: tall white panels, a groove where two meet, the round plugs of their locks beside it; the slim ones ribbed)
    'wall-panel': { size: 2.3, px: 1024, cell: boardsUp(2), tint: true, finish: { rough: 0.38, env: 0.22, normal: 0.8 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px), g = plugAt(P, q, y); return clamp((q.d < 2.2 ? 0.5 : q.d < 5 ? 0.8 : g < 6.5 ? 0.62 : g < 8 ? 0.8 : 0.93) * (0.985 + hash(q.key, 4) * 0.02 + (P.noise(x, y, 40, 14) - 0.5) * 0.02)); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px), g = plugAt(P, q, y); return q.d < 5 ? 0.1 + q.d * 0.09 : g < 7 ? 0.75 : 0.56 + (P.noise(x, y, 200, 200) - 0.5) * 0.04; }) },
    'wall-panel-slim': { size: 1.8, px: 1024, cell: boardsUp(2), tint: true, finish: { rough: 0.38, env: 0.22, normal: 0.8 },
      paint: (P, w, c) => each(P, (x, y) => { const q = c(x, y, P.px), t = Math.abs(((q.u * 6) % 1) - 0.5); return clamp((q.d < 2.6 ? 0.5 : q.d < 6 ? 0.8 : t > 0.47 ? 0.85 : 0.93) * (0.985 + hash(q.key, 4) * 0.02 + (P.noise(x, y, 40, 14) - 0.5) * 0.02)); }), relief: (P, c) => each(P, (x, y) => { const q = c(x, y, P.px), t = Math.abs(((q.u * 6) % 1) - 0.5); return q.d < 6 ? 0.1 + q.d * 0.07 : t > 0.45 ? 0.38 : 0.56; }) },
    'wall-grass': { size: 0.9, px: 1024, cell: boardsUp(1), tint: true, finish: { rough: 0.9, env: 0.05, normal: 0.6 },
      paint: (P, w, c) => each(P, (x, y) => { const f = P.noise(x, y, 14, 300), g = P.noise(x, y, 5, 130), t = P.noise(x, y, 190, 24); return clamp(0.82 + (f - 0.5) * 0.3 + (g - 0.5) * 0.2 + (t > 0.78 ? -0.06 : 0)); }), relief: (P, c) => each(P, (x, y) => 0.5 + (P.noise(x, y, 14, 300) - 0.5) * 0.7) },
    // (land, the shallows and the soundings' curves about it, bearings ruled across)
    'wall-chart': { size: 2.4, px: 1024, cell: boardsUp(1), ways: [[0xf0e8d2, 0xdcc48c, 0x5a7284], [0xe4ecec, 0xd8cfa8, 0x3e5a78]], finish: { rough: 0.8, env: 0.05, normal: 0.05 },
      paint: (P, w) => each(P, (x, y) => { const h = P.fbm(x, y, 3, 3, 6), line = (q, t) => clamp(1 - Math.abs(h - q) / t), land = h > 0.6; let k = land ? w[1] : h > 0.555 ? mixK(w[0], [0.36, 0.56, 0.66], 0.5) : h > 0.51 ? mixK(w[0], [0.36, 0.56, 0.66], 0.24) : w[0], l = Math.max(line(0.6, 0.004), 0.7 * line(0.555, 0.0025), 0.6 * line(0.51, 0.0025), 0.45 * line(0.46, 0.0025), 0.4 * line(0.4, 0.0025));
        if (!land) { const a = ((x + y) / P.px) % 1, b = (((x - y) / P.px) % 1 + 1) % 1, u = (x / P.px) * 2 % 1, v = (y / P.px) * 2 % 1; if (Math.min(a, 1 - a) < 0.0011 || Math.min(b, 1 - b) < 0.0011 || Math.min(u, 1 - u) < 0.0016 || Math.min(v, 1 - v) < 0.0016) l = Math.max(l, 0.32); } return mixK(k, w[2], l * 0.8); }), relief: (P) => each(P, () => 0.5) },
    // (a cellar's: rough stone for its walls, big worn slabs underfoot)
    'wall-rubble': block({ size: 1.8, cell: rough([0.17, 0.12, 0.15, 0.11, 0.16, 0.13, 0.1, 0.14], 6), gap: 5, dome: 0.4, ways: [[0xc2b190, 0x8a7a62, 0xa08c70], [0xa8a49a, 0x6e6a62, 0x86827a]] }),
    flagstone: block({ size: 2.4, cell: rough([0.62, 0.48, 0.7, 0.55], 4), gap: 4, dome: 0.16, ways: [[0x9c8e78, 0x5c5142, 0x7c705e], [0x8c8a84, 0x4c4a46, 0x6c6a66]] }),
    // (a palace's bedrooms: a striped paper, a small four-petaled flower down every other stripe, a gilt thread at each edge)
    'wall-royal': { size: 0.72, px: 512, ways: [[0x9fb6cf, 0xb4c7da, 0xf1e6c6, 0xc2a058], [0x841f31, 0x92303f, 0xe6c98e, 0xc99a48]], finish: { rough: 0.85, env: 0.05, normal: 0.05 },
      paint: (P, w) => each(P, (x, y) => { const u = (x / P.px) * 4, i = Math.floor(u), a = u - i - 0.5, wide = i % 2 === 0, v = (y / P.px) * 4 + (i === 2 ? 0.5 : 0), b = v - Math.floor(v) - 0.5, r = Math.hypot(a, b), t = Math.atan2(b, a), e = 0.5 - Math.abs(a); let k = wide ? w[0] : w[1];
        if (e < 0.022) k = w[3]; else if (wide) { if (r < 0.05 + 0.13 * Math.abs(Math.cos(t * 2))) k = w[2]; if (r < 0.045) k = w[3]; const d = Math.abs(a) + Math.abs(Math.abs(b) - 0.5) * 0.7; if (d < 0.05) k = w[3]; } const n = 0.97 + (P.noise(x, y, 200, 200) - 0.5) * 0.06; return k.map((q) => clamp(q * n)); }), relief: (P) => each(P, () => 0.5) },
  };
  F.FINE = FINE;
  for (const id in FINE) {
    const q = FINE[id]; (q.ways || [null]).forEach((w, i) => { const k = w && w.map(hx); fdef(`floor.${id}.${i}`, { group: 'floor', size: q.size, px: q.px || 1024, tint: !!q.tint, paint: (P) => q.paint(P, k, q.cell), relief: (P) => q.relief(P, q.cell), finish: q.finish }); });
  }

  // ==== the floor family ============================================================================
  // A sample corner: 2.4 m (x) by 2.0 m (y) of floor, walls along its back (+y) and left (-x) edges
  // (the trims run there), the door at its front (-y). Raised: a platform over the back half (the
  // zashiki of an izakaya), its edge a wood step nosing, the lower floor sealed concrete (the doma).
  const PX = 1.2, PY = 1.0;
  const TINT = { 'wood-strip': 'wood', parquet: 'wood', 'sheet-vinyl': [0x9a8a70, 0x6a7a8a, 0xb8a888, 0x7a6a5a, 0x5a6a5a], carpet: [0x8e4c48, 0x50688f, 0x85868a, 0x9c8a6a, 0x587a6a], 'carpet-tile': [0x85878d, 0x66768e, 0x968a7a, 0x6c7e70], 'polished-concrete': [0x9a9894, 0x8a8682, 0xa8a49c], 'sealed-concrete': [0x6a6864, 0x7a746a, 0x5a5a58] };
  const THICK = { tile: 0.012, checker: 0.012, hex: 0.01, penny: 0.008, quarry: 0.015, marble: 0.015, terrazzo: 0.012, 'wood-strip': 0.015, parquet: 0.015, vct: 0.004, 'sheet-vinyl': 0.003, carpet: 0.01, 'carpet-loud': 0.01, 'carpet-tile': 0.008, 'polished-concrete': 0.004, 'sealed-concrete': 0.004, tatami: 0.05 };
  const TILEY = ['tile', 'checker', 'hex', 'penny', 'quarry', 'marble', 'vct', 'terrazzo'];
  const SCALED = ['tile', 'checker', 'hex', 'penny', 'quarry', 'marble', 'vct', 'carpet-tile', 'wood-strip', 'parquet'];
  F.family({
    id: 'floor', name: 'Floors', kind: 'floor',
    budget: { l0: 3000, l1: 400 },
    bad: [{ pattern: 'carpet', base: 'tile-base' }, { pattern: 'carpet-loud', base: 'tile-base' }, { pattern: 'tatami', threshold: 'aluminum' }, { level: 'raised', pattern: 'checker' }, { border: 'band', pattern: 'carpet' }, { pattern: 'quarry', colorway: 'c' }],
    slots: {
      pattern: Object.keys(PATTERNS),
      colorway: ['a', 'b', 'c', 'd'],
      scale: ['medium', 'small', 'large'],
      border: ['none', 'band', 'stripe'],
      base: ['none', 'wood-skirting', 'vinyl-cove', 'tile-base'],
      threshold: ['none', 'aluminum', 'brass', 'wood'],
      level: ['flush', 'raised'],
      stepstone: ['none', 'stone'],
      pit: ['none', 'horigotatsu'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech', 'hinoki'],
    },
    dims: {
      raisedH: (s) => (s.level === 'raised' ? [0.3, 0.45] : [0.3, 0.3]),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined, pt = PATTERNS[s.pattern];
      if (def('colorway')) {
        const n = pt.ways ? pt.ways.length : 1;
        if ('abcdefgh'.indexOf(s.colorway) >= n) out.push(`${s.pattern} has ${n} colorways`);
      }
      if (def('scale') && !SCALED.includes(s.pattern) && s.scale !== 'medium') out.push('this floor has one scale');
      if (def('border')) {
        if (s.border !== 'none' && !TILEY.includes(s.pattern)) out.push('a border is set in a tile floor');
        if (s.border === 'band' && s.pattern === 'terrazzo') out.push('terrazzo takes a stripe, not a band');
      }
      if (def('base')) {
        if (s.base === 'tile-base' && !TILEY.includes(s.pattern)) out.push('a tile base goes with a tile floor');
        if (s.base === 'vinyl-cove' && !['vct', 'sheet-vinyl', 'carpet', 'carpet-loud', 'carpet-tile', 'polished-concrete', 'sealed-concrete'].includes(s.pattern)) out.push('a cove base goes with vinyl, carpet or concrete');
        if (s.base === 'wood-skirting' && !['wood-strip', 'parquet', 'carpet', 'carpet-loud', 'tatami', 'marble', 'terrazzo'].includes(s.pattern)) out.push('wood skirting goes with wood, carpet, tatami or stone');
        if (s.base === 'none' && !['sealed-concrete', 'polished-concrete'].includes(s.pattern) && s.pattern !== 'tatami') out.push('a finished floor has a base');
      }
      if (def('threshold')) {
        if (s.pattern === 'tatami' && s.threshold !== 'wood' && s.threshold !== 'none') out.push('tatami meets a wood sill');
        if (/^carpet/.test(s.pattern) && s.threshold === 'none') out.push('carpet ends at a threshold strip');
      }
      if (def('level')) {
        if (s.level === 'raised' && !['tatami', 'wood-strip'].includes(s.pattern)) out.push('a raised platform is tatami or wood');
        if (s.pattern === 'tatami' && s.level !== 'raised') out.push('tatami is on a raised platform');
        if (s.level === 'raised' && s.threshold !== 'none') out.push('a raised floor\'s edge is its step');
      }
      if (def('stepstone') && s.stepstone !== 'none' && s.level !== 'raised') out.push('a step stone is in front of a raised floor');
      if (def('pit') && s.pit !== 'none' && s.level !== 'raised') out.push('a pit is cut in a raised floor');
      if (def('species')) {
        const wood = pt.tint && TINT[s.pattern] === 'wood' || s.base === 'wood-skirting' || s.threshold === 'wood' || s.level === 'raised';
        if (!wood && s.species !== 'oak') out.push('no wood, no species (oak as a placeholder)');
      }
      return out;
    },
    styles: {
      diner: { pattern: ['checker', 'vct', 'terrazzo'], scale: ['medium', 'small'] },
      cafe: { pattern: ['hex', 'penny', 'wood-strip', 'tile', 'marble'] },
      konbini: { pattern: ['vct', 'sheet-vinyl', 'polished-concrete'], colorway: ['d', 'a'], scale: ['medium', 'large'] },
      ramen: { pattern: ['sealed-concrete', 'quarry', 'tile', 'wood-strip'] },
      izakaya: { pattern: ['tatami', 'wood-strip'], level: ['raised'] },
      fastfood: { pattern: ['quarry', 'vct', 'tile'] },
      bar: { pattern: ['wood-strip', 'parquet', 'hex', 'checker'] },
      store: { pattern: ['vct', 'polished-concrete', 'carpet-tile', 'wood-strip'] },
      restaurant: { pattern: ['carpet', 'parquet', 'marble', 'wood-strip'] },
      pachinko: { pattern: ['carpet-loud'], base: ['vinyl-cove', 'wood-skirting'], threshold: ['brass', 'aluminum'] },
      zashiki: { pattern: ['tatami'], level: ['raised'], stepstone: ['stone', 'none'], pit: ['horigotatsu', 'none'] },
    },
    palette(s, r) {
      const t = TINT[s.pattern], st = F.SPECIES_STAIN && F.SPECIES_STAIN[s.species];
      const pick = (a) => a[Math.floor(r() * a.length) % a.length];
      const stains = { oak: [0xc79a62, 0xb57d3e, 0xd2b48a], walnut: [0x6b4428], maple: [0xe0c08a], cherry: [0x9a4a2c], pine: [0xc79a62], beech: [0xc79a62, 0x3a2618], hinoki: [0xe8cf9e] }[s.species] || [0xc79a62];
      return { floor: t === 'wood' ? pick(stains) : t ? pick(t) : 0xffffff, doma: pick(TINT['sealed-concrete']), wood: pick(stains), metal: s.threshold === 'brass' ? 0xc9a14a : 0xc8cacc, base: s.base === 'vinyl-cove' ? pick([0x2a2a2a, 0x5a5048, 0x8a8478]) : 0xf0eee8 };
    },
    details(s) {
      return ['floor', s.border !== 'none' && 'border', s.base !== 'none' && 'base', s.threshold !== 'none' && 'threshold', s.level === 'raised' && 'platform', s.level === 'raised' && 'step', s.stepstone === 'stone' && 'stepstone', s.pit === 'horigotatsu' && 'pit'];
    },
    build: (s, lod, m) => buildFloor(s, lod, m),
  });

  function buildFloor(s, lod, m) {
    const hi = lod === 0, pt = PATTERNS[s.pattern], th = THICK[s.pattern];
    const way = 'abcdefgh'.indexOf(s.colorway), mat = `floor.${s.pattern}.${pt.ways ? way : 0}`;
    let k = lin(s.colors.floor);
    const kWood = lin(s.colors.wood), kMetal = lin(s.colors.metal);
    const uvScale = SCALED.includes(s.pattern) ? { small: 1.5, medium: 1, large: 0.67 }[s.scale] : 1;
    // a flat panel of floor: at L0 a slab, its outline split along its long sides (no slivers), square
    // edges; at L1 just its top (a room's floor is only ever seen from above)
    const panel = (b) => !hi ? (m.quad([b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1], [0, 0, 1], k)) : F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, F.densify([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]], Math.max(0.05, Math.min(0.3, (b.z1 - b.z0) * 30))), b.z0, b.z1, 0, k, { nE: 1, nT: 1 });
    const panelK = (b, kk) => { const k0 = k; k = kk; panel(b); k = k0; }; // (a panel in another tint: the doma)
    const scaleUV = (from) => { for (let i = from * 6; i < m.uv.length; i++) m.uv[i] *= uvScale; };
    const raised = s.level === 'raised', zr = raised ? s.raisedH : 0;
    const surfaces = [];
    // ---- the lower floor (or the doma under a platform)
    const lowMat = raised ? 'floor.sealed-concrete.0' : mat, lowTh = raised ? THICK['sealed-concrete'] : th;
    const yPlat = 0; // the platform's front edge
    const bw = s.border === 'band' ? 0.15 : 0; // the band along the walls
    const fieldB = { x0: -PX + bw, y0: -PY, x1: PX, y1: raised ? yPlat : PY - bw, z0: 0, z1: lowTh };
    let t0 = m.count;
    const open = hi ? {} : { solid: false };
    m.as('floor', lowMat, () => (raised ? panelK(fieldB, lin(s.colors.doma)) : panel(fieldB)), open);
    if (!raised) scaleUV(t0);
    if (bw) {
      // the band: a contrasting tile along the back and left walls (an L of two panels, meeting square)
      const bandMat = `floor.tile.${way === 3 ? 0 : 3}`;
      t0 = m.count;
      m.as('border.0', bandMat, () => panel({ x0: -PX, y0: -PY, x1: -PX + bw, y1: PY, z0: 0, z1: lowTh }), Object.assign({ joint: true }, open));
      m.as('border.1', bandMat, () => panel({ x0: -PX + bw, y0: PY - bw, x1: PX, y1: PY, z0: 0, z1: lowTh }), Object.assign({ joint: true }, open));
    }
    // (L1 leaves out the stripe and the trims: from across the street they are not there)
    if (s.border === 'stripe' && hi) {
      // an inlaid stripe 0.2 m out from the walls, set into the floor (its top 0.5 mm proud; its ends a
      // millimeter short of the floor's edges, clear of their faces)
      const sw = 0.03, o = 0.2, sMat = s.pattern === 'terrazzo' ? 'brass' : `floor.tile.${way === 3 ? 0 : 3}`;
      m.as('border.0', sMat, () => {
        F.bar(m, [-PX + o + sw / 2, -PY + 0.001, lowTh - 0.002], [-PX + o + sw / 2, PY - o - sw, lowTh - 0.002], [0, 0, 1], 0.0025, sw / 2, 0, k, true);
      }, { joint: true });
      m.as('border.1', sMat, () => {
        F.bar(m, [-PX + o, PY - o - sw / 2, lowTh - 0.002], [PX - 0.001, PY - o - sw / 2, lowTh - 0.002], [0, 0, 1], 0.0025, sw / 2, 0, k, true);
      }, { joint: true });
    }
    surfaces.push({ rect: [-PX + 0.1, -PY + 0.1, PX - 0.1, (raised ? yPlat : PY) - 0.1], z: lowTh });
    // ---- the raised platform: a box of floor over the back half, its riser and the step nosing
    if (raised) {
      const nose = 0.035; // the nosing's depth past the riser
      // the platform's body: a wood box from the doma up, its front (the riser) 41 mm behind the edge
      // (a horigotatsu pit: the body and the floor over it are four pieces round the hole)
      const pit = s.pit === 'horigotatsu', hx0 = -0.5, hx1 = 0.5, hy0 = yPlat + 0.25, hy1 = PY - 0.15;
      const around = (y0) => (pit ? [[-PX, y0, PX, hy0], [-PX, hy1, PX, PY], [-PX, hy0, hx0, hy1], [hx1, hy0, PX, hy1]] : [[-PX, y0, PX, PY]]);
      around(yPlat + 0.041).forEach(([a, b, c, d], i) => m.as('platform.riser' + (pit ? '.' + i : ''), s.species, () => K.wood(m, [1, 0, 0], () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, F.densify([[a, b], [c, b], [c, d], [a, d]], hi ? 0.3 : 10), lowTh - 0.002, zr - th, 0, kWood, { nE: 1, nT: 1 })), { joint: true }));
      t0 = m.count;
      around(yPlat + 0.051).forEach(([a, b, c, d], i) => m.as('platform' + (pit ? '.' + i : ''), mat, () => panel({ x0: a, y0: b, x1: c, y1: d, z0: zr - th, z1: zr }), Object.assign({ joint: true }, open)));
      scaleUV(t0);
      if (pit) {
        // the pit's floor: a wood board down in the hole (its depth for legs under a low table)
        const pz = Math.max(lowTh + 0.01, zr - 0.42);
        m.as('pit', s.species, () => K.wood(m, [1, 0, 0], () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, F.densify([[hx0, hy0], [hx1, hy0], [hx1, hy1], [hx0, hy1]], hi ? 0.3 : 10), lowTh - 0.002, pz, 0, kWood.map((v) => v * 0.8), { nE: 1, nT: 1 })), { joint: true });
      }
      if (s.stepstone === 'stone') {
        // the step stone (kutsunugi-ishi) on the doma in front of the edge, about half the rise
        const sz = Math.max(0.12, Math.min(0.2, zr * 0.5));
        m.as('stepstone', 'granite', () => K.rbox(m, [0.3, yPlat - 0.21, (lowTh - 0.002 + sz) / 2], [1, 0, 0], 0.32, [0, 1, 0], 0.16, [0, 0, 1], (sz - lowTh + 0.002) / 2, hi ? 0.02 : 0, lin(0x8a8884)), { joint: true });
        surfaces.push({ rect: [0.05, yPlat - 0.33, 0.55, yPlat - 0.09], z: sz });
      }
      // the step nosing (kamachi): a square wood beam along the edge, its top level with the floor
      const top = zr;
      // (it spans y 0..51 mm: the platform's floor meets its back face, its back 10 mm into the body)
      m.as('step', s.species, () => K.wood(m, [1, 0, 0], () => F.bar(m, [-PX, yPlat + 0.0255, top - 0.05], [PX, yPlat + 0.0255, top - 0.05], [0, 0, 1], 0.05, 0.0255, 0.004, kWood, hi)), { joint: true });
      if (pit) surfaces.push({ rect: [-PX + 0.1, hy0, hx0 - 0.05, hy1], z: top }, { rect: [hx1 + 0.05, hy0, PX - 0.1, hy1], z: top });
      else surfaces.push({ rect: [-PX + 0.1, yPlat + 0.15, PX - 0.1, PY - 0.1], z: top });
    }
    // ---- trims along the walls (back, +y; left, -x), on the floor's top
    const fz = raised ? zr : lowTh;
    if (s.base !== 'none' && hi) {
      const dark = (s.pattern === 'marble' && way === 1) || (s.pattern === 'tile' && way === 3);
      const baseMat = s.base === 'wood-skirting' ? s.species : s.base === 'vinyl-cove' ? 'vinyl' : s.pattern === 'tile' ? mat : `floor.tile.${dark ? 3 : 0}`;
      const kB = s.base === 'wood-skirting' ? kWood : s.base === 'vinyl-cove' ? lin(s.colors.base) : k;
      const H = s.base === 'wood-skirting' ? 0.09 : s.base === 'vinyl-cove' ? 0.1 : 0.08, T = s.base === 'vinyl-cove' ? 0.003 : s.base === 'wood-skirting' ? 0.012 : 0.008;
      // the profile across the trim (out from the wall, up), counter-clockwise: a cove base has a toe
      const prof = s.base === 'vinyl-cove' ? (hi ? [[0, 0], [0.016, 0], [0.016, 0.0025], [0.009, 0.004], [0.0045, 0.0085], [0.003, 0.016], [0.003, H], [0, H]] : [[0, 0], [0.016, 0], [0.003, 0.016], [0.003, H], [0, H]])
        : s.base === 'wood-skirting' ? (hi ? [[0, 0], [T, 0], [T, H - 0.012], [T - 0.003, H - 0.004], [T - 0.007, H], [0, H]] : [[0, 0], [T, 0], [T, H], [0, H]])
        : [[0, 0], [T, 0], [T, H - T], [T * 0.7, H - T * 0.3], [0, H]];
      // run along each wall: the profile's x is away from the wall, its y up
      const run = (a, b, outDir) => {
        const d = unit(sub(b, a));
        // sweepPath's profile: first coordinate along `side` (up), second along cross(T, side)
        const crossOut = cross(d, [0, 0, 1]);
        const sgn = crossOut[0] * outDir[0] + crossOut[1] * outDir[1] > 0 ? 1 : -1;
        const P2 = prof.map(([o, u]) => [u - H / 2, sgn * o]);
        const ccw = P2.reduce((acc, p, i) => acc + p[0] * P2[(i + 1) % P2.length][1] - P2[(i + 1) % P2.length][0] * p[1], 0) > 0 ? P2 : P2.slice().reverse();
        const n = hi ? Math.max(1, Math.ceil(Math.hypot(...sub(b, a)) / 0.25)) : 1;
        const path = Array.from({ length: n + 1 }, (_, i) => add(add(a, scl(sub(b, a), i / n)), [0, 0, H / 2]));
        sweepPath(m, path, ccw, kB, [0, 0, 1], { smooth: false });
      };
      const out = Math.max(...prof.map((q) => q[0]));
      m.as('base.0', baseMat, () => K.wood(m, [1, 0, 0], () => run([-PX + 0.0005, PY - 0.0005, fz], [PX, PY - 0.0005, fz], [0, -1, 0])), { joint: true });
      // (the left run stops at the back run's face)
      m.as('base.1', baseMat, () => K.wood(m, [0, 1, 0], () => run([-PX + 0.0005, raised ? yPlat + 0.051 : -PY, fz], [-PX + 0.0005, PY - 0.0005 - out, fz], [1, 0, 0])), { joint: true });
      if (raised) {
        // the doma's own base along the left wall in front of the platform, up to its body
        m.as('base.doma', 'vinyl', () => F.bar(m, [-PX + 0.004, -PY, lowTh + 0.04], [-PX + 0.004, yPlat + 0.043, lowTh + 0.04], [0, 0, 1], 0.04, 0.004, 0.0015, lin(0x3a3836), hi), { joint: true });
      }
    }
    // ---- the threshold at the door (the front edge): a low ramped strip across it
    if (s.threshold !== 'none' && hi) {
      const tw = 0.06, th2 = 0.007, mid = -PY + tw / 2;
      const tm = s.threshold === 'wood' ? s.species : s.threshold;
      const prof = [[-tw / 2, 0], [tw / 2, 0], [tw / 2 - 0.018, th2], [-tw / 2 + 0.018, th2]];
      m.as('threshold', tm, () => K.wood(m, [1, 0, 0], () => {
        const n = hi ? 10 : 1, path = Array.from({ length: n + 1 }, (_, i) => [-PX + 0.4 + (1.0 * i) / n, mid, lowTh - 0.001]);
        // the profile: first coordinate along side (+y), second up
        sweepPath(m, path, prof.map(([a, b]) => [a, b]), s.threshold === 'wood' ? kWood : kMetal, [0, 1, 0], { smooth: false });
      }), { joint: true });
    }
    return {
      floor: true,
      surfaces,
      clearance: { front: 0, back: 0, side: 0 },
      probes: [
        { name: 'floor top', x: 0.3, y: -0.5, range: [0.002, 0.02] },
        raised && { name: 'platform height', x: s.pit === 'horigotatsu' ? 0.9 : 0.3, y: 0.5, range: [0.3, 0.46] },
      ].filter(Boolean),
    };
  }
})();
