// The furniture material library (FURNITURE_GUIDE.md section 4). Every material is four things:
//   paint(P):  the colour of one tile (P.px pixels square, P.size meters), with real structure,
//              wrapping at its edges. A tinted material paints detail about a mid grey (0.8) that
//              the piece's colour multiplies; an untinted one paints its own colours.
//   relief(P): the height the normal map is made from (0 low, 1 high), in step with the paint.
//   finish:    { rough, metal, env (reflection strength), glass, mirror, lit, opacity, normal (strength) }
//   tint:      true if the colour slot tints it.
// P gives the canvas helpers: P.px, P.size, P.rng, P.noise(x, y, period) (tiling value noise in 0..1),
// P.noise(x, y, cellsX, cellsY) and P.fbm(x, y, cellsX, cellsY, octaves) (whole cells across the tile, so they wrap), P.set(x, y, v | [r, g, b]) and P.get(x, y). Coordinates in pixels.
// Pure data and painting: the checker reads only the table (no canvas in Node).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB || (G.MB = {});
  const FM = (MB.furnishMaterials = { lib: {} });
  const def = (id, o) => (FM.lib[id] = Object.assign({ id, tint: true, size: 0.5, px: 512, finish: {} }, o));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

  // ---- wood -------------------------------------------------------------------------------------
  // u (x) runs along the fibre. It is planed and finished wood: growth rings a centimeter apart run the length of the
  // board as long lines that drift and swell, a fine fibre in them, pores as short dark dashes; oak adds ray flecks,
  // pine knots. What can be felt is the pores and a trace of the rings: almost nothing.
  function woodPainter(o) {
    const at = (P, x, y) => { const { px } = P, q = (y / px) * o.rings * 6 + (P.fbm(x, y, 1, 5, 2) - 0.5) * o.wander * 9 + (P.noise(x, y, 5, 40) - 0.5) * o.wander * 0.35; return q - Math.floor(q); };
    const pore = (P, x, y) => (o.pores ? smooth(1 - o.pores * 1.6, 1 - o.pores * 0.5, P.noise(x, y, 36, 200)) : 0);
    return {
      paint(P) {
        const { px } = P;
        for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
          const f = at(P, x, y), late = smooth(0.25, o.lateB, f) * (1 - smooth(o.lateB + 0.04, 1, f)), wide = P.fbm(x, y, 2, 7, 2);
          let v = 0.862 - late * o.contrast * (0.35 + 0.8 * wide) + (wide - 0.5) * o.contrast * 0.45 + (P.noise(x, y, 5, 220) - 0.5) * (0.03 + o.contrast * 0.12);
          v -= 0.09 * o.poreDepth * pore(P, x, y);
          // oak's ray flecks: short pale lenses
          if (o.rays) v += 0.035 * smooth(0.84, 0.95, P.noise(x, y, 60, 34));
          P.set(x, y, clamp(v, 0, 1));
        }
        if (o.knots) knots(P, o.knots, (x, y, d) => P.set(x, y, clamp(P.get(x, y)[0] * (0.55 + 0.45 * smooth(0, 1, d)))));
      },
      relief(P) {
        const { px } = P;
        for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) P.set(x, y, clamp(0.55 + 0.012 * o.raise * Math.sin(at(P, x, y) * Math.PI * 2) - 0.05 * o.poreDepth * pore(P, x, y)));
      },
      finish: { rough: o.rough || 0.55, metal: 0, env: 0.25, normal: 0.28 },
      size: o.size || 0.6,
    };
  }
  function knots(P, n, fn) {
    const { px } = P;
    for (let i = 0; i < n; i++) {
      const cx = P.rng() * px, cy = P.rng() * px, r = 6 + P.rng() * 10;
      for (let y = -r * 3; y <= r * 3; y++) for (let x = -r * 6; x <= r * 6; x++) {
        const d = Math.hypot(x / 2, y) / r;
        if (d < 3) fn((((cx + x) % px) + px) % px | 0, (((cy + y) % px) + px) % px | 0, d / 3);
      }
    }
  }
  def('oak', Object.assign({ group: 'wood' }, woodPainter({ rings: 9, wander: 2.2, lateA: 0.55, lateB: 0.8, contrast: 0.28, pores: 0.1, poreDepth: 1, rays: true, raise: 1 })));
  def('walnut', Object.assign({ group: 'wood' }, woodPainter({ rings: 7, wander: 1.7, lateA: 0.5, lateB: 0.78, contrast: 0.34, pores: 0.06, poreDepth: 0.8, raise: 0.8 })));
  def('maple', Object.assign({ group: 'wood' }, woodPainter({ rings: 12, wander: 1.4, lateA: 0.62, lateB: 0.82, contrast: 0.12, pores: 0.02, poreDepth: 0.4, raise: 0.4, rough: 0.45 })));
  def('cherry', Object.assign({ group: 'wood' }, woodPainter({ rings: 10, wander: 1.8, lateA: 0.6, lateB: 0.82, contrast: 0.16, pores: 0.03, poreDepth: 0.5, raise: 0.5, rough: 0.45 })));
  def('pine', Object.assign({ group: 'wood' }, woodPainter({ rings: 5, wander: 1.35, lateA: 0.45, lateB: 0.75, contrast: 0.4, pores: 0.01, poreDepth: 0.3, raise: 1.2, knots: 2 })));
  def('beech', Object.assign({ group: 'wood' }, woodPainter({ rings: 14, wander: 1.2, lateA: 0.65, lateB: 0.85, contrast: 0.1, pores: 0.05, poreDepth: 0.3, rays: true, raise: 0.3, rough: 0.5 })));
  def('hinoki', Object.assign({ group: 'wood' }, woodPainter({ rings: 16, wander: 0.8, lateA: 0.7, lateB: 0.86, contrast: 0.1, pores: 0.0, poreDepth: 0, raise: 0.5, rough: 0.6 })));
  // plywood's edge: thin plies in bands, alternating light and dark
  def('plyedge', { group: 'wood', size: 0.1,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const ply = Math.floor((y / P.px) * 12); P.set(x, y, (ply % 2 ? 0.9 : 0.7) + (P.noise(x, y, 16, 32) - 0.5) * 0.08); } },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (Math.floor((y / P.px) * 12) % 2) * 0.05); },
    finish: { rough: 0.7, env: 0.1, normal: 0.4 } });

  // ---- metal ------------------------------------------------------------------------------------
  def('chrome', { group: 'metal', size: 0.3,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.86 + (P.noise(x, y, 13, 13) - 0.5) * 0.02); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 64, 64) - 0.5) * 0.02); },
    finish: { rough: 0.07, metal: 1, env: 1.3, normal: 0.1 } });
  def('stainless', { group: 'metal', size: 0.3,
    // brushed: fine streaks along u
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8 + (P.noise(x, y, 1, 96) - 0.5) * 0.12 + (P.noise(x, y, 3, 288) - 0.5) * 0.06); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 2, 256) - 0.5) * 0.12); },
    finish: { rough: 0.32, metal: 1, env: 1.0, normal: 0.3 } });
  def('powder', { group: 'metal', size: 0.2,
    // powder coat: a fine orange peel, 3 mm across and almost flat: it shows only as a waver in the shine
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8 + (P.fbm(x, y, 64, 64, 2) - 0.5) * 0.03); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 64, 64)); },
    finish: { rough: 0.5, metal: 0.15, env: 0.45, normal: 0.016 } });
  def('iron', { group: 'metal', size: 0.4,
    // black iron: mill scale, faintly mottled, its grain 4 mm and shallow
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.78 + (P.fbm(x, y, 11, 11, 4) - 0.5) * 0.13); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 100, 100)); },
    finish: { rough: 0.55, metal: 0.7, env: 0.5, normal: 0.016 } });
  def('brass', { group: 'metal', size: 0.3,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.84 + (P.fbm(x, y, 3, 3, 3) - 0.5) * 0.1); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 64, 64) - 0.5) * 0.04); },
    finish: { rough: 0.22, metal: 1, env: 1.1, normal: 0.1 } });
  def('aluminum', { group: 'metal', size: 0.3,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.84 + (P.noise(x, y, 1, 64) - 0.5) * 0.06); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 2, 192) - 0.5) * 0.06); },
    finish: { rough: 0.38, metal: 1, env: 0.9, normal: 0.2 } });
  // galvanized: hot-dip zinc, its spangle a patchwork of crystals a centimeter or two across, each a
  // little brighter or duller, with fine feathery lines in them; dull, a soft metal
  def('galvanized', { group: 'metal', size: 0.25,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const wx = x + (P.fbm(x, y, 8, 8, 2) - 0.5) * 40, wy = y + (P.fbm(x + 97, y + 31, 8, 8, 2) - 0.5) * 40;
        const c = P.px / 16, cx = ((Math.floor(wx / c) % 16) + 16) % 16, cy = ((Math.floor(wy / c) % 16) + 16) % 16;
        const k = P.noise((cx + 0.5) * c, (cy + 0.5) * c, 16, 16), f = P.noise(x, y, 6, 96);
        P.set(x, y, 0.74 + (k - 0.5) * 0.16 + (f - 0.5) * 0.04);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 6, 96) - 0.5) * 0.08 + (P.noise(x, y, 48, 48) - 0.5) * 0.04); },
    finish: { rough: 0.48, metal: 0.85, env: 0.6, normal: 0.2 } });
  // tread plate: aluminum diamond plate, raised lozenges on a 25 mm grid turned alternately
  // across each other, the lozenges' tops a touch brighter where they catch the light
  const tread = (P, fn) => {
    const c = P.px / 4;
    for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
      const i = Math.floor(x / c), j = Math.floor(y / c), fx = (x % c) / c - 0.5, fy = (y % c) / c - 0.5, s = (i + j) % 2 ? 1 : -1;
      const u = (fx + s * fy) * Math.SQRT1_2, v = (fx - s * fy) * Math.SQRT1_2, e = (u / 0.36) ** 2 + (v / 0.075) ** 2;
      fn(x, y, e);
    }
  };
  def('treadplate', { group: 'metal', size: 0.1,
    paint(P) { tread(P, (x, y, e) => P.set(x, y, (e < 1 ? 0.9 - e * 0.06 : 0.8) + (P.noise(x, y, 2, 32) - 0.5) * 0.05)); },
    relief(P) { tread(P, (x, y, e) => P.set(x, y, e < 1 ? 0.45 + 0.5 * Math.sqrt(1 - e) : 0.45)); },
    finish: { rough: 0.4, metal: 1, env: 0.8, normal: 0.9 } });

  // ---- upholstery -----------------------------------------------------------------------------
  def('vinyl', { group: 'upholstery', size: 0.12,
    // a fine pebble grain
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.82 + (P.noise(x, y, 11, 11) - 0.5) * 0.02); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const n = P.noise(x, y, 74, 74); P.set(x, y, 0.4 + n * n * 0.5); } },
    finish: { rough: 0.38, metal: 0, env: 0.5, normal: 0.055 } });
  def('fabric', { group: 'upholstery', size: 0.08,
    // a tweed weave: over-under threads, flecks of lighter and darker yarn
    paint(P) {
      const n = 32;
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const cx = Math.floor((x / P.px) * n), cy = Math.floor((y / P.px) * n), over = (cx + cy) % 2;
        const fx = ((x / P.px) * n) % 1, fy = ((y / P.px) * n) % 1, thread = over ? Math.sin(fy * Math.PI) : Math.sin(fx * Math.PI);
        let v = 0.66 + thread * 0.22 + (P.noise(x, y, 26, 26) - 0.5) * 0.1;
        if (P.noise(x, y, 16, 2) > 0.9) v += 0.05;
        P.set(x, y, clamp(v));
      }
    },
    relief(P) {
      const n = 32;
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const cx = Math.floor((x / P.px) * n), cy = Math.floor((y / P.px) * n), over = (cx + cy) % 2;
        const fx = ((x / P.px) * n) % 1, fy = ((y / P.px) * n) % 1;
        P.set(x, y, 0.3 + 0.6 * (over ? Math.sin(fy * Math.PI) : Math.sin(fx * Math.PI)));
      }
    },
    finish: { rough: 0.92, metal: 0, env: 0.05, normal: 0.26 } });
  def('leather', { group: 'upholstery', size: 0.05,
    // a fine grain of small cells between shallow creases, and a soft mottle in the dye
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8 + (P.fbm(x, y, 3, 3, 3) - 0.5) * 0.12 + (P.noise(x, y, 40, 40) - 0.5) * 0.03); },
    relief(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const c = Math.abs(P.fbm(x, y, 24, 24, 2) - 0.5) * 2; P.set(x, y, 0.35 + 0.3 * smooth(0.0, 0.3, c)); }
    },
    finish: { rough: 0.48, metal: 0, env: 0.4, normal: 0.22 } });
  def('velvet', { group: 'upholstery', size: 0.2,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.78 + (P.fbm(x, y, 2, 2, 3) - 0.5) * 0.18); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 22, 22) * 0.2 + 0.4); },
    finish: { rough: 0.95, metal: 0, env: 0.02, normal: 0.2 } });

  // ---- woven ------------------------------------------------------------------------------------
  def('rattan', { group: 'woven', size: 0.12,
    // cane webbing: the open hexagonal weave, strands over and under
    paint(P) {
      const n = 10;
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const a = (x / P.px) * n, b = (y / P.px) * n, d1 = ((a + b) % 1), d2 = ((a - b + n) % 1);
        const s0 = Math.abs((a % 1) - 0.5) < 0.12, s1 = Math.abs(d1 - 0.5) < 0.1, s2 = Math.abs(d2 - 0.5) < 0.1;
        const strand = s0 || s1 || s2;
        P.set(x, y, strand ? 0.88 + (P.noise(x, y, 32, 6) - 0.5) * 0.08 : 0.22);
      }
    },
    relief(P) {
      const n = 10;
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const a = (x / P.px) * n, b = (y / P.px) * n, d1 = ((a + b) % 1), d2 = ((a - b + n) % 1);
        const s = Math.max(1 - Math.abs((a % 1) - 0.5) / 0.12, 1 - Math.abs(d1 - 0.5) / 0.1, 1 - Math.abs(d2 - 0.5) / 0.1, 0);
        P.set(x, y, 0.15 + 0.8 * Math.sqrt(s));
      }
    },
    finish: { rough: 0.6, metal: 0, env: 0.15, normal: 0.9 } });
  def('tatami', { group: 'woven', size: 0.3, tint: false,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const rush = Math.sin((y / P.px) * Math.PI * 2 * 60) * 0.5 + 0.5;
        P.set(x, y, [0.62 + rush * 0.08 + (P.noise(x, y, 2, 32) - 0.5) * 0.06, 0.6 + rush * 0.07, 0.36 + rush * 0.05]);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.3 + 0.5 * (Math.sin((y / P.px) * Math.PI * 2 * 60) * 0.5 + 0.5)); },
    finish: { rough: 0.8, env: 0.05, normal: 0.6 } });

  // ---- plastic, rubber, felt ----------------------------------------------------------------------
  def('plastic', { group: 'other', size: 0.2,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.82 + (P.noise(x, y, 16, 16) - 0.5) * 0.02); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 80, 80) * 0.15 + 0.4); },
    finish: { rough: 0.45, metal: 0, env: 0.3, normal: 0.06 } });
  def('gloss', { group: 'other', size: 0.2,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.84); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.16, metal: 0, env: 0.7, normal: 0 } });
  def('rubber', { group: 'other', size: 0.1,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8 + (P.noise(x, y, 19, 19) - 0.5) * 0.06); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 50, 50) * 0.3 + 0.35); },
    finish: { rough: 0.92, metal: 0, env: 0.05, normal: 0.12 } });
  def('felt', { group: 'other', size: 0.05,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8 + (P.fbm(x, y, 32, 32, 3) - 0.5) * 0.12); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.fbm(x, y, 32, 32, 3)); },
    finish: { rough: 1, metal: 0, env: 0, normal: 0.2 } });

  // ---- stone and tile -----------------------------------------------------------------------------
  def('marble', { group: 'stone', size: 0.8, tint: false,
    // white marble: soft grey veins that branch and fade, a faint cloud
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const w = P.fbm(x, y, 1, 1, 5);
        const vein = Math.abs(Math.sin(((x / P.px) * 4 + (y / P.px) * 2 + w * 4) * Math.PI * 2));
        const v = 0.92 - 0.25 * Math.pow(1 - vein, 14) - (P.fbm(x, y, 2, 2, 3) - 0.5) * 0.06;
        P.set(x, y, [v, v, v * 0.99]);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.12, metal: 0, env: 0.6, normal: 0 } });
  def('terrazzo', { group: 'stone', size: 0.5, tint: false,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, [0.82, 0.8, 0.76]);
      const chips = [[0.95, 0.94, 0.9], [0.55, 0.52, 0.48], [0.7, 0.45, 0.35], [0.3, 0.3, 0.32], [0.85, 0.75, 0.6]];
      for (let i = 0; i < 900; i++) {
        const cx = P.rng() * P.px, cy = P.rng() * P.px, r = 1.5 + P.rng() * 5, k = chips[(P.rng() * chips.length) | 0];
        for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r * (0.6 + 0.4 * P.noise(x + cx, y + cy, 64))) P.set((((cx + x) % P.px) + P.px) % P.px | 0, (((cy + y) % P.px) + P.px) % P.px | 0, k);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.2, env: 0.45, normal: 0 } });
  def('granite', { group: 'stone', size: 0.4, tint: false,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        // crystals a few millimeters across: dark mica, pale quartz, grey feldspar
        const u = x + (P.noise(x, y, 70, 70) - 0.5) * 9, w = y + (P.noise(x + 41, y + 87, 70, 70) - 0.5) * 9, n = P.noise(u, w, 96, 96), q = P.noise(u, w, 61, 61), m = P.noise(x, y, 8, 8);
        const v = n > 0.74 ? 0.1 : q > 0.8 ? 0.82 : 0.36 + m * 0.16 + (n - 0.5) * 0.12;
        P.set(x, y, [v, v * 0.98, v * 0.96]);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.15, env: 0.6, normal: 0 } });

  // what masonry is made of, tinted by the piece: a split stone's face (mottled, chipped, specks in it), poured
  // concrete (clouds, pinholes), fired brick (sandy, burnt specks), loose pebbles, and soil or sand
  const grit = (id, o) => def(id, { group: 'stone', size: o.size,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const n = P.noise(x, y, o.dots, o.dots); P.set(x, y, clamp(0.8 + (P.fbm(x, y, o.cloud, o.cloud, 4) - 0.5) * o.mottle + 0.1 * (n < o.pale) - o.deep * smooth(1 - o.dark, 1.06 - o.dark * 0.5, n) + (P.noise(x, y, 128, 128) - 0.5) * 0.08, 0.2, 1)); } },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const n = P.noise(x, y, o.dots, o.dots); P.set(x, y, clamp(0.55 + (P.fbm(x, y, o.lump, o.lump, 4) - 0.5) * o.rough + - 0.16 * smooth(1 - o.dark, 1, n))); } },
    finish: { rough: 0.94, metal: 0, env: 0.06, normal: o.normal } });
  grit('stone', { size: 0.5, dots: 80, cloud: 5, mottle: 0.5, dark: 0.16, deep: 0.16, pale: 0.12, lump: 9, rough: 1.1, normal: 0.9 });
  grit('concrete', { size: 1, dots: 90, cloud: 3, mottle: 0.24, dark: 0.1, deep: 0.14, pale: 0.03, lump: 24, rough: 0.25, normal: 0.45 });
  grit('brick', { size: 0.3, dots: 64, cloud: 8, mottle: 0.34, dark: 0.18, deep: 0.2, pale: 0.08, lump: 56, rough: 0.5, normal: 0.3 });
  grit('soil', { size: 0.3, dots: 72, cloud: 9, mottle: 0.4, dark: 0.22, deep: 0.2, pale: 0.12, lump: 30, rough: 1, normal: 0.9 });
  const pebble = (P, fn) => { const q = 15, c = P.px / q, at = (i, j) => { const v = Math.sin((((i % q) + q) % q) * 127.1 + (((j % q) + q) % q) * 311.7) * 43758.5453, f = v - Math.floor(v), g = (f * 57.3) % 1; return [(i + 0.05 + 0.9 * f) * c, (j + 0.05 + 0.9 * g) * c, (f * 91.7) % 1]; }; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const i = Math.floor(x / c), j = Math.floor(y / c); let a = 1e9, b = 1e9, k = 0; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const [px, py, s] = at(i + u, j + v), d = Math.hypot(px - x, py - y); if (d < a) { b = a; a = d; k = s; } else if (d < b) b = d; } P.set(x, y, fn(Math.min(1, (b - a) / (c * 0.55)), k)); } };
  def('gravel', { group: 'stone', size: 0.6, paint(P) { pebble(P, (e, k) => 0.34 + 0.28 * smooth(0, 0.45, e) + 0.36 * k); }, relief(P) { pebble(P, (e) => 0.15 + 0.7 * Math.sqrt(e)); }, finish: { rough: 0.9, metal: 0, env: 0.08, normal: 1 } });
  // a painted block wall: 400 x 200 mm blocks, half over, the joints raked, a thick coat of paint over it all
  const course = (P, x, y) => { const cw = P.px / 2, ch = P.px / 4, j = Math.floor(y / ch), sx = x + (j % 2 ? cw / 2 : 0), fx = sx % cw, fy = y % ch; return Math.min(fx, cw - fx, fy, ch - fy); };
  def('blockwork', { group: 'stone', size: 0.8,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const d = course(P, x, y); P.set(x, y, (d < 3 ? 0.62 : d < 5 ? 0.76 : 0.86) + (P.fbm(x, y, 5, 5, 3) - 0.5) * 0.06); } },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.2 + 0.5 * smooth(1, 6, course(P, x, y)) + (P.noise(x, y, 170, 170) - 0.5) * 0.05); },
    finish: { rough: 0.5, metal: 0, env: 0.2, normal: 0.7 } });

  // vitreous china: a glaze with a soft sheen and the faintest ripple in it, no craze
  def('china', { group: 'stone', size: 0.4,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.93 + (P.fbm(x, y, 3, 3, 2) - 0.5) * 0.02); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.fbm(x, y, 4, 4, 2) - 0.5) * 0.04); },
    finish: { rough: 0.08, metal: 0, env: 0.75, normal: 0.05 } });

  // ---- glass, mirror, screens, paper ----------------------------------------------------------------
  def('glass', { group: 'glass', size: 1, tint: true,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.9); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.04, metal: 0, env: 1.2, glass: true, opacity: 0.22, normal: 0 } });
  // a display case's own glass: low in iron, wiped every morning. (Each pane shows its front and its back,
  // and a case is seen through three or four of them: window glass there turns the goods gray.)
  def('glass.case', { group: 'glass', size: 1, tint: true,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.95); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.03, metal: 0, env: 1.1, glass: true, opacity: 0.07, normal: 0 } });
  // a sheer curtain's thin cloth: its threads close together, the light through it
  def('voile', { group: 'upholstery', size: 0.05, tint: true,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.94 + 0.04 * Math.sin((x / P.px) * Math.PI * 64) + 0.02 * Math.sin((y / P.px) * Math.PI * 64)); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.9, metal: 0, env: 0.35, glass: true, opacity: 0.55, normal: 0 } });
  def('mirror', { group: 'glass', size: 1,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.9); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.02, metal: 1, env: 1.6, mirror: true, normal: 0 } });
  // straw and hay: stalks pressed together, most of them along u, each with its light side and its shadow (tinted)
  const stalks = (P, f) => { let s = 77123; const { px } = P, q = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); for (let i = 0; i < 5200; i++) { const x = q() * px, y = q() * px, a = (q() < 0.8 ? (q() - 0.5) * 0.9 : (q() - 0.5) * 3), L = 18 + q() * 62, v = q(), w = q() < 0.3 ? 2 : 1, c = Math.cos(a), t = Math.sin(a), up = i / 5200; for (let j = 0; j < L; j++) for (let k = -1; k <= w; k++) f((((x + c * j - t * k) % px) + px) % px | 0, (((y + t * j + c * k) % px) + px) % px | 0, k < 0 ? -1 : v, up); } };
  def('straw', { group: 'other', size: 0.42,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.42 + 0.16 * P.fbm(x, y, 6, 6, 2)); stalks(P, (x, y, v, up) => P.set(x, y, v < 0 ? P.get(x, y)[0] * 0.74 : 0.6 + 0.38 * v * (0.6 + 0.4 * up))); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.2); stalks(P, (x, y, v, up) => P.set(x, y, v < 0 ? 0.2 : 0.35 + 0.5 * up)); },
    finish: { rough: 0.85, env: 0.08, normal: 0.8 } });
  def('paper', { group: 'other', size: 0.2,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.88 + (P.fbm(x, y, 32, 32, 2) - 0.5) * 0.05); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, P.noise(x, y, 100, 100) * 0.2 + 0.4); },
    finish: { rough: 0.85, env: 0.05, normal: 0.06 } });
  // pegboard: powder-coated hardboard with holes on a 25.4 mm grid (8 across the tile)
  def('pegboard', { group: 'other', size: 0.2032,
    paint(P) { const c = P.px / 8, r = c * 0.12; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const dx = (x % c) - c / 2, dy = (y % c) - c / 2, d = Math.hypot(dx, dy); P.set(x, y, d < r ? 0.18 : d < r + 1.5 ? 0.55 : 0.8 + (P.fbm(x, y, 16, 16, 2) - 0.5) * 0.04); } },
    relief(P) { const c = P.px / 8, r = c * 0.12; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const d = Math.hypot((x % c) - c / 2, (y % c) - c / 2); P.set(x, y, d < r ? 0.05 : d < r + 2 ? 0.35 : 0.6); } },
    finish: { rough: 0.55, metal: 0.05, env: 0.3, normal: 0.5 } });
  // perforated metal: a return grille's or a cassette's intake face, round holes 4.8 mm across on a
  // 6.25 mm staggered pitch, the dark plenum showing through them
  def('perforated', { group: 'metal', size: 0.05, px: 256,
    paint(P) { const c = P.px / 8, r = c * 0.36; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const row = Math.floor(y / c), ox = row % 2 ? c / 2 : 0, dx = ((x + ox) % c) - c / 2, dy = (y % c) - c / 2, d = Math.hypot(dx, dy); P.set(x, y, d < r ? 0.12 : d < r + 1 ? 0.5 : 0.8 + (P.noise(x, y, 4, 64) - 0.5) * 0.03); } },
    relief(P) { const c = P.px / 8, r = c * 0.36; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const row = Math.floor(y / c), ox = row % 2 ? c / 2 : 0, d = Math.hypot(((x + ox) % c) - c / 2, (y % c) - c / 2); P.set(x, y, d < r ? 0.1 : 0.6); } },
    finish: { rough: 0.45, metal: 0.2, env: 0.35, normal: 0.6 } });
  // cork: pressed granules, light and dark specks a millimeter or two across, a pitted surface
  def('cork', { group: 'other', size: 0.1, px: 256,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const g = P.noise(x, y, 96, 96), h = P.noise(x + 51, y + 13, 41, 41);
        P.set(x, y, 0.8 + (g - 0.5) * 0.3 + (h > 0.82 ? -0.18 : h < 0.12 ? 0.08 : 0));
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.55 + (P.noise(x, y, 96, 96) - 0.5) * 0.4 - (P.noise(x + 51, y + 13, 41, 41) > 0.82 ? 0.25 : 0)); },
    finish: { rough: 0.9, metal: 0, env: 0.05, normal: 0.55 } });
  // fiberglass: a glossy resin, the glass mat's weave faint under it and a few strands catching
  def('fiberglass', { group: 'other', size: 0.1, px: 256,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const w = Math.sin((x / P.px) * Math.PI * 2 * 24) * Math.sin((y / P.px) * Math.PI * 2 * 24);
        P.set(x, y, 0.82 + w * 0.015 + (P.noise(x, y, 4, 64) > 0.9 ? 0.03 : 0) + (P.fbm(x, y, 4, 4, 2) - 0.5) * 0.03);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + Math.sin((x / P.px) * Math.PI * 2 * 24) * Math.sin((y / P.px) * Math.PI * 2 * 24) * 0.06); },
    finish: { rough: 0.25, metal: 0, env: 0.55, normal: 0.2 } });
  // slatwall: horizontal slots every 76.2 mm (4 down the tile), each with a dark aluminum-lined groove
  def('slatwall', { group: 'other', size: 0.3048,
    paint(P) { const c = P.px / 4; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const f = (y % c) / c; P.set(x, y, f < 0.1 ? 0.22 : f < 0.13 ? 0.6 : 0.82 + (P.fbm(x, y, 24, 24, 2) - 0.5) * 0.04); } },
    relief(P) { const c = P.px / 4; for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) { const f = (y % c) / c; P.set(x, y, f < 0.1 ? 0.1 : f < 0.13 ? 0.4 : 0.65); } },
    finish: { rough: 0.4, metal: 0, env: 0.35, normal: 0.6 } });
  // carton: printed packaging with no words: a pale panel, bands, a blob of "product", fine print
  // lines; tinted by the box's color, so one tile reads as many brands
  def('carton', { group: 'other', size: 0.24, px: 256,
    paint(P) {
      // two panels across the tile, each a pale field with a deep band at the top, a broad
      // "product" window, a stripe and fine print at the foot (tinted: one tile reads as many brands)
      const n = 2, c = P.px / n;
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        const cx = Math.floor(x / c), cy = Math.floor(y / c), fx = (x % c) / c, fy = (y % c) / c, k = P.noise((cx + 0.5) * c, (cy + 0.5) * c, 4, 4);
        let v = 0.8;
        if (fy < 0.22 + k * 0.12) v = 0.42 + k * 0.2; // the deep band
        else if (Math.abs(fx - 0.5) < 0.34 && fy > 0.36 && fy < 0.72) v = 0.96 - k * 0.25; // the window
        else if (fy > 0.76 && fy < 0.8) v = 0.55; // a stripe
        else if (fy > 0.86 && (x % 5) < 3 && fx > 0.1 && fx < 0.9) v = 0.66; // fine print
        P.set(x, y, v + (P.noise(x, y, 32, 32) - 0.5) * 0.03);
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.noise(x, y, 64, 64) - 0.5) * 0.04); },
    finish: { rough: 0.6, metal: 0, env: 0.15, normal: 0.05 } });
  // plain brown board: a pulp's fine fleck, the ridges inside showing faintly through its face
  def('cardboard', { group: 'other', size: 0.3, px: 256,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, clamp(0.84 + (P.fbm(x, y, 5, 5, 3) - 0.5) * 0.07 + (P.noise(x, y, 60, 110) - 0.5) * 0.07 + (P.noise(x, y, 128, 128) > 0.9 ? -0.07 : 0) + 0.012 * Math.sin((x / P.px) * Math.PI * 2 * 48))); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + 0.08 * Math.sin((x / P.px) * Math.PI * 2 * 48) + (P.noise(x, y, 64, 64) - 0.5) * 0.06); },
    finish: { rough: 0.88, metal: 0, env: 0.06, normal: 0.12 } });
  // foil: a snack bag's print (the carton's, as it reads at a glance) on a crinkled gloss
  def('foil', { group: 'other', size: 0.24, px: 256,
    paint(P) { FM.lib.carton.paint(P); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.fbm(x, y, 8, 24, 3) - 0.5) * 0.3); },
    finish: { rough: 0.25, metal: 0.1, env: 0.6, normal: 0.4 } });
  // food: cooked and baked things read at a glance: a mottled browning about the tint (darker
  // patches, pale crumbs and fine pits) on a soft, lumpy relief, a little moist sheen
  def('food', { group: 'other', size: 0.08, px: 256,
    paint(P) {
      for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) {
        let v = 0.82 + (P.fbm(x, y, 6, 6, 3) - 0.5) * 0.22;
        const sp = P.noise(x, y, 48, 48);
        if (sp > 0.8) v -= 0.12; else if (sp < 0.12) v += 0.08;
        P.set(x, y, Math.max(0, Math.min(1, v)));
      }
    },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5 + (P.fbm(x, y, 12, 12, 3) - 0.5) * 0.6 - (P.noise(x, y, 48, 48) > 0.8 ? 0.15 : 0)); },
    finish: { rough: 0.55, metal: 0, env: 0.2, normal: 0.5 } });
  def('screen', { group: 'other', size: 0.3,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.85); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.1, env: 0.6, lit: 0.9, normal: 0 } });
  // a lamp's opal diffuser or shade glowing with its own color (lights, js/furnish-lights.js), and a
  // bare bulb or tube, brighter
  def('lamp', { group: 'other', size: 0.3,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.92); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.35, env: 0.2, lit: 1.0, normal: 0 } });
  def('bulb', { group: 'other', size: 0.1,
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 1); },
    relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); },
    finish: { rough: 0.1, env: 0.4, lit: 1.6, normal: 0 } });

  // ---- the canvas helpers (browser) ------------------------------------------------------------------
  // a tiling value noise: lattice of `period` cells over px pixels
  function makeP(px, size, seed) {
    let s = seed >>> 0 || 1;
    const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const perm = new Float32Array(65536);
    for (let i = 0; i < perm.length; i++) perm[i] = rng();
    const lat = (ix, iy, cx, cy) => perm[((((ix % cx) + cx) % cx) * 257 + (((iy % cy) + cy) % cy) * 7919) & 65535];
    // value noise over the tile: x, y in pixels; cx, cy whole cells across it (so it always wraps)
    const noise = (x, y, cx, cy = cx) => {
      const fx = (x / px) * cx, fy = (y / px) * cy;
      const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return mix(mix(lat(ix, iy, cx, cy), lat(ix + 1, iy, cx, cy), sx), mix(lat(ix, iy + 1, cx, cy), lat(ix + 1, iy + 1, cx, cy), sx), sy);
    };
    // octaves of it, each with twice the cells
    const fbm = (x, y, cx, cy, oct = 3) => {
      let a = 0, w = 0.5, t = 0;
      for (let o = 0; o < oct; o++) { a += noise(x, y, cx << o, cy << o) * w; t += w; w *= 0.5; }
      return a / t;
    };
    const buf = new Float32Array(px * px * 3);
    const set = (x, y, v) => { const i = ((y | 0) * px + (x | 0)) * 3; if (typeof v === 'number') buf[i] = buf[i + 1] = buf[i + 2] = v; else { buf[i] = v[0]; buf[i + 1] = v[1]; buf[i + 2] = v[2]; } };
    const get = (x, y) => { const i = ((y | 0) * px + (x | 0)) * 3; return [buf[i], buf[i + 1], buf[i + 2]]; };
    return { px, size, rng, noise, fbm, set, get, buf };
  }
  FM.makeP = makeP;
  const cache = new Map();
  // the two maps' pixels (RGBA bytes, px square): pure, so a worker can make them (js/furnish-worker.js)
  FM.pixels = function (id) {
    const M = FM.lib[id], px = M.px;
    if (M.draw) { const n = M.npx || 4, normal = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) normal.set([128, 128, 255, 255], i * 4); return { px, npx: n, color: new Uint8ClampedArray(M.draw()), normal }; } // (a printed sheet: drawn whole, flat)
    const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
    const bytes = (P, srgb) => {
      const d = new Uint8ClampedArray(px * px * 4);
      for (let i = 0; i < px * px; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(clamp(srgb ? Math.pow(P.buf[i * 3 + c], 1 / 2.2) : P.buf[i * 3 + c]) * 255); d[i * 4 + 3] = 255; }
      return d;
    };
    const Pc = makeP(px, M.size, seed);
    M.paint(Pc);
    const Pr = makeP(px, M.size, seed);
    M.relief(Pr);
    // normals: strength scaled to the tile's pixels per meter, so a relief reads the same at any size
    const K = (M.finish.normal || 0) * 6, N = makeP(px, M.size, 1);
    const h = (x, y) => Pr.buf[((((y + px) % px) * px) + ((x + px) % px)) * 3];
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
      const dx = h(x + 1, y - 1) + 2 * h(x + 1, y) + h(x + 1, y + 1) - h(x - 1, y - 1) - 2 * h(x - 1, y) - h(x - 1, y + 1);
      const dy = h(x - 1, y + 1) + 2 * h(x, y + 1) + h(x + 1, y + 1) - h(x - 1, y - 1) - 2 * h(x, y - 1) - h(x + 1, y - 1);
      const nx = (-dx * K) / 4, ny = (dy * K) / 4, l = Math.hypot(nx, ny, 1);
      N.set(x, y, [nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, 1 / l * 0.5 + 0.5]);
    }
    return { px, color: bytes(Pc, true), normal: bytes(N, false) };
  };
  // The material's colour and normal maps as canvases (cached). The normal map is the relief's
  // Sobel slope, as view3d's sheetNormal. FM.prime: the same from pixels made elsewhere.
  const toCanvas = (px, d) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    cv.getContext('2d').putImageData(new ImageData(d, px, px), 0, 0);
    return cv;
  };
  FM.prime = (id, pix) => { if (!cache.has(id)) cache.set(id, { color: toCanvas(pix.px, pix.color), normal: toCanvas(pix.npx || pix.px, pix.normal) }); };
  FM.has = (id) => cache.has(id);
  FM.canvases = function (id) {
    if (cache.has(id)) return cache.get(id);
    FM.prime(id, FM.pixels(id));
    return cache.get(id);
  };
})();
