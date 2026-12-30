// Tree forms: what a tree looks like beyond the close-up radius. Every species has a form (a palm, a weeping dome, a flat
// umbrella, a vase, a spire...), and each form is built twice: for the middle distance, out of clumps of leaves with ragged
// edges, and for far away, a few triangles filling the same outline. Shapes only: view3d.js places them (rebuildTrees).
//   MB.treeForms.of(species, shrub)     the name of its form
//   MB.treeForms.fit(species, shrub, {trunkH, crownH, crownW}, most)   those three set to the real tree's proportions; the crown
//                                       never wider than `most`, the tree never taller than it was, so where trees may stand
//                                       (V3.crownRadius, V3.treeTop) does not change
//   MB.treeForms.build(THREE)           {form: geometry, 'far-' + form: geometry}, each in a box 1 wide and 1 high on y = 0
(function () {
  const MB = (window.MB = window.MB || {}), F = (MB.treeForms = {});
  // species: height and spread of a grown one in meters, its form, and how much of its height is bare trunk
  const REAL = (F.REAL = {
    maple: [18, 13, 'round', 0.18], oak: [20, 18, 'broad', 0.18], birch: [15, 8, 'airy', 0.22], 'pitch-pine': [15, 9, 'openpine', 0.35], elm: [22, 18, 'vase', 0.3], 'honey-locust': [16, 13, 'vase', 0.25], cottonwood: [26, 20, 'broad', 0.22], apple: [5, 5, 'round', 0.25],
    'douglas-fir': [35, 10, 'spire', 0.12], cedar: [30, 9, 'spire', 0.06], 'balsam-fir': [18, 6, 'spire', 0.04], palm: [15, 7, 'palm', 0.78], 'live-oak': [15, 24, 'spread', 0.16], magnolia: [18, 11, 'cone', 0.06], mesquite: [7, 9, 'spread', 0.2], 'palo-verde': [8, 8, 'vase', 0.18],
    'london-plane': [24, 19, 'broad', 0.24], 'pin-oak': [20, 12, 'cone', 0.14], ginkgo: [18, 9, 'oval', 0.2], linden: [18, 11, 'oval', 0.15], 'callery-pear': [12, 8, 'oval', 0.15],
    'lodgepole-pine': [24, 5, 'spire', 0.5], 'engelmann-spruce': [30, 7, 'spire', 0.06], 'blue-spruce': [20, 7, 'spire', 0.03], 'subalpine-fir': [22, 4, 'spire', 0.03], 'quaking-aspen': [14, 6, 'airy', 0.4], 'narrowleaf-cottonwood': [15, 8, 'oval', 0.22],
    'norway-maple': [15, 13, 'round', 0.18], 'saucer-magnolia': [7, 7, 'round', 0.14], ailanthus: [18, 12, 'umbrella', 0.4], zelkova: [18, 15, 'vase', 0.25], 'willow-oak': [22, 14, 'oval', 0.2], 'yoshino-cherry': [10, 12, 'spread', 0.2], 'crape-myrtle': [6, 5, 'vase', 0.3],
    'green-ash': [18, 12, 'oval', 0.22], 'silver-maple': [23, 17, 'vase', 0.18], hackberry: [18, 15, 'round', 0.22], 'bur-oak': [23, 23, 'broad', 0.18], 'bald-cypress': [28, 9, 'spire', 0.15], banana: [5, 4, 'banana', 0.35],
    'fan-palm': [20, 5, 'fanpalm', 0.82], 'queen-palm': [12, 7, 'palm', 0.7], 'coconut-palm': [18, 9.5, 'palm', 0.76], jacaranda: [12, 13, 'umbrella', 0.32], monkeypod: [16, 26, 'umbrella', 0.32], eucalyptus: [32, 14, 'open', 0.4], 'monterey-cypress': [16, 17, 'umbrella', 0.3], ficus: [15, 15, 'round', 0.18], plumeria: [6, 6, 'umbrella', 0.35],
    'brisbane-box': [13, 8, 'oval', 0.18], 'victorian-box': [8, 7, 'round', 0.2], 'nz-christmas-tree': [9, 10, 'broad', 0.14], 'red-flowering-gum': [9, 8, 'round', 0.22], hanamizuki: [7, 6, 'round', 0.22], 'trident-maple': [11, 8, 'oval', 0.2], 'japanese-black-pine': [8, 7, 'openpine', 0.2], 'japanese-maple': [6, 7, 'spread', 0.18], camphor: [20, 20, 'broad', 0.15],
    deigo: [11, 13, 'umbrella', 0.28], 'tropical-almond': [15, 15, 'umbrella', 0.25], gajumaru: [13, 20, 'spread', 0.16], 'ryukyu-pine': [15, 14, 'umbrella', 0.45], cycad: [2.5, 2.8, 'palm', 0.4], fukugi: [12, 5, 'column', 0.06], pandanus: [6, 6, 'pandanus', 0.3],
    'weeping-cherry': [9, 10, 'weeping', 0.05], 'weeping-willow': [14, 13, 'weeping', 0.03], sugi: [32, 6, 'spire', 0.3], hinoki: [26, 7, 'spire', 0.25], bamboo: [14, 5, 'bamboo', 0.3], persimmon: [8, 7, 'round', 0.2], 'konara-oak': [17, 13, 'round', 0.22], 'japanese-red-pine': [20, 11, 'openpine', 0.5], 'japanese-larch': [25, 8, 'spire', 0.2], 'sakhalin-fir': [24, 7, 'spire', 0.05], redwood: [70, 15, 'redwood', 0.34], 'loblolly-pine': [28, 11, 'openpine', 0.56], saguaro: [11, 4, 'saguaro', 0.01], 'joshua-tree': [9, 7.5, 'joshua', 0.24], beech: [23, 17, 'broad', 0.22],
  });
  // The bushes: height and spread in meters, form, and for one in bloom its flowers' color (linear) and how much of it they cover.
  // `green`: its own color is its flowers', so its leaves are drawn in LEAF.
  const LEAF = (F.LEAF = [0.06, 0.16, 0.04]), SHRUB = (F.SHRUB = {
    boxwood: [1.1, 1.2, 'clipped'], 'tea-bush': [0.9, 1.4, 'clipped'], rhododendron: [2.2, 2.6, 'mound', [0.75, 0.16, 0.36], 0.22], 'mountain-laurel': [2.2, 2.6, 'mound', [0.95, 0.62, 0.72], 0.2],
    hibiscus: [1.8, 1.8, 'mound', [0.78, 0.1, 0.12], 0.12], hydrangea: [1.3, 1.5, 'mound', [0.42, 0.55, 1.05], 0.4, 'green'], rose: [1.1, 1.2, 'mound', [0.9, 0.13, 0.24], 0.16, 'green'], bougainvillea: [2.4, 2.8, 'mound', [0.75, 0.08, 0.3], 0.5, 'green'],
    forsythia: [2.1, 2.5, 'fountain', [0.95, 0.62, 0.03], 0.85, 'green'], willow: [2.8, 2.8, 'fountain'], fern: [0.9, 1.4, 'fern'], bramble: [1.3, 2.8, 'thicket'], huckleberry: [1, 1.4, 'thicket'], blueberry: [0.75, 0.9, 'thicket'],
    sagebrush: [1, 1.3, 'sage'], creosote: [1.8, 2.1, 'airy'], palmetto: [1.4, 2.1, 'palmetto'],
  });
  const shrubForm = (species) => { const r = SHRUB[species]; return !r ? 'shrub' : 'sh-' + r[2] + (r[3] ? '-' + species : ''); };
  F.of = (species, shrub) => (shrub ? shrubForm(species) : REAL[species] ? REAL[species][2] : 'round');
  // A few grow every which way, so theirs come in three shapes, picked by where the tree stands (hv, 0..1): 'saguaro0'...
  const MANY = { saguaro: 3, joshua: 3 };
  F.pick = (species, hv) => (REAL[species] && MANY[REAL[species][2]] ? Math.floor(hv * 2.9999) : -1);
  F.shape = (species, shrub, hv) => { const f = F.of(species, shrub); return !shrub && MANY[f] ? f + F.pick(species, hv) : f; };
  // Their frames, in the box of the crown: a saguaro's column and arms ({pts, r}), a Joshua tree's forks and the tips its leaves
  // stand on. The middle distance, the far one and the close-up all grow on these.
  F.frame = {
    saguaro: [[[0.4, 0.34, 0.46, 0.86], [3.3, 0.45, 0.42, 0.72]], [[1.2, 0.5, 0.4, 0.74]], [[0.2, 0.3, 0.46, 0.7], [2.2, 0.42, 0.44, 0.9], [4.2, 0.52, 0.4, 0.78], [5.3, 0.36, 0.36, 0.56]]].map((arms) => [{ r: 0.115, pts: [[0, -0.02, 0], [0, 0.35, 0], [0, 0.75, 0], [0, 0.97, 0]] },
      ...arms.map(([a, y, o, top]) => { const c = Math.cos(a), s = Math.sin(a), q = o - 0.07; return { r: 0.075, pts: [[0, y, 0], [c * q * 0.72, y + 0.015, s * q * 0.72], [c * q, y + 0.07, s * q], [c * q, (y + 0.07 + top) / 2, s * q], [c * q, top, s * q]] }; })]),
    joshua: [11, 29, 47].map((seed) => {
      let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, limbs = [], tips = []; for (let i = 0; i < 8; i++) rnd();
      const grow = (p, d, len, r, left) => { const q = p.map((e, i) => e + d[i] * len), h = Math.hypot(q[0], q[2]); if (h > 0.38) q[0] *= 0.38 / h, q[2] *= 0.38 / h; q[1] = Math.min(0.88, q[1]); limbs.push({ a: p, b: q, r }); if (!left) return tips.push(q); const n = left === 2 ? 3 : 2, a0 = rnd() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.28 + rnd() * 0.7, t = 0.55 + 0.35 * rnd(); grow(q, [Math.cos(a) * t, 0.55 + 0.35 * rnd(), Math.sin(a) * t], len * (0.72 + 0.25 * rnd()), r * 0.8, left - 1); } };
      grow([0, 0, 0], [0.05, 1, 0], 0.2 + 0.06 * rnd(), 0.055, 2); const hi = Math.max(...tips.map((t) => t[1])), up = 0.88 / hi; for (const l of limbs) l.a = [l.a[0], l.a[1] * up, l.a[2]], l.b = [l.b[0], l.b[1] * up, l.b[2]]; return { limbs, tips: tips.map((t) => [t[0], t[1] * up, t[2]]) };
    }),
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  F.fit = (species, shrub, s, most) => {
    // (a bush stands on the ground, no trunk; as wide and no higher than the room it had)
    const b = shrub && SHRUB[species];
    if (b) { const T0 = s.trunkH + s.crownH, W = s.crownW * clamp(b[1] / MB.trees.species(species).crown, 0.9, 1.12); return { trunkH: 0, crownH: Math.min(T0, ((W * b[0]) / b[1]) * clamp(T0 / s.crownW / 0.95, 0.9, 1.12)), crownW: W }; }
    const r = REAL[species];
    if (shrub || !r) return s;
    // (a fir may be half as wide again: `most` gives it hardly a sixth of its height, and up close it was always drawn wider still)
    const T0 = s.trunkH + s.crownH, want = r[1] / r[0], W = clamp(want * T0, s.crownW * 0.85, Math.max(s.crownW, most) * (r[2] === 'spire' ? 1.5 : 1)), T = clamp(W / want, T0 * (r[2] === 'spread' ? 0.7 : 0.94), T0);
    // (no lower than a head over the sidewalk, unless the old crown hung lower still; a needle tree's or a willow's may sweep the ground)
    const low = r[2] === 'spire' || r[2] === 'weeping' ? 0 : Math.min(s.trunkH, 2.3), trunkH = Math.max(r[3] * T, low);
    return { trunkH, crownH: T - trunkH, crownW: W };
  };

  // Half the crown's width at each height of it (0 its foot, 1 its top), as a share of the widest
  const arc = (v, at, up) => Math.sqrt(Math.max(0, 1 - ((v - at) / (up || 1 - at)) ** 2));
  const OUTLINE = {
    round: (v) => arc(v, 0.5), broad: (v) => (v < 0.45 ? arc(v, 0.45, 0.47) ** 0.7 : arc(v, 0.45) ** 0.85), oval: (v) => (v < 0.42 ? arc(v, 0.42, 0.43) ** 0.8 : arc(v, 0.42)), airy: (v) => (v < 0.42 ? arc(v, 0.42, 0.45) : arc(v, 0.42)), open: (v) => (v < 0.6 ? 0.45 + 0.55 * (v / 0.6) : arc(v, 0.6)),
    spread: (v) => (v < 0.45 ? arc(v, 0.45, 0.47) ** 0.8 : arc(v, 0.45) ** 0.9), vase: (v) => (v < 0.65 ? 0.25 + 0.75 * (v / 0.65) ** 0.9 : arc(v, 0.65)), cone: (v) => Math.min(1, 0.35 + v * 7) * (1 - v) ** 0.8, umbrella: (v) => (v < 0.45 ? 0.12 + 0.88 * (v / 0.45) ** 1.4 : arc(v, 0.45) ** 0.8),
    column: (v) => Math.min(1, v * 6 + 0.45) * (1 - v ** 5) ** 0.6, weeping: (v) => (v < 0.6 ? 0.96 : arc(v, 0.6)), openpine: (v) => Math.min(1, 0.45 + v * 1.6) * (1 - v ** 3) ** 0.6, bamboo: (v) => Math.min(1, 0.3 + v * 1.4) * (1 - v ** 4) ** 0.6, shrub: (v) => Math.min(1, 0.75 + v) * arc(v, 0.3, 0.71), spire: (v) => 1 - v, redwood: (v) => Math.min(1, 0.55 + v * 2.2) * (1 - v) ** 0.62,
  };
  // clumps of leaves: how many, how wide and how high each is, how many loose sprays stick out of the edge, and a solid heart
  const CLUMPS = {
    round: [10, 0.23, 0.22, 18, 0.34], broad: [12, 0.21, 0.22, 20, 0.36], oval: [10, 0.27, 0.17, 16, 0.31], airy: [13, 0.27, 0.14, 20, 0.22], open: [12, 0.27, 0.13, 18, 0.2], spread: [12, 0.19, 0.23, 18, 0.33], vase: [11, 0.21, 0.19, 18, 0.28], cone: [11, 0.22, 0.17, 16, 0.27],
    umbrella: [11, 0.19, 0.21, 16, 0], column: [9, 0.34, 0.15, 16, 0.34], openpine: [9, 0.25, 0.11, 18, 0.14], bamboo: [11, 0.24, 0.11, 24, 0.17], shrub: [6, 0.25, 0.28, 8, 0.32], redwood: [15, 0.27, 0.075, 22, 0.24],
  };

  // (F.layout: where each form's clumps of leaves sit in its box, for the close-up trees that grow on them: tree-close.js)
  F.layout = null;
  F.build = (THREE) => {
    F.layout = {};
    const out = {}, TAU = Math.PI * 2, GOLD = 2.39996;
    const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // A shape being put together: corners, the soft light each takes, and its shade. Lighter to the top, darker underneath;
    // every corner a little warmer or cooler, so no crown is one flat green.
    const shape = (seed) => {
      const pos = [], nrm = [], col = [], at = [], rnd = seeded(seed);
      const jit = (p, k) => { const h = Math.sin(p[0] * 127.1 + p[1] * 311.7 + p[2] * 74.7 + k * 19.19) * 43758.5453; return h - Math.floor(h); };
      // tri: `light` gives the direction a corner faces; 0.3 of the triangle's own is mixed in, so the clumps read
      const tri = (a, b, c, light, tint, two) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const fl = Math.hypot(...f) || 1; f = f.map((e) => (e / fl) * (two ? 0 : 0.3));
        for (const w of two ? [[a, b, c], [a, c, b]] : [[a, b, c]]) for (const p of w) {
          const l = light(p), ll = Math.hypot(...l) || 1, n = l.map((e, i) => (e / ll) * 0.75 + f[i]), nl = Math.hypot(...n) || 1;
          pos.push(...p); nrm.push(n[0] / nl, n[1] / nl, n[2] / nl);
          const t = Array.isArray(tint) ? tint : [tint, tint, tint], g = (0.62 + 0.5 * clamp(p[1], 0, 1)) * (0.88 + 0.24 * jit(p, 71)), w2 = jit(p, 37) - 0.5;
          col.push(t[0] * g * (1 + w2 * 0.22), t[1] * g, t[2] * g * (1 - w2 * 0.3));
        }
      };
      // set to its box (the widest corner at 0.5, the top at 1), so that a crown is never drawn wider than the tree is given
      const done = (foot, asIs) => {
        let R = 0, lo = Infinity, hi = -Infinity; for (let i = 0; i < pos.length; i += 3) { R = Math.max(R, Math.hypot(pos[i], pos[i + 2])); lo = Math.min(lo, pos[i + 1]); hi = Math.max(hi, pos[i + 1]); }
        if (asIs) lo = 0, hi = 1, R = 0.5; // (built in its box already)
        if (foot != null) lo = foot; for (let i = 0; i < pos.length; i += 3) { pos[i] *= 0.5 / R; pos[i + 2] *= 0.5 / R; pos[i + 1] = (pos[i + 1] - lo) / (hi - lo); }
        for (const q of at) q.c = [(q.c[0] * 0.5) / R, (q.c[1] - lo) / (hi - lo), (q.c[2] * 0.5) / R], q.rx *= 0.5 / R, q.ry /= hi - lo;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); return g;
      };
      return { tri, done, rnd, jit, at };
    };
    const ICO = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().getAttribute('position');
    const crownLight = (p) => [p[0] * 1.6, p[1] - 0.35, p[2] * 1.6];
    // one clump: twenty uneven triangles, less those turned to the middle of the tree
    const clump = (S, c, rx, ry, k, tint, heart) => {
      S.at.push({ c, rx, ry, heart });
      const pts = []; for (let i = 0; i < 60; i++) { const d = [ICO.getX(i), ICO.getY(i), ICO.getZ(i)], j = 0.78 + 0.44 * S.jit(d, k); pts.push([c[0] + d[0] * rx * j, c[1] + d[1] * ry * j, c[2] + d[2] * rx * j]); }
      const l = (p) => { const a = crownLight(p); return [a[0] + ((p[0] - c[0]) / rx) * 0.5, a[1] + ((p[1] - c[1]) / ry) * 0.5, a[2] + ((p[2] - c[2]) / rx) * 0.5]; }, cr = Math.hypot(c[0], c[2]);
      for (let i = 0; i < 60; i += 3) { const m = [0, 1, 2].map((q) => (pts[i][q] + pts[i + 1][q] + pts[i + 2][q]) / 3 - c[q]); if (cr > 0.12 && (m[0] * c[0] + m[2] * c[2]) / (cr * rx) < -0.55) continue; S.tri(pts[i], pts[i + 1], pts[i + 2], l, Array.isArray(tint) ? tint : tint * (0.94 + 0.12 * S.jit(c, k))); }
    };
    // a loose spray at the edge of the crown, seen from both sides
    const spray = (S, p, d, len, wide) => {
      const a = Math.atan2(d[2], d[0]) + Math.PI / 2, t = (S.rnd() - 0.5) * 1.6, w = [Math.cos(a) * wide, t * wide, Math.sin(a) * wide], b = p.map((e, i) => e - d[i] * len * 0.6);
      S.tri([b[0] - w[0], b[1] - w[1], b[2] - w[2]], [b[0] + w[0], b[1] + w[1], b[2] + w[2]], p.map((e, i) => e + d[i] * len), crownLight, 0.92 + 0.2 * S.rnd(), true);
    };
    // a limb under an open crown, dark (its color goes over the leaves' own)
    const LIMB = [0.75, 0.42, 0.55], limb = (S, a, b, r) => { for (let i = 0; i < 3; i++) { const q = (i / 3) * TAU, e = ((i + 1) / 3) * TAU, A = [a[0] + Math.cos(q) * r, a[1], a[2] + Math.sin(q) * r], B = [a[0] + Math.cos(e) * r, a[1], a[2] + Math.sin(e) * r]; S.tri(B, A, b, (p) => [p[0] - a[0], 0.2, p[2] - a[2]], LIMB); } };
    // a frond or a hanging strand: a strip bent over through the points, narrowing to its tip
    const strip = (S, pts, wide, side, tint, light) => { for (let i = 0; i + 1 < pts.length; i++) { const w = (j) => wide * (j === pts.length - 1 ? 0 : j === 0 ? 0.55 : 1 - (j / pts.length) * 0.35), e = (j, s) => [pts[j][0] + side[0] * w(j) * s, pts[j][1], pts[j][2] + side[2] * w(j) * s]; S.tri(e(i, -1), e(i, 1), e(i + 1, 1), light, tint, true); if (w(i + 1)) S.tri(e(i, -1), e(i + 1, 1), e(i + 1, -1), light, tint, true); } };
    const fronds = (S, o) => { for (let i = 0; i < o.n; i++) { const a = i * GOLD + S.rnd() * 0.3, ca = Math.cos(a), sa = Math.sin(a), up = o.up * (0.75 + 0.5 * ((i * 0.618) % 1)), R = 0.5 * (0.86 + 0.14 * S.rnd()), at = o.at || [0, 0, 0], k = o.size || 1;
      const pts = o.path.map(([r, y]) => [at[0] + ca * r * R * k, at[1] + (o.y0 + y * (y > 0 ? up : o.drop)) * k, at[2] + sa * r * R * k]); strip(S, pts, o.wide * k, [-sa, 0, ca], 0.8 + 0.2 * S.rnd(), (p) => [p[0] * 0.8, 0.75, p[2] * 0.8]); } };

    for (const f in CLUMPS) {
      const [n, rx, ry, sprays, heart] = CLUMPS[f], P = OUTLINE[f], S = shape(101 + f.length * 37 + f.charCodeAt(0)), at = [];
      if (heart) clump(S, [0, f === 'cone' ? 0.36 : f === 'vase' ? 0.6 : 0.5, 0], heart, f === 'column' || f === 'cone' || f === 'oval' ? 0.42 : 0.34, 3, 0.9, true);
      for (let i = 0; i < n; i++) {
        // (spread over the crown's skin from its foot to its top, each a turn on from the last)
        const t = (i + 0.5) / n, v = f === 'umbrella' ? 0.42 + 0.42 * t : clamp(t, ry * 0.8, 1 - ry * 0.85), a = i * GOLD + 0.5, big = f === 'cone' || f === 'redwood' ? 1.25 - 0.6 * t : 0.9 + 0.25 * S.rnd(), r = Math.max(0, P(v) * 0.5 - rx * big * 0.8) * (i === n - 1 && f !== 'umbrella' ? 0.3 : 1), c = [Math.cos(a) * r, v, Math.sin(a) * r];
        clump(S, c, rx * big, ry * big, i * 7 + 5, 0.95 + 0.1 * S.rnd()); at.push(c);
      }
      if (['umbrella', 'openpine', 'open', 'airy', 'vase'].includes(f)) for (let i = 0; i < at.length; i += 2) if (at[i][1] < 0.85) limb(S, [0, 0, 0], at[i], f === 'umbrella' ? 0.035 : 0.025);
      for (let i = 0; i < sprays; i++) { const v = 0.06 + 0.9 * ((i + 0.5) / sprays), a = i * GOLD * 1.7 + 1.1, r = P(v) * 0.5 * 0.93, y = f === 'bamboo' ? -0.5 : (v - 0.45) * 1.3, l = Math.hypot(1, y), d = [Math.cos(a) / l, y / l, Math.sin(a) / l]; spray(S, [Math.cos(a) * r, v, Math.sin(a) * r], d, f === 'bamboo' ? 0.11 : 0.07, 0.065); }
      F.layout[f] = { clumps: S.at }; out[f] = S.done(f === 'umbrella' || f === 'vase' ? 0 : null);
    }
    { // a needle tree: whorls of branches, each a skirt with a jagged rim hanging lower at the tips
      const S = shape(977), tiers = 6, m = 7;
      for (let i = 0; i < tiers; i++) {
        const v = i / tiers, r = 0.5 * (1 - v) ** 0.92 * (i % 2 ? 0.9 : 1), y0 = v * 0.97 + 0.03, top = Math.min(1, y0 + 0.3 - v * 0.06), rim = [];
        for (let j = 0; j < m * 2; j++) { const a = (j / (m * 2)) * TAU + i * 0.9, tip = j % 2 === 0, q = r * (tip ? 0.86 + 0.14 * S.rnd() : 0.6); rim.push([Math.cos(a) * q, y0 + (tip ? -0.03 : 0.045) + 0.02 * S.rnd(), Math.sin(a) * q]); }
        for (let j = 0; j < rim.length; j++) S.tri(rim[(j + 1) % rim.length], rim[j], [0, i === tiers - 1 ? 1 : top, 0], (p) => (Math.hypot(p[0], p[2]) < 0.01 ? [0, 1, 0] : [p[0], 0.28 * Math.hypot(p[0], p[2]), p[2]]), 0.86 + 0.05 * i);
      }
      out.spire = S.done();
    }
    { // a willow: a dome of leaves with strands hanging from its rim nearly to the ground
      const S = shape(431); F.layout.weeping = { clumps: S.at }; clump(S, [0, 0.66, 0], 0.34, 0.26, 3, 0.95, true);
      for (let i = 0; i < 7; i++) { const a = i * GOLD, r = i === 6 ? 0 : 0.27; clump(S, [Math.cos(a) * r, i === 6 ? 0.85 : 0.68 + 0.08 * S.rnd(), Math.sin(a) * r], 0.2, 0.15, i * 5 + 2, 1); }
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + S.rnd() * 0.2, r = i % 3 === 0 ? 0.33 : 0.46, y = 0.74 - S.rnd() * 0.08, low = i % 3 === 0 ? 0.18 : 0.3 * S.rnd(), c = Math.cos(a), s = Math.sin(a); strip(S, [[c * r * 0.86, y, s * r * 0.86], [c * r * 1.03, (y + low) * 0.52, s * r * 1.03], [c * r, low, s * r]], 0.075, [-s, 0, c], 0.88 + 0.2 * S.rnd(), (p) => [p[0], 0.12, p[2]]); }
      out.weeping = S.done(0);
    }
    const PALM = { n: 11, y0: 0.38, up: 0.55, drop: 0.38, wide: 0.11, path: [[0, 0], [0.42, 0.9], [0.8, 0.6], [1, -0.4]] };
    { const S = shape(211); fronds(S, PALM); out.palm = S.done(); }
    { // a fan palm: a ball of stiff fans over a skirt of dead ones
      const S = shape(307), DRY = [2.3, 1.15, 1.3]; clump(S, [0, 0.62, 0], 0.27, 0.24, 9, 0.85);
      for (let i = 0; i < 15; i++) { const v = 1 - ((i + 0.5) / 15) * 1.25, a = i * GOLD, h = Math.sqrt(1 - v * v), d = [Math.cos(a) * h, v, Math.sin(a) * h], s = [-Math.sin(a), 0, Math.cos(a)], P = (k, w) => [d[0] * k * 0.5 + s[0] * w, 0.62 + d[1] * k * 0.38, d[2] * k * 0.5 + s[2] * w]; const l = (p) => [p[0], p[1] - 0.4, p[2]], tn = 0.9 + 0.2 * S.rnd();
        S.tri(P(0.3, 0), P(0.8, 0.16), P(1, 0.04), l, tn, true); S.tri(P(0.3, 0), P(1, -0.04), P(0.8, -0.16), l, tn, true); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = ((i + 1) / 6) * TAU, r = 0.17; S.tri([Math.cos(b) * r, 0.02 + 0.06 * (i % 2), Math.sin(b) * r], [Math.cos(a) * r, 0.02 + 0.06 * ((i + 1) % 2), Math.sin(a) * r], [0, 0.66, 0], (p) => [p[0], 0.1, p[2]], DRY); }
      out.fanpalm = S.done();
    }
    { const S = shape(557); fronds(S, { n: 9, y0: 0.05, up: 0.95, drop: 0.3, wide: 0.12, path: [[0, 0], [0.3, 0.72], [0.72, 0.8], [1, 0.3]] }); out.banana = S.done(0); }
    { // a pandanus: a few bare arms, each ending in a rosette of long blades
      const S = shape(613); for (let i = 0; i < 4; i++) { const a = i * GOLD, r = i === 3 ? 0.03 : 0.22, at = [Math.cos(a) * r, i === 3 ? 0.62 : 0.3 + 0.12 * i, Math.sin(a) * r]; limb(S, [0, 0, 0], [at[0], at[1] + 0.05, at[2]], 0.05); fronds(S, { n: 7, at, size: 0.6, y0: 0, up: 0.6, drop: 0.35, wide: 0.075, path: [[0, 0], [0.55, 0.75], [1, -0.4]] }); }
      out.pandanus = S.done(0);
    }

    // ---- far away: rings of five round the same outline, closed at the foot and the top --------------------------------
    const RINGS = { round: [0.12, 0.5, 0.86], broad: [0.1, 0.45, 0.86], oval: [0.1, 0.42, 0.82], airy: [0.12, 0.42, 0.82], open: [0.15, 0.6, 0.88], spread: [0.12, 0.45, 0.84], vase: [0.04, 0.62, 0.9], cone: [0.05, 0.14, 0.6], umbrella: [0.2, 0.5, 0.86], column: [0.06, 0.4, 0.86], openpine: [0.08, 0.5, 0.86], bamboo: [0.08, 0.5, 0.86], shrub: [0.05, 0.35, 0.78], redwood: [0.04, 0.25, 0.68] };
    const lathe = (S, rings, foot, top, light) => {
      const m = 5, R = rings.map(([y, r], i) => Array.from({ length: m }, (_, j) => { const a = ((j + (i % 2) / 2) / m) * TAU, q = r * (0.92 + 0.16 * S.rnd()); return [Math.cos(a) * q, y + (S.rnd() - 0.5) * 0.06, Math.sin(a) * q]; })), L = light || crownLight;
      for (let i = 0; i < R.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m; if (i === 0 && foot != null) S.tri([0, foot, 0], R[0][j], R[0][k], L, 1); if (i === R.length - 1) S.tri(R[i][k], R[i][j], [0, top, 0], L, 1); else { const o = i % 2 ? [R[i + 1][j], R[i + 1][k]] : [R[i + 1][j], R[i + 1][k]]; if (i % 2 === 0) { S.tri(R[i][k], R[i][j], o[0], L, 1); S.tri(o[0], o[1], R[i][k], L, 1); } else { S.tri(R[i][k], R[i][j], o[1], L, 1); S.tri(R[i][j], o[0], o[1], L, 1); } } }
    };
    for (const f in RINGS) { const S = shape(700 + f.length); lathe(S, RINGS[f].map((v) => [v, OUTLINE[f](v) * 0.5]), 0, 1); out['far-' + f] = S.done(f === 'umbrella' ? 0 : null); }
    // a saguaro: a column and its arms, ribbed close up only
    const pipe = (S, pts, r, m, tint) => { const ring = pts.map((p, i) => Array.from({ length: m }, (_, j) => { const a = (j / m) * TAU, A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], up = B[1] - A[1], sd = Math.hypot(B[0] - A[0], B[2] - A[2]), flat = sd > up, h = Math.atan2(B[2] - A[2], B[0] - A[0]); return flat ? [p[0] - Math.sin(h) * Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.36, p[2] + Math.cos(h) * Math.cos(a) * r] : [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r]; })), L = (c) => (p) => [p[0] - c[0], 0.15, p[2] - c[2]];
      for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, l = L(pts[i]); S.tri(ring[i][j], ring[i + 1][j], ring[i + 1][k], l, tint); S.tri(ring[i][j], ring[i + 1][k], ring[i][k], l, tint); }
      const e = pts[pts.length - 1], t = [e[0], Math.min(1, e[1] + 0.03), e[2]], q = ring[ring.length - 1]; for (let j = 0; j < m; j++) S.tri(q[(j + 1) % m], q[j], t, L(e), tint * 1.05); };
    F.frame.saguaro.forEach((fr, i) => { let S = shape(900 + i); fr.forEach((p) => pipe(S, p.pts, p.r, 6, 1)); out['saguaro' + i] = S.done(null, true); S = shape(910 + i); fr.forEach((p, j) => pipe(S, j ? [p.pts[0], p.pts[2], p.pts[4]] : [p.pts[0], p.pts[3]], p.r, 3, 1)); out['far-saguaro' + i] = S.done(null, true); });
    // a Joshua tree: thick forking arms, a ball of spikes on the end of each
    F.frame.joshua.forEach((fr, i) => { let S = shape(930 + i); for (const l of fr.limbs) { const d = [0, 1, 2].map((q) => l.b[q] + (l.b[q] - l.a[q]) * 0.6); limb(S, l.a, d, l.r * 0.9); }
      fr.tips.forEach((t, j) => { clump(S, t, 0.1, 0.1, j, 0.85); for (let k = 0; k < 7; k++) { const v = 0.95 - k * 0.2, a = k * GOLD + j, h = Math.sqrt(Math.max(0, 1 - v * v)); spray(S, t.map((e, q) => e + [Math.cos(a) * h, v, Math.sin(a) * h][q] * 0.09), [Math.cos(a) * h, v, Math.sin(a) * h], 0.075, 0.035); } }); out['joshua' + i] = S.done(null, true);
      S = shape(940 + i); limb(S, [0, 0, 0], [0, 0.6, 0], 0.05); fr.tips.filter((_, j) => j % 2 === 0).forEach((t) => { const r = 0.12, P = [0, 1, 2, 3].map((k) => [t[0] + Math.cos(k * 1.571) * r, t[1], t[2] + Math.sin(k * 1.571) * r]), T = [t[0], Math.min(1, t[1] + 0.11), t[2]], B = [t[0], t[1] - 0.11, t[2]]; for (let k = 0; k < 4; k++) { S.tri(P[(k + 1) % 4], P[k], T, crownLight, 0.95); S.tri(P[k], P[(k + 1) % 4], B, crownLight, 0.8); } }); out['far-joshua' + i] = S.done(null, true); });
    { const S = shape(801); lathe(S, [[0.03, 0.46], [0.42, 0.29]], null, 1, (p) => [p[0], 0.13, p[2]]); out['far-spire'] = S.done(); }
    { const S = shape(803); lathe(S, [[0.08, 0.45], [0.6, 0.48], [0.88, 0.3]], null, 1); out['far-weeping'] = S.done(0); }
    { const S = shape(811); fronds(S, { ...PALM, n: 7, wide: 0.17, path: [[0, 0], [0.6, 0.9], [1, -0.4]] }); out['far-palm'] = S.done(); }
    { const S = shape(821); lathe(S, [[0.12, 0.2], [0.6, 0.5]], 0, 1); out['far-fanpalm'] = S.done(); }
    { const S = shape(823); fronds(S, { n: 6, y0: 0.05, up: 0.95, drop: 0.3, wide: 0.16, path: [[0, 0], [0.5, 0.85], [1, 0.3]] }); out['far-banana'] = S.done(0); }
    { const S = shape(827); fronds(S, { n: 8, y0: 0.35, up: 0.65, drop: 0.35, wide: 0.13, path: [[0, 0], [0.6, 0.7], [1, -0.3]] }); out['far-pandanus'] = S.done(0); }
    // ---- bushes: no trunk, leaves down to the ground; flowers are specks of their own color on green ---------------------
    const low = (p) => [p[0] * 1.3, p[1] * 0.9 + 0.12, p[2] * 1.3];
    const dome = (S, rings, m, tint) => { const R = rings.map(([y, r], i) => Array.from({ length: m }, (_, j) => { const a = ((j + (i % 2) / 2) / m) * TAU, q = r * (0.93 + 0.14 * S.rnd()); return [Math.cos(a) * q, y + (S.rnd() - 0.5) * 0.05 * (i ? 1 : 0), Math.sin(a) * q]; })), T = tint || (() => 1);
      for (let i = 0; i < R.length; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, e = i % 2; if (i === R.length - 1) { S.tri(R[i][k], R[i][j], [0, 1, 0], low, T()); continue; } const A = R[i], B = R[i + 1]; if (!e) { S.tri(A[k], A[j], B[j], low, T()); S.tri(A[k], B[j], B[k], low, T()); } else { S.tri(A[j], B[j], B[k], low, T()); S.tri(A[k], A[j], B[k], low, T()); } } };
    // flowers: small bright leaves lying on the skin of a mound, or strung along a wand
    const speck = (S, p, n, r, tint) => { const a = S.rnd() * TAU, u = [-n[2], 0, n[0]], ul = Math.hypot(...u) || 1, U = u.map((e) => e / ul), V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], P = (q) => p.map((e, i) => e + (U[i] * Math.cos(q) + V[i] * Math.sin(q)) * r + n[i] * 0.015); const L = () => [n[0], n[1] + 0.5, n[2]]; for (let i = 1; i < 4; i++) S.tri(P(a), P(a + i * 1.257), P(a + (i + 1) * 1.257), L, tint); };
    const mound = (S, n, rx, ry, hump) => { clump(S, [0, 0.36 * hump, 0], 0.4, 0.42 * hump, 2, 0.92, true); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, up = t > 0.55, a = i * GOLD + 0.4, y = up ? hump * (0.56 + 0.4 * (t - 0.55)) : ry * (0.7 + 0.5 * S.rnd()), r = up ? 0.36 * (1.25 - t) + 0.03 : 0.5 - rx * 0.92; clump(S, [Math.cos(a) * r, y, Math.sin(a) * r], rx * (0.9 + 0.25 * S.rnd()), ry * (0.85 + 0.2 * S.rnd()), i * 7 + 4, 0.95 + 0.1 * S.rnd()); } };
    const blend = (S, bl, k) => { const q = k * (0.7 + 0.6 * S.rnd()); return bl ? bl.map((e) => 1 + (e - 1) * Math.min(1, q)) : 0.95 + 0.1 * S.rnd(); }; // (far away the flowers and the leaves run together)
    const flowers = (S, bl, n, size) => { for (let i = 0; i < n; i++) { const v = 0.16 + 0.82 * ((i + 0.5) / n), a = i * GOLD, h = Math.sqrt(Math.max(0, 1 - ((v - 0.35) / 0.68) ** 2)), N = [Math.cos(a) * h, 0.25 + v * 0.75, Math.sin(a) * h], l = Math.hypot(...N), k = 0.8 + 0.35 * S.rnd(); speck(S, [Math.cos(a) * h * 0.48, v * 0.97, Math.sin(a) * h * 0.48], N.map((e) => e / l), size * (0.8 + 0.4 * S.rnd()), bl.map((e) => e * k)); } };
    const FORM = {
      clipped: [(S) => dome(S, [[0, 0.4], [0.22, 0.49], [0.5, 0.5], [0.76, 0.4], [0.93, 0.2]], 9), (S) => dome(S, [[0, 0.42], [0.45, 0.5], [0.85, 0.3]], 5)],
      mound: [(S, bl, share) => { mound(S, 8, 0.23, 0.26, 1); if (bl) flowers(S, bl, Math.round(20 + share * 40), 0.03 + 0.1 * share);  },
        (S, bl, share) => dome(S, [[0, 0.4], [0.35, 0.5], [0.78, 0.34]], 5, () => blend(S, bl, share * share * 1.2))],
      thicket: [(S) => { mound(S, 9, 0.21, 0.27, 0.92); for (let i = 0; i < 13; i++) { const a = i * GOLD + 0.8, c = Math.cos(a), s = Math.sin(a), y = 0.62 + 0.38 * S.rnd(), r = 0.16 + 0.12 * S.rnd(); strip(S, [[c * r * 0.6, y * 0.72, s * r * 0.6], [c * (r + 0.14), y, s * (r + 0.14)], [c * 0.5, y * 0.55, s * 0.5]], 0.05, [-s, 0, c], 0.95 + 0.25 * S.rnd(), low); } }, (S) => dome(S, [[0, 0.44], [0.3, 0.5], [0.72, 0.36]], 5)],
      sage: [(S) => { mound(S, 6, 0.24, 0.27, 0.95); for (let i = 0; i < 26; i++) { const v = 0.98 - (i / 26) * 0.75, a = i * GOLD, h = Math.sqrt(1 - v * v), d = [Math.cos(a) * h, v, Math.sin(a) * h]; spray(S, [d[0] * 0.44, 0.1 + d[1] * 0.78, d[2] * 0.44], d, 0.12, 0.05); } }, (S) => dome(S, [[0, 0.32], [0.45, 0.5], [0.84, 0.32]], 5)],
      airy: [(S) => { for (let i = 0; i < 11; i++) { const a = i * GOLD, r = i > 7 ? 0.14 : 0.38, y = i > 7 ? 0.82 : 0.5 + 0.25 * ((i * 0.618) % 1), c = [Math.cos(a) * r, y, Math.sin(a) * r]; limb(S, [0, 0, 0], c, 0.018); clump(S, c, 0.11, 0.13, i * 3 + 1, 1); clump(S, [c[0] * 0.72, y * 0.72, c[2] * 0.72], 0.07, 0.09, i * 5 + 2, 0.9); } }, (S) => dome(S, [[0, 0.09], [0.55, 0.46], [0.85, 0.32]], 5)],
      fern: [(S) => { fronds(S, { n: 12, y0: 0.02, up: 1, drop: 0.2, wide: 0.1, path: [[0, 0], [0.3, 0.68], [0.7, 0.82], [1, 0.5]] }); fronds(S, { n: 5, y0: 0.02, up: 1.1, drop: 0.2, wide: 0.08, path: [[0, 0], [0.16, 0.65], [0.42, 0.9], [0.62, 0.8]] }); }, (S) => fronds(S, { n: 9, y0: 0.02, up: 1, drop: 0.2, wide: 0.13, path: [[0, 0], [0.5, 0.85], [1, 0.45]] })],
      palmetto: [(S) => { for (let i = 0; i < 13; i++) { const a = i * GOLD, in2 = i > 8, r = in2 ? 0.12 : 0.27, y = in2 ? 0.62 : 0.28 + 0.16 * (i % 3), c = Math.cos(a), s = Math.sin(a), h = [c * r, y, s * r], out = [c * (in2 ? 0.45 : 0.6), in2 ? 0.95 : 0.8, s * (in2 ? 0.45 : 0.6)], sd = [-s, 0, c]; limb(S, [0, 0, 0], h, 0.016);
        for (let j = 0; j < 5; j++) { const P = (q, k) => h.map((e, m) => e + (out[m] * Math.cos(q) + sd[m] * Math.sin(q)) * k), q = -1.3 + j * 0.65; S.tri(h, P(q - 0.24, 0.17), P(q, 0.3), low, 0.86 + 0.24 * S.rnd(), true); S.tri(h, P(q, 0.3), P(q + 0.24, 0.17), low, 0.86 + 0.24 * S.rnd(), true); } } }, (S) => fronds(S, { n: 9, y0: 0.02, up: 1, drop: 0.2, wide: 0.17, path: [[0, 0], [0.55, 0.85], [1, 0.6]] })],
      fountain: [(S, bl, share) => { if (bl) { mound(S, 8, 0.23, 0.26, 0.9); flowers(S, bl, 62, 0.085); } else clump(S, [0, bl ? 0.34 : 0.46, 0], bl ? 0.36 : 0.3, bl ? 0.36 : 0.44, 3, bl ? bl.map((e) => 1 + (e - 1) * 0.35) : 0.85, true); for (let i = 0; i < (bl ? 14 : 34); i++) { const a = i * GOLD, c = Math.cos(a), s = Math.sin(a), k = 0.35 + 0.65 * S.rnd(), up = bl ? 0.95 : 0.9, end = bl ? 0.12 + 0.3 * S.rnd() : 0.98 - 0.35 * k * k; strip(S, [[c * 0.03, 0, s * 0.03], [c * 0.2 * k, up * (bl ? 0.72 : 0.5), s * 0.2 * k], [c * 0.36 * k, up * (0.78 + 0.17 * S.rnd()), s * 0.36 * k], [c * 0.5 * k, end, s * 0.5 * k]], 0.075, [-s, 0, c], bl && S.rnd() < share ? bl : 0.9 + 0.25 * S.rnd(), low); } },
        (S, bl, share) => dome(S, bl ? [[0, 0.2], [0.42, 0.5], [0.85, 0.3]] : [[0, 0.16], [0.6, 0.48], [0.9, 0.3]], 5, () => blend(S, bl, share))],
    };
    // wild grass and wildflowers (js/meadow.js): a low mass of leaves with blades, seed heads or flowers standing out of it
    const turf = (S, n, y0, y1, w, heads, every, wash) => { dome(S, [[0, 0.5], [0.22, 0.45], [0.42, 0.24]], 7, () => (wash ? blend(S, wash, 0.12) : 0.8 + 0.12 * S.rnd()));
      for (let i = 0; i < n; i++) { const a = i * GOLD, r = 0.45 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, b = S.rnd() * TAU, c = Math.cos(b) * w, s = Math.sin(b) * w, y = y0 + (y1 - y0) * S.rnd(), l = 0.05 * (S.rnd() - 0.2), hd = heads && S.rnd() < every; S.tri([x - c, 0.12, z - s], [x + c, 0.12, z + s], [x + Math.cos(a) * l, y, z + Math.sin(a) * l], low, hd ? [heads, heads, heads].map((e, k) => e[k]) : 0.9 + 0.3 * S.rnd(), true); } };
    // (the mass is no taller than the grass is thick: its top, dome's own point, is pulled down)
    const squat = (S, top) => { const T = S.tri; S.tri = (a, b, c, ...q) => T(...[a, b, c].map((p) => (p[1] === 1 && !p[0] && !p[2] ? [0, top, 0] : p)), ...q); };
    FORM.grass = [(S, bl, share) => { squat(S, 0.5); turf(S, 30, 0.7, 1, 0.022, bl, share); }, (S, bl, share) => { squat(S, 0.8); dome(S, [[0, 0.5], [0.55, 0.42]], 6, () => blend(S, bl, share * 0.5)); }];
    FORM.drift = [(S, bl) => { squat(S, 0.5); turf(S, 12, 0.5, 0.8, 0.018, null, 0, bl); for (let i = 0; i < 34; i++) { const a = i * GOLD, r = 0.46 * Math.sqrt((i + 0.5) / 34), k = 0.8 + 0.35 * S.rnd(); speck(S, [Math.cos(a) * r, 0.68 + 0.3 * S.rnd(), Math.sin(a) * r], [Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3], 0.042 + 0.016 * S.rnd(), bl.map((e) => e * k)); } }, (S, bl) => { squat(S, 0.8); dome(S, [[0, 0.5], [0.55, 0.42]], 6, () => blend(S, bl, 0.35)); }];
    FORM.spikes = [(S, bl) => { squat(S, 0.45); turf(S, 10, 0.45, 0.7, 0.018, null, 0, bl); for (let i = 0; i < 26; i++) { const a = i * GOLD, r = 0.46 * Math.sqrt((i + 0.5) / 26), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.8 + 0.2 * S.rnd(), k = 0.75 + 0.45 * S.rnd(), w = 0.022, y0 = y - 0.45; for (let j = 0; j < 3; j++) { const p = (q) => [x + Math.cos(q * 2.094 + a) * w, y0, z + Math.sin(q * 2.094 + a) * w]; S.tri(p(j + 1), p(j), [x, y, z], (e) => [e[0] - x, 0.02, e[2] - z], bl.map((e) => e * k)); } } }, (S, bl) => { squat(S, 0.8); dome(S, [[0, 0.5], [0.55, 0.42]], 6, () => blend(S, bl, 0.4)); }];
    const own = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    for (const sp in SHRUB) {
      const [, , f, bloom, share, green] = SHRUB[sp], key = shrubForm(sp); if (out[key]) continue;
      // (a flower's color is given as so many times the leaves', which every bush's own color is multiplied by)
      const base = green ? LEAF : own(MB.trees.species(sp).color), bl = bloom && bloom.map((v, i) => Math.min(16, (v * 0.5) / Math.max(0.03, base[i])));
      let S = shape(1000 + f.length * 13 + f.charCodeAt(0)); FORM[f][0](S, bl, share); out[key] = S.done(0); S = shape(1100 + f.length); FORM[f][1](S, bl, share); out['far-' + key] = S.done(0);
    }
    return out;
  };
})();
