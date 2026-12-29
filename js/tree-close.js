// Trees up close: a model for every species, grown on the very clumps its middle-distance form is made of (tree-forms.js), so
// walking up to a tree adds bark, limbs and leaves and changes nothing else. Made on first use in the way of shrubgen.js, from
// the same leaf and bark pictures, at the species' own size. Two of each (a, b): same crown, other limbs and leaves.
//   MB.shrubgen.has('Tree_maple_a')   MB.treeClose.has(species)
// Species with a hand-made plant of their own (banana, bamboo, pandanus, gajumaru) keep it, and the
// spires (firs, spruces, cedars) keep the nature pack's, set to their own width and crown height (closeup.js treeItem).
(function () {
  const MB = window.MB, SG = MB.shrubgen, F = MB.treeForms, C = (MB.treeClose = {}), { R, Part, tube, norm, cross, jitterDir, sphereDirs } = SG.kit;
  const OWN = new Set(['banana', 'bamboo', 'pandanus', 'gajumaru']), TAU = Math.PI * 2, GOLD = 2.39996;
  C.has = (species) => !!F.REAL[species] && !OWN.has(species) && F.REAL[species][2] !== 'spire';
  const PINES = new Set(['pitch-pine', 'japanese-black-pine', 'japanese-red-pine', 'ryukyu-pine', 'monterey-cypress', 'redwood', 'loblolly-pine']);
  const FINE = new Set(['honey-locust', 'jacaranda', 'mesquite', 'palo-verde', 'birch', 'quaking-aspen', 'japanese-maple', 'yoshino-cherry', 'weeping-cherry', 'crape-myrtle', 'monkeypod', 'willow-oak', 'live-oak', 'elm', 'zelkova', 'nz-christmas-tree', 'weeping-willow', 'red-flowering-gum']);
  R.fine = ['Leaves_TwistedTree_C.png', 0, 0, 1, 1];

  function make(species, rand, which) {
    const form = F.of(species), z = MB.view3d.treeSize({ species, scale: 1 }, 0.5, 0.5), W = z.crownW, Y0 = z.trunkH, H = z.trunkH + z.crownH, CH = z.crownH, lay = F.layout[form];
    const wood = new Part(R.bark, 'Bark', false), parts = [wood], r0 = Math.max(0.09, z.trunkR * 1.1), P = (c) => [c[0] * W, Y0 + c[1] * CH, c[2] * W];
    const mid = [0, Y0 + CH * 0.42, 0], out = (p, k = 0.6) => norm([p[0] / (W / 2), ((p[1] - mid[1]) / (CH / 2)) * k + 0.25, p[2] / (W / 2)]);
    // the trunk: flared at the foot, wandering a little, up to `top`
    const wander = (form === 'spread' || form === 'openpine' || form === 'umbrella' ? 0.3 : 0.14) * Math.min(1.6, Y0 + 0.4), wa = rand() * TAU;
    const axis = (y) => { const s = Math.min(1, y / (Y0 + 0.01)), k = Math.sin(s * Math.PI) * wander * 0.5; return [Math.cos(wa) * k, y, Math.sin(wa) * k]; };
    const trunk = (top, end) => { const ys = [-0.15, 0.12, Math.min(0.5, top * 0.2), top * 0.4, top * 0.7, top], rs = [1.75, 1.32, 1.04, 0.92, 0.75, end]; tube(wood, ys.map(axis), rs.map((k) => k * r0), 9, 1.6); };
    // a limb bent upward from the trunk to a clump
    const limb = (y, to, r) => { const a = axis(y), m = [a[0] + (to[0] - a[0]) * 0.5, a[1] + (to[1] - a[1]) * 0.38, a[2] + (to[2] - a[2]) * 0.5]; tube(wood, [a, m, to], [r, r * 0.7, r * 0.22], 5, 1.2); };

    if (form === 'saguaro') {
      // ribbed columns: a star of fourteen pleats, closing to a dome, pale spines down the ridges
      const m = 28, fr = F.frame.saguaro[which], spine = new Part(R.bark, 'spines', false); wood.mat = 'cactus'; parts.push(spine);
      for (const { pts, r } of fr) {
        const main = pts.length === 4, rr = r * W, Q = pts.map(P), path = []; for (let i = 0; i + 1 < Q.length; i++) for (let k = 0; k < (main ? 4 : 3); k++) { const t = k / (main ? 4 : 3); path.push(Q[i].map((e, q) => e + (Q[i + 1][q] - e) * t)); }
        const e = Q[Q.length - 1]; for (const k of [0.3, 0.72, 1, 1.12]) path.push([e[0], e[1] + k * rr * 1.1, e[2]]);
        const n0 = wood.pos.length / 3, N = path.length; path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(N - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e1 = norm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(e1, t), end = i > N - 5 ? [0.97, 0.8, 0.45, 0.03][i - N + 4] : main && i === 0 ? 0.8 : 1; for (let j = 0; j <= m; j++) { const th = (j / m) * TAU, k = rr * end * (j % 2 ? 0.8 : 1.05), d = [0, 1, 2].map((q) => e1[q] * Math.cos(th) + e2[q] * Math.sin(th)); wood.vert([p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k], j % 2 ? d.map((v) => v * 0.45) : d, j / m, i * 0.35); if (j % 2 === 0 && j < m && i && i < N - 1) { const off = ((j * 0.31) % 1) * 0.5 - 0.25, tip = [0, 1, 2].map((q) => p[q] + d[q] * (k + 0.03) + t[q] * off), b0 = spine.pos.length / 3; for (const o of [-0.025, 0.025]) spine.vert([0, 1, 2].map((q) => p[q] + d[q] * k + t[q] * (off + o)), d, 0, 0); spine.vert(tip, d, 0, 1); spine.idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 1); } } });
        for (let i = 0; i < N - 1; i++) for (let j = 0; j < m; j++) { const a = n0 + i * (m + 1) + j, b = a + m + 1; wood.idx.push(a, b, a + 1, a + 1, b, b + 1); }
      }
    } else if (form === 'joshua') {
      // shaggy arms, and on each a ball of stiff blades over a collar of dead ones
      const fr = F.frame.joshua[which], lv = new Part(R.leafLong, 'Leaves'), dead = new Part(R.leafLong, 'dead'); parts.push(lv, dead);
      trunk(Y0 + 0.05, 1); for (const l of fr.limbs) { const a = P(l.a), b = P(l.b); tube(wood, [a, b], [Math.max(0.05, l.r * W * 0.85), Math.max(0.045, l.r * W * 0.75)], 7, 0.7); }
      for (const tip of fr.tips) { const c = P(tip), L = W * 0.19; for (let i = 0; i < 46; i++) { const v = 1 - ((i + 0.5) / 46) * 1.35, a = i * GOLD, h = Math.sqrt(1 - v * v), d = [Math.cos(a) * h, v, Math.sin(a) * h], s = [-Math.sin(a), 0, Math.cos(a)], l = L * (0.85 + 0.3 * rand()); lv.strip(R.leafLong, [c.map((e, q) => e + d[q] * l * 0.12), c.map((e, q) => e + d[q] * l)], [l * 0.17, l * 0.06], s, () => norm([d[0], d[1] + 0.4, d[2]])); }
        for (let i = 0; i < 22; i++) { const a = i * GOLD, y = c[1] - L * (0.15 + 0.9 * rand()), s = [-Math.sin(a), 0, Math.cos(a)], l = L * 0.55, C0 = Math.cos(a), S0 = Math.sin(a); dead.strip(R.leafLong, [[c[0], y, c[2]], [c[0] + C0 * l * 0.6, y - l * 0.75, c[2] + S0 * l * 0.6]], [l * 0.24, l * 0.1], s, () => norm([C0, 0.4, S0])); } }
    } else if (form === 'palm') {
      // a feather palm, ringed trunk; a cycad's fronds are many, stiff and short on a stub
      const cy = species === 'cycad', top = Y0 + CH * 0.38, seg = cy ? 5 : 14, spine = [], rr = []; for (let i = 0; i <= seg; i++) { spine.push(axis((top * i) / seg - (i ? 0 : 0.15))); rr.push(r0 * (cy ? 1.1 : (i === 0 ? 1.45 : 1) * (1 - 0.3 * (i / seg)) + (i % 2 ? 0.06 : 0))); } tube(wood, spine, rr, 9, 0.8);
      const fr = new Part(R.frond, 'Leaves'), N = cy ? 26 : 16; parts.push(fr);
      for (let i = 0; i < N; i++) {
        const a = i * GOLD + rand() * 0.3, c = Math.cos(a), s = Math.sin(a), up = (cy ? 0.6 : 0.55) * CH * (0.7 + 0.6 * ((i * 0.618) % 1)), l = (W / 2) * (0.86 + 0.14 * rand()), path = cy ? [[0, 0], [0.3, 0.6], [0.6, 0.85], [0.85, 0.7], [1, 0.3]] : [[0, 0], [0.2, 0.55], [0.42, 0.88], [0.64, 0.82], [0.84, 0.25], [1, -0.85]];
        const pts = path.map(([r, y]) => [c * r * l, top + y * (y > 0 ? up : 0.38 * CH), s * r * l]), w = l * (cy ? 0.2 : 0.28), ws = pts.map((_, j) => w * [0.35, 0.95, 1, 0.9, 0.65, 0.2][j]);
        for (const t of cy ? [0] : [0.5, -0.5]) fr.strip(R.frond, pts, ws, [-s * Math.cos(t), Math.sin(t), c * Math.cos(t)], (j) => norm([c * 0.4, 1 - j * 0.12, s * 0.4]));
      }
    } else if (form === 'fanpalm') {
      const top = Y0 + CH * 0.5, spine = [], rr = []; for (let i = 0; i <= 14; i++) { spine.push(axis((top * i) / 14 - (i ? 0 : 0.15))); rr.push(r0 * ((i === 0 ? 1.4 : 1) * (1 - 0.3 * (i / 14)))); } tube(wood, spine, rr, 9, 0.8);
      const fr = new Part(R.leafLong, 'Leaves'), dead = new Part(R.leafLong, 'dead'), RX = W / 2, RY = CH * 0.42, cy = Y0 + CH * 0.58; parts.push(fr, dead);
      for (let i = 0; i < 34; i++) {
        const v = 1 - ((i + 0.5) / 34) * 1.3, a = i * GOLD, h = Math.sqrt(1 - v * v), d = [Math.cos(a) * h, v, Math.sin(a) * h], s = [-Math.sin(a), 0, Math.cos(a)], hub = [d[0] * RX * 0.5, cy + d[1] * RY * 0.5, d[2] * RX * 0.5], ln = norm([d[0], d[1] + 0.35, d[2]]);
        tube(wood, [[0, cy - RY * 0.2, 0], hub], [0.025, 0.018], 3, 1);
        for (let j = 0; j < 9; j++) { const q = ((j - 4) / 4) * 1.35, e = norm([d[0] * Math.cos(q) + s[0] * Math.sin(q), d[1] * Math.cos(q), d[2] * Math.cos(q) + s[2] * Math.sin(q)]), l = RX * 0.55 * (1 - 0.12 * Math.abs(j - 4) / 4); fr.strip(R.leafLong, [hub, [hub[0] + e[0] * l * 0.6, hub[1] + e[1] * l * 0.6, hub[2] + e[2] * l * 0.6], [hub[0] + e[0] * l, hub[1] + e[1] * l - l * 0.18, hub[2] + e[2] * l]], [0.1, l * 0.3, 0.05], norm(cross(e, cross(d, s))), () => ln); }
      }
      for (let i = 0; i < 46; i++) { const a = i * GOLD, y = Y0 + CH * (0.5 - 0.3 * rand()), r = RX * (0.24 + 0.16 * rand()), c = Math.cos(a), s = Math.sin(a); dead.strip(R.leafLong, [[c * r0 * 0.8, y, s * r0 * 0.8], [c * r, y - CH * 0.16, s * r], [c * r * 0.85, y - CH * 0.34, s * r * 0.85]], [0.12, 0.34, 0.2], [-s, 0, c], () => norm([c, 0.3, s])); }
    } else {
      const at = lay.clumps.filter((c) => !c.heart), needle = PINES.has(species), pic = needle ? 'sprig' : FINE.has(species) ? 'fine' : 'cluster', lv = new Part(R[pic], needle ? 'Leaves_Pine' : 'Leaves'), core = new Part(R.solidLeaf, 'core'); parts.push(lv, core);
      const hi = Math.max(...at.map((c) => c.c[1])), top = Y0 + CH * (form === 'umbrella' ? 0.34 : form === 'vase' ? 0.3 : form === 'spread' || form === 'broad' ? 0.45 : hi * 0.85); trunk(top, 0.3);
      at.forEach((q, i) => {
        const c = P(q.c), rx = q.rx * W, ry = q.ry * CH, far = Math.hypot(c[0], c[2]);
        if (far > rx * 0.3 || c[1] > top) limb(Math.min(top, Math.max(Y0 * (form === 'column' || form === 'cone' ? 0.8 : 0.92), c[1] - far * (form === 'vase' ? 1.6 : 0.9) - ry * 0.3)), c, r0 * (0.42 + 0.12 * rand()) * (at.length > 9 ? 0.85 : 1));
        // the solid shade in the middle of a clump, then its leaves
        core.blob(c, rx * 0.7, ry * 0.68, rx * 0.7, 7);
        const size = Math.min(needle ? 0.85 : 1.25, Math.max(0.42, Math.sqrt(rx * Math.max(ry, rx * 0.5)) * (needle ? 0.75 : 0.82))), n = Math.min(needle ? 170 : 120, Math.round((needle ? 5.5 : 9.5) * (rx * rx + 2 * rx * ry) / (size * size) * 1.05));
        for (const d of sphereDirs(n, rand)) {
          if (far > W * 0.1 && (d[0] * c[0] + d[2] * c[2]) / far < -0.6) continue;
          const k = 0.66 + 0.3 * rand() + (rand() < 0.15 ? 0.1 : 0), p = [c[0] + d[0] * rx * k, c[1] + d[1] * ry * k, c[2] + d[2] * rx * k], o = out(p), ln = norm([o[0] * 0.7 + d[0] * 0.45, o[1] * 0.7 + d[1] * 0.45, o[2] * 0.7 + d[2] * 0.45]), s = size * (0.8 + 0.4 * rand());
          lv.card(R[pic], p, jitterDir(d, rand, 1.1), s * (needle ? 0.75 : 1), s, rand() * TAU, ln);
        }
      });
      if (form === 'weeping') {
        // strands hanging from the dome nearly to the ground
        const st = new Part(R.frond, 'Leaves'); parts.push(st);
        for (let i = 0; i < 230; i++) { const a = i * GOLD, r = (W / 2) * (0.55 + 0.42 * Math.sqrt(rand())), y = Y0 + CH * (0.9 - 0.26 * (r / (W / 2)) - 0.12 * rand()), low = Math.max(0.25, Y0 + CH * (0.02 + 0.28 * rand() * rand())), c = Math.cos(a), s = Math.sin(a), t = rand() * TAU, n = norm([c, 0.35, s]); st.strip(R.frond, [[c * r * 0.88, y, s * r * 0.88], [c * r, y - (y - low) * 0.35, s * r], [c * r * 1.02, y - (y - low) * 0.7, s * r * 1.02], [c * r, low, s * r]], [0.1, 0.25, 0.24, 0.12], [Math.cos(t), 0, Math.sin(t)], () => n); }
      }
    }
    return { parts, h: H, w: W, crown: [Y0, H, W / 2], foot: r0 * 1.75 };
  }
  for (const s in F.REAL) if (C.has(s)) for (const k of ['a', 'b']) SG.add('Tree_' + s + '_' + k, (rand) => make(s, rand, 0));
  for (const s of ['saguaro', 'joshua-tree']) ['a', 'b', 'c'].forEach((k, i) => SG.add('Tree_' + s + '_' + k, (rand) => make(s, rand, i))); // (three shapes: tree-forms.js F.frame)
})();
